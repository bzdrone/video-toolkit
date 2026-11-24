// Where the 3D pipeline reads and writes. Everything here is generated, so it
// lives under renders/ (ignored by Git) and can be rebuilt with `build.ts`.

import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

export const HERE = dirname(fileURLToPath(import.meta.url));
export const ROOT = resolve(HERE, '../..');
export const OUT = resolve(ROOT, 'renders/2026-11-23-town-sweep-3d');

/** The level as JSON: town layout, every tick of the simulation, the event log. */
export const LEVEL_JSON = resolve(OUT, 'data/level.json');
/** Models built by Blender (glTF binary). */
export const ASSETS = resolve(OUT, 'assets');
/** Frames rendered by Godot, one folder per format: `<format>/f0000.png`. */
export const GODOT_FRAMES = resolve(OUT, 'godot');
export const framePath = (format: string, frame: number) => resolve(GODOT_FRAMES, format, `f${String(frame).padStart(4, '0')}.png`);

/** Tool locations; override with the BLENDER and GODOT environment variables. */
export const BLENDER = process.env.BLENDER ?? 'blender';
export const GODOT = process.env.GODOT ?? 'godot';
