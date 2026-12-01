import {defineStill} from '../../lib/still';
import {ANGLES, PreviewPage, ROWS, SheetPage, cellFor} from './Sheets';

/** A format per size being compared: the tank hull 32, 48 or 64 pixels long. */
const size = (tankPixels: number) => {
  const cell = cellFor(tankPixels);
  return {width: ANGLES * cell, height: ROWS.length * cell};
};

export default defineStill({
  title: 'Town sweep sprite sheets',
  formats: {
    tank32: size(32),
    tank48: size(48),
    tank64: size(64),
  },
  pages: {
    sheet: SheetPage,
    preview: PreviewPage,
  },
  summary:
    "Sprite sheets of Town sweep's tanks, buggy and items for games: 16 headings per part on a transparent background, at three sizes, following the sprite-sheet guide.",
});
