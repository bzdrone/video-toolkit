// The poster palette and the shared halftone patterns.

import type {FC} from 'react';

export const C = {
  cream: '#efe3c6',
  creamLight: '#f8f0dc',
  creamDark: '#d8c49a',
  dust: '#c2aa7c',
  ink: '#1c2236',
  navy: '#1f2b4a',
  navyDeep: '#141b31',
  navyLight: '#33436a',
  teal: '#2a9d8f',
  tealDark: '#1d6b62',
  tealLight: '#86d3c5',
  red: '#d1453b',
  redDark: '#8e2a24',
  redLight: '#f08a6c',
  amber: '#f4a630',
  amberLight: '#ffd682',
  white: '#fbf6ea',
};

/** Outline width for hardware, in world units. */
export const LINE = 5;

/**
 * Halftone dot patterns. `dots-<name>` patterns are in user space, so in the
 * world they scale with the camera like the rest of the art.
 */
export const Halftones: FC = () => (
  <>
    {(
      [
        ['dots-ink', C.ink, 3.2, 12],
        ['dots-ink-fine', C.ink, 2, 9],
        ['dots-cream', C.creamLight, 2.6, 11],
        ['dots-navy', C.navyLight, 3, 14],
        ['dots-red', C.redDark, 2.6, 10],
        ['dots-teal', C.tealDark, 2.4, 10],
        ['dots-amber', C.amber, 3, 12],
      ] as const
    ).map(([id, fill, r, step]) => (
      <pattern key={id} id={id} width={step} height={step} patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
        <circle cx={step / 2} cy={step / 2} r={r} fill={fill} />
      </pattern>
    ))}
  </>
);
