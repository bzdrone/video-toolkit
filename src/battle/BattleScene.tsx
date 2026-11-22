import type {FC} from 'react';
import {Defs, Foreground, Ground, Sky, Wreck, type View} from './art/Backdrop';
import {Explosion, FlakBurst, Flame, MegaExplosion, Rocket, SmokeColumn, Spark, Tracer} from './art/Effects';
import {Helicopter} from './art/Helicopter';
import {EnemyBase, Turret} from './art/Structures';
import {Soldier, Tank} from './art/Units';
import {Flash, Hud, OverlayDefs, VictoryCard, Vignette, type Screen} from './Overlay';
import {noise} from './random';
import {simTime} from './timeline';
import {
  BLASTS,
  FIRES,
  FLAK,
  HELI_ENTERS,
  ROCKETS,
  SHELLS,
  SMOKE,
  TANKS,
  TRACERS,
  WRECKS,
  cameraX,
  lastShotAge,
  shakeAmount,
  soldiers,
  tankMoving,
  tankScale,
  tankX,
} from './world';

/** World units visible across the frame, and where the ground line sits. */
const framing = (portrait: boolean) =>
  portrait ? {viewWidth: 1150, groundFrac: 0.72} : {viewWidth: 1920, groundFrac: 0.8};

/** One complete frame of the video as an SVG document, `width` x `height` pixels. */
export const BattleFrame: FC<Screen> = (screen) => {
  const {frame, width, height} = screen;
  const t = simTime(frame);
  const {viewWidth, groundFrac} = framing(height > width);
  const viewHeight = (viewWidth * height) / width;

  const shake = shakeAmount(t);
  const cx = cameraX(t);
  const view: View = {
    cx,
    left: cx - viewWidth / 2 + (noise(frame * 0.9, 1) - 0.5) * 2 * shake,
    top: -viewHeight * groundFrac + (noise(frame * 0.9, 2) - 0.5) * 2 * shake,
    width: viewWidth,
    height: viewHeight,
  };

  // Tanks and soldiers share the ground; draw back lanes first.
  const units = [
    ...TANKS.map((tank, i) => ({
      lane: tank.lane,
      el: (
        <Tank
          key={`tank${i}`}
          x={tankX(i, t)}
          y={tank.lane}
          scale={tankScale(i)}
          t={t}
          moving={tankMoving(i, t)}
          shotAge={lastShotAge(i, t)}
          seed={i}
        />
      ),
    })),
    ...soldiers(t).map((s, i) => ({lane: s.y, el: <Soldier key={`sol${i}`} {...s} />})),
  ].sort((a, b) => a.lane - b.lane);

  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <Defs />
      <defs>
        <OverlayDefs />
      </defs>
      <rect width={width} height={height} fill="#1b2340" />
      <g transform={`scale(${width / viewWidth}) translate(${-view.left} ${-view.top})`}>
        <Sky view={view} t={t} />
        <Ground view={view} t={t} />
        {WRECKS.map((w, i) => (
          <Wreck key={i} {...w} t={t} />
        ))}
        <EnemyBase t={t} />
        <Turret t={t} />
        {SMOKE.map((e, i) => (
          <SmokeColumn key={i} {...e} t={t} />
        ))}
        {FIRES.map((f, i) =>
          t >= f.start && t < (f.end ?? Infinity) ? <Flame key={i} x={f.x} y={f.y} size={f.size} t={t} seed={f.seed} /> : null,
        )}
        {units.map((u) => u.el)}
        {SHELLS.map((s, i) => (
          <Tracer key={i} shot={s} t={t} heavy />
        ))}
        {TRACERS.map((s, i) => (
          <g key={i}>
            <Tracer shot={s} t={t} />
            <Spark shot={s} t={t} />
          </g>
        ))}
        {FLAK.map((s, i) => (
          <FlakBurst key={i} shot={s} t={t} />
        ))}
        {BLASTS.map((b, i) => (
          <Explosion key={i} x={b.x} y={b.y} size={b.size} age={t - b.t} seed={b.seed} dirt={b.dirt} />
        ))}
        {ROCKETS.map((r, i) => (
          <Rocket key={i} shot={r} t={t} />
        ))}
        {t >= HELI_ENTERS && <Helicopter t={t} />}
        <MegaExplosion t={t} />
        <Foreground view={view} />
      </g>
      <Vignette {...screen} />
      <Hud {...screen} viewWidth={viewWidth} />
      <Flash {...screen} />
      <VictoryCard {...screen} />
    </svg>
  );
};
