import {defineSoundPack} from '../../lib/sound-pack';
import {
  armourHit,
  bigBoom,
  boom,
  enemyShot,
  engineLoop,
  itemGet,
  itemSpawn,
  playerShot,
  shieldHit,
  warning,
} from '../../lib/town-sweep/audio';

export default defineSoundPack({
  title: 'Town sweep sound effects',
  clips: {
    'player-shot': {
      render: playerShot,
      gain: 0.3,
      description: 'Player cannon firing: bright zap over a short thump.',
    },
    'enemy-shot': {
      render: enemyShot,
      gain: 0.4,
      description: 'Enemy shell firing: lower, rounder pop.',
    },
    'armour-hit': {
      render: armourHit,
      gain: 0.25,
      description: 'Round hitting enemy armour: metallic ping.',
    },
    'shield-hit': {
      render: shieldHit,
      gain: 0.45,
      description: 'Player taking a hit: falling electric zap.',
    },
    'item-get': {
      render: itemGet,
      gain: 0.55,
      description: 'Collecting an item or powerup: quick rising arpeggio.',
    },
    'item-spawn': {
      render: itemSpawn,
      gain: 0.3,
      description: 'Item appearing: shimmering upward glide.',
    },
    warning: {
      render: warning,
      gain: 0.35,
      description: 'Incoming wave warning: two short two-tone beeps.',
    },
    boom: {
      render: boom,
      gain: 0.7,
      description: 'Light vehicle explosion (buggy).',
    },
    'big-boom': {
      render: bigBoom,
      gain: 0.85,
      description: 'Heavy vehicle explosion with debris (tank).',
    },
    'engine-loop': {
      render: engineLoop,
      gain: 0.22,
      loop: true,
      description: 'One-second seamless tank engine rumble loop.',
    },
  },
  summary:
    "Synthesized arcade sound effects exported directly from Town sweep's audio module: nine one-shot combat/pickup/wave cues plus one seamless tank engine loop.",
});
