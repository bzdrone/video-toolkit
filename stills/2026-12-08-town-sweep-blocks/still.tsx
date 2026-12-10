import {defineStill} from '../../lib/still';
import {COLS, PreviewPage, ROWS, SheetPage, cellFor} from './Blocks';

const BLOCK_WIDTH = 88;
const CELL = cellFor(BLOCK_WIDTH);

export default defineStill({
  title: 'Town sweep city block sprite sheet',
  formats: {
    block88: {width: COLS * CELL, height: ROWS * CELL},
  },
  pages: {
    sheet: SheetPage(BLOCK_WIDTH),
    preview: PreviewPage(BLOCK_WIDTH),
  },
  summary:
    "Sprite sheet of eight Town sweep city blocks (buildings, parking lot and park) rendered from lib/topdown/town on a transparent background, sized for 88 × 72 blocks.",
});
