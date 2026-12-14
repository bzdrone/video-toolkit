import {defineStill} from '../../lib/still';
import {SHEETS, previewPage, sheetPage, sizeOf} from './Sheets';

/** Formats are sizes being compared, named after the muscle car's length in pixels. */
const CAR_PIXELS = {car32: 32, car40: 40, car48: 48};

type Format = keyof typeof CAR_PIXELS;
type SheetName = keyof typeof SHEETS;

const page = (name: string) => (name.endsWith('-preview') ? name.slice(0, -'-preview'.length) : name) as SheetName;

export default defineStill({
  title: 'Wheels Up sprite sheets',
  formats: {
    car32: sizeOf(SHEETS.vehicles, 32),
    car40: sizeOf(SHEETS.vehicles, 40),
    car48: sizeOf(SHEETS.vehicles, 48),
  },
  pages: {
    vehicles: sheetPage(SHEETS.vehicles),
    'vehicles-preview': previewPage(SHEETS.vehicles),
    large: sheetPage(SHEETS.large),
    'large-preview': previewPage(SHEETS.large),
    burner: sheetPage(SHEETS.burner),
    'burner-preview': previewPage(SHEETS.burner),
  },
  pageSize: (name, format) => sizeOf(SHEETS[page(name)], CAR_PIXELS[format as Format]),
  summary:
    "Sprite sheets of Wheels Up's muscle car, traffic, police cruiser, MP jeep, driver, jet, fuel truck and afterburner for a playable version: 32 headings on transparent backgrounds, at three sizes, following the sprite-sheet guide.",
});
