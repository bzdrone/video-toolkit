// The Holt: the host's home set (shows/the-holt), drawn at 1920x1080. A
// riverbank den with a topic wheel, a TV that plays the short, a pebble shelf
// and a round window onto the river, plus the beats of an episode composed
// as single frames for the storyboard.

import type {FC, ReactNode} from 'react';
import {Otter, type Expression, type Pose} from '../../lib/otter/Otter';
import {FONT, FONT_WEIGHT} from '../../lib/text';

export const W = 1920;
export const H = 1080;
const BODY_FONT = 'Arial, Helvetica, Liberation Sans, DejaVu Sans, sans-serif';

const COL = {
  wall: '#c49468',
  wallDark: '#b28158',
  earth: '#5b3a26',
  wood: '#7a4e32',
  woodLight: '#9a6a44',
  floor: '#8f6140',
  teal: '#2f7f7a',
  tealDark: '#235f5b',
  mustard: '#d59b3a',
  rust: '#c4553f',
  cream: '#efe3c8',
  ink: '#2a1c16',
  screen: '#1d2326',
};

/* ------------------------------------------------------------- topic wheel */

export const WHEEL = {x: 330, y: 500, r: 200};

/** The wheel's wedges: a recurring topic each, shown as a simple icon. */
const TOPICS = ['loop', 'dice', 'level', 'heart', 'gear', 'idea', 'boom', 'chat'] as const;

const TopicIcon: FC<{topic: (typeof TOPICS)[number]}> = ({topic}) => {
  const s = {stroke: COL.ink, strokeWidth: 5, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const};
  switch (topic) {
    case 'loop':
      return (
        <g>
          <path d="M 16 -6 A 17 17 0 1 1 4 -17" {...s} />
          <path d="M -2 -24 L 8 -17 L -2 -10 Z" fill={COL.ink} />
        </g>
      );
    case 'dice':
      return (
        <g>
          <rect x={-17} y={-17} width={34} height={34} rx={6} {...s} />
          {[
            [-8, -8],
            [8, 8],
            [0, 0],
          ].map(([x, y]) => (
            <circle key={`${x}${y}`} cx={x} cy={y} r={3.5} fill={COL.ink} />
          ))}
        </g>
      );
    case 'level':
      return <path d="M -20 16 L -8 16 L -8 4 L 4 4 L 4 -8 L 16 -8 L 16 -20" {...s} />;
    case 'heart':
      return <path d="M 0 16 C -26 -2 -16 -22 0 -10 C 16 -22 26 -2 0 16 Z" fill={COL.ink} />;
    case 'gear':
      return (
        <g>
          <circle cx={0} cy={0} r={11} {...s} />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <rect key={a} x={-3} y={-20} width={6} height={8} fill={COL.ink} transform={`rotate(${a})`} />
          ))}
        </g>
      );
    case 'idea':
      return (
        <g>
          <path d="M -8 8 C -20 -2 -14 -22 0 -22 C 14 -22 20 -2 8 8 Z" {...s} />
          <path d="M -7 14 L 7 14 M -5 20 L 5 20" {...s} />
        </g>
      );
    case 'boom':
      return <polygon points="0,-22 6,-8 21,-10 10,1 18,15 3,10 -6,22 -7,7 -21,8 -11,-3 -18,-15 -4,-10" fill={COL.ink} />;
    case 'chat':
      return <path d="M -20 -14 L 20 -14 L 20 10 L -4 10 L -14 20 L -12 10 L -20 10 Z" {...s} />;
  }
};

/** The topic wheel; `angle` turns it, `spin` (0 to 1) adds motion blur arcs. */
export const TopicWheel: FC<{angle: number; spin?: number}> = ({angle, spin = 0}) => {
  const {x, y, r} = WHEEL;
  const n = TOPICS.length;
  const colors = [COL.teal, COL.mustard, COL.rust, COL.cream];
  const wedge = (i: number) => {
    const a0 = ((i / n) * 360 - 90) * (Math.PI / 180);
    const a1 = (((i + 1) / n) * 360 - 90) * (Math.PI / 180);
    return `M 0 0 L ${r * Math.cos(a0)} ${r * Math.sin(a0)} A ${r} ${r} 0 0 1 ${r * Math.cos(a1)} ${r * Math.sin(a1)} Z`;
  };
  return (
    <g>
      <rect x={x - 14} y={y} width={28} height={330} fill={COL.wood} />
      <circle cx={x} cy={y + 6} r={r + 24} fill="#000" fillOpacity={0.15} />
      <circle cx={x} cy={y} r={r + 22} fill={COL.wood} />
      <g transform={`translate(${x} ${y}) rotate(${angle})`}>
        {TOPICS.map((t, i) => (
          <g key={t}>
            <path d={wedge(i)} fill={colors[i % colors.length]} />
            <g transform={`rotate(${(i + 0.5) * (360 / n)}) translate(0 ${-r * 0.66}) rotate(${-(i + 0.5) * (360 / n)})`}>
              <circle cx={0} cy={0} r={30} fill="#fff" fillOpacity={0.55} />
              <TopicIcon topic={t} />
            </g>
          </g>
        ))}
      </g>
      {spin > 0 &&
        [0.55, 0.75, 0.92].map((f, i) => (
          <path
            key={f}
            d={`M ${x + r * f * Math.cos(-2.2 + i)} ${y + r * f * Math.sin(-2.2 + i)} A ${r * f} ${r * f} 0 0 1 ${x + r * f * Math.cos(-0.9 + i)} ${y + r * f * Math.sin(-0.9 + i)}`}
            stroke="#fff"
            strokeOpacity={0.6 * spin}
            strokeWidth={10}
            fill="none"
            strokeLinecap="round"
          />
        ))}
      {Array.from({length: 16}, (_, i) => {
        const a = (i / 16) * Math.PI * 2;
        return <circle key={i} cx={x + (r + 11) * Math.cos(a)} cy={y + (r + 11) * Math.sin(a)} r={5} fill={COL.mustard} />;
      })}
      <circle cx={x} cy={y} r={30} fill={COL.wood} />
      <circle cx={x} cy={y} r={12} fill={COL.mustard} />
      <path d={`M ${x - 24} ${y - r - 40} L ${x + 24} ${y - r - 40} L ${x} ${y - r + 6} Z`} fill={COL.rust} stroke={COL.ink} strokeWidth={4} strokeLinejoin="round" />
    </g>
  );
};

/* ---------------------------------------------------------------------- TV */

/** The TV's screen, in set coordinates: the zoom into the short lands here. */
export const SCREEN = {x: 1372, y: 500, w: 300, h: 230};

export const TV: FC<{children?: ReactNode; id: string}> = ({children, id}) => {
  const s = SCREEN;
  return (
    <g>
      {/* cabinet */}
      <rect x={1320} y={810} width={480} height={120} rx={12} fill={COL.wood} />
      <rect x={1340} y={830} width={210} height={80} rx={6} fill={COL.woodLight} />
      <rect x={1570} y={830} width={210} height={80} rx={6} fill={COL.woodLight} />
      <path d="M 1340 930 L 1350 990 M 1780 930 L 1770 990" stroke={COL.earth} strokeWidth={14} strokeLinecap="round" />
      {/* aerials */}
      <path d="M 1530 470 L 1460 360 M 1560 470 L 1640 370" stroke={COL.ink} strokeWidth={6} strokeLinecap="round" />
      <circle cx={1460} cy={360} r={9} fill={COL.ink} />
      <circle cx={1640} cy={370} r={9} fill={COL.ink} />
      {/* body */}
      <rect x={1340} y={470} width={440} height={340} rx={38} fill="#000" fillOpacity={0.18} transform="translate(8 10)" />
      <rect x={1340} y={470} width={440} height={340} rx={38} fill={COL.wood} />
      <rect x={1352} y={482} width={416} height={316} rx={30} fill={COL.woodLight} />
      <rect x={s.x - 8} y={s.y - 8} width={s.w + 16} height={s.h + 16} rx={34} fill={COL.ink} />
      <defs>
        <clipPath id={`screen-${id}`}>
          <rect x={s.x} y={s.y} width={s.w} height={s.h} rx={28} />
        </clipPath>
      </defs>
      <g clipPath={`url(#screen-${id})`}>
        <rect x={s.x} y={s.y} width={s.w} height={s.h} fill={COL.screen} />
        {children}
        {Array.from({length: 23}, (_, i) => (
          <rect key={i} x={s.x} y={s.y + i * 10} width={s.w} height={3} fill="#000" fillOpacity={0.12} />
        ))}
        <ellipse cx={s.x + 70} cy={s.y + 40} rx={90} ry={34} fill="#fff" fillOpacity={0.08} />
      </g>
      {/* knobs and speaker */}
      <circle cx={1722} cy={540} r={20} fill={COL.mustard} stroke={COL.ink} strokeWidth={4} />
      <circle cx={1722} cy={600} r={20} fill={COL.mustard} stroke={COL.ink} strokeWidth={4} />
      {[650, 670, 690, 710].map((y) => (
        <path key={y} d={`M 1704 ${y} L 1740 ${y}`} stroke={COL.earth} strokeWidth={5} strokeLinecap="round" />
      ))}
    </g>
  );
};

/* ------------------------------------------------------------------ the set */

const Window: FC = () => (
  <g>
    <defs>
      <linearGradient id="holt-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#a9d4da" />
        <stop offset="1" stopColor="#eef0dc" />
      </linearGradient>
      <clipPath id="holt-window">
        <circle cx={760} cy={250} r={118} />
      </clipPath>
    </defs>
    <g clipPath="url(#holt-window)">
      <rect x={640} y={130} width={240} height={240} fill="url(#holt-sky)" />
      <path d="M 640 300 Q 700 288 760 300 T 880 300 L 880 370 L 640 370 Z" fill="#4f8fa0" />
      <path d="M 640 316 Q 700 306 760 316 T 880 316" stroke="#d8eef0" strokeWidth={4} fill="none" />
      {[660, 676, 690, 836, 852].map((x, i) => (
        <path key={x} d={`M ${x} 372 Q ${x + 4} ${300 - i * 6} ${x + 10 - i * 4} ${262 - (i % 2) * 20}`} stroke="#5f7a3a" strokeWidth={6} fill="none" strokeLinecap="round" />
      ))}
    </g>
    <circle cx={760} cy={250} r={118} fill="none" stroke={COL.wood} strokeWidth={22} />
    <path d="M 760 132 L 760 368 M 642 250 L 878 250" stroke={COL.wood} strokeWidth={10} />
  </g>
);

const PebbleShelf: FC = () => (
  <g>
    <rect x={1000} y={330} width={300} height={18} rx={4} fill={COL.wood} />
    <path d="M 1030 348 L 1030 380 M 1270 348 L 1270 380" stroke={COL.wood} strokeWidth={10} />
    {[
      [1040, '#8f9a96', 26],
      [1092, '#b7aa98', 22],
      [1194, '#9aa6a0', 24],
      [1248, '#a8957d', 20],
    ].map(([x, c, r]) => (
      <g key={x as number}>
        <ellipse cx={x as number} cy={330 - (r as number) * 0.62} rx={r as number} ry={(r as number) * 0.66} fill={c as string} />
        <ellipse cx={(x as number) - 6} cy={330 - (r as number) * 0.85} rx={(r as number) * 0.4} ry={4} fill="#fff" fillOpacity={0.35} />
      </g>
    ))}
    {/* the missing one */}
    <ellipse cx={1143} cy={315} rx={22} ry={14} fill="none" stroke={COL.ink} strokeWidth={3} strokeDasharray="5 6" />
  </g>
);

/** The whole room. `wheelAngle` turns the wheel; `tv` is drawn on the TV's screen. */
export const HoltSet: FC<{id: string; wheelAngle?: number; spin?: number; tv?: ReactNode}> = ({id, wheelAngle = 8, spin = 0, tv}) => (
  <g>
    <rect width={W} height={H} fill={COL.wall} />
    {[
      [220, 180, 60],
      [1500, 200, 80],
      [1100, 620, 50],
      [560, 700, 70],
      [1780, 560, 40],
    ].map(([x, y, r]) => (
      <ellipse key={x} cx={x} cy={y} rx={r} ry={r * 0.6} fill={COL.wallDark} />
    ))}
    <Window />
    <PebbleShelf />
    {/* hanging lantern */}
    <path d="M 1180 0 L 1180 120" stroke={COL.ink} strokeWidth={4} />
    <circle cx={1180} cy={150} r={70} fill="#ffe3a0" fillOpacity={0.25} />
    <rect x={1158} y={120} width={44} height={56} rx={10} fill={COL.mustard} stroke={COL.ink} strokeWidth={4} />
    {/* floor and rug */}
    <path d={`M 0 860 L ${W} 860 L ${W} ${H} L 0 ${H} Z`} fill={COL.floor} />
    {[0, 1, 2, 3].map((i) => (
      <path key={i} d={`M 0 ${880 + i * 55} L ${W} ${880 + i * 55}`} stroke={COL.earth} strokeWidth={3} strokeOpacity={0.4} />
    ))}
    <ellipse cx={960} cy={985} rx={560} ry={78} fill={COL.teal} />
    <ellipse cx={960} cy={985} rx={520} ry={62} fill="none" stroke={COL.mustard} strokeWidth={8} />
    <TopicWheel angle={wheelAngle} spin={spin} />
    <TV id={id}>{tv}</TV>
    {/* the burrow's arch, framing the room */}
    <path
      d={`M 0 0 L ${W} 0 L ${W} ${H} L 1880 ${H} L 1880 320 Q 1880 50 960 50 Q 40 50 40 320 L 40 ${H} L 0 ${H} Z`}
      fill={COL.earth}
    />
    {[
      [300, 70, 90],
      [700, 52, 70],
      [1420, 58, 110],
      [1700, 120, 60],
    ].map(([x, y, len]) => (
      <path key={x} d={`M ${x} ${y} q 10 ${len * 0.5} -6 ${len}`} stroke={COL.earth} strokeWidth={8} fill="none" strokeLinecap="round" />
    ))}
  </g>
);

/* ---------------------------------------------------------- overlays, host */

export const Bubble: FC<{x: number; y: number; w: number; lines: string[]; tail: [number, number]; size?: number}> = ({x, y, w, lines, tail, size = 40}) => {
  const h = 40 + lines.length * size * 1.25;
  const bx = Math.max(x + 50, Math.min(x + w - 50, tail[0]));
  const by = tail[1] > y + h / 2 ? y + h - 4 : y + 4;
  return (
    <g>
      <rect x={x + 6} y={y + 8} width={w} height={h} rx={30} fill="#000" fillOpacity={0.12} />
      <path d={`M ${bx - 30} ${by} L ${tail[0]} ${tail[1]} L ${bx + 30} ${by} Z`} fill="#fffdf6" stroke={COL.ink} strokeWidth={4} strokeLinejoin="round" />
      <rect x={x} y={y} width={w} height={h} rx={30} fill="#fffdf6" stroke={COL.ink} strokeWidth={4} />
      <path d={`M ${bx - 26} ${by} L ${bx + 26} ${by}`} stroke="#fffdf6" strokeWidth={8} />
      {lines.map((l, i) => (
        <text key={i} x={x + 30} y={y + 20 + size + i * size * 1.25} fill={COL.ink} fontFamily={BODY_FONT} fontWeight={700} fontSize={size}>
          {l}
        </text>
      ))}
    </g>
  );
};

export const Host: FC<{x?: number; y?: number; s?: number; pose: Pose; expr: Expression; tilt?: number}> = ({x = 960, y = 745, s = 0.95, pose, expr, tilt}) => (
  <Otter x={x} y={y} scale={s} outfit="cardigan" print="gunship-tilt" pose={pose} expr={expr} tilt={tilt} />
);

/** The cold open's title card. */
export const TitleCard: FC<{episode: string; topic: string}> = ({episode, topic}) => (
  <g>
    <rect width={W} height={H} fill="#1d1410" fillOpacity={0.45} />
    <rect x={360} y={250} width={1200} height={560} rx={60} fill={COL.cream} stroke={COL.wood} strokeWidth={16} />
    <text x={966} y={496} fill={COL.wood} fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={170} textAnchor="middle">
      THE HOLT
    </text>
    <text x={960} y={488} fill={COL.teal} fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={170} textAnchor="middle">
      THE HOLT
    </text>
    <path d="M 560 540 Q 660 510 760 540 T 960 540 T 1160 540 T 1360 540" stroke={COL.teal} strokeWidth={12} fill="none" strokeLinecap="round" />
    <text x={960} y={640} fill={COL.ink} fontFamily={BODY_FONT} fontWeight={700} fontSize={44} textAnchor="middle">
      {episode}
    </text>
    <text x={960} y={720} fill={COL.wood} fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={64} textAnchor="middle">
      {topic}
    </text>
  </g>
);

/** The notebook card: one idea, on a page from his notebook. */
export const NotebookCard: FC<{title: string}> = ({title}) => {
  const box = (x: number, y: number, label: string) => (
    <g key={label}>
      <rect x={x - 120} y={y - 45} width={240} height={90} rx={20} fill="#fffdf6" stroke={COL.ink} strokeWidth={5} />
      <text x={x} y={y + 14} fill={COL.ink} fontFamily={BODY_FONT} fontWeight={700} fontSize={42} textAnchor="middle">
        {label}
      </text>
    </g>
  );
  const arrow = (d: string, tip: [number, number], rot: number) => (
    <g key={d}>
      <path d={d} stroke={COL.teal} strokeWidth={8} fill="none" strokeLinecap="round" />
      <path d="M -16 -12 L 0 0 L -16 12" transform={`translate(${tip[0]} ${tip[1]}) rotate(${rot})`} stroke={COL.teal} strokeWidth={8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
  return (
    <g>
      <rect width={W} height={H} fill="#1d1410" fillOpacity={0.35} />
      <g transform="rotate(-2 700 540)">
        <rect x={130} y={110} width={1150} height={860} rx={20} fill="#000" fillOpacity={0.2} transform="translate(10 14)" />
        <rect x={130} y={110} width={1150} height={860} rx={20} fill="#fbf5e6" />
        {Array.from({length: 20}, (_, i) => (
          <path key={`h${i}`} d={`M 130 ${150 + i * 42} L 1280 ${150 + i * 42}`} stroke="#d7e1e5" strokeWidth={2} />
        ))}
        <path d="M 230 110 L 230 970" stroke="#e6a59a" strokeWidth={3} />
        {[180, 380, 580, 780].map((y) => (
          <circle key={y} cx={170} cy={y} r={14} fill="#c9bda6" />
        ))}
        <text x={280} y={220} fill={COL.ink} fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={64}>
          {title}
        </text>
        {box(700, 380, 'Input')}
        {box(960, 680, 'Update')}
        {box(440, 680, 'Draw')}
        {arrow('M 830 400 Q 940 450 960 610', [960, 612], 90)}
        {arrow('M 830 690 Q 700 740 570 690', [566, 690], 200)}
        {arrow('M 430 610 Q 440 440 570 390', [572, 390], -20)}
        <text x={700} y={880} fill={COL.wood} fontFamily={BODY_FONT} fontWeight={700} fontStyle="italic" fontSize={40} textAnchor="middle">
          every frame, about 60 times a second
        </text>
      </g>
    </g>
  );
};

/**
 * Stand-in for the short (here Town sweep, a top-down level played by a game
 * simulation). The real short is a rendered video that plays full screen.
 */
export const ShortStandIn: FC<{x: number; y: number; w: number; h: number; label?: boolean}> = ({x, y, w, h, label = true}) => {
  const k = w / W;
  const roads = [0.2, 0.5, 0.8];
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <rect width={W} height={H} fill="#7aa35a" />
      {[
        [120, 80, 320, 260],
        [560, 80, 380, 220],
        [1100, 100, 320, 200],
        [1520, 80, 300, 300],
        [120, 640, 300, 320],
        [1120, 640, 340, 300],
        [1540, 660, 280, 300],
      ].map(([bx, by, bw, bh]) => (
        <rect key={`${bx}${by}`} x={bx} y={by} width={bw} height={bh} rx={10} fill="#c9b79a" stroke="#8c7a5f" strokeWidth={8} />
      ))}
      {roads.map((r) => (
        <g key={r}>
          <rect x={0} y={H * r - 40} width={W} height={80} fill="#5d6066" />
          <rect x={W * r - 40} y={0} width={80} height={H} fill="#5d6066" />
        </g>
      ))}
      <circle cx={960} cy={540} r={110} fill="#9fc7d8" stroke="#d8d0c0" strokeWidth={24} />
      <rect x={930} y={830} width={60} height={80} rx={10} fill={COL.teal} />
      <rect x={950} y={780} width={20} height={70} fill={COL.tealDark} />
      {[
        [400, 540],
        [1500, 280],
      ].map(([ex, ey]) => (
        <rect key={ex} x={ex - 30} y={ey - 24} width={60} height={48} rx={8} fill={COL.rust} />
      ))}
      <polygon points="1500,180 1530,250 1600,240 1550,290 1580,350 1500,310 1440,360 1450,290 1400,250 1470,250" fill={COL.mustard} />
      {label && (
        <g>
          <rect x={40} y={40} width={560} height={90} rx={20} fill={COL.ink} fillOpacity={0.75} />
          <text x={70} y={102} fill={COL.cream} fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={46}>
            SHORT · Town sweep
          </text>
        </g>
      )}
    </g>
  );
};

/** Zooms the whole picture about a point in set coordinates. */
export const Camera: FC<{cx: number; cy: number; zoom: number; children: ReactNode}> = ({cx, cy, zoom, children}) => (
  <g transform={`translate(${W / 2} ${H / 2}) scale(${zoom}) translate(${-cx} ${-cy})`}>{children}</g>
);
