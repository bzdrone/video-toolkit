// Time to Spare's colours: the ground and road of each surface, and the HUD.

import {TOWN_COLORS} from '../../lib/topdown/town';

export const C = {
  ...TOWN_COLORS,
  // Tarmac stage: the village.
  verge: '#b8ad8c',
  kerbRed: '#c8342c',
  // Gravel stage: the woods.
  forest: '#56703a',
  forestDark: '#4b6332',
  forestLight: '#67814a',
  gravel: '#b89c6c',
  gravelDark: '#9a7f52',
  gravelEdge: '#8f7a52',
  rut: '#8d7148',
  stone: '#d4c3a0',
  // Ice stage: the pass and the lake.
  snow: '#eef3f7',
  snowShade: '#d3dfe9',
  snowShadow: '#b9c9d7',
  packed: '#d2e1ec',
  packedDark: '#bdd2e1',
  glaze: '#e8f3fa',
  clearIce: '#a9c9dd',
  lake: '#9cc5dc',
  lakeLight: '#c5e0ee',
  lakeCrack: '#7ea8c2',
  // Mud (the end card's next stage).
  mud: '#6b4a2e',
  mudLight: '#8a6440',
  // HUD.
  ink: '#121720',
  panel: 'rgba(14,19,27,0.8)',
  sand: '#f1ecdf',
  amber: '#ffb020',
  red: '#ff3d33',
  green: '#4fd36b',
  blue: '#1f6fd1',
};

/** Each surface's colour on the HUD chips, the shop and the end-card map. */
export const SURFACE_COLOR = {tarmac: '#4d525b', gravel: '#b89c6c', mud: '#6b4a2e', ice: '#cfe3f0'} as const;
