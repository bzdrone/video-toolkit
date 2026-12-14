// The soundtrack: a 120 BPM chase score in E minor that lifts to G major once
// the jet is airborne, mixed with effects driven by the same script as the
// picture: the car's engine (pitch from its speed and gear), police and MP
// sirens, the base klaxon, the gate crash, tyre screech from the skid marks,
// the canopy, the jet spooling up, the afterburner, the in-game explosion and
// the wind at height. Sounds are quieter the further they are from the camera.

import {SAMPLE_RATE, TAU, crackle, env, master, mixInto, pulse, samples, saw, shape, sine, svf, whiteNoise, type Buf} from '../audio/dsp';
import {bass, brass, crash, hat, kick, pad, riser, snare, tom} from '../audio/instruments';
import {explosion} from '../audio/sfx';
import {SKIDS} from './skids';
import {camera} from './camera';
import {BAR, BEAT, BLAST, BLASTS, CAR, DURATION_FRAMES, FPS, JEEPS, POLICE, T, altitude, jetPose, pose, type Mover} from './timeline';
import {FENCE} from './world';

const SR = SAMPLE_RATE;
const sec = (f: number) => f / FPS;
const B = BEAT / FPS; // 0.5 s
const BAR_S = BAR / FPS; // 2 s
const LEN = sec(DURATION_FRAMES);

/** How loud a sound at a world point is from the camera: 1 close by, falling off with distance. */
const near = (f: number, x: number, y: number) => {
  const c = camera(f);
  const d = Math.hypot(x - c.x, y - c.y);
  return 1 / Math.sqrt(1 + (d / 650) ** 2);
};

/** A per-frame value as a curve in seconds from `t0`, linearly interpolated between frames. */
const curve = (t0: number, fn: (f: number) => number) => {
  const cache = new Map<number, number>();
  const at = (f: number) => {
    let v = cache.get(f);
    if (v === undefined) {
      v = fn(f);
      cache.set(f, v);
    }
    return v;
  };
  return (t: number) => {
    const f = (t + t0) * FPS;
    const i = Math.floor(f);
    const s = f - i;
    return at(i) * (1 - s) + at(i + 1) * s;
  };
};

/* ------------------------------------------------------------------ Score */

const E = 40; // E2
// Chase: Em, Em, C, D. Gate to runway: Em, C, Am, B. Flight: G, D, Em, C. End: C, D, G.
const CHASE = [E, E, E - 4, E - 2];
const TENSE = [E, E - 4, E - 7, E - 5];
const FLY = [E + 3, E - 2, E, E - 4];
const triad = (root: number, minor: boolean) => [root + 24, root + 24 + (minor ? 3 : 4), root + 31];

export function title(mix: Buf): void {
  // Title: a brass call and a snare roll into the chase.
  brass(mix, 0.02, B * 1.6, [52, 59, 64], 0.55);
  brass(mix, B * 2, B * 0.6, [55, 62, 67], 0.45);
  brass(mix, B * 3, B * 4, [52, 59, 64, 71], 0.5);
  pad(mix, 0, BAR_S * 2, [40, 47, 52], 0.4);
  for (let i = 0; i < 8; i++) snare(mix, BAR_S + B * 2 + i * (B / 4), 0.1 + i * 0.04);
  riser(mix, BAR_S, BAR_S, 0.3);
}

export type Section = 'chase' | 'base' | 'flight';

export function scoreBar(mix: Buf, t0: number, section: Section, index: number, fill: boolean): void {
  const flying = section === 'flight';
  const tense = section === 'base';
  const root = (flying ? FLY : tense ? TENSE : CHASE)[index % 4];
  const minor = flying ? root === E : root !== E - 5;
  // Drums.
  if (flying) {
    // Half time, wide open.
    kick(mix, t0, 0.9);
    kick(mix, t0 + B * 2.5, 0.6);
    snare(mix, t0 + B * 2, 0.75);
    for (let i = 0; i < 4; i++) hat(mix, t0 + i * B + B / 2, 0.35);
  } else {
    kick(mix, t0, 0.9);
    kick(mix, t0 + B * 1.5, 0.6);
    kick(mix, t0 + B * 2, 0.8);
    snare(mix, t0 + B, 0.7);
    snare(mix, t0 + B * 3, 0.7);
    const subdiv = tense ? 4 : 2;
    for (let i = 0; i < 4 * subdiv; i++) hat(mix, t0 + (i * B) / subdiv, i % subdiv === 0 ? 0.4 : 0.22);
  }
  // Bass: a driving eighth-note riff, or long notes in flight.
  if (flying) {
    bass(mix, t0, B * 2.8, root, 0.5);
    bass(mix, t0 + B * 3, B * 0.9, root + 7, 0.35);
  } else {
    const riff = [0, 0, 3, 0, 5, 0, 7, 5];
    riff.forEach((n, i) => bass(mix, t0 + (i * B) / 2, B * 0.42, root + (minor ? n : n === 3 ? 4 : n), i % 2 === 0 ? 0.55 : 0.4));
  }
  // Chords.
  if (flying) pad(mix, t0, BAR_S, triad(root, minor), 0.55);
  else if (tense) pad(mix, t0, BAR_S, triad(root, minor), 0.3);
  // Brass stabs in the chase: on the one, and the "and" of two.
  if (!flying && (index % 2 === 0 || tense)) {
    brass(mix, t0, B * 0.35, triad(root, minor), 0.3);
    brass(mix, t0 + B * 1.5, B * 0.3, triad(root, minor), 0.24);
  }
  // Fills.
  if (fill) {
    for (let i = 0; i < 8; i++) snare(mix, t0 + B * 2 + i * (B / 4), 0.15 + i * 0.05);
    tom(mix, t0 + B * 3, 110, 0.5);
    tom(mix, t0 + B * 3.5, 82, 0.5);
  }
}

export function flightMelody(mix: Buf, fly0: number): void {
  // Flight melody over G, D, Em, C: rising and soaring.
  const melody: [number, number, number][] = [
    // [bar offset in beats, beats, midi]
    [0, 1.5, 71], [1.5, 0.5, 74], [2, 2, 79],
    [4, 1.5, 78], [5.5, 0.5, 76], [6, 2, 74],
    [8, 1.5, 76], [9.5, 0.5, 79], [10, 2, 83],
    [12, 4, 86],
  ];
  for (const [at, len, m] of melody) brass(mix, fly0 + at * B, len * B * 0.95, [m, m - 12], 0.4);
}

export function ending(mix: Buf, end0: number): void {
  // End card: C, D, G, ringing out.
  pad(mix, end0, BAR_S, [48, 55, 64], 0.6);
  bass(mix, end0, BAR_S * 0.9, 36, 0.5);
  pad(mix, end0 + BAR_S, BAR_S, [50, 57, 66], 0.6);
  bass(mix, end0 + BAR_S, BAR_S * 0.9, 38, 0.5);
  brass(mix, end0 + BAR_S * 2, BAR_S * 1.8, [55, 62, 67, 71], 0.55);
  pad(mix, end0 + BAR_S * 2, BAR_S * 1.8, [43, 55, 62, 67], 0.6);
  bass(mix, end0 + BAR_S * 2, BAR_S * 1.8, 31, 0.5);
  kick(mix, end0 + BAR_S * 2, 0.9);
  crash(mix, end0 + BAR_S * 2, 0.7);
}

export function score(mix: Buf): void {
  title(mix);
  const gate = T.gate / BAR;
  const flight = T.flight / BAR;
  for (let b = 2; b < T.endWipe / BAR; b++) {
    const fill = b === gate - 1 || b === T.burner / BAR - 1;
    if (b >= flight) scoreBar(mix, b * BAR_S, 'flight', b - flight, fill);
    else if (b >= gate) scoreBar(mix, b * BAR_S, 'base', b - gate, fill);
    else scoreBar(mix, b * BAR_S, 'chase', b - 2, fill);
  }
  // Hits on the big moments.
  crash(mix, sec(T.gate), 0.7);
  brass(mix, sec(T.gate), B * 1.2, [52, 59, 64, 67], 0.6);
  crash(mix, sec(T.burner), 0.8);
  brass(mix, sec(T.burner), B * 2, [52, 59, 64, 71], 0.6);
  riser(mix, sec(T.burner - BAR), BAR_S, 0.35);
  riser(mix, sec(T.flight - BAR), BAR_S, 0.3);
  crash(mix, sec(T.flight), 0.8);

  flightMelody(mix, sec(T.flight));
  ending(mix, sec(T.endWipe));
}

/* ------------------------------------------------------------- Vehicles */

export function carMotor(dur: number, rpm: (t: number) => number): Buf {
  const freq = (t: number) => 38 + 46 * rpm(t);
  const a = saw(dur, freq);
  const b = pulse(dur, (t) => freq(t) * 0.5, 0.3);
  for (let i = 0; i < a.length; i++) a[i] = a[i] * 0.6 + b[i] * 0.6;
  return svf(a, (t) => 500 + 1300 * rpm(t), 1.1, 'low');
}

/** The car's engine: a growl whose pitch climbs through each gear and drops at the change. */
function engine(mix: Buf): void {
  const f0 = 40;
  const f1 = T.outOfCar;
  const t0 = sec(f0);
  const dur = sec(f1 - f0) + 0.3;
  const gears = [0, 3.2, 6.3, 9.2, 12.2, 99];
  const rpm = curve(t0, (f) => {
    const v = pose(CAR, f).speed;
    let g = 0;
    while (v > gears[g + 1]) g++;
    const frac = (v - gears[g]) / (gears[g + 1] - gears[g]);
    return Math.min(1, frac);
  });
  const growl = carMotor(dur, rpm);
  const amp = curve(t0, (f) => (f < T.titleEnd ? 0.5 : 1) * Math.min(1, (f - f0) / 20) * (f >= T.carStop ? 0.55 : 1) * near(f, pose(CAR, f).x, pose(CAR, f).y));
  mixInto(mix, shape(growl, (t) => amp(t) * Math.min(1, (dur - t) / 0.2)), t0, 0.32);
}

export function policeTone(dur: number): Buf {
  const s = sine(dur, (t) => 1050 + 380 * Math.sin((TAU * t) / 2.4));
  const h = sine(dur, (t) => 2 * (1050 + 380 * Math.sin((TAU * t) / 2.4)));
  for (let i = 0; i < s.length; i++) s[i] = s[i] * 0.8 + h[i] * 0.25;
  return s;
}

/** A US-style wail: up and down between two pitches. */
function wail(mix: Buf, m: Mover, from: number, to: number, gain: number): void {
  const t0 = sec(from);
  const dur = sec(to - from);
  const s = policeTone(dur);
  const amp = curve(t0, (f) => {
    const p = pose(m, f);
    return near(f, p.x, p.y) * Math.min(1, (f - from) / 10) * Math.min(1, (to - f) / 15);
  });
  mixInto(mix, shape(s, amp), t0, gain);
}

export function mpTone(dur: number, phase = 0): Buf {
  const tone = pulse(dur, (t) => (Math.floor(t / 0.36 + phase) % 2 === 0 ? 880 : 690), 0.5);
  return svf(tone, 2400, 0.7, 'low');
}

/** A hi-lo two-tone, for the military police. */
function hiLo(mix: Buf, m: Mover, from: number, to: number, phase: number, gain: number): void {
  const t0 = sec(from);
  const dur = sec(to - from);
  const f = mpTone(dur, phase);
  const amp = curve(t0, (fr) => {
    const p = pose(m, fr);
    return near(fr, p.x, p.y) * Math.min(1, (fr - from) / 10) * Math.min(1, (to - fr) / 30);
  });
  mixInto(mix, shape(f, amp), t0, gain);
}

export const alarmPulse = (t: number) => t % 1 < 0.85 ? 1 : 0.15;

export function alarmTone(dur: number): Buf {
  const tone = pulse(dur, (t) => 300 + 520 * (t % 1), 0.5);
  return svf(tone, 1800, 0.8, 'low');
}

/** The base alarm: a rising whoop, over and over, heard from the middle of the base. */
function klaxon(mix: Buf): void {
  const from = T.alarm;
  const to = T.liftoff + 150;
  const t0 = sec(from);
  const dur = sec(to - from);
  const cx = (FENCE.x0 + FENCE.x1) / 2;
  const cy = -900;
  const amp = curve(t0, (fr) => {
    const c = camera(fr);
    const inside = c.x > FENCE.x0 - 400 && c.x < FENCE.x1 + 400 && c.y > FENCE.y0 - 400 && c.y < FENCE.y1 + 400;
    const level = inside ? 1 : near(fr, cx, cy) * 1.6;
    return Math.min(1, level) * Math.min(1, (to - fr) / 60);
  });
  mixInto(mix, shape(alarmTone(dur), (t) => amp(t) * alarmPulse(t)), t0, 0.16);
}

/** The car smashing the barrier: a thump, splintering and a metallic ring. */
export function gateCrash(): Buf {
  const n = samples(1.6);
  const thump = sine(1.6, (t) => 60 + 90 * Math.exp(-t / 0.03), (t) => env(t, 0.001, 0.12));
  const snap = svf(whiteNoise(n, 601), (t) => 600 + 6000 * Math.exp(-t / 0.05), 0.7, 'low');
  const ring = [523, 1187, 1712, 2410].map((hz, k) => sine(1.6, hz, (t) => env(t, 0.001, 0.25 + k * 0.05) * 0.3));
  const bits = svf(crackle(n, 602, 0.05, 0.9, 30, 0.4), 2500, 0.8, 'high');
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    thump[i] += snap[i] * env(t, 0.001, 0.09) * 1.4 + ring[0][i] + ring[1][i] + ring[2][i] + ring[3][i] + bits[i] * 0.8;
  }
  return thump;
}

export function tyres(dur: number): Buf {
  const n = samples(dur);
  const squeal = svf(whiteNoise(n, 777), (t) => 2100 + 500 * Math.sin(TAU * 7 * t), 7, 'band');
  const tone = sine(dur, (t) => 1650 + 120 * Math.sin(TAU * 5.3 * t));
  for (let i = 0; i < n; i++) squeal[i] = squeal[i] * 2.2 + tone[i] * 0.25;
  return squeal;
}

/** Tyre screech wherever the skid marks are being laid. */
function screech(mix: Buf): void {
  const level = new Map<number, number>();
  for (const s of SKIDS) {
    const v = near(s.f, s.bx, s.by);
    level.set(s.f, Math.max(level.get(s.f) ?? 0, v));
  }
  const t0 = sec(100);
  const dur = sec(1100 - 100);
  const squeal = tyres(dur);
  const amp = curve(t0, (f) => {
    let v = 0;
    for (let k = -2; k <= 2; k++) v = Math.max(v, (level.get(f + k) ?? 0) * (1 - Math.abs(k) * 0.25));
    return v;
  });
  mixInto(mix, shape(squeal, amp), t0, 0.22);
}

export function door(): Buf {
  return shape(svf(whiteNoise(samples(0.2), 41), 900, 0.8, 'low'), (t) => env(t, 0.001, 0.04));
}

export function footstep(seed: number): Buf {
  return shape(svf(whiteNoise(samples(0.08), seed), 700, 0.8, 'low'), (t) => env(t, 0.001, 0.02));
}

export function canopy(mix: Buf, at: number): void {
  const motorDur = sec(T.canopyShut - T.inJet);
  const motor = sine(motorDur, (t) => 380 + 140 * (t / motorDur), (t) => 0.25 * Math.min(1, t / 0.05));
  mixInto(mix, motor, at, 0.4);
  const clunk = sine(0.4, (t) => 90 + 60 * Math.exp(-t / 0.02), (t) => env(t, 0.001, 0.08));
  mixInto(mix, clunk, at + motorDur, 0.7);
}

function cockpit(mix: Buf): void {
  mixInto(mix, door(), sec(T.outOfCar), 0.6);
  for (let f = T.outOfCar + 4; f < T.inJet; f += 4) mixInto(mix, footstep(f), sec(f), 0.35);
  canopy(mix, sec(T.inJet));
}

export function ignition(): Buf {
  return sine(1.2, (t) => 40 + 50 * Math.exp(-t / 0.08), (t) => env(t, 0.004, 0.4));
}

export function jetSound(
  dur: number, spool: (t: number) => number, burn: (t: number) => number,
  alt: (t: number) => number, fade: (t: number) => number, crackleAt: number,
): Buf {
  const n = samples(dur);
  const whine = sine(dur, (t) => 700 + 1700 * spool(t) + 300 * burn(t));
  const whine2 = sine(dur, (t) => 1.5 * (700 + 1700 * spool(t)));
  const rumble = svf(whiteNoise(n, 900), (t) => 220 + 500 * burn(t), 0.7, 'low');
  const roar = svf(whiteNoise(n, 901), (t) => 400 + 1400 * burn(t) * (1 - alt(t) * 0.6), 0.6, 'low');
  const crk = svf(crackle(n, 902, crackleAt, dur, 900, 40), 1200, 0.7, 'high');
  const wind = svf(whiteNoise(n, 903), (t) => 500 + 600 * Math.sin(TAU * 0.13 * t) ** 2, 1.4, 'band');
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const a = alt(t);
    const b = burn(t);
    whine[i] =
      (whine[i] * 0.12 + whine2[i] * 0.05) * spool(t) * (1 - a * 0.7) +
      rumble[i] * (0.5 + b) * spool(t) * (1 - a * 0.5) +
      roar[i] * b * 2.6 * (1 - a * 0.45) +
      crk[i] * b * (1 - a) * 0.8 +
      wind[i] * a * 1.6;
    whine[i] *= fade(t);
  }
  return whine;
}

/** The jet: turbine spooling up, taxi rumble, the afterburner's roar, and wind at height. */
function jet(mix: Buf): void {
  const from = T.inJet + 4;
  const t0 = sec(from);
  const dur = LEN - t0;
  const spool = curve(t0, (f) => Math.min(1, Math.max(0, (f - from) / 60)));
  const burn = curve(t0, (f) => jetPose(f).burner);
  const alt = curve(t0, (f) => altitude(f));
  const fade = curve(t0, (f) => Math.max(0, Math.min(1, (T.endWipe + 14 - f) / 24)));
  const whine = jetSound(dur, spool, burn, alt, fade, sec(T.burner) - t0);
  mixInto(mix, whine, t0, 0.5);
  // A boom as the burner lights.
  mixInto(mix, ignition(), sec(T.burner), 0.9);
}

function blasts(mix: Buf): void {
  for (const b of BLASTS) mixInto(mix, explosion(4.5, 2.2, b.f), sec(b.f), 0.8);
}

export function wipe(seed: number): Buf {
  const w = svf(whiteNoise(samples(0.8), seed), (t) => 300 + 3000 * Math.sin(Math.PI * Math.min(1, t / 0.8)), 1.2, 'band');
  return shape(w, (t) => Math.sin(Math.PI * Math.min(1, t / 0.8)) * 0.9);
}

export const routeTick = () => sine(0.05, 2200, (t) => env(t, 0.001, 0.01));

/** Whooshes on the wipes, ticks as the route traces, and a chime when the next place lights up. */
function cards(mix: Buf): void {
  for (const f of [T.titleEnd - 10, T.endWipe - 10]) mixInto(mix, wipe(f), sec(f), 0.5);
  for (let f = T.endWipe + 16; f < T.endWipe + 92; f += 6) mixInto(mix, routeTick(), sec(f), 0.12);
  chime(mix, sec(T.nextLights));
}

export function chime(mix: Buf, at: number): void {
  for (const [hz, g] of [[1046.5, 0.35], [1568, 0.25], [2093, 0.15]] as const) {
    mixInto(mix, sine(2.5, hz, (t) => env(t, 0.002, 0.7)), at, g);
  }
}

/* ------------------------------------------------------------------ Mix */

export function soundtrack(): Float32Array {
  const music = new Float32Array(samples(LEN + 0.5));
  score(music);
  const sfx = new Float32Array(music.length);
  engine(sfx);
  wail(sfx, POLICE, 60, T.gate + 60, 0.12);
  JEEPS.forEach((m, i) => hiLo(sfx, m, T.alarm + 6, i === 0 ? BLAST.hit : 1120, i * 0.7, 0.07));
  klaxon(sfx);
  mixInto(sfx, gateCrash(), sec(T.gate), 0.8);
  screech(sfx);
  cockpit(sfx);
  jet(sfx);
  blasts(sfx);
  cards(sfx);
  const mix = new Float32Array(music.length);
  for (let i = 0; i < mix.length; i++) mix[i] = music[i] * 0.55 + sfx[i];
  return master(mix.subarray(0, samples(LEN)), -16);
}
