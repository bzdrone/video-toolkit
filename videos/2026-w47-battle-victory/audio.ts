// This video's sound: synthesized effects, the 30-second score, and the mix,
// using the cue list from sounds.ts. No samples or external assets.

import {
  SAMPLE_RATE,
  TAU,
  crackle,
  env,
  master,
  mixInto,
  mixLoop,
  normalize,
  peak,
  reverb,
  samples,
  saw,
  shape,
  sine,
  softClip,
  svf,
  whiteNoise,
  type Buf,
} from '../../lib/audio/dsp';
import {bass, brass, crash, hat, kick, pad, riser, snare, tom} from '../../lib/audio/instruments';
import {mulberry32} from '../../lib/random';
import {CUES, rotorMix, type SoundName} from './sounds';
import {BPM, DURATION_FRAMES, FPS} from './timeline';

const SR = SAMPLE_RATE;

/* ------------------------------------------------------------- Sound effects */

function cannon(): Buf {
  const sec = 1.5;
  const n = samples(sec);
  const out = sine(sec, (t) => 38 + 80 * Math.exp(-t / 0.05), (t) => env(t, 0.002, 0.25));
  const crack = svf(whiteNoise(n, 1), (t) => 400 + 6000 * Math.exp(-t / 0.03), 0.7, 'low');
  const rumble = svf(whiteNoise(n, 2), 220, 0.8, 'low');
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    out[i] += crack[i] * env(t, 0.001, 0.09) * 1.4 + rumble[i] * env(t, 0.01, 0.5) * 4;
  }
  return normalize(softClip(out, 1.8));
}

function explosion(sec: number, scale: number, seed: number): Buf {
  const n = samples(sec);
  const out = sine(sec, (t) => 28 + 60 * Math.exp(-t / (0.08 * scale)), (t) => env(t, 0.003, 0.45 * scale));
  const blast = svf(whiteNoise(n, seed), (t) => 200 + 5000 * Math.exp(-t / 0.06), 0.6, 'low');
  const roar = svf(whiteNoise(n, seed + 1), (t) => 150 + 700 * Math.exp(-t / (0.5 * scale)), 0.7, 'low');
  const crack = svf(crackle(n, seed + 2, 0.05, 1.2 * scale, 40 * scale, 0.6 * scale), 1500, 0.7, 'high');
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    out[i] +=
      blast[i] * env(t, 0.001, 0.25) * 1.3 +
      roar[i] * env(t, 0.02, 0.9 * scale) * 3 * (1 + 0.25 * Math.sin(TAU * 3.1 * t)) +
      crack[i] * 0.9;
  }
  if (scale > 1) {
    // Debris raining down after the big one.
    const debris = svf(crackle(n, seed + 3, 1.0, 3.4, 90, 2.5), 2600, 1.2, 'band');
    for (let i = 0; i < n; i++) out[i] += debris[i] * 1.6;
  }
  // Fade the tail to silence.
  shape(out, (t) => Math.min(1, (sec - t) / 0.3));
  return normalize(softClip(out, 1.6));
}

function rocket(): Buf {
  const sec = 1.4;
  const n = samples(sec);
  const hiss = svf(whiteNoise(n, 20), (t) => 600 + 3500 * Math.exp(-t / 0.5), 2.5, 'band');
  const pop = svf(whiteNoise(n, 21), 1800, 0.7, 'low');
  const motor = sine(sec, (t) => 300 + 200 * Math.exp(-t / 0.2), (t) => env(t, 0.01, 0.2));
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    out[i] = hiss[i] * env(t, 0.015, 0.45) * 3 + pop[i] * env(t, 0.001, 0.04) * 1.5 + motor[i] * 0.15;
  }
  return normalize(out);
}

function chaingun(): Buf {
  const sec = 0.75;
  const n = samples(sec);
  const out = new Float32Array(n);
  const rounds = 13;
  for (let k = 0; k < rounds; k++) {
    const shotN = samples(0.08);
    const body = svf(whiteNoise(shotN, 30 + k), 3000, 0.7, 'low');
    const click = svf(whiteNoise(shotN, 60 + k), 4500, 3, 'band');
    const thump = sine(0.08, 110, (t) => env(t, 0.0005, 0.03));
    const shot = new Float32Array(shotN);
    for (let i = 0; i < shotN; i++) {
      const t = i / SR;
      shot[i] = body[i] * env(t, 0.0005, 0.012) * 1.2 + click[i] * env(t, 0, 0.004) * 2 + thump[i] * 0.8;
    }
    mixInto(out, shot, k * 0.05, 0.9 + 0.1 * Math.sin(k));
  }
  const tail = svf(whiteNoise(n, 90), 300, 0.7, 'low');
  for (let i = 0; i < n; i++) out[i] += tail[i] * env(i / SR - 0.1, 0.05, 0.3) * 2;
  return normalize(softClip(out, 1.4));
}

function flak(): Buf {
  const sec = 0.9;
  const n = samples(sec);
  const out = sine(sec, (t) => 60 + 100 * Math.exp(-t / 0.03), (t) => env(t, 0.001, 0.1));
  const blast = svf(whiteNoise(n, 40), 2000, 0.7, 'low');
  const pop = svf(whiteNoise(n, 41), 900, 0.7, 'low');
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    out[i] += blast[i] * env(t, 0.001, 0.08) * 1.2 + pop[i] * env(t - 0.28, 0.002, 0.15) * 1.2;
  }
  return normalize(out);
}

function whistle(): Buf {
  const sec = 1.0;
  const n = samples(sec);
  const out = sine(
    sec,
    (t) => 1500 - 850 * (t / sec) + 15 * Math.sin(TAU * 7 * t),
    (t) => Math.min(1, t / 0.9) * Math.min(1, (sec - t) / 0.05),
  );
  const air = svf(whiteNoise(n, 50), 2500, 1.5, 'band');
  for (let i = 0; i < n; i++) out[i] += air[i] * 0.3 * (i / n);
  return normalize(out);
}

/** A two-second rotor loop. All periodic parts complete whole cycles, so it repeats seamlessly. */
function rotor(): Buf {
  const sec = 2;
  const n = samples(sec);
  // Filter three copies of the same noise and keep the middle one, so the
  // filtered noise is periodic too.
  const raw = whiteNoise(n, 70);
  const tiled = new Float32Array(n * 3);
  for (let k = 0; k < 3; k++) tiled.set(raw, k * n);
  const low = svf(tiled, 700, 0.8, 'low').subarray(n, 2 * n);
  const airy = svf(tiled, 2000, 1.2, 'band').subarray(n, 2 * n);
  const out = new Float32Array(n);
  const period = 1 / 20; // 20 blade slaps per second
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const slap = Math.exp(-(t % period) / 0.018);
    out[i] =
      low[i] * slap * 5 +
      Math.sin(TAU * 40 * t) * 0.25 * (0.6 + 0.4 * slap) +
      Math.sin(TAU * 1800 * t) * 0.02 +
      Math.sin(TAU * 2700 * t) * 0.012 +
      airy[i] * 0.08;
  }
  return normalize(out, 0.8);
}

/** Diesel engine revving up as a tank pulls away. */
function engine(): Buf {
  const sec = 2.6;
  const n = samples(sec);
  const growl = saw(sec, (t) => 34 + 22 * Math.min(1, t / 0.8));
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    growl[i] *= 0.6 + 0.4 * Math.sin(TAU * (11 + 4 * Math.min(1, t / 0.8)) * t);
  }
  const body = svf(growl, 320, 0.9, 'low');
  const rumble = svf(whiteNoise(n, 110), 380, 0.7, 'low');
  const clank = svf(crackle(n, 111, 0.2, 2.2, 30, 3), 1800, 2, 'band');
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const amp = Math.min(1, t / 0.25) * Math.min(1, (sec - t) / 0.6);
    out[i] = (body[i] * 1.4 + rumble[i] * 3 + clank[i] * 0.6) * amp;
  }
  return normalize(softClip(out, 1.5));
}

/** A rolling steel shutter: rattling slats over a motor, ending in a clunk. */
function door(): Buf {
  const sec = 1.8;
  const n = samples(sec);
  const rattle = new Float32Array(n);
  const r = mulberry32(120);
  for (let k = 0; k < 34; k++) {
    const start = samples(0.05 + k * 0.038);
    const len = samples(0.006);
    const amp = 0.5 + 0.5 * r();
    for (let i = 0; i < len && start + i < n; i++) rattle[start + i] += (r() * 2 - 1) * amp * (1 - i / len);
  }
  const slats = svf(rattle, 1400, 1.5, 'band');
  const motor = sine(sec, 92, (t) => (t < 1.35 ? 0.25 : 0));
  const clunk = sine(sec, (t) => 70 + 60 * Math.exp(-(t - 1.4) / 0.03), (t) => env(t - 1.4, 0.002, 0.12));
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = slats[i] * 2.2 + motor[i] + clunk[i] * 1.2;
  return normalize(out);
}

/** Two-tone base alarm klaxon. */
function alarm(): Buf {
  const sec = 2.0;
  const tone = saw(sec, (t) => (Math.floor(t / 0.5) % 2 === 0 ? 620 : 480));
  const f = svf(tone, 1400, 1.2, 'band');
  return normalize(shape(f, (t) => Math.min(1, t / 0.03) * Math.min(1, (sec - t) / 0.1) * (0.85 + 0.15 * Math.sin(TAU * 6 * t))));
}

/** Surface-to-air missile: ignition thump, then a long roaring burn. */
function missile(): Buf {
  const sec = 2.6;
  const n = samples(sec);
  const out = sine(sec, (t) => 50 + 80 * Math.exp(-t / 0.05), (t) => env(t, 0.002, 0.2));
  const roar = svf(whiteNoise(n, 130), (t) => 700 + 1400 * Math.exp(-t / 0.9), 1.4, 'band');
  const rumble = svf(whiteNoise(n, 131), 260, 0.7, 'low');
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const fade = Math.min(1, (sec - t) / 0.8);
    out[i] += (roar[i] * 3 * env(t, 0.04, 1.4) + rumble[i] * 3 * env(t, 0.02, 0.9)) * fade;
  }
  return normalize(softClip(out, 1.4));
}

/** Decoy flare: a pop, then fizzing. */
function flare(): Buf {
  const sec = 0.9;
  const n = samples(sec);
  const pop = svf(whiteNoise(n, 140), 1200, 0.7, 'low');
  const fizz = svf(whiteNoise(n, 141), 3500, 0.7, 'high');
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    out[i] = pop[i] * env(t, 0.001, 0.04) * 2 + fizz[i] * env(t, 0.02, 0.4) * 0.8;
  }
  return normalize(out);
}

/** A short volley of distant rifle shots. */
function rifle(): Buf {
  const sec = 0.7;
  const n = samples(sec);
  const out = new Float32Array(n);
  [0, 0.09, 0.21, 0.27].forEach((t0, k) => {
    const crack = svf(whiteNoise(samples(0.12), 150 + k), 2600, 0.7, 'low');
    const shot = shape(crack, (t) => env(t, 0.0005, 0.018));
    mixInto(out, shot, t0, 1 - k * 0.15);
  });
  const tail = svf(whiteNoise(n, 160), 500, 0.7, 'low');
  for (let i = 0; i < n; i++) out[i] += tail[i] * env(i / SR, 0.01, 0.2) * 1.5;
  return normalize(out);
}

/* --------------------------------------------------------------------- Music */

const BEAT = 60 / BPM;

/**
 * 30 seconds at 120 BPM (15 bars of 4/4):
 * - bars 0-2: quiet build while the base produces units, rising into
 * - bars 3-7: the main groove as the gunship flies to the front,
 * - bars 8-12: the assault, heavier with brass stabs, building to
 * - beat 52: the hit as the base explodes, then a D major fanfare from beat 54.
 */
function music(): Buf {
  const total = DURATION_FRAMES / FPS;
  const mix = new Float32Array(samples(total));
  const b = (beat: number) => beat * BEAT;

  const Dm = [62, 65, 69];
  const Bb = [58, 62, 65];
  const C = [60, 64, 67];
  const Gm = [62, 67, 70];
  const A = [61, 64, 69];
  const bars: {chord: number[]; root: number}[] = [
    {chord: Dm, root: 38},
    {chord: Bb, root: 34},
    {chord: C, root: 36},
    {chord: Dm, root: 38},
    {chord: Bb, root: 34},
    {chord: C, root: 36},
    {chord: Dm, root: 38},
    {chord: Bb, root: 34},
    {chord: Dm, root: 38},
    {chord: Bb, root: 34},
    {chord: C, root: 36},
    {chord: Gm, root: 31},
    {chord: A, root: 33},
  ];
  const bassPattern = [0, 0, 12, 0, 0, 7, 0, 12];

  bars.forEach(({chord, root}, bar) => {
    const s = bar * 4;
    const intro = bar < 3;
    const assault = bar >= 8;
    pad(mix, b(s), 4 * BEAT, chord, intro ? 0.3 : assault ? 0.55 : 0.45);

    if (intro) {
      // A soft pulse on the root.
      for (let q = 0; q < 4; q++) bass(mix, b(s + q), 0.3, root, 0.3 + bar * 0.08);
      if (bar >= 1) for (let e = 0; e < 8; e++) hat(mix, b(s + e * 0.5), (e % 2 ? 0.25 : 0.4) * bar * 0.6);
      if (bar >= 1) kick(mix, b(s), 0.6);
      if (bar === 2) {
        kick(mix, b(s + 2), 0.7);
        tom(mix, b(s + 3), 90, 0.6);
        tom(mix, b(s + 3.5), 80, 0.7);
      }
      return;
    }

    bassPattern.forEach((step, e) => bass(mix, b(s + e * 0.5), 0.22, root + step, (e % 2 === 0 ? 1 : 0.7) * 0.5));
    for (const k of [0, 1.5, 2, ...(bar % 2 ? [3.5] : [])]) kick(mix, b(s + k), assault ? 1 : 0.9);
    for (let e = 0; e < 8; e++) hat(mix, b(s + e * 0.5), e % 2 ? 0.5 : 0.8);
    if (bar < 12) {
      snare(mix, b(s + 1), 0.7);
      snare(mix, b(s + 3), 0.7);
    }
    if (assault) {
      brass(mix, b(s), 0.3, chord.map((m) => m - 12), 0.55);
      brass(mix, b(s + 2.5), 0.25, chord.map((m) => m - 12), 0.45);
      if (bar < 12) {
        tom(mix, b(s + 3), 95, 0.45);
        tom(mix, b(s + 3.5), 85, 0.5);
      }
    }
  });

  // Into the groove as the gunship lifts off.
  riser(mix, b(8), 4 * BEAT, 0.3);
  crash(mix, b(12), 0.7);
  // The assault begins.
  crash(mix, b(32), 0.8);
  // Build into the explosion.
  riser(mix, b(48), 4 * BEAT, 0.35);
  for (let k = 0; k < 16; k++) snare(mix, b(50 + k * 0.125), 0.2 + (0.6 * k) / 15);
  tom(mix, b(49), 110, 0.6);
  tom(mix, b(49.5), 95, 0.6);

  // Beat 52: the hit.
  kick(mix, b(52), 1.3);
  crash(mix, b(52), 0.9);
  tom(mix, b(52), 55, 1.2);
  brass(mix, b(52), 1.2, [50, 57, 62, 66], 0.9);
  bass(mix, b(52), 1.4, 38, 0.8);
  tom(mix, b(53.5), 90, 0.5);
  tom(mix, b(53.75), 100, 0.6);

  // Beat 54: victory fanfare in D major.
  brass(mix, b(54), 0.22, [69], 0.75);
  brass(mix, b(54.5), 0.22, [74], 0.75);
  brass(mix, b(55), 0.22, [78], 0.75);
  brass(mix, b(55.5), 2.2, [62, 66, 69, 74, 81], 1.1);
  pad(mix, b(54), 4 * BEAT, [62, 66, 69, 74], 0.5);
  bass(mix, b(55.5), 2.2, 38, 0.6);
  kick(mix, b(54), 1);
  kick(mix, b(55.5), 1.1);
  crash(mix, b(55.5), 0.8);
  for (let k = 0; k < 8; k++) snare(mix, b(54.5 + k * 0.125), 0.25 + (0.5 * k) / 7);
  for (let k = 0; k < 12; k++) tom(mix, b(56 + k * 0.125), 70, 0.25 * (1 - k / 12));

  // Room, then fade the last half second.
  const wet = reverb(mix);
  const wetGain = (0.3 * peak(mix)) / Math.max(1e-9, peak(wet));
  for (let i = 0; i < mix.length; i++) mix[i] += wet[i] * wetGain;
  shape(mix, (t) => Math.min(1, (total - t) / 0.5));
  return normalize(softClip(normalize(mix, 1), 1.2));
}

/* ------------------------------------------------------------------- Mixdown */

const MUSIC_GAIN = 2.2;

/** Synthesizes and mixes the full soundtrack. */
export function soundtrack(): Buf {
  const total = DURATION_FRAMES / FPS;
  const mix = new Float32Array(samples(total));

  mixInto(mix, music(), 0, MUSIC_GAIN);

  // Rotor loop, played faster as it spools up (pitch rises with it), with its
  // volume following the gunship relative to the camera.
  mixLoop(mix, rotor(), (sec) => rotorMix(sec * FPS));

  const effects: Record<SoundName, Buf> = {
    cannon: cannon(),
    explosion: explosion(2.2, 1, 100),
    'explosion-big': explosion(5, 2.4, 200),
    rocket: rocket(),
    chaingun: chaingun(),
    flak: flak(),
    whistle: whistle(),
    engine: engine(),
    door: door(),
    alarm: alarm(),
    missile: missile(),
    flare: flare(),
    rifle: rifle(),
  };
  for (const cue of CUES) mixInto(mix, effects[cue.sound], cue.frame / FPS, cue.volume);

  return master(mix);
}
