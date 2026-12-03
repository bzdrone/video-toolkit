// World points to screen pixels with the same maths as Godot's Camera3D, so a
// video's HUD lines up with the 3D frames. World points are x east, y south,
// h up, in world units; Godot's axes are (x, h, y).

export type P3 = {x: number; y: number; h: number};
/** A camera at `pos` looking at `look`, with a vertical field of view in degrees. */
export type Cam = {pos: P3; look: P3; fov: number};
export type Screen = {x: number; y: number; depth: number};

type G = [number, number, number];
const g = (p: P3): G => [p.x, p.h, p.y];
const sub = (a: G, b: G): G => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: G, b: G) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: G, b: G): G => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: G): G => {
  const l = Math.hypot(...a);
  return [a[0] / l, a[1] / l, a[2] / l];
};

/** Projects world points to the screen exactly as Godot's Camera3D does (looking_at, vertical FOV). */
export function projector(cam: Cam, width: number, height: number): (p: P3) => Screen {
  const pos = g(cam.pos);
  const z = norm(sub(pos, g(cam.look)));
  const x = norm(cross([0, 1, 0], z));
  const y = cross(z, x);
  const k = height / 2 / Math.tan(((cam.fov / 2) * Math.PI) / 180);
  return (p) => {
    const d = sub(g(p), pos);
    const depth = -dot(d, z);
    return {x: width / 2 + (dot(d, x) / depth) * k, y: height / 2 - (dot(d, y) / depth) * k, depth};
  };
}

/** Screen pixels per world unit at a given depth. */
export function pixelsPerUnit(cam: Cam, height: number, depth: number): number {
  return height / 2 / Math.tan(((cam.fov / 2) * Math.PI) / 180) / Math.max(1, depth);
}
