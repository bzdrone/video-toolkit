// Worker thread: loads one video module, then renders frames on request and
// sends back RGBA pixels. With motion blur, each frame is the average of several
// sub-frames spread across the shutter interval, centred on the frame time.

import {pathToFileURL} from 'node:url';
import {parentPort, workerData} from 'node:worker_threads';
import type {Video} from '../video';
import {rasterize} from './rasterize';

export type WorkerData = {videoFile: string};
export type FrameJob = {frame: number; width: number; height: number; samples: number; shutter: number};
export type FrameResult = {frame: number; pixels: ArrayBuffer};

const {videoFile} = workerData as WorkerData;
const video: Video = (await import(pathToFileURL(videoFile).href)).default;

function renderBlurred({frame, width, height, samples, shutter}: FrameJob): Uint8Array {
  if (samples <= 1) return new Uint8Array(rasterize(video, frame, width, height).pixels);
  const acc = new Float32Array(width * height * 4);
  for (let s = 0; s < samples; s++) {
    const time = Math.max(0, frame + shutter * ((s + 0.5) / samples - 0.5));
    const px = rasterize(video, time, width, height).pixels;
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
