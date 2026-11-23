// The title and end cards, styled as space-race propaganda posters, and the
// striped wipe between scenes. Drawn for the wide format.

import type {FC, ReactNode} from 'react';
import {ease, interpolate, spring} from '../../../lib/anim';
import {hash} from '../../../lib/random';
import {FONT, FONT_WEIGHT} from '../../../lib/text';
import {T} from '../timeline';
import {C} from './palette';

type PosterProps = {frame: number; width: number; height: number};

/** Big poster lettering: cream with a hard red offset shadow and an ink outline. */
const Headline: FC<{x: number; y: number; size: number; anchor?: 'start' | 'middle' | 'end'; fill?: string; children: ReactNode}> = ({
  x,
  y,
  size,
  anchor = 'start',
  fill = C.cream,
  children,
}) => {
  const common = {fontFamily: FONT, fontWeight: FONT_WEIGHT, fontSize: size, letterSpacing: size * 0.02, textAnchor: anchor};
  return (
    <>
      <text x={x + size * 0.07} y={y + size * 0.07} fill={C.red} stroke={C.ink} strokeWidth={size * 0.05} paintOrder="stroke" {...common}>
        {children}
      </text>
      <text x={x} y={y} fill={fill} stroke={C.ink} strokeWidth={size * 0.05} paintOrder="stroke" {...common}>
        {children}
      </text>
    </>
  );
};

const Kicker: FC<{x: number; y: number; size: number; anchor?: 'start' | 'middle' | 'end'; children: ReactNode}> = ({x, y, size, anchor = 'start', children}) => (
  <text x={x} y={y} fill={C.amber} fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={size} letterSpacing={size * 0.3} textAnchor={anchor}>
    {children}
  </text>
);

/** Alternating rays from a point, slowly turning. */
const Sunburst: FC<{cx: number; cy: number; n: number; r: number; turn: number; a: string; b: string}> = ({cx, cy, n, r, turn, a, b}) => (
  <g transform={`translate(${cx} ${cy}) rotate(${turn.toFixed(2)})`}>
    <circle r={r} fill={a} />
    {Array.from({length: n}, (_, k) => {
      const a0 = (k / n) * Math.PI * 2;
      const a1 = ((k + 0.5) / n) * Math.PI * 2;
      return <polygon key={k} points={`0,0 ${(Math.cos(a0) * r).toFixed(1)},${(Math.sin(a0) * r).toFixed(1)} ${(Math.cos(a1) * r).toFixed(1)},${(Math.sin(a1) * r).toFixed(1)}`} fill={b} />;
    })}
  </g>
);

const Frame: FC<{width: number; height: number}> = ({width, height}) => (
  <>
    <rect x={22} y={22} width={width - 44} height={height - 44} fill="none" stroke={C.cream} strokeWidth={6} />
    <rect x={34} y={34} width={width - 68} height={height - 68} fill="none" stroke={C.cream} strokeOpacity={0.5} strokeWidth={2} />
  </>
);

/** Earth seen from the Moon: teal oceans, cream land and clouds, the night side in halftone. */
const Earth: FC<{r: number; spin: number}> = ({r, spin}) => (
  <g>
    <defs>
      <clipPath id="earth-clip">
        <circle r={r} />
      </clipPath>
    </defs>
    <circle r={r + 18} fill={C.tealLight} fillOpacity={0.25} />
    <circle r={r} fill={C.teal} />
    <g clipPath="url(#earth-clip)">
      <g transform={`translate(${(-(spin % (r * 4))).toFixed(1)} 0)`}>
        {[0, r * 4].map((dx) => (
          <g key={dx} transform={`translate(${dx} 0)`} fill={C.cream}>
            <path d={`M ${-r * 0.6},${-r * 0.55} q ${r * 0.3},${-r * 0.25} ${r * 0.55},${-r * 0.05} q ${r * 0.1},${r * 0.35} ${-r * 0.15},${r * 0.55} q ${-r * 0.3},${r * 0.05} ${-r * 0.4},${-r * 0.5} z`} />
            <path d={`M ${r * 0.2},${r * 0.05} q ${r * 0.35},${-r * 0.1} ${r * 0.5},${r * 0.2} q ${-r * 0.05},${r * 0.45} ${-r * 0.3},${r * 0.55} q ${-r * 0.25},${-r * 0.35} ${-r * 0.2},${-r * 0.75} z`} />
            <path d={`M ${-r * 1.6},${r * 0.1} q ${r * 0.4},${-r * 0.2} ${r * 0.6},${r * 0.1} q ${-r * 0.2},${r * 0.4} ${-r * 0.6},${-r * 0.1} z`} />
          </g>
        ))}
      </g>
      {/* clouds */}
      {[-0.7, -0.15, 0.45].map((y, k) => (
        <rect key={k} x={-r * 1.2 + ((spin * 1.4 + k * 140) % (r * 2.4))} y={r * y} width={r * (0.7 + k * 0.15)} height={r * 0.1} rx={r * 0.05} fill={C.white} fillOpacity={0.85} />
      ))}
      {/* the night side */}
      <circle cx={r * 0.55} cy={r * 0.45} r={r * 1.05} fill={C.navyDeep} fillOpacity={0.55} />
      <circle cx={r * 0.55} cy={r * 0.45} r={r * 1.05} fill="url(#dots-navy)" />
    </g>
    <circle r={r} fill="none" stroke={C.ink} strokeWidth={8} />
  </g>
);

/** A side-on silhouette of the player's vehicle for the title poster. */
const VehicleProfile: FC = () => (
  <g stroke={C.ink} strokeWidth={8} strokeLinejoin="round">
    <rect x={-150} y={-40} width={300} height={70} rx={34} fill={C.teal} />
    <rect x={-150} y={-40} width={130} height={70} rx={34} fill="url(#dots-teal)" stroke="none" />
    {[-105, -35, 35, 105].map((x) => (
      <g key={x}>
        <circle cx={x} cy={40} r={30} fill={C.ink} />
        <circle cx={x} cy={40} r={12} fill={C.navyLight} stroke="none" />
      </g>
    ))}
    <rect x={-10} y={-40} width={22} height={70} fill={C.cream} />
    <rect x={-70} y={-92} width={130} height={58} rx={26} fill={C.cream} />
    <rect x={40} y={-78} width={190} height={20} rx={6} fill={C.navy} transform="rotate(-12 40 -68)" />
    <circle cx={-30} cy={-64} r={14} fill={C.navy} />
    <circle cx={128} cy={-12} r={10} fill={C.amberLight} />
  </g>
);

export const TitlePoster: FC<PosterProps> = ({frame, width, height}) => {
  const push = 1 + frame * 0.0004;
  const slam = spring(frame - 8, 30, {damping: 11, stiffness: 160});
  const slam2 = spring(frame - 14, 30, {damping: 11, stiffness: 160});
  const kick = interpolate(frame, [24, 36], [0, 1], ease.outCubic);
  return (
    <g>
      <rect width={width} height={height} fill={C.navyDeep} />
      <g transform={`translate(${width / 2} ${height / 2}) scale(${push.toFixed(4)}) translate(${-width / 2} ${-height / 2})`}>
        <Sunburst cx={1420} cy={360} n={22} r={1500} turn={frame * 0.08} a={C.navyDeep} b={C.navy} />
        {/* stars */}
        {Array.from({length: 40}, (_, k) => (
          <circle key={k} cx={hash(k, 1) * width} cy={hash(k, 2) * 620} r={1.5 + hash(k, 3) * 2.5} fill={C.creamLight} fillOpacity={0.5 + 0.5 * hash(k, 4)} />
        ))}
        <g transform="translate(1420 360)">
          <Earth r={200} spin={frame * 1.2} />
        </g>
        {/* the lunar horizon */}
        <ellipse cx={960} cy={1560} rx={1700} ry={760} fill={C.cream} stroke={C.ink} strokeWidth={8} />
        <ellipse cx={960} cy={1560} rx={1700} ry={760} fill="url(#dots-ink-fine)" fillOpacity={0.18} />
        {[
          [300, 930, 90],
          [1250, 1000, 130],
          [1700, 900, 60],
          [820, 1040, 50],
        ].map(([x, y, r]) => (
          <g key={x}>
            <ellipse cx={x} cy={y} rx={r} ry={r * 0.3} fill={C.dust} />
            <ellipse cx={x + r * 0.1} cy={y + r * 0.05} rx={r * 0.8} ry={r * 0.22} fill={C.creamDark} />
          </g>
        ))}
        {/* a long shadow and the vehicle on the horizon */}
        <polygon points="1060,882 1420,900 1460,925 1060,925" fill={C.ink} fillOpacity={0.3} />
        <g transform="translate(1180 858) scale(0.9)">
          <VehicleProfile />
        </g>
      </g>
      <g opacity={kick}>
        <Kicker x={110} y={196} size={34}>
          THE LUNAR FRONT
        </Kicker>
      </g>
      <g transform={`translate(110 ${(390 - 60 * (1 - slam)).toFixed(1)})`} fillOpacity={Math.min(1, slam * 1.5)}>
        <Headline x={0} y={0} size={190}>
          COMMAND
        </Headline>
      </g>
      <g transform={`translate(110 ${(590 - 60 * (1 - slam2)).toFixed(1)})`} fillOpacity={Math.min(1, slam2 * 1.5)}>
        <Headline x={0} y={0} size={190}>
          SEAT
        </Headline>
      </g>
      <Frame width={width} height={height} />
    </g>
  );
};

/* ------------------------------------------------------------ End poster */

const SUN = {x: -220, y: 560};

type Body = {name: string; orbit: number; angle: number; r: number; fill: string};
const BODIES: Body[] = [
  {name: 'MERCURY', orbit: 380, angle: -40, r: 14, fill: C.creamDark},
  {name: 'VENUS', orbit: 520, angle: 30, r: 24, fill: C.amberLight},
  {name: 'EARTH', orbit: 690, angle: 14, r: 32, fill: C.teal},
  {name: 'MARS', orbit: 880, angle: -22, r: 26, fill: C.redLight},
  {name: 'JUPITER', orbit: 1240, angle: 4, r: 84, fill: C.creamDark},
];

const pos = (orbit: number, angleDeg: number, cx = SUN.x, cy = SUN.y) => ({
  x: cx + orbit * Math.cos((angleDeg * Math.PI) / 180),
  y: cy + orbit * Math.sin((angleDeg * Math.PI) / 180),
});

export const EndPoster: FC<PosterProps> = ({frame, width, height}) => {
  const earth = pos(690, 14);
  const moon = pos(70, -50 + frame * 0.3, earth.x, earth.y);
  const jup = pos(1240, 4);
  const io = pos(150, -130, jup.x, jup.y);
  const lit = frame + T.endWipe - T.ioLights;
  // The route from the Moon to Io draws itself, then Io lights up.
  const route = interpolate(lit, [-26, 0], [0, 1], ease.inOutCubic);
  const ioOn = lit >= 0;
  const text1 = interpolate(frame, [10, 24], [0, 1], ease.outCubic);
  const text2 = spring(lit - 4, 30, {damping: 10, stiffness: 170});
  return (
    <g>
      <rect width={width} height={height} fill={C.navyDeep} />
      <Sunburst cx={SUN.x} cy={SUN.y} n={30} r={2400} turn={frame * 0.05} a={C.navyDeep} b={C.navy} />
      {BODIES.map((b) => (
        <circle key={b.name} cx={SUN.x} cy={SUN.y} r={b.orbit} fill="none" stroke={C.cream} strokeOpacity={0.4} strokeWidth={3} strokeDasharray="10 14" />
      ))}
      {/* the sun */}
      <circle cx={SUN.x} cy={SUN.y} r={300} fill={C.amber} stroke={C.ink} strokeWidth={8} />
      <circle cx={SUN.x} cy={SUN.y} r={300} fill="url(#dots-red)" fillOpacity={0.35} />
      <circle cx={SUN.x - 40} cy={SUN.y - 40} r={200} fill={C.amberLight} />
      {BODIES.map((b) => {
        const p = pos(b.orbit, b.angle);
        return (
          <g key={b.name}>
            <circle cx={p.x} cy={p.y} r={b.r} fill={b.fill} stroke={C.ink} strokeWidth={5} />
            <circle cx={p.x + b.r * 0.3} cy={p.y + b.r * 0.3} r={b.r} fill="url(#dots-ink-fine)" fillOpacity={0.35} />
            {b.name === 'JUPITER' &&
              [-0.45, -0.1, 0.3].map((y) => <rect key={y} x={p.x - b.r * 0.92} y={p.y + b.r * y} width={b.r * 1.84} height={b.r * 0.16} rx={4} fill={C.dust} />)}
            <text x={p.x} y={p.y + b.r + 34} fill={C.cream} fillOpacity={0.75} fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={20} letterSpacing={4} textAnchor="middle">
              {b.name}
            </text>
          </g>
        );
      })}
      {/* Mars belongs to the rival bloc */}
      {(() => {
        const m = pos(880, -22);
        return <polygon points={`${m.x - 12},${m.y - 64} ${m.x + 16},${m.y - 50} ${m.x - 12},${m.y - 36}`} fill={C.red} stroke={C.ink} strokeWidth={3} />;
      })()}
      {/* the Moon, held, with its flag */}
      <circle cx={earth.x} cy={earth.y} r={70} fill="none" stroke={C.cream} strokeOpacity={0.4} strokeWidth={2} />
      <circle cx={moon.x} cy={moon.y} r={13} fill={C.cream} stroke={C.ink} strokeWidth={4} />
      <rect x={moon.x - 2} y={moon.y - 46} width={4} height={36} fill={C.cream} />
      <rect x={moon.x + 2} y={moon.y - 46} width={24} height={15} fill={C.teal} stroke={C.ink} strokeWidth={2} />
      {/* the route to Io */}
      {route > 0.01 && (
        <line
          x1={moon.x}
          y1={moon.y}
          x2={moon.x + (io.x - moon.x) * route}
          y2={moon.y + (io.y - moon.y) * route}
          stroke={C.amber}
          strokeWidth={6}
          strokeDasharray="16 12"
          strokeLinecap="round"
        />
      )}
      {route > 0.01 && route < 1 && <circle cx={moon.x + (io.x - moon.x) * route} cy={moon.y + (io.y - moon.y) * route} r={9} fill={C.amberLight} stroke={C.ink} strokeWidth={3} />}
      {/* Io */}
      <circle cx={jup.x} cy={jup.y} r={150} fill="none" stroke={C.cream} strokeOpacity={0.4} strokeWidth={2} />
      {ioOn &&
        [0, 20].map((d) => {
          const u = ((lit + d) % 40) / 40;
          return <circle key={d} cx={io.x} cy={io.y} r={22 + 60 * u} fill="none" stroke={C.amber} strokeWidth={6} strokeOpacity={1 - u} />;
        })}
      <circle cx={io.x} cy={io.y} r={18} fill={ioOn ? C.amberLight : C.creamDark} stroke={C.ink} strokeWidth={4} />
      {/* the lettering */}
      <g fillOpacity={text1}>
        <Kicker x={1840} y={190} size={34} anchor="end">
          THE MOON IS HELD
        </Kicker>
      </g>
      {lit >= 0 && (
        <g transform={`translate(1840 ${(560 + 50 * (1 - text2)).toFixed(1)})`} fillOpacity={Math.min(1, text2 * 1.5)}>
          <Headline x={0} y={-170} size={110} anchor="end">
            NEXT:
          </Headline>
          <Headline x={0} y={130} size={300} anchor="end" fill={C.amberLight}>
            IO
          </Headline>
        </g>
      )}
      <Frame width={width} height={height} />
    </g>
  );
};

/* ------------------------------------------------------------------ Wipe */

/** Diagonal poster stripes sweeping across; the scene changes behind them at `at`. */
export const Wipe: FC<{frame: number; at: number; width: number; height: number}> = ({frame, at, width, height}) => {
  const dur = 22;
  const u = (frame - (at - dur / 2)) / dur;
  if (u <= 0 || u >= 1) return null;
  const skew = height * 0.45;
  const band = width * 0.5 + skew + 40;
  const cx = -band - skew + u * (width + 2 * band + 2 * skew);
  const stripe = (offset: number, w: number, fill: string) => {
    const x0 = cx + offset;
    return <polygon key={fill + offset} points={`${x0 - w + skew},0 ${x0 + w + skew},0 ${x0 + w - skew},${height} ${x0 - w - skew},${height}`} fill={fill} stroke={C.ink} strokeWidth={8} />;
  };
  return <g>{[stripe(0, band, C.red), stripe(-band * 0.45, band * 0.35, C.cream), stripe(band * 0.5, band * 0.28, C.navy)]}</g>;
};
