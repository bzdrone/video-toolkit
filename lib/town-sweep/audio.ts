// This video's sound: arcade sound effects placed from the simulation's event
// log, a player engine loop, and a 150 BPM chiptune-flavoured score that ends
// in a fanfare when the level is cleared.

import {
  SAMPLE_RATE,
  TAU,
  env,
  master,
  mixInto,
  mixLoop,
  normalize,
  peak,
  pulse,
  reverb,
  samples,
  saw,
  shape,
  sine,
  softClip,
  svf,
  whiteNoise,
  type Buf,
} from '../audio/dsp';
import {bass, brass, crash, hat, kick, midiHz, pad, riser, snare, tom} from '../audio/instruments';
import {explosion} from '../audio/sfx';
import {CLEAR_FRAME, DURATION_FRAMES, HITS, ITEMS, KILLS, SHOTS, TICKS, WAVES} from './sim';
import {BPM, FPS, FRAMES_PER_BEAT} from './timeline';

const SR = SAMPLE_RATE;
const BEAT = 60 / BPM;

/* ------------------------------------------------------------- Sound effects */

/** The player's cannon: a bright laser-like zap over a short thump. */
export function playerShot(): Buf {
  const sec = 0.3;
  const n = samples(sec);
  const out = sine(sec, (t) => 180 + 1300 * Math.exp(-t / 0.025), (t) => env(t, 0.001, 0.06));
  const thump = sine(sec, (t) => 70 + 80 * Math.exp(-t / 0.02), (t) => env(t, 0.001, 0.05));
  const hiss = svf(whiteNoise(n, 301), 3200, 0.7, 'low');
  for (let i = 0; i < n; i++) out[i] = out[i] * 0.6 + thump[i] * 0.9 + hiss[i] * env(i / SR, 0.0005, 0.025) * 0.8;
  return normalize(softClip(out, 1.4));
}

/** Enemy shells: a lower, rounder pop. */
export function enemyShot(): Buf {
  const sec = 0.45;
  const n = samples(sec);
  const out = sine(sec, (t) => 85 + 260 * Math.exp(-t / 0.04), (t) => env(t, 0.001, 0.12));
  const body = svf(whiteNoise(n, 302), (t) => 300 + 1500 * Math.exp(-t / 0.05), 0.8, 'low');
  for (let i = 0; i < n; i++) out[i] += body[i] * env(i / SR, 0.001, 0.08) * 1.6;
  return normalize(softClip(out, 1.3));
}

/** A round hitting armour: a metallic ping. */
export function armourHit(): Buf {
  const sec = 0.35;
  const n = samples(sec);
  const ping = sine(sec, 1850, (t) => env(t, 0.0005, 0.07));
  const ring = sine(sec, 2730, (t) => env(t, 0.0005, 0.05));
  const tick = svf(whiteNoise(n, 303), 2600, 4, 'band');
  for (let i = 0; i < n; i++) ping[i] = ping[i] * 0.5 + ring[i] * 0.3 + tick[i] * env(i / SR, 0, 0.02) * 3;
  return normalize(ping);
}

/** The player's shield taking a hit: a falling electric zap. */
export function shieldHit(): Buf {
  const sec = 0.4;
  const zap = saw(sec, (t) => 700 * Math.exp(-t / 0.12) + 110);
  const f = svf(zap, (t) => 600 + 3000 * Math.exp(-t / 0.08), 2, 'band');
  return normalize(shape(f, (t) => env(t, 0.001, 0.1)));
}

/** Collecting an item: a quick rising arpeggio. */
export function itemGet(): Buf {
  const sec = 0.7;
  const out = new Float32Array(samples(sec));
  [72, 76, 79, 84, 88].forEach((m, k) => {
    const note = pulse(0.25, midiHz(m), 0.25);
    const bell = sine(0.25, midiHz(m + 12));
    for (let i = 0; i < note.length; i++) note[i] = (note[i] * 0.5 + bell[i] * 0.4) * env(i / SR, 0.002, 0.07);
    mixInto(out, note, k * 0.045, 1 - k * 0.08);
  });
  return normalize(out);
}

/** An item appearing: a shimmering upward glide. */
export function itemSpawn(): Buf {
  const sec = 0.6;
  const out = sine(sec, (t) => 600 * 3 ** (t / sec), (t) => Math.min(1, t / 0.05) * Math.max(0, 1 - t / sec) * (0.6 + 0.4 * Math.sin(TAU * 18 * t)));
  const air = svf(whiteNoise(out.length, 304), 6000, 0.7, 'high');
  for (let i = 0; i < out.length; i++) out[i] += air[i] * 0.15 * Math.max(0, 1 - i / out.length);
  return normalize(out);
}

/** Incoming-enemy warning: two short two-tone beeps. */
export function warning(): Buf {
  const sec = 0.5;
  const out = new Float32Array(samples(sec));
  [880, 660, 880, 660].forEach((hz, k) => {
    const beep = pulse(0.08, hz, 0.5);
    mixInto(out, shape(beep, (t) => Math.min(1, t / 0.004) * Math.min(1, (0.08 - t) / 0.01)), k * 0.11, 1);
  });
  return normalize(svf(out, 3500, 0.7, 'low'));
}

/** One second of tank engine, looping seamlessly (all periods divide 1 s). */
export function engineLoop(): Buf {
  const sec = 1;
  const n = samples(sec);
  const growl = saw(sec, 46);
  for (let i = 0; i < n; i++) growl[i] *= 0.65 + 0.35 * Math.sin(TAU * 12 * (i / SR));
  const raw = whiteNoise(n, 305);
  const tiled = new Float32Array(n * 3);
  for (let k = 0; k < 3; k++) tiled.set(raw, k * n);
  const rumble = svf(tiled, 260, 0.7, 'low').subarray(n, 2 * n);
  const body = svf(growl, 380, 0.9, 'low');
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = body[i] * 1.2 + rumble[i] * 2.5;
  return normalize(out, 0.8);
}

/** Smaller explosion used for light targets (buggy). */
export const boom = (): Buf => explosion(1.8, 0.8, 410);

/** Larger explosion with raining debris (tank). */
export const bigBoom = (): Buf => explosion(2.4, 1.15, 420);

/* --------------------------------------------------------------------- Music */

/** Chiptune lead: a thin pulse wave with a little vibrato and a soft filter. */
function lead(mix: Buf, t0: number, dur: number, midi: number, gain = 1): void {
  const sec = dur + 0.06;
  const hz = midiHz(midi);
  const tone = pulse(sec, (t) => hz * (1 + 0.006 * Math.sin(TAU * 6 * t) * Math.min(1, Math.max(0, (t - 0.12) / 0.1))), 0.25);
  const f = svf(tone, 4200, 0.7, 'low');
  mixInto(mix, shape(f, (t) => Math.min(1, t / 0.004) * (t < dur ? 0.85 + 0.15 * Math.exp(-t / 0.05) : Math.max(0, 1 - (t - dur) / 0.06))), t0, gain);
}

/** Sixteenth-note arpeggio blip. */
function blip(mix: Buf, t0: number, midi: number, gain = 1): void {
  const tone = pulse(0.09, midiHz(midi), 0.125);
  mixInto(mix, shape(svf(tone, 3000, 0.7, 'low'), (t) => env(t, 0.001, 0.035)), t0, gain);
}

type Bar = {chord: number[]; root: number};
const Em: Bar = {chord: [64, 67, 71], root: 40};
const Cmaj: Bar = {chord: [60, 64, 67], root: 36};
const Gmaj: Bar = {chord: [62, 67, 71], root: 43};
const Dmaj: Bar = {chord: [62, 66, 69], root: 38};
const PROGRESSION = [Em, Cmaj, Gmaj, Dmaj];

/** Two four-bar phrases of lead melody, eight eighth-note slots per bar (null = rest). */
const MELODY: (number | null)[][] = [
  [76, null, 79, null, 83, 81, 79, 78],
  [76, null, null, 72, 76, 79, 76, null],
  [74, null, 79, null, 83, null, 86, 83],
  [81, null, 78, 74, 78, null, 81, null],
  [83, null, 81, 79, 78, 79, 81, 83],
  [84, null, 83, null, 79, null, 76, null],
  [79, 81, 83, 86, 83, 81, 79, null],
  [78, null, 74, null, 78, 81, 78, null],
];

/** The fanfare starts on the first beat after the level-clear card appears. */
export const FANFARE_BEAT = Math.ceil((CLEAR_FRAME + 10) / FRAMES_PER_BEAT);

/**
 * - bars 0-1: the level jingle under the title card, with a fill into
 * - bar 2 on: the main loop (Em C G D); the lead enters at bar 4, and from
 *   bar 10 sixteenth hats and an arpeggio push the energy up,
 * - the fanfare beat: drums stop, a G major fanfare, then a calm tail.
 */
function music(): Buf {
  const total = DURATION_FRAMES / FPS;
  const mix = new Float32Array(samples(total));
  const b = (beat: number) => beat * BEAT;
  const end = FANFARE_BEAT;

  // Level jingle: a rising arpeggio as the title lands, then a fill.
  [64, 67, 71, 76, 79, 83].forEach((m, k) => lead(mix, b(0.25 + k * 0.5), BEAT * 0.45, m, 0.5));
  pad(mix, b(0), 4 * BEAT, Em.chord, 0.35);
  pad(mix, b(4), 4 * BEAT, Dmaj.chord, 0.35);
  lead(mix, b(4), BEAT * 1.4, 81, 0.5);
  lead(mix, b(5.5), BEAT * 1.4, 78, 0.5);
  riser(mix, b(4), 4 * BEAT, 0.3);
  for (let k = 0; k < 8; k++) snare(mix, b(6 + k * 0.25), 0.2 + (0.5 * k) / 7);
  tom(mix, b(7), 110, 0.6);
  tom(mix, b(7.5), 90, 0.7);

  for (let bar = 2; bar * 4 < end; bar++) {
    const s = bar * 4;
    const {chord, root} = PROGRESSION[(bar - 2) % 4];
    const hot = bar >= 10;
    const barEnd = Math.min(s + 4, end);
    if (s === 8) crash(mix, b(s), 0.7);
    if (bar === 10) crash(mix, b(s), 0.8);
    pad(mix, b(s), (barEnd - s) * BEAT, chord, hot ? 0.38 : 0.3);
    for (let q = 0; q < 4 && s + q < end; q++) kick(mix, b(s + q), q === 0 ? 1 : 0.85);
    for (const q of [1, 3]) if (s + q < end) snare(mix, b(s + q), 0.7);
    const hatStep = hot ? 0.25 : 0.5;
    for (let h = 0; h < 4 && s + h < end; h += hatStep) hat(mix, b(s + h), h % 0.5 ? 0.35 : h % 1 ? 0.55 : 0.75);
    const pattern = [0, 12, 0, 12, 0, 12, 7, 12];
    pattern.forEach((step, e) => {
      if (s + e * 0.5 < end) bass(mix, b(s + e * 0.5), 0.18, root + step, (e % 2 === 0 ? 1 : 0.75) * 0.5);
    });
    if (bar >= 4) {
      const line = MELODY[(bar - 4) % 8];
      line.forEach((m, e) => {
        if (m === null || s + e * 0.5 >= end) return;
        const held = line[e + 1] === null ? 2 : 1;
        lead(mix, b(s + e * 0.5), BEAT * 0.5 * held * 0.9, m, 0.42);
      });
    }
    if (hot) {
      const tones = [...chord, chord[0] + 12];
      for (let k = 0; k < 16 && s + k * 0.25 < end; k++) blip(mix, b(s + k * 0.25), tones[k % 4] + 12, 0.18);
    }
  }

  // Fanfare in G major.
  const f = end;
  kick(mix, b(f), 1.2);
  crash(mix, b(f), 0.9);
  lead(mix, b(f), BEAT * 0.3, 74, 0.6);
  lead(mix, b(f + 1 / 3), BEAT * 0.3, 74, 0.6);
  lead(mix, b(f + 2 / 3), BEAT * 0.3, 74, 0.6);
  lead(mix, b(f + 1), BEAT * 0.9, 79, 0.65);
  lead(mix, b(f + 2), BEAT * 0.9, 83, 0.65);
  lead(mix, b(f + 3), BEAT * 3.5, 86, 0.7);
  brass(mix, b(f + 3), BEAT * 3.5, [55, 62, 67, 71, 74], 0.8);
  bass(mix, b(f + 3), BEAT * 3.5, 43, 0.6);
  kick(mix, b(f + 3), 1.1);
  crash(mix, b(f + 3), 0.8);
  for (let k = 0; k < 6; k++) snare(mix, b(f + 2 + k / 6), 0.25 + (0.45 * k) / 5);
  pad(mix, b(f + 3), BEAT * 8, [55, 59, 62, 67], 0.4);
  // A last sparkle as the stars land.
  [79, 83, 86, 91].forEach((m, k) => blip(mix, b(f + 7 + k * 0.25), m, 0.35));
  tom(mix, b(f + 7), 80, 0.4);

  const wet = reverb(mix, 0.8, 0.3);
  const wetGain = (0.22 * peak(mix)) / Math.max(1e-9, peak(wet));
  for (let i = 0; i < mix.length; i++) mix[i] += wet[i] * wetGain;
  shape(mix, (t) => Math.min(1, (total - t) / 0.8));
  return normalize(softClip(normalize(mix, 1), 1.2));
}

function renderMainBars(mix: Buf, barOffset: number, bars: number): void {
  const b = (beat: number) => beat * BEAT;
  for (let i = 0; i < bars; i++) {
    const bar = barOffset + i;
    const s = bar * 4;
    const {chord, root} = PROGRESSION[bar % 4];
    const hot = i >= 8;
    if (i === 0 || i === 8) crash(mix, b(s), hot ? 0.8 : 0.7);
    pad(mix, b(s), 4 * BEAT, chord, hot ? 0.38 : 0.3);
    for (let q = 0; q < 4; q++) kick(mix, b(s + q), q === 0 ? 1 : 0.85);
    for (const q of [1, 3]) snare(mix, b(s + q), 0.7);
    const hatStep = hot ? 0.25 : 0.5;
    for (let h = 0; h < 4; h += hatStep) hat(mix, b(s + h), h % 0.5 ? 0.35 : h % 1 ? 0.55 : 0.75);
    const pattern = [0, 12, 0, 12, 0, 12, 7, 12];
    pattern.forEach((step, e) => {
      bass(mix, b(s + e * 0.5), 0.18, root + step, (e % 2 === 0 ? 1 : 0.75) * 0.5);
    });
    const line = MELODY[bar % 8];
    line.forEach((m, e) => {
      if (m === null) return;
      const held = line[e + 1] === null ? 2 : 1;
      lead(mix, b(s + e * 0.5), BEAT * 0.5 * held * 0.9, m, 0.42);
    });
    if (hot) {
      const tones = [...chord, chord[0] + 12];
      for (let k = 0; k < 16; k++) blip(mix, b(s + k * 0.25), tones[k % 4] + 12, 0.18);
    }
  }
}

/**
 * Seamless 16-bar Town Sweep level music loop at 150 BPM: 8 bars of main groove
 * followed by 8 high-energy bars (16th hats + arpeggio). Rendered twice so
 * reverb and note tails bleed cleanly across the loop boundary.
 */
export function musicLoop(): Buf {
  const bars = 16;
  const loopSec = bars * 4 * BEAT;
  const loopSamples = samples(loopSec);
  const tiled = new Float32Array(loopSamples * 2);
  renderMainBars(tiled, 0, bars);
  renderMainBars(tiled, bars, bars);
  const wet = reverb(tiled, 0.8, 0.3);
  const wetGain = (0.22 * peak(tiled)) / Math.max(1e-9, peak(wet));
  for (let i = 0; i < tiled.length; i++) tiled[i] += wet[i] * wetGain;
  const out = tiled.slice(loopSamples, loopSamples * 2);
  return normalize(softClip(normalize(out, 1), 1.2));
}

/** G-major victory fanfare with sparkle tail when clearing the level. */
export function winFanfare(): Buf {
  const total = 13 * BEAT;
  const mix = new Float32Array(samples(total));
  const b = (beat: number) => beat * BEAT;
  kick(mix, 0, 1.2);
  crash(mix, 0, 0.9);
  lead(mix, 0, BEAT * 0.3, 74, 0.6);
  lead(mix, b(1 / 3), BEAT * 0.3, 74, 0.6);
  lead(mix, b(2 / 3), BEAT * 0.3, 74, 0.6);
  lead(mix, b(1), BEAT * 0.9, 79, 0.65);
  lead(mix, b(2), BEAT * 0.9, 83, 0.65);
  lead(mix, b(3), BEAT * 3.5, 86, 0.7);
  brass(mix, b(3), BEAT * 3.5, [55, 62, 67, 71, 74], 0.8);
  bass(mix, b(3), BEAT * 3.5, 43, 0.6);
  kick(mix, b(3), 1.1);
  crash(mix, b(3), 0.8);
  for (let k = 0; k < 6; k++) snare(mix, b(2 + k / 6), 0.25 + (0.45 * k) / 5);
  pad(mix, b(3), BEAT * 8, [55, 59, 62, 67], 0.4);
  [79, 83, 86, 91].forEach((m, k) => blip(mix, b(7 + k * 0.25), m, 0.35));
  tom(mix, b(7), 80, 0.4);

  const wet = reverb(mix, 0.8, 0.3);
  const wetGain = (0.22 * peak(mix)) / Math.max(1e-9, peak(wet));
  for (let i = 0; i < mix.length; i++) mix[i] += wet[i] * wetGain;
  shape(mix, (t) => Math.min(1, (total - t) / 0.6));
  return normalize(softClip(normalize(mix, 1), 1.2));
}

/* ------------------------------------------------------------------- Mixdown */

const MUSIC_GAIN = 1.8;

export function soundtrack(): Buf {
  const total = DURATION_FRAMES / FPS;
  const mix = new Float32Array(samples(total));
  mixInto(mix, music(), 0, MUSIC_GAIN);

  // The player's engine: louder and higher while moving.
  const moving = TICKS.map((t) => t.units.find((u) => u.kind === 'player')?.moving ?? false);
  let level = 0;
  const smoothed = moving.map((m) => (level += ((m ? 1 : 0) - level) * 0.15));
  mixLoop(mix, engineLoop(), (sec) => {
    const m = smoothed[Math.min(smoothed.length - 1, Math.floor(sec * FPS))];
    return {volume: 0.1 + 0.12 * m, rate: 0.85 + 0.35 * m};
  });

  const sfx = {
    shot: playerShot(),
    enemyShot: enemyShot(),
    hit: armourHit(),
    shield: shieldHit(),
    item: itemGet(),
    spawn: itemSpawn(),
    warn: warning(),
    boom: explosion(1.8, 0.8, 410),
    bigBoom: explosion(2.4, 1.15, 420),
  };
  const at = (frame: number) => frame / FPS;
  for (const s of SHOTS) mixInto(mix, s.owner === 'player' ? sfx.shot : sfx.enemyShot, at(s.frame), s.owner === 'player' ? 0.3 : 0.4);
  for (const h of HITS) mixInto(mix, h.target === 'player' ? sfx.shield : sfx.hit, at(h.frame), h.target === 'player' ? 0.45 : 0.25);
  for (const k of KILLS) mixInto(mix, k.kind === 'tank' ? sfx.bigBoom : sfx.boom, at(k.frame), k.kind === 'tank' ? 0.85 : 0.7);
  for (const i of ITEMS) {
    mixInto(mix, sfx.spawn, at(i.spawn), 0.3);
    if (i.taken) mixInto(mix, sfx.item, at(i.end), 0.55);
  }
  for (const w of WAVES) mixInto(mix, sfx.warn, at(w.frame - 20), 0.35);

  return master(mix);
}
