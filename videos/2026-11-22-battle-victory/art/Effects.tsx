import type {FC} from 'react';
import {interpolateColors} from '../../../lib/anim';
import {noise, range} from '../../../lib/random';
import {BASE_DESTROYED} from '../timeline';
import {FLARES, LIFTOFF, SAM, flarePos, heliPos, samMissile, type Shot} from '../world';

const FIRE_COLORS = ['#fff7d6', '#ffd166', '#ff8c2e', '#9c3a22', '#3b302e'];
const DIRT_COLORS = ['#fff1cf', '#ffc061', '#b86a35', '#6b4d36', '#4a3a2f'];

const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const clamp01 = (u: number) => Math.max(0, Math.min(1, u));

/* --------------------------------------------------------------- Explosion */

export const Explosion: FC<{x: number; y: number; size: number; age: number; seed: number; dirt?: boolean}> = ({
  x,
  y,
  size: s,
  age,
  seed,
  dirt = false,
}) => {
  const life = 60 + s * 15;
  if (age < 0 || age > life) return null;
  const onGround = y > -6;
  const colors = dirt ? DIRT_COLORS : FIRE_COLORS;
  const floor = Math.max(y, 0) + 24;

  return (
    <g>
      {onGround && age < 40 && (
        <ellipse
          cx={x}
          cy={y + 2}
          rx={s * (20 + age * 4.5)}
          ry={s * (5 + age * 0.8)}
          fill="#8a6a4c"
          opacity={0.4 * (1 - age / 40)}
        />
      )}
      {onGround && age < 30 && (
        <ellipse cx={x} cy={y + 4} rx={s * 140} ry={s * 26} fill="url(#fireGlow)" opacity={1 - age / 30} />
      )}
      {age < 7 && <circle cx={x} cy={y} r={s * 46 * (1 + age * 0.3)} fill="url(#blastGlow)" opacity={1 - age / 7} />}
      {Array.from({length: 7}, (_, i) => {
        const ang = -Math.PI * range(0.05, 0.95, seed, i);
        const spread = s * range(10, 34, seed, i + 20) * (1 - Math.exp(-age / 4));
        const grow = age < 6 ? 0.35 + (age / 6) * 0.65 : 1 + (age - 6) * 0.035;
        const opacity = age < 26 ? 1 : Math.max(0, 1 - (age - 26) / (life - 26)) * 0.85;
        return (
          <circle
            key={i}
            cx={x + Math.cos(ang) * spread}
            cy={y + Math.sin(ang) * spread * 1.1 - age * 0.55 * s}
            r={s * range(12, 24, seed, i + 40) * grow}
            fill={interpolateColors(age + i * 0.6, [0, 3, 8, 16, 28], colors)}
            opacity={opacity}
          />
        );
      })}
      {Array.from({length: 9}, (_, i) => {
        const vx = range(-7, 7, seed, i + 60) * s;
        const vy = -range(5, 13, seed, i + 80) * s;
        const px = x + vx * age;
        const py = y + vy * age + 0.275 * age * age;
        if (py > floor) return null;
        const size = range(3, 6, seed, i + 90) * s;
        return (
          <g key={i}>
            {age < 12 && (
              <line
                x1={px - vx * 1.5}
                y1={py - (vy + 0.55 * age) * 1.5}
                x2={px}
                y2={py}
                stroke="#ffd27a"
                strokeWidth={2}
                opacity={1 - age / 12}
              />
            )}
            <rect
              x={-size / 2}
              y={-size / 2}
              width={size}
              height={size}
              fill={dirt ? '#3a2a1e' : '#1c1414'}
              transform={`translate(${px} ${py}) rotate(${age * 20 + i * 40})`}
            />
          </g>
        );
      })}
    </g>
  );
};

/* ------------------------------------------------------------ Smoke column */

export const SmokeColumn: FC<{
  x: number;
  y: number;
  start: number;
  end?: number;
  size: number;
  seed: number;
  t: number;
  opacity?: number;
  color?: string;
}> = ({x, y, start, end = Infinity, size, seed, t, opacity = 0.6, color = '#2f2828'}) => {
  const rate = 5;
  const life = 100;
  const first = Math.max(0, Math.ceil((t - life - start) / rate));
  const last = Math.floor((Math.min(t, end) - start) / rate);
  const puffs = [];
  for (let k = first; k <= last; k++) {
    const born = start + k * rate;
    const a = t - born;
    if (a < 0 || a > life) continue;
    const u = a / life;
    const fadeIn = u < 0.08 ? u / 0.08 : 1;
    puffs.push(
      <circle
        key={k}
        cx={x + a * 0.5 + (noise(born * 0.05, seed) - 0.5) * 20 * size + Math.sin(a * 0.05 + k) * 6 * size}
        cy={y - a * 1.25 * size * (1 - u * 0.35)}
        r={size * (12 + a * 0.5)}
        fill={k % 3 === 0 ? '#4a3d3a' : color}
        opacity={opacity * fadeIn * (1 - u) ** 1.3}
      />,
    );
  }
  return <g>{puffs}</g>;
};

/* ------------------------------------------------------------------- Flame */

const FLAME_LAYERS = [
  {w: 16, h: 46, color: '#d9461f'},
  {w: 11, h: 34, color: '#ff9a2e'},
  {w: 6, h: 20, color: '#ffe07a'},
];

export const Flame: FC<{x: number; y: number; size: number; t: number; seed: number}> = ({x, y, size, t, seed}) => {
  const flick = (k: number) => 0.75 + 0.5 * noise(t * 0.35 + k * 3.1, seed);
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={size * 70} fill="url(#fireGlow)" opacity={0.35 + 0.25 * flick(9)} />
      {FLAME_LAYERS.map((L, i) => {
        const h = L.h * size * flick(i);
        const w = L.w * size * (0.9 + 0.2 * noise(t * 0.5 + i, seed + 1));
        const sway = (noise(t * 0.2 + i, seed + 2) - 0.5) * w * 0.8;
        return (
          <path
            key={i}
            d={`M ${-w} 0 C ${-w} ${-h * 0.45} ${sway - w * 0.3} ${-h * 0.7} ${sway} ${-h} C ${sway + w * 0.3} ${-h * 0.7} ${w} ${-h * 0.45} ${w} 0 Z`}
            fill={L.color}
          />
        );
      })}
    </g>
  );
};

/* ------------------------------------------------------------- Projectiles */

export const Rocket: FC<{shot: Shot; t: number}> = ({shot, t}) => {
  const {fire, impact, from, to} = shot;
  if (t < fire || t > impact + 24) return null;
  const pos = (time: number) => {
    const u = clamp01((time - fire) / (impact - fire));
    const e = 0.55 * u + 0.45 * u * u;
    return {x: lerp(from.x, to.x, e), y: lerp(from.y, to.y, e)};
  };
  const trail = [];
  for (let s = fire; s <= Math.min(t, impact); s += 1) {
    const age = t - s;
    if (age > 24) continue;
    const p = pos(s);
    trail.push(<circle key={s} cx={p.x} cy={p.y} r={3 + age * 0.9} fill="#cfc3b8" opacity={0.5 * (1 - age / 24)} />);
  }
  const angle = (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;
  const p = pos(t);
  const flicker = 0.8 + 0.4 * noise(t * 0.9, shot.seed);
  return (
    <g>
      {trail}
      {t < impact && (
        <g transform={`translate(${p.x} ${p.y}) rotate(${angle})`}>
          <circle cx={-18} r={14} fill="url(#fireGlow)" opacity={0.9} />
          <polygon points={`-14,-3 ${-14 - 20 * flicker},0 -14,3`} fill="#ffcf5a" />
          <rect x={-14} y={-2.5} width={22} height={5} rx={2} fill="#d9d4cc" />
          <polygon points="8,-2.5 14,0 8,2.5" fill="#8c2f2a" />
        </g>
      )}
    </g>
  );
};

/** Tank shell or chaingun round: a short glowing streak along a shallow arc. */
export const Tracer: FC<{shot: Shot; t: number; heavy?: boolean; enemy?: boolean}> = ({shot, t, heavy = false, enemy = false}) => {
  const {fire, impact, from, to} = shot;
  if (t < fire || t > impact) return null;
  const d = Math.hypot(to.x - from.x, to.y - from.y);
  const pos = (u: number) => ({
    x: lerp(from.x, to.x, u),
    y: lerp(from.y, to.y, u) - Math.sin(Math.PI * u) * d * (heavy ? 0.06 : 0.01),
  });
  const u = (t - fire) / Math.max(1, impact - fire);
  const a = pos(Math.max(0, u - (heavy ? 0.1 : 0.25)));
  const b = pos(u);
  return (
    <g>
      <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={enemy ? "#ff5a3a" : "#ffb347"} strokeWidth={heavy ? 12 : 7} opacity={0.35} strokeLinecap="round" />
      <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={enemy ? "#ffd0b8" : "#fff2b0"} strokeWidth={heavy ? 4 : 2.5} strokeLinecap="round" />
    </g>
  );
};

/** Sparks and dust where a chaingun round lands. */
export const Spark: FC<{shot: Shot; t: number}> = ({shot, t}) => {
  const age = t - shot.impact;
  if (age < 0 || age > 8) return null;
  const {x, y} = shot.to;
  const fade = 1 - age / 8;
  return (
    <g>
      <circle cx={x} cy={y} r={6 + age * 2} fill="#ffe08a" opacity={(age < 2 ? 1 : 0.3) * fade} />
      {Array.from({length: 4}, (_, i) => {
        const ang = -range(0.2, 2.9, shot.seed, i);
        const len = 6 + age * range(3, 6, shot.seed, i + 5);
        return (
          <line
            key={i}
            x1={x}
            y1={y}
            x2={x + Math.cos(ang) * len}
            y2={y + Math.sin(ang) * len}
            stroke="#ffd27a"
            strokeWidth={2}
            opacity={fade}
          />
        );
      })}
    </g>
  );
};

export const FlakBurst: FC<{shot: Shot; t: number}> = ({shot, t}) => {
  const age = t - shot.impact;
  if (t < shot.fire || age > 45) return null;
  if (age < 0) return <Tracer shot={shot} t={t} />;
  const {x, y} = shot.to;
  return (
    <g>
      {age < 3 && <circle cx={x} cy={y} r={24} fill="#ffd27a" />}
      <circle cx={x} cy={y - age * 0.3} r={Math.min(40, 8 + age * 1.4)} fill="#2b2526" opacity={0.8 * (1 - age / 45)} />
      {Array.from({length: 5}, (_, i) => {
        const ang = range(0, Math.PI * 2, shot.seed, i);
        const r = age * range(2, 4, shot.seed, i + 10);
        return (
          <circle
            key={i}
            cx={x + Math.cos(ang) * r}
            cy={y + Math.sin(ang) * r + age * age * 0.05}
            r={2}
            fill="#1a1516"
            opacity={1 - age / 45}
          />
        );
      })}
    </g>
  );
};

/* -------------------------------------------- The base's final explosion */

const MEGA_BLASTS = [
  {dt: 0, x: 3760, y: -80, size: 3.2},
  {dt: 2, x: 3650, y: -60, size: 2.4},
  {dt: 4, x: 3870, y: -200, size: 2.6},
  {dt: 7, x: 3720, y: -140, size: 2.2},
  {dt: 10, x: 3900, y: -60, size: 2.0},
  {dt: 14, x: 3600, y: -30, size: 1.8},
];

export const MegaExplosion: FC<{t: number}> = ({t}) => {
  const age = t - BASE_DESTROYED;
  if (age < 0) return null;
  const cx = 3760;
  return (
    <g>
      {age < 50 && <circle cx={cx} cy={-120} r={900} fill="url(#blastGlow)" opacity={0.55 * (1 - age / 50)} />}
      {age > 0 && age < 26 && (
        <>
          <ellipse
            cx={cx}
            cy={-10}
            rx={age * 40}
            ry={age * 10}
            fill="none"
            stroke="#ffe7b0"
            strokeWidth={10 * (1 - age / 26)}
            opacity={1 - age / 26}
          />
          <circle cx={cx} cy={-100} r={age * 30} fill="none" stroke="#fff3d6" strokeWidth={4} opacity={0.4 * (1 - age / 26)} />
        </>
      )}
      {/* Mushroom column */}
      {Array.from({length: 26}, (_, k) => {
        const born = k * 1.6;
        const a = age - born;
        if (a < 0) return null;
        const u = Math.min(1, a / 70);
        const rise = 700 * (1 - Math.exp(-a / 28)) * (0.6 + 0.4 * (k / 26));
        const color = interpolateColors(a, [0, 6, 18, 40], ['#ffe9b5', '#ff9a3c', '#7a3424', '#2c2424']);
        return (
          <circle
            key={k}
            cx={cx + range(-90, 90, k, 1) * (1 + u)}
            cy={-60 - rise}
            r={(40 + range(20, 70, k, 2)) * (0.5 + u * 0.9)}
            fill={color}
            opacity={Math.max(0, 0.95 - Math.max(0, a - 50) / 120)}
          />
        );
      })}
      {MEGA_BLASTS.map((b, i) => (
        <Explosion key={i} x={b.x} y={b.y} size={b.size} age={age - b.dt} seed={5000 + i} />
      ))}
      {/* Burning debris */}
      {Array.from({length: 22}, (_, i) => {
        const vx = range(-11, 11, i, 1);
        const vy = -range(9, 22, i, 2);
        const pos = (a: number) => ({x: cx + vx * a, y: -90 + vy * a + 0.275 * a * a});
        const p = pos(age);
        if (p.y > 30) return null;
        const size = range(6, 18, i, 3);
        return (
          <g key={i}>
            {[3, 6, 9, 12].map((lag) =>
              age - lag > 0 ? (
                <circle
                  key={lag}
                  cx={pos(age - lag).x}
                  cy={pos(age - lag).y}
                  r={3 + lag * 0.8}
                  fill="#3a3030"
                  opacity={0.5 * (1 - lag / 13)}
                />
              ) : null,
            )}
            <rect
              x={-size / 2}
              y={-size / 2}
              width={size}
              height={size * 0.7}
              fill="#1a1414"
              transform={`translate(${p.x} ${p.y}) rotate(${age * 14 + i * 33})`}
            />
            <circle cx={p.x} cy={p.y} r={size * 0.35} fill="#ff9a3c" />
          </g>
        );
      })}
    </g>
  );
};

/* ---------------------------------------------------- Missile and flares */

export const SamMissileView: FC<{t: number}> = ({t}) => {
  if (t < SAM.fire || t > SAM.burst + 40) return null;
  const trail = [];
  for (let s = SAM.fire; s <= Math.min(t, SAM.burst); s += 1) {
    const age = t - s;
    if (age > 40) continue;
    const p = samMissile(s);
    if (!p) continue;
    trail.push(
      <circle key={s} cx={p.pos.x} cy={p.pos.y} r={4 + age * 0.8} fill="#d8cfc6" opacity={0.55 * (1 - age / 40)} />,
    );
  }
  const m = samMissile(t);
  return (
    <g>
      {trail}
      {m && t < SAM.burst && (
        <g transform={`translate(${m.pos.x} ${m.pos.y}) rotate(${m.angle})`}>
          <circle cx={-20} r={18} fill="url(#fireGlow)" />
          <polygon points="-16,-3 -38,0 -16,3" fill="#fff0b0" />
          <rect x={-16} y={-3} width={30} height={6} rx={3} fill="#e4ddd2" />
          <polygon points="14,-3 22,0 14,3" fill="#b13a33" />
          <polygon points="-14,-3 -8,-3 -12,-9" fill="#8a8078" />
          <polygon points="-14,3 -8,3 -12,9" fill="#8a8078" />
        </g>
      )}
    </g>
  );
};

export const Flares: FC<{t: number}> = ({t}) => (
  <g>
    {FLARES.map((f) => {
      const trail = [];
      for (let k = 1; k <= 12; k++) {
        const p = flarePos(f, t - k * 2);
        if (p) trail.push(<circle key={k} cx={p.x} cy={p.y} r={3 + k * 1.2} fill="#e9e2dc" opacity={0.4 * (1 - k / 13)} />);
      }
      const p = flarePos(f, t);
      return (
        <g key={f.seed}>
          {trail}
          {p && (
            <>
              <circle cx={p.x} cy={p.y} r={26} fill="url(#blastGlow)" opacity={0.9} />
              <circle cx={p.x} cy={p.y} r={5} fill="#fffef0" />
            </>
          )}
        </g>
      );
    })}
  </g>
);

/** Dust blown across the helipad while the gunship spools up and lifts off. */
export const Downwash: FC<{t: number; padX: number}> = ({t, padX}) => {
  const strength = Math.min(1, Math.max(0, (t - (LIFTOFF - 50)) / 40)) * Math.max(0, 1 - (-heliPos(t).y - 40) / 260);
  if (strength <= 0.01) return null;
  return (
    <g>
      {Array.from({length: 14}, (_, k) => {
        const dir = k % 2 ? 1 : -1;
        const age = (t * 1.3 + k * 9) % 40;
        return (
          <ellipse
            key={k}
            cx={padX + dir * (30 + age * 6)}
            cy={6 - age * 0.6}
            rx={14 + age * 1.2}
            ry={6 + age * 0.4}
            fill="#a8906e"
            opacity={0.35 * strength * (1 - age / 40)}
          />
        );
      })}
    </g>
  );
};

/** Embers and ash drifting through the air, in world space around the camera. */
export const Embers: FC<{t: number; left: number; width: number; top: number}> = ({t, left, width, top}) => (
  <g>
    {Array.from({length: 40}, (_, k) => {
      const span = width + 200;
      const x = left - 100 + ((range(0, span, k, 1) + t * range(0.3, 1.2, k, 2)) % span);
      const h = -top;
      const rise = (range(0, 1, k, 3) * h - t * range(0.2, 0.8, k, 4)) % h;
      const y = top + (rise + h) % h;
      const ember = k % 3 === 0;
      const flick = 0.5 + 0.5 * noise(t * 0.2 + k, 9);
      return (
        <circle
          key={k}
          cx={x}
          cy={y}
          r={ember ? 2 : 1.6}
          fill={ember ? '#ffb15a' : '#d8c8b8'}
          opacity={(ember ? 0.8 : 0.35) * flick}
        />
      );
    })}
  </g>
);
