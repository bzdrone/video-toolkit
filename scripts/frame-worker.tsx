// Worker thread: renders frames on request and sends back RGBA pixels.
// With motion blur, each frame is the average of several sub-frames spread
// across the shutter interval, centred on the frame time.

import {parentPort} from 'node:worker_threads';
import {rasterize} from './rasterize';

export type FrameJob = {frame: number; width: number; height: number; samples: number; shutter: number};
export type FrameResult = {frame: number; pixels: ArrayBuffer};

function renderBlurred({frame, width, height, samples, shutter}: FrameJob): Uint8Array {
  if (samples <= 1) return new Uint8Array(rasterize(frame, width, height).pixels);
  const acc = new Float32Array(width * height * 4);
  for (let s = 0; s < samples; s++) {
    const time = Math.max(0, frame + shutter * ((s + 0.5) / samples - 0.5));
    const px = rasterize(time, width, height).pixels;
    for (let i = 0; i < acc.length; i++) acc[i] += px[i];
  }
  const out = new Uint8Array(acc.length);
  for (let i = 0; i < acc.length; i++) out[i] = Math.round(acc[i] / samples);
  return out;
}

parentPort?.on('message', (job: FrameJob) => {
  const pixels = renderBlurred(job);
  const buffer = pixels.buffer as ArrayBuffer;
  parentPort?.postMessage({frame: job.frame, pixels: buffer} satisfies FrameResult, [buffer]);
});
