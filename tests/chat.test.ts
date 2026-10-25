// The studio's chat (docs/chat-plan.md) without a model: its @references, the check that a request put to the
// creator is a route the app has, assets copied between storyboards, the index the chat reads, and a turn whose
// engine answers from a script while its tools write what they did, which ends in the chat as one answer with its
// steps, pictures, changes and requests.
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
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
const { addEffect, readChat, readTurn, writeChat } = await import('../tools/chat/store.ts');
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
  assert.match(read, new RegExp(`look_at \\{board: "note-board", scene: "${s.id}", times: \\[1.5\\]\\}`));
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
