// Title and end cards in the game's look. The title is set over four bands of
// road surface (tarmac, gravel, mud and ice) with the rally car crossing them,
// its tracks changing with each one. The end card is the rally's route map:
// the three stages run, what each put in the bank, and the next one, mud,
// lighting up.

import type {FC, ReactElement} from 'react';
import {interpolate} from '../../lib/anim';
import {mulberry32} from '../../lib/random';
import {PineView} from '../../lib/topdown/country';
import {RallyCar} from '../../lib/topdown/rally';
import {C, SURFACE_COLOR} from './palette';
import type {Surface} from './stages';
import {CLIPS, T, bank, bonus} from './timeline';
import {Shout, SurfaceIcon, SURFACE_NAME, Text, bankText} from './ui';

const BANDS: Surface[] = ['tarmac', 'gravel', 'mud', 'ice'];

/* ------------------------------------------------------------ Title */

export const TitleCard: FC<{frame: number; width: number; height: number}> = ({frame, width, height}) => {
  const s = height / 1080;
  const W = width / s;
  const bw = W / 4;
  const skew = 260;
  const carX = interpolate(frame, [8, 104], [-260, W + 260]);
  const carY = 800;
  const titleIn = interpolate(frame, [6, 20], [0, 1]);
  const kicker = interpolate(frame, [24, 38], [0, 1]);
  const r = mulberry32(42);
  const texture: ReactElement[] = [];
  for (let k = 0; k < 160; k++) {
    const b = k % 4;
    const x = b * bw + r() * bw;
    const y = r() * 1080;
    if (b === 1) texture.push(<circle key={k} cx={x} cy={y} r={2 + r() * 4} fill={r() < 0.5 ? C.stone : C.gravelDark} />);
    if (b === 2) texture.push(<ellipse key={k} cx={x} cy={y} rx={14 + r() * 26} ry={6 + r() * 8} fill={C.mudLight} fillOpacity={0.6} />);
    if (b === 3) texture.push(<rect key={k} x={x} y={y} width={60 + r() * 80} height={8} rx={4} fill={C.glaze} transform={`rotate(-14 ${x} ${y})`} />);
  }
  // The car's tracks: a different mark on each surface, laid up to where the car has reached.
  const tracks: ReactElement[] = [];
  for (const dy of [-26, 26]) {
    BANDS.forEach((b, i) => {
      const x0 = i * bw - 40;
      const x1 = Math.min((i + 1) * bw + 40, carX - 60);
      if (x1 <= x0) return;
      const y = carY + dy;
      const style =
        b === 'tarmac'
          ? {stroke: '#1c1c1e', strokeOpacity: 0.25, strokeWidth: 14}
          : b === 'gravel'
            ? {stroke: C.rut, strokeOpacity: 0.9, strokeWidth: 22}
            : b === 'mud'
              ? {stroke: '#3e2a18', strokeOpacity: 0.8, strokeWidth: 26, strokeDasharray: '14 8'}
              : {stroke: '#7fa3bd', strokeOpacity: 0.9, strokeWidth: 10, strokeDasharray: '6 10'};
      tracks.push(<line key={`${dy}${b}`} x1={x0} y1={y} x2={x1} y2={y} {...style} />);
    });
  }
  return (
    <g transform={`scale(${s})`}>
      {BANDS.map((b, i) => (
        <polygon
          key={b}
          points={`${i * bw - (i === 0 ? 400 : 0) + skew},0 ${(i + 1) * bw + skew + (i === 3 ? 400 : 0)},0 ${(i + 1) * bw + (i === 3 ? 400 : 0)},1080 ${i * bw - (i === 0 ? 400 : 0)},1080`}
          fill={b === 'ice' ? C.packed : SURFACE_COLOR[b]}
        />
      ))}
      {texture}
      {tracks}
      <g transform={`translate(${carX} ${carY}) scale(5.2)`}>
        <rect x={-21} y={-11} width={42} height={22} rx={6} fill="#000" fillOpacity={0.3} transform="translate(3 4)" />
        <RallyCar lamps={1} />
      </g>
      <rect width={W} height={1080} fill="#0e1117" fillOpacity={0.28} />
      <g transform={`translate(${W / 2} 400)`}>
        <g opacity={kicker}>
          <Text x={0} y={-190} size={38} fill={C.amber} anchor="middle" spacing={0.5}>
            A RALLY AGAINST THE CLOCK
          </Text>
        </g>
        <g opacity={titleIn} transform={`scale(${0.9 + 0.1 * titleIn})`}>
          <Shout x={0} y={0} size={210} anchor="middle" skew={-8} spacing={0.02}>
            TIME TO SPARE
          </Shout>
        </g>
        {/* The car's stripes as an underline. */}
        <g transform={`translate(0 140) scale(${Math.max(0.001, interpolate(frame, [14, 34], [0, 1]))} 1)`}>
          <rect x={-700} y={-16} width={1400} height={14} fill={C.blue} />
          <rect x={-700} y={2} width={1400} height={14} fill="#e0392b" />
        </g>
      </g>
    </g>
  );
};

/* ------------------------------------------------------------ End card */

/** The stages on the map, in panel coordinates. */
const STOPS: {surface: Surface; x: number; y: number}[] = [
  {surface: 'tarmac', x: 250, y: 560},
  {surface: 'gravel', x: 690, y: 330},
  {surface: 'ice', x: 1140, y: 500},
  {surface: 'mud', x: 1560, y: 300},
];

/** The route between stops: cubic curves from a start at the map's edge through each stop. */
const SEGMENTS: [number, number][][] = [
  [[80, 680], [160, 640], [200, 600], [STOPS[0].x, STOPS[0].y]],
  [[STOPS[0].x, STOPS[0].y], [380, 450], [560, 300], [STOPS[1].x, STOPS[1].y]],
  [[STOPS[1].x, STOPS[1].y], [840, 360], [980, 560], [STOPS[2].x, STOPS[2].y]],
  [[STOPS[2].x, STOPS[2].y], [1300, 440], [1400, 300], [STOPS[3].x, STOPS[3].y]],
];
const bez = (q: [number, number][], t: number) => {
  const m = 1 - t;
  return [0, 1].map((k) => m * m * m * q[0][k] + 3 * m * m * t * q[1][k] + 3 * m * t * t * q[2][k] + t * t * t * q[3][k]) as [number, number];
};
const ROUTE_PTS: [number, number][] = SEGMENTS.flatMap((q, i) => Array.from({length: 60}, (_, k) => bez(q, (k + (i === 0 ? 0 : 1)) / (i === 0 ? 59 : 60))));
const ROUTE_LEN: number[] = ROUTE_PTS.reduce<number[]>((acc, p, i) => [...acc, i === 0 ? 0 : acc[i - 1] + Math.hypot(p[0] - ROUTE_PTS[i - 1][0], p[1] - ROUTE_PTS[i - 1][1])], []);
const TOTAL = ROUTE_LEN[ROUTE_LEN.length - 1];
/** Fraction of the route's length at each stop. */
const STOP_U = [59, 119, 179, 239].map((i) => ROUTE_LEN[i] / TOTAL);
/** The route up to a fraction of its length, as polyline points. */
const routeTo = (u: number) =>
  ROUTE_PTS.filter((_, i) => ROUTE_LEN[i] <= u * TOTAL + 0.01)
    .map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`)
    .join(' ');
const ROUTE_ALL = routeTo(1);

const Terrain: FC = () => {
  const r = mulberry32(77);
  const out: ReactElement[] = [];
  // Zones: fields and a village, pine woods, snowy mountains, marsh.
  out.push(<rect key="g" width={1776} height={808} fill="#5d7a43" />);
  out.push(<path key="w" d="M440 0 H930 C 900 300, 960 520, 880 808 H420 C 470 560, 380 300, 440 0 Z" fill="#3f5b33" />);
  out.push(<path key="m" d="M930 0 H1350 C 1320 300, 1380 560, 1320 808 H880 C 960 520, 900 300, 930 0 Z" fill="#dfe8ef" />);
  out.push(<path key="d" d="M1350 0 H1776 V808 H1320 C 1380 560, 1320 300, 1350 0 Z" fill="#6e5a3a" />);
  for (let k = 0; k < 26; k++) {
    const x = 60 + r() * 330;
    const y = 380 + r() * 380;
    out.push(<rect key={`h${k}`} x={x} y={y} width={18} height={14} fill={['#b4553f', '#c2703f', '#8a5a44'][k % 3]} stroke="#1d1d22" strokeWidth={1.5} />);
  }
  for (let k = 0; k < 70; k++) {
    const x = 450 + r() * 440;
    const y = 20 + r() * 760;
    out.push(<PineView key={`p${k}`} t={{x, y, r: 14 + r() * 8, seed: k}} />);
  }
  for (let k = 0; k < 16; k++) {
    const x = 960 + r() * 330;
    const y = 40 + r() * 720;
    const h = 40 + r() * 50;
    out.push(
      <g key={`t${k}`}>
        <polygon points={`${x},${y - h} ${x + h * 0.8},${y + h * 0.4} ${x - h * 0.8},${y + h * 0.4}`} fill="#a8b9c8" />
        <polygon points={`${x},${y - h} ${x + h * 0.28},${y - h * 0.5} ${x - h * 0.28},${y - h * 0.5}`} fill="#ffffff" />
        <polygon points={`${x},${y - h} ${x - h * 0.8},${y + h * 0.4} ${x - h * 0.2},${y + h * 0.4}`} fill="#ffffff" fillOpacity={0.5} />
      </g>,
    );
  }
  out.push(<ellipse key="lake" cx={1210} cy={640} rx={110} ry={50} fill="#9cc5dc" />);
  for (let k = 0; k < 16; k++) {
    const x = 1380 + r() * 360;
    const y = 30 + r() * 740;
    out.push(<ellipse key={`mud${k}`} cx={x} cy={y} rx={20 + r() * 40} ry={10 + r() * 16} fill="#4e3a22" />);
  }
  return <g>{out}</g>;
};

export const EndCard: FC<{frame: number; width: number; height: number}> = ({frame, width, height}) => {
  const s = height / 1080;
  const age = frame - T.endWipe;
  const trace = interpolate(age, [14, 80], [0, STOP_U[2]]) + interpolate(frame, [T.nextLights, T.nextLights + 24], [0, STOP_U[3] - STOP_U[2]]);
  const next = frame - T.nextLights;
  const pulse = next >= 0 ? (next % 40) / 40 : 0;
  const panel = {x: 72, y: 200, w: 1776, h: 808};
  const finished = CLIPS.filter((c) => c.finished);
  const gained = [finished[0], finished[1], finished[2]].map((c) => bonus(c));
  return (
    <g>
      <rect width={width} height={height} fill="#10151d" />
      <g transform={`scale(${s}) translate(${(width / s - 1920) / 2} 0)`}>
        <defs>
          <clipPath id="endMap">
            <rect x={panel.x} y={panel.y} width={panel.w} height={panel.h} rx={24} />
          </clipPath>
        </defs>
        <g clipPath="url(#endMap)">
          <g transform={`translate(${panel.x} ${panel.y})`}>
            <Terrain />
            <rect width={panel.w} height={panel.h} fill="#0e1117" fillOpacity={0.25} />
            <polyline points={ROUTE_ALL} fill="none" stroke="#0e1117" strokeOpacity={0.5} strokeWidth={22} strokeLinecap="round" strokeLinejoin="round" />
            <polyline points={ROUTE_ALL} fill="none" stroke="#f1ecdf" strokeOpacity={0.35} strokeWidth={8} strokeDasharray="14 12" strokeLinecap="round" />
            {trace > 0.002 && <polyline points={routeTo(trace)} fill="none" stroke={C.amber} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" />}
            {STOPS.map((st, i) => {
              const reached = trace >= STOP_U[i] - 0.005;
              const isNext = i === 3;
              if (isNext && next < 0) {
                return (
                  <g key={i} transform={`translate(${st.x} ${st.y})`}>
                    <circle r={40} fill="#2b3340" stroke="#0e1117" strokeWidth={6} />
                    <Text x={0} y={2} size={34} anchor="middle" opacity={0.6}>
                      4
                    </Text>
                  </g>
                );
              }
              if (!reached && !isNext) {
                return <circle key={i} cx={st.x} cy={st.y} r={36} fill="#2b3340" stroke="#0e1117" strokeWidth={6} />;
              }
              return (
                <g key={i} transform={`translate(${st.x} ${st.y})`}>
                  {isNext && <circle r={50 + pulse * 70} fill="none" stroke={C.amber} strokeWidth={6} strokeOpacity={1 - pulse} />}
                  <SurfaceIcon surface={st.surface} r={44} />
                  <g transform="translate(0 -86)">
                    <rect x={-112} y={-30} width={224} height={60} rx={12} fill="#10151d" fillOpacity={0.85} />
                    <Text x={0} y={1} size={28} anchor="middle" spacing={0.12}>
                      {`${i + 1} ${SURFACE_NAME[st.surface]}`}
                    </Text>
                  </g>
                  {!isNext && (
                    <g transform="translate(0 84)">
                      <rect x={-70} y={-24} width={140} height={48} rx={10} fill={C.green} />
                      <Text x={0} y={1} size={28} anchor="middle" fill={C.ink}>
                        {`+${bankText(gained[i])}`}
                      </Text>
                    </g>
                  )}
                </g>
              );
            })}
          </g>
        </g>
        <rect x={panel.x} y={panel.y} width={panel.w} height={panel.h} rx={24} fill="none" stroke="#2b3340" strokeWidth={6} />
        <Text x={72} y={92} size={64} skew={-8}>
          TIME TO SPARE
        </Text>
        <Text x={74} y={150} size={30} fill={C.amber} spacing={0.12}>
          SPARE SECONDS BUY GRIP.
        </Text>
        <Text x={1100} y={92} size={22} fill={C.amber} spacing={0.3}>
          TIME BANK
        </Text>
        <Text x={1100} y={140} size={48}>
          {bankText(bank(Math.round(frame)))}
        </Text>
        {next >= 0 && (
          <g opacity={interpolate(next, [0, 12], [0, 1])}>
            <Text x={1848} y={92} size={30} anchor="end" fill={C.amber} spacing={0.3}>
              NEXT
            </Text>
            <Text x={1848} y={146} size={60} anchor="end">
              STAGE 4 · MUD
            </Text>
          </g>
        )}
      </g>
    </g>
  );
};
