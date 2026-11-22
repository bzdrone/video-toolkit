// Text for SVG frames. The font stack matches the font files that
// lib/render/rasterize.tsx loads: Arial Black is the intended face (it reports
// itself as Arial at weight 900), and the rest are fallbacks for systems
// without it. No font files are bundled.

import type {FC, ReactNode} from 'react';

export const FONT = 'Arial Black, Arial, Helvetica, Liberation Sans, DejaVu Sans, sans-serif';
export const FONT_WEIGHT = 900;

export type LabelProps = {
  x: number;
  y: number;
  size: number;
  fill?: string;
  anchor?: 'start' | 'middle' | 'end';
  /** Letter spacing as a fraction of the font size. */
  spacing?: number;
  children: ReactNode;
};

/** Bold text with a soft drop shadow, readable over busy pictures. */
export const Label: FC<LabelProps> = ({x, y, size, fill = '#fff', anchor = 'start', spacing = 0.16, children}) => {
  const common = {fontFamily: FONT, fontWeight: FONT_WEIGHT, fontSize: size, letterSpacing: size * spacing, textAnchor: anchor};
  return (
    <>
      <text x={x + size * 0.06} y={y + size * 0.1} fill="#000" opacity={0.6} {...common}>
        {children}
      </text>
      <text x={x} y={y} fill={fill} {...common}>
        {children}
      </text>
    </>
  );
};
