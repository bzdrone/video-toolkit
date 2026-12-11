import {defineStill} from '../../lib/still';
import {ANGLES, PreviewPage, ROWS, SheetPage, cellFor} from './Sheets';

/** A format per size being compared: the rally car 32, 40 or 48 pixels long. */
const size = (carPixels: number) => {
  const cell = cellFor(carPixels);
  return {width: ANGLES * cell, height: ROWS.length * cell};
};

export default defineStill({
  title: 'Time to Spare sprite sheets',
  formats: {
    car32: size(32),
    car40: size(40),
    car48: size(48),
  },
  pages: {
    sheet: SheetPage,
    preview: PreviewPage,
  },
  summary:
    "Sprite sheets of Time to Spare's rally car for games: 32 headings in normal and braking rows on a transparent background, at three sizes, following the sprite-sheet guide.",
});
