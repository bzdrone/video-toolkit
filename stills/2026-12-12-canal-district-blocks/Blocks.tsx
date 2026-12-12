// Sprite sheets of Canal District's European city blocks (4 columns × 2 rows),
// drawn directly from lib/topdown/town and lib/topdown/canal-town.
// Each cell centres an 88 × 72 block footprint inside a 120 × 120 square cell
// so cast shadows have clean transparent margins and never clip.

import type {FC, ReactNode} from 'react';
import {
  CANAL_COLORS,
  CafeUmbrellaView,
  CanalBoatView,
  CanalBridgeView,
  type CafeUmbrella,
} from '../../lib/topdown/canal-town';
import {BuildingView, TreeShadow, TreeView, boxShadow, type Building, type Tree} from '../../lib/topdown/town';

const C = CANAL_COLORS;

export const COLS = 4;
export const ROWS = 2;

export const WORLD_W = 144;
export const WORLD_H = (WORLD_W * 72) / 88; // ~117.82
const SIDEWALK = 8;

/** Square cell size in pixels for a block `blockWidth` pixels wide (even). */
export const cellFor = (blockWidth: number) => 2 * Math.ceil((blockWidth * 1.36) / 2);

const X0 = -WORLD_W / 2;
const Y0 = -WORLD_H / 2;
const LOT_X0 = X0 + SIDEWALK;
const LOT_Y0 = Y0 + SIDEWALK;
const LOT_W = WORLD_W - SIDEWALK * 2;
const LOT_H = WORLD_H - SIDEWALK * 2;

type CanalBlockSpec = {
  name: string;
  render: () => ReactNode;
};

const RowhouseBlock: FC<{buildings: Building[]; trees: Tree[]}> = ({buildings, trees}) => (
  <g>
    <rect x={X0} y={Y0} width={WORLD_W} height={WORLD_H} fill={C.sidewalk} stroke={C.kerb} strokeWidth={2} />
    <rect x={LOT_X0} y={LOT_Y0} width={LOT_W} height={LOT_H} fill={C.courtyard} />
    {buildings.map((b, i) => (
      <polygon key={`s${i}`} points={boxShadow(b.x, b.y, b.w, b.h, b.height)} fill="#000" fillOpacity={0.3} />
    ))}
    {buildings.map((b, i) => (
      <BuildingView key={`b${i}`} b={b} />
    ))}
    {trees.map((t, i) => (
      <TreeShadow key={`ts${i}`} t={t} />
    ))}
    {trees.map((t, i) => (
      <TreeView key={`t${i}`} t={t} />
    ))}
  </g>
);

const CanalQuayBlock: FC<{canalSide: 'east' | 'west'; boatHull: string; boatCabin: string; roofs: [string, string, string]}> = ({
  canalSide,
  boatHull,
  boatCabin,
  roofs,
}) => {
  const canalW = 42;
  const canalX = canalSide === 'east' ? X0 + WORLD_W - canalW : X0;
  const landX = canalSide === 'east' ? X0 : X0 + canalW;
  const landW = WORLD_W - canalW;
  const bx = landX + 9;
  const bw = landW - 18;
  const buildings: Building[] = [
    {x: bx, y: Y0 + 9, w: bw, h: 30, height: 18, roof: 'gable', color: roofs[0], seed: 2101},
    {x: bx, y: Y0 + 44, w: bw, h: 28, height: 16, roof: 'hip', color: roofs[1], seed: 2102},
    {x: bx, y: Y0 + 77, w: bw, h: 31, height: 19, roof: 'gable', color: roofs[2], seed: 2103},
  ];
  const quayTreeX = canalSide === 'east' ? canalX - 2 : canalX + canalW + 2;
  const trees: Tree[] = [
    {x: quayTreeX, y: Y0 + 26, r: 8.5, seed: 2201},
    {x: quayTreeX, y: Y0 + WORLD_H - 26, r: 8.5, seed: 2202},
  ];
  return (
    <g>
      <rect x={landX} y={Y0} width={landW} height={WORLD_H} fill={C.sidewalk} stroke={C.kerb} strokeWidth={2} />
      <rect x={landX + 6} y={Y0 + 6} width={landW - 12} height={WORLD_H - 12} fill={C.courtyard} />
      {/* Quay rim and turquoise canal water */}
      <rect x={canalX} y={Y0} width={canalW} height={WORLD_H} fill={C.quay} stroke={C.quayEdge} strokeWidth={1.6} />
      <rect x={canalX + 4} y={Y0} width={canalW - 8} height={WORLD_H} fill={C.waterMid} />
      <rect x={canalX + 4} y={Y0} width={6} height={WORLD_H} fill={C.bridgeShadow} fillOpacity={0.35} />
      <line x1={canalX + 4} y1={Y0} x2={canalX + 4} y2={Y0 + WORLD_H} stroke="#ede6d6" strokeWidth={1.6} />
      <line x1={canalX + canalW - 4} y1={Y0} x2={canalX + canalW - 4} y2={Y0 + WORLD_H} stroke="#ede6d6" strokeWidth={1.6} />
      <CanalBoatView x={canalX + canalW / 2} y={0} len={48} width={15} hull={boatHull} cabin={boatCabin} />
      {buildings.map((b, i) => (
        <polygon key={`s${i}`} points={boxShadow(b.x, b.y, b.w, b.h, b.height)} fill="#000" fillOpacity={0.28} />
      ))}
      {buildings.map((b, i) => (
        <BuildingView key={`b${i}`} b={b} />
      ))}
      {trees.map((t, i) => (
        <TreeShadow key={`ts${i}`} t={t} />
      ))}
      {trees.map((t, i) => (
        <TreeView key={`t${i}`} t={t} />
      ))}
    </g>
  );
};

export const CANAL_SHEET_BLOCKS: CanalBlockSpec[] = [
  {
    name: 'terracotta and brick rowhouses',
    render: () => (
      <RowhouseBlock
        buildings={[
          {x: LOT_X0 + 2, y: LOT_Y0 + 2, w: 39, h: 38, height: 18, roof: 'gable', color: '#b6533a', seed: 101},
          {x: LOT_X0 + 44, y: LOT_Y0 + 2, w: 40, h: 36, height: 16, roof: 'gable', color: '#c8994c', seed: 102},
          {x: LOT_X0 + 87, y: LOT_Y0 + 2, w: 39, h: 38, height: 19, roof: 'hip', color: '#9c3e35', seed: 103},
          {x: LOT_X0 + 2, y: LOT_Y0 + LOT_H - 38, w: 40, h: 36, height: 17, roof: 'gable', color: '#536478', seed: 104},
          {x: LOT_X0 + 45, y: LOT_Y0 + LOT_H - 40, w: 38, h: 38, height: 19, roof: 'gable', color: '#b6533a', seed: 105},
          {x: LOT_X0 + 86, y: LOT_Y0 + LOT_H - 36, w: 40, h: 34, height: 16, roof: 'gable', color: '#c97b42', seed: 106},
        ]}
        trees={[{x: 0, y: 0, r: 10, seed: 109}]}
      />
    ),
  },
  {
    name: 'slate and ochre merchant row',
    render: () => (
      <RowhouseBlock
        buildings={[
          {x: LOT_X0 + 2, y: LOT_Y0 + 2, w: 42, h: 37, height: 18, roof: 'gable', color: '#495b6e', seed: 201},
          {x: LOT_X0 + 47, y: LOT_Y0 + 2, w: 36, h: 39, height: 20, roof: 'hip', color: '#c8994c', seed: 202},
          {x: LOT_X0 + 86, y: LOT_Y0 + 2, w: 40, h: 36, height: 17, roof: 'gable', color: '#734b48', seed: 203},
          {x: LOT_X0 + 2, y: LOT_Y0 + LOT_H - 39, w: 38, h: 37, height: 17, roof: 'hip', color: '#b86843', seed: 204},
          {x: LOT_X0 + 43, y: LOT_Y0 + LOT_H - 37, w: 41, h: 35, height: 18, roof: 'gable', color: '#536478', seed: 205},
          {x: LOT_X0 + 87, y: LOT_Y0 + LOT_H - 39, w: 39, h: 37, height: 19, roof: 'gable', color: '#9c3e35', seed: 206},
        ]}
        trees={[{x: -10, y: 1, r: 9.5, seed: 209}]}
      />
    ),
  },
  {
    name: 'crimson hall and townhouses',
    render: () => (
      <RowhouseBlock
        buildings={[
          {x: LOT_X0 + 3, y: LOT_Y0 + 4, w: 62, h: LOT_H - 8, height: 21, roof: 'gable', color: '#9c3e35', seed: 301},
          {x: LOT_X0 + 70, y: LOT_Y0 + 4, w: 55, h: 42, height: 17, roof: 'hip', color: '#c8994c', seed: 302},
          {x: LOT_X0 + 70, y: LOT_Y0 + 52, w: 55, h: LOT_H - 56, height: 18, roof: 'gable', color: '#536478', seed: 303},
        ]}
        trees={[]}
      />
    ),
  },
  {
    name: 'east canal quay with red barge',
    render: () => <CanalQuayBlock canalSide="east" boatHull="#7d3a2c" boatCabin="#f0e7d6" roofs={['#b6533a', '#c8994c', '#536478']} />,
  },
  {
    name: 'west canal quay with navy barge',
    render: () => <CanalQuayBlock canalSide="west" boatHull="#2e516e" boatCabin="#e6b84c" roofs={['#9c3e35', '#734b48', '#b86843']} />,
  },
  {
    name: 'arched stone canal bridge',
    render: () => (
      <g>
        <rect x={X0} y={Y0} width={WORLD_W} height={WORLD_H} fill={C.quay} stroke={C.quayEdge} strokeWidth={2} />
        <rect x={-30} y={Y0} width={60} height={WORLD_H} fill={C.waterMid} />
        <rect x={-30} y={Y0} width={8} height={WORLD_H} fill={C.bridgeShadow} fillOpacity={0.36} />
        <line x1={-30} y1={Y0} x2={-30} y2={Y0 + WORLD_H} stroke="#ede6d6" strokeWidth={1.8} />
        <line x1={30} y1={Y0} x2={30} y2={Y0 + WORLD_H} stroke="#ede6d6" strokeWidth={1.8} />
        <CanalBridgeView cx={0} cy={0} waterHalf={30} quayHalf={38} roadHalf={22} deckFill={C.cobble} />
      </g>
    ),
  },
  {
    name: 'cobbled cafe terrace',
    render: () => {
      const umbrellas: CafeUmbrella[] = [
        {x: -36, y: -22, r: 12, color: '#c93c32', stripe: '#f5efe2'},
        {x: -36, y: 18, r: 12, color: '#2e6699', stripe: '#f5efe2'},
        {x: 2, y: 20, r: 11, color: '#d4952a', stripe: '#f5efe2'},
      ];
      const hall: Building = {x: 8, y: LOT_Y0 + 3, w: 54, h: 52, height: 19, roof: 'hip', color: '#b6533a', seed: 701};
      const tree: Tree = {x: 40, y: 28, r: 12, seed: 702};
      return (
        <g>
          <rect x={X0} y={Y0} width={WORLD_W} height={WORLD_H} fill={C.sidewalk} stroke={C.kerb} strokeWidth={2} />
          <rect x={LOT_X0} y={LOT_Y0} width={LOT_W} height={LOT_H} fill={C.plazaLight} />
          <polygon points={boxShadow(hall.x, hall.y, hall.w, hall.h, hall.height)} fill="#000" fillOpacity={0.28} />
          <BuildingView b={hall} />
          {umbrellas.map((u, i) => (
            <CafeUmbrellaView key={i} u={u} />
          ))}
          <TreeShadow t={tree} />
          <TreeView t={tree} />
        </g>
      );
    },
  },
  {
    name: 'market square monument',
    render: () => {
      const umbrellas: CafeUmbrella[] = [
        {x: -44, y: -32, r: 10.5, color: '#c93c32', stripe: '#f5efe2'},
        {x: 44, y: -32, r: 10.5, color: '#d4952a', stripe: '#f5efe2'},
        {x: -44, y: 32, r: 10.5, color: '#2e6699', stripe: '#f5efe2'},
        {x: 44, y: 32, r: 10.5, color: '#c93c32', stripe: '#f5efe2'},
      ];
      return (
        <g>
          <rect x={X0} y={Y0} width={WORLD_W} height={WORLD_H} fill={C.sidewalk} stroke={C.kerb} strokeWidth={2} />
          <rect x={LOT_X0} y={LOT_Y0} width={LOT_W} height={LOT_H} fill={C.plazaLight} />
          <circle cx={0} cy={0} r={34} fill={C.plazaDark} fillOpacity={0.35} stroke="#9a8e79" strokeWidth={1.6} />
          {Array.from({length: 8}, (_, k) => {
            const a = (k / 8) * Math.PI * 2;
            return <line key={k} x1={0} y1={0} x2={Math.cos(a) * 30} y2={Math.sin(a) * 30} stroke="#9a8e79" strokeWidth={1.5} />;
          })}
          <polygon points="-6,-6 6,-6 20,14 8,20 -6,6" fill="#000" fillOpacity={0.26} />
          <circle cx={0} cy={0} r={11} fill="#bfb5a0" stroke="#7c7362" strokeWidth={1.6} />
          <rect x={-5.5} y={-5.5} width={11} height={11} fill="#e6decb" stroke="#857c6a" strokeWidth={1.2} />
          <circle cx={0} cy={0} r={3} fill="#506275" />
          {umbrellas.map((u, i) => (
            <CafeUmbrellaView key={i} u={u} />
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
      {CANAL_SHEET_BLOCKS.map((spec, index) => {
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
      <Cells width={width} blockWidth={blockWidth} />
    </svg>
  );

export const PreviewPage =
  (blockWidth: number): FC<{width: number; height: number}> =>
  ({width, height}) => {
    const cell = width / COLS;
    const lines: ReactNode[] = [];
    for (let c = 1; c < COLS; c++) {
      lines.push(<path key={`v${c}`} d={`M ${c * cell} 0 L ${c * cell} ${height}`} stroke="#ffffff" strokeOpacity={0.14} />);
    }
    for (let r = 1; r < ROWS; r++) {
      lines.push(<path key={`h${r}`} d={`M 0 ${r * cell} L ${width} ${r * cell}`} stroke="#ffffff" strokeOpacity={0.14} />);
    }
    return (
      <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <rect width={width} height={height} fill={C.cobble} />
        {lines}
        <Cells width={width} blockWidth={blockWidth} />
      </svg>
    );
  };
