// The otter host, drawn in SVG from the brief in characters/otter-host/.
//
// Local coordinates: the origin is the middle of the chest; the head's centre
// sits at (0, HEAD_Y) and the feet rest near y = 325. The whole figure spans
// about x -300..300 (with arms out and tail) and y -370..330.
// "L" and "R" mean the viewer's left and right.

import type {FC, ReactNode} from 'react';
import {TeePrint, type Print} from './Prints';
import {ClosedNotebook, OpenNotebook, Pebble, Pencil} from './Props';

export const C = {
  fur: '#7a4e32',
  furArm: '#6b432b',
  furDark: '#553420',
  furDeep: '#3b2418',
  outline: '#43291b',
  cream: '#eed9b6',
  creamLight: '#f8ebd2',
  ink: '#24170f',
  whisker: '#9c8463',
  mouth: '#6b2622',
  tongue: '#d0675d',
  blush: '#e0866f',
  teal: '#2f7f7a',
  tealDark: '#235f5b',
  mustard: '#d59b3a',
  mustardDark: '#b07d27',
  shirt: '#f7f2e8',
  rim: '#33221a',
};

export const HEAD_Y = -255;

export type Outfit =
  | 'professor'
  | 'naturalist'
  | 'workshop'
  | 'explainer'
  | 'lab'
  | 'mix'
  | 'zip-hoodie'
  | 'studio'
  | 'flannel'
  | 'cardigan'
  | 'chore'
  | 'tee-beanie'
  | 'tee'
  | 'denim'
  | 'cord'
  | 'bomber'
  | 'shawl'
  | 'flannel-teal'
  | 'track';
/** Small extras worn or carried with any outfit. */
export type Accessory = 'square-glasses' | 'ear-pencil' | 'pins' | 'watch' | 'laptop';
/** Footwear; without it he's barefoot. */
export type Shoe = 'canvas' | 'trainers' | 'chukka' | 'high-tops' | 'wellies';
export type Eyes = 'open' | 'happy' | 'wide' | 'closed' | 'half';
export type Mouth = 'smile' | 'talk' | 'o' | 'flat' | 'grin' | 'smirk';

export type Expression = {
  eyes?: Eyes;
  mouth?: Mouth;
  /** How far each brow is raised (viewer's left, right), about -1..1. */
  brows?: [number, number];
  /** Positive lifts the inner ends (soft, curious); negative lowers them (focused). */
  browTilt?: number;
  /** Where the eyes look, each axis about -1..1. */
  look?: [number, number];
  /** 0 closed .. 1 wide open, for the talking mouth. */
  talk?: number;
  blush?: number;
};

export type Pose = 'rest' | 'stand' | 'wave' | 'present' | 'point' | 'chin' | 'write' | 'juggle' | 'shrug';

export type Hand = 'fist' | 'open' | 'point';
/** One arm: elbow and paw positions (the shoulder is fixed), and the paw's shape. */
export type ArmSpec = {e: [number, number]; p: [number, number]; hand: Hand};
export type PoseSpec = {
  L: ArmSpec;
  R: ArmSpec;
  book?: {kind: 'closed' | 'open'; x: number; y: number; rot: number};
  pencil?: boolean;
  /** The right arm is drawn in front of the head (paw on chin). */
  rightInFront?: boolean;
  pebbles?: boolean;
};

const HOLD_L: ArmSpec = {e: [-165, 25], p: [-66, 72], hand: 'fist'};
const BOOK_L = {kind: 'closed' as const, x: -84, y: 40, rot: -8};

const POSES: Record<Pose, PoseSpec> = {
  rest: {L: {e: [-168, 15], p: [-46, 66], hand: 'fist'}, R: {e: [168, 15], p: [46, 66], hand: 'fist'}, book: {kind: 'closed', x: 0, y: 42, rot: 0}},
  wave: {L: HOLD_L, R: {e: [205, -80], p: [222, -238], hand: 'open'}, book: BOOK_L},
  present: {
    L: {e: [-218, -40], p: [-292, -118], hand: 'open'},
    R: {e: [165, 25], p: [64, 72], hand: 'fist'},
    book: {kind: 'closed', x: 86, y: 40, rot: 8},
  },
  point: {L: HOLD_L, R: {e: [196, -32], p: [168, -212], hand: 'point'}, book: BOOK_L},
  chin: {L: HOLD_L, R: {e: [172, 30], p: [46, -146], hand: 'fist'}, book: BOOK_L, rightInFront: true},
  write: {
    L: {e: [-185, 30], p: [-158, 100], hand: 'fist'},
    R: {e: [160, 40], p: [52, 58], hand: 'fist'},
    book: {kind: 'open', x: -20, y: 78, rot: -6},
    pencil: true,
  },
  juggle: {L: {e: [-215, 0], p: [-172, -118], hand: 'open'}, R: {e: [215, 0], p: [172, -118], hand: 'open'}, pebbles: true},
  // Arms down, notebook at his side: shows the whole chest.
  stand: {
    L: {e: [-178, 0], p: [-160, 112], hand: 'fist'},
    R: {e: [178, 0], p: [160, 112], hand: 'fist'},
    book: {kind: 'closed', x: 178, y: 74, rot: 10},
  },
  // Both paws up and open, notebook clamped under one arm: "I don't know".
  shrug: {
    L: {e: [-212, -6], p: [-236, -118], hand: 'open'},
    R: {e: [212, -6], p: [236, -118], hand: 'open'},
    book: {kind: 'closed', x: -150, y: 20, rot: -18},
  },
};

export const poseSpec = (pose: Pose): PoseSpec => POSES[pose];

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp2 = (a: [number, number], b: [number, number], t: number): [number, number] => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const mixArm = (a: ArmSpec, b: ArmSpec, t: number): ArmSpec => ({e: lerp2(a.e, b.e, t), p: lerp2(a.p, b.p, t), hand: t < 0.5 ? a.hand : b.hand});

/**
 * A pose part-way from `a` to `b` (t from 0 to 1), for animation. Arms and a
 * closed notebook move smoothly; paw shapes and the other details switch at
 * the halfway point.
 */
export function mixPoses(a: Pose | PoseSpec, b: Pose | PoseSpec, t: number): PoseSpec {
  const pa = typeof a === 'string' ? POSES[a] : a;
  const pb = typeof b === 'string' ? POSES[b] : b;
  const near = t < 0.5 ? pa : pb;
  const book =
    pa.book && pb.book && pa.book.kind === pb.book.kind
      ? {kind: pa.book.kind, x: lerp(pa.book.x, pb.book.x, t), y: lerp(pa.book.y, pb.book.y, t), rot: lerp(pa.book.rot, pb.book.rot, t)}
      : near.book;
  return {...near, L: mixArm(pa.L, pb.L, t), R: mixArm(pa.R, pb.R, t), book};
}

/* ---------- head ---------- */

const Eye: FC<{x: number; e: Expression; blink: boolean}> = ({x, e, blink}) => {
  const y = -20;
  const eyes = blink ? 'closed' : (e.eyes ?? 'open');
  const line = {stroke: C.ink, strokeWidth: 6, fill: 'none', strokeLinecap: 'round' as const};
  if (eyes === 'happy') return <path d={`M ${x - 14} ${y + 5} Q ${x} ${y - 12} ${x + 14} ${y + 5}`} {...line} />;
  if (eyes === 'closed') return <path d={`M ${x - 14} ${y} Q ${x} ${y + 9} ${x + 14} ${y}`} {...line} />;
  const r = eyes === 'wide' ? 15 : 12;
  const [lx, ly] = e.look ?? [0, 0];
  const cx = x + lx * 5;
  const cy = y + ly * 5;
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill={C.ink} />
      <circle cx={cx - r * 0.32} cy={cy - r * 0.36} r={r * 0.32} fill="#fff" />
      <circle cx={cx + r * 0.36} cy={cy + r * 0.3} r={r * 0.13} fill="#fff" />
      {eyes === 'half' && <path d={`M ${cx - r - 3} ${cy - 1} L ${cx + r + 3} ${cy - 1} L ${cx + r + 3} ${cy - r - 4} L ${cx - r - 3} ${cy - r - 4} Z`} fill={C.fur} />}
      {eyes === 'half' && <path d={`M ${cx - r - 2} ${cy - 1} L ${cx + r + 2} ${cy - 1}`} stroke={C.ink} strokeWidth={4} strokeLinecap="round" />}
    </g>
  );
};

const Brow: FC<{side: -1 | 1; raise: number; tilt: number}> = ({side, raise, tilt}) => {
  const outer = side * 68;
  const inner = side * 26;
  const yb = -58 - raise * 11;
  return (
    <path
      d={`M ${outer} ${yb + 5} Q ${(outer + inner) / 2} ${yb - 6} ${inner} ${yb - tilt * 9}`}
      stroke={C.furDeep}
      strokeWidth={8}
      strokeLinecap="round"
      fill="none"
    />
  );
};

const MouthShape: FC<{e: Expression}> = ({e}) => {
  const line = {stroke: C.ink, strokeWidth: 4.5, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const};
  const upper = <path d="M -28 50 Q -14 64 0 51 Q 14 64 28 50" {...line} />;
  const philtrum = <path d="M 0 38 L 0 51" {...line} />;
  switch (e.mouth ?? 'smile') {
    case 'smile':
      return <>{philtrum}<path d="M -32 49 Q -16 68 0 52 Q 16 68 32 49" {...line} /></>;
    case 'smirk':
      return <>{philtrum}<path d="M -22 54 Q -10 61 0 53 Q 16 66 34 47" {...line} /></>;
    case 'flat':
      return <>{philtrum}<path d="M -16 58 Q 0 55 16 58" {...line} /></>;
    case 'o':
      return (
        <>
          {philtrum}
          <ellipse cx={0} cy={64} rx={9} ry={11} fill={C.mouth} />
        </>
      );
    case 'talk': {
      const open = 5 + (e.talk ?? 0.5) * 18;
      return (
        <>
          <path d={`M -20 54 Q 0 ${54 + open * 2} 20 54 Z`} fill={C.mouth} />
          <ellipse cx={0} cy={54 + open * 0.85} rx={9} ry={Math.max(1, open * 0.3)} fill={C.tongue} />
          {philtrum}
          {upper}
        </>
      );
    }
    case 'grin':
      return (
        <>
          <path d="M -34 52 Q 0 104 34 52 Q 0 62 -34 52 Z" fill={C.mouth} />
          <ellipse cx={0} cy={78} rx={13} ry={7} fill={C.tongue} />
          {philtrum}
          {upper}
        </>
      );
  }
};

const Glasses: FC<{kind: 'round' | 'square'}> = ({kind}) => {
  const rim = {stroke: C.rim, strokeWidth: 5, fill: '#ffffff', fillOpacity: 0.14};
  return (
    <g>
      {[-46, 46].map((x) =>
        kind === 'round' ? (
          <circle key={x} cx={x} cy={-20} r={28} {...rim} />
        ) : (
          <rect key={x} x={x - 30} y={-42} width={60} height={44} rx={10} {...rim} />
        ),
      )}
      <path d="M -18 -25 Q 0 -36 18 -25" stroke={C.rim} strokeWidth={5} fill="none" />
      <path d="M -74 -26 L -108 -40 M 74 -26 L 108 -40" stroke={C.rim} strokeWidth={4} />
    </g>
  );
};

const BucketHat: FC = () => (
  <g>
    <ellipse cx={0} cy={-84} rx={128} ry={22} fill="#5f6b38" />
    <path d="M -80 -86 C -80 -156 80 -156 80 -86 Z" fill="#717f45" />
    <path d="M -81 -100 L 81 -100 L 80 -86 L -80 -86 Z" fill="#4d5630" />
    <path d="M -40 -138 Q 0 -150 40 -138" stroke="#87955a" strokeWidth={5} fill="none" strokeLinecap="round" />
  </g>
);

const EarPencil: FC = () => (
  <g transform="translate(84 -58) rotate(-28)">
    <Pencil length={92} />
  </g>
);

export const OtterHead: FC<{expr: Expression; outfit?: Outfit; blink?: boolean; extras?: Accessory[]}> = ({expr, outfit = 'professor', blink = false, extras = []}) => {
  const square = extras.includes('square-glasses');
  const [bl, br] = expr.brows ?? [0, 0];
  const tilt = expr.browTilt ?? 0;
  return (
    <g>
      {/* ears */}
      {[-1, 1].map((s) => (
        <g key={s}>
          <circle cx={s * 100} cy={-66} r={25} fill={C.furDark} />
          <circle cx={s * 100} cy={-64} r={12} fill={C.furDeep} />
        </g>
      ))}
      {/* head and pale lower face */}
      <path d="M -123 12 C -125 -66 -72 -110 0 -110 C 72 -110 125 -66 123 12 C 121 72 72 102 0 102 C -72 102 -121 72 -123 12 Z" fill={C.fur} />
      <ellipse cx={-34} cy={-80} rx={44} ry={14} fill="#fff" fillOpacity={0.07} />
      <path
        d="M -114 30 C -106 -2 -68 -8 -40 6 C -20 -4 20 -4 40 6 C 68 -8 106 -2 114 30 C 106 78 58 101 0 101 C -58 101 -106 78 -114 30 Z"
        fill={C.cream}
      />
      {/* cheeks */}
      {expr.blush ? [-1, 1].map((s) => <ellipse key={s} cx={s * 80} cy={30} rx={17} ry={9} fill={C.blush} fillOpacity={0.4 * expr.blush!} />) : null}
      {/* whiskers, behind the muzzle pads */}
      {[-1, 1].map((s) => (
        <path
          key={s}
          d={`M ${s * 52} 40 L ${s * 128} 26 M ${s * 54} 48 L ${s * 134} 46 M ${s * 52} 56 L ${s * 126} 66`}
          stroke={C.whisker}
          strokeWidth={2.5}
          strokeLinecap="round"
        />
      ))}
      {/* muzzle pads with whisker dots */}
      {[-1, 1].map((s) => (
        <g key={s}>
          <ellipse cx={s * 27} cy={44} rx={35} ry={25} fill={C.creamLight} />
          {[0, 1, 2].map((i) => (
            <circle key={i} cx={s * (20 + i * 10)} cy={38 + (i % 2) * 7} r={2.2} fill="#b59a78" />
          ))}
        </g>
      ))}
      <MouthShape e={expr} />
      {/* nose */}
      <path d="M -26 16 C -27 3 -14 -2 0 -2 C 14 -2 27 3 26 16 C 23 30 9 38 0 38 C -9 38 -23 30 -26 16 Z" fill={C.ink} />
      <ellipse cx={-8} cy={6} rx={8} ry={4} fill="#fff" fillOpacity={0.35} />
      {/* eyes and brows */}
      <Eye x={-46} e={expr} blink={blink} />
      <Eye x={46} e={expr} blink={blink} />
      <Brow side={-1} raise={bl} tilt={tilt} />
      <Brow side={1} raise={br} tilt={tilt} />
      {ROUND_GLASSES.includes(outfit) && <Glasses kind={square ? 'square' : 'round'} />}
      {(outfit === 'workshop' || outfit === 'lab') && <Glasses kind="square" />}
      {outfit === 'studio' && <HeadphonesOn />}
      {outfit === 'tee-beanie' && <Beanie />}
      {outfit === 'naturalist' && <BucketHat />}
      {(outfit === 'workshop' || extras.includes('ear-pencil')) && <EarPencil />}
    </g>
  );
};

/* ---------- body ---------- */

const TORSO =
  'M -64 -150 C -72 -110 -150 -70 -160 30 C -168 130 -165 230 -120 285 C -80 318 80 318 120 285 C 165 230 168 130 160 30 C 150 -70 72 -110 64 -150 Z';

const Tail: FC = () => <path d="M 95 236 C 185 262 252 268 290 196 C 300 176 284 166 274 182 C 244 226 190 222 112 196 Z" fill={C.furDark} />;

const Feet: FC = () => (
  <g>
    {[-1, 1].map((s) => (
      <g key={s}>
        <ellipse cx={s * 64} cy={308} rx={50} ry={22} fill={C.furDark} />
        <path d={`M ${s * 50} 300 L ${s * 50} 318 M ${s * 66} 300 L ${s * 66} 320 M ${s * 82} 300 L ${s * 82} 318`} stroke={C.furDeep} strokeWidth={3} strokeLinecap="round" />
      </g>
    ))}
  </g>
);

const Professor: FC = () => (
  <g>
    <path d="M -66 -144 L 0 -18 L 66 -144 Z" fill={C.shirt} />
    <path
      d="M -60 -138 L 0 -18 L 60 -138 C 108 -108 152 -50 158 30 C 162 100 160 150 156 190 L -156 190 C -160 150 -162 100 -158 30 C -152 -50 -108 -108 -60 -138 Z"
      fill={C.mustard}
    />
    <path d="M -60 -138 L 0 -18 L 60 -138" stroke={C.mustardDark} strokeWidth={10} fill="none" strokeLinejoin="round" />
    <path d="M -157 170 L 157 170 L 156 192 L -156 192 Z" fill={C.mustardDark} />
    {[-120, -80, 80, 120].map((x) => (
      <path key={x} d={`M ${x} ${Math.abs(x) === 80 ? -40 : 10} L ${x} 166`} stroke={C.mustardDark} strokeWidth={3} strokeOpacity={0.45} />
    ))}
    {[18, 62, 106, 150].map((y) => (
      <circle key={y} cx={0} cy={y} r={6} fill="#7d561a" />
    ))}
    {/* collar points and bow tie */}
    <path d="M -46 -150 L -4 -124 L -30 -102 Z" fill={C.shirt} stroke="#d9d0bf" strokeWidth={2} />
    <path d="M 46 -150 L 4 -124 L 30 -102 Z" fill={C.shirt} stroke="#d9d0bf" strokeWidth={2} />
    <path d="M 0 -124 L -34 -140 L -34 -106 Z M 0 -124 L 34 -140 L 34 -106 Z" fill={C.teal} />
    <circle cx={0} cy={-124} r={8} fill={C.tealDark} />
  </g>
);

const Naturalist: FC = () => (
  <g>
    {/* satchel strap and bag */}
    <path d="M -104 -118 L 132 150" stroke="#6b4a2b" strokeWidth={18} strokeLinecap="round" />
    <rect x={92} y={128} width={110} height={88} rx={14} fill="#86603a" />
    <path d="M 92 142 Q 147 200 202 142 L 202 140 Q 202 128 190 128 L 104 128 Q 92 128 92 140 Z" fill="#6b4a2b" />
    <circle cx={147} cy={168} r={6} fill={C.mustard} />
    {/* scarf */}
    <path d="M 26 -124 L 70 -124 L 64 -12 L 24 -18 Z" fill={C.tealDark} />
    {[-6, 4, 14, 24, 34].map((dx) => (
      <path key={dx} d={`M ${28 + dx} -16 L ${28 + dx} -2`} stroke={C.tealDark} strokeWidth={4} strokeLinecap="round" />
    ))}
    <path d="M 28 -78 L 68 -76 M 26 -58 L 66 -56" stroke={C.mustard} strokeWidth={6} />
    <path d="M -74 -162 C -40 -134 40 -134 74 -162 L 82 -122 C 40 -96 -40 -96 -82 -122 Z" fill={C.teal} />
    <path d="M -70 -142 C -36 -118 36 -118 70 -142" stroke={C.mustard} strokeWidth={6} fill="none" />
  </g>
);

const Workshop: FC = () => (
  <g>
    <path d="M -56 -150 Q 0 -120 56 -150" stroke="#24384f" strokeWidth={10} fill="none" />
    <path d="M -72 -62 L 72 -62 L 82 40 C 122 64 136 120 136 250 C 92 302 -92 302 -136 250 C -136 120 -122 64 -82 40 Z" fill="#35536f" />
    <path d="M -82 40 L -150 30 M 82 40 L 150 30" stroke="#24384f" strokeWidth={8} strokeLinecap="round" />
    <rect x={-58} y={110} width={116} height={78} rx={8} fill="#2d475f" />
    <rect x={-40} y={88} width={12} height={40} fill="#e6b33c" />
    <rect x={-22} y={96} width={12} height={34} fill="#c9573f" />
    <rect x={22} y={92} width={30} height={14} rx={3} fill="#cfc6b4" />
    <path d="M -58 110 L 58 110" stroke="#24384f" strokeWidth={4} />
  </g>
);

const Paw: FC<{arm: ArmSpec; color: string}> = ({arm, color}) => {
  const [x, y] = arm.p;
  const angle = (Math.atan2(arm.p[1] - arm.e[1], arm.p[0] - arm.e[0]) * 180) / Math.PI;
  if (arm.hand === 'open') {
    return (
      <g transform={`translate(${x} ${y}) rotate(${angle + 90})`}>
        <ellipse cx={0} cy={-6} rx={27} ry={24} fill={color} />
        {[-17, -6, 6, 17].map((fx) => (
          <ellipse key={fx} cx={fx} cy={-27} rx={7} ry={9} fill={color} />
        ))}
        <ellipse cx={0} cy={-6} rx={13} ry={10} fill={C.furDeep} fillOpacity={0.5} />
      </g>
    );
  }
  if (arm.hand === 'point') {
    return (
      <g transform={`translate(${x} ${y}) rotate(${angle + 90})`}>
        <rect x={-7} y={-52} width={15} height={42} rx={7.5} fill={color} />
        <circle cx={0} cy={0} r={25} fill={color} />
      </g>
    );
  }
  return <circle cx={x} cy={y} r={25} fill={color} />;
};

/* ---------- round 2: everyday explainer, computer lab, and a mix ---------- */

const SWEATER =
  'M -66 -146 C -40 -122 40 -122 66 -146 C 110 -110 152 -50 158 30 C 162 100 160 150 156 196 L -156 196 C -160 150 -162 100 -158 30 C -152 -50 -110 -110 -66 -146 Z';

type Cloth = {color: string; dark: string};

const Sweater: FC<Cloth> = ({color, dark}) => (
  <g>
    <path d={SWEATER} fill={color} />
    <path d="M -62 -142 C -38 -116 38 -116 62 -142" stroke={dark} strokeWidth={14} fill="none" strokeLinecap="round" />
    <path d="M -157 174 L 157 174 L 156 198 L -156 198 Z" fill={dark} />
    {[-110, -70, 70, 110].map((x) => (
      <path key={x} d={`M ${x} ${Math.abs(x) === 70 ? -96 : -40} L ${x} 170`} stroke={dark} strokeWidth={3} strokeOpacity={0.35} />
    ))}
    <path d="M -46 -152 L -8 -134 L -30 -116 Z" fill={C.shirt} stroke="#d9d0bf" strokeWidth={2} />
    <path d="M 46 -152 L 8 -134 L 30 -116 Z" fill={C.shirt} stroke="#d9d0bf" strokeWidth={2} />
  </g>
);

const HOODIE: Cloth = {color: '#3d6f8e', dark: '#2d5670'};

/** The hood, drawn behind the head. */
const Hood: FC = () => <path d="M -118 -126 C -132 -206 132 -206 118 -126 C 84 -104 -84 -104 -118 -126 Z" fill={HOODIE.dark} />;

const Hoodie: FC = () => (
  <g>
    <path d={SWEATER} fill={HOODIE.color} />
    <path d="M -60 -140 C -36 -112 36 -112 60 -140" stroke={HOODIE.dark} strokeWidth={12} fill="none" strokeLinecap="round" />
    <path d="M -96 92 L 96 92 L 118 176 L -118 176 Z" fill={HOODIE.dark} />
    <path d="M -157 174 L 157 174 L 156 198 L -156 198 Z" fill={HOODIE.dark} />
    <path d="M -22 -124 L -26 -40 M 22 -124 L 26 -40" stroke="#e9e4da" strokeWidth={5} strokeLinecap="round" />
    <circle cx={-26} cy={-36} r={6} fill="#e9e4da" />
    <circle cx={26} cy={-36} r={6} fill="#e9e4da" />
  </g>
);

/** A lanyard with an ID badge showing a little pixel otter. */
const Lanyard: FC<{strap: string}> = ({strap}) => (
  <g>
    <path d="M -44 -140 L -10 -86 M 44 -140 L 10 -86" stroke={strap} strokeWidth={8} strokeLinecap="round" />
    <rect x={-26} y={-88} width={52} height={64} rx={6} fill="#f7f4ee" stroke="#b9b2a4" strokeWidth={2} />
    <rect x={-17} y={-78} width={22} height={22} rx={3} fill={C.fur} />
    <rect x={-13} y={-72} width={4} height={4} fill={C.ink} />
    <rect x={-3} y={-72} width={4} height={4} fill={C.ink} />
    <rect x={-10} y={-64} width={8} height={5} fill={C.cream} />
    <path d="M 9 -74 L 18 -74 M 9 -66 L 16 -66 M -17 -46 L 17 -46 M -17 -37 L 10 -37" stroke="#9a9184" strokeWidth={3} strokeLinecap="round" />
  </g>
);

/** Headphones resting around the neck, drawn in front of the head. */
const Headphones: FC = () => (
  <g>
    <path d="M -84 -150 Q 0 -94 84 -150" stroke="#2c3038" strokeWidth={12} fill="none" strokeLinecap="round" />
    {[-1, 1].map((s) => (
      <g key={s} transform={`translate(${s * 88} -150) rotate(${s * -18})`}>
        <rect x={-19} y={-27} width={38} height={54} rx={15} fill="#3a3f48" />
        <rect x={-11} y={-18} width={22} height={36} rx={10} fill={C.mustard} />
      </g>
    ))}
  </g>
);

/* ---------- round 3: six casual looks ---------- */

const Tee: FC<Cloth & {children?: ReactNode}> = ({color, dark, children}) => (
  <g>
    <path d={SWEATER} fill={color} />
    <path d="M -58 -140 C -36 -114 36 -114 58 -140" stroke={dark} strokeWidth={8} fill="none" strokeLinecap="round" />
    {children}
  </g>
);

/**
 * The viewer's-left front panel of an open jacket (the right is its mirror).
 * `gap` is the half-width of the opening; `v` is where the neckline's curve
 * meets the straight front edge.
 */
const panel = (gap: number, v: number) =>
  `M -66 -146 C -110 -110 -152 -50 -158 30 C -162 100 -160 150 -156 198 L ${-gap} 198 L ${-gap} ${v} C ${-gap - 4} ${v - 60} -48 -120 -66 -146 Z`;
const panelEdge = (gap: number, v: number) => `M -66 -146 C -48 -120 ${-gap - 4} ${v - 60} ${-gap} ${v} L ${-gap} 198`;

/** Both front panels; `side` draws extra detail on each (in left-panel coordinates). */
const OpenJacket: FC<Cloth & {gap: number; v: number; edge?: number; side?: ReactNode; clip?: string; pattern?: ReactNode}> = ({
  color,
  dark,
  gap,
  v,
  edge = 0,
  side,
  clip,
  pattern,
}) => (
  <g>
    {[1, -1].map((s) => (
      <g key={s} transform={`scale(${s} 1)`}>
        <path d={panel(gap, v)} fill={color} />
        {clip && pattern && <g clipPath={`url(#${clip})`}>{pattern}</g>}
        <path d={`M -157 178 L ${-gap} 178 L ${-gap} 198 L -156 198 Z`} fill={dark} />
        {edge > 0 && <path d={panelEdge(gap, v)} stroke={dark} strokeWidth={edge} fill="none" />}
        {side}
      </g>
    ))}
  </g>
);

const OFF_WHITE: Cloth = {color: '#f1ece2', dark: '#d6cfc0'};
const CHARCOAL: Cloth = {color: '#3b3f46', dark: '#2a2d33'};
const ZIP_HOODIE: Cloth = {color: C.teal, dark: C.tealDark};
const TEAL_KNIT: Cloth = {color: C.teal, dark: C.tealDark};
const FLANNEL: Cloth = {color: '#9a3b33', dark: '#6f2822'};
const CARDIGAN: Cloth = {color: '#c49a5c', dark: '#9c7640'};
const CANVAS: Cloth = {color: '#b98a52', dark: '#8e6638'};

const ZipHoodie: FC = () => (
  <g>
    <Tee {...OFF_WHITE} />
    <OpenJacket {...ZIP_HOODIE} gap={24} v={-60} side={<path d={panelEdge(24, -60)} stroke="#d8d2c4" strokeWidth={4} strokeDasharray="3 5" fill="none" />} />
    <path d="M -116 -126 C -80 -104 80 -104 116 -126" stroke="#1d4e4b" strokeWidth={8} fill="none" strokeLinecap="round" />
    <path d="M -20 -116 L -24 -26 M 20 -116 L 24 -26" stroke="#e9e4da" strokeWidth={5} strokeLinecap="round" />
    <rect x={-29} y={-30} width={10} height={14} rx={3} fill="#cfc6b4" />
    <rect x={19} y={-30} width={10} height={14} rx={3} fill="#cfc6b4" />
  </g>
);

const FlannelChecks: FC<{cloth?: Cloth; line?: string}> = ({cloth = FLANNEL, line = C.mustard}) => (
  <g>
    {[-150, -122, -94, -66, -38].map((x) => (
      <rect key={`v${x}`} x={x} y={-160} width={10} height={360} fill={cloth.dark} fillOpacity={0.6} />
    ))}
    {[-140, -112, -84, -56, -28, 0, 28, 56, 84, 112, 140, 168].map((y) => (
      <rect key={`h${y}`} x={-170} y={y} width={150} height={10} fill={cloth.dark} fillOpacity={0.6} />
    ))}
    {[-136, -80, -24].map((x) => (
      <rect key={`l${x}`} x={x} y={-160} width={2.5} height={360} fill={line} fillOpacity={0.7} />
    ))}
  </g>
);

/**
 * The tee under an open jacket: plain by default, or a charcoal tee with a
 * print, in which case the jacket hangs wider open (`UNDER_GAP`) to show it.
 */
const UnderTee: FC<{plain: Cloth; under?: Print}> = ({plain, under}) =>
  under ? (
    <Tee {...CHARCOAL}>
      <TeePrint print={under} scale={1.1} />
    </Tee>
  ) : (
    <Tee {...plain} />
  );
const UNDER_GAP = 70;

const Flannel: FC<{under?: Print; cloth?: Cloth; line?: string}> = ({under, cloth = FLANNEL, line = C.mustard}) => {
  const gap = under ? UNDER_GAP : 34;
  const v = under ? -70 : -40;
  const id = `flannel-panel-${gap}-${cloth.color.slice(1)}`;
  return (
    <g>
      <defs>
        <clipPath id={id}>
          <path d={panel(gap, v)} />
        </clipPath>
      </defs>
      <UnderTee plain={{color: C.mustard, dark: C.mustardDark}} under={under} />
      <OpenJacket
        {...cloth}
        gap={gap}
        v={v}
        clip={id}
        pattern={<FlannelChecks cloth={cloth} line={line} />}
        side={<path d="M -66 -148 L -26 -116 L -54 -94 L -84 -126 Z" fill={cloth.dark} />}
      />
    </g>
  );
};

const Cardigan: FC<{under?: Print}> = ({under}) => {
  const gap = under ? UNDER_GAP : 42;
  return (
  <g>
    <UnderTee plain={OFF_WHITE} under={under} />
    <OpenJacket
      {...CARDIGAN}
      gap={gap}
      v={under ? -60 : 10}
      edge={16}
      side={
        <g>
          {[50, 100, 150].map((y) => (
            <circle key={y} cx={-gap - 14} cy={y} r={7} fill="#6e4f2a" />
          ))}
          <rect x={-146} y={86} width={60} height={62} rx={8} fill={CARDIGAN.dark} fillOpacity={0.45} />
          <rect x={-146} y={86} width={60} height={12} rx={4} fill={CARDIGAN.dark} />
          {[-130, -110, -90].map((x) => (
            <path key={x} d={`M ${x} -30 L ${x} 172`} stroke={CARDIGAN.dark} strokeWidth={3} strokeOpacity={0.3} />
          ))}
        </g>
      }
    />
  </g>
  );
};

const ChoreJacket: FC<{under?: Print}> = ({under}) => {
  const gap = under ? UNDER_GAP : 30;
  const v = under ? -80 : -70;
  return (
  <g>
    <UnderTee plain={CHARCOAL} under={under} />
    <OpenJacket
      {...CANVAS}
      gap={gap}
      v={v}
      side={
        <g>
          <path d={panelEdge(gap, v)} transform="translate(-10 0)" stroke={CANVAS.dark} strokeWidth={3} strokeDasharray="6 5" fill="none" />
          <rect x={-146} y={58} width={62} height={74} rx={4} fill={CANVAS.color} stroke={CANVAS.dark} strokeWidth={4} />
          <path d="M -140 72 L -90 72" stroke={CANVAS.dark} strokeWidth={3} strokeDasharray="6 5" />
          <path d="M -66 -148 L -22 -112 L -58 -88 L -90 -124 Z" fill="#5a3a22" />
        </g>
      }
    />
    <g transform="translate(112 104) rotate(-80)">
      <Pencil length={80} />
    </g>
  </g>
  );
};

const GraphicTee: FC<{print?: Print}> = ({print}) =>
  print ? (
    <Tee {...CHARCOAL}>
      <TeePrint print={print} />
    </Tee>
  ) : (
    // The small loop arrow from round 3.
    <Tee {...CHARCOAL}>
      <path d="M 26 -46 A 26 26 0 1 1 4 -72" stroke="#e9d48f" strokeWidth={7} fill="none" strokeLinecap="round" />
      <path d="M 0 -84 L 16 -72 L 0 -60 Z" fill="#e9d48f" />
    </Tee>
  );

/** The zip hoodie's hood, lying behind the neck: drawn before the torso so it shows either side of the head. */
const HoodBehind: FC = () => (
  <g>
    <path d="M -162 -116 C -184 -214 -120 -262 0 -262 C 120 -262 184 -214 162 -116 C 110 -96 -110 -96 -162 -116 Z" fill={ZIP_HOODIE.dark} />
    <path d="M -140 -124 C -158 -196 -104 -236 0 -236 C 104 -236 158 -196 140 -124" stroke="#1d4e4b" strokeWidth={10} fill="none" />
  </g>
);

/** Headphones worn properly, over the ears. Part of the head. */
const HeadphonesOn: FC = () => (
  <g>
    <path d="M -114 -50 C -124 -178 124 -178 114 -50" stroke="#2c3038" strokeWidth={15} fill="none" strokeLinecap="round" />
    {[-1, 1].map((s) => (
      <g key={s}>
        <rect x={s * 120 - 22} y={-86} width={44} height={70} rx={18} fill="#3a3f48" />
        <rect x={s * 120 - 13} y={-74} width={26} height={46} rx={12} fill={C.mustard} />
      </g>
    ))}
  </g>
);

/** A slouchy rib-knit beanie, sitting high enough for the ears to show. Part of the head. */
const Beanie: FC = () => (
  <g>
    <path d="M -110 -84 C -112 -186 112 -186 110 -84 Z" fill={C.mustard} />
    <path d="M -116 -100 L 116 -100 L 114 -72 L -114 -72 Z" fill={C.mustardDark} />
    {[-90, -60, -30, 0, 30, 60, 90].map((x) => (
      <path key={x} d={`M ${x} -98 L ${x} -74`} stroke="#8f6420" strokeWidth={3} />
    ))}
  </g>
);

/* ---------- round 8: shoes ---------- */

type ShoeLook = {
  upper: string;
  dark: string;
  sole: string;
  /** Top of the shaft, for shoes that come up the ankle. */
  shaft?: number;
  toe?: string;
  laces?: string;
  stripe?: string;
  shine?: boolean;
};

const SHOES: Record<Shoe, ShoeLook> = {
  canvas: {upper: '#efe8da', dark: '#cfc6b4', sole: '#fbf8f1', laces: '#a89f8e', stripe: C.mustard},
  trainers: {upper: C.teal, dark: C.tealDark, sole: '#f4f0e8', laces: '#f4f0e8', stripe: C.mustard},
  chukka: {upper: '#b98552', dark: '#93653a', sole: '#d9a15c', shaft: 262, laces: '#5a3a22'},
  'high-tops': {upper: '#3b3f46', dark: C.teal, sole: '#f4f0e8', shaft: 256, laces: '#f4f0e8'},
  wellies: {upper: C.mustard, dark: C.mustardDark, sole: '#3a2a20', shaft: 252, shine: true},
};

/** Both shoes, seen from the front, in place of the bare feet. */
const Shoes: FC<{kind: Shoe}> = ({kind}) => {
  const k = SHOES[kind];
  return (
    <g>
      {[-1, 1].map((s) => {
        const x = s * 64;
        return (
          <g key={s}>
            {k.shaft && <rect x={x - 38} y={k.shaft} width={76} height={306 - k.shaft} rx={16} fill={k.upper} />}
            {k.shaft && <rect x={x - 38} y={k.shaft} width={76} height={12} rx={6} fill={k.dark} />}
            {k.shine && <rect x={x - 26} y={k.shaft! + 18} width={9} height={36} rx={4.5} fill="#fff" fillOpacity={0.35} />}
            <ellipse cx={x} cy={316} rx={56} ry={15} fill={k.sole} />
            <ellipse cx={x} cy={306} rx={52} ry={21} fill={k.upper} />
            {k.toe && <ellipse cx={x} cy={312} rx={34} ry={10} fill={k.toe} />}
            {k.stripe && <path d={`M ${x - s * 50} 304 Q ${x - s * 20} 316 ${x + s * 30} 300`} stroke={k.stripe} strokeWidth={5} fill="none" strokeLinecap="round" />}
            {k.laces &&
              [292, 300].map((y) => <path key={y} d={`M ${x - 11} ${y} L ${x + 11} ${y}`} stroke={k.laces} strokeWidth={4} strokeLinecap="round" />)}
            {k.shaft && k.laces &&
              [k.shaft + 16, k.shaft + 26].filter((y) => y < 290).map((y) => <path key={y} d={`M ${x - 9} ${y} L ${x + 9} ${y}`} stroke={k.laces} strokeWidth={4} strokeLinecap="round" />)}
          </g>
        );
      })}
    </g>
  );
};

/* ---------- round 7: more jackets, and accessories ---------- */

const DENIM: Cloth = {color: '#4d6f96', dark: '#36526f'};
const CORD: Cloth = {color: '#76703f', dark: '#58532d'};
const BOMBER: Cloth = {color: '#2e4a63', dark: '#213649'};
const OATMEAL: Cloth = {color: '#d8c7a2', dark: '#b29e77'};
const TEAL_FLANNEL: Cloth = {color: '#2f6f6b', dark: '#1d4a47'};
const TRACK: Cloth = {color: '#c98a2e', dark: '#9f6a1f'};
const BRASS = '#c9a24a';

/** A pointed shirt collar on the left panel. */
const Collar: FC<{fill: string}> = ({fill}) => <path d="M -66 -148 L -26 -116 L -54 -94 L -84 -126 Z" fill={fill} />;

const Denim: FC<{under?: Print}> = ({under}) => {
  const gap = under ? UNDER_GAP : 34;
  const v = under ? -70 : -40;
  const stitch = {stroke: C.mustard, strokeWidth: 2.5, strokeDasharray: '5 5', fill: 'none'};
  return (
    <g>
      <UnderTee plain={OFF_WHITE} under={under} />
      <OpenJacket
        {...DENIM}
        gap={gap}
        v={v}
        side={
          <g>
            <path d={panelEdge(gap, v)} transform="translate(-9 0)" {...stitch} />
            <path d={`M -154 -40 L ${-gap - 4} -28`} {...stitch} />
            <path d="M -118 40 L -118 172" {...stitch} />
            <rect x={-146} y={-14} width={50} height={52} rx={4} fill={DENIM.dark} fillOpacity={0.35} />
            <path d="M -148 -18 L -94 -18 L -96 6 L -121 14 L -146 6 Z" fill={DENIM.color} stroke={DENIM.dark} strokeWidth={3} />
            <circle cx={-121} cy={4} r={5} fill={BRASS} />
            {[-20, 40, 100, 156].map((y) => (
              <circle key={y} cx={-gap - 13} cy={y} r={6} fill={BRASS} />
            ))}
            <Collar fill={DENIM.dark} />
          </g>
        }
      />
    </g>
  );
};

const Cord: FC<{under?: Print}> = ({under}) => {
  const gap = under ? UNDER_GAP : 34;
  const v = under ? -70 : -40;
  const id = `cord-panel-${gap}`;
  return (
    <g>
      <defs>
        <clipPath id={id}>
          <path d={panel(gap, v)} />
        </clipPath>
      </defs>
      <UnderTee plain={OFF_WHITE} under={under} />
      <OpenJacket
        {...CORD}
        gap={gap}
        v={v}
        clip={id}
        pattern={
          <g>
            {Array.from({length: 11}, (_, i) => -160 + i * 9).map((x) => (
              <path key={x} d={`M ${x} -160 L ${x} 200`} stroke={CORD.dark} strokeWidth={2.5} strokeOpacity={0.45} />
            ))}
          </g>
        }
        side={
          <g>
            <rect x={-146} y={-6} width={52} height={60} rx={5} fill={CORD.color} stroke={CORD.dark} strokeWidth={4} />
            <path d="M -146 10 L -94 10" stroke={CORD.dark} strokeWidth={4} />
            {[-10, 50, 110, 160].map((y) => (
              <circle key={y} cx={-gap - 13} cy={y} r={6} fill="#4a2f1c" />
            ))}
            <Collar fill={CORD.dark} />
          </g>
        }
      />
    </g>
  );
};

/** Rib knit: a band with vertical ridges and two mustard stripes. */
const Rib: FC<{x0: number; x1: number; y0: number; y1: number}> = ({x0, x1, y0, y1}) => (
  <g>
    <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} fill={BOMBER.dark} />
    {Array.from({length: Math.floor((x1 - x0) / 8)}, (_, i) => x0 + 4 + i * 8).map((x) => (
      <path key={x} d={`M ${x} ${y0 + 2} L ${x} ${y1 - 2}`} stroke="#18283a" strokeWidth={2} />
    ))}
    <rect x={x0} y={y0 + 8} width={x1 - x0} height={4} fill={C.mustard} />
    <rect x={x0} y={y0 + 16} width={x1 - x0} height={4} fill={C.mustard} />
  </g>
);

const Bomber: FC<{under?: Print}> = ({under}) => {
  const gap = under ? UNDER_GAP : 30;
  const v = under ? -70 : -50;
  return (
    <g>
      <UnderTee plain={CHARCOAL} under={under} />
      <OpenJacket
        {...BOMBER}
        gap={gap}
        v={v}
        side={
          <g>
            <Rib x0={-157} x1={-gap} y0={162} y1={198} />
            <path d={panelEdge(gap, v)} stroke="#c9c2b2" strokeWidth={4} strokeDasharray="2 4" fill="none" />
            <path d="M -66 -146 C -50 -124 -40 -112 -36 -100" stroke={BOMBER.dark} strokeWidth={22} fill="none" strokeLinecap="round" />
            <path d="M -70 -150 C -54 -128 -44 -116 -40 -104" stroke={C.mustard} strokeWidth={4} fill="none" />
            <path d="M -142 70 L -106 40" stroke={BOMBER.dark} strokeWidth={10} strokeLinecap="round" />
          </g>
        }
      />
    </g>
  );
};

const ShawlCardigan: FC<{under?: Print}> = ({under}) => {
  const gap = under ? 78 : 46;
  const v = under ? -50 : 20;
  return (
    <g>
      <UnderTee plain={OFF_WHITE} under={under} />
      <OpenJacket
        {...OATMEAL}
        gap={gap}
        v={v}
        side={
          <g>
            {/* cable knit: a chain of twists down the front */}
            {[-20, 14, 48, 82, 116, 150].map((y) => (
              <path key={y} d={`M -128 ${y} C -112 ${y + 8} -112 ${y + 26} -128 ${y + 34} M -112 ${y} C -128 ${y + 8} -128 ${y + 26} -112 ${y + 34}`} stroke={OATMEAL.dark} strokeWidth={5} fill="none" />
            ))}
            <path d={panelEdge(gap, v)} transform="translate(-14 0)" stroke="#cbb88f" strokeWidth={30} fill="none" />
            <path d={panelEdge(gap, v)} transform="translate(-30 0)" stroke={OATMEAL.dark} strokeWidth={3} fill="none" />
            {[60, 126].map((y) => (
              <g key={y}>
                <rect x={-gap - 34} y={y - 6} width={26} height={12} rx={6} fill="#6e4f2a" />
              </g>
            ))}
          </g>
        }
      />
    </g>
  );
};

const TrackJacket: FC<{under?: Print}> = ({under}) => {
  const gap = under ? UNDER_GAP : 26;
  const v = under ? -70 : -60;
  return (
    <g>
      <UnderTee plain={OFF_WHITE} under={under} />
      <OpenJacket
        {...TRACK}
        gap={gap}
        v={v}
        side={
          <g>
            <path d={panelEdge(gap, v)} transform="translate(-10 0)" stroke={C.creamLight} strokeWidth={8} fill="none" />
            <path d={panelEdge(gap, v)} transform="translate(-20 0)" stroke={C.teal} strokeWidth={8} fill="none" />
            <path d={panelEdge(gap, v)} stroke="#e8e1d2" strokeWidth={3} strokeDasharray="2 4" fill="none" />
            <path d="M -66 -146 C -54 -132 -46 -122 -42 -112" stroke={TRACK.dark} strokeWidth={20} fill="none" strokeLinecap="round" />
          </g>
        }
      />
    </g>
  );
};

/** A 5x4 pixel heart, as [column, row] cells. */
const PIXEL_HEART: [number, number][] = [[0, 0], [1, 0], [3, 0], [4, 0], [0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [1, 2], [2, 2], [3, 2], [2, 3]];

/** Three enamel pins on the viewer's-left front: a pixel heart, an in-game blast and a star. */
const Pins: FC = () => (
  <g>
    <g transform="translate(-94 -52)">
      {PIXEL_HEART.map(([px, py]) => (
        <rect key={`${px}${py}`} x={px * 6 - 15} y={py * 6 - 12} width={6} height={6} fill="#d24b3e" />
      ))}
    </g>
    <g transform="translate(-98 -16)">
      <path d="M 0 -18 L 5 -6 L 17 -9 L 9 1 L 17 12 L 4 8 L 0 19 L -5 8 L -17 12 L -9 1 L -17 -9 L -5 -6 Z" fill={C.mustard} stroke="#a04a20" strokeWidth={2.5} strokeLinejoin="round" />
      <circle cx={0} cy={1} r={5} fill="#fff4d8" />
    </g>
    <g transform="translate(-102 24)">
      <circle r={15} fill={C.teal} stroke={C.creamLight} strokeWidth={3} />
      <path d="M 0 -9 L 2.6 -3 L 9 -3 L 4 1.5 L 5.6 8 L 0 4.4 L -5.6 8 L -4 1.5 L -9 -3 L -2.6 -3 Z" fill={C.creamLight} />
    </g>
  </g>
);

/** A chunky digital watch on the forearm, just above the paw. */
const Watch: FC<{arm: ArmSpec}> = ({arm}) => {
  const dx = arm.p[0] - arm.e[0];
  const dy = arm.p[1] - arm.e[1];
  const len = Math.hypot(dx, dy);
  const x = arm.p[0] - (dx / len) * 34;
  const y = arm.p[1] - (dy / len) * 34;
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`}>
      <rect x={-8} y={-27} width={16} height={54} rx={4} fill="#2c3038" />
      <rect x={-13} y={-16} width={26} height={32} rx={6} fill="#4a4f59" />
      <rect x={-8} y={-11} width={16} height={22} rx={3} fill="#b9c99a" />
      <path d="M -3 -6 L -3 6 M 3 -6 L 3 6" stroke="#2e3a22" strokeWidth={2.5} />
    </g>
  );
};

/** A closed laptop with stickers, carried in place of the notebook. */
const Laptop: FC<{x: number; y: number; rot: number}> = ({x, y, rot}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`}>
    <rect x={-62} y={-84} width={124} height={168} rx={10} fill="#a9adb4" />
    <rect x={-62} y={-84} width={10} height={168} rx={4} fill="#8c9097" />
    <circle cx={30} cy={-50} r={18} fill={C.teal} />
    <path d="M -8 -56 L -4 -46 L 6 -46 L -2 -40 L 1 -30 L -8 -36 L -17 -30 L -14 -40 L -22 -46 L -12 -46 Z" transform="translate(38 -6)" fill={C.creamLight} />
    <rect x={14} y={-12} width={34} height={24} rx={4} fill={C.mustard} transform="rotate(-10 31 0)" />
    {PIXEL_HEART.map(([px, py]) => (
      <rect key={`${px}${py}`} x={14 + px * 7} y={22 + py * 7} width={7} height={7} fill="#d24b3e" />
    ))}
    <rect x={14} y={56} width={38} height={18} rx={9} fill="#f1ece2" />
  </g>
);

const ROUND_GLASSES: Outfit[] = [
  'professor', 'explainer', 'mix', 'zip-hoodie', 'studio', 'flannel', 'cardigan', 'chore', 'tee-beanie', 'tee',
  'denim', 'cord', 'bomber', 'shawl', 'flannel-teal', 'track',
];

const SWEATER_CLOTH: Cloth = {color: C.mustard, dark: C.mustardDark};
const SLEEVES: Partial<Record<Outfit, Cloth>> = {
  explainer: SWEATER_CLOTH,
  mix: SWEATER_CLOTH,
  lab: HOODIE,
  'zip-hoodie': ZIP_HOODIE,
  studio: TEAL_KNIT,
  flannel: FLANNEL,
  cardigan: CARDIGAN,
  chore: CANVAS,
  'tee-beanie': CHARCOAL,
  tee: CHARCOAL,
  denim: DENIM,
  cord: CORD,
  bomber: BOMBER,
  shawl: OATMEAL,
  'flannel-teal': TEAL_FLANNEL,
  track: TRACK,
};

const Arm: FC<{shoulder: [number, number]; arm: ArmSpec; sleeve?: Cloth}> = ({shoulder, arm, sleeve}) => {
  const d = `M ${shoulder[0]} ${shoulder[1]} Q ${arm.e[0]} ${arm.e[1]} ${arm.p[0]} ${arm.p[1]}`;
  return (
    <g>
      <path d={d} stroke={sleeve?.dark ?? C.outline} strokeWidth={sleeve ? 54 : 50} strokeLinecap="round" fill="none" />
      <path d={d} stroke={sleeve?.color ?? C.furArm} strokeWidth={sleeve ? 46 : 42} strokeLinecap="round" fill="none" />
      <Paw arm={arm} color={C.furDark} />
    </g>
  );
};

export type OtterProps = {
  x: number;
  y: number;
  scale: number;
  expr: Expression;
  outfit?: Outfit;
  /** A named pose, or a blended one from `mixPoses`. */
  pose?: Pose | PoseSpec;
  /** Head tilt in degrees, positive leans to the viewer's right. */
  tilt?: number;
  blink?: boolean;
  /** Drawn on the open notebook's pages in the `write` pose. */
  notebook?: ReactNode;
  /** The print on the tee: for the tee outfit, or a tee under any open jacket. */
  print?: Print;
  /** Small extras, such as rectangular glasses, pins or a watch. */
  extras?: Accessory[];
  shoes?: Shoe;
  shadow?: boolean;
};

/** The pebbles' arc over the head, as cubic Bezier points. */
const JUGGLE: [number, number][] = [[-172, -150], [-270, -520], [270, -520], [172, -150]];
const onJuggle = (t: number) => {
  const m = 1 - t;
  const w = [m * m * m, 3 * m * m * t, 3 * m * t * t, t * t * t];
  return {x: w.reduce((a, k, i) => a + k * JUGGLE[i][0], 0), y: w.reduce((a, k, i) => a + k * JUGGLE[i][1], 0)};
};

const SHOULDER_L: [number, number] = [-112, -100];
const SHOULDER_R: [number, number] = [112, -100];

export const Otter: FC<OtterProps> = ({x, y, scale, expr, outfit = 'professor', pose = 'rest', tilt = 0, blink = false, notebook, print, extras = [], shoes, shadow = true}) => {
  const spec = typeof pose === 'string' ? POSES[pose] : pose;
  const book = spec.book;
  const head = (
    <g transform={`translate(0 ${HEAD_Y}) rotate(${tilt} 0 95)`}>
      <OtterHead expr={expr} outfit={outfit} blink={blink} extras={extras} />
    </g>
  );
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      {shadow && <ellipse cx={20} cy={322} rx={230} ry={24} fill="#3b2a1a" fillOpacity={0.14} />}
      <Tail />
      {outfit === 'zip-hoodie' && <HoodBehind />}
      <path d={TORSO} fill={C.fur} />
      <ellipse cx={0} cy={118} rx={104} ry={158} fill={C.cream} />
      <ellipse cx={0} cy={-116} rx={58} ry={50} fill={C.cream} />
      {shoes ? <Shoes kind={shoes} /> : <Feet />}
      {outfit === 'professor' && <Professor />}
      {outfit === 'naturalist' && <Naturalist />}
      {outfit === 'workshop' && <Workshop />}
      {outfit === 'lab' && <Hood />}
      {(outfit === 'explainer' || outfit === 'mix') && <Sweater {...SWEATER_CLOTH} />}
      {outfit === 'lab' && <Hoodie />}
      {(outfit === 'lab' || outfit === 'mix') && <Lanyard strap={outfit === 'lab' ? C.mustard : C.teal} />}
      {outfit === 'zip-hoodie' && <ZipHoodie />}
      {outfit === 'studio' && <Sweater {...TEAL_KNIT} />}
      {outfit === 'flannel' && <Flannel under={print} />}
      {outfit === 'cardigan' && <Cardigan under={print} />}
      {outfit === 'chore' && <ChoreJacket under={print} />}
      {(outfit === 'tee-beanie' || outfit === 'tee') && <GraphicTee print={print} />}
      {outfit === 'denim' && <Denim under={print} />}
      {outfit === 'cord' && <Cord under={print} />}
      {outfit === 'bomber' && <Bomber under={print} />}
      {outfit === 'shawl' && <ShawlCardigan under={print} />}
      {outfit === 'flannel-teal' && <Flannel under={print} cloth={TEAL_FLANNEL} line={C.creamLight} />}
      {outfit === 'track' && <TrackJacket under={print} />}
      {extras.includes('pins') && <Pins />}
      {head}
      {(outfit === 'lab' || outfit === 'mix') && <Headphones />}
      {book?.kind === 'closed' && !extras.includes('laptop') && <ClosedNotebook x={book.x} y={book.y} rot={book.rot} />}
      {book?.kind === 'closed' && extras.includes('laptop') && <Laptop x={book.x} y={book.y} rot={book.rot} />}
      {book?.kind === 'open' && (
        <OpenNotebook x={book.x} y={book.y} rot={book.rot}>
          {notebook}
        </OpenNotebook>
      )}
      <Arm shoulder={SHOULDER_L} arm={spec.L} sleeve={SLEEVES[outfit]} />
      {!spec.rightInFront && <Arm shoulder={SHOULDER_R} arm={spec.R} sleeve={SLEEVES[outfit]} />}
      {spec.pencil && (
        <g transform={`translate(${spec.R.p[0] - 4} ${spec.R.p[1] + 6}) rotate(-140)`}>
          <Pencil length={90} />
        </g>
      )}
      {spec.rightInFront && <Arm shoulder={SHOULDER_R} arm={spec.R} sleeve={SLEEVES[outfit]} />}
      {extras.includes('watch') && <Watch arm={spec.L} />}
      {spec.pebbles && (
        <g>
          <path d={`M ${JUGGLE[0][0]} ${JUGGLE[0][1]} C ${JUGGLE[1][0]} ${JUGGLE[1][1]} ${JUGGLE[2][0]} ${JUGGLE[2][1]} ${JUGGLE[3][0]} ${JUGGLE[3][1]}`} stroke={C.ink} strokeWidth={3} strokeDasharray="4 14" strokeOpacity={0.3} fill="none" strokeLinecap="round" />
          <Pebble {...onJuggle(0.27)} rot={-20} size={1.3} />
          <Pebble {...onJuggle(0.52)} rot={30} size={1.3} tint="#9aa6a0" />
          <Pebble {...onJuggle(0.8)} rot={10} size={1.3} tint="#b7aa98" />
        </g>
      )}
    </g>
  );
};
