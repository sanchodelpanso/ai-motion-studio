// Drawing a chapter freestyle (src/storyboard/chapter-draft.ts), in a library look as the library defines it: with several takes, one call proposes that many
// concepts; then one call draws each take, checked in the sandbox over the whole chapter and sent back to fix when it
// does not run. Drafts are kept beside the storyboard (renders/chapter-drafts/<board>/drafts.json); the storyboard
// itself is never changed.
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { ChatClient, ChatMessage } from '../src/agents/ollama.ts';
import { OllamaClient } from '../src/agents/ollama.ts';
import type { ClaudeEffort } from '../src/agents/claude.ts';
import type { CodexEffort } from '../src/agents/codex.ts';
import type { ShotEngine } from '../src/storyboard/api.ts';
import { repairCodePrompt } from '../src/storyboard/animatic.ts';
import { DRAFT_LENGTH, MAX_DRAFT_BRIEF, MAX_DRAFT_TAKES, chapterDrawPrompt, chapterSystem, conceptsPrompt, readConcepts, readDraftCode, readOutline,
  type ChapterDraft, type ChapterDraftJob, type ChapterDraftRequest, type ChapterDraftStatus, type DraftTake } from '../src/storyboard/chapter-draft.ts';
import { extractJson } from '../src/storyboard/generate.ts';
import type { Look2D } from '../src/storyboard/types.ts';
import { LIBRARY_LOOK_ID, LOOK_VERSION_ID } from '../src/looks/library.ts';
import { checkAnimaticCode, probeTimes } from './animatic-check.ts';
import { during } from './activity.ts';
import { hold } from './busy.ts';
import { NodeClaudeClient } from './claude-cli.ts';
import { NodeCodexClient } from './codex-cli.ts';
import { NodeGeminiClient } from './gemini-cli.ts';
import { readLibraryLook, versionOf } from './look-library-store.ts';
import { RENDERS_DIR } from './scene-store.ts';
import { readRef } from './image-store.ts';
import { readStoryboard, storyboardPath } from './storyboard-store.ts';

const ENGINES: ShotEngine[] = ['claude', 'codex', 'gemini', 'ollama'];
/** Sends back a chapter that does not run, at most this many times. */
const REPAIRS = 2;
/** Look pictures sent with each take. */
const REFS = 2;
/** Drafts kept per storyboard, newest first. */
const KEPT = 20;

const jobs = new Map<string, { job: ChapterDraftJob; abort: AbortController }>();
const lasts = new Map<string, ChapterDraftStatus['last']>();
const fail = (status: number, message: string) => Object.assign(new Error(message), { status });

function clientFor(engine: ShotEngine, effort?: string): ChatClient {
  if (engine === 'claude') return new NodeClaudeClient((effort ?? 'medium') as ClaudeEffort, false);
  if (engine === 'codex') return new NodeCodexClient((effort ?? 'medium') as CodexEffort, false);
  if (engine === 'gemini') return new NodeGeminiClient(false);
  return new OllamaClient(process.env.OLLAMA_URL ?? 'http://127.0.0.1:11434');
}

function file(board: string) { storyboardPath(board); return path.join(RENDERS_DIR, 'chapter-drafts', board, 'drafts.json'); }
export async function readDrafts(board: string): Promise<ChapterDraft[]> {
  try { return JSON.parse(await readFile(file(board), 'utf8')); }
  catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return []; throw e; }
}
async function writeDrafts(board: string, all: ChapterDraft[]) {
  const target = file(board), tmp = `${target}.${process.pid}.tmp`;
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(tmp, `${JSON.stringify(all.slice(0, KEPT), null, 2)}\n`);
  await rename(tmp, target);
}
/** Changes to a storyboard's drafts, one after another: takes drawn side by side save as each finishes. */
const queues = new Map<string, Promise<unknown>>();
function inTurn<T>(board: string, work: () => Promise<T>): Promise<T> {
  const next = (queues.get(board) ?? Promise.resolve()).catch(() => undefined).then(work);
  queues.set(board, next);
  return next;
}
const addDraft = (board: string, d: ChapterDraft) => inTurn(board, async () => writeDrafts(board, [d, ...await readDrafts(board)]));
const changeDraft = (board: string, id: string, change: (d: ChapterDraft) => ChapterDraft) =>
  inTurn(board, async () => writeDrafts(board, (await readDrafts(board)).map(d => (d.id === id ? change(d) : d))));

export async function chapterDraftStatus(board: string): Promise<ChapterDraftStatus> {
  return { job: jobs.get(board)?.job ?? null, last: lasts.get(board) ?? null, drafts: await readDrafts(board) };
}
export function cancelChapterDraft(board: string) { jobs.get(board)?.abort.abort(); return { ok: true }; }
export async function deleteChapterDraft(board: string, id: string) {
  if (jobs.get(board)?.job.id === id) throw fail(409, 'That draft is still being drawn. Stop it first.');
  await inTurn(board, async () => writeDrafts(board, (await readDrafts(board)).filter(d => d.id !== id)));
  return { ok: true };
}

export async function startChapterDraft(board: string, raw: unknown, client?: ChatClient) {
  if (jobs.has(board)) throw fail(409, 'A chapter draft is already being drawn for this storyboard.');
  const r = (raw ?? {}) as Partial<ChapterDraftRequest>;
  const lookOk = !!r.look && typeof r.look === 'object' && typeof r.look.library === 'string' && LIBRARY_LOOK_ID.test(r.look.library) && typeof r.look.version === 'string' && LOOK_VERSION_ID.test(r.look.version);
  if (typeof r.chapter !== 'string' || !lookOk || typeof r.brief !== 'string' || !r.brief.trim() || r.brief.length > MAX_DRAFT_BRIEF
    || (r.lookNote !== undefined && (typeof r.lookNote !== 'string' || r.lookNote.length > MAX_DRAFT_BRIEF))
    || !Number.isFinite(r.length) || r.length! < DRAFT_LENGTH.min || r.length! > DRAFT_LENGTH.max
    || !Number.isInteger(r.takes) || r.takes! < 1 || r.takes! > MAX_DRAFT_TAKES
    || !ENGINES.includes(r.engine as ShotEngine) || typeof r.model !== 'string' || !r.model || (r.effort !== undefined && typeof r.effort !== 'string')) {
    throw fail(400, `A chapter draft is {chapter, look: {library, version}, brief (at most ${MAX_DRAFT_BRIEF} characters), lookNote?, length (${DRAFT_LENGTH.min}–${DRAFT_LENGTH.max} s), takes (1–${MAX_DRAFT_TAKES}), engine, model, effort?}.`);
  }
  const doc = await readStoryboard(board);
  if (!doc.chapters.some(c => c.id === r.chapter)) throw fail(404, 'That chapter is gone from this storyboard. Reload the page.');
  // The library look as it is defined: its showcase's style, words, pictures and parts, not a board's copy of it.
  const lib = await readLibraryLook(r.look!.library).catch(() => { throw fail(404, 'That look is gone from the library. Reload the page.'); });
  const v = versionOf(lib, r.look!.version), style = v.sketch?.style;
  if (!style?.trim()) throw fail(400, `“${lib.name}” ${v.id} is not drawn in 2D yet: draw its showcase in the look library first.`);
  const look: Look2D = { id: `${lib.id}@${v.id}`, name: lib.name, library: { look: lib.id, version: v.id }, notes: v.notes, refs: [...v.refs], ...(v.spec && { spec: v.spec }), staging: 'keep', style, scenes: {}, at: Date.now(), engine: r.engine!, model: r.model! };
  const chapter = r.chapter, brief = r.brief.trim(), lookNote = r.lookNote?.trim() || undefined, length = Math.round(r.length! * 10) / 10, count = r.takes!;

  const abort = new AbortController();
  const job: ChapterDraftJob = { id: randomUUID(), chapter, look: { library: lib.id, version: v.id }, started: Date.now(), phase: count > 1 ? 'concepts' : 'drawing', total: count, done: 0, failed: 0 };
  jobs.set(board, { job, abort });
  const chat = client ?? clientFor(r.engine as ShotEngine, r.effort);
  let cost = 0;
  const ask = async (messages: ChatMessage[]) => {
    const reply = await chat.chat({ model: r.model!, signal: abort.signal, messages });
    cost += reply.cost ?? 0;
    return reply.content;
  };
  const draft: ChapterDraft = { id: job.id, chapter, look: { library: lib.id, version: v.id, name: lib.name }, style, brief, ...(lookNote && { lookNote }), length, takes: [], at: Date.now(), engine: r.engine!, model: r.model };
  const base = { doc, look, chapter, brief, lookNote, length };

  const run = async () => {
    // Several takes: genuinely different concepts first, in one call, sent back once with why if they cannot be used.
    if (count > 1) {
      const first: ChatMessage = { role: 'user', content: conceptsPrompt({ ...base, count }) };
      let reply = await ask([first]), concepts: ReturnType<typeof readConcepts>;
      try { concepts = readConcepts(extractJson(reply), count); } catch (e) {
        reply = await ask([first, { role: 'assistant', content: reply }, { role: 'user', content: `That reply could not be used: ${(e as Error).message} Reply again with the whole JSON object, nothing else.` }]);
        concepts = readConcepts(extractJson(reply), count);
      }
      draft.takes = concepts.map(c => ({ id: randomUUID().slice(0, 8), ...c, marks: [] }));
    } else {
      draft.takes = [{ id: randomUUID().slice(0, 8), title: 'Freestyle', concept: '', marks: [] }];
    }
    job.total = draft.takes.length; job.phase = 'drawing';
    await addDraft(board, draft);

    const refs = (await Promise.all(look.refs.slice(0, REFS).map(readRef))).filter(x => x !== null).map(x => x!.bytes.toString('base64'));
    const draw = async (take: DraftTake): Promise<Partial<DraftTake>> => {
      const prompt = chapterDrawPrompt({ ...base, ...(count > 1 && { concept: take }), refs: refs.length });
      let messages: ChatMessage[] = [{ role: 'system', content: chapterSystem() }, { role: 'user', content: prompt, ...(refs.length && { images: refs }) }];
      let outline: ReturnType<typeof readOutline> = { marks: [] };
      for (let attempt = 0; ; attempt++) {
        const reply = await ask(messages), code = readDraftCode(reply), read = readOutline(reply, length);
        if (read.marks.length || read.title) outline = read;
        const errors = checkAnimaticCode(look.style, code, 'cut', length, probeTimes(length, outline.marks.map(m => m.at))).errors;
        const named = count > 1 ? {} : { ...(outline.title && { title: outline.title }), ...(outline.concept && { concept: outline.concept }) };
        if (!errors.length) return { code, marks: outline.marks, ...named };
        if (attempt >= REPAIRS) return { error: errors[0].slice(0, 400), marks: outline.marks, ...named };
        messages = [...messages, { role: 'assistant', content: reply }, { role: 'user', content: repairCodePrompt(errors) }];
      }
    };
    await Promise.all(draft.takes.map(async take => {
      const made = await draw(take).catch(e => ({ error: abort.signal.aborted ? 'Stopped.' : (e as Error).message.slice(0, 400) }));
      if (made.error) job.failed++; else job.done++;
      await changeDraft(board, draft.id, d => ({ ...d, takes: d.takes.map(t => (t.id === take.id ? { ...t, ...made } : t)) }));
    }));
    await changeDraft(board, draft.id, d => ({ ...d, ...(cost && { cost }) }));
  };

  const name = doc.chapters.find(c => c.id === chapter)?.title ?? chapter;
  hold(during(board, `Drawing chapter “${name}” freestyle`, run))
    .then(() => lasts.set(board, { ok: job.done > 0, ...(job.done === 0 && { error: 'No take could be drawn.' }), finished: Date.now(), draft: draft.id }))
    .catch(e => lasts.set(board, { ok: false, error: abort.signal.aborted ? 'Stopped.' : (e as Error).message, finished: Date.now(), draft: draft.id }))
    .finally(() => jobs.delete(board));
  return job;
}
