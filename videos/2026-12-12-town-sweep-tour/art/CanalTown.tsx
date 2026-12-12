// Top-down artwork for Level 4 — Canal District (European Canal City).
// Warm cobblestone boulevards, two turquoise north-south canals with stone
// quays and six arched stone bridges, moored colorful barges, tightly packed
// narrow European gable rowhouses, linden trees, and a central cobbled market
// square ringed with striped café umbrellas.

import type {FC} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {CANAL_COLORS, CafeUmbrellaView, CanalBoatView, CanalBridgeView, type CanalBoat} from '../../../lib/topdown/canal-town';
import {BuildingView, TreeShadow, TreeView, boxShadow} from '../../../lib/topdown/town';
import {
  CAFE_UMBRELLAS,
  CANAL_BLOCKS,
  CANAL_BOATS,
  CANAL_BRIDGE_YS,
  CANAL_CENTER,
  CANAL_ISLAND_R,
  CANAL_PLAZA_R,
  CANAL_QUAY_HALF,
  CANAL_ROAD_HALF,
  CANAL_WATER_HALF,
  CANAL_WORLD,
  CANAL_XS,
  QUAY_TREES,
} from '../towns/canal';

const C = CANAL_COLORS;

export const CanalDefs: FC = () => (
  <>
    <pattern id="canalCobble" width={16} height={16} patternUnits="userSpaceOnUse">
      <rect width={16} height={16} fill={C.cobble} />
      <path d="M0 0.5 H16 M0 8.5 H16 M8 0 V8 M0 8 V16 M16 8 V16" stroke={C.cobbleLine} strokeOpacity={0.45} strokeWidth={1} />
    </pattern>
    <pattern id="canalPlazaTile" width={14} height={14} patternUnits="userSpaceOnUse">
      <rect width={14} height={14} fill={C.plazaLight} />
      <path d="M0 0.5 H14 M0.5 0 V14" stroke={C.plazaDark} strokeWidth={1} />
    </pattern>
    <linearGradient id="canalWaterGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor={C.waterDeep} />
      <stop offset="0.3" stopColor={C.waterMid} />
      <stop offset="0.7" stopColor={C.waterMid} />
      <stop offset="1" stopColor={C.waterDeep} />
    </linearGradient>
  </>
);

const BoatShape: FC<{boat: CanalBoat; y: number}> = ({boat, y}) => {
  const bx = boat.canalX + boat.side * (CANAL_WATER_HALF - boat.width / 2 - 4);
  return <CanalBoatView x={bx} y={y} len={boat.len} width={boat.width} hull={boat.hull} cabin={boat.cabin} />;
};

const Bridge: FC<{cx: number; cy: number}> = ({cx, cy}) => (
  <CanalBridgeView cx={cx} cy={cy} waterHalf={CANAL_WATER_HALF} quayHalf={CANAL_QUAY_HALF} roadHalf={CANAL_ROAD_HALF} />
);

const StaticCanalTown: FC = () => {
  const L = -100;
  const span = CANAL_WORLD + 200;
  const vXs = [100, 500, 900];
  const hYs = [100, 500, 900];
  const buildings = CANAL_BLOCKS.flatMap((b) => b.buildings);
  const trees = [...CANAL_BLOCKS.flatMap((b) => b.trees), ...QUAY_TREES];
  const mooredBoats = CANAL_BOATS.filter((b) => !b.drifting);

  // Fringe European gable/hip roofs outside the outer roads so the city continues past the edges.
  const fringeBuildings: import('../../../lib/topdown/town').Building[] = [];
  const fringeColors = ['#a84f3a', '#536478', '#c28d48', '#8d3f36', '#72504b'];
  for (let k = 0; k < 10; k++) {
    const p = 135 + k * 76;
    if (Math.abs(p - 300) < 55 || Math.abs(p - 500) < 55 || Math.abs(p - 700) < 55) continue;
    fringeBuildings.push(
      {x: p - 26, y: 10, w: 52, h: 48, height: 18, roof: k % 3 === 0 ? 'hip' : 'gable', color: fringeColors[k % fringeColors.length], seed: 3100 + k},
      {x: p - 26, y: 942, w: 52, h: 48, height: 18, roof: k % 3 === 1 ? 'hip' : 'gable', color: fringeColors[(k + 2) % fringeColors.length], seed: 3200 + k},
    );
  }
  for (let k = 0; k < 8; k++) {
    const p = 140 + k * 96;
    if (Math.abs(p - 300) < 42 || Math.abs(p - 500) < 42 || Math.abs(p - 700) < 42) continue;
    fringeBuildings.push(
      {x: 10, y: p - 24, w: 48, h: 48, height: 18, roof: k % 2 === 0 ? 'gable' : 'hip', color: fringeColors[(k + 1) % fringeColors.length], seed: 3300 + k},
      {x: 942, y: p - 24, w: 48, h: 48, height: 18, roof: k % 2 === 1 ? 'gable' : 'hip', color: fringeColors[(k + 3) % fringeColors.length], seed: 3400 + k},
    );
  }

  return (
    <g>
      <rect x={-200} y={-200} width={CANAL_WORLD + 400} height={CANAL_WORLD + 400} fill={C.ground} />
      {fringeBuildings.map((b, i) => (
        <polygon key={`fsh${i}`} points={boxShadow(b.x, b.y, b.w, b.h, b.height)} fill="#000" fillOpacity={0.28} />
      ))}
      {fringeBuildings.map((b, i) => (
        <BuildingView key={`fb${i}`} b={b} />
      ))}

      {/* Playable cobblestone blocks with quiet green inner courtyards */}
      {CANAL_BLOCKS.map((b, i) => (
        <g key={i}>
          <rect x={b.x0} y={b.y0} width={b.x1 - b.x0} height={b.y1 - b.y0} fill={C.sidewalk} stroke={C.kerb} strokeWidth={2} />
          <rect x={b.x0 + 8} y={b.y0 + 8} width={b.x1 - b.x0 - 16} height={b.y1 - b.y0 - 16} fill={C.courtyard} />
        </g>
      ))}

      {/* Cobblestone street network */}
      {vXs.map((x) => (
        <rect key={`v${x}`} x={x - CANAL_ROAD_HALF} y={L} width={CANAL_ROAD_HALF * 2} height={span} fill="url(#canalCobble)" />
      ))}
      {hYs.map((y) => (
        <rect key={`h${y}`} x={L} y={y - CANAL_ROAD_HALF} width={span} height={CANAL_ROAD_HALF * 2} fill="url(#canalCobble)" />
      ))}
      {/* Side entry stubs at y = 300 and y = 700 meeting the outer boulevards */}
      {[300, 700].map((y) => (
        <g key={`stub${y}`}>
          <rect x={L} y={y - CANAL_ROAD_HALF} width={100 - L + CANAL_ROAD_HALF} height={CANAL_ROAD_HALF * 2} fill="url(#canalCobble)" />
          <rect x={900 - CANAL_ROAD_HALF} y={y - CANAL_ROAD_HALF} width={CANAL_WORLD + 100 - (900 - CANAL_ROAD_HALF)} height={CANAL_ROAD_HALF * 2} fill="url(#canalCobble)" />
        </g>
      ))}

      {/* Central cobbled market square */}
      <circle cx={CANAL_CENTER.x} cy={CANAL_CENTER.y} r={CANAL_PLAZA_R + CANAL_ROAD_HALF} fill="url(#canalCobble)" />
      <circle cx={CANAL_CENTER.x} cy={CANAL_CENTER.y} r={CANAL_PLAZA_R + CANAL_ROAD_HALF + 2} fill="none" stroke={C.kerb} strokeWidth={2} />
      {/* Subtle stone compass ring on the square */}
      <circle cx={CANAL_CENTER.x} cy={CANAL_CENTER.y} r={CANAL_PLAZA_R} fill="none" stroke="#c7bfb0" strokeOpacity={0.45} strokeWidth={2} strokeDasharray="8 8" />

      {/* Two north-south turquoise canals with stone quays */}
      {CANAL_XS.map((cx) => (
        <g key={`canal${cx}`}>
          {/* Stone quay walls */}
          <rect x={cx - CANAL_QUAY_HALF} y={L} width={CANAL_QUAY_HALF * 2} height={span} fill={C.quay} />
          <line x1={cx - CANAL_QUAY_HALF} y1={L} x2={cx - CANAL_QUAY_HALF} y2={CANAL_WORLD + 100} stroke={C.quayEdge} strokeWidth={2} />
          <line x1={cx + CANAL_QUAY_HALF} y1={L} x2={cx + CANAL_QUAY_HALF} y2={CANAL_WORLD + 100} stroke={C.quayEdge} strokeWidth={2} />
          {/* Turquoise canal water */}
          <rect x={cx - CANAL_WATER_HALF} y={L} width={CANAL_WATER_HALF * 2} height={span} fill="url(#canalWaterGrad)" />
          {/* West quay drop shadow onto the water (sun from top-left) */}
          <rect x={cx - CANAL_WATER_HALF} y={L} width={9} height={span} fill={C.bridgeShadow} fillOpacity={0.38} />
          {/* Crisp stone rim along the waterline */}
          <line x1={cx - CANAL_WATER_HALF} y1={L} x2={cx - CANAL_WATER_HALF} y2={CANAL_WORLD + 100} stroke="#ede6d6" strokeWidth={2} />
          <line x1={cx + CANAL_WATER_HALF} y1={L} x2={cx + CANAL_WATER_HALF} y2={CANAL_WORLD + 100} stroke="#ede6d6" strokeWidth={2} />
        </g>
      ))}

      {/* Moored canal boats */}
      {mooredBoats.map((boat, i) => (
        <BoatShape key={i} boat={boat} y={boat.y} />
      ))}

      {/* Six arched stone bridges spanning the two canals */}
      {CANAL_XS.map((cx) =>
        CANAL_BRIDGE_YS.map((cy) => <Bridge key={`br-${cx}-${cy}`} cx={cx} cy={cy} />),
      )}

      {/* Central market-square island: patterned stone piazza + clock-pillar monument */}
      <circle cx={CANAL_CENTER.x} cy={CANAL_CENTER.y} r={CANAL_ISLAND_R + 3} fill={C.sidewalk} stroke={C.kerb} strokeWidth={2} />
      <circle cx={CANAL_CENTER.x} cy={CANAL_CENTER.y} r={CANAL_ISLAND_R} fill="url(#canalPlazaTile)" />
      {/* 8-point compass star inlaid in the stone */}
      {Array.from({length: 8}, (_, k) => {
        const a = (k / 8) * Math.PI * 2;
        return (
          <line
            key={k}
            x1={CANAL_CENTER.x}
            y1={CANAL_CENTER.y}
            x2={CANAL_CENTER.x + Math.cos(a) * (CANAL_ISLAND_R - 4)}
            y2={CANAL_CENTER.y + Math.sin(a) * (CANAL_ISLAND_R - 4)}
            stroke="#9a8e79"
            strokeWidth={1.6}
          />
        );
      })}
      {/* Stone monument & shadow */}
      <polygon points="494,494 506,494 522,516 510,524 494,506" fill="#000" fillOpacity={0.28} />
      <circle cx={CANAL_CENTER.x} cy={CANAL_CENTER.y} r={11} fill="#bfb5a0" stroke="#7c7362" strokeWidth={1.6} />
      <rect x={CANAL_CENTER.x - 5.5} y={CANAL_CENTER.y - 5.5} width={11} height={11} fill="#e6decb" stroke="#857c6a" strokeWidth={1.2} />
      <circle cx={CANAL_CENTER.x} cy={CANAL_CENTER.y} r={3} fill="#506275" />

      {/* Colorful café umbrellas on the four corners of the market square */}
      {CAFE_UMBRELLAS.map((u, i) => (
        <CafeUmbrellaView key={`umb${i}`} u={u} />
      ))}

      {/* Tightly packed European gable rowhouses with cast shadows */}
      {buildings.map((b, i) => (
        <polygon key={`sh${i}`} points={boxShadow(b.x, b.y, b.w, b.h, b.height)} fill="#000" fillOpacity={0.3} />
      ))}
      {buildings.map((b, i) => (
        <BuildingView key={`b${i}`} b={b} />
      ))}

      {/* Linden trees along the canal quays and inner courtyards */}
      {trees.map((t, i) => (
        <TreeShadow key={`ts${i}`} t={t} />
      ))}
      {trees.map((t, i) => (
        <TreeView key={`t${i}`} t={t} />
      ))}
    </g>
  );
};

const STATIC_MARKUP = renderToStaticMarkup(<StaticCanalTown />);

export const CanalTownStatic: FC = () => <g dangerouslySetInnerHTML={{__html: STATIC_MARKUP}} />;

/** Animated water shimmer & two gently drifting canal boats (stays clear of bridges). */
export const CanalWaterMotion: FC<{frame: number}> = ({frame}) => {
  const drifters = CANAL_BOATS.filter((b) => b.drifting);
  return (
    <g>
      {CANAL_XS.map((cx, ci) =>
        [175, 255, 345, 425, 575, 655, 745, 825].map((baseY, k) => {
          const y = baseY + Math.sin(frame * 0.08 + k * 1.3 + ci) * 6;
          const x = cx + ((k % 3) - 1) * 11;
          return (
            <line
              key={`rip-${ci}-${k}`}
              x1={x - 7}
              y1={y}
              x2={x + 7}
              y2={y}
              stroke="#b8ebf2"
              strokeOpacity={0.35 + 0.2 * Math.sin(frame * 0.14 + k)}
              strokeWidth={1.6}
              strokeLinecap="round"
            />
          );
        }),
      )}
      {drifters.map((boat, i) => {
        const y = boat.y + Math.sin(frame * 0.02 + i * 2.1) * 48;
        const bx = boat.canalX + (i === 0 ? 5 : -5);
        return (
          <g key={`dr${i}`}>
            {/* Gentle wake V behind the gliding boat */}
            <path
              d={`M${bx - 5} ${y + 22} L${bx} ${y + 16} L${bx + 5} ${y + 22}`}
              fill="none"
              stroke="#d6f6fa"
              strokeOpacity={0.45}
              strokeWidth={1.5}
            />
            <BoatShape boat={{...boat, canalX: bx - boat.side * (CANAL_WATER_HALF - boat.width / 2 - 4)}} y={y} />
          </g>
        );
      })}
    </g>
  );
};
