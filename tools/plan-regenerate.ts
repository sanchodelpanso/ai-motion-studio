// The plan regenerated from the review notes the creator accepted (src/storyboard/regenerate.ts; the educator's,
// the narration specialist's and the visuals specialist's, the newest review of each with any): run when the
// creator asks, by the engine that planned the board (or the one picked), with the planner's own instructions and
// today's guidance. The regenerated plan waits as a proposal beside the earlier ones in
// renders/review/<board>/regenerations.json (newest first; discarded ones stay); keeping it makes it one revision
// of the plan (author "review"), marks its notes applied and resolves the factual findings they opened.
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { CODEX_DEFAULT_MODEL } from '../src/agents/codex.ts';
import { isClaude } from '../src/agents/engines.ts';
import type { ChatMessage } from '../src/agents/ollama.ts';
import type { ShotEngine } from '../src/storyboard/api.ts';
import { extractJson, planTokens, sceneForPrompt } from '../src/storyboard/generate.ts';
import { MAX_EXTRA_CHARS, readRegeneration, regeneratePrompt, type Regeneration, type RegenerationStatus, type SentNote } from '../src/storyboard/regenerate.ts';
import { readyNotes as readyNotesOf } from '../src/storyboard/specialists.ts';
import { BOARD_NAME, MAX_NOTE_CHARS, type GuidanceStamp, type StoryboardDoc } from '../src/storyboard/types.ts';
import { during } from './activity.ts';
import { hold } from './busy.ts';
import { earlierVideos, loadGuidance } from './learning.ts';
import { explainFailure } from './limits.ts';
import { append, clientFor, readRevisions, serially, startRevisions } from './plan-review.ts';
import { RENDERS_DIR } from './paths.ts';
import { changeReviews, readSpecialistReviews } from './specialist-review.ts';
import { readStoryboard, updateStoryboard } from './storyboard-store.ts';
import { fail } from './http.ts';

export { MAX_EXTRA_CHARS };

function regenerationsPath(board: string) {
  if (!BOARD_NAME.test(board)) throw fail(400, `Invalid storyboard name "${board}".`);
  return path.join(RENDERS_DIR, 'review', board, 'regenerations.json');
}

export async function readRegenerations(board: string): Promise<Regeneration[]> {
  try { return (JSON.parse(await readFile(regenerationsPath(board), 'utf8')) as { regenerations: Regeneration[] }).regenerations; }
  catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return []; throw e; }
}

const files = new Map<string, Promise<unknown>>();
function changeRegenerations(board: string, change: (all: Regeneration[]) => Regeneration[]) {
  const run = (files.get(board) ?? Promise.resolve()).catch(() => undefined).then(async () => {
    const file = regenerationsPath(board), tmp = `${file}.${process.pid}.tmp`;
    const next = change(await readRegenerations(board));
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(tmp, `${JSON.stringify({ board, regenerations: next }, null, 2)}\n`);
    await rename(tmp, file);
    return next;
  });
  files.set(board, run);
  return run;
}

const running = new Set<string>();
const failed = new Map<string, { at: number; error: string }>();

export async function regenerationStatus(board: string): Promise<RegenerationStatus> {
  const f = failed.get(board);
  return { regenerations: await readRegenerations(board), regenerating: running.has(board), ...(f && { regenerateFailed: f }) };
}

/** The accepted notes not applied yet, from the newest review of each note writer that has any, as they are sent. */
async function readyNotes(board: string): Promise<SentNote[]> {
  return readyNotesOf(await readSpecialistReviews(board)).flatMap(({ review, notes }) =>
    notes.map(n => ({ review: review.id, note: n.id, kind: n.kind, severity: n.severity, scenes: n.scenes, problem: n.problem, fix: n.fix })));
}

/**
 * notes: false sends the creator's instructions alone, the accepted review notes left for a later regeneration: a
 * change of the plan's shape asked for in the chat (scenes or chapters split, merged, added, dropped or moved).
 * chapters holds it to those chapters: they are sent in full and the rest of the plan in outline, kept as it is.
 */
export interface RegenerateRun { engine?: Exclude<ShotEngine, 'ollama'>; model?: string; effort?: string; extra?: string; notes?: boolean; chapters?: string[] }

/** The engine it runs on: the one asked for, else the one that planned the board, as it planned it. */
function engineFor(doc: StoryboardDoc, run: RegenerateRun): { engine: ShotEngine; model: string; effort: string } {
  const planned = ['claude', 'codex', 'gemini'].includes(doc.guidance?.engine ?? '') ? doc.guidance!.engine as ShotEngine : 'claude';
  const engine = run.engine ?? planned, same = engine === doc.guidance?.engine;
  return {
    engine,
    model: run.model ?? (same ? doc.guidance?.model : undefined) ?? (isClaude(engine) ? 'opus' : CODEX_DEFAULT_MODEL),
    effort: run.effort ?? (same ? doc.guidance?.effort : undefined) ?? 'medium',
  };
}

/**
 * Regenerate the plan from the accepted notes, without waiting for it: the result is saved as a proposal the page
 * shows once it is ready. A reply that cannot be used is sent back once.
 */
export async function startRegeneration(board: string, run: RegenerateRun = {}): Promise<void> {
  if (running.has(board)) throw fail(409, 'The plan is already being regenerated. Wait for it.');
  const notes = run.notes === false ? [] : await readyNotes(board);
  if (!notes.length && !run.extra?.trim()) throw fail(400, run.notes === false ? 'Describe the change.' : 'Describe a change or accept at least one review note first.');
  if (run.chapters?.length) {
    // Held to chapters, the rest of the plan is only outlined, so nothing it asks for may reach past them.
    const doc = await readStoryboard(board), ids = new Set(doc.chapters.map(c => c.id));
    const unknown = run.chapters.filter(c => !ids.has(c));
    if (unknown.length) throw fail(400, `No chapter ${unknown.map(c => `"${c}"`).join(', ')} in "${board}". Its chapters: ${[...ids].join(', ')}.`);
    const inside = new Set(doc.scenes.filter(s => run.chapters!.includes(s.chapter)).map(s => s.id));
    const reaching = notes.filter(n => n.scenes.some(s => !inside.has(s)) || !n.scenes.length);
    if (reaching.length) throw fail(400, `${reaching.length} accepted review note${reaching.length === 1 ? ' reaches' : 's reach'} past these chapters: send "notes": false, or leave "chapters" out to revise the whole plan.`);
  }
  if (running.has(board)) throw fail(409, 'The plan is already being regenerated. Wait for it.');
  running.add(board);
  failed.delete(board);
  hold(during(board, notes.length ? 'Regenerating the plan from review notes' : 'Revising the plan from the creator\'s instructions', async () => {
    const doc = await readStoryboard(board);
    const { system, hash, cards, prompt } = await loadGuidance();
    const { engine, model, effort } = engineFor(doc, run);
    const chapters = run.chapters?.length ? run.chapters : undefined;
    const client = clientFor(engine, effort);
    const request = doc.brief
      ? { prompt: doc.brief.topic, minutes: doc.brief.minutes, brief: doc.brief, earlier: await earlierVideos(doc.brief.buildsOn) }
      : { prompt: doc.title, minutes: Math.max(1, Math.round(doc.duration / 60)) };
    const extra = run.extra?.trim().slice(0, MAX_EXTRA_CHARS);
    const messages: ChatMessage[] = [{ role: 'system', content: system }, { role: 'user', content: regeneratePrompt(request, doc, notes, extra, chapters) }];
    let cost = 0;
    try {
      for (let attempt = 0; ; attempt++) {
        const reply = await client.chat({ model, messages, temperature: 0.4, numCtx: Math.max(131_072, 2 * planTokens(request.minutes) + 16_384), numPredict: Math.max(32_000, planTokens(request.minutes)), research: !!doc.brief?.research });
        cost += reply.cost ?? 0;
        let errors: string[];
        try {
          const read = readRegeneration(extractJson(reply.content), doc, notes.length, chapters);
          // "applied" not said for every note is not worth losing the plan over on the second try.
          errors = read.plan && attempt >= 1 ? [] : read.errors;
          if (read.plan && !errors.length) {
            const guidance: GuidanceStamp = { prompt, hash, cards, engine, model, effort, at: Date.now(), ...(cost && { cost }) };
            const regeneration: Regeneration = {
              id: randomUUID(), board, revision: doc.review?.revision ?? 0, at: Date.now(), notes, ...(extra && { extra }), ...(chapters && { chapters }),
              applied: read.applied, plan: read.plan, changes: read.changes, guidance, ...(cost && { cost }),
            };
            await changeRegenerations(board, all => [regeneration, ...all]);
            return regeneration;
          }
        } catch (e) { errors = [(e as Error).message]; }
        if (attempt >= 1) throw fail(422, `The regenerated plan could not be used: ${errors.slice(0, 4).join(' ')}`);
        messages.push({ role: 'assistant', content: reply.content }, { role: 'user', content: `That could not be used:\n${errors.slice(0, 16).map(e => `- ${e}`).join('\n')}\n\nReply with the whole corrected JSON object, nothing else.` });
      }
    } catch (e) {
      const err = e as Error & { status?: number };
      throw Object.assign(new Error(explainFailure(err.message)), { status: err.status ?? 502 });
    }
  })).catch((e: Error) => { failed.set(board, { at: Date.now(), error: e.message }); }).finally(() => running.delete(board));
}

async function waiting(board: string, id: string) {
  const r = (await readRegenerations(board)).find(x => x.id === id);
  if (!r) throw fail(404, 'That regenerated plan is gone. Reload the page.');
  if (r.kept || r.discarded) throw fail(409, `This regenerated plan was already ${r.kept ? 'kept' : 'discarded'}.`);
  return r;
}

/**
 * Keep a regenerated plan as one revision, if the plan is still at the revision it was made from (and the one the
 * page showed): its plan replaces the plan, production stays (shots by scene id; drawings and sketches that no
 * longer match their scene are drawn again), its applied notes are marked and the findings they opened resolved.
 */
export function keepRegeneration(board: string, id: string, revision: number) {
  return serially(board, async () => {
    const r = await waiting(board, id);
    let before: StoryboardDoc | null = null;
    const applied = new Set(r.notes.flatMap((n, k) => r.applied[k]?.done ? [`${n.review}/${n.note}`] : []));
    const reviews = await readSpecialistReviews(board);
    const findings = new Set(reviews.flatMap(v => (v.notes ?? []).flatMap(n => applied.has(`${v.id}/${n.id}`) && n.accepted?.finding ? [n.accepted.finding] : [])));
    const saved = await updateStoryboard(board, doc => {
      if (!doc) throw fail(404, `No storyboard "${board}".`);
      const now = doc.review?.revision ?? 0;
      if (r.revision !== now) throw fail(409, `The plan has changed since this was regenerated (from revision ${r.revision}; the plan is at ${now}). Regenerate it again.`);
      if (revision !== now) throw fail(409, `The plan is at revision ${now}, not ${revision} as this page shows it. Reload, look again, then keep it.`);
      before = doc;
      // The plan is now written around the versions playing, and the others for a plan that is gone: keeping it keeps
      // the ones playing and settles their sets.
      const { versions: _settled, ...settled } = doc;
      const shots = new Map(doc.scenes.map(s => [s.id, s.shot]));
      const at = Date.now(), n = now + 1;
      return {
        ...settled, ...r.plan,
        scenes: r.plan.scenes.map(s => shots.get(s.id) ? { ...s, shot: shots.get(s.id) } : s),

        review: {
          findings: [], ...doc.review, revision: n,
          ...(doc.review && { findings: doc.review.findings.map(f => findings.has(f.id) && !f.resolved ? { ...f, resolved: { at, revision: n } } : f) }),
        },
      };
    });
    const was = before as unknown as StoryboardDoc, n = saved.doc.review!.revision;
    if (!(await readRevisions(board)).revisions.length) await startRevisions(board, was.scenes, 'import', was.guidance);
    const done = r.applied.filter(a => a.done).length;
    await append(board, {
      n, parent: n - 1, at: Date.now(), author: 'review',
      note: `Regenerated from ${done} of ${r.notes.length} review note${r.notes.length === 1 ? '' : 's'}${r.extra ? `; also: ${r.extra}` : ''}`.slice(0, MAX_NOTE_CHARS),
      scenes: [...new Set(r.changes.map(c => c.scene).filter(s => s !== '$board'))], changes: r.changes, guidance: r.guidance,
    });
    const at = Date.now();
    await changeRegenerations(board, all => all.map(x => x.id === id ? { ...x, kept: { at, revision: n } } : x));
    await changeReviews(board, all => all.map(v => !v.notes ? v : { ...v, notes: v.notes.map(note => applied.has(`${v.id}/${note.id}`) ? { ...note, applied: { at, revision: n } } : note) }));
    return saved.doc;
  });
}

/** Put a regenerated plan aside; it stays in the list, marked discarded, and its notes stay accepted. */
export function discardRegeneration(board: string, id: string) {
  return serially(board, async () => {
    await waiting(board, id);
    await changeRegenerations(board, all => all.map(x => x.id === id ? { ...x, discarded: Date.now() } : x));
  });
}

/**
 * A change of the plan's shape written by hand (the creator, or the chat for them), kept at once as one revision
 * with no model run: scenes dropped, moved or added, and scenes rewritten whole where their words change. A scene
 * named nowhere stays exactly as it is. It is laid out as a regenerated plan is: a changed scene keeps the time it
 * had beyond its words, a new one is timed by its words. A field changed on its own (a link, a beat's words) goes
 * through POST …/edit instead, which keeps the scene's timing.
 */
export interface HandRevision {
  /** The revision the change was written against. */
  revision: number;
  /** What changed and why, for the revision log. */
  note: string;
  drop?: string[];
  /** Scenes moved, each to after another (null: to the start), in order. */
  move?: { scene: string; after: string | null }[];
  /** Scenes rewritten: their fields in the planner's form (sceneForPrompt), each field whole. */
  change?: Record<string, Record<string, unknown>>;
  /** New scenes in the planner's form, each after a scene (null: at the start). */
  add?: { after: string | null; scene: Record<string, unknown> }[];
}

export async function reviseByHand(board: string, r: HandRevision): Promise<{ doc: StoryboardDoc; changes: number }> {
  if (running.has(board)) throw fail(409, 'The plan is being regenerated. Wait for it.');
  const doc = await readStoryboard(board), now = doc.review?.revision ?? 0;
  if (r.revision !== now) throw fail(409, `The plan is at revision ${now}, not ${r.revision}. Read it again and write the change on it.`);
  const known = new Set(doc.scenes.map(s => s.id));
  const unknown = [...(r.drop ?? []), ...Object.keys(r.change ?? {}), ...(r.move ?? []).flatMap(m => [m.scene, ...(m.after ? [m.after] : [])])].filter(id => !known.has(id));
  if (unknown.length) throw fail(400, `No scene ${[...new Set(unknown)].map(id => `"${id}"`).join(', ')} in "${board}".`);
  const dropped = new Set(r.drop ?? []);
  let items: Record<string, unknown>[] = doc.scenes.filter(s => !dropped.has(s.id))
    .map(s => r.change?.[s.id] ? { ...sceneForPrompt(s), ...r.change[s.id], id: s.id } : { id: s.id });
  const place = (item: Record<string, unknown>, after: string | null) => {
    const at = after === null ? 0 : items.findIndex(x => x.id === after) + 1;
    if (after !== null && at === 0) throw fail(400, `"${after}" is not in the plan by then: nothing can go after it.`);
    items.splice(at, 0, item);
  };
  for (const m of r.move ?? []) {
    const k = items.findIndex(x => x.id === m.scene);
    if (k < 0) throw fail(400, `"${m.scene}" is dropped: it cannot be moved.`);
    const [item] = items.splice(k, 1);
    place(item, m.after);
  }
  for (const a of r.add ?? []) place(a.scene, a.after);
  const read = readRegeneration({ applied: [], scenes: items }, doc, 0);
  if (!read.plan) throw fail(400, `The plan cannot be laid out that way: ${read.errors.join(' ')}`);
  // No planner ran: the plan keeps the guidance it was planned with.
  const g = doc.guidance;
  const regeneration: Regeneration = {
    id: randomUUID(), board, revision: now, at: Date.now(), notes: [], extra: `By hand: ${r.note}`,
    applied: [], plan: read.plan, changes: read.changes, guidance: { prompt: g?.prompt ?? 0, hash: g?.hash ?? '', cards: g?.cards ?? [], engine: 'hand', model: 'hand', effort: 'by hand', at: Date.now() },
  };
  await changeRegenerations(board, all => [regeneration, ...all]);
  return { doc: await keepRegeneration(board, regeneration.id, now), changes: read.changes.length };
}
