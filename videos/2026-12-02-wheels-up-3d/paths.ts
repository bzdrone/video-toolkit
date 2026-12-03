// Where the 3D pipeline reads and writes. Everything here is generated, so it
// lives under renders/ (ignored by Git) and can be rebuilt with `build.ts`.

import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

export const HERE = dirname(fileURLToPath(import.meta.url));
export const ROOT = resolve(HERE, '../..');
export const OUT = resolve(ROOT, 'renders/2026-12-02-wheels-up-3d');

/** The scene as JSON: the world, every vehicle's pose per frame, the camera, the events. */
export const SCENE_JSON = resolve(OUT, 'data/scene.json');
/** Models built by Blender: one glTF binary and one .blend file per model. */
export const ASSETS = resolve(OUT, 'assets');
/** Frames rendered by Godot: `f0000.png`. */
export const GODOT_FRAMES = resolve(OUT, 'godot');
export const framePath = (frame: number) => resolve(GODOT_FRAMES, `f${String(frame).padStart(4, '0')}.png`);

/** Tool locations; override with the BLENDER and GODOT environment variables. */
export const BLENDER = process.env.BLENDER ?? 'blender';
export const GODOT = process.env.GODOT ?? 'godot';
