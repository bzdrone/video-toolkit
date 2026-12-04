import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {request} from 'node:http';
import {join, resolve} from 'node:path';
import type {AddressInfo} from 'node:net';
import {createPreviewServer} from './serve';

test('preview binds locally and confines files while supporting ranges', async (t) => {
  mkdirSync('out', {recursive: true});
  const fixture = mkdtempSync(resolve('out/preview-test-'));
  const root = join(fixture, 'site');
  const sibling = join(fixture, 'site-secret');
  mkdirSync(root);
  mkdirSync(sibling);
  writeFileSync(join(root, 'index.html'), '0123456789');
  writeFileSync(join(sibling, 'private.txt'), 'private');
  let linkCreated = false;
  try {
    symlinkSync(sibling, join(root, 'escape'), process.platform === 'win32' ? 'junction' : 'dir');
    linkCreated = true;
  } catch (error) {
    if (!['EPERM', 'EACCES'].includes((error as NodeJS.ErrnoException).code ?? '')) throw error;
  }
  const server = createPreviewServer(root);
  await new Promise<void>((ok, fail) => server.once('error', fail).listen(0, '127.0.0.1', ok));
  t.after(async () => {
    await new Promise<void>((ok, fail) => server.close(error => error ? fail(error) : ok()));
    rmSync(fixture, {recursive: true, force: true});
  });
  const address = server.address() as AddressInfo;
  assert.equal(address.address, '127.0.0.1');
  const get = (path: string, range?: string) => new Promise<{status: number | undefined; body: string}>((ok, fail) => {
    const req = request({host: '127.0.0.1', port: address.port, path, headers: range ? {range} : {}}, res => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', chunk => body += chunk);
      res.on('end', () => ok({status: res.statusCode, body}));
    });
    req.on('error', fail);
    req.end();
  });
  assert.deepEqual(await get('/'), {status: 200, body: '0123456789'});
  assert.deepEqual(await get('/index.html', 'bytes=2-4'), {status: 206, body: '234'});
  assert.deepEqual(await get('/index.html', 'bytes=-20'), {status: 206, body: '0123456789'});
  assert.equal((await get('/index.html', 'bytes=-0')).status, 416);
  assert.equal((await get('/index.html', 'bytes=999-')).status, 416);
  assert.equal((await get('/%zz')).status, 400);
  assert.equal((await get('/%2e%2e%2fsite-secret/private.txt')).status, 403);
  if (linkCreated) assert.equal((await get('/escape/private.txt')).status, 403);
  else t.diagnostic('Symlink escape test skipped: this account cannot create symlinks.');
});
