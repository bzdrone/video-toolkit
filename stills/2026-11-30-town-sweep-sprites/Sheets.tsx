// Sprite sheets of Town sweep's units and items, drawn with the shared art in
// lib/topdown. Every cell is the same size, with the sprite's pivot at the
// cell's centre. Columns are headings: column i faces i × 22.5° clockwise from
// facing right (+x), so column 0 faces right and column 4 faces down. Rows are
// the parts listed in ROWS.

import type {FC, ReactNode} from 'react';
import {BuggyBody, BuggyGun, HullShadow, PALETTE, TankHull, TankTurret, deg} from '../../lib/topdown/vehicles';
import {ITEM_BADGE_POINTS, ITEM_LOOK, ItemIcon, type ItemKind} from '../../lib/topdown/items';

/** Headings per row. */
export const ANGLES = 16;

/**
 * Radius around the pivot, in world units, that every part fits inside:
 * the tank hull with its shadow is the largest (about 34.5).
 */
const REACH = 35;

/** Length of the tank hull in world units (its tracks). */
export const TANK_LENGTH = 46;

/** Cell size in pixels for a tank `tankPixels` long: even, so the pivot is a pixel corner. */
export const cellFor = (tankPixels: number) => 2 * Math.ceil((REACH * tankPixels) / TANK_LENGTH);

const ITEMS: ItemKind[] = ['rapid', 'triple', 'star', 'repair'];

/** One row per part. Rotating parts fill all ANGLES columns; items fill one column each. */
export const ROWS: {name: string; draw: (heading: number, column: number) => ReactNode}[] = [
  {
    name: 'player tank hull',
    draw: (h) => (
      <>
        <HullShadow kind="tank" heading={h} />
        <TankHull look={PALETTE.player} tread={0} enemy={false} />
      </>
    ),
  },
  {name: 'player tank turret', draw: () => <TankTurret look={PALETTE.player} enemy={false} recoil={0} />},
  {
    name: 'enemy tank hull',
    draw: (h) => (
      <>
        <HullShadow kind="tank" heading={h} />
        <TankHull look={PALETTE.tank} tread={0} enemy />
      </>
    ),
  },
  {name: 'enemy tank turret', draw: () => <TankTurret look={PALETTE.tank} enemy recoil={0} />},
  {
    name: 'buggy body',
    draw: (h) => (
      <>
        <HullShadow kind="buggy" heading={h} />
        <BuggyBody look={PALETTE.buggy} wreck={false} />
      </>
    ),
  },
  {name: 'buggy gun', draw: () => <BuggyGun look={PALETTE.buggy} recoil={0} />},
  {
    name: 'items (rapid, triple, star, repair)',
    draw: (_h, column) => {
      const kind = ITEMS[column];
      if (!kind) return null;
      const look = ITEM_LOOK[kind];
      // Items don't turn, so they are drawn upright (undoing the heading).
      return (
        <g transform={`rotate(${-(column * 360) / ANGLES})`}>
          <ellipse cx={4} cy={6} rx={13} ry={11} fill="#000" fillOpacity={0.3} />
          <polygon points={ITEM_BADGE_POINTS} fill={look.color} stroke={look.light} strokeWidth={2.5} />
          <ItemIcon kind={kind} />
        </g>
      );
    },
  },
];

/** The sheet's cells, for a page `width` pixels wide. */
const Cells: FC<{width: number}> = ({width}) => {
  const cell = width / ANGLES;
  const scale = (cell / 2) / REACH;
  return (
    <>
      {ROWS.map((row, r) =>
        Array.from({length: ANGLES}, (_, c) => {
          const heading = (c * 2 * Math.PI) / ANGLES;
          return (
            <g
              key={`${r}-${c}`}
              transform={`translate(${c * cell + cell / 2} ${r * cell + cell / 2}) scale(${scale}) rotate(${deg(heading)})`}
            >
              {row.draw(heading, c)}
            </g>
          );
        }),
      )}
    </>
  );
};

/** The sheet itself: transparent background, for games. */
export const SheetPage: FC<{width: number; height: number}> = ({width, height}) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
    <Cells width={width} />
  </svg>
);

/** The same cells over Town sweep's asphalt, with the cell grid, for judging sizes. */
export const PreviewPage: FC<{width: number; height: number}> = ({width, height}) => {
  const cell = width / ANGLES;
  const lines: ReactNode[] = [];
  for (let c = 1; c < ANGLES; c++) {
    lines.push(<path key={`v${c}`} d={`M ${c * cell} 0 L ${c * cell} ${height}`} stroke="#ffffff" strokeOpacity={0.08} />);
  }
  for (let r = 1; r < ROWS.length; r++) {
    lines.push(<path key={`h${r}`} d={`M 0 ${r * cell} L ${width} ${r * cell}`} stroke="#ffffff" strokeOpacity={0.08} />);
  }
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <rect width={width} height={height} fill="#474b53" />
      {lines}
      <Cells width={width} />
    </svg>
  );
};
