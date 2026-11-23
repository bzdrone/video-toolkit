// The explainer soundtrack, from the same script as the picture: a gentle
// plucked tune over a soft pad while he explains. It doubles its pace at the
// `hurry` beat, goes out of tune at `lost`, drops in pitch and stops dead at
// `stop`, and closes with one warm chord at `close`. Chalk ticks for each
// board line, a little "boing" for each question mark. No voice: the host
// speaks in speech bubbles.

import {SAMPLE_RATE, env, master, mixInto, reverb, samples, sine, svf, whiteNoise, type Buf} from '../audio/dsp';
import {midiHz, pad} from '../audio/instruments';
import {moodSpan, type ExplainerScript} from './script';

/** A soft plucked note; `wobble` detunes it with a seasick vibrato, `drop` bends it down (in octaves). */
function pluck(mix: Buf, t0: number, midi: number, gain: number, wobble = 0, drop = 0): void {
  const hz = midiHz(midi);
  const freq = (t: number) => hz * (1 + wobble * 0.035 * Math.sin(t * 2 * Math.PI * 5.5)) * 2 ** (-drop * Math.min(1, t / 0.5));
  const tone = sine(0.9, freq, (t) => env(t, 0.004, 0.32));
  const overtone = sine(0.9, (t) => freq(t) * 2, (t) => env(t, 0.002, 0.12));
  for (let i = 0; i < tone.length; i++) tone[i] += overtone[i] * 0.3;
  mixInto(mix, tone, t0, gain);
}

/** A chalk tick: a short scratchy burst for each line written on the board. */
function chalk(mix: Buf, t0: number, seed: number): void {
  const n = samples(0.35);
  const noise = svf(whiteNoise(n, seed), 2600, 1.2, 'band');
  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    noise[i] *= env(t, 0.005, 0.12) * (0.6 + 0.4 * Math.sin(t * 2 * Math.PI * 38));
  }
  mixInto(mix, noise, t0, 0.35);
}

/** A little rising "boing" for each question mark. */
function boing(mix: Buf, t0: number, base: number): void {
  mixInto(mix, sine(0.4, (t) => base * (1 + 1.2 * Math.min(1, t / 0.12)), (t) => env(t, 0.005, 0.18)), t0, 0.22);
}

// C major, gently: chords and a tune of scale steps.
const CHORDS = [
  [48, 55, 64],
  [45, 52, 60],
  [41, 48, 57],
  [43, 50, 59],
];
const TUNE = [72, 76, 79, 76, 74, 77, 81, 77, 72, 76, 79, 84, 83, 79, 74, 71];

export function explainerSoundtrack(script: ExplainerScript): () => Float32Array {
  return () => {
    const sec = (frame: number) => frame / script.fps;
    const mix = new Float32Array(samples(script.durationFrames / script.fps + 1));
    const stop = sec(moodSpan(script, 'stop').start); // "Well."
    const hurry = sec(moodSpan(script, 'hurry').start); // the board runs away from him
    const lost = sec(moodSpan(script, 'lost').start); // confused
    const close = sec(moodSpan(script, 'close').start); // the last line

    // Pad: one chord a bar (2.5 s) until the stop; once he's lost, a clashing one.
    for (let bar = 0; bar * 2.5 < stop; bar++) {
      const t0 = bar * 2.5;
      const notes = t0 >= lost ? [48, 49, 55] : CHORDS[bar % CHORDS.length];
      pad(mix, t0, Math.min(2.5, stop - t0 - 0.1), notes, 0.18);
    }

    // Plucks: eighth notes at 96 BPM, sixteenths once he hurries, wobbling once he's lost.
    const eighth = 60 / 96 / 2;
    let i = 0;
    for (let t = 0.3; t < stop - 0.05; i++) {
      const lostNow = t >= lost;
      const midi = TUNE[i % TUNE.length] + (lostNow && i % 3 === 0 ? 1 : 0);
      const last = t + (lostNow ? eighth * 1.3 : t >= hurry ? eighth / 2 : eighth) >= stop - 0.05;
      pluck(mix, t, midi, lostNow ? 0.16 : 0.2, lostNow ? 1 : 0, last ? 1.5 : 0);
      t += lostNow ? eighth * 1.3 : t >= hurry ? eighth / 2 : eighth;
    }

    // Chalk on the board, boings for the question marks.
    script.board.forEach((line, k) => chalk(mix, sec(line.at), 101 + k));
    script.questions.forEach((at, k) => boing(mix, sec(at), [330, 392, 494][k]));

    // Silence for "Well."; then one warm closing chord under the last line.
    pad(mix, close + 0.2, 3.2, [48, 55, 64, 74], 0.3);
    pluck(mix, close + 0.25, 84, 0.2);

    // A touch of room, kept out of the silent beat.
    const wet = reverb(mix, 0.8, 0.3);
    const silentFrom = samples(stop + 0.05);
    const silentTo = samples(close + 0.15);
    for (let n = 0; n < mix.length; n++) {
      const quiet = n >= silentFrom && n < silentTo;
      mix[n] = quiet ? 0 : mix[n] + wet[n] * 0.18;
    }
    return master(mix, -18);
  };
}
