// The contract between a set of still images and the renderer. Each folder in
// stills/ has a `still.tsx` whose default export is a `Still`: one or more
// pages, each drawn in every format, written as PNGs by `npm run still`.

import type {FC} from 'react';
import type {Format} from './video';

/** What the renderer passes to a page component. */
export type PageProps = {width: number; height: number};

export type Still = {
  title: string;
  /** Named output formats; each page renders to renders/<still>/<page>-<format>.png. */
  formats: Record<string, Format>;
  /** Named pages, in order. Each returns one complete <svg> of `width` x `height` pixels. */
  pages: Record<string, FC<PageProps>>;
  /** One to three sentences of Markdown describing the set. */
  summary: string;
  /**
   * Optional: a page's size in a format, for sets whose pages differ in size,
   * such as sprite sheets with different cell sizes. Without it, every page
   * is the format's size.
   */
  pageSize?: (page: string, format: string) => Format;
};

export const defineStill = (still: Still): Still => still;
