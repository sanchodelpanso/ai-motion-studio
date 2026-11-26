// The aperture lesson's camera at each step's rest, from the take (the lesson API's build of it), as eye, target, up
// and vertical fov in the toy town's own frame (mm, the town's node at z +220 taken off): what the Blender diorama is
// laid out and checked against. Writes showcases/photography/v2/views.json.
//   node --import tsx showcases/photography/v2/views.ts
import { writeFileSync } from 'node:fs';
import { evaluate } from '../../../src/mg/evaluate.ts';
import { solveTiming } from '../../../src/mg/time.ts';
import { KIT_DEFS } from '../../../src/mg/kit.ts';

const res = await fetch('http://127.0.0.1:5173/api/storyboards/demystifying-aperture/lesson');
const lesson = await res.json() as { steps: { id: string; at: number }[]; stage: { scene: { seq: any; defs: any } } };
const seq = lesson.stage.scene.seq, env = { timing: solveTiming(seq), defs: { ...KIT_DEFS, ...lesson.stage.scene.defs } };
const town = seq.instances.find((i: any) => i.id === 'town')?.at ?? { x: 0, y: 0, z: 0 };
const out: Record<string, unknown> = {};
for (const s of lesson.steps) {
  const f = evaluate(seq, s.at, env as any) as any, v = f.view3d as number[];
  const loc = (x: number, y: number, z: number) => [+(x - (town.x ?? 0)).toFixed(1), +(y - (town.y ?? 0)).toFixed(1), +(z - (town.z ?? 0)).toFixed(1)];
  out[s.id] = { at: s.at, eye: loc(v[0], v[1], v[2]), target: loc(v[3], v[4], v[5]), fov: v[6], up: f.up3d };
}
writeFileSync(new URL('./views.json', import.meta.url), JSON.stringify(out, null, 1));
console.log(JSON.stringify(out, null, 0));
