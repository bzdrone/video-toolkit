// One frame of a video: React -> SVG string -> resvg -> pixels.

import {existsSync} from 'node:fs';
import {Resvg, type ResvgRenderOptions} from '@resvg/resvg-js';
import {renderToStaticMarkup} from 'react-dom/server';
import type {Video} from '../video';

// Load only the fonts the overlay uses; scanning every system font per frame is
// slow. Arial Black and Arial are looked for in the usual places on Windows,
// macOS and Linux (msttcorefonts). If neither is found, fall back to all system
// fonts and let the overlay's font list pick a substitute.
const FONT_CANDIDATES = [
  'C:/Windows/Fonts/ariblk.ttf',
  'C:/Windows/Fonts/arial.ttf',
  '/System/Library/Fonts/Supplemental/Arial Black.ttf',
  '/System/Library/Fonts/Supplemental/Arial.ttf',
  '/Library/Fonts/Arial Black.ttf',
  '/Library/Fonts/Arial.ttf',
  '/usr/share/fonts/truetype/msttcorefonts/Arial_Black.ttf',
  '/usr/share/fonts/truetype/msttcorefonts/Arial.ttf',
];
const FONT_FILES = FONT_CANDIDATES.filter(existsSync);
const fontOptions: ResvgRenderOptions['font'] =
  FONT_FILES.length > 0
    ? {fontFiles: FONT_FILES, loadSystemFonts: false, defaultFontFamily: 'Arial'}
    : {loadSystemFonts: true, defaultFontFamily: 'DejaVu Sans'};

const LAYER_ANCHOR =
  '<rect x="-100000" y="-100000" width="200000" height="200000" fill="#000" fill-opacity="0.0001"></rect>';

const attr = (tag: string, name: string) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];

/**
 * resvg 2.6 panics when an element with `opacity` lies entirely outside the
 * frame (it allocates an empty layer). On a single shape, `opacity` is the same
 * as multiplying its fill and stroke opacity, which needs no layer, so rewrite
 * it that way. A group with `opacity` gets an all-but-invisible oversized rect
 * as its first child so its bounds always overlap the frame. Empty rects are
 * dropped for the same reason.
 */
export function sanitize(svg: string): string {
  return svg
    .replace(/<rect\b[^>]*><\/rect>/g, (tag) => (Number(attr(tag, 'width') ?? 1) <= 0 || Number(attr(tag, 'height') ?? 1) <= 0 ? '' : tag))
    .replace(/<(rect|ellipse|circle|line|polygon|path|text)\b[^>]*>/g, (tag) => {
      const o = attr(tag, 'opacity');
      if (o === undefined) return tag;
      const fill = Number(attr(tag, 'fill-opacity') ?? 1) * Number(o);
      const stroke = Number(attr(tag, 'stroke-opacity') ?? 1) * Number(o);
      return tag
        .replace(/\s(opacity|fill-opacity|stroke-opacity)="[^"]*"/g, '')
        .replace(/^<(\w+)/, `<$1 fill-opacity="${fill}" stroke-opacity="${stroke}"`);
    })
    .replace(/<g\b[^>]*\sopacity="[^"]*"[^>]*>/g, (tag) => `${tag}${LAYER_ANCHOR}`);
}

export function frameSvg(video: Video, frame: number, width: number, height: number): string {
  const {Frame} = video;
  return sanitize(renderToStaticMarkup(<Frame frame={frame} width={width} height={height} />));
}

/** Rasterizes a complete SVG document at its own size. */
export function rasterizeSvg(svg: string) {
  return new Resvg(svg, {font: fontOptions, fitTo: {mode: 'original'}}).render();
}

export function rasterize(video: Video, frame: number, width: number, height: number) {
  return rasterizeSvg(frameSvg(video, frame, width, height));
}

