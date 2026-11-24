// Writes the scene as JSON for Blender (the terrain) and Godot (the playback):
// the terrain grid, rocks and crystals, every unit's pose and the camera for
// each frame, and the events (shots, blasts, dust, orders). Positions stay in
// world units; Blender and Godot multiply by S.

import {mkdirSync, writeFileSync} from 'node:fs';
import {dirname} from 'node:path';
import {
  BASE,
  BEACON,
  BLASTS,
  COMMANDS,
  FPS,
  SHELL_FRAMES,
  SHOTS,
  T,
  UNITS,
  alive,
  shotEnd,
  unit,
} from '../../lib/command-seat/timeline';
import {C} from '../../lib/command-seat/palette';
import {ORE_CRYSTALS, crystalsLeft} from '../../lib/command-seat/terrain';
import {interpolate} from '../../lib/anim';
import {hash} from '../../lib/random';
import {SCENE_JSON} from './paths';
import {
  DROP_ALT,
  FIRST,
  GRID,
  LAST,
  ROCKS,
  S,
  UNIT_SCALE,
  camera,
  flashOf,
  height,
  pose,
  present,
  tone,
  turretOf,
} from './world';

const r1 = (v: number) => Math.round(v * 10) / 10;
const r4 = (v: number) => Math.round(v * 10000) / 10000;

/** Barrel length and height per kind, in the models' art units (before UNIT_SCALE). */
const MUZZLE: Record<string, {len: number; h: number}> = {
  player: {len: 92, h: 58},
  scout: {len: 66, h: 46},
  tank: {len: 110, h: 56},
  enemy: {len: 98, h: 54},
  harvester: {len: 0, h: 40},
};

const kindOf = (id: string) => UNITS.find((u) => u.id === id)!.kind;

function muzzle(id: string, f: number) {
  const p = pose(id, f);
  const m = MUZZLE[kindOf(id)];
  const a = p.heading + turretOf(id, f);
  return {x: p.x + Math.cos(a) * m.len * UNIT_SCALE, y: p.y + Math.sin(a) * m.len * UNIT_SCALE, h: p.h + m.h * UNIT_SCALE};
}

export function exportScene(): string {
  const nx = Math.round((GRID.x1 - GRID.x0) / GRID.step) + 1;
  const ny = Math.round((GRID.y1 - GRID.y0) / GRID.step) + 1;
  const heights: number[] = [];
  const tones: number[] = [];
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const x = GRID.x0 + i * GRID.step;
      const y = GRID.y0 + j * GRID.step;
      heights.push(r1(height(x, y)));
      tones.push(tone(x, y));
    }
  }

  const frames = [];
  for (let f = FIRST; f <= LAST; f++) {
    const c = camera(f);
    const units: Record<string, number[]> = {};
    for (const u of UNITS) {
      if (!present(u.id, f)) continue;
      const p = pose(u.id, f);
      units[u.id] = [r1(p.x), r1(p.y), r1(p.h), r4(p.heading), r4(p.pitch), r4(p.roll), r4(turretOf(u.id, f)), r4(flashOf(u.id, f))];
    }
    frames.push({
      f,
      cam: [r1(c.pos.x), r1(c.pos.y), r1(c.pos.h), r1(c.look.x), r1(c.look.y), r1(c.look.h), c.fov],
      u: units,
      /** The factory door (0 shut .. 1 open) and the build (0..1), as in the 2D video. */
      door: r4(
        Math.max(0, Math.min(1, (f - (T.buildDone - 12)) / 10)) * (1 - Math.max(0, Math.min(1, (f - 950) / 12))),
      ),
      build: r4(Math.max(0, Math.min(1, (f - T.build) / (T.buildDone - T.build)))),
      /** The harvester's hopper (0..1) and its scoop's dig phase. */
      load: r4(Math.max(0, Math.min(1, (f - 790) / 170))),
      dig: f > 790 && f < 960 ? r4(f * 0.7) : 0,
      /** The flash when the player is hit. */
      hit: r4(interpolate(f - (1330 + SHELL_FRAMES), [0, 3, 14], [0, 1, 0])),
    });
  }

  // Dust kicked up behind moving vehicles, sampled every 4 frames as in 2D.
  const dust = [];
  for (const u of UNITS) {
    for (let f = Math.max(T.touchdown, FIRST); f <= LAST; f += 4) {
      if (!alive(u.id, f)) continue;
      const s = unit(u.id, f);
      if (s.speed < 2.5) continue;
      const back = (u.kind === 'scout' ? 50 : 72) * UNIT_SCALE;
      for (const side of [-1, 1]) {
        const x = s.x - Math.cos(s.heading) * back - Math.sin(s.heading) * side * 34 * UNIT_SCALE;
        const y = s.y - Math.sin(s.heading) * back + Math.cos(s.heading) * side * 34 * UNIT_SCALE;
        dust.push([f, r1(x), r1(y), r1(height(x, y)), Math.round(hash(f, side, u.id.length) * 1000)]);
      }
    }
  }

  // Tread tracks behind the friendly vehicles: [frame, x, y, heading].
  const tracks: Record<string, number[][]> = {};
  for (const u of UNITS) {
    if (u.kind === 'enemy') continue;
    const pts = [];
    for (let f = Math.max(T.touchdown, u.from ?? 0); f <= LAST; f += 3) {
      const s = unit(u.id, f);
      pts.push([f, r1(s.x), r1(s.y), r4(s.heading)]);
    }
    tracks[u.id] = pts;
  }

  const ground = (x: number, y: number) => ({x: r1(x), y: r1(y), h: r1(height(x, y))});
  const mined = (f: number) => Math.max(0, Math.min(1, (f - 800) / 160));
  const scene = {
    fps: FPS,
    /** The 2D video's poster palette; Blender names materials after it and Godot shades with it. */
    palette: C,
    S,
    unitScale: UNIT_SCALE,
    first: FIRST,
    last: LAST,
    dropAlt: DROP_ALT,
    t: {touchdown: T.touchdown, build: T.build, buildDone: T.buildDone, beacon: T.beacon, blips: T.blips},
    grid: {x0: GRID.x0, y0: GRID.y0, step: GRID.step, nx, ny, h: heights, tone: tones},
    rocks: ROCKS.map((r) => ({...ground(r.x, r.y), r: r1(r.r), seed: r.seed})),
    crystals: ORE_CRYSTALS.map((c) => {
      let gone = 99999;
      for (let f = 0; f <= LAST; f++) if (crystalsLeft(mined(f)) <= c.k) {
        gone = f;
        break;
      }
      return {...ground(c.x, c.y), s: r1(c.s), k: c.k, gone};
    }),
    base: ground(BASE.x, BASE.y),
    pad: ground(0, 0),
    beacon: ground(BEACON.x, BEACON.y),
    units: UNITS.map((u) => ({id: u.id, kind: u.kind, dies: u.dies ?? null})),
    frames,
    shots: SHOTS.map((s) => {
      const end = shotEnd(s);
      const to = s.hit ? {...end, h: pose(s.to, s.f + SHELL_FRAMES).h + 40 * UNIT_SCALE} : {...end, h: height(end.x, end.y)};
      const from = muzzle(s.from, s.f);
      return {f: s.f, frames: SHELL_FRAMES, enemy: s.from.startsWith('e'), from: [r1(from.x), r1(from.y), r1(from.h)], to: [r1(to.x), r1(to.y), r1(to.h)]};
    }),
    blasts: BLASTS.map((b) => ({f: b.f, ...ground(b.x, b.y), size: b.size})),
    dust,
    tracks,
    commands: COMMANDS.map((c) => ({unit: c.unit, select: c.select, dest: c.dest, arrive: c.arrive, to: ground(c.to.x, c.to.y)})),
  };
  mkdirSync(dirname(SCENE_JSON), {recursive: true});
  writeFileSync(SCENE_JSON, JSON.stringify(scene));
  return SCENE_JSON;
}
