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

test('a copy of shared code is folded to one line, and made the shared code as it is again', async () => {
  const sc = await import('../src/storyboard/shared-code.ts');
  const shared = { kit: { about: 'a kit', code: 'const K = 2;', at: 0 } };
  const code = `${sc.sharedBlock('kit', { ...shared.kit, code: 'const K = 1;' })}\nfunction draw(c, s, d) {}`;
  assert.deepEqual(sc.sharedIn(code), ['kit']);
  const own = sc.ownCode(code);
  assert.ok(!own.includes('const K'), 'folded');
  assert.match(own, /^\/\/ ===== shared: kit \(1 lines/);
  assert.equal(sc.syncShared(own, shared), `${sc.sharedBlock('kit', shared.kit)}\nfunction draw(c, s, d) {}`);
  assert.equal(sc.syncShared(code, shared), sc.syncShared(own, shared), 'an old copy is made the shared code too');
  assert.equal(sc.sharedAt(code, code.indexOf('const K')), 'kit');
});

test('edits whose find is missing are left out and said why; the others are made', () => {
  const r = looks.applyTextEditsKeeping('a b c', [{ find: 'a', replace: 'A' }, { find: 'z', replace: '' }, { find: 'c', replace: 'C' }]);
  assert.equal(r.text, 'A b C');
  assert.equal(r.made, 2);
  assert.match(r.missed[0].error, /^Edit 2: its find is not in the code/);
});

test('shared code is kept once: scenes join it, a change reaches each, a scene\'s edit leaves it alone, and it is taken back', async () => {
  const doc = await store.readStoryboard(BOARD), look = canvasLook(doc), [a, b] = doc.scenes.map(s => s.id).filter(id => look.scenes[id]?.code.includes('function draw'));
  const made = await looks.editLook2DShared(BOARD, look.id, 'kit', { code: 'const SHARED_K = 1;\nfunction sharedK() { return SHARED_K; }', about: 'a test kit', join: [{ scene: a }, { scene: b }], change: 'Made' });
  assert.deepEqual(made.scenes.sort(), [a, b].sort());
  let l = canvasLook(made.doc);
  assert.ok(l.scenes[a].code.includes('const SHARED_K = 1;') && l.scenes[b].code.includes('const SHARED_K = 1;'));
  const joinedA = l.scenes[a].code;

  const changed = await looks.editLook2DShared(BOARD, look.id, 'kit', { edits: [{ find: 'SHARED_K = 1', replace: 'SHARED_K = 2' }], change: 'Two' });
  l = canvasLook(changed.doc);
  assert.ok(l.scenes[a].code.includes('const SHARED_K = 2;') && l.scenes[b].code.includes('const SHARED_K = 2;'), 'both scenes changed');
  assert.ok((l.scenes[b].earlier?.length ?? 0) <= (canvasLook(made.doc).scenes[b].earlier?.length ?? 0), 'a scene the shared code only syncs keeps no earlier drawing');
  assert.equal(l.shared!.kit.earlier![0].code.includes('SHARED_K = 1'), true);

  // The scene's own code is edited with its copy folded; a find in the copy is said to be shared.
  const head = l.scenes[a].code.slice(l.scenes[a].code.indexOf('function draw'), l.scenes[a].code.indexOf('function draw') + 14);
  const edited = await looks.editLook2DSceneCode(BOARD, look.id, a, [{ find: head, replace: `// own\n${head}` }, { find: 'SHARED_K = 2', replace: 'SHARED_K = 3' }]);
  assert.match(edited.missed![0], /shared code "kit".*edit_shared/);
  assert.ok(canvasLook(edited.doc).scenes[a].code.includes('// own\nfunction draw') && canvasLook(edited.doc).scenes[a].code.includes('const SHARED_K = 2;'));

  await looks.undoLook2DShared(BOARD, look.id, 'kit', { code: l.shared!.kit.code, was: made.doc.looks2d!.find(x => x.id === look.id)!.shared!.kit.code, scenes: [{ scene: b, code: l.scenes[b].code }] });
  l = canvasLook(await store.readStoryboard(BOARD));
  assert.ok(l.shared!.kit.code.includes('SHARED_K = 1'), 'the shared code is back');
  assert.ok(l.scenes[b].code.includes('const SHARED_K = 1;'), 'the scene still as the change left it is back');
  assert.notEqual(l.scenes[a].code, joinedA);
  await assert.rejects(looks.editLook2DShared(BOARD, look.id, 'kit', { edits: [{ find: 'SHARED_K = 1', replace: 'SHARED_K = ' }], change: 'Broken' }), (e: Error & { status?: number }) => e.status === 422);
});

test('earlier drawings that differ only in their copy of shared code are dropped when compacted', async () => {
  const doc = await store.readStoryboard(BOARD), look = canvasLook(doc), scene = Object.keys(look.shared ?? {}).length ? Object.keys(look.scenes).find(id => look.scenes[id].code.includes('shared: kit')) : undefined;
  if (!scene || !look.shared?.kit) return;
  const sc = look.scenes[scene], copy = (k: number) => sc.code.replace(/const SHARED_K = \d+;/, `const SHARED_K = ${k};`);
  await store.updateStoryboard(BOARD, d => ({ ...d!, looks2d: d!.looks2d!.map(l => l.id !== look.id ? l : { ...l, scenes: { ...l.scenes, [scene]: { ...sc, earlier: [{ code: copy(7), at: 1 }, { code: copy(8), at: 2 }, ...(sc.earlier ?? [])] } } }) }));
  const { dropped } = await looks.compactShared(BOARD, look.id, 'kit');
  assert.ok(dropped >= 2);
});
