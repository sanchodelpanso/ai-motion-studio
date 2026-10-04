// Close reading of one region: reference | WebGL | heat map, enlarged without smoothing.
// Run: node --import tsx experiments/webgl-looks/inspect.ts <case> <x,y,w,h> [zoom=4] [time=0] [yaw,elevation]
// Writes experiments/webgl-looks/.work/inspect-<case>-<x>-<y>.png
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { openLab, root, savePng } from './harness.ts';

const [id, rectArg, zoomArg, timeArg, inspectArg] = process.argv.slice(2);
if (!id || !rectArg) throw new Error('usage: inspect.ts <case> <x,y,w,h> [zoom] [time] [yaw,elevation]');
const rect = rectArg.split(',').map(Number);
const inspect = inspectArg ? { yawDeg: Number(inspectArg.split(',')[0]), elevationDeg: Number(inspectArg.split(',')[1]) } : undefined;
const lab = await openLab();
try {
  const png = await lab.call<string>('crop', id, { time: Number(timeArg ?? 0), rect, zoom: Number(zoomArg ?? 4), inspect });
  const dir = path.join(root, 'experiments/webgl-looks/.work');
  mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `inspect-${id}-${rect[0]}-${rect[1]}.png`);
  savePng(file, png);
  console.log(path.relative(root, file));
  if (lab.errors.length) console.log(lab.errors.join('\n'));
} finally {
  await lab.close();
}
