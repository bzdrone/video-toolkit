// Wheels Up's world colours: Town sweep's ground and roads, plus the scrub,
// the base, the runway, the coast and the fields. Shared by the 2D video's
// art and the 3D video's models.

import {TOWN_COLORS} from '../topdown/town';

export const C = {
  ...TOWN_COLORS,
  scrub: '#a59f63',
  scrubDark: '#918b53',
  scrubLight: '#b8b277',
  baseGrass: '#93a05c',
  concrete: '#bdb9ad',
  concreteLine: '#a6a296',
  runway: '#43464d',
  sand: '#e2d3a4',
  sea: '#3f87b8',
  seaDeep: '#336f9b',
  fence: '#d7d8d4',
  taxiLine: '#e8c33a',
  fields: ['#b9a860', '#8fa457', '#c7b878', '#a3934f'],
};
