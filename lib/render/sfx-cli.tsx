// Renders synthesized sound packs from sounds/ to 44.1 kHz 16-bit mono PCM
// WAV files.
//
// The pack name is the first argument: a folder name in sounds/ or its ending
// (`town-sweep-sfx` finds `2026-12-08-town-sweep-sfx`). Without one, the
// newest pack is used. Further arguments filter by clip name; without them,
// every clip renders plus a concatenated `preview.wav`.
//
// Usage:
//   npm run sfx                                   newest pack, every clip + preview
//   npm run sfx -- town-sweep-sfx boom big-boom   specific clips
//   npm run sfx -- --no-preview                   skip preview.wav
//   npm run sfx -- --out renders/compare          write somewhere else
//   npm run sfx:list                              list sound packs

import {existsSync, mkdirSync, readdirSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {SAMPLE_RATE, mixInto, peak, samples, writeWav, type Buf} from '../audio/dsp';
import type {SoundPack} from '../sound-pack';

const SOUNDS_DIR = resolve('sounds');
const PREVIEW_GAP_SEC = 0.35;

const listPacks = () =>
  existsSync(SOUNDS_DIR)
    ? readdirSync(SOUNDS_DIR, {withFileTypes: true})
        .filter((d) => d.isDirectory() && existsSync(join(SOUNDS_DIR, d.name, 'pack.ts')))
        .map((d) => d.name)
        .sort()
    : [];

const loadPack = async (name: string): Promise<SoundPack> =>
  (await import(pathToFileURL(join(SOUNDS_DIR, name, 'pack.ts')).href)).default;

const dbOf = (v: number): number => (v > 0 ? 20 * Math.log10(v) : -Infinity);

const rmsOf = (buf: Buf): number => {
  if (buf.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
  return Math.sqrt(sum / buf.length);
};

const tailPeakOf = (buf: Buf): number => {
  const n = Math.min(buf.length, samples(0.01));
  let max = 0;
  for (let i = buf.length - n; i < buf.length; i++) max = Math.max(max, Math.abs(buf[i]));
  return max;
};

const formatDb = (db: number): string => (Number.isFinite(db) ? `${db.toFixed(1).padStart(6)} dB` : '  -inf dB');

async function main() {
  const args = process.argv.slice(2);
  const all = listPacks();
  if (args.includes('--list')) {
    for (const name of all) console.log(`${name}  (${(await loadPack(name)).title})`);
    return;
  }
  if (all.length === 0) throw new Error('No sound packs found in sounds/.');

  const noPreview = args.includes('--no-preview');
  const outAt = args.indexOf('--out');
  const words = args.filter((a, i) => !a.startsWith('--') && (outAt < 0 || i !== outAt + 1));
  const matches = (a: string) => all.filter((n) => n === a || n.endsWith(`-${a}`));
  const named = words.length > 0 && matches(words[0]).length === 1;
  const name = named ? matches(words[0])[0] : all[all.length - 1];
  const pack = await loadPack(name);

  const rest = words.slice(named ? 1 : 0);
  const unknown = rest.filter((a) => !(a in pack.clips));
  if (unknown.length) {
    throw new Error(
      `Unknown pack or clip: ${unknown.join(', ')}. Clips of ${name}: ${Object.keys(pack.clips).join(', ')}`,
    );
  }
  const selected = rest.length ? rest : Object.keys(pack.clips);

  console.log(`sound-pack: ${name}`);
  const dir = outAt >= 0 ? args[outAt + 1] : `renders/${name}`;
  mkdirSync(dir, {recursive: true});

  const rendered: {clipName: string; buf: Buf; gain: number; loop: boolean}[] = [];
  for (const clipName of selected) {
    const clip = pack.clips[clipName];
    const buf = clip.render();
    const outPath = `${dir}/${clipName}.wav`;
    writeWav(outPath, buf);

    const dur = buf.length / SAMPLE_RATE;
    const pk = peak(buf);
    const rmsDb = dbOf(rmsOf(buf));
    const tailDb = dbOf(tailPeakOf(buf));
    const loopTag = clip.loop ? 'loop' : 'shot';

    const warnings: string[] = [];
    if (pk === 0) warnings.push('SILENT');
    if (pk > 1.0) warnings.push('CLIPPED');
    if (!clip.loop && tailDb > -30) warnings.push(`TAIL ${tailDb.toFixed(1)}dB`);
    const warnSuffix = warnings.length ? `  [${warnings.join(', ')}]` : '';

    console.log(
      `  ${clipName.padEnd(14)} ${loopTag}  ${dur.toFixed(2)}s  gain ${clip.gain.toFixed(2)}  peak ${formatDb(dbOf(pk))}  rms ${formatDb(rmsDb)} -> ${outPath}${warnSuffix}`,
    );
    rendered.push({clipName, buf, gain: clip.gain, loop: Boolean(clip.loop)});
  }

  if (!noPreview && rendered.length > 0) {
    let totalSec = 0;
    for (const item of rendered) totalSec += item.buf.length / SAMPLE_RATE + PREVIEW_GAP_SEC;
    const preview = new Float32Array(samples(totalSec));
    let cursor = 0;
    for (const item of rendered) {
      mixInto(preview, item.buf, cursor, item.gain);
      cursor += item.buf.length / SAMPLE_RATE + PREVIEW_GAP_SEC;
    }
    const pk = peak(preview);
    if (pk > 0.95) {
      const scale = 0.95 / pk;
      for (let i = 0; i < preview.length; i++) preview[i] *= scale;
    }
    const previewPath = `${dir}/preview.wav`;
    writeWav(previewPath, preview);
    console.log(`wrote ${previewPath} (${(preview.length / SAMPLE_RATE).toFixed(2)}s)`);
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
