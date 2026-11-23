// The Holt sheets: the set with its parts labelled, and a storyboard of the
// recurring episode flow (shows/the-holt), using "What is a game loop?" as the
// example episode and Town sweep as its short.

import type {FC, ReactNode} from 'react';
import type {PageProps} from '../../lib/still';
import {Caption, grid, Heading, INK, Paper, unit} from '../../lib/sheet';
import {FONT, FONT_WEIGHT} from '../../lib/text';
import {Bubble, Camera, H, HoltSet, Host, NotebookCard, SCREEN, ShortStandIn, TitleCard, W} from './Holt';

const KICKER = 'The Holt · episode format';
const portrait = (w: number, h: number) => h > w;

const screenCentre = {x: SCREEN.x + SCREEN.w / 2, y: SCREEN.y + SCREEN.h / 2};

/** What the TV shows after the short: the question for viewers. */
const QuestionOnTV: FC = () => (
  <g fontFamily={FONT} fontWeight={FONT_WEIGHT} textAnchor="middle" fill="#efe3c8">
    <text x={screenCentre.x} y={screenCentre.y - 40} fontSize={30} fill="#f2cf72">
      YOUR TURN
    </text>
    <text x={screenCentre.x} y={screenCentre.y + 8} fontSize={26}>
      What would you
    </text>
    <text x={screenCentre.x} y={screenCentre.y + 44} fontSize={26}>
      add to the loop?
    </text>
  </g>
);

/** The episode's beats, each composed as one 1920x1080 frame. */
const BEATS: {name: string; note: string; frame: ReactNode}[] = [
  {
    name: '1 · Cold open',
    note: 'show, episode and topic',
    frame: (
      <g>
        <HoltSet id="b1" />
        <TitleCard episode="Episode 1" topic="What is a game loop?" />
      </g>
    ),
  },
  {
    name: '2 · Warm greeting',
    note: 'hello from the Holt',
    frame: (
      <g>
        <HoltSet id="b2" />
        <Host pose="wave" expr={{mouth: 'talk', talk: 0.6, browTilt: 0.4}} />
        <Bubble x={1060} y={110} w={720} lines={['Hello, and welcome', 'to the Holt!']} tail={[1010, 400]} size={46} />
      </g>
    ),
  },
  {
    name: '3 · What are we building?',
    note: 'the topic wheel spins',
    frame: (
      <g>
        {/* Zoomed in, but not so far left that it shows past the set's edge. */}
        <Camera cx={760} cy={560} zoom={1.3}>
          <HoltSet id="b3" wheelAngle={150} spin={1} />
          <Host pose="present" expr={{mouth: 'talk', talk: 0.5, look: [-1, -0.3], browTilt: 0.4}} tilt={-6} />
        </Camera>
        <Bubble x={1010} y={60} w={820} lines={['So... what are we', 'building today?']} tail={[1220, 330]} size={50} />
      </g>
    ),
  },
  {
    name: '4 · Notebook card',
    note: 'one idea, explained',
    frame: (
      <g>
        <HoltSet id="b4" />
        <NotebookCard title="Today: the game loop" />
        <Host x={1610} y={770} s={0.82} pose="present" expr={{mouth: 'talk', talk: 0.5, look: [-1, 0]}} tilt={-5} />
      </g>
    ),
  },
  {
    name: "5 · Let's take a look!",
    note: 'he turns to the TV',
    frame: (
      <g>
        <HoltSet id="b5" tv={<ShortStandIn x={SCREEN.x} y={SCREEN.y} w={SCREEN.w} h={SCREEN.h} label={false} />} />
        <Host pose="point" expr={{eyes: 'wide', mouth: 'grin', look: [1, -0.2], brows: [0.6, 0.6]}} tilt={6} />
        <Bubble x={150} y={120} w={700} lines={["Let's take a look!"]} tail={[880, 420]} size={54} />
      </g>
    ),
  },
  {
    name: '6 · Zoom into the TV',
    note: 'the screen fills the frame',
    frame: (
      <Camera cx={screenCentre.x} cy={screenCentre.y} zoom={3.4}>
        <HoltSet id="b6" tv={<ShortStandIn x={SCREEN.x} y={SCREEN.y} w={SCREEN.w} h={SCREEN.h} label={false} />} />
      </Camera>
    ),
  },
  {name: '7 · The short', note: 'Town sweep, full screen', frame: <ShortStandIn x={0} y={0} w={W} h={H} />},
  {
    name: '8 · Back out, ask, sign off',
    note: 'react, a question, goodbye',
    frame: (
      <g>
        <HoltSet id="b8" tv={<QuestionOnTV />} />
        <Host pose="wave" expr={{eyes: 'happy', mouth: 'smile', browTilt: 0.5, blush: 0.6}} tilt={4} />
        <Bubble x={120} y={110} w={760} lines={['What would you add?', 'See you next time', 'in the Holt!']} tail={[900, 420]} size={44} />
      </g>
    ),
  },
];

/** A 1920x1080 frame drawn into a box, clipped, with a thin border. */
const Panel: FC<{id: string; x: number; y: number; w: number; children: ReactNode}> = ({id, x, y, w, children}) => {
  const k = w / W;
  const h = H * k;
  return (
    <g>
      <rect x={x + 5} y={y + 7} width={w} height={h} rx={10} fill="#000" fillOpacity={0.15} />
      <defs>
        <clipPath id={`panel-${id}`}>
          <rect x={x} y={y} width={w} height={h} rx={10} />
        </clipPath>
      </defs>
      <g clipPath={`url(#panel-${id})`}>
        <g transform={`translate(${x} ${y}) scale(${k})`}>{children}</g>
      </g>
      <rect x={x} y={y} width={w} height={h} rx={10} fill="none" stroke={INK} strokeWidth={3} />
    </g>
  );
};

export const StoryboardPage: FC<PageProps> = ({width, height}) => {
  const u = unit(width, height);
  const cap = 80 * u;
  const box = {x: 50 * u, y: 220 * u, w: width - 100 * u, h: height - 250 * u};
  const cells = grid(BEATS.length, portrait(width, height) ? 2 : 4, box);
  return (
    <Paper width={width} height={height}>
      <Heading width={width} height={height} kicker={KICKER} title="The episode flow" note="Example: Episode 1, what is a game loop? The short is Town sweep." />
      {cells.map((c, i) => {
        const b = BEATS[i];
        const pw = Math.min(c.w * 0.94, ((c.h - cap) * 0.94 * W) / H);
        const ph = (pw * H) / W;
        const top = c.cy - c.h / 2 + (c.h - cap - ph) / 2;
        return (
          <g key={b.name}>
            <Panel id={`${i}`} x={c.cx - pw / 2} y={top} w={pw}>
              {b.frame}
            </Panel>
            <Caption x={c.cx} y={top + ph + 38 * u} size={26 * u} label={b.name} note={b.note} />
          </g>
        );
      })}
    </Paper>
  );
};

/* ---------------------------------------------------------------- the set */

const Callout: FC<{text: string; at: [number, number]; to: [number, number]}> = ({text, at, to}) => {
  const size = 30;
  const w = text.length * size * 0.56 + 40;
  return (
    <g>
      <path d={`M ${at[0]} ${at[1]} L ${to[0]} ${to[1]}`} stroke="#fffdf6" strokeWidth={4} />
      <circle cx={to[0]} cy={to[1]} r={9} fill="#fffdf6" stroke={INK} strokeWidth={3} />
      <rect x={at[0] - w / 2} y={at[1] - 30} width={w} height={56} rx={28} fill="#fffdf6" stroke={INK} strokeWidth={3} />
      <text x={at[0]} y={at[1] + 9} fill={INK} fontFamily="Arial, Helvetica, sans-serif" fontWeight={700} fontSize={size} textAnchor="middle">
        {text}
      </text>
    </g>
  );
};

/** The set, wide: the room with its parts labelled. */
export const SetPage: FC<PageProps> = ({width, height}) => {
  const k = Math.min(width / W, height / H);
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <rect width={width} height={height} fill="#2a1c16" />
      <g transform={`translate(${(width - W * k) / 2} ${(height - H * k) / 2}) scale(${k})`}>
        <HoltSet id="set" tv={<QuestionOnTV />} />
        <Host pose="rest" expr={{mouth: 'smile', browTilt: 0.3}} />
        <Callout text="Topic wheel" at={[330, 160]} to={[330, 250]} />
        <Callout text="Window onto the river" at={[690, 440]} to={[740, 360]} />
        <Callout text="Pebble shelf (one missing)" at={[1140, 210]} to={[1143, 312]} />
        <Callout text="TV: the way into the short" at={[1600, 300]} to={[1540, 470]} />
        <Callout text="The host" at={[620, 640]} to={[850, 620]} />
        <Callout text="Lantern" at={[1430, 110]} to={[1205, 150]} />
        <g>
          <rect x={60} y={1000} width={560} height={56} rx={28} fill={INK} fillOpacity={0.85} />
          <text x={340} y={1039} fill="#efe3c8" fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={30} textAnchor="middle">
            THE HOLT · the set
          </text>
        </g>
      </g>
    </svg>
  );
};
