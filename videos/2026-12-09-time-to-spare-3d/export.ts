// Writes the scene as JSON for Blender (the stages and models) and Godot (the
// playback): each stage's road and scenery, the colours, and for every frame
// the camera, the car, its spray and which clip is on screen, plus the tyre
// tracks and the blast. Positions stay in world units; Blender and Godot
// multiply by S.

import {mkdirSync, writeFileSync} from 'node:fs';
import {dirname} from 'node:path';
import {CAR_SIZE} from '../../lib/topdown/cars';
import {RALLY_LOOK, RALLY_SIZE} from '../../lib/topdown/rally';
import type {Building} from '../../lib/topdown/town';
import {C} from '../../lib/time-to-spare/palette';
import {LAKE, STAGES, type Stage} from '../../lib/time-to-spare/stages';
import {TRACK_KIND} from '../../lib/time-to-spare/tracks';
import {GRAVEL_SCENERY, ICE_SCENERY, TARMAC_SCENERY, type Tree} from '../../lib/time-to-spare/world';
import {SCENE_JSON} from './paths';
import {BLASTS, CLIPS, FIRST, LAST, S, T, TRACK_SEGS, TRACK_STYLE, TRUCK, WHEEL_R, camera, car3, clipFor, puffs} from './world';

/** Heights in 3D, in world units. The 2D art only implied them with shadows. */
export const buildingHeight = (b: Building) => 30 + b.height * 1.6;
export const pineHeight = (t: Tree) => t.r * 4;
export const treeHeight = (t: Tree) => t.r * 2.25;

const r1 = (v: number) => Math.round(v * 10) / 10;
const r3 = (v: number) => Math.round(v * 1000) / 1000;
const pt = <P extends {x: number; y: number}>(p: P) => ({...p, x: r1(p.x), y: r1(p.y)});

/** The road's centre line every 6 units: x, y and heading. */
function samples(s: Stage) {
  const out: number[][] = [];
  for (let d = 0; d <= s.route.len; d += 6) {
    const p = s.route.at(d);
    out.push([r1(p.x), r1(p.y), r3(p.heading)]);
  }
  return out;
}

function stage(s: Stage, extra: object) {
  const f = s.route.at(s.finishD);
  return {surface: s.surface, half: s.half, len: r1(s.route.len), finishD: r1(s.finishD), finish: {x: r1(f.x), y: r1(f.y), heading: r3(f.heading)}, samples: samples(s), ...extra};
}

export function exportScene(): string {
  const frames = [];
  for (let f = FIRST; f <= LAST; f++) {
    const c = clipFor(f);
    const cam = camera(f);
    const car = car3(c, f);
    frames.push({
      k: CLIPS.indexOf(c),
      c: [r1(cam.pos.x), r1(cam.pos.y), r1(cam.pos.h), r1(cam.look.x), r1(cam.look.y), r1(cam.look.h), cam.fov],
      car: [r1(car.x), r1(car.y), r3(car.heading), r3(car.steer), r3(car.spin), r3(car.roll), r3(car.pitch), car.braking ? 1 : 0, r3(car.buried), car.lamps ? 1 : 0, r3(car.dirt)],
      p: puffs(c, f).flatMap(([x, y, h, r, a, k]) => [r1(x), r1(y), r1(h), r1(r), r3(a), k]),
    });
  }
  const [TARMAC, GRAVEL, ICE] = STAGES;
  const T3 = TARMAC_SCENERY;
  const G3 = GRAVEL_SCENERY;
  const I3 = ICE_SCENERY;
  const withH = (b: Building) => ({...pt(b), h3: r1(buildingHeight(b))});
  const scene = {
    S,
    clips: CLIPS.map((c) => ({id: c.id, surface: c.stage.surface, tyre: c.tyre})),
    first: FIRST,
    last: LAST,
    T,
    colors: C,
    stages: {
      tarmac: stage(TARMAC, {
        bounds: T3.bounds,
        patches: T3.patches.map(pt),
        fields: T3.fields.map(pt),
        kerbs: T3.kerbs,
        houses: T3.houses.map(withH),
        trees: T3.trees.map(pt),
        crowds: T3.crowds.map((c) => ({...c, people: c.people.map(pt)})),
        finishColor: T3.finishColor,
      }),
      gravel: stage(GRAVEL, {
        bounds: G3.bounds,
        patches: G3.patches.map(pt),
        stones: G3.stones.map(pt),
        pines: G3.pines.map(pt),
        rocks: G3.rocks.map(pt),
        crowds: G3.crowds.map((c) => ({...c, people: c.people.map(pt)})),
        finishColor: G3.finishColor,
      }),
      ice: stage(ICE, {
        bounds: I3.bounds,
        patches: I3.patches.map(pt),
        lake0: r1(I3.lake0),
        lake1: r1(I3.lake1),
        icePatches: I3.icePatches.map(pt),
        lumps: I3.lumps.map(pt),
        poles: I3.poles.map(pt),
        pines: I3.pines.map(pt),
        rocks: I3.rocks.map(pt),
        hut: I3.hut,
        board: pt(I3.board),
        triangle: pt(I3.triangle),
        truckSlide: I3.truckSlide,
        crowds: I3.crowds.map((c) => ({...c, people: c.people.map(pt)})),
        finishColor: I3.finishColor,
      }),
    },
    lake: LAKE,
    truck: {...TRUCK, size: CAR_SIZE.fuel},
    rally: {look: RALLY_LOOK, size: RALLY_SIZE, wheel: WHEEL_R},
    blast: BLASTS[0],
    tracks: {
      styles: CLIPS.map((c) => TRACK_STYLE[TRACK_KIND[c.id]]),
      segs: TRACK_SEGS.map(([k, f, ax, ay, bx, by]) => [k, f, r1(ax), r1(ay), r1(bx), r1(by)]),
    },
    frames,
  };
  mkdirSync(dirname(SCENE_JSON), {recursive: true});
  writeFileSync(SCENE_JSON, JSON.stringify(scene));
  return SCENE_JSON;
}

if (process.argv[1]?.endsWith('export.ts')) console.log(`wrote ${exportScene()}`);
