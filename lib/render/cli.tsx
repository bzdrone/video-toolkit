// Renders a video from videos/ without a framework:
//   React (renderToStaticMarkup) -> SVG per frame -> resvg -> raw RGBA -> ffmpeg.
// Frames render in parallel on worker threads; with motion blur, each frame is
// the average of several sub-frames.
//
// The video is the first argument: a folder name in videos/ or its ending
// (`battle-victory` finds `2026-11-22-battle-victory`). Without one, the newest
// video is used. Name a piece in music/ explicitly to render its WAV or title card.
//
// Usage:
//   npm run render                               newest video, every format
//   npm run render -- battle-victory wide        one video, one format
//   npm run render -- --scale 0.5                quick half-resolution draft
//   npm run render -- --blur 1                   motion blur off (default: 4 sub-frames)
//   npm run frame -- battle-victory 360,420      PNGs of frames 360 and 420 (add a format to choose)
//   npm run audio -- battle-victory              only the soundtrack WAV
//   npm run videos                               list videos

import {spawn} from 'node:child_process';
import {mkdirSync, writeFileSync} from 'node:fs';
import {availableParallelism} from 'node:os';
import {Worker} from 'node:worker_threads';
import {writeWav} from '../audio/dsp';
import {MUSIC_DIR, VIDEOS_DIR, findVideo, listVideos, loadVideo, type Loaded} from '../videos';
import type {FrameJob, FrameResult, WorkerData} from './frame-worker';
import {rasterize} from './rasterize';

const FFMPEG = process.env.FFMPEG ?? 'ffmpeg';
/** Fraction of a frame the virtual shutter stays open for motion blur. */
const SHUTTER = 0.5;

/** Renders every frame on a pool of worker threads and yields them in order. */
async function* renderFrames(v: Loaded, width: number, height: number, samples: number): AsyncGenerator<Uint8Array> {
  const total = v.video.durationFrames;
  const count = Math.max(1, Math.min(16, availableParallelism() - 2));
  const ahead = count * 3; // finished frames allowed to wait for the encoder
  const workerData: WorkerData = {videoFile: v.file};
  const workers = Array.from({length: count}, () => new Worker(new URL('./frame-worker.tsx', import.meta.url), {workerData}));
  const ready = new Map<number, Uint8Array>();
  const idle: Worker[] = [];
  let next = 0;
  let wake: (() => void) | null = null;
  let failure: unknown = null;

  const dispatch = (w: Worker) => {
    if (next >= total) return;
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
    for (let frame = 0; frame < total; frame++) {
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

async function renderVideo(v: Loaded, format: string, scale: number, samples: number, audio: string | null): Promise<void> {
  const f = v.video.formats[format];
  // Keep dimensions even for H.264.
  const width = Math.round((f.width * scale) / 2) * 2;
  const height = Math.round((f.height * scale) / 2) * 2;
  const dir = `renders/${v.name}`;
  const out = `${dir}/${format}${scale === 1 ? '' : '-draft'}.mp4`;
  mkdirSync(dir, {recursive: true});

  const ffmpeg = spawn(
    FFMPEG,
    [
      '-y',
      '-loglevel', 'error',
      '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${width}x${height}`, '-r', String(v.video.fps), '-i', '-',
      ...(audio ? ['-i', audio] : []),
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p',
      ...(audio ? ['-c:a', 'aac', '-b:a', '192k', '-shortest'] : []),
      '-movflags', '+faststart',
      out,
    ],
    {stdio: ['pipe', 'inherit', 'inherit']},
  );
  const done = new Promise<void>((resolve, reject) => {
    ffmpeg.on('error', reject);
    ffmpeg.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited with ${code}`))));
  });

  const total = v.video.durationFrames;
  const started = Date.now();
  let frame = 0;
  for await (const pixels of renderFrames(v, width, height, samples)) {
    if (!ffmpeg.stdin.write(pixels)) await new Promise((r) => ffmpeg.stdin.once('drain', r));
    frame++;
    if (frame % 30 === 0) {
      const secs = (Date.now() - started) / 1000;
      process.stdout.write(`\r${format}: frame ${frame}/${total}  (${((secs / frame) * 1000).toFixed(0)} ms/frame)`);
    }
  }
  ffmpeg.stdin.end();
  await done;
  console.log(`\n${format}: wrote ${out} in ${((Date.now() - started) / 1000).toFixed(1)}s`);
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--list')) {
    for (const name of listVideos()) {
      const {video} = await loadVideo(name);
      console.log(`${name}  (${video.title})${video.doNotPublish ? `  [not published: ${video.doNotPublish}]` : ''}`);
    }
    return;
  }

  // Positional arguments: [video] [frames, with --frame] [formats...]
  const valued = new Set(['--scale', '--blur']);
  const positional = args.filter((a, i) => !a.startsWith('--') && !valued.has(args[i - 1] ?? ''));
  const flag = (n: string) => {
    const i = args.indexOf(n);
    return i >= 0 ? args[i + 1] : undefined;
  };
  const isFrameList = (a: string) => /^[\d.,]+$/.test(a);
  const words = positional.filter((a) => !isFrameList(a));
  const matches = (dir: string) => words.length > 0 && listVideos(dir).some((n) => n === words[0] || n.endsWith(`-${words[0]}`));
  const matchesVideo = matches(VIDEOS_DIR);
  const matchesMusic = matches(MUSIC_DIR);
  if (matchesVideo && matchesMusic) throw new Error(`"${words[0]}" matches both a video and a music piece; use the full folder name.`);
  // A named music piece uses the same renderer; the default stays video-only.
  const dir = matchesMusic ? MUSIC_DIR : VIDEOS_DIR;
  const videoArg = matchesVideo || matchesMusic ? words[0] : undefined;
  const v = await loadVideo(findVideo(videoArg, dir), dir);
  const formats = words.slice(videoArg ? 1 : 0);
  const unknown = formats.filter((a) => !(a in v.video.formats));
  if (unknown.length) {
    throw new Error(`Unknown video or format: ${unknown.join(', ')}. Formats of ${v.name}: ${Object.keys(v.video.formats).join(', ')}`);
  }
  const scale = Number(flag('--scale') ?? 1);
  const samples = Math.max(1, Math.round(Number(flag('--blur') ?? 4)));
  console.log(`${matchesMusic ? 'music' : 'video'}: ${v.name}`);

  if (args.includes('--frame')) {
    const frames = (positional.find(isFrameList) ?? '0').split(',').map(Number);
    mkdirSync(`renders/${v.name}/frames`, {recursive: true});
    for (const format of formats.length ? formats : [Object.keys(v.video.formats)[0]]) {
      const f = v.video.formats[format];
      for (const frame of frames) {
        const png = `renders/${v.name}/frames/${format}-${String(frame).padStart(3, '0')}.png`;
        writeFileSync(png, rasterize(v.video, frame, Math.round(f.width * scale), Math.round(f.height * scale)).asPng());
        console.log(`wrote ${png}`);
      }
    }
    return;
  }

  let audio: string | null = null;
  if (v.video.soundtrack) {
    audio = `out/${v.name}/soundtrack.wav`;
    writeWav(audio, v.video.soundtrack());
    console.log(`wrote ${audio}`);
  }
  if (args.includes('--audio-only')) return;

  for (const format of formats.length ? formats : Object.keys(v.video.formats)) {
    await renderVideo(v, format, scale, samples, audio);
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
