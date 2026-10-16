// Runs on a video with a scene in a look of its own: connecting it to the scene before (in the video's look) asks
// for a move from that look into this one and keeps the transition it chose; producing the video's look leaves it alone.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { cp, mkdir, mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { ChatClient, ChatRequest, ChatResult } from '../src/agents/ollama.ts';
import type { Look2D, StoryboardDoc } from '../src/storyboard/types.ts';

const BOARD = 'every-ai-model-explained';
let data: string, job: typeof import('../tools/look2d-job.ts'), store: typeof import('../tools/storyboard-store.ts');
let doc: StoryboardDoc, main: Look2D, other: Look2D, scene: string;

before(async () => {
  data = await mkdtemp(path.join(os.tmpdir(), 'scene-looks-'));
  await mkdir(path.join(data, 'storyboards'), { recursive: true });
  await cp(path.join(import.meta.dirname, '..', 'storyboards', `${BOARD}.json`), path.join(data, 'storyboards', `${BOARD}.json`));
  process.env.CS_MOTION_DATA = data;
  job = await import('../tools/look2d-job.ts');
  store = await import('../tools/storyboard-store.ts');
  doc = await store.readStoryboard(BOARD);
  main = doc.looks2d!.find(l => l.id === doc.look2d)!;
  // A scene after the first that another canvas look has drawn and directed, after a scene the video's look has drawn.
  for (const l of doc.looks2d!) {
    if (l.id === main.id || l.graph || !l.style) continue;
    const i = doc.scenes.findIndex((s, k) => k > 0 && l.scenes[s.id] && l.direction?.scenes[s.id] && main.scenes[doc.scenes[k - 1].id]);
    if (i > 0) { other = l; scene = doc.scenes[i].id; break; }
  }
  assert.ok(other, 'the fixture has a scene drawn in another look after one drawn in the video\'s');
  doc = await job.setSceneLook(BOARD, scene, other.id);
  // The board may give other scenes looks of their own already: this one is set.
  assert.equal(doc.sceneLooks?.[scene], other.id);
});
after(() => rm(data, { recursive: true, force: true }));

const reply = (content: string): ChatResult => ({ content, evalCount: 1, evalSeconds: 0, loadSeconds: 0, totalSeconds: 0, cost: 0 });
const ended = async () => { for (let k = 0; k < 3000 && job.look2DJobStatus(BOARD).job; k++) await new Promise(r => setTimeout(r, 10)); };

test('connecting a scene to one in another look is a move between the looks, on the transition it chooses', async () => {
  const prompts: string[] = [];
  const client: ChatClient = { chat: async (req: ChatRequest) => {
    prompts.push(req.messages.at(-1)!.content);
    return reply(`\`\`\`js\n// Transition: wipe\n${other.scenes[scene].code}\n\`\`\``);
  } };
  const started = await job.startLook2DJob({ doc, look: other.id, scenes: [scene], connect: true, engine: 'ollama', model: 'fake', client });
  assert.equal(started.kind, 'connect');
  await ended();
  assert.equal(job.look2DJobStatus(BOARD).last?.ok, true, job.look2DJobStatus(BOARD).last?.error ?? 'no run ended');
  assert.match(prompts[0], /## The cut is between two looks/);
  assert.ok(prompts[0].includes(`plays in another of this video's looks, "${main.name}"`));
  assert.ok(prompts[0].includes(main.scenes[doc.scenes[doc.scenes.findIndex(s => s.id === scene) - 1].id].code.slice(0, 200)), 'the scene before as the video\'s look draws it');
  const saved = (await store.readStoryboard(BOARD)).looks2d!.find(l => l.id === other.id)!;
  assert.ok(saved.scenes[scene].connected);
  assert.equal(saved.direction!.scenes[scene].transition, 'wipe');
});

test('producing the video\'s look leaves a scene in a look of its own to that look', async () => {
  const now = await store.readStoryboard(BOARD);
  // Its drawing in the video's look gone, it would be one to draw, were it the video's look's.
  const { doc: cleared } = await store.updateStoryboard(BOARD, d => ({ ...d!, looks2d: d!.looks2d!.map(l => l.id === main.id ? { ...l, scenes: Object.fromEntries(Object.entries(l.scenes).filter(([id]) => id !== scene)) } : l) }));
  // No model: the run ends at its first call; what it was asked to draw is what is checked.
  const never: ChatClient = { chat: async () => { throw new Error('No model in this test.'); } };
  const started = await job.startLook2DJob({ doc: cleared, look: main.id, produce: true, scenes: now.scenes.map(s => s.id), engine: 'ollama', model: 'fake', client: never });
  assert.ok(!started.scenes.includes(scene));
  job.cancelLook2DJob(BOARD);
  await ended();
});

test('a library look tried for one scene becomes that scene\'s look from its first save', async () => {
  const fresh = await store.readStoryboard(BOARD), target = fresh.scenes.find(s => s.id !== scene && !fresh.sceneLooks?.[s.id])!.id;
  // A model that answers nothing usable: the run fails, and the try it spent on is still saved, for this scene.
  const useless: ChatClient = { chat: async () => reply('nothing usable') };
  // One library look, drawn in 2D, in this test's own data.
  await mkdir(path.join(data, 'library', 'looks'), { recursive: true });
  await cp(path.join(import.meta.dirname, '..', 'library', 'looks', 'tech.json'), path.join(data, 'library', 'looks', 'tech.json'));
  const look = await (await import('../tools/look-library-store.ts')).readLibraryLook('tech'), version = look.versions.find(v => v.sketch)!.id;
  await job.startLook2DJob({ doc: fresh, scenes: [target], staging: 'free', source: { library: { look: look.id, version } }, forScene: target, engine: 'ollama', model: 'fake', client: { chat: async r => ({ ...(await useless.chat(r)), cost: 0.01 }) } });
  await ended();
  const after = await store.readStoryboard(BOARD), made = after.looks2d!.find(l => l.library?.look === look.id && l.library.version === version && !fresh.looks2d!.some(f => f.id === l.id));
  assert.ok(made, 'the try is on the storyboard');
  assert.equal(after.sceneLooks?.[target], made!.id);
  assert.equal(after.sceneLooks?.[scene], other.id, 'the other scene keeps its own look');
});

test('a quick try draws the scene straight on the library look\'s own style, as the look library draws an example', async () => {
  const fresh = await store.readStoryboard(BOARD), target = fresh.scenes.find(s => !fresh.sceneLooks?.[s.id])!.id;
  const look = await (await import('../tools/look-library-store.ts')).readLibraryLook('tech'), v = look.versions.find(x => x.sketch)!;
  const prompts: string[] = [];
  // Answers with one of the look's own drawn examples: code that runs on its style.
  const client: ChatClient = { chat: async r => { prompts.push(r.messages.at(-1)!.content); return reply(`\`\`\`js\n${Object.values(v.sketch!.scenes)[0]}\n\`\`\``); } };
  const started = await job.startLook2DJob({ doc: fresh, scenes: [target], staging: 'free', source: { library: { look: 'tech', version: v.id } }, forScene: target, quick: true, engine: 'claude', model: 'fake', client });
  assert.deepEqual(started.plan, ['scenes'], 'no setup, direction or style step');
  await ended();
  const after = await store.readStoryboard(BOARD), made = after.looks2d!.find(l => l.id === started.look)!;
  assert.equal(made.style, v.sketch!.style, 'the look\'s own showcase style, as it is');
  assert.equal(made.direction, undefined);
  assert.ok(made.scenes[target], 'the scene is drawn');
  assert.equal(after.sceneLooks?.[target], made.id);
  assert.ok(prompts.every(p => !/## Scenes already drawn in this look/.test(p)), 'examples go to local models only');
});
