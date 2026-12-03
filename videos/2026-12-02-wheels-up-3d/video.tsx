import {existsSync, readFileSync} from 'node:fs';
import type {FC} from 'react';
import {FORMATS, defineVideo, type FrameProps} from '../../lib/video';
import {soundtrack} from '../../lib/wheels-up/audio';
import {Cards} from '../../lib/wheels-up/Cards';
import {Hud, Prompt} from '../../lib/wheels-up/Hud';
import {DURATION_FRAMES, FPS} from '../../lib/wheels-up/timeline';
import {framePath} from './paths';
import {FIRST, LAST, PROMPT_AT, camera, projector} from './world';

let cached: {frame: number; uri: string} | null = null;

/** The frame Godot rendered, as a data URI (motion blur asks for each frame several times). */
function godotFrame(frame: number): string {
  if (cached?.frame === frame) return cached.uri;
  const path = framePath(frame);
  if (!existsSync(path)) {
    throw new Error(`No 3D frame at ${path}. Build the frames first: npx tsx videos/2026-12-02-wheels-up-3d/build.ts`);
  }
  cached = {frame, uri: `data:image/png;base64,${readFileSync(path).toString('base64')}`};
  return cached.uri;
}

/** Godot's frame with the 2D video's HUD over it; the GET IN prompt is projected through the same camera. */
const Frame: FC<FrameProps> = ({frame, width, height}) => {
  const showGame = frame >= FIRST && frame <= LAST;
  const f = Math.max(FIRST, Math.min(LAST, Math.round(frame)));
  const prompt = projector(camera(f), width, height)(PROMPT_AT);
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <rect width={width} height={height} fill="#a59f63" />
      {showGame && (
        <>
          <image href={godotFrame(f)} x={0} y={0} width={width} height={height} preserveAspectRatio="none" />
          <Prompt frame={f} x={prompt.x} y={prompt.y} />
          <Hud frame={f} width={width} height={height} />
        </>
      )}
      <Cards frame={frame} width={width} height={height} />
    </svg>
  );
};

export default defineVideo({
  title: 'Wheels Up 3D',
  fps: FPS,
  durationFrames: DURATION_FRAMES,
  formats: {wide: FORMATS.wide},
  Frame,
  soundtrack,
  summary:
    "Wheels Up replayed in 3D from a chase camera, a previs inspired by *Grand Theft Auto* (DMA Design, 1997): the stolen muscle car crashes the air base's gate, and the jet's afterburner throws a jeep into a fuel truck, which goes up in an in-game explosion as the jet takes off. Models built in Blender and rendered in Godot in a toy-town look.",
  tags: ['game', '3d', 'inspiration', 'previs', 'scripted', 'synth-music'],
  posterFrame: 950,
});
