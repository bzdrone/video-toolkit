// Composes one frame. The video is a run of scenes (the title, each stage
// clip, the shop visits and the end card) joined by chequered-flag wipes: the
// incoming scene is drawn whole, the outgoing one over it on the far side of
// the band, then the band.

import type {FC, ReactElement} from 'react';
import {interpolate} from '../../lib/anim';
import type {FrameProps} from '../../lib/video';
import {CarView, EffectDefs, SnowHits, Spray, Tracks, TruckBlast, TruckScorch, TruckView} from './art/Effects';
import {WorldLayers} from './art/World';
import {camera, shake} from './camera';
import {EndCard, TitleCard} from './Cards';
import {Hud} from './Hud';
import {Shop} from './Shop';
import {CLIPS, DURATION_FRAMES, SHOPS, T, WIPE, type Clip} from './timeline';
import {Wipe} from './ui';

const Stage: FC<{c: Clip; frame: number; width: number; height: number}> = ({c, frame, width, height}) => {
  const cam = camera(c, frame);
  const jolt = shake(c, frame);
  const z = cam.zoom * (height / 1080);
  const view = {x0: cam.x - width / 2 / z, y0: cam.y - height / 2 / z, x1: cam.x + width / 2 / z, y1: cam.y + height / 2 / z};
  const ice = c.stage.surface === 'ice';
  return (
    <g>
      <rect width={width} height={height} fill={ice ? '#eef3f7' : '#5d7d3b'} />
      <g transform={`translate(${width / 2 + jolt.x} ${height / 2 + jolt.y}) scale(${z}) translate(${-cam.x} ${-cam.y})`}>
        <WorldLayers view={view} layers={[0]} />
        <Tracks c={c} frame={frame} />
        {c.id === 'ice2' && <TruckScorch frame={frame} />}
        <WorldLayers view={view} layers={[1]} />
        {ice && <TruckView frame={frame} />}
        <Spray c={c} frame={frame} />
        <CarView c={c} frame={frame} />
        <SnowHits c={c} frame={frame} />
        <WorldLayers view={view} layers={[2]} />
        {c.id === 'ice2' && <TruckBlast frame={frame} />}
      </g>
      <Hud c={c} frame={frame} width={width} height={height} />
    </g>
  );
};

type Scene = {from: number; to: number; draw: (frame: number, width: number, height: number) => ReactElement};

const SCENES: Scene[] = (
  [
  {from: 0, to: T.titleEnd + WIPE, draw: (f: number, w: number, h: number) => <TitleCard frame={f} width={w} height={h} />},
  ...CLIPS.map((c) => ({from: c.from, to: c.to, draw: (f: number, w: number, h: number) => <Stage c={c} frame={f} width={w} height={h} />})),
  ...SHOPS.map((s) => ({from: s.from, to: s.to, draw: (f: number, w: number, h: number) => <Shop s={s} frame={f} width={w} height={h} />})),
  {from: T.endWipe - WIPE, to: DURATION_FRAMES + 1, draw: (f: number, w: number, h: number) => <EndCard frame={f} width={w} height={h} />},
  ] as Scene[]
).sort((a, b) => a.from - b.from);

export const TimeToSpareFrame: FC<FrameProps> = ({frame, width, height}) => {
  const on = SCENES.filter((s) => frame >= s.from && frame < s.to);
  const incoming = on[on.length - 1];
  const outgoing = on.length > 1 ? on[0] : null;
  // A wipe runs across the overlap: the flag covers the outgoing scene, then uncovers the incoming one.
  const u = outgoing ? interpolate(frame, [incoming.from, outgoing.to], [0, 1]) : 1;
  const shown = outgoing && u < 0.5 ? outgoing : incoming;
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <defs>
        <EffectDefs />
      </defs>
      <rect width={width} height={height} fill="#10151d" />
      {shown.draw(frame, width, height)}
      {outgoing && <Wipe u={u} width={width} height={height} />}
    </svg>
  );
};
