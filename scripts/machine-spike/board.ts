// The spike's board: a copy of every-ai-model-explained-2 whose Engine chapter is drawn as scene graphs on the
// token engine, once in each scene graph look the scenes were written for (docs/machine-plan.md, M-12 phase 0): the
// same machine and scenes, skinned three ways. The video's look is the riso one; any other is a try to switch to
// (2D tab: choose it, Switch without drawing). Re-run after a change to the machine or the scenes: it rewrites the
// machine looks and leaves the rest of the copy, and which look the video is in, as they are.
// node --import tsx scripts/machine-spike/board.ts
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { contentHash, contentParts } from '../../src/storyboard/content-hash.ts';
import { compileMachine } from '../../src/machine/compile.ts';
import { currentMachine } from '../../src/machine/types.ts';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const FROM = 'every-ai-model-explained-2', ID = `${FROM}-machine`;
/** Each scene graph look: its id on the board, and the library look it is the graph version of. */
const LOOKS: Record<string, { id: string; library: string; version: string }> = {
  'two-ink-riso-v1': { id: 'machinespike1', library: 'two-ink-riso', version: 'v1' },
  'white-blue-isomentrics-v1': { id: 'machinespikewb', library: 'white-blue-isomentrics', version: 'v1' },
  'futuristic-v2-v2': { id: 'machinespikefx', library: 'futuristic-v2', version: 'v2' },
  'penil-drawing-v1': { id: 'machinespikepen', library: 'penil-drawing', version: 'v1' },
};
const scenesDir = path.join(ROOT, 'renders/machine-spike/scenes');
const read = (p: string) => JSON.parse(readFileSync(path.join(ROOT, p), 'utf8'));

const target = path.join(ROOT, 'storyboards', `${ID}.json`);
const doc = existsSync(target) ? JSON.parse(readFileSync(target, 'utf8')) : { ...read(`storyboards/${FROM}.json`), id: ID, title: `${read(`storyboards/${FROM}.json`).title} · machine spike` };

const prefab = compileMachine(currentMachine(read('library/machines/token-engine.json')));
const now = Date.now(), made: Record<string, unknown>[] = [];
for (const [graph, { id: lookId, library, version }] of Object.entries(LOOKS)) {
const dir = path.join(scenesDir, graph);
if (!existsSync(dir)) continue;
const lib = read(`library/looks/${library}.json`), lv = lib.versions.find((x: { id: string }) => x.id === version);
const scenes: Record<string, unknown> = {};
for (const f of readdirSync(dir).filter(f => f.endsWith('.json'))) {
  const sg = JSON.parse(readFileSync(path.join(dir, f), 'utf8')), s = doc.scenes.find((x: { id: string }) => x.id === sg.id);
  if (!s) throw new Error(`no scene ${sg.id} on the board`);
  const d = Math.round((s.end - s.start) * 1000) / 1000;
  if (Math.abs(d - sg.duration) > 0.01) throw new Error(`${sg.id}: the scene graph runs ${sg.duration} s, the scene ${d} s`);
  scenes[sg.id] = { code: JSON.stringify(sg), hash: contentHash(s), at: now, drawnFor: contentParts(s), run: 'machine-spike' };
}
made.push({
  id: lookId, name: `${lib.name} · token engine`, library: { look: library, version },
  notes: lv.notes, refs: [...lv.refs], ...(lv.spec && { spec: lv.spec }), staging: 'free', style: '',
  graph: { from: graph, at: now, theme: read(`library/sg/looks/${graph}/theme.json`), kit: read('library/sg/kit.json'), objects: { 'machine:token-engine': prefab } },
  scenes, at: now, engine: 'hand', model: 'phase 0 (by hand)',
});
console.log(lookId, graph, Object.keys(scenes));
}
const ids = new Set(made.map(l => l.id as string));
doc.looks2d = [...made, ...(doc.looks2d ?? []).filter((l: { id: string }) => !ids.has(l.id))];
if (!ids.has(doc.look2d)) doc.look2d = 'machinespike1';
// The chapter plays in whichever machine look is the video's: no scene of it keeps a look of its own.
const chapter = Object.keys((made[0]?.scenes ?? {}) as object);
doc.sceneLooks = Object.fromEntries(Object.entries(doc.sceneLooks ?? {}).filter(([scene]) => !chapter.includes(scene)));
writeFileSync(target, JSON.stringify(doc, null, 2) + '\n');
console.log('wrote', target, 'the video in', doc.look2d);
