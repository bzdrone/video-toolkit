import {normalize, samples, type Buf} from '../../lib/audio/dsp';
import {bass, brass, kick, tom} from '../../lib/audio/instruments';
import {defineSoundPack, type SoundClip} from '../../lib/sound-pack';
import {ending, flightMelody, score, scoreBar, title, type Section} from '../../lib/wheels-up/audio';
import {BAR, DURATION_FRAMES, FPS} from '../../lib/wheels-up/timeline';

const bar = BAR / FPS;

function loop(section: Section, description: string): SoundClip {
  return {
    loop: true, gain: section === 'flight' ? 0.4 : 0.55, description,
    render: () => {
      // Two passes through the four-chord pattern. Leave one bar for releases,
      // then fold them into the downbeat without changing the tempo.
      const n = samples(8 * bar);
      const mix = new Float32Array(n + samples(bar));
      for (let i = 0; i < 8; i++) scoreBar(mix, i * bar, section, i, section !== 'flight' && i === 7);
      if (section === 'flight') flightMelody(mix, 0);
      for (let i = n; i < mix.length; i++) mix[i - n] += mix[i];
      return normalize(mix.subarray(0, n));
    },
  };
}

function cue(seconds: number, play: (mix: Buf) => void, description: string): SoundClip {
  return {
    gain: 0.55, description,
    render: () => {
      const mix = new Float32Array(samples(seconds));
      play(mix);
      const fade = samples(0.12);
      for (let i = 0; i < fade; i++) mix[mix.length - 1 - i] *= i / fade;
      return normalize(mix);
    },
  };
}

// Turn the gate's E-minor brass hit downward onto the chase bass for a retry.
function caught(mix: Buf): void {
  brass(mix, 0, 0.3, [52, 59, 64, 67], 0.6);
  kick(mix, 0, 0.9);
  tom(mix, 0.25, 110, 0.5);
  tom(mix, 0.5, 82, 0.5);
  brass(mix, 0.5, 0.8, [40, 47, 52], 0.45);
  bass(mix, 0.5, 0.9, 40, 0.5);
}

export default defineSoundPack({
  title: 'Wheels Up music',
  summary: 'A brass call, three eight-bar loops at 120 BPM and two endings adapted from the Wheels Up score.',
  clips: {
    title: cue(4.8, title, 'Opening brass call, snare roll and riser.'),
    chase: loop('chase', 'Driving bass and brass on the city streets.'),
    base: loop('base', 'Sixteenth-note hats and tense pads from the gate to takeoff.'),
    flight: loop('flight', 'Half-time G-major lift with four bars of melody and four of breathing room.'),
    escaped: cue(8.4, mix => ending(mix, 0), 'C to D to G with the full end-card release.'),
    caught: cue(1.8, caught, 'Descending brass and toms for a retry.'),
    score: cue(DURATION_FRAMES / FPS + 0.5, score, 'Complete video score with the last chord allowed to decay.'),
  },
});
