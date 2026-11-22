// Sound effects that more than one video uses. Each returns a normalized mono
// buffer at SAMPLE_RATE; seeds make variations repeatable.

import {SAMPLE_RATE, TAU, crackle, env, normalize, samples, shape, sine, softClip, svf, whiteNoise, type Buf} from './dsp';

const SR = SAMPLE_RATE;

/**
 * An explosion: a low thump, a bright blast, a rolling roar and crackle.
 * `scale` stretches the roar and crackle (1 = a shell hitting, 2.4 = a building
 * going up); above 1, debris rains down afterwards.
 */
export function explosion(sec: number, scale: number, seed: number): Buf {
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
