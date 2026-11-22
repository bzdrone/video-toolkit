// Small animation helpers: keyframe interpolation, colour blending, easing and
// a spring. Pure functions of their inputs, so any frame renders on its own.

export type Easing = (u: number) => number;

export const ease = {
  linear: (u: number) => u,
  outCubic: (u: number) => 1 - (1 - u) ** 3,
  inOutCubic: (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2),
};

/** Piecewise-linear map from `input` keys to `output` keys, clamped at both ends. */
export function interpolate(x: number, input: number[], output: number[], easing: Easing = ease.linear): number {
  if (x <= input[0]) return output[0];
  const last = input.length - 1;
  if (x >= input[last]) return output[last];
  let i = 0;
  while (x > input[i + 1]) i++;
  const u = easing((x - input[i]) / (input[i + 1] - input[i]));
  return output[i] + (output[i + 1] - output[i]) * u;
}

const parseHex = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

/** Blend between `#rrggbb` colours at the given keys. */
export function interpolateColors(x: number, input: number[], colors: string[]): string {
  const rgb = colors.map(parseHex);
  const channel = (c: number) => Math.round(interpolate(x, input, rgb.map((v) => v[c])));
  return `rgb(${channel(0)},${channel(1)},${channel(2)})`;
}

/** Damped spring from 0 towards 1, sampled at `frame`. */
export function spring(
  frame: number,
  fps: number,
  {damping = 10, stiffness = 100, mass = 1}: {damping?: number; stiffness?: number; mass?: number} = {},
): number {
  if (frame <= 0) return 0;
  const steps = 8;
  const dt = 1 / fps / steps;
  let x = 0;
  let v = 0;
  for (let i = 0; i < frame * steps; i++) {
    const a = (-stiffness * (x - 1) - damping * v) / mass;
    v += a * dt;
    x += v * dt;
  }
  return x;
}
