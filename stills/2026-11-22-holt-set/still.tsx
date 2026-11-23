import {defineStill} from '../../lib/still';
import {FORMATS} from '../../lib/video';
import {SetPage, StoryboardPage} from './Pages';

export default defineStill({
  title: 'The Holt: set and episode flow',
  // Wide only for now: the format is designed wide first (see shows/the-holt).
  formats: {wide: FORMATS.wide},
  pages: {
    set: SetPage,
    storyboard: StoryboardPage,
  },
  summary:
    "A first look at the Holt, the otter host's home set, and a storyboard of the recurring episode flow, with \"What is a game loop?\" as the example episode.",
});
