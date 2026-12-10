// Time to Spare replayed in 3D: Godot's frames of each stage, with the 2D
// video's HUD over them, and its title card, shops, wipes, end card and
// soundtrack, all from lib/time-to-spare/.

import {godotFrame as godotFrameAt} from '../../lib/3d/pipeline';
import {Hud} from '../../lib/time-to-spare/Hud';
import {sequence} from '../../lib/time-to-spare/Sequence';
import {soundtrack} from '../../lib/time-to-spare/audio';
import {DURATION_FRAMES, FPS} from '../../lib/time-to-spare/timeline';
import {FORMATS, defineVideo} from '../../lib/video';
import {framePath} from './paths';
import {FIRST, LAST} from './world';

/** The frame Godot rendered. */
const godotFrame = (frame: number) => godotFrameAt(framePath(frame), 'videos/2026-12-09-time-to-spare-3d/build.ts');

const Frame = sequence((c, frame, width, height) => {
  const f = Math.max(FIRST, Math.min(LAST, Math.round(frame)));
  return (
    <g>
      <image href={godotFrame(f)} x={0} y={0} width={width} height={height} preserveAspectRatio="none" />
      <Hud c={c} frame={f} width={width} height={height} />
    </g>
  );
});

export default defineVideo({
  title: 'Time to Spare 3D',
  fps: FPS,
  durationFrames: DURATION_FRAMES,
  formats: {wide: FORMATS.wide},
  Frame,
  soundtrack,
  summary:
    "Time to Spare replayed in 3D from a chase camera, a previs inspired by a late-1980s arcade racer the person can't name: tarmac, gravel, then ice on the wrong tyres into a snowbank, and the same corners on spiked tyres past a fuel truck going up in an in-game explosion. The camera drifts off straight behind so the tyres show, and the spiked run opens by the studded wheels. Models built in Blender and rendered in Godot in a toy-town look.",
  tags: ['game', '3d', 'inspiration', 'previs', 'scripted', 'synth-music'],
  posterFrame: 1165,
});
