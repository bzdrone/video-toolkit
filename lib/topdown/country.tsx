// Top-down countryside pieces in the Town sweep look, first drawn for Time to
// Spare's rally stages: pine trees (green, or under snow), their shadows, and
// rocks. Each is drawn in world units at its own position. Light comes from
// the top left, so shadows fall to the bottom right.

import type {FC} from 'react';
import {shade} from '../color';
import {mulberry32} from '../random';
import {SUN} from './town';

export type Pine = {x: number; y: number; r: number; seed: number};

/** A pine's shadow: a long, narrow star stretched away from the sun. */
export const PineShadow: FC<{t: Pine; opacity?: number}> = ({t, opacity = 0.3}) => {
  const len = t.r * 2.4;
  return (
    <ellipse
      cx={t.x + SUN.x * len * 0.5}
      cy={t.y + SUN.y * len * 0.5}
      rx={t.r * 0.95}
      ry={t.r * 0.62 + len * 0.22}
      fill="#000"
      fillOpacity={opacity}
      transform={`rotate(${(Math.atan2(SUN.y, SUN.x) * 180) / Math.PI - 90} ${t.x + SUN.x * len * 0.5} ${t.y + SUN.y * len * 0.5})`}
    />
  );
};

/** A pine seen from above: tiers of spiky boughs around a point, the lit side top-left. `snow` caps the boughs. */
export const PineView: FC<{t: Pine; snow?: number}> = ({t, snow = 0}) => {
  const r = mulberry32(t.seed);
  const base = ['#2f5a34', '#2a5230', '#33613a'][Math.floor(r() * 3)];
  const spikes = 9 + Math.floor(r() * 3);
  const rot = r() * Math.PI;
  const star = (rad: number, inner: number, twist: number) => {
    const pts: string[] = [];
    for (let k = 0; k < spikes * 2; k++) {
      const a = rot + twist + (k / (spikes * 2)) * Math.PI * 2;
      const rr = k % 2 === 0 ? rad : rad * inner;
      pts.push(`${(t.x + Math.cos(a) * rr).toFixed(1)},${(t.y + Math.sin(a) * rr).toFixed(1)}`);
    }
    return pts.join(' ');
  };
  const snowy = (c: string, k: number) => (snow > 0 ? mix(c, '#f4f8fb', snow * k) : c);
  return (
    <g>
      <polygon points={star(t.r, 0.68, 0)} fill={snowy(base, 0.55)} stroke={shade(base, -0.4)} strokeOpacity={0.5} strokeWidth={1} />
      <polygon points={star(t.r * 0.72, 0.66, 0.18)} fill={snowy(shade(base, 0.12), 0.75)} />
      <polygon points={star(t.r * 0.44, 0.64, 0.36)} fill={snowy(shade(base, 0.25), 0.9)} />
      <circle cx={t.x - t.r * 0.1} cy={t.y - t.r * 0.1} r={t.r * 0.14} fill={snow > 0 ? '#ffffff' : shade(base, 0.4)} />
    </g>
  );
};

/** A boulder: a lumpy grey polygon with a lit face and its shadow. */
export const Rock: FC<{x: number; y: number; r: number; seed: number; snow?: number}> = ({x, y, r: rad, seed, snow = 0}) => {
  const r = mulberry32(seed);
  const n = 7;
  const pts = Array.from({length: n}, (_, k) => {
    const a = (k / n) * Math.PI * 2 + r() * 0.4;
    const rr = rad * (0.75 + r() * 0.35);
    return [x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.85];
  });
  const poly = pts.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(' ');
  const grey = ['#8d8a83', '#7f7c76', '#99958c'][Math.floor(r() * 3)];
  return (
    <g>
      <polygon points={poly} fill="#000" fillOpacity={0.3} transform={`translate(${rad * 0.35} ${rad * 0.45})`} />
      <polygon points={poly} fill={grey} stroke={shade(grey, -0.4)} strokeWidth={1} />
      <ellipse cx={x - rad * 0.25} cy={y - rad * 0.25} rx={rad * 0.45} ry={rad * 0.3} fill={snow > 0 ? '#f4f8fb' : shade(grey, 0.25)} fillOpacity={snow > 0 ? 0.6 + 0.4 * snow : 0.8} />
    </g>
  );
};

/** Blends two #rrggbb colours. */
function mix(a: string, b: string, k: number): string {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((pa >> s) & 255) * (1 - k) + ((pb >> s) & 255) * k);
  return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, '0')}`;
}
