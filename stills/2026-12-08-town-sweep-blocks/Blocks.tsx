// Sprite sheets of Town sweep's city blocks, drawn with the shared top-down
// town art in lib/topdown/town. Each cell holds one complete block (sidewalk,
// kerb, yard/park/parking, buildings or trees, and cast shadows) centred on
// the cell pivot, with transparent margin so shadows never clip.

import type {FC, ReactElement, ReactNode} from 'react';
import {
  BuildingView,
  CAR_COLORS,
  CarView,
  TOWN_COLORS,
  TreeShadow,
  TreeView,
  boxShadow,
  type Building,
  type Car,
  type Tree,
} from '../../lib/topdown/town';

const C = TOWN_COLORS;

/** Grid layout: 4 columns × 2 rows = 8 block variants. */
export const COLS = 4;
export const ROWS = 2;

/** Native world footprint matching an 88 × 72 block aspect ratio. */
export const WORLD_W = 144;
export const WORLD_H = (WORLD_W * 72) / 88;
const SIDEWALK = 10;

/** Square cell size in pixels for a block `blockWidth` pixels wide (even). */
export const cellFor = (blockWidth: number) => 2 * Math.ceil((blockWidth * 1.36) / 2);

type BlockSpec = {
  name: string;
  kind: 'buildings' | 'park' | 'parking';
  buildings?: Building[];
  trees?: Tree[];
  cars?: Car[];
};

const X0 = -WORLD_W / 2;
const Y0 = -WORLD_H / 2;
const LOT_X0 = X0 + SIDEWALK;
const LOT_Y0 = Y0 + SIDEWALK;
const LOT_W = WORLD_W - SIDEWALK * 2;
const LOT_H = WORLD_H - SIDEWALK * 2;

/** Eight curated block variants matching the 2D Town sweep previs look. */
export const BLOCKS: BlockSpec[] = [
  {
    name: 'terracotta hip hall',
    kind: 'buildings',
    buildings: [
      {x: LOT_X0 + 8, y: LOT_Y0 + 8, w: LOT_W - 16, h: LOT_H - 16, height: 22, roof: 'hip', color: '#b4553f', seed: 101},
    ],
  },
  {
    name: 'commercial flat pair',
    kind: 'buildings',
    buildings: [
      {x: LOT_X0 + 6, y: LOT_Y0 + 6, w: LOT_W - 12, h: 36, height: 18, roof: 'flat', color: '#6f7f8f', seed: 202},
      {x: LOT_X0 + 6, y: LOT_Y0 + 48, w: LOT_W - 12, h: LOT_H - 54, height: 15, roof: 'flat', color: '#8a5a44', seed: 203},
    ],
  },
  {
    name: 'twin ochre gables',
    kind: 'buildings',
    buildings: [
      {x: LOT_X0 + 6, y: LOT_Y0 + 7, w: 50, h: LOT_H - 14, height: 18, roof: 'gable', color: '#c9a76b', seed: 304},
      {x: LOT_X0 + 64, y: LOT_Y0 + 7, w: LOT_W - 70, h: LOT_H - 14, height: 20, roof: 'gable', color: '#b88a5a', seed: 305},
    ],
  },
  {
    name: 'parking lot',
    kind: 'parking',
    cars: [
      {x: LOT_X0 + 22, y: LOT_Y0 + 18, angle: Math.PI / 2, color: CAR_COLORS[1]},
      {x: LOT_X0 + 40, y: LOT_Y0 + 18, angle: Math.PI / 2, color: CAR_COLORS[3]},
      {x: LOT_X0 + 76, y: LOT_Y0 + 18, angle: Math.PI / 2, color: CAR_COLORS[2]},
      {x: LOT_X0 + 94, y: LOT_Y0 + 18, angle: Math.PI / 2, color: CAR_COLORS[0]},
      {x: LOT_X0 + 22, y: LOT_Y0 + LOT_H - 18, angle: Math.PI / 2, color: CAR_COLORS[4]},
      {x: LOT_X0 + 58, y: LOT_Y0 + LOT_H - 18, angle: Math.PI / 2, color: CAR_COLORS[5]},
      {x: LOT_X0 + 94, y: LOT_Y0 + LOT_H - 18, angle: Math.PI / 2, color: CAR_COLORS[2]},
    ],
  },
  {
    name: 'town park',
    kind: 'park',
    trees: [
      {x: LOT_X0 + 24, y: LOT_Y0 + 24, r: 15, seed: 501},
      {x: LOT_X0 + 52, y: LOT_Y0 + 36, r: 12, seed: 502},
      {x: LOT_X0 + 96, y: LOT_Y0 + 26, r: 14, seed: 503},
      {x: LOT_X0 + 30, y: LOT_Y0 + 72, r: 13, seed: 504},
      {x: LOT_X0 + 88, y: LOT_Y0 + 70, r: 16, seed: 505},
    ],
  },
  {
    name: 'slate flat and orange gable',
    kind: 'buildings',
    buildings: [
      {x: LOT_X0 + 6, y: LOT_Y0 + 6, w: 62, h: 42, height: 17, roof: 'flat', color: '#7c8c9c', seed: 601},
      {x: LOT_X0 + 6, y: LOT_Y0 + 54, w: LOT_W - 12, h: LOT_H - 60, height: 16, roof: 'gable', color: '#c2703f', seed: 602},
    ],
    trees: [{x: LOT_X0 + 94, y: LOT_Y0 + 27, r: 14, seed: 603}],
  },
  {
    name: 'crimson gable and olive shop',
    kind: 'buildings',
    buildings: [
      {x: LOT_X0 + 6, y: LOT_Y0 + 7, w: 56, h: LOT_H - 14, height: 21, roof: 'gable', color: '#9a4a4a', seed: 701},
      {x: LOT_X0 + 68, y: LOT_Y0 + 7, w: LOT_W - 74, h: LOT_H - 14, height: 15, roof: 'flat', color: '#5f6b5a', seed: 702},
    ],
  },
  {
    name: 'depot and tan annex',
    kind: 'buildings',
    buildings: [
      {x: LOT_X0 + 6, y: LOT_Y0 + 6, w: 68, h: LOT_H - 12, height: 22, roof: 'flat', color: '#6f7f8f', seed: 801},
      {x: LOT_X0 + 80, y: LOT_Y0 + 10, w: LOT_W - 86, h: LOT_H - 20, height: 16, roof: 'gable', color: '#b88a5a', seed: 802},
    ],
  },
];

const ParkingLines: FC = () => {
  const lines: ReactElement[] = [];
  const rows = [LOT_Y0 + 6, LOT_Y0 + LOT_H - 32];
  for (const row of rows) {
    for (let s = LOT_X0 + 12; s <= LOT_X0 + LOT_W - 12; s += 18) {
      lines.push(
        <line key={`${row}-${s}`} x1={s} y1={row} x2={s} y2={row + 26} stroke={C.marking} strokeOpacity={0.75} strokeWidth={1.4} />,
      );
    }
  }
  return <>{lines}</>;
};

const BlockCell: FC<{spec: BlockSpec}> = ({spec}) => {
  const fill = spec.kind === 'parking' ? C.asphaltLight : spec.kind === 'park' ? C.lawn : C.grass;
  const buildings = spec.buildings ?? [];
  const trees = spec.trees ?? [];
  const cars = spec.cars ?? [];
  return (
    <g>
      <rect x={X0} y={Y0} width={WORLD_W} height={WORLD_H} fill={C.sidewalk} />
      <rect x={X0} y={Y0} width={WORLD_W} height={WORLD_H} fill="none" stroke={C.kerb} strokeWidth={2} />
      <rect x={LOT_X0} y={LOT_Y0} width={LOT_W} height={LOT_H} fill={fill} />
      {spec.kind === 'park' && (
        <>
          <path
            d={`M${LOT_X0} ${LOT_Y0 + LOT_H * 0.62} Q${LOT_X0 + LOT_W * 0.48} ${LOT_Y0 + LOT_H * 0.25} ${LOT_X0 + LOT_W} ${LOT_Y0 + LOT_H * 0.48}`}
            fill="none"
            stroke="#d9cfb6"
            strokeWidth={6}
          />
          <ellipse cx={LOT_X0 + 34} cy={LOT_Y0 + 30} rx={20} ry={12} fill={C.grassDark} fillOpacity={0.45} />
          <ellipse cx={LOT_X0 + 92} cy={LOT_Y0 + 68} rx={22} ry={13} fill={C.grassDark} fillOpacity={0.45} />
        </>
      )}
      {spec.kind === 'parking' && <ParkingLines />}
      {spec.kind === 'buildings' && (
        <rect x={LOT_X0 + 3} y={LOT_Y0 + 3} width={LOT_W - 6} height={LOT_H - 6} fill="#b5aa92" fillOpacity={0.45} />
      )}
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

const Cells: FC<{width: number; blockWidth: number}> = ({width, blockWidth}) => {
  const cell = width / COLS;
  const scale = blockWidth / WORLD_W;
  return (
    <>
      {BLOCKS.map((spec, index) => {
        const c = index % COLS;
        const r = Math.floor(index / COLS);
        return (
          <g
            key={spec.name}
            transform={`translate(${c * cell + cell / 2} ${r * cell + cell / 2}) scale(${scale})`}
          >
            <BlockCell spec={spec} />
          </g>
        );
      })}
    </>
  );
};

/** The sheet itself: transparent background, for games. */
export const SheetPage =
  (blockWidth: number): FC<{width: number; height: number}> =>
  ({width, height}) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <Cells width={width} blockWidth={blockWidth} />
    </svg>
  );

/** The same cells over Town sweep's asphalt, with the cell grid, for judging. */
export const PreviewPage =
  (blockWidth: number): FC<{width: number; height: number}> =>
  ({width, height}) => {
    const cell = width / COLS;
    const lines: ReactNode[] = [];
    for (let c = 1; c < COLS; c++) {
      lines.push(<path key={`v${c}`} d={`M ${c * cell} 0 L ${c * cell} ${height}`} stroke="#ffffff" strokeOpacity={0.1} />);
    }
    for (let r = 1; r < ROWS; r++) {
      lines.push(<path key={`h${r}`} d={`M 0 ${r * cell} L ${width} ${r * cell}`} stroke="#ffffff" strokeOpacity={0.1} />);
    }
    return (
      <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <rect width={width} height={height} fill={C.asphalt} />
        {lines}
        <Cells width={width} blockWidth={blockWidth} />
      </svg>
    );
  };
