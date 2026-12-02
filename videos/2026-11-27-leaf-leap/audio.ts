// The soundtrack: a bouncy 120 BPM synth score in C major (C, G, Am, F) with
// brass stabs, and effects driven by the same script as the picture: jump
// chirps, ledge grabs, footsteps, chicken clucks, leaf blips, the soft landing
// in the pile and the score tally.

import {SAMPLE_RATE, env, master, mixInto, pulse, samples, shape, sine, svf, whiteNoise, type Buf} from '../../lib/audio/dsp';
import {bass, brass, crash, hat, kick, midiHz, pad, riser, snare, tom} from '../../lib/audio/instruments';
import {BAR, BEAT, DURATION_FRAMES, FPS, LEAF_FRAMES, T, kid} from './timeline';

const sec = (frame: number) => frame / FPS;
const B = BEAT / FPS; // 0.5 s
const BAR_S = BAR / FPS; // 2 s

/* ------------------------------------------------------------------ Score */

const CHORDS = [
  {root: 36, notes: [60, 64, 67]}, // C
  {root: 31, notes: [59, 62, 67]}, // G
  {root: 33, notes: [57, 60, 64]}, // Am
  {root: 29, notes: [57, 60, 65]}, // F
];

/** The lead tune over four bars: [beat, midi, length in beats]. */
const TUNE: [number, number, number][] = [
  [0, 72, 1], [1, 76, 0.5], [1.5, 79, 0.5], [2, 76, 1], [3, 74, 1],
  [4, 71, 1], [5, 74, 0.5], [5.5, 79, 0.5], [6, 74, 1], [7, 71, 1],
  [8, 72, 1], [9, 76, 0.5], [9.5, 81, 0.5], [10, 79, 1], [11, 76, 1],
  [12, 77, 1], [13, 76, 0.5], [13.5, 74, 0.5], [14, 72, 2],
];

function lead(mix: Buf, t0: number, dur: number, midi: number, gain: number): void {
  const len = dur + 0.12;
  const p = pulse(len, midiHz(midi), 0.25);
  const vib = sine(len, 5.5, (t) => Math.min(1, t / 0.25) * 0.15);
  for (let i = 0; i < p.length; i++) p[i] *= 1 + vib[i] * 0.3;
  const f = svf(p, 2600, 0.8, 'low');
  mixInto(mix, shape(f, (t) => Math.min(1, t / 0.008) * (t < dur ? 1 - 0.3 * Math.min(1, t / 0.3) : Math.max(0, 0.7 - ((t - dur) / 0.12) * 0.7))), t0, gain);
}

/** One bar of the groove. `drums` 0 = none, 1 = light, 2 = full. */
function grooveBar(mix: Buf, bar: number, drums: number, withLead: boolean, leadBar: number): void {
  const t0 = bar * BAR_S;
  const c = CHORDS[bar % 4];
  pad(mix, t0, BAR_S - 0.1, c.notes, drums === 2 ? 0.26 : 0.32);
  for (let e = 0; e < 8; e++) {
    if (drums < 2 && e % 2 === 1) continue;
    const m = c.root + (e % 4 === 3 ? 12 : 0);
    bass(mix, t0 + e * (B / 2), (drums < 2 ? B : B / 2) - 0.05, m, drums === 2 ? 0.34 : 0.26);
  }
  for (let q = 0; q < 4; q++) {
    const t = t0 + q * B;
    if (drums >= 1) {
      hat(mix, t, 0.2);
      hat(mix, t + B / 2, 0.13);
    }
    if (drums === 2) {
      if (q === 0 || q === 2) kick(mix, t, 0.85);
      if (q === 3) kick(mix, t + B / 2, 0.5);
      if (q === 1 || q === 3) snare(mix, t, 0.42);
    }
  }
  if (withLead) {
    for (const [beat, m, len] of TUNE) {
      const b = beat - (leadBar % 4) * 4;
      if (b < 0 || b >= 4) continue;
      lead(mix, t0 + b * B, len * B - 0.04, m, 0.17);
    }
  }
}

function score(mix: Buf): void {
  // Title (bars 0-1): a brass call over a pad, and a snare roll into the game.
  pad(mix, 0, BAR_S * 2, [48, 55, 64], 0.3);
  brass(mix, 0.1, B * 0.8, [60, 64, 67], 0.45);
  brass(mix, B, B * 0.5, [62, 65, 69], 0.4);
  brass(mix, B * 1.5, B * 0.5, [64, 67, 71], 0.42);
  brass(mix, B * 2, B * 3.5, [65, 69, 72], 0.5);
  for (let i = 0; i < 8; i++) snare(mix, BAR_S + B * 2 + i * (B / 4), 0.1 + i * 0.035);

  // The pan (bars 2-3): light, then the groove when the kid sets off (bar 4).
  grooveBar(mix, 2, 1, false, 0);
  grooveBar(mix, 3, 1, false, 0);
  // Bars 4-12: the full groove, with the tune from bar 5.
  for (let bar = 4; bar <= 12; bar++) grooveBar(mix, bar, 2, bar >= 5, bar - 5);
  // Bar 13: the groove, thinning out as the kid reaches the edge.
  grooveBar(mix, 13, 1, false, 0);
  // Bars 14-15 (28-32 s): looking down. A held F chord, a ticking hat, a riser into the run-up.
  pad(mix, 14 * BAR_S, BAR_S * 2.5, [53, 57, 60, 65], 0.34);
  for (let q = 0; q < 8; q++) hat(mix, 14 * BAR_S + q * B, 0.12);
  bass(mix, 14 * BAR_S, BAR_S * 2 - 0.1, 29, 0.25);
  riser(mix, sec(T.runUp) - 1.3, sec(T.takeoff) - sec(T.runUp) + 1.3, 0.3);
  for (let i = 0; i < 6; i++) tom(mix, sec(T.runUp) + i * (B / 2), 110 + i * 14, 0.4);
  // The leap (33-37 s): the groove back, doubled up, with the tune an octave up.
  const leap0 = sec(T.takeoff);
  crash(mix, leap0, 0.45);
  for (let b = 0; b < 8; b++) {
    const t = leap0 + b * B;
    kick(mix, t, 0.7);
    hat(mix, t + B / 2, 0.16);
    if (b % 2 === 1) snare(mix, t, 0.35);
    const c = CHORDS[Math.floor(b / 2) % 4];
    bass(mix, t, B - 0.05, c.root + 12, 0.3);
    if (b % 2 === 0) pad(mix, t, B * 2 - 0.1, c.notes, 0.2);
  }
  // The landing (37 s): crash and a C major fanfare, then a bright celebration groove.
  const land = sec(T.land);
  crash(mix, land, 0.65);
  kick(mix, land, 1);
  brass(mix, land, B * 0.7, [60, 64, 67], 0.55);
  brass(mix, land + B, B * 0.5, [64, 67, 72], 0.5);
  brass(mix, land + B * 1.5, B * 2.5, [67, 72, 76], 0.6);
  for (let b = 0; b < 9; b++) {
    const t = land + B * 2 + b * B;
    if (t > sec(T.endWipe) - 0.2) break;
    kick(mix, t, b % 2 === 0 ? 0.8 : 0.5);
    hat(mix, t + B / 2, 0.16);
    if (b % 2 === 1) snare(mix, t, 0.38);
    bass(mix, t, B / 2 - 0.05, 36 + (b % 2 ? 12 : 0), 0.3);
  }
  pad(mix, land, sec(T.endWipe) - land - 0.3, [60, 64, 67, 72], 0.22);

  // The end poster (42-48 s): a soft held chord, then the brass call again when the next route lights.
  const end = sec(T.endWipe);
  pad(mix, end, sec(DURATION_FRAMES) - end - 0.8, [48, 55, 60, 64], 0.36);
  bass(mix, end, 1.8, 36, 0.25);
  const nx = sec(T.nextLights);
  crash(mix, nx, 0.4);
  kick(mix, nx, 0.8);
  brass(mix, nx, B * 0.8, [60, 64, 67], 0.45);
  brass(mix, nx + B, B * 0.5, [62, 65, 69], 0.4);
  brass(mix, nx + B * 1.5, B * 0.5, [64, 67, 71], 0.42);
  brass(mix, nx + B * 2, B * 5, [64, 67, 72], 0.5);
}

/* ---------------------------------------------------------------- Effects */

function chirp(mix: Buf, t0: number, from: number, to: number, dur: number, gain: number): void {
  const s = sine(dur, (t) => from * (to / from) ** (t / dur));
  const p = pulse(dur, (t) => from * (to / from) ** (t / dur), 0.5);
  for (let i = 0; i < s.length; i++) s[i] = s[i] * 0.7 + p[i] * 0.15;
  mixInto(mix, shape(s, (t) => env(t, 0.004, dur / 2.5)), t0, gain);
}

function blip(mix: Buf, t0: number, midi: number, gain: number): void {
  const p = pulse(0.1, midiHz(midi), 0.5);
  mixInto(mix, shape(svf(p, 5000, 0.7, 'low'), (t) => env(t, 0.002, 0.04)), t0, gain);
}

function thud(mix: Buf, t0: number, gain: number): void {
  const body = sine(0.3, (t) => 70 + 80 * Math.exp(-t / 0.03), (t) => env(t, 0.002, 0.08));
  const n = svf(whiteNoise(body.length, Math.round(t0 * 131)), 900, 0.7, 'low');
  for (let i = 0; i < body.length; i++) body[i] += n[i] * env(i / SAMPLE_RATE, 0.001, 0.04) * 0.6;
  mixInto(mix, body, t0, gain);
}

function clack(mix: Buf, t0: number, gain: number): void {
  // Hands slapping onto a roof edge: a short wooden knock.
  const knock = sine(0.12, 420, (t) => env(t, 0.001, 0.025));
  const n = svf(whiteNoise(knock.length, Math.round(t0 * 137)), 1800, 1.5, 'band');
  for (let i = 0; i < knock.length; i++) knock[i] += n[i] * env(i / SAMPLE_RATE, 0.001, 0.02);
  mixInto(mix, knock, t0, gain);
}

function scuff(mix: Buf, t0: number, dur: number, gain: number): void {
  const n = svf(whiteNoise(samples(dur), Math.round(t0 * 139)), 1400, 0.8, 'band');
  mixInto(mix, shape(n, (t) => Math.sin((Math.PI * t) / dur) ** 2), t0, gain);
}

function rustle(mix: Buf, t0: number, dur: number, gain: number): void {
  // Dry leaves: crackly high noise in quick grains.
  const n = svf(whiteNoise(samples(dur), Math.round(t0 * 149)), 3500, 0.9, 'high');
  const grains = whiteNoise(n.length, Math.round(t0 * 151));
  for (let i = 0; i < n.length; i++) {
    const t = i / SAMPLE_RATE;
    const g = Math.abs(grains[Math.floor(i / 400) * 400]) ** 2;
    n[i] *= g * Math.exp(-t / (dur * 0.35)) * 2;
  }
  mixInto(mix, n, t0, gain);
}

function cluck(mix: Buf, t0: number, pitch: number, gain: number): void {
  // A chicken's "bok": a short nasal tone with a quick pitch drop.
  const dur = 0.13;
  const p = pulse(dur, (t) => pitch * (1.25 - t * 2.5), 0.3);
  const f = svf(p, 1500, 3, 'band');
  mixInto(mix, shape(f, (t) => env(t, 0.006, 0.04)), t0, gain);
}

function squawk(mix: Buf, t0: number, gain: number): void {
  const dur = 0.4;
  const p = pulse(dur, (t) => 620 + 260 * Math.sin(t * 60) + 300 * Math.exp(-t / 0.05), 0.3);
  const f = svf(p, 1800, 2.5, 'band');
  mixInto(mix, shape(f, (t) => env(t, 0.01, 0.14)), t0, gain);
}

function whoosh(mix: Buf, t0: number, dur: number, gain: number): void {
  const w = svf(whiteNoise(samples(dur), Math.round(t0 * 37)), (t) => 400 * (4000 / 400) ** Math.sin((Math.PI * t) / dur), 1.5, 'band');
  mixInto(mix, shape(w, (t) => Math.sin((Math.PI * t) / dur) ** 2), t0, gain);
}

function effects(mix: Buf): void {
  whoosh(mix, sec(T.titleWipe) - 0.4, 0.8, 0.45);
  whoosh(mix, sec(T.endWipe) - 0.4, 0.8, 0.45);
  [0, 6, 12].forEach((d, i) => blip(mix, sec(T.hudIn + d), 79 + i * 5, 0.1));
  blip(mix, sec(T.captionIn), 72, 0.12);
  blip(mix, sec(T.captionIn) + 0.07, 79, 0.1);

  // Footsteps: a soft tick each time a foot comes down while running.
  for (let f = 1; f < DURATION_FRAMES; f++) {
    const a = kid(f - 1);
    const b = kid(f);
    if (b.pose !== 'run' || a.pose !== 'run') continue;
    if (Math.floor(a.phase / Math.PI) !== Math.floor(b.phase / Math.PI)) {
      const roof = b.y > 10;
      const n = svf(whiteNoise(samples(0.06), f * 7), roof ? 900 : 600, 1, 'band');
      mixInto(mix, shape(n, (t) => env(t, 0.002, 0.015)), sec(f), roof ? 0.16 : 0.12);
    }
  }

  // Jumps, grabs, pull-ups and landings.
  for (const f of [350, 590]) chirp(mix, sec(f), 330, 880, 0.18, 0.22);
  for (const f of [T.hop, 700]) chirp(mix, sec(f), 440, 1040, 0.16, 0.22);
  for (const f of [T.coopGrab, T.garageGrab]) {
    clack(mix, sec(f), 0.35);
    scuff(mix, sec(f) + 0.1, 0.55, 0.12);
  }
  for (const f of [T.coopTop, 500, T.garageTop, 728]) thud(mix, sec(f), 0.35);

  // The chicken clucks as it patrols, and squawks when the kid sails over.
  for (let f = 260; f < 680; f += 40) cluck(mix, sec(f + ((f * 7) % 13)), 520 + ((f * 13) % 90), 0.16);
  for (const f of [300, 520, 640]) cluck(mix, sec(f) + 0.18, 600, 0.12);
  squawk(mix, sec(T.hop + 13), 0.24);

  // Leaves: a rising three-note blip, a step higher for each one.
  LEAF_FRAMES.forEach((f, i) => {
    const base = 72 + [0, 2, 4, 5, 7, 9][i];
    [0, 4, 7].forEach((d, j) => blip(mix, sec(f) + j * 0.05, base + d + 12, 0.13));
  });

  // The leap and the landing.
  chirp(mix, sec(T.takeoff), 260, 990, 0.35, 0.28);
  whoosh(mix, sec(T.takeoff), sec(T.land - T.takeoff), 0.22);
  thud(mix, sec(T.land), 0.55);
  rustle(mix, sec(T.land), 1.6, 0.5);
  rustle(mix, sec(T.cheer), 0.6, 0.25);

  // The pile bonus counting up: a tick per 5 points, then a chime.
  for (let i = 0; i < 10; i++) blip(mix, sec(T.bonus) + i * (25 / FPS / 10), 84 + i, 0.08);
  [84, 88, 91, 96].forEach((m, i) => blip(mix, sec(T.bonus + 27) + i * 0.06, m, 0.12));

  // The next route lighting up.
  [79, 84, 88, 91].forEach((m, i) => blip(mix, sec(T.nextLights) + 0.5 + i * 0.08, m, 0.09));
}

export function soundtrack(): Buf {
  const mix = new Float32Array(samples(DURATION_FRAMES / FPS));
  score(mix);
  effects(mix);
  // Fade out over the last second.
  const n = mix.length;
  const fade = samples(1.2);
  for (let i = 0; i < fade; i++) mix[n - 1 - i] *= i / fade;
  return master(mix);
}
