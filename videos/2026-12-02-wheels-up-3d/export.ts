// Writes the scene as JSON for Blender (the world) and Godot (the playback):
// the map and its colours, the vehicles and their looks, the camera and every
// vehicle's pose for each frame, and the events. Positions stay in world
// units; Blender and Godot multiply by S.

import {mkdirSync, writeFileSync} from 'node:fs';
import {dirname} from 'node:path';
import {hash} from '../../lib/random';
import {JET_LOOK, JET_SIZE} from '../../lib/topdown/aircraft';
import {CAR_SIZE, JEEP_LOOK, MP_LIGHTS, MUSCLE_LOOK, POLICE_LIGHTS} from '../../lib/topdown/cars';
import {CAR_COLORS, ROOF_COLORS} from '../../lib/topdown/town';
import {C} from '../../lib/wheels-up/palette';
import {SKIDS} from '../../lib/wheels-up/skids';
import {BLAST, BLASTS, CAR, FPS, MOVERS, T, driver, pose} from '../../lib/wheels-up/timeline';
import {
  APRON,
  BASE_BUILDINGS,
  BASE_ROAD_Y,
  BEACH_Y,
  BEACONS,
  BLOCKS,
  BOOM,
  CITY,
  CLOUDS,
  FENCE,
  FIELDS,
  FUEL_TRUCK,
  GATE,
  HANGARS,
  JET_PARK,
  LANE,
  MP_POST,
  ROAD_HALF,
  RUNWAY,
  SCRUB,
  SEA_Y,
  SIDEWALK,
  STREET_X,
  STREET_Y,
  TAXIWAY,
  TOWER,
} from '../../lib/wheels-up/world';
import {SCENE_JSON} from './paths';
import {ALT_3D, FIRST, LAST, S, braking, buildingHeight, camera, jet3, live, wrecked} from './world';

const r1 = (v: number) => Math.round(v * 10) / 10;
const r4 = (v: number) => Math.round(v * 10000) / 10000;

const withHeight = <B extends {height: number; roof: string; w: number; h: number}>(b: B) => ({...b, h3: r1(buildingHeight(b as never))});

export function exportScene(): string {
  const frames = [];
  for (let f = FIRST; f <= LAST; f++) {
    const c = camera(f);
    const j = jet3(f);
    const d = driver(f);
    const movers = MOVERS.filter((m) => live(m, f)).map((m) => {
      const p = pose(m, f);
      return [m.id, r1(p.x), r1(p.y), r4(p.heading), braking(m, f) ? 1 : 0, m.lights ? m.lights(f) : 1, wrecked(m.id, f) ? 1 : 0];
    });
    frames.push({
      c: [r1(c.pos.x), r1(c.pos.y), r1(c.pos.h), r1(c.look.x), r1(c.look.y), r1(c.look.h), c.fov],
      m: movers,
      j: [r1(j.x), r1(j.y), r1(j.h), r4(j.heading), r4(j.pitch), r4(j.roll), r4(j.burner), r4(j.canopy), j.pilot ? 1 : 0, r4(j.gear)],
      d: d ? [r1(d.x), r1(d.y), r4(d.heading), r4(d.stride)] : null,
      // The driver's door swings open as they get out.
      door: f >= T.outOfCar - 2 && f < T.outOfCar + 14 ? r4(Math.min(1, (f - T.outOfCar + 2) / 5) * (1 - Math.max(0, (f - T.outOfCar - 8) / 6))) : 0,
    });
  }
  const scene = {
    S,
    fps: FPS,
    first: FIRST,
    last: LAST,
    T,
    altitude: ALT_3D,
    colors: {...C, roofs: ROOF_COLORS, cars: CAR_COLORS},
    looks: {muscle: MUSCLE_LOOK, jeep: JEEP_LOOK, jet: JET_LOOK, policeLights: POLICE_LIGHTS, mpLights: MP_LIGHTS},
    sizes: {...CAR_SIZE, jet: JET_SIZE},
    city: {
      rect: CITY,
      streetX: STREET_X,
      streetY: STREET_Y,
      roadHalf: ROAD_HALF,
      lane: LANE,
      sidewalk: SIDEWALK,
      baseRoadY: BASE_ROAD_Y,
      blocks: BLOCKS.map((b) => ({...b, buildings: b.buildings.map(withHeight)})),
    },
    coast: {beachY: BEACH_Y, seaY: SEA_Y},
    base: {
      fence: FENCE,
      gate: GATE,
      boom: BOOM,
      apron: APRON,
      runway: RUNWAY,
      taxiway: TAXIWAY,
      buildings: BASE_BUILDINGS.map(withHeight),
      hangars: HANGARS.map((h) => h.seed),
      mpPost: MP_POST.seed,
      tower: TOWER,
      jetPark: JET_PARK,
      fuelTruck: FUEL_TRUCK,
      beacons: BEACONS,
    },
    fields: FIELDS,
    scrub: SCRUB,
    // Clouds float between 2900 and 3600 units up, above the jet's cruise, so they sit on the horizon instead of filling the view.
    clouds: CLOUDS.map((c) => ({...c, h: r1(2900 + hash(c.seed, 5) * 700)})),
    skids: SKIDS.map((s) => [s.f, r1(s.ax), r1(s.ay), r1(s.bx), r1(s.by)]),
    movers: MOVERS.map((m) => ({id: m.id, kind: m.kind, color: m.color ?? null})),
    blast: {...BLAST, at: BLASTS[0]},
    carStart: {x: r1(pose(CAR, FIRST).x), y: r1(pose(CAR, FIRST).y)},
    frames,
  };
  mkdirSync(dirname(SCENE_JSON), {recursive: true});
  writeFileSync(SCENE_JSON, JSON.stringify(scene));
  return SCENE_JSON;
}

if (process.argv[1]?.endsWith('export.ts')) console.log(`wrote ${exportScene()}`);
