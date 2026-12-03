// The town seen from above: grass, blocks, roads with markings, buildings with
// shadows, trees, parked cars and the roundabout fountain. Light comes from the
// top left, so shadows fall to the bottom right. Everything except the
// fountain is static, so it is serialized to SVG once and reused every frame.

import type {FC, ReactElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {hash, mulberry32} from '../../../lib/random';
import {BuildingView, CarView, TOWN_COLORS, TreeShadow, TreeView, boxShadow, type Tree} from '../../../lib/topdown/town';
import {BLOCKS, CENTER, RING, ROADS, ROAD_HALF, SIDEWALK, WORLD, type Block} from '../../../lib/town-sweep/town';

const C = TOWN_COLORS;

/* ------------------------------------------------------------------- Blocks */

const BlockGround: FC<{b: Block}> = ({b}) => {
  const lot = {x: b.x0 + SIDEWALK, y: b.y0 + SIDEWALK, w: b.x1 - b.x0 - SIDEWALK * 2, h: b.y1 - b.y0 - SIDEWALK * 2};
  const fill = b.kind === 'parking' ? C.asphaltLight : b.kind === 'plaza' ? C.plaza : b.kind === 'park' ? C.lawn : C.grass;
  const r = mulberry32(Math.round(b.x0 * 7 + b.y0 * 13));
  return (
    <g>
      <rect x={b.x0} y={b.y0} width={b.x1 - b.x0} height={b.y1 - b.y0} fill={C.sidewalk} />
      <rect x={b.x0} y={b.y0} width={b.x1 - b.x0} height={b.y1 - b.y0} fill="none" stroke={C.kerb} strokeWidth={2} />
      <rect x={lot.x} y={lot.y} width={lot.w} height={lot.h} fill={fill} />
      {b.kind === 'plaza' && (
        <rect x={lot.x} y={lot.y} width={lot.w} height={lot.h} fill="url(#plazaTiles)" />
      )}
      {b.kind === 'park' && (
        <>
          {/* A footpath across the park and a few darker patches of grass. */}
          <path
            d={`M${lot.x} ${lot.y + lot.h * (0.3 + r() * 0.4)} Q${lot.x + lot.w / 2} ${lot.y + lot.h * r()} ${lot.x + lot.w} ${lot.y + lot.h * (0.3 + r() * 0.4)}`}
            fill="none"
            stroke="#d9cfb6"
            strokeWidth={6}
          />
          {[0, 1, 2].map((k) => (
            <ellipse key={k} cx={lot.x + r() * lot.w} cy={lot.y + r() * lot.h} rx={14 + r() * 16} ry={9 + r() * 10} fill={C.grassDark} fillOpacity={0.5} />
          ))}
        </>
      )}
      {b.kind === 'parking' && <ParkingLines b={b} />}
      {b.kind === 'buildings' && (
        // Paved yards between the buildings.
        <rect x={lot.x + 3} y={lot.y + 3} width={lot.w - 6} height={lot.h - 6} fill="#b5aa92" fillOpacity={0.45} />
      )}
    </g>
  );
};

const ParkingLines: FC<{b: Block}> = ({b}) => {
  const pad = SIDEWALK + 8;
  const horizontal = b.x1 - b.x0 > b.y1 - b.y0;
  const lines: ReactElement[] = [];
  const rows = horizontal ? [b.y0 + pad, b.y1 - pad - 28] : [b.x0 + pad, b.x1 - pad - 28];
  for (const row of rows) {
    const lo = (horizontal ? b.x0 : b.y0) + pad;
    const hi = (horizontal ? b.x1 : b.y1) - pad;
    for (let s = lo + 1.5; s <= hi; s += 17) {
      lines.push(
        horizontal ? (
          <line key={`${row}-${s}`} x1={s} y1={row} x2={s} y2={row + 28} stroke={C.marking} strokeOpacity={0.75} strokeWidth={1.4} />
        ) : (
          <line key={`${row}-${s}`} x1={row} y1={s} x2={row + 28} y2={s} stroke={C.marking} strokeOpacity={0.75} strokeWidth={1.4} />
        ),
      );
    }
  }
  return <>{lines}</>;
};

/* -------------------------------------------------------------------- Roads */

const Roads: FC = () => {
  const L = -100;
  const R = WORLD + 100;
  const span = R - L;
  const r = mulberry32(31);
  const patches = Array.from({length: 40}, () => ({
    x: r() * WORLD,
    y: r() * WORLD,
    w: 10 + r() * 30,
    h: 6 + r() * 14,
    vertical: r() < 0.5,
    road: ROADS[Math.floor(r() * ROADS.length)],
  }));
  return (
    <g>
      {ROADS.map((p) => (
        <g key={p}>
          <rect x={p - ROAD_HALF} y={L} width={ROAD_HALF * 2} height={span} fill={C.asphalt} />
          <rect x={L} y={p - ROAD_HALF} width={span} height={ROAD_HALF * 2} fill={C.asphalt} />
        </g>
      ))}
      {/* Repair patches give the asphalt some wear. */}
      {patches.map((q, i) =>
        q.vertical ? (
          <rect key={i} x={q.road - q.h / 2 + (r() - 0.5) * 20} y={q.y} width={q.h} height={q.w} fill="#3d4148" fillOpacity={0.7} />
        ) : (
          <rect key={i} x={q.x} y={q.road - q.h / 2 + (r() - 0.5) * 20} width={q.w} height={q.h} fill="#3d4148" fillOpacity={0.7} />
        ),
      )}
      <circle cx={CENTER.x} cy={CENTER.y} r={RING.outer} fill={C.asphalt} />
    </g>
  );
};

/** Lane dashes between junctions, zebra crossings and stop lines at each junction. */
const Markings: FC = () => {
  const els: ReactElement[] = [];
  const stops = [-100, ...ROADS, WORLD + 100];
  for (const p of ROADS) {
    for (let k = 0; k < stops.length - 1; k++) {
      let a = stops[k] + (k === 0 ? 0 : ROAD_HALF + 20);
      let b = stops[k + 1] - (k === stops.length - 2 ? 0 : ROAD_HALF + 20);
      // Leave room for the roundabout.
      if (p === CENTER.x || p === CENTER.y) {
        if (Math.abs(stops[k + 1] - CENTER.x) < 1) b = CENTER.x - RING.outer - 16;
        if (Math.abs(stops[k] - CENTER.x) < 1) a = CENTER.x + RING.outer + 16;
      }
      if (b - a < 20) continue;
      els.push(
        <line key={`v${p}-${k}`} x1={p} y1={a} x2={p} y2={b} stroke={C.centerLine} strokeWidth={2.2} strokeDasharray="14 10" />,
        <line key={`h${p}-${k}`} x1={a} y1={p} x2={b} y2={p} stroke={C.centerLine} strokeWidth={2.2} strokeDasharray="14 10" />,
      );
    }
  }
  // Zebra crossings on each arm of every junction (the roundabout gets its own).
  const zebra = (cx: number, cy: number, dx: number, dy: number, key: string) => {
    const stripes: ReactElement[] = [];
    const off = ROAD_HALF + 10;
    for (let s = -ROAD_HALF + 5; s < ROAD_HALF - 3; s += 7) {
      const x = cx + dx * off + (dy !== 0 ? s : 0);
      const y = cy + dy * off + (dx !== 0 ? s : 0);
      stripes.push(
        dx !== 0 ? (
          <rect key={`${key}${s}`} x={x - 6} y={y} width={12} height={4} fill={C.marking} fillOpacity={0.85} />
        ) : (
          <rect key={`${key}${s}`} x={x} y={y - 6} width={4} height={12} fill={C.marking} fillOpacity={0.85} />
        ),
      );
    }
    return stripes;
  };
  for (const x of ROADS) {
    for (const y of ROADS) {
      const ring = x === CENTER.x && y === CENTER.y;
      const dist = ring ? RING.outer - ROAD_HALF + 14 : 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        els.push(...zebra(x + dx * dist, y + dy * dist, dx, dy, `z${x}-${y}-${dx}-${dy}`));
      }
    }
  }
  // Roundabout lane line.
  els.push(<circle key="ringLine" cx={CENTER.x} cy={CENTER.y} r={RING.r} fill="none" stroke={C.marking} strokeOpacity={0.7} strokeWidth={2} strokeDasharray="10 9" />);
  // Manhole covers.
  const r = mulberry32(55);
  for (let k = 0; k < 14; k++) {
    const p = ROADS[Math.floor(r() * 5)];
    const s = 40 + r() * 920;
    const side = (r() - 0.5) * 24;
    const [x, y] = r() < 0.5 ? [p + side, s] : [s, p + side];
    els.push(
      <circle key={`m${k}`} cx={x} cy={y} r={4.5} fill="#3a3d43" stroke="#5c6068" strokeWidth={1} />,
    );
  }
  return <>{els}</>;
};

/* ---------------------------------------------------------------- The plaza */

const PLAZA_TREES: Tree[] = (() => {
  const out: Tree[] = [];
  const ring = RING.outer + 52;
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
    out.push({x: CENTER.x + Math.cos(a) * ring, y: CENTER.y + Math.sin(a) * ring, r: 13, seed: 900 + k});
  }
  return out;
})();

/** Patterns used by the static town. */
export const TownDefs: FC = () => (
  <>
    <pattern id="plazaTiles" width={14} height={14} patternUnits="userSpaceOnUse">
      <rect width={14} height={14} fill={C.plaza} />
      <path d="M0 0.5 H14 M0.5 0 V14" stroke={C.plazaLine} strokeWidth={1} />
    </pattern>
    <radialGradient id="waterGrad" cx="0.4" cy="0.4" r="0.7">
      <stop offset="0" stopColor="#8fd0f0" />
      <stop offset="1" stopColor={C.water} />
    </radialGradient>
  </>
);

/* ------------------------------------------------------------------ Compose */

const StaticTown: FC = () => {
  const buildings = BLOCKS.flatMap((b) => b.buildings);
  const trees = [...BLOCKS.flatMap((b) => b.trees), ...PLAZA_TREES];
  const cars = BLOCKS.flatMap((b) => b.cars);
  return (
    <g>
      <rect x={-200} y={-200} width={WORLD + 400} height={WORLD + 400} fill={C.grass} />
      {BLOCKS.map((b, i) => (
        <BlockGround key={i} b={b} />
      ))}
      <Roads />
      <Markings />
      {/* Roundabout island: kerb, lawn and the fountain basin (water is animated separately). */}
      <circle cx={CENTER.x} cy={CENTER.y} r={RING.island + 3} fill={C.sidewalk} stroke={C.kerb} strokeWidth={2} />
      <circle cx={CENTER.x} cy={CENTER.y} r={RING.island - 2} fill={C.lawn} />
      <circle cx={CENTER.x} cy={CENTER.y} r={RING.island - 9} fill={C.stone} stroke="#a59a84" strokeWidth={2} />
      {cars.map((car, i) => (
        <CarView key={i} car={car} />
      ))}
      {buildings.map((b, i) => (
        <polygon key={i} points={boxShadow(b.x, b.y, b.w, b.h, b.height)} fill="#000" fillOpacity={0.3} />
      ))}
      {buildings.map((b, i) => (
        <BuildingView key={i} b={b} />
      ))}
      {trees.map((t, i) => (
        <TreeShadow key={i} t={t} />
      ))}
      {trees.map((t, i) => (
        <TreeView key={i} t={t} />
      ))}
    </g>
  );
};

/** The static town as SVG markup, built once per process. */
const TOWN_MARKUP = renderToStaticMarkup(<StaticTown />);

export const Town: FC = () => <g dangerouslySetInnerHTML={{__html: TOWN_MARKUP}} />;

/** The fountain's water: ripples spreading from the jet. */
export const Fountain: FC<{frame: number}> = ({frame}) => {
  const rWater = RING.island - 13;
  return (
    <g>
      <circle cx={CENTER.x} cy={CENTER.y} r={rWater} fill="url(#waterGrad)" />
      {[0, 1, 2].map((k) => {
        const u = ((frame / 40 + k / 3) % 1 + 1) % 1;
        return (
          <circle
            key={k}
            cx={CENTER.x}
            cy={CENTER.y}
            r={4 + u * (rWater - 5)}
            fill="none"
            stroke="#e8f6ff"
            strokeOpacity={0.55 * (1 - u)}
            strokeWidth={1.5}
          />
        );
      })}
      <circle cx={CENTER.x} cy={CENTER.y} r={4 + Math.sin(frame * 0.7) * 0.8} fill="#f2fbff" />
      {Array.from({length: 8}, (_, k) => {
        const a = (k / 8) * Math.PI * 2 + hash(k) * 0.4;
        const d = 7 + ((frame * 0.6 + k * 3) % 8);
        return <circle key={k} cx={CENTER.x + Math.cos(a) * d} cy={CENTER.y + Math.sin(a) * d} r={1.2} fill="#ffffff" fillOpacity={0.8} />;
      })}
    </g>
  );
};
