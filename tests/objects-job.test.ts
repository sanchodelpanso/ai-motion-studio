// Lifting objects out of a canvas look's scenes: what a model finds is checked on its own and sent back when it does
// not draw, saved to the library and copied into the look's style; each scene is rewritten to call it, with its old
// code kept to put back. The block in the style survives a style written anew.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { cp, mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { ChatClient, ChatRequest, ChatResult } from '../src/agents/ollama.ts';
import { keepObjects, withObjects, withoutObjects, type CanvasObject } from '../src/storyboard/canvas-objects.ts';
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

test('objects found in the scenes go to the library and the look; each scene calls them, its old code kept', async () => {
  const doc = await store.readStoryboard(BOARD), [a, b] = doc.scenes.map(s => s.id);
  let finds = 0;
  const asked: string[] = [];
  const client: ChatClient = { chat: async (req: ChatRequest) => {
    const prompt = String(req.messages.at(-1)!.content);
    asked.push(prompt);
    if (/Find the objects|could not be used/.test(prompt)) {
      // First a broken one beside the good one: it is sent back, then left out.
      return reply(JSON.stringify({ objects: [
        { name: 'crate', means: 'a square crate', params: 'crate(c, x, y, sc = 1, o = {})', scenes: [a], code: CRATE },
        ...(finds++ === 0 ? [{ name: 'brokenThing', means: 'x', params: 'brokenThing(c, x, y)', scenes: [a], code: 'function brokenThing(c, x, y) { nope(); }' }] : []),
      ] }));
    }
    return reply(`\`\`\`js\n${NEW}\n\`\`\``);
  } };
  const started = await job.startObjectsJob(BOARD, { look: LOOK, scenes: [a, b], engine: 'ollama', model: 'fake' }, client);
  assert.equal(started.phase, 'find');
  await until(() => !job.objectsJobStatus(BOARD).job);
  const last = job.objectsJobStatus(BOARD).last!;
  assert.equal(last.ok, true, last.error ?? '');
  assert.deepEqual(last.found, ['crate']);
  assert.equal(finds, 2, 'the broken object was sent back once');
  assert.match(asked[1], /brokenThing does not draw on its own/);

  const lib = JSON.parse(await readFile(path.join(data, 'library', 'objects', 'object-test.json'), 'utf8'));
  assert.deepEqual(lib.objects.map((o: CanvasObject) => o.name), ['crate']);
  assert.deepEqual(lib.objects[0].from, { board: BOARD, look: LOOK, scenes: [a] });

  const look = (await store.readStoryboard(BOARD)).looks2d!.find(l => l.id === LOOK)!;
  assert.deepEqual(look.objects, ['crate']);
  assert.match(look.style, /Library objects[\s\S]*function crate\(c, x, y/);
  assert.equal(look.scenes[a].code, NEW, 'the scene calls the object');
  assert.equal(earlierDrawings(look.scenes[a])[0].code, OLD, 'its old code is kept to put back');
  assert.equal(beforeItsRun(look.scenes[a]), 0);
  assert.deepEqual(last.done, [a], 'a scene that draws none of them is left as it is');
  assert.ok(!look.scenes[b].earlier);
  assert.match(asked.find(p => /Rewrite it to call the objects/.test(p))!, /crate\(c, x, y, sc = 1, o = \{\}\)/);

  // Taken out of the board's style, the library still has it; copied in again, the block is back as it was.
  const plain = await job.syncObjects(BOARD, LOOK, []);
  assert.match(plain.looks2d!.find(l => l.id === LOOK)!.style, /function crate/, 'syncing keeps what the look has');
});

test('a rerun rewrites a scene that still draws a library object by hand, and skips one that calls it', async () => {
  const doc = await store.readStoryboard(BOARD), [a, b] = doc.scenes.map(s => s.id);
  // As if the first run could not rewrite scene a, and b was rewritten.
  await store.updateStoryboard(BOARD, d => ({ ...d!, looks2d: d!.looks2d!.map(l => l.id !== LOOK ? l : { ...l, scenes: { ...l.scenes, [a]: { code: OLD, hash: 'h', at: 2 }, [b]: { code: NEW, hash: 'h', at: 2 } } }) }));
  let rewrites = 0;
  const client: ChatClient = { chat: async (req: ChatRequest) => {
    const prompt = String(req.messages.at(-1)!.content);
    if (/Find the objects/.test(prompt)) {
      assert.match(prompt, /crate\(c, x, y, sc = 1, o = \{\}\): a square crate/, 'the library is listed to reuse');
      return reply(JSON.stringify({ objects: [], reused: [{ name: 'crate', scenes: [a, b] }, { name: 'notInLibrary', scenes: [a] }] }));
    }
    rewrites++;
    return reply(`\`\`\`js\n${NEW}\n\`\`\``);
  } };
  await job.startObjectsJob(BOARD, { look: LOOK, scenes: [a, b], engine: 'ollama', model: 'fake' }, client);
  await until(() => !job.objectsJobStatus(BOARD).job);
  const last = job.objectsJobStatus(BOARD).last!;
  assert.equal(last.ok, true, last.error ?? '');
  assert.deepEqual(last.found, [], 'nothing new went to the library');
  assert.deepEqual(last.done, [a]);
  assert.equal(rewrites, 1, 'the scene that already calls it costs no call');
  const look = (await store.readStoryboard(BOARD)).looks2d!.find(l => l.id === LOOK)!;
  assert.equal(look.scenes[a].code, NEW);
  assert.equal(look.scenes[b].at, 2, 'scene b is as it was');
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
  if (mine) await assert.rejects(job.startObjectsJob(BOARD, { look: mine.id, scenes: [doc.scenes[0].id], engine: 'ollama', model: 'fake' }), /did not come from one/);
  await assert.rejects(job.startObjectsJob(BOARD, { look: LOOK, scenes: [], engine: 'ollama', model: 'fake' }), /Pick scenes drawn/);
});
