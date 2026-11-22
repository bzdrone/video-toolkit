import type {FC} from 'react';
import {CHIN_GUN, GUN_BURSTS, ROCKETS, ROCKET_POD, heliPos, heliTilt} from '../world';
import {TEAM_BLUE} from './Units';

// The gunship faces right. Origin is roughly its centre of mass; the rotor hub
// sits above it at (10, -60).
const BODY =
  'M 118 4 C 112 -18 86 -30 54 -34 L 10 -38 C -18 -40 -44 -34 -58 -22 L -150 -14 L -160 -40 L -172 -40 L -166 -4 L -150 2 L -58 10 C -40 24 60 28 96 18 Z';
const BELLY = 'M -58 10 C -40 24 60 28 96 18 L 118 4 C 100 14 40 16 -50 4 Z';
const CANOPY = 'M 104 -6 C 98 -24 76 -32 52 -33 L 26 -34 L 30 -10 Z';
const ENGINE = 'M -26 -37 C -14 -54 30 -54 44 -36 Z';
const TOP_RIM = 'M 54 -34 L 10 -38 C -18 -40 -44 -34 -58 -22 L -150 -14';

export const Helicopter: FC<{t: number}> = ({t}) => {
  const {x, y} = heliPos(t);
  const tilt = heliTilt(t);
  const theta = t * 2.3;
  const lastRocket = Math.max(-Infinity, ...ROCKETS.filter((r) => r.fire <= t).map((r) => r.fire));
  const podFlash = t - lastRocket < 3;
  const gunFlash = GUN_BURSTS.some((b) => t >= b.start && t < b.end) && Math.floor(t) % 2 === 0;
  const navOn = Math.floor(t / 8) % 3 === 0;

  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt})`}>
      {/* Tail rotor */}
      <g transform="translate(-166 -20)">
        <circle r={24} fill="#000" opacity={0.15} />
        <g transform={`rotate(${(t * 97) % 360})`}>
          <line x1={-24} x2={24} stroke="#161616" strokeWidth={4} />
          <line y1={-24} y2={24} stroke="#161616" strokeWidth={4} />
        </g>
      </g>

      {/* Skids */}
      <g stroke="#23271b" strokeWidth={4} strokeLinecap="round" fill="none">
        <line x1={-30} y1={14} x2={-38} y2={36} />
        <line x1={52} y1={20} x2={46} y2={36} />
        <path d="M -64 36 L 78 36 Q 90 36 92 28" />
      </g>

      <path d={BODY} fill="#5a6643" />
      <path d={BELLY} fill="#3c4430" />
      <path d={ENGINE} fill="#4b5638" />
      <path d={TOP_RIM} stroke="#e0a070" strokeWidth={2.5} fill="none" opacity={0.6} />
      <path d={CANOPY} fill="url(#canopy)" stroke="#20261a" strokeWidth={2} />
      <line x1={58} y1={-32} x2={64} y2={-8} stroke="#20261a" strokeWidth={2} />
      <rect x={-124} y={-15} width={30} height={6} fill={TEAM_BLUE} />
      <circle cx={-166} cy={-42} r={3.5} fill={navOn ? '#ff4a3d' : '#5a1b17'} />

      {/* Stub wing, rocket pod, chin gun */}
      <rect x={-10} y={4} width={60} height={7} rx={3} fill="#3f4832" />
      <rect x={14} y={10} width={42} height={12} rx={6} fill="#2e3326" />
      <circle cx={102} cy={22} r={7} fill="#2e3326" />
      <line x1={102} y1={22} x2={CHIN_GUN.x} y2={CHIN_GUN.y} stroke="#1c1f17" strokeWidth={4} />

      {podFlash && (
        <g transform={`translate(${ROCKET_POD.x} ${ROCKET_POD.y})`}>
          <circle r={22} fill="url(#blastGlow)" />
          <circle r={7} fill="#fff4c2" />
        </g>
      )}
      {gunFlash && (
        <g transform={`translate(${CHIN_GUN.x + 4} ${CHIN_GUN.y})`}>
          <circle r={16} fill="url(#blastGlow)" />
          <polygon points="0,-5 16,0 0,5" fill="#fff4c2" />
        </g>
      )}

      {/* Main rotor */}
      <rect x={6} y={-60} width={8} height={12} fill="#23271b" />
      <ellipse cx={10} cy={-60} rx={196} ry={7} fill="#000" opacity={0.18} />
      {[0, 1].map((b) => {
        const c = Math.cos(theta + (b * Math.PI) / 2);
        const s = Math.sin(theta + (b * Math.PI) / 2);
        return (
          <line
            key={b}
            x1={10 - 196 * c}
            y1={-60 + 3 * s}
            x2={10 + 196 * c}
            y2={-60 - 3 * s}
            stroke="#141414"
            strokeWidth={5}
            strokeLinecap="round"
            opacity={0.85}
          />
        );
      })}
      <circle cx={10} cy={-61} r={6} fill="#23271b" />
    </g>
  );
};
