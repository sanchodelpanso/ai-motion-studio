// Lifting objects out of a canvas look's scenes, in two steps: a model names candidates (nothing is written), the creator
// approves them, and only those are written: checked on their own and sent back when they do not draw, saved to the
// library and copied into the look's style; each scene is rewritten to call them, with its old code kept to put back.
// The block in the style survives a style written anew.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { ChatClient, ChatRequest, ChatResult } from '../src/agents/ollama.ts';
import { removeHelpers, placeHelper } from '../src/storyboard/look-things.ts';
import { objectCodeProblem } from '../src/storyboard/canvas-objects.ts';
import { applyEdits, dependencies, functionSource, pieceOf, topLevel, videoHelpers, keepObjects, numbered, placeable, placementProblem, withObjects, withoutObjects, type CanvasObject } from '../src/storyboard/canvas-objects.ts';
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
  assert.equal((await job.readReview(BOARD, LOOK))!.candidates[0].status, 'approved', 'a refused change changes nothing');
});

test('merged candidates: in one scene one object drawn by all their code, across scenes one name', async () => {
  const doc = await store.readStoryboard(BOARD), [a, b] = doc.scenes.map(s => s.id);
  const was = (await job.readReview(BOARD, LOOK))!;
  const extra = [
    { id: 'c8', name: 'crateLid', means: 'a lid', scene: a, at: { lines: [3, 3] as [number, number] }, status: 'approved' as const, bounds: { '1': [0.5, 0.5, 0.1, 0.1] as [number, number, number, number] } },
    { id: 'c9', name: 'otherCrate', means: 'a crate elsewhere', scene: b, at: { fn: 'draw' }, status: 'proposed' as const },
  ];
  await writeFile(path.join(data, 'renders', 'objects-review', BOARD, `${LOOK}.json`), JSON.stringify({ ...was, candidates: [{ ...was.candidates[0], bounds: { '1': [0.1, 0.1, 0.1, 0.1] } }, ...extra] }));
  const merged = await job.mergeCandidates(BOARD, LOOK, 'c1', ['c8', 'c9']);
  assert.deepEqual(merged.candidates.map(c => c.id), ['c1', 'c9'], 'the one in the same scene is folded in');
  const one = merged.candidates[0];
  assert.deepEqual([one.at, one.also, one.status], [{ fn: 'crate' }, [{ lines: [3, 3] }], 'approved']);
  assert.deepEqual(one.bounds!['1'].map(n => Math.round(n * 100) / 100), [0.1, 0.1, 0.5, 0.5], 'its box covers both');
  assert.deepEqual([merged.candidates[1].name, merged.candidates[1].means, merged.candidates[1].scene], ['crate', 'a square crate', b], 'across scenes it takes the name');
  await assert.rejects(job.mergeCandidates(BOARD, LOOK, 'c1', []), /two at least/);
  // Moved onto one call, the merged pieces go.
  const moved = await job.patchReview(BOARD, LOOK, [{ id: 'c1', at: { fn: 'crate' } }]);
  assert.equal(moved.candidates[0].also, undefined);
  await writeFile(path.join(data, 'renders', 'objects-review', BOARD, `${LOOK}.json`), JSON.stringify(was));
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

test('an approved candidate that is a library object writes nothing and rewrites its scene; what calls one already is not a candidate; a scene drawn again since is left alone', async () => {
  const doc = await store.readStoryboard(BOARD), [a, b] = doc.scenes.map(s => s.id);
  // As if the first run could not rewrite scene a, and b was rewritten.
  await store.updateStoryboard(BOARD, d => ({ ...d!, looks2d: d!.looks2d!.map(l => l.id !== LOOK ? l : { ...l, scenes: { ...l.scenes, [a]: { code: OLD, hash: 'h', at: 2 }, [b]: { code: NEW, hash: 'h', at: 2 } } }) }));
  let rewrites = 0, writes = 0;
  const asked: string[] = [];
  const client: ChatClient = { chat: async (req: ChatRequest) => {
    const prompt = String(req.messages.at(-1)!.content);
    if (/Name the objects/.test(prompt)) {
      assert.match(prompt, /crate\(c, x, y, sc = 1, o = \{\}\): a square crate/, 'the library is listed');
      // Named again by the model, though it is in the library now: it is that object.
      assert.doesNotMatch(prompt.split(`### ${b}`)[1], /Functions it can name: [^\n]*crate/, 'a library object is not a function to name');
      assert.match(prompt, /calling an object of the library is done already/);
      // Named again by the model, though it is in the library now: it is that object. Scene b calls it already.
      return reply(JSON.stringify({ candidates: [{ name: 'crate', means: 'a crate', scene: a, at: { fn: 'crate' }, reuse: 'crate' }, { name: 'crate', means: 'a crate', scene: b, at: { fn: 'crate' } }, { name: 'crate', means: 'a crate', scene: b, at: { fn: 'draw' }, reuse: 'crate' }] }));
    }
    if (/Write the objects/.test(prompt)) { writes++; return reply('{}'); }
    rewrites++;
    if (/could not be used/.test(prompt)) asked.push(prompt);
    else assert.match(prompt, /<<<<<<< SEARCH/, 'the rewrite asks for edits');
    // Edits, not the whole scene: first one that matches nothing, sent back once.
    const edit = (search: string) => `<<<<<<< SEARCH\n${search}\n=======\n  crate(c, 400, 300);\n  crate(c, 900, 500 + s);\n>>>>>>> REPLACE`;
    return reply(rewrites === 1 ? edit('  crate(1, 2);') : edit(OLD.split('\n').slice(1, 4).join('\n')));
  } };
  await job.startAnalyzeJob(BOARD, { look: LOOK, scenes: [a, b], engine: 'ollama', model: 'fake' }, client);
  await until(() => !job.objectsJobStatus(BOARD).job);
  const review = (await job.readReview(BOARD, LOOK))!;
  assert.deepEqual(review.candidates.map(c => [c.scene === a ? 'a' : 'b', c.name, c.reuse]), [['a', 'crate', 'crate']], 'a library object is a reuse; scene b, which calls it, has nothing to lift');
  await job.patchReview(BOARD, LOOK, review.candidates.map(c => ({ id: c.id, status: 'approved' as const })));
  // A library object is done: no candidate points at it, nor is moved onto it.
  const style = (await store.readStoryboard(BOARD)).looks2d!.find(l => l.id === LOOK)!.style;
  assert.match(placementProblem({ fn: 'crate' }, NEW, style)!, /No function crate/);
  assert.equal(placementProblem({ fn: 'crate' }, OLD, style), null, 'a scene that draws its own crate can point at it');

  // Scene a drawn again after it was read: nothing to extract until it is read again.
  await store.updateStoryboard(BOARD, d => ({ ...d!, looks2d: d!.looks2d!.map(l => l.id !== LOOK ? l : { ...l, scenes: { ...l.scenes, [a]: { ...l.scenes[a], at: 9 } } }) }));
  await assert.rejects(job.startExtractJob(BOARD, { look: LOOK, engine: 'ollama', model: 'fake' }, client), /drawn again since/);
  await store.updateStoryboard(BOARD, d => ({ ...d!, looks2d: d!.looks2d!.map(l => l.id !== LOOK ? l : { ...l, scenes: { ...l.scenes, [a]: { ...l.scenes[a], at: 2 } } }) }));
  await job.startExtractJob(BOARD, { look: LOOK, engine: 'ollama', model: 'fake' }, client);
  await until(() => !job.objectsJobStatus(BOARD).job);
  const last = job.objectsJobStatus(BOARD).last!;
  assert.equal(last.ok, true, last.error ?? '');
  assert.deepEqual(last.found, [], 'nothing new went to the library');
  assert.deepEqual(last.done, [a]);
  assert.equal(writes, 0);
  assert.equal(rewrites, 2, 'one scene: an edit that matched nothing, sent back once; the scene that already calls it costs no call');
  assert.match(asked[0], /matches nothing in the scene/);
  const look = (await store.readStoryboard(BOARD)).looks2d!.find(l => l.id === LOOK)!;
  assert.equal(look.scenes[a].code, NEW);
  assert.equal(look.scenes[b].at, 2, 'scene b is as it was');
  assert.deepEqual((await job.readReview(BOARD, LOOK))!.candidates, [], 'what was lifted leaves the review');
  await job.clearReview(BOARD, LOOK);
  assert.equal(await job.readReview(BOARD, LOOK), null);
});

test('a scene is rewritten by edits: matched exactly or line by line, one place each', () => {
  const code = 'function draw(c, s, d) {\n  crate(400, 300);\n  crate(900, 500 + s);\n}';
  const block = (a: string, b: string) => `<<<<<<< SEARCH\n${a}\n=======\n${b}\n>>>>>>> REPLACE`;
  assert.equal(applyEdits(code, 'no edits here'), null, 'a whole scene instead is left to be read as code');
  assert.equal(applyEdits(code, '```\n<<<< SEARCH\n  crate(400, 300);\n====\n  crate(c, 400, 300);\n>>>> REPLACE\n```')!.code, 'function draw(c, s, d) {\n  crate(c, 400, 300);\n  crate(900, 500 + s);\n}', 'shorter markers, in a fence, are read too');
  assert.deepEqual(applyEdits(code, `Here:\n${block('  crate(400, 300);', '  crate(c, 400, 300);')}\n${block('crate(900, 500 + s);', '  crate(c, 900, 500 + s);')}`),
    { code: 'function draw(c, s, d) {\n  crate(c, 400, 300);\n  crate(c, 900, 500 + s);\n}', problems: [] }, 'exact, then ignoring indentation');
  assert.match(applyEdits('a();\nb();\na();', block('a();', 'x();'))!.problems[0], /more than one place/);
  assert.match(applyEdits(code, block('crate(', 'x('))!.problems[0], /matches nothing/, 'part of a line is not a match');
  assert.match(applyEdits(code, block('  box(1, 2);', ''))!.problems[0], /matches nothing/);
  assert.equal(applyEdits(code, block('  crate(400, 300);\n', ''))!.code, 'function draw(c, s, d) {\n  crate(900, 500 + s);\n}', 'an empty replace removes the lines');
});

test('an object is written from its function and what that uses of the scene: tables and helpers, in turn', () => {
  const code = [
    'const K = 2;',
    'const SPEC = {',
    '  a: { w: 10 },',
    '};',
    'const unused = 1, other = 3;',
    "const s = 'x;{';",
    'function draw(c, s, d) { car(c, 1, 2); }',
    'function shape(c) { c.fillRect(0, 0, SPEC.a.w * K, 1); }',
    'function car(c, x, y) { shape(c); }',
  ].join('\n');
  assert.deepEqual(topLevel(code).map(t => t.name), ['K', 'SPEC', 'unused', 's', 'draw', 'shape', 'car']);
  assert.deepEqual(dependencies(code, 'car'), ['const K = 2;', 'const SPEC = {\n  a: { w: 10 },\n};', 'function shape(c) { c.fillRect(0, 0, SPEC.a.w * K, 1); }']);
  const piece = pieceOf({ scene: 'x', at: { fn: 'car' } }, 'X', code, '');
  assert.equal(piece.uses?.length, 3);
  assert.deepEqual(piece.calls, ['function draw(c, s, d) { car(c, 1, 2); }']);
});

test('a helper written into the style for this video is shown to the analysis, and lifted with what it uses beyond the base style', () => {
  const style = ['const P = { ink: 1 };', 'function sline(c) {}', 'const ENG = { r: 4 };', 'function enginePart(c) { sline(c); c.fill(ENG.r); }', 'function engine(c, x, y) { enginePart(c); sline(c); }', 'function unused(c) {}'].join('\n');
  const scene = 'function draw(c, s, d) {\n  engine(c, 1, 2);\n  sline(c);\n}';
  const base = new Set(['P', 'LOOK', 'sline']);
  assert.deepEqual(videoHelpers(scene, style, base).map(h => h.name), ['engine'], 'the base style\'s helpers and the ones it does not call are not');
  const piece = pieceOf({ scene: 'x', at: { fn: 'engine' } }, 'X', scene, style, base);
  assert.equal(piece.code, 'function engine(c, x, y) { enginePart(c); sline(c); }');
  assert.deepEqual(piece.uses, ['const ENG = { r: 4 };', 'function enginePart(c) { sline(c); c.fill(ENG.r); }'], 'its parts go with it; the base helper and P stay in the style');
  assert.deepEqual(piece.calls, ['engine(c, 1, 2);']);
});

test('a thing\'s helper is deleted with what only it used, and written into the style in its place', () => {
  const o: CanvasObject = { name: 'cartridge', means: 'x', params: 'cartridge(c, x, y)', code: 'function cartridge(c, x, y) { c.fill(); }', from: { board: 'b', look: 'l', scenes: [] }, at: 0 };
  const style = withObjects([
    '// Depicts: Engine as a V-twin',
    '// Depicts: Weights as a cartridge',
    'const P = { ink: 1 };',
    'function sline(c) {}',
    'const ENG = { r: 2 };',
    'function shared(c) { sline(c); }',
    'function enginePart(c) { c.fill(ENG.r); shared(c); }',
    'function engine(c, x, y) { enginePart(c); }',
    'function weights(...a) { return cartridge(...a); }',
    'function background(c, s) {}',
  ].join('\n'), [o]);
  const keep = { scenes: ['function draw(c, s, d) { weights(c, 1, 2); shared(c); }'], helpers: ['engine', 'weights'], base: new Set(['P', 'sline']) };
  const cut = removeHelpers(style, ['engine'], keep);
  assert.deepEqual(cut.removed.sort(), ['ENG', 'engine', 'enginePart']);
  assert.deepEqual(cut.objects, []);
  assert.match(cut.style, /function shared\(c\)/, 'what others use stays');
  assert.match(cut.style, /\/\/ Depicts: Engine as a V-twin/, 'its depiction stays: the thing is missing, not gone');
  assert.doesNotMatch(cut.style, /enginePart|ENG =/);
  const gone = removeHelpers(style, ['weights'], { ...keep, scenes: [] });
  assert.deepEqual(gone.objects, ['cartridge'], 'a library object only it handed to is named to take off the board');

  const placed = placeHelper(cut.style, 'engine', 'Engine', '// Depicts: Engine as a V-twin with dials\nfunction engine(c, x, y, sc = 1, o = {}) { engineDial(c); }\nfunction engineDial(c) { sline(c); }');
  assert.deepEqual(placed.errors, []);
  assert.match(placed.style!, /\/\/ Depicts: Engine as a V-twin with dials\n/);
  assert.match(placed.style!, /function engineDial[\s\S]*Library objects/, 'before the library objects');
  const again = placeHelper(placed.style!, 'engine', 'Engine', 'function engine(c) { sline(c); }');
  assert.equal((again.style!.match(/function engine\(/g) ?? []).length, 1, 'written again, in its place');
  assert.match(placeHelper(cut.style, 'engine', 'Engine', 'function engine(c) {}\nfunction shared(c) {}').errors[0], /shared, which the style has already/);
  assert.match(placeHelper(cut.style, 'engine', 'Engine', 'function motor(c) {}').errors[0], /no top-level function engine/);
});

test('a library object says why its code cannot be kept: not its function, or too long', () => {
  assert.equal(objectCodeProblem('function engine(c) {}', 'engine'), null);
  assert.match(objectCodeProblem('// x\nconst a = 1;', 'engine')!, /one function declaration named engine/);
  assert.match(objectCodeProblem(`function engine(c) { ${'x'.repeat(40_001)} }`, 'engine')!, /engine is \d+ characters: at most 40000/);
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

test('objects named from the style: its own helpers are read at once, and a lifted one hands its calls to the object, no scene rewritten', async () => {
  const doc = await store.readStoryboard(BOARD), [, b] = doc.scenes.map(s => s.id);
  const ENGINE = 'function engine(c, x, y, sc = 1, o = {}) { c.fillStyle = o.col || P.ink; c.fillRect(x - 20 * sc, y - 20 * sc, 40 * sc, 40 * sc); }';
  const SCENE = 'function draw(c, s, d) {\n  engine(c, 400, 300, 1 + s / 10);\n}';
  await store.updateStoryboard(BOARD, d => ({ ...d!, looks2d: d!.looks2d!.map(l => l.id !== LOOK ? l : { ...l, style: keepObjects(l, `${withoutObjects(l.style)}\n${ENGINE}`), scenes: { ...l.scenes, [b]: { code: SCENE, hash: 'h', at: 5 } } }) }));
  const asked: string[] = [];
  const client: ChatClient = { chat: async (req: ChatRequest) => {
    const prompt = String(req.messages.at(-1)!.content);
    asked.push(prompt);
    if (/helpers written into the style/.test(prompt)) return reply(JSON.stringify({ candidates: [{ name: 'engineBlock', means: 'an engine block', helper: 'engine' }, { name: 'ghost', means: 'x', helper: 'nope' }] }));
    if (/Write the objects/.test(prompt)) return reply(JSON.stringify({ objects: [{ name: 'engineBlock', means: 'an engine block', params: 'engineBlock(c, x, y, sc = 1, o = {})', code: ENGINE.replace('function engine(', 'function engineBlock(') }] }));
    throw new Error(`unexpected call: ${prompt.slice(0, 80)}`);
  } };
  await job.startAnalyzeJob(BOARD, { look: LOOK, scenes: [], engine: 'ollama', model: 'fake', from: 'style' }, client);
  await until(() => !job.objectsJobStatus(BOARD).job);
  assert.equal(job.objectsJobStatus(BOARD).last!.ok, true, job.objectsJobStatus(BOARD).last!.error ?? "");
  assert.match(asked[0], /### engine · called in 1 scene\n```js\nfunction engine\(/, 'the helper is shown with its code');
  const review = (await job.readReview(BOARD, LOOK))!;
  assert.deepEqual(review.candidates.map(c => [c.name, c.scene, c.at]), [['engineBlock', b, { fn: 'engine' }]], 'in the scene that calls it; a helper that is not there is left out');

  await job.patchReview(BOARD, LOOK, [{ id: review.candidates[0].id, status: 'approved' }]);
  await job.startExtractJob(BOARD, { look: LOOK, engine: 'ollama', model: 'fake' }, client);
  await until(() => !job.objectsJobStatus(BOARD).job);
  const last = job.objectsJobStatus(BOARD).last!;
  assert.equal(last.ok, true, last.error ?? "");
  assert.deepEqual(last.found, ['engineBlock']);
  assert.deepEqual(last.done, [], 'no scene is rewritten');
  assert.match(asked.find(p => /Write the objects/.test(p))!, /hands every call to the object, so the object takes exactly the same parameters[^\n]*engine\(c, x, y, sc = 1, o = \{\}\)/);
  const look = (await store.readStoryboard(BOARD)).looks2d!.find(l => l.id === LOOK)!;
  assert.match(look.style, /function engine\(\.\.\.a\) \{ return engineBlock\(\.\.\.a\); \}/, 'the helper hands its calls to the object');
  assert.match(look.style, /Library objects[\s\S]*function engineBlock\(/);
  assert.equal(look.scenes[b].code, SCENE, 'the scene is as it was');
  assert.match(look.earlierStyles![0].style, /function engine\(c, x, y, sc = 1, o = \{\}\) \{ c\.fillStyle/, 'the style before is kept to put back');
  assert.deepEqual((await job.readReview(BOARD, LOOK))!.candidates, [], 'lifted: it leaves the review');
});

test('a look\'s things: a missing helper is written from its depiction; one a drawn scene calls is not deleted, one none calls is', async () => {
  const { lookThings } = await import('../src/storyboard/look-things.ts');
  const ents = [{ id: 'box-thing', name: 'Box thing', means: 'a box' }, { id: 'bar-thing', name: 'Bar thing', means: 'a bar' }];
  await store.updateStoryboard(BOARD, d => ({ ...d!, entities: [...(d!.entities ?? []), ...ents] }));
  const doc = await store.readStoryboard(BOARD), [e1, e2] = ents, [, b] = doc.scenes.map(s => s.id);
  const named = (e: { id: string }) => e.id.toLowerCase().replace(/[^a-z0-9]+(.)/g, (_, c: string) => c.toUpperCase());
  const h1 = named(e1);
  // The first thing has a helper a drawn scene calls; the second has none.
  await store.updateStoryboard(BOARD, d => ({ ...d!, looks2d: d!.looks2d!.map(l => l.id !== LOOK ? l : { ...l,
    style: keepObjects(l, `${withoutObjects(l.style)}\nfunction ${h1}(c, x, y, sc = 1, o = {}) { c.fillStyle = P.ink; c.fillRect(x, y, 10, 10); }`),
    direction: { vocabulary: [{ entity: e1.id, depiction: 'a small box' }, { entity: e2.id, depiction: 'a wide bar', states: { full: 'filled', empty: 'outlined' } }], scenes: {} } as unknown as NonNullable<typeof l.direction>,
    scenes: { ...l.scenes, [b]: { code: `function draw(c, s, d) {\n  ${h1}(c, 400, 300);\n}`, hash: 'h', at: 6 } } }) }));
  let look = (await store.readStoryboard(BOARD)).looks2d!.find(l => l.id === LOOK)!;
  assert.deepEqual(lookThings(doc, look).map(t => [t.entity, t.helper]), [[e1.id, h1], [e2.id, undefined]]);

  const h2 = named(e2), asked: string[] = [];
  const client: ChatClient = { chat: async (req: ChatRequest) => {
    asked.push(String(req.messages.at(-1)!.content));
    return reply(`\`\`\`js\n// Depicts: ${e2.name} as a wide ruled bar\nfunction ${h2}(c, x, y, sc = 1, o = {}) { c.fillStyle = P.ink; c.fillRect(x - 100, y - 10, 200, 20); }\n\`\`\``);
  } };
  await job.startHelpersJob(BOARD, { look: LOOK, things: [e1.id, e2.id], engine: 'ollama', model: 'fake' }, client);
  await until(() => !job.objectsJobStatus(BOARD).job);
  const last = job.objectsJobStatus(BOARD).last!;
  assert.equal(last.ok, true, last.error ?? '');
  assert.equal(last.kind, 'helpers');
  assert.deepEqual(last.found, [h2], 'only the missing one is written');
  assert.match(asked[0], new RegExp(`a wide bar[\\s\\S]*full: filled[\\s\\S]*function ${h2}\\(c, x, y, sc = 1, o = \\{\\}\\)`));
  look = (await store.readStoryboard(BOARD)).looks2d!.find(l => l.id === LOOK)!;
  assert.match(look.style, new RegExp(`function ${h2}\\(c, x, y`));
  assert.match(look.earlierStyles![0].change, new RegExp(`Wrote ${h2}\\(\\)`));

  await assert.rejects(job.removeThings(BOARD, LOOK, [e1.id]), /Drawn scenes still call it/);
  look = (await job.removeThings(BOARD, LOOK, [e2.id])).looks2d!.find(l => l.id === LOOK)!;
  assert.doesNotMatch(look.style, new RegExp(`function ${h2}\\(`), 'deleted');
  assert.equal(lookThings(doc, look).find(t => t.entity === e2.id)!.helper, undefined, 'and missing again');
});

test('a thing animates itself: written with an entrance, state changes and motion, shown as a demo, and driven by the scenes', async () => {
  const { thingDemo, demoLength, demoAt, helperPrompt } = await import('../src/storyboard/look-things.ts');
  const { compileThumbnail } = await import('../src/storyboard/thumbnail.ts');
  const { scenePrompt } = await import('../src/storyboard/animatic.ts');
  const seen: Record<string, unknown>[] = [];
  (globalThis as { __seen?: unknown }).__seen = seen;
  const style = "const P = { ink: '#000' };\nfunction background(c, s) {}\nfunction thing(c, x, y, sc = 1, o = {}) { globalThis.__seen.push(o); }";
  const states = ['idle', 'busy', 'done'], d = demoLength(states), scene = compileThumbnail(style, thingDemo('thing', states))!;
  for (const s of [.5, 2, 3.6]) scene.draw({} as CanvasRenderingContext2D, s, d);
  const at = (k: number) => Object.fromEntries(Object.entries(seen[k]).filter(([key]) => key !== 't').map(([key, v]) => [key, typeof v === 'number' ? Math.round(v * 100) / 100 : v]));
  assert.deepEqual(at(0), { in: .5, state: 'idle' }, 'its entrance first');
  assert.deepEqual(at(1), { in: 1, state: 'busy', from: 'idle', k: .75 }, 'then each change of state');
  assert.deepEqual(at(2), { in: 1, state: 'done', from: 'busy', k: .75 });
  assert.equal(seen[2].t, 3.6, 'and its own motion, from the time');
  assert.deepEqual([demoAt(states, .5), demoAt(states, 2), demoAt(states, 3.6)], ['entrance', 'idle → busy', 'busy → done']);

  const prompt = helperPrompt({ title: 'T', style: '', thing: { entity: 'x', name: 'Gate', depiction: 'a switch', states: { open: 'up', shut: 'down' } }, helper: 'gate', others: [], again: false });
  assert.match(prompt, /o\.in, 0\.\.1 \(default 1\): its entrance[\s\S]*o\.from and o\.k[\s\S]*o\.t, seconds[\s\S]*open → shut/);
  const doc = await store.readStoryboard(BOARD);
  assert.match(scenePrompt({ doc, index: 0, style: 'const P = {};', styled: true }), /drive those from the scene's time instead of animating the thing yourself/);
  const { ANIMATIC_SYSTEM } = await import('../src/storyboard/animatic.ts');
  assert.match(ANIMATIC_SYSTEM, /HOW THE CODE IS ORGANISED[\s\S]*\/\/ Draws: <the thing[\s\S]*reads nothing of the scene[\s\S]*  - o\.in, 0\.\.1[\s\S]*draw\(c, s, d\) composes/, 'every scene is written with its things as functions');
});

test('a new state is added to a thing as edits, its other states kept, and joins its vocabulary', async () => {
  const doc = await store.readStoryboard(BOARD), [, b] = doc.scenes.map(s => s.id), e = { id: 'gauge-thing', name: 'Gauge thing', means: 'a gauge' };
  const HELPER = "function gaugeThing(c, x, y, sc = 1, o = {}) {\n  const st = o.state || 'low';\n  c.fillStyle = P.ink;\n  c.fillRect(x, y, st === 'high' ? 40 : 20, 10);\n}";
  await store.updateStoryboard(BOARD, d => ({ ...d!, entities: [...(d!.entities ?? []).filter(x => x.id !== e.id), e], looks2d: d!.looks2d!.map(l => l.id !== LOOK ? l : { ...l,
    style: keepObjects(l, `${withoutObjects(l.style)}\n${HELPER}`),
    direction: { vocabulary: [{ entity: e.id, depiction: 'a gauge', states: { low: 'short', high: 'long' } }], scenes: {} } as unknown as NonNullable<typeof l.direction>,
    scenes: { ...l.scenes, [b]: { code: "function draw(c, s, d) {\n  gaugeThing(c, 400, 300, 1, { state: 'high' });\n}", hash: 'h', at: 7 } } }) }));
  const asked: string[] = [];
  const client: ChatClient = { chat: async (req: ChatRequest) => {
    asked.push(String(req.messages.at(-1)!.content));
    return reply("<<<<<<< SEARCH\n  c.fillRect(x, y, st === 'high' ? 40 : 20, 10);\n=======\n  if (st === 'tuned') { c.fillRect(x, y, 60, 30); return; }\n  c.fillRect(x, y, st === 'high' ? 40 : 20, 10);\n>>>>>>> REPLACE");
  } };
  await job.startHelpersJob(BOARD, { look: LOOK, things: [e.id], state: { name: 'tuned', means: 'a big tuned gauge' }, engine: 'ollama', model: 'fake' }, client);
  await until(() => !job.objectsJobStatus(BOARD).job);
  const last = job.objectsJobStatus(BOARD).last!;
  assert.equal(last.ok, true, last.error ?? '');
  assert.deepEqual(last.failed, []);
  assert.match(asked[0], /Add a state: "tuned"[\s\S]*Every state it has now, and its default, keeps its code exactly[\s\S]*<<<<<<< SEARCH/);
  assert.match(asked[0], /gaugeThing\(c, 400, 300, 1, \{ state: 'high' \}\)/, 'how scenes call it');
  const look = (await store.readStoryboard(BOARD)).looks2d!.find(l => l.id === LOOK)!;
  assert.match(look.style, /if \(st === 'tuned'\) \{ c\.fillRect\(x, y, 60, 30\); return; \}\n  c\.fillRect\(x, y, st === 'high' \? 40 : 20, 10\);/, 'added, the others kept as they were');
  assert.deepEqual(look.direction!.vocabulary[0].states, { low: 'short', high: 'long', tuned: 'a big tuned gauge' });
  assert.match(look.earlierStyles![0].change, /Added the state "tuned"/);
  await assert.rejects(job.startHelpersJob(BOARD, { look: LOOK, things: [e.id], state: { name: 'tuned', means: 'x' }, engine: 'ollama', model: 'fake' }, client), /has a state "tuned" already/);
});
