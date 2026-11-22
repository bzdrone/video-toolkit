// Renders the battle video without a framework:
//   React (renderToStaticMarkup) -> SVG per frame -> resvg -> raw RGBA -> ffmpeg.
// Frames render in parallel on worker threads; with motion blur, each frame is
// the average of several sub-frames.
//
// Usage:
//   npm run render                  both formats
//   npm run render -- wide          one format (wide | vertical)
//   npm run render -- --scale 0.5   quick half-resolution draft
//   npm run render -- --blur 1      turn motion blur off (default: 4 sub-frames)
//   npm run frame -- 360,420        PNGs of frames 360 and 420 (add a format to choose)
//   npm run audio                   only the soundtrack WAV

import {spawn} from 'node:child_process';
import {mkdirSync, writeFileSync} from 'node:fs';
import {availableParallelism} from 'node:os';
import {Worker} from 'node:worker_threads';
import {DURATION_FRAMES, FPS} from '../src/battle/timeline';
import {writeSoundtrack} from './audio';
import type {FrameJob, FrameResult} from './frame-worker';
import {rasterize} from './rasterize';

const FORMATS = {
  wide: {width: 1920, height: 1080, file: 'battle-victory-16x9'},
  vertical: {width: 1080, height: 1920, file: 'battle-victory-9x16'},
};
type FormatName = keyof typeof FORMATS;

const SOUNDTRACK = 'out/battle-soundtrack.wav';
const FFMPEG = process.env.FFMPEG ?? 'ffmpeg';
/** Fraction of a frame the virtual shutter stays open for motion blur. */
const SHUTTER = 0.5;

/** Renders every frame on a pool of worker threads and yields them in order. */
async function* renderFrames(width: number, height: number, samples: number): AsyncGenerator<Uint8Array> {
  const count = Math.max(1, Math.min(16, availableParallelism() - 2));
  const ahead = count * 3; // finished frames allowed to wait for the encoder
  const workers = Array.from({length: count}, () => new Worker(new URL('./frame-worker.tsx', import.meta.url)));
  const ready = new Map<number, Uint8Array>();
  const idle: Worker[] = [];
  let next = 0;
  let wake: (() => void) | null = null;
  let failure: unknown = null;

  const dispatch = (w: Worker) => {
    if (next >= DURATION_FRAMES) return;
    const job: FrameJob = {frame: next++, width, height, samples, shutter: SHUTTER};
    w.postMessage(job);
  };
  for (const w of workers) {
    w.on('message', (r: FrameResult) => {
      ready.set(r.frame, new Uint8Array(r.pixels));
      if (ready.size < ahead) dispatch(w);
      else idle.push(w);
      wake?.();
    });
    w.on('error', (err) => {
      failure = err;
      wake?.();
    });
    dispatch(w);
  }

  try {
    for (let frame = 0; frame < DURATION_FRAMES; frame++) {
      while (!ready.has(frame)) {
        if (failure) throw failure;
        await new Promise<void>((r) => (wake = r));
      }
      const pixels = ready.get(frame)!;
      ready.delete(frame);
      while (idle.length && ready.size < ahead) dispatch(idle.shift()!);
      yield pixels;
    }
  } finally {
    await Promise.all(workers.map((w) => w.terminate()));
  }
}

async function renderVideo(name: FormatName, scale: number, samples: number): Promise<void> {
  const f = FORMATS[name];
  // Keep dimensions even for H.264.
  const width = Math.round((f.width * scale) / 2) * 2;
  const height = Math.round((f.height * scale) / 2) * 2;
  const out = `renders/${f.file}${scale === 1 ? '' : '-draft'}.mp4`;
  mkdirSync('renders', {recursive: true});

  const ffmpeg = spawn(
    FFMPEG,
    [
      '-y',
      '-loglevel', 'error',
      '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${width}x${height}`, '-r', String(FPS), '-i', '-',
      '-i', SOUNDTRACK,
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p',
      '-c:a', 'aac', '-b:a', '192k',
      '-shortest', '-movflags', '+faststart',
      out,
    ],
    {stdio: ['pipe', 'inherit', 'inherit']},
  );
  const done = new Promise<void>((resolve, reject) => {
    ffmpeg.on('error', reject);
    ffmpeg.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited with ${code}`))));
  });

  const started = Date.now();
  let frame = 0;
  for await (const pixels of renderFrames(width, height, samples)) {
    if (!ffmpeg.stdin.write(pixels)) await new Promise((r) => ffmpeg.stdin.once('drain', r));
    frame++;
    if (frame % 30 === 0) {
      const secs = (Date.now() - started) / 1000;
      process.stdout.write(`\r${name}: frame ${frame}/${DURATION_FRAMES}  (${((secs / frame) * 1000).toFixed(0)} ms/frame)`);
    }
  }
  ffmpeg.stdin.end();
  await done;
  console.log(`\n${name}: wrote ${out} in ${((Date.now() - started) / 1000).toFixed(1)}s`);
}

async function main() {
  const args = process.argv.slice(2);
  const flag = (n: string) => {
    const i = args.indexOf(n);
    return i >= 0 ? args[i + 1] : undefined;
  };
  const names = args.filter((a): a is FormatName => a in FORMATS);
  const scale = Number(flag('--scale') ?? 1);
  const samples = Math.max(1, Math.round(Number(flag('--blur') ?? 4)));

  if (args.includes('--frame')) {
    const frames = (flag('--frame') ?? '0').split(',').map(Number);
    mkdirSync('renders/frames', {recursive: true});
    for (const name of names.length ? names : (['wide'] as FormatName[])) {
      const f = FORMATS[name];
      for (const frame of frames) {
        const png = `renders/frames/${f.file}-${String(frame).padStart(3, '0')}.png`;
        writeFileSync(png, rasterize(frame, Math.round(f.width * scale), Math.round(f.height * scale)).asPng());
        console.log(`wrote ${png}`);
      }
    }
    return;
  }

  writeSoundtrack(SOUNDTRACK);
  console.log(`wrote ${SOUNDTRACK}`);
  if (args.includes('--audio-only')) return;

  for (const name of names.length ? names : (Object.keys(FORMATS) as FormatName[])) {
    await renderVideo(name, scale, samples);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
