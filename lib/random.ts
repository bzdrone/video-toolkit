// Deterministic pseudo-random helpers. Every visual and audio detail is derived
// from fixed seeds so that renders repeat exactly. This file has no imports so
// the audio generator (plain Node) can load it too.

/** Hash of up to three numbers to a value in [0, 1). */
export function hash(a: number, b = 0, c = 0): number {
  const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453123;
  return s - Math.floor(s);
}

/** Hashed value in [lo, hi). */
export function range(lo: number, hi: number, a: number, b = 0, c = 0): number {
  return lo + (hi - lo) * hash(a, b, c);
}

/** Smooth 1D value noise in [0, 1). */
export function noise(x: number, seed = 0): number {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return hash(i, seed) * (1 - u) + hash(i + 1, seed) * u;
}

/** Seeded sequential generator for long streams such as audio noise. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
