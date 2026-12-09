// The rally's three stages, each laid out in its own corner of one world: the
// road as a route with rounded corners, its surface and width, the finish
// line, and the scenery the art places along it. Stage 4 (mud) is only on the
// end card.

import {route, type Pt, type Route, type RoutePt} from '../../lib/route';

export type Surface = 'tarmac' | 'gravel' | 'mud' | 'ice';

export type Stage = {
  n: 1 | 2 | 3;
  surface: Surface;
  /** Half the road's width, in world units (the car is 20 wide). */
  half: number;
  points: RoutePt[];
  route: Route;
  /** Distance along the route of the finish line. */
  finishD: number;
};

const shift = (o: Pt, pts: RoutePt[]): RoutePt[] => pts.map((p) => ({...p, x: p.x + o.x, y: p.y + o.y}));

function stage(n: Stage['n'], surface: Surface, half: number, origin: Pt, pts: RoutePt[], finish: Pt): Stage {
  const points = shift(origin, pts);
  const r = route(points);
  return {n, surface, half, points, route: r, finishD: r.nearest({x: finish.x + origin.x, y: finish.y + origin.y})};
}

/** Stage 1, tarmac: a fast S-bend through a village to the finish. */
export const TARMAC = stage(
  1,
  'tarmac',
  36,
  {x: 0, y: 0},
  [
    {x: -2400, y: 0},
    {x: -600, y: 0, r: 900},
    {x: 0, y: 450, r: 900},
    {x: 1800, y: 450},
  ],
  {x: 420, y: 450},
);

/** Stage 2, gravel: a left-right pair of bends through pine woods. */
export const GRAVEL = stage(
  2,
  'gravel',
  32,
  {x: 0, y: 6000},
  [
    {x: -2400, y: 0},
    {x: -500, y: 0, r: 800},
    {x: 100, y: -600, r: 800},
    {x: 1800, y: -600},
  ],
  {x: 760, y: -600},
);

/**
 * Stage 3, ice: down a mountain pass. Two tight switchbacks (a right, then a
 * left), a long sweep past the checkpoint, and out across a frozen lake to the
 * finish.
 */
const B1 = {x: -700, y: 0};
const B2 = {x: -700, y: 540};
const S1 = {x: 60, y: 540};
const S2 = {x: S1.x + Math.cos(0.62) * 640, y: S1.y + Math.sin(0.62) * 640};
const LAKE_HEADING = 0.16;
const FINISH = {x: S2.x + Math.cos(LAKE_HEADING) * 620, y: S2.y + Math.sin(LAKE_HEADING) * 620};
export const ICE_ORIGIN = {x: 0, y: 12000};
export const ICE = stage(
  3,
  'ice',
  34,
  ICE_ORIGIN,
  [
    {x: -2400, y: 0},
    {...B1, r: 200},
    {...B2, r: 200},
    {...S1, r: 760},
    {...S2, r: 900},
    {x: S2.x + Math.cos(LAKE_HEADING) * 2400, y: S2.y + Math.sin(LAKE_HEADING) * 2400},
  ],
  FINISH,
);

/** The corners of the ice stage in world coordinates, for the script and the art. */
export const ICE_CORNERS = {
  b1: {x: B1.x + ICE_ORIGIN.x, y: B1.y + ICE_ORIGIN.y},
  b2: {x: B2.x + ICE_ORIGIN.x, y: B2.y + ICE_ORIGIN.y},
  s1: {x: S1.x + ICE_ORIGIN.x, y: S1.y + ICE_ORIGIN.y},
  s2: {x: S2.x + ICE_ORIGIN.x, y: S2.y + ICE_ORIGIN.y},
};

/** The frozen lake the last straight crosses: an ellipse, rotated to lie along the road. */
export const LAKE = {
  x: ICE_CORNERS.s2.x + Math.cos(LAKE_HEADING) * 520,
  y: ICE_CORNERS.s2.y + Math.sin(LAKE_HEADING) * 520 + 30,
  rx: 1100,
  ry: 480,
  angle: LAKE_HEADING,
};

export const STAGES = [TARMAC, GRAVEL, ICE] as const;

/** A point beside the road: `side` > 0 is left of the direction of travel, in world units from the centre line. */
export function beside(s: Stage, d: number, side: number): Pt & {heading: number} {
  const p = s.route.at(d);
  return {x: p.x + Math.sin(p.heading) * side, y: p.y - Math.cos(p.heading) * side, heading: p.heading};
}
