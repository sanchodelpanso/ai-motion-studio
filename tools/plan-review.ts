// Reviewing a planned storyboard: edits by hand, scenes a model rewrites from a note, findings, acceptance, and the
// plan's revision log (storyboards/revisions/<id>.json, kept beside the board and with it in Git). Entry 0 is the
// plan as it was written; every change after it is an entry with what it changed, field by field. The board's
// review says which entry it is at, so an edit made on an older one is refused rather than lost.
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { ShotEngine } from '../src/storyboard/api.ts';
import { acceptBlockers, applySceneEdit, sceneChanges, type SceneEdit } from '../src/storyboard/edit.ts';
import { extractJson, normalizeScene, repairPrompt, rewritePrompt } from '../src/storyboard/generate.ts';
import { BOARD_NAME, FINDING_KINDS, MAX_NOTE_CHARS, carryProduction, durationOf, type Finding, type FindingKind, type Revision, type RevisionLog, type StoryboardDoc, type StoryScene } from '../src/storyboard/types.ts';
import type { ChatClient, ChatMessage } from '../src/agents/ollama.ts';
import { OllamaClient } from '../src/agents/ollama.ts';
import type { ClaudeEffort } from '../src/agents/claude.ts';
import type { CodexEffort } from '../src/agents/codex.ts';
import { hold } from './busy.ts';
import { NodeClaudeClient } from './claude-cli.ts';
import { NodeCodexClient } from './codex-cli.ts';
import { earlierVideos, loadGuidance } from './learning.ts';
import { explainFailure } from './limits.ts';
import { sketchStale } from './mock-job.ts';
import { STORYBOARDS_DIR, readStoryboard, updateStoryboard } from './storyboard-store.ts';

export const REVISIONS_DIR = path.join(STORYBOARDS_DIR, 'revisions');

const fail = (status: number, message: string) => Object.assign(new Error(message), { status });

export function revisionsPath(board: string) {
  if (!BOARD_NAME.test(board)) throw fail(400, `Invalid storyboard name "${board}".`);
  return path.join(REVISIONS_DIR, `${board}.json`);
}

export async function readRevisions(board: string): Promise<RevisionLog> {
  try { return JSON.parse(await readFile(revisionsPath(board), 'utf8')) as RevisionLog; }
  catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return { board, revisions: [] }; throw e; }
}

const logs = new Map<string, Promise<unknown>>();

/** Add entries to a board's log, one write at a time per board. */
function append(board: string, ...entries: Revision[]): Promise<RevisionLog> {
  const run = (logs.get(board) ?? Promise.resolve()).catch(() => undefined).then(async () => {
    const log = await readRevisions(board), file = revisionsPath(board), tmp = `${file}.${process.pid}.tmp`;
    const next = { board, revisions: [...log.revisions.filter(r => !entries.some(e => e.n === r.n)), ...entries].sort((a, b) => a.n - b.n) };
    await mkdir(REVISIONS_DIR, { recursive: true });
    await writeFile(tmp, `${JSON.stringify(next, null, 2)}\n`);
    await rename(tmp, file);
    return next;
  });
  logs.set(board, run);
  return run;
}

/** Start a new plan's log: the scenes as they were written. */
export const startRevisions = (board: string, scenes: StoryScene[], author: Revision['author'] = 'plan') =>
  append(board, { n: 0, parent: null, at: Date.now(), author, scenes: [], changes: [], plan: scenes });

export const removeRevisions = (board: string) => rm(revisionsPath(board), { force: true });

/** One change to the plan at a time per board, so two edits made on the same revision cannot both land. */
const edits = new Map<string, Promise<unknown>>();
function serially<T>(board: string, work: () => Promise<T>): Promise<T> {
  const run = (edits.get(board) ?? Promise.resolve()).catch(() => undefined).then(work);
  edits.set(board, run);
  return run;
}

/**
 * Change one scene of a board's plan, made on revision `parent`: refused when the plan has moved on since, saved
 * as the next revision with what it changed, and the scene sketched again. A board planned before reviews had a
 * log starts one here, with the plan as it was.
 */
export function editPlan(board: string, o: { parent: number; scene: string; edit: SceneEdit; author: 'creator' | 'rewrite'; note?: string; onSaved?(board: string): void }) {
  return serially(board, async () => {
    let before: StoryboardDoc | null = null, warnings: string[] = [];
    const saved = await updateStoryboard(board, doc => {
      if (!doc) throw fail(404, `No storyboard "${board}".`);
      const revision = doc.review?.revision ?? 0;
      if (o.parent !== revision) throw fail(409, `The plan has changed since this was opened (it is at revision ${revision}, the edit was made on ${o.parent}). Reload it and make the edit again.`);
      const result = applySceneEdit(doc, o.scene, o.edit);
      if (!result.doc) throw fail(422, result.errors.join(' '));
      if (!sceneChanges(doc.scenes, result.doc.scenes).length) throw fail(400, 'Nothing changed.');
      before = doc;
      warnings = result.warnings;
      return { ...result.doc, review: { findings: [], ...doc.review, revision: revision + 1 } };
    });
    const was = before as unknown as StoryboardDoc, revision = saved.doc.review!.revision;
    if (!(await readRevisions(board)).revisions.length) await startRevisions(board, was.scenes, 'import');
    await append(board, {
      n: revision, parent: revision - 1, at: Date.now(), author: o.author, ...(o.note?.trim() && { note: o.note.trim().slice(0, MAX_NOTE_CHARS) }),
      scenes: [o.scene], changes: sceneChanges(was.scenes, saved.doc.scenes),
    });
    sketchStale(board, o.onSaved);
    return { doc: saved.doc, warnings };
  });
}

/** Import a newer cut of a board: production state carries over, and a planned board logs what the cut changed. */
export function importCut(board: string, doc: StoryboardDoc) {
  return serially(board, async () => {
    let before: StoryboardDoc | null = null;
    const saved = await updateStoryboard(board, previous => {
      before = previous;
      const next = carryProduction(doc, previous);
      const changed = previous?.review && sceneChanges(previous.scenes, next.scenes).length;
      return changed ? { ...next, review: { ...next.review!, revision: previous.review!.revision + 1 } } : next;
    });
    const was = before as StoryboardDoc | null;
    if (was?.review && saved.doc.review && saved.doc.review.revision !== was.review.revision) {
      if (!(await readRevisions(board)).revisions.length) await startRevisions(board, was.scenes, 'import');
      const changes = sceneChanges(was.scenes, saved.doc.scenes);
      await append(board, { n: saved.doc.review.revision, parent: was.review.revision, at: Date.now(), author: 'import', note: 'A newer cut was imported.', scenes: [...new Set(changes.map(c => c.scene))], changes });
    }
    // Scenes the cut changed no longer match their sketch.
    sketchStale(board);
    return saved.doc;
  });
}

function clientFor(engine: ShotEngine, effort?: string): ChatClient {
  if (engine === 'claude') return new NodeClaudeClient((effort ?? 'medium') as ClaudeEffort);
  if (engine === 'codex') return new NodeCodexClient((effort ?? 'medium') as CodexEffort);
  return new OllamaClient(process.env.OLLAMA_URL ?? 'http://127.0.0.1:11434');
}

/** A rewritten scene as the edit that would make it, for the creator to look at before keeping it. */
export interface Rewrite { scene: string; edit: Required<SceneEdit>; cost?: number }

/**
 * Scene `sceneId` rewritten from the creator's note, with the engine and guidance the plan was written with.
 * Nothing is saved: the creator keeps it as an edit (author "rewrite") or drops it.
 */
export function rewriteScene(board: string, sceneId: string, note: string): Promise<Rewrite> {
  return hold((async () => {
    const doc = await readStoryboard(board), index = doc.scenes.findIndex(s => s.id === sceneId);
    if (index < 0) throw fail(404, `No scene "${sceneId}" in "${board}".`);
    if (!doc.brief) throw fail(400, 'Rewriting needs the brief the board was planned from; edit this one by hand.');
    const { system } = await loadGuidance();
    const engine = (doc.guidance?.engine ?? 'claude') as ShotEngine, model = doc.guidance?.model ?? 'opus';
    const client = clientFor(engine, doc.guidance?.effort);
    const request = { prompt: doc.brief.topic, minutes: doc.brief.minutes, brief: doc.brief, earlier: await earlierVideos(doc.brief.buildsOn) };
    const messages: ChatMessage[] = [{ role: 'system', content: system }, { role: 'user', content: rewritePrompt(request, doc, index, note) }];
    let cost = 0;
    try {
      for (let attempt = 0; ; attempt++) {
        const reply = await client.chat({ model, messages, temperature: 0.7, numCtx: 32_768, numPredict: 8_000 });
        cost += reply.cost ?? 0;
        let errors: string[];
        try {
          const { scene, errors: wrong } = normalizeScene(extractJson(reply.content), doc, index);
          if (scene) {
            const edit: Required<SceneEdit> = {
              title: scene.title, narration: scene.narration, beats: scene.beats ?? [], type: scene.type ?? [], sfx: scene.sfx ?? [],
              motion: scene.motion, composition: scene.composition, keep: scene.keep ?? [], duration: durationOf(scene),
            };
            return { scene: sceneId, edit, ...(cost && { cost }) };
          }
          errors = wrong;
        } catch (e) { errors = [(e as Error).message]; }
        if (attempt >= 1) throw fail(422, `The rewrite could not be used: ${errors.slice(0, 3).join(' ')}`);
        messages.push({ role: 'assistant', content: reply.content }, { role: 'user', content: repairPrompt(errors).replace('storyboard', 'scene') });
      }
    } catch (e) {
      const err = e as Error & { status?: number };
      throw Object.assign(new Error(explainFailure(err.message)), { status: err.status ?? 502 });
    }
  })());
}

/** A change to a board's findings: one added, one settled or reopened, one removed. */
export interface FindingChange {
  add?: { kind: FindingKind; text: string; misconception?: number; addressed?: boolean; scenes?: string[] };
  resolve?: { id: string; why?: string };
  reopen?: string;
  remove?: string;
}

export function changeFindings(board: string, change: FindingChange): Promise<StoryboardDoc> {
  return serially(board, async () => (await updateStoryboard(board, doc => {
    if (!doc) throw fail(404, `No storyboard "${board}".`);
    const review = { revision: 0, findings: [] as Finding[], ...doc.review };
    let findings = review.findings;
    const a = change.add;
    if (a) {
      if (!FINDING_KINDS.includes(a.kind) || typeof a.text !== 'string' || !a.text.trim() || a.text.length > MAX_NOTE_CHARS) throw fail(400, `A finding is factual, misconception or note, with what was found in at most ${MAX_NOTE_CHARS} characters.`);
      const misconceptions = doc.brief?.misconceptions ?? [];
      if (a.kind === 'misconception' && !(Number.isInteger(a.misconception) && a.misconception! >= 0 && a.misconception! < misconceptions.length)) throw fail(400, 'Say which of the brief\'s misconceptions it is about.');
      if (a.scenes !== undefined && !(Array.isArray(a.scenes) && a.scenes.every(id => doc.scenes.some(s => s.id === id)))) throw fail(400, 'The scenes must be scenes of this storyboard.');
      findings = [...findings, {
        id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, kind: a.kind, text: a.text.trim(), at: Date.now(),
        ...(a.kind === 'misconception' && { misconception: a.misconception, addressed: a.addressed !== false }),
        ...(a.scenes?.length && { scenes: a.scenes }),
      }];
    }
    const find = (id: unknown) => { if (!findings.some(f => f.id === id)) throw fail(404, 'That finding is gone. Reload the page.'); return id as string; };
    if (change.resolve) {
      const id = find(change.resolve.id), why = typeof change.resolve.why === 'string' ? change.resolve.why.trim().slice(0, MAX_NOTE_CHARS) : '';
      // Settled by the revision the plan is at now, unless it needed no change.
      findings = findings.map(f => f.id === id ? { ...f, resolved: { at: Date.now(), ...(why ? { why } : { revision: review.revision }) } } : f);
    }
    if (change.reopen) { const id = find(change.reopen); findings = findings.map(f => { if (f.id !== id) return f; const { resolved: _, ...open } = f; return open; }); }
    if (change.remove) { const id = find(change.remove); findings = findings.filter(f => f.id !== id); }
    return { ...doc, review: { ...review, findings } };
  })).doc);
}

/** Accept the plan at `revision`, the one the creator reviewed; refused while something stands in the way. */
export function acceptPlan(board: string, revision: number): Promise<StoryboardDoc> {
  return serially(board, async () => (await updateStoryboard(board, doc => {
    if (!doc) throw fail(404, `No storyboard "${board}".`);
    const now = doc.review?.revision ?? 0;
    if (revision !== now) throw fail(409, `The plan has changed since you reviewed it (it is at revision ${now}). Look at it again first.`);
    const blockers = acceptBlockers(doc);
    if (blockers.length) throw fail(409, blockers.join(' '));
    return { ...doc, review: { findings: [], ...doc.review, revision: now, accepted: { at: Date.now(), revision: now } } };
  })).doc);
}
