// Top-down town pieces, first drawn for Town sweep and shared with later
// games set in the same world: the ground and road colours, buildings with
// flat, gable and hip roofs and their cast shadows, trees and parked cars.
// Light comes from the top left, so shadows fall to the bottom right.

import type {FC, ReactElement} from 'react';
import {shade} from '../color';
import {mulberry32} from '../random';

export type Roof = 'flat' | 'gable' | 'hip';
/** A building's footprint, its height (for the shadow), roof style, colour and a seed for its details. */
export type Building = {x: number; y: number; w: number; h: number; height: number; roof: Roof; color: string; seed: number};
export type Tree = {x: number; y: number; r: number; seed: number};
export type Car = {x: number; y: number; angle: number; color: string};

/** Direction of cast shadows, per unit of height. */
export const SUN = {x: 0.55, y: 0.75};

/** Ground, pavement and road colours. */
export const TOWN_COLORS = {
  grass: '#6d8f45',
  grassDark: '#5d7d3b',
  lawn: '#7aa04f',
  sidewalk: '#cfc7b6',
  kerb: '#9e9585',
  asphalt: '#474b53',
  asphaltLight: '#555a62',
  marking: '#ece8dc',
  centerLine: '#e9c75a',
  plaza: '#d8ccb2',
  plazaLine: '#c4b699',
  water: '#5fa9d6',
  stone: '#cfc5b0',
};

/* ---------------------------------------------------------------- Buildings */

export const boxShadow = (x: number, y: number, w: number, h: number, height: number) => {
  const sx = SUN.x * height;
  const sy = SUN.y * height;
  return `${x},${y} ${x + w},${y} ${x + w + sx},${y + sy} ${x + w + sx},${y + h + sy} ${x + sx},${y + h + sy} ${x},${y + h}`;
};

export const BuildingView: FC<{b: Building}> = ({b}) => {
  const {x, y, w, h, color} = b;
  const r = mulberry32(b.seed);
  const light = shade(color, 0.18);
  const dark = shade(color, -0.28);
  const edge = shade(color, -0.45);
  if (b.roof === 'flat') {
    const units = 1 + Math.floor(r() * 3);
    return (
      <g>
        <rect x={x} y={y} width={w} height={h} fill={shade(color, -0.1)} />
        <rect x={x + 3} y={y + 3} width={w - 6} height={h - 6} fill={shade('#9a958a', (r() - 0.5) * 0.3)} />
        <rect x={x} y={y} width={w} height={h} fill="none" stroke={edge} strokeWidth={1.5} />
        {Array.from({length: units}, (_, k) => {
          const ux = x + 8 + r() * (w - 30);
          const uy = y + 8 + r() * (h - 26);
          return (
            <g key={k}>
              <rect x={ux + 2} y={uy + 3} width={14} height={11} fill="#000" fillOpacity={0.25} />
              <rect x={ux} y={uy} width={14} height={11} fill="#d6d6d2" stroke="#8d8f90" strokeWidth={0.8} />
              <circle cx={ux + 7} cy={uy + 5.5} r={3.8} fill="#9ea2a4" stroke="#6e7274" strokeWidth={0.6} />
            </g>
          );
        })}
        {r() < 0.5 && (
          <rect x={x + w * 0.55} y={y + h * 0.55} width={w * 0.3} height={h * 0.25} fill="#9fc4dc" stroke="#6f8ea3" strokeWidth={1} />
        )}
        {r() < 0.6 && <circle cx={x + w * 0.25} cy={y + h * 0.75} r={3} fill="#555" />}
      </g>
    );
  }
  const alongX = w >= h;
  if (b.roof === 'gable') {
    // Ridge along the long side; the half facing the sun is lit.
    const lines: ReactElement[] = [];
    const n = Math.floor((alongX ? h : w) / 5);
    for (let k = 1; k < n; k++) {
      const s = k * 5;
      lines.push(
        alongX ? (
          <line key={k} x1={x} y1={y + s} x2={x + w} y2={y + s} stroke={edge} strokeOpacity={0.25} strokeWidth={0.8} />
        ) : (
          <line key={k} x1={x + s} y1={y} x2={x + s} y2={y + h} stroke={edge} strokeOpacity={0.25} strokeWidth={0.8} />
        ),
      );
    }
    return (
      <g>
        {alongX ? (
          <>
            <rect x={x} y={y} width={w} height={h / 2} fill={light} />
            <rect x={x} y={y + h / 2} width={w} height={h / 2} fill={dark} />
          </>
        ) : (
          <>
            <rect x={x} y={y} width={w / 2} height={h} fill={light} />
            <rect x={x + w / 2} y={y} width={w / 2} height={h} fill={dark} />
          </>
        )}
        {lines}
        {alongX ? (
          <line x1={x} y1={y + h / 2} x2={x + w} y2={y + h / 2} stroke={shade(color, 0.35)} strokeWidth={2} />
        ) : (
          <line x1={x + w / 2} y1={y} x2={x + w / 2} y2={y + h} stroke={shade(color, 0.35)} strokeWidth={2} />
        )}
        <rect x={x} y={y} width={w} height={h} fill="none" stroke={edge} strokeWidth={1.5} />
        {r() < 0.55 && (
          // Chimney.
          <g>
            <rect x={x + w * 0.7 + 2} y={y + h * 0.2 + 3} width={7} height={7} fill="#000" fillOpacity={0.3} />
            <rect x={x + w * 0.7} y={y + h * 0.2} width={7} height={7} fill="#8a6a58" stroke="#4d3a30" strokeWidth={0.8} />
          </g>
        )}
      </g>
    );
  }
  // Hip roof: four slopes meeting at a short ridge.
  const inset = Math.min(w, h) / 2;
  if (alongX) {
    const [rx0, ry0, rx1, ry1] = [x + inset, y + h / 2, x + w - inset, y + h / 2];
    return (
      <g>
        <polygon points={`${x},${y} ${x + w},${y} ${rx1},${ry1} ${rx0},${ry0}`} fill={light} />
        <polygon points={`${x},${y} ${rx0},${ry0} ${x},${y + h}`} fill={shade(color, 0.05)} />
        <polygon points={`${x + w},${y} ${x + w},${y + h} ${rx1},${ry1}`} fill={dark} />
        <polygon points={`${x},${y + h} ${rx0},${ry0} ${rx1},${ry1} ${x + w},${y + h}`} fill={shade(color, -0.18)} />
        <line x1={x} y1={y} x2={rx0} y2={ry0} stroke={shade(color, 0.3)} strokeWidth={1} />
        <line x1={x + w} y1={y} x2={rx1} y2={ry1} stroke={shade(color, 0.3)} strokeWidth={1} />
        <line x1={x} y1={y + h} x2={rx0} y2={ry0} stroke={edge} strokeOpacity={0.6} strokeWidth={1} />
        <line x1={x + w} y1={y + h} x2={rx1} y2={ry1} stroke={edge} strokeOpacity={0.6} strokeWidth={1} />
        <line x1={rx0} y1={ry0} x2={rx1} y2={ry1} stroke={shade(color, 0.35)} strokeWidth={2} />
        <rect x={x} y={y} width={w} height={h} fill="none" stroke={edge} strokeWidth={1.5} />
      </g>
    );
  }
  const [rx0, ry0, rx1, ry1] = [x + w / 2, y + inset, x + w / 2, y + h - inset];
  return (
    <g>
      <polygon points={`${x},${y} ${x + w},${y} ${rx0},${ry0}`} fill={light} />
      <polygon points={`${x},${y} ${rx0},${ry0} ${rx1},${ry1} ${x},${y + h}`} fill={shade(color, 0.05)} />
      <polygon points={`${x + w},${y} ${x + w},${y + h} ${rx1},${ry1} ${rx0},${ry0}`} fill={dark} />
      <polygon points={`${x},${y + h} ${rx1},${ry1} ${x + w},${y + h}`} fill={shade(color, -0.18)} />
      <line x1={x} y1={y} x2={rx0} y2={ry0} stroke={shade(color, 0.3)} strokeWidth={1} />
      <line x1={x + w} y1={y} x2={rx0} y2={ry0} stroke={shade(color, 0.3)} strokeWidth={1} />
      <line x1={x} y1={y + h} x2={rx1} y2={ry1} stroke={edge} strokeOpacity={0.6} strokeWidth={1} />
      <line x1={x + w} y1={y + h} x2={rx1} y2={ry1} stroke={edge} strokeOpacity={0.6} strokeWidth={1} />
      <line x1={rx0} y1={ry0} x2={rx1} y2={ry1} stroke={shade(color, 0.35)} strokeWidth={2} />
      <rect x={x} y={y} width={w} height={h} fill="none" stroke={edge} strokeWidth={1.5} />
    </g>
  );
};

/* ------------------------------------------------------------ Trees and cars */

export const TreeShadow: FC<{t: Tree}> = ({t}) => (
  <ellipse cx={t.x + t.r * 0.55} cy={t.y + t.r * 0.75} rx={t.r} ry={t.r * 0.95} fill="#000" fillOpacity={0.28} />
);

export const TreeView: FC<{t: Tree}> = ({t}) => {
  const r = mulberry32(t.seed);
  const blobs = Array.from({length: 5}, () => ({a: r() * Math.PI * 2, d: r() * 0.45, s: 0.45 + r() * 0.25}));
  const base = ['#3d6a2c', '#43722f', '#386428'][Math.floor(r() * 3)];
  return (
    <g>
      <circle cx={t.x} cy={t.y} r={t.r} fill={base} />
      {blobs.map((b, k) => (
        <circle
          key={k}
          cx={t.x + Math.cos(b.a) * b.d * t.r - t.r * 0.12}
          cy={t.y + Math.sin(b.a) * b.d * t.r - t.r * 0.12}
          r={t.r * b.s}
          fill={k < 2 ? '#5b9140' : '#4e8238'}
        />
      ))}
      <circle cx={t.x - t.r * 0.35} cy={t.y - t.r * 0.35} r={t.r * 0.28} fill="#7cb257" fillOpacity={0.8} />
      <circle cx={t.x} cy={t.y} r={t.r} fill="none" stroke="#2b4d20" strokeOpacity={0.6} strokeWidth={1} />
    </g>
  );
};

export const CarView: FC<{car: Car}> = ({car}) => (
  <g transform={`translate(${car.x} ${car.y}) rotate(${(car.angle * 180) / Math.PI})`}>
    <rect x={-7.5 + 2} y={-4.5 + 3} width={15} height={9} rx={2.5} fill="#000" fillOpacity={0.3} />
    <rect x={-7.5} y={-4.5} width={15} height={9} rx={2.5} fill={car.color} stroke={shade(car.color, -0.4)} strokeWidth={0.7} />
    <rect x={-2} y={-3.5} width={6} height={7} rx={1.2} fill={shade(car.color, -0.2)} />
    <rect x={3.2} y={-3.6} width={2.4} height={7.2} rx={0.8} fill="#2a3542" />
    <rect x={-4.2} y={-3.6} width={1.8} height={7.2} rx={0.6} fill="#2a3542" />
  </g>
);


/** Roof colours for generated buildings. */
export const ROOF_COLORS = ['#b4553f', '#c2703f', '#8a5a44', '#6f7f8f', '#5f6b5a', '#c9a76b', '#9a4a4a', '#7c8c9c', '#b88a5a'];
/** Paint colours for parked and passing cars. */
export const CAR_COLORS = ['#d8d4cc', '#2f3640', '#c43b32', '#3b6fb6', '#e0b33a', '#6c7a3c', '#a0a4aa'];
