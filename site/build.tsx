// Builds the video log: a static site in out/site/ with a date-sorted feed, a
// page per video and per tag, an Atom feed, and the rendered videos with
// poster images. No server code; everything is files.
//
// Usage:
//   npm run site                                   build into out/site/
//   npm run site -- --target development           build for a hosting target: the public base URL
//                                                  comes from local/hosting/<target>.json
//   npm run site -- --base-url https://example.com/videos/
//                                                  absolute URL for the feed and share previews
//
// Without either, the build is a local preview with localhost links in the
// feed and share previews.
//
// Videos must be rendered first (npm run render). A video with missing renders
// is still listed, with its thumbnail and a note instead of a player.

import {spawnSync} from 'node:child_process';
import {copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {renderToStaticMarkup} from 'react-dom/server';
import type {ReactElement} from 'react';
import {TAGS, type Tag} from '../lib/tags';
import {listVideos, loadVideo, videoDate, videoSlug, VIDEOS_DIR} from '../lib/videos';
import {SITE} from './config';
import {markdownToHtml, markdownToText} from './markdown';
import {HomePage, TagPage, TagsIndexPage, VideoPage, type Entry} from './pages';

const OUT = 'out/site';
const FFMPEG = process.env.FFMPEG ?? 'ffmpeg';
/** Formats in the order the player offers them; the first available is the default. */
const FORMAT_ORDER = ['wide', 'square', 'vertical'];
const rank = (format: string) => (FORMAT_ORDER.includes(format) ? FORMAT_ORDER.indexOf(format) : FORMAT_ORDER.length);

const args = process.argv.slice(2);
const flag = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const target = flag('--target');
const baseUrl = flag('--base-url') ?? (target ? targetBaseUrl(target) : undefined);
if (baseUrl) SITE.baseUrl = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;

/** The public base URL from a hosting target file (see site/PUBLISHING.md). */
function targetBaseUrl(name: string): string {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(name)) throw new Error(`Invalid target name: ${name}`);
  const path = join('local/hosting', `${name}.json`);
  if (!existsSync(path)) throw new Error(`No hosting target file: ${path} (the hosting tools write it; see site/PUBLISHING.md)`);
  const url = (JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>)['base-url'];
  if (typeof url !== 'string' || !url.startsWith('https://')) throw new Error(`${path} has no HTTPS base-url`);
  return url;
}

const html = (el: ReactElement) => `<!doctype html>\n${renderToStaticMarkup(el)}\n`;

function write(path: string, content: string): void {
  const full = join(OUT, path);
  mkdirSync(dirname(full), {recursive: true});
  writeFileSync(full, content);
}

/** Copies a file unless an identical-looking copy (same size, not older) is already there. */
function copyIfChanged(from: string, to: string): void {
  if (existsSync(to)) {
    const a = statSync(from);
    const b = statSync(to);
    if (a.size === b.size && b.mtimeMs >= a.mtimeMs) return;
  }
  mkdirSync(dirname(to), {recursive: true});
  copyFileSync(from, to);
}

/** Extracts one frame of a render as a JPEG poster. Returns false if ffmpeg isn't available. */
function extractPoster(video: string, seconds: number, to: string): boolean {
  if (existsSync(to) && statSync(to).mtimeMs >= statSync(video).mtimeMs) return true;
  mkdirSync(dirname(to), {recursive: true});
  const r = spawnSync(FFMPEG, ['-v', 'error', '-y', '-ss', seconds.toFixed(3), '-i', video, '-frames:v', '1', '-q:v', '3', to]);
  return r.status === 0;
}

const escapeXml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function atomFeed(entries: Entry[]): string {
  const updated = entries.length ? `${entries[0].date}T00:00:00Z` : new Date(0).toISOString();
  const items = entries.map((e) => {
    const url = `${SITE.baseUrl}videos/${e.slug}/index.html`;
    return `  <entry>
    <title>${escapeXml(e.title)}</title>
    <link href="${escapeXml(url)}"/>
    <id>${escapeXml(url)}</id>
    <published>${e.date}T00:00:00Z</published>
    <updated>${e.date}T00:00:00Z</updated>
${e.tags.map((t) => `    <category term="${t}" label="${escapeXml(TAGS[t].label)}"/>`).join('\n')}
    <summary type="html">${escapeXml(`<p><img src="${SITE.baseUrl}${e.thumb}" alt=""></p>${e.summaryHtml}`)}</summary>
  </entry>`;
  });
  return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>${escapeXml(SITE.title)}</title>
  <subtitle>${escapeXml(SITE.description)}</subtitle>
  <link href="${escapeXml(SITE.baseUrl)}"/>
  <link rel="self" href="${escapeXml(`${SITE.baseUrl}feed.xml`)}"/>
  <id>${escapeXml(SITE.baseUrl)}</id>
  <updated>${updated}</updated>
  <author><name>${escapeXml(SITE.author)}</name></author>
${items.join('\n')}
</feed>
`;
}

async function main() {
  // Rebuild every page from scratch, but keep media/, which is only re-copied when it changes.
  mkdirSync(OUT, {recursive: true});
  for (const item of readdirSync(OUT)) if (item !== 'media') rmSync(join(OUT, item), {recursive: true, force: true});
  const warnings: string[] = [];
  const entries: Entry[] = [];
  const skipped: string[] = [];

  for (const name of listVideos().reverse()) {
    const {video} = await loadVideo(name);
    if (video.doNotPublish) {
      // Not published: leave it out, and remove media left over from an earlier build.
      rmSync(join(OUT, 'media', name), {recursive: true, force: true});
      skipped.push(`${name}: ${video.doNotPublish}`);
      continue;
    }
    const slug = videoSlug(name);
    const folder = join(VIDEOS_DIR, name);
    const media = `media/${name}`;

    const thumbSrc = join(folder, 'thumb.jpg');
    if (!existsSync(thumbSrc)) throw new Error(`${name} has no thumb.jpg; see CONTRIBUTING.md.`);
    copyIfChanged(thumbSrc, join(OUT, media, 'thumb.jpg'));

    const formats = Object.entries(video.formats)
      .sort(([a], [b]) => rank(a) - rank(b))
      .flatMap(([format, size]) => {
        const render = join('renders', name, `${format}.mp4`);
        if (!existsSync(render)) {
          warnings.push(`${name}: no ${format} render (npm run render -- ${slug} ${format})`);
          return [];
        }
        copyIfChanged(render, join(OUT, media, `${format}.mp4`));
        const poster = `${media}/poster-${format}.jpg`;
        const ok = extractPoster(render, video.posterFrame / video.fps, join(OUT, poster));
        if (!ok) warnings.push(`${name}: couldn't extract the ${format} poster (is ffmpeg available?); using the thumbnail`);
        return [{name: format, ...size, src: `${media}/${format}.mp4`, poster: ok ? poster : `${media}/thumb.jpg`}];
      });

    entries.push({
      name,
      slug,
      title: video.title,
      date: videoDate(name),
      durationSeconds: video.durationFrames / video.fps,
      summaryHtml: markdownToHtml(video.summary),
      summaryText: markdownToText(video.summary),
      tags: video.tags,
      thumb: `${media}/thumb.jpg`,
      formats,
    });
  }

  write('index.html', html(<HomePage entries={entries} />));
  for (const e of entries) write(`videos/${e.slug}/index.html`, html(<VideoPage e={e} />));

  const used = (Object.keys(TAGS) as Tag[])
    .map((tag) => ({tag, count: entries.filter((e) => e.tags.includes(tag)).length}))
    .filter((t) => t.count > 0);
  for (const {tag} of used) write(`tags/${tag}/index.html`, html(<TagPage tag={tag} entries={entries.filter((e) => e.tags.includes(tag))} />));
  write('tags/index.html', html(<TagsIndexPage counts={used} />));
  write('feed.xml', atomFeed(entries));
  cpSync('site/static', OUT, {recursive: true});

  console.log(`video log: ${entries.length} videos, ${used.length} tags -> ${OUT}/ (base URL ${SITE.baseUrl})`);
  for (const s of skipped) console.log(`  not published: ${s}`);
  for (const w of warnings) console.warn(`  warning: ${w}`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
