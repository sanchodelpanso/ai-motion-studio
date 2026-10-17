// A chapter drawn freestyle: the agent is given the brief and the look, never the plan's narration or visuals; it
// writes one draw over the whole chapter, checked as it runs and sent back when it does not; several takes start
// from different concepts. The storyboard is not changed.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { cp, mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { ChatClient, ChatRequest } from '../src/agents/ollama.ts';
import { chapterBrief, chapterDrawPrompt, chapterSystem, chapterTakes, readDraftCode, readOutline, type ChapterDraft } from '../src/storyboard/chapter-draft.ts';
import { chapterEnd, chapterStart, durationOf, narrationLine, sceneLookOf, type Look2D, type StoryboardDoc } from '../src/storyboard/types.ts';

const BOARD = 'every-ai-model-explained', LIB = { library: 'marker-wireframe', version: 'v1' };
let data: string, job: typeof import('../tools/chapter-draft-job.ts'), store: typeof import('../tools/storyboard-store.ts');
let doc: StoryboardDoc, look: Look2D, chapter: string;

before(async () => {
  data = await mkdtemp(path.join(os.tmpdir(), 'chapter-draft-'));
  await mkdir(path.join(data, 'storyboards'), { recursive: true });
  await cp(path.join(import.meta.dirname, '..', 'storyboards', `${BOARD}.json`), path.join(data, 'storyboards', `${BOARD}.json`));
  await mkdir(path.join(data, 'library', 'looks'), { recursive: true });
  await cp(path.join(import.meta.dirname, '..', 'library', 'looks', 'marker-wireframe.json'), path.join(data, 'library', 'looks', 'marker-wireframe.json'));
  process.env.CS_MOTION_DATA = data;
  job = await import('../tools/chapter-draft-job.ts');
  store = await import('../tools/storyboard-store.ts');
  doc = await store.readStoryboard(BOARD);
  look = doc.looks2d!.find(l => l.id === doc.look2d)!;
  chapter = doc.scenes[0].chapter;
});
after(() => rm(data, { recursive: true, force: true }));

const ended = async () => { for (let k = 0; k < 500 && (await job.chapterDraftStatus(BOARD)).job; k++) await new Promise(r => setTimeout(r, 10)); };
const replyOf = (content: string) => ({ content, evalCount: 1, evalSeconds: 0, loadSeconds: 0, totalSeconds: 0, cost: 0.01 });
const outline = '```json\n{"title": "One ancestor", "concept": "Rivals share one paper.", "scenes": [{"at": 0, "title": "Hook", "idea": "A family tree"}, {"at": 9, "title": "Branches"}, {"at": 99, "title": "Out of range"}]}\n```';
const good = '```js\nfunction tree(c, x, y, sc = 1, o = {}) { c.fillStyle = P.ink; c.fillRect(x - 20 * sc, y - 20 * sc, 40 * sc, 40 * sc); }\nfunction draw(c, s, d) { tree(c, 800, 450, 1 + s / d); }\n```';

test('the draw prompt carries the brief and the look, never the plan\'s narration or visuals', () => {
  const brief = 'Why every model shares one ancestor.';
  const prompt = chapterDrawPrompt({ doc, look, chapter, brief, length: 30 });
  assert.match(prompt, /## What the chapter must make the viewer understand\nWhy every model shares one ancestor\./);
  assert.match(prompt, /d = 30 s\./);
  for (const s of doc.scenes.filter(x => x.chapter === chapter)) {
    const spoken = narrationLine(s.narration);
    if (spoken.length > 30) assert.ok(!prompt.includes(spoken.slice(0, 30)), 'no narration');
    for (const v of s.visuals) if (v.length > 30) assert.ok(!prompt.includes(v), 'no visuals');
  }
  const system = chapterSystem();
  assert.match(system, /There is no storyboard, no narration/);
  assert.match(system, /THE KIT/);
  assert.ok(!/Preserve the narration/.test(system), 'none of the storyboard-keeping rules');
  assert.ok(!chapterBrief(doc, chapter).includes(narrationLine(doc.scenes[0].narration).slice(0, 30)));
  assert.deepEqual(readOutline(outline, 30).marks.map(m => m.title), ['Hook', 'Branches']);
  assert.match(readDraftCode(`${outline}\n${good}`), /^function tree/);
});

test('one take is drawn, sent back once when it does not run, and the storyboard is unchanged', async () => {
  const before = await readFile(path.join(data, 'storyboards', `${BOARD}.json`), 'utf8');
  let calls = 0;
  const client: ChatClient = { chat: async (r: ChatRequest) => {
    calls++;
    assert.equal(r.messages[0].role, 'system');
    return replyOf(calls === 1 ? `${outline}\n\`\`\`js\nfunction draw(c, s, d) { nope(); }\n\`\`\`` : `${outline}\n${good}`);
  } };
  const started = await job.startChapterDraft(BOARD, { chapter, look: LIB, brief: 'Why every model shares one ancestor.', length: 30, takes: 1, engine: 'claude', model: 'fake' }, client);
  await ended();
  const d = (await job.chapterDraftStatus(BOARD)).drafts.find(x => x.id === started.id)!;
  assert.equal(calls, 2, 'the broken code was sent back once');
  assert.equal(d.takes.length, 1);
  assert.ok(d.takes[0].code && !d.takes[0].error, d.takes[0].error ?? '');
  assert.equal(d.takes[0].title, 'One ancestor');
  const lib = JSON.parse(await readFile(path.join(data, 'library', 'looks', 'marker-wireframe.json'), 'utf8')) as { versions: { id: string; sketch?: { style: string } }[] };
  assert.equal(d.style, lib.versions.find(v => v.id === 'v1')!.sketch!.style, 'drawn on the library look\'s own style, not the board\'s copy');
  assert.deepEqual(d.look, { ...LIB, name: 'Marker Wireframe' });
  assert.deepEqual(d.takes[0].marks.map(m => m.at), [0, 9]);
  assert.equal(await readFile(path.join(data, 'storyboards', `${BOARD}.json`), 'utf8'), before);
});

test('several takes start from different concepts, each drawn on its own', async () => {
  const prompts: string[] = [];
  const client: ChatClient = { chat: async (r: ChatRequest) => {
    const last = r.messages.at(-1)!.content;
    prompts.push(last);
    if (/Reply with JSON only/.test(last)) return replyOf(JSON.stringify({ concepts: [{ title: 'Family tree', concept: 'A tree.' }, { title: 'Recipe', concept: 'A recipe card.' }] }));
    return replyOf(good);
  } };
  const started = await job.startChapterDraft(BOARD, { chapter, look: LIB, brief: 'Why every model shares one ancestor.', length: 20, takes: 2, engine: 'claude', model: 'fake' }, client);
  await ended();
  const d = (await job.chapterDraftStatus(BOARD)).drafts.find(x => x.id === started.id)!;
  assert.deepEqual(d.takes.map(t => t.title), ['Family tree', 'Recipe']);
  assert.ok(d.takes.every(t => t.code));
  assert.ok(prompts.some(p => /## The concept to animate: Recipe/.test(p)));
  await job.deleteChapterDraft(BOARD, d.id);
  assert.ok(!(await job.chapterDraftStatus(BOARD)).drafts.some(x => x.id === d.id));
  await assert.rejects(job.startChapterDraft(BOARD, { chapter, look: { library: 'no-such-look', version: 'v1' }, brief: 'x', length: 20, takes: 1, engine: 'claude', model: 'fake' }, client), /gone from the library/);
  await assert.rejects(job.startChapterDraft(BOARD, { chapter, look: LIB, brief: '', length: 20, takes: 1, engine: 'claude', model: 'fake' }, client), /brief/);
});

test('a drawn take plays in its chapter\'s scenes not drawn yet (Auto), over all of them (Draft), or in none (Scenes)', () => {
  // The chapter with its first scene drawn in the video's look and the rest not drawn yet.
  const scenes = doc.scenes.filter(s => s.chapter === chapter), ids = scenes.map(s => s.id), drawn = ids.slice(0, 1);
  assert.ok(ids.length > 1);
  const only = { [ids[0]]: look.scenes[ids[0]] ?? { code: 'function draw(c, s, d) {}', hash: 'x', at: 1 } };
  const board: StoryboardDoc = { ...doc, sceneLooks: {}, looks2d: doc.looks2d!.map(l => l.id === look.id ? { ...l, scenes: only } : l) };
  const take = (id: string, code?: string) => ({ id, title: id, concept: '', marks: [], ...(code && { code }) });
  const draft = (id: string, at: number, takes: ReturnType<typeof take>[]): ChapterDraft =>
    ({ id, chapter, look: { ...LIB, name: 'Marker Wireframe' }, style: look.style, brief: 'b', length: 40, takes, at, engine: 'claude', model: 'fake' });
  // The newest draft first, as they are kept; a take that was not drawn is never played.
  const drafts = [draft('new', 2, [take('blank'), take('newest', 'function draw(c, s, d) { c.push([s, d]); }')]), draft('old', 1, [take('older', 'function draw(c, s, d) {}')])];

  const auto = chapterTakes(board, drafts, {}), t = auto.byChapter[chapter];
  assert.equal(t.mode, 'auto');
  assert.equal(t.take.id, 'newest');
  assert.deepEqual(t.playing, ids.filter(id => !drawn.includes(id)));
  assert.deepEqual(Object.keys(auto.byScene).sort(), [...t.playing].sort());
  for (const id of t.playing) assert.equal(sceneLookOf(auto.doc, id)?.id, t.look.id, 'it plays in the take\'s look');
  for (const id of drawn) assert.equal(sceneLookOf(auto.doc, id)?.id, sceneLookOf(board, id)?.id, 'a drawn scene plays its drawing');
  assert.ok(!board.looks2d!.some(l => l.id === t.look.id) && board.sceneLooks?.[t.playing[0]] !== t.look.id, 'the storyboard itself is not changed');

  const all = chapterTakes(board, drafts, { [chapter]: { mode: 'draft', draft: 'old', take: 'older' } });
  assert.deepEqual(all.byChapter[chapter].playing, ids);
  assert.equal(all.byChapter[chapter].take.id, 'older');
  // Within the chapter the take draws its own transitions: every scene after the first cuts.
  assert.deepEqual(all.doc.scenes.filter(s => s.chapter === chapter).slice(1).map(s => s.camera.transition), ids.slice(1).map(() => 'cut'));
  const off = chapterTakes(board, drafts, { [chapter]: { mode: 'scenes' } });
  assert.deepEqual(off.byChapter[chapter].playing, []);
  assert.equal(off.doc, board);
  assert.equal(chapterTakes(board, [draft('none', 1, [take('blank')])], {}).byChapter[chapter], undefined, 'no take drawn: nothing to play');

  // Each scene plays its stretch of the take, stretched to the chapter's length on the storyboard.
  const from = chapterStart(board, chapter), rate = 40 / (chapterEnd(board, chapter) - from);
  for (const s of scenes) {
    const draw = new Function(`${t.look.scenes[s.id].code}\nreturn draw;`)() as (c: unknown, s: number, d: number) => void;
    const calls: number[][] = [];
    draw(calls, 0, durationOf(s));
    draw(calls, durationOf(s), durationOf(s));
    assert.ok(Math.abs(calls[0][0] - (s.start - from) * rate) < 1e-6 && calls[0][1] === 40);
    assert.ok(Math.abs(calls[1][0] - Math.min(40, (s.end - from) * rate)) < 1e-6);
  }
});
