// Builds Wheels Up 3D's picture: the scene as JSON, then the models in
// Blender, then the frames in Godot. `npm run render` then layers the HUD over
// those frames and adds the soundtrack.
//
//   npx tsx videos/2026-12-02-wheels-up-3d/build.ts                every 3D frame
//   npx tsx videos/2026-12-02-wheels-up-3d/build.ts 330,600,934     a few frames
//   npx tsx videos/2026-12-02-wheels-up-3d/build.ts 300-360        a range
//   ... --no-models                                                   reuse the models already built
//
// Godot opens a small preview window while it renders. The steps are in
// lib/3d/pipeline.ts.

import {dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {build3d} from '../../lib/3d/pipeline';
import {exportScene} from './export';
import {FIRST, LAST} from './world';
import {PATHS} from './paths';

build3d({
  dir: dirname(fileURLToPath(import.meta.url)),
  paths: PATHS,
  first: FIRST,
  last: LAST,
  exportScene,
  outside: 'the title and end cards',
});
