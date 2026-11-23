// The soundtrack: a 120 BPM synth score in D minor that builds into the fight
// and resolves to D major when the beacon goes up, mixed with effects driven by
// the same event lists as the picture (commands, shots, blasts, ore).

import {
  SAMPLE_RATE,
  env,
  master,
  mixInto,
  mixLoop,
  normalize,
  pulse,
  samples,
  saw,
  shape,
  sine,
  svf,
  whiteNoise,
  type Buf,
} from '../../lib/audio/dsp';
import {bass, brass, crash, hat, kick, midiHz, pad, riser, snare, tom} from '../../lib/audio/instruments';
import {explosion} from '../../lib/audio/sfx';
import {BLASTS, BAR, COMMANDS, DURATION_FRAMES, FPS, FRAMES_PER_BEAT, ORE_TICKS, SHOTS, T, unit} from './timeline';

const sec = (frame: number) => frame / FPS;
const BEAT = FRAMES_PER_BEAT / FPS; // 0.5 s
const BAR_S = BAR / FPS; // 2 s

/* ----------------------------------------------------------------- Score */

// One chord per bar: Dm, Bb, Gm, A.
const PROGRESSION = [
  {root: 38, chord: [62, 65, 69]},
  {root: 34, chord: [58, 62, 65]},
  {root: 31, chord: [55, 58, 62]},
  {root: 33, chord: [57, 61, 64]},
];
const D_MAJOR = {root: 38, chord: [62, 66, 69]};

function score(mix: Buf): void {
  const bars = DURATION_FRAMES / BAR;
  const groove = T.touchdown / BAR; // bar 3
  const tense = T.blips / BAR; // bar 16
  const resolve = Math.round(T.beacon / BAR); // bar 23
  const end = T.endWipe / BAR; // bar 25

  // Title: a brass call over a low pad, and a snare roll into the drop.
  brass(mix, 0.05, BEAT * 1.5, [50, 57, 62], 0.5);
  brass(mix, BEAT * 2, BEAT * 1, [53, 60, 65], 0.45);
  brass(mix, BEAT * 3, BEAT * 4.5, [50, 57, 62, 69], 0.55);
  pad(mix, 0, BAR_S * 2, [50, 57, 62], 0.35);
  for (let i = 0; i < 8; i++) snare(mix, BAR_S + BEAT * 2 + i * (BEAT / 4), 0.12 + i * 0.04);
  riser(mix, sec(T.titleEnd), sec(T.touchdown - T.titleEnd), 0.35);

  for (let b = groove; b < bars; b++) {
    const t0 = b * BAR_S;
    if (b >= end) break;
    const final = b >= resolve;
    const c = final ? D_MAJOR : PROGRESSION[(b - groove) % 4];
    const hot = b >= tense;
    // Drums: a steady march, busier once the enemy shows up.
    for (let q = 0; q < 4; q++) {
      const t = t0 + q * BEAT;
      if (q === 0 || q === 2 || (hot && q === 3)) kick(mix, t, 0.9);
      if (q === 1 || q === 3) snare(mix, t, hot ? 0.55 : 0.4);
      hat(mix, t, 0.25);
      hat(mix, t + BEAT / 2, 0.16);
      if (hot) {
        hat(mix, t + BEAT / 4, 0.08);
        hat(mix, t + (3 * BEAT) / 4, 0.08);
      }
    }
    // Bass: an eighth-note pulse on the root, with an octave jump.
    for (let e = 0; e < 8; e++) {
      const m = c.root + (e === 3 || e === 7 ? 12 : 0);
      bass(mix, t0 + e * (BEAT / 2), BEAT / 2 - 0.04, m, hot ? 0.38 : 0.3);
    }
    pad(mix, t0, BAR_S - 0.1, c.chord, final ? 0.42 : 0.3);
    // A thin pulse arpeggio once things get tense.
    if (hot) {
      const notes = [...c.chord, c.chord[1] + 12];
      for (let s = 0; s < 16; s++) {
        const t = t0 + s * (BEAT / 4);
        const m = notes[s % notes.length] + 12;
        const p = pulse(0.12, midiHz(m), 0.25);
        mixInto(mix, shape(svf(p, 3000, 0.7, 'low'), (u) => env(u, 0.003, 0.05)), t, 0.07);
      }
    }
    // Brass stabs on the first beat of every other bar, as a Cold War signature.
    if ((b - groove) % 2 === 0 && !final) brass(mix, t0, BEAT * 0.6, c.chord.map((n) => n - 12), 0.28);
  }
  // Toms into the fight.
  for (let i = 0; i < 8; i++) tom(mix, sec(T.fight) - BEAT * 2 + i * (BEAT / 4), 90 + i * 12, 0.45);
  crash(mix, sec(T.fight), 0.5);
  // The beacon: a D major fanfare.
  const fan = resolve * BAR_S;
  crash(mix, fan, 0.6);
  brass(mix, fan, BEAT, [62, 66, 69], 0.6);
  brass(mix, fan + BEAT * 1.5, BEAT * 0.5, [64, 67, 71], 0.5);
  brass(mix, fan + BEAT * 2, BEAT * 5, [66, 69, 74], 0.65);
  // The end poster: a held chord, then the brass call again, resolved.
  const tail = end * BAR_S;
  pad(mix, tail, sec(DURATION_FRAMES) - tail - 0.6, [50, 57, 62, 66], 0.45);
  kick(mix, tail, 0.9);
  crash(mix, sec(T.ioLights), 0.55);
  brass(mix, sec(T.ioLights), BEAT * 1.5, [50, 57, 62], 0.5);
  brass(mix, sec(T.ioLights) + BEAT * 2, BEAT, [54, 61, 66], 0.45);
  brass(mix, sec(T.ioLights) + BEAT * 3, BEAT * 4, [50, 57, 62, 66], 0.6);
  kick(mix, sec(T.ioLights), 1);
}

/* --------------------------------------------------------------- Effects */

const beep = (freq: number, dur: number, gain = 1): Buf => shape(sine(dur, freq), (t) => env(t, 0.004, dur / 3) * gain);

function radio(mix: Buf, t0: number, gain = 1): void {
  // Two quick beeps and a burst of static, like a radio keying up.
  mixInto(mix, beep(1320, 0.07), t0, 0.35 * gain);
  mixInto(mix, beep(1760, 0.09), t0 + 0.08, 0.35 * gain);
  const s = svf(whiteNoise(samples(0.12), Math.round(t0 * 101)), 2500, 1.2, 'band');
  mixInto(mix, shape(s, (t) => env(t, 0.005, 0.04)), t0 + 0.17, 0.25 * gain);
}

function blip(mix: Buf, t0: number, freq: number, gain: number): void {
  const p = pulse(0.06, freq, 0.5);
  mixInto(mix, shape(svf(p, 4000, 0.7, 'low'), (t) => env(t, 0.002, 0.02)), t0, gain);
}

function chirp(mix: Buf, t0: number, from: number, to: number, dur: number, gain: number): void {
  mixInto(mix, shape(sine(dur, (t) => from * (to / from) ** (t / dur)), (t) => env(t, 0.004, dur / 2.5)), t0, gain);
}

function cannon(mix: Buf, t0: number, seed: number, pitch: number, gain: number): void {
  const n = samples(0.5);
  const thump = sine(0.5, (t) => pitch * (1 + 2 * Math.exp(-t / 0.02)), (t) => env(t, 0.001, 0.09));
  const crack = svf(whiteNoise(n, seed), (t) => 600 + 6000 * Math.exp(-t / 0.03), 0.7, 'low');
  for (let i = 0; i < n; i++) thump[i] += crack[i] * env(i / SAMPLE_RATE, 0.0005, 0.06) * 1.2;
  mixInto(mix, normalize(thump), t0, gain);
}

function whoosh(mix: Buf, t0: number, dur: number, gain: number): void {
  const n = samples(dur);
  const w = svf(whiteNoise(n, Math.round(t0 * 37)), (t) => 400 * (4000 / 400) ** Math.sin((Math.PI * t) / dur), 1.5, 'band');
  mixInto(mix, shape(w, (t) => Math.sin((Math.PI * t) / dur) ** 2), t0, gain);
}

/** An engine drone that follows the player's speed. */
function engine(mix: Buf): void {
  const loopSec = 1;
  const a = saw(loopSec, 55);
  const b = saw(loopSec, 82.5);
  for (let i = 0; i < a.length; i++) a[i] = a[i] * 0.6 + b[i] * 0.4;
  const loop = svf(a, 380, 0.9, 'low');
  // Make the loop seamless by crossfading its ends.
  const fade = samples(0.05);
  for (let i = 0; i < fade; i++) {
    const u = i / fade;
    loop[i] = loop[i] * u + loop[loop.length - fade + i] * (1 - u);
  }
  mixLoop(mix, loop, (s) => {
    const f = s * FPS;
    if (f < T.titleEnd || f > T.endWipe) return {volume: 0, rate: 1};
    const sp = unit('player', f).speed;
    const fadeIn = Math.min(1, (f - T.titleEnd) / 15);
    const fadeOut = Math.min(1, (T.endWipe - f) / 15);
    return {volume: (0.05 + 0.02 * Math.min(1, sp / 8)) * fadeIn * fadeOut, rate: 0.8 + 0.06 * sp};
  });
}

function effects(mix: Buf): void {
  // The wipes.
  whoosh(mix, sec(T.titleEnd) - 0.35, 0.7, 0.5);
  whoosh(mix, sec(T.endWipe) - 0.35, 0.7, 0.5);
  // The drop: retro rockets, then the touchdown.
  const burn = svf(whiteNoise(samples(sec(T.touchdown - T.titleEnd)), 77), 900, 0.6, 'low');
  const burnSec = sec(T.touchdown - T.titleEnd);
  mixInto(mix, shape(burn, (t) => Math.min(1, t / 0.3) * (1 - (t / burnSec) * 0.6)), sec(T.titleEnd), 0.6);
  mixInto(mix, explosion(2.2, 1.1, 501), sec(T.touchdown), 0.7);
  // The HUD booting up.
  [0, 4, 8].forEach((d, i) => blip(mix, sec(T.hudOn + d), 660 * 1.5 ** i, 0.12));
  engine(mix);

  for (const c of COMMANDS) {
    radio(mix, sec(c.select));
    blip(mix, sec(c.menu), 880, 0.14);
    blip(mix, sec(c.menu + 6), 990, 0.1);
    chirp(mix, sec(c.choose), 700, 1400, 0.12, 0.25);
    // The marker drops with a low tick, and the unit acknowledges over the radio.
    blip(mix, sec(c.dest), 330, 0.25);
    radio(mix, sec(c.dest + 10), 0.6);
  }

  // Harvesting and building.
  for (const f of ORE_TICKS) blip(mix, sec(f), 1568, 0.035);
  const hum = svf(saw(sec(T.buildDone - T.build), 70), 300, 2, 'low');
  mixInto(mix, shape(hum, (t) => Math.min(1, t / 0.2)), sec(T.build), 0.12);
  chirp(mix, sec(T.buildDone), 880, 1320, 0.25, 0.25);
  const door = svf(whiteNoise(samples(0.5), 88), 1800, 0.8, 'band');
  mixInto(mix, shape(door, (t) => env(t, 0.03, 0.15)), sec(T.buildDone - 12), 0.4);

  // Enemy blips on the radar.
  for (let i = 0; i < 4; i++) chirp(mix, sec(T.blips) + i * 1, 1200, 1100, 0.25, 0.22);

  // The fight.
  SHOTS.forEach((s, i) => cannon(mix, sec(s.f), 900 + i, s.from.startsWith('e') ? 55 : 70, s.from === 'player' ? 0.38 : 0.28));
  BLASTS.forEach((b, i) => mixInto(mix, explosion(b.size > 1 ? 3.5 : 1.5, b.size > 1 ? 2 : 0.8, 700 + i), sec(b.f), b.size > 1 ? 0.5 : 0.2));

  // The beacon.
  chirp(mix, sec(T.beacon), 440, 880, 0.6, 0.25);
  for (let i = 0; i < 3; i++) blip(mix, sec(T.beacon) + 0.6 + i * 0.5, 1760, 0.12);
}

export function soundtrack(): Float32Array {
  const mix = new Float32Array(samples(sec(DURATION_FRAMES)));
  score(mix);
  effects(mix);
  const out = master(mix, -16);
  // Fade the last second to silence.
  const total = sec(DURATION_FRAMES);
  return shape(out, (t) => Math.min(1, (total - t) / 1));
}
