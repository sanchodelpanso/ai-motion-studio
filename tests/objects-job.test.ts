// Lifting objects out of a canvas look's scenes, in two steps: a model names candidates (nothing is written), the creator
// approves them, and only those are written: checked on their own and sent back when they do not draw, saved to the
// library and copied into the look's style; each scene is rewritten to call them, with its old code kept to put back.
// The block in the style survives a style written anew.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { cp, mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { ChatClient, ChatRequest, ChatResult } from '../src/agents/ollama.ts';
import { functionSource, keepObjects, numbered, placeable, placementProblem, withObjects, withoutObjects, type CanvasObject } from '../src/storyboard/canvas-objects.ts';
import { beforeItsRun, earlierDrawings } from '../src/storyboard/types.ts';

const BOARD = 'why-arr-3-is-instant-but-finding-42-is-n', LOOK = 'objtest01';
let data: string, job: typeof import('../tools/objects-job.ts'), store: typeof import('../tools/storyboard-store.ts');
const OLD = `function draw(c, s, d) {\n  function crate(x, y) { c.fillStyle = P.ink; c.fillRect(x - 40, y - 40, 80, 80); }\n  crate(400, 300);\n  crate(900, 500 + s);\n}`;
const NEW = `function draw(c, s, d) {\n  crate(c, 400, 300);\n  crate(c, 900, 500 + s);\n}`;
const CRATE = 'function crate(c, x, y, sc = 1, o = {}) { c.fillStyle = o.color || P.ink; c.fillRect(x - 40 * sc, y - 40 * sc, 80 * sc, 80 * sc); }';

before(async () => {
  data = await mkdtemp(path.join(os.tmpdir(), 'objects-'));
  await mkdir(path.join(data, 'storyboards'), { recursive: true });
  await cp(path.join(import.meta.dirname, '..', 'storyboards', `${BOARD}.json`), path.join(data, 'storyboards', `${BOARD}.json`));
  process.env.CS_MOTION_DATA = data;
  job = await import('../tools/objects-job.ts');
  store = await import('../tools/storyboard-store.ts');
  const doc = await store.readStoryboard(BOARD), base = doc.looks2d![0], [a, b] = doc.scenes.map(s => s.id);
  await store.updateStoryboard(BOARD, d => ({ ...d!, looks2d: [...d!.looks2d!, { ...base, id: LOOK, name: 'Object test', library: { look: 'object-test', version: 'v1' },
    scenes: { [a]: { code: OLD, hash: 'h', at: 1 }, [b]: { code: base.scenes[Object.keys(base.scenes)[0]].code, hash: 'h', at: 1 } } }] }));
});
after(() => rm(data, { recursive: true, force: true }));

const reply = (content: string): ChatResult => ({ content, evalCount: 1, evalSeconds: 0, loadSeconds: 0, totalSeconds: 0, cost: 0.01 });
const until = async (what: () => unknown) => { for (let k = 0; k < 3000 && !what(); k++) await new Promise(r => setTimeout(r, 10)); assert.ok(what(), 'waited too long'); };

test('the style keeps one block of library objects, and a style written anew keeps it', () => {
  const o: CanvasObject = { name: 'crate', means: 'a crate', params: 'crate(c, x, y)', code: CRATE, from: { board: 'b', look: 'l', scenes: [] }, at: 0 };
  const style = withObjects('const P = {};', [o]);
  assert.match(style, /Library objects[\s\S]*function crate[\s\S]*End of library objects/);
  assert.equal(withObjects(style, [o]), style, 'written again, not twice');
  assert.equal(withoutObjects(style), 'const P = {};');
  assert.match(keepObjects({ style, objects: ['crate'] }, 'const P = { ink: 1 };'), /^const P = \{ ink: 1 \};\n\n\/\/ ── Library objects[\s\S]*function crate/);
  assert.equal(keepObjects({ style: 'x', objects: undefined }, 'y'), 'y');
});

test('analyzing names candidates without writing anything; the review keeps what the page and the creator change', async () => {
  const doc = await store.readStoryboard(BOARD), [a, b] = doc.scenes.map(s => s.id);
  const asked: string[] = [];
  let analyses = 0;
  const client: ChatClient = { chat: async (req: ChatRequest) => {
    const prompt = String(req.messages.at(-1)!.content);
    asked.push(prompt);
    // First not JSON: sent back once.
    if (analyses++ === 0) return reply('Here are the objects I found: a crate.');
    return reply(JSON.stringify({ candidates: [
      { name: 'crate', means: 'a square crate', scene: a, at: { fn: 'crate' } },
      { name: 'crate', means: 'a square crate', scene: a, at: { fn: 'crate' } },
      { name: 'slab', means: 'the two crates as one slab', scene: a, at: { lines: [3, 4] } },
      { name: 'ghost', means: 'x', scene: a, at: { fn: 'noSuchFunction' } },
      { name: 'lost', means: 'x', scene: a, at: { lines: [3, 99] } },
      { name: 'box', means: 'a name the kit has', scene: a, at: { fn: 'crate' } },
      { name: 'nowhere', means: 'x', scene: 'nope', at: { fn: 'crate' } },
    ] }));
  } };
  const started = await job.startAnalyzeJob(BOARD, { look: LOOK, scenes: [a, b], engine: 'ollama', model: 'fake' }, client);
  assert.equal(started.phase, 'analyze');
  assert.equal(started.kind, 'analyze');
  await until(() => !job.objectsJobStatus(BOARD).job);
  const last = job.objectsJobStatus(BOARD).last!;
  assert.equal(last.ok, true, last.error ?? '');
  assert.equal(last.kind, 'analyze');
  assert.equal(analyses, 2, 'the reply that was not JSON was sent back once');
  assert.match(asked[0], /Name the objects/);
  assert.match(asked[0], /^ ?3 {2}\s*crate\(400, 300\);/m, 'the scene is shown with its line numbers');
  assert.match(asked[0], /Functions it can name: [^\n]*crate/);

  const review = (await job.readReview(BOARD, LOOK))!;
  assert.deepEqual(review.candidates.map(c => [c.id, c.name, c.at, c.status]), [['c1', 'crate', { fn: 'crate' }, 'proposed'], ['c2', 'slab', { lines: [3, 4] }, 'proposed']], 'bad placements, taken names and repeats are left out');
  assert.deepEqual(review.sceneAt, { [a]: 1, [b]: 1 });
  assert.deepEqual((await job.readObjects('object-test')).objects, [], 'nothing is written to the library before the creator approves');
  assert.equal((await store.readStoryboard(BOARD)).looks2d!.find(l => l.id === LOOK)!.scenes[a].code, OLD, 'no scene is rewritten');
  await assert.rejects(job.startExtractJob(BOARD, { look: LOOK, engine: 'ollama', model: 'fake' }, client), /Approve at least one/);

  // The page measures; the creator approves one and moves the other's box onto another call.
  let now = await job.patchReview(BOARD, LOOK, [
    { id: 'c1', status: 'approved', bounds: { '1.2': [0.1, 0.2, 0.3, 0.4] } },
    { id: 'c2', status: 'discarded', problem: 'It draws nothing at the moments looked at.' },
    { id: 'unknown', status: 'approved' },
  ]);
  assert.deepEqual(now.candidates.map(c => c.status), ['approved', 'discarded']);
  assert.deepEqual(now.candidates[0].bounds, { '1.2': [0.1, 0.2, 0.3, 0.4] });
  now = await job.patchReview(BOARD, LOOK, [{ id: 'c2', status: 'proposed', problem: null, at: { fn: 'crate' } }]);
  assert.deepEqual([now.candidates[1].status, now.candidates[1].at, now.candidates[1].problem], ['proposed', { fn: 'crate' }, undefined]);
  await assert.rejects(job.patchReview(BOARD, LOOK, [{ id: 'c1', at: { fn: 'noSuchFunction' } }]), /No function noSuchFunction/);
  await assert.rejects(job.patchReview(BOARD, LOOK, [{ id: 'c1', bounds: { '1': [0, 0, 5, 1] } }]), /fractions of the frame/);
  await assert.rejects(job.patchReview(BOARD, LOOK, [{ id: 'c1', status: 'maybe' as 'approved' }]), /Unknown status/);
  await assert.rejects(job.patchReview(BOARD, LOOK, [{ id: 'c1', name: 'Not-Camel' }]), /camelCase/);
  await assert.rejects(job.patchReview(BOARD, LOOK, [{ id: 'c1', name: 'box' }]), /taken/);
  now = await job.patchReview(BOARD, LOOK, [{ id: 'c1', name: 'wooden' }]);
  assert.equal(now.candidates[0].name, 'wooden', 'a candidate can be renamed');
  await job.patchReview(BOARD, LOOK, [{ id: 'c1', name: 'crate' }]);
  assert.equal((await job.readReview(BOARD, LOOK))!.candidates[0].status, 'approved', 'a refused change changes nothing');
});

test('only approved candidates are written to the library and the look; each scene calls them, its old code kept', async () => {
  const doc = await store.readStoryboard(BOARD), [a, b] = doc.scenes.map(s => s.id);
  await job.patchReview(BOARD, LOOK, [{ id: 'c2', status: 'discarded' }]);
  const asked: string[] = [];
  let writes = 0;
  const client: ChatClient = { chat: async (req: ChatRequest) => {
    const prompt = String(req.messages.at(-1)!.content);
    asked.push(prompt);
    if (/Write the objects|could not be used/.test(prompt)) {
      // First one that does not draw on its own: sent back, then right.
      return reply(JSON.stringify({ objects: [{ name: 'crate', means: 'a square crate', params: 'crate(c, x, y, sc = 1, o = {})', code: writes++ === 0 ? 'function crate(c, x, y) { nope(); }' : CRATE }, { name: 'slab', means: 'discarded, so not asked for', params: 'slab(c)', code: 'function slab(c) {}' }] }));
    }
    return reply(`\`\`\`js\n${NEW}\n\`\`\``);
  } };
  const started = await job.startExtractJob(BOARD, { look: LOOK, engine: 'ollama', model: 'fake' }, client);
  assert.equal(started.kind, 'extract');
  assert.deepEqual(started.scenes, [a], 'only the scenes of approved candidates');
  await until(() => !job.objectsJobStatus(BOARD).job);
  const last = job.objectsJobStatus(BOARD).last!;
  assert.equal(last.ok, true, last.error ?? '');
  assert.deepEqual(last.found, ['crate']);
  assert.equal(writes, 2, 'the object that did not draw was sent back once');
  assert.match(asked[0], /### crate: a square crate[\s\S]*drawn by function crate[\s\S]*function crate\(x, y\) \{ c\.fillStyle = P\.ink/);
  assert.match(asked[0], /Called as:\n- `crate\(400, 300\);`/);
  assert.doesNotMatch(asked[0], /slab/, 'a discarded candidate is not written');
  assert.match(asked[1], /crate does not draw on its own/);

  const lib = JSON.parse(await readFile(path.join(data, 'library', 'objects', 'object-test.json'), 'utf8'));
  assert.deepEqual(lib.objects.map((o: CanvasObject) => o.name), ['crate']);
  assert.deepEqual(lib.objects[0].from, { board: BOARD, look: LOOK, scenes: [a] });

  const look = (await store.readStoryboard(BOARD)).looks2d!.find(l => l.id === LOOK)!;
  assert.deepEqual(look.objects, ['crate']);
  assert.match(look.style, /Library objects[\s\S]*function crate\(c, x, y/);
  assert.equal(look.scenes[a].code, NEW, 'the scene calls the object');
  assert.equal(earlierDrawings(look.scenes[a])[0].code, OLD, 'its old code is kept to put back');
  assert.equal(beforeItsRun(look.scenes[a]), 0);
  assert.deepEqual(last.done, [a]);
  assert.ok(!look.scenes[b].earlier, 'a scene with no approved candidate is left as it is');
  assert.match(asked.find(p => /Rewrite it to call the objects/.test(p))!, /crate\(c, x, y, sc = 1, o = \{\}\)/);

  // What was lifted leaves the review; the one the creator discarded stays.
  assert.deepEqual((await job.readReview(BOARD, LOOK))!.candidates.map(c => [c.id, c.status]), [['c2', 'discarded']]);

  // Taken out of the board's style, the library still has it; copied in again, the block is back as it was.
  const plain = await job.syncObjects(BOARD, LOOK, []);
  assert.match(plain.looks2d!.find(l => l.id === LOOK)!.style, /function crate/, 'syncing keeps what the look has');
});

test('an approved candidate that is a library object writes nothing and rewrites its scene; a scene drawn again since is left alone', async () => {
  const doc = await store.readStoryboard(BOARD), [a, b] = doc.scenes.map(s => s.id);
  // As if the first run could not rewrite scene a, and b was rewritten.
  await store.updateStoryboard(BOARD, d => ({ ...d!, looks2d: d!.looks2d!.map(l => l.id !== LOOK ? l : { ...l, scenes: { ...l.scenes, [a]: { code: OLD, hash: 'h', at: 2 }, [b]: { code: NEW, hash: 'h', at: 2 } } }) }));
  let rewrites = 0, writes = 0;
  const client: ChatClient = { chat: async (req: ChatRequest) => {
    const prompt = String(req.messages.at(-1)!.content);
    if (/Name the objects/.test(prompt)) {
      assert.match(prompt, /crate\(c, x, y, sc = 1, o = \{\}\): a square crate/, 'the library is listed');
      // Named again by the model, though it is in the library now: it is that object.
      return reply(JSON.stringify({ candidates: [{ name: 'crate', means: 'a crate', scene: a, at: { fn: 'crate' }, reuse: 'crate' }, { name: 'crate', means: 'a crate', scene: b, at: { fn: 'crate' } }] }));
    }
    if (/Write the objects/.test(prompt)) writes++;
    else rewrites++;
    return reply(`\`\`\`js\n${NEW}\n\`\`\``);
  } };
  await job.startAnalyzeJob(BOARD, { look: LOOK, scenes: [a, b], engine: 'ollama', model: 'fake' }, client);
  await until(() => !job.objectsJobStatus(BOARD).job);
  const review = (await job.readReview(BOARD, LOOK))!;
  assert.deepEqual(review.candidates.map(c => [c.scene === a ? 'a' : 'b', c.name, c.reuse]), [['a', 'crate', 'crate'], ['b', 'crate', 'crate']], 'a library object is a reuse');
  await job.patchReview(BOARD, LOOK, review.candidates.map(c => ({ id: c.id, status: 'approved' as const })));

  // Scene b is drawn again after it was read.
  await store.updateStoryboard(BOARD, d => ({ ...d!, looks2d: d!.looks2d!.map(l => l.id !== LOOK ? l : { ...l, scenes: { ...l.scenes, [b]: { ...l.scenes[b], at: 9 } } }) }));
  await job.startExtractJob(BOARD, { look: LOOK, engine: 'ollama', model: 'fake' }, client);
  await until(() => !job.objectsJobStatus(BOARD).job);
  const last = job.objectsJobStatus(BOARD).last!;
  assert.equal(last.ok, true, last.error ?? '');
  assert.deepEqual(last.found, [], 'nothing new went to the library');
  assert.deepEqual(last.done, [a]);
  assert.equal(writes, 0);
  assert.equal(rewrites, 1, 'the scene that already calls it costs no call');
  const look = (await store.readStoryboard(BOARD)).looks2d!.find(l => l.id === LOOK)!;
  assert.equal(look.scenes[a].code, NEW);
  assert.equal(look.scenes[b].at, 9, 'scene b is as it was');
  assert.deepEqual((await job.readReview(BOARD, LOOK))!.candidates.map(c => c.scene), [b], 'the candidate of the scene drawn again stays');
  await job.startAnalyzeJob(BOARD, { look: LOOK, scenes: [b], engine: 'ollama', model: 'fake' }, client);
  await until(() => !job.objectsJobStatus(BOARD).job);
  await job.clearReview(BOARD, LOOK);
  assert.equal(await job.readReview(BOARD, LOOK), null);
});

test('a function is cut out of its scene by its braces, and a placement is checked against the code', () => {
  const code = `function draw(c, s, d) {\n  function hand(x, y = {a: 1}) { c.fillText("}", x, y); /* } */ if (x) { c.fill(); } }\n  hand(1, 2);\n}`;
  assert.equal(functionSource(code, 'hand'), `function hand(x, y = {a: 1}) { c.fillText("}", x, y); /* } */ if (x) { c.fill(); } }`);
  assert.equal(functionSource(code, 'nope'), '');
  assert.deepEqual(placeable(code, 'function badge() {}\nfunction background() {}'), ['hand', 'badge']);
  assert.equal(placementProblem({ fn: 'hand' }, code, ''), null);
  assert.match(placementProblem({ fn: 'draw' }, code, '')!, /No function draw/);
  assert.equal(placementProblem({ lines: [2, 3] }, code, ''), null);
  assert.match(placementProblem({ lines: [3, 2] }, code, '')!, /not lines of the scene/);
  assert.match(placementProblem({ fn: 'hand', lines: [1, 2] }, code, '')!, /one of them/);
  assert.match(numbered('a\nb'), /^1 {2}a\n2 {2}b$/);
});

test('an object revised from a note is proposed, checked against the scenes that call it, kept, and put back', async () => {
  const doc = await store.readStoryboard(BOARD), [a] = doc.scenes.map(s => s.id);
  const BIGGER = CRATE.replace('80 * sc, 80 * sc', '120 * sc, 120 * sc');
  const asked: { prompt: string; images?: string[] }[] = [];
  let first = true;
  const client: ChatClient = { chat: async (req: ChatRequest) => {
    const m = req.messages.at(-1)!;
    asked.push({ prompt: String(m.content), images: m.images });
    // First a version that breaks the scene calling it (it reads a variable that is not there): sent back.
    if (first) { first = false; return reply(`\`\`\`js\nfunction crate(c, x, y, sc = 1, o = {}) { c.fillRect(x, y, missing, 1); }\n\`\`\``); }
    return reply(`\`\`\`js\n${BIGGER}\n\`\`\``);
  } };
  const picture = 'data:image/png;base64,iVBORw0KGgo=';
  const proposal = await job.reviseObject(BOARD, { look: LOOK, name: 'crate', note: 'Make it bigger.', engine: 'claude', model: 'fake', picture }, client);
  assert.equal(proposal.code, BIGGER);
  assert.equal(proposal.params, 'crate(c, x, y, sc = 1, o = {})');
  assert.match(asked[0].prompt, /Make it bigger\.[\s\S]*Keep its name and its parameters/);
  assert.match(asked[0].prompt, /crate\(c, 400, 300\)/, 'how scenes call it is shown');
  assert.deepEqual(asked[0].images, ['iVBORw0KGgo='], 'it sees the object as drawn now');
  assert.match(asked[1].prompt, /On its own|now fails/);
  let look = (await store.readStoryboard(BOARD)).looks2d!.find(l => l.id === LOOK)!;
  assert.doesNotMatch(look.style, /120 \* sc/, 'nothing changes before it is kept');

  look = (await job.keepObject(BOARD, LOOK, proposal)).looks2d!.find(l => l.id === LOOK)!;
  assert.match(look.style, /120 \* sc/, 'kept: the board takes it');
  const lib = JSON.parse(await readFile(path.join(data, 'library', 'objects', 'object-test.json'), 'utf8'));
  const crate = lib.objects.find((o: CanvasObject) => o.name === 'crate');
  assert.equal(crate.code, BIGGER);
  assert.equal(crate.note, 'Make it bigger.');
  assert.equal(crate.earlier[0].code, CRATE, 'the version before is kept');
  await assert.rejects(job.keepObject(BOARD, LOOK, { name: 'crate', code: 'function crate(c) { nope(); }', note: '' }), /On its own|fails/, 'a version that breaks is refused when kept too');

  look = (await job.putBackObject(BOARD, LOOK, 'crate')).looks2d!.find(l => l.id === LOOK)!;
  assert.doesNotMatch(look.style, /120 \* sc/);
  assert.match(look.style, /80 \* sc/);
  void a;
});

test('a scene writer is told to draw with the look\'s library objects', async () => {
  const { scenePrompt } = await import('../src/storyboard/animatic.ts');
  const doc = await store.readStoryboard(BOARD), look = doc.looks2d!.find(l => l.id === LOOK)!;
  const prompt = scenePrompt({ doc, index: 0, style: look.style, styled: true });
  assert.match(prompt, /## The look's library objects[\s\S]*never draw it by hand[\s\S]*- crate\(c, x, y, sc = 1, o = \{\}\): a square crate/);
  assert.doesNotMatch(scenePrompt({ doc, index: 0, style: 'const P = {};', styled: true }), /library objects/, 'no objects, no section');
});

test('a look not from the library, or a scene graph look, is refused', async () => {
  const doc = await store.readStoryboard(BOARD), mine = doc.looks2d!.find(l => !l.library && !l.graph);
  if (mine) await assert.rejects(job.startAnalyzeJob(BOARD, { look: mine.id, scenes: [doc.scenes[0].id], engine: 'ollama', model: 'fake' }), /did not come from one/);
  await assert.rejects(job.startAnalyzeJob(BOARD, { look: LOOK, scenes: [], engine: 'ollama', model: 'fake' }), /Pick scenes drawn/);
});
