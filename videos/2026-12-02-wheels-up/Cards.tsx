// Title and end cards in the game's look, and the hazard-stripe wipes between
// them and the game. The title is set on runway asphalt with the jet's shadow
// passing over; the end card is the game's map, with the run traced on it and
// the next place to go lighting up.

import type {FC, ReactElement} from 'react';
import {interpolate} from '../../lib/anim';
import {FONT, FONT_WEIGHT} from '../../lib/text';
import {JetShadow} from '../../lib/topdown/aircraft';
import {MuscleCar} from '../../lib/topdown/cars';
import {MapDrawing} from './Hud';
import {CAR, T, jetPose, pose} from './timeline';
import {BEACH_Y, CITY, FENCE} from './world';

const SAND = '#efe6cf';
const AMBER = '#ffb020';
const ORANGE = '#e8692e';

const Title: FC<{x: number; y: number; size: number; fill?: string; anchor?: 'start' | 'middle' | 'end'; spacing?: number; skew?: number; children: string}> = ({
  x,
  y,
  size,
  fill = SAND,
  anchor = 'middle',
  spacing = 0.04,
  skew = 0,
  children,
}) => (
  <text
    x={x}
    y={y}
    fontFamily={FONT}
    fontWeight={FONT_WEIGHT}
    fontSize={size}
    fill={fill}
    textAnchor={anchor}
    letterSpacing={size * spacing}
    dominantBaseline="central"
    transform={skew ? `skewX(${skew})` : undefined}
  >
    {children}
  </text>
);

/* ------------------------------------------------------------ Wipes */

/** A band of hazard stripes sweeping left to right; `u` goes 0..1. Returns the band and the x it has reached. */
const Wipe: FC<{u: number; width: number; height: number}> = ({u, width, height}) => {
  const band = 260;
  const x = -band - height * 0.4 + u * (width + band * 2 + height * 0.4);
  return (
    <g>
      <defs>
        <pattern id="wipeStripes" width={60} height={60} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width={60} height={60} fill="#151515" />
          <rect width={30} height={60} fill="#e8c33a" />
        </pattern>
      </defs>
      <polygon points={`${x},0 ${x + band},0 ${x + band - height * 0.4},${height} ${x - height * 0.4},${height}`} fill="url(#wipeStripes)" />
    </g>
  );
};

/** The part of the frame a card still covers while the wipe crosses it: left of the band (`side` -1) or right of it. */
const coverPoints = (u: number, width: number, height: number, side: 1 | -1) => {
  const band = 260;
  const x = -band - height * 0.4 + u * (width + band * 2 + height * 0.4);
  return side < 0
    ? `${-10},0 ${x + band / 2},0 ${x + band / 2 - height * 0.4},${height} ${-10},${height}`
    : `${x + band / 2},0 ${width + 10},0 ${width + 10},${height} ${x + band / 2 - height * 0.4},${height}`;
};

/* ------------------------------------------------------------ Title */

const TitleCard: FC<{frame: number; width: number; height: number}> = ({frame, width, height}) => {
  const s = height / 1080;
  const shadowX = interpolate(frame, [10, 85], [width + 700, -700]);
  const titleIn = interpolate(frame, [6, 20], [0, 1]);
  const stripe = interpolate(frame, [14, 34], [0, 1]);
  const kicker = interpolate(frame, [28, 42], [0, 1]);
  return (
    <g>
      <rect width={width} height={height} fill="#3b3e45" />
      {/* Runway: threshold piano keys, a centre line, and wear. */}
      {Array.from({length: 8}, (_, k) => (
        <rect key={k} x={80 * s} y={(110 + k * 112 + (k >= 4 ? 30 : 0)) * s} width={300 * s} height={56 * s} fill="#e9e5da" fillOpacity={0.85} />
      ))}
      {Array.from({length: 7}, (_, k) => (
        <rect key={`c${k}`} x={(520 + k * 230) * s} y={height / 2 - 9 * s} width={140 * s} height={18 * s} fill="#e9e5da" fillOpacity={0.35} />
      ))}
      <path d={`M${width * 0.62} ${height} Q${width * 0.7} ${height * 0.62} ${width + 20} ${height * 0.58}`} fill="none" stroke="#e8c33a" strokeWidth={12 * s} strokeOpacity={0.8} />
      {/* The jet's shadow sweeps over the runway. */}
      <g transform={`translate(${shadowX} ${height * 0.38}) rotate(180) scale(${6.5 * s})`}>
        <JetShadow opacity={0.38} />
      </g>
      <rect width={width} height={height} fill="#0e1117" fillOpacity={0.25} />
      <g transform={`translate(${width / 2} ${height * 0.47}) scale(${s})`}>
        <g opacity={kicker}>
          <Title x={0} y={-170} size={40} fill={AMBER} spacing={0.5}>
            PORT CALLOWAY
          </Title>
        </g>
        <g opacity={titleIn} transform={`scale(${0.9 + 0.1 * titleIn})`}>
          <Title x={8} y={8} size={230} fill="#000" skew={-8}>
            WHEELS UP
          </Title>
          <Title x={0} y={0} size={230} skew={-8}>
            WHEELS UP
          </Title>
        </g>
        {/* The muscle car's stripes as an underline. */}
        <g transform={`translate(0 150) scale(${stripe} 1)`}>
          <rect x={-640} y={-18} width={1280} height={36} fill={ORANGE} />
          <rect x={-640} y={-8} width={1280} height={6} fill="#1d1d22" />
          <rect x={-640} y={4} width={1280} height={6} fill="#1d1d22" />
        </g>
      </g>
    </g>
  );
};

/* ------------------------------------------------------------ End card */

/** The run, sampled for the end card's trace: the car's route, then the jet's. */
const CAR_TRACE = Array.from({length: 61}, (_, k) => pose(CAR, T.titleEnd + ((T.carStop - T.titleEnd) * k) / 60));
const JET_TRACE = Array.from({length: 81}, (_, k) => jetPose(T.inJet + ((T.endWipe - T.inJet) * k) / 80));
const HARBOUR = {x: -2210, y: BEACH_Y + 230};

const trace = (pts: {x: number; y: number}[], u: number) => {
  const n = Math.max(1, Math.round(u * (pts.length - 1)));
  return pts
    .slice(0, n + 1)
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(0)} ${p.y.toFixed(0)}`)
    .join(' ');
};

/** A label on the end-card map, sized in screen pixels. */
const MapLabel: FC<{x: number; y: number; k: number; children: string}> = ({x, y, k, children}) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    <Title x={2} y={2} size={26} fill="#000" spacing={0.25}>
      {children}
    </Title>
    <Title x={0} y={0} size={26} spacing={0.25}>
      {children}
    </Title>
  </g>
);

const EndCard: FC<{frame: number; width: number; height: number}> = ({frame, width, height}) => {
  const s = height / 1080;
  const age = frame - T.endWipe;
  const carU = interpolate(age, [16, 50], [0, 1]);
  const jetU = interpolate(age, [44, 92], [0, 1]);
  const next = frame - T.nextLights;
  // The map panel, and the part of the world it shows.
  const panel = {x: 72, y: 200, w: 1776, h: 808};
  const world = {x0: -4600, x1: 8400, y0: -3400};
  const scale = panel.w / (world.x1 - world.x0);
  const k = 1 / scale;
  const pulse = next >= 0 ? (next % 40) / 40 : 0;
  const head = JET_TRACE[Math.max(0, Math.round(jetU * (JET_TRACE.length - 1)))];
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
          <g transform={`translate(${panel.x} ${panel.y}) scale(${scale}) translate(${-world.x0} ${-world.y0})`}>
            <MapDrawing stroke={k / 1.6} />
            {/* Map grid. */}
            {Array.from({length: 14}, (_, i) => (
              <line key={`gx${i}`} x1={world.x0 + i * 1000} y1={world.y0} x2={world.x0 + i * 1000} y2={world.y0 + 8000} stroke="#ffffff" strokeOpacity={0.06} strokeWidth={k * 2} />
            ))}
            {Array.from({length: 8}, (_, i) => (
              <line key={`gy${i}`} x1={world.x0} y1={world.y0 + i * 1000} x2={world.x1} y2={world.y0 + i * 1000} stroke="#ffffff" strokeOpacity={0.06} strokeWidth={k * 2} />
            ))}
            <path d={trace(CAR_TRACE, carU)} fill="none" stroke={ORANGE} strokeWidth={k * 7} strokeLinejoin="round" strokeLinecap="round" />
            {jetU > 0 && <path d={trace(JET_TRACE, jetU)} fill="none" stroke="#ffffff" strokeWidth={k * 5} strokeDasharray={`${k * 16} ${k * 12}`} strokeLinecap="round" />}
            {carU > 0 && (
              <g transform={`translate(${CAR_TRACE[0].x} ${CAR_TRACE[0].y}) scale(${k * 0.9})`}>
                <MuscleCar />
              </g>
            )}
            {jetU > 0 && jetU < 1 && (
              <g transform={`translate(${head.x} ${head.y}) rotate(${(head.heading * 180) / Math.PI}) scale(${k * 0.45})`}>
                <path d="M60 0 L-10 -40 L-30 -40 L-20 -8 L-60 -6 L-60 6 L-20 8 L-30 40 L-10 40 Z" fill="#ffffff" />
              </g>
            )}
            <MapLabel x={(CITY.x0 + CITY.x1) / 2} y={CITY.y0 - 220} k={k}>
              PORT CALLOWAY
            </MapLabel>
            <MapLabel x={(FENCE.x0 + FENCE.x1) / 2} y={FENCE.y1 + 260} k={k}>
              HALBERD FIELD
            </MapLabel>
            {next >= 0 && (
              <g transform={`translate(${HARBOUR.x} ${HARBOUR.y}) scale(${k})`}>
                <circle r={26 + pulse * 70} fill="none" stroke={AMBER} strokeWidth={5} strokeOpacity={1 - pulse} />
                <circle r={24} fill={AMBER} stroke="#10151d" strokeWidth={5} />
                {/* A little boat. */}
                <path d="M-14 1 L14 1 L9 10 L-9 10 Z" fill="#10151d" />
                <rect x={-5} y={-10} width={10} height={9} fill="#10151d" />
                <g opacity={interpolate(next, [0, 12], [0, 1])}>
                  <Title x={44} y={0} size={30} anchor="start" spacing={0.1}>
                    THE HARBOUR
                  </Title>
                </g>
              </g>
            )}
          </g>
        </g>
        <rect x={panel.x} y={panel.y} width={panel.w} height={panel.h} rx={24} fill="none" stroke="#2b3340" strokeWidth={6} />
        <Title x={72} y={92} size={64} anchor="start" skew={-8}>
          WHEELS UP
        </Title>
        <Title x={74} y={150} size={30} anchor="start" fill={AMBER} spacing={0.12}>
          ANYTHING WITH AN ENGINE.
        </Title>
        {next >= 0 && (
          <g opacity={interpolate(next, [0, 12], [0, 1])}>
            <Title x={1848} y={92} size={30} anchor="end" fill={AMBER} spacing={0.3}>
              NEXT
            </Title>
            <Title x={1848} y={146} size={60} anchor="end">
              THE HARBOUR
            </Title>
          </g>
        )}
      </g>
    </g>
  );
};

/* ------------------------------------------------------------ All */

/** Cards over the game, and the wipes into and out of it. */
export const Cards: FC<{frame: number; width: number; height: number}> = ({frame, width, height}) => {
  const wipeIn = interpolate(frame, [T.titleEnd - 12, T.titleEnd + 12], [0, 1]);
  const wipeOut = interpolate(frame, [T.endWipe - 12, T.endWipe + 12], [0, 1]);
  const out: ReactElement[] = [];
  if (frame < T.titleEnd + 12) {
    out.push(
      <g key="title">
        <clipPath id="titleClip">
          <polygon points={coverPoints(wipeIn, width, height, 1)} />
        </clipPath>
        <g clipPath={wipeIn > 0 ? 'url(#titleClip)' : undefined}>
          <TitleCard frame={frame} width={width} height={height} />
        </g>
        {wipeIn > 0 && wipeIn < 1 && <Wipe u={wipeIn} width={width} height={height} />}
      </g>,
    );
  }
  if (frame >= T.endWipe - 12) {
    out.push(
      <g key="end">
        <clipPath id="endClip">
          <polygon points={coverPoints(wipeOut, width, height, -1)} />
        </clipPath>
        <g clipPath={wipeOut < 1 ? 'url(#endClip)' : undefined}>
          <EndCard frame={frame} width={width} height={height} />
        </g>
        {wipeOut > 0 && wipeOut < 1 && <Wipe u={wipeOut} width={width} height={height} />}
      </g>,
    );
  }
  return <>{out}</>;
};
