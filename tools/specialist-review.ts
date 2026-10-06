// The specialists who review a plan once it is written (src/storyboard/specialists.ts): the opening and the
// connections between scenes. Both start on their own after a new plan is saved, and either can be run again
// from the Plan tab, on Claude or Codex. Each reads the plan as it is, with its craft read fresh, and proposes
// scene edits; nothing on the board changes until the creator keeps one, as one revision of the plan (author
// "review"). Reviews are kept newest first in renders/review/<board>/specialists.json: a review run again is
// added beside the last, never in its place.
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { CODEX_DEFAULT_MODEL } from '../src/agents/codex.ts';
import type { ChatMessage } from '../src/agents/ollama.ts';
import type { ShotEngine } from '../src/storyboard/api.ts';
import { sceneChanges } from '../src/storyboard/edit.ts';
import { extractJson } from '../src/storyboard/generate.ts';
import { SPECIALISTS, SPECIALIST_LABEL, applyProposal, baseHolds, readSpecialistReply, specialistPrompt, type SpecialistKind, type SpecialistReview, type SpecialistRun, type SpecialistStatus } from '../src/storyboard/specialists.ts';
import { BOARD_NAME, MAX_NOTE_CHARS, type GuidanceStamp, type StoryboardDoc } from '../src/storyboard/types.ts';
import { during } from './activity.ts';
import { hold } from './busy.ts';
import { earlierVideos, loadSpecialistGuidance } from './learning.ts';
import { explainFailure } from './limits.ts';
import { sketchStale } from './mock-job.ts';
import { append, clientFor, readRevisions, serially, startRevisions } from './plan-review.ts';
import { RENDERS_DIR } from './scene-store.ts';
import { readStoryboard, updateStoryboard } from './storyboard-store.ts';

const fail = (status: number, message: string) => Object.assign(new Error(message), { status });

function reviewsPath(board: string) {
  if (!BOARD_NAME.test(board)) throw fail(400, `Invalid storyboard name "${board}".`);
  return path.join(RENDERS_DIR, 'review', board, 'specialists.json');
}

export async function readSpecialistReviews(board: string): Promise<SpecialistReview[]> {
  try { return (JSON.parse(await readFile(reviewsPath(board), 'utf8')) as { reviews: SpecialistReview[] }).reviews; }
  catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return []; throw e; }
}

const files = new Map<string, Promise<unknown>>();
/** Change a board's reviews, one write at a time per board. */
function changeReviews(board: string, change: (reviews: SpecialistReview[]) => SpecialistReview[]) {
  const run = (files.get(board) ?? Promise.resolve()).catch(() => undefined).then(async () => {
    const file = reviewsPath(board), tmp = `${file}.${process.pid}.tmp`;
    const next = change(await readSpecialistReviews(board));
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(tmp, `${JSON.stringify({ board, reviews: next }, null, 2)}\n`);
    await rename(tmp, file);
    return next;
  });
  files.set(board, run);
  return run;
}

const running = new Map<string, Set<SpecialistKind>>();
const failed = new Map<string, SpecialistStatus['failed']>();

export async function specialistStatus(board: string): Promise<SpecialistStatus> {
  return { reviews: await readSpecialistReviews(board), running: [...running.get(board) ?? []], failed: failed.get(board) ?? {} };
}

/** The engine a review runs on: the one asked for, else the one that planned the board; Claude in place of Ollama. */
function engineFor(doc: StoryboardDoc, run: SpecialistRun): { engine: ShotEngine; model: string; effort: string } {
  const planned = doc.guidance?.engine === 'claude' || doc.guidance?.engine === 'codex' ? doc.guidance.engine : 'claude';
  const engine = run.engine ?? planned, same = engine === doc.guidance?.engine;
  return {
    engine,
    model: run.model ?? (same ? doc.guidance?.model : undefined) ?? (engine === 'claude' ? 'opus' : CODEX_DEFAULT_MODEL),
    effort: run.effort ?? (same ? doc.guidance?.effort : undefined) ?? 'medium',
  };
}

/**
 * One specialist's review of a board's plan as it is now: saved beside the earlier ones, with proposals the
 * creator keeps or discards. A reply that cannot be used is sent back once; what still cannot be used after that
 * is noted on the review rather than lost with the rest.
 */
export function runSpecialist(board: string, kind: SpecialistKind, run: SpecialistRun = {}): Promise<SpecialistReview> {
  const mine = running.get(board) ?? new Set<SpecialistKind>();
  if (mine.has(kind)) return Promise.reject(fail(409, `The ${kind} specialist is already reviewing this plan. Wait for it.`));
  mine.add(kind);
  running.set(board, mine);
  return hold(during(board, `${SPECIALIST_LABEL[kind]} specialist reviewing the plan`, async () => {
    const doc = await readStoryboard(board);
    if (doc.scenes.length < 2) throw fail(400, 'A plan needs at least two scenes to review its opening and connections.');
    const { system, hash, cards, prompt } = await loadSpecialistGuidance(kind);
    const { engine, model, effort } = engineFor(doc, run);
    const client = clientFor(engine, effort);
    const request = doc.brief
      ? { prompt: doc.brief.topic, minutes: doc.brief.minutes, brief: doc.brief, earlier: await earlierVideos(doc.brief.buildsOn) }
      : { prompt: doc.title, minutes: Math.max(1, Math.round(doc.duration / 60)) };
    const messages: ChatMessage[] = [{ role: 'system', content: system }, { role: 'user', content: specialistPrompt(kind, request, doc) }];
    let cost = 0;
    try {
      for (let attempt = 0; ; attempt++) {
        const reply = await client.chat({ model, messages, temperature: 0.5, numCtx: 65_536, numPredict: 24_000 });
        cost += reply.cost ?? 0;
        let read: ReturnType<typeof readSpecialistReply> | null = null, errors: string[];
        try { read = readSpecialistReply(kind, extractJson(reply.content), doc); errors = read.errors; }
        catch (e) { errors = [(e as Error).message]; }
        if (read && (!errors.length || attempt >= 1)) {
          const guidance: GuidanceStamp = { prompt, hash, cards, engine, model, effort, at: Date.now(), ...(cost && { cost }) };
          const review: SpecialistReview = {
            id: randomUUID(), kind, board, revision: doc.review?.revision ?? 0, at: Date.now(), ...read.review,
            ...(errors.length && { unusable: errors.slice(0, 12) }), guidance, ...(cost && { cost }),
          };
          await changeReviews(board, reviews => [review, ...reviews]);
          return review;
        }
        if (attempt >= 1) throw fail(422, `The ${kind} review could not be used: ${errors.slice(0, 4).join(' ')}`);
        messages.push({ role: 'assistant', content: reply.content }, { role: 'user', content: `That could not be used:\n${errors.slice(0, 16).map(e => `- ${e}`).join('\n')}\n\nReply with the whole corrected JSON object, nothing else.` });
      }
    } catch (e) {
      const err = e as Error & { status?: number };
      throw Object.assign(new Error(explainFailure(err.message)), { status: err.status ?? 502 });
    }
  })).then(review => {
    const f = failed.get(board);
    if (f) delete f[kind];
    return review;
  }, (e: Error) => {
    failed.set(board, { ...failed.get(board), [kind]: { at: Date.now(), error: e.message } });
    throw e;
  }).finally(() => mine.delete(kind));
}

/** Start specialists on a board without waiting for them: the one asked for, or both side by side. */
export function startSpecialists(board: string, run: SpecialistRun = {}): SpecialistKind[] {
  const kinds = run.kind ? [run.kind] : SPECIALISTS;
  const busy = kinds.filter(k => running.get(board)?.has(k));
  if (busy.length === kinds.length) throw fail(409, `${busy.map(k => SPECIALIST_LABEL[k]).join(' and ')} ${busy.length === 1 ? 'is' : 'are'} already reviewing this plan.`);
  const started = kinds.filter(k => !busy.includes(k));
  // Failures are kept for the Plan tab (specialistStatus) and the activity list.
  for (const k of started) runSpecialist(board, k, run).catch(() => undefined);
  return started;
}

/** Find a proposal that is still waiting to be settled. */
async function waiting(board: string, reviewId: string, proposalId: string) {
  const review = (await readSpecialistReviews(board)).find(r => r.id === reviewId), p = review?.proposals.find(x => x.id === proposalId);
  if (!review || !p) throw fail(404, 'That proposal is gone. Reload the page.');
  if (p.kept || p.discarded) throw fail(409, `This proposal was already ${p.kept ? 'kept' : 'discarded'}.`);
  return { review, p };
}

const mark = (board: string, reviewId: string, proposalId: string, settled: { kept: { at: number; revision: number } } | { discarded: number }) =>
  changeReviews(board, reviews => reviews.map(r => r.id !== reviewId ? r : { ...r, proposals: r.proposals.map(p => p.id === proposalId ? { ...p, ...settled } : p) }));

/**
 * Keep a specialist's proposal as one revision of the plan, if every scene it edits is still as it was proposed
 * against; edits to other scenes since do not matter. The changed scenes are sketched again.
 */
export function keepSpecialistProposal(board: string, reviewId: string, proposalId: string) {
  return serially(board, async () => {
    const { review, p } = await waiting(board, reviewId, proposalId);
    let before: StoryboardDoc | null = null;
    const saved = await updateStoryboard(board, doc => {
      if (!doc) throw fail(404, `No storyboard "${board}".`);
      if (!baseHolds(doc, p)) throw fail(409, 'A scene this proposal edits has changed since it was proposed. Run the review again.');
      const result = applyProposal(doc, p);
      if (!result.doc) throw fail(422, result.errors.join(' '));
      before = doc;
      return { ...result.doc, review: { findings: [], ...doc.review, revision: (doc.review?.revision ?? 0) + 1 } };
    });
    const was = before as unknown as StoryboardDoc, n = saved.doc.review!.revision;
    if (!(await readRevisions(board)).revisions.length) await startRevisions(board, was.scenes, 'import', was.guidance);
    await append(board, {
      n, parent: n - 1, at: Date.now(), author: 'review', note: `${SPECIALIST_LABEL[review.kind]} specialist: ${p.problem}`.slice(0, MAX_NOTE_CHARS),
      scenes: p.scenes, changes: sceneChanges(was.scenes, saved.doc.scenes), guidance: review.guidance,
    });
    await mark(board, reviewId, proposalId, { kept: { at: Date.now(), revision: n } });
    sketchStale(board);
    return saved.doc;
  });
}

export function discardSpecialistProposal(board: string, reviewId: string, proposalId: string) {
  return serially(board, async () => {
    await waiting(board, reviewId, proposalId);
    await mark(board, reviewId, proposalId, { discarded: Date.now() });
  });
}
