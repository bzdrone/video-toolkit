// Local-only static preview, including byte-range requests for video seeking.
// Usage: npm run site:serve   then open http://127.0.0.1:4173/
import {createReadStream, realpathSync, statSync} from 'node:fs';
import {createServer} from 'node:http';
import {extname, isAbsolute, join, relative, resolve, sep} from 'node:path';
import {pathToFileURL} from 'node:url';

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json',
  '.xml': 'application/atom+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp4': 'video/mp4',
};

/** Preview a trusted local build. Do not use this as an internet-facing server. */
export function createPreviewServer(directory: string) {
  const root = realpathSync(directory);
  const withinRoot = (path: string) => {
    const rel = relative(root, path);
    return rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel);
  };
  return createServer((req, res) => {
    let requested: string;
    try {
      requested = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
    } catch {
      res.writeHead(400).end('Bad request');
      return;
    }
    let path = resolve(root, `.${requested}`);
    if (!withinRoot(path)) {
      res.writeHead(403).end();
      return;
    }
    try {
      path = realpathSync(path);
      if (!withinRoot(path)) {
        res.writeHead(403).end();
        return;
      }
      if (statSync(path).isDirectory()) path = realpathSync(join(path, 'index.html'));
      if (!withinRoot(path) || !statSync(path).isFile()) {
        res.writeHead(403).end();
        return;
      }
      const size = statSync(path).size;
      const type = TYPES[extname(path)] ?? 'application/octet-stream';
      const header = req.headers.range;
      const range = header?.match(/^bytes=(\d*)-(\d*)$/);
      if (header && (!range || (!range[1] && !range[2]))) {
        res.writeHead(416, {'content-range': `bytes */${size}`}).end();
        return;
      }
      if (range) {
        const suffix = range[1] ? undefined : Number(range[2]);
        const start = suffix === undefined ? Number(range[1]) : Math.max(0, size - suffix);
        const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
        if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || (suffix !== undefined && (!Number.isSafeInteger(suffix) || suffix === 0)) || start >= size || start > end) {
          res.writeHead(416, {'content-range': `bytes */${size}`}).end();
          return;
        }
        res.writeHead(206, {'content-type': type, 'content-length': end - start + 1, 'content-range': `bytes ${start}-${end}/${size}`, 'accept-ranges': 'bytes'});
        createReadStream(path, {start, end}).on('error', () => res.destroy()).pipe(res);
        return;
      }
      res.writeHead(200, {'content-type': type, 'content-length': size, 'accept-ranges': 'bytes'});
      createReadStream(path).on('error', () => res.destroy()).pipe(res);
    } catch {
      if (!res.headersSent) res.writeHead(404, {'content-type': 'text/plain'}).end('Not found');
      else res.destroy();
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const port = Number(process.env.PORT ?? 4173);
    createPreviewServer('out/site').listen(port, '127.0.0.1', () => console.log(`video log preview: http://127.0.0.1:${port}/`));
  } catch (error) {
    console.error(`Cannot start preview: ${error instanceof Error ? error.message : error}`);
    process.exitCode = 1;
  }
}
