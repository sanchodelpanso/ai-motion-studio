// The studio's chat (docs/chat-plan.md) without a model: its @references, the check that a request put to the
// creator is a route the app has, assets copied between storyboards, the index the chat reads, and a turn whose
// engine answers from a script while its tools write what they did, which ends in the chat as one answer with its
// steps, pictures, changes and requests.
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readdir, readFile, writeFile } from 'node:fs/promises';
import JSZip from 'jszip';
import { existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import { png } from './support/png.ts';

const tmp = await mkdtemp(path.join(os.tmpdir(), 'chat-'));
process.env.CS_MOTION_DATA = tmp;
process.env.CS_MOTION_CHATS = path.join(tmp, 'chats');
const { findChatRefs } = await import('../src/chat/refs.ts');
const { titleOf, timeText, parseTime } = await import('../src/chat/types.ts');
const { routeDocs, routePatterns, requestTypes, typeDefs } = await import('../tools/chat/routes.ts');
const { copyAssets } = await import('../tools/asset-job.ts');
const { describeRef, search, catalog, refOptions } = await import('../tools/chat/index.ts');
const { runTurn, labelOf } = await import('../tools/chat/turn.ts');
const { addEffect, compactChat, keepText, readChat, readTurn, writeChat } = await import('../tools/chat/store.ts');
const { clipSheet, readAttached } = await import('../tools/chat/files.ts');
const { isAnimatedPicture } = await import('../src/chat/types.ts');
const { undo } = await import('../tools/vite-chat.ts');
const { editPlan } = await import('../tools/plan-review.ts');
const { readStoryboard } = await import('../tools/storyboard-store.ts');

// Two storyboards made from a small real one: the first has a logo with its file, credit, search results and earlier files.
const real = JSON.parse(await readFile(new URL('../storyboards/one-step-or-every-step.json', import.meta.url), 'utf8'));
const [s0, s1] = real.scenes as { id: string; title: string }[];
const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10"/></svg>';
const file = { src: 'scenes/assets/src-board/acme-logo-x1.svg', mime: 'image/svg+xml', width: 10, height: 10, bytes: svg.length, how: 'picked', at: 1, credit: { source: 'commons', title: 'Acme logo', license: 'CC0' } };
await mkdir(path.join(tmp, 'storyboards'), { recursive: true });
await mkdir(path.join(tmp, 'scenes', 'assets', 'src-board'), { recursive: true });
await writeFile(path.join(tmp, file.src), svg);
const logo = { id: 'acme-logo', name: 'Acme logo', kind: 'logo', description: 'Acme\'s mark', scenes: [s0.id], format: 'svg', query: 'acme logo', status: 'accepted', by: 'model', at: 1, file,
  candidates: [{ id: 'c1', url: 'https://example.com/a.svg', source: 'commons', title: 'Acme' }], earlier: [{ ...file, src: 'scenes/assets/src-board/acme-logo-x0.svg' }] };
await writeFile(path.join(tmp, 'storyboards', 'src-board.json'), JSON.stringify({ ...real, id: 'src-board', title: 'Source board', assets: [logo] }));
await writeFile(path.join(tmp, 'storyboards', 'dst-board.json'), JSON.stringify({ ...real, id: 'dst-board', title: 'Destination board', assets: [] }));

test('references: storyboards, scenes, assets, stretches of the timeline, machines and looks', () => {
  const refs = findChatRefs('Bring @board:src-board/assets into @board:dst-board, see @board:dst-board/intro and @t:2:14-2:40. Also @board:x/t:65-90.5, @machine:token-engine, @two-ink-riso-v1/v2/the-gate and me@mail.com.');
  assert.deepEqual(refs.map(r => r.kind), ['assets', 'board', 'scene', 'range', 'range', 'machine', 'look']);
  assert.deepEqual(refs[3], { kind: 'range', raw: '@t:2:14-2:40', from: 134, to: 160 });
  assert.equal((refs[4] as { board?: string }).board, 'x');
  assert.equal((refs[4] as { to: number }).to, 90.5);
  assert.equal((refs[6] as { app?: string }).app, 'the-gate');
  // A sentence's full stop is not part of a reference; a single moment is a stretch with no length.
  assert.deepEqual(findChatRefs('At @t:1:05.'), [{ kind: 'range', raw: '@t:1:05', from: 65, to: 65 }]);
  assert.equal(parseTime('1:02:03'), 3723);
  assert.ok(Number.isNaN(parseTime('a:b')));
  assert.equal(timeText(134.5), '2:14.5');
  assert.equal(timeText(65), '1:05');
  assert.equal(titleOf('Copy the logos from @board:every-ai-model-explained into this one'), 'Copy the logos from every-ai-model-explained into this one');
});

test('a request put to the creator must be a route the app documents', async () => {
  const routes = routePatterns(await routeDocs()), has = (p: string) => routes.some(r => r.test(p));
  for (const p of ['/api/storyboards/b/look2d', '/api/storyboards/b/look2d/delete', '/api/storyboards/b/assets/change', '/api/storyboards/b/assets/copy', '/api/storyboards/b/thumbnails/delete', '/api/animatics/start', '/api/library/machines/m/revise', '/api/storyboards/b/regenerate', '/api/storyboards/b/regenerate/keep']) assert.ok(has(p), p);
  for (const p of ['/api/board/b/looks/x', '/api/storyboards/b/look2d/redraw-everything', '/api/nothing']) assert.ok(!has(p), p);
});

test('the routes a request names come with the request\'s shape, as the code defines it', async () => {
  const lines = (await routeDocs()).flatMap(d => d.lines).filter(l => l.includes('/look2d'));
  assert.ok(requestTypes(lines).includes('Look2DRequest'));
  const [def] = await typeDefs(['Look2DRequest']);
  assert.match(def, /^\/\/ src\/storyboard\/api\.ts\nexport interface Look2DRequest \{/);
  assert.match(def, /look\?: string;[\s\S]*staging\?: 'free' \| 'keep';[\s\S]*scenes: string\[\];/);
  assert.deepEqual(await typeDefs(['NoSuchRequest']), []);
  // A change of the plan's shape: the planner's run, with notes: false for the creator's instructions alone.
  const plan = (await routeDocs()).flatMap(d => d.lines).filter(l => l.includes('/regenerate'));
  assert.ok(requestTypes(plan).includes('RegenerateRun'));
  assert.match((await typeDefs(['RegenerateRun']))[0], /extra\?: string; notes\?: boolean; chapters\?: string\[\]/);
  // The brief's limit, as the chat is told it, is the one the app holds it to.
  const { CHAT_GUIDE } = await import('../tools/chat/prompt.ts'), { MAX_EXTRA_CHARS } = await import('../src/storyboard/regenerate.ts');
  assert.ok(MAX_EXTRA_CHARS >= 6000);
  assert.match(CHAT_GUIDE, new RegExp(`The brief \\(at most ${MAX_EXTRA_CHARS} characters`));
});

test('assets are copied with their files and credits, onto the scenes of the other storyboard', async () => {
  const r = await copyAssets('dst-board', 'src-board', [{ id: 'acme-logo', scenes: [s1.id, 'no-such-scene'] }, { id: 'missing', scenes: [] }]);
  assert.deepEqual(r.copied, [{ from: 'acme-logo', id: 'acme-logo' }]);
  assert.equal(r.skipped.length, 1);
  const a = r.doc.assets!.find(x => x.id === 'acme-logo')!;
  assert.deepEqual(a.scenes, [s1.id]);
  assert.equal(a.file!.src, 'scenes/assets/dst-board/acme-logo-x1.svg');
  assert.equal(a.file!.credit?.license, 'CC0');
  assert.equal(a.candidates, undefined);
  assert.equal(a.earlier, undefined);
  assert.equal(await readFile(path.join(tmp, a.file!.src), 'utf8'), svg);
  // Copied again, it is left alone.
  const again = await copyAssets('dst-board', 'src-board', [{ id: 'acme-logo', scenes: [] }]);
  assert.equal(again.copied.length, 0);
  assert.match(again.skipped[0], /has it already/);
  await assert.rejects(copyAssets('src-board', 'src-board', [{ id: 'acme-logo' }]), /another storyboard/);
});

test('the index: a catalog of everything, search by words, and each thing read by its reference', async () => {
  const all = await catalog();
  assert.match(all, /src-board "Source board"/);
  assert.match(all, /dst-board "Destination board": .*1 assets/);
  assert.match(await search(s1.title), new RegExp(`@board:(src|dst)-board/${s1.id}`));
  const scene = await describeRef(findChatRefs(`@board:dst-board/${s1.id}`)[0]);
  assert.match(scene, new RegExp(`Scene 2 of ${real.scenes.length}`));
  assert.match(scene, /Narration \(part id: words\)/);
  assert.match(scene, /Assets it shows: acme-logo/);
  assert.match(await describeRef(findChatRefs('@board:src-board/assets')[0]), /acme-logo "Acme logo" \(logo, svg, accepted/);
  assert.match(await describeRef(findChatRefs('@t:0:01-0:03')[0], 'dst-board'), new RegExp(`### ${s0.id}`));
  assert.match(await describeRef(findChatRefs('@board:nope')[0]).catch(e => (e as Error).message), /No storyboard "nope"/);
  assert.equal(labelOf('edit_scene', { board: 'b', scene: 's', edit: { title: 'x', narration: [] } }), 'edit @board:b/s (title, narration)');
});

test('a perspective by reference: parsed apart from looks, read with how canvas code draws it, listed, offered and searched', async () => {
  const refs = findChatRefs('Redraw it as @perspective:x-ray, then try @perspective:isometric.');
  assert.deepEqual(refs, [{ kind: 'perspective', raw: '@perspective:x-ray', perspective: 'x-ray' }, { kind: 'perspective', raw: '@perspective:isometric', perspective: 'isometric' }]);
  assert.equal(titleOf('Show @perspective:top-down here'), 'Show top-down here');
  const read = await describeRef(refs[0]);
  assert.match(read, /"x-ray see-through"/);
  assert.match(read, /In 2D canvas code: /);
  assert.match(read, /"perspective": "x-ray see-through"/);
  assert.match(await describeRef(findChatRefs('@perspective:fisheye')[0]), /no such perspective\. The perspectives are isometric, /);
  assert.match(await catalog(), /PERSPECTIVES.*\n- camera: isometric \(isometric diorama\)/);
  assert.ok((await refOptions()).some(o => o.ref === '@perspective:cutaway' && o.kind === 'perspective'));
  assert.match(await search('exploded'), /@perspective:exploded \(perspective\)/);
});

test('a turn ends in the chat as one answer, with its steps, pictures, changes and requests', async () => {
  const at = Date.now();
  await writeChat({ id: 'test-chat-1', scope: 'dst-board', title: 'Test', at, updated: at, engine: { engine: 'claude', model: 'opus', effort: 'medium' }, approvals: [], changes: [], cost: 0.5,
    messages: [{ id: 'm1', role: 'user', at, text: `Tighten @board:dst-board/${s1.id} and draw how it could look`, context: { page: 'storyboard', board: 'dst-board', scene: s1.id, time: 12 } }] });
  let seen = { system: '', prompt: '' };
  const turn = await runTurn({
    scope: 'dst-board', chat: 'test-chat-1', turn: 'turn-1',
    run: async ({ system, prompt, onEvent }) => {
      seen = { system, prompt };
      onEvent({ type: 'tool', name: 'read', arguments: { ref: `@board:dst-board/${s1.id}` } });
      onEvent({ type: 'result', name: 'read', ok: true, summary: 'the scene', detail: '', images: 0 });
      onEvent({ type: 'tool', name: 'sketch', arguments: { title: 'A sketch' } });
      // What the tool server writes as it works.
      await addEffect('dst-board', 'test-chat-1', 'turn-1', { type: 'part', part: { type: 'image', at: Date.now(), src: '/scenes/assets/dst-board/sketch.png', caption: 'A sketch', board: 'dst-board', asset: 'a-sketch' } });
      await addEffect('dst-board', 'test-chat-1', 'turn-1', { type: 'change', change: { id: 'c1', turn: 'turn-1', at: Date.now(), board: 'dst-board', what: 'Sketch added', undo: { kind: 'assets', remove: ['a-sketch'] } } });
      await addEffect('dst-board', 'test-chat-1', 'turn-1', { type: 'approval', approval: { id: 'a1', turn: 'turn-1', at: Date.now(), title: 'Redraw it', method: 'POST', path: '/api/storyboards/dst-board/look2d', status: 'waiting' } });
      onEvent({ type: 'result', name: 'sketch', ok: true, summary: 'saved', detail: '', images: 1 });
      return { text: 'Drew it; the redraw waits for your OK.', cost: 0.25 };
    },
  });
  assert.equal(turn.phase, 'done');
  assert.match(seen.system, /THE STORYBOARD THIS CHAT IS ON: @board:dst-board/);
  assert.match(seen.system, /THE CATALOG/);
  assert.match(seen.system, /"engine": "claude", "model": "opus", "effort": "medium"/);
  assert.match(seen.prompt, /## Where the creator is\nThey wrote this on the storyboard @board:dst-board, with scene .* selected, the playhead at 0:12/);
  assert.match(seen.prompt, new RegExp(`## What their references point to[\\s\\S]*"${s1.title}"`));
  const chat = await readChat('dst-board', 'test-chat-1'), answer = chat.messages.at(-1)!;
  assert.equal(answer.role, 'assistant');
  assert.equal(answer.text, 'Drew it; the redraw waits for your OK.');
  assert.deepEqual(answer.parts!.map(p => (p.type === 'tool' ? `${p.label} ${p.ok}` : `image ${p.asset}`)), [`read @board:dst-board/${s1.id} true`, 'sketch "A sketch" true', 'image a-sketch']);
  assert.deepEqual(chat.approvals.map(a => [a.id, a.status]), [['a1', 'waiting']]);
  assert.deepEqual(chat.changes.map(c => c.id), ['c1']);
  assert.equal(chat.cost, 0.75);
  assert.equal((await readTurn('dst-board', 'test-chat-1'))!.phase, 'done');

  // A second message: the conversation so far is in its prompt, and a failed run still answers, with why.
  await writeChat({ ...chat, messages: [...chat.messages, { id: 'm2', role: 'user', at: Date.now(), text: 'And the next one?' }] });
  const failed = await runTurn({ scope: 'dst-board', chat: 'test-chat-1', turn: 'turn-2', run: async ({ prompt }) => { seen.prompt = prompt; throw new Error('Out of allowance.'); } });
  assert.equal(failed.phase, 'failed');
  assert.match(seen.prompt, /## The conversation so far[\s\S]*### You\nDrew it[\s\S]*## Waiting for the creator's OK\n- "Redraw it"/);
  const after = await readChat('dst-board', 'test-chat-1');
  assert.equal(after.messages.at(-1)!.error, 'Out of allowance.');
  assert.ok(!existsSync(path.join(tmp, 'storyboards', 'test-chat-1.json')));

  // An answer written in several blocks (a review, then the questions, then a line under them) is all of them, in
  // order: the engine's final text is only its last block, and the end's again
  await writeChat({ ...after, id: 'test-chat-blocks', messages: [{ id: 'b1', role: 'user', at: Date.now(), text: 'Review the style.' }] });
  await runTurn({ scope: 'dst-board', chat: 'test-chat-blocks', turn: 'turn-b', run: async ({ onEvent }) => {
    onEvent({ type: 'text', text: 'My view: hold the next chapters.' });
    onEvent({ type: 'tool', name: 'ask', arguments: { questions: [] } });
    onEvent({ type: 'text', text: 'The two questions are under this answer.' });
    onEvent({ type: 'done', reason: 'answered', text: 'The two questions are under this answer.' });
    return { text: 'The two questions are under this answer.' };
  } });
  assert.equal((await readChat('dst-board', 'test-chat-blocks')).messages.at(-1)!.text, 'My view: hold the next chapters.\n\nThe two questions are under this answer.');
});

test('taking back a scene edit puts the scene back exactly, cue times and the scenes after it included', async () => {
  const before = await readStoryboard('dst-board'), scene = before.scenes[1], spoken = scene.narration.find(n => 'say' in n)!;
  // A longer sentence in a longer scene: its anchored cues are worked out again, and every scene after it moves.
  const edit = { narration: scene.narration.map(n => (n.id === spoken.id ? { ...n, say: `${(n as { say: string }).say} And then it said a great deal more, for a long while, about very little.` } : n)), duration: Math.round((scene.end - scene.start + 3) * 10) / 10 };
  const { doc } = await editPlan('dst-board', { parent: before.review?.revision ?? 0, scene: scene.id, edit, author: 'creator' });
  assert.notEqual(doc.duration, before.duration);
  const after = doc.scenes.find(s => s.id === scene.id)!;
  await undo({ id: 'u1', turn: 't', at: Date.now(), board: 'dst-board', what: 'test', undo: { kind: 'scene', scene: scene.id, edit: { narration: scene.narration }, was: scene, after } });
  const back = await readStoryboard('dst-board');
  assert.deepEqual(back.scenes, before.scenes);
  assert.equal(back.duration, before.duration);
  assert.equal(back.review!.revision, (before.review?.revision ?? 0) + 2);
});

test('the chat\'s pictures shown as a scene\'s stills, and taken back to what the scene had', async () => {
  const { setSceneStills } = await import('../tools/stills-store.ts');
  const dir = path.join(tmp, 'renders', 'stills', 'dst-board');
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, `${s0.id}-chat-0-x.jpg`), 'jpeg');
  const mine = { frames: [{ t: 0, file: `${s0.id}-chat-0-x.jpg`, prompt: 'A sketch' }], hash: 'h', at: 1, model: 'chat', writer: 'chat' };
  await assert.rejects(setSceneStills('dst-board', s0.id, { ...mine, frames: [{ t: 0, file: 'nope.jpg', prompt: '' }] }), /No still "nope.jpg"/);
  const r = await setSceneStills('dst-board', s0.id, mine);
  assert.equal(r.was, null);
  assert.deepEqual(r.doc.stills!.scenes[s0.id], mine);
  await undo({ id: 'u2', turn: 't', at: Date.now(), board: 'dst-board', what: 'test', undo: { kind: 'stills', scene: s0.id, was: r.was } });
  assert.equal((await readStoryboard('dst-board')).stills!.scenes[s0.id], undefined);
});

test('one asset by reference: on the storyboard the chat is on, or another\'s; described, and offered as you type', async () => {
  assert.deepEqual(findChatRefs('make @asset:acme-logo darker, like @board:src-board/asset:acme-logo.').map(r => [r.kind, (r as { board?: string }).board, (r as { asset?: string }).asset]),
    [['asset', undefined, 'acme-logo'], ['asset', 'src-board', 'acme-logo']]);
  const here = await describeRef(findChatRefs('@asset:acme-logo')[0], 'dst-board');
  assert.match(here, /^## @board:dst-board\/asset:acme-logo: "Acme logo", an asset of "Destination board"/);
  assert.match(here, new RegExp(`Scenes it is for: ${s1.id} \\(2 "`));
  assert.match(here, /pic\(c, 'acme-logo', x, y, w, h\)/);
  assert.match(await describeRef(findChatRefs('@asset:nope')[0], 'dst-board'), /has no asset "nope"\. Its assets: acme-logo/);
  assert.match(await describeRef(findChatRefs('@asset:acme-logo')[0]), /needs a storyboard/);
  assert.ok((await refOptions()).some(o => o.ref === '@board:src-board/asset:acme-logo' && o.kind === 'asset'));
});

test('stills saved as a version, shown again later, the set shown before kept; a version deleted takes only its own copies', async () => {
  const { setSceneStills, saveStillsVersion, useStillsVersion, renameStillsVersion, removeStillsVersion } = await import('../tools/stills-store.ts');
  const { shownVersion } = await import('../src/storyboard/stills-versions.ts');
  const dir = path.join(tmp, 'renders', 'stills', 'dst-board'), has = (f: string) => existsSync(path.join(dir, f));
  await writeFile(path.join(dir, 'a.jpg'), 'A'); await writeFile(path.join(dir, 'b.jpg'), 'B');
  const set = (file: string, prompt: string, at: number) => setSceneStills('dst-board', s0.id, { frames: [{ t: 0, file, prompt }], hash: 'h', at, model: 'chat' });
  await set('a.jpg', 'Set A', 1);
  const first = await saveStillsVersion('dst-board', 'Set A');
  const copy = first.version.stills.scenes[s0.id].frames[0].file;
  assert.match(copy, /^a__v[a-z0-9]+\.jpg$/);
  assert.equal(await readFile(path.join(dir, copy), 'utf8'), 'A');
  assert.equal(shownVersion(first.doc.stills, first.doc.stillsVersions)?.name, 'Set A');
  await assert.rejects(saveStillsVersion('dst-board'), /saved already, as “Set A”/);

  // Another set, unsaved; showing Set A again saves it first, and Set A comes back as copies of its pictures.
  await set('b.jpg', 'Set B', 2);
  const back = await useStillsVersion('dst-board', first.version.id);
  assert.equal(back.kept?.name, 'Before “Set A”');
  const shown = back.doc.stills!.scenes[s0.id].frames[0];
  assert.equal(shown.prompt, 'Set A');
  assert.match(shown.file, /^a__r[a-z0-9]+\.jpg$/);
  assert.equal(await readFile(path.join(dir, shown.file), 'utf8'), 'A');
  assert.equal(shownVersion(back.doc.stills, back.doc.stillsVersions)?.id, first.version.id);
  assert.deepEqual(back.doc.stillsVersions!.map(v => v.name), ['Before “Set A”', 'Set A']);
  // Shown again while it is shown: nothing more is saved.
  assert.equal((await useStillsVersion('dst-board', first.version.id)).kept, undefined);

  const renamed = await renameStillsVersion('dst-board', back.kept!.id, 'Set B');
  assert.equal(renamed.stillsVersions![0].name, 'Set B');
  const bCopy = renamed.stillsVersions![0].stills.scenes[s0.id].frames[0].file;
  const after = await removeStillsVersion('dst-board', back.kept!.id);
  assert.deepEqual(after.stillsVersions!.map(v => v.name), ['Set A']);
  assert.ok(!has(bCopy) && has(copy) && has(shown.file) && has('b.jpg'));
  await setSceneStills('dst-board', s0.id, null);
});

test('stills drawn from the chat\'s code keep it, to be the scene\'s drawing: read back, copied with a version, deleted with it', async () => {
  const { setSceneStills, stillsCode, saveStillsVersion, removeStillsVersion } = await import('../tools/stills-store.ts');
  const dir = path.join(tmp, 'renders', 'stills', 'dst-board'), has = (f: string) => existsSync(path.join(dir, f)), code = 'function draw(c, s, d) {}';
  await writeFile(path.join(dir, 'c.jpg'), 'C'); await writeFile(path.join(dir, 'c.js'), code);
  const drawn = { frames: [{ t: 0, file: 'c.jpg', prompt: 'Set C' }], hash: 'h', at: 3, model: 'chat', writer: 'chat', code: 'c.js' };
  await assert.rejects(setSceneStills('dst-board', s0.id, { ...drawn, code: 'nope.js' }), /No still "nope.js"/);
  await setSceneStills('dst-board', s0.id, drawn);
  assert.equal(await stillsCode('dst-board', s0.id), code);
  assert.equal(await stillsCode('dst-board', s1.id), null);
  const described = await describeRef(findChatRefs(`@board:dst-board/${s0.id}`)[0]);
  assert.match(described, /draw it close to them/);
  assert.match(described, /look2d\/from-sketch \{"look": <look>, "scene": "[^"]+", "stills": true\}/);
  const { version } = await saveStillsVersion('dst-board', 'Set C');
  const kept = version.stills.scenes[s0.id].code!;
  assert.match(kept, /^c__v[a-z0-9]+\.js$/);
  assert.equal(await readFile(path.join(dir, kept), 'utf8'), code);
  await removeStillsVersion('dst-board', version.id);
  assert.ok(!has(kept) && has('c.js'));
  await setSceneStills('dst-board', s0.id, null);
});

test('a look made from a storyboard\'s pictures: its assets copied as the look\'s references, and the writer told to copy them', async () => {
  const { refsFromAssets } = await import('../tools/look-library-job.ts');
  const { boardPrompt } = await import('../src/looks/propose.ts');
  const doc = await readStoryboard('dst-board');
  await writeFile(path.join(tmp, 'scenes', 'assets', 'dst-board', 'sketch.png'), Buffer.from('89504e470d0a1a0a', 'hex'));
  const withSketch = { ...doc, assets: [...doc.assets!, { ...doc.assets![0], id: 'a-sketch', name: 'A sketch', kind: 'illustration' as const, file: { ...doc.assets![0].file!, src: 'scenes/assets/dst-board/sketch.png', mime: 'image/png' as const } }] };
  const refs = await refsFromAssets(withSketch, ['acme-logo', 'a-sketch']);
  assert.equal(refs.length, 1, 'the SVG logo is passed over');
  assert.match(refs[0], /^refs\/look-dst-board-a-sketch-[a-z0-9]+\.png$/);
  assert.ok(existsSync(path.join(tmp, 'scenes', refs[0])));
  await assert.rejects(refsFromAssets(withSketch, ['nope']), /has no asset "nope"/);
  assert.match(boardPrompt({ doc, pictures: 2 }), /## The look's pictures\nThe 2 pictures with this message are the look[\s\S]*Copy them exactly/);
  assert.doesNotMatch(boardPrompt({ doc }), /The look's pictures/);
});

test('a comment on the timeline by its number: described with its scene and moment, gone ones said so', async () => {
  assert.deepEqual(findChatRefs('fix @board:dst-board/note:12, then @board:dst-board/notes.').map(r => [r.kind, (r as { note?: number }).note]), [['note', 12], ['scene', undefined]]);
  const s = (real.scenes as { id: string; start: number }[])[1], at = s.start + 1.5;
  const note = { id: 'mvnote12', n: 12, start: at, end: at + 1, text: 'Make the arrow red\n[Area: x 10–30%, y 20–40% of the frame]', at: 1 };
  await writeFile(path.join(tmp, 'storyboards', 'note-board.json'), JSON.stringify({ ...real, id: 'note-board', title: 'Note board', sequence: { ...real.sequence, notes: [note] } }));
  const read = await describeRef(findChatRefs('@board:note-board/note:12')[0]);
  assert.match(read, new RegExp(`^## @board:note-board/note:12: a comment on @board:note-board/${s.id} "[^"]+", 1.5 s into it`));
  assert.match(read, /Comment 12 \(id mvnote12, .*\): Make the arrow red \[Area: x 10–30%/);
  // its frames (a second of them: 24 at 24 fps), 12 spread evenly from its first, given in its frames' words
  assert.match(read, /frames \d+–\d+ at 24 fps/);
  assert.match(read, new RegExp(`look_at \\{board: "note-board", scene: "${s.id}", times: \\[1.5, [\\d., ]+\\]\\}`));
  assert.match(read, /12 of the 24, spread evenly/);
  assert.match(await describeRef(findChatRefs('@board:note-board/note:3')[0]), /has no comment 3 on its timeline/);
});

test('a chat set to run by itself: told so, woken by a run ending with what happened since, and still asking before deleting', async () => {
  const { alwaysAsks } = await import('../src/chat/types.ts');
  assert.ok(alwaysAsks('DELETE', '/api/storyboards/b'));
  assert.ok(alwaysAsks('POST', '/api/storyboards/b/look2d/delete?x=1'));
  assert.ok(!alwaysAsks('POST', '/api/storyboards/b/look2d'));
  const at = Date.now();
  await writeChat({ id: 'test-auto-1', scope: 'dst-board', title: 'Auto', at, updated: at, engine: { engine: 'claude', model: 'opus' }, approvals: [], changes: [], cost: 0, auto: true,
    messages: [
      { id: 'u1', role: 'user', at, text: 'Draw the whole first chapter' },
      { id: 'a1', role: 'assistant', at: at + 1, text: 'Started the run for its 6 scenes.', turn: 't1' },
      { id: 'n1', role: 'note', at: at + 2, text: 'The run "Draw chapter 1" finished. 6 scenes drawn. It cost $1.20.' },
    ] });
  let seen = { system: '', prompt: '' };
  await runTurn({ scope: 'dst-board', chat: 'test-auto-1', turn: 'turn-w', run: async ({ system, prompt }) => { seen = { system, prompt }; return { text: 'Now the connect run.' }; } });
  assert.match(seen.system, /THIS CHAT RUNS BY ITSELF/);
  assert.match(seen.prompt, /### You\nStarted the run/);
  assert.match(seen.prompt, /## What happened since your last answer\n- The run "Draw chapter 1" finished/);
  assert.match(seen.prompt, /## What the creator asked \([^)]+\)\nDraw the whole first chapter/);
  assert.match(seen.prompt, /## Now\nNo new word from the creator/);
  assert.doesNotMatch(seen.prompt, /## The creator says now/);
  // A chat that asks first is not told it runs by itself.
  const plain = await readChat('dst-board', 'test-chat-1');
  await writeChat({ ...plain, messages: [...plain.messages, { id: 'm3', role: 'user', at: Date.now(), text: 'Hi' }] });
  await runTurn({ scope: 'dst-board', chat: 'test-chat-1', turn: 'turn-3', run: async ({ system, prompt }) => { seen = { system, prompt }; return { text: 'Hello.' }; } });
  assert.doesNotMatch(seen.system, /THIS CHAT RUNS BY ITSELF/);
  assert.match(seen.prompt, /## The creator says now\nHi/);
});

test('calls of one tool side by side: each step gets its own result, by the call\'s id, else in the order they were made', async () => {
  const at = Date.now();
  await writeChat({ id: 'test-side-1', scope: 'dst-board', title: 'Side by side', at, updated: at, engine: { engine: 'claude', model: 'opus' }, approvals: [], changes: [], cost: 0,
    messages: [{ id: 'u1', role: 'user', at, text: 'Look at both' }] });
  await runTurn({
    scope: 'dst-board', chat: 'test-side-1', turn: 't1',
    run: async ({ onEvent }) => {
      onEvent({ type: 'tool', name: 'read', arguments: { ref: '@board:dst-board/one' }, id: 'call-1' });
      onEvent({ type: 'tool', name: 'read', arguments: { ref: '@board:dst-board/two' }, id: 'call-2' });
      onEvent({ type: 'result', name: 'read', ok: false, summary: 'two failed', detail: '', images: 0, id: 'call-2' });
      onEvent({ type: 'result', name: 'read', ok: true, summary: 'one read', detail: '', images: 0, id: 'call-1' });
      // a runner whose stream gives no ids: the oldest call still waiting
      onEvent({ type: 'tool', name: 'find', arguments: { query: 'a' } });
      onEvent({ type: 'tool', name: 'find', arguments: { query: 'b' } });
      onEvent({ type: 'result', name: 'find', ok: true, summary: 'found a', detail: '', images: 0 });
      onEvent({ type: 'result', name: 'find', ok: false, summary: 'b failed', detail: '', images: 0 });
      return { text: 'Looked.' };
    },
  });
  const parts = (await readChat('dst-board', 'test-side-1')).messages.at(-1)!.parts!;
  assert.deepEqual(parts.map(p => p.type === 'tool' ? `${p.label} · ${p.summary} · ${p.ok}` : ''), [
    'read @board:dst-board/one · one read · true', 'read @board:dst-board/two · two failed · false',
    `${labelOf('find', { query: 'a' })} · found a · true`, `${labelOf('find', { query: 'b' })} · b failed · false`,
  ]);
});

test('a file attached to a message: named in the prompt, and read as its words, sheets or what it is', async () => {
  const dir = path.join(tmp, 'attached');
  await mkdir(dir, { recursive: true });
  const put = async (name: string, bytes: Buffer | string) => { await writeFile(path.join(dir, name), bytes); return path.join(dir, name); };
  const notes = await readAttached(await put('notes.md', '# Beats\nThe gate opens.'), 'notes.md', 'text/markdown');
  assert.equal(notes.about, 'notes.md, text, 23 B');
  assert.equal(notes.text, '# Beats\nThe gate opens.');
  // An extension it does not know still reads as text when it is text.
  assert.equal((await readAttached(await put('cue.xyz', 'fade in'), 'cue.xyz', '')).text, 'fade in');
  const docx = new JSZip();
  docx.file('word/document.xml', '<w:document><w:body><w:p><w:r><w:t>Scene one</w:t></w:r></w:p><w:p><w:r><w:t xml:space="preserve">Tom &amp; Jerry</w:t></w:r></w:p></w:body></w:document>');
  assert.equal((await readAttached(await put('brief.docx', await docx.generateAsync({ type: 'nodebuffer' })), 'brief.docx', '')).text, 'Scene one\nTom & Jerry');
  const xlsx = new JSZip();
  xlsx.file('xl/workbook.xml', '<workbook><sheets><sheet name="Shots" sheetId="1" r:id="rId1"/></sheets></workbook>');
  xlsx.file('xl/_rels/workbook.xml.rels', '<Relationships><Relationship Id="rId1" Type="worksheet" Target="worksheets/sheet1.xml"/></Relationships>');
  xlsx.file('xl/sharedStrings.xml', '<sst><si><t>Scene</t></si><si><t>Seconds</t></si><si><t>Intro</t></si></sst>');
  xlsx.file('xl/worksheets/sheet1.xml', '<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c></row><row r="2"><c r="A2" t="s"><v>2</v></c><c r="C2"><v>12.5</v></c></row></sheetData></worksheet>');
  assert.equal((await readAttached(await put('shots.xlsx', await xlsx.generateAsync({ type: 'nodebuffer' })), 'shots.xlsx', '')).text, '## Sheet "Shots" (2 rows)\nScene\tSeconds\nIntro\t\t12.5');
  const blob = await readAttached(await put('model.bin', Buffer.from([0, 1, 2, 255, 0])), 'model.bin', 'application/octet-stream');
  assert.equal(blob.text, undefined);
  assert.match(blob.unread ?? '', /not text/);

  // An animated WebP is a clip: frames through it, or through a stretch, and a stretch kept as a sheet of its frames.
  if (spawnSync(process.env.FFMPEG_PATH || 'ffmpeg', ['-version']).status === 0) {
    const webp = path.join(dir, 'battle.webp');
    spawnSync(process.env.FFMPEG_PATH || 'ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'testsrc=size=320x180:rate=10:duration=4', '-c:v', 'libwebp_anim', '-loop', '0', '-y', webp]);
    assert.ok(isAnimatedPicture(await readFile(webp)));
    const whole = await readAttached(webp, 'battle.webp', 'image/webp');
    assert.match(whole.about, /^battle\.webp, an animated picture \(a clip\), [\d.]+ KB: 4 s long, video h264 320×180 at 10 fps$/);
    assert.deepEqual(whole.pictures?.map(p => p.caption), ['at 0.5 s', 'at 1.5 s', 'at 2.5 s', 'at 3.5 s']);
    assert.deepEqual((await readAttached(webp, 'battle.webp', 'image/webp', { from: 1, to: 2, count: 2 })).pictures?.map(p => p.caption), ['at 1.25 s', 'at 1.75 s']);
    const sheet = await clipSheet(webp, 'battle.webp', 'image/webp', 1, 3);
    assert.deepEqual([sheet.clip, sheet.from, sheet.to], [{ frames: 20, cols: 20, fps: 10 }, 1, 3]);
    assert.deepEqual([sheet.bytes[0], sheet.bytes[1]], [0xff, 0xd8]);
    const still = await put('still.png', png([[[255, 0, 0], [0, 0, 255]]]));
    assert.equal(isAnimatedPicture(await readFile(still)), false);
    await assert.rejects(clipSheet(still, 'still.png', 'image/png', 0, 1), /not a clip/);
  }

  const at = Date.now();
  await writeChat({ id: 'test-files-1', scope: 'dst-board', title: 'Files', at, updated: at, engine: { engine: 'claude', model: 'opus' }, approvals: [], changes: [], cost: 0,
    messages: [{ id: 'u1', role: 'user', at, text: '', files: [{ id: 'file-abc1-0001', file: 'file-abc1-0001.pdf', mime: 'application/pdf', name: 'brief.pdf', bytes: 2_100_000 }] }] });
  let prompt = '';
  await runTurn({ scope: 'dst-board', chat: 'test-files-1', turn: 'turn-f', run: async o => { prompt = o.prompt; return { text: 'Read it.' }; } });
  assert.match(prompt, /## The creator says now\n\(only files\)/);
  assert.match(prompt, /## The files with it\nThey attached 1 file: file-abc1-0001 \(brief\.pdf, 2\.1 MB\)\. Read each with attachment/);
  assert.equal(labelOf('attachment', { id: 'file-abc1-0001', from: 40000 }), 'read file file-abc1-0001 from 40000');
});

test('scheduling: whenText phrasing, nextReset from meters, and step decisions', async () => {
  const { whenText } = await import('../src/chat/types.ts');
  const { nextReset } = await import('../src/agents/meters.ts');
  const { scheduledStep } = await import('../tools/chat/schedule.ts');
  const now = new Date(2026, 9, 21, 2, 30, 0).getTime();

  // whenText
  const time30 = new Date(now + 30 * 60_000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const time24 = new Date(now + 24 * 3600_000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const day48 = new Date(now + 48 * 3600_000).toLocaleDateString([], { weekday: 'short' });
  assert.equal(whenText(now + 30 * 60_000, now), time30);
  assert.equal(whenText(now + 24 * 3600_000, now), `tomorrow ${time24}`);
  assert.equal(whenText(now + 48 * 3600_000, now), `${day48} ${time24}`);

  // nextReset
  assert.equal(nextReset(undefined, now), null);
  // Session reset in 45 min
  const r1 = { at: now, session: 0.95, week: 0.2, sessionResets: (now + 45 * 60_000) / 1000, weekResets: (now + 5 * 864e5) / 1000 };
  assert.equal(nextReset(r1, now), now + 45 * 60_000 + 60_000);
  // Weekly limit exhausted
  const r2 = { at: now, session: 0.2, week: 1.0, sessionResets: (now + 45 * 60_000) / 1000, weekResets: (now + 3 * 864e5) / 1000 };
  assert.equal(nextReset(r2, now), now + 3 * 864e5 + 60_000);

  // scheduledStep decisions
  const sched1 = { id: 's1', at: now + 3600_000, made: now, text: 'Analyze shots' };
  // 1. Not yet due
  assert.deepEqual(scheduledStep(sched1, { now, turn: null, running: false, ahead: false, auto: false, runs: 0, reset: null }), { do: 'wait' });

  // 2. Due now, chat idle
  const due = { ...sched1, at: now };
  assert.deepEqual(scheduledStep(due, { now, turn: null, running: false, ahead: false, auto: false, runs: 0, reset: null }), { do: 'send' });

  // 3. Due now, but chat currently answering
  assert.deepEqual(scheduledStep(due, { now, turn: { chat: 'c', turn: 't1', phase: 'working', started: now, text: '', parts: [] }, running: true, ahead: false, auto: false, runs: 0, reset: null }), { do: 'wait' });

  // 4. Due now, but an earlier scheduled message is ahead
  assert.deepEqual(scheduledStep(due, { now, turn: null, running: false, ahead: true, auto: false, runs: 0, reset: null }), { do: 'wait' });

  // 5. Sent and currently running
  const sent = { ...due, sent: { at: now, turn: 't1' } };
  assert.deepEqual(scheduledStep(sent, { now, turn: { chat: 'c', turn: 't1', phase: 'working', started: now, text: '', parts: [] }, running: true, ahead: false, auto: false, runs: 0, reset: null }), { do: 'wait' });

  // 6. Sent and another turn is now answering (e.g. woke by itself)
  assert.deepEqual(scheduledStep(sent, { now, turn: { chat: 'c', turn: 't2', phase: 'working', started: now + 10, text: '', parts: [] }, running: true, ahead: false, auto: false, runs: 0, reset: null }), { do: 'follow', turn: 't2' });

  // 7. Answer completed normally
  assert.deepEqual(scheduledStep(sent, { now: now + 5000, turn: { chat: 'c', turn: 't1', phase: 'done', started: now, finished: now + 4000, text: 'Done', parts: [] }, running: false, ahead: false, auto: false, runs: 0, reset: null }), { do: 'drop' });

  // 8. Answer failed due to Claude usage limit -> retry once limit resets
  const limitFailedTurn = { chat: 'c', turn: 't1', phase: 'failed' as const, started: now, text: '', parts: [], error: 'The engine\'s usage limit was reached (resets 03:31)' };
  assert.deepEqual(scheduledStep(sent, { now: now + 1000, turn: limitFailedTurn, running: false, ahead: false, auto: false, runs: 0, reset: now + 3600_000 }),
    { do: 'retry', at: now + 3600_000, turn: 't1', error: limitFailedTurn.error });

  // 9. Retry limit exceeded (> MAX_RETRIES)
  const maxRetried = { ...sent, retry: 6 };
  const stepMax = scheduledStep(maxRetried, { now: now + 1000, turn: limitFailedTurn, running: false, ahead: false, auto: false, runs: 0, reset: now + 3600_000 });
  assert.equal(stepMax.do, 'drop');
  assert.match((stepMax as { why?: string }).why ?? '', /usage limit again, after 6 tries/);
});

test('scheduled storage and chat summary: read, change, list, unschedule', async () => {
  const { readScheduled, changeScheduled, listChats } = await import('../tools/chat/store.ts');
  const now = Date.now();
  await writeChat({ id: 'test-sched-1', scope: 'dst-board', title: 'Schedule Test', at: now, updated: now, engine: { engine: 'claude', model: 'opus' }, approvals: [], changes: [], cost: 0, messages: [] });

  assert.deepEqual(await readScheduled('dst-board', 'test-sched-1'), []);
  await changeScheduled('dst-board', 'test-sched-1', () => [
    { id: 'sc1', at: now + 3600_000, made: now, text: 'Task 1' },
    { id: 'sc2', at: now + 7200_000, made: now, text: 'Task 2' },
  ]);

  const list = await readScheduled('dst-board', 'test-sched-1');
  assert.equal(list.length, 2);
  assert.equal(list[0].id, 'sc1');
  assert.equal(list[1].id, 'sc2');

  const summary = (await listChats('dst-board')).find(c => c.id === 'test-sched-1');
  assert.equal(summary?.scheduled, 2);

  // Unschedule sc1
  await changeScheduled('dst-board', 'test-sched-1', l => l.filter(x => x.id !== 'sc1'));
  const remaining = await readScheduled('dst-board', 'test-sched-1');
  assert.equal(remaining.length, 1);
  assert.equal(remaining[0].id, 'sc2');
  await changeScheduled('dst-board', 'test-sched-1', () => []);
});

test('chatApi schedule routes: schedule, read, reschedule, and unschedule', async () => {
  const { chatApi, keepAwake } = await import('../tools/vite-chat.ts');
  const http = await import('node:http');
  let mw: any;
  (chatApi().configureServer as any)?.({ middlewares: { use: (m: any) => { mw = m; } } });
  const server = http.createServer((req, res) => mw(req, res, () => { res.statusCode = 404; res.end(); }));
  await new Promise<void>(r => server.listen(0, '127.0.0.1', () => r()));
  const port = (server.address() as any).port;
  const base = `http://127.0.0.1:${port}`;
  const origin = base;

  try {
    const at = Date.now() + 3600_000;
    // Schedule a message on dst-board
    const postRes = await fetch(`${base}/api/chat/dst-board/schedule`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: origin },
      body: JSON.stringify({ text: 'Overnight goal 1', at, auto: true }),
    });
    assert.equal(postRes.status, 200);
    const body = await postRes.json() as any;
    assert.equal(body.chat.scope, 'dst-board');
    assert.equal(body.chat.auto, true);
    assert.equal(body.scheduled.length, 1);
    assert.equal(body.scheduled[0].text, 'Overnight goal 1');
    const chatId = body.chat.id;
    const schedId = body.scheduled[0].id;

    // Read chat
    const getRes = await fetch(`${base}/api/chat/dst-board/${chatId}`, { headers: { Origin: origin } });
    assert.equal(getRes.status, 200);
    const getBody = await getRes.json() as any;
    assert.equal(getBody.scheduled.length, 1);
    assert.equal(getBody.scheduled[0].id, schedId);

    // Reschedule
    const newAt = at + 1800_000;
    const reschedRes = await fetch(`${base}/api/chat/dst-board/${chatId}/reschedule`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: origin },
      body: JSON.stringify({ scheduled: schedId, at: newAt }),
    });
    assert.equal(reschedRes.status, 200);
    const reschedBody = await reschedRes.json() as any;
    assert.equal(reschedBody.scheduled[0].at, newAt);

    // Unschedule
    const unschedRes = await fetch(`${base}/api/chat/dst-board/${chatId}/unschedule`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: origin },
      body: JSON.stringify({ scheduled: schedId }),
    });
    assert.equal(unschedRes.status, 200);
    const unschedBody = await unschedRes.json() as any;
    assert.equal(unschedBody.scheduled.length, 0);
  } finally {
    server.close();
    keepAwake(false);
  }
});

test('a long scene\'s code reads as an outline, then only the part a change needs, by words or by lines', async () => {
  const { codeOutline, codeFound, codeLines, codePart } = await import('../tools/chat/code-read.ts');
  const body = (n: number) => Array.from({ length: n }, (_, i) => `  c.fillRect(${i}, 0, 1, 1);`).join('\n');
  const code = ['const SPLIT_AT = 4;', '// Draws: the weights cube', 'function weightsCube(c, x, y, sc = 1, o = {}) {', body(40), '}', 'function draw(c, s, d) {', '  weightsCube(c, 800, 450, 1, { in: seg(s, 1, 2) });', body(40), '}'].join('\n');
  const outline = codeOutline(code);
  assert.match(outline, /lines 1–1: SPLIT_AT/);
  assert.match(outline, /lines 2–44: function weightsCube\(c, x, y, sc = 1, o = \{\}\) — the weights cube/);
  assert.match(outline, /lines 45–87: function draw\(c, s, d\)/);
  const found = codeFound(code, 'weightsCube(c, 800 | SPLIT');
  assert.match(found, /2 lines of \d+ have it/);
  assert.match(found, /\s46│ {3}weightsCube\(c, 800, 450/);
  assert.match(codeFound(code, 'nowhere'), /No line of the code has "nowhere"/);
  assert.match(codeLines(code, [3, 4]), /Lines 3–4 of \d+:\n```\n {4}3│ function weightsCube/);
  assert.equal(codePart('function draw() {}', {}), '```js\nfunction draw() {}\n```');
  assert.match(codePart(code, {}, 200), /too long to read whole/);
  assert.equal(labelOf('read', { ref: '@board:b/s', code: true, find: 'cube' }), 'read @board:b/s where its code has "cube"');
  assert.equal(labelOf('edit_drawing', { board: 'b', scene: 's', edits: [{ find: 'a', replace: 'b' }], cut: true }), 'change the drawing of @board:b/s by hand, opening on the scene before');
  assert.equal(labelOf('canvas_guide', { board: 'b', scene: 's' }), 'read how to draw @board:b/s');
});

test('grep finds every place a storyboard names a thing: plan fields, themes, drawings and shared code, in the video\'s order', async () => {
  const { grepBoard, grepPattern } = await import('../tools/chat/grep.ts');
  const scenes = (real.scenes as ({ id: string } & Record<string, unknown>)[]).slice(0, 3).map((s, i) => ({ ...s, chapter: 'ch1',
    ...(i === 0 && { keep: ['Meta sits on the near bank'], link: 'Next, the hub' }), ...(i === 2 && { establishes: ['the red lot is DeepSeek'] }) }));
  const doc = { ...real, id: 'grep-board', scenes, chapters: [{ id: 'ch1', title: 'One' }], themes: { ch1: { brief: 'Meta in sage', colours: [] } }, look2d: 'lk',
    looks2d: [{ id: 'lk', name: 'Paper', style: 'function P() {}', scenes: { [scenes[1].id as string]: { code: 'function draw(c, s, d) {\n  // Meta rises\n  hub(c);\n}' } }, shared: { river: { about: 'the river', code: 'function hub(c) {\n  // red lot beside it\n}' } } }] };
  const out = grepBoard(doc as never, 'meta | red lot');
  assert.match(out, /"meta \| red lot" in @board:grep-board: 5 places in 3 scenes and beyond them/);
  assert.match(out, new RegExp(`#1 @board:grep-board/${scenes[0].id} [^\\n]*\\n  keep: Meta sits on the near bank`));
  assert.match(out, new RegExp(`#2 @board:grep-board/${scenes[1].id} [^\\n]*, drawn\\)\\n  drawing line 2: // Meta rises`));
  assert.match(out, /establishes: the red lot is DeepSeek/);
  assert.match(out, /Chapter "One" \(ch1\), its theme: Meta in sage/);
  assert.match(out, /Shared code "river" of Paper[^\n]*\n  line 2: \/\/ red lot beside it/);
  assert.doesNotMatch(grepBoard(doc as never, 'meta', { in: 'plan' }), /drawing line/);
  assert.match(grepBoard(doc as never, 'meta', { scenes: [scenes[1].id as string] }), /1 places in 1 scene\./);
  assert.match(grepBoard(doc as never, 'nowhere'), /Nothing in @board:grep-board plan or drawings matches "nowhere"/);
  assert.equal(grepPattern('a(b').source, 'a\\(b');
  assert.equal(labelOf('grep', { board: 'b', pattern: 'Meta', in: 'plan' }), 'search @board:b for "Meta" in its plan');
  assert.equal(labelOf('look_at', { board: 'b', scene: 's', cut: true, stretch: { from: 0, to: 2 } }), 'look at the cut into @board:b/s from 0 to 2 s');
});

test('the motion graph files an undo puts back are kept beside the chat, each text once, not in it; a chat from before slims as it is written', async () => {
  const big = (n: number) => JSON.stringify({ v: n, pad: 'x'.repeat(200_000) });
  const rel = 'storyboards/motion/kept-board.json', file = path.join(tmp, rel), where = { scope: 'dst-board', chat: 'test-chat-kept' };
  await mkdir(path.dirname(file), { recursive: true });
  const at = Date.now(), change = (id: string, was: string, after: string) => ({ id, turn: 't', at, board: 'dst-board', what: id, undo: { kind: 'motion-files' as const, files: [{ path: rel, was, after }] } });
  // a chat from before, its texts inline: two changes in a row, the first one's after the second one's was
  await writeChat({ id: 'test-chat-kept', scope: 'dst-board', title: 'K', at, updated: at, engine: { engine: 'claude', model: 'opus' }, approvals: [], messages: [], cost: 0, changes: [change('c1', big(0), big(1)), change('c2', big(1), big(2))] });
  const raw = await readFile(path.join(tmp, 'chats', 'dst-board', 'test-chat-kept.json'), 'utf8');
  assert.ok(raw.length < 4000, `the chat file is ${raw.length} characters`);
  assert.equal((await readdir(path.join(tmp, 'chats', 'dst-board', 'test-chat-kept', 'kept'))).length, 3);
  // taken back newest first, each putting its file back only while it is as the change left it
  await writeFile(file, big(2));
  const { changes } = await readChat('dst-board', 'test-chat-kept');
  await undo(changes[1], where);
  assert.equal(await readFile(file, 'utf8'), big(1));
  await undo(changes[1], where);
  assert.equal(await readFile(file, 'utf8'), big(1));
  await undo(changes[0], where);
  assert.equal(await readFile(file, 'utf8'), big(0));
  // a file the change made goes again; kept texts are read from their chat, which has to be named
  await undo({ ...changes[0], undo: { kind: 'motion-files', files: [{ path: rel, was: null, after: await keepText('dst-board', 'test-chat-kept', big(0)) }] } }, where);
  assert.ok(!existsSync(file));
  await assert.rejects(undo(changes[0]), /kept in its chat/);
  // one a process from before wrote with its texts inline is written again with them kept, the texts it shares kept once
  const own = path.join(tmp, 'chats', 'dst-board', 'test-chat-kept.json');
  await writeFile(own, JSON.stringify({ ...(await readChat('dst-board', 'test-chat-kept')), changes: [change('c1', big(0), big(1)), change('c3', big(1), big(3))] }));
  assert.equal(await compactChat('dst-board', 'test-chat-kept'), true);
  assert.ok((await readFile(own, 'utf8')).length < 4000);
  assert.equal((await readdir(path.join(tmp, 'chats', 'dst-board', 'test-chat-kept', 'kept'))).length, 4);
  assert.equal(await compactChat('dst-board', 'test-chat-kept'), false);
});

test('decisions: kept for every chat on a storyboard, given to each answer, changed, forgotten and taken back', async () => {
  const { rememberDecision, forgetDecision, readDecisions } = await import('../tools/chat/decisions.ts');
  const { decision } = await rememberDecision('dst-board', '  Meta lives in the hub as an engine,\n never on a plot  ');
  assert.equal(decision.text, 'Meta lives in the hub as an engine, never on a plot');
  const at = Date.now();
  await writeChat({ id: 'test-chat-dec', scope: 'dst-board', title: 'D', at, updated: at, engine: { engine: 'claude', model: 'opus' }, approvals: [], changes: [], cost: 0, messages: [{ id: 'm1', role: 'user', at, text: 'Go on' }] });
  let system = '';
  await runTurn({ scope: 'dst-board', chat: 'test-chat-dec', turn: 't1', run: async o => { system = o.system; return { text: 'ok' }; } });
  assert.match(system, new RegExp(`THE CREATOR'S DECISIONS FOR THIS STORYBOARD[^\\n]*\\n- \\[${decision.id}\\] Meta lives in the hub`));
  assert.match(system, /THE WHOLE VIDEO/);
  const { was } = await rememberDecision('dst-board', 'Meta is an engine in the hub', decision.id);
  assert.equal(was, 'Meta lives in the hub as an engine, never on a plot');
  await undo({ id: 'c', turn: 't', at, board: 'dst-board', what: 'changed', undo: { kind: 'decision', scope: 'dst-board', id: decision.id, was } });
  assert.deepEqual((await readDecisions('dst-board')).map(d => d.text), ['Meta lives in the hub as an engine, never on a plot']);
  assert.equal(await forgetDecision('dst-board', decision.id), 'Meta lives in the hub as an engine, never on a plot');
  await undo({ id: 'c', turn: 't', at, board: 'dst-board', what: 'forgotten', undo: { kind: 'decision', scope: 'dst-board', id: decision.id, was: 'back' } });
  assert.deepEqual((await readDecisions('dst-board')).map(d => d.text), ['back']);
  await undo({ id: 'c', turn: 't', at, board: 'dst-board', what: 'kept', undo: { kind: 'decision', scope: 'dst-board', id: decision.id, was: null } });
  assert.deepEqual(await readDecisions('dst-board'), []);
  await assert.rejects(rememberDecision('dst-board', 'x', 'nope'), /No decision "nope"/);
});

test('a scene edit refused says which field and what an edit can change', async () => {
  const { sceneEditProblem, readSceneEdit } = await import('../src/storyboard/edit.ts');
  assert.equal(readSceneEdit({ beats: [], keep: ['a'], camera: 'low' }), null);
  assert.match(sceneEditProblem({ beats: [], keep: ['a'], camera: 'low' }), /An edit changes title, .*keep.*; not camera \(a camera move goes in beats or motion/);
  assert.match(sceneEditProblem({ motion: 'slow' }), /motion, keep, assumes and establishes lists of text/);
});

test('a review loop: the reviewer comments on areas, the fixer answers, the reviewer accepts or opens again, rounds at most', async () => {
  const { mergeStoryboard, checkStoryboard, NOTE_REVIEWER } = await import('../src/storyboard/types.ts');
  const { updateStoryboard } = await import('../tools/storyboard-store.ts');
  const { runLoop, loopNotes, afterReview, accepted, fixTask, reviewTask } = await import('../tools/chat/review-loop.ts');
  const { LOOP_GUIDE } = await import('../tools/chat/prompt.ts');
  const { chatServer, REVIEWER_TOOLS, fixerTools } = await import('../tools/chat/turn.ts');

  // A note by the reviewer keeps who wrote it; a reply is added after the others; declined and done are each cleared by null.
  const doc = await readStoryboard('dst-board'), s = doc.scenes.find(x => x.id === 'memory-layout')!;
  let d = mergeStoryboard(doc, { notes: { add: [{ id: 'rv1abc', start: s.start + 2, end: s.start + 3, text: '[layout] The label sits on the box.\n[Area: x 10–30%, y 20–40% of the frame]', at: 5, by: NOTE_REVIEWER }] } });
  d = mergeStoryboard(d, { notes: { change: { rv1abc: { declined: { at: 6, reason: 'It reads.' } } } } });
  assert.equal(d.sequence!.notes![0].declined?.reason, 'It reads.');
  d = mergeStoryboard(d, { notes: { change: { rv1abc: { declined: null, done: { at: 7, reply: 'Moved the label up.' } } } } });
  d = mergeStoryboard(d, { notes: { change: { rv1abc: { reply: { by: NOTE_REVIEWER, at: 8, text: 'Clear now.', verdict: 'accepted' } } } } });
  const n = d.sequence!.notes![0];
  assert.equal(n.by, NOTE_REVIEWER);
  assert.equal(n.declined, undefined);
  assert.equal(n.done?.reply, 'Moved the label up.');
  assert.deepEqual(n.replies?.map(r => r.verdict), ['accepted']);
  assert.ok(accepted(n));
  assert.deepEqual(checkStoryboard(d).errors, []);

  // Its comments are those on the chapter's scenes since it started; it stops when none is open, or out of rounds.
  const loop = { kind: 'review' as const, chapter: 'memory', scenes: ['memory-layout'], round: 1, max: 3, step: 'review' as const, status: 'running' as const, started: 1 };
  assert.deepEqual(loopNotes(d, loop).map(x => x.id), ['rv1abc']);
  assert.deepEqual(loopNotes(d, { ...loop, started: 10 }), []);
  assert.deepEqual(loopNotes(d, { ...loop, scenes: ['two-questions'] }), []);
  assert.equal(afterReview(0, 2, 3), 'accepted');
  assert.equal(afterReview(2, 3, 3), 'fix');
  assert.equal(afterReview(2, 4, 3), 'rounds');
  assert.match(reviewTask(doc, null, loop), /@board:dst-board\/memory-layout .*Important moments: [\d., ]+ s into it/);
  const reopened = mergeStoryboard(d, { notes: { change: { rv1abc: { done: null, reply: { by: NOTE_REVIEWER, at: 9, text: 'Still over the box at 3 s.', verdict: 'reopened' } } } } });
  assert.match(fixTask(reopened, null, { ...loop, round: 2, step: 'fix' }, loopNotes(reopened, loop)), /Comment 1 \(id rv1abc\)[^]*Opened again by the reviewer: "Still over the box at 3 s\."/);

  // The reviewer's turns are served only the tools that look and comment.
  assert.equal(chatServer('dst-board', 'c', 't', REVIEWER_TOOLS).env?.CS_MOTION_TOOLS, REVIEWER_TOOLS.join(','));
  assert.equal(chatServer('dst-board', 'c', 't').env?.CS_MOTION_TOOLS, undefined);
  // The fixer's, those that change what its board is made of: canvas code here, a 3D world's graph and stills there;
  // never the creator's own (sketches, stills, decisions).
  const world = { look: { dim: '3d', library: 'black-studio' }, sequences: {} } as unknown as Parameters<typeof fixerTools>[0];
  assert.ok(fixerTools(null).includes('edit_drawing') && !fixerTools(null).includes('edit_motion'));
  assert.ok(fixerTools(world).includes('edit_motion') && fixerTools(world).includes('still3d') && !fixerTools(world).includes('edit_drawing'));
  for (const t of ['sketch', 'set_stills', 'remember', 'comment', 'review_note']) assert.ok(!fixerTools(null).includes(t) && !fixerTools(world).includes(t), t);

  // A whole loop with engines that answer from a script: round 1 the reviewer leaves a comment, the fixer marks it
  // done; the check opens it again; the fixer goes again; the second check accepts it, and the loop ends there.
  await writeChat({ id: 'test-loop-1', scope: 'dst-board', title: 'Review & improve · 2 Memory', at: Date.now(), updated: Date.now(), engine: { engine: 'claude', model: 'opus' }, messages: [], approvals: [], changes: [], cost: 0, auto: true,
    loop: { ...loop, started: Date.now() } });
  const asked: { agent: string; system: string; prompt: string }[] = [];
  let checks = 0;
  const status = await runLoop('dst-board', 'test-loop-1', new AbortController().signal, () => undefined, async ({ system, prompt }) => {
    const agent = /The review loop asks you, the (\w+), now/.exec(prompt)?.[1] ?? '?';
    asked.push({ agent, system, prompt });
    const b = await readStoryboard('dst-board'), mine = b.sequence?.notes?.find(x => x.by === NOTE_REVIEWER && x.at >= (b.sequence?.notes?.[0]?.at ?? 0) && x.id === 'rv2abc');
    if (agent === 'reviewer' && !mine) await updateStoryboard('dst-board', x => mergeStoryboard(x!, { notes: { add: [{ id: 'rv2abc', start: s.start + 1, end: s.start + 2, text: '[light] Too dark.\n[Area: x 0–50%, y 0–50% of the frame]', at: Date.now(), by: NOTE_REVIEWER }] } }));
    else if (agent === 'fixer') await updateStoryboard('dst-board', x => mergeStoryboard(x!, { notes: { change: { rv2abc: { done: { at: Date.now(), reply: 'Lit it.' }, declined: null } } } }));
    else if (agent === 'reviewer') await updateStoryboard('dst-board', x => mergeStoryboard(x!, { notes: { change: { rv2abc: ++checks === 1
      ? { done: null, reply: { by: NOTE_REVIEWER, at: Date.now(), text: 'Still dark on the left.', verdict: 'reopened' } }
      : { reply: { by: NOTE_REVIEWER, at: Date.now(), text: 'Right now.', verdict: 'accepted' } } } } }));
    return { text: `${agent} answered.` };
  });
  assert.equal(status, 'accepted');
  assert.deepEqual(asked.map(a => a.agent), ['reviewer', 'fixer', 'reviewer', 'fixer', 'reviewer']);
  assert.ok(asked[0].system.endsWith(LOOP_GUIDE.reviewer) && asked[1].system.endsWith(LOOP_GUIDE.fixer));
  // what the loop's agents are given: no catalog, web or creator's workflows; the reviewer nothing on how to change;
  // each task alone, without the conversation before it or the plans of the scenes it names
  for (const a of asked) {
    assert.doesNotMatch(a.system, /THE CATALOG|THE WEB|The catalog below|CONCEPT SKETCHES|WHAT WAITS FOR THE CREATOR'S OK|THIS CHAT RUNS BY ITSELF/);
    assert.match(a.system, /THE CREATOR'S DECISIONS/);
    assert.doesNotMatch(a.prompt, /## The conversation so far|## What their references point to/);
  }
  assert.doesNotMatch(asked[0].system, /BY HAND, WITHOUT A RUN|WHAT YOU CHANGE AT ONCE/);
  assert.match(asked[1].system, /BY HAND, WITHOUT A RUN/);
  assert.match(asked[2].prompt, /Check 1 of 3[^]*Comment \d+ on @board:dst-board\/memory-layout[^]*the fixer: done, "Lit it\."/);
  assert.match(asked[3].prompt, /Opened again by the reviewer: "Still dark on the left\."/);
  const after = await readChat('dst-board', 'test-loop-1');
  assert.equal(after.loop?.status, 'accepted');
  assert.deepEqual(after.messages.filter(m => m.role === 'assistant').map(m => m.agent), ['reviewer', 'fixer', 'reviewer', 'fixer', 'reviewer']);
  assert.match(after.messages.at(-1)!.text, /Review loop done: nothing is open \(1 comment in 2 rounds, every fix accepted\)/);
});

test('a review loop with its own reviewer engine: the frames are drawn up front and go with its tasks, at the moments and at its comments', async () => {
  const { mergeStoryboard, NOTE_REVIEWER } = await import('../src/storyboard/types.ts');
  const { updateStoryboard } = await import('../tools/storyboard-store.ts');
  const { runLoop } = await import('../tools/chat/review-loop.ts');
  const { engineFor } = await import('../tools/chat/turn.ts');
  const s = (await readStoryboard('dst-board')).scenes.find(x => x.id === 'memory-layout')!;
  const reviewer = { engine: 'claude' as const, model: 'fable', effort: 'high' };
  const loop = { kind: 'review' as const, chapter: 'memory', scenes: ['memory-layout'], round: 1, max: 1, step: 'review' as const, status: 'running' as const, started: Date.now(), reviewer };
  const chat = { id: 'test-loop-frames', scope: 'dst-board', title: 'Review & improve · frames', at: Date.now(), updated: Date.now(), engine: { engine: 'claude' as const, model: 'opus' }, messages: [], approvals: [], changes: [], cost: 0, auto: true, loop };
  await writeChat(chat);
  assert.deepEqual(engineFor(chat, 'reviewer'), reviewer);
  assert.deepEqual(engineFor(chat, 'fixer'), chat.engine);
  assert.deepEqual(engineFor({ ...chat, loop: { ...loop, reviewer: undefined } }, 'reviewer'), chat.engine);

  const looked: { scene: string; times: number[] }[] = [], prompts: string[] = [];
  const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xd9]).toString('base64');
  const status = await runLoop('dst-board', 'test-loop-frames', new AbortController().signal, () => undefined, async ({ prompt }) => {
    prompts.push(prompt);
    const agent = /The review loop asks you, the (\w+), now/.exec(prompt)?.[1];
    if (agent === 'reviewer' && prompts.length === 1) await updateStoryboard('dst-board', x => mergeStoryboard(x!, { notes: { add: [{ id: 'rv3abc', start: s.start + 1.5, end: s.start + 2.5, text: '[layout] Crowded.\n[Area: x 0–50%, y 0–50% of the frame]', at: Date.now(), by: NOTE_REVIEWER }] } }));
    else if (agent === 'fixer') await updateStoryboard('dst-board', x => mergeStoryboard(x!, { notes: { change: { rv3abc: { done: { at: Date.now(), reply: 'Spaced out.' }, declined: null } } } }));
    else if (agent === 'reviewer') await updateStoryboard('dst-board', x => mergeStoryboard(x!, { notes: { change: { rv3abc: { reply: { by: NOTE_REVIEWER, at: Date.now(), text: 'Fine now.', verdict: 'accepted' } } } } }));
    return { text: `${agent} answered.` };
  }, async a => { looked.push({ scene: a.scene, times: a.times }); return { text: `@board:dst-board/${a.scene} at ${a.times.join(', ')} s into the scene.\nA change to it: ops on its graph.`, images: [{ data: jpeg, mime: 'image/jpeg' }] }; });

  assert.equal(status, 'accepted');
  // the review drew the scene at its moments; the check, at its comment's moment
  assert.equal(looked.length, 2);
  assert.ok(looked[0].times.length >= 1);
  assert.deepEqual(looked[1], { scene: 'memory-layout', times: [1.5] });
  // the reviewer's tasks name the frames with them and leave look_at for what they do not show; the fixer's has none
  assert.match(prompts[0], /THE FRAMES WITH THIS MESSAGE[^]*- frame picture 1: @board:dst-board\/memory-layout at [^]*look_at only for what these do not show/);
  assert.doesNotMatch(prompts[0], /A change to it:/);
  assert.doesNotMatch(prompts[1], /THE FRAMES WITH THIS MESSAGE/);
  assert.match(prompts[2], /Check 1 of 1[^]*the frames with this message, at its moment[^]*frame picture 1: @board:dst-board\/memory-layout at 1\.5 s/);
  // the frames are kept in the chat, on the tasks they went with, and its answers name the engine they ran on
  const after = await readChat('dst-board', 'test-loop-frames');
  const tasks = after.messages.filter(m => m.role === 'user' && m.agent === 'reviewer');
  assert.equal(tasks.length, 2);
  assert.ok(tasks.every(m => m.frames?.length === 1 && /^img-/.test(m.frames[0].id)));
  assert.equal(after.messages.find(m => m.role === 'user' && m.agent === 'fixer')?.frames, undefined);
  assert.deepEqual(after.messages.filter(m => m.role === 'assistant').map(m => m.engine?.model), ['fable', 'opus', 'fable']);
});

test('a review loop on the whole video, with an aim and a picture: a first look, then chapter by chapter; what holds across every scene fixed first', async () => {
  const { mergeStoryboard, NOTE_REVIEWER } = await import('../src/storyboard/types.ts');
  const { updateStoryboard } = await import('../tools/storyboard-store.ts');
  const { runLoop, groupsOf, scopeLabel, fixTask, across } = await import('../tools/chat/review-loop.ts');
  const doc = await readStoryboard('dst-board');
  const loop = { kind: 'review' as const, scope: 'video' as const, scenes: ['two-questions', 'memory-layout'], brief: 'Match the picture: matte board, soft light from the top left.',
    refs: [{ id: 'img-ref1', file: 'img-ref1.png', mime: 'image/png', name: 'board.png' }], round: 1, max: 3, step: 'review' as const, status: 'running' as const, started: Date.now() };
  assert.equal(scopeLabel(doc, loop), 'the whole video');
  assert.deepEqual(groupsOf(doc, loop).map(g => [g.label, g.scenes.map(s => s.id)]), [['chapter 1 (1 of the 2 drawn), "Question"', ['two-questions']], ['chapter 2 (2 of the 2 drawn), "Memory"', ['memory-layout']]]);
  assert.deepEqual(groupsOf(doc, { ...loop, scope: 'scene', scenes: ['memory-layout'] }).map(g => g.label), [`the scene @board:dst-board/memory-layout "${doc.scenes[1].title}"`]);
  // a comment with a picture: the fixer is told the picture's id, to look at it
  const withPicture = { id: 'rvp1', n: 9, start: 15, end: 16, text: '[material] The board shines.\n[Area: x 0–50%, y 0–50% of the frame]', at: Date.now(), by: NOTE_REVIEWER, images: ['refs/review-img-cut42.jpg'] };
  assert.match(fixTask(doc, null, loop, [withPicture], groupsOf(doc, loop)[1]), /Comment 9 \(id rvp1\) on @board:dst-board\/memory-layout[^]*How it should look: img-cut42 \(attachment\)[^]*The creator's aim for this loop: "Match the picture/);

  await writeChat({ id: 'test-loop-video', scope: 'dst-board', title: 'Review & improve · Whole video', at: Date.now(), updated: Date.now(), engine: { engine: 'claude', model: 'opus' }, messages: [], approvals: [], changes: [], cost: 0, auto: true, loop });
  const asked: string[] = [];
  const add = (id: string, start: number, end: number, text: string) => updateStoryboard('dst-board', x => mergeStoryboard(x!, { notes: { add: [{ id, start, end, text, at: Date.now(), by: NOTE_REVIEWER }] } }));
  const change = (id: string, c: object) => updateStoryboard('dst-board', x => mergeStoryboard(x!, { notes: { change: { [id]: c } } }));
  const status = await runLoop('dst-board', 'test-loop-video', new AbortController().signal, () => undefined, async ({ prompt }) => {
    const now = prompt.slice(prompt.lastIndexOf('The review loop asks you')), agent = /asks you, the (\w+)/.exec(now)?.[1];
    const step = /its first look/.test(now) ? 'survey' : /part 1 of 2/.test(now) ? 'chapter 1' : /part 2 of 2/.test(now) ? 'chapter 2'
      : /These hold across every scene/.test(now) ? 'fix across' : agent === 'fixer' ? 'fix chapter' : /across every scene/.test(now) ? 'check across' : 'check chapter';
    asked.push(step);
    assert.match(now, /The creator's aim for this loop: "Match the picture[^]*img-ref1 \(board\.png\)/, step);
    if (step === 'survey') await add('rvall', 0, 32.5, '[material] The board is glossy; the picture\'s is matte.\n[Across every scene the loop reviews]');
    if (step === 'chapter 1') { assert.match(now, /Comments across every scene left already[^]*glossy/); await add('rvq1', 3, 4, '[light] Too flat.\n[Area: x 0–40%, y 0–40% of the frame]'); }
    if (step === 'fix across') { assert.doesNotMatch(now, /Too flat/); await change('rvall', { done: { at: Date.now(), reply: 'Roughness up in the look.' }, declined: null }); }
    if (step === 'fix chapter') { assert.match(now, /Too flat/); await change('rvq1', { done: { at: Date.now(), reply: 'Key light from the top left.' }, declined: null }); }
    if (step === 'check across') await change('rvall', { reply: { by: NOTE_REVIEWER, at: Date.now(), text: 'Matte now.', verdict: 'accepted' } });
    if (step === 'check chapter') await change('rvq1', { reply: { by: NOTE_REVIEWER, at: Date.now(), text: 'Lit.', verdict: 'accepted' } });
    return { text: `${step} answered.` };
  });
  assert.equal(status, 'accepted');
  assert.deepEqual(asked, ['survey', 'chapter 1', 'chapter 2', 'fix across', 'fix chapter', 'check across', 'check chapter']);
  const after = await readChat('dst-board', 'test-loop-video'), tasks = after.messages.filter(m => m.role === 'user');
  // the creator's picture goes with the first task alone; the aim is named in every one
  assert.deepEqual(tasks.map(m => m.images?.map(i => i.id) ?? []), [['img-ref1'], [], [], [], [], [], []]);
  assert.ok(across((await readStoryboard('dst-board')).sequence!.notes!.find(n => n.id === 'rvall')!));
  assert.match(after.messages.at(-1)!.text, /Review loop done: nothing is open \(2 comments in 1 round, every fix accepted\)/);
});

test('a version beside the take that plays: a shot copied whole with its own code, not played; a loop on it looks at it and changes it alone', async () => {
  const { copyTake, takesOf } = await import('../tools/motion/edits.ts');
  const { readMotion, writeMotion, codePath } = await import('../tools/motion/store.ts');
  const { reviewTask, fixTask, groupsOf, versionOf, momentsOf } = await import('../tools/chat/review-loop.ts');
  const { pastTake } = await import('../src/chat/types.ts');
  // a shot through the first two scenes, with a part of its own and an overlay, playing both
  const shot = 'two-questions@shot', span = ['two-questions', 'memory-layout'];
  await mkdir(path.dirname(codePath('dst-board', `${shot}/chip.js`)), { recursive: true });
  await writeFile(codePath('dst-board', `${shot}/chip.js`), 'export function build() {}');
  await writeFile(codePath('dst-board', `${shot}/overlay.js`), 'function draw(c, s, d) {}');
  await writeMotion('dst-board', { version: 1, look: { library: 'black-studio', dim: '3d' }, components: {}, play: { 'two-questions': shot, 'memory-layout': shot },
    sequences: { [shot]: { scene: 'two-questions', span, length: 20, instances: [], clips: [], dim: '3d', look: { tune: { light: 1 } },
      components: { chip: { about: 'a chip', size: [10, 10], params: {}, channels: {}, code: { file: `${shot}/chip.js` } } }, overlay: { file: `${shot}/overlay.js` } } } } as never);

  const r = await copyTake('dst-board', shot, 'light');
  assert.equal(r.key, 'two-questions@light');
  assert.deepEqual(r.files, ['takes/two-questions@light/chip.js', 'takes/two-questions@light/overlay.js']);
  const motion = (await readMotion('dst-board'))!, copy = motion.sequences['two-questions@light'];
  assert.deepEqual(copy.span, span);
  assert.deepEqual(copy.look, { tune: { light: 1 } });
  assert.equal(copy.components!.chip.code!.file, 'takes/two-questions@light/chip.js');
  assert.equal(copy.overlay!.file, 'takes/two-questions@light/overlay.js');
  assert.match(copy.made!.notes!, /a copy of two-questions@shot/);
  // its own files are its own: changing the copy's leaves the shot's as it was; the shot plays on
  await writeFile(codePath('dst-board', copy.components!.chip.code!.file), 'export function build() { /* light */ }');
  assert.equal(await readFile(codePath('dst-board', `${shot}/chip.js`), 'utf8'), 'export function build() {}');
  assert.deepEqual(motion.play, { 'two-questions': shot, 'memory-layout': shot });
  assert.deepEqual(takesOf(motion).map(t => [t.key, t.span?.length, t.plays]), [[shot, 2, span], ['two-questions@light', 2, []]]);
  await assert.rejects(copyTake('dst-board', shot, 'light'), /exists already/);
  await assert.rejects(copyTake('dst-board', shot, 'a b'), /letters, digits and dashes/);

  // a loop on the version: each scene drawn by it, the reviewer told to judge it, the fixer to change it alone
  const doc = await readStoryboard('dst-board');
  const loop = { kind: 'review' as const, scope: 'chapter' as const, chapter: 'memory', scenes: ['memory-layout'], take: 'two-questions@light', round: 1, max: 3, step: 'review' as const, status: 'running' as const, started: 1 };
  assert.ok(momentsOf(doc, motion, doc.scenes[1], loop.take).length > 0);
  const review = reviewTask(doc, motion, loop);
  assert.match(review, /memory-layout .*drawn by the version two-questions@light \(one shot from two-questions/);
  assert.match(review, /This loop works on the take two-questions@light, a version beside the one that plays: look_at draws it here/);
  assert.match(reviewTask(doc, motion, { ...loop, take: undefined }), /played by two-questions@shot/);
  const all = { all: true as const, label: 'chapter 2, across every scene', scenes: groupsOf(doc, loop)[0].scenes };
  const note = { id: 'rvt1', n: 1, start: doc.scenes[1].start, end: doc.scenes[1].end, text: '[light] Flat.\n[Across every scene the loop reviews]', at: 2, by: 'Reviewer' };
  const fix = fixTask(doc, motion, loop, [note], all);
  assert.match(fix, /changes it alone \(the tools refuse the rest\)[^]*the version that plays draws with those/);
  assert.match(fix, /once \(two-questions@light's own turn of the look and its own copies of the parts\)/);
  assert.deepEqual(versionOf({}, 'fixer', motion), []);

  // what the chat's api may do in such a loop: the take's own graph, parts and look, and what only adds
  const at = '/api/storyboards/dst-board/motion';
  assert.equal(pastTake(loop.take, 'POST', `${at}/ops`, { key: loop.take, ops: [] }), null);
  assert.equal(pastTake(loop.take, 'POST', `${at}/scene-look`, { key: loop.take, look: null }), null);
  assert.equal(pastTake(loop.take, 'POST', `${at}/still`, { scene: 'two-questions' }), null);
  assert.equal(pastTake(loop.take, 'POST', `${at}/${encodeURIComponent(loop.take)}/frames`, {}), null);
  assert.equal(pastTake(loop.take, 'GET', `${at}/look/knobs`, undefined), null);
  assert.equal(pastTake(loop.take, 'POST', `${at}/ops`, { key: shot, ops: [] }), `a change to ${shot}`);
  assert.equal(pastTake(loop.take, 'POST', `${at}/code`, { type: 'chip', edits: [] }), 'a change to the board\'s own');
  for (const p of [`${at}/look/apply`, `${at}/play`, `${at}/still/apply-parts`, `${at}/share`, '/api/storyboards/dst-board/regenerate'])
    assert.equal(pastTake(loop.take, 'POST', p, {}), `POST ${p}`);
  assert.equal(pastTake(loop.take, 'DELETE', `${at}/vector?name=x`, undefined), `DELETE ${at}/vector`);
});

test('a guide without some of its parts: the part under each heading runs to the next heading', async () => {
  const { withoutParts } = await import('../tools/chat/prompt.ts');
  const guide = 'Opening line.\n\nTHE STUDIO\nWhat it is.\n\nBUDGET\nFive dollars.\n\nHOW TO ANSWER\n- Short.';
  assert.equal(withoutParts(guide, ['BUDGET']), 'Opening line.\n\nTHE STUDIO\nWhat it is.\n\nHOW TO ANSWER\n- Short.');
  assert.equal(withoutParts('A\nTHE STUDIO\nx\nA SCENE INSIDE A SHOT\ny', ['THE STUDIO']), 'A\nA SCENE INSIDE A SHOT\ny');
});

test('where each node shows: once where it stays put, at each moment where it moves, the whole frame in one line', async () => {
  const { whereNodes } = await import('../tools/chat/where-nodes.ts');
  const frames = [
    { t: 1, nodes: [{ id: 'board', type: 'mobo', rect: [0, 0, 1600, 900] }, { id: 'die', type: 'die', rect: [160, 90, 320, 180] }, { id: 'cap', type: 'label', rect: [800, 450, 160, 90] }, { id: 'edge', type: 'bus', rect: [1596, 0, 4, 900] }] },
    { t: 2, nodes: [{ id: 'board', type: 'mobo', rect: [0, 0, 1600, 900] }, { id: 'die', type: 'die', rect: [176, 90, 320, 180] }, { id: 'cap', type: 'label', rect: [0, 0, 160, 90] }] },
  ];
  assert.equal(whereNodes(frames), 'Over the whole frame: board (mobo).\ndie: x 10–31%, y 10–30%\ncap (label): 1 s x 50–60%, y 50–60%; 2 s x 0–10%, y 0–10%');
});

test('a take summary: its clips one line each while they fit, read by scene, node or clip, an id it has not answered with the ones near it', async () => {
  const { takeSummary } = await import('../tools/storyboard-api/motion.ts');
  const word = (said: string, at: number) => ({ part: 'p1', word: 0, said, at, lead: 0, by: 'hand' });
  const seq = {
    scene: 'chip', instances: [{ id: 'camera', type: 'camera', about: 'The camera.', at: { x: 0, y: 0 } }, { id: 'die', type: 'die', about: 'The silicon.', at: { x: 1, y: 2, z: 3 }, params: { gap: 2 } }],
    clips: [{ id: 'cam-1', target: 'camera', verb: 'keys', channel: 'orbit', keys: [[0, null], [1, [0, 0, 1]]], start: word('Look', 1), length: 2, by: 'hand' },
      { id: 'cam-3', target: 'camera', verb: 'keys', channel: 'orbit', keys: [[0, null], [1, [0, 0, 2]]], start: { at: 4 }, length: 1, by: 'model' },
      { id: 'die-open-0', target: 'die', verb: 'drive', channel: 'open', to: 1, start: { at: 2 }, length: 1, by: 'hand' }],
  };
  const sv = { key: 'chip@v1', scene: 'chip', index: 0, title: 'The chip', duration: 6, seq, laid: [], solved: [['cam-1', [1, 3]], ['cam-3', [4, 5]], ['die-open-0', [2, 3]]], dropped: [], anchors: {}, parts: [], problems: [], coded: ['die'], sheets: {} };
  const view = { look: 'Black Studio (3D)', defs: { die: { type: 'die', about: 'A die.' } }, coded: ['die'], scenes: [sv], play: { chip: 'chip@v1' } };
  const doc = { id: 'b', scenes: [] } as unknown as Parameters<typeof takeSummary>[0];
  const ask = (q = '') => takeSummary(doc, view as unknown as Parameters<typeof takeSummary>[1], sv as unknown as Parameters<typeof takeSummary>[2], new URLSearchParams(q));
  const [, all] = ask() as [number, { clips: string[]; nodes: string[]; types: string[] }];
  assert.deepEqual(all.clips, ['cam-1 · camera · keys orbit · 1–3 s · on "Look" · by hand', 'cam-3 · camera · keys orbit · 4–5 s', 'die-open-0 · die · open → 1 · 2–3 s · by hand']);
  assert.deepEqual(all.nodes, ['camera (camera) at 0, 0 — The camera.', 'die (die) at 1, 2, 3 — The silicon.']);
  assert.deepEqual(all.types, ['die: A die.']);
  const [, one] = ask('node=die') as [number, { nodes: { id: string; params: object }[]; clips: string[] }];
  assert.deepEqual([one.nodes[0].params, one.clips], [{ gap: 2 }, ['die-open-0 · die · open → 1 · 2–3 s · by hand']]);
  const [, scene] = ask('scene=chip') as [number, { clips: string[] }];
  assert.equal(scene.clips.length, 3);
  assert.equal(ask('scene=elsewhere')[0], 404);
  const [code, miss] = ask('clip=cam-2') as [number, { error: string }];
  assert.equal(code, 404);
  assert.match(miss.error, /cam-2: none; like it: cam-1 \(1–3 s\), cam-3 \(4–5 s\)/);
  const [, some] = ask('clip=cam-3,cam-9') as [number, { clips: { id: string; keys: unknown[] }[]; missing: string[] }];
  assert.deepEqual([some.clips.map(c => c.id), some.missing.length], [['cam-3'], 1]);
});
