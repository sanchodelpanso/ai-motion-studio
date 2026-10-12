// A look written for a storyboard from its plan: the run reads what the video explains, to whom, its scenes and its
// colour language, with what the creator asked of its colours and style first; it writes the look's name, words,
// parts and first applications (moments of the video's scenes), and a run that fails takes the look back. And any
// look's showcase proposed from a storyboard: its applications are that video's.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { ChatClient, ChatRequest, ChatResult } from '../src/agents/ollama.ts';
import type { StoryboardDoc, StoryScene } from '../src/storyboard/types.ts';

let data: string, job: typeof import('../tools/look-library-job.ts'), store: typeof import('../tools/look-library-store.ts'), propose: typeof import('../src/looks/propose.ts');

before(async () => {
  data = await mkdtemp(path.join(os.tmpdir(), 'board-look-'));
  process.env.CS_MOTION_DATA = data;
  job = await import('../tools/look-library-job.ts');
  store = await import('../tools/look-library-store.ts');
  propose = await import('../src/looks/propose.ts');
});
after(() => rm(data, { recursive: true, force: true }));

const scene = (k: number, more: Partial<StoryScene> = {}): StoryScene => ({
  id: `s${k}`, title: `Scene ${k}`, short: `S${k}`, start: (k - 1) * 6, end: k * 6, category: 'main', chapter: 'one',
  camera: { shot: '', angle: '', move: '', transition: 'cut' }, narration: [], visuals: [], motion: [], onScreen: [], composition: '', thumb: 0.5,
  beats: [[0, `Step ${k} begins`], [3, `Step ${k} lands`]], ...more,
});

const DOC = {
  version: 1, id: 'load-balancer', title: 'How a load balancer picks a server', lede: 'Why one busy server does not slow the whole site.', duration: 24,
  legend: [{ color: '#E0A040', label: 'Amber: a request waiting' }, { color: '#5FA8A0', label: 'Teal: a healthy server' }],
  categories: { main: { label: 'Main', color: '#888888' } }, chapters: [{ id: 'one', name: 'One', title: 'Spreading the load' }],
  entities: [{ id: 'balancer', name: 'Load balancer', means: 'The front door that hands each request to a server', states: ['idle', 'routing'] }],
  production: { continuity: ['Servers always stand in a row of four'] },
  brief: { topic: 'How a load balancer spreads requests across servers', audience: { name: 'Junior web developers', knows: [], newTo: [], notes: 'Know HTTP, never ran a fleet' }, minutes: 1, language: 'English' },
  scenes: [
    scene(1, { purpose: 'Show the queue at one server', onScreen: ['One server'], keep: ['Exactly one server at first'] }),
    scene(2, { hero: true, purpose: 'The balancer appears in front', keep: ['Four servers in a row'] }),
    scene(3), scene(4),
  ],
} as unknown as StoryboardDoc;

const reply = (content: string): ChatResult => ({ content, evalCount: 1, evalSeconds: 0, loadSeconds: 0, totalSeconds: 0, cost: 0.01 });
const until = async (what: () => unknown) => { for (let k = 0; k < 3000 && !what(); k++) await new Promise(r => setTimeout(r, 10)); assert.ok(what(), 'waited too long'); };
const app = (k: number) => ({ title: `Moment ${k}`, perspective: 'flat front-on 2D', domain: 'whatever the model wrote', brief: `Scene ${k} of the video, shown happening.`, d: 5, beats: [[0, 'it appears'], [2, 'it changes']] });
const LOOK = { name: 'Chalk Routing', notes: 'Chalk on a dark slate board, warm pastels with one coral accent #FF7F6A; requests are amber chalk dots, healthy servers teal.', spec: { family: 'flat', signatures: ['chalk strokes on slate'], avoid: ['gradients'] } };
const WRITTEN = JSON.stringify({ ...LOOK, applications: [1, 2, 3, 4, 5, 6, 7].map(app) });

test('the look made for a storyboard keeps the video and what the creator asked, and the run writes it from the plan', async () => {
  const look = await job.createBoardLook(DOC, '  Warm pastels, chalk on a dark board, no gradients.  ');
  assert.equal(look.name, 'Look of How a load balancer picks a server');
  const made = look.versions[0];
  assert.deepEqual(made.board, { id: 'load-balancer', title: 'How a load balancer picks a server', prefs: 'Warm pastels, chalk on a dark board, no gradients.' });
  assert.equal(made.notes, 'From the storyboard "How a load balancer picks a server".\nAsked for: Warm pastels, chalk on a dark board, no gradients.');
  assert.deepEqual(made.refs, [], 'it has no pictures');

  let asked: ChatRequest | undefined;
  const client: ChatClient = { chat: async req => { asked = req; return reply(WRITTEN); } };
  const started = job.startBoardLook({ engine: 'ollama', model: 'fake', look, doc: DOC, client });
  assert.equal(started.kind, 'board');
  await until(() => !job.lookJobStatus(look.id).job);
  assert.equal(job.lookJobStatus(look.id).last?.ok, true);

  assert.match(asked?.messages[0].content ?? '', /The creator's preferences come first/);
  const prompt = asked?.messages[1].content ?? '';
  assert.equal(asked?.messages[1].images, undefined, 'no pictures are sent');
  assert.match(prompt, /## The creator's preferences\n[\s\S]*Warm pastels, chalk on a dark board, no gradients\./);
  assert.match(prompt, /It explains: How a load balancer spreads requests across servers\nFor: Junior web developers \(Know HTTP, never ran a fleet\)/);
  assert.match(prompt, /- Load balancer: The front door that hands each request to a server \(idle → routing\)/);
  assert.match(prompt, /- 02 Scene 2 \(hero shot\), 6 s · The balancer appears in front · happens: Step 2 begins; Step 2 lands · keeps: Four servers in a row/);
  assert.match(prompt, /on screen: "One server"/);
  assert.match(prompt, /## Colour language[\s\S]*- #E0A040 Amber: a request waiting/);
  assert.match(prompt, /## Continuity rules\n- Servers always stand in a row of four/);

  const written = await store.readLibraryLook(look.id), v = written.versions[0];
  assert.equal(written.name, 'Chalk Routing');
  assert.equal(v.notes, `From the storyboard "How a load balancer picks a server".\nAsked for: Warm pastels, chalk on a dark board, no gradients.\n\n${LOOK.notes}`, 'what was asked stays in the words every drawing reads');
  assert.equal(v.spec?.family, 'flat');
  assert.deepEqual(v.applications.map(a => a.title), [1, 2, 3, 4, 5].map(k => `Moment ${k}`), 'five, however many it planned');
  assert.ok(v.applications.every(a => a.domain === 'How a load balancer picks a server'), 'each from the video');
  assert.deepEqual(v.board, made.board);

  // A new version made from it keeps the storyboard it was made for.
  assert.deepEqual(store.branchVersion(written, v).version.board, v.board);
});

test('with nothing asked, the colours and style are the model\'s to choose', async () => {
  const look = await job.createBoardLook(DOC);
  assert.equal(look.versions[0].notes, 'From the storyboard "How a load balancer picks a server".');
  assert.equal(look.versions[0].board?.prefs, undefined);
  let asked: ChatRequest | undefined;
  job.startBoardLook({ engine: 'ollama', model: 'fake', look, doc: DOC, client: { chat: async req => { asked = req; return reply(WRITTEN); } } });
  await until(() => !job.lookJobStatus(look.id).job);
  assert.match(asked?.messages[1].content ?? '', /## The creator's preferences\nNone given: the colours and the style are yours to choose/);
});

test('a reply with no applications is sent back once; without them again, the look is kept and its showcase left to propose', async () => {
  const look = await job.createBoardLook(DOC, 'teal and cream');
  let calls = 0;
  job.startBoardLook({ engine: 'ollama', model: 'fake', look, doc: DOC, client: { chat: async () => { calls++; return reply(JSON.stringify(LOOK)); } } });
  await until(() => !job.lookJobStatus(look.id).job);
  assert.equal(calls, 2);
  assert.equal(job.lookJobStatus(look.id).last?.ok, true);
  const v = (await store.readLibraryLook(look.id)).versions[0];
  assert.equal(v.spec?.family, 'flat');
  assert.deepEqual(v.applications, []);
});

test('a run that fails takes the look back, and says why', async () => {
  const look = await job.createBoardLook(DOC, 'neon');
  job.startBoardLook({ engine: 'ollama', model: 'fake', look, doc: DOC, client: { chat: async () => reply('I would rather not.') } });
  await until(() => !job.lookJobStatus(look.id).job);
  const last = job.lookJobStatus(look.id).last;
  assert.equal(last?.ok, false);
  assert.match(last?.error ?? '', /could not be used/);
  await assert.rejects(store.readLibraryLook(look.id), 'the look is gone from the library');
});

test('a showcase proposed from a storyboard: five moments of its scenes, planned around any kept', async () => {
  const look = await store.createLibraryLook('Plain Ink', 'Navy ink on white paper.', []);
  let asked: ChatRequest | undefined;
  job.startPropose({ engine: 'ollama', model: 'fake', look, version: 'v1', board: DOC, client: { chat: async req => { asked = req; return reply(WRITTEN); } } });
  await until(() => !job.lookJobStatus(look.id).job);
  assert.equal(job.lookJobStatus(look.id).last?.ok, true);
  assert.match(asked?.messages[0].content ?? '', /a moment of the video planned in the storyboard below/);
  const prompt = asked?.messages[1].content ?? '';
  assert.match(prompt, /# The storyboard\n\n## The video: How a load balancer picks a server/);
  assert.match(prompt, /Every one is a moment of one of the video's scenes\./);
  assert.doesNotMatch(prompt, /## Already in the library/, 'not steered to other subjects');
  const v = (await store.readLibraryLook(look.id)).versions[0];
  assert.equal(v.applications.length, 5);
  assert.ok(v.applications.every(a => a.domain === 'How a load balancer picks a server'));
  assert.equal(v.board, undefined, 'proposing from a storyboard does not make it the one the look was made for');

  const keep = v.applications.slice(0, 2).map(a => a.id);
  job.startPropose({ engine: 'ollama', model: 'fake', look: await store.readLibraryLook(look.id), version: 'v1', keep, board: DOC, client: { chat: async req => { asked = req; return reply(JSON.stringify({ ...LOOK, applications: [8, 9, 10, 11, 12, 13].map(app) })); } } });
  await until(() => !job.lookJobStatus(look.id).job);
  assert.match(asked?.messages[1].content ?? '', /## Applications kept\nThe director keeps these: plan the others around them, seen other ways and from other scenes/);
  const next = (await store.readLibraryLook(look.id)).versions[0];
  assert.equal(next.applications.length, 7);
  assert.deepEqual(next.applications.slice(0, 2).map(a => a.id), keep);
});

test('a long storyboard is read at forty of its scenes, spread from its first to its last', () => {
  const long = { ...DOC, scenes: Array.from({ length: 90 }, (_, i) => scene(i + 1)) } as StoryboardDoc;
  const plan = propose.boardPlan(long);
  assert.match(plan, /## Its scenes \(40 of the 90, spread over the whole video\)/);
  assert.equal(plan.match(/^- \d+ Scene/gm)?.length, 40);
  assert.match(plan, /^- 01 Scene 1,/m);
  assert.match(plan, /^- 90 Scene 90,/m);
  assert.doesNotMatch(propose.boardPlan(DOC), /spread over the whole video\)/, 'a short one is read whole');
});
