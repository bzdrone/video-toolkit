// Builds Wheels Up 3D's picture: the scene as JSON, then the models in
// Blender, then the frames in Godot. `npm run render` then layers the HUD over
// those frames and adds the soundtrack.
//
//   npx tsx videos/2026-12-02-wheels-up-3d/build.ts                every 3D frame
//   npx tsx videos/2026-12-02-wheels-up-3d/build.ts 330,600,934     a few frames
//   npx tsx videos/2026-12-02-wheels-up-3d/build.ts 300-360        a range
//   ... --no-models                                                   reuse the models already built
//
// Godot opens a small preview window while it renders.

import {spawnSync} from 'node:child_process';
import {existsSync, rmSync} from 'node:fs';
import {resolve} from 'node:path';
import {exportScene} from './export';
import {ASSETS, BLENDER, GODOT, GODOT_FRAMES, HERE, framePath} from './paths';
import {FIRST, LAST} from './world';

function run(label: string, cmd: string, args: string[]): void {
  console.log(`\n== ${label}`);
  const started = Date.now();
  const r = spawnSync(cmd, args, {encoding: 'utf8', maxBuffer: 64 * 1024 * 1024});
  if (r.error) throw new Error(`${label}: could not start ${cmd} (${r.error.message}). Set the BLENDER or GODOT environment variable.`);
  const out = `${r.stdout ?? ''}${r.stderr ?? ''}`;
  process.stdout.write(out);
  if (r.status !== 0) throw new Error(`${label} failed with exit code ${r.status}`);
  // Blender and Godot report script and shader errors without failing.
  const error = out.split('\n').find((l) => /SCRIPT ERROR|SHADER ERROR|Parse Error|Traceback|^Error:/.test(l));
  if (error) throw new Error(`${label} reported an error: ${error.trim()}`);
  console.log(`== ${label}: ${((Date.now() - started) / 1000).toFixed(1)}s`);
}

function frameList(spec: string): number[] {
  if (spec === 'all') return Array.from({length: LAST - FIRST + 1}, (_, k) => FIRST + k);
  if (spec.includes('-')) {
    const [a, b] = spec.split('-').map(Number);
    return Array.from({length: b - a + 1}, (_, k) => a + k);
  }
  return spec.split(',').map(Number);
}

const args = process.argv.slice(2);
const spec = args.find((a) => !a.startsWith('--')) ?? 'all';
const frames = frameList(spec);
const outside = frames.filter((f) => f < FIRST || f > LAST);
if (outside.length) throw new Error(`3D frames run from ${FIRST} to ${LAST}; the rest are the title and end cards. Not in range: ${outside.join(', ')}`);

const scene = exportScene();
console.log(`scene: ${scene}`);

if (!args.includes('--no-models')) {
  run('Blender: models', BLENDER, ['-b', '--factory-startup', '--python', resolve(HERE, 'blender/build_assets.py'), '--', scene, ASSETS]);
}

if (spec === 'all') rmSync(GODOT_FRAMES, {recursive: true, force: true});
run('Godot: frames', GODOT, [
  '--path',
  resolve(HERE, 'godot'),
  '--',
  `--scene=${scene}`,
  `--assets=${ASSETS}`,
  `--out=${GODOT_FRAMES}`,
  `--frames=${spec === 'all' ? `${FIRST}-${LAST}` : spec}`,
  '--size=1920x1080',
]);

// Godot reports script errors without failing, so check the frames arrived.
const missing = frames.filter((f) => !existsSync(framePath(f)));
if (missing.length) throw new Error(`Godot didn't write ${missing.length} frames (first: ${missing[0]}). Check its output above.`);
console.log(`\nframes in ${GODOT_FRAMES}`);
