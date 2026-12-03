// The 3D pipeline shared by the 3D videos: TypeScript writes the scene as
// JSON, Blender builds the models (`blender/build_assets.py` in the video),
// and Godot plays the scene back to PNG frames (`godot/` in the video), which
// the video's frame component draws with its HUD over them.
//
// A video's build.ts calls `build3d()`; its video.tsx reads frames with
// `godotFrame()`. See lib/3d/README.md.

import {spawnSync} from 'node:child_process';
import {cpSync, existsSync, readFileSync, rmSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const LIB = dirname(fileURLToPath(import.meta.url));
export const ROOT = resolve(LIB, '../..');

/** Tool locations; override with the BLENDER and GODOT environment variables. */
export const BLENDER = process.env.BLENDER ?? 'blender';
export const GODOT = process.env.GODOT ?? 'godot';

export type Paths3D = {
  /** Everything generated for the video, under renders/ (ignored by Git). */
  out: string;
  /** The scene as JSON, written by the video's export. */
  data: string;
  /** Models built by Blender: one glTF binary and one .blend file per model. */
  assets: string;
  /** Frames rendered by Godot: `f0000.png`. */
  frames: string;
  framePath: (frame: number) => string;
};

/** Where a video's generated files go: `renders/<slug>/data/<data>`, `assets/` and `<frames>/`. */
export function paths3d(slug: string, {data = 'scene.json', frames = 'godot'} = {}): Paths3D {
  const out = resolve(ROOT, 'renders', slug);
  const framesDir = resolve(out, frames);
  return {
    out,
    data: resolve(out, 'data', data),
    assets: resolve(out, 'assets'),
    frames: framesDir,
    framePath: (frame) => resolve(framesDir, `f${String(frame).padStart(4, '0')}.png`),
  };
}

/** Runs Blender or Godot, and fails on a non-zero exit or any error line, since both report script and shader errors without failing. */
export function runTool(label: string, cmd: string, args: string[]): void {
  console.log(`\n== ${label}`);
  const started = Date.now();
  const r = spawnSync(cmd, args, {encoding: 'utf8', maxBuffer: 64 * 1024 * 1024});
  if (r.error) throw new Error(`${label}: could not start ${cmd} (${r.error.message}). Set the BLENDER or GODOT environment variable.`);
  const out = `${r.stdout ?? ''}${r.stderr ?? ''}`;
  process.stdout.write(out);
  if (r.status !== 0) throw new Error(`${label} failed with exit code ${r.status}`);
  const error = out.split('\n').find((l) => /SCRIPT ERROR|SHADER ERROR|Parse Error|Traceback|^Error:/.test(l));
  if (error) throw new Error(`${label} reported an error: ${error.trim()}`);
  console.log(`== ${label}: ${((Date.now() - started) / 1000).toFixed(1)}s`);
}

/** Frames from a spec: `all`, `300-360` or `180,600,1300`. */
export function frameList(spec: string, first: number, last: number): number[] {
  if (spec === 'all') return Array.from({length: last - first + 1}, (_, k) => first + k);
  if (spec.includes('-')) {
    const [a, b] = spec.split('-').map(Number);
    return Array.from({length: b - a + 1}, (_, k) => a + k);
  }
  return spec.split(',').map(Number);
}

export type Build3D = {
  /** The video's folder, holding `blender/build_assets.py` and `godot/`. */
  dir: string;
  paths: Paths3D;
  /** The first and last frames drawn in 3D. */
  first: number;
  last: number;
  /** Writes the scene JSON and returns its path. */
  exportScene: () => string;
  /** The name of the Godot argument that carries the scene's path. */
  sceneArg?: string;
  /** What the video shows outside the 3D frames, for the error when a frame is out of range. */
  outside?: string;
  size?: string;
};

/**
 * Builds a video's 3D frames: the scene JSON, the models in Blender, then the
 * frames in Godot, and checks every frame arrived. Command-line arguments:
 * a frame spec (`all` by default, `300-360`, `180,600,1300`) and
 * `--no-models` to reuse the models already built. Godot opens a small
 * preview window while it renders.
 */
export function build3d(b: Build3D, argv = process.argv.slice(2)): void {
  const spec = argv.find((a) => !a.startsWith('--')) ?? 'all';
  const frames = frameList(spec, b.first, b.last);
  const outsideRange = frames.filter((f) => f < b.first || f > b.last);
  if (outsideRange.length) {
    throw new Error(`3D frames run from ${b.first} to ${b.last}${b.outside ? `; the rest are ${b.outside}` : ''}. Not in range: ${outsideRange.join(', ')}`);
  }

  const scene = b.exportScene();
  console.log(`scene: ${scene}`);

  if (!argv.includes('--no-models')) {
    runTool('Blender: models', BLENDER, ['-b', '--factory-startup', '--python', resolve(b.dir, 'blender/build_assets.py'), '--', scene, b.paths.assets]);
  }

  // Godot only loads scripts from inside its project, so the shared frame loop
  // and shaders are copied into the video's project (godot/lib/, ignored by Git).
  const project = resolve(b.dir, 'godot');
  rmSync(resolve(project, 'lib'), {recursive: true, force: true});
  cpSync(resolve(LIB, 'godot'), resolve(project, 'lib'), {recursive: true});

  if (spec === 'all') rmSync(b.paths.frames, {recursive: true, force: true});
  runTool('Godot: frames', GODOT, [
    '--path',
    project,
    '--',
    `--${b.sceneArg ?? 'scene'}=${scene}`,
    `--assets=${b.paths.assets}`,
    `--out=${b.paths.frames}`,
    `--frames=${spec === 'all' ? `${b.first}-${b.last}` : spec}`,
    `--size=${b.size ?? '1920x1080'}`,
  ]);

  const missing = frames.filter((f) => !existsSync(b.paths.framePath(f)));
  if (missing.length) throw new Error(`Godot didn't write ${missing.length} frames (first: ${missing[0]}). Check its output above.`);
  console.log(`\nframes in ${b.paths.frames}`);
}

let cached: {path: string; uri: string} | null = null;

/**
 * A frame Godot rendered, as a data URI, cached because motion blur asks for
 * each frame several times. `buildScript` (such as `videos/<slug>/build.ts`)
 * goes in the error when the frame is missing.
 */
export function godotFrame(path: string, buildScript: string): string {
  if (cached?.path === path) return cached.uri;
  if (!existsSync(path)) throw new Error(`No 3D frame at ${path}. Build the frames first: npx tsx ${buildScript}`);
  cached = {path, uri: `data:image/png;base64,${readFileSync(path).toString('base64')}`};
  return cached.uri;
}
