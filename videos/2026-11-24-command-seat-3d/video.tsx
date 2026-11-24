import {existsSync, readFileSync} from 'node:fs';
import type {FC} from 'react';
import {soundtrack} from '../../lib/command-seat/audio';
import {Hud, SelectBrackets} from '../../lib/command-seat/Hud';
import {Halftones} from '../../lib/command-seat/palette';
import {EndPoster, TitlePoster, Wipe} from '../../lib/command-seat/Posters';
import {COMMANDS, DURATION_FRAMES, FPS, T, type Vec} from '../../lib/command-seat/timeline';
import {FORMATS, defineVideo, type FrameProps} from '../../lib/video';
import {framePath} from './paths';
import {FIRST, LAST, UNIT_SCALE, aim3, camera, height as groundHeight, pixelsPerUnit, pose, projector} from './world';

let cached: {frame: number; uri: string} | null = null;

/** The frame Godot rendered, as a data URI (motion blur asks for each frame several times). */
function godotFrame(frame: number): string {
  if (cached?.frame === frame) return cached.uri;
  const path = framePath(frame);
  if (!existsSync(path)) {
    throw new Error(`No 3D frame at ${path}. Build the frames first: npx tsx videos/2026-11-24-command-seat-3d/build.ts`);
  }
  cached = {frame, uri: `data:image/png;base64,${readFileSync(path).toString('base64')}`};
  return cached.uri;
}

/**
 * Godot's 3D frame with the 2D video's HUD over it. Everything anchored in
 * the world (the reticle, selection brackets, order menus) is projected
 * through the same camera Godot used, at the same whole frame.
 */
const Game: FC<FrameProps> = ({frame, width, height}) => {
  const f = Math.max(FIRST, Math.min(LAST, Math.round(frame)));
  const cam = camera(f);
  const project = projector(cam, width, height);
  // Units are anchored a little above the ground, at about their middle.
  const lift = 36 * UNIT_SCALE;
  const anchor = (p: Vec) => ({x: p.x, y: p.y, h: groundHeight(p.x, p.y) + lift});
  const toScreen = (p: Vec) => project(anchor(p));
  const scaleAt = (p: Vec) => pixelsPerUnit(cam, height, project(anchor(p)).depth);
  const selected = COMMANDS.filter((c) => f >= c.select && f < c.dest + 24);
  const locked = selected.some((c) => f < c.choose + 4);
  return (
    <>
      <image href={godotFrame(f)} x={0} y={0} width={width} height={height} preserveAspectRatio="none" />
      {selected.map((c, i) => {
        const p = pose(c.unit, f);
        const s = project({x: p.x, y: p.y, h: p.h + lift});
        // Close to the camera, the brackets would swamp the screen; cap them at about the 2D size.
        const k = Math.min(1.0, pixelsPerUnit(cam, height, s.depth) * UNIT_SCALE);
        return (
          <g key={i} transform={`translate(${s.x.toFixed(1)} ${s.y.toFixed(1)}) scale(${k.toFixed(4)})`}>
            <SelectBrackets t={f - c.select} r={c.unit === 'harvester' ? 120 : 100} />
          </g>
        );
      })}
      <Hud frame={f} cam={{x: cam.look.x, y: cam.look.y, zoom: 1}} toScreen={toScreen} aimScreen={project(aim3(f))} locked={locked} scaleAt={scaleAt} />
    </>
  );
};

const Frame: FC<FrameProps> = (props) => {
  const {frame, width, height} = props;
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <defs>
        <Halftones />
      </defs>
      {frame < T.titleEnd ? (
        <TitlePoster frame={frame} width={width} height={height} />
      ) : frame < T.endWipe ? (
        <Game {...props} />
      ) : (
        <EndPoster frame={frame - T.endWipe} width={width} height={height} />
      )}
      <Wipe frame={frame} at={T.titleEnd} width={width} height={height} />
      <Wipe frame={frame} at={T.endWipe} width={width} height={height} />
    </svg>
  );
};

export default defineVideo({
  title: 'Command Seat 3D',
  fps: FPS,
  durationFrames: DURATION_FRAMES,
  formats: {wide: FORMATS.wide},
  Frame,
  soundtrack,
  summary:
    "Command Seat's game again, in 3D and seen from behind the player's vehicle: you drive, and you point at the other vehicles to give them orders. The same choreography, HUD and score as the 2D previs, with models built in Blender and a poster-style toon look rendered in Godot. Inspired by *Battlezone* (Activision, 1998).",
  tags: ['game', '3d', 'inspiration', 'previs', 'scripted', 'synth-music'],
  posterFrame: 1300,
});
