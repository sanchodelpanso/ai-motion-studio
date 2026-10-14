// A 2D look run keeps a record of itself: paused, it lets the scene in hand finish and waits; carried on, it draws
// only what is left; and a run whose engine is out of allowance pauses instead of failing every scene.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { cp, mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { ChatClient, ChatRequest, ChatResult } from '../src/agents/ollama.ts';
import type { StoryboardDoc } from '../src/storyboard/types.ts';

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
  const onDisk = JSON.parse(await readFile(path.join(data, 'renders', 'look2d-runs', `${BOARD}.state.json`), 'utf8'));
  assert.equal(onDisk.status, 'ended');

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
