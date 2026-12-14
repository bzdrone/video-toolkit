// Top-down aircraft for sandbox games in the Town sweep look. First drawn for
// Wheels Up. Drawn facing +x around the centre, in world units (the jet is
// 120 long, three of the muscle car), and callers rotate, place and scale it.
// Altitude is the caller's business: draw JetShadow on the ground, offset by
// the height, and scale the jet itself up as it climbs.

import type {FC} from 'react';

export const JET_SIZE = {len: 120, span: 78};

export const JET_LOOK = {body: '#9aa6b2', dark: '#4e5862', light: '#c9d3dc', panel: '#7d8995', radome: '#5d666f', canopy: '#c8a24a'};

/** The jet's outline (fuselage, wings and tailplanes in one path), nose at +x. */
const OUTLINE =
  // Nose to the left wing root, the swept wing, back along the fuselage to the
  // left tailplane, the tail, and the same down the right side.
  'M60 0 C56 -3 48 -6 36 -7 L14 -10 L-12 -39 L-22 -39 L-16 -11 L-40 -10 L-52 -26 L-60 -26 L-56 -7 L-60 -5 ' +
  'L-60 5 L-56 7 L-60 26 L-52 26 L-40 10 L-16 11 L-22 39 L-12 39 L14 10 L36 7 C48 6 56 3 60 0 Z';

/** The jet's shadow, the same outline in black. Draw it on the ground layer. */
export const JetShadow: FC<{opacity?: number}> = ({opacity = 0.32}) => <path d={OUTLINE} fill="#000" fillOpacity={opacity} />;

/**
 * The afterburner behind the nozzle: a hot core inside an orange plume, in
 * the jet's frame (nose at +x). `burner` (0..1) sets its length and strength,
 * `frame` flickers it. The jet draws it under its body.
 */
export const Afterburner: FC<{frame: number; burner: number}> = ({frame, burner}) => {
  if (burner <= 0.01) return null;
  const flick = 0.85 + 0.15 * Math.sin(frame * 2.9) + 0.08 * Math.sin(frame * 7.3);
  const flame = burner * (34 + 10 * flick);
  return (
    <g>
      <path d={`M-60 -6 Q${-60 - flame * 0.6} -9 ${-60 - flame * 1.2} 0 Q${-60 - flame * 0.6} 9 -60 6 Z`} fill="#ff8a2a" fillOpacity={0.55 * burner} />
      <path d={`M-60 -4.5 Q${-60 - flame * 0.45} -6 ${-60 - flame * 0.85} 0 Q${-60 - flame * 0.45} 6 -60 4.5 Z`} fill="#ffd36a" fillOpacity={0.85 * burner} />
      <path d={`M-60 -2.5 Q${-60 - flame * 0.25} -3 ${-60 - flame * 0.5} 0 Q${-60 - flame * 0.25} 3 -60 2.5 Z`} fill="#fffbe8" fillOpacity={burner} />
      {[0, 1, 2].map((k) => (
        <ellipse key={k} cx={-64 - k * flame * 0.22} cy={0} rx={2.2} ry={3.2} fill="#ffffff" fillOpacity={0.45 * burner} />
      ))}
    </g>
  );
};

/**
 * A single-seat, twin-tailed jet fighter. `burner` (0..1) lights the
 * afterburner, `canopy` (0..1) opens the canopy, `bank` (-1..1) rolls it
 * (squashing the wings and shading the low side), `frame` flickers the flame
 * and blinks the nav lights.
 */
export const Jet: FC<{frame: number; burner?: number; canopy?: number; bank?: number; pilot?: boolean; look?: typeof JET_LOOK}> = ({
  frame,
  burner = 0,
  canopy = 0,
  bank = 0,
  pilot = true,
  look = JET_LOOK,
}) => {
  const roll = Math.cos(bank * 1.25);
  const lowSide = bank > 0 ? 1 : -1;
  const blink = Math.floor(frame / 12) % 3 === 0;
  return (
    <g>
      <Afterburner frame={frame} burner={burner} />
      <g transform={`scale(1 ${roll})`}>
        <path d={OUTLINE} fill={look.body} stroke={look.dark} strokeWidth={1.4} strokeLinejoin="round" />
        {/* The low wing in shade when banking. */}
        {Math.abs(bank) > 0.02 && (
          <path
            d={lowSide > 0 ? 'M14 10 L-12 39 L-22 39 L-16 11 L-40 10 L-52 26 L-60 26 L-56 7 L-60 5 L-60 0 L60 0 C56 3 48 6 36 7 Z' : 'M14 -10 L-12 -39 L-22 -39 L-16 -11 L-40 -10 L-52 -26 L-60 -26 L-56 -7 L-60 -5 L-60 0 L60 0 C56 -3 48 -6 36 -7 Z'}
            fill="#000"
            fillOpacity={0.22 * Math.min(1, Math.abs(bank) * 1.5)}
          />
        )}
        {/* Panels: wing leading edges, control surfaces, a darker spine. */}
        <path d="M14 -10 L-12 -39 L-15 -39 L9 -10 Z" fill={look.light} fillOpacity={0.7} />
        <path d="M14 10 L-12 39 L-15 39 L9 10 Z" fill={look.dark} fillOpacity={0.25} />
        <path d="M-16 -11 L-21 -35 L-19 -35 L-13 -11 Z" fill={look.panel} />
        <path d="M-16 11 L-21 35 L-19 35 L-13 11 Z" fill={look.panel} />
        <rect x={-54} y={-4} width={70} height={8} rx={3} fill={look.panel} fillOpacity={0.6} />
        {/* Intakes beside the cockpit. */}
        <path d="M22 -8 L10 -11 L10 -7 L22 -6 Z" fill="#2b3038" />
        <path d="M22 8 L10 11 L10 7 L22 6 Z" fill="#2b3038" />
        {/* Twin fins, seen edge-on from above. */}
        <path d="M-30 -9 L-52 -13 L-58 -13 L-50 -8 Z" fill={look.dark} />
        <path d="M-30 9 L-52 13 L-58 13 L-50 8 Z" fill={look.dark} />
        {/* Radome. */}
        <path d="M60 0 C57 -2.6 52 -4.6 46 -5.4 L46 5.4 C52 4.6 57 2.6 60 0 Z" fill={look.radome} />
        {/* Nozzle. */}
        <rect x={-62} y={-5} width={5} height={10} rx={1.5} fill="#3a3d42" stroke="#222" strokeWidth={0.8} />
        {/* Roundel-free markings: a tail band and a wing chevron. */}
        <path d="M-6 -24 L-2 -20 L-6 -16" fill="none" stroke="#d6dde4" strokeWidth={1.6} />
        <path d="M-6 24 L-2 20 L-6 16" fill="none" stroke="#d6dde4" strokeWidth={1.6} />
        {/* Cockpit: seat and pilot, under a canopy that slides back. */}
        <ellipse cx={30} cy={0} rx={11} ry={4.6} fill="#1f2429" />
        {pilot && (
          <g>
            <circle cx={30} cy={0} r={3.4} fill="#e6e3da" stroke="#333" strokeWidth={0.6} />
            <path d="M27 -2 L29 -3.2 L29 3.2 L27 2 Z" fill="#30343a" />
          </g>
        )}
        <g transform={`translate(${-canopy * 13} 0)`}>
          <ellipse cx={30} cy={0} rx={12} ry={5} fill={look.canopy} fillOpacity={canopy > 0 ? 0.55 : 0.82} stroke="#5d4a1c" strokeWidth={0.8} />
          <ellipse cx={33} cy={-1.8} rx={5} ry={1.5} fill="#fff6d8" fillOpacity={0.7} />
        </g>
        {/* Nav lights: red on the left wingtip, green on the right. */}
        <circle cx={-17} cy={-39} r={1.8} fill={blink ? '#ff4040' : '#992222'} />
        <circle cx={-17} cy={39} r={1.8} fill={blink ? '#40ff70' : '#22883a'} />
      </g>
    </g>
  );
};
