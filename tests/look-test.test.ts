// Testing the art direction as stills, against tests/fixtures/fake-blender.mjs: the frames picked, the lean
// reference and brief a look run reads, and a run that builds stills, has them rendered without the agent, and
// is recorded with the words it tested; a second test restyles the first one's file instead of building again.
import { after, afterEach, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chmod, mkdtemp, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import type { ChatClient, ChatRequest, ToolCall } from '../src/generator/ollama.ts';
import { BLENDER_LOOK_SYSTEM, lookTestBrief, stillId } from '../src/storyboard/prompt.ts';
import { LOOK_VARIANTS_SYSTEM, normalizeVariants, variantsPrompt } from '../src/storyboard/look-variants.ts';
import { checkStoryboard, defaultMoments, durationOf, parseDecided, sameMoments, type LookMoment, type StoryboardDoc } from '../src/storyboard/types.ts';
import { SHOT_ENV } from '../tools/blender-shot-store.ts';
import { LOOKS_DIR, LOOK_RENDERS_DIR, lookFile, lookSetup, lookStillsDir } from '../tools/look-test.ts';
import { startVariantsJob, variantsJobStatus } from '../tools/look-variants-job.ts';
import { ROOT, SCENES_DIR } from '../tools/scene-store.ts';
import { shotJobStatus, startLookBatch, startLookJob } from '../tools/shot-job.ts';
import { STORYBOARDS_DIR, readStoryboard, updateStoryboard } from '../tools/storyboard-store.ts';

const FAKE = new URL('./fixtures/fake-blender.mjs', import.meta.url).pathname;
const arrays = JSON.parse(readFileSync(new URL('../storyboards/arrays.json', import.meta.url), 'utf8')) as StoryboardDoc;
const BOARD = 'zz-look-test';
const doc: StoryboardDoc = { ...arrays, id: BOARD, look: { notes: 'Matte clay on near black; one soft key.', refs: [] }, voice: undefined, sequence: undefined, lookTests: undefined, scenes: arrays.scenes.map(({ shot: _, ...s }) => s) };
let log = '';

type Content = { type: string; text?: string };
const textOf = (r: { content: Content[] }) => r.content.filter(c => c.type === 'text').map(c => c.text ?? '').join('\n');
const clean = async () => {
  await rm(path.join(LOOKS_DIR, BOARD), { recursive: true, force: true });
  await rm(path.join(LOOK_RENDERS_DIR, BOARD), { recursive: true, force: true });
  await rm(path.join(STORYBOARDS_DIR, `${BOARD}.json`), { force: true });
};
before(async () => { await chmod(FAKE, 0o755); await clean(); });
after(clean);
beforeEach(async () => {
  log = path.join(await mkdtemp(path.join(os.tmpdir(), 'fake-blender-')), 'calls.ndjson');
  Object.assign(process.env, { BLENDER_BIN: FAKE, FAKE_BLENDER_MODE: 'ok', FAKE_BLENDER_LOG: log, BLENDER_MCP_PORT: '9' });
});
afterEach(() => { delete process.env.FAKE_BLENDER_MODE; delete process.env.BLENDER_MCP_PORT; });

test('the frames suggested are the hero shots and scenes spread across the video, at their card moments', () => {
  const moments = defaultMoments(doc);
  assert.deepEqual(moments.map(m => m.scene), ['cold-open', 'zoom-out', 'at-scale', 'grids'], 'the four hero shots, in order');
  const cold = doc.scenes[0];
  assert.equal(moments[0].t, Math.round(cold.thumb * durationOf(cold) * 10) / 10);
  const six = defaultMoments(doc, 6);
  assert.equal(six.length, 6);
  assert.equal(new Set(six.map(m => m.scene)).size, 6);
  const order = six.map(m => doc.scenes.findIndex(s => s.id === m.scene));
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  const noHeroes = { ...doc, scenes: doc.scenes.map(s => ({ ...s, hero: false })) };
  assert.equal(defaultMoments(noHeroes, 3).length, 3, 'spread across the video when nothing is a hero');
  assert.ok(sameMoments([{ scene: 'a', t: 1 }], [{ scene: 'a', t: 1.01 }]));
  assert.ok(!sameMoments([{ scene: 'a', t: 1 }], [{ scene: 'a', t: 2 }]));
});

test('a look brief is the art direction to judge and each still as its moment; a restyle keeps the sets', () => {
  const moments: LookMoment[] = [{ scene: 'count-from-0', t: 6 }, { scene: 'count-from-0', t: 11 }, { scene: 'grids', t: 3 }];
  const brief = lookTestBrief({ doc, notes: 'Matte clay on near black.', refs: ['refs/clay.png'], moments, file: '/x/look.blend', scenesDir: '/x/scenes' });
  assert.match(brief, /## Look test: 3 stills/);
  assert.match(brief, /Frames 1–3, one still each/);
  assert.match(brief, /### The art direction to test\nMatte clay on near black\./);
  assert.match(brief, /Colour language/);
  assert.match(brief, /"\/x\/scenes\/refs\/clay\.png"/);
  assert.match(brief, /### Still 1 of 3 · frame 1 · marker "01 count-from-0-1"/, 'two stills of one scene are told apart');
  assert.match(brief, /### Still 3 of 3 · frame 3 · marker "03 grids"/);
  assert.match(brief, /Shot 05 “.+” at 6\.0 s of 12 s/);
  assert.match(brief, /The narration at this moment: “/);
  assert.match(brief, /Build every still from scratch/);
  assert.equal(stillId(moments, 2), 'grids');
  const restyle = lookTestBrief({ doc, notes: 'Glass on white.', refs: [], moments, file: '/x/look.blend', scenesDir: '/x', from: { notes: 'Matte clay on near black.' } });
  assert.match(restyle, /already built: this file is an earlier look test of the same moments, made to the art direction “Matte clay on near black\.”/);
  assert.match(restyle, /Do not rebuild what can stay/);
  assert.match(BLENDER_LOOK_SYSTEM, /Nothing moves: no keyframes/);
  assert.match(BLENDER_LOOK_SYSTEM, /a line "Decided:"/);

  assert.deepEqual(parseDecided('A matte look.\n\n**Decided:**\n- floor: dark slate\n* type: Avenir Heavy\n'), { summary: 'A matte look.', decided: ['floor: dark slate', 'type: Avenir Heavy'] });
  assert.deepEqual(parseDecided('Done.\nDecided: nothing'), { summary: 'Done.', decided: [] });
});

test('a look run reads a lean reference, and sees its stills by number', async () => {
  const moments: LookMoment[] = [{ scene: 'cold-open', t: 2 }, { scene: 'grids', t: 3 }];
  const client = new Client({ name: 'look-test', version: '0.0.0' });
  await client.connect(new StdioClientTransport({
    command: process.execPath, args: ['--import', 'tsx', 'mcp/blender-server.ts'], cwd: ROOT, stderr: 'ignore',
    env: { ...process.env, [SHOT_ENV]: JSON.stringify(lookSetup(doc, 'abcd1234', moments)) } as Record<string, string>,
  }));
  try {
    const reference = textOf(await client.callTool({ name: 'blender_reference', arguments: {} }) as { content: Content[] });
    assert.match(reference, /This run is a look test for the storyboard "zz-look-test": 2 stills, one frame each/);
    assert.match(reference, /# A look test: stills, not shots/);
    assert.match(reference, /## Light and look/);
    assert.match(reference, /### Materials/);
    for (const left of ['## Motion design', '## Physics and VFX', '## Animation', 'blender_export', '# Building the whole video']) assert.ok(!reference.includes(left), `the reference leaves out ${left}`);
    assert.ok(reference.length < 12_000, `a lean reference (${reference.length} characters)`);
    const viewed = textOf(await client.callTool({ name: 'blender_view', arguments: { frames: [1, 2], width: 640 } }) as { content: Content[] });
    assert.match(viewed, /Still 1 · cold-open · /);
    assert.match(viewed, /Still 2 · grids · /);
  } finally { await client.close(); }
  const opened = (await readFile(log, 'utf8')).trim().split('\n').map(l => JSON.parse(l)).find(e => e.op === 'shot_open');
  assert.deepEqual([opened.frames, opened.shots], [2, 2], 'a frame per still, each marked');
});

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
async function until<T>(read: () => T | null | undefined, what: string, ms = 60_000): Promise<T> {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(100)) { const v = read(); if (v) return v; }
  throw new Error(`Timed out waiting for ${what}.`);
}
/** A scripted model that keeps the briefs it was given. */
function scripted(turns: { content?: string; toolCalls?: ToolCall[] }[], briefs: string[]): ChatClient {
  let n = 0;
  return {
    async chat(request: ChatRequest) {
      if (n === 0) briefs.push(request.messages.filter(m => m.role === 'user').map(m => m.content).join('\n'));
      const t = turns[Math.min(n++, turns.length - 1)];
      return { content: t.content ?? '', ...(t.toolCalls && { toolCalls: t.toolCalls }), evalCount: 0, evalSeconds: 0, loadSeconds: 0, totalSeconds: 0 };
    },
  };
}

test('a look test builds stills, renders them without the agent, and keeps the words it tested; the next restyles it', async () => {
  await updateStoryboard(BOARD, () => doc);
  const moments: LookMoment[] = [{ scene: 'cold-open', t: 2 }, { scene: 'count-from-0', t: 6 }, { scene: 'grids', t: 3 }];
  const briefs: string[] = [];
  const job = startLookJob({
    doc, id: 'firsttest', engine: 'ollama', model: 'scripted', notes: 'Matte clay on near black.', moments, render: 'eevee', frames: [],
    client: scripted([
      { toolCalls: [{ name: 'blender_script', arguments: { code: '# The shared look: world, key light, clay\nlook()' } }] },
      { content: 'Matte clay on a near-black stage.\n\nDecided:\n- floor: dark slate with a soft falloff\n- type: Avenir Next Heavy' },
    ], briefs),
  });
  assert.deepEqual([job.look, job.scene, job.name], [true, '', 'firsttest']);
  const done = await until(() => { const s = shotJobStatus(); return s.last?.id === job.id ? s.last : null; }, 'the look test');
  assert.deepEqual([done.ok, done.look], [true, true]);
  assert.match(briefs[0], /Build every still from scratch/);

  let board = await readStoryboard(BOARD);
  const first = board.lookTests![0];
  assert.deepEqual([first.id, first.ok, first.stills, first.render, first.notes], ['firsttest', true, 3, 'eevee', 'Matte clay on near black.']);
  assert.equal(first.summary, 'Matte clay on a near-black stage.');
  assert.deepEqual(first.decided, ['floor: dark slate with a soft falloff', 'type: Avenir Next Heavy']);
  assert.deepEqual((await readdir(lookStillsDir(BOARD, 'firsttest'))).sort(), ['0001.jpg', '0002.jpg', '0003.jpg']);
  // The stills were rendered after the agent, three frames from the look file, in the look preset.
  const renders = (await readFile(log, 'utf8')).trim().split('\n').map(l => JSON.parse(l)).filter(e => e.argv?.includes('-a'));
  assert.equal(renders.length, 1);
  const settings = JSON.parse(JSON.parse(/json\.loads\((".*?")\)\n/.exec(renders[0].argv[renders[0].argv.indexOf('--python-expr') + 1])![1]));
  assert.deepEqual([settings.frames, settings.engine, settings.width], [3, 'BLENDER_EEVEE', 1280]);
  assert.ok(renders[0].argv.includes(lookFile(BOARD, 'firsttest')));
  assert.deepEqual(checkStoryboard(board).errors, []);

  // A second test of the same frames restyles a copy of the first one's file; the first stays as it was.
  const before = (await stat(lookFile(BOARD, 'firsttest'))).mtimeMs;
  const again = startLookJob({
    doc: board, id: 'secondtest', engine: 'ollama', model: 'scripted', notes: 'Frosted glass on white.', moments, render: 'cycles', frames: [], from: first,
    client: scripted([{ toolCalls: [{ name: 'blender_script', arguments: { code: '# Restyle: glass materials\nglass()' } }] }, { content: 'Frosted glass.\nDecided: nothing' }], briefs),
  });
  await until(() => { const s = shotJobStatus(); return s.last?.id === again.id ? s.last : null; }, 'the restyle');
  assert.match(briefs[1], /already built: this file is an earlier look test of the same moments, made to the art direction “Matte clay on near black\.”/);
  board = await readStoryboard(BOARD);
  assert.deepEqual(board.lookTests!.map(t => [t.id, t.from, t.stills, t.render]), [['secondtest', 'firsttest', 3, 'cycles'], ['firsttest', undefined, 3, 'eevee']]);
  assert.equal(board.lookTests![0].decided, undefined);
  assert.equal((await stat(lookFile(BOARD, 'firsttest'))).mtimeMs, before, 'the earlier test is untouched');
});

test('art directions to try are written from the storyboard, its colour language and the look so far', () => {
  const withVariant = { ...doc, lookVariants: [{ id: 'oldvariant', name: 'Paper cutout', notes: 'x'.repeat(50), at: 1, engine: 'claude', model: 'm' }] };
  const prompt = variantsPrompt({ doc: withVariant, count: 3, ask: 'warmer and more tactile', pictures: 2 });
  assert.match(prompt, /## Colour language \(colour means something; keep every meaning\)\n- /);
  assert.match(prompt, /## The art direction so far\nMatte clay on near black; one soft key\./);
  assert.match(prompt, /## Looks already proposed \(do not repeat them\)\n- Paper cutout/);
  assert.match(prompt, /2 pictures are attached: the director's references/);
  assert.match(prompt, /3 art directions\. The director wants them to explore: warmer and more tactile/);
  assert.match(prompt, /- 01 .+ \(hero shot\): /);
  assert.match(LOOK_VARIANTS_SYSTEM, /Reply with JSON only/);

  const notes = 'Frosted glass cells on a white seamless cyclorama; one large softbox overhead.';
  assert.deepEqual(normalizeVariants({ variants: [{ name: '“Gallery glass”', notes }, { name: 'Bad', notes: 'too short' }] }), { variants: [{ name: 'Gallery glass', notes }], errors: [] });
  assert.deepEqual(normalizeVariants([{ name: 'Bare list', notes }]).variants.length, 1, 'a bare list is read too');
  assert.match(normalizeVariants({ nope: 1 }).errors.join(' '), /Reply with/);
});

test('written art directions are saved newest first, with the look references shown to the model', async () => {
  const ref = path.join(SCENES_DIR, 'refs', 'zz-variant-test.png');
  await writeFile(ref, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64'));
  try {
    const board = { ...doc, look: { notes: 'Matte clay.', refs: ['refs/zz-variant-test.png'] }, lookVariants: undefined };
    await updateStoryboard(BOARD, () => board);
    const seen: ChatRequest[] = [];
    const notes = (k: number) => `Look ${k}: frosted glass cells on a white seamless cyclorama, one large softbox overhead, 50 mm lens.`;
    const replies = ['Here you go: not JSON at all', JSON.stringify({ variants: [{ name: 'Gallery glass', notes: notes(1) }, { name: 'Night workshop', notes: notes(2) }, { name: 'Paper studio', notes: notes(3) }] })];
    const client: ChatClient = { async chat(request) { seen.push(structuredClone({ ...request, signal: undefined, onStatus: undefined, onToken: undefined })); return { content: replies[seen.length - 1], evalCount: 0, evalSeconds: 0, loadSeconds: 0, totalSeconds: 0, cost: 0.01 }; } };
    startVariantsJob({ doc: board, engine: 'claude', model: 'claude-sonnet-5', count: 3, ask: 'warmer', client });
    const done = await until(() => { const s = variantsJobStatus(); return s.job ? null : s.last; }, 'the art directions');
    assert.equal(done.error, undefined);
    assert.equal(done.variants?.length, 3);
    assert.equal(seen.length, 2, 'an unusable reply is sent back once');
    assert.equal(seen[0].messages[1].images?.length, 1, 'the look reference goes along as a picture');
    assert.match(seen[1].messages.at(-1)!.content, /could not be used/);
    const saved = (await readStoryboard(BOARD)).lookVariants!;
    assert.deepEqual(saved.map(v => [v.name, v.ask, v.engine]), [['Gallery glass', 'warmer', 'claude'], ['Night workshop', 'warmer', 'claude'], ['Paper studio', 'warmer', 'claude']]);
    assert.deepEqual(checkStoryboard(await readStoryboard(BOARD)).errors, []);
  } finally { await rm(ref, { force: true }); }
});

test('several art directions are tested on one set of stills: the first builds them, the others restyle it', async () => {
  const board = await readStoryboard(BOARD);
  const [a, b] = board.lookVariants!;
  const moments: LookMoment[] = [{ scene: 'cold-open', t: 2 }, { scene: 'grids', t: 3 }];
  const briefs: string[] = [];
  const input = (variant: typeof a, id: string) => ({
    doc: board, id, engine: 'ollama' as const, model: 'scripted', notes: variant.notes, variant: variant.id, moments, render: 'eevee' as const, frames: [],
    client: scripted([{ toolCalls: [{ name: 'blender_script', arguments: { code: `# ${variant.name}\nlook()` } }] }, { content: `${variant.name} as built.\nDecided: nothing` }], briefs),
  });
  const first = startLookBatch([input(a, 'batchone'), input(b, 'batchtwo')]);
  assert.deepEqual([first.variant, first.batch], [a.id, { index: 1, of: 2 }]);
  // The first ends and the second begins on its own; the first one's result is still there once the second runs.
  const second = await until(() => { const s = shotJobStatus(); return s.job && s.job.id !== first.id ? s.job : null; }, 'the second test to start');
  assert.equal(shotJobStatus().last?.id, first.id, 'how the first ended is kept while the second runs');
  assert.deepEqual([second.variant, second.batch], [b.id, { index: 2, of: 2 }]);
  await until(() => { const s = shotJobStatus(); return s.last?.id === second.id ? s.last : null; }, 'the second test');
  assert.match(briefs[0], /Build every still from scratch/);
  assert.match(briefs[1], new RegExp(`already built: this file is an earlier look test of the same moments, made to the art direction “${a.notes.slice(0, 20)}`));
  const tests = (await readStoryboard(BOARD)).lookTests!;
  assert.deepEqual(tests.slice(0, 2).map(t => [t.id, t.variant, t.from, t.stills]), [['batchtwo', b.id, 'batchone', 2], ['batchone', a.id, undefined, 2]]);
});
