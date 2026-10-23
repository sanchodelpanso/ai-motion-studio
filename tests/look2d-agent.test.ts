// A 2D run drawn by agents (Look2DRequest.agent): a session reads its scene's brief without the style, drafts until a
// draft runs and saves it through the run; a chapter is one session drawing its scenes in order, each opening from the
// one before; a session that ends without saving fails its scene; and a fix run's agent declines a comment and
// rewrites a beat with its tools. The CLI is a script calling the tools as the scene server does.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { cp, mkdir, mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { beatsOf, mergeStoryboard, type StoryboardDoc } from '../src/storyboard/types.ts';
import type { CliAgentOptions } from '../tools/cli-agent.ts';
import type { AgentReply, AgentRunner } from '../tools/look2d/agent.ts';

const BOARD = 'why-arr-3-is-instant-but-finding-42-is-n';
let data: string, job: typeof import('../tools/look2d-job.ts'), store: typeof import('../tools/storyboard-store.ts'), agent: typeof import('../tools/look2d/agent.ts');
let doc: StoryboardDoc, lookId: string, left: string[], code: string;

before(async () => {
  data = await mkdtemp(path.join(os.tmpdir(), 'look2d-agent-'));
  await mkdir(path.join(data, 'storyboards'), { recursive: true });
  await cp(path.join(import.meta.dirname, '..', 'storyboards', `${BOARD}.json`), path.join(data, 'storyboards', `${BOARD}.json`));
  process.env.CS_MOTION_DATA = data;
  job = await import('../tools/look2d-job.ts');
  store = await import('../tools/storyboard-store.ts');
  agent = await import('../tools/look2d/agent.ts');
  doc = await store.readStoryboard(BOARD);
  const look = doc.looks2d![0];
  lookId = look.id;
  left = doc.scenes.filter(s => !look.scenes[s.id]).map(s => s.id);
  code = Object.values(look.scenes)[0].code;
  assert.ok(left.length >= 2, 'the fixture has two scenes not drawn in its look');
});
after(() => rm(data, { recursive: true, force: true }));

const until = async (what: () => unknown) => { for (let k = 0; k < 3000 && !what(); k++) await new Promise(r => setTimeout(r, 10)); assert.ok(what(), 'waited too long'); };
const ended = () => until(() => !job.look2DJobStatus(BOARD).job);
type Tool = (name: string, args: Record<string, unknown>) => Promise<AgentReply>;
/** A CLI that runs `script` with the session's tools, as the scene server calls them. */
const cli = (script: (tool: Tool, o: CliAgentOptions) => Promise<void>, seen: CliAgentOptions[] = []): AgentRunner => async o => {
  seen.push(o);
  const [board, run, session] = o.server.env!.CS_MOTION_SCENE_AGENT.split('/'), calls: { name: string; ok: boolean }[] = [];
  await script(async (name, args) => { const r = await agent.agentTool(board, { run, session, tool: name, args }); calls.push({ name, ok: !r.error }); return r; }, o);
  return { text: 'Done.', reason: 'answered', calls, cost: 0.5, usage: { input: 1000, cached: 9000, output: 500 }, seconds: 1 };
};
const scenesOf = (prompt: string) => [...prompt.matchAll(/\(scene id ([^)]+)\)/g)].map(m => m[1]);

test('one agent per scene reads a brief without the style, drafts until it runs, looks, and saves through the run', async () => {
  const seen: CliAgentOptions[] = [], briefs: AgentReply[] = [];
  const runner = cli(async tool => {
    const [id] = scenesOf(seen.at(-1)!.prompt);
    briefs.push(await tool('brief', { scene: id }));
    assert.ok((await tool('save', { scene: id })).error, 'nothing to save before a draft runs');
    const broken = await tool('draft', { scene: id, code: 'function draw(c, s, d) { c.arc(0, 0, -1, 0, 1); }' });
    assert.ok(broken.error && /does not run/.test(broken.text));
    assert.ok((await tool('save', { scene: id })).error, 'a draft that does not run is not kept');
    const helper = await tool('helper', { names: ['background', 'nothingLikeIt'] });
    assert.match(helper.text, /function background/);
    assert.match(helper.text, /no nothingLikeIt/);
    const drafted = await tool('draft', { scene: id, code, times: [1, 99] });
    assert.ok(!drafted.error, drafted.text);
    assert.deepEqual(drafted.renders?.[0].times.length, 2);
    assert.ok(drafted.renders![0].source.includes('function draw'), 'the frames are of the draft on the style');
    assert.ok((await tool('brief', { scene: 'two-lookups' })).error, 'a session works on its own scenes only');
    assert.match((await tool('save', { scene: id })).text, /is saved/);
  }, seen);
  const started = await job.startLook2DJob({ doc, look: lookId, scenes: left, engine: 'claude', model: 'fake', agent: 'scene', agentRunner: runner });
  assert.deepEqual(started.plan, ['scenes'], 'no cuts are connected after');
  await ended();
  const status = job.look2DJobStatus(BOARD);
  assert.equal(status.last?.ok, true, status.last?.error ?? '');
  assert.equal(seen.length, left.length, 'a session for each scene');
  assert.ok(seen[0].system.includes('HOW YOU WORK IN THIS RUN'));
  assert.match(seen[0].prompt, /## The style's head/);
  assert.equal(seen[0].budget, agent.AGENT_SCENE_BUDGET);
  assert.ok(!briefs[0].text.includes('## The video\'s style'), 'the style is not sent: helper() gives what is called');
  assert.match(briefs[0].text, /## The style's helpers/);
  assert.ok(!/Reply with one ```js block/.test(briefs[0].text));
  assert.match(briefs[0].text, /The scenes around it, by the ids render takes: .* is /);
  // The two scenes are one after the other: the second waits for the first, and opens from it as it is saved.
  assert.ok(job.look2DJobStatus(BOARD).last!.notes?.length === left.length, 'what each agent said as it ended is kept with the run');
  assert.ok(briefs[1].renders?.some(r => /as it ends/.test(r.caption) && r.source.includes(code.slice(0, 40))), 'the second opens from the first as it was just saved');
  const look = (await store.readStoryboard(BOARD)).looks2d!.find(l => l.id === lookId)!;
  for (const id of left) assert.equal(look.scenes[id]?.code, code);
  assert.ok((look.usage?.calls ?? 0) >= left.length, 'what the sessions spent is the look\'s');
});

test('a chapter is one session drawing its scenes in order, each opening from the one before; one left unsaved fails', async () => {
  const [first, second] = left;
  await store.updateStoryboard(BOARD, d => ({ ...d!, scenes: d!.scenes.map(s => s.id === second ? { ...s, chapter: d!.scenes.find(x => x.id === first)!.chapter } : s) }));
  const fresh = await store.readStoryboard(BOARD), seen: CliAgentOptions[] = [], briefs: AgentReply[] = [];
  const runner = cli(async tool => {
    const ids = scenesOf(seen.at(-1)!.prompt);
    assert.deepEqual(ids, [first, second]);
    briefs.push(await tool('brief', { scene: first }));
    await tool('draft', { scene: first, code: `${code}\n// again` });
    await tool('save', { scene: first });
    briefs.push(await tool('brief', { scene: second }));
  }, seen);
  await job.startLook2DJob({ doc: fresh, look: lookId, scenes: [first, second], engine: 'codex', model: 'fake', agent: 'chapter', agentRunner: runner });
  await ended();
  assert.equal(seen.length, 1);
  assert.match(seen[0].prompt, /One after another, in this order/);
  assert.ok(briefs[1].renders?.some(r => /as it ends/.test(r.caption)), 'the next scene opens from the one before as it is drawn now');
  const status = job.look2DJobStatus(BOARD), look = (await store.readStoryboard(BOARD)).looks2d!.find(l => l.id === lookId)!;
  assert.match(look.scenes[first].code, /\/\/ again/);
  assert.deepEqual(status.last?.failed.map(f => f.scene), [second]);
  assert.match(status.last!.failed[0].error, /without saving it/);
});

test('a fix run\'s agent declines a comment and rewrites a beat with its tools, and the run keeps the books', async () => {
  const scene = left[0], s = doc.scenes.find(x => x.id === scene)!;
  await store.updateStoryboard(BOARD, d => mergeStoryboard(d!, { notes: { add: [
    { id: 'agentfix', start: s.start + 0.2, end: s.start + 1, text: 'Make the jump arrow thicker.', at: s.start + 0.2 },
    { id: 'agentlook', start: s.start + 0.2, end: s.start + 1, text: 'Draw every array cell as a wooden crate.', at: s.start + 0.2 },
  ] } }));
  const fresh = await store.readStoryboard(BOARD), notes = fresh.sequence!.notes!, [t, words] = beatsOf(fresh.scenes.find(x => x.id === scene)!)[0];
  const n = (id: string) => notes.find(x => x.id === id)!.n;
  let brief = '';
  const runner = cli(async tool => {
    brief = (await tool('brief', { scene })).text;
    assert.match((await tool('edit', { scene, edits: [{ find: 'no such text in it', replace: 'x' }] })).text, /not in the code/);
    const edited = await tool('edit', { scene, edits: [{ find: code.slice(0, 30), replace: `// thicker arrow\n${code.slice(0, 30)}` }], times: [1] });
    assert.ok(!edited.error, edited.text);
    assert.ok(edited.renders![0].source.includes('// thicker arrow'), 'a fix edits the drawing as it is, sending only what changes');
    assert.ok(!(await tool('edit_beat', { scene, at: t, words: `${words} The arrow is thick.` })).error);
    assert.ok((await tool('edit_beat', { scene, at: t + 0.5, words: 'no beat here' })).error);
    assert.ok(!(await tool('decline_note', { n: n('agentlook'), why: 'This changes how the look draws the array: apply it to the look.' })).error);
    assert.ok((await tool('decline_note', { n: 999, why: 'not mine' })).error);
    await tool('save', { scene });
  });
  await job.startLook2DJob({ doc: fresh, look: lookId, scenes: [], notes: ['agentfix', 'agentlook'], engine: 'claude', model: 'fake', agent: 'scene', agentRunner: runner });
  await ended();
  assert.equal(job.look2DJobStatus(BOARD).last?.ok, true, job.look2DJobStatus(BOARD).last?.error ?? '');
  assert.match(brief, /decline_note/);
  assert.match(brief, /Make the jump arrow thicker/);
  assert.ok(!/\/\/ Declined note <n>/.test(brief), 'no lines in the code to write for it');
  const after = await store.readStoryboard(BOARD), done = after.sequence!.notes!;
  assert.ok(done.find(x => x.id === 'agentfix')!.done, 'the comment it made is addressed');
  assert.match(done.find(x => x.id === 'agentlook')!.declined!.reason, /apply it to the look/);
  assert.equal(beatsOf(after.scenes.find(x => x.id === scene)!)[0][1], `${words} The arrow is thick.`);
  assert.match(after.looks2d!.find(l => l.id === lookId)!.scenes[scene].code, /\/\/ thicker arrow/, 'the edited draft is what is saved');
});

test('a session cut off by its budget still counts what it spent, and fails the scenes it left', async () => {
  const fresh = await store.readStoryboard(BOARD), spentBefore = fresh.looks2d!.find(l => l.id === lookId)!.cost ?? 0;
  const capped: AgentRunner = async () => { throw Object.assign(new Error('Claude CLI: budget limit exceeded (error_max_budget_usd)'), { cost: 1.25, usage: { input: 10, cached: 90, output: 5 } }); };
  await job.startLook2DJob({ doc: fresh, look: lookId, scenes: [left[0]], engine: 'claude', model: 'fake', agent: 'scene', agentRunner: capped });
  await ended();
  const status = job.look2DJobStatus(BOARD), look = (await store.readStoryboard(BOARD)).looks2d!.find(l => l.id === lookId)!;
  assert.deepEqual(status.last?.failed.map(f => f.scene), [left[0]]);
  assert.match(status.last!.failed[0].error, /budget/);
  assert.ok(Math.abs((look.cost ?? 0) - spentBefore - 1.25) < 1e-9, 'its spend is the look\'s');
});
