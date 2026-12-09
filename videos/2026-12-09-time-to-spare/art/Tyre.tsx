// A rally tyre seen from the side, for the shop and the HUD: a white rim and
// a tread that tells the four kinds apart at a glance. Street tyres have fine
// ribs, gravel tyres chunky blocks, mud tyres deep chevron lugs, and spiked
// tyres blocks with steel studs standing out of them. Drawn centred on the
// origin at radius `r`; `studs` (0..1) fills the studs in, for the shop's
// close-up; `spin` turns the wheel, in degrees.

import type {FC, ReactElement} from 'react';
import type {Tyre} from '../timeline';

const RUBBER = '#22242a';
const RUBBER_LIGHT = '#3a3d45';
const RIM = '#ece9e1';
const RIM_DARK = '#9d9a92';
const STEEL = '#dfe4ea';

export const TyreArt: FC<{kind: Tyre; r: number; studs?: number; spin?: number}> = ({kind, r, studs = 1, spin = 0}) => {
  const tread: ReactElement[] = [];
  const studMarks: ReactElement[] = [];
  const outer = r;
  const inner = r * 0.8;
  const n = kind === 'street' ? 48 : kind === 'gravel' ? 22 : kind === 'mud' ? 14 : 20;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * 360;
    if (kind === 'street') {
      tread.push(<rect key={k} x={-r * 0.012} y={-outer} width={r * 0.024} height={r * 0.09} fill={RUBBER_LIGHT} transform={`rotate(${a})`} />);
    } else if (kind === 'gravel' || kind === 'spiked') {
      // Blocks standing proud of the carcass.
      const w = r * (kind === 'gravel' ? 0.17 : 0.18);
      tread.push(<rect key={k} x={-w / 2} y={-outer - r * 0.05} width={w} height={r * 0.14} rx={r * 0.02} fill={RUBBER} stroke={RUBBER_LIGHT} strokeWidth={r * 0.012} transform={`rotate(${a})`} />);
    } else {
      // Mud: deep lugs that lean like chevrons.
      tread.push(
        <path
          key={k}
          d={`M${-r * 0.11} ${-outer + r * 0.04} L${-r * 0.02} ${-outer - r * 0.12} L${r * 0.12} ${-outer - r * 0.12} L${r * 0.03} ${-outer + r * 0.04} Z`}
          fill={RUBBER}
          stroke={RUBBER_LIGHT}
          strokeWidth={r * 0.012}
          transform={`rotate(${a})`}
        />,
      );
    }
    if (kind === 'spiked') {
      // Each block carries a stud; in the close-up they go in one by one.
      const shown = studs >= 1 || k / n < studs;
      if (shown) {
        const pop = studs >= 1 ? 1 : Math.min(1, (studs - k / n) * n * 1.5);
        studMarks.push(
          <g key={`s${k}`} transform={`rotate(${a})`}>
            <rect x={-r * 0.018} y={-outer - r * 0.05 - r * 0.07 * pop} width={r * 0.036} height={r * 0.08 * pop + 0.01} rx={r * 0.01} fill={STEEL} stroke="#6c737c" strokeWidth={r * 0.008} />
            <circle cx={0} cy={-outer + r * 0.02} r={r * 0.03} fill={STEEL} stroke="#6c737c" strokeWidth={r * 0.006} />
          </g>,
        );
      }
    }
  }
  const spokes = Array.from({length: 5}, (_, k) => (
    <path
      key={k}
      d={`M${-r * 0.07} ${-r * 0.12} L${-r * 0.1} ${-r * 0.5} L${r * 0.1} ${-r * 0.5} L${r * 0.07} ${-r * 0.12} Z`}
      fill={RIM}
      stroke={RIM_DARK}
      strokeWidth={r * 0.015}
      transform={`rotate(${k * 72})`}
    />
  ));
  return (
    <g transform={`rotate(${spin})`}>
      {tread}
      <circle r={outer} fill={RUBBER} />
      <circle r={outer * 0.97} fill="none" stroke={RUBBER_LIGHT} strokeWidth={r * 0.02} />
      {studMarks}
      <circle r={inner * 0.78} fill="#15161a" />
      <circle r={inner * 0.74} fill="none" stroke={RIM} strokeWidth={r * 0.06} />
      {spokes}
      <circle r={r * 0.14} fill={RIM} stroke={RIM_DARK} strokeWidth={r * 0.02} />
      {Array.from({length: 5}, (_, k) => (
        <circle key={k} cx={Math.cos((k * 72 * Math.PI) / 180) * r * 0.08} cy={Math.sin((k * 72 * Math.PI) / 180) * r * 0.08} r={r * 0.018} fill="#555" />
      ))}
      {/* Light on the top-left shoulder. */}
      <path d={`M${-outer * 0.92} ${-outer * 0.38} A${outer * 0.98} ${outer * 0.98} 0 0 1 ${-outer * 0.38} ${-outer * 0.92}`} fill="none" stroke="#ffffff" strokeOpacity={0.18} strokeWidth={r * 0.05} strokeLinecap="round" />
    </g>
  );
};
