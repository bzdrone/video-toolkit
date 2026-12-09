// The in-game HUD: the stage and its surface (top left), the countdown clock
// (top centre), the time bank (top right), speed and the fitted tyres with
// their grip on this surface (bottom left), and a minimap of the stage (bottom
// right). Banners over the game announce the stage, the finish, TIME UP and
// the arcade's CONTINUE? countdown. Laid out for 1920 x 1080.

import type {FC} from 'react';
import {interpolate} from '../../lib/anim';
import {deg} from '../../lib/topdown/vehicles';
import {TyreArt} from './art/Tyre';
import {C} from './palette';
import {LAKE} from './stages';
import {FPS, T, WIPE, bank, bonus, clock, pose, tyreInfo, type Clip} from './timeline';
import {Digits, GripMeter, Shout, SurfaceIcon, SURFACE_NAME, Text, bankText, clockText} from './ui';

const KMH = 0.11 * FPS * 3.6;

const slide = (f: number, a: number, b: number, len = 10) => Math.min(interpolate(f, [a, a + len], [0, 1]), interpolate(f, [b - len, b], [1, 0]));

/* ------------------------------------------------------------ Top */

const StagePlate: FC<{c: Clip; frame: number}> = ({c, frame}) => {
  const k = interpolate(frame, [c.from + WIPE, c.from + WIPE + 10], [0, 1]);
  const s = c.stage;
  return (
    <g transform={`translate(${48 - (1 - k) * 480} 40)`}>
      <path d="M0 0 H420 L396 104 H0 Z" fill={C.panel} />
      <g transform="translate(62 52)">
        <SurfaceIcon surface={s.surface} r={34} />
      </g>
      <Text x={116} y={32} size={20} fill={C.amber} spacing={0.2}>
        {c.retry ? `STAGE ${s.n} · RETRY` : `STAGE ${s.n}`}
      </Text>
      <Text x={114} y={70} size={48}>
        {SURFACE_NAME[s.surface]}
      </Text>
    </g>
  );
};

const Clock: FC<{c: Clip; frame: number}> = ({c, frame}) => {
  const f = Math.round(frame);
  const left = clock(c, f);
  const done = f >= c.end;
  const low = left < 5 && !(done && c.finished);
  const sec = Math.floor(left);
  // A pulse on each second once time is short.
  const pulse = low && !done ? 1 + 0.08 * Math.max(0, 1 - ((c.end - f) % FPS) / 8) : 1;
  const flash = done && !c.finished ? Math.floor(f / 6) % 2 === 0 : false;
  const color = done && c.finished ? C.green : low ? (flash ? '#ffffff' : C.red) : C.sand;
  return (
    <g transform="translate(960 40)">
      <path d="M-190 0 H190 L166 130 H-166 Z" fill={C.panel} />
      <Text x={0} y={26} size={20} fill={C.amber} anchor="middle" spacing={0.3}>
        {done && c.finished ? 'STAGE TIME LEFT' : 'TIME'}
      </Text>
      <g transform={`translate(0 80) scale(${pulse})`}>
        <Digits x={0} y={0} size={76} anchor="middle" fill={color}>
          {clockText(left)}
        </Digits>
      </g>
      {low && !done && sec < 5 && <rect x={-150} y={122} width={300 * (left / 5)} height={6} fill={C.red} />}
    </g>
  );
};

/** The time bank: seconds saved, the currency of the shop. */
export const BankPanel: FC<{frame: number; x: number; y: number}> = ({frame, x, y}) => {
  const f = Math.round(frame);
  const b = bank(f);
  const changed = bank(f) !== bank(f - 1) || bank(f) !== bank(f - 2);
  const up = bank(f) > bank(f - 2);
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M0 0 H-360 L-336 104 H0 Z" fill={C.panel} />
      <Text x={-28} y={32} size={20} fill={C.amber} anchor="end" spacing={0.2}>
        TIME BANK
      </Text>
      <Digits x={-28} y={72} size={52} anchor="end" fill={changed ? (up ? C.green : C.amber) : C.sand}>
        {bankText(b)}
      </Digits>
      <g transform="translate(-300 52)">
        {/* A stopwatch. */}
        <circle r={24} fill="none" stroke={C.sand} strokeWidth={6} />
        <rect x={-6} y={-36} width={12} height={8} rx={2} fill={C.sand} />
        <line x1={0} y1={0} x2={Math.sin((f / FPS) * Math.PI * 0.5) * 15} y2={-Math.cos((f / FPS) * Math.PI * 0.5) * 15} stroke={C.amber} strokeWidth={5} strokeLinecap="round" />
      </g>
    </g>
  );
};

/* ------------------------------------------------------------ Bottom left */

const Speedo: FC<{c: Clip; frame: number}> = ({c, frame}) => {
  const f = Math.round(frame);
  const v = pose(c, f).speed;
  const kmh = Math.round(v * KMH);
  const max = 200;
  const a = -220 + Math.min(1, kmh / max) * 260;
  return (
    <g transform="translate(48 1032)">
      <path d="M0 0 V-200 H300 L326 -174 V0 Z" fill={C.panel} />
      <g transform="translate(106 -96)">
        <circle r={74} fill="none" stroke="#343a46" strokeWidth={10} strokeDasharray="280 200" transform="rotate(140)" />
        <circle r={74} fill="none" stroke={C.blue} strokeWidth={10} strokeDasharray={`${Math.min(1, kmh / max) * 330} 600`} transform="rotate(140)" />
        <line x1={0} y1={0} x2={Math.cos((a * Math.PI) / 180) * 60} y2={Math.sin((a * Math.PI) / 180) * 60} stroke={C.sand} strokeWidth={5} strokeLinecap="round" />
        <circle r={9} fill={C.sand} />
      </g>
      <Digits x={300} y={-146} size={56} anchor="end">
        {String(kmh)}
      </Digits>
      <Text x={300} y={-104} size={18} anchor="end" fill={C.amber} spacing={0.2}>
        KM/H
      </Text>
      <Text x={300} y={-56} size={20} anchor="end" opacity={0.7} spacing={0.14}>
        {kmh < 2 ? 'GEAR N' : `GEAR ${Math.min(6, 1 + Math.floor(kmh / 32))}`}
      </Text>
    </g>
  );
};

/** The fitted tyres and how much grip they have on this stage's surface. */
const TyreBadge: FC<{c: Clip; frame: number}> = ({c, frame}) => {
  const f = Math.round(frame);
  const info = tyreInfo(c.tyre);
  const grip = info.grip[c.stage.surface];
  const poor = grip <= 1;
  const blink = poor && Math.floor(f / 10) % 2 === 0;
  // The wheel turns with the distance covered.
  const spin = (c.dist(frame) / 30) * (180 / Math.PI);
  return (
    <g transform="translate(398 1032)">
      <path d="M0 0 V-200 H370 L396 -174 V0 Z" fill={C.panel} />
      <g transform="translate(92 -100)">
        <TyreArt kind={c.tyre} r={62} spin={spin} />
      </g>
      <Text x={176} y={-162} size={18} fill={C.amber} spacing={0.2}>
        TIRES
      </Text>
      <Text x={174} y={-126} size={38}>
        {info.name}
      </Text>
      <Text x={176} y={-82} size={16} spacing={0.14} opacity={0.75}>
        {`GRIP ON ${SURFACE_NAME[c.stage.surface]}`}
      </Text>
      <GripMeter grip={grip} x={176} y={-66} w={190} h={22} flash={poor && !blink} />
      {poor && (
        <Text x={176} y={-24} size={20} fill={blink ? C.red : '#ffffff'} spacing={0.16}>
          LOW GRIP
        </Text>
      )}
    </g>
  );
};

/* ------------------------------------------------------------ Minimap */

type Pt = [number, number];

const ROUTE_PTS = new Map<Clip['stage'], Pt[]>();
const routePoints = (s: Clip['stage']) => {
  let pts = ROUTE_PTS.get(s);
  if (!pts) {
    pts = [];
    for (let d = 0; d <= s.route.len; d += 30) {
      const p = s.route.at(d);
      pts.push([p.x, p.y]);
    }
    ROUTE_PTS.set(s, pts);
  }
  return pts;
};

/** The lake's outline as a polygon, in world units. */
const LAKE_PTS: Pt[] = Array.from({length: 72}, (_, i) => {
  const a = (i / 72) * Math.PI * 2;
  const ex = Math.cos(a) * LAKE.rx;
  const ey = Math.sin(a) * LAKE.ry;
  return [LAKE.x + ex * Math.cos(LAKE.angle) - ey * Math.sin(LAKE.angle), LAKE.y + ex * Math.sin(LAKE.angle) + ey * Math.cos(LAKE.angle)];
});

/** Cuts a polyline to the box [lo, hi]², keeping each stretch inside as its own run (Liang-Barsky per segment). */
function clipLine(pts: Pt[], lo: number, hi: number): Pt[][] {
  const runs: Pt[][] = [];
  let run: Pt[] = [];
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const dx = pts[i][0] - x0;
    const dy = pts[i][1] - y0;
    let t0 = 0;
    let t1 = 1;
    let keep = true;
    for (const [p, q] of [
      [-dx, x0 - lo],
      [dx, hi - x0],
      [-dy, y0 - lo],
      [dy, hi - y0],
    ]) {
      if (p === 0) {
        if (q < 0) keep = false;
      } else {
        const r = q / p;
        if (p < 0) t0 = Math.max(t0, r);
        else t1 = Math.min(t1, r);
      }
    }
    if (!keep || t0 > t1) {
      if (run.length > 1) runs.push(run);
      run = [];
      continue;
    }
    const a: Pt = [x0 + dx * t0, y0 + dy * t0];
    const b: Pt = [x0 + dx * t1, y0 + dy * t1];
    if (run.length === 0) run.push(a);
    run.push(b);
    if (t1 < 1) {
      runs.push(run);
      run = [];
    }
  }
  if (run.length > 1) runs.push(run);
  return runs;
}

/** Cuts a polygon to the box [lo, hi]² (Sutherland-Hodgman). */
function clipPolygon(pts: Pt[], lo: number, hi: number): Pt[] {
  let out = pts;
  const edges: [(p: Pt) => boolean, (a: Pt, b: Pt) => Pt][] = [
    [(p) => p[0] >= lo, (a, b) => [lo, a[1] + ((b[1] - a[1]) * (lo - a[0])) / (b[0] - a[0])]],
    [(p) => p[0] <= hi, (a, b) => [hi, a[1] + ((b[1] - a[1]) * (hi - a[0])) / (b[0] - a[0])]],
    [(p) => p[1] >= lo, (a, b) => [a[0] + ((b[0] - a[0]) * (lo - a[1])) / (b[1] - a[1]), lo]],
    [(p) => p[1] <= hi, (a, b) => [a[0] + ((b[0] - a[0]) * (hi - a[1])) / (b[1] - a[1]), hi]],
  ];
  for (const [inside, cross] of edges) {
    const src = out;
    out = [];
    for (let i = 0; i < src.length; i++) {
      const a = src[(i + src.length - 1) % src.length];
      const b = src[i];
      if (inside(b)) {
        if (!inside(a)) out.push(cross(a, b));
        out.push(b);
      } else if (inside(a)) out.push(cross(a, b));
    }
    if (out.length === 0) break;
  }
  return out;
}

const ptsAttr = (pts: Pt[]) => pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

const Minimap: FC<{c: Clip; frame: number}> = ({c, frame}) => {
  const p = pose(c, frame);
  const size = 300;
  const scale = 0.085;
  // Map coordinates, centred on the car. The route and lake are cut to the map
  // in code: resvg 2.6 panics on a clip path inside the wipe's clip path.
  const toMap = ([x, y]: Pt): Pt => [size / 2 + (x - p.x) * scale, size / 2 + (y - p.y) * scale];
  const lo = 5;
  const hi = size - 5;
  const road = clipLine(routePoints(c.stage).map(toMap), lo, hi);
  const lake = c.stage.surface === 'ice' ? clipPolygon(LAKE_PTS.map(toMap), lo, hi) : [];
  const fin = c.stage.route.at(c.stage.finishD);
  const [fx, fy] = toMap([fin.x, fin.y]);
  const flag = fx > 8 && fx < size - 28 && fy > 34 && fy < size - 8;
  return (
    // Slides in without fading.
    <g transform={`translate(${1872 - size} ${1032 - size})`}>
      <rect x={-8} y={-8} width={size + 16} height={size + 16} rx={28} fill={C.panel} />
      <rect width={size} height={size} rx={22} fill={c.stage.surface === 'ice' ? '#3c4a58' : c.stage.surface === 'gravel' ? '#34402c' : '#3b4a33'} />
      {lake.length > 2 && <polygon points={ptsAttr(lake)} fill="#5f87a0" />}
      {road.map((r, i) => (
        <polyline key={`o${i}`} points={ptsAttr(r)} fill="none" stroke="#111" strokeWidth={46 / 10} strokeLinejoin="round" />
      ))}
      {road.map((r, i) => (
        <polyline key={`i${i}`} points={ptsAttr(r)} fill="none" stroke="#d9d2bd" strokeWidth={30 / 10} strokeLinejoin="round" />
      ))}
      {/* The finish flag. */}
      {flag && (
        <g transform={`translate(${fx} ${fy})`}>
          <line x1={0} y1={0} x2={0} y2={-26} stroke="#fff" strokeWidth={3} />
          <rect x={0} y={-26} width={20} height={14} fill="#fff" stroke="#111" strokeWidth={1.5} />
          <rect x={0} y={-26} width={5} height={7} fill="#111" />
          <rect x={10} y={-26} width={5} height={7} fill="#111" />
          <rect x={5} y={-19} width={5} height={7} fill="#111" />
          <rect x={15} y={-19} width={5} height={7} fill="#111" />
        </g>
      )}
      <g transform={`translate(${size / 2} ${size / 2}) rotate(${deg(p.heading)})`}>
        <path d="M14 0 L-9 -10 L-4 0 L-9 10 Z" fill={C.amber} stroke={C.ink} strokeWidth={2.5} />
      </g>
      <rect width={size} height={size} rx={22} fill="none" stroke="#000" strokeOpacity={0.4} strokeWidth={4} />
    </g>
  );
};

/* ------------------------------------------------------------ Banners */

const StageIntro: FC<{c: Clip; frame: number}> = ({c, frame}) => {
  const a = c.from + WIPE + 2;
  const k = slide(frame, a, a + 56, 8);
  if (k <= 0) return null;
  const x = 960 + (1 - k) * (frame < a + 28 ? -1400 : 1400);
  return (
    <g transform={`translate(${x} 300)`}>
      <path d="M-380 -70 H400 L380 70 H-400 Z" fill={C.panel} />
      <g transform="translate(-300 0)">
        <SurfaceIcon surface={c.stage.surface} r={50} />
      </g>
      <Text x={-220} y={-34} size={24} fill={C.amber} spacing={0.3}>
        {c.retry ? `STAGE ${c.stage.n} · TRY AGAIN` : `STAGE ${c.stage.n}`}
      </Text>
      <Text x={-224} y={18} size={84} skew={-8}>
        {SURFACE_NAME[c.stage.surface]}
      </Text>
    </g>
  );
};

const FinishBanner: FC<{c: Clip; frame: number}> = ({c, frame}) => {
  if (!c.finished) return null;
  const age = frame - c.end;
  const k = slide(frame, c.end, c.to - WIPE, 6);
  if (age < 0 || k <= 0) return null;
  const pop = 1 + 0.25 * Math.max(0, 1 - age / 8);
  return (
    <g transform="translate(960 290)" opacity={k}>
      <g transform={`scale(${pop})`}>
        <Shout x={0} y={0} size={120} anchor="middle" skew={-8} spacing={0.08}>
          FINISH
        </Shout>
      </g>
      {age > 6 && (
        <g>
          <rect x={-250} y={78} width={500} height={64} rx={10} fill={C.panel} />
          <Text x={-226} y={110} size={40} fill={C.green}>
            {`+${bankText(bonus(c))}`}
          </Text>
          <Text x={226} y={110} size={22} anchor="end" spacing={0.16}>
            TO THE TIME BANK
          </Text>
        </g>
      )}
    </g>
  );
};

const TimeUp: FC<{c: Clip; frame: number}> = ({c, frame}) => {
  if (c.finished) return null;
  const age = frame - T.timeUp;
  if (age < 0) return null;
  const pop = 1 + 0.4 * Math.max(0, 1 - age / 7);
  const on = Math.floor(age / 7) % 2 === 0 || age > 28;
  return (
    <g transform={`translate(960 ${age > 10 ? interpolate(age, [10, 20], [440, 330]) : 440}) scale(${pop})`}>
      <Shout x={0} y={0} size={170} anchor="middle" fill={on ? C.red : '#ffffff'} skew={-8}>
        TIME UP
      </Shout>
    </g>
  );
};

const Continue: FC<{frame: number}> = ({frame}) => {
  const age = frame - T.continueOn;
  if (age < 0) return null;
  const veil = interpolate(age, [0, 8], [0, 0.6]);
  const n = frame < T.continuePress ? (frame < T.continueOn + 18 ? 9 : 8) : null;
  const pressed = frame >= T.continuePress;
  const ring = pressed ? 1 : 1 - ((frame - T.continueOn) % 18) / 18;
  const flash = pressed ? interpolate(frame, [T.continuePress, T.continuePress + 8], [0.8, 0]) : 0;
  return (
    <g>
      <rect width={1920} height={1080} fill="#0a0d12" fillOpacity={veil} />
      <g opacity={interpolate(age, [0, 6], [0, 1])}>
        <Shout x={960} y={560} size={96} anchor="middle" skew={-8}>
          CONTINUE?
        </Shout>
        <g transform="translate(960 730)">
          <circle r={78} fill="none" stroke="#343a46" strokeWidth={12} />
          <circle r={78} fill="none" stroke={C.amber} strokeWidth={12} strokeDasharray={`${ring * 490} 600`} transform="rotate(-90)" />
          {n !== null ? (
            <Digits x={0} y={4} size={96} anchor="middle">
              {String(n)}
            </Digits>
          ) : (
            <path d="M-22 -34 L36 0 L-22 34 Z" fill={C.green} />
          )}
        </g>
        <Text x={960} y={866} size={30} anchor="middle" spacing={0.3} fill={pressed || Math.floor(frame / 8) % 2 === 0 ? C.sand : C.amber}>
          {pressed ? 'BACK TO THE SERVICE PARK' : 'PRESS START'}
        </Text>
      </g>
      {flash > 0 && <rect width={1920} height={1080} fill="#ffffff" fillOpacity={flash} />}
    </g>
  );
};

/* ------------------------------------------------------------ All */

export const Hud: FC<{c: Clip; frame: number; width: number; height: number}> = ({c, frame, width, height}) => {
  const s = height / 1080;
  const showPanels = !(c.id === 'ice1' && frame >= T.continueOn);
  return (
    <g transform={`translate(${(width - 1920 * s) / 2} 0) scale(${s})`}>
      {showPanels && (
        <>
          <StagePlate c={c} frame={frame} />
          <Clock c={c} frame={frame} />
          <BankPanel frame={frame} x={1872} y={40} />
          <Speedo c={c} frame={frame} />
          <TyreBadge c={c} frame={frame} />
          <Minimap c={c} frame={frame} />
          <StageIntro c={c} frame={frame} />
          <FinishBanner c={c} frame={frame} />
          <TimeUp c={c} frame={frame} />
        </>
      )}
      {c.id === 'ice1' && <Continue frame={frame} />}
    </g>
  );
};
