// Building a storyboard shot against the real MCP server, driven by a scripted model instead of a real one.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readFile, readdir, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AgentProgress } from '../src/generator/agent-events.ts';
import type { SceneDoc } from '../src/engine/index.ts';
import type { ChatClient, ChatRequest, ToolCall } from '../src/generator/ollama.ts';
import { SHOT_SYSTEM } from '../src/storyboard/prompt.ts';
import type { StoryboardDoc } from '../src/storyboard/types.ts';
import { applyChanges, parsePath } from '../tools/scene-patch.ts';
import { runClaudeAgent, runCodexAgent } from '../tools/cli-agent.ts';
import { SCENE_MCP, runShotBuild } from '../tools/shot-agent.ts';
import { refusedWrites, stepsOf } from '../tools/shot-job.ts';
import { HISTORY_DIR, SCENES_DIR } from '../tools/scene-store.ts';

const arrays = JSON.parse(readFileSync(new URL('../storyboards/arrays.json', import.meta.url), 'utf8')) as StoryboardDoc;
// The arrays plan under a name of its own and without its shots, so the test never touches a real one.
const doc: StoryboardDoc = { ...arrays, id: 'zz-shot-test', look: { notes: '', refs: [] }, scenes: arrays.scenes.map(({ shot: _, ...s }) => s) };
const NAME = 'zz-shot-test-05-count-from-0';
const OTHER = 'zz-shot-test-other';
const scene = {
  version: 1, title: 'Count from zero', duration: 12,
  objects: [{ id: 'a', type: 'block', text: '12', position: [-1, 0, 0] }, { id: 'b', type: 'block', text: '5', position: [1, 0, 0] }],
  timeline: [{ do: 'appear', target: ['a', 'b'], stagger: 0.2 }, { do: 'highlight', target: 'a' }],
};
// A 1 × 1 PNG: the pictures only have to arrive, not be looked at.
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');

const clean = async () => {
  for (const n of [NAME, OTHER]) await rm(path.join(SCENES_DIR, `${n}.json`), { force: true });
  for (const f of await readdir(HISTORY_DIR).catch(() => [])) if (f.startsWith('zz-shot-test')) await rm(path.join(HISTORY_DIR, f));
};
before(clean);
after(clean);

function scripted(turns: { content?: string; toolCalls?: ToolCall[] }[]) {
  const seen: ChatRequest[] = [];
  const client: ChatClient = {
    async chat(req) {
      seen.push(req);
      const turn = turns[Math.min(seen.length - 1, turns.length - 1)];
      return { content: turn.content ?? '', ...(turn.toolCalls && { toolCalls: turn.toolCalls }), evalCount: 0, evalSeconds: 0, loadSeconds: 0, totalSeconds: 0 };
    },
  };
  return { client, seen };
}
const toolText = (req: ChatRequest, name: string) => req.messages.filter(m => m.role === 'tool' && m.tool_name === name).map(m => m.content).join('\n');

test('a shot run sees the brief and its pictures, may only write its own scene, and reports what was missing', async () => {
  const { client, seen } = scripted([
    { toolCalls: [{ name: 'scene_references', arguments: {} }] },
    { toolCalls: [{ name: 'write_scene', arguments: { name: OTHER, scene, preview: false } }] },
    { toolCalls: [{ name: 'write_scene', arguments: { name: NAME, scene, preview: false } }] },
    { content: 'Two volumes count out from the start.\n\nMissing:\n- depth of field: the far cells would soften' },
  ]);
  const index = doc.scenes.findIndex(s => s.id === 'count-from-0');
  const result = await runShotBuild({
    doc, index, engine: 'ollama', model: 'fake', client, direction: 'Keep it playful.', fresh: false, vision: true,
    blocking: [{ at: 0.1, image: PIXEL }, { at: 0.9, image: PIXEL }],
  });

  // The brief is the storyboard scene, with the scene file it must write and the director's words.
  assert.equal(seen[0].messages[0].content, SHOT_SYSTEM);
  const brief = seen[0].messages[1].content;
  assert.match(brief, new RegExp(`Scene to write: "${NAME}"\\. Duration: 12 seconds\\.`));
  assert.match(brief, /“index = steps from the start”/);
  assert.match(brief, /Keep it playful\./);
  assert.match(brief, /2 blocking frames from the 2D animatic, at 1\.2 s, 10\.8 s/);
  assert.ok(seen[0].tools!.some(t => t.function.name === 'scene_references'), 'the run has its pictures tool');

  // The pictures come back captioned, and a model that sees gets the images themselves.
  assert.match(toolText(seen[1], 'scene_references'), /Blocking frame 1 of 2, at 1\.2 s of 12 s/);
  assert.equal(seen[1].messages.at(-1)!.images?.length, 2);

  // Any other scene is refused; its own is written.
  assert.match(toolText(seen[2], 'write_scene'), new RegExp(`may only write the scene "${NAME}"`));
  assert.deepEqual(result.calls.map(c => c.ok), [true, false, true]);
  await assert.rejects(readFile(path.join(SCENES_DIR, `${OTHER}.json`)));
  assert.equal(JSON.parse(await readFile(path.join(SCENES_DIR, `${NAME}.json`), 'utf8')).title, 'Count from zero');

  assert.equal(result.name, NAME);
  assert.equal(result.written, true);
  assert.equal(result.summary, 'Two volumes count out from the start.');
  assert.deepEqual(result.gaps, ['depth of field: the far cells would soften']);
});

test('a refused write is fixed with a patch instead of the whole scene again', async () => {
  const lit = { ...scene, objects: [...scene.objects, { id: 'spot', type: 'light', kind: 'spot', position: [0, 4, 3], intensity: 900 }] };
  const { client, seen } = scripted([
    { toolCalls: [{ name: 'write_scene', arguments: { name: NAME, scene: lit, preview: false } }] },
    // The path is pasted from the error as printed, note and all.
    { toolCalls: [{ name: 'patch_scene', arguments: { name: NAME, changes: [{ path: 'objects[2] (spot).intensity', value: 300 }, { path: 'objects[a].color', value: '#52D4E4' }], preview: false } }] },
    { content: 'Fixed the light.\n\nMissing: none' },
  ]);
  const index = doc.scenes.findIndex(s => s.id === 'count-from-0');
  const result = await runShotBuild({ doc, index, engine: 'ollama', model: 'fake', client, direction: '', fresh: false, blocking: [] });
  assert.match(toolText(seen[1], 'write_scene'), /objects\[2\] \(spot\)\.intensity[^\n]*\n[\s\S]*Fix it with patch_scene/);
  assert.deepEqual(result.calls.map(c => `${c.name}:${c.ok}`), ['write_scene:false', 'patch_scene:true']);
  const saved = JSON.parse(await readFile(path.join(SCENES_DIR, `${NAME}.json`), 'utf8'));
  assert.equal(saved.objects[2].intensity, 300);
  assert.equal(saved.objects[0].color, '#52D4E4');
  assert.equal(result.written, true);
});

test('patch paths address properties, indexes, ids and the end of a list', () => {
  const base = { version: 1, title: 't', objects: [{ id: 'a', type: 'block' }, { id: 'b', type: 'block' }], timeline: [] } as unknown as SceneDoc;
  const out = applyChanges(base, [
    { path: 'stage.exposure', value: 1.2 },
    { path: 'objects[b].position', value: [1, 0, 0] },
    { path: 'objects[+]', value: { id: 'c', type: 'block' } },
    { path: 'objects[0]', remove: true },
    { path: 'timeline[+]', value: { do: 'appear', target: 'c' } },
  ]) as unknown as { stage: { exposure: number }; objects: { id: string; position?: number[] }[]; timeline: unknown[] };
  assert.equal(out.stage.exposure, 1.2);
  assert.deepEqual(out.objects.map(o => o.id), ['b', 'c']);
  assert.deepEqual(out.objects[0].position, [1, 0, 0]);
  assert.equal(out.timeline.length, 1);
  assert.equal((base as unknown as { objects: unknown[] }).objects.length, 2, 'the base is untouched');
  assert.throws(() => applyChanges(base, [{ path: 'objects[zzz].color', value: 'red' }]), /changes\[0\] \(objects\[zzz\]\.color\): objects has no item with id "zzz" \(ids: a, b\)/);
  assert.throws(() => applyChanges(base, [{ path: 'objects[7]', value: {} }]), /has 2 items/);
  assert.throws(() => applyChanges(base, [{ path: 'title' }]), /give a value/);
  assert.deepEqual(parsePath('objects[25] (spot).intensity'), ['objects', 25, 'intensity']);
});

test('Claude streams what it is thinking and writing between tool calls', async () => {
  const log = path.join(os.tmpdir(), `fake-claude-agent-${process.pid}.json`);
  const bin = process.env.CLAUDE_BIN;
  Object.assign(process.env, { CLAUDE_BIN: fileURLToPath(new URL('./fixtures/fake-claude-agent.mjs', import.meta.url)), FAKE_CLAUDE_LOG: log });
  try {
    const progress: AgentProgress[] = [], events: string[] = [];
    const result = await runClaudeAgent({ server: SCENE_MCP, system: 's', prompt: 'p', model: 'sonnet', effort: 'low', onEvent: e => events.push(e.type), onProgress: p => progress.push(p) });
    assert.ok(JSON.parse(await readFile(log, 'utf8')).includes('--include-partial-messages'));
    assert.deepEqual(progress[0], { phase: 'thinking', chars: 0 });
    const writing = progress.filter(p => p.phase === 'writing');
    assert.equal(writing[0].tool, 'write_scene', 'the tool is named without its server prefix');
    assert.ok(writing.length >= 2 && writing.at(-1)!.chars >= 2000, 'a long tool call reports as it grows');
    assert.deepEqual(events, ['tool', 'result', 'text', 'done']);
    assert.match(result.text, /Built it/);
  } finally {
    if (bin === undefined) delete process.env.CLAUDE_BIN; else process.env.CLAUDE_BIN = bin;
    delete process.env.FAKE_CLAUDE_LOG;
    await rm(log, { force: true });
  }
});

test('a run that never touches the scene says so', async () => {
  const { client } = scripted([{ toolCalls: [{ name: 'list_scenes', arguments: {} }] }, { content: 'Nothing to do.\n\nMissing: none' }]);
  const result = await runShotBuild({ doc, index: 0, engine: 'ollama', model: 'fake', client, direction: '', fresh: false, blocking: [] });
  assert.equal(result.written, false);
  assert.deepEqual(result.gaps, []);
});

test('a model that calls no tools at all is a broken run, not a finished shot', async () => {
  const { client } = scripted([{ content: 'I would build a shelf.' }]);
  await assert.rejects(runShotBuild({ doc, index: 0, engine: 'ollama', model: 'fake', client, direction: '', fresh: false, blocking: [] }), /made no tool calls/);
});

test('a run is recorded as one line per tool call, marking refusals and the call it stopped in', () => {
  const steps = stepsOf([
    { type: 'tool', name: 'read_scene', arguments: { name: 'x', ids: ['a', 'b'] } },
    { type: 'result', name: 'read_scene', ok: true, summary: '', detail: '', images: 0 },
    { type: 'tool', name: 'write_scene', arguments: { name: 'x', scene: {} } },
    { type: 'result', name: 'write_scene', ok: false, summary: 'Not valid, nothing was written.', detail: '1 error(s):\n- objects[3].intensity: must be ≤ 400', images: 0 },
    { type: 'text', text: 'fixing' },
    { type: 'tool', name: 'patch_scene', arguments: { name: 'x', changes: [{}, {}] } },
  ]);
  assert.deepEqual(steps, ['read_scene · 2 objects', 'write_scene · the whole scene · refused: objects[3].intensity: must be ≤ 400', 'patch_scene · 2 changes · unfinished']);
  assert.equal(stepsOf(Array.from({ length: 50 }, () => ({ type: 'tool' as const, name: 'render_scene', arguments: {} })), 40)[0], '… 10 earlier steps');
});

test('Codex runs with the scene tools approved up front and its own sandbox still read-only', async () => {
  const log = path.join(os.tmpdir(), `fake-codex-agent-${process.pid}.jsonl`);
  const saved = { bin: process.env.CODEX_BIN, log: process.env.FAKE_CODEX_LOG };
  Object.assign(process.env, { CODEX_BIN: fileURLToPath(new URL('./fixtures/fake-codex.mjs', import.meta.url)), FAKE_CODEX_LOG: log });
  try {
    await runCodexAgent({ server: { ...SCENE_MCP, env: { CS_MOTION_ONLY_SCENE: 'x' } }, system: 's', prompt: 'p', model: 'gpt-6-astra', effort: 'low' });
    const { argv } = JSON.parse((await readFile(log, 'utf8')).trim().split('\n').at(-1)!) as { argv: string[] };
    const settings = argv.filter((_, i) => argv[i - 1] === '-c');
    assert.ok(settings.includes('mcp_servers.cs-motion.default_tools_approval_mode="approve"'), 'write_scene and patch_scene are not refused');
    assert.ok(settings.includes('mcp_servers.cs-motion.env.CS_MOTION_ONLY_SCENE="x"'));
    assert.ok(settings.includes('approval_policy="never"'));
    assert.equal(argv[argv.indexOf('--sandbox') + 1], 'read-only');
  } finally {
    for (const [k, v] of [['CODEX_BIN', saved.bin], ['FAKE_CODEX_LOG', saved.log]] as const) if (v === undefined) delete process.env[k]; else process.env[k] = v;
    await rm(log, { force: true });
  }
});

test('a run whose every save was refused stopped short, even though it answered', () => {
  const result = (name: string, ok: boolean) => ({ type: 'result' as const, name, ok, summary: '', detail: '', images: 0 });
  assert.equal(refusedWrites([result('read_scene', true), result('patch_scene', false), result('patch_scene', false)]), true);
  assert.equal(refusedWrites([result('write_scene', false), result('patch_scene', true)]), false);
  assert.equal(refusedWrites([result('read_scene', true)]), false, 'a run that chose to change nothing did not fail');
});
