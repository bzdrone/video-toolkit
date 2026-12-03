// Where Town sweep 3D's generated files go: under renders/ (ignored by Git), rebuilt
// with build.ts. See lib/3d/pipeline.ts.

import {paths3d} from '../../lib/3d/pipeline';

export const PATHS = paths3d('2026-11-23-town-sweep-3d', {data: 'level.json', frames: 'godot/wide'});
export const LEVEL_JSON = PATHS.data;
export const framePath = PATHS.framePath;
