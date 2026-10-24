// Changes made by hand, with no model run, that the chat makes through the API: a look's style and a scene's drawing
// edited (checked, the earlier one kept), and the plan's shape revised (one revision, laid out as a regenerated plan).
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { copyFile, mkdir, mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { StoryboardDoc } from '../src/storyboard/types.ts';

const BOARD = 'every-ai-model-explained';
let data: string, looks: typeof import('../tools/look2d/looks.ts'), plan: typeof import('../tools/plan-regenerate.ts'), store: typeof import('../tools/storyboard-store.ts');

before(async () => {
  data = await mkdtemp(path.join(os.tmpdir(), 'hand-edits-'));
  process.env.CS_MOTION_DATA = data;
  await mkdir(path.join(data, 'storyboards'), { recursive: true });
  await copyFile(new URL(`../storyboards/${BOARD}.json`, import.meta.url), path.join(data, 'storyboards', `${BOARD}.json`));
  looks = await import('../tools/look2d/looks.ts');
  plan = await import('../tools/plan-regenerate.ts');
  store = await import('../tools/storyboard-store.ts');
});
after(() => rm(data, { recursive: true, force: true }));

const canvasLook = (doc: StoryboardDoc) => doc.looks2d!.find(l => l.id === doc.look2d && !l.graph && l.style.trim())!;

test('edits are made in order, each find found exactly once', () => {
  assert.deepEqual(looks.applyTextEdits('a b c', [{ find: 'b', replace: 'B' }, { find: 'B c', replace: 'x' }]), { text: 'a x' });
  assert.match((looks.applyTextEdits('a b', [{ find: 'z', replace: '' }]) as { error: string }).error, /Edit 1: its find is not in the code/);
  assert.match((looks.applyTextEdits('a a', [{ find: 'a', replace: 'b' }]) as { error: string }).error, /more than once/);
});

test('a look\'s style edited by hand is kept with the one it replaced; one that breaks it is refused', async () => {
  const doc = await store.readStoryboard(BOARD), look = canvasLook(doc), head = look.style.slice(0, 40);
  const edited = canvasLook(await looks.editLook2DStyle(BOARD, look.id, 'A note at the top', [{ find: head, replace: `// by hand\n${head}` }]));
  assert.ok(edited.style.startsWith('// by hand\n'));
  assert.equal(edited.earlierStyles![0].style, look.style);
  assert.equal(edited.earlierStyles![0].change, 'A note at the top');
  await assert.rejects(looks.editLook2DStyle(BOARD, look.id, 'Broken', undefined, 'const P = ;'), (e: Error & { status?: number }) => e.status === 422);
  assert.equal(canvasLook(await store.readStoryboard(BOARD)).style, edited.style, 'nothing changed');
});

test('a scene\'s drawing edited by hand keeps the one it replaced and what it was drawn for', async () => {
  const doc = await store.readStoryboard(BOARD), look = canvasLook(doc), scene = Object.keys(look.scenes)[0], was = look.scenes[scene];
  const { doc: after, warnings } = await looks.editLook2DSceneCode(BOARD, look.id, scene, undefined, `// by hand\n${was.code}`);
  const now = canvasLook(after).scenes[scene];
  assert.ok(now.code.startsWith('// by hand\n'));
  assert.equal(now.earlier![0].code, was.code);
  assert.equal(now.hash, was.hash);
  assert.ok(Array.isArray(warnings));
  await assert.rejects(looks.editLook2DSceneCode(BOARD, look.id, scene, [{ find: 'function draw(', replace: 'function nodraw(' }]), (e: Error & { status?: number }) => e.status === 422);
  await assert.rejects(looks.editLook2DSceneCode(BOARD, look.id, scene, [{ find: 'not in the code at all', replace: '' }]), (e: Error & { status?: number }) => e.status === 400);
});

test('the plan\'s shape revised by hand is one revision; one written against an older revision is refused', async () => {
  const doc = await store.readStoryboard(BOARD), n = doc.review?.revision ?? 0, [, gone, next] = doc.scenes;
  const { doc: after, changes } = await plan.reviseByHand(BOARD, { revision: n, note: 'Cut the second scene.', drop: [gone.id] });
  assert.equal(after.review?.revision, n + 1);
  assert.ok(changes > 0);
  assert.ok(!after.scenes.some(s => s.id === gone.id));
  // The scenes after it keep their length and move up.
  const moved = after.scenes.find(s => s.id === next.id)!;
  assert.equal(Math.round((moved.end - moved.start) * 1000), Math.round((next.end - next.start) * 1000));
  assert.equal(moved.start, after.scenes[1].start);
  await assert.rejects(plan.reviseByHand(BOARD, { revision: n, note: 'Stale.', drop: [next.id] }), (e: Error & { status?: number }) => e.status === 409);
});

test('a hand edit says whether the cut is connected, and marks the comments it carries out done', async () => {
  const doc = await store.readStoryboard(BOARD), look = canvasLook(doc);
  const scene = doc.scenes.find((s, i) => i > 0 && look.scenes[s.id])!.id, code = look.scenes[scene].code;
  const n = Math.max(0, ...(doc.sequence?.notes ?? []).map(x => x.n)) + 1;
  await store.updateStoryboard(BOARD, d => ({ ...d!, sequence: { ...d!.sequence!, notes: [...(d!.sequence?.notes ?? []), { id: 'handnote1', n, start: 0, end: 1, text: 'Open on the scene before.', at: 1 }] } }));
  const joined = await looks.editLook2DSceneCode(BOARD, look.id, scene, [{ find: 'function draw(', replace: '// joined\nfunction draw(' }], undefined, { cut: true, notes: [n], change: 'opened on the scene before' });
  assert.equal(canvasLook(joined.doc).scenes[scene].connected, true);
  assert.deepEqual(joined.doc.sequence!.notes!.find(x => x.n === n)!.done?.reply, `In 2D, ${look.name}: opened on the scene before.`);
  // Edits keep what was so; whole code is not connected unless it says so.
  const edited = await looks.editLook2DSceneCode(BOARD, look.id, scene, [{ find: '// joined\n', replace: '' }]);
  assert.equal(canvasLook(edited.doc).scenes[scene].connected, true);
  const whole = await looks.editLook2DSceneCode(BOARD, look.id, scene, undefined, code);
  assert.equal(canvasLook(whole.doc).scenes[scene].connected, undefined);
  await assert.rejects(looks.editLook2DSceneCode(BOARD, look.id, scene, undefined, code, { notes: [n + 99] }), (e: Error & { status?: number }) => e.status === 400);
  await assert.rejects(looks.editLook2DSceneCode(BOARD, look.id, doc.scenes[0].id, undefined, code, { cut: true }), (e: Error & { status?: number }) => e.status === 400);
});

test('a hand edit keeps the drawing\'s clock: the code it replaces was mapped onto the voice, and so is the new code', async () => {
  const { codeKey } = await import('../src/storyboard/voice-timing.ts');
  const { durationOf } = await import('../src/storyboard/types.ts');
  const doc = await store.readStoryboard(BOARD), look = canvasLook(doc), scene = Object.keys(look.scenes)[0], was = look.scenes[scene].code;
  const d = durationOf(doc.scenes.find(s => s.id === scene)!);
  const clock = { code: codeKey(was), duration: d + 4, points: [[0, 0], [d + 4, d]] as [number, number][] };
  await store.updateStoryboard(BOARD, x => ({ ...x!, scenes: x!.scenes.map(s => (s.id === scene ? { ...s, visualClocks: [clock] } : s)) }));
  const { doc: after } = await looks.editLook2DSceneCode(BOARD, look.id, scene, undefined, `// timed\n${was}`);
  const clocks = after.scenes.find(s => s.id === scene)!.visualClocks!;
  assert.deepEqual(clocks.find(c => c.code === codeKey(`// timed\n${was}`)), { ...clock, code: codeKey(`// timed\n${was}`) });
  assert.ok(clocks.some(c => c.code === clock.code));
});

test('a hand edit after the scene was retimed drops a clock that stops short of it: the new code is timed to the scene as it is', async () => {
  const { codeKey } = await import('../src/storyboard/voice-timing.ts');
  const { durationOf } = await import('../src/storyboard/types.ts');
  const doc = await store.readStoryboard(BOARD), look = canvasLook(doc);
  const scene = doc.scenes.filter(s => look.scenes[s.id]).at(-1)!.id, was = look.scenes[scene].code;
  const short = durationOf(doc.scenes.find(s => s.id === scene)!) - 3;
  const clock = { code: codeKey(was), duration: short, points: [[0, 0], [short, short]] as [number, number][] };
  await store.updateStoryboard(BOARD, x => ({ ...x!, scenes: x!.scenes.map(s => (s.id === scene ? { ...s, visualClocks: [clock] } : s)) }));
  const { doc: after } = await looks.editLook2DSceneCode(BOARD, look.id, scene, undefined, `// retimed\n${was}`);
  assert.ok(!after.scenes.find(s => s.id === scene)!.visualClocks!.some(c => c.code === codeKey(`// retimed\n${was}`)));
});
