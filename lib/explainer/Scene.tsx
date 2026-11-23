// The explainer scene: notebook-paper backdrop, the chalkboard filling up line
// by line (then tangling with chalk arrows), the host with his speech bubble,
// question marks when he's lost, and the closing note. Wide and vertical
// layouts. Built from an ExplainerScript; see script.ts.

import type {FC, ReactNode} from 'react';
import {ease, interpolate, spring} from '../anim';
import {HEAD_Y, Otter, mixPoses, type Expression} from '../otter/Otter';
import {FONT, FONT_WEIGHT} from '../text';
import type {FrameProps} from '../video';
import {beatAt, beatEnd, moodSpan, type ExplainerScript} from './script';

const BODY_FONT = 'Arial, Helvetica, Liberation Sans, DejaVu Sans, sans-serif';
const PAPER = '#f4ecdb';
const GRID = '#e2d6bf';
const INK = '#3a281c';
const CHALK = '#f3ecd9';
const CHALK_GOLD = '#f2cf72';
const BOARD_GREEN = '#264845';

type Box = {x: number; y: number; w: number; h: number};

type Layout = {
  board: Box;
  bubble: Box;
  /** Where the bubble's tail points. */
  tail: [number, number];
  otter: {x: number; y: number; s: number};
  note: {x: number; y: number; size: number};
  /** Size unit for the board's text. */
  k: number;
};

const layout = (w: number, h: number): Layout =>
  h > w
    ? {
        board: {x: 40, y: 50, w: w - 80, h: 760},
        bubble: {x: 60, y: 840, w: w - 120, h: 230},
        tail: [520, 1150],
        otter: {x: w * 0.52, y: 1480, s: 0.9},
        note: {x: 50, y: 1835, size: 26},
        k: 0.86,
      }
    : {
        board: {x: 60, y: 60, w: 1120, h: 820},
        bubble: {x: 1210, y: 36, w: 680, h: 270},
        tail: [1520, 352],
        otter: {x: 1565, y: 700, s: 0.92},
        note: {x: 64, y: 945, size: 26},
        k: 1,
      };

/* ---------------------------------------------------------------- backdrop */

const Paper: FC<{w: number; h: number}> = ({w, h}) => {
  const step = 40;
  const lines: ReactNode[] = [];
  for (let x = step; x < w; x += step) lines.push(<path key={`x${x}`} d={`M ${x} 0 L ${x} ${h}`} stroke={GRID} strokeWidth={1.5} />);
  for (let y = step; y < h; y += step) lines.push(<path key={`y${y}`} d={`M 0 ${y} L ${w} ${y}`} stroke={GRID} strokeWidth={1.5} />);
  return (
    <g>
      <rect width={w} height={h} fill={PAPER} />
      {lines}
    </g>
  );
};

/* --------------------------------------------------------------- the board */

/** A chalk stroke drawn on over time: `u` from 0 (nothing) to 1 (all of it). */
const ChalkPath: FC<{d: string; u: number; width: number; color?: string}> = ({d, u, width, color = CHALK}) =>
  u <= 0 ? null : (
    <path d={d} stroke={color} strokeWidth={width} fill="none" strokeLinecap="round" strokeDasharray="3000" strokeDashoffset={3000 * (1 - Math.min(1, u))} />
  );

const Board: FC<{script: ExplainerScript; box: Box; k: number; frame: number}> = ({script, box, k, frame}) => {
  const {x, y, w, h} = box;
  const {tangle} = script;
  const f = Math.round(frame);
  const left = x + 50 * k;
  const rowY = (i: number) => y + 250 * k + i * 100 * k;
  const tagW = 215 * k;
  // The tangle: chalk arrows looping between the board's lines as he loses the thread.
  const tangleU = (i: number) => interpolate(frame, [tangle.start + i * 12, tangle.start + i * 12 + 30], [0, 1]);
  const mid = x + w * 0.55;
  const tangles = [
    `M ${left + tagW + 300 * k} ${rowY(0) + 14 * k} C ${mid + 260 * k} ${rowY(0) + 40 * k} ${mid + 240 * k} ${rowY(3) - 60 * k} ${left + tagW + 260 * k} ${rowY(3) - 26 * k}`,
    `M ${left + tagW + 200 * k} ${rowY(1) + 14 * k} C ${x + 40 * k} ${rowY(1) + 60 * k} ${x + 60 * k} ${rowY(4) + 40 * k} ${left + tagW + 120 * k} ${rowY(4) + 22 * k}`,
    `M ${left + tagW + 380 * k} ${rowY(2) - 10 * k} C ${mid + 380 * k} ${rowY(2) - 120 * k} ${mid - 200 * k} ${rowY(0) - 90 * k} ${left + tagW + 60 * k} ${rowY(1) - 34 * k}`,
    `M ${left + tagW + 520 * k} ${rowY(4) - 10 * k} C ${mid + 420 * k} ${rowY(4) - 60 * k} ${mid + 300 * k} ${rowY(1) + 30 * k} ${left + tagW + 430 * k} ${rowY(1) + 4 * k}`,
    `M ${left + tagW + 100 * k} ${rowY(3) + 16 * k} C ${left + tagW - 40 * k} ${rowY(3) + 80 * k} ${mid} ${rowY(2) + 70 * k} ${left + tagW + 300 * k} ${rowY(2) + 20 * k}`,
  ];
  const bigQ = spring(frame - (tangle.start + 60), script.fps, {damping: 9, stiffness: 120});
  return (
    <g>
      <rect x={x + 10 * k} y={y + 14 * k} width={w} height={h} rx={26 * k} fill="#000" fillOpacity={0.12} />
      <rect x={x} y={y} width={w} height={h} rx={26 * k} fill="#8a5a36" />
      <rect x={x + 18 * k} y={y + 18 * k} width={w - 36 * k} height={h - 36 * k} rx={14 * k} fill={BOARD_GREEN} />
      {script.title.map((line, i) => (
        <text key={i} x={x + w / 2} y={y + (105 + i * 65) * k} fill={CHALK} fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={50 * k} textAnchor="middle">
          {line}
        </text>
      ))}
      {script.board.map((line, i) => {
        // Written left to right over half a second, revealed by a growing clip.
        const u = interpolate(f, [line.at, line.at + 16], [0, 1]);
        if (u <= 0) return null;
        const id = `write-${i}`;
        return (
          <g key={id}>
            <defs>
              <clipPath id={id}>
                <rect x={left - 10} y={rowY(i) - 50 * k} width={(w - 80 * k) * u + 10} height={80 * k} />
              </clipPath>
            </defs>
            <g clipPath={`url(#${id})`}>
              <text x={left} y={rowY(i)} fill={CHALK_GOLD} fontFamily={BODY_FONT} fontWeight={700} fontSize={30 * k}>
                {line.tag}
              </text>
              <text x={left + tagW} y={rowY(i)} fill={CHALK} fontFamily={BODY_FONT} fontWeight={700} fontSize={34 * k}>
                {line.text}
              </text>
            </g>
          </g>
        );
      })}
      {tangles.map((d, i) => (
        <ChalkPath key={i} d={d} u={tangleU(i)} width={5 * k} color={i % 2 ? CHALK : CHALK_GOLD} />
      ))}
      {bigQ > 0.01 && (
        <text
          x={0}
          y={0}
          fill={CHALK}
          fontFamily={FONT}
          fontWeight={FONT_WEIGHT}
          fontSize={150 * k}
          textAnchor="middle"
          transform={`translate(${x + w - 130 * k} ${y + h - 70 * k}) scale(${bigQ}) rotate(${8 * Math.sin(frame * 0.2)})`}
        >
          ?
        </text>
      )}
    </g>
  );
};

/* -------------------------------------------------------------- the bubble */

const Bubble: FC<{box: Box; tail: [number, number]; lines: string[]; typed: number; pop: number}> = ({box, tail, lines, typed, pop}) => {
  if (pop <= 0.01) return null;
  const {x, y, w, h} = box;
  // Lines are written to about 28 characters, which fits the bubble at this size.
  const size = Math.min(36, (h - 40) / Math.max(3, lines.length) / 1.25);
  const big = lines.length === 1 && lines[0].length < 8;
  const cx = x + w / 2;
  const cy = y + h / 2;
  // The tail starts from the bubble's edge nearest the speaker.
  const bx = Math.max(x + 60, Math.min(x + w - 60, tail[0]));
  const by = tail[1] > cy ? y + h - 4 : y + 4;
  let left = typed;
  return (
    <g transform={`translate(${cx} ${cy}) scale(${pop}) translate(${-cx} ${-cy})`}>
      <rect x={x + 6} y={y + 8} width={w} height={h} rx={34} fill="#000" fillOpacity={0.1} />
      <path d={`M ${bx - 34} ${by} L ${tail[0]} ${tail[1]} L ${bx + 34} ${by} Z`} fill="#fffdf6" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      <rect x={x} y={y} width={w} height={h} rx={34} fill="#fffdf6" stroke={INK} strokeWidth={4} />
      <path d={`M ${bx - 30} ${by} L ${bx + 30} ${by}`} stroke="#fffdf6" strokeWidth={8} />
      {lines.map((line, i) => {
        const shown = line.slice(0, Math.max(0, left));
        left -= line.length;
        const fs = big ? 96 : size;
        const lineY = big ? cy + fs * 0.35 : cy + (i - (lines.length - 1) / 2) * size * 1.25 + size * 0.36;
        return (
          <text
            key={i}
            x={big ? cx : x + 36}
            y={lineY}
            fill={INK}
            fontFamily={big ? FONT : BODY_FONT}
            fontWeight={big ? FONT_WEIGHT : 700}
            fontSize={fs}
            textAnchor={big ? 'middle' : 'start'}
          >
            {shown}
          </text>
        );
      })}
    </g>
  );
};

/* --------------------------------------------------------------- the host */

const typedChars = (script: ExplainerScript, frame: number, index: number) => {
  const beat = script.beats[index];
  return Math.floor((Math.round(frame) - beat.start - 6) * (beat.rate ?? 1.8));
};

/** Mouth movement while words are still being typed. */
const talkAmount = (f: number, typing: boolean) => (typing ? 0.25 + 0.75 * Math.abs(Math.sin(f * 0.55) * Math.sin(f * 0.23 + 1)) : 0);

const QuestionMarks: FC<{script: ExplainerScript; x: number; y: number; s: number; frame: number}> = ({script, x, y, s, frame}) => {
  const gone = moodSpan(script, 'stop').start;
  return (
    <g>
      {script.questions.map((at, i) => {
        const pop = spring(frame - at, script.fps, {damping: 8, stiffness: 160});
        if (pop < 0.01 || frame > gone) return null;
        // Beside the head rather than above it, where the speech bubble sits.
        const [dx, dy] = [
          [-235, -20],
          [240, -70],
          [-175, -150],
        ][i];
        const wobble = 10 * Math.sin(frame * 0.3 + i * 2);
        return (
          <text
            key={i}
            x={0}
            y={0}
            fill={['#2f7f7a', '#d9483b', '#d59b3a'][i]}
            fontFamily={FONT}
            fontWeight={FONT_WEIGHT}
            fontSize={90 * s}
            textAnchor="middle"
            transform={`translate(${x + dx * s} ${y + dy * s}) scale(${pop}) rotate(${wobble})`}
          >
            ?
          </text>
        );
      })}
    </g>
  );
};

const Host: FC<{script: ExplainerScript; L: Layout; frame: number}> = ({script, L, frame}) => {
  const f = Math.round(frame);
  const {beat, prev, index} = beatAt(script, frame);
  const into = frame - beat.start;
  const t = ease.inOutCubic(Math.min(1, into / 9));
  const pose = mixPoses(index === 0 ? 'rest' : prev.pose, beat.pose, index === 0 ? 1 : t);
  // Little life in the arms: the wave, and the shrug's bob.
  if (beat.pose === 'wave') pose.R = {...pose.R, p: [pose.R.p[0] + 24 * Math.sin(frame * 0.4), pose.R.p[1]]};
  if (beat.pose === 'shrug') {
    const bob = 10 * Math.sin(frame * 0.35);
    pose.L = {...pose.L, p: [pose.L.p[0], pose.L.p[1] - bob]};
    pose.R = {...pose.R, p: [pose.R.p[0], pose.R.p[1] + bob]};
  }
  const tilt = interpolate(t, [0, 1], [index === 0 ? 0 : (prev.tilt ?? 0), beat.tilt ?? 0]);
  const typing = beat.say ? typedChars(script, frame, index) < beat.say.join('').length : false;
  const expr: Expression = {...beat.expr, talk: talkAmount(frame, typing)};
  if (expr.mouth === 'talk' && !typing) expr.mouth = 'smile';
  // Confused: eyes dart between the board and the camera.
  if (beat.pose === 'shrug') expr.look = [Math.sin(frame * 0.22) > 0 ? -0.9 : 0.6, -0.4];
  // Blinks every few seconds, and slow extra ones in the silent beat.
  const stop = moodSpan(script, 'stop');
  const blink = f % 97 < 4 || (f > stop.start && f < stop.end && f % 43 < 3);
  const {x, y, s} = L.otter;
  const bob = 4 * Math.sin(frame * 0.12);
  return <Otter x={x} y={y + bob * s} scale={s} outfit={script.outfit} print={script.print} pose={pose} expr={expr} tilt={tilt} blink={blink} />;
};

/* ------------------------------------------------------------------- frame */

const Note: FC<{script: ExplainerScript; L: Layout; frame: number}> = ({script, L, frame}) => {
  const u = interpolate(frame, [script.note.at, script.note.at + 15], [0, 1]);
  if (u <= 0) return null;
  const {x, y, size} = L.note;
  return (
    <g fillOpacity={u}>
      {script.note.lines.map((line, i) => (
        <text key={i} x={x} y={y + i * size * 1.35} fill={INK} fontFamily={BODY_FONT} fontWeight={i === 0 ? 700 : 400} fontSize={size}>
          {line}
        </text>
      ))}
    </g>
  );
};

/** The frame component for a video made from an explainer script. */
export function explainerFrame(script: ExplainerScript): FC<FrameProps> {
  const Frame: FC<FrameProps> = ({frame, width, height}) => {
    const L = layout(width, height);
    const {beat, index} = beatAt(script, frame);
    const into = frame - beat.start;
    const end = beatEnd(script, index);
    // The bubble pops in with each beat and shrinks away just before the next one.
    const pop = Math.min(
      spring(into, script.fps, {damping: 12, stiffness: 170}),
      interpolate(frame, [end - 6, end], [1, 0]),
      frame > script.durationFrames - 12 ? 0.999 : 1,
    );
    return (
      <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <Paper w={width} h={height} />
        <Board script={script} box={L.board} k={L.k} frame={frame} />
        <Host script={script} L={L} frame={frame} />
        {beat.say && <Bubble box={L.bubble} tail={L.tail} lines={beat.say} typed={typedChars(script, frame, index)} pop={pop} />}
        <QuestionMarks script={script} x={L.otter.x} y={L.otter.y + HEAD_Y * L.otter.s} s={L.otter.s} frame={frame} />
        <Note script={script} L={L} frame={frame} />
      </svg>
    );
  };
  return Frame;
}
