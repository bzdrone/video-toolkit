// The HUD: what the player is in (name plate), how hot things are (the heat
// meter, with an alert banner when the base goes to alarm), speed (and height
// in the air), a north-up minimap, the "get in" prompt, and the one caption.
// Laid out for 1920 x 1080 and scaled to the frame height.

import type {FC, ReactElement} from 'react';
import {interpolate} from '../../lib/anim';
import {FONT, FONT_WEIGHT} from '../../lib/text';
import {deg} from '../../lib/topdown/vehicles';
import {CAR, JEEPS, POLICE, T, jetPose, pose} from './timeline';
import {APRON, BASE_ROAD_Y, BEACH_Y, CITY, FENCE, JET_PARK, RUNWAY, STREET_X, STREET_Y, TAXIWAY} from './world';

const INK = '#141820';
const PANEL = 'rgba(16,20,28,0.78)';
const AMBER = '#ffb020';
const ORANGE = '#e8692e';
const SAND = '#efe6cf';

/** Which vehicle the player is in. */
export const playerMode = (f: number): 'car' | 'foot' | 'jet' => (f < T.outOfCar ? 'car' : f < T.inJet ? 'foot' : 'jet');

const slide = (f: number, a: number, b: number, len = 10) => Math.min(interpolate(f, [a, a + len], [0, 1]), interpolate(f, [b - len, b], [1, 0]));

const Text: FC<{x: number; y: number; size: number; fill?: string; anchor?: 'start' | 'middle' | 'end'; spacing?: number; opacity?: number; children: string}> = ({
  x,
  y,
  size,
  fill = SAND,
  anchor = 'start',
  spacing = 0.06,
  opacity = 1,
  children,
}) => (
  <text x={x} y={y} fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={size} fill={fill} fillOpacity={opacity} textAnchor={anchor} letterSpacing={size * spacing} dominantBaseline="central">
    {children}
  </text>
);

/* ------------------------------------------------------------ Name plate */

const NamePlate: FC<{frame: number}> = ({frame}) => {
  const plates = [
    {a: T.hudOn, b: T.hudOn + 160, kicker: 'BEHIND THE WHEEL', name: 'BRUISER 440', color: ORANGE},
    {a: T.inJet + 4, b: T.burner - 10, kicker: 'IN THE COCKPIT', name: 'JF-7 STRIX', color: '#9aa6b2'},
  ];
  return (
    <g>
      {plates.map((p) => {
        const k = slide(frame, p.a, p.b, 12);
        if (k <= 0) return null;
        const x = 48 - (1 - k) * 520;
        return (
          <g key={p.name} transform={`translate(${x} 44)`} opacity={k}>
            <path d="M0 0 H430 L404 96 H0 Z" fill={PANEL} />
            <rect x={0} y={0} width={12} height={96} fill={p.color} />
            <Text x={34} y={30} size={20} fill={AMBER} spacing={0.18}>
              {p.kicker}
            </Text>
            <Text x={32} y={66} size={44}>
              {p.name}
            </Text>
          </g>
        );
      })}
    </g>
  );
};

/* ------------------------------------------------------------ Heat meter */

export function heat(f: number): {level: number; label: string; colors: [string, string]} {
  if (f >= T.liftoff + 30) return {level: 5, label: 'AIRSPACE ALERT', colors: ['#ff3b3b', '#ffffff']};
  if (f >= T.alarm) return {level: 4, label: 'MILITARY POLICE', colors: ['#ff3b3b', AMBER]};
  return {level: 2, label: 'POLICE', colors: ['#ff3b3b', '#3b8dff']};
}

const HeatMeter: FC<{frame: number}> = ({frame}) => {
  const k = interpolate(frame, [T.hudOn, T.hudOn + 12], [0, 1]);
  if (k <= 0) return null;
  const h = heat(frame);
  const jump = frame >= T.alarm && frame < T.alarm + 20 ? 1 + 0.25 * (1 - (frame - T.alarm) / 20) : 1;
  const flash = Math.floor(frame / 6) % 2;
  return (
    <g transform={`translate(${1872 + (1 - k) * 400} 44)`} opacity={k}>
      <path d="M0 0 H-430 L-404 96 H0 Z" fill={PANEL} />
      <Text x={-24} y={28} size={20} fill={AMBER} anchor="end" spacing={0.18}>
        HEAT
      </Text>
      <Text x={-120} y={28} size={18} anchor="end" spacing={0.1} opacity={0.9}>
        {h.label}
      </Text>
      {Array.from({length: 5}, (_, i) => {
        const lit = i < h.level;
        const c = lit ? h.colors[(i + flash) % 2] : '#3a3f4a';
        const x = -380 + i * 72;
        return (
          <g key={i} transform={`translate(${x + 26} 66) scale(${lit ? jump : 1})`}>
            {/* A siren dome. */}
            <rect x={-26} y={4} width={52} height={10} rx={3} fill={lit ? '#d9d9d9' : '#2b2f37'} />
            <path d="M-20 6 Q-20 -18 0 -18 Q20 -18 20 6 Z" fill={c} stroke={INK} strokeWidth={2} />
            {lit && <path d="M-11 -2 Q-10 -11 -2 -12" fill="none" stroke="#fff" strokeOpacity={0.7} strokeWidth={4} strokeLinecap="round" />}
          </g>
        );
      })}
    </g>
  );
};

const AlertBanner: FC<{frame: number}> = ({frame}) => {
  const k = slide(frame, T.alarm, T.alarm + 110, 8);
  if (k <= 0) return null;
  const on = Math.floor((frame - T.alarm) / 8) % 2 === 0;
  return (
    <g transform={`translate(960 ${60 - (1 - k) * 140})`}>
      <defs>
        <pattern id="hazard" width={36} height={36} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width={36} height={36} fill="#151515" />
          <rect width={18} height={36} fill="#e8c33a" />
        </pattern>
      </defs>
      <rect x={-300} y={-34} width={600} height={68} fill="url(#hazard)" />
      <rect x={-280} y={-24} width={560} height={48} fill={on ? '#c8261d' : '#5a110d'} />
      <Text x={0} y={1} size={34} anchor="middle" fill="#ffffff" spacing={0.14}>
        BASE ALERT
      </Text>
    </g>
  );
};

/* ------------------------------------------------------------ Speed */

const KMH = 0.11 * 30 * 3.6;

const Speedo: FC<{frame: number}> = ({frame}) => {
  const k = interpolate(frame, [T.hudOn, T.hudOn + 12], [0, 1]);
  if (k <= 0) return null;
  const mode = playerMode(frame);
  const f = Math.round(frame);
  const jet = jetPose(f);
  const speed = mode === 'car' ? pose(CAR, f).speed : mode === 'jet' ? jet.speed : 0;
  const kmh = Math.round(speed * KMH);
  const max = mode === 'jet' ? 700 : 220;
  const a = -220 + Math.min(1, kmh / max) * 260;
  const flying = mode === 'jet' && jet.alt > 0.02;
  const alt = Math.round(jet.alt * 2400);
  return (
    <g transform={`translate(${48 - (1 - k) * 420} 1032)`} opacity={k}>
      <path d="M0 0 V-210 H330 L360 -180 V0 Z" fill={PANEL} />
      {/* Dial. */}
      <g transform="translate(112 -100)">
        <circle r={80} fill="none" stroke="#3a3f4a" strokeWidth={10} strokeDasharray="300 200" transform="rotate(140)" />
        <circle r={80} fill="none" stroke={mode === 'jet' ? '#9ad0ff' : ORANGE} strokeWidth={10} strokeDasharray={`${Math.min(1, kmh / max) * 360} 600`} transform="rotate(140)" />
        <line x1={0} y1={0} x2={Math.cos((a * Math.PI) / 180) * 66} y2={Math.sin((a * Math.PI) / 180) * 66} stroke={SAND} strokeWidth={5} strokeLinecap="round" />
        <circle r={9} fill={SAND} />
      </g>
      <Text x={330} y={-150} size={60} anchor="end">
        {String(kmh)}
      </Text>
      <Text x={330} y={-104} size={18} anchor="end" fill={AMBER} spacing={0.2}>
        KM/H
      </Text>
      {flying ? (
        <>
          <Text x={330} y={-62} size={34} anchor="end">
            {`${alt} FT`}
          </Text>
          <Text x={330} y={-28} size={18} anchor="end" fill={AMBER} spacing={0.2}>
            ALTITUDE
          </Text>
        </>
      ) : (
        <Text x={330} y={-48} size={20} anchor="end" fill={SAND} opacity={0.7} spacing={0.14}>
          {mode === 'foot' ? 'ON FOOT' : mode === 'jet' ? 'TAXI' : kmh < 2 ? 'PARK' : `GEAR ${Math.min(5, 1 + Math.floor(kmh / 38))}`}
        </Text>
      )}
    </g>
  );
};

/* ------------------------------------------------------------ Map */

/**
 * The region as a map: sea, land, the city's streets, the base with its fence
 * and runway. Drawn in world units; callers scale it. Shared by the minimap
 * and the end card.
 */
export const MapDrawing: FC<{stroke: number}> = ({stroke}) => (
  <g>
    <rect x={-12000} y={-8000} width={26000} height={8000 + BEACH_Y} fill="#3a4a3a" />
    <rect x={-12000} y={BEACH_Y} width={26000} height={8000} fill="#1e3a52" />
    <rect x={CITY.x0} y={CITY.y0} width={CITY.x1 - CITY.x0} height={CITY.y1 - CITY.y0} fill="#4d5a4b" />
    <rect x={FENCE.x0} y={FENCE.y0} width={FENCE.x1 - FENCE.x0} height={FENCE.y1 - FENCE.y0} fill="#46553f" stroke="#c8342c" strokeWidth={stroke * 1.4} strokeDasharray={`${stroke * 8} ${stroke * 5}`} />
    {STREET_X.map((x) => (
      <line key={`x${x}`} x1={x} y1={CITY.y0} x2={x} y2={CITY.y1} stroke="#b9b29a" strokeWidth={stroke * 2.4} />
    ))}
    {STREET_Y.map((y) => (
      <line key={`y${y}`} x1={CITY.x0} y1={y} x2={y === BASE_ROAD_Y ? APRON.x0 : CITY.x1} y2={y} stroke="#b9b29a" strokeWidth={stroke * 2.4} />
    ))}
    <rect x={APRON.x0} y={APRON.y0} width={APRON.x1 - APRON.x0} height={APRON.y1 - APRON.y0} fill="#9b978b" />
    <line x1={TAXIWAY.x} y1={APRON.y0} x2={TAXIWAY.x} y2={RUNWAY.y} stroke="#9b978b" strokeWidth={stroke * 2.4} />
    <rect x={RUNWAY.x0} y={RUNWAY.y - RUNWAY.half} width={RUNWAY.x1 - RUNWAY.x0} height={RUNWAY.half * 2} fill="#d8d2bd" />
  </g>
);

/** A blip on the minimap: a dot, or a flashing one for sirens. */
const Blip: FC<{x: number; y: number; color: string; r: number}> = ({x, y, color, r}) => <circle cx={x} cy={y} r={r} fill={color} stroke={INK} strokeWidth={r * 0.4} />;

const Minimap: FC<{frame: number}> = ({frame}) => {
  const k = interpolate(frame, [T.hudOn, T.hudOn + 12], [0, 1]);
  if (k <= 0) return null;
  const f = Math.round(frame);
  const mode = playerMode(frame);
  const jet = jetPose(frame);
  const me = mode === 'car' ? pose(CAR, frame) : mode === 'jet' ? jet : {x: JET_PARK.x - 40, y: JET_PARK.y, heading: -Math.PI / 2};
  const size = 340;
  const scale = interpolate(jet.alt, [0, 1], [0.085, 0.034]);
  const flash = Math.floor(f / 5) % 2 === 0;
  const blips: ReactElement[] = [];
  if (f < 640) {
    const p = pose(POLICE, frame);
    blips.push(<Blip key="police" x={p.x} y={p.y} color={flash ? '#ff3b3b' : '#3b8dff'} r={5 / scale} />);
  }
  if (f >= T.alarm) {
    for (const m of JEEPS) {
      const p = pose(m, frame);
      if (m.id === 'mp1' && f > T.burner + 34) continue;
      blips.push(<Blip key={m.id} x={p.x} y={p.y} color={flash ? AMBER : '#ff3b3b'} r={5 / scale} />);
    }
  }
  return (
    // Slides in without fading: resvg panics on a faded group that holds a clip path.
    <g transform={`translate(${1872 + (1 - k) * 420 - size} ${1032 - size})`}>
      <defs>
        <clipPath id="mapClip">
          <rect width={size} height={size} rx={22} />
        </clipPath>
      </defs>
      <rect x={-8} y={-8} width={size + 16} height={size + 16} rx={28} fill={PANEL} />
      <g clipPath="url(#mapClip)">
        <g transform={`translate(${size / 2} ${size / 2}) scale(${scale}) translate(${-me.x} ${-me.y})`}>
          <MapDrawing stroke={1 / scale} />
          {mode !== 'jet' && (
            // The parked jet, as an objective marker.
            <g transform={`translate(${JET_PARK.x} ${JET_PARK.y}) rotate(-90) scale(${1 / scale})`}>
              <path d="M10 0 L-6 -8 L-3 0 L-6 8 Z" fill="#ffd24a" stroke={INK} strokeWidth={1.5} />
            </g>
          )}
          {blips}
          {f >= T.alarm && f < T.liftoff + 60 && (
            <circle cx={(FENCE.x0 + FENCE.x1) / 2} cy={(FENCE.y0 + FENCE.y1) / 2} r={1500 + (f % 30) * 30} fill="none" stroke="#ff3b3b" strokeOpacity={0.5 * (1 - (f % 30) / 30)} strokeWidth={3 / scale} />
          )}
        </g>
        {/* The player at the centre. */}
        <g transform={`translate(${size / 2} ${size / 2}) rotate(${deg(me.heading)})`}>
          <path d="M14 0 L-9 -10 L-4 0 L-9 10 Z" fill="#ffffff" stroke={INK} strokeWidth={2.5} />
        </g>
      </g>
      <rect width={size} height={size} rx={22} fill="none" stroke="#000" strokeOpacity={0.4} strokeWidth={4} />
      <Text x={size / 2} y={-28} size={18} anchor="middle" fill={AMBER} spacing={0.2}>
        N
      </Text>
    </g>
  );
};

/* ------------------------------------------------------------ Prompt */

/** "Get in" over the jet while the car is stopped beside it. World position projected by the caller. */
export const Prompt: FC<{frame: number; x: number; y: number}> = ({frame, x, y}) => {
  const k = slide(frame, T.carStop - 8, T.inJet, 6);
  if (k <= 0) return null;
  const bob = Math.sin(frame * 0.35) * 4;
  return (
    <g transform={`translate(${x} ${y - 20 + bob}) scale(${0.6 + 0.4 * k})`} opacity={k}>
      <path d="M-120 -44 H120 V20 H16 L0 38 L-16 20 H-120 Z" fill={PANEL} stroke={SAND} strokeWidth={2} />
      <rect x={-104} y={-32} width={44} height={42} rx={8} fill={SAND} />
      <Text x={-82} y={-10} size={28} anchor="middle" fill={INK}>
        F
      </Text>
      <Text x={-44} y={-10} size={30} spacing={0.08}>
        GET IN
      </Text>
    </g>
  );
};

/* ------------------------------------------------------------ Caption */

const Caption: FC<{frame: number}> = ({frame}) => {
  const k = slide(frame, T.canopyShut - 6, T.taxi + 50, 10);
  if (k <= 0) return null;
  return (
    <g opacity={k} transform={`translate(960 ${200 - (1 - k) * 12})`}>
      <Text x={3} y={3} size={52} anchor="middle" fill="#000" opacity={0.45}>
        Anything with an engine.
      </Text>
      <Text x={0} y={0} size={52} anchor="middle" fill="#ffffff">
        Anything with an engine.
      </Text>
    </g>
  );
};

/* ------------------------------------------------------------ All */

export const Hud: FC<{frame: number; width: number; height: number}> = ({frame, width, height}) => {
  if (frame < T.titleEnd || frame >= T.endWipe + 10) return null;
  const s = height / 1080;
  return (
    <g transform={`translate(${(width - 1920 * s) / 2} 0) scale(${s})`}>
      <NamePlate frame={frame} />
      <HeatMeter frame={frame} />
      <AlertBanner frame={frame} />
      <Caption frame={frame} />
      <Speedo frame={frame} />
      <Minimap frame={frame} />
    </g>
  );
};
