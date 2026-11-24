import {existsSync, readFileSync} from 'node:fs';
import type {FC} from 'react';
import {soundtrack} from '../../lib/town-sweep/audio';
import {Cards, HudDefs, InfoPanel, StatusPanel} from '../../lib/town-sweep/Hud';
import {DURATION_FRAMES} from '../../lib/town-sweep/sim';
import {FPS} from '../../lib/town-sweep/timeline';
import {FORMATS, defineVideo, type FrameProps} from '../../lib/video';
import {framePath} from './paths';

let cached: {frame: number; uri: string} | null = null;

/** The frame Godot rendered, as a data URI (motion blur asks for each frame several times). */
function godotFrame(frame: number): string {
  if (cached?.frame === frame) return cached.uri;
  const path = framePath('wide', frame);
  if (!existsSync(path)) {
    throw new Error(`No 3D frame at ${path}. Build the frames first: npx tsx videos/2026-11-23-town-sweep-3d/build.ts`);
  }
  cached = {frame, uri: `data:image/png;base64,${readFileSync(path).toString('base64')}`};
  return cached.uri;
}

/** Godot's 3D frame with the game's HUD over it: score top left, status top right, cards in the middle. */
const Frame: FC<FrameProps> = ({frame, width, height}) => {
  const f = Math.max(0, Math.min(DURATION_FRAMES - 1, Math.round(frame)));
  const u = height / 1080;
  const m = 28 * u;
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <defs>
        <HudDefs />
      </defs>
      <image href={godotFrame(f)} x={0} y={0} width={width} height={height} preserveAspectRatio="none" />
      <InfoPanel box={{x: m, y: m, w: 380 * u, h: 330 * u}} frame={frame} u={u} floating />
      <StatusPanel box={{x: width - m - 400 * u, y: m, w: 400 * u, h: 290 * u}} frame={frame} u={u} floating />
      <g transform={`translate(${(width - height) / 2} 0)`}>
        <Cards size={height} frame={frame} />
      </g>
    </svg>
  );
};

export default defineVideo({
  title: 'Town sweep 3D',
  fps: FPS,
  durationFrames: DURATION_FRAMES,
  formats: {wide: FORMATS.wide},
  Frame,
  soundtrack,
  summary:
    'The Town sweep level again, built in 3D: the same game simulation drives models made in Blender through a town lit and rendered in Godot. Inspired by Crossfire (Jay Sullivan, On-Line Systems, 1981, Apple II).',
  tags: ['game', '3d', 'simulation', 'inspiration', 'synth-music'],
  posterFrame: 330,
});
