// The run of scenes: the title, each stage clip, the shop visits and the end
// card, joined by chequered-flag wipes. During a wipe the flag covers the
// outgoing scene, then uncovers the incoming one, so only one scene is drawn
// at a time. A video supplies how a stage clip is drawn (top-down in 2D, the
// Godot frame in 3D) and any SVG defs its clips need.

import type {FC, ReactElement} from 'react';
import {interpolate} from '../anim';
import type {FrameProps} from '../video';
import {EndCard, TitleCard} from './Cards';
import {Shop} from './Shop';
import {CLIPS, DURATION_FRAMES, SHOPS, T, WIPE, type Clip} from './timeline';
import {Wipe} from './ui';

export type DrawClip = (c: Clip, frame: number, width: number, height: number) => ReactElement;

type Scene = {from: number; to: number; clip?: Clip; draw: (frame: number, width: number, height: number) => ReactElement};

function scenes(drawClip: DrawClip): Scene[] {
  return (
    [
      {from: 0, to: T.titleEnd + WIPE, draw: (f: number, w: number, h: number) => <TitleCard frame={f} width={w} height={h} />},
      ...CLIPS.map((c) => ({from: c.from, to: c.to, clip: c, draw: (f: number, w: number, h: number) => drawClip(c, f, w, h)})),
      ...SHOPS.map((s) => ({from: s.from, to: s.to, draw: (f: number, w: number, h: number) => <Shop s={s} frame={f} width={w} height={h} />})),
      {from: T.endWipe - WIPE, to: DURATION_FRAMES + 1, draw: (f: number, w: number, h: number) => <EndCard frame={f} width={w} height={h} />},
    ] as Scene[]
  ).sort((a, b) => a.from - b.from);
}

/** The scene drawn at a frame, and how far through a wipe it is (`u` 0..1, or 1 outside wipes). */
function shownAt(list: Scene[], frame: number): {shown: Scene; wipe: number | null} {
  const on = list.filter((s) => frame >= s.from && frame < s.to);
  const incoming = on[on.length - 1];
  const outgoing = on.length > 1 ? on[0] : null;
  const u = outgoing ? interpolate(frame, [incoming.from, outgoing.to], [0, 1]) : 1;
  return {shown: outgoing && u < 0.5 ? outgoing : incoming, wipe: outgoing ? u : null};
}

const PLAIN = scenes(() => <g />);

/** The stage clip on screen at a frame, if a stage is what's shown (not a card, a shop or the far side of a wipe). */
export const shownClip = (frame: number): Clip | null => shownAt(PLAIN, frame).shown.clip ?? null;

/** A video's frame component: the scenes in turn, with `drawClip` for the stages and `defs` in the SVG's defs. */
export function sequence(drawClip: DrawClip, defs?: ReactElement): FC<FrameProps> {
  const list = scenes(drawClip);
  const Frame: FC<FrameProps> = ({frame, width, height}) => {
    const {shown, wipe} = shownAt(list, frame);
    return (
      <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <defs>{defs}</defs>
        <rect width={width} height={height} fill="#10151d" />
        {shown.draw(frame, width, height)}
        {wipe !== null && <Wipe u={wipe} width={width} height={height} />}
      </svg>
    );
  };
  return Frame;
}
