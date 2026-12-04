import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function ignored(path) {
  const result = spawnSync('git', ['check-ignore', '--no-index', '-q', path], { cwd: root, encoding: 'utf8' });
  assert.ok(result.status === 0 || result.status === 1, result.stderr);
  return result.status === 0;
}

test('rendered output is ignored without hiding source or review images', () => {
  for (const path of [
    'renders/example/frame.png', 'out/example/soundtrack.wav', 'samples/example/input.wav',
    'scratch/frame.png', 'scratch/audio.wav', 'scratch/audio.f32', 'scratch/audio.mp3', 'scratch/audio.flac',
    'scratch/audio.ogg', 'scratch/audio.aac', 'scratch/audio.m4a', 'scratch/video.mp4',
    'scratch/video.mov', 'scratch/video.webm', 'scratch/model.glb', 'scratch/model.blend',
    'scratch/model.blend1',
  ]) assert.equal(ignored(path), true, `${path} should be ignored`);

  for (const path of [
    'videos/example/preview.jpg', 'videos/example/thumb.jpg', 'videos/example/models.jpg',
    'music/example/audio.ts', 'videos/example/video.tsx',
  ]) assert.equal(ignored(path), false, `${path} should remain eligible for tracking`);
});
