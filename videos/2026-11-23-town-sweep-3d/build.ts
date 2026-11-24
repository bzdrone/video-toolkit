// Builds Town sweep 3D's picture: the level as JSON, then the models in
// Blender, then the frames in Godot. `npm run render` then layers the HUD over
// those frames and adds the soundtrack.
//
//   npx tsx videos/2026-11-23-town-sweep-3d/build.ts              every frame
//   npx tsx videos/2026-11-23-town-sweep-3d/build.ts 0,330,876    a few frames
//   npx tsx videos/2026-11-23-town-sweep-3d/build.ts 300-360      a range
//
// Godot opens a small preview window while it renders.

import {spawnSync} from 'node:child_process';
import {existsSync, rmSync} from 'node:fs';
import {resolve} from 'node:path';
import {FORMATS} from '../../lib/video';
import {DURATION_FRAMES} from '../../lib/town-sweep/sim';
import {exportLevel} from './export';
import {ASSETS, BLENDER, GODOT, GODOT_FRAMES, HERE, framePath} from './paths';

const FORMAT = 'wide';

function run(label: string, cmd: string, args: string[]): void {
  console.log(`\n== ${label}`);
  const started = Date.now();
  const r = spawnSync(cmd, args, {stdio: 'inherit'});
  if (r.error) throw new Error(`${label}: could not start ${cmd} (${r.error.message}). Set the BLENDER or GODOT environment variable.`);
  if (r.status !== 0) throw new Error(`${label} failed with exit code ${r.status}`);
  console.log(`== ${label}: ${((Date.now() - started) / 1000).toFixed(1)}s`);
}

function frameList(spec: string): number[] {
  if (spec === 'all') return Array.from({length: DURATION_FRAMES}, (_, f) => f);
  if (spec.includes('-')) {
    const [a, b] = spec.split('-').map(Number);
    return Array.from({length: b - a + 1}, (_, k) => a + k);
  }
  return spec.split(',').map(Number);
}

const spec = process.argv[2] ?? 'all';
const level = exportLevel();
console.log(`level: ${level}`);

run('Blender: models', BLENDER, ['-b', '--factory-startup', '--python', resolve(HERE, 'blender/build_assets.py'), '--', level, ASSETS]);

const out = resolve(GODOT_FRAMES, FORMAT);
if (spec === 'all') rmSync(out, {recursive: true, force: true});
const {width, height} = FORMATS[FORMAT];
run('Godot: frames', GODOT, [
  '--path',
  resolve(HERE, 'godot'),
  '--',
  `--level=${level}`,
  `--assets=${ASSETS}`,
  `--out=${out}`,
  `--frames=${spec}`,
  `--size=${width}x${height}`,
]);

// Godot reports script errors without failing, so check the frames arrived.
const missing = frameList(spec).filter((f) => !existsSync(framePath(FORMAT, f)));
if (missing.length) throw new Error(`Godot didn't write ${missing.length} frames (first: ${missing[0]}). Check its output above.`);
console.log(`\nframes in ${out}`);
