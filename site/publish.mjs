// Publish this project's reviewed build, never hosting-owned content or Terraform state.
import {readdirSync, readFileSync, lstatSync, mkdirSync, writeFileSync} from 'node:fs';
import {resolve, join, dirname, relative, sep, isAbsolute} from 'node:path';
import {createHash} from 'node:crypto';

export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
import {spawnSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';

const TYPES = {'.html': 'text/html; charset=utf-8', '.xml': 'application/atom+xml; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp4': 'video/mp4'};

export function inventory(root) {
  if (lstatSync(root).isSymbolicLink()) throw new Error('Build root must not be a symlink');
  const files = [];
  function visit(dir, prefix = '') {
    for (const e of readdirSync(dir, {withFileTypes: true})) {
      const key = `${prefix}${e.name}`;
      if (e.isSymbolicLink() || e.name.startsWith('.')) throw new Error(`Hidden entry or symlink not allowed: ${key}`);
      if (e.isDirectory()) visit(join(dir, e.name), `${key}/`);
      else if (e.isFile()) {
        const ext = e.name.slice(e.name.lastIndexOf('.'));
        if (!TYPES[ext] || e.name.startsWith('.')) throw new Error(`Unexpected build file: ${key}`);
        const bytes = readFileSync(join(dir, e.name));
        const immutable = /\.[a-f0-9]{64}\.(?:mp4|jpg|png)$/.test(e.name);
        files.push({key, size: bytes.length, sha256: sha256(bytes), type: TYPES[ext], cache: immutable ? 'public, max-age=31536000, immutable' : ext === '.mp4' || ext === '.jpg' || ext === '.png' ? 'public, max-age=86400' : 'public, max-age=60'});
      } else throw new Error(`Unsupported build entry: ${key}`);
    }
  }
  visit(root);
  if (!files.some(f => f.key === 'index.html')) throw new Error('Build has no index.html');
  // Media first, then supporting assets, then pages/feed. Not an atomic release.
  const rank = f => f.type.startsWith('image/') || f.type.startsWith('video/') ? 0 : f.key.endsWith('.html') || f.key.endsWith('.xml') ? 2 : 1;
  return files.sort((a, b) => rank(a) - rank(b) || a.key.localeCompare(b.key));
}

const SETTINGS = ['bucket', 'prefix', 'profile', 'region', 'expected-account', 'base-url', 'expected-role'];
/** Where the hosting tools write each target's settings (untracked; see site/PUBLISHING.md). */
export const TARGETS_DIR = 'local/hosting';

/** Reads a hosting target's settings from <dir>/<name>.json. */
export function readTarget(name, dir = TARGETS_DIR) {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(name)) throw new Error(`Invalid target name: ${name}`);
  const path = join(dir, `${name}.json`);
  let data;
  try { data = JSON.parse(readFileSync(path, 'utf8')); } catch (e) {
    throw new Error(e.code === 'ENOENT' ? `No hosting target file: ${path} (the hosting tools write it; see site/PUBLISHING.md)` : `Hosting target file is not valid JSON: ${path}`);
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error(`Hosting target file must hold an object: ${path}`);
  for (const [key, value] of Object.entries(data)) {
    if (!SETTINGS.includes(key)) throw new Error(`Unknown setting in ${path}: ${key}`);
    if (typeof value !== 'string') throw new Error(`Setting ${key} in ${path} must be a string`);
  }
  return data;
}

export function options(args, targetsDir = TARGETS_DIR) {
  const out = {};
  let target;
  for (let i = 0; i < args.length; i++) {
    const key = args[i];
    if (key === '--upload') { out.upload = true; continue; }
    if (![...SETTINGS.map(k => `--${k}`), '--target', '--artifact', '--manifest', '--manifest-sha256'].includes(key) || !args[i + 1] || args[i + 1].startsWith('--')) throw new Error(`Invalid argument: ${key}`);
    if (key === '--target') {
      if (target !== undefined) throw new Error('Duplicate argument: --target');
      target = args[++i];
      continue;
    }
    if (out[key.slice(2)] !== undefined) throw new Error(`Duplicate argument: ${key}`);
    out[key.slice(2)] = args[++i];
  }
  // Settings from the target file fill in whatever the flags didn't give.
  if (target !== undefined) for (const [key, value] of Object.entries(readTarget(target, targetsDir))) out[key] ??= value;
  for (const key of ['bucket', 'profile', 'region', 'expected-account', 'base-url']) if (!out[key]) throw new Error(`Required: --${key}`);
  if (!/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(out.bucket)) throw new Error('Invalid bucket name');
  if (!/^\d{12}$/.test(out['expected-account'])) throw new Error('Invalid expected account');
  if (out['expected-role'] !== undefined && !/^[\w+=,.@-]{1,64}$/.test(out['expected-role'])) throw new Error('Invalid expected role name');
  const url = new URL(out['base-url']);
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) throw new Error('Base URL must be a public HTTPS URL without credentials, query or fragment');
  out['base-url'] = url.href.endsWith('/') ? url.href : `${url.href}/`;
  out.prefix = out.prefix ?? '';
  if (out.prefix && !/^(?:[a-zA-Z0-9_-]+\/)+$/.test(out.prefix)) throw new Error('Prefix must be slash-terminated path segments (letters, digits, _ or -)');
  out.artifact ??= 'out/site';
  out.manifest ??= 'out/site-release.json';
  if (out.upload && !/^[a-f0-9]{64}$/.test(out['manifest-sha256'] ?? '')) throw new Error('Upload requires --manifest-sha256 from the approved preview');
  return out;
}

export function main(args, run = spawnSync, root) {
  const o = options(args);
  root = resolve(root ?? o.artifact);
  const manifestPath = resolve(o.manifest);
  const rel = relative(root, manifestPath);
  if (!rel || (!isAbsolute(rel) && rel !== '..' && !rel.startsWith(`..${sep}`))) throw new Error('Manifest must be outside the artifact');
  const files = inventory(root);
  // This publisher can target the bucket root, but the parallel collection owns recordings/.
  const reserved = files.find(f => `${o.prefix}${f.key}`.startsWith('recordings/'));
  if (reserved) throw new Error(`Destination is in the reserved recordings/ prefix: ${o.prefix}${reserved.key}`);
  const feed = readFileSync(join(root, 'feed.xml'), 'utf8');
  const escapedUrl = o['base-url'].replaceAll('&', '&amp;').replaceAll('"', '&quot;');
  if (!feed.includes(`<id>${escapedUrl}</id>`)) throw new Error('Build base URL differs from deployment URL. Rebuild with npm run site -- --target <name> (or --base-url <URL>)');
  const manifest = {schema: 1, target: Object.fromEntries(SETTINGS.map(key => [key, o[key]])), files};
  const manifestBytes = `${JSON.stringify(manifest, null, 2)}\n`;
  if (o.upload) {
    const approved = readFileSync(manifestPath);
    if (sha256(approved) !== o['manifest-sha256']) throw new Error('Manifest hash differs from approval');
    if (approved.toString('utf8') !== manifestBytes) throw new Error('Artifact or target differs from approved manifest; preview and review again');
  } else {
    mkdirSync(dirname(manifestPath), {recursive: true});
    writeFileSync(manifestPath, manifestBytes, {flag: 'wx'});
  }
  console.log(`${o.upload ? 'UPLOAD' : 'PREVIEW ONLY'}: ${files.length} files to s3://${o.bucket}/${o.prefix}`);
  for (const f of files) console.log(`${f.key} | ${f.size} bytes | ${f.sha256} | ${f.type} | ${f.cache}`);
  console.log(`Manifest SHA-256: ${sha256(manifestBytes)}`);
  if (!o.upload) return manifest; // No AWS requests in preview mode. Use a fresh manifest path per review.
  const aws = process.env.AWS_CLI ?? 'aws';
  const common = ['--profile', o.profile, '--region', o.region, '--no-cli-pager'];
  function call(args) {
    const r = run(aws, [...args, ...common], {encoding: 'utf8'});
    if (r.error || r.status !== 0) throw new Error('AWS command failed; stop and inspect locally. Do not paste raw credential/identity output.');
    return r.stdout;
  }
  const identity = JSON.parse(call(['sts', 'get-caller-identity', '--output', 'json']));
  if (identity.Account !== o['expected-account']) throw new Error('AWS account does not match approved target');
  if (o['expected-role'] !== undefined) {
    const prefix = `arn:aws:sts::${o['expected-account']}:assumed-role/${o['expected-role']}/`;
    const arn = identity.Arn ?? '';
    if (!arn.startsWith(prefix) || !/^[\w+=,.@-]{2,64}$/.test(arn.slice(prefix.length))) throw new Error('Active session does not match approved AWS role');
  }
  call(['s3api', 'head-bucket', '--bucket', o.bucket, '--expected-bucket-owner', o['expected-account']]);
  for (const f of files) {
    // Recheck after preflight and immediately before each write. Do not modify a release during upload.
    if (sha256(readFileSync(join(root, f.key))) !== f.sha256) throw new Error(`Artifact changed during upload: ${f.key}`);
    call(['s3api', 'put-object', '--bucket', o.bucket, '--key', `${o.prefix}${f.key}`, '--body', join(root, f.key), '--content-type', f.type, '--cache-control', f.cache, '--expected-bucket-owner', o['expected-account']]);
    console.log(`Uploaded ${f.key}`);
  }
  console.log('Uploads complete. No deletes, invalidation or CloudFront activation performed. Verify object metadata and playback when delivery is enabled; if disabled, activation requires separate approval.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try { main(process.argv.slice(2)); } catch (e) { console.error(e.message); process.exitCode = 1; }
}
