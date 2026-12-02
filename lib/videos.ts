// Finding and loading the videos in videos/. Used by the render CLI and the
// video log builder.

import {existsSync, readdirSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import type {Video} from './video';

export const VIDEOS_DIR = resolve('videos');
export const MUSIC_DIR = resolve('music');

/** A video folder and its loaded definition. */
export type Loaded = {name: string; file: string; video: Video};

/** Video folder names, oldest first (folders start with their date). */
export function listVideos(dir = VIDEOS_DIR): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, {withFileTypes: true})
    .filter((d) => d.isDirectory() && existsSync(join(dir, d.name, 'video.tsx')))
    .map((d) => d.name)
    .sort();
}

/** Finds a video folder by its full name or its ending after the date prefix; the newest without one. */
export function findVideo(arg: string | undefined, dir = VIDEOS_DIR): string {
  const all = listVideos(dir);
  if (all.length === 0) throw new Error(`No renderable projects found in ${dir}.`);
  if (!arg) return all[all.length - 1];
  const matches = all.filter((n) => n === arg || n.endsWith(`-${arg}`));
  if (matches.length === 1) return matches[0];
  throw new Error(
    matches.length ? `"${arg}" matches several videos: ${matches.join(', ')}` : `No video "${arg}". Videos: ${all.join(', ')}`,
  );
}

export async function loadVideo(name: string, dir = VIDEOS_DIR): Promise<Loaded> {
  const file = join(dir, name, 'video.tsx');
  const video: Video = (await import(pathToFileURL(file).href)).default;
  return {name, file, video};
}

/** The date a video was started, from its folder name (YYYY-MM-DD-slug). */
export function videoDate(name: string): string {
  const m = name.match(/^(\d{4}-\d{2}-\d{2})-/);
  if (!m) throw new Error(`Video folder "${name}" doesn't start with a date.`);
  return m[1];
}

/** The folder name without its date prefix. */
export const videoSlug = (name: string) => name.replace(/^\d{4}-\d{2}-\d{2}-/, '');
