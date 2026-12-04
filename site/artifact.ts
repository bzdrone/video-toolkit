// Build-local artifact helpers. No render or infrastructure ownership here.
import {createHash} from 'node:crypto';
import {copyFileSync, existsSync, lstatSync, mkdirSync, readFileSync, rmSync} from 'node:fs';
import {basename, dirname, extname, isAbsolute, join, relative, resolve, sep} from 'node:path';

/** Check command-line arguments before the builder can replace an output directory. */
export function parseBuildOptions(args: string[]): {out: string; target?: string; baseUrl?: string} {
  const opts = new Map<string, string>();
  for (let i = 0; i < args.length; i += 2) {
    const flag = args[i];
    if (!['--out', '--target', '--base-url'].includes(flag)) throw new Error(`Unknown argument: ${flag}`);
    if (opts.has(flag)) throw new Error(`Duplicate argument: ${flag}`);
    const value = args[i + 1];
    if (!value?.trim() || value.startsWith('--')) throw new Error(`Missing value for ${flag}`);
    opts.set(flag, value);
  }
  return {out: opts.get('--out') ?? 'out/site', target: opts.get('--target'), baseUrl: opts.get('--base-url')};
}

/** Rebuild only a named directory beneath out/, never a symlink or out/ itself. */
export function prepareOutput(path: string): string {
  const parent = resolve('out');
  const root = resolve(path);
  const rel = relative(parent, root);
  if (!rel || isAbsolute(rel) || rel === '..' || rel.startsWith(`..${sep}`) || resolve(parent, rel) !== root) {
    throw new Error('Site output must be a named directory beneath out/');
  }
  let current = parent;
  for (const part of ['', ...rel.split(sep)]) {
    current = join(current, part);
    if (existsSync(current) && lstatSync(current).isSymbolicLink()) throw new Error('Site output must not traverse symlinks');
  }
  rmSync(root, {recursive: true, force: true});
  mkdirSync(root, {recursive: true});
  return root;
}

/** Full SHA-256 filenames make changed media independent of old CDN/browser caches. */
export function copyMedia(source: string, root: string, directory: string, name = basename(source)): string {
  const hash = createHash('sha256').update(readFileSync(source)).digest('hex');
  const ext = extname(name);
  const key = `${directory}/${basename(name, ext)}.${hash}${ext}`;
  const destination = join(root, key);
  mkdirSync(dirname(destination), {recursive: true});
  copyFileSync(source, destination);
  return key;
}
