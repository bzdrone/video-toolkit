import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdirSync, mkdtempSync, writeFileSync, readFileSync, rmSync} from 'node:fs';
import {inventory, options, main, readTarget, sha256} from './publish.mjs';

const args = ['--bucket', 'example-build-bucket', '--profile', 'example', '--region', 'us-east-2', '--expected-account', '123456789012', '--base-url', 'https://example.com/'];
function fixture(fn) {
  mkdirSync('out', {recursive: true});
  const dir = mkdtempSync('out/publish-test-');
  const root = `${dir}/artifact`;
  mkdirSync(root);
  writeFileSync(`${root}/index.html`, 'synthetic');
  writeFileSync(`${root}/feed.xml`, '<id>https://example.com/</id>');
  const preview = [...args, '--manifest', `${dir}/manifest.json`];
  try { fn({dir, root, preview}); } finally { rmSync(dir, {recursive: true, force: true}); }
}
const approvedArgs = preview => [...preview, '--upload', '--manifest-sha256', sha256(readFileSync(preview.at(-1)))];

test('preview is default; uploads require approval hash; settings validated', () => {
  assert.equal(options(args).upload, undefined);
  assert.equal(options(args).prefix, '');
  assert.throws(() => options([...args, '--upload']), /manifest-sha256/);
  assert.equal(options([...args, '--upload', '--manifest-sha256', 'a'.repeat(64)]).upload, true);
  assert.throws(() => options([...args, '--prefix', '../']));
  assert.throws(() => options(args.map(x => x === 'https://example.com/' ? 'http://localhost/' : x)));
  assert.throws(() => options([...args, '--delete']));
  assert.throws(() => options([]));
});

test('preview makes no AWS calls; approved uploads check account and owner, never delete or activate', () => fixture(({root, preview}) => {
  const calls = [];
  const run = (_exe, argv) => {
    calls.push(argv);
    return {status: 0, stdout: argv[0] === 'sts' ? JSON.stringify({Account: '123456789012'}) : '{}'};
  };
  main(preview, run, root);
  assert.equal(calls.length, 0);
  const upload = approvedArgs(preview);
  assert.throws(() => main(upload, () => ({status: 0, stdout: '{"Account":"999999999999"}'}), root), /account does not match/);
  main(upload, run, root);
  assert.equal(calls[0][0], 'sts');
  assert.equal(calls[1][1], 'head-bucket');
  const writes = calls.filter(a => a[1] === 'put-object');
  assert.equal(writes.length, 2);
  assert.ok(writes.every(a => a.includes('--expected-bucket-owner') && a.includes('--profile') && a.includes('--region')));
  assert.ok(calls.every(a => !a.includes('delete-object') && !a.includes('cloudfront')));
}));

test('a role-bound target rejects other sessions in the same account before bucket access', () => fixture(({root, preview}) => {
  const noAws = () => assert.fail('AWS must not run');
  const scoped = [...preview.slice(0, -2), '--expected-role', 'video-toolkit-release', ...preview.slice(-2)];
  const manifest = main(scoped, noAws, root);
  assert.equal(manifest.target['expected-role'], 'video-toolkit-release');
  const upload = approvedArgs(scoped);
  const account = '123456789012';
  assert.throws(() => main(upload, (_exe, argv) => {
    assert.equal(argv[0], 'sts');
    return {status: 0, stdout: JSON.stringify({Account: account, Arn: `arn:aws:sts::${account}:assumed-role/video-recordings-release/test-session`})};
  }, root), /does not match approved AWS role/);
  const calls = [];
  main(upload, (_exe, argv) => {
    calls.push(argv[1]);
    return {status: 0, stdout: argv[0] === 'sts' ? JSON.stringify({Account: account, Arn: `arn:aws:sts::${account}:assumed-role/video-toolkit-release/test-session`}) : '{}'};
  }, root);
  assert.deepEqual(calls, ['get-caller-identity', 'head-bucket', 'put-object', 'put-object']);
}));

test('changed bytes, added files, changed destination or manifest fail before AWS', () => fixture(({root, preview}) => {
  main(preview, () => assert.fail('AWS'), root);
  const upload = approvedArgs(preview);
  const noAws = () => assert.fail('AWS must not run');
  writeFileSync(`${root}/index.html`, 'changed');
  assert.throws(() => main(upload, noAws, root), /differs from approved/);
  writeFileSync(`${root}/index.html`, 'synthetic');
  writeFileSync(`${root}/extra.jpg`, 'new');
  assert.throws(() => main(upload, noAws, root), /differs from approved/);
  rmSync(`${root}/extra.jpg`);
  assert.throws(() => main(upload.map(x => x === 'example-build-bucket' ? 'other-build-bucket' : x), noAws, root), /differs from approved/);
  writeFileSync(preview.at(-1), '{}');
  assert.throws(() => main(upload, noAws, root), /hash differs/);
}));

test('preview and upload reject final keys under the reserved recordings/ prefix before AWS', () => fixture(({root, preview, dir}) => {
  const noAws = () => assert.fail('AWS must not run');
  const denied = /reserved recordings\/ prefix/;
  // Similar names elsewhere are not in the reserved S3 prefix.
  writeFileSync(`${root}/recordings-notes.html`, 'synthetic');
  main(preview, noAws, root);
  const upload = approvedArgs(preview);
  for (const prefix of ['recordings/', 'recordings/first/']) {
    assert.throws(() => main([...preview, '--prefix', prefix], noAws, root), denied);
    assert.throws(() => main([...upload, '--prefix', prefix], noAws, root), denied);
  }
  mkdirSync(`${root}/recordings`);
  writeFileSync(`${root}/recordings/index.html`, 'synthetic');
  const newManifest = `${dir}/reserved.json`;
  assert.throws(() => main([...preview.slice(0, -1), newManifest], noAws, root), denied);
  assert.throws(() => readFileSync(newManifest), {code: 'ENOENT'});
  assert.throws(() => main(upload, noAws, root), denied);
}));

test('no overwrite of review manifests; manifest cannot be in artifact; URL mismatch fails', () => fixture(({root, preview}) => {
  const noAws = () => assert.fail('AWS');
  main(preview, noAws, root);
  assert.throws(() => main(preview, noAws, root), /EEXIST/);
  assert.throws(() => main([...args, '--manifest', `${root}/release.json`], noAws, root), /outside/);
  writeFileSync(`${root}/feed.xml`, '<id>https://wrong.example/</id>');
  assert.throws(() => main(preview, noAws, root), /base URL differs/);
}));

test('mutation during AWS preflight is detected before object upload', () => fixture(({root, preview}) => {
  main(preview, () => assert.fail('AWS'), root);
  assert.throws(() => main(approvedArgs(preview), (_exe, argv) => {
    assert.notEqual(argv[1], 'put-object');
    if (argv[0] === 'sts') return {status: 0, stdout: '{"Account":"123456789012"}'};
    writeFileSync(`${root}/feed.xml`, 'changed');
    return {status: 0, stdout: '{}'};
  }, root), /changed during upload/);
}));

test('inventory hashes bytes, orders media first and uses immutable caching only for hashed media', () => fixture(({root}) => {
  writeFileSync(`${root}/video.mp4`, 'synthetic');
  writeFileSync(`${root}/poster.${'a'.repeat(64)}.jpg`, 'image');
  const files = inventory(root);
  assert.ok(files[0].type.startsWith('image/') || files[0].type.startsWith('video/'));
  assert.equal(files.find(f => f.key === 'video.mp4').sha256, sha256('synthetic'));
  assert.equal(files.find(f => f.key === 'video.mp4').cache, 'public, max-age=86400');
  assert.equal(files.find(f => f.key.endsWith('.jpg')).cache, 'public, max-age=31536000, immutable');
  assert.equal(files.find(f => f.key === 'index.html').cache, 'public, max-age=60');
  writeFileSync(`${root}/secret.tfvars`, 'synthetic');
  assert.throws(() => inventory(root), /Unexpected/);
}));

test('target files supply settings, flags override them, bad files are rejected', () => fixture(({dir}) => {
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
}));
