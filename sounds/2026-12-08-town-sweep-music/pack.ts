import {defineSoundPack} from '../../lib/sound-pack';
import {musicLoop, winFanfare} from '../../lib/town-sweep/audio';

export default defineSoundPack({
  title: 'Town sweep music',
  clips: {
    'town-sweep-loop': {
      render: musicLoop,
      gain: 0.35,
      loop: true,
      description: 'Seamless 16-bar 150 BPM Town Sweep level loop (8 bars main + 8 bars high-energy).',
    },
    'town-sweep-win': {
      render: winFanfare,
      gain: 0.55,
      description: 'G-major victory fanfare with sparkle tail for clearing the level.',
    },
  },
  summary:
    "Town sweep's 150 BPM synth music loop and G-major victory fanfare exported directly from the previs audio module.",
});
