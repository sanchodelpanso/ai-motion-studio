// Exploring visuals the direction would hold in place: ideas that are not the current picture, each drawn and checked
// as it will run once picked; picking a thing's idea changes how the look draws it everywhere (the old style kept),
// picking a scene's makes it the scene's drawing, free of the video's depictions.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { cp, mkdir, mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { ChatClient, ChatRequest } from '../src/agents/ollama.ts';
import { helperSignature, readIdeas, splitThingCode, thingIdeasPrompt } from '../src/storyboard/explore.ts';
import { helperOf } from '../src/storyboard/look-helpers.ts';
import type { Look2D, StoryboardDoc } from '../src/storyboard/types.ts';

const BOARD = 'every-ai-model-explained';
let data: string, job: typeof import('../tools/explore-job.ts'), store: typeof import('../tools/storyboard-store.ts');
let doc: StoryboardDoc, look: Look2D, helper: string;

before(async () => {
  data = await mkdtemp(path.join(os.tmpdir(), 'explore-'));
  await mkdir(path.join(data, 'storyboards'), { recursive: true });
  await cp(path.join(import.meta.dirname, '..', 'storyboards', `${BOARD}.json`), path.join(data, 'storyboards', `${BOARD}.json`));
  process.env.CS_MOTION_DATA = data;
  job = await import('../tools/explore-job.ts');
  store = await import('../tools/storyboard-store.ts');
  doc = await store.readStoryboard(BOARD);
  look = doc.looks2d!.find(l => l.id === doc.look2d)!;
  helper = helperOf(look.style, doc.entities!.find(e => e.id === 'model')!)!;
  assert.ok(helper, 'the look has a helper for the model');
});
after(() => rm(data, { recursive: true, force: true }));

const ideas = (n: number, thing: boolean) => JSON.stringify({ options: Array.from({ length: n }, (_, i) => ({
  title: `Idea ${i + 1}`, idea: `A different picture ${i + 1}.`, ...(thing && { depiction: `a lattice of ${i + 1} nodes` }), why: 'Shows prediction.',
  narration: i === 0 ? { fits: false, sentences: ['The engine of the car.'], rewrite: ['The brain of the app.'] } : { fits: true, sentences: [], rewrite: [] },
})) });
const ended = async () => { for (let k = 0; k < 500 && (await job.exploreStatus(BOARD)).job; k++) await new Promise(r => setTimeout(r, 10)); };

test('the ideas are asked to be other than the current picture, and their narration is read', () => {
  const entity = doc.entities!.find(e => e.id === 'model')!;
  const prompt = thingIdeasPrompt({ doc, look, thing: entity, current: 'a V-twin engine block', tried: ['add more details'], scenes: [doc.scenes[1].id], ask: 'not a machine' });
  assert.match(prompt, /## How the look draws it now \(not this\)\na V-twin engine block/);
  assert.match(prompt, /never the current one, a variant of it or the same idea in another arrangement/);
  assert.match(prompt, /not a machine/);
  assert.match(prompt, /quote each sentence that no longer fits, and suggest new wording/);
  const read = readIdeas(JSON.parse(ideas(4, true)), 'thing', 4);
  assert.equal(read.length, 4);
  assert.deepEqual(read[0].narration, { fits: false, sentences: ['The engine of the car.'], rewrite: ['The brain of the app.'] });
  assert.throws(() => readIdeas({ options: [{ title: 'No depiction', idea: 'x' }] }, 'thing', 4), /depiction/);
  assert.equal(helperSignature('function boat(c, x, y, sc = 1, o = {}) {}', 'boat'), 'c, x, y, sc = 1, o = {}');
  // A helper handed to a library object takes the object's arguments.
  assert.equal(helperSignature('function model(...a) { return engineUnit(...a); }\nfunction engineUnit(c, x, y, sc = 2, o = {}) {}', 'model'), 'c, x, y, sc = 2, o = {}');
  assert.deepEqual(splitThingCode('// Depicts: X as y\nfunction boat(c) {}\nfunction draw(c, s, d) { boat(c); }'), { helper: '// Depicts: X as y\nfunction boat(c) {}', draw: 'function draw(c, s, d) { boat(c); }' });
});

test('exploring a thing draws each idea, and using one changes how the look draws it everywhere', async () => {
  const sig = helperSignature(look.style, helper);
  const prompts: string[] = [];
  const client: ChatClient = { chat: async (r: ChatRequest) => {
    const last = r.messages.at(-1)!.content;
    prompts.push(last);
    if (/## Asked for\n4 ideas/.test(last)) return { content: ideas(4, true), evalCount: 1, evalSeconds: 0, loadSeconds: 0, totalSeconds: 0, cost: 0.01 };
    return { content: `\`\`\`js\n// Depicts: Model as a lattice of nodes\nfunction ${helper}(${sig}) { c.save(); c.fillStyle = P.ink; c.beginPath(); c.arc(x, y, 40 * sc, 0, Math.PI * 2); c.fill(); c.restore(); }\nfunction draw(c, s, d) { ${helper}(c, 800, 450, 1, {}); }\n\`\`\``, evalCount: 1, evalSeconds: 0, loadSeconds: 0, totalSeconds: 0, cost: 0.01 };
  } };
  const scene = doc.scenes.find(s => look.scenes[s.id]?.code.includes(`${helper}(`))!.id;
  const started = await job.startExplore(BOARD, { kind: 'thing', look: look.id, scene, thing: 'model', ask: 'not a machine', engine: 'claude', model: 'fake' }, client);
  await ended();
  const e = (await job.exploreStatus(BOARD)).explorations.find(x => x.id === started.id)!;
  assert.equal(e.options.length, 4);
  assert.ok(e.options.every(o => o.code && !o.error), `every idea drawn and checked: ${JSON.stringify(e.options.map(o => o.error ?? 'ok'))}`);
  assert.match(prompts[1], new RegExp(`This replaces how the look draws Model: ignore its "// Depicts:" line and the style's ${helper}\\(\\)`));

  const picked = await job.pickExploreOption(BOARD, e.id, e.options[1].id);
  const now = picked.doc.looks2d!.find(l => l.id === look.id)!;
  assert.match(now.style, /c\.arc\(x, y, 40 \* sc/, 'the new helper is in the style');
  assert.equal(now.direction!.vocabulary.find(v => v.entity === 'model')!.depiction, 'a lattice of 2 nodes');
  assert.equal(now.earlierStyles![0].style, look.style, 'the style it replaced is kept to put back');
  assert.equal(now.scenes[scene].code, `function draw(c, s, d) { ${helper}(c, 800, 450, 1, {}); }`);
  assert.equal(now.scenes[scene].earlier![0].code, look.scenes[scene].code);
  assert.ok(picked.redraw.length > 0 && !picked.redraw.includes(scene), 'the other scenes that draw it are listed');
  assert.equal((await job.exploreStatus(BOARD)).explorations.find(x => x.id === e.id)!.picked?.option, e.options[1].id);
});

test('exploring a scene draws its stagings; the one used keeps its own depictions', async () => {
  const client: ChatClient = { chat: async (r: ChatRequest) => {
    const last = r.messages.at(-1)!.content;
    if (/## Asked for\n3 ideas/.test(last)) return { content: ideas(3, false), evalCount: 1, evalSeconds: 0, loadSeconds: 0, totalSeconds: 0 };
    return { content: '```js\nfunction draw(c, s, d) { c.fillStyle = P.ink; c.fillRect(200, 200, 300, 200); }\n```', evalCount: 1, evalSeconds: 0, loadSeconds: 0, totalSeconds: 0 };
  } };
  const scene = doc.scenes[2].id;
  const started = await job.startExplore(BOARD, { kind: 'scene', look: look.id, scene, engine: 'codex', model: 'fake' }, client);
  await ended();
  const e = (await job.exploreStatus(BOARD)).explorations.find(x => x.id === started.id)!;
  assert.equal(e.options.filter(o => o.code).length, 3);
  const { doc: after } = await job.pickExploreOption(BOARD, e.id, e.options[0].id);
  const now = after.looks2d!.find(l => l.id === look.id)!;
  assert.ok(now.freeScenes?.includes(scene));
  assert.match(now.scenes[scene].code, /fillRect\(200, 200, 300, 200\)/);
  await assert.rejects(job.startExplore(BOARD, { kind: 'thing', look: look.id, scene, engine: 'claude', model: 'fake' }), /kind: thing \| scene/);
});
