// Audio building blocks: oscillators, seeded noise, filters, envelopes, mixing
// and mastering. Everything works on mono Float32Array buffers at SAMPLE_RATE
// and is deterministic, so a soundtrack renders identically on every run.

import {mkdirSync, writeFileSync} from 'node:fs';
import {dirname} from 'node:path';
import {mulberry32} from '../random';

export const SAMPLE_RATE = 44100;
const SR = SAMPLE_RATE;
export const TAU = Math.PI * 2;

export type Buf = Float32Array;
/** A constant, or a value that changes over time (seconds from the start of the buffer). */
export type Curve = number | ((t: number) => number);

export const samples = (sec: number) => Math.round(sec * SR);
const at = (c: Curve, t: number) => (typeof c === 'number' ? c : c(t));

/* -------------------------------------------------------------- Sources */

export function whiteNoise(n: number, seed: number): Buf {
  const r = mulberry32(seed);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = r() * 2 - 1;
  return out;
}

/** Sine with a time-varying frequency and amplitude. */
export function sine(sec: number, freq: Curve, amp: Curve = 1): Buf {
  const n = samples(sec);
  const out = new Float32Array(n);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    phase += (TAU * at(freq, t)) / SR;
    out[i] = Math.sin(phase) * at(amp, t);
  }
  return out;
}

function polyBlep(p: number, dt: number): number {
  if (p < dt) {
    const x = p / dt;
    return x + x - x * x - 1;
  }
  if (p > 1 - dt) {
    const x = (p - 1) / dt;
    return x * x + x + x + 1;
  }
  return 0;
}

/** Band-limited sawtooth with a time-varying frequency. */
export function saw(sec: number, freq: Curve, phase0 = 0): Buf {
  const n = samples(sec);
  const out = new Float32Array(n);
  let p = phase0;
  for (let i = 0; i < n; i++) {
    const dt = at(freq, i / SR) / SR;
    out[i] = 2 * p - 1 - polyBlep(p, dt);
    p += dt;
    if (p >= 1) p -= 1;
  }
  return out;
}

/**
 * Band-limited pulse wave (the classic chiptune square), made from two saws.
 * `width` is the duty cycle: 0.5 is a square, 0.25 and 0.125 sound thinner.
 */
export function pulse(sec: number, freq: Curve, width = 0.5, phase0 = 0): Buf {
  const a = saw(sec, freq, phase0);
  const b = saw(sec, freq, (phase0 + width) % 1);
  for (let i = 0; i < a.length; i++) a[i] = (a[i] - b[i]) * 0.5;
  return a;
}

/** Sparse random clicks (crackle, debris) between two times. */
export function crackle(n: number, seed: number, from: number, to: number, count: number, decay: number): Buf {
  const r = mulberry32(seed);
  const out = new Float32Array(n);
  for (let k = 0; k < count; k++) {
    const t0 = from + r() * (to - from);
    const amp = (0.3 + r() * 0.7) * Math.exp(-(t0 - from) / decay);
    const start = samples(t0);
    const len = samples(0.002 + r() * 0.006);
    for (let i = 0; i < len && start + i < n; i++) out[start + i] += (r() * 2 - 1) * amp * (1 - i / len);
  }
  return out;
}

/* ------------------------------------------------------- Filters and shaping */

/** Topology-preserving state-variable filter with a time-varying cutoff. */
export function svf(input: Buf, cutoff: Curve, q: number, mode: 'low' | 'band' | 'high'): Buf {
  const out = new Float32Array(input.length);
  const k = 1 / q;
  let ic1 = 0;
  let ic2 = 0;
  for (let i = 0; i < input.length; i++) {
    const fc = Math.min(at(cutoff, i / SR), SR * 0.45);
    const g = Math.tan((Math.PI * fc) / SR);
    const a1 = 1 / (1 + g * (g + k));
    const a2 = g * a1;
    const a3 = g * a2;
    const v3 = input[i] - ic2;
    const v1 = a1 * ic1 + a2 * v3;
    const v2 = ic2 + a2 * ic1 + a3 * v3;
    ic1 = 2 * v1 - ic1;
    ic2 = 2 * v2 - ic2;
    out[i] = mode === 'low' ? v2 : mode === 'band' ? v1 : input[i] - k * v1 - v2;
  }
  return out;
}

/** Linear attack, then exponential decay. */
export function env(t: number, attack: number, decay: number): number {
  if (t < 0) return 0;
  return t < attack ? t / attack : Math.exp(-(t - attack) / decay);
}

/** Multiply a buffer by an envelope function of time (in place). */
export function shape(buf: Buf, amp: (t: number) => number): Buf {
  for (let i = 0; i < buf.length; i++) buf[i] *= amp(i / SR);
  return buf;
}

/** Freeverb-style reverb: parallel damped combs into series allpasses. Returns only the wet signal. */
export function reverb(input: Buf, room = 0.84, damp = 0.25): Buf {
  const out = new Float32Array(input.length);
  for (const len of [1557, 1617, 1491, 1422, 1277, 1356, 1188, 1116]) {
    const buf = new Float32Array(len);
    let idx = 0;
    let store = 0;
    for (let i = 0; i < input.length; i++) {
      const y = buf[idx];
      store = y * (1 - damp) + store * damp;
      buf[idx] = input[i] * 0.015 + store * room;
      out[i] += y;
      idx = (idx + 1) % len;
    }
  }
  for (const len of [556, 441, 341, 225]) {
    const buf = new Float32Array(len);
    let idx = 0;
    for (let i = 0; i < out.length; i++) {
      const b = buf[idx];
      const x = out[i];
      out[i] = -x + b;
      buf[idx] = x + b * 0.5;
      idx = (idx + 1) % len;
    }
  }
  return out;
}

/* ------------------------------------------------------------------- Mixing */

/** Adds `src` into `dst` starting at `atSec`, scaled by `gain`. */
export function mixInto(dst: Buf, src: Buf, atSec: number, gain = 1): void {
  const off = samples(atSec);
  for (let i = 0; i < src.length; i++) {
    const j = off + i;
    if (j >= 0 && j < dst.length) dst[j] += src[i] * gain;
  }
}

/**
 * Adds a looping buffer into `dst`, played back at a speed and volume that can
 * change per output sample (rate 1 = original pitch). Useful for engine and
 * rotor loops that spool up and move relative to the camera.
 */
export function mixLoop(dst: Buf, loop: Buf, control: (sec: number) => {volume: number; rate: number}): void {
  let pos = 0;
  for (let i = 0; i < dst.length; i++) {
    const {volume, rate} = control(i / SR);
    if (volume > 0) {
      const j = Math.floor(pos);
      const frac = pos - j;
      const a = loop[j % loop.length];
      const c = loop[(j + 1) % loop.length];
      dst[i] += (a + (c - a) * frac) * volume;
    }
    pos += rate;
  }
}

export function peak(buf: Buf): number {
  let p = 0;
  for (const v of buf) p = Math.max(p, Math.abs(v));
  return p;
}

export function normalize(buf: Buf, target = 0.89): Buf {
  const p = peak(buf);
  if (p > 0) for (let i = 0; i < buf.length; i++) buf[i] *= target / p;
  return buf;
}

/** Scales the buffer so its overall RMS level is `db` dBFS. */
export function setLoudness(buf: Buf, db: number): Buf {
  let sum = 0;
  for (const v of buf) sum += v * v;
  const rms = Math.sqrt(sum / buf.length);
  const gain = 10 ** (db / 20) / Math.max(1e-9, rms);
  for (let i = 0; i < buf.length; i++) buf[i] *= gain;
  return buf;
}

/**
 * Peak limiter: an envelope follower with instant attack (using a short
 * look-ahead) and a 120 ms release, reducing gain wherever the envelope would
 * exceed the ceiling.
 */
export function limit(buf: Buf, ceiling: number): Buf {
  const look = samples(0.005);
  const release = Math.exp(-1 / (0.12 * SR));
  const out = new Float32Array(buf.length);
  let env = 0;
  for (let i = 0; i < buf.length; i++) {
    let ahead = 0;
    for (let j = i; j < Math.min(buf.length, i + look); j += 8) ahead = Math.max(ahead, Math.abs(buf[j]));
    env = Math.max(ahead, env * release);
    out[i] = buf[i] * Math.min(1, ceiling / Math.max(env, 1e-9));
  }
  return out;
}

export function softClip(buf: Buf, drive: number): Buf {
  const norm = Math.tanh(drive);
  for (let i = 0; i < buf.length; i++) buf[i] = Math.tanh(buf[i] * drive) / norm;
  return buf;
}

/**
 * Final mastering for a full soundtrack: bring the mix to a steady loudness,
 * then let a limiter catch the peaks instead of turning everything down to fit them.
 */
export function master(mix: Buf, loudnessDb = -17): Buf {
  return softClip(limit(setLoudness(mix, loudnessDb), 0.9), 1.1);
}

/** Writes a mono 16-bit PCM WAV. */
export function writeWav(path: string, buf: Buf): void {
  const data = Buffer.alloc(buf.length * 2);
  for (let i = 0; i < buf.length; i++) {
    data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, buf[i])) * 32767), i * 2);
  }
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(SR, 24);
  header.writeUInt32LE(SR * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(data.length, 40);
  mkdirSync(dirname(path), {recursive: true});
  writeFileSync(path, Buffer.concat([header, data]));
}
