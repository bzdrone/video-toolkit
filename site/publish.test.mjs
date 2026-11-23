import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdirSync, mkdtempSync, writeFileSync, rmSync} from 'node:fs';
import {inventory, options, main, readTarget} from './publish.mjs';

const args = ['--bucket', 'example-build-bucket', '--profile', 'example', '--region', 'us-east-2', '--expected-account', '123456789012', '--base-url', 'https://example.com/'];

test('preview is default, root prefix is explicit empty value', () => {
  const o = options(args);
  assert.equal(o.upload, undefined);
  assert.equal(o.prefix, '');
});
test('upload requires flag; prefix and HTTPS URL are validated', () => {
  assert.equal(options([...args, '--upload', '--prefix', 'videos/']).upload, true);
  assert.throws(() => options([...args, '--prefix', '../']));
  assert.throws(() => options(args.map(x => x === 'https://example.com/' ? 'http://localhost/' : x)));
  assert.throws(() => options([...args, '--delete']));
  assert.throws(() => options([]));
});
test('preview makes no AWS calls; uploads verify account/owner and never delete or activate', () => {
  mkdirSync('out', {recursive: true});
  const root = mkdtempSync('out/publish-test-');
  try {
    writeFileSync(`${root}/index.html`, 'synthetic');
    writeFileSync(`${root}/feed.xml`, '<id>https://example.com/</id>');
    const calls = [];
    const run = (_exe, argv) => {
      calls.push(argv);
      return {status: 0, stdout: argv[0] === 'sts' ? JSON.stringify({Account: '123456789012'}) : '{}'};
    };
    main(args, run, root);
    assert.equal(calls.length, 0);
    assert.throws(() => main([...args, '--upload'], () => ({status: 0, stdout: '{"Account":"999999999999"}'}), root), /account does not match/);
    main([...args, '--upload'], run, root);
    assert.equal(calls[0][0], 'sts');
    assert.equal(calls[1][1], 'head-bucket');
    const writes = calls.filter(a => a[1] === 'put-object');
    assert.equal(writes.length, 2);
    assert.ok(writes.every(a => a.includes('--expected-bucket-owner') && a.includes('--profile') && a.includes('--region')));
    assert.ok(calls.every(a => !a.includes('delete-object') && !a.includes('cloudfront')));
    writeFileSync(`${root}/feed.xml`, '<id>https://wrong.example/</id>');
    assert.throws(() => main(args, run, root), /base URL differs/);
  } finally { rmSync(root, {recursive: true, force: true}); }
});

test('inventory orders assets before pages and rejects unexpected files', () => {
  mkdirSync('out', {recursive: true});
  const root = mkdtempSync('out/publish-test-');
  try {
    writeFileSync(`${root}/index.html`, 'example');
    writeFileSync(`${root}/video.mp4`, 'synthetic');
    const files = inventory(root);
    assert.deepEqual(files.map(f => f.key), ['video.mp4', 'index.html']);
    assert.equal(files[0].type, 'video/mp4');
    assert.equal(files[1].cache, 'public, max-age=60');
    writeFileSync(`${root}/secret.tfvars`, 'synthetic');
    assert.throws(() => inventory(root), /Unexpected/);
  } finally { rmSync(root, {recursive: true, force: true}); }
});

test('target files supply settings, flags override them, bad files are rejected', () => {
  mkdirSync('out', {recursive: true});
  const dir = mkdtempSync('out/publish-test-');
  try {
    const settings = {bucket: 'example-build-bucket', prefix: '', profile: 'example', region: 'us-east-2', 'expected-account': '123456789012', 'base-url': 'https://example.com/'};
    writeFileSync(`${dir}/development.json`, JSON.stringify(settings));
    const o = options(['--target', 'development'], dir);
    assert.equal(o.bucket, 'example-build-bucket');
    assert.equal(o['base-url'], 'https://example.com/');
    assert.equal(o.upload, undefined);
    assert.equal(options(['--target', 'development', '--region', 'eu-west-1'], dir).region, 'eu-west-1');
    assert.throws(() => options(['--target', 'production'], dir), /No hosting target file/);
    assert.throws(() => options(['--target', '../development'], dir), /Invalid target name/);
    assert.throws(() => options(['--target', 'development', '--target', 'development'], dir), /Duplicate/);
    writeFileSync(`${dir}/extra.json`, JSON.stringify({...settings, password: 'x'}));
    assert.throws(() => readTarget('extra', dir), /Unknown setting/);
    writeFileSync(`${dir}/broken.json`, '{');
    assert.throws(() => readTarget('broken', dir), /not valid JSON/);
    writeFileSync(`${dir}/plain.json`, JSON.stringify({...settings, 'base-url': 'http://localhost/'}));
    assert.throws(() => options(['--target', 'plain'], dir), /HTTPS/);
  } finally { rmSync(dir, {recursive: true, force: true}); }
});
