// The level as a small deterministic game. Enemies arrive in waves from the
// left, right and top and drive along the roads towards the player; the player
// is driven by simple AI that hunts them and grabs items. The whole level runs
// once when this module loads, recording a snapshot of every tick plus a log
// of events (shots, hits, kills, pickups) that the picture and sound read.
// Nothing is random at render time, so every frame and every run match.

import {mulberry32} from '../random';
import {FPS, INTRO_FRAMES, OUTRO_SECONDS} from './timeline';
import type {RoadNetwork} from './network';
import {ADJ, EDGES, ENTRIES, MIDDLE_EDGES, NODE_DIST, NODES, WORLD, locDist, locate, nodeToLoc, onMap, pointAt, type Loc} from './town';

const DT = 1 / FPS;
/** Vehicles are drawn this much larger than their base artwork; collision radii below match. */
export const UNIT_SCALE = 1.3;

export type EnemyKind = 'buggy' | 'tank';
export type Kind = 'player' | EnemyKind;
export type ItemKind = 'rapid' | 'triple' | 'star';
export type Side = 'left' | 'right' | 'top';

export const SPEC = {
  player: {speed: 150, hp: 100, radius: 26, range: 430, reload: 0.34, turn: 8, turretTurn: 7},
  buggy: {speed: 125, hp: 2, radius: 19, range: 250, reload: 1.4, turn: 9, turretTurn: 5, score: 100},
  tank: {speed: 66, hp: 4, radius: 27, range: 310, reload: 2.1, turn: 3.5, turretTurn: 2.2, score: 250},
} as const;

const BULLET_SPEED = 820;
const BULLET_LIFE = 0.65;
const SHELL_SPEED = 400;
const SHELL_LIFE = 1.3;
const SHELL_DAMAGE = 6;
const ITEM_LIFE = 8;
const POWER_SECONDS = 6;
export const ITEM_SCORE: Record<ItemKind, number> = {rapid: 500, triple: 500, star: 1500};
/** How each item looks and is named on screen, in 2D and 3D. */
export const ITEM_LOOK: Record<ItemKind, {color: string; light: string; label: string}> = {
  rapid: {color: '#ff9a2e', light: '#ffd39a', label: 'RAPID FIRE'},
  triple: {color: '#b56cff', light: '#e2c4ff', label: 'TRIPLE SHOT'},
  star: {color: '#ffcf2e', light: '#fff0a8', label: 'BONUS STAR'},
};

/* ----------------------------------------------------------------- Schedule */

export type Spawn = {kind: EnemyKind; side: Side; lane: number; delay?: number};
export type WaveSpec = {frame: number; spawns: Spawn[]};
export type ItemSpec = {frame: number; kind: ItemKind; loc?: Loc};
export type SimResult = {
  ticks: Tick[];
  shots: Shot[];
  hits: Hit[];
  kills: Kill[];
  arrivals: Arrival[];
  items: Item[];
  clearFrame: number;
};
export type LevelSimConfig = {
  network: RoadNetwork;
  waves: WaveSpec[];
  items: ItemSpec[];
  startLoc: Loc;
  holdLoc: Loc;
  seed?: number;
  introFrames?: number;
  outroSeconds?: number;
  initialScore?: number;
};
const BAR = 48; // frames per bar at 150 BPM

/** Enemy waves, starting on bar lines. `lane` indexes the road rows (left/right) or columns (top). */
export const WAVES: WaveSpec[] = [
  {frame: INTRO_FRAMES, spawns: [{kind: 'buggy', side: 'left', lane: 1}, {kind: 'buggy', side: 'right', lane: 1, delay: 8}]},
  {
    frame: INTRO_FRAMES + 3 * BAR,
    spawns: [
      {kind: 'buggy', side: 'top', lane: 1},
      {kind: 'tank', side: 'top', lane: 2, delay: 10},
      {kind: 'buggy', side: 'top', lane: 3, delay: 20},
    ],
  },
  {
    frame: INTRO_FRAMES + 6 * BAR,
    spawns: [
      {kind: 'tank', side: 'left', lane: 3},
      {kind: 'buggy', side: 'right', lane: 0, delay: 8},
      {kind: 'buggy', side: 'right', lane: 3, delay: 16},
    ],
  },
  {
    frame: INTRO_FRAMES + 9 * BAR,
    spawns: [
      {kind: 'tank', side: 'right', lane: 2},
      {kind: 'tank', side: 'top', lane: 0, delay: 6},
      {kind: 'buggy', side: 'left', lane: 0, delay: 12},
      {kind: 'buggy', side: 'top', lane: 4, delay: 18},
    ],
  },
  {
    frame: INTRO_FRAMES + 12 * BAR,
    spawns: [
      {kind: 'buggy', side: 'left', lane: 2},
      {kind: 'buggy', side: 'right', lane: 2, delay: 4},
      {kind: 'tank', side: 'top', lane: 1, delay: 10},
      {kind: 'tank', side: 'top', lane: 3, delay: 14},
    ],
  },
];
export const ENEMY_TOTAL = WAVES.reduce((n, w) => n + w.spawns.length, 0);

/** Items appear on bar lines at random spots on the roads near the middle of town. */
const ITEM_SCHEDULE: {frame: number; kind: ItemKind}[] = [
  {frame: INTRO_FRAMES + 2 * BAR, kind: 'rapid'},
  {frame: INTRO_FRAMES + 6 * BAR, kind: 'star'},
  {frame: INTRO_FRAMES + 10 * BAR, kind: 'triple'},
];

/* -------------------------------------------------------------------- State */

type Unit = {
  id: number;
  kind: Kind;
  loc: Loc;
  dir: 1 | -1;
  x: number;
  y: number;
  vx: number;
  vy: number;
  heading: number;
  turret: number;
  hp: number;
  reload: number;
  alive: boolean;
  tread: number;
  moving: boolean;
  lastHit: number;
  lastShot: number;
};

/** One unit at one tick, as the renderer needs it. */
export type UnitSnap = {
  id: number;
  kind: Kind;
  x: number;
  y: number;
  heading: number;
  turret: number;
  hp: number;
  tread: number;
  moving: boolean;
  lastHit: number;
  lastShot: number;
};
export type BulletSnap = {id: number; owner: 'player' | 'enemy'; x: number; y: number; angle: number; power: boolean};
export type Tick = {units: UnitSnap[]; bullets: BulletSnap[]; score: number; hp: number; rapid: number; triple: number; kills: number};

export type Item = {id: number; kind: ItemKind; x: number; y: number; spawn: number; end: number; taken: boolean};
export type Shot = {frame: number; owner: 'player' | 'enemy'; x: number; y: number; angle: number; kind: Kind};
export type Hit = {frame: number; x: number; y: number; target: 'enemy' | 'player'};
export type Kill = {frame: number; id: number; kind: EnemyKind; x: number; y: number; heading: number; turret: number; score: number};
export type Arrival = {frame: number; id: number; kind: EnemyKind; side: Side; x: number; y: number};

type Bullet = {id: number; owner: 'player' | 'enemy'; x: number; y: number; vx: number; vy: number; born: number; damage: number; power: boolean};

/* ----------------------------------------------------------------- Movement */

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const turnToward = (from: number, to: number, maxStep: number) => {
  const diff = wrap(to - from);
  return Math.abs(diff) <= maxStep ? to : from + Math.sign(diff) * maxStep;
};

/** Moves a unit up to `dist` along the roads towards `goal`, choosing the shortest way at each junction. */
function travel(net: RoadNetwork, u: Unit, goal: Loc, dist: number): void {
  let remaining = dist;
  for (let guard = 0; guard < 24 && remaining > 1e-6; guard++) {
    const e = net.edges[u.loc.e];
    if (u.loc.e === goal.e) {
      const delta = goal.d - u.loc.d;
      u.loc.d += Math.sign(delta) * Math.min(Math.abs(delta), remaining);
      return;
    }
    const atA = u.loc.d <= 1e-6;
    const atB = u.loc.d >= e.len - 1e-6;
    if (atA || atB) {
      // At a junction: take the road that leads to the goal soonest.
      const node = atA ? e.a : e.b;
      if (net.nodeToLoc(node, goal) < 1e-6) return;
      let best = Infinity;
      let choice = {edge: u.loc.e, start: u.loc.d};
      for (const {edge, to} of net.adj[node]) {
        const f = net.edges[edge];
        const start = f.a === node ? 0 : f.len;
        const cost = edge === goal.e ? Math.abs(goal.d - start) : f.len + net.nodeToLoc(to, goal);
        if (cost < best - 1e-9) {
          best = cost;
          choice = {edge, start};
        }
      }
      u.loc = {e: choice.edge, d: choice.start};
      u.dir = choice.start === 0 ? 1 : -1;
      if (choice.edge === goal.e) continue;
    } else {
      // Mid-road: turn around only if the other way is clearly shorter.
      const costA = u.loc.d + net.nodeToLoc(e.a, goal);
      const costB = e.len - u.loc.d + net.nodeToLoc(e.b, goal);
      if (costA < costB - 1) u.dir = -1;
      else if (costB < costA - 1) u.dir = 1;
    }
    const f = net.edges[u.loc.e];
    const step = Math.min(u.dir > 0 ? f.len - u.loc.d : u.loc.d, remaining);
    u.loc.d += u.dir * step;
    remaining -= step;
  }
}

const onScreen = (world: number, u: {x: number; y: number}, margin = 12) =>
  u.x > margin && u.x < world - margin && u.y > margin && u.y < world - margin;

function segmentHits(x0: number, y0: number, x1: number, y1: number, cx: number, cy: number, r: number): boolean {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const l2 = dx * dx + dy * dy;
  const u = l2 > 0 ? Math.max(0, Math.min(1, ((cx - x0) * dx + (cy - y0) * dy) / l2)) : 0;
  return Math.hypot(x0 + dx * u - cx, y0 + dy * u - cy) <= r;
}

/* ---------------------------------------------------------------- Simulation */

/** Runs a deterministic Town Sweep level on any road network and wave/item schedule. */
export function simulateLevel(config: LevelSimConfig): SimResult {
  const {network: net, waves, items: itemSchedule, startLoc, holdLoc} = config;
  const introFrames = config.introFrames ?? INTRO_FRAMES;
  const outroSeconds = config.outroSeconds ?? OUTRO_SECONDS;
  const rand = mulberry32(config.seed ?? 2026);
  const ticks: Tick[] = [];
  const shots: Shot[] = [];
  const hits: Hit[] = [];
  const kills: Kill[] = [];
  const arrivals: Arrival[] = [];
  const items: Item[] = [];
  let nextId = 1;
  let score = config.initialScore ?? 0;
  let rapidUntil = -1;
  let tripleUntil = -1;
  let clearFrame = -1;

  const makeUnit = (kind: Kind, loc: Loc): Unit => {
    const p = net.pointAt(loc);
    return {
      id: nextId++,
      kind,
      loc: {...loc},
      dir: 1,
      x: p.x,
      y: p.y,
      vx: 0,
      vy: 0,
      heading: p.angle,
      turret: p.angle,
      hp: SPEC[kind].hp,
      reload: 0.6,
      alive: true,
      tread: 0,
      moving: false,
      lastHit: -999,
      lastShot: -999,
    };
  };

  const player = makeUnit('player', startLoc);
  player.heading = player.turret = -Math.PI / 2;
  player.dir = -1;
  const enemies: Unit[] = [];
  let bullets: Bullet[] = [];

  const pending = waves.flatMap((w) => w.spawns.map((s) => ({...s, frame: w.frame + (s.delay ?? 0)}))).sort((a, b) => a.frame - b.frame);
  const itemQueue = itemSchedule.map((s) => {
    if (s.loc) return {...s, loc: s.loc};
    const edge = net.middleEdges[Math.floor(rand() * net.middleEdges.length)];
    const loc: Loc = {e: edge.id, d: edge.len * (0.25 + rand() * 0.5)};
    return {...s, loc};
  });
  const itemLocs = new Map<number, Loc>();

  const all = () => [player, ...enemies.filter((e) => e.alive)];

  /** Moves a unit towards a goal unless that would push it into another unit. */
  const drive = (u: Unit, goal: Loc | null, speed: number) => {
    const before = {...u.loc};
    const dir = u.dir;
    if (goal) travel(net, u, goal, speed * DT);
    const p = net.pointAt(u.loc);
    const minGap = (o: Unit) => SPEC[u.kind].radius + SPEC[o.kind].radius + 8;
    const blocked = all().some(
      (o) => o !== u && Math.hypot(p.x - o.x, p.y - o.y) < minGap(o) && Math.hypot(p.x - o.x, p.y - o.y) < Math.hypot(u.x - o.x, u.y - o.y),
    );
    if (blocked) {
      u.loc = before;
      u.dir = dir;
    }
    const q = net.pointAt(u.loc);
    const moved = Math.hypot(q.x - u.x, q.y - u.y);
    u.vx = (q.x - u.x) / DT;
    u.vy = (q.y - u.y) / DT;
    if (moved > 0.05) u.heading = turnToward(u.heading, Math.atan2(q.y - u.y, q.x - u.x), SPEC[u.kind].turn * DT);
    u.moving = moved > 0.05;
    u.tread += moved;
    u.x = q.x;
    u.y = q.y;
  };

  const fire = (u: Unit, frame: number, angles: number[], owner: 'player' | 'enemy') => {
    const muzzle = (u.kind === 'buggy' ? 15 : 30) * UNIT_SCALE;
    for (const a of angles) {
      const speed = owner === 'player' ? BULLET_SPEED : SHELL_SPEED;
      bullets.push({
        id: nextId++,
        owner,
        x: u.x + Math.cos(a) * muzzle,
        y: u.y + Math.sin(a) * muzzle,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        born: frame,
        damage: owner === 'player' ? 1 : SHELL_DAMAGE,
        power: owner === 'player' && frame < tripleUntil,
      });
    }
    shots.push({frame, owner, x: u.x + Math.cos(u.turret) * muzzle, y: u.y + Math.sin(u.turret) * muzzle, angle: u.turret, kind: u.kind});
    u.lastShot = frame;
  };

  /** Angle that leads a moving target for a projectile of the given speed. */
  const leadAngle = (from: Unit, to: Unit, speed: number) => {
    const d = Math.hypot(to.x - from.x, to.y - from.y);
    const t = d / speed;
    return Math.atan2(to.y + to.vy * t - from.y, to.x + to.vx * t - from.x);
  };

  for (let frame = 0; frame < 60 * FPS; frame++) {
    // Arrivals.
    while (pending.length && pending[0].frame <= frame) {
      const s = pending.shift()!;
      const node = net.entries[s.side][s.lane];
      const edge = net.adj[node][0].edge;
      const u = makeUnit(s.kind, {e: edge, d: net.edges[edge].a === node ? 0 : net.edges[edge].len});
      const inward = net.pointAt({e: edge, d: net.edges[edge].len / 2});
      u.heading = u.turret = Math.atan2(inward.y - u.y, inward.x - u.x);
      enemies.push(u);
      const edgePoint = {x: Math.max(0, Math.min(net.world, u.x)), y: Math.max(0, Math.min(net.world, u.y))};
      arrivals.push({frame, id: u.id, kind: s.kind, side: s.side, ...edgePoint});
    }
    // Items.
    while (itemQueue.length && itemQueue[0].frame <= frame && clearFrame < 0) {
      const s = itemQueue.shift()!;
      const p = net.pointAt(s.loc);
      const item: Item = {id: nextId++, kind: s.kind, x: p.x, y: p.y, spawn: frame, end: frame + ITEM_LIFE * FPS, taken: false};
      items.push(item);
      itemLocs.set(item.id, s.loc);
    }
    const liveItem = items.find((i) => !i.taken && frame >= i.spawn && frame < i.end);

    // Player.
    const visible = enemies.filter((e) => e.alive && onScreen(net.world, e));
    const target = visible.length
      ? visible.reduce((a, b) => (Math.hypot(a.x - player.x, a.y - player.y) <= Math.hypot(b.x - player.x, b.y - player.y) ? a : b))
      : null;
    const targetDist = target ? Math.hypot(target.x - player.x, target.y - player.y) : Infinity;
    let goal: Loc | null = null;
    if (frame >= introFrames - 30) {
      if (liveItem) goal = itemLocs.get(liveItem.id)!;
      else if (target && targetDist > 210) goal = target.loc;
      else if (!target) goal = holdLoc;
    }
    drive(player, goal, SPEC.player.speed);

    const aim = target ? leadAngle(player, target, BULLET_SPEED) : player.heading;
    player.turret = turnToward(player.turret, aim, SPEC.player.turretTurn * DT);
    player.reload -= DT;
    if (target && targetDist < SPEC.player.range && Math.abs(wrap(aim - player.turret)) < 0.06 && player.reload <= 0) {
      const triple = frame < tripleUntil;
      fire(player, frame, triple ? [player.turret - 0.16, player.turret, player.turret + 0.16] : [player.turret], 'player');
      player.reload = SPEC.player.reload * (frame < rapidUntil ? 0.45 : 1);
    }

    if (liveItem && Math.hypot(liveItem.x - player.x, liveItem.y - player.y) < 26) {
      liveItem.taken = true;
      liveItem.end = frame;
      score += ITEM_SCORE[liveItem.kind];
      if (liveItem.kind === 'rapid') rapidUntil = frame + POWER_SECONDS * FPS;
      if (liveItem.kind === 'triple') tripleUntil = frame + POWER_SECONDS * FPS;
    }

    // Enemies.
    for (const e of enemies) {
      if (!e.alive) continue;
      const spec = SPEC[e.kind as EnemyKind];
      const d = Math.hypot(player.x - e.x, player.y - e.y);
      const engaged = onScreen(net.world, e, 30) && d < spec.range * 0.8;
      drive(e, engaged ? null : player.loc, spec.speed);
      const aimE = leadAngle(e, player, SHELL_SPEED);
      e.turret = turnToward(e.turret, d < spec.range * 1.3 ? aimE : e.heading, spec.turretTurn * DT);
      e.reload -= DT;
      if (onScreen(net.world, e, 20) && d < spec.range && Math.abs(wrap(aimE - e.turret)) < 0.12 && e.reload <= 0 && clearFrame < 0) {
        fire(e, frame, [e.turret], 'enemy');
        e.reload = spec.reload * (0.85 + rand() * 0.3);
      }
    }

    // Projectiles.
    const kept: Bullet[] = [];
    for (const b of bullets) {
      const nx = b.x + b.vx * DT;
      const ny = b.y + b.vy * DT;
      let spent = false;
      if (b.owner === 'player') {
        for (const e of enemies) {
          if (!e.alive || !segmentHits(b.x, b.y, nx, ny, e.x, e.y, SPEC[e.kind].radius)) continue;
          spent = true;
          e.hp -= b.damage;
          e.lastHit = frame;
          hits.push({frame, x: nx, y: ny, target: 'enemy'});
          if (e.hp <= 0) {
            e.alive = false;
            const kind = e.kind as EnemyKind;
            score += SPEC[kind].score;
            kills.push({frame, id: e.id, kind, x: e.x, y: e.y, heading: e.heading, turret: e.turret, score: SPEC[kind].score});
          }
          break;
        }
      } else if (segmentHits(b.x, b.y, nx, ny, player.x, player.y, SPEC.player.radius)) {
        spent = true;
        // The player can be hurt but not killed: this is a winning run.
        player.hp = Math.max(30, player.hp - b.damage);
        player.lastHit = frame;
        hits.push({frame, x: nx, y: ny, target: 'player'});
      }
      const life = b.owner === 'player' ? BULLET_LIFE : SHELL_LIFE;
      if (!spent && frame - b.born < life * FPS && nx > -60 && nx < net.world + 60 && ny > -60 && ny < net.world + 60) {
        kept.push({...b, x: nx, y: ny});
      }
    }
    bullets = kept;

    const remaining = enemies.filter((e) => e.alive).length + pending.length;
    if (clearFrame < 0 && remaining === 0) clearFrame = frame;

    const snap = (u: Unit): UnitSnap => ({
      id: u.id,
      kind: u.kind,
      x: u.x,
      y: u.y,
      heading: u.heading,
      turret: u.turret,
      hp: u.hp,
      tread: u.tread,
      moving: u.moving,
      lastHit: u.lastHit,
      lastShot: u.lastShot,
    });
    ticks.push({
      units: all().map(snap),
      bullets: bullets.map((b) => ({id: b.id, owner: b.owner, x: b.x, y: b.y, angle: Math.atan2(b.vy, b.vx), power: b.power})),
      score,
      hp: player.hp,
      rapid: Math.max(0, rapidUntil - frame),
      triple: Math.max(0, tripleUntil - frame),
      kills: kills.length,
    });

    if (clearFrame >= 0 && frame >= clearFrame + outroSeconds * FPS) break;
  }
  if (clearFrame < 0) throw new Error('The level never finishes: some enemies survive. Retune the waves or the player.');
  return {ticks, shots, hits, kills, arrivals, items, clearFrame};
}

const DEFAULT_NETWORK: RoadNetwork = {
  world: WORLD,
  nodes: NODES,
  edges: EDGES,
  adj: ADJ,
  nodeDist: NODE_DIST,
  entries: ENTRIES,
  middleEdges: MIDDLE_EDGES,
  pointAt,
  nodeToLoc,
  locDist,
  locate,
  onMap,
};

const result = simulateLevel({
  network: DEFAULT_NETWORK,
  waves: WAVES,
  items: ITEM_SCHEDULE,
  startLoc: locate({x: 500, y: 965}, (e) => NODES[e.b].entry === 'bottom' && Math.abs(NODES[e.b].x - 500) < 1),
  holdLoc: locate({x: 500, y: 760}, onMap),
  seed: 2026,
});

export const TICKS: readonly Tick[] = result.ticks;
export const SHOTS: readonly Shot[] = result.shots;
export const HITS: readonly Hit[] = result.hits;
export const KILLS: readonly Kill[] = result.kills;
export const ARRIVALS: readonly Arrival[] = result.arrivals;
export const ITEMS: readonly Item[] = result.items;
/** The frame the last enemy dies. */
export const CLEAR_FRAME = result.clearFrame;
export const DURATION_FRAMES = result.ticks.length;
export const POWER_FRAMES = POWER_SECONDS * FPS;

/* ------------------------------------------------------ Interpolated lookup */

const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const lerpAngle = (a: number, b: number, u: number) => a + wrap(b - a) * u;

/** The game state at a (possibly fractional) frame from any tick list, blending neighbouring ticks for motion blur. */
export function stateAtFrom(ticks: readonly Tick[], frame: number): Tick {
  const f = Math.max(0, Math.min(ticks.length - 1, frame));
  const i = Math.floor(f);
  const u = f - i;
  const a = ticks[i];
  const b = ticks[Math.min(ticks.length - 1, i + 1)];
  if (u === 0 || a === b) return a;
  const nextUnit = new Map(b.units.map((x) => [x.id, x]));
  const nextBullet = new Map(b.bullets.map((x) => [x.id, x]));
  return {
    ...a,
    units: a.units.map((x) => {
      const y = nextUnit.get(x.id);
      if (!y) return x;
      return {
        ...x,
        x: lerp(x.x, y.x, u),
        y: lerp(x.y, y.y, u),
        heading: lerpAngle(x.heading, y.heading, u),
        turret: lerpAngle(x.turret, y.turret, u),
        tread: lerp(x.tread, y.tread, u),
      };
    }),
    bullets: a.bullets.map((x) => {
      const y = nextBullet.get(x.id);
      return y ? {...x, x: lerp(x.x, y.x, u), y: lerp(x.y, y.y, u)} : x;
    }),
  };
}

/** The game state at a (possibly fractional) frame, blending neighbouring ticks for motion blur. */
export const stateAt = (frame: number): Tick => stateAtFrom(TICKS, frame);
