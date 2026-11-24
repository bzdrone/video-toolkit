// Composes one frame: the title poster, the game (world under the camera, then
// the HUD), the end poster, and the wipes between them.

import type {FC, ReactNode} from 'react';
import {hash, noise} from '../../lib/random';
import type {FrameProps} from '../../lib/video';
import {Beacon, Blast, DustPuff, LandingBurn, OrderMarker, Shell, TouchdownDust} from './art/Effects';
import {C, Halftones} from '../../lib/command-seat/palette';
import {EndPoster, TitlePoster, Wipe} from '../../lib/command-seat/Posters';
import {Terrain, type View} from './art/Terrain';
import {
  Base,
  Enemy,
  EnemyShadow,
  Harvester,
  HarvesterShadow,
  Pad,
  PlayerShadow,
  PlayerVehicle,
  Scout,
  ScoutShadow,
  Tank,
  TankShadow,
  Wreck,
} from './art/Units';
import {Hud, SelectBrackets} from '../../lib/command-seat/Hud';
import {
  BASE,
  BEACON,
  BLASTS,
  COMMANDS,
  DURATION_FRAMES,
  SHELL_FRAMES,
  SHOTS,
  T,
  UNITS,
  aim,
  alive,
  buildProgress,
  camera,
  dropHeight,
  shotEnd,
  targetOf,
  unit,
  type UnitKind,
  type Vec,
} from '../../lib/command-seat/timeline';

const deg = (rad: number) => ((rad * 180) / Math.PI).toFixed(2);

/* Distance travelled per unit, for the tread marks. */
const odometers = new Map<string, Float64Array>();
for (const u of UNITS) {
  const o = new Float64Array(DURATION_FRAMES + 2);
  for (let f = 1; f < o.length; f++) o[f] = o[f - 1] + unit(u.id, f).speed;
  odometers.set(u.id, o);
}
const odo = (id: string, frame: number) => odometers.get(id)![Math.max(0, Math.min(DURATION_FRAMES + 1, Math.round(frame)))];

/** Muzzle flash strength for a unit that fired in the last few frames. */
function flashOf(id: string, frame: number): number {
  let best = 0;
  for (const s of SHOTS) {
    const age = frame - s.f;
    if (s.from === id && age >= 0 && age < 4) best = Math.max(best, 1 - age / 4);
  }
  return best;
}

const SHADOW_OFFSET = {x: 18, y: 24};
/** All hardware is drawn a little larger than its world footprint so it reads at a glance. */
const UNIT_SCALE = 1.3;
const SHADOWS: Record<UnitKind, FC> = {player: PlayerShadow, scout: ScoutShadow, tank: TankShadow, harvester: HarvesterShadow, enemy: EnemyShadow};

/** Turret angle relative to the hull. */
function turretOf(id: string, frame: number): number {
  const u = unit(id, frame);
  if (id === 'player') {
    const a = aim(frame);
    return Math.atan2(a.y - u.y, a.x - u.x) - u.heading;
  }
  const target = targetOf(id, frame);
  if (!target) return 0;
  const t = unit(target, frame);
  return Math.atan2(t.y - u.y, t.x - u.x) - u.heading;
}

const UnitArt: FC<{id: string; kind: UnitKind; frame: number}> = ({id, kind, frame}) => {
  const turret = turretOf(id, frame);
  const flash = flashOf(id, frame);
  const o = odo(id, frame);
  switch (kind) {
    case 'player':
      return <PlayerVehicle turret={turret} odo={o} flash={flash} />;
    case 'scout':
      return <Scout turret={turret} frame={frame} flash={flash} />;
    case 'tank':
      return <Tank turret={turret} odo={o} flash={flash} />;
    case 'harvester': {
      const load = Math.max(0, Math.min(1, (frame - 790) / 170));
      const dig = frame > 790 && frame < 960 ? frame * 0.7 : 0;
      return <Harvester load={load} dig={dig} />;
    }
    case 'enemy':
      return <Enemy turret={turret} odo={o} flash={flash} />;
  }
};

/** Draws a unit and its cast shadow at its position. `lift` raises it (the drop). */
const Placed: FC<{id: string; kind: UnitKind; frame: number; lift?: number}> = ({id, kind, frame, lift = 0}) => {
  const u = unit(id, frame);
  const Shadow = SHADOWS[kind];
  const scale = UNIT_SCALE * (1 + lift * 1.6);
  return (
    <g>
      <g
        transform={`translate(${(u.x + SHADOW_OFFSET.x + lift * 320).toFixed(1)} ${(u.y + SHADOW_OFFSET.y + lift * 380).toFixed(1)}) rotate(${deg(u.heading)}) scale(${(UNIT_SCALE * (1 - lift * 0.3)).toFixed(3)})`}
        fill={C.ink}
        fillOpacity={0.26 * (1 - lift * 0.6)}
      >
        <Shadow />
      </g>
      <g transform={`translate(${u.x.toFixed(1)} ${u.y.toFixed(1)}) rotate(${deg(u.heading)}) scale(${scale.toFixed(3)})`}>
        <UnitArt id={id} kind={kind} frame={frame} />
      </g>
    </g>
  );
};

/** Dust thrown up behind moving vehicles. */
const Dust: FC<{frame: number}> = ({frame}) => {
  const puffs: ReactNode[] = [];
  for (const u of UNITS) {
    const base = Math.floor(frame / 4) * 4;
    for (let k = 0; k < 6; k++) {
      const tf = base - k * 4;
      if (!alive(u.id, tf) || tf < T.touchdown) continue;
      const s = unit(u.id, tf);
      if (s.speed < 2.5) continue;
      const back = u.kind === 'scout' ? 50 : 72;
      for (const side of [-1, 1]) {
        const x = s.x - Math.cos(s.heading) * back - Math.sin(s.heading) * side * 34;
        const y = s.y - Math.sin(s.heading) * back + Math.cos(s.heading) * side * 34;
        puffs.push(
          <g key={`${u.id}${tf}${side}`} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
            <DustPuff age={frame - tf} seed={tf + side} />
          </g>,
        );
      }
    }
  }
  return <>{puffs}</>;
};

/** Faint tread tracks behind the ground vehicles. */
const Tracks: FC<{frame: number}> = ({frame}) => (
  <g fill="none" stroke={C.ink} strokeOpacity={0.12} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round">
    {UNITS.filter((u) => u.kind !== 'enemy').map((u) => {
      const from = Math.max(T.touchdown, u.from ?? 0, frame - 420);
      if (frame - from < 8) return null;
      return [-1, 1].map((side) => {
        const pts: string[] = [];
        for (let f = from; f <= frame; f += 6) {
          const s = unit(u.id, f);
          const w = u.kind === 'scout' ? 36 : 40;
          pts.push(`${(s.x - Math.sin(s.heading) * side * w).toFixed(1)},${(s.y + Math.cos(s.heading) * side * w).toFixed(1)}`);
        }
        return <polyline key={`${u.id}${side}`} points={pts.join(' ')} />;
      });
    })}
  </g>
);

const at = (p: Vec, child: ReactNode, key?: string | number) => (
  <g key={key} transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`}>
    {child}
  </g>
);

/** Screen shake from the touchdown and the big explosions. */
function shake(frame: number): Vec {
  let amp = 0;
  const td = frame - T.touchdown;
  if (td >= 0 && td < 18) amp += 22 * (1 - td / 18);
  for (const b of BLASTS) {
    const age = frame - b.f;
    if (b.size > 1 && age >= 0 && age < 14) amp += 12 * (1 - age / 14);
  }
  return {x: (noise(frame * 0.9, 1) - 0.5) * 2 * amp, y: (noise(frame * 0.9, 2) - 0.5) * 2 * amp};
}

const Game: FC<FrameProps> = ({frame, width, height}) => {
  const cam = camera(frame);
  const sh = shake(frame);
  const z = cam.zoom;
  const view: View = {
    x0: cam.x - width / 2 / z,
    y0: cam.y - height / 2 / z,
    x1: cam.x + width / 2 / z,
    y1: cam.y + height / 2 / z,
  };
  const toScreen = (p: Vec): Vec => ({x: width / 2 + (p.x - cam.x) * z + sh.x, y: height / 2 + (p.y - cam.y) * z + sh.y});
  const lift = dropHeight(frame);
  const build = buildProgress(frame);
  const door = Math.max(0, Math.min(1, (frame - (T.buildDone - 12)) / 10)) * (1 - Math.max(0, Math.min(1, (frame - 950) / 12)));
  const mined = Math.max(0, Math.min(1, (frame - 800) / 160));

  const ground = UNITS.filter((u) => alive(u.id, frame) && u.id !== 'player');
  const underBase = ground.filter((u) => u.id === 'tank' && frame < T.buildDone + 30);
  const onTop = ground.filter((u) => !underBase.includes(u));

  const selected = COMMANDS.filter((c) => frame >= c.select && frame < c.dest + 24);
  const orders = COMMANDS.filter((c) => frame >= c.dest && frame < c.arrive + 12);
  const a = aim(frame);
  const locked = selected.some((c) => frame < c.choose + 4);

  return (
    <>
      <rect width={width} height={height} fill={C.cream} />
      <g transform={`translate(${(width / 2 + sh.x).toFixed(1)} ${(height / 2 + sh.y).toFixed(1)}) scale(${z.toFixed(4)}) translate(${(-cam.x).toFixed(1)} ${(-cam.y).toFixed(1)})`}>
        <Terrain view={view} mined={mined} />
        {at({x: 0, y: 0}, <Pad />)}
        <Tracks frame={frame} />
        {UNITS.filter((u) => u.dies !== undefined && frame >= u.dies).map((u) => at(unit(u.id, u.dies!), <Wreck seed={hash(u.dies!) * 1000} />, u.id))}
        {underBase.map((u) => (
          <Placed key={u.id} id={u.id} kind={u.kind} frame={frame} />
        ))}
        {at(BASE, <Base door={door} frame={frame} build={build} />)}
        {/* order lines from each unit to its destination */}
        {orders.map((c, i) => {
          const u = unit(c.unit, frame);
          const fade = 1 - Math.max(0, (frame - c.arrive) / 12);
          return (
            <g key={i} strokeOpacity={fade} fill="none" strokeLinecap="round">
              <line x1={u.x} y1={u.y} x2={c.to.x} y2={c.to.y} stroke={C.ink} strokeWidth={12} strokeOpacity={0.35 * fade} />
              <line x1={u.x} y1={u.y} x2={c.to.x} y2={c.to.y} stroke={C.amber} strokeWidth={6} strokeDasharray="4 22" strokeDashoffset={-frame * 2} />
            </g>
          );
        })}
        <Dust frame={frame} />
        {at(BEACON, <Beacon t={frame - T.beacon} />)}
        {at(unit('player', frame), <LandingBurn h={lift} frame={frame} />)}
        {at(unit('player', frame), <TouchdownDust age={frame - T.touchdown} />)}
        {onTop.map((u) => (
          <Placed key={u.id} id={u.id} kind={u.kind} frame={frame} />
        ))}
        <Placed id="player" kind="player" frame={frame} lift={lift} />
        {SHOTS.map((s, i) => {
          const age = frame - s.f;
          if (age < 0 || age >= SHELL_FRAMES) return null;
          const from = unit(s.from, s.f);
          const to = shotEnd(s);
          const u = age / SHELL_FRAMES;
          const p = {x: from.x + (to.x - from.x) * u, y: from.y + (to.y - from.y) * u};
          return at(p, <Shell dir={Math.atan2(to.y - from.y, to.x - from.x)} enemy={s.from.startsWith('e')} />, i);
        })}
        {BLASTS.map((b, i) => at(b, <Blast age={frame - b.f} size={b.size} seed={i * 7 + 3} />, i))}
        {orders.map((c, i) => at(c.to, <OrderMarker t={frame - c.dest} />, i))}
        {selected.map((c, i) => at(unit(c.unit, frame), <SelectBrackets t={frame - c.select} r={c.unit === 'harvester' ? 120 : 100} />, i))}
      </g>
      <Hud frame={frame} cam={cam} toScreen={toScreen} aimScreen={toScreen(a)} locked={locked} />
    </>
  );
};

export const CommandSeatFrame: FC<FrameProps> = (props) => {
  const {frame, width, height} = props;
  let content: ReactNode;
  if (frame < T.titleEnd) content = <TitlePoster frame={frame} width={width} height={height} />;
  else if (frame < T.endWipe) content = <Game {...props} />;
  else content = <EndPoster frame={frame - T.endWipe} width={width} height={height} />;
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <defs>
        <Halftones />
      </defs>
      {content}
      <Wipe frame={frame} at={T.titleEnd} width={width} height={height} />
      <Wipe frame={frame} at={T.endWipe} width={width} height={height} />
    </svg>
  );
};
