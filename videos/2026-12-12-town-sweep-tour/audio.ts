// Synthesized soundtrack for Town sweep: World Tour.
// Reuses the sound effects, engine rumble, 150 BPM groove loop, and victory
// fanfare from lib/town-sweep/audio.ts, placing every shot, hit, kill, item,
// and wave cue from both simulated levels' event logs.

import {SAMPLE_RATE, master, mixInto, peak, samples, type Buf} from '../../lib/audio/dsp';
import {crash, riser} from '../../lib/audio/instruments';
import {explosion} from '../../lib/audio/sfx';
import {
  armourHit,
  enemyShot,
  engineLoop,
  itemGet,
  itemSpawn,
  musicLoop,
  playerShot,
  shieldHit,
  warning,
  winFanfare,
} from '../../lib/town-sweep/audio';
import {CANAL_STAGE, STAGES, TOUR_DURATION_FRAMES, TOUR_FPS, USA_STAGE} from './sim';

const SR = SAMPLE_RATE;

/** Copies a seamlessly looping clip across [startSec, endSec) with a tiny fade-out at the seam. */
function mixRepeating(dst: Buf, loop: Buf, startSec: number, endSec: number, gain: number): void {
  const start = Math.max(0, Math.floor(startSec * SR));
  const end = Math.min(dst.length, Math.floor(endSec * SR));
  const fadeOut = samples(0.18);
  for (let i = start; i < end; i++) {
    const k = (i - start) % loop.length;
    const rem = end - i;
    const f = rem < fadeOut ? rem / fadeOut : 1;
    dst[i] += loop[k] * gain * f;
  }
}

export function soundtrack(): Buf {
  const duration = TOUR_DURATION_FRAMES / TOUR_FPS;
  const n = samples(duration);
  const music = new Float32Array(n);
  const sfx = new Float32Array(n);

  const loop = musicLoop();
  const fanfare = winFanfare();

  // Act 1 (Canal District) groove until Canal Clear, followed by a brief celebratory sting + riser into Level 5.
  const canalClearSec = CANAL_STAGE.sim.clearFrame / TOUR_FPS;
  const usaStartSec = USA_STAGE.startFrame / TOUR_FPS;
  const usaClearSec = (USA_STAGE.startFrame + USA_STAGE.sim.clearFrame) / TOUR_FPS;

  mixRepeating(music, loop, 0, canalClearSec + 0.15, 0.34);
  // Short celebratory sting on clearing Canal District, then a smooth riser into Main Street USA.
  mixInto(music, fanfare.subarray(0, samples(Math.min(2.6, usaStartSec - canalClearSec))), canalClearSec, 0.42);
  riser(music, Math.max(0, usaStartSec - 0.85), 0.9, 0.22);
  crash(music, usaStartSec, 0.25);

  // Act 2 (Main Street USA) groove until Tour Clear, finishing with the full G-major victory fanfare.
  mixRepeating(music, loop, usaStartSec, usaClearSec + 0.15, 0.34);
  mixInto(music, fanfare, usaClearSec, 0.52);

  // Shared SFX clips.
  const sPlayerShot = playerShot();
  const sEnemyShot = enemyShot();
  const sHit = armourHit();
  const sShield = shieldHit();
  const sItemGet = itemGet();
  const sItemSpawn = itemSpawn();
  const sWarning = warning();
  const sBoom = explosion(1.8, 0.8, 410);
  const sBigBoom = explosion(2.4, 1.15, 420);
  const eng = engineLoop();

  // Place every gameplay SFX from both stages' event logs.
  for (const stage of STAGES) {
    const baseSec = stage.startFrame / TOUR_FPS;
    const {sim} = stage;

    for (const w of stage.waves) {
      mixInto(sfx, sWarning, baseSec + (w.frame - 16) / TOUR_FPS, 0.35);
    }
    for (const s of sim.shots) {
      mixInto(sfx, s.owner === 'player' ? sPlayerShot : sEnemyShot, baseSec + s.frame / TOUR_FPS, s.owner === 'player' ? 0.3 : 0.4);
    }
    for (const h of sim.hits) {
      mixInto(sfx, h.target === 'player' ? sShield : sHit, baseSec + h.frame / TOUR_FPS, h.target === 'player' ? 0.45 : 0.25);
    }
    for (const k of sim.kills) {
      mixInto(sfx, k.kind === 'tank' ? sBigBoom : sBoom, baseSec + k.frame / TOUR_FPS, k.kind === 'tank' ? 0.85 : 0.7);
    }
    for (const item of sim.items) {
      mixInto(sfx, sItemSpawn, baseSec + item.spawn / TOUR_FPS, 0.3);
      if (item.taken) mixInto(sfx, sItemGet, baseSec + item.end / TOUR_FPS, 0.55);
    }

    // Quiet player tank engine rumble following movement in each town.
    let phase = 0;
    const startSample = Math.floor(baseSec * SR);
    const endSample = Math.min(n, Math.floor((stage.startFrame + sim.clearFrame) / TOUR_FPS * SR));
    for (let i = startSample; i < endSample; i++) {
      const localF = Math.min(sim.ticks.length - 1, Math.floor(((i - startSample) / SR) * TOUR_FPS));
      const p = sim.ticks[localF].units[0];
      const moving = p && p.moving;
      phase = (phase + (moving ? 1.2 : 0.85)) % eng.length;
      sfx[i] += eng[Math.floor(phase)] * (moving ? 0.2 : 0.09);
    }
  }

  // Final master mix, fading smoothly over the last 0.8 s.
  const out = new Float32Array(n);
  const fadeSamples = samples(0.8);
  for (let i = 0; i < n; i++) {
    const endFade = i > n - fadeSamples ? (n - i) / fadeSamples : 1;
    out[i] = (music[i] + sfx[i]) * Math.max(0, endFade);
  }
  const m = master(out);
  if (peak(m) <= 0) throw new Error('Soundtrack is silent');
  return m;
}
