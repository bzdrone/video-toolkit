// How Wheels Up draws the jet at height and the driver on foot: shared by the
// 2D video and its sprite sheets, so a game built from the sheets places the
// jet's shadow and scales the jet the way the video does.

import {SUN} from '../topdown/town';

/** The jet's shadow falls this far away (world units) at cruising height. */
export const JET_SHADOW_REACH = 420;

/** Scale of the jet as it climbs towards the camera: 1 on the ground, 2.15 at cruising height. */
export const jetScale = (alt: number) => 1 + alt * 1.15;

/**
 * Where the jet's ground shadow goes at altitude `alt` (0..1) and bank `bank`:
 * its offset from the jet in world units, the squash across the wings
 * (`scale(1 squash)` in the jet's frame) and its opacity.
 */
export const jetShadow = (alt: number, bank: number) => {
  const h = 6 + alt * JET_SHADOW_REACH;
  return {x: SUN.x * h, y: SUN.y * h, squash: Math.cos(bank * 1.25), opacity: 0.32 * (1 - alt * 0.55)};
};

/** The driver: shirt and hair colours for `Person`, drawn this much larger than a pedestrian. */
export const DRIVER = {shirt: '#e9e4d4', hair: '#2a1d14', scale: 1.8};
