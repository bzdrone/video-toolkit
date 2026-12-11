// Sprite sheets of Time to Spare's rally car, drawn with the shared art in
// lib/topdown/rally. Every cell is square with the car's pivot at the cell's
// centre. Columns are headings: column i faces i * 11.25° clockwise from
// facing right (+x). Rows hold normal and braking states.

import type {FC, ReactNode} from 'react';
import {RALLY_LOOK, RALLY_SIZE, RallyCar, RallyShadow} from '../../lib/topdown/rally';
import {deg} from '../../lib/topdown/vehicles';

/** Headings per row. */
export const ANGLES = 32;

/**
 * Radius around the pivot, in world units, that the car and its drop shadow
 * fit inside: the 40x20 car with a 4-unit shadow offset reaches ~27.43.
 */
const REACH = 30;

/** Length of the rally car in world units. */
export const CAR_LENGTH = RALLY_SIZE.len;

/** Cell size in pixels for a car `carPixels` long: even, so the pivot is a pixel corner. */
export const cellFor = (carPixels: number) => 2 * Math.ceil((REACH * carPixels) / CAR_LENGTH);

export const ROWS: {name: string; draw: (heading: number) => ReactNode}[] = [
  {
    name: 'rally car',
    draw: (h) => (
      <>
        <RallyShadow heading={h} />
        <RallyCar look={RALLY_LOOK} lamps={1} brake={0} frost={0.25} />
      </>
    ),
  },
  {
    name: 'rally car braking',
    draw: (h) => (
      <>
        <RallyShadow heading={h} />
        <RallyCar look={RALLY_LOOK} lamps={1} brake={1} frost={0.25} />
      </>
    ),
  },
];

const Cells: FC<{width: number}> = ({width}) => {
  const cell = width / ANGLES;
  const scale = cell / 2 / REACH;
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
              {row.draw(heading)}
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

/** The same cells over Time to Spare's packed snow, with the cell grid, for judging sizes. */
export const PreviewPage: FC<{width: number; height: number}> = ({width, height}) => {
  const cell = width / ANGLES;
  const lines: ReactNode[] = [];
  for (let c = 1; c < ANGLES; c++) {
    lines.push(<path key={`v${c}`} d={`M ${c * cell} 0 L ${c * cell} ${height}`} stroke="#121720" strokeOpacity={0.14} />);
  }
  for (let r = 1; r < ROWS.length; r++) {
    lines.push(<path key={`h${r}`} d={`M 0 ${r * cell} L ${width} ${r * cell}`} stroke="#121720" strokeOpacity={0.14} />);
  }
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <rect width={width} height={height} fill="#d2e1ec" />
      {lines}
      <Cells width={width} />
    </svg>
  );
};
