import {defineStill} from '../../lib/still';
import {COLS, PreviewPage, ROWS, SheetPage, cellFor} from './Blocks';

const BLOCK_WIDTH = 88;
const CELL = cellFor(BLOCK_WIDTH);

export default defineStill({
  title: 'Canal District city block sprite sheet',
  formats: {
    block88: {width: COLS * CELL, height: ROWS * CELL},
  },
  pages: {
    sheet: SheetPage(BLOCK_WIDTH),
    preview: PreviewPage(BLOCK_WIDTH),
  },
  summary:
    'Sprite sheet of eight European Canal City blocks (gable rowhouses, canal quays with barges, stone bridge, café terrace, and market square monument) rendered from lib/topdown/canal-town on a transparent background, sized for 88 × 72 blocks.',
});
