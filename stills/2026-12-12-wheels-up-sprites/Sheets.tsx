// Sprite sheets of Wheels Up's vehicles and driver, drawn with the shared art
// in lib/topdown and the video's looks in lib/wheels-up. Each sheet is a grid
// of equal square cells with the pivot at the cell's centre. A sheet holds
// states (a car with its lights on, a wreck), each a run of frames: headings
// for parts that turn, flicker frames for the afterburner. Frame n of the
// sheet is state floor(n / frames), frame n mod frames, and sits at column
// n mod columns, row floor(n / columns).

import type {FC, ReactNode} from 'react';
import {Afterburner, Jet, JetShadow} from '../../lib/topdown/aircraft';
import {CAR_SIZE, CarShadow, FuelTruck, MpJeep, MuscleCar, PoliceCar, Sedan} from '../../lib/topdown/cars';
import {Person} from '../../lib/topdown/people';
import {CAR_COLORS, TOWN_COLORS} from '../../lib/topdown/town';
import {deg} from '../../lib/topdown/vehicles';
import {DRIVER, jetShadow} from '../../lib/wheels-up/looks';
import {C} from '../../lib/wheels-up/palette';
import {MAX_BANK} from '../../lib/wheels-up/timeline';

/** Headings per turning state: column 0 faces right (+x), turning clockwise. */
export const ANGLES = 32;

/** Length of the muscle car in world units; formats are named after it in pixels. */
export const CAR_LENGTH = CAR_SIZE.muscle.len;

export type State = {name: string; draw: (i: number) => ReactNode};

export type Sheet = {
  /** Radius around the pivot, in world units, that every state fits inside, with a pixel or so to spare (check.tsx measures it). */
  reach: number;
  /** Frames per state: ANGLES for parts that turn. */
  frames: number;
  /** Cells per row of the sheet. */
  columns: number;
  /** Whether frame i is heading i (drawn turned) or an animation frame (drawn facing +x). */
  turns: boolean;
  states: State[];
  /** The preview's background, from the video. */
  ground: string;
};

/** Cell size in pixels at a format whose muscle car is `carPixels` long: even, so the pivot is a pixel corner. */
export const cellFor = (sheet: Sheet, carPixels: number) => 2 * Math.ceil((sheet.reach * carPixels) / CAR_LENGTH);

export const gridOf = (sheet: Sheet) => {
  const total = sheet.states.length * sheet.frames;
  return {columns: sheet.columns, rows: Math.ceil(total / sheet.columns)};
};

export const sizeOf = (sheet: Sheet, carPixels: number) => {
  const cell = cellFor(sheet, carPixels);
  const g = gridOf(sheet);
  return {width: g.columns * cell, height: g.rows * cell};
};

const heading = (i: number) => (i * 2 * Math.PI) / ANGLES;

/** A road vehicle with its drop shadow, which falls bottom-right whatever the heading. */
const car = (kind: Parameters<typeof CarShadow>[0]['kind'], body: ReactNode) => (i: number) => (
  <>
    <CarShadow kind={kind} heading={heading(i)} />
    {body}
  </>
);

/* Light bars flash in two halves every 4 frames; these frames light one half or the other. */
const POLICE_RED = 0;
const POLICE_BLUE = 4;
// The jeep's bar runs 2 frames ahead of the frame it's given.
const JEEP_RED = 6;
const JEEP_AMBER = 2;

/** Road vehicles and the driver: 32 headings each. */
export const VEHICLES: Sheet = {
  reach: 31,
  frames: ANGLES,
  columns: ANGLES,
  turns: true,
  ground: TOWN_COLORS.asphalt,
  states: [
    {name: 'muscle car', draw: car('muscle', <MuscleCar />)},
    {name: 'muscle car braking', draw: car('muscle', <MuscleCar brake={1} />)},
    {name: 'muscle car wreck', draw: car('muscle', <MuscleCar wreck />)},
    ...CAR_COLORS.map((color, k) => ({name: `sedan, colour ${k} (${color})`, draw: car('sedan', <Sedan color={color} />)})),
    {name: 'police cruiser, red light lit', draw: car('police', <PoliceCar frame={POLICE_RED} />)},
    {name: 'police cruiser, blue light lit', draw: car('police', <PoliceCar frame={POLICE_BLUE} />)},
    {name: 'police cruiser, lights off', draw: car('police', <PoliceCar frame={0} lights={0} />)},
    {name: 'MP jeep, red light lit', draw: car('jeep', <MpJeep frame={JEEP_RED} />)},
    {name: 'MP jeep, amber light lit', draw: car('jeep', <MpJeep frame={JEEP_AMBER} />)},
    {name: 'MP jeep, lights off', draw: car('jeep', <MpJeep frame={0} lights={0} />)},
    {name: 'MP jeep wreck', draw: car('jeep', <MpJeep frame={0} wreck />)},
    ...[0, 0.25, 0.75].map((stride) => ({
      name: `driver, stride ${stride}`,
      draw: () => (
        <g transform={`scale(${DRIVER.scale})`}>
          <Person shirt={DRIVER.shirt} hair={DRIVER.hair} stride={stride} />
        </g>
      ),
    })),
  ],
};

const bankedShadow = jetShadow(0, MAX_BANK).squash;

/** The jet and its shadow, and the fuel truck: 32 headings each, two rows per state. */
export const LARGE: Sheet = {
  reach: 69,
  frames: ANGLES,
  columns: ANGLES / 2,
  turns: true,
  ground: C.concrete,
  states: [
    {name: 'jet parked, canopy open, empty', draw: () => <Jet frame={0} canopy={1} pilot={false} />},
    {name: 'jet, canopy shut, pilot in', draw: () => <Jet frame={0} />},
    {name: 'jet banking left', draw: () => <Jet frame={0} bank={-MAX_BANK} />},
    {name: 'jet banking right', draw: () => <Jet frame={0} bank={MAX_BANK} />},
    {name: 'jet shadow', draw: () => <JetShadow />},
    {
      name: 'jet shadow, banked',
      draw: () => (
        <g transform={`scale(1 ${bankedShadow})`}>
          <JetShadow />
        </g>
      ),
    },
    {name: 'fuel truck', draw: car('fuel', <FuelTruck />)},
    {name: 'fuel truck wreck', draw: car('fuel', <FuelTruck wreck />)},
  ],
};

/** Video frames whose afterburner flicker spans its range, shortest flame to longest (`flick` 0.65, 0.79, 0.95, 1.08). */
export const FLICKER = [17, 8, 18, 20];

/** The afterburner, facing right: four flicker frames at full and half burner. */
export const BURNER: Sheet = {
  reach: 115,
  frames: FLICKER.length,
  columns: FLICKER.length,
  turns: false,
  ground: C.runway,
  states: [1, 0.5].map((burner) => ({
    name: `afterburner ${burner}`,
    draw: (i: number) => <Afterburner frame={FLICKER[i]} burner={burner} />,
  })),
};

export const SHEETS = {vehicles: VEHICLES, large: LARGE, burner: BURNER};

const Cells: FC<{sheet: Sheet; width: number}> = ({sheet, width}) => {
  const cell = width / sheet.columns;
  const scale = cell / 2 / sheet.reach;
  return (
    <>
      {sheet.states.map((state, s) =>
        Array.from({length: sheet.frames}, (_, i) => {
          const n = s * sheet.frames + i;
          const x = (n % sheet.columns) * cell + cell / 2;
          const y = Math.floor(n / sheet.columns) * cell + cell / 2;
          const turn = sheet.turns ? ` rotate(${deg(heading(i))})` : '';
          return (
            <g key={n} transform={`translate(${x} ${y}) scale(${scale})${turn}`}>
              {state.draw(i)}
            </g>
          );
        }),
      )}
    </>
  );
};

/** The sheet itself: transparent background, for games. */
export const sheetPage =
  (sheet: Sheet): FC<{width: number; height: number}> =>
  ({width, height}) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <Cells sheet={sheet} width={width} />
    </svg>
  );

/** The same cells over a ground from the video, with the cell grid, for judging sizes. */
export const previewPage =
  (sheet: Sheet): FC<{width: number; height: number}> =>
  ({width, height}) => {
    const cell = width / sheet.columns;
    const lines: ReactNode[] = [];
    for (let c = 1; c < sheet.columns; c++) {
      lines.push(<path key={`v${c}`} d={`M ${c * cell} 0 L ${c * cell} ${height}`} stroke="#121720" strokeOpacity={0.18} />);
    }
    for (let r = 1; r < Math.round(height / cell); r++) {
      lines.push(<path key={`h${r}`} d={`M 0 ${r * cell} L ${width} ${r * cell}`} stroke="#121720" strokeOpacity={0.18} />);
    }
    return (
      <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <rect width={width} height={height} fill={sheet.ground} />
        {lines}
        <Cells sheet={sheet} width={width} />
      </svg>
    );
  };
