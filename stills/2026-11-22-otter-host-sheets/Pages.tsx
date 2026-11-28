// The four sheets: outfit directions, expressions, poses, and the host in use.

import type {FC} from 'react';
import {FONT, FONT_WEIGHT} from '../../lib/text';
import type {PageProps} from '../../lib/still';
import {C, Otter, OtterHead, type Accessory, type Expression, type Shoe, type Outfit, type Pose} from '../../lib/otter/Otter';
import type {Print} from '../../lib/otter/Prints';
import {ACCENT, BODY_FONT, Caption, grid, Heading, INK, Paper, unit} from '../../lib/sheet';

const KICKER = 'Otter host · character study';
const portrait = (w: number, h: number) => h > w;

// Figure bounds in Otter's local units (see art/Otter.tsx).
const FIG = {w: 620, h: 720, midY: -20};
// The pose sheet leaves room above the head for the juggled pebbles.
const POSE_FIG = {w: 620, h: 800, midY: -60};
const HEAD = {w: 290, h: 280, midY: -28};

const contentBox = (width: number, height: number) => {
  const u = unit(width, height);
  return {x: 50 * u, y: 220 * u, w: width - 100 * u, h: height - 250 * u};
};

/* ---------- expressions shared by the sheets ---------- */

export const EXPRESSIONS: {name: string; note: string; expr: Expression; tilt?: number}[] = [
  {name: 'Calm', note: 'the resting face', expr: {mouth: 'smile'}},
  {name: 'Explaining', note: 'mid-sentence', expr: {mouth: 'talk', talk: 0.7, brows: [0.3, 0.3], look: [0.2, 0]}},
  {name: 'Curious', note: 'head tilt, one brow', expr: {mouth: 'o', brows: [-0.2, 0.9], browTilt: 0.5, look: [0.6, -0.5]}, tilt: 12},
  {name: 'Aha!', note: 'the quiet kind', expr: {eyes: 'wide', mouth: 'grin', brows: [1, 1], browTilt: 0.3}},
  {name: 'Thinking', note: 'eyes up, half a smile', expr: {mouth: 'smirk', brows: [0.5, -0.3], browTilt: -0.3, look: [-0.7, -0.8]}, tilt: -6},
  {name: 'Warm', note: '"oh, that’s lovely"', expr: {eyes: 'happy', mouth: 'smile', browTilt: 0.6, blush: 1}},
  {name: 'Well.', note: 'deadpan, to camera', expr: {eyes: 'half', mouth: 'flat', brows: [-0.2, -0.2]}},
];

/* ---------- 1: outfit directions ---------- */

type Direction = {outfit: Outfit; name: string; note: string; print?: Print; extras?: Accessory[]; shoes?: Shoe};

const DIRECTIONS: Direction[] = [
  {outfit: 'professor', name: 'A · Professor', note: 'round glasses, sweater vest, bow tie'},
  {outfit: 'naturalist', name: 'B · Field naturalist', note: 'bucket hat, scarf, satchel'},
  {outfit: 'workshop', name: 'C · Workshop', note: 'apron, square glasses, ear pencil'},
];

// Round 2, after feedback on round 1: not the naturalist; the professor is
// closest but too pretentious (he explains things, he isn't a professor); the
// builder should be less shop class, more computer lab.
const DIRECTIONS_2: Direction[] = [
  {outfit: 'explainer', name: 'D · Everyday explainer', note: 'crewneck sweater, shirt collar, round glasses'},
  {outfit: 'lab', name: 'E · Computer lab', note: 'hoodie, headphones, lanyard badge'},
  {outfit: 'mix', name: 'F · Explainer in the lab', note: 'D’s sweater with E’s headphones and badge'},
];

// Round 3, after feedback on round 2: no badge; the hoodie and headphones have
// potential but didn't read from the front; try a wider range. A relaxed, open
// cardigan was suggested ("not so uptight, buttoned up and bow tie").
const DIRECTIONS_3: Direction[] = [
  {outfit: 'zip-hoodie', name: 'G · Zip hoodie', note: 'open over a tee, hood on the shoulders'},
  {outfit: 'studio', name: 'H · Headphones on', note: 'worn over the ears, teal sweater'},
  {outfit: 'flannel', name: 'I · Flannel overshirt', note: 'open over a mustard tee'},
  {outfit: 'cardigan', name: 'J · Relaxed cardigan', note: 'open, unbuttoned, over a tee'},
  {outfit: 'chore', name: 'K · Chore jacket', note: 'canvas, patch pocket, pencil'},
  {outfit: 'tee-beanie', name: 'L · Tee and beanie', note: 'long-sleeve game-loop tee'},
];

// Round 4, after feedback on round 3: I, J and K work; L might work with the
// right shirt image. He's not a hipster (so no beanie), and his one strong
// design opinion is that every game needs more explosions. Same plain tee,
// six prints.
const PRINTS: Direction[] = [
  {outfit: 'tee', print: 'boom', name: 'L1 · Boom', note: 'comic-book sound effect'},
  {outfit: 'tee', print: 'pixel-boom', name: 'L2 · Pixel explosion', note: '8-bit game effect'},
  {outfit: 'tee', print: 'shake', name: 'L3 · Screen shake', note: 'game feel, turned up'},
  {outfit: 'tee', print: 'more-explosions', name: 'L4 · Needs more explosions', note: 'his notes on every game (in the game)'},
  {outfit: 'tee', print: 'dpad', name: 'L5 · Controller', note: 'cross pad and two buttons'},
  {outfit: 'tee', print: 'heart', name: 'L6 · Pixel heart', note: 'an extra life'},
];

// Round 5: prints styled after the series' own game explosions (the battle
// video), alone and under the shortlisted jackets.
const SERIES_PRINTS: Direction[] = [
  {outfit: 'tee', print: 'fireball', name: 'P1 · Fireball', note: 'in the battle video’s style'},
  {outfit: 'tee', print: 'gunship', name: 'P2 · Gunship at dusk', note: 'the series’ signature shot'},
  {outfit: 'cardigan', print: 'fireball', name: 'J + P1', note: 'cardigan over the fireball tee'},
  {outfit: 'flannel', print: 'gunship', name: 'I + P2', note: 'flannel over the gunship tee'},
  {outfit: 'chore', print: 'fireball', name: 'K + P1', note: 'chore jacket over the fireball tee'},
  {outfit: 'cardigan', print: 'gunship', name: 'J + P2', note: 'cardigan over the gunship tee'},
];

// Round 6: the flannel (I) and cardigan (J) worked over the gunship tee. A
// print works when it can be recognized under the open jacket: the gunship
// did, most explosions didn't. Six prints, alternating the two jackets.
const ROUND_6: Direction[] = [
  {outfit: 'cardigan', print: 'gunship-tilt', name: 'Q1 · Gunship, tilted', note: 'nose down, speed lines'},
  {outfit: 'flannel', print: 'tank', name: 'Q2 · Tank at dusk', note: 'the gunship’s ground partner'},
  {outfit: 'cardigan', print: 'rocket', name: 'Q3 · Rocket', note: 'climbing, smoke trail'},
  {outfit: 'flannel', print: 'shooter', name: 'Q4 · Space shooter', note: 'ship firing at a diamond'},
  {outfit: 'cardigan', print: 'controller', name: 'Q5 · Controller', note: 'chunky silhouette'},
  {outfit: 'flannel', print: 'sprite', name: 'Q6 · Pixel self-portrait', note: 'himself, 8x8'},
];

// Round 7: the wardrobe is settled (flannel or cardigan over a print tee), but
// the person wanted more clothing options and possibly accessories. Six more
// open layers over the kept prints, then accessories on the two kept jackets.
const ROUND_7_JACKETS: Direction[] = [
  {outfit: 'denim', print: 'gunship-tilt', name: 'R1 · Denim jacket', note: 'brass buttons, mustard stitching'},
  {outfit: 'cord', print: 'tank', name: 'R2 · Cord overshirt', note: 'olive corduroy, patch pocket'},
  {outfit: 'bomber', print: 'rocket', name: 'R3 · Bomber', note: 'navy, striped rib knit'},
  {outfit: 'shawl', print: 'shooter', name: 'R4 · Shawl cardigan', note: 'chunky oatmeal knit, cable'},
  {outfit: 'flannel-teal', print: 'sprite', name: 'R5 · Teal flannel', note: 'the flannel in the series’ teal'},
  {outfit: 'track', print: 'gunship-tilt', name: 'R6 · Track jacket', note: 'mustard, teal and cream stripes'},
];

const ROUND_7_EXTRAS: Direction[] = [
  {outfit: 'flannel', print: 'gunship-tilt', extras: ['square-glasses'], name: 'S1 · Rectangular glasses', note: 'the open question: round or square'},
  {outfit: 'cardigan', print: 'rocket', extras: ['ear-pencil'], name: 'S2 · Pencil behind the ear', note: 'from the brief’s props'},
  {outfit: 'cardigan', print: 'tank', extras: ['pins'], name: 'S3 · Enamel pins', note: 'pixel heart, in-game blast, star'},
  {outfit: 'flannel', print: 'shooter', extras: ['watch'], name: 'S4 · Digital watch', note: 'chunky, on the left wrist'},
  {outfit: 'cardigan', print: 'gunship-tilt', extras: ['laptop'], name: 'S5 · Laptop', note: 'stickered, in place of the notebook'},
  {outfit: 'flannel', print: 'sprite', extras: ['ear-pencil', 'pins', 'watch'], name: 'S6 · A few together', note: 'pencil, pins and watch'},
];

const Directions: FC<PageProps & {list: Direction[]; title: string; note: string; pose?: Pose}> = ({width, height, list, title, note, pose = 'rest'}) => {
  const u = unit(width, height);
  const cap = (list.length > 3 ? 80 : 90) * u;
  const cells = grid(list.length, portrait(width, height) ? 2 : 3, contentBox(width, height));
  return (
    <Paper width={width} height={height}>
      <Heading width={width} height={height} kicker={KICKER} title={title} note={note} />
      {cells.map((c, i) => {
        const d = list[i];
        // Six to a page leaves less room above each head, so allow for hats.
        const fig = list.length > 3 ? POSE_FIG : FIG;
        const s = Math.min((c.w * 0.92) / fig.w, (c.h - cap) / fig.h);
        const top = c.cy - c.h / 2;
        return (
          <g key={d.name}>
            <Otter x={c.cx} y={top + (c.h - cap) / 2 - fig.midY * s} scale={s} outfit={d.outfit} print={d.print} extras={d.extras} shoes={d.shoes} expr={{mouth: 'smile', browTilt: 0.2}} pose={pose} />
            <Caption x={c.cx} y={top + c.h - cap + 32 * u} size={(list.length > 3 ? 28 : 30) * u} label={d.name} note={d.note} />
          </g>
        );
      })}
    </Paper>
  );
};

export const DirectionsPage: FC<PageProps> = (p) => (
  <Directions {...p} list={DIRECTIONS} title="Three outfit directions" note="Same otter, same notebook; pick one or mix." />
);

export const Directions2Page: FC<PageProps> = (p) => (
  <Directions {...p} list={DIRECTIONS_2} title="Round 2: less professor" note={'He explains things; he isn’t actually a professor.'} />
);

export const Directions3Page: FC<PageProps> = (p) => (
  <Directions {...p} list={DIRECTIONS_3} pose="wave" title="Round 3: six casual looks" note="No badge; hood and headphones redrawn to read from the front." />
);

export const PrintsPage: FC<PageProps> = (p) => (
  <Directions {...p} list={PRINTS} pose="stand" title="Round 4: shirt prints for L" note="No beanie (not a hipster). His design rule: more explosions in every game." />
);

export const SeriesPrintsPage: FC<PageProps> = (p) => (
  <Directions {...p} list={SERIES_PRINTS} pose="stand" title="Round 5: series explosions" note="Prints in the style of the earlier game videos, alone and under jackets." />
);

export const Round6Page: FC<PageProps> = (p) => (
  <Directions {...p} list={ROUND_6} pose="stand" title="Round 6: prints that read" note="Flannel or cardigan, open; bold silhouettes that show between the fronts." />
);

export const Round7JacketsPage: FC<PageProps> = (p) => (
  <Directions {...p} list={ROUND_7_JACKETS} pose="stand" title="Round 7: more jackets" note="Six more open layers, each over one of the kept prints." />
);

export const Round7ExtrasPage: FC<PageProps> = (p) => (
  <Directions {...p} list={ROUND_7_EXTRAS} pose="stand" title="Round 7: accessories" note="Small extras on the kept flannel and cardigan." />
);

// Round 8: shoes, which may not read from the front; a close-up page shows them larger.
const ROUND_8: Direction[] = [
  {outfit: 'cardigan', print: 'gunship-tilt', name: 'T1 · Barefoot', note: 'as he is now'},
  {outfit: 'flannel', print: 'tank', shoes: 'canvas', name: 'T2 · Canvas low-tops', note: 'off-white, mustard stripe'},
  {outfit: 'cardigan', print: 'rocket', shoes: 'trainers', name: 'T3 · Retro trainers', note: 'teal, mustard stripe'},
  {outfit: 'flannel', print: 'shooter', shoes: 'chukka', name: 'T4 · Chukka boots', note: 'tan suede, crepe sole'},
  {outfit: 'cardigan', print: 'sprite', shoes: 'high-tops', name: 'T5 · High-tops', note: 'charcoal, teal padded collar'},
  {outfit: 'flannel', print: 'gunship-tilt', shoes: 'wellies', name: 'T6 · Wellies', note: 'mustard, for the riverbank'},
];

export const Round8ShoesPage: FC<PageProps> = (p) => (
  <Directions {...p} list={ROUND_8} pose="stand" title="Round 8: shoes" note="Probably hard to read from the front; see the close-ups." />
);

/** The same six, cropped to the feet and drawn larger. */
export const Round8CloseUpPage: FC<PageProps> = ({width, height}) => {
  const u = unit(width, height);
  const cap = 80 * u;
  const cells = grid(ROUND_8.length, portrait(width, height) ? 2 : 3, contentBox(width, height));
  // The region shown, in the otter's local units: the hem down to the ground.
  const view = {x: -190, y: 150, w: 380, h: 190};
  return (
    <Paper width={width} height={height}>
      <Heading width={width} height={height} kicker={KICKER} title="Round 8: shoes, close up" note="The same six, from the hem down." />
      {cells.map((c, i) => {
        const d = ROUND_8[i];
        const s = Math.min((c.w * 0.9) / view.w, (c.h - cap - 20 * u) / view.h);
        const top = c.cy - c.h / 2 + 10 * u;
        const bw = view.w * s;
        const bh = view.h * s;
        const bx = c.cx - bw / 2;
        const id = `shoe-crop-${i}`;
        return (
          <g key={d.name}>
            <defs>
              <clipPath id={id}>
                <rect x={bx} y={top} width={bw} height={bh} rx={16 * u} />
              </clipPath>
            </defs>
            <rect x={bx} y={top} width={bw} height={bh} rx={16 * u} fill="#efe5d0" />
            <g clipPath={`url(#${id})`}>
              <Otter x={bx - view.x * s} y={top - view.y * s} scale={s} outfit={d.outfit} print={d.print} shoes={d.shoes} expr={{mouth: 'smile'}} pose="stand" />
            </g>
            <Caption x={c.cx} y={top + bh + 36 * u} size={28 * u} label={d.name} note={d.note} />
          </g>
        );
      })}
    </Paper>
  );
};

/* ---------- 2: expressions ---------- */

export const ExpressionsPage: FC<PageProps> = ({width, height}) => {
  const u = unit(width, height);
  const cap = 84 * u;
  const cells = grid(EXPRESSIONS.length, portrait(width, height) ? 2 : 4, contentBox(width, height));
  return (
    <Paper width={width} height={height}>
      <Heading width={width} height={height} kicker={KICKER} title="Expressions" note="Brows and small eye changes do most of the acting." />
      {cells.map((c, i) => {
        const e = EXPRESSIONS[i];
        const s = Math.min((c.w * 0.8) / HEAD.w, (c.h - cap) / HEAD.h) * 0.92;
        const top = c.cy - c.h / 2;
        const cy = top + (c.h - cap) / 2 - HEAD.midY * s;
        return (
          <g key={e.name}>
            <ellipse cx={c.cx} cy={cy} rx={HEAD.w * s * 0.62} ry={HEAD.h * s * 0.55} fill="#fff" fillOpacity={0.35} />
            <g transform={`translate(${c.cx} ${cy}) scale(${s}) rotate(${e.tilt ?? 0} 0 95)`}>
              <OtterHead expr={e.expr} />
            </g>
            <Caption x={c.cx} y={top + c.h - cap + 30 * u} size={28 * u} label={e.name} note={e.note} />
          </g>
        );
      })}
    </Paper>
  );
};

/* ---------- 3: poses ---------- */

const LoopDoodle: FC = () => (
  <g stroke="#5a6b75" strokeWidth={3} fill="none" strokeLinecap="round">
    <circle cx={-92} cy={-30} r={18} />
    <circle cx={-40} cy={30} r={18} />
    <circle cx={-110} cy={46} r={18} />
    <path d="M -76 -20 Q -52 -8 -46 10 M -58 40 Q -78 56 -92 50 M -116 28 Q -116 4 -104 -14" />
    <path d="M 30 -40 L 110 -40 M 30 -10 L 96 -10 M 30 20 L 104 20" stroke="#8a9aa3" />
  </g>
);

const POSES: {pose: Pose; name: string; note: string; expr: Expression; tilt?: number}[] = [
  {pose: 'wave', name: 'Hello', note: 'opening the episode', expr: {mouth: 'talk', talk: 0.5, browTilt: 0.4}},
  {pose: 'present', name: 'Over here', note: 'presenting to a slide', expr: {mouth: 'talk', talk: 0.6, look: [-1, 0]}, tilt: -6},
  {pose: 'point', name: 'Aha!', note: 'paw raised', expr: {eyes: 'wide', mouth: 'grin', brows: [1, 1]}},
  {pose: 'chin', name: 'Hmm', note: 'paw on chin', expr: {mouth: 'flat', brows: [0.5, -0.3], browTilt: -0.3, look: [-0.7, -0.8]}, tilt: -5},
  {pose: 'write', name: 'Noting it down', note: 'the signature notebook', expr: {mouth: 'smile', look: [-0.3, 1], brows: [0.2, 0.2]}, tilt: -4},
  {pose: 'juggle', name: 'Thinking pebbles', note: 'idle habit, running gag', expr: {eyes: 'open', mouth: 'smile', look: [0, -1], browTilt: 0.4}, tilt: 4},
];

export const PosesPage: FC<PageProps> = ({width, height}) => {
  const u = unit(width, height);
  const cap = 80 * u;
  const cells = grid(POSES.length, portrait(width, height) ? 2 : 3, contentBox(width, height));
  return (
    <Paper width={width} height={height}>
      <Heading width={width} height={height} kicker={KICKER} title="Poses" note="Shown in outfit A; every pose works with each outfit." />
      {cells.map((c, i) => {
        const p = POSES[i];
        const s = Math.min((c.w * 0.92) / POSE_FIG.w, (c.h - cap) / POSE_FIG.h);
        const top = c.cy - c.h / 2;
        return (
          <g key={p.pose}>
            <Otter x={c.cx} y={top + (c.h - cap) / 2 - POSE_FIG.midY * s} scale={s} pose={p.pose} expr={p.expr} tilt={p.tilt} notebook={<LoopDoodle />} />
            <Caption x={c.cx} y={top + c.h - cap + 30 * u} size={28 * u} label={p.name} note={p.note} />
          </g>
        );
      })}
    </Paper>
  );
};

/* ---------- 4: the host in use ---------- */

const CHALK = '#f3ecd9';
const BOARD = '#264845';

/** A curved arrow from a to b, bending by `bend` (fraction of the distance). */
const Arrow: FC<{a: [number, number]; b: [number, number]; bend: number; w: number}> = ({a, b, bend, w}) => {
  const mx = (a[0] + b[0]) / 2;
  const my = (a[1] + b[1]) / 2;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const cx = mx - dy * bend;
  const cy = my + dx * bend;
  const ang = Math.atan2(b[1] - cy, b[0] - cx);
  const h = w * 4;
  const p1 = [b[0] - h * Math.cos(ang - 0.45), b[1] - h * Math.sin(ang - 0.45)];
  const p2 = [b[0] - h * Math.cos(ang + 0.45), b[1] - h * Math.sin(ang + 0.45)];
  return (
    <g>
      <path d={`M ${a[0]} ${a[1]} Q ${cx} ${cy} ${b[0]} ${b[1]}`} stroke={CHALK} strokeWidth={w} fill="none" strokeLinecap="round" />
      <path d={`M ${p1[0]} ${p1[1]} L ${b[0]} ${b[1]} L ${p2[0]} ${p2[1]}`} stroke={CHALK} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
};

/** The slide: a chalkboard with the game-loop diagram, in a box of size w x h at (x, y). */
const Slide: FC<{x: number; y: number; w: number; h: number}> = ({x, y, w, h}) => {
  const k = Math.min(w / 1160, h / 800);
  const cx = x + w / 2;
  const cy = y + h * 0.56;
  const r = 215 * k;
  const nodes: {label: string; a: number}[] = [
    {label: 'Input', a: -90},
    {label: 'Update', a: 30},
    {label: 'Draw', a: 150},
  ];
  const at = (deg: number, rad = r): [number, number] => [cx + rad * Math.cos((deg * Math.PI) / 180), cy + rad * Math.sin((deg * Math.PI) / 180)];
  const bw = 210 * k;
  const bh = 78 * k;
  return (
    <g>
      <rect x={x + 10 * k} y={y + 14 * k} width={w} height={h} rx={26 * k} fill="#000" fillOpacity={0.12} />
      <rect x={x} y={y} width={w} height={h} rx={26 * k} fill="#8a5a36" />
      <rect x={x + 18 * k} y={y + 18 * k} width={w - 36 * k} height={h - 36 * k} rx={14 * k} fill={BOARD} />
      <text x={cx} y={y + 118 * k} fill={CHALK} fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={58 * k} textAnchor="middle">
        What is a game loop?
      </text>
      {nodes.map((n, i) => {
        const next = nodes[(i + 1) % nodes.length];
        return <Arrow key={n.label} a={at(n.a + 34)} b={at(next.a - 34)} bend={-0.28} w={7 * k} />;
      })}
      {nodes.map((n) => {
        const [nx, ny] = at(n.a);
        return (
          <g key={n.label}>
            <rect x={nx - bw / 2} y={ny - bh / 2} width={bw} height={bh} rx={18 * k} fill="none" stroke={CHALK} strokeWidth={6 * k} />
            <text x={nx} y={ny + 15 * k} fill={CHALK} fontFamily={BODY_FONT} fontWeight={700} fontSize={42 * k} textAnchor="middle">
              {n.label}
            </text>
          </g>
        );
      })}
      <text x={cx} y={cy + 16 * k} fill={CHALK} fillOpacity={0.75} fontFamily={BODY_FONT} fontSize={30 * k} textAnchor="middle">
        about 60 times a second
      </text>
      {/* the margin doodle: a scrap of notebook paper that disagrees, mildly */}
      <g transform={`translate(${x + w - 190 * k} ${y + h - 150 * k}) rotate(-6)`}>
        <rect x={-110 * k} y={-70 * k} width={220 * k} height={140 * k} rx={6 * k} fill="#fbf5e6" />
        <rect x={-28 * k} y={-84 * k} width={56 * k} height={24 * k} fill="#e9d48f" fillOpacity={0.85} />
        <g stroke="#55636b" strokeWidth={3.5 * k} fill="none" strokeLinecap="round">
          <ellipse cx={-50 * k} cy={22 * k} rx={36 * k} ry={26 * k} />
          <path d={`M ${-62 * k} ${16 * k} L ${-62 * k} ${22 * k} M ${-40 * k} ${16 * k} L ${-40 * k} ${22 * k} M ${-60 * k} ${34 * k} L ${-42 * k} ${34 * k}`} />
          <path d={`M ${-14 * k} ${-4 * k} Q ${-6 * k} ${-16 * k} ${2 * k} ${-22 * k}`} />
        </g>
        <text x={54 * k} y={-18 * k} fill="#3b4950" fontFamily={BODY_FONT} fontStyle="italic" fontWeight={700} fontSize={26 * k} textAnchor="middle">
          ideally.
        </text>
      </g>
    </g>
  );
};

const LowerThird: FC<{x: number; y: number; k: number}> = ({x, y, k}) => (
  <g>
    <rect x={x + 6 * k} y={y + 8 * k} width={640 * k} height={118 * k} rx={18 * k} fill="#000" fillOpacity={0.12} />
    <rect x={x} y={y} width={640 * k} height={118 * k} rx={18 * k} fill={ACCENT} />
    <rect x={x} y={y} width={22 * k} height={118 * k} rx={8 * k} fill={C.mustard} />
    <text x={x + 52 * k} y={y + 56 * k} fill="#fff" fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={42 * k}>
      Otto
    </text>
    <text x={x + 52 * k} y={y + 96 * k} fill="#d7ece9" fontFamily={BODY_FONT} fontWeight={400} fontSize={27 * k}>
      working name · game dev, explained gently
    </text>
  </g>
);

export const InUsePage: FC<PageProps> = ({width, height}) => {
  const u = unit(width, height);
  const host = {pose: 'present' as const, expr: {mouth: 'talk' as const, talk: 0.55, look: [-1, -0.2] as [number, number], browTilt: 0.3}, tilt: -6};
  if (portrait(width, height)) {
    return (
      <Paper width={width} height={height}>
        <Slide x={50 * u} y={90 * u} w={width - 100 * u} h={760 * u} />
        <Otter x={width * 0.58} y={1335 * u} scale={0.96 * u} {...host} />
        <LowerThird x={60 * u} y={1720 * u} k={u * 1.2} />
      </Paper>
    );
  }
  return (
    <Paper width={width} height={height}>
      <Slide x={70 * u} y={70 * u} w={1150 * u} h={790 * u} />
      <Otter x={1580 * u} y={590 * u} scale={0.98 * u} {...host} />
      <LowerThird x={70 * u} y={905 * u} k={u} />
    </Paper>
  );
};
