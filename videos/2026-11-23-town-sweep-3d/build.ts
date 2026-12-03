// Builds Town sweep 3D's picture: the level as JSON, then the models in
// Blender, then the frames in Godot. `npm run render` then layers the HUD over
// those frames and adds the soundtrack.
//
//   npx tsx videos/2026-11-23-town-sweep-3d/build.ts              every frame
//   npx tsx videos/2026-11-23-town-sweep-3d/build.ts 0,330,876    a few frames
//   npx tsx videos/2026-11-23-town-sweep-3d/build.ts 300-360      a range
//   ... --no-models                                                reuse the models already built
//
// Godot opens a small preview window while it renders. The steps are in
// lib/3d/pipeline.ts.

import {dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {build3d} from '../../lib/3d/pipeline';
import {DURATION_FRAMES} from '../../lib/town-sweep/sim';
import {exportLevel} from './export';
import {PATHS} from './paths';

build3d({
  dir: dirname(fileURLToPath(import.meta.url)),
  paths: PATHS,
  first: 0,
  last: DURATION_FRAMES - 1,
  exportScene: exportLevel,
  sceneArg: 'level',
});
