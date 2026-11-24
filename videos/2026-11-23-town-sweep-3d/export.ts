// Writes the level as JSON for Blender (the town) and Godot (the playback).
// Positions stay in the game's world units (a 1000 x 1000 square, y pointing
// down the screen); the 3D side converts them.

import {mkdirSync, writeFileSync} from 'node:fs';
import {dirname} from 'node:path';
import {ARRIVALS, CLEAR_FRAME, HITS, ITEMS, KILLS, SHOTS, SPEC, TICKS, UNIT_SCALE, WAVES} from '../../lib/town-sweep/sim';
import {FPS, INTRO_FRAMES} from '../../lib/town-sweep/timeline';
import {BLOCKS, CENTER, RING, ROADS, ROAD_HALF, SIDEWALK, WORLD} from '../../lib/town-sweep/town';
import {LEVEL_JSON} from './paths';

const KIND = {player: 0, buggy: 1, tank: 2} as const;
const r2 = (v: number) => Math.round(v * 100) / 100;
const r4 = (v: number) => Math.round(v * 10000) / 10000;

export function exportLevel(): string {
  const level = {
    fps: FPS,
    introFrames: INTRO_FRAMES,
    clearFrame: CLEAR_FRAME,
    duration: TICKS.length,
    unitScale: UNIT_SCALE,
    town: {world: WORLD, roads: ROADS, roadHalf: ROAD_HALF, sidewalk: SIDEWALK, center: CENTER, ring: RING, blocks: BLOCKS},
    radius: {player: SPEC.player.radius, buggy: SPEC.buggy.radius, tank: SPEC.tank.radius},
    waves: WAVES.map((w) => w.frame),
    /** Per tick: units as [id, kind (0 player, 1 buggy, 2 tank), x, y, heading, turret, tread, lastHit, lastShot]. */
    ticks: TICKS.map((t) => ({
      u: t.units.map((u) => [u.id, KIND[u.kind], r2(u.x), r2(u.y), r4(u.heading), r4(u.turret), r2(u.tread), u.lastHit, u.lastShot]),
      /** Bullets as [id, owner (0 player, 1 enemy), x, y, angle, power (0/1)]. */
      b: t.bullets.map((b) => [b.id, b.owner === 'player' ? 0 : 1, r2(b.x), r2(b.y), r4(b.angle), b.power ? 1 : 0]),
      rapid: t.rapid,
      triple: t.triple,
    })),
    shots: SHOTS.map((s) => ({...s, x: r2(s.x), y: r2(s.y), angle: r4(s.angle)})),
    hits: HITS.map((h) => ({...h, x: r2(h.x), y: r2(h.y)})),
    kills: KILLS.map((k) => ({...k, x: r2(k.x), y: r2(k.y), heading: r4(k.heading), turret: r4(k.turret)})),
    arrivals: ARRIVALS,
    items: ITEMS.map((i) => ({...i, x: r2(i.x), y: r2(i.y)})),
  };
  mkdirSync(dirname(LEVEL_JSON), {recursive: true});
  writeFileSync(LEVEL_JSON, JSON.stringify(level));
  return LEVEL_JSON;
}
