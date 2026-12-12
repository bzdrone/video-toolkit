import {defineStill} from '../../lib/still';
import {COLS, PreviewPage, ROWS, SheetPage, cellFor} from './Blocks';

const BLOCK_WIDTH = 88;
const CELL = cellFor(BLOCK_WIDTH);

export default defineStill({
  title: 'Main Street USA city block sprite sheet',
  formats: {
    block88: {width: COLS * CELL, height: ROWS * CELL},
  },
  pages: {
    sheet: SheetPage(BLOCK_WIDTH),
    preview: PreviewPage(BLOCK_WIDTH),
  },
  summary:
    'Sprite sheet of eight Main Street USA blocks (baseball diamond, schoolhouse with yellow buses, water tower & firehouse, retro diner, striped-awning storefronts, suburban pools, and Courthouse Town Square gazebo) rendered from lib/topdown/main-street on a transparent background, sized for 88 × 72 blocks.',
});
