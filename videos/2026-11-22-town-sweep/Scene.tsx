// Composes one frame: the playfield (town, effects, units) placed by the
// format's layout, then the panels and cards.

import type {FC} from 'react';
import type {FrameProps} from '../../lib/video';
import {EffectDefs, Explosion, HitSpark, IncomingWarning, ItemView, Scorch, ScorePopup, itemPopupText} from '../../lib/town-sweep/Effects';
import {Fountain, Town, TownDefs} from './art/Town';
import {BulletView, UnitView, WreckView} from '../../lib/town-sweep/Units';
import {Cards, HudDefs, Panels, layoutFor} from '../../lib/town-sweep/Hud';
import {ARRIVALS, HITS, ITEMS, KILLS, stateAt} from '../../lib/town-sweep/sim';
import {WORLD} from '../../lib/town-sweep/town';

/** Screen shake after big explosions, in world units. */
function shake(frame: number): {x: number; y: number} {
  let amp = 0;
  for (const k of KILLS) {
    const age = frame - k.frame;
    if (age >= 0 && age < 14) amp = Math.max(amp, (k.kind === 'tank' ? 7 : 4) * (1 - age / 14));
  }
  return {x: Math.sin(frame * 2.7) * amp, y: Math.cos(frame * 3.3) * amp};
}

export const TownFrame: FC<FrameProps> = ({frame, width, height}) => {
  const layout = layoutFor(width, height);
  const {field} = layout;
  const scale = field.size / WORLD;
  const state = stateAt(frame);
  const jolt = shake(frame);
  const player = state.units.find((u) => u.kind === 'player');

  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <defs>
        <TownDefs />
        <EffectDefs />
        <HudDefs />
        <clipPath id="field">
          <rect x={field.x} y={field.y} width={field.size} height={field.size} />
        </clipPath>
      </defs>
      <rect width={width} height={height} fill="#121826" />
      <g clipPath="url(#field)">
        <g transform={`translate(${field.x + jolt.x * scale} ${field.y + jolt.y * scale}) scale(${scale})`}>
          <Town />
          <Fountain frame={frame} />
          {KILLS.map((k) => (
            <Scorch key={k.id} k={k} age={frame - k.frame} />
          ))}
          {ITEMS.map((item) => (
            <ItemView key={item.id} item={item} frame={frame} />
          ))}
          {KILLS.map((k) =>
            frame >= k.frame ? <WreckView key={k.id} kind={k.kind} x={k.x} y={k.y} heading={k.heading} turret={k.turret} age={frame - k.frame} /> : null,
          )}
          {state.units
            .filter((u) => u.kind !== 'player')
            .map((u) => (
              <UnitView key={u.id} u={u} frame={frame} rapid={0} triple={0} />
            ))}
          {player && <UnitView u={player} frame={frame} rapid={state.rapid} triple={state.triple} />}
          {state.bullets.map((b) => (
            <BulletView key={b.id} b={b} />
          ))}
          {HITS.map((h, i) => (frame - h.frame >= 0 && frame - h.frame <= 8 ? <HitSpark key={i} h={h} age={frame - h.frame} /> : null))}
          {KILLS.map((k) => (
            <Explosion key={k.id} k={k} age={frame - k.frame} />
          ))}
          {ARRIVALS.map((a) => (
            <IncomingWarning key={a.id} a={a} frame={frame} />
          ))}
          {KILLS.map((k) => (
            <ScorePopup key={k.id} x={k.x} y={k.y} text={`+${k.score}`} color="#fff3b0" age={frame - k.frame} />
          ))}
          {ITEMS.filter((i) => i.taken).map((i) => (
            <ScorePopup key={i.id} x={i.x} y={i.y} {...itemPopupText(i)} age={frame - i.end} />
          ))}
        </g>
        <g transform={`translate(${field.x} ${field.y})`}>
          <rect width={field.size} height={field.size} fill="url(#fieldVignette)" />
          <Cards size={field.size} frame={frame} />
        </g>
      </g>
      <Panels layout={layout} frame={frame} />
    </svg>
  );
};
