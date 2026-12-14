// Renders still images from stills/ to PNG: React -> SVG -> resvg -> PNG.
//
// The still set is the first argument: a folder name in stills/ or its ending
// (`otter-host-sheets` finds `2026-11-22-otter-host-sheets`). Without one, the
// newest set is used. Further arguments pick pages and formats; without them,
// every page renders in every format.
//
// Usage:
//   npm run still                                    newest set, every page and format
//   npm run still -- otter-host-sheets poses wide    one page, one format
//   npm run still -- --scale 0.5                     half-resolution draft
//   npm run still -- --out renders/compare           write somewhere else (e.g. to compare,
//                                                    or when a viewer has the usual files open)
//   npm run stills                                   list still sets

import {existsSync, mkdirSync, readdirSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {renderToStaticMarkup} from 'react-dom/server';
import type {Still} from '../still';
import {rasterizeSvg, sanitize} from './rasterize';

const STILLS_DIR = resolve('stills');

const listStills = () =>
  existsSync(STILLS_DIR)
    ? readdirSync(STILLS_DIR, {withFileTypes: true})
        .filter((d) => d.isDirectory() && existsSync(join(STILLS_DIR, d.name, 'still.tsx')))
        .map((d) => d.name)
        .sort()
    : [];

const loadStill = async (name: string): Promise<Still> =>
  (await import(pathToFileURL(join(STILLS_DIR, name, 'still.tsx')).href)).default;

async function main() {
  const args = process.argv.slice(2);
  const all = listStills();
  if (args.includes('--list')) {
    for (const name of all) console.log(`${name}  (${(await loadStill(name)).title})`);
    return;
  }
  if (all.length === 0) throw new Error('No still sets found in stills/.');

  const scaleAt = args.indexOf('--scale');
  const scale = scaleAt >= 0 ? Number(args[scaleAt + 1]) : 1;
  const outAt = args.indexOf('--out');
  const words = args.filter((a, i) => !a.startsWith('--') && (scaleAt < 0 || i !== scaleAt + 1) && (outAt < 0 || i !== outAt + 1));
  const matches = (a: string) => all.filter((n) => n === a || n.endsWith(`-${a}`));
  const named = words.length > 0 && matches(words[0]).length === 1;
  const name = named ? matches(words[0])[0] : all[all.length - 1];
  const still = await loadStill(name);

  const rest = words.slice(named ? 1 : 0);
  const unknown = rest.filter((a) => !(a in still.pages) && !(a in still.formats));
  if (unknown.length) {
    throw new Error(
      `Unknown still, page or format: ${unknown.join(', ')}. Pages of ${name}: ${Object.keys(still.pages).join(', ')}; formats: ${Object.keys(still.formats).join(', ')}`,
    );
  }
  const pages = rest.filter((a) => a in still.pages);
  const formats = rest.filter((a) => a in still.formats);

  console.log(`still: ${name}`);
  const dir = outAt >= 0 ? args[outAt + 1] : `renders/${name}`;
  mkdirSync(dir, {recursive: true});
  for (const page of pages.length ? pages : Object.keys(still.pages)) {
    const Page = still.pages[page];
    for (const format of formats.length ? formats : Object.keys(still.formats)) {
      const f = still.pageSize?.(page, format) ?? still.formats[format];
      const width = Math.round(f.width * scale);
      const height = Math.round(f.height * scale);
      const svg = sanitize(renderToStaticMarkup(<Page width={width} height={height} />));
      const png = `${dir}/${page}-${format}.png`;
      writeFileSync(png, rasterizeSvg(svg).asPng());
      console.log(`wrote ${png}`);
    }
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
