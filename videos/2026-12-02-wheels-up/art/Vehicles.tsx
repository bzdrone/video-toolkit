// Vehicles placed in the world: road movers with their shadows, light-bar
// glows and steering, the jet with its height (scale and a ground shadow),
// and the driver running to the cockpit.

import type {FC} from 'react';
import {deg} from '../../../lib/topdown/vehicles';
import {CarShadow, FuelTruck, RoadVehicle} from '../../../lib/topdown/cars';
import {Jet, JetShadow} from '../../../lib/topdown/aircraft';
import {Person} from '../../../lib/topdown/people';
import {BLAST, T, driver, jetPose, pose, type Mover} from '../../../lib/wheels-up/timeline';
import {FUEL_TRUCK} from '../../../lib/wheels-up/world';

/** Shadow offset per unit of height, matching the buildings' sun. */
const SUN = {x: 0.55, y: 0.75};
/** The jet's shadow falls this far away at cruising height. */
const JET_SHADOW_REACH = 420;

const live = (m: Mover, f: number) => f >= m.from && f <= m.to;

export const MoverView: FC<{m: Mover; frame: number}> = ({m, frame}) => {
  if (!live(m, frame)) return null;
  const p = pose(m, frame);
  const curve = m.route.at(m.dist(frame)).curve;
  const steer = Math.max(-1, Math.min(1, curve * 70));
  const brake = m.speed(frame + 1) < m.speed(frame) - 0.08 || (p.speed < 0.05 && m.id === 'car') ? 1 : 0;
  const wreck = m.id === 'mp1' && frame >= BLAST.hit;
  return (
    <g transform={`translate(${p.x} ${p.y}) rotate(${deg(p.heading)})`}>
      <CarShadow kind={m.kind} heading={p.heading} />
      <RoadVehicle kind={m.kind} frame={Math.round(frame)} color={m.color} lights={m.lights ? m.lights(frame) : 1} steer={steer} brake={brake} wreck={wreck} />
      {m.id === 'car' && frame >= T.outOfCar - 2 && frame < T.outOfCar + 10 && (
        // The driver's door swings open.
        <rect x={2} y={-12.5} width={14} height={2.6} fill="#b8501f" stroke="#5a200a" strokeWidth={0.8} transform={`rotate(${-Math.min(1, (frame - T.outOfCar + 2) / 5) * 55} 16 -11)`} />
      )}
    </g>
  );
};

export const FuelTruckView: FC<{frame: number}> = ({frame}) => (
  <g transform={`translate(${FUEL_TRUCK.x} ${FUEL_TRUCK.y}) rotate(${deg(FUEL_TRUCK.heading)})`}>
    <rect x={-39 + 4} y={-12 + 5} width={78} height={24} rx={6} fill="#000" fillOpacity={0.3} />
    <FuelTruck wreck={frame >= BLAST.hit} />
  </g>
);

/** The jet's shadow on the ground: offset by height, fading as it climbs. */
export const JetGroundShadow: FC<{frame: number}> = ({frame}) => {
  const j = jetPose(frame);
  const h = 6 + j.alt * JET_SHADOW_REACH;
  return (
    <g transform={`translate(${j.x + SUN.x * h} ${j.y + SUN.y * h}) rotate(${deg(j.heading)}) scale(1 ${Math.cos(j.bank * 1.25)})`}>
      <JetShadow opacity={0.32 * (1 - j.alt * 0.55)} />
    </g>
  );
};

/** Scale of the jet as it climbs towards the camera. */
export const jetScale = (alt: number) => 1 + alt * 1.15;

export const JetView: FC<{frame: number}> = ({frame}) => {
  const j = jetPose(frame);
  return (
    <g transform={`translate(${j.x} ${j.y}) rotate(${deg(j.heading)}) scale(${jetScale(j.alt)})`}>
      <Jet frame={frame} burner={j.burner} canopy={j.canopy} bank={j.bank} pilot={j.pilot} />
    </g>
  );
};

export const DriverView: FC<{frame: number}> = ({frame}) => {
  const d = driver(frame);
  if (!d) return null;
  return (
    <g transform={`translate(${d.x} ${d.y}) rotate(${deg(d.heading)}) scale(1.8)`}>
      <Person shirt="#e9e4d4" hair="#2a1d14" stride={d.stride} />
    </g>
  );
};

