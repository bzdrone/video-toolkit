// Composes one frame. The run of scenes and the wipes between them are shared
// (lib/time-to-spare/Sequence.tsx); this file draws a stage clip from above:
// the world under the following camera, the tracks, the car and its spray, the
// fuel truck and its blast, and the HUD.

import type {FC} from 'react';
import {camera, shake} from '../../lib/time-to-spare/camera';
import {Hud} from '../../lib/time-to-spare/Hud';
import {sequence} from '../../lib/time-to-spare/Sequence';
import type {Clip} from '../../lib/time-to-spare/timeline';
import {CarView, EffectDefs, SnowHits, Spray, Tracks, TruckBlast, TruckScorch, TruckView} from './art/Effects';
import {WorldLayers} from './art/World';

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

export const TimeToSpareFrame = sequence((c, f, w, h) => <Stage c={c} frame={f} width={w} height={h} />, <EffectDefs />);
