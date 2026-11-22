export type Key = {t: number; v: number};

/**
 * Smooth curve through keyframes: cubic Hermite with Catmull-Rom tangents, so
 * velocity is continuous across keys. Holds the end values outside the range.
 */
export function smoothPath(keys: Key[]): (t: number) => number {
  const n = keys.length;
  const slope = keys.map((_, i) => {
    const a = keys[Math.max(0, i - 1)];
    const b = keys[Math.min(n - 1, i + 1)];
    return (b.v - a.v) / (b.t - a.t);
  });
  return (t) => {
    if (t <= keys[0].t) return keys[0].v;
    if (t >= keys[n - 1].t) return keys[n - 1].v;
    let i = 0;
    while (t > keys[i + 1].t) i++;
    const k0 = keys[i];
    const k1 = keys[i + 1];
    const h = k1.t - k0.t;
    const s = (t - k0.t) / h;
    const s2 = s * s;
    const s3 = s2 * s;
    return (
      (2 * s3 - 3 * s2 + 1) * k0.v +
      (s3 - 2 * s2 + s) * h * slope[i] +
      (-2 * s3 + 3 * s2) * k1.v +
      (s3 - s2) * h * slope[i + 1]
    );
  };
}
