// The soundtrack: a 120 BPM rally score in A minor (a driving groove for the
// stages, a laid-back one in the service park, a lift to C major on the
// spiked run), mixed with effects driven by the same script as the picture:
// the engine (pitch from speed and gear, screaming as the wheels spin in the
// snow), each surface's tyre noise, snow thumps, the last five seconds' beeps,
// the TIME UP buzzer, the arcade's continue countdown, shop bleeps and the
// register, the studs clicking in, the bank counting, finish cheers, the
// wipes and the in-game explosion.

import {interpolate} from '../../lib/anim';
import {SAMPLE_RATE, TAU, crackle, env, master, mixInto, pulse, samples, saw, shape, sine, svf, whiteNoise, type Buf} from '../../lib/audio/dsp';
import {bass, brass, crash, hat, kick, pad, riser, snare, tom} from '../../lib/audio/instruments';
import {explosion} from '../../lib/audio/sfx';
import {BANK_TICKS, BAR, BEAT, BLASTS, CLIPS, DURATION_FRAMES, FPS, SHOPS, T, WIPE, clock, pose, type Clip} from './timeline';

const SR = SAMPLE_RATE;
const sec = (f: number) => f / FPS;
const B = BEAT / FPS; // 0.5 s
const BAR_S = BAR / FPS; // 2 s
const LEN = sec(DURATION_FRAMES);

/** A per-frame value as a curve in seconds from `t0`, linearly interpolated between frames. */
const curve = (t0: number, fn: (f: number) => number) => {
  const cache = new Map<number, number>();
  const at = (f: number) => {
    let v = cache.get(f);
    if (v === undefined) {
      v = fn(f);
      cache.set(f, v);
    }
    return v;
  };
  return (t: number) => {
    const f = (t + t0) * FPS;
    const i = Math.floor(f);
    const s = f - i;
    return at(i) * (1 - s) + at(i + 1) * s;
  };
};

/** How much of a clip is on screen: fading across the wipes either side. */
const shown = (c: Clip, f: number) => Math.min(interpolate(f, [c.from, c.from + WIPE * 2], [0, 1]), interpolate(f, [c.to - WIPE * 2, c.to], [1, 0]));

/* ------------------------------------------------------------------ Score */

const A = 45; // A2
// Stages: Am F C G. Ice: Am F Dm E. Service park: Fmaj7 G Em Am. Spiked run: Am F C G, then C F G G at the lake. End: C G Am F, C.
const DRIVE = [A, A - 4, A + 3, A - 2];
const TENSE = [A, A - 4, A - 7, A - 5];
const SHOP = [A - 4, A - 2, A - 5, A];
const LAKE = [A + 3, A - 4, A - 2, A - 2];
const triad = (root: number, minor: boolean) => [root + 24, root + 24 + (minor ? 3 : 4), root + 31];
const isMinor = (root: number) => root === A || root === A - 7;

type Section = {from: number; to: number; mode: 'drive' | 'tense' | 'shop' | 'lake' | 'none'};
const SECTIONS: Section[] = [
  {from: T.titleEnd, to: T.ice1, mode: 'drive'},
  {from: T.ice1, to: T.timeUp, mode: 'tense'},
  {from: T.shop2, to: T.ice2, mode: 'shop'},
  {from: T.ice2, to: 1140, mode: 'drive'},
  {from: 1140, to: T.endWipe, mode: 'lake'},
];

function score(mix: Buf): void {
  // Title: a brass call over a pad, a snare roll and riser into stage 1.
  pad(mix, 0, BAR_S * 2, [45, 52, 57], 0.4);
  brass(mix, 0.05, B * 1.5, [57, 64, 69], 0.5);
  brass(mix, B * 2, B * 0.5, [60, 67, 72], 0.42);
  brass(mix, B * 2.5, B * 0.5, [59, 67, 71], 0.42);
  brass(mix, B * 3, B * 4.5, [57, 64, 69, 76], 0.5);
  for (let i = 0; i < 8; i++) snare(mix, BAR_S + B * 2 + i * (B / 4), 0.1 + i * 0.05);
  riser(mix, BAR_S, BAR_S, 0.3);

  for (const s of SECTIONS) {
    for (let f = s.from; f < s.to; f += BAR) {
      const t0 = sec(f);
      const b = Math.round((f - s.from) / BAR);
      const prog = s.mode === 'tense' ? TENSE : s.mode === 'shop' ? SHOP : s.mode === 'lake' ? LAKE : DRIVE;
      const root = prog[b % 4];
      const minor = s.mode === 'lake' ? false : isMinor(root) || (s.mode === 'shop' && root === A - 5);
      const barLen = Math.min(BAR_S, sec(s.to - f));
      if (s.mode === 'shop') {
        // Half time and easy: a kick, a rim on three, swung hats, long bass, a soft pad.
        kick(mix, t0, 0.9);
        kick(mix, t0 + B * 2.5, 0.5);
        snare(mix, t0 + B * 2, 0.55);
        for (let i = 0; i < 4; i++) hat(mix, t0 + i * B + B * 0.66, 0.35);
        bass(mix, t0, B * 1.8, root, 0.6);
        bass(mix, t0 + B * 2, B * 1.6, root + 7, 0.45);
        pad(mix, t0, barLen, [...triad(root, minor), root + 35], 0.75);
        continue;
      }
      const tense = s.mode === 'tense';
      // In the failed run the band drops out once the car is stuck.
      const stuck = tense && f >= T.plow - 12;
      if (!stuck) {
        kick(mix, t0, 0.9);
        kick(mix, t0 + B * 1.5, 0.55);
        kick(mix, t0 + B * 2, 0.8);
        snare(mix, t0 + B, 0.65);
        snare(mix, t0 + B * 3, 0.65);
        const sub = tense ? 4 : 2;
        for (let i = 0; i < 4 * sub; i++) if (sec(f) + (i * B) / sub < sec(s.to)) hat(mix, t0 + (i * B) / sub, i % sub === 0 ? 0.38 : 0.2);
        const riff = [0, 0, 7, 0, 10, 0, 7, 12];
        riff.forEach((n, i) => {
          const at = t0 + (i * B) / 2;
          if (at < sec(s.to)) bass(mix, at, B * 0.42, root + n, i % 2 === 0 ? 0.55 : 0.4);
        });
        if (s.mode === 'lake') {
          pad(mix, t0, barLen, triad(root, false), 0.5);
        } else if (b % 2 === 0) {
          brass(mix, t0, B * 0.35, triad(root, minor), 0.28);
          brass(mix, t0 + B * 1.5, B * 0.3, triad(root, minor), 0.22);
        }
        if (tense) pad(mix, t0, barLen, triad(root, minor), 0.3);
      } else {
        // Stuck: a held, uneasy chord under the ticking clock.
        pad(mix, t0, barLen, [A + 12, A + 15, A + 18], 0.35);
      }
    }
  }
  // Lake melody on the spiked run: rising, open.
  const lake0 = sec(1140);
  const melody: [number, number, number][] = [
    [0, 1.5, 72], [1.5, 0.5, 74], [2, 2, 76],
    [4, 1.5, 77], [5.5, 0.5, 76], [6, 2, 74],
    [8, 1.5, 76], [9.5, 0.5, 79], [10, 6, 81],
  ];
  for (const [at, len, m] of melody) if (lake0 + at * B < sec(T.endWipe)) brass(mix, lake0 + at * B, len * B * 0.95, [m, m - 12], 0.36);

  // Hits on the big moments.
  for (const c of CLIPS.filter((c) => c.finished)) {
    crash(mix, sec(c.end), 0.6);
    brass(mix, sec(c.end), B * 0.4, [69, 72, 76], 0.5);
    brass(mix, sec(c.end) + B * 0.5, B * 1.5, [72, 76, 79, 84], 0.55);
  }
  crash(mix, sec(T.ice2), 0.7);
  riser(mix, sec(T.ice2 - BAR), BAR_S, 0.3);
  crash(mix, sec(BLASTS[0].f), 0.8);
  // TIME UP: a falling brass sting.
  brass(mix, sec(T.timeUp), B * 0.5, [64, 67, 71], 0.55);
  brass(mix, sec(T.timeUp) + B * 0.5, B * 0.5, [63, 66, 70], 0.5);
  brass(mix, sec(T.timeUp) + B, B * 2.5, [62, 65, 69], 0.5);
  tom(mix, sec(T.timeUp), 70, 0.6);
  // Fills into the cuts.
  for (const f of [T.shop1, T.ice1, T.ice2]) {
    const t = sec(f) - B * 2;
    for (let i = 0; i < 8; i++) snare(mix, t + i * (B / 4), 0.12 + i * 0.05);
    tom(mix, t + B, 110, 0.45);
    tom(mix, t + B * 1.5, 82, 0.45);
  }

  // End card: C G Am F, then C, ringing out.
  const end0 = sec(T.endWipe);
  const endRoots = [48, 43, 45, 41];
  endRoots.forEach((r, i) => {
    const t = end0 + i * B * 2.5;
    pad(mix, t, B * 2.5, triad(r - 12, r === 45), 0.8);
    bass(mix, t, B * 2.3, r - 12, 0.55);
    kick(mix, t, 0.8);
    snare(mix, t + B * 1.5, 0.4);
    for (let k = 0; k < 5; k++) hat(mix, t + k * B * 0.5, 0.25);
  });
  const last = end0 + B * 10;
  brass(mix, last, BAR_S * 1.8, [60, 64, 67, 72], 0.5);
  pad(mix, last, BAR_S * 1.8, [48, 55, 64, 67], 0.6);
  bass(mix, last, BAR_S * 1.6, 36, 0.5);
  kick(mix, last, 0.9);
  crash(mix, last, 0.7);
}

/* ------------------------------------------------------------- The car */

const GEARS = [0, 2.6, 4.6, 6.6, 8.8, 11.4, 99];

/** The engine through a clip: a growl whose pitch climbs through each gear; revving out in the snow when stuck. */
function engine(mix: Buf, c: Clip): void {
  const t0 = sec(c.from);
  const dur = sec(c.to - c.from);
  const rpm = curve(t0, (f) => {
    if (c.id === 'ice1' && f > T.plow + 2) {
      if (f >= T.timeUp) return interpolate(f, [T.timeUp, T.timeUp + 14], [0.8, 0.05]);
      return 0.78 + 0.18 * Math.sin(f * 0.9) * Math.sin(f * 0.37);
    }
    const v = c.speed(f);
    let g = 0;
    while (v > GEARS[g + 1]) g++;
    return Math.min(1, 0.15 + 0.85 * ((v - GEARS[g]) / (GEARS[g + 1] - GEARS[g])));
  });
  const freq = (t: number) => 46 + 60 * rpm(t);
  const a = saw(dur, freq);
  const b = pulse(dur, (t) => freq(t) * 0.5, 0.3);
  for (let i = 0; i < a.length; i++) a[i] = a[i] * 0.6 + b[i] * 0.6;
  const growl = svf(a, (t) => 600 + 1700 * rpm(t), 1.2, 'low');
  const amp = curve(t0, (f) => shown(c, f) * (c.id === 'ice1' && f >= T.timeUp + 14 ? 0 : 1));
  mixInto(mix, shape(growl, amp), t0, 0.3);
}

/** What the tyres make on each surface: tarmac hum, gravel crunch, the hiss of a slide on ice, the stud chatter of spikes. */
function tyres(mix: Buf, c: Clip): void {
  const t0 = sec(c.from);
  const dur = sec(c.to - c.from);
  const n = samples(dur);
  const speed = curve(t0, (f) => Math.min(1, c.speed(f) / 10));
  const slip = curve(t0, (f) => Math.min(1, pose(c, f).slip / 0.4));
  const vis = curve(t0, (f) => shown(c, f));
  let out: Buf;
  if (c.id === 's1') {
    const hum = svf(whiteNoise(n, 11), 300, 0.7, 'low');
    const squeal = svf(whiteNoise(n, 12), 2000, 6, 'band');
    out = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      out[i] = hum[i] * speed(t) * 0.8 + squeal[i] * Math.max(0, slip(t) - 0.2) * 1.5;
    }
  } else if (c.id === 's2') {
    const crunch = svf(crackle(n, 21, 0, dur, dur * 260, 0.004), 2400, 0.8, 'band');
    const rumble = svf(whiteNoise(n, 22), 500, 0.8, 'low');
    out = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      out[i] = crunch[i] * speed(t) * 2.2 + rumble[i] * speed(t) * 0.9;
    }
  } else {
    const hiss = svf(whiteNoise(n, 31), 3800, 0.8, 'band');
    const studs = svf(crackle(n, 32, 0, dur, dur * 420, 0.002), 5200, 1, 'high');
    const spin = svf(whiteNoise(n, 33), 1400, 1.5, 'band');
    const stuck = curve(t0, (f) => (c.id === 'ice1' && f > T.plow && f < T.timeUp ? 1 : 0));
    out = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      out[i] =
        hiss[i] * (speed(t) * 0.35 + slip(t) * (c.id === 'ice1' ? 1.4 : 0.6)) +
        (c.id === 'ice2' ? studs[i] * speed(t) * 1.6 : 0) +
        spin[i] * stuck(t) * 1.2;
    }
  }
  mixInto(mix, shape(out, vis), t0, 0.3);
}

/** The bank brush and the plough: muffled thumps and a spray of snow. */
function snowHits(mix: Buf): void {
  for (const [f, g] of [
    [T.bank1, 0.5],
    [T.plow, 1],
  ] as const) {
    const n = samples(1.2);
    const thump = sine(1.2, (t) => 55 + 70 * Math.exp(-t / 0.04), (t) => env(t, 0.002, 0.15));
    const spray = svf(whiteNoise(n, f), (t) => 900 + 2500 * Math.exp(-t / 0.2), 0.7, 'low');
    for (let i = 0; i < n; i++) thump[i] += spray[i] * env(i / SR, 0.005, 0.35) * 1.2;
    mixInto(mix, thump, sec(f), 0.7 * g);
  }
}

/** Beeps on each of the failed run's last five seconds, and the buzzer when time is up. */
function clockAlarms(mix: Buf): void {
  const c = CLIPS.find((x) => x.id === 'ice1')!;
  for (let k = 5; k >= 1; k--) {
    const f = c.end - k * FPS;
    if (clock(c, f) > 5.01) continue;
    mixInto(mix, sine(0.14, 1760, (t) => env(t, 0.002, 0.05)), sec(f), 0.25 + (5 - k) * 0.04);
  }
  const buzz = svf(pulse(1.1, 110, 0.4), 1800, 0.8, 'low');
  mixInto(mix, shape(buzz, (t) => (t < 1 ? 1 : 0) * Math.min(1, t / 0.01)), sec(T.timeUp), 0.35);
}

/** The arcade's continue: a beep per number, and a rising chime when start is pressed. */
function continueBeeps(mix: Buf): void {
  for (const f of [T.continueOn, T.continueOn + 18]) mixInto(mix, sine(0.18, 880, (t) => env(t, 0.002, 0.08)), sec(f), 0.3);
  [988, 1319, 1760].forEach((hz, i) => mixInto(mix, sine(0.3, hz, (t) => env(t, 0.002, 0.12)), sec(T.continuePress) + i * 0.06, 0.25));
}

/** Service park: cursor bleeps, the register when you buy, the wrench, and on the second visit each stud clicking in. */
function shop(mix: Buf): void {
  for (const s of SHOPS) {
    for (const c of s.cursor.slice(1)) mixInto(mix, sine(0.07, 1320, (t) => env(t, 0.001, 0.025)), sec(c.f), 0.3);
    // Register: a bell pair and a drawer thunk.
    const t = sec(s.buy);
    [2093, 2637].forEach((hz, i) => mixInto(mix, sine(1, hz, (x) => env(x, 0.002, 0.25)), t + i * 0.07, 0.2));
    mixInto(mix, sine(0.3, (x) => 120 + 80 * Math.exp(-x / 0.03), (x) => env(x, 0.002, 0.06)), t, 0.4);
    // The wheel gun: a buzzing rattle.
    const wrenchAt = s.closeUp === undefined ? sec(s.fit) - 0.3 : sec(s.fit) - 0.15;
    const w = svf(pulse(0.35, 42, 0.3), 2200, 2, 'band');
    mixInto(mix, shape(w, (x) => Math.min(1, x / 0.02) * Math.min(1, (0.35 - x) / 0.05)), wrenchAt, 0.3);
    mixInto(mix, sine(0.5, 880, (x) => env(x, 0.002, 0.15)), sec(s.fit), 0.18);
    if (s.closeUp !== undefined) {
      // Twenty studs, popping in across the close-up.
      for (let k = 0; k < 20; k++) {
        const f = interpolate(k + 0.5, [0, 20], [s.closeUp + 12, s.fit - 6]);
        const click = svf(whiteNoise(samples(0.05), 500 + k), 5000, 2, 'band');
        mixInto(mix, shape(click, (x) => env(x, 0.0005, 0.008)), sec(f), 0.5);
        mixInto(mix, sine(0.05, 3200 + (k % 3) * 300, (x) => env(x, 0.0005, 0.01)), sec(f), 0.12);
      }
    }
  }
}

/** The bank counting: a high blip for each second in, a lower one for each second spent. */
function bankTicks(mix: Buf): void {
  for (const b of BANK_TICKS) mixInto(mix, sine(0.06, b.dir > 0 ? 2350 : 1175, (t) => env(t, 0.001, 0.018)), sec(b.f), 0.14);
}

/** Crowd at each finish: a swell of noise and a few whistles. */
function cheers(mix: Buf): void {
  for (const c of CLIPS.filter((x) => x.finished)) {
    const n = samples(2.2);
    const crowd = svf(whiteNoise(n, c.end), 1300, 0.6, 'band');
    mixInto(mix, shape(crowd, (t) => Math.sin(Math.PI * Math.min(1, t / 2.2)) ** 1.5), sec(c.end) - 0.2, 0.25);
    for (let k = 0; k < 2; k++) mixInto(mix, sine(0.4, (t) => 2400 + k * 300 + 500 * Math.sin(TAU * 7 * t), (t) => env(t, 0.02, 0.15)), sec(c.end) + 0.15 + k * 0.35, 0.08);
  }
}

/** Whooshes on every wipe. */
function wipes(mix: Buf): void {
  for (const f of [T.titleEnd, T.shop1, T.stage2, T.ice1, T.shop2, T.ice2, T.endWipe]) {
    const n = samples(0.8);
    const w = svf(whiteNoise(n, f), (t) => 300 + 3000 * Math.sin(Math.PI * Math.min(1, t / 0.8)), 1.2, 'band');
    mixInto(mix, shape(w, (t) => Math.sin(Math.PI * Math.min(1, t / 0.8)) * 0.9), sec(f - WIPE), 0.4);
  }
  for (const [hz, g] of [[1046.5, 0.3], [1568, 0.22], [2093, 0.14]] as const) mixInto(mix, sine(2.5, hz, (t) => env(t, 0.002, 0.7)), sec(T.nextLights), g);
}

/* ------------------------------------------------------------------ Mix */

export function soundtrack(): Float32Array {
  const music = new Float32Array(samples(LEN + 0.5));
  score(music);
  const sfx = new Float32Array(music.length);
  for (const c of CLIPS) {
    engine(sfx, c);
    tyres(sfx, c);
  }
  snowHits(sfx);
  clockAlarms(sfx);
  continueBeeps(sfx);
  shop(sfx);
  bankTicks(sfx);
  cheers(sfx);
  wipes(sfx);
  for (const b of BLASTS) mixInto(sfx, explosion(4.5, 2.2, b.f), sec(b.f), 0.55);
  const mix = new Float32Array(music.length);
  for (let i = 0; i < mix.length; i++) mix[i] = music[i] * 0.55 + sfx[i];
  return master(mix.subarray(0, samples(LEN)), -16);
}
