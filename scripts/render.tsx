// Renders the battle video without a framework:
//   React (renderToStaticMarkup) -> SVG per frame -> resvg -> raw RGBA -> ffmpeg.
//
// Usage:
//   npm run render                  both formats
//   npm run render -- wide          one format (wide | vertical)
//   npm run render -- --scale 0.5   quick half-resolution draft
//   npm run frame -- 360            one PNG of frame 360 (add a format to choose)
//   npm run audio                   only the soundtrack WAV

import {spawn} from 'node:child_process';
import {mkdirSync, writeFileSync} from 'node:fs';
import {DURATION_FRAMES, FPS} from '../src/battle/timeline';
import {writeSoundtrack} from './audio';
import {rasterize} from './rasterize';

const FORMATS = {
  wide: {width: 1920, height: 1080, file: 'battle-victory-16x9'},
  vertical: {width: 1080, height: 1920, file: 'battle-victory-9x16'},
};
type FormatName = keyof typeof FORMATS;

const SOUNDTRACK = 'out/battle-soundtrack.wav';
const FFMPEG = process.env.FFMPEG ?? 'ffmpeg';

async function renderVideo(name: FormatName, scale: number): Promise<void> {
  const f = FORMATS[name];
  // Keep dimensions even for H.264.
  const width = Math.round((f.width * scale) / 2) * 2;
  const height = Math.round((f.height * scale) / 2) * 2;
  const out = `renders/${f.file}${scale === 1 ? '' : `-draft`}.mp4`;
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
  for (let frame = 0; frame < DURATION_FRAMES; frame++) {
    const image = rasterize(frame, width, height);
    if (!ffmpeg.stdin.write(image.pixels)) await new Promise((r) => ffmpeg.stdin.once('drain', r));
    if (frame % 30 === 29) {
      const secs = (Date.now() - started) / 1000;
      process.stdout.write(`\r${name}: frame ${frame + 1}/${DURATION_FRAMES}  (${(secs / (frame + 1) * 1000).toFixed(0)} ms/frame)`);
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

  if (args.includes('--frame')) {
    const frame = Number(flag('--frame'));
    for (const name of names.length ? names : (['wide'] as FormatName[])) {
      const f = FORMATS[name];
      const png = `renders/frames/${f.file}-${String(frame).padStart(3, '0')}.png`;
      mkdirSync('renders/frames', {recursive: true});
      writeFileSync(png, rasterize(frame, Math.round(f.width * scale), Math.round(f.height * scale)).asPng());
      console.log(`wrote ${png}`);
    }
    return;
  }

  writeSoundtrack(SOUNDTRACK);
  console.log(`wrote ${SOUNDTRACK}`);
  if (args.includes('--audio-only')) return;

  for (const name of names.length ? names : (Object.keys(FORMATS) as FormatName[])) {
    await renderVideo(name, scale);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
