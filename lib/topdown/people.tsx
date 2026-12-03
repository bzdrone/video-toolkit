// A person seen from above, for sandbox games in the Town sweep look: head,
// shoulders and swinging arms. First drawn for Wheels Up. Facing +x, about 9
// across the shoulders (a car is 46 long); `stride` (0..1, looping) swings
// the arms and feet while running.

import type {FC} from 'react';
import {shade} from '../color';

export const Person: FC<{shirt: string; skin?: string; hair?: string; stride?: number; helmet?: string}> = ({
  shirt,
  skin = '#d9a77c',
  hair = '#3a2a1e',
  stride = 0,
  helmet,
}) => {
  const swing = Math.sin(stride * Math.PI * 2) * 4;
  return (
    <g>
      <ellipse cx={1 + 0.5} cy={1.5} rx={5} ry={6} fill="#000" fillOpacity={0.28} />
      {/* Feet. */}
      <ellipse cx={swing} cy={-2.2} rx={2.2} ry={1.4} fill="#2a2a2e" />
      <ellipse cx={-swing} cy={2.2} rx={2.2} ry={1.4} fill="#2a2a2e" />
      {/* Arms. */}
      <ellipse cx={-swing * 0.8} cy={-5.2} rx={2.4} ry={1.5} fill={skin} />
      <ellipse cx={swing * 0.8} cy={5.2} rx={2.4} ry={1.5} fill={skin} />
      {/* Shoulders and head. */}
      <ellipse cx={0} cy={0} rx={3.2} ry={5.4} fill={shirt} stroke={shade(shirt, -0.45)} strokeWidth={0.6} />
      <circle cx={0.4} cy={0} r={2.7} fill={helmet ?? hair} stroke={shade(helmet ?? hair, -0.4)} strokeWidth={0.5} />
      {!helmet && <circle cx={1.6} cy={0} r={1.2} fill={skin} />}
    </g>
  );
};
