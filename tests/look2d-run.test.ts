// A 2D look run keeps a record of itself: paused, it lets the scene in hand finish and waits; carried on, it draws
// only what is left; and a run whose engine is out of allowance pauses instead of failing every scene.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { cp, mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { ChatClient, ChatRequest, ChatResult } from '../src/agents/ollama.ts';
import { mergeStoryboard, type StoryboardDoc } from '../src/storyboard/types.ts';

const BOARD = 'why-arr-3-is-instant-but-finding-42-is-n';
let data: string, job: typeof import('../tools/look2d-job.ts'), store: typeof import('../tools/storyboard-store.ts');
let doc: StoryboardDoc, lookId: string, left: string[], code: string;

before(async () => {
  data = await mkdtemp(path.join(os.tmpdir(), 'look2d-run-'));
  await mkdir(path.join(data, 'storyboards'), { recursive: true });
  await cp(path.join(import.meta.dirname, '..', 'storyboards', `${BOARD}.json`), path.join(data, 'storyboards', `${BOARD}.json`));
  process.env.CS_MOTION_DATA = data;
  job = await import('../tools/look2d-job.ts');
  store = await import('../tools/storyboard-store.ts');
  doc = await store.readStoryboard(BOARD);
  const look = doc.looks2d![0];
  lookId = look.id;
  left = doc.scenes.filter(s => !look.scenes[s.id]).map(s => s.id);
  code = Object.values(look.scenes)[0].code;
  assert.ok(left.length >= 2, 'the fixture has two scenes not drawn in its look');
});
after(() => rm(data, { recursive: true, force: true }));

const reply = (content: string): ChatResult => ({ content, evalCount: 1, evalSeconds: 0, loadSeconds: 0, totalSeconds: 0, cost: 0.01 });
const until = async (what: () => unknown) => { for (let k = 0; k < 3000 && !what(); k++) await new Promise(r => setTimeout(r, 10)); assert.ok(what(), 'waited too long'); };
const ended = () => until(() => !job.look2DJobStatus(BOARD).job);

test('a pause lets the scene in hand finish, the record survives, and carrying on draws only what is left', async () => {
  let calls = 0, release: () => void = () => undefined;
  const slow: ChatClient = { chat: async (req: ChatRequest) => {
    calls++;
    req.onStatus?.('thinking'); req.onThinking?.('hm', 'hm'); req.onToken?.('abc', 'abc');
    if (calls === 1) await new Promise<void>(r => { release = r; });
    return reply(`\`\`\`js\n${code}\n\`\`\``);
  } };
  const started = await job.startLook2DJob({ doc, look: lookId, scenes: left, engine: 'ollama', model: 'fake', client: slow });
  assert.equal(started.kind, 'draw');
  assert.deepEqual(started.plan, ['scenes']);
  assert.ok(started.resumable);
  await until(() => job.look2DJobStatus(BOARD).job?.live[left[0]]?.state === 'writing');
  const going = job.look2DJobStatus(BOARD).job!;
  assert.deepEqual(going.drawing, [left[0]]);
  assert.equal(going.live[left[0]].chars, 3);
  assert.equal(job.look2DJobStatus(BOARD).paused, null, 'nothing waits to be continued while it runs');
  assert.ok(job.pauseLook2DJob(BOARD));
  assert.ok(job.look2DJobStatus(BOARD).job!.pausing);
  release();
  await ended();
  const status = job.look2DJobStatus(BOARD);
  assert.equal(status.last, null, 'a pause is not an ending to report');
  assert.equal(status.paused?.why, 'paused');
  assert.deepEqual(status.paused?.done, [left[0]]);
  assert.deepEqual(status.paused?.scenes, left);
  assert.ok(status.paused!.log.some(l => /Paused: 1 of/.test(l.text)));
  const drawn = (await store.readStoryboard(BOARD)).looks2d!.find(l => l.id === lookId)!;
  assert.ok(drawn.scenes[left[0]], 'the scene in hand was saved');
  assert.ok(!drawn.scenes[left[1]], 'nothing new was started');
  // The record is written in the background, one write after another: the last one says it ended.
  const onDisk = async () => JSON.parse(await readFile(path.join(data, 'renders', 'look2d-runs', `${BOARD}.state.json`), 'utf8')).status;
  for (let k = 0; k < 300 && await onDisk() !== 'ended'; k++) await new Promise(r => setTimeout(r, 10));
  assert.equal(await onDisk(), 'ended');

  const before = calls;
  const carried = await job.resumeLook2DJob(BOARD, undefined, slow);
  assert.equal(carried.kind, 'draw');
  assert.deepEqual(carried.done, [left[0]], 'what was drawn before shows as done');
  assert.deepEqual(carried.scenes, left);
  await ended();
  assert.ok(calls > before);
  const end = job.look2DJobStatus(BOARD);
  assert.equal(end.paused, null, 'finished, nothing waits');
  assert.equal(end.last?.ok, true);
  assert.ok((await store.readStoryboard(BOARD)).looks2d!.find(l => l.id === lookId)!.scenes[left[1]]);
  await assert.rejects(job.resumeLook2DJob(BOARD), /no paused run/);
});

test('an engine out of allowance pauses the run instead of failing its scenes, and stopping keeps it to carry on', async () => {
  const fresh = await store.readStoryboard(BOARD), look = fresh.looks2d!.find(l => l.id === lookId)!;
  const again = Object.keys(look.scenes).slice(0, 2);
  const limited: ChatClient = { chat: async () => { throw new Error('Claude CLI: You\'ve hit your session limit · resets 10:10pm (Europe/Warsaw)'); } };
  await job.startLook2DJob({ doc: fresh, look: lookId, scenes: again, engine: 'ollama', model: 'fake', client: limited });
  await ended();
  const status = job.look2DJobStatus(BOARD);
  assert.equal(status.paused?.why, 'limit');
  assert.deepEqual(status.paused?.failed, [], 'no scene is marked failed');
  assert.match(status.paused!.log.map(l => l.text).join('\n'), /usage limit was reached \(it resets 10:10pm\)/);

  const hung: ChatClient = { chat: req => new Promise((_, reject) => {
    const stop = () => reject(Object.assign(new Error('Stopped.'), { name: 'AbortError' }));
    if (req.signal?.aborted) stop(); else req.signal?.addEventListener('abort', stop);
  }) };
  await job.startLook2DJob({ doc: fresh, look: lookId, scenes: again, engine: 'ollama', model: 'fake', client: hung });
  assert.ok(job.cancelLook2DJob(BOARD));
  await ended();
  assert.equal(job.look2DJobStatus(BOARD).paused?.why, 'stopped');
  assert.ok(await job.discardLook2DRun(BOARD));
  assert.equal(job.look2DJobStatus(BOARD).paused, null);
});

test('a try directs only the scenes it draws, repairs errors only, and drawing more extends the direction', async () => {
  const { DIRECTOR_SYSTEM } = await import('../src/storyboard/direction.ts');
  const { beatsOf } = await import('../src/storyboard/types.ts');
  const fresh = await store.readStoryboard(BOARD), style = fresh.looks2d!.find(l => l.id === lookId)!.style;
  const [tried, more] = fresh.scenes.map(s => s.id);
  const asked: string[] = [];
  let coded = 0;
  const scripted: ChatClient = { chat: async (req: ChatRequest) => {
    const prompt = String(req.messages.at(-1)!.content);
    if (req.messages[0].content !== DIRECTOR_SYSTEM) return reply(`\`\`\`js\n${coded++ === 0 ? style : code}\n\`\`\``);
    asked.push(prompt);
    const only = fresh.scenes.filter(s => prompt.includes(`"scenes": {`) && new RegExp(`"scenes": \\{[^\\n]*"${s.id}": \\{…\\}`).test(prompt));
    return reply(JSON.stringify({
      vocabulary: (fresh.entities ?? []).map(e => ({ entity: e.id, depiction: 'ink' })), continuity: ['ink on paper'],
      scenes: Object.fromEntries(only.map(s => [s.id, { view: 'overview', why: 'sets it up', composition: 'centred', camera: 'holds', beats: beatsOf(s).map(() => 'shown'), opens: 'a sheet', closes: 'a sheet' }])),
    }));
  } };
  const doc = { ...fresh, look: { notes: 'Ink on paper.', refs: [] } };
  const started = await job.startLook2DJob({ doc, scenes: [tried], staging: 'free', engine: 'ollama', model: 'fake', client: scripted });
  assert.equal(started.kind, 'try');
  assert.deepEqual(started.plan, ['direction', 'style', 'scenes']);
  await ended();
  assert.equal(job.look2DJobStatus(BOARD).last?.ok, true, job.look2DJobStatus(BOARD).last?.error ?? '');
  assert.equal(asked.length, 1);
  assert.match(asked[0], new RegExp(`"scenes": \\{"${tried}": \\{…\\}\\}`), 'the director is asked for the tried scene alone');
  const look = (await store.readStoryboard(BOARD)).looks2d!.find(l => l.id === started.look)!;
  assert.deepEqual(Object.keys(look.direction!.scenes), [tried]);
  assert.ok(!job.look2DJobStatus(BOARD).last!.failed.length);
  assert.equal(coded, 2, 'the style and the scene, each once: a try sends back no warnings');

  // Drawing another scene in the look directs it, keeping what the try decided.
  await job.startLook2DJob({ doc: await store.readStoryboard(BOARD), look: started.look, scenes: [more], engine: 'ollama', model: 'fake', client: scripted });
  await ended();
  assert.equal(asked.length, 2);
  assert.match(asked[1], /Decided already/);
  assert.match(asked[1], new RegExp(`"scenes": \\{"${more}": \\{…\\}\\}`));
  const extended = (await store.readStoryboard(BOARD)).looks2d!.find(l => l.id === started.look)!;
  assert.deepEqual(Object.keys(extended.direction!.scenes).sort(), [tried, more].sort());
  assert.deepEqual(extended.direction!.continuity, ['ink on paper']);
  assert.ok(extended.scenes[more]);
});

test('each drawing knows its run, so putting back undoes the last run on a scene and a second time redoes it', async () => {
  const { beforeItsRun, earlierDrawings } = await import('../src/storyboard/types.ts');
  // Two drawings by one run (drawn, then connected) are one step back: the one before is a different run's.
  assert.equal(beforeItsRun({ code: 'c', hash: 'h', at: 3, run: 'b', earlier: [{ code: 'd', at: 2, run: 'b' }, { code: 'a', at: 1, run: 'a' }] }), 1);
  assert.equal(beforeItsRun({ code: 'c', hash: 'h', at: 3, run: 'b', earlier: [{ code: 'd', at: 2, run: 'b' }] }), -1, 'nothing from before the run');
  assert.equal(beforeItsRun({ code: 'c', hash: 'h', at: 3, earlier: [{ code: 'd', at: 2 }] }), 0, 'drawings from before runs were recorded go back one at a time');
  assert.equal(beforeItsRun({ code: 'c', hash: 'h', at: 3, run: 'b', earlier: [{ code: 'd', at: 2 }] }), 0);

  const board = await store.readStoryboard(BOARD), look = board.looks2d!.find(l => l.id !== lookId && l.scenes[board.scenes[1].id])!;
  const scene = board.scenes[1].id, drawn = look.scenes[scene];
  assert.ok(drawn.run, 'a run stamps the drawings it saves');
  const connected = `${code}\n// connected`;
  await job.startLook2DJob({ doc: board, look: look.id, scenes: [scene], connect: true, engine: 'ollama', model: 'fake', client: { chat: async () => reply(`\`\`\`js\n${connected}\n\`\`\``) } });
  await ended();
  assert.equal(job.look2DJobStatus(BOARD).last?.ok, true, job.look2DJobStatus(BOARD).last?.error ?? '');
  const after = (await store.readStoryboard(BOARD)).looks2d!.find(l => l.id === look.id)!.scenes[scene];
  assert.equal(after.code, connected);
  assert.notEqual(after.run, drawn.run);
  assert.equal(earlierDrawings(after)[0].run, drawn.run, 'the drawing it replaced keeps its run');

  const undone = (await job.restoreLook2DScene(BOARD, look.id, scene, beforeItsRun(after))).looks2d!.find(l => l.id === look.id)!.scenes[scene];
  assert.equal(undone.code, drawn.code);
  assert.equal(undone.run, drawn.run);
  assert.equal(earlierDrawings(undone)[0].run, after.run);
  const redone = (await job.restoreLook2DScene(BOARD, look.id, scene, beforeItsRun(undone))).looks2d!.find(l => l.id === look.id)!.scenes[scene];
  assert.equal(redone.code, connected, 'a second click puts the last run back');
});

test('a scene cleared from the look is left to draw from scratch; its drawing is put back, or kept with the earlier ones once drawn again', async () => {
  const { earlierDrawings } = await import('../src/storyboard/types.ts');
  const board = await store.readStoryboard(BOARD), look = board.looks2d!.find(l => l.id !== lookId && l.scenes[board.scenes[1].id])!;
  const scene = board.scenes[1].id, was = look.scenes[scene];
  let l = (await job.clearLook2DScenes(BOARD, look.id, [scene])).looks2d!.find(x => x.id === look.id)!;
  assert.equal(l.scenes[scene], undefined, 'no longer drawn in the look');
  assert.equal(l.cleared![scene].code, was.code, 'its drawing is set aside');
  await assert.rejects(job.clearLook2DScenes(BOARD, look.id, [scene]), /None of those scenes is drawn/);
  l = (await job.putBackClearedScene(BOARD, look.id, scene)).looks2d!.find(x => x.id === look.id)!;
  assert.equal(l.scenes[scene].code, was.code, 'put back as it was');
  assert.equal(l.cleared, undefined);

  await job.clearLook2DScenes(BOARD, look.id, [scene]);
  const fresh = `${code}\n// drawn from scratch`;
  const asked: string[] = [];
  await job.startLook2DJob({ doc: await store.readStoryboard(BOARD), look: look.id, scenes: [scene], engine: 'ollama', model: 'fake', client: { chat: async (req: ChatRequest) => { asked.push(String(req.messages.at(-1)!.content)); return reply(`\`\`\`js\n${fresh}\n\`\`\``); } } });
  await ended();
  assert.equal(job.look2DJobStatus(BOARD).last?.ok, true, job.look2DJobStatus(BOARD).last?.error ?? '');
  assert.ok(!asked.some(p => p.includes(was.code.slice(0, 200))), 'the cleared code is not shown to the model');
  l = (await store.readStoryboard(BOARD)).looks2d!.find(x => x.id === look.id)!;
  assert.equal(l.scenes[scene].code, fresh);
  assert.equal(earlierDrawings(l.scenes[scene])[0].code, was.code, 'the cleared drawing joins the earlier ones');
  assert.equal(l.cleared, undefined, 'and is cleared no more');
  await assert.rejects(job.putBackClearedScene(BOARD, look.id, scene), /no cleared drawing/);
});

test('runs go side by side on other looks or scenes: one meeting a run waits, and each stops on its own', async () => {
  const fresh = await store.readStoryboard(BOARD), [first, second] = fresh.scenes.map(s => s.id);
  const hung: ChatClient = { chat: req => new Promise((_, reject) => {
    const stop = () => reject(Object.assign(new Error('Stopped.'), { name: 'AbortError' }));
    if (req.signal?.aborted) stop(); else req.signal?.addEventListener('abort', stop);
  }) };
  const doc = { ...fresh, look: { notes: 'Ink on paper.', refs: [] } };
  const a = await job.startLook2DJob({ doc, scenes: [first], staging: 'free', engine: 'claude', model: 'fake', client: hung });
  const b = await job.startLook2DJob({ doc, scenes: [second], staging: 'free', engine: 'gemini', model: 'fake', client: hung });
  assert.ok(a.resumable, 'the run started alone can be paused and carried on');
  assert.ok(!b.resumable, 'a try beside it is stopped, not paused');
  const both = job.look2DJobStatus(BOARD);
  assert.deepEqual(both.jobs.map(j => j.id), [a.id, b.id]);
  assert.equal(both.job?.id, a.id);
  await assert.rejects(job.startLook2DJob({ doc: fresh, look: a.look, scenes: [second], engine: 'ollama', model: 'fake', client: hung }), /being drawn as a whole/, 'a try holds its whole look');
  // Drawing a scene in another look goes beside the tries; another run on that scene waits, one on another scene does not.
  const c = await job.startLook2DJob({ doc: fresh, look: lookId, scenes: [first], engine: 'ollama', model: 'fake', client: hung });
  assert.equal(c.kind, 'draw');
  assert.deepEqual(c.claim, { look: lookId, whole: false, scenes: [first] });
  await assert.rejects(job.startLook2DJob({ doc: fresh, look: lookId, scenes: [first], engine: 'ollama', model: 'fake', client: hung }), /SC 01 is being drawn/, 'a scene is drawn by one run at a time');
  await assert.rejects(job.startLook2DJob({ doc: fresh, look: lookId, produce: true, scenes: [first], engine: 'ollama', model: 'fake', client: hung }), /whole look/, 'producing waits for every run on its look');
  const d = await job.startLook2DJob({ doc: fresh, look: lookId, scenes: [second], engine: 'ollama', model: 'fake', client: hung });
  assert.ok(!d.resumable, 'a run started beside others is stopped, not paused');
  assert.ok(job.cancelLook2DJob(BOARD, c.id) && job.cancelLook2DJob(BOARD, d.id));
  await until(() => job.look2DJobStatus(BOARD).jobs.length === 2);
  assert.ok(job.pauseLook2DJob(BOARD));
  const paused = job.look2DJobStatus(BOARD).jobs;
  assert.ok(paused.find(j => j.id === a.id)?.pausing && !paused.find(j => j.id === b.id)?.pausing, 'pausing takes the run started alone, not the one beside it');

  assert.ok(job.cancelLook2DJob(BOARD, b.id));
  await until(() => job.look2DJobStatus(BOARD).jobs.length === 1);
  assert.equal(job.look2DJobStatus(BOARD).jobs[0].id, a.id, 'stopping one leaves the other going');
  assert.ok(job.cancelLook2DJob(BOARD));
  await until(() => !job.look2DJobStatus(BOARD).jobs.length);
  await job.discardLook2DRun(BOARD).catch(() => undefined);
});

test('a try makes helpers for its scenes\' things only, and drawing more adds the missing ones on top of the style', async () => {
  const { thingsIn, DIRECTOR_SYSTEM } = await import('../src/storyboard/direction.ts');
  const { beatsOf } = await import('../src/storyboard/types.ts');
  const fresh = await store.readStoryboard(BOARD), [first, second] = fresh.scenes;
  // Two things: one the first scene names, one no scene shows.
  const doc = { ...fresh, entities: [{ id: 'widget', name: 'zzqx widget', means: 'a thing to draw' }, { id: 'gadget', name: 'yyqv gadget', means: 'unused' }],
    scenes: fresh.scenes.map(s => s.id === first.id ? { ...s, title: `${s.title} with the zzqx widget` } : s) };
  assert.deepEqual(thingsIn(doc, [first.id]), ['widget']);
  assert.deepEqual(thingsIn(doc, [second.id]), []);

  // A look whose style has helpers for nothing yet, directed for the first scene.
  const base = fresh.looks2d!.find(l => l.id === lookId)!.style;
  const shot = (s: typeof first) => ({ view: 'overview', why: 'sets it up', composition: 'centred', camera: 'holds', beats: beatsOf(s).map(() => 'shown'), opens: 'a sheet', closes: 'a sheet', hash: 'x' });
  const id = 'partlook01';
  await store.updateStoryboard(BOARD, b => ({ ...b!, looks2d: [...(b!.looks2d ?? []).filter(l => l.id !== id), {
    id, name: 'Part look', notes: 'Ink.', refs: [], staging: 'free', style: base, made: [], scenes: {}, at: 0, engine: 'ollama', model: 'fake',
    direction: { vocabulary: [{ entity: 'widget', depiction: 'a paper cube' }, { entity: 'gadget', depiction: 'a coin' }], continuity: [], scenes: { [first.id]: shot(first) }, engine: 'x', model: 'x', at: 0 },
  }] }));
  const asked: string[] = [];
  const scripted: ChatClient = { chat: async (req: ChatRequest) => {
    const prompt = String(req.messages.at(-1)!.content);
    asked.push(prompt);
    if (req.messages[0].content === DIRECTOR_SYSTEM) throw new Error('no direction is needed here');
    return reply(`\`\`\`js\n${/Write only what is added/.test(prompt) ? 'function zzqxWidget(c, x, y, sc = 1, o = {}) { /* a paper cube */ }' : code}\n\`\`\``);
  } };
  const started = await job.startLook2DJob({ doc: { ...doc, looks2d: (await store.readStoryboard(BOARD)).looks2d }, look: id, scenes: [first.id], engine: 'ollama', model: 'fake', client: scripted });
  assert.deepEqual(started.plan, ['style', 'scenes'], 'the missing helper is added before the scene is drawn');
  await ended();
  assert.equal(job.look2DJobStatus(BOARD).last?.ok, true, job.look2DJobStatus(BOARD).last?.error ?? '');
  const addition = asked.find(p => /Write only what is added/.test(p))!;
  assert.ok(addition, 'only an addition is asked for');
  assert.match(addition, /## The style, defined already/);
  assert.match(addition, /zzqx widget/i);
  assert.doesNotMatch(addition, /yyqv gadget/i, 'no helper for a thing these scenes do not show');
  const look = (await store.readStoryboard(BOARD)).looks2d!.find(l => l.id === id)!;
  assert.ok(look.style.startsWith(base), 'the style there is kept as it was');
  assert.match(look.style, /Added for this video: zzqx widget[\s\S]*function zzqxWidget/);
  assert.deepEqual(look.made, ['widget']);
  assert.ok(look.scenes[first.id]);
});

test('a call is sent again for the connection or a busy provider, never for a usage limit', () => {
  assert.ok(job.transient("Claude CLI: API Error: Can't reach the API server — check your internet or DNS (ENOTFOUND)"));
  assert.ok(job.transient('read ECONNRESET'));
  assert.ok(job.transient('API Error: 529 Overloaded'));
  assert.ok(!job.transient("Claude CLI: You've hit your session limit · resets 10:10pm"));
  assert.ok(!job.transient('Unexpected token )'));
});

test('a library look\'s canvas try sets up in one call, and only the broken part of it is sent back', async () => {
  const { writeFile, mkdir } = await import('node:fs/promises');
  const { DIRECTOR_SYSTEM } = await import('../src/storyboard/direction.ts');
  const { beatsOf } = await import('../src/storyboard/types.ts');
  const fresh = await store.readStoryboard(BOARD), [first] = fresh.scenes;
  const base = fresh.looks2d!.find(l => l.id === lookId)!.style;
  // A library look whose showcase style is the fixture's.
  await mkdir(path.join(data, 'library', 'looks'), { recursive: true });
  await writeFile(path.join(data, 'library', 'looks', 'paper-test.json'), JSON.stringify({ id: 'paper-test', name: 'Paper Test', versions: [{ id: 'v1', notes: 'Ink on paper.', refs: [], applications: [], sketch: { style: base, scenes: {} } }] }));
  const doc = { ...fresh, entities: [{ id: 'widget', name: 'zzqx widget', means: 'a thing' }, { id: 'gadget', name: 'yyqv gadget', means: 'unused' }],
    scenes: fresh.scenes.map(s => s.id === first.id ? { ...s, title: `${s.title} with the zzqx widget` } : s) };
  const asked: { system: string; prompt: string }[] = [];
  const direction = { vocabulary: [{ entity: 'widget', depiction: 'a paper cube' }], continuity: ['ink on paper'],
    scenes: { [first.id]: { view: 'overview', why: 'sets it up', composition: 'centred', camera: 'holds', beats: beatsOf(first).map(() => 'shown'), opens: 'a sheet', closes: 'a sheet' } } };
  let setupCalls = 0;
  const scripted: ChatClient = { chat: async (req: ChatRequest) => {
    const prompt = String(req.messages.at(-1)!.content);
    asked.push({ system: String(req.messages[0].content), prompt });
    if (req.messages[0].content === DIRECTOR_SYSTEM) throw new Error('no separate direction call');
    if (/# How to direct/.test(String(req.messages[1].content)) && !/Draw this scene|draw\(c, s, d\)/.test(prompt.slice(0, 200))) {
      setupCalls++;
      // First the direction reads but the code does not run; then only the code comes back.
      if (setupCalls === 1) return reply(`\`\`\`json\n${JSON.stringify(direction)}\n\`\`\`\n\`\`\`js\nfunction zzqxWidget(c, x, y {\n\`\`\``);
      return reply('```js\nfunction zzqxWidget(c, x, y, sc = 1, o = {}) { /* a paper cube */ }\n```');
    }
    return reply(`\`\`\`js\n${code}\n\`\`\``);
  } };
  const started = await job.startLook2DJob({ doc, scenes: [first.id], staging: 'free', source: { library: { look: 'paper-test', version: 'v1' } }, engine: 'ollama', model: 'fake', client: scripted });
  assert.deepEqual(started.plan, ['setup', 'scenes'], 'no separate direction or style step');
  await ended();
  assert.equal(job.look2DJobStatus(BOARD).last?.ok, true, job.look2DJobStatus(BOARD).last?.error ?? '');
  assert.equal(setupCalls, 2, 'the setup, then only its broken code sent back');
  const setup = asked.find(a => /# How to direct/.test(a.prompt))!.prompt;
  assert.match(setup, /## The style, defined already/);
  assert.match(setup, /"widget"/);
  assert.doesNotMatch(setup, /yyqv gadget/i, 'only the things the tried scene shows');
  assert.match(asked.find(a => /Reply with only that block again/.test(a.prompt))!.prompt, /Unexpected|Expected|error/i);
  const look = (await store.readStoryboard(BOARD)).looks2d!.find(l => l.id === started.look)!;
  assert.ok(look.style.startsWith(base), 'the library look\'s own style is kept');
  assert.match(look.style, /Added for this video: zzqx widget[\s\S]*function zzqxWidget/);
  assert.deepEqual(look.made, ['widget']);
  assert.deepEqual(Object.keys(look.direction!.scenes), [first.id]);
  assert.deepEqual(look.direction!.vocabulary.map(v => v.entity), ['widget']);
  assert.ok(look.scenes[first.id], 'the scene is drawn');
});

test('drawing more in a try asks the director only for the things not depicted yet, keeping the ones decided', async () => {
  const { directorPrompt, readDirection } = await import('../src/storyboard/direction.ts');
  const { beatsOf } = await import('../src/storyboard/types.ts');
  const fresh = await store.readStoryboard(BOARD), [first, second] = fresh.scenes;
  const doc = { ...fresh, entities: [{ id: 'widget', name: 'zzqx widget', means: 'a thing' }, { id: 'gadget', name: 'yyqv gadget', means: 'another' }] };
  const shot = (s: typeof first) => ({ view: 'overview', why: 'w', composition: 'c', camera: 'k', beats: beatsOf(s).map(() => 'b'), opens: 'o', closes: 'x' });
  const fixed = { vocabulary: [{ entity: 'widget', depiction: 'a paper cube' }], continuity: ['ink'], scenes: { [first.id]: { ...shot(first), hash: 'h' } }, engine: 'e', model: 'm', at: 0 };
  const scope = { only: [second.id], fixed, things: ['widget', 'gadget'] };
  const prompt = directorPrompt(doc, { name: 'L', notes: '', pictures: 0 }, scope);
  assert.match(prompt, /Things to depict now[\s\S]*gadget/);
  assert.match(prompt, /The vocabulary has "gadget", each once/);
  assert.match(readDirection({ scenes: { [second.id]: shot(second) } }, doc, { engine: 'e', model: 'm', at: 0 }, scope).errors.join(), /no depiction of "gadget"/);
  const read = readDirection({ vocabulary: [{ entity: 'gadget', depiction: 'a coin' }, { entity: 'widget', depiction: 'redone' }], scenes: { [second.id]: shot(second) } }, doc, { engine: 'e', model: 'm', at: 0 }, scope);
  assert.deepEqual(read.errors, []);
  assert.deepEqual(read.direction!.vocabulary, [{ entity: 'widget', depiction: 'a paper cube' }, { entity: 'gadget', depiction: 'a coin' }], 'what was decided stays as it was');
});

test('a direction answering the camera as keyframes is read, not sent back', async () => {
  const { readDirection } = await import('../src/storyboard/direction.ts');
  const { beatsOf } = await import('../src/storyboard/types.ts');
  const fresh = await store.readStoryboard(BOARD), [first] = fresh.scenes, doc = { ...fresh, entities: [] };
  const read = readDirection({ vocabulary: [], continuity: [], scenes: { [first.id]: { view: 'overview', why: 'w', composition: 'c', camera: [[0, 800, 500, 1.08], [4, 800, 480, 1]], beats: beatsOf(first).map(() => 'b'), opens: 'o', closes: 'x' } } },
    doc, { engine: 'e', model: 'm', at: 0 }, { only: [first.id] });
  assert.deepEqual(read.errors, []);
  assert.equal(read.direction!.scenes[first.id].camera, '[[0,800,500,1.08],[4,800,480,1]]');
});

test('a try whose setup failed sets up again on the library look\'s style when carried on', async () => {
  const fresh = await store.readStoryboard(BOARD), [first] = fresh.scenes;
  const failed = { id: 'setupfail01', name: 'Paper Test', library: { look: 'paper-test', version: 'v1' }, notes: 'Ink on paper.', refs: [], staging: 'free' as const, style: '', scenes: {}, at: 0, engine: 'ollama', model: 'fake' };
  await store.updateStoryboard(BOARD, b => ({ ...b!, looks2d: [...(b!.looks2d ?? []).filter(l => l.id !== failed.id), failed] }));
  const hung: ChatClient = { chat: req => new Promise((_, reject) => {
    const stop = () => reject(Object.assign(new Error('Stopped.'), { name: 'AbortError' }));
    if (req.signal?.aborted) stop(); else req.signal?.addEventListener('abort', stop);
  }) };
  const started = await job.startLook2DJob({ doc: await store.readStoryboard(BOARD), look: failed.id, scenes: [first.id], staging: 'free', engine: 'ollama', model: 'fake', client: hung,
    resume: { kind: 'try', done: [], log: [] } });
  assert.deepEqual(started.plan, ['setup', 'scenes'], 'not a direction and a whole new style');
  job.cancelLook2DJob(BOARD);
  await ended();
  await job.discardLook2DRun(BOARD).catch(() => undefined);
});

test('drawing scenes in a look whose style was never written writes it first, rather than refusing', async () => {
  const fresh = await store.readStoryboard(BOARD), [first, second] = fresh.scenes;
  // A produce run cut off after its direction: the look is on the board with no style.
  const cut = { id: 'nostyle01', name: 'Paper Test', library: { look: 'paper-test', version: 'v1' }, notes: 'Ink on paper.', refs: [], staging: 'free' as const, style: '', scenes: {}, at: 0, engine: 'ollama', model: 'fake' };
  await store.updateStoryboard(BOARD, b => ({ ...b!, looks2d: [...(b!.looks2d ?? []).filter(l => l.id !== cut.id), cut] }));
  const hung: ChatClient = { chat: req => new Promise((_, reject) => {
    const stop = () => reject(Object.assign(new Error('Stopped.'), { name: 'AbortError' }));
    if (req.signal?.aborted) stop(); else req.signal?.addEventListener('abort', stop);
  }) };
  const started = await job.startLook2DJob({ doc: await store.readStoryboard(BOARD), look: cut.id, scenes: [first.id, second.id], thenConnect: true, engine: 'ollama', model: 'fake', client: hung });
  assert.deepEqual(started.plan, ['direction', 'style', 'scenes', 'connect']);
  job.cancelLook2DJob(BOARD);
  await ended();
  await job.discardLook2DRun(BOARD).catch(() => undefined);
  // Connecting still needs drawn scenes, so it still asks for one first.
  await assert.rejects(job.startLook2DJob({ doc: await store.readStoryboard(BOARD), look: cut.id, scenes: [second.id], connect: true, engine: 'ollama', model: 'fake', client: hung }), /no style yet/);
});

test('each part of a run goes to its own model', async () => {
  const { beatsOf } = await import('../src/storyboard/types.ts');
  const fresh = await store.readStoryboard(BOARD), [, , third] = fresh.scenes;
  const doc = { ...fresh, entities: [{ id: 'widget', name: 'zzqx widget', means: 'a thing' }], scenes: fresh.scenes.map(s => s.id === third.id ? { ...s, title: `${s.title} with the zzqx widget` } : s) };
  const base = fresh.looks2d!.find(l => l.id === lookId)!.style, id = 'partmodels01';
  const shot = { view: 'overview', why: 'w', composition: 'c', camera: 'k', beats: beatsOf(third).map(() => 'b'), opens: 'o', closes: 'x', hash: 'h' };
  await store.updateStoryboard(BOARD, b => ({ ...b!, looks2d: [...(b!.looks2d ?? []).filter(l => l.id !== id), {
    id, name: 'Parts', notes: '', refs: [], staging: 'free' as const, style: base, made: [], scenes: {}, at: 0, engine: 'ollama', model: 'fake',
    direction: { vocabulary: [{ entity: 'widget', depiction: 'a cube' }], continuity: [], scenes: { [third.id]: shot }, engine: 'e', model: 'm', at: 0 } }] }));
  const used: { model: string; addition: boolean }[] = [];
  const scripted: ChatClient = { chat: async (req: ChatRequest) => {
    const addition = /Write only what is added/.test(String(req.messages.at(-1)!.content));
    used.push({ model: req.model, addition });
    return reply(`\`\`\`js\n${addition ? 'function zzqxWidget(c, x, y, sc = 1, o = {}) {}' : code}\n\`\`\``);
  } };
  await job.startLook2DJob({ doc: { ...doc, looks2d: (await store.readStoryboard(BOARD)).looks2d }, look: id, scenes: [third.id], engine: 'ollama', model: 'fake', client: scripted,
    models: { style: { engine: 'ollama', model: 'helpers-model' }, scenes: { engine: 'ollama', model: 'scenes-model' } } });
  await ended();
  assert.equal(job.look2DJobStatus(BOARD).last?.ok, true, job.look2DJobStatus(BOARD).last?.error ?? '');
  assert.deepEqual(used.filter(u => u.addition).map(u => u.model), ['helpers-model']);
  assert.deepEqual([...new Set(used.filter(u => !u.addition).map(u => u.model))], ['scenes-model']);
});

test('changing a thing in the look rewrites its helper once, checked on every scene that calls it, then brings the scenes asked for onto it', async () => {
  const OLD = 'function gadget(c, x, y, sc = 1, o = {}) {\n  c.fillRect(x, y, 10 * sc, 10 * sc);\n}';
  await store.updateStoryboard(BOARD, d => ({
    ...d!, entities: [...(d!.entities ?? []), { id: 'gadget', name: 'Gadget', means: 'a test thing' }],
    looks2d: d!.looks2d!.map(l => l.id !== lookId ? l : {
      ...l, style: `// Depicts: Gadget as a square\n${l.style}\n\n${OLD}\n`,
      scenes: { ...l.scenes, 'memory-layout': { ...l.scenes['memory-layout'], code: l.scenes['memory-layout'].code.replace('function draw(c, s, d) {', 'function draw(c, s, d) {\n  gadget(c, 40, 40, 1, { state: \'on\' });') } },
    }),
  }));
  const fresh = await store.readStoryboard(BOARD), was = fresh.looks2d!.find(l => l.id === lookId)!;
  const own = was.scenes['two-lookups'].code;
  const prompts: string[] = [];
  const replies = [
    // First a helper that breaks the scene calling it: sent back with what failed.
    '```js\n// Depicts: Gadget as a round dial\nfunction gadget(c, x, y, sc = 1, o = {}) {\n  missingHelper(c);\n}\n```',
    '```js\n// Depicts: Gadget as a round dial\nfunction gadget(c, x, y, sc = 1, o = {}) {\n  c.beginPath(); c.arc(x, y, 5 * sc, 0, Math.PI * 2); c.stroke();\n}\n```',
    `\`\`\`js\n${own.replace('function draw(c, s, d) {', 'function draw(c, s, d) {\n  gadget(c, 60, 60);')}\n\`\`\``,
  ];
  const fake: ChatClient = { chat: async (req: ChatRequest) => { prompts.push(String(req.messages.at(-1)!.content)); return reply(replies.shift()!); } };
  const started = await job.startLook2DJob({ doc: fresh, look: lookId, scenes: ['two-lookups'], restyle: { thing: 'gadget', change: 'Make it a round dial.' }, engine: 'ollama', model: 'fake', client: fake });
  assert.equal(started.kind, 'restyle');
  assert.deepEqual(started.plan, ['style', 'scenes']);
  await ended();
  assert.equal(job.look2DJobStatus(BOARD).last?.ok, true);
  assert.match(prompts[0], /What the creator wants changed, in every scene\nMake it a round dial\./);
  assert.match(prompts[0], /gadget\(c, 40, 40, 1, \{ state: 'on' \}\)/, 'the calls the scenes make are shown');
  assert.match(prompts[1], /missingHelper/, 'the broken helper was sent back with what failed');
  assert.match(prompts[2], /with code of its own[\s\S]*instead of the style's gadget\(\)/);
  const look = (await store.readStoryboard(BOARD)).looks2d!.find(l => l.id === lookId)!;
  assert.ok(look.style.includes('c.arc(x, y, 5 * sc') && !look.style.includes(OLD), 'the helper is replaced in place');
  assert.ok(look.style.includes('// Depicts: Gadget as a round dial') && !look.style.includes('Gadget as a square'));
  assert.equal(look.earlierStyles?.[0].style, was.style, 'the style it replaced is kept');
  assert.equal(look.scenes['memory-layout'].code, was.scenes['memory-layout'].code, 'a scene calling the helper is not redrawn');
  assert.match(look.scenes['two-lookups'].code, /gadget\(c, 60, 60\)/);

  const back = (await job.restoreLook2DStyle(BOARD, lookId, 0)).looks2d!.find(l => l.id === lookId)!;
  assert.equal(back.style, was.style);
  assert.equal(back.earlierStyles?.[0].style, look.style, 'the style put back from is kept in turn');
});

test('re-staging directs the scenes again with the note, keeping the rest, and putting back brings the old staging back with its drawing', async () => {
  const { DIRECTOR_SYSTEM } = await import('../src/storyboard/direction.ts');
  const { beatsOf, earlierDrawings } = await import('../src/storyboard/types.ts');
  const fresh = await store.readStoryboard(BOARD), style = fresh.looks2d!.find(l => l.id === lookId)!.style;
  const [first, second] = fresh.scenes.map(s => s.id);
  const asked: string[] = [];
  let view = 'overview', coded = 0;
  const scripted: ChatClient = { chat: async (req: ChatRequest) => {
    const prompt = String(req.messages.at(-1)!.content);
    if (req.messages[0].content !== DIRECTOR_SYSTEM) return reply(`\`\`\`js\n${coded++ === 0 ? style : `${code}\n// ${view}`}\n\`\`\``);
    asked.push(prompt);
    const only = fresh.scenes.filter(s => new RegExp(`"scenes": \\{[^\\n]*"${s.id}": \\{…\\}`).test(prompt));
    return reply(JSON.stringify({
      vocabulary: (fresh.entities ?? []).map(e => ({ entity: e.id, depiction: 'ink' })), continuity: ['ink on paper'],
      scenes: Object.fromEntries(only.map(s => [s.id, { view, why: 'w', composition: 'c', camera: 'holds', beats: beatsOf(s).map(() => `${view} beat`), opens: 'o', closes: 'c' }])),
    }));
  } };
  const tried = await job.startLook2DJob({ doc: { ...fresh, look: { notes: 'Ink.', refs: [] } }, scenes: [first, second], staging: 'free', engine: 'ollama', model: 'fake', client: scripted });
  await ended();
  const id = tried.look, lookOf = async () => (await store.readStoryboard(BOARD)).looks2d!.find(l => l.id === id)!;
  const old = await lookOf();

  view = 'close-up';
  const run = await job.startLook2DJob({ doc: await store.readStoryboard(BOARD), look: id, scenes: [second], restage: { note: 'Show the chat window, no car.' }, engine: 'ollama', model: 'fake', client: scripted });
  assert.equal(run.kind, 'draw');
  assert.deepEqual(run.plan, ['direction', 'scenes', 'connect']);
  await ended();
  assert.equal(job.look2DJobStatus(BOARD).last?.ok, true, job.look2DJobStatus(BOARD).last?.error ?? '');
  const prompt = asked.at(-1)!;
  assert.match(prompt, /What the creator asks of these scenes\nShow the chat window, no car\./);
  assert.match(prompt, new RegExp(`"scenes": \\{"${second}": \\{…\\}\\}`), 'only the scene re-staged is directed');
  const restaged = await lookOf();
  assert.equal(restaged.direction!.scenes[second].view, 'close-up');
  assert.deepEqual(restaged.direction!.scenes[first], old.direction!.scenes[first], 'the other scene keeps its staging');
  assert.match(restaged.scenes[second].code, /close-up/);
  assert.equal(earlierDrawings(restaged.scenes[second])[0].shot?.view, 'overview', 'the drawing replaced keeps the staging it was drawn from');

  const back = (await job.restoreLook2DScene(BOARD, id, second, 0)).looks2d!.find(l => l.id === id)!;
  assert.equal(back.direction!.scenes[second].view, 'overview');
  assert.equal(back.scenes[second].code, old.scenes[second].code);
  assert.equal(earlierDrawings(back.scenes[second])[0].shot?.view, 'close-up');
  const again = (await job.restoreLook2DScene(BOARD, id, second, 0)).looks2d!.find(l => l.id === id)!;
  assert.equal(again.direction!.scenes[second].view, 'close-up', 'a second put back redoes it, staging and all');

  await assert.rejects(job.startLook2DJob({ doc: await store.readStoryboard(BOARD), scenes: [second], restage: {}, engine: 'ollama', model: 'fake', client: scripted }), /drawn already/);
});

test('re-staging to revise shows the director each scene\'s staging as it is, and revises a drawn scene from its code', async () => {
  const { DIRECTOR_SYSTEM } = await import('../src/storyboard/direction.ts');
  const { beatsOf } = await import('../src/storyboard/types.ts');
  const board = await store.readStoryboard(BOARD), look = board.looks2d!.find(l => l.direction && Object.keys(l.scenes).some(id => l.direction!.scenes[id]))!;
  const id = Object.keys(look.scenes).find(s => look.direction!.scenes[s])!, scene = board.scenes.find(s => s.id === id)!;
  const prompts: string[] = [];
  const scripted: ChatClient = { chat: async (req: ChatRequest) => {
    const prompt = String(req.messages.at(-1)!.content);
    prompts.push(prompt);
    if (req.messages[0].content !== DIRECTOR_SYSTEM) return reply(`\`\`\`js\n${code}\n// on paper\n\`\`\``);
    return reply(JSON.stringify({ scenes: { [id]: { ...look.direction!.scenes[id], beats: beatsOf(scene).map(() => 'on paper') } } }));
  } };
  await job.startLook2DJob({ doc: board, look: look.id, scenes: [id], restage: { note: 'No night mode.', revise: true }, engine: 'ollama', model: 'fake', client: scripted });
  await ended();
  assert.equal(job.look2DJobStatus(BOARD).last?.ok, true, job.look2DJobStatus(BOARD).last?.error ?? '');
  assert.match(prompts[0], /Staged as it is \(keep it, changing only what the creator asks\)/);
  assert.ok(prompts[1].includes(look.scenes[id].code), 'the drawing is revised from its code');
  assert.match(prompts[1], /No night mode\.\nChange only what this asks/);
});

test('re-staging connects the cuts its new direction carries something across, into the scenes it drew', async () => {
  const { DIRECTOR_SYSTEM } = await import('../src/storyboard/direction.ts');
  const { beatsOf } = await import('../src/storyboard/types.ts');
  const fresh = await store.readStoryboard(BOARD), style = fresh.looks2d!.find(l => l.id === lookId)!.style;
  const [a, b] = fresh.scenes.map(s => s.id);
  let coded = 0, connects = 0;
  const scripted: ChatClient = { chat: async (req: ChatRequest) => {
    const prompt = String(req.messages.at(-1)!.content);
    if (req.messages[0].content !== DIRECTOR_SYSTEM) { if (/scene before/i.test(prompt) && /Change only the opening/.test(prompt)) connects++; return reply(`\`\`\`js\n${coded++ === 0 ? style : code}\n\`\`\``); }
    const only = fresh.scenes.filter(s => new RegExp(`"scenes": \\{[^\\n]*"${s.id}": \\{…\\}`).test(prompt));
    return reply(JSON.stringify({
      vocabulary: (fresh.entities ?? []).map(e => ({ entity: e.id, depiction: 'ink' })), continuity: ['ink'],
      scenes: Object.fromEntries(only.map((s, k) => [s.id, { view: 'v', why: 'w', composition: 'c', camera: 'holds', beats: beatsOf(s).map(() => 'x'), opens: 'o', closes: 'c', ...(s.id === b && { carries: [fresh.entities![0].id] }) }])),
    }));
  } };
  const tried = await job.startLook2DJob({ doc: { ...fresh, look: { notes: 'Ink.', refs: [] } }, scenes: [a, b], staging: 'free', engine: 'ollama', model: 'fake', client: scripted });
  await ended();
  connects = 0;
  await job.startLook2DJob({ doc: await store.readStoryboard(BOARD), look: tried.look, scenes: [a, b], restage: { note: 'n', revise: true }, engine: 'ollama', model: 'fake', client: scripted });
  await ended();
  assert.equal(job.look2DJobStatus(BOARD).last?.ok, true, job.look2DJobStatus(BOARD).last?.error ?? '');
  assert.equal(connects, 1, 'the cut into the second scene is connected');
});

test('a comment asking a thing to look otherwise adds a state to its helper, which only the scene asking for it shows', async () => {
  const OLD = 'function widget(c, x, y, sc = 1, o = {}) {\n  c.fillRect(x, y, 10 * sc, 10 * sc);\n}';
  await store.updateStoryboard(BOARD, d => {
    const withNote = mergeStoryboard(d!, { notes: { add: [{ id: 'widgetnote', start: 2, end: 3, text: 'Draw the widget as a round dial, like the picture.', at: 1 }] } });
    return {
      ...withNote, entities: [...(d!.entities ?? []), { id: 'widget', name: 'Widget', means: 'a test thing' }],
      looks2d: d!.looks2d!.map(l => l.id !== lookId ? l : {
        ...l, style: `${l.style}\n\n// Depicts: Widget as a square\n${OLD}\n`,
        direction: { vocabulary: [...(l.direction?.vocabulary ?? []), { entity: 'widget', depiction: 'a square', states: {} }], continuity: [], scenes: {}, engine: 'ollama', model: 'fake', at: 0, ...l.direction && { scenes: l.direction.scenes } },
      }),
    };
  });
  const fresh = await store.readStoryboard(BOARD), was = fresh.looks2d!.find(l => l.id === lookId)!;
  const note = fresh.sequence!.notes!.find(n => n.id === 'widgetnote')!;
  const own = was.scenes['two-lookups'].code;
  const prompts: string[] = [];
  const replies = [
    `\`\`\`js\n// New state for note ${note.n}: widget, "dial": A round dial with a needle, in ink.\n${own.replace('function draw(c, s, d) {', 'function draw(c, s, d) {\n  widget(c, 60, 60, 1, { state: \'dial\' });')}\n\`\`\``,
    '```js\nfunction widget(c, x, y, sc = 1, o = {}) {\n  if (o.state === \'dial\') { c.beginPath(); c.arc(x, y, 5 * sc, 0, Math.PI * 2); c.stroke(); return; }\n  c.fillRect(x, y, 10 * sc, 10 * sc);\n}\n```',
  ];
  const fake: ChatClient = { chat: async (req: ChatRequest) => { prompts.push(String(req.messages.at(-1)!.content)); return reply(replies.shift()!); } };
  await job.startLook2DJob({ doc: fresh, look: lookId, scenes: [], notes: ['widgetnote'], engine: 'ollama', model: 'fake', client: fake });
  await ended();
  assert.equal(job.look2DJobStatus(BOARD).last?.ok, true);
  assert.match(prompts[0], /New state for note <n>/, 'the scene is told to ask for a state, not to decline');
  assert.match(prompts[1], /Add a state: "dial"\nA round dial with a needle, in ink\./);
  const after = await store.readStoryboard(BOARD), look = after.looks2d!.find(l => l.id === lookId)!;
  assert.ok(look.style.includes("if (o.state === 'dial')") && !look.style.includes(OLD), 'the helper has the state');
  assert.equal(look.direction!.vocabulary.find(v => v.entity === 'widget')!.states!.dial, 'A round dial with a needle, in ink.');
  assert.match(look.scenes['two-lookups'].code, /widget\(c, 60, 60, 1, \{ state: 'dial' \}\)/);
  const done = after.sequence!.notes!.find(n => n.id === 'widgetnote')!;
  assert.ok(done.done && !done.declined, 'the note is done');
  assert.match(done.done!.reply!, /added the state "dial" to Widget/);
});

test('a comment that makes a beat untrue rewrites it in the plan, so a run drawing the scene from it keeps the change', async () => {
  const { contentHash } = await import('../src/storyboard/content-hash.ts');
  const { beatsOf } = await import('../src/storyboard/types.ts');
  const { readRevisions } = await import('../tools/plan-review.ts');
  const scene = 'two-lookups';
  await store.updateStoryboard(BOARD, d => {
    const withNote = mergeStoryboard(d!, { notes: { add: [{ id: 'tracenote', start: 2, end: 3, text: 'Remove the arrows into the array.', at: 2 }] } });
    // Drawn for the plan as it is now, so it stays current after the plan changes for the comment.
    const s = withNote.scenes.find(x => x.id === scene)!;
    return { ...withNote, looks2d: withNote.looks2d!.map(l => l.id !== lookId ? l : { ...l, scenes: { ...l.scenes, [scene]: { ...l.scenes[scene], hash: contentHash(s) } } }) };
  });
  const fresh = await store.readStoryboard(BOARD), [t, words] = beatsOf(fresh.scenes.find(s => s.id === scene)!)[0];
  const own = fresh.looks2d!.find(l => l.id === lookId)!.scenes[scene].code, revisions = (await readRevisions(BOARD)).revisions.length;
  const prompts: string[] = [];
  const fake: ChatClient = { chat: async (req: ChatRequest) => {
    prompts.push(String(req.messages.at(-1)!.content));
    return reply(`\`\`\`js\n// Plan beat ${t.toFixed(1)}: ${words} No arrows.\n${own}\n\`\`\``);
  } };
  await job.startLook2DJob({ doc: fresh, look: lookId, scenes: [], notes: ['tracenote'], engine: 'ollama', model: 'fake', client: fake });
  await ended();
  assert.equal(job.look2DJobStatus(BOARD).last?.ok, true, job.look2DJobStatus(BOARD).last?.error ?? '');
  assert.match(prompts[0], /\/\/ Plan beat <its seconds>/, 'the revision is asked for the beats it makes untrue');
  const after = await store.readStoryboard(BOARD), now = after.scenes.find(s => s.id === scene)!;
  assert.equal(beatsOf(now)[0][1], `${words} No arrows.`, 'the beat says what the scene draws now');
  assert.equal(beatsOf(now)[0][0], t, 'at its time');
  const log = (await readRevisions(BOARD)).revisions;
  assert.ok(log.length > revisions && log.at(-1)!.scenes.includes(scene), 'saved as a revision of the plan');
  assert.equal(after.looks2d!.find(l => l.id === lookId)!.scenes[scene].hash, contentHash(now), 'the drawing is still current');
  assert.match(after.sequence!.notes!.find(n => n.id === 'tracenote')!.done!.reply!, /and its plan to match/);
});

test('a drawing sends the look\'s style once, in the system prompt every scene shares', async () => {
  const fresh = await store.readStoryboard(BOARD), look = fresh.looks2d!.find(l => l.id === lookId)!;
  const drawn = Object.keys(look.scenes), sent: ChatRequest[] = [];
  const fake: ChatClient = { chat: async (req: ChatRequest) => { sent.push(req); return reply(`\`\`\`js\n${look.scenes[drawn[0]].code}\n\`\`\``); } };
  await job.startLook2DJob({ doc: fresh, look: lookId, scenes: drawn.slice(0, 2), engine: 'ollama', model: 'fake', client: fake });
  await ended();
  assert.equal(sent.length, 2);
  const [a, b] = sent.map(r => r.messages.find(m => m.role === 'system')!.content);
  assert.equal(a, b, 'the same system prompt for every scene, for the prompt cache to read');
  assert.match(a, /THE VIDEO'S STYLE/);
  assert.ok(a.includes(look.style.slice(0, 200)), 'the style is in it');
  for (const r of sent) {
    const user = String(r.messages.at(-1)!.content);
    assert.match(user, /It is in the system prompt \(THE VIDEO'S STYLE\)/);
    assert.ok(!user.includes(look.style.slice(0, 200)), 'and not in the request again');
  }
});

test('a scene drawn on Claude leaves its look\'s style marked cached for the hour, until the style changes', async () => {
  const { warmCaches, CACHE_MS } = await import('../tools/look2d/cache.ts');
  const fresh = await store.readStoryboard(BOARD), look = fresh.looks2d!.find(l => l.id === lookId)!, [id] = Object.keys(look.scenes);
  const fake: ChatClient = { chat: async () => ({ ...reply(`\`\`\`js\n${look.scenes[id].code}\n\`\`\``), inputTokens: 130_000, cachedTokens: 120_000 }) };
  const before = Date.now();
  await job.startLook2DJob({ doc: fresh, look: lookId, scenes: [id], engine: 'claude', model: 'claude-opus-5-5', effort: 'high', client: fake });
  await ended();
  const [warm] = await warmCaches(BOARD);
  assert.ok(warm, 'the look is cached');
  assert.deepEqual({ look: warm.look, model: warm.model, effort: warm.effort, tokens: warm.tokens, current: warm.current }, { look: lookId, model: 'claude-opus-5-5', effort: 'high', tokens: 120_000, current: true });
  assert.ok(warm.until >= before + CACHE_MS && warm.until <= Date.now() + CACHE_MS, 'an hour from the start of its call');
  await store.updateStoryboard(BOARD, d => ({ ...d!, looks2d: d!.looks2d!.map(l => l.id === lookId ? { ...l, style: `${l.style}\n// changed` } : l) }));
  assert.equal((await warmCaches(BOARD))[0].current, false, 'a changed style is written again by the next call');
});
