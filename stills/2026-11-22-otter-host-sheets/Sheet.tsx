// The character-sheet page: notebook-paper background, a heading and a grid of
// labelled cells that adapts to wide and vertical pages.

import type {FC, ReactNode} from 'react';
import {FONT, FONT_WEIGHT} from '../../lib/text';

export const BODY_FONT = 'Arial, Helvetica, Liberation Sans, DejaVu Sans, sans-serif';
export const INK = '#3a281c';
export const SOFT_INK = '#7b6550';
export const ACCENT = '#2f7f7a';

const PAPER = '#f4ecdb';
const GRID = '#e2d6bf';

export const Paper: FC<{width: number; height: number; children: ReactNode}> = ({width, height, children}) => {
  const step = Math.round(Math.min(width, height) / 27);
  const lines: ReactNode[] = [];
  for (let x = step; x < width; x += step) lines.push(<path key={`x${x}`} d={`M ${x} 0 L ${x} ${height}`} stroke={GRID} strokeWidth={1.5} />);
  for (let y = step; y < height; y += step) lines.push(<path key={`y${y}`} d={`M 0 ${y} L ${width} ${y}`} stroke={GRID} strokeWidth={1.5} />);
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <rect width={width} height={height} fill={PAPER} />
      {lines}
      {children}
    </svg>
  );
};

/** Size of the heading, from the page's shorter side. */
export const unit = (width: number, height: number) => Math.min(width, height) / 1080;

export const Heading: FC<{width: number; height: number; kicker: string; title: string; note?: string}> = ({width, height, kicker, title, note}) => {
  const u = unit(width, height);
  const x = 70 * u;
  return (
    <g>
      <text x={x} y={86 * u} fill={ACCENT} fontFamily={BODY_FONT} fontWeight={700} fontSize={24 * u} letterSpacing={4 * u}>
        {kicker.toUpperCase()}
      </text>
      <text x={x} y={146 * u} fill={INK} fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={54 * u}>
        {title}
      </text>
      {note && (
        <text x={x} y={190 * u} fill={SOFT_INK} fontFamily={BODY_FONT} fontWeight={400} fontSize={26 * u}>
          {note}
        </text>
      )}
    </g>
  );
};

export type Cell = {cx: number; cy: number; w: number; h: number};

/** `n` cells in rows of `cols` inside the box; a short last row is centred. */
export function grid(n: number, cols: number, box: {x: number; y: number; w: number; h: number}): Cell[] {
  const rows = Math.ceil(n / cols);
  const w = box.w / cols;
  const h = box.h / rows;
  return Array.from({length: n}, (_, i) => {
    const row = Math.floor(i / cols);
    const inRow = row === rows - 1 ? n - row * cols : cols;
    const col = i - row * cols;
    return {cx: box.x + (box.w - inRow * w) / 2 + (col + 0.5) * w, cy: box.y + (row + 0.5) * h, w, h};
  });
}

/** A caption under a cell: a bold label and an optional note. */
export const Caption: FC<{x: number; y: number; size: number; label: string; note?: string}> = ({x, y, size, label, note}) => (
  <g>
    <text x={x} y={y} fill={INK} fontFamily={BODY_FONT} fontWeight={700} fontSize={size} textAnchor="middle">
      {label}
    </text>
    {note && (
      <text x={x} y={y + size * 1.25} fill={SOFT_INK} fontFamily={BODY_FONT} fontWeight={400} fontSize={size * 0.72} textAnchor="middle">
        {note}
      </text>
    )}
  </g>
);
