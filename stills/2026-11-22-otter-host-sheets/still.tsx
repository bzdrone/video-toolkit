import {defineStill} from '../../lib/still';
import {FORMATS} from '../../lib/video';
import {Directions2Page, Directions3Page, DirectionsPage, PrintsPage, Round6Page, Round7ExtrasPage, Round7JacketsPage, Round8CloseUpPage, Round8ShoesPage, SeriesPrintsPage, ExpressionsPage, InUsePage, PosesPage} from './Pages';

export default defineStill({
  title: 'Otter host sheets',
  formats: {wide: FORMATS.wide, vertical: FORMATS.vertical},
  pages: {
    directions: DirectionsPage,
    'directions-2': Directions2Page,
    'directions-3': Directions3Page,
    prints: PrintsPage,
    'series-prints': SeriesPrintsPage,
    'round-6': Round6Page,
    'round-7-jackets': Round7JacketsPage,
    'round-7-accessories': Round7ExtrasPage,
    'round-8-shoes': Round8ShoesPage,
    'round-8-shoes-close': Round8CloseUpPage,
    expressions: ExpressionsPage,
    poses: PosesPage,
    'in-use': InUsePage,
  },
  summary:
    'Character sheets for the otter host: rounds of outfit directions, prints and accessories, an expression sheet, a pose sheet, and the host presenting a slide with a lower-third name banner.',
});
