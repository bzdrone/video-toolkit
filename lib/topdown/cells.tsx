// A large static top-down world, cut into square cells that are each
// serialized to SVG once, so a frame only includes the cells in view. Without
// it, resvg would draw thousands of off-screen shapes every frame. First
// written for Wheels Up.
//
// Build the world by adding items (an element at a point, in a draw layer),
// then draw it with `Layers` under the camera.

import type {FC, ReactElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';

/** Draw order: 0 ground, 1 low things and cast shadows, 2 buildings and trees. */
export type Layer = 0 | 1 | 2;
export type Rect = {x0: number; y0: number; x1: number; y1: number};
type Item = {x: number; y: number; layer: Layer; el: ReactElement};

export type CellWorld = {
  /** Adds an element, filed in the cell that holds (x, y). */
  add: (x: number, y: number, layer: Layer, el: ReactElement) => void;
  /** A long rectangle, split so no piece reaches further than a cell. */
  strip: (r: Rect, layer: Layer, fill: string, extra?: Record<string, string | number>) => void;
  /** A dashed (or, with dash '', solid) line split into cell-sized pieces. */
  dashes: (x0: number, y0: number, x1: number, y1: number, stroke: string, width: number, dash: string, layer?: Layer) => void;
  /** The world's layers inside a view rectangle, as SVG markup. */
  markup: (view: Rect, layers: Layer[]) => string;
  /** The same, as an element to place under the camera transform. */
  Layers: FC<{view: Rect; layers: Layer[]}>;
};

/**
 * A new, empty world. `cell` is the cell size in world units; `reach` is how
 * far an item may extend outside the cell that holds it.
 */
export function cellWorld({cell = 800, reach = 1100}: {cell?: number; reach?: number} = {}): CellWorld {
  const items: Item[] = [];
  let key = 0;
  const add = (x: number, y: number, layer: Layer, el: ReactElement) => {
    items.push({x, y, layer, el: {...el, key: String(key++)}});
  };

  const strip = (r: Rect, layer: Layer, fill: string, extra: Record<string, string | number> = {}) => {
    const nx = Math.max(1, Math.ceil((r.x1 - r.x0) / 600));
    const ny = Math.max(1, Math.ceil((r.y1 - r.y0) / 600));
    for (let i = 0; i < nx; i++) {
      for (let j = 0; j < ny; j++) {
        const x0 = r.x0 + ((r.x1 - r.x0) * i) / nx;
        const x1 = r.x0 + ((r.x1 - r.x0) * (i + 1)) / nx;
        const y0 = r.y0 + ((r.y1 - r.y0) * j) / ny;
        const y1 = r.y0 + ((r.y1 - r.y0) * (j + 1)) / ny;
        // Overlap neighbours by half a unit so no seams show; translucent fills don't need it.
        const pad = extra.fillOpacity === undefined ? 0.5 : 0;
        add(x0, y0, layer, <rect x={x0} y={y0} width={x1 - x0 + pad} height={y1 - y0 + pad} fill={fill} {...extra} />);
      }
    }
  };

  const dashes = (x0: number, y0: number, x1: number, y1: number, stroke: string, width: number, dash: string, layer: Layer = 0) => {
    const len = Math.hypot(x1 - x0, y1 - y0);
    const n = Math.max(1, Math.ceil(len / 600));
    for (let k = 0; k < n; k++) {
      const ax = x0 + ((x1 - x0) * k) / n;
      const ay = y0 + ((y1 - y0) * k) / n;
      const bx = x0 + ((x1 - x0) * (k + 1)) / n;
      const by = y0 + ((y1 - y0) * (k + 1)) / n;
      add(Math.min(ax, bx), Math.min(ay, by), layer, <line x1={ax} y1={ay} x2={bx} y2={by} stroke={stroke} strokeWidth={width} strokeDasharray={dash} />);
    }
  };

  // Cells are filed on first use, after the world has been built.
  let cells: Map<string, Item[]> | null = null;
  const markupCache = new Map<string, string>();
  const cellMarkup = (k: string, layer: Layer) => {
    if (!cells) {
      cells = new Map();
      for (const it of items) {
        const ck = `${Math.floor(it.x / cell)},${Math.floor(it.y / cell)}`;
        const list = cells.get(ck);
        if (list) list.push(it);
        else cells.set(ck, [it]);
      }
    }
    const mk = `${k}/${layer}`;
    let m = markupCache.get(mk);
    if (m === undefined) {
      const els = (cells.get(k) ?? []).filter((it) => it.layer === layer).map((it) => it.el);
      m = els.length ? renderToStaticMarkup(<g>{els}</g>) : '';
      markupCache.set(mk, m);
    }
    return m;
  };

  const markup = (view: Rect, layers: Layer[]) => {
    const cx0 = Math.floor((view.x0 - reach) / cell);
    const cx1 = Math.floor((view.x1 + reach) / cell);
    const cy0 = Math.floor((view.y0 - reach) / cell);
    const cy1 = Math.floor((view.y1 + reach) / cell);
    let out = '';
    for (const layer of layers) {
      for (let cy = cy0; cy <= cy1; cy++) {
        for (let cx = cx0; cx <= cx1; cx++) out += cellMarkup(`${cx},${cy}`, layer);
      }
    }
    return out;
  };

  const Layers: FC<{view: Rect; layers: Layer[]}> = ({view, layers}) => <g dangerouslySetInnerHTML={{__html: markup(view, layers)}} />;

  return {add, strip, dashes, markup, Layers};
}
