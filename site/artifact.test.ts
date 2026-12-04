import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {copyMedia, parseBuildOptions, prepareOutput} from './artifact';

test('site build arguments require unique, explicit option values', () => {
  assert.equal(parseBuildOptions([]).out, 'out/site');
  assert.deepEqual(parseBuildOptions(['--target', 'development', '--out', 'out/review', '--base-url', 'https://example.com/']), {
    out: 'out/review', target: 'development', baseUrl: 'https://example.com/',
  });
  assert.throws(() => parseBuildOptions(['--out']), /Missing value for --out/);
  assert.throws(() => parseBuildOptions(['--out', '--target', 'development']), /Missing value for --out/);
  assert.throws(() => parseBuildOptions(['--out', ' ']), /Missing value for --out/);
  assert.throws(() => parseBuildOptions(['--out', 'out/first', '--out', 'out/second']), /Duplicate argument: --out/);
  assert.throws(() => parseBuildOptions(['--output', 'out/review']), /Unknown argument: --output/);
});

test('clean releases exclude deleted videos and removed formats', () => {
  mkdirSync('out', {recursive: true});
  const dir = mkdtempSync('out/artifact-test-');
  try {
    const source = `${dir}/source.mp4`;
    writeFileSync(source, 'old bytes');
    const output = `${dir}/site`;
    prepareOutput(output);
    const removedVideo = copyMedia(source, output, 'media/deleted-video', 'wide.mp4');
    const removedFormat = copyMedia(source, output, 'media/kept-video', 'vertical.mp4');
    prepareOutput(output);
    const kept = copyMedia(source, output, 'media/kept-video', 'wide.mp4');
    assert.equal(existsSync(`${output}/${removedVideo}`), false);
    assert.equal(existsSync(`${output}/${removedFormat}`), false);
    assert.equal(readFileSync(`${output}/${kept}`, 'utf8'), 'old bytes');
    assert.deepEqual(readdirSync(`${output}/media`), ['kept-video']);
  } finally { rmSync(dir, {recursive: true, force: true}); }
});

test('media names are stable for identical bytes, change for same-size replacements', () => {
  mkdirSync('out', {recursive: true});
  const dir = mkdtempSync('out/artifact-test-');
  try {
    const source = `${dir}/wide.mp4`;
    writeFileSync(source, 'first');
    const output = prepareOutput(`${dir}/site`);
    const a = copyMedia(source, output, 'media/video');
    assert.equal(copyMedia(source, output, 'media/video'), a);
    writeFileSync(source, 'other');
    const b = copyMedia(source, output, 'media/video');
    assert.notEqual(a, b);
    assert.match(b, /wide\.[a-f0-9]{64}\.mp4$/);
  } finally { rmSync(dir, {recursive: true, force: true}); }
});

test('output cleanup refuses out itself and paths outside out', () => {
  assert.throws(() => prepareOutput('out'), /beneath out/);
  assert.throws(() => prepareOutput('site'), /beneath out/);
  assert.throws(() => prepareOutput('out/../../other'), /beneath out/);
});
