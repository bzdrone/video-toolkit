// Sprite sheets of Main Street USA's city blocks (4 columns × 2 rows), drawn
// directly from lib/topdown/town and lib/topdown/main-street.
// Each cell centres an 88 × 72 block footprint inside a 120 × 120 square cell
// so cast shadows have clean transparent margins and never clip.

import type {FC, ReactNode} from 'react';
import {
  AWNING_COLORS,
  AwningView,
  BaseballFieldView,
  FireEngineView,
  MainStreetDefs,
  PoolView,
  SHOP_ROOFS,
  SUBURB_ROOFS,
  SchoolBusView,
  TownSquareGazeboView,
  USA_CAR_COLORS,
  USA_COLORS,
  WaterTowerView,
  type Awning,
  type Pool,
} from '../../lib/topdown/main-street';
import {BuildingView, CarView, TreeShadow, TreeView, boxShadow, type Building, type Car, type Tree} from '../../lib/topdown/town';

const C = USA_COLORS;

export const COLS = 4;
export const ROWS = 2;

export const WORLD_W = 144;
export const WORLD_H = (WORLD_W * 72) / 88; // ~117.82
const SIDEWALK = 9;

/** Square cell size in pixels for a block `blockWidth` pixels wide (even). */
export const cellFor = (blockWidth: number) => 2 * Math.ceil((blockWidth * 1.36) / 2);

const X0 = -WORLD_W / 2;
const Y0 = -WORLD_H / 2;
const LOT_X0 = X0 + SIDEWALK;
const LOT_Y0 = Y0 + SIDEWALK;
const LOT_W = WORLD_W - SIDEWALK * 2;
const LOT_H = WORLD_H - SIDEWALK * 2;

type UsaBlockSpec = {
  name: string;
  render: () => ReactNode;
};

const StorefrontBlock: FC<{faces: 'east' | 'west'; seedOffset: number}> = ({faces, seedOffset}) => {
  const facesRight = faces === 'east';
  const stepY = LOT_H / 3;
  const buildings: Building[] = [];
  const awnings: Awning[] = [];
  for (let k = 0; k < 3; k++) {
    const sy = LOT_Y0 + k * stepY + 2;
    const sh = stepY - 4;
    const sw = LOT_W - 22;
    const sx = facesRight ? LOT_X0 + 12 : LOT_X0 + 10;
    buildings.push({
      x: sx,
      y: sy,
      w: sw,
      h: sh,
      height: 17 + (k % 2) * 4,
      roof: 'flat',
      color: SHOP_ROOFS[(seedOffset + k) % SHOP_ROOFS.length],
      seed: 4100 + seedOffset * 10 + k,
    });
    awnings.push({
      x: facesRight ? sx + sw : sx - 8,
      y: sy + 3,
      w: 8,
      h: sh - 6,
      color: AWNING_COLORS[(seedOffset + k) % AWNING_COLORS.length],
      vertical: true,
    });
  }
  return (
    <g>
      <rect x={X0} y={Y0} width={WORLD_W} height={WORLD_H} fill={C.sidewalk} stroke={C.kerb} strokeWidth={2} />
      <rect x={LOT_X0} y={LOT_Y0} width={LOT_W} height={LOT_H} fill="#bdb6a6" />
      {buildings.map((b, i) => (
        <polygon key={`s${i}`} points={boxShadow(b.x, b.y, b.w, b.h, b.height)} fill="#000" fillOpacity={0.28} />
      ))}
      {buildings.map((b, i) => (
        <BuildingView key={`b${i}`} b={b} />
      ))}
      {awnings.map((a, i) => (
        <AwningView key={`a${i}`} a={a} />
      ))}
    </g>
  );
};

export const USA_SHEET_BLOCKS: UsaBlockSpec[] = [
  {
    name: 'baseball diamond',
    render: () => {
      const d1 = {x: LOT_X0 + 8, y: LOT_Y0 + LOT_H - 46, w: 10, h: 24};
      const d2 = {x: LOT_X0 + 28, y: LOT_Y0 + LOT_H - 14, w: 24, h: 10};
      const tree: Tree = {x: LOT_X0 + LOT_W - 14, y: LOT_Y0 + 14, r: 10, seed: 9403};
      return (
        <g>
          <rect x={X0} y={Y0} width={WORLD_W} height={WORLD_H} fill={C.sidewalk} stroke={C.kerb} strokeWidth={2} />
          <BaseballFieldView x={LOT_X0} y={LOT_Y0} w={LOT_W} h={LOT_H} outR={78} baseD={34} homeOffset={22} />
          {[d1, d2].map((d, i) => (
            <g key={i}>
              <polygon points={boxShadow(d.x, d.y, d.w, d.h, 6)} fill="#000" fillOpacity={0.25} />
              <rect x={d.x} y={d.y} width={d.w} height={d.h} fill="#8a969e" stroke="#4d555c" strokeWidth={1.2} />
            </g>
          ))}
          <TreeShadow t={tree} />
          <TreeView t={tree} />
        </g>
      );
    },
  },
  {
    name: 'schoolhouse and yellow buses',
    render: () => {
      const school: Building = {x: LOT_X0 + 8, y: LOT_Y0 + 6, w: LOT_W - 16, h: 38, height: 17, roof: 'hip', color: '#a34538', seed: 9101};
      const tree: Tree = {x: LOT_X0 + 14, y: LOT_Y0 + LOT_H - 12, r: 9, seed: 9102};
      return (
        <g>
          <rect x={X0} y={Y0} width={WORLD_W} height={WORLD_H} fill={C.sidewalk} stroke={C.kerb} strokeWidth={2} />
          <rect x={LOT_X0} y={LOT_Y0} width={LOT_W} height={LOT_H} fill={C.grass} />
          <rect x={LOT_X0 + 6} y={LOT_Y0 + 48} width={LOT_W - 12} height={LOT_H - 54} fill="#4d525c" />
          <rect x={LOT_X0 + 12} y={LOT_Y0 + 53} width={54} height={32} fill="none" stroke={C.white} strokeOpacity={0.85} strokeWidth={1.3} />
          <line x1={LOT_X0 + 39} y1={LOT_Y0 + 53} x2={LOT_X0 + 39} y2={LOT_Y0 + 85} stroke={C.white} strokeOpacity={0.85} strokeWidth={1.2} />
          <circle cx={LOT_X0 + 39} cy={LOT_Y0 + 69} r={6} fill="none" stroke={C.white} strokeOpacity={0.85} strokeWidth={1.2} />
          <SchoolBusView x={LOT_X0 + LOT_W - 22} y={LOT_Y0 + 69} angle={Math.PI / 2} />
          <SchoolBusView x={LOT_X0 + LOT_W - 44} y={LOT_Y0 + 92} angle={0} />
          <polygon points={boxShadow(school.x, school.y, school.w, school.h, school.height)} fill="#000" fillOpacity={0.28} />
          <BuildingView b={school} />
          <TreeShadow t={tree} />
          <TreeView t={tree} />
        </g>
      );
    },
  },
  {
    name: 'water tower and firehouse',
    render: () => {
      const firehouse: Building = {x: LOT_X0 + LOT_W - 52, y: LOT_Y0 + 10, w: 46, h: 48, height: 17, roof: 'flat', color: '#a83c34', seed: 9301};
      const tree: Tree = {x: LOT_X0 + 20, y: LOT_Y0 + LOT_H - 18, r: 10.5, seed: 9302};
      return (
        <g>
          <rect x={X0} y={Y0} width={WORLD_W} height={WORLD_H} fill={C.sidewalk} stroke={C.kerb} strokeWidth={2} />
          <rect x={LOT_X0} y={LOT_Y0} width={LOT_W} height={LOT_H} fill={C.grass} />
          <rect x={LOT_X0 + LOT_W - 58} y={LOT_Y0 + 60} width={54} height={36} fill="#c8c2b4" />
          <FireEngineView x={LOT_X0 + LOT_W - 32} y={LOT_Y0 + 78} />
          <WaterTowerView cx={LOT_X0 + 30} cy={LOT_Y0 + 34} r={20} />
          <polygon points={boxShadow(firehouse.x, firehouse.y, firehouse.w, firehouse.h, firehouse.height)} fill="#000" fillOpacity={0.28} />
          <BuildingView b={firehouse} />
          <TreeShadow t={tree} />
          <TreeView t={tree} />
        </g>
      );
    },
  },
  {
    name: 'retro diner and drive-in',
    render: () => {
      const diner: Building = {x: LOT_X0 + 12, y: LOT_Y0 + 8, w: LOT_W - 24, h: 38, height: 14, roof: 'flat', color: '#5caab2', seed: 9201};
      const awning: Awning = {x: LOT_X0 + 16, y: LOT_Y0 + 46, w: LOT_W - 32, h: 6, color: '#e0485a', vertical: false};
      const cars: Car[] = [0, 1, 2, 3].map((k) => ({
        x: LOT_X0 + 22 + k * 27,
        y: LOT_Y0 + LOT_H - 15,
        angle: -Math.PI / 2 + 0.25,
        color: USA_CAR_COLORS[(k + 2) % USA_CAR_COLORS.length],
      }));
      return (
        <g>
          <rect x={X0} y={Y0} width={WORLD_W} height={WORLD_H} fill={C.sidewalk} stroke={C.kerb} strokeWidth={2} />
          <rect x={LOT_X0} y={LOT_Y0} width={LOT_W} height={LOT_H} fill="#50555e" />
          <rect x={LOT_X0 + 12} y={LOT_Y0 + 46} width={LOT_W - 24} height={16} fill="url(#dinerCheck)" stroke="#3a3d44" strokeWidth={1} />
          {[0, 1, 2, 3, 4].map((k) => (
            <line key={k} x1={LOT_X0 + 10 + k * 27} y1={LOT_Y0 + LOT_H - 3} x2={LOT_X0 + 17 + k * 27} y2={LOT_Y0 + LOT_H - 27} stroke={C.white} strokeOpacity={0.75} strokeWidth={1.4} />
          ))}
          {cars.map((car, i) => (
            <CarView key={i} car={car} />
          ))}
          <polygon points={boxShadow(diner.x, diner.y, diner.w, diner.h, diner.height)} fill="#000" fillOpacity={0.28} />
          <BuildingView b={diner} />
          <AwningView a={awning} />
        </g>
      );
    },
  },
  {
    name: 'main street east storefronts',
    render: () => <StorefrontBlock faces="east" seedOffset={0} />,
  },
  {
    name: 'main street west storefronts',
    render: () => <StorefrontBlock faces="west" seedOffset={2} />,
  },
  {
    name: 'suburban homes and swimming pools',
    render: () => {
      const houses: Building[] = [
        {x: LOT_X0 + 8, y: LOT_Y0 + 6, w: 52, h: 36, height: 14, roof: 'gable', color: SUBURB_ROOFS[0], seed: 6101},
        {x: LOT_X0 + 8, y: LOT_Y0 + LOT_H - 42, w: 52, h: 36, height: 14, roof: 'hip', color: SUBURB_ROOFS[1], seed: 6102},
      ];
      const pools: Pool[] = [
        {x: LOT_X0 + LOT_W - 44, y: LOT_Y0 + 14, w: 34, h: 20},
        {x: LOT_X0 + LOT_W - 44, y: LOT_Y0 + LOT_H - 34, w: 34, h: 20},
      ];
      const cars: Car[] = [
        {x: LOT_X0 + 18, y: LOT_Y0 + 46, angle: 0, color: USA_CAR_COLORS[1]},
        {x: LOT_X0 + 18, y: LOT_Y0 + LOT_H - 4, angle: 0, color: USA_CAR_COLORS[4]},
      ];
      return (
        <g>
          <rect x={X0} y={Y0} width={WORLD_W} height={WORLD_H} fill={C.sidewalk} stroke={C.kerb} strokeWidth={2} />
          <rect x={LOT_X0} y={LOT_Y0} width={LOT_W} height={LOT_H} fill={C.grass} />
          <line x1={LOT_X0} y1={0} x2={LOT_X0 + LOT_W} y2={0} stroke="#f5f2ea" strokeWidth={2} />
          <line x1={0} y1={LOT_Y0} x2={0} y2={LOT_Y0 + LOT_H} stroke="#f5f2ea" strokeOpacity={0.7} strokeWidth={1.6} />
          <rect x={LOT_X0} y={LOT_Y0 + 40} width={32} height={9} fill="#ccc6b8" />
          <rect x={LOT_X0} y={LOT_Y0 + LOT_H - 10} width={32} height={9} fill="#ccc6b8" />
          {pools.map((p, i) => (
            <PoolView key={i} p={p} />
          ))}
          {cars.map((car, i) => (
            <CarView key={i} car={car} />
          ))}
          {houses.map((b, i) => (
            <polygon key={`s${i}`} points={boxShadow(b.x, b.y, b.w, b.h, b.height)} fill="#000" fillOpacity={0.28} />
          ))}
          {houses.map((b, i) => (
            <BuildingView key={`b${i}`} b={b} />
          ))}
        </g>
      );
    },
  },
  {
    name: 'courthouse town square gazebo',
    render: () => {
      const trees: Tree[] = [
        {x: LOT_X0 + 18, y: LOT_Y0 + 18, r: 11, seed: 5500},
        {x: LOT_X0 + LOT_W - 18, y: LOT_Y0 + 18, r: 11, seed: 5501},
        {x: LOT_X0 + 18, y: LOT_Y0 + LOT_H - 18, r: 11, seed: 5502},
        {x: LOT_X0 + LOT_W - 18, y: LOT_Y0 + LOT_H - 18, r: 11, seed: 5503},
      ];
      return (
        <g>
          <rect x={X0} y={Y0} width={WORLD_W} height={WORLD_H} fill={C.sidewalk} stroke={C.kerb} strokeWidth={2} />
          <rect x={LOT_X0} y={LOT_Y0} width={LOT_W} height={LOT_H} fill={C.grassStripe} />
          <line x1={LOT_X0} y1={LOT_Y0} x2={LOT_X0 + LOT_W} y2={LOT_Y0 + LOT_H} stroke={C.sidewalk} strokeWidth={7} />
          <line x1={LOT_X0 + LOT_W} y1={LOT_Y0} x2={LOT_X0} y2={LOT_Y0 + LOT_H} stroke={C.sidewalk} strokeWidth={7} />
          <TownSquareGazeboView cx={0} cy={0} r={24} />
          {trees.map((t, i) => (
            <TreeShadow key={`ts${i}`} t={t} />
          ))}
          {trees.map((t, i) => (
            <TreeView key={`t${i}`} t={t} />
          ))}
        </g>
      );
    },
  },
];

const Cells: FC<{width: number; blockWidth: number}> = ({width, blockWidth}) => {
  const cell = width / COLS;
  const scale = blockWidth / WORLD_W;
  return (
    <>
      {USA_SHEET_BLOCKS.map((spec, index) => {
        const c = index % COLS;
        const r = Math.floor(index / COLS);
        return (
          <g key={spec.name} transform={`translate(${c * cell + cell / 2} ${r * cell + cell / 2}) scale(${scale})`}>
            {spec.render()}
          </g>
        );
      })}
    </>
  );
};

export const SheetPage =
  (blockWidth: number): FC<{width: number; height: number}> =>
  ({width, height}) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <defs>
        <MainStreetDefs />
      </defs>
      <Cells width={width} blockWidth={blockWidth} />
    </svg>
  );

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
        <defs>
          <MainStreetDefs />
        </defs>
        <rect width={width} height={height} fill={C.asphalt} />
        {lines}
        <Cells width={width} blockWidth={blockWidth} />
      </svg>
    );
  };
