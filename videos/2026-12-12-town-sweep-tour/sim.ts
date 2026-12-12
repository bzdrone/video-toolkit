// Runs both Town Sweep World Tour levels back-to-back using the shared
// deterministic simulation in lib/town-sweep/sim.ts:
//   Act 1 — Level 4: Canal District (European Canal City)
//   Act 2 — Level 5: Main Street USA (Classic Americana Small Town)
// Cumulative score carries from Level 4 into Level 5.

import {simulateLevel, type ItemSpec, type SimResult, type WaveSpec} from '../../lib/town-sweep/sim';
import {FPS} from '../../lib/town-sweep/timeline';
import {CANAL_NETWORK} from './towns/canal';
import {MAIN_STREET_NETWORK} from './towns/main-street';

export const TOUR_FPS = FPS;
export const STAGE_INTRO_FRAMES = 66; // 2.2 s title card per town
export const STAGE_TRANSITION_FRAMES = 24; // 0.8 s wipe between towns
const BAR = 48; // 150 BPM at 30 fps

export type StageId = 'canal' | 'main-street';

export type StageData = {
  id: StageId;
  level: number;
  name: string;
  subtitle: string;
  accent: string;
  startFrame: number; // global video frame where this stage begins
  duration: number;
  enemyTotal: number;
  waves: WaveSpec[];
  sim: SimResult;
};

/* ------------------------------------------- Level 4: Canal District (Europe) */

const CANAL_WAVES: WaveSpec[] = [
  {
    frame: STAGE_INTRO_FRAMES,
    spawns: [
      {kind: 'buggy', side: 'left', lane: 2}, // crosses west bridge at y = 500
      {kind: 'buggy', side: 'right', lane: 2, delay: 8}, // crosses east bridge at y = 500
      {kind: 'buggy', side: 'top', lane: 1, delay: 16}, // drives straight down central island
    ],
  },
  {
    frame: STAGE_INTRO_FRAMES + 3 * BAR,
    spawns: [
      {kind: 'tank', side: 'left', lane: 0}, // north bridge y = 100
      {kind: 'tank', side: 'right', lane: 0, delay: 10}, // north bridge y = 100
      {kind: 'buggy', side: 'left', lane: 3, delay: 18}, // quay road up to middle bridge
    ],
  },
  {
    frame: STAGE_INTRO_FRAMES + 6 * BAR,
    spawns: [
      {kind: 'tank', side: 'top', lane: 1},
      {kind: 'buggy', side: 'left', lane: 4, delay: 6}, // south bridge y = 900
      {kind: 'buggy', side: 'right', lane: 4, delay: 12}, // south bridge y = 900
      {kind: 'tank', side: 'right', lane: 2, delay: 18}, // east bridge y = 500
    ],
  },
];

const CANAL_ITEMS: ItemSpec[] = [
  {frame: STAGE_INTRO_FRAMES + 2 * BAR, kind: 'rapid', loc: CANAL_NETWORK.locate({x: 300, y: 500}, CANAL_NETWORK.onMap)},
  {frame: STAGE_INTRO_FRAMES + 5 * BAR, kind: 'star', loc: CANAL_NETWORK.locate({x: 700, y: 500}, CANAL_NETWORK.onMap)},
];

const canalSim = simulateLevel({
  network: CANAL_NETWORK,
  waves: CANAL_WAVES,
  items: CANAL_ITEMS,
  startLoc: CANAL_NETWORK.locate({x: 500, y: 965}, (e) => CANAL_NETWORK.nodes[e.b].entry === 'bottom' && Math.abs(CANAL_NETWORK.nodes[e.b].x - 500) < 1),
  holdLoc: CANAL_NETWORK.locate({x: 500, y: 740}, CANAL_NETWORK.onMap),
  seed: 4104,
  introFrames: STAGE_INTRO_FRAMES,
  outroSeconds: 3.0,
  initialScore: 0,
});

/* ------------------------------------------- Level 5: Main Street USA */

const USA_WAVES: WaveSpec[] = [
  {
    frame: STAGE_INTRO_FRAMES,
    spawns: [
      {kind: 'buggy', side: 'left', lane: 1},
      {kind: 'buggy', side: 'right', lane: 1, delay: 8},
      {kind: 'tank', side: 'top', lane: 2, delay: 14}, // straight down Main Street
    ],
  },
  {
    frame: STAGE_INTRO_FRAMES + 3 * BAR,
    spawns: [
      {kind: 'tank', side: 'left', lane: 2},
      {kind: 'buggy', side: 'top', lane: 1, delay: 8},
      {kind: 'buggy', side: 'top', lane: 3, delay: 16},
      {kind: 'tank', side: 'right', lane: 2, delay: 22},
    ],
  },
  {
    frame: STAGE_INTRO_FRAMES + 6 * BAR,
    spawns: [
      {kind: 'tank', side: 'top', lane: 2},
      {kind: 'buggy', side: 'left', lane: 3, delay: 6},
      {kind: 'buggy', side: 'right', lane: 3, delay: 12},
      {kind: 'tank', side: 'top', lane: 4, delay: 18},
    ],
  },
];

const USA_ITEMS: ItemSpec[] = [
  {frame: STAGE_INTRO_FRAMES + 2 * BAR, kind: 'triple', loc: MAIN_STREET_NETWORK.locate({x: 432, y: 432}, MAIN_STREET_NETWORK.onMap)},
  {frame: STAGE_INTRO_FRAMES + 5 * BAR, kind: 'star', loc: MAIN_STREET_NETWORK.locate({x: 568, y: 568}, MAIN_STREET_NETWORK.onMap)},
];

const canalFinalScore = canalSim.ticks[canalSim.ticks.length - 1].score;

const usaSim = simulateLevel({
  network: MAIN_STREET_NETWORK,
  waves: USA_WAVES,
  items: USA_ITEMS,
  startLoc: MAIN_STREET_NETWORK.locate({x: 500, y: 965}, (e) => MAIN_STREET_NETWORK.nodes[e.b].entry === 'bottom' && Math.abs(MAIN_STREET_NETWORK.nodes[e.b].x - 500) < 1),
  holdLoc: MAIN_STREET_NETWORK.locate({x: 500, y: 740}, MAIN_STREET_NETWORK.onMap),
  seed: 5105,
  introFrames: STAGE_INTRO_FRAMES,
  outroSeconds: 4.4,
  initialScore: canalFinalScore,
});

/* ------------------------------------------- Combined Tour Timeline */

export const CANAL_STAGE: StageData = {
  id: 'canal',
  level: 4,
  name: 'CANAL DISTRICT',
  subtitle: 'EUROPEAN CANAL CITY',
  accent: '#4cc7d6',
  startFrame: 0,
  duration: canalSim.ticks.length,
  enemyTotal: CANAL_WAVES.reduce((n, w) => n + w.spawns.length, 0),
  waves: CANAL_WAVES,
  sim: canalSim,
};

export const USA_STAGE: StageData = {
  id: 'main-street',
  level: 5,
  name: 'MAIN STREET USA',
  subtitle: 'SMALL-TOWN AMERICANA',
  accent: '#ff6b57',
  startFrame: CANAL_STAGE.duration,
  duration: usaSim.ticks.length,
  enemyTotal: USA_WAVES.reduce((n, w) => n + w.spawns.length, 0),
  waves: USA_WAVES,
  sim: usaSim,
};

export const STAGES: readonly StageData[] = [CANAL_STAGE, USA_STAGE];
export const TOUR_DURATION_FRAMES = CANAL_STAGE.duration + USA_STAGE.duration;

/** Maps a global video frame to the active stage and its local frame. */
export function stageAt(globalFrame: number): {stage: StageData; localFrame: number} {
  if (globalFrame < USA_STAGE.startFrame) {
    return {stage: CANAL_STAGE, localFrame: Math.max(0, globalFrame)};
  }
  return {stage: USA_STAGE, localFrame: Math.min(USA_STAGE.duration - 1, globalFrame - USA_STAGE.startFrame)};
}
