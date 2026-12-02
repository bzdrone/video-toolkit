// The yard under a camera: sky, the parallax neighbourhood, the ground and
// buildings, the chickens, the leaves and the kid. Used by the game and by the
// title poster.

import type {FC} from 'react';
import {Chicken, Kid} from './Characters';
import {Feathers, LeafBurst, Pickup, Puff} from './Effects';
import {C} from './palette';
import {ChickenRun, Coop, Fence, Garage, Ground, Neighbourhood, PileBack, PileFront, Sky, Tree} from './Yard';
import {HENS, LEAVES, T, YARD, chicken, kid, type Camera, type KidState} from '../timeline';

type Props = {
  cam: Camera;
  width: number;
  height: number;
  frame: number;
  /** Draw this kid instead of the scripted one (for the title poster). */
  kidState?: KidState;
  /** Draw the pickups and effects (off for the poster). */
  live?: boolean;
};

/** Landing frames for dust puffs: the two ledge pull-ups and the hops. */
const PUFFS = [
  {f: T.coopTop, x: 910, y: YARD.coop.roof},
  {f: 500, x: 1170, y: YARD.coop.roof},
  {f: T.garageTop, x: 1425, y: YARD.garage.roof},
  {f: 728, x: 1880, y: YARD.garage.roof},
];

export const World: FC<Props> = ({cam, width, height, frame, kidState, live = true}) => {
  const z = cam.zoom;
  const groundY = height / 2 + cam.y * z;
  const world = `translate(${(width / 2 - cam.x * z).toFixed(2)} ${groundY.toFixed(2)}) scale(${z.toFixed(4)})`;
  const farZ = z * 0.7;
  const far = `translate(${(width / 2 - cam.x * 0.45 * farZ).toFixed(2)} ${(groundY - 6 * z).toFixed(2)}) scale(${farZ.toFixed(4)})`;
  const k = kidState ?? kid(frame);
  const hen = chicken(frame);
  const sinking = k.pose === 'sink' || k.pose === 'cheer';
  return (
    <g>
      <Sky width={width} height={height} camX={cam.x} frame={frame} />
      <g transform={far}>
        <Neighbourhood />
      </g>
      {/* Haze, so the neighbourhood sits back behind the yard. */}
      <rect x={0} y={0} width={width} height={height} fill={C.sky} fillOpacity={0.4} />
      <g transform={world}>
        <Ground />
        <Tree x={250} h={300} color={C.amber} />
        <Tree x={3250} h={330} color={C.orange} />
        <Tree x={3520} h={260} color={C.leafRed} />
        <ChickenRun />
        {HENS.map((h) => (
          <g key={h.seed} transform={`translate(${h.x} 0)`}>
            <Chicken facing={h.facing} step={0} peck={Math.max(0, Math.sin(frame * 0.18 + h.seed * 2)) ** 3} scale={0.85} />
          </g>
        ))}
        <Coop />
        <Garage />
        <Fence />
        <PileBack />
        <g transform={`translate(${hen.x.toFixed(1)} ${(-hen.y).toFixed(1)})`}>
          <Chicken facing={hen.facing} step={hen.step} startle={hen.startle} />
        </g>
        {live && <Feathers x={hen.x} y={hen.y} start={T.hop + 14} frame={frame} />}
        {live && LEAVES.map((l) => <Pickup key={l.i} x={l.x} y={l.y} collect={l.f} frame={frame} seed={l.i * 1.7} />)}
        {live && PUFFS.map((p) => <Puff key={p.f} x={p.x} y={p.y} start={p.f} frame={frame} />)}
        <g transform={`translate(${k.x.toFixed(1)} ${(-k.y).toFixed(1)})`}>
          <Kid state={k} frame={frame} />
        </g>
        <PileFront />
        {live && sinking && <Puff x={YARD.pile.x} y={YARD.pile.top - 20} start={T.land} frame={frame} size={2.2} color={C.dirt} />}
        {live && <LeafBurst x={YARD.pile.x} y={YARD.pile.top} start={T.land} frame={frame} />}
      </g>
    </g>
  );
};
