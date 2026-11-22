// Synthesized instruments for scoring. Each one adds a note or hit into a mix
// buffer at a time in seconds. Seeds come from the start time, so repeated hits
// vary slightly but render identically every run.

import {SAMPLE_RATE, TAU, env, mixInto, samples, saw, shape, sine, svf, whiteNoise, type Buf} from './dsp';

const SR = SAMPLE_RATE;

export const midiHz = (m: number) => 440 * 2 ** ((m - 69) / 12);

export function kick(mix: Buf, t0: number, gain = 1): void {
  const body = sine(0.45, (t) => 45 + 110 * Math.exp(-t / 0.035), (t) => env(t, 0.001, 0.16));
  const click = svf(whiteNoise(body.length, Math.round(t0 * 997)), 3000, 0.7, 'low');
  for (let i = 0; i < body.length; i++) body[i] += click[i] * env(i / SR, 0.0005, 0.006) * 0.4;
  mixInto(mix, body, t0, gain);
}

export function snare(mix: Buf, t0: number, gain = 1): void {
  const n = samples(0.3);
  const tone = sine(0.3, 185, (t) => env(t, 0.001, 0.07));
  const rattle = svf(whiteNoise(n, Math.round(t0 * 991)), 1200, 0.7, 'high');
  for (let i = 0; i < n; i++) tone[i] = tone[i] * 0.6 + rattle[i] * env(i / SR, 0.001, 0.12) * 0.9;
  mixInto(mix, tone, t0, gain);
}

export function hat(mix: Buf, t0: number, gain = 1): void {
  const n = samples(0.1);
  const h = svf(whiteNoise(n, Math.round(t0 * 983)), 7000, 0.7, 'high');
  mixInto(mix, shape(h, (t) => env(t, 0.001, 0.035) * 0.5), t0, gain);
}

export function tom(mix: Buf, t0: number, freq: number, gain = 1): void {
  const body = sine(0.6, (t) => freq * (1 + 0.45 * Math.exp(-t / 0.04)), (t) => env(t, 0.002, 0.3));
  const skin = svf(whiteNoise(body.length, Math.round(t0 * 977)), 400, 0.7, 'low');
  for (let i = 0; i < body.length; i++) body[i] += skin[i] * env(i / SR, 0.001, 0.05) * 1.5;
  mixInto(mix, body, t0, gain);
}

export function crash(mix: Buf, t0: number, gain = 1): void {
  const n = samples(2.2);
  const hi = svf(whiteNoise(n, Math.round(t0 * 971)), 3500, 0.7, 'high');
  const ring = svf(whiteNoise(n, Math.round(t0 * 967)), 5000, 2, 'band');
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    hi[i] = hi[i] * env(t, 0.002, 1.4) * 0.5 + ring[i] * env(t, 0.002, 0.8) * 0.6;
  }
  mixInto(mix, hi, t0, gain);
}

/** Filtered noise sweeping upward over `dur` seconds, for builds into a downbeat. */
export function riser(mix: Buf, t0: number, dur: number, gain = 1): void {
  const n = samples(dur);
  const r = svf(whiteNoise(n, Math.round(t0 * 953)), (t) => 300 * (5000 / 300) ** (t / dur), 2, 'band');
  mixInto(mix, shape(r, (t) => (t / dur) ** 2 * 2), t0, gain);
}

export function bass(mix: Buf, t0: number, dur: number, midi: number, gain = 1): void {
  const sec = dur + 0.08;
  const hz = midiHz(midi);
  const osc = saw(sec, hz);
  const sub = sine(sec, hz);
  for (let i = 0; i < osc.length; i++) osc[i] = osc[i] * 0.7 + sub[i] * 0.6;
  const f = svf(osc, (t) => 180 + 1400 * Math.exp(-t / 0.07), 0.9, 'low');
  mixInto(mix, shape(f, (t) => Math.min(1, t / 0.004) * (t < dur ? 1 : Math.max(0, 1 - (t - dur) / 0.06))), t0, gain);
}

/** Detuned saw chord with a slow attack and release. */
export function pad(mix: Buf, t0: number, dur: number, notes: number[], gain = 1): void {
  const sec = dur + 0.7;
  const sum = new Float32Array(samples(sec));
  notes.forEach((m, ni) => {
    [-8, 0, 8].forEach((cents, vi) => {
      const v = saw(sec, midiHz(m) * 2 ** (cents / 1200), (ni * 0.37 + vi * 0.21) % 1);
      for (let i = 0; i < v.length; i++) sum[i] += v[i];
    });
  });
  const f = svf(sum, 1300, 0.7, 'low');
  const amp = (t: number) => Math.min(1, t / 0.35) * (t < dur ? 1 : Math.max(0, 1 - (t - dur) / 0.7));
  mixInto(mix, shape(f, amp), t0, gain / (notes.length * 3));
}

/** Brass section: bright attack, then a vibrato that fades in on held notes. */
export function brass(mix: Buf, t0: number, dur: number, notes: number[], gain = 1): void {
  const sec = dur + 0.25;
  const sum = new Float32Array(samples(sec));
  notes.forEach((m, ni) => {
    [-5, 5].forEach((cents, vi) => {
      const hz = midiHz(m) * 2 ** (cents / 1200);
      const vib = (t: number) => hz * (1 + 0.004 * Math.sin(TAU * 5.5 * t) * Math.min(1, Math.max(0, (t - 0.25) / 0.3)));
      const v = saw(sec, vib, (ni * 0.29 + vi * 0.5) % 1);
      for (let i = 0; i < v.length; i++) sum[i] += v[i];
    });
  });
  const cutoff = (t: number) => 500 + 2700 * (t < 0.06 ? t / 0.06 : 0.65 + 0.35 * Math.exp(-(t - 0.06) / 0.2));
  const f = svf(sum, cutoff, 0.8, 'low');
  const amp = (t: number) => Math.min(1, t / 0.03) * (t < dur ? 1 : Math.max(0, 1 - (t - dur) / 0.25));
  mixInto(mix, shape(f, amp), t0, gain / Math.sqrt(notes.length * 2));
}
