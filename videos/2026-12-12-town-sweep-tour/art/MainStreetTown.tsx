// Top-down artwork for Level 5 — Main Street USA (Classic Americana Small Town).
// Wide Main Street (x = 500) with double-yellow centerlines and diagonal street
// parking loops around a central green Courthouse Town Square. Corner blocks
// hold iconic top-down Americana landmarks: baseball diamond, brick schoolhouse
// with yellow school buses and basketball court, white municipal water tower
// and firehouse, retro diner with checkered patio, plus suburban backyards with
// turquoise swimming pools and red-brick Main Street storefronts with striped awnings.

import type {FC, ReactElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {
  AwningView,
  BaseballFieldView,
  FireEngineView,
  MainStreetDefs,
  PoolView,
  SchoolBusView,
  TownSquareGazeboView,
  USA_COLORS,
  WaterTowerView,
} from '../../../lib/topdown/main-street';
import {BuildingView, CarView, TreeShadow, TreeView, boxShadow} from '../../../lib/topdown/town';
import {
  MAIN_ST_HALF,
  MAIN_STREET_CARS,
  SQUARE_LAWN,
  SQUARE_LOOP,
  USA_BLOCKS,
  USA_CENTER,
  USA_ROAD_HALF,
  USA_ROADS,
  USA_WORLD,
  type UsaBlock,
} from '../towns/main-street';

export {MainStreetDefs};

const C = USA_COLORS;

const BaseballBlock: FC<{b: UsaBlock}> = ({b}) => {
  const pad = 10;
  return (
    <BaseballFieldView
      x={b.x0 + pad}
      y={b.y0 + pad}
      w={b.x1 - b.x0 - pad * 2}
      h={b.y1 - b.y0 - pad * 2}
    />
  );
};

const BlockDetail: FC<{b: UsaBlock}> = ({b}) => {
  const pad = 10;
  const x = b.x0 + pad;
  const y = b.y0 + pad;
  const w = b.x1 - b.x0 - pad * 2;
  const h = b.y1 - b.y0 - pad * 2;
  return (
    <g>
      <rect x={b.x0} y={b.y0} width={b.x1 - b.x0} height={b.y1 - b.y0} fill={C.sidewalk} stroke={C.kerb} strokeWidth={2} />
      {b.kind === 'baseball' && <BaseballBlock b={b} />}
      {b.kind === 'suburb' && (
        <g>
          <rect x={x} y={y} width={w} height={h} fill={C.grass} />
          {/* Crisp white picket-fence lot divider */}
          <line x1={x} y1={y + h / 2} x2={x + w} y2={y + h / 2} stroke="#f5f2ea" strokeWidth={2} />
          <line x1={x + w / 2} y1={y} x2={x + w / 2} y2={y + h} stroke="#f5f2ea" strokeOpacity={0.7} strokeWidth={1.6} />
          {/* Concrete driveways */}
          <rect x={b.col === 0 ? x : x + w - 34} y={y + h / 2 - 14} width={34} height={11} fill="#ccc6b8" />
          <rect x={b.col === 0 ? x : x + w - 34} y={y + h - 14} width={34} height={11} fill="#ccc6b8" />
          {b.pools.map((p, k) => (
            <PoolView key={k} p={p} />
          ))}
        </g>
      )}
      {b.kind === 'mainstreet' && (
        <g>
          <rect x={x} y={y} width={w} height={h} fill="#bdb6a6" />
        </g>
      )}
      {b.kind === 'school' && (
        <g>
          <rect x={x} y={y} width={w} height={h} fill={C.grass} />
          {/* Blacktop playground & basketball court */}
          <rect x={x + 8} y={y + 62} width={w - 16} height={54} fill="#4d525c" />
          <rect x={x + 14} y={y + 68} width={58} height={36} fill="none" stroke={C.white} strokeOpacity={0.85} strokeWidth={1.3} />
          <line x1={x + 43} y1={y + 68} x2={x + 43} y2={y + 104} stroke={C.white} strokeOpacity={0.85} strokeWidth={1.2} />
          <circle cx={x + 43} cy={y + 86} r={7} fill="none" stroke={C.white} strokeOpacity={0.85} strokeWidth={1.2} />
          {/* Two bright yellow school buses in drop-off lane */}
          <SchoolBusView x={x + w - 24} y={y + 80} angle={Math.PI / 2} />
          <SchoolBusView x={x + w - 46} y={y + 108} angle={0} />
        </g>
      )}
      {b.kind === 'diner' && (
        <g>
          <rect x={x} y={y} width={w} height={h} fill="#50555e" />
          {/* Red-and-white checkered outdoor diner patio */}
          <rect x={x + 14} y={y + 56} width={w - 28} height={18} fill="url(#dinerCheck)" stroke="#3a3d44" strokeWidth={1} />
          {/* Angled drive-in parking stall stripes */}
          {[0, 1, 2, 3, 4].map((k) => (
            <line key={k} x1={x + 8 + k * 27} y1={y + h - 4} x2={x + 16 + k * 27} y2={y + h - 32} stroke={C.white} strokeOpacity={0.75} strokeWidth={1.4} />
          ))}
        </g>
      )}
      {b.kind === 'watertower' && (
        <g>
          <rect x={x} y={y} width={w} height={h} fill={C.grass} />
          {/* Concrete apron for the firehouse */}
          <rect x={x + w - 62} y={y + 72} width={58} height={44} fill="#c8c2b4" />
          <FireEngineView x={x + w - 34} y={y + 94} />
          {/* Classic white municipal water tower + tall diagonal shadow */}
          <WaterTowerView cx={x + 32} cy={y + 38} />
        </g>
      )}
    </g>
  );
};

const StaticMainStreetTown: FC = () => {
  const L = -100;
  const span = USA_WORLD + 200;
  const buildings = USA_BLOCKS.flatMap((b) => b.buildings);
  const awnings = USA_BLOCKS.flatMap((b) => b.awnings);
  const trees = USA_BLOCKS.flatMap((b) => b.trees);
  const cars = [...USA_BLOCKS.flatMap((b) => b.cars), ...MAIN_STREET_CARS];

  // Zebra crossings at every avenue junction.
  const zebras: ReactElement[] = [];
  for (const x of USA_ROADS) {
    for (const y of USA_ROADS) {
      if (x === USA_CENTER.x && y === USA_CENTER.y) continue;
      const xHalf = x === 500 ? MAIN_ST_HALF : USA_ROAD_HALF;
      const yHalf = USA_ROAD_HALF;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const off = (dx !== 0 ? xHalf : yHalf) + 8;
        const limit = (dx !== 0 ? yHalf : xHalf) - 4;
        for (let s = -limit; s <= limit - 4; s += 7) {
          const zx = x + dx * off + (dy !== 0 ? s : 0);
          const zy = y + dy * off + (dx !== 0 ? s : 0);
          zebras.push(
            dx !== 0 ? (
              <rect key={`z${x}-${y}-${dx}-${dy}-${s}`} x={zx - 5} y={zy} width={10} height={3.8} fill={C.white} fillOpacity={0.88} />
            ) : (
              <rect key={`z${x}-${y}-${dx}-${dy}-${s}`} x={zx} y={zy - 5} width={3.8} height={10} fill={C.white} fillOpacity={0.88} />
            ),
          );
        }
      }
    }
  }

  return (
    <g>
      <rect x={-200} y={-200} width={USA_WORLD + 400} height={USA_WORLD + 400} fill={C.grass} />

      {/* 16 iconic Americana blocks */}
      {USA_BLOCKS.map((b, i) => (
        <BlockDetail key={i} b={b} />
      ))}

      {/* Street asphalt */}
      {USA_ROADS.map((p) => {
        const vw = p === 500 ? MAIN_ST_HALF * 2 : USA_ROAD_HALF * 2;
        return (
          <g key={p}>
            <rect x={p - vw / 2} y={L} width={vw} height={span} fill={C.asphalt} />
            <rect x={L} y={p - USA_ROAD_HALF} width={span} height={USA_ROAD_HALF * 2} fill={C.asphalt} />
          </g>
        );
      })}

      {/* Square Courthouse Town Square asphalt perimeter */}
      <rect
        x={USA_CENTER.x - SQUARE_LOOP - USA_ROAD_HALF}
        y={USA_CENTER.y - SQUARE_LOOP - USA_ROAD_HALF}
        width={(SQUARE_LOOP + USA_ROAD_HALF) * 2}
        height={(SQUARE_LOOP + USA_ROAD_HALF) * 2}
        rx={12}
        fill={C.asphalt}
      />

      {/* Double yellow centerline on wide Main Street (x = 500), cleanly broken at intersections */}
      {[
        [L, 60],
        [140, 260],
        [340, 404],
        [596, 660],
        [740, 860],
        [940, USA_WORLD + 100],
      ].map(([y0, y1], i) => (
        <g key={`dy${i}`}>
          <line x1={497.5} y1={y0} x2={497.5} y2={y1} stroke={C.yellow} strokeWidth={2} />
          <line x1={502.5} y1={y0} x2={502.5} y2={y1} stroke={C.yellow} strokeWidth={2} />
        </g>
      ))}

      {/* Angled street parking bays along Main Street (north & south of Courthouse Square) */}
      {[155, 178, 201, 224, 755, 778, 801, 824].map((y) => (
        <g key={`pk${y}`}>
          <line x1={467} y1={y} x2={483} y2={y + 8} stroke={C.white} strokeOpacity={0.65} strokeWidth={1.3} />
          <line x1={533} y1={y} x2={517} y2={y + 8} stroke={C.white} strokeOpacity={0.65} strokeWidth={1.3} />
        </g>
      ))}

      {/* Dashed yellow centerlines on secondary avenues, broken cleanly at junctions */}
      {[100, 300, 700, 900].map((p) =>
        [
          [L, 60],
          [140, 260],
          [340, 460],
          [540, 660],
          [740, 860],
          [940, USA_WORLD + 100],
        ].map(([a, b], k) => (
          <g key={`dl${p}-${k}`}>
            <line x1={p} y1={a} x2={p} y2={b} stroke={C.yellow} strokeOpacity={0.78} strokeWidth={1.8} strokeDasharray="12 10" />
            <line x1={a} y1={p} x2={b} y2={p} stroke={C.yellow} strokeOpacity={0.78} strokeWidth={1.8} strokeDasharray="12 10" />
          </g>
        )),
      )}
      {[
        [L, 60],
        [140, 260],
        [340, 404],
        [596, 660],
        [740, 860],
        [940, USA_WORLD + 100],
      ].map(([x0, x1], k) => (
        <line key={`h500-${k}`} x1={x0} y1={500} x2={x1} y2={500} stroke={C.yellow} strokeOpacity={0.8} strokeWidth={1.8} strokeDasharray="12 10" />
      ))}

      {zebras}

      {/* Central Courthouse Town Square green island */}
      <rect
        x={USA_CENTER.x - SQUARE_LAWN - 4}
        y={USA_CENTER.y - SQUARE_LAWN - 4}
        width={(SQUARE_LAWN + 4) * 2}
        height={(SQUARE_LAWN + 4) * 2}
        rx={6}
        fill={C.sidewalk}
        stroke={C.kerb}
        strokeWidth={2}
      />
      <rect
        x={USA_CENTER.x - SQUARE_LAWN}
        y={USA_CENTER.y - SQUARE_LAWN}
        width={SQUARE_LAWN * 2}
        height={SQUARE_LAWN * 2}
        rx={3}
        fill={C.grassStripe}
      />
      {/* Diagonal stone X-walkways across the Town Square */}
      <line x1={USA_CENTER.x - SQUARE_LAWN} y1={USA_CENTER.y - SQUARE_LAWN} x2={USA_CENTER.x + SQUARE_LAWN} y2={USA_CENTER.y + SQUARE_LAWN} stroke={C.sidewalk} strokeWidth={7} />
      <line x1={USA_CENTER.x + SQUARE_LAWN} y1={USA_CENTER.y - SQUARE_LAWN} x2={USA_CENTER.x - SQUARE_LAWN} y2={USA_CENTER.y + SQUARE_LAWN} stroke={C.sidewalk} strokeWidth={7} />
      {/* Classic white octagonal Town Square Bandstand Gazebo + shadow */}
      <TownSquareGazeboView cx={USA_CENTER.x} cy={USA_CENTER.y} />
      {/* Four corner oak trees on the Courthouse Square */}
      {[
        [-28, -28],
        [28, -28],
        [-28, 28],
        [28, 28],
      ].map(([dx, dy], i) => (
        <g key={`sqt${i}`}>
          <TreeShadow t={{x: USA_CENTER.x + dx, y: USA_CENTER.y + dy, r: 9.5, seed: 5500 + i}} />
          <TreeView t={{x: USA_CENTER.x + dx, y: USA_CENTER.y + dy, r: 9.5, seed: 5500 + i}} />
        </g>
      ))}

      {/* Cars along Main Street and driveways */}
      {cars.map((car, i) => (
        <CarView key={`car${i}`} car={car} />
      ))}

      {/* Buildings & shadows */}
      {buildings.map((b, i) => (
        <polygon key={`sh${i}`} points={boxShadow(b.x, b.y, b.w, b.h, b.height)} fill="#000" fillOpacity={0.3} />
      ))}
      {buildings.map((b, i) => (
        <BuildingView key={`b${i}`} b={b} />
      ))}

      {/* Striped Main Street storefront awnings */}
      {awnings.map((a, i) => (
        <AwningView key={`aw${i}`} a={a} />
      ))}

      {/* Trees */}
      {trees.map((t, i) => (
        <TreeShadow key={`ts${i}`} t={t} />
      ))}
      {trees.map((t, i) => (
        <TreeView key={`t${i}`} t={t} />
      ))}
    </g>
  );
};

const STATIC_MARKUP = renderToStaticMarkup(<StaticMainStreetTown />);

export const MainStreetTownStatic: FC = () => <g dangerouslySetInnerHTML={{__html: STATIC_MARKUP}} />;

/** Gentle animated flag waving on the Courthouse Town Square flagpole. */
export const TownSquareMotion: FC<{frame: number}> = ({frame}) => {
  const fx = USA_CENTER.x + 24;
  const fy = USA_CENTER.y - 4;
  const wave = Math.sin(frame * 0.22) * 3;
  return (
    <g>
      {/* Flagpole shadow */}
      <line x1={fx} y1={fy} x2={fx + 14} y2={fy + 19} stroke="#000" strokeOpacity={0.28} strokeWidth={2} />
      {/* Fluttering mini flag */}
      <path
        d={`M${fx} ${fy} Q${fx + 6} ${fy - 3 + wave} ${fx + 13} ${fy - 1 - wave * 0.5} L${fx + 13} ${fy + 5 - wave * 0.5} Q${fx + 6} ${fy + 3 + wave} ${fx} ${fy + 6} Z`}
        fill="#cf342b"
        stroke="#fff"
        strokeWidth={0.6}
      />
      <rect x={fx + 0.5} y={fy + 0.5} width={5} height={3} fill="#295796" />
      <circle cx={fx} cy={fy} r={2.2} fill="#e8e4d8" stroke="#666" strokeWidth={0.8} />
    </g>
  );
};
