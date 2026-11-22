import type {FC, ReactElement} from 'react';
import {Defs, Foreground, Ground, RidgeDefs, Sky, Wreck, type View} from './art/Backdrop';
import {
  Downwash,
  Embers,
  Explosion,
  FlakBurst,
  Flame,
  Flares,
  MegaExplosion,
  Rocket,
  SamMissileView,
  SmokeColumn,
  Spark,
  Tracer,
} from './art/Effects';
import {HeliDefs, Helicopter} from './art/Helicopter';
import {AllyBaseBack, AllyFactoryFront, EnemyBaseBack, EnemyBaseFront, StructureDefs, Turret} from './art/Structures';
import {Soldier, Tank, UnitDefs} from './art/Units';
import {Flash, Hud, OverlayDefs, TitleCard, VictoryCard, Vignette, type Screen} from './Overlay';
import {noise} from '../../lib/random';
import {simTime} from './timeline';
import {
  ALLY,
  ALLY_TANK_DESTROYED,
  BLASTS,
  BUNKER_SHELLS,
  DOOMED_TANK,
  ENEMY_BAY,
  ENEMY_TANK,
  ENEMY_TANK_DESTROYED,
  ENEMY_TANK_SHELLS,
  FIRES,
  FLAK,
  NEW_TANK,
  ROCKETS,
  SHELLS,
  SMOKE,
  TANKS,
  TRACERS,
  WRECKS,
  allySoldiers,
  cameraX,
  cameraZoom,
  enemySoldiers,
  enemyTankX,
  laneAfterExit,
  lastShotAge,
  newTankX,
  shakeAmount,
  tankMoving,
  tankScale,
  tankX,
} from './world';

/** World units visible across the frame at zoom 1, and where the ground line sits. */
const framing = (portrait: boolean) =>
  portrait ? {baseWidth: 1250, groundFrac: 0.72} : {baseWidth: 1920, groundFrac: 0.8};

/** Visible world width at a given frame, for the HUD minimap. */
export const viewWidthAt = (frame: number, portrait: boolean) =>
  framing(portrait).baseWidth * cameraZoom(simTime(frame));

const lastFireAge = (fires: number[], t: number) => {
  let age = Infinity;
  for (const f of fires) if (f <= t) age = Math.min(age, t - f);
  return age;
};

/** One complete frame of the video as an SVG document, `width` x `height` pixels. */
export const BattleFrame: FC<Screen> = (screen) => {
  const {frame, width, height} = screen;
  const t = simTime(frame);
  const portrait = height > width;
  const {groundFrac} = framing(portrait);
  const viewWidth = viewWidthAt(frame, portrait);
  const viewHeight = (viewWidth * height) / width;

  const shake = shakeAmount(t);
  const cx = cameraX(t, portrait);
  const view: View = {
    cx,
    left: cx - viewWidth / 2 + (noise(frame * 0.9, 1) - 0.5) * 2 * shake,
    top: -viewHeight * groundFrac + (noise(frame * 0.9, 2) - 0.5) * 2 * shake,
    width: viewWidth,
    height: viewHeight,
  };

  // Front-line tanks and infantry share the ground; draw back lanes first.
  const units: {lane: number; el: ReactElement}[] = [
    ...TANKS.map((tank, i) => {
      const dead = i === DOOMED_TANK && t >= ALLY_TANK_DESTROYED;
      return {
        lane: tank.lane,
        el: (
          <Tank
            key={`tank${i}`}
            x={tankX(i, t)}
            y={tank.lane}
            scale={tankScale(tank.lane)}
            t={t}
            moving={!dead && tankMoving(i, t)}
            shotAge={dead ? Infinity : lastShotAge(i, t)}
            variant={dead ? 'wreck' : 'ally'}
            seed={i}
          />
        ),
      };
    }),
    ...allySoldiers(t).map((s, i) => ({lane: s.y, el: <Soldier key={`ally${i}`} {...s} />})),
  ].sort((a, b) => a.lane - b.lane);

  const enemyTankDead = t >= ENEMY_TANK_DESTROYED;
  const enemyTankShot = lastFireAge(ENEMY_TANK_SHELLS.map((s) => s.fire), t);

  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <Defs />
      <defs>
        <RidgeDefs />
        <UnitDefs />
        <HeliDefs />
        <StructureDefs />
        <OverlayDefs />
      </defs>
      <rect width={width} height={height} fill="#1b2340" />
      <g transform={`scale(${width / viewWidth}) translate(${-view.left} ${-view.top})`}>
        <Sky view={view} t={t} />
        <Ground view={view} t={t} />
        {WRECKS.map((w, i) => (
          <Wreck key={i} {...w} t={t} />
        ))}

        {/* Allied base, with the new tank rolling out of the factory bay */}
        <AllyBaseBack t={t} />
        <Tank
          x={newTankX(t)}
          y={laneAfterExit(newTankX(t), ALLY.factory.x1, NEW_TANK.lane)}
          scale={tankScale(NEW_TANK.lane)}
          t={t}
          moving={t > NEW_TANK.rollOut && newTankX(t) < NEW_TANK.stop}
          seed={7}
        />
        <AllyFactoryFront t={t} />
        <Downwash t={t} padX={ALLY.pad.x} />

        {/* Enemy base, with its tank and infantry coming out of the bay */}
        <EnemyBaseBack t={t} />
        <Tank
          x={enemyTankX(t)}
          y={laneAfterExit(enemyTankX(t), ENEMY_BAY.x0, ENEMY_TANK.lane, -1)}
          scale={tankScale(ENEMY_TANK.lane)}
          t={t}
          moving={!enemyTankDead && t > ENEMY_TANK.rollOut && enemyTankX(t) > ENEMY_TANK.stop}
          shotAge={enemyTankDead ? Infinity : enemyTankShot}
          variant={enemyTankDead ? 'wreck' : 'enemy'}
          facing={-1}
          seed={9}
        />
        {enemySoldiers(t).map((s, i) => (
          <Soldier key={`enemy${i}`} {...s} />
        ))}
        <EnemyBaseFront t={t} />
        <Turret t={t} />

        {SMOKE.map((e, i) => (
          <SmokeColumn key={i} {...e} t={t} />
        ))}
        {FIRES.map((f, i) =>
          t >= f.start && t < (f.end ?? Infinity) ? <Flame key={i} x={f.x} y={f.y} size={f.size} t={t} seed={f.seed} /> : null,
        )}
        {units.map((u) => u.el)}

        {SHELLS.map((s, i) => (
          <Tracer key={`s${i}`} shot={s} t={t} heavy />
        ))}
        {[...BUNKER_SHELLS, ...ENEMY_TANK_SHELLS].map((s, i) => (
          <Tracer key={`e${i}`} shot={s} t={t} heavy enemy />
        ))}
        {TRACERS.map((s, i) => (
          <g key={`g${i}`}>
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
        <SamMissileView t={t} />
        <Flares t={t} />
        <Helicopter t={t} />
        <MegaExplosion t={t} />
        <Embers t={t} left={view.left} width={view.width} top={view.top} />
        <Foreground view={view} />
      </g>
      <Vignette {...screen} />
      <Hud {...screen} viewWidth={viewWidth} />
      <TitleCard {...screen} />
      <Flash {...screen} />
      <VictoryCard {...screen} />
    </svg>
  );
};
