// Composes one frame: the world under the camera (ground, tracks, vehicles,
// buildings and trees, effects), the jet and clouds above it, then the HUD
// and the title and end cards.

import type {FC} from 'react';
import type {FrameProps} from '../../lib/video';
import {camera, shake} from '../../lib/wheels-up/camera';
import {Cards} from '../../lib/wheels-up/Cards';
import {
  Beacons,
  BlastTrail,
  CloudShadows,
  Clouds,
  EffectDefs,
  Explosion,
  GateBoom,
  GateSparks,
  JetBlast,
  Scorch,
  SirenGlow,
  SkidMarks,
  TyreSmoke,
} from './art/Effects';
import {DriverView, FuelTruckView, JetGroundShadow, JetView, MoverView} from './art/Vehicles';
import {WorldLayers} from './art/World';
import {Hud, Prompt} from '../../lib/wheels-up/Hud';
import {MOVERS, T, altitude} from '../../lib/wheels-up/timeline';
import {JET_PARK} from '../../lib/wheels-up/world';

export const WheelsUpFrame: FC<FrameProps> = ({frame, width, height}) => {
  const showGame = frame >= T.titleEnd - 14 && frame < T.endWipe + 14;
  const cam = camera(frame);
  const jolt = shake(frame);
  const z = cam.zoom * (height / 1080);
  const view = {x0: cam.x - width / 2 / z, y0: cam.y - height / 2 / z, x1: cam.x + width / 2 / z, y1: cam.y + height / 2 / z};
  const airborne = altitude(frame) > 0;
  const toScreen = (x: number, y: number) => ({x: width / 2 + (x - cam.x) * z + jolt.x, y: height / 2 + (y - cam.y) * z + jolt.y});
  const prompt = toScreen(JET_PARK.x, JET_PARK.y - 90);

  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <defs>
        <EffectDefs />
      </defs>
      <rect width={width} height={height} fill="#a59f63" />
      {showGame && (
        <>
          <g transform={`translate(${width / 2 + jolt.x} ${height / 2 + jolt.y}) scale(${z}) translate(${-cam.x} ${-cam.y})`}>
            <WorldLayers view={view} layers={[0, 1]} />
            <SkidMarks frame={frame} />
            <Scorch frame={frame} />
            {MOVERS.map((m) => (
              <SirenGlow key={`g${m.id}`} m={m} frame={frame} />
            ))}
            <FuelTruckView frame={frame} />
            {!airborne && <JetGroundShadow frame={frame} />}
            <JetBlast frame={frame} />
            {!airborne && <JetView frame={frame} />}
            {MOVERS.map((m) => (
              <MoverView key={m.id} m={m} frame={frame} />
            ))}
            <DriverView frame={frame} />
            <GateBoom frame={frame} />
            <GateSparks frame={frame} />
            <TyreSmoke frame={frame} />
            <BlastTrail frame={frame} />
            <WorldLayers view={view} layers={[2]} />
            <Beacons frame={frame} />
            <Explosion frame={frame} />
            <CloudShadows frame={frame} />
            {airborne && <JetGroundShadow frame={frame} />}
          </g>
          <Clouds frame={frame} cam={cam} z={z} width={width} height={height} />
          {airborne && (
            <g transform={`translate(${width / 2 + jolt.x} ${height / 2 + jolt.y}) scale(${z}) translate(${-cam.x} ${-cam.y})`}>
              <JetView frame={frame} />
            </g>
          )}
          <Prompt frame={frame} x={prompt.x} y={prompt.y} />
          <Hud frame={frame} width={width} height={height} />
        </>
      )}
      <Cards frame={frame} width={width} height={height} />
    </svg>
  );
};
