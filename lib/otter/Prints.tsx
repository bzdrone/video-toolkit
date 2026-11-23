// Prints for the host's tee, drawn on the chest. Each fits a box of about
// 150 x 130 centred on (0, -30) in Otter's local units. All original, simple
// shapes; no logos or marks from real products. His one strong design opinion
// is that every game needs more (in-game) explosions, so several prints are
// game explosions.

import type {FC} from 'react';
import {FONT, FONT_WEIGHT} from '../text';

export type Print =
  | 'boom'
  | 'pixel-boom'
  | 'shake'
  | 'more-explosions'
  | 'dpad'
  | 'heart'
  | 'fireball'
  | 'gunship'
  | 'gunship-tilt'
  | 'tank'
  | 'rocket'
  | 'shooter'
  | 'controller'
  | 'sprite';

/** Round 4 prints sit a little higher on the chest than the later ones. */
const HIGH: Print[] = ['boom', 'pixel-boom', 'shake', 'more-explosions', 'dpad', 'heart'];

/*
 * Round 5 prints take their look from the series' own game explosions (the
 * battle video's art/Effects.tsx): clustered round puffs running white-hot to
 * orange to dark red to smoke, spinning debris and gold spark streaks, under a
 * dusk sky. Redrawn here as still prints; a still doesn't import from a video.
 */
const FIRE = {core: '#fff7d6', yellow: '#ffd166', orange: '#ff8c2e', red: '#9c3a22', smoke: '#6a5550', smokeDark: '#57463f'};

const puff = (x: number, y: number, r: number, fill: string, key: string) => <circle key={key} cx={x} cy={y} r={r} fill={fill} />;

/** A frozen moment of an in-game explosion, in the battle video's style. */
const Fireball: FC = () => (
  <g>
    {[0, 40, 80, 125, 165, 205, 250, 290, 330].map((a, i) => {
      const t = (a * Math.PI) / 180;
      const r0 = 62 + (i % 3) * 6;
      const r1 = r0 + 18 + (i % 2) * 8;
      return (
        <path
          key={`s${a}`}
          d={`M ${r0 * Math.sin(t)} ${-36 - r0 * Math.cos(t)} L ${r1 * Math.sin(t)} ${-36 - r1 * Math.cos(t)}`}
          stroke="#ffd27a"
          strokeWidth={4}
          strokeLinecap="round"
        />
      );
    })}
    {puff(-30, -80, 24, FIRE.smokeDark, 'a')}
    {puff(10, -90, 28, FIRE.smoke, 'b')}
    {puff(42, -74, 22, FIRE.smokeDark, 'c')}
    {puff(-46, -44, 24, FIRE.red, 'd')}
    {puff(42, -40, 25, FIRE.red, 'e')}
    {puff(-4, -64, 28, FIRE.red, 'f')}
    {puff(-24, -30, 27, FIRE.orange, 'g')}
    {puff(24, -26, 25, FIRE.orange, 'h')}
    {puff(2, -48, 26, FIRE.orange, 'i')}
    {puff(-8, -26, 21, FIRE.yellow, 'j')}
    {puff(14, -38, 17, FIRE.yellow, 'k')}
    {puff(0, -30, 12, FIRE.core, 'l')}
    {[
      [-70, -70, 20],
      [66, -88, 55],
      [74, -20, 10],
      [-64, 0, 70],
      [-18, -104, 35],
    ].map(([x, y, r]) => (
      <rect key={`d${x}`} x={-6} y={-6} width={12} height={12} fill="#1c1414" stroke="#ffd27a" strokeWidth={1.5} transform={`translate(${x} ${y}) rotate(${r})`} />
    ))}
  </g>
);

/** The series' signature shot: a gunship silhouette crossing a dusk sun, with smoke rising below. */
const HELI_BODY =
  'M 152 8 C 150 -6 140 -14 124 -18 L 96 -24 L 42 -30 L 10 -34 C -10 -36 -30 -34 -44 -28 L -190 -14 L -200 -14 L -214 -56 L -228 -56 L -222 -8 L -200 4 L -60 10 C -40 22 20 30 72 28 C 112 26 142 20 152 8 Z';

const Gunship: FC = () => (
  <g>
    <circle cx={0} cy={-40} r={60} fill={ORANGE} />
    <circle cx={0} cy={-52} r={44} fill={GOLD} />
    {[
      [-12, 3],
      [2, 5],
      [14, 7],
    ].map(([y, h]) => (
      <rect key={y} x={-62} y={-40 + y} width={124} height={h} fill="#3b3f46" />
    ))}
    {puff(34, 10, 14, FIRE.smoke, 'p1')}
    {puff(46, -4, 11, FIRE.smokeDark, 'p2')}
    {puff(26, 22, 10, FIRE.orange, 'p3')}
    <g transform="translate(-4 -54) scale(0.42)">
      <path d={HELI_BODY} fill="#1d1f24" />
      <path d="M -30 -33 C -24 -54 36 -56 48 -34 Z" fill="#1d1f24" />
      <rect x={8} y={-66} width={8} height={14} fill="#1d1f24" />
      <rect x={-170} y={-70} width={360} height={7} rx={3} fill="#1d1f24" />
      <path d="M -10 28 L -10 40 M 60 28 L 60 40" stroke="#1d1f24" strokeWidth={8} />
    </g>
  </g>
);

const CHALK = '#ece3cf';
const GOLD = '#f2c14e';
const ORANGE = '#e8803a';
const RED = '#d9483b';
const INK = '#2a1c16';

/** Pixel art from rows of characters; `colors` maps each character to a fill ('.' is empty). */
const Pixels: FC<{rows: string[]; cell: number; colors: Record<string, string>; cx: number; cy: number}> = ({rows, cell, colors, cx, cy}) => {
  const x0 = cx - (rows[0].length * cell) / 2;
  const y0 = cy - (rows.length * cell) / 2;
  return (
    <g>
      {rows.flatMap((row, r) =>
        [...row].map((ch, c) =>
          colors[ch] ? <rect key={`${r}-${c}`} x={x0 + c * cell} y={y0 + r * cell} width={cell + 0.5} height={cell + 0.5} fill={colors[ch]} /> : null,
        ),
      )}
    </g>
  );
};

/** A spiky starburst polygon centred on (cx, cy). */
const burst = (cx: number, cy: number, points: number, outer: number, inner: number, turn = 0) =>
  Array.from({length: points * 2}, (_, i) => {
    const a = ((i * 180) / points + turn) * (Math.PI / 180);
    const r = i % 2 === 0 ? outer : inner;
    return `${(cx + r * Math.sin(a)).toFixed(1)},${(cy - r * Math.cos(a)).toFixed(1)}`;
  }).join(' ');

/** A comic-book explosion with BOOM across it. */
const Boom: FC = () => (
  <g>
    <polygon points={burst(0, -30, 12, 76, 46, 8)} fill={GOLD} />
    <polygon points={burst(0, -30, 12, 54, 32)} fill={ORANGE} />
    <text x={0} y={-20} fill={INK} fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={27} textAnchor="middle" transform="rotate(-8 0 -30)">
      BOOM
    </text>
  </g>
);

const PixelBoom: FC = () => (
  <Pixels
    cx={0}
    cy={-30}
    cell={14}
    colors={{Y: GOLD, O: ORANGE, R: RED, W: '#fff3d6'}}
    rows={['....Y....', '.Y..O..Y.', '..OOROO..', '.ORRYRRO.', 'YORYWYROY', '.ORRYRRO.', '..OOROO..', '.Y..O..Y.', '....Y....']}
  />
);

/** Screen shake, the game-feel trick that comes with every good in-game explosion. */
const ScreenShake: FC = () => (
  <g fontFamily={FONT} fontWeight={FONT_WEIGHT} textAnchor="middle" fontSize={30}>
    <text x={-7} y={-34} fill={RED} fillOpacity={0.55}>
      SCREEN
    </text>
    <text x={6} y={-38} fill={GOLD} fillOpacity={0.55}>
      SCREEN
    </text>
    <text x={0} y={-36} fill={CHALK}>
      SCREEN
    </text>
    <text x={-7} y={4} fill={RED} fillOpacity={0.55}>
      SHAKE
    </text>
    <text x={6} y={0} fill={GOLD} fillOpacity={0.55}>
      SHAKE
    </text>
    <text x={0} y={2} fill={CHALK}>
      SHAKE
    </text>
    <path d="M -78 -66 L -66 -60 M -80 -20 L -68 -24 M 78 -62 L 66 -56 M 80 -14 L 68 -20" stroke={CHALK} strokeWidth={4} strokeLinecap="round" />
  </g>
);

/** His design note for every game, with the footnote that keeps it in the game. */
const MoreExplosions: FC = () => (
  <g fontFamily={FONT} fontWeight={FONT_WEIGHT} textAnchor="middle">
    <polygon points={burst(0, -34, 10, 84, 60, 4)} fill={RED} />
    <text x={0} y={-44} fill={CHALK} fontSize={21}>
      NEEDS MORE
    </text>
    <text x={0} y={-18} fill={GOLD} fontSize={21}>
      EXPLOSIONS*
    </text>
    <text x={0} y={46} fill={CHALK} fontFamily="Arial, Helvetica, sans-serif" fontWeight={700} fontSize={13}>
      *in the game
    </text>
  </g>
);

/** A plain cross pad and two round buttons: a generic controller, no particular brand. */
const DPad: FC = () => (
  <g transform="translate(0 -40) scale(0.8) translate(0 40)">
    <rect x={-65} y={-86} width={30} height={84} rx={6} fill={CHALK} />
    <rect x={-92} y={-59} width={84} height={30} rx={6} fill={CHALK} />
    <circle cx={-50} cy={-44} r={8} fill="#3b3f46" />
    <circle cx={34} cy={-24} r={17} fill={RED} />
    <circle cx={70} cy={-56} r={17} fill={GOLD} />
  </g>
);

const Heart: FC = () => (
  <Pixels
    cx={0}
    cy={-30}
    cell={15}
    colors={{X: RED, o: '#f3b0a2'}}
    rows={['.XX.XX.', 'XoXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...']}
  />
);

/*
 * Round 6 prints: bold silhouettes and high-contrast shapes that still read
 * in the narrow strip of tee showing between open jacket fronts (about 110
 * units wide here). Silhouettes read; clusters of puffs don't.
 */

const SIL = '#1d1f24';

/** The dusk sun with horizon stripes, shared by the gunship and tank prints. */
const DuskSun: FC<{cy?: number; r?: number}> = ({cy = -34, r = 54}) => (
  <g>
    <circle cx={0} cy={cy} r={r} fill={ORANGE} />
    <circle cx={0} cy={cy - r * 0.22} r={r * 0.74} fill={GOLD} />
    {[
      [0.2, 3],
      [0.42, 5],
      [0.64, 7],
    ].map(([f, h]) => (
      <rect key={f} x={-r - 2} y={cy + r * f} width={r * 2 + 4} height={h} fill="#3b3f46" />
    ))}
  </g>
);

const GunshipSilhouette: FC = () => (
  <g>
    <path d={HELI_BODY} fill={SIL} />
    <path d="M -30 -33 C -24 -54 36 -56 48 -34 Z" fill={SIL} />
    <rect x={8} y={-66} width={8} height={14} fill={SIL} />
    <rect x={-170} y={-70} width={360} height={7} rx={3} fill={SIL} />
    <path d="M -10 28 L -10 40 M 60 28 L 60 40" stroke={SIL} strokeWidth={8} />
    <rect x={40} y={14} width={44} height={12} rx={5} fill={SIL} />
  </g>
);

/** The gunship nose-down in an attack run, with speed lines streaming off the tail. */
const GunshipTilt: FC = () => (
  <g>
    <DuskSun />
    <g transform="translate(4 -46) rotate(14) scale(0.4)">
      <GunshipSilhouette />
    </g>
    <path d="M -58 -80 L -36 -75 M -60 -64 L -42 -60 M -54 -48 L -38 -45" stroke={CHALK} strokeWidth={5} strokeLinecap="round" />
  </g>
);

/** A tank on the horizon against the dusk sun, firing. */
const Tank: FC = () => (
  <g>
    <DuskSun />
    <rect x={-60} y={-2} width={120} height={6} fill={SIL} />
    <g fill={SIL}>
      <path d="M -50 -2 L -44 -18 L 44 -18 L 52 -2 Z" />
      <path d="M -40 -18 L -34 -30 L 30 -30 L 36 -18 Z" />
      <path d="M -18 -30 C -16 -46 18 -46 20 -30 Z" />
      <rect x={14} y={-44} width={36} height={7} rx={3} transform="rotate(-14 16 -40)" />
    </g>
    <polygon points={burst(52, -54, 7, 13, 5)} fill={GOLD} />
    <circle cx={52} cy={-54} r={4} fill="#fff3d6" />
  </g>
);

/** A rocket climbing on a diagonal, flame and smoke trailing. */
const Rocket: FC = () => (
  <g transform="translate(0 -30) scale(1.3) rotate(35) translate(0 30)">
    {[
      [0, 52, 15],
      [-10, 72, 12],
      [8, 88, 10],
    ].map(([x, y, r]) => (
      <circle key={y} cx={x} cy={-30 + y} r={r} fill={CHALK} fillOpacity={0.85} />
    ))}
    <path d="M -10 2 Q 0 40 10 2 Z" fill={ORANGE} />
    <path d="M -5 2 Q 0 24 5 2 Z" fill={GOLD} />
    <path d="M -16 -10 L -26 8 L -10 2 Z M 16 -10 L 26 8 L 10 2 Z" fill={RED} />
    <path d="M -13 2 L -13 -62 Q 0 -96 13 -62 L 13 2 Z" fill={CHALK} />
    <path d="M -13 -62 Q 0 -96 13 -62 Z" fill={RED} />
    <circle cx={0} cy={-46} r={6} fill="#4fa8a0" />
  </g>
);

/** An arcade space shooter: a ship firing up at a diamond-shaped enemy. */
const Shooter: FC = () => (
  <g transform="translate(0 -40) scale(1.3) translate(0 40)">
    {[
      [-46, -96],
      [40, -100],
      [-30, -6],
      [48, -20],
      [-52, -48],
    ].map(([x, y]) => (
      <rect key={`${x}`} x={x} y={y} width={4} height={4} fill={CHALK} />
    ))}
    <path d="M 0 -104 L 18 -86 L 0 -68 L -18 -86 Z" fill={RED} />
    <path d="M 0 -96 L 8 -86 L 0 -76 L -8 -86 Z" fill={GOLD} />
    <rect x={-3} y={-58} width={6} height={16} rx={3} fill={GOLD} />
    <rect x={-3} y={-36} width={6} height={12} rx={3} fill={GOLD} fillOpacity={0.6} />
    <path d="M 0 -18 L 26 22 L 8 16 L 0 26 L -8 16 L -26 22 Z" fill={CHALK} />
    <path d="M 0 -4 L 6 10 L -6 10 Z" fill="#4fa8a0" />
    <path d="M -6 24 L 0 38 L 6 24 Z" fill={ORANGE} />
  </g>
);

/** A chunky controller silhouette with the cross pad and buttons cut out. Generic, no brand. */
const Controller: FC = () => (
  <g transform="translate(0 -30) scale(0.66) translate(0 30)">
    <path
      d="M -46 -60 L 46 -60 C 70 -60 80 -44 84 -22 C 88 0 82 14 68 14 C 56 14 50 0 40 -8 L -40 -8 C -50 0 -56 14 -68 14 C -82 14 -88 0 -84 -22 C -80 -44 -70 -60 -46 -60 Z"
      fill={CHALK}
    />
    <rect x={-54} y={-48} width={12} height={34} rx={3} fill="#3b3f46" />
    <rect x={-65} y={-37} width={34} height={12} rx={3} fill="#3b3f46" />
    <circle cx={42} cy={-40} r={8} fill={RED} />
    <circle cx={58} cy={-26} r={8} fill={GOLD} />
    <rect x={-12} y={-36} width={10} height={5} rx={2} fill="#3b3f46" />
    <rect x={4} y={-36} width={10} height={5} rx={2} fill="#3b3f46" />
  </g>
);

/** The host himself as an 8x8 sprite. */
const Sprite: FC = () => (
  <Pixels
    cx={0}
    cy={-34}
    cell={13}
    colors={{B: '#a06a44', D: '#7a4e32', C: '#efdcbc', E: '#1d1410', N: '#1d1410', G: GOLD}}
    rows={['.D....D.', 'DBBBBBBD', 'BGGBBGGB', 'BEGBBEGB', 'BCCNNCCB', 'BCCCCCCB', '.CCCCCC.', '..CCCC..']}
  />
);

/** The print, enlarged to fill the chest (centred a little lower than the box it was drawn in). */
export const TeePrint: FC<{print: Print; scale?: number}> = ({print, scale = 1.35}) => (
  <g transform={`translate(0 ${HIGH.includes(print) ? -12 : 10}) scale(${scale}) translate(0 30)`}>
    <PrintArt print={print} />
  </g>
);

const PrintArt: FC<{print: Print}> = ({print}) => {
  switch (print) {
    case 'boom':
      return <Boom />;
    case 'pixel-boom':
      return <PixelBoom />;
    case 'shake':
      return <ScreenShake />;
    case 'more-explosions':
      return <MoreExplosions />;
    case 'dpad':
      return <DPad />;
    case 'heart':
      return <Heart />;
    case 'fireball':
      return <Fireball />;
    case 'gunship':
      return <Gunship />;
    case 'gunship-tilt':
      return <GunshipTilt />;
    case 'tank':
      return <Tank />;
    case 'rocket':
      return <Rocket />;
    case 'shooter':
      return <Shooter />;
    case 'controller':
      return <Controller />;
    case 'sprite':
      return <Sprite />;
  }
};
