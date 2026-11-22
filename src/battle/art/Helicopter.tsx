import type {FC} from 'react';
import {
  CHIN_GUN,
  GUN_BURSTS,
  ROCKETS,
  ROCKET_POD,
  heliPos,
  heliTilt,
  rotorAngle,
  rotorSpeed,
} from '../world';
import {TEAM_BLUE} from './Units';

// An attack helicopter facing right. Origin is near the centre of mass; the
// rotor hub is at (12, -60). Wheels touch the ground at y = +40.
const BODY =
  'M 152 8 C 150 -6 140 -14 124 -18 L 96 -24 L 42 -30 L 10 -34 C -10 -36 -30 -34 -44 -28 L -190 -14 L -200 -14 L -214 -56 L -228 -56 L -222 -8 L -200 4 L -60 10 C -40 22 20 30 72 28 C 112 26 142 20 152 8 Z';
const BELLY = 'M -60 10 C -40 22 20 30 72 28 C 112 26 142 20 152 8 C 130 18 60 20 -40 8 Z';
const BOOM_TOP = 'M -44 -28 L -190 -14 L -200 -14 L -214 -56 L -228 -56';
const NOSE_TOP = 'M 152 8 C 150 -6 140 -14 124 -18 L 96 -24 L 42 -30 L 10 -34';
const GUNNER_CANOPY = '124,-17 112,-34 90,-36 86,-23';
const PILOT_CANOPY = '84,-26 78,-46 52,-48 44,-31';
const ENGINE = 'M -30 -33 C -24 -54 36 -56 48 -34 Z';

export const HeliDefs: FC = () => (
  <>
    <linearGradient id="heliBody" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#7f8d58" />
      <stop offset="0.6" stopColor="#4c5734" />
      <stop offset="1" stopColor="#323a22" />
    </linearGradient>
    <linearGradient id="heliGlass" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#ffd9a0" />
      <stop offset="0.35" stopColor="#6c94a8" />
      <stop offset="1" stopColor="#1b2c38" />
    </linearGradient>
    <linearGradient id="heliPod" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#5a6340" />
      <stop offset="1" stopColor="#262b19" />
    </linearGradient>
    <radialGradient id="rotorDisc" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stopColor="#000" stopOpacity="0.05" />
      <stop offset="0.85" stopColor="#000" stopOpacity="0.22" />
      <stop offset="1" stopColor="#000" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="exhaustGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stopColor="#ffb860" stopOpacity="0.8" />
      <stop offset="1" stopColor="#ff7a30" stopOpacity="0" />
    </radialGradient>
  </>
);

const ROTOR_R = 212;

export const Helicopter: FC<{t: number}> = ({t}) => {
  const {x, y} = heliPos(t);
  const tilt = heliTilt(t);
  const theta = rotorAngle(t);
  const spin = rotorSpeed(t);
  const lastRocket = Math.max(-Infinity, ...ROCKETS.filter((r) => r.fire <= t).map((r) => r.fire));
  const podFlash = t - lastRocket < 3;
  const gunFlash = GUN_BURSTS.some((b) => t >= b.start && t < b.end) && Math.floor(t) % 2 === 0;
  const navOn = Math.floor(t / 8) % 3 === 0;
  const blades = spin < 0.7;

  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt})`}>
      {/* Tail rotor (far side first) */}
      <g transform="translate(-220 -30)">
        <circle r={28} fill="#000" opacity={0.12 * spin} />
        <g transform={`rotate(${(theta * 160) % 360})`}>
          <line x1={-28} x2={28} stroke="#161616" strokeWidth={4} opacity={blades ? 1 : 0.5} />
          <line y1={-28} y2={28} stroke="#161616" strokeWidth={4} opacity={blades ? 1 : 0.5} />
        </g>
      </g>

      {/* Landing gear */}
      <g stroke="#23271b" strokeWidth={4} strokeLinecap="round">
        <line x1={60} y1={24} x2={62} y2={34} />
        <line x1={-10} y1={14} x2={-8} y2={34} />
        <line x1={-180} y1={4} x2={-182} y2={30} />
      </g>
      <circle cx={62} cy={34} r={7} fill="#1a1c14" />
      <circle cx={-8} cy={34} r={7} fill="#1a1c14" />
      <circle cx={-182} cy={33} r={5} fill="#1a1c14" />

      {/* Fuselage */}
      <path d={BODY} fill="url(#heliBody)" />
      <path d={BELLY} fill="#2b3220" opacity={0.7} />
      <polygon points="-196,-4 -166,-4 -164,2 -196,4" fill="#3a4229" />
      <path d={ENGINE} fill="url(#heliBody)" />
      <ellipse cx={42} cy={-40} rx={5} ry={6} fill="#1b1f14" />
      <rect x={-40} y={-46} width={14} height={9} rx={3} fill="#2a2f1e" />
      {spin > 0 && <circle cx={-42} cy={-42} r={22} fill="url(#exhaustGlow)" opacity={0.4 * spin} />}
      <path d={NOSE_TOP} fill="none" stroke="#ffb370" strokeWidth={2.5} opacity={0.8} />
      <path d={BOOM_TOP} fill="none" stroke="#ffb370" strokeWidth={2} opacity={0.55} />
      <path d="M -30 -33 C -24 -54 36 -56 48 -34" fill="none" stroke="#ffb370" strokeWidth={2} opacity={0.6} />
      <polygon points={GUNNER_CANOPY} fill="url(#heliGlass)" stroke="#1d2216" strokeWidth={2} />
      <polygon points={PILOT_CANOPY} fill="url(#heliGlass)" stroke="#1d2216" strokeWidth={2} />
      <line x1={66} y1={-47} x2={64} y2={-29} stroke="#1d2216" strokeWidth={2} />
      {/* Panel lines */}
      <g stroke="#2b3220" strokeWidth={1.2} strokeOpacity={0.6}>
        <line x1={20} y1={-30} x2={24} y2={20} />
        <line x1={-40} y1={-26} x2={-36} y2={12} />
        <line x1={-120} y1={-20} x2={-118} y2={6} />
      </g>
      <rect x={-150} y={-15} width={34} height={6} fill={TEAM_BLUE} />
      <polygon points="-90,-14 -78,-14 -74,-8 -78,-2 -90,-2 -86,-8" fill={TEAM_BLUE} />
      <circle cx={-222} cy={-56} r={3.5} fill={navOn ? '#ff4a3d' : '#5a1b17'} />
      {navOn && <circle cx={-222} cy={-56} r={12} fill="url(#fireGlow)" />}
      <circle cx={146} cy={10} r={6} fill="#14181c" />
      <circle cx={144} cy={8} r={2} fill="#7fb8d8" />

      {/* Stub wing, rocket pod, missiles */}
      <polygon points="-12,6 62,8 58,16 -8,15" fill="#3a4229" />
      <rect x={-6} y={32} width={50} height={5} rx={2.5} fill="#5a5f52" />
      <polygon points="44,32 52,34.5 44,37" fill="#b13a33" />
      <line x1={10} y1={16} x2={10} y2={32} stroke="#262b19" strokeWidth={3} />
      <rect x={6} y={14} width={52} height={17} rx={8} fill="url(#heliPod)" />
      <ellipse cx={58} cy={22.5} rx={3} ry={8} fill="#1a1d12" />
      {[-4, 0, 4].map((dy) => (
        <circle key={dy} cx={58.5} cy={22.5 + dy} r={1.4} fill="#4a4f3a" />
      ))}

      {/* Chin gun */}
      <circle cx={124} cy={24} r={9} fill="#2a2f1e" />
      <line x1={124} y1={26} x2={CHIN_GUN.x} y2={CHIN_GUN.y} stroke="#15170f" strokeWidth={4} strokeLinecap="round" />

      {podFlash && (
        <g transform={`translate(${ROCKET_POD.x + 2} ${ROCKET_POD.y})`}>
          <circle r={26} fill="url(#blastGlow)" />
          <circle r={8} fill="#fff4c2" />
        </g>
      )}
      {gunFlash && (
        <g transform={`translate(${CHIN_GUN.x + 4} ${CHIN_GUN.y})`}>
          <circle r={18} fill="url(#blastGlow)" />
          <polygon points="0,-5 18,0 0,5" fill="#fff4c2" />
        </g>
      )}

      {/* Main rotor */}
      <rect x={8} y={-60} width={8} height={14} fill="#23271b" />
      {spin > 0.3 && <ellipse cx={12} cy={-61} rx={ROTOR_R} ry={9} fill="url(#rotorDisc)" opacity={Math.min(1, (spin - 0.3) * 2)} />}
      {[0, 1, 2, 3].map((b) => {
        const a = theta + (b * Math.PI) / 2;
        const c = Math.cos(a);
        const s = Math.sin(a);
        // Project the blade onto the side view; it is foreshortened as it turns.
        return (
          <line
            key={b}
            x1={12}
            y1={-61}
            x2={12 + ROTOR_R * c}
            y2={-61 - 4 * s}
            stroke="#141414"
            strokeWidth={blades ? 5 : 3}
            strokeLinecap="round"
            opacity={blades ? 0.95 : 0.35}
          />
        );
      })}
      <circle cx={12} cy={-62} r={7} fill="#23271b" />
      <circle cx={12} cy={-64} r={3} fill="#4a5038" />
    </g>
  );
};
