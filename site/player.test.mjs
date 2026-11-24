import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

test('switch waits for metadata, clamps position, replaces pending handlers and catches play rejection', async () => {
  const listeners = new Map();
  let loads = 0, plays = 0, caught = false;
  const source = {};
  const video = {
    currentTime: 12, duration: 8, paused: false, dataset: {},
    querySelector: () => source,
    load() { loads++; this.currentTime = 0; },
    play() { plays++; return Promise.reject(new Error('blocked')).catch(e => { caught = true; throw e; }); },
    addEventListener(name, cb) { listeners.set(name, cb); },
    removeEventListener(name, cb) { if (listeners.get(name) === cb) listeners.delete(name); },
  };
  const buttons = ['wide', 'vertical'].map(name => ({
    textContent: name, dataset: {src: `${name}.mp4`, poster: `${name}.jpg`, width: '100', height: '200'},
    addEventListener(_name, cb) { this.click = cb; },
    setAttribute(_name, value) { this.pressed = value; },
  }));
  const document = {
    addEventListener(_name, cb) { cb(); }, getElementById() { return null; },
    querySelector() { return video; }, querySelectorAll() { return buttons; },
  };
  runInNewContext(readFileSync(new URL('./static/site.js', import.meta.url), 'utf8'), {document, window: {matchMedia: () => ({matches: false})}});
  buttons[1].click();
  assert.equal(video.currentTime, 0);
  assert.equal(plays, 0);
  buttons[0].click();
  assert.equal(listeners.size, 1);
  listeners.get('loadedmetadata')();
  assert.equal(video.currentTime, 8);
  assert.equal(plays, 1);
  assert.equal(loads, 2);
  assert.equal(source.src, 'wide.mp4');
  assert.equal(buttons[0].pressed, 'true');
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(caught, true);
});
