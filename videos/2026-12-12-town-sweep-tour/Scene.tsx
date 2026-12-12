// Composes one frame of Town sweep: World Tour — rendering either Level 4
// (Canal District) or Level 5 (Main Street USA) with shared Town Sweep units
// and combat effects, plus a crisp band wipe at the town transition.

import type {FC} from 'react';
import type {FrameProps} from '../../lib/video';
import {EffectDefs, Explosion, HitSpark, IncomingWarning, ItemView, Scorch, ScorePopup, itemPopupText} from '../../lib/town-sweep/Effects';
import {BulletView, UnitView, WreckView} from '../../lib/town-sweep/Units';
import {stateAtFrom, type Kill} from '../../lib/town-sweep/sim';
import {CanalDefs, CanalTownStatic, CanalWaterMotion} from './art/CanalTown';
import {MainStreetDefs, MainStreetTownStatic, TownSquareMotion} from './art/MainStreetTown';
import {HudDefs, TourCards, TourPanels, layoutFor} from './Hud';
import {STAGE_TRANSITION_FRAMES, USA_STAGE, stageAt} from './sim';

const WORLD = 1000;

function shake(kills: readonly Kill[], localFrame: number): {x: number; y: number} {
  let amp = 0;
  for (const k of kills) {
    const age = localFrame - k.frame;
    if (age >= 0 && age < 14) amp = Math.max(amp, (k.kind === 'tank' ? 7 : 4) * (1 - age / 14));
  }
  return {x: Math.sin(localFrame * 2.7) * amp, y: Math.cos(localFrame * 3.3) * amp};
}

/** Solid sliding transition shutter over the playfield around the Level 4 -> Level 5 cut (no clip-path opacity). */
const TransitionShutter: FC<{size: number; globalFrame: number}> = ({size, globalFrame}) => {
  const half = STAGE_TRANSITION_FRAMES / 2;
  const dt = globalFrame - USA_STAGE.startFrame;
  if (dt < -half || dt > half) return null;
  const cover = 1 - Math.abs(dt) / half; // 0 -> 1 -> 0
  const barH = (size / 2) * cover;
  if (barH < 1) return null;
  return (
    <g>
      <rect x={0} y={0} width={size} height={barH} fill="#121826" />
      <rect x={0} y={Math.max(0, barH - 6)} width={size} height={6} fill="#ffd257" />
      <rect x={0} y={size - barH} width={size} height={barH} fill="#121826" />
      <rect x={0} y={size - barH} width={size} height={6} fill="#ffd257" />
    </g>
  );
};

export const TourFrame: FC<FrameProps> = ({frame, width, height}) => {
  const layout = layoutFor(width, height);
  const {field} = layout;
  const scale = field.size / WORLD;
  const {stage, localFrame} = stageAt(frame);
  const {sim} = stage;
  const state = stateAtFrom(sim.ticks, localFrame);
  const jolt = shake(sim.kills, localFrame);
  const player = state.units.find((u) => u.kind === 'player');

  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <defs>
        <CanalDefs />
        <MainStreetDefs />
        <EffectDefs />
        <HudDefs />
        <clipPath id="tourField">
          <rect x={field.x} y={field.y} width={field.size} height={field.size} />
        </clipPath>
      </defs>
      <rect width={width} height={height} fill="#121826" />
      <g clipPath="url(#tourField)">
        <g transform={`translate(${field.x + jolt.x * scale} ${field.y + jolt.y * scale}) scale(${scale})`}>
          {stage.id === 'canal' ? (
            <>
              <CanalTownStatic />
              <CanalWaterMotion frame={localFrame} />
            </>
          ) : (
            <>
              <MainStreetTownStatic />
              <TownSquareMotion frame={localFrame} />
            </>
          )}
          {sim.kills.map((k) => (
            <Scorch key={k.id} k={k} age={localFrame - k.frame} />
          ))}
          {sim.items.map((item) => (
            <ItemView key={item.id} item={item} frame={localFrame} />
          ))}
          {sim.kills.map((k) =>
            localFrame >= k.frame ? (
              <WreckView key={k.id} kind={k.kind} x={k.x} y={k.y} heading={k.heading} turret={k.turret} age={localFrame - k.frame} />
            ) : null,
          )}
          {state.units
            .filter((u) => u.kind !== 'player')
            .map((u) => (
              <UnitView key={u.id} u={u} frame={localFrame} rapid={0} triple={0} />
            ))}
          {player && <UnitView u={player} frame={localFrame} rapid={state.rapid} triple={state.triple} />}
          {state.bullets.map((b) => (
            <BulletView key={b.id} b={b} />
          ))}
          {sim.hits.map((h, i) => (localFrame - h.frame >= 0 && localFrame - h.frame <= 8 ? <HitSpark key={i} h={h} age={localFrame - h.frame} /> : null))}
          {sim.kills.map((k) => (
            <Explosion key={k.id} k={k} age={localFrame - k.frame} />
          ))}
          {sim.arrivals.map((a) => (
            <IncomingWarning key={a.id} a={a} frame={localFrame} />
          ))}
          {sim.kills.map((k) => (
            <ScorePopup key={k.id} x={k.x} y={k.y} text={`+${k.score}`} color="#fff3b0" age={localFrame - k.frame} />
          ))}
          {sim.items
            .filter((i) => i.taken)
            .map((i) => (
              <ScorePopup key={i.id} x={i.x} y={i.y} {...itemPopupText(i)} age={localFrame - i.end} />
            ))}
        </g>
        <g transform={`translate(${field.x} ${field.y})`}>
          <rect width={field.size} height={field.size} fill="url(#fieldVignette)" />
          <TourCards size={field.size} stage={stage} localFrame={localFrame} />
          <TransitionShutter size={field.size} globalFrame={frame} />
        </g>
      </g>
      <TourPanels layout={layout} stage={stage} localFrame={localFrame} />
    </svg>
  );
};
