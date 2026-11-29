// Reviewing a planned storyboard: edits by hand, scenes a model rewrites from a note, findings, acceptance, and the
// plan's revision log (storyboards/revisions/<id>.json, kept beside the board and with it in Git). Entry 0 is the
// plan as it was written; every change after it is an entry with what it changed, field by field. The board's
// review says which entry it is at, so an edit made on an older one is refused rather than lost.
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { applyPreparation, preparePrompt, readPreparation, type Preparation } from '../src/storyboard/prepare.ts';
import { RENDERS_DIR } from './paths.ts';
import path from 'node:path';
import type { ShotEngine } from '../src/storyboard/api.ts';
import { applySceneEdit, planChanges, retime, sceneChanges, type SceneEdit } from '../src/storyboard/edit.ts';
import { extractJson, normalizeScene, planTokens, repairPrompt, rewritePrompt } from '../src/storyboard/generate.ts';
import { BOARD_NAME, FINDING_KINDS, MAX_NOTE_CHARS, isFrameArea, isPause, carryProduction, durationOf, type CommentSection, type Finding, type FindingAnchor, type FindingKind, type Revision, type RevisionLog, type RewordAsk, type ShortenAsk, type StoryboardDoc, type StoryScene } from '../src/storyboard/types.ts';
import type { ChatClient, ChatMessage } from '../src/agents/ollama.ts';
import { hold } from './busy.ts';
import { earlierVideos, guidanceFor, loadGuidance, readGuidanceSnapshot } from './learning.ts';
import { graphRewritePrompt, normalizeGraphScene, scriptOf } from '../src/storyboard/graph-plan.ts';
import { fullSource } from './board-sources.ts';
import type { GuidanceStamp, RewriteOrigin } from '../src/storyboard/types.ts';
import { explainFailure } from './limits.ts';
import { STORYBOARDS_DIR, readStoryboard, updateStoryboard } from './storyboard-store.ts';
import { fail } from './http.ts';
import { engineClient } from './engine-client.ts';

export const REVISIONS_DIR = path.join(STORYBOARDS_DIR, 'revisions');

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
export function append(board: string, ...entries: Revision[]): Promise<RevisionLog> {
  const run = (logs.get(board) ?? Promise.resolve()).catch(() => undefined).then(async () => {
    const log = await readRevisions(board), file = revisionsPath(board), tmp = `${file}.${process.pid}.tmp`;
    const added: Revision[] = [];
    for (const entry of entries) {
      const previous = [...log.revisions, ...added].find(r => r.n === entry.n);
      if (previous && JSON.stringify(previous) !== JSON.stringify(entry)) throw fail(409, `Revision ${entry.n} already exists; history was not overwritten.`);
      if (!previous) added.push(entry);
    }
    const next = { board, revisions: [...log.revisions, ...added].sort((a, b) => a.n - b.n) };
    await mkdir(REVISIONS_DIR, { recursive: true });
    await writeFile(tmp, `${JSON.stringify(next, null, 2)}\n`);
    await rename(tmp, file);
    return next;
  });
  logs.set(board, run);
  return run;
}

/** Start a new plan's log: the scenes as they were written. */
export const startRevisions = (board: string, scenes: StoryScene[], author: Revision['author'] = 'plan', guidance?: GuidanceStamp) =>
  append(board, { n: 0, parent: null, at: Date.now(), author, scenes: [], changes: [], plan: scenes, ...(guidance && { guidance }) });

export const removeRevisions = (board: string) => rm(revisionsPath(board), { force: true });

/** One change to the plan at a time per board, so two edits made on the same revision cannot both land. */
const edits = new Map<string, Promise<unknown>>();
export function serially<T>(board: string, work: () => Promise<T>): Promise<T> {
  const run = (edits.get(board) ?? Promise.resolve()).catch(() => undefined).then(work);
  edits.set(board, run);
  return run;
}

/**
 * Change one scene of a board's plan, made on revision `parent`: refused when the plan has moved on since, saved
 * as the next revision with what it changed, and the scene sketched again. A board planned before reviews had a
 * log starts one here, with the plan as it was.
 */
export function editPlan(board: string, o: { parent: number; scene: string; edit: SceneEdit; author: 'creator' | 'rewrite'; note?: string; rewrite?: unknown }) {
  return serially(board, async () => {
    let rewrite: RewriteOrigin | undefined;
    if (o.author === 'rewrite') {
      const origin = o.rewrite as Partial<RewriteOrigin> | undefined;
      if (!origin || origin.board !== board || origin.scene !== o.scene || origin.revision !== o.parent) throw fail(409, 'This rewrite belongs to a different board, scene or revision. Request a new rewrite.');
      const g = origin.guidance;
      if (typeof origin.note !== 'string' || !origin.note.trim() || origin.note.length > MAX_NOTE_CHARS || !g
        || typeof g.hash !== 'string' || !['claude', 'codex', 'gemini', 'ollama'].includes(g.engine) || typeof g.model !== 'string'
        || typeof g.at !== 'number' || !Number.isFinite(g.at) || (g.effort !== undefined && typeof g.effort !== 'string')) throw fail(400, 'The rewrite is missing its guidance or original note.');
      const snapshot = await readGuidanceSnapshot(g.hash);
      if (!snapshot || snapshot.prompt !== g.prompt || JSON.stringify(snapshot.cards) !== JSON.stringify(g.cards)) throw fail(400, 'The rewrite guidance snapshot is missing or does not match.');
      rewrite = { board, scene: o.scene, revision: o.parent, note: origin.note, guidance: g };
    }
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
    if (!(await readRevisions(board)).revisions.length) await startRevisions(board, was.scenes, 'import', was.guidance);
    await append(board, {
      n: revision, parent: revision - 1, at: Date.now(), author: o.author, ...(o.note?.trim() && { note: o.note.trim().slice(0, MAX_NOTE_CHARS) }),
      scenes: [o.scene], changes: sceneChanges(was.scenes, saved.doc.scenes),
      ...(rewrite && { rewrite, guidance: rewrite.guidance }),
    });
    return { doc: saved.doc, warnings };
  });
}

/**
 * Put scenes back exactly as they were (a change taken back): each replaces the scene of its id whole, its cue times
 * and voice timing included, and the scenes are laid end to end again; saved as the next revision with what it
 * changed. An edit cannot do it: an edit works the anchored cues' times out again from the narration.
 */
export function restoreScenes(board: string, scenes: StoryScene[], note: string) {
  return serially(board, async () => {
    let before: StoryboardDoc | null = null;
    const saved = await updateStoryboard(board, doc => {
      if (!doc) throw fail(404, `No storyboard "${board}".`);
      const missing = scenes.filter(s => !doc.scenes.some(x => x.id === s.id));
      if (missing.length) throw fail(409, `The plan no longer has ${missing.map(s => s.id).join(', ')}.`);
      const next = retime(doc.scenes.map(s => scenes.find(x => x.id === s.id) ?? s));
      if (!sceneChanges(doc.scenes, next.scenes).length) throw fail(400, 'Nothing changed.');
      before = doc;
      const revision = doc.review?.revision ?? 0;
      return { ...doc, scenes: next.scenes, duration: next.duration, review: { findings: [], ...doc.review, revision: revision + 1 } };
    });
    const was = before as unknown as StoryboardDoc, revision = saved.doc.review!.revision;
    if (!(await readRevisions(board)).revisions.length) await startRevisions(board, was.scenes, 'import', was.guidance);
    await append(board, {
      n: revision, parent: revision - 1, at: Date.now(), author: 'creator', note: note.slice(0, MAX_NOTE_CHARS),
      scenes: scenes.map(s => s.id), changes: sceneChanges(was.scenes, saved.doc.scenes),
    });
    return { doc: saved.doc };
  });
}

/** Import a newer cut of a board: production state carries over, and a planned board logs what the cut changed. */
export function importCut(board: string, doc: StoryboardDoc) {
  return serially(board, async () => {
    let before: StoryboardDoc | null = null;
    const saved = await updateStoryboard(board, previous => {
      before = previous;
      if (previous?.brief && doc.brief && JSON.stringify(previous.brief) !== JSON.stringify(doc.brief)) throw fail(409, 'A changed brief needs a new storyboard, not an imported cut of this one.');
      const next = carryProduction(doc, previous);
      if (!previous) return next;
      // An imported file cannot replace the local review, original guidance or correction record.
      next.brief = previous.brief ?? next.brief;
      next.guidance = previous.guidance ?? next.guidance;
      next.review = previous.review;
      if (next.mockPlan && previous.mockPlan?.corrections) next.mockPlan = { ...next.mockPlan, corrections: previous.mockPlan.corrections };
      const changes = planChanges(previous, next);
      // Colour/continuity changes and reordering affect sketches beyond a single scene's content hash.
      if (changes.some(c => c.scene === '$board') && next.mockPlan) next.mockPlan = { ...next.mockPlan, scenes: {} };
      return previous.review && changes.length ? { ...next, review: { ...previous.review, revision: previous.review.revision + 1 } } : next;
    });
    const was = before as StoryboardDoc | null;
    if (was?.review && saved.doc.review && saved.doc.review.revision !== was.review.revision) {
      if (!(await readRevisions(board)).revisions.length) await startRevisions(board, was.scenes, 'import');
      const changes = planChanges(was, saved.doc);
      await append(board, { n: saved.doc.review.revision, parent: was.review.revision, at: Date.now(), author: 'import', note: 'A newer cut was imported.', scenes: [...new Set(changes.map(c => c.scene))], changes });
    }
    return saved.doc;
  });
}

export function clientFor(engine: ShotEngine, effort?: string): ChatClient { return engineClient(engine, { effort }); }

/** A rewritten scene as the edit that would make it, for the creator to look at before keeping it. */
export interface Rewrite extends RewriteOrigin { edit: Required<Omit<SceneEdit, 'script' | 'nodes' | 'dim'>> & Pick<SceneEdit, 'script' | 'nodes' | 'dim'>; cost?: number }

/**
 * Scene `sceneId` rewritten with the original engine and today's guidance, snapshotted and returned with its origin.
 * Nothing is saved: the creator keeps it as an edit (author "rewrite") or drops it.
 */
export function rewriteScene(board: string, sceneId: string, note: string): Promise<Rewrite> {
  return hold((async () => {
    const doc = await readStoryboard(board), index = doc.scenes.findIndex(s => s.id === sceneId);
    if (index < 0) throw fail(404, `No scene "${sceneId}" in "${board}".`);
    if (!doc.brief) throw fail(400, 'Rewriting needs the brief the board was planned from; edit this one by hand.');
    const loaded = await guidanceFor(doc), { system, hash, cards, prompt } = loaded, graph = doc.plan === 'graph';
    const engine = (doc.guidance?.engine ?? 'claude') as ShotEngine, model = doc.guidance?.model ?? 'opus';
    const effort = doc.guidance?.effort ?? (engine === 'ollama' ? undefined : 'medium');
    const client = clientFor(engine, effort);
    const brief = { ...doc.brief, presentation: await fullSource(doc.brief.presentation) };
    const request = { prompt: brief.topic, minutes: brief.minutes, brief, earlier: await earlierVideos(brief.buildsOn) };
    const approach = loaded.approach && { name: loaded.approach.name, medium: loaded.approach.medium };
    const messages: ChatMessage[] = [{ role: 'system', content: system }, { role: 'user', content: graph ? graphRewritePrompt({ ...request, approach }, doc, index, note) : rewritePrompt(request, doc, index, note) }];
    let cost = 0;
    try {
      for (let attempt = 0; ; attempt++) {
        const reply = await client.chat({ model, messages, temperature: 0.7, numCtx: planTokens(request.minutes) + 8_768, numPredict: 8_000, research: !!doc.brief?.research });
        cost += reply.cost ?? 0;
        let errors: string[];
        try {
          const { scene, errors: wrong } = (graph ? normalizeGraphScene : normalizeScene)(extractJson(reply.content), doc, index);
          if (scene) {
            const edit: Rewrite['edit'] = {
              title: scene.title, narration: scene.narration, beats: scene.beats ?? [], type: scene.type ?? [], sfx: scene.sfx ?? [],
              motion: scene.motion, composition: scene.composition, keep: scene.keep ?? [], duration: durationOf(scene),
              purpose: scene.purpose ?? '', assumes: scene.assumes ?? [], establishes: scene.establishes ?? [], link: scene.link ?? '',
              ...(scene.draft && { script: scriptOf(scene), nodes: scene.draft.nodes, dim: scene.draft.dim ?? '2d' }),
            };
            const guidance: GuidanceStamp = { prompt, hash, cards, engine, model, ...(effort && { effort }), at: Date.now(), ...(cost && { cost }) };
            return { board, scene: sceneId, revision: doc.review?.revision ?? 0, note, guidance, edit, ...(cost && { cost }) };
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

/** Where a board's preparation waits to be kept: a proposal, so it lives with the renders, not the board. */
const preparationPath = (board: string) => path.join(RENDERS_DIR, 'review', board, 'preparation.json');
const preparing = new Set<string>();

/** The preparation proposed for a board and not kept or discarded yet, or null. */
export async function readPreparationProposal(board: string): Promise<Preparation | null> {
  try {
    const proposal = JSON.parse(await readFile(preparationPath(board), 'utf8')) as Preparation;
    // The first Step 1 proposal predates ids. Identify it stably without modifying the saved proposal.
    return proposal.id ? proposal : { ...proposal, id: `legacy-${proposal.revision}-${proposal.at}` };
  } catch { return null; }
}

/**
 * A board planned before v5, prepared for review and direction by the engine that planned it, with today's
 * guidance: entities, scene links, anchors and pause reasons, proposed against the revision it is at. Saved as a
 * proposal; nothing on the board changes until it is kept.
 */
export function prepareForReview(board: string): Promise<Preparation> {
  if (preparing.has(board)) return Promise.reject(fail(409, 'This plan is already being prepared. Wait for it.'));
  preparing.add(board);
  return hold((async () => {
    const doc = await readStoryboard(board);
    const { system, hash, cards, prompt } = await loadGuidance();
    const engine = (doc.guidance?.engine ?? 'claude') as ShotEngine, model = doc.guidance?.model ?? 'opus';
    const effort = doc.guidance?.effort ?? (engine === 'ollama' ? undefined : 'medium');
    const client = clientFor(engine, effort);
    const request = doc.brief
      ? { prompt: doc.brief.topic, minutes: doc.brief.minutes, brief: doc.brief, earlier: await earlierVideos(doc.brief.buildsOn) }
      : { prompt: doc.title, minutes: Math.max(1, Math.round(doc.duration / 60)) };
    const messages: ChatMessage[] = [{ role: 'system', content: system }, { role: 'user', content: preparePrompt(request, doc) }];
    let cost = 0;
    try {
      for (let attempt = 0; ; attempt++) {
        const reply = await client.chat({ model, messages, temperature: 0.4, numCtx: 65_536, numPredict: 16_000 });
        cost += reply.cost ?? 0;
        let errors: string[];
        try {
          const read = readPreparation(extractJson(reply.content), doc);
          if (read.entities && read.scenes) {
            const guidance: GuidanceStamp = { prompt, hash, cards, engine, model, ...(effort && { effort }), at: Date.now(), ...(cost && { cost }) };
            const proposal: Preparation = { id: randomUUID(), board, revision: doc.review?.revision ?? 0, at: Date.now(), entities: read.entities, scenes: read.scenes, guidance, ...(cost && { cost }) };
            // In the board's queue, so it cannot land between a keep's check of the proposal and its removal.
            await serially(board, async () => {
              await mkdir(path.dirname(preparationPath(board)), { recursive: true });
              await writeFile(preparationPath(board), `${JSON.stringify(proposal, null, 2)}\n`);
            });
            return proposal;
          }
          errors = read.errors;
        } catch (e) { errors = [(e as Error).message]; }
        if (attempt >= 1) throw fail(422, `The preparation could not be used: ${errors.slice(0, 4).join(' ')}`);
        messages.push({ role: 'assistant', content: reply.content }, { role: 'user', content: `That could not be used:\n${errors.slice(0, 16).map(e => `- ${e}`).join('\n')}\n\nReply with the whole corrected JSON object, nothing else.` });
      }
    } catch (e) {
      const err = e as Error & { status?: number };
      throw Object.assign(new Error(explainFailure(err.message)), { status: err.status ?? 502 });
    }
  })()).finally(() => preparing.delete(board));
}

/** Keep the proposed preparation as one revision (author "review"), if the plan is still at the revision it was made on. */
export function acceptPreparation(board: string, revision: number, proposalId: string) {
  return serially(board, async () => {
    if (preparing.has(board)) throw fail(409, 'A new preparation is still being written. Wait for it, then review that proposal.');
    const proposal = await readPreparationProposal(board);
    if (!proposal || proposal.board !== board) throw fail(404, 'There is no preparation to keep. Prepare the plan first.');
    if (proposal.id !== proposalId) throw fail(409, 'This is not the preparation currently waiting to be kept. Review the newer proposal first.');
    let before: StoryboardDoc | null = null;
    const saved = await updateStoryboard(board, doc => {
      if (!doc) throw fail(404, `No storyboard "${board}".`);
      const now = doc.review?.revision ?? 0;
      if (proposal.revision !== now) throw fail(409, `The plan has changed since this preparation was proposed (it was made on revision ${proposal.revision}; the plan is at ${now}). Prepare it again.`);
      if (revision !== now) throw fail(409, `The plan is at revision ${now}, not ${revision} as this page shows it. Reload, look at the preparation again, then keep it.`);
      before = doc;
      return { ...applyPreparation(doc, proposal), review: { findings: [], ...doc.review, revision: now + 1 } };
    });
    const was = before as unknown as StoryboardDoc, n = saved.doc.review!.revision;
    if (!(await readRevisions(board)).revisions.length) await startRevisions(board, was.scenes, 'import', was.guidance);
    const changes = planChanges(was, saved.doc);
    await append(board, {
      n, parent: n - 1, at: Date.now(), author: 'review', note: 'Prepared for review: entities, scene links, the parts beats land with, and pause reasons.',
      scenes: [...new Set(changes.map(c => c.scene))], changes, guidance: proposal.guidance,
    });
    await rm(preparationPath(board), { force: true });
    return saved.doc;
  });
}

export function discardPreparation(board: string, proposalId: string) {
  return serially(board, async () => {
    if (preparing.has(board)) throw fail(409, 'A new preparation is still being written. Wait for it, then review that proposal.');
    const proposal = await readPreparationProposal(board);
    if (!proposal) return;
    if (proposal.id !== proposalId) throw fail(409, 'This is not the preparation currently waiting to be discarded. Review the newer proposal first.');
    await rm(preparationPath(board), { force: true });
  });
}

/** A change to a board's findings: one added, one settled or reopened, one removed. */
export interface FindingChange {
  add?: { kind: FindingKind; text: string; misconception?: number; addressed?: boolean; scenes?: string[]; anchor?: FindingAnchor; shorten?: ShortenAsk; reword?: RewordAsk };
  reply?: { id: string; text: string };
  /** A reply taken off again (a chat's answer taken back). */
  unreply?: { id: string; reply: string };
  /** An open shorten comment given a new length (dragged again in the Editor), and its words for it. */
  retarget?: { id: string; seconds: number; text?: string };
  /** Written by a guest through an invite (tools/vite-share.ts): their name and the invite, kept on what is added. */
  guest?: { by: string; invite?: string };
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
      const sections: CommentSection[] = ['scene', 'role', 'narration', 'visuals', 'onScreen', 'keep'];
      if (a.anchor !== undefined && (!a.scenes?.length || !sections.includes(a.anchor.section)
        || (a.anchor.item !== undefined && !(Number.isInteger(a.anchor.item) && a.anchor.item >= 0))
        || (a.anchor.quote !== undefined && (typeof a.anchor.quote !== 'string' || a.anchor.quote.length > MAX_NOTE_CHARS))
        || (a.anchor.at !== undefined && !(typeof a.anchor.at === 'number' && a.anchor.at >= 0 && a.anchor.at < 36000))
        || (a.anchor.area !== undefined && !isFrameArea(a.anchor.area)))) throw fail(400, 'A comment anchor needs a scene, a known section, and an optional item, quote, moment and part of the frame.');
      // A sentence dragged shorter in the Editor: a spoken part of the comment's one scene, and how long it should run.
      if (a.shorten !== undefined) {
        const scene = a.scenes?.length === 1 ? doc.scenes.find(x => x.id === a.scenes![0]) : undefined;
        if (!scene || a.anchor?.section !== 'narration' || !scene.narration.some(n => n.id === a.shorten!.part && !isPause(n))
          || !(typeof a.shorten.seconds === 'number' && a.shorten.seconds > 0 && a.shorten.seconds < 600)) throw fail(400, 'A shorten comment names one scene, a sentence of its narration and the seconds it should run.');
      }
      // A comment on one sentence in the Editor: a spoken part of the comment's one scene.
      if (a.reword !== undefined) {
        const scene = a.scenes?.length === 1 ? doc.scenes.find(x => x.id === a.scenes![0]) : undefined;
        if (a.shorten !== undefined || !scene || a.anchor?.section !== 'narration' || typeof a.reword?.part !== 'string' || !scene.narration.some(n => n.id === a.reword!.part && !isPause(n))) throw fail(400, 'A sentence comment names one scene and a sentence of its narration.');
      }
      findings = [...findings, {
        id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, kind: a.kind, text: a.text.trim(), at: Date.now(),
        ...(a.shorten && { shorten: { part: a.shorten.part, seconds: Math.round(a.shorten.seconds * 100) / 100 } }),
        ...(a.reword && { reword: { part: a.reword.part } }),
        ...(a.kind === 'misconception' && { misconception: a.misconception, addressed: a.addressed !== false }),
        ...(a.scenes?.length && { scenes: a.scenes }),
        ...(a.anchor && { anchor: { ...a.anchor, ...(a.anchor.quote?.trim() && { quote: a.anchor.quote.trim() }) } }),
        ...(change.guest && { by: change.guest.by, ...(change.guest.invite && { invite: change.guest.invite }) }),
      }];
    }
    const find = (id: unknown) => { if (!findings.some(f => f.id === id)) throw fail(404, 'That finding is gone. Reload the page.'); return id as string; };
    if (change.reply) {
      const id = find(change.reply.id), text = typeof change.reply.text === 'string' ? change.reply.text.trim() : '';
      if (!text || text.length > MAX_NOTE_CHARS) throw fail(400, `A reply needs text in at most ${MAX_NOTE_CHARS} characters.`);
      findings = findings.map(f => f.id === id ? { ...f, replies: [...(f.replies ?? []), { id: randomUUID(), text, at: Date.now(), ...(change.guest && { by: change.guest.by, ...(change.guest.invite && { invite: change.guest.invite }) }) }] } : f);
    }
    if (change.unreply) {
      const id = find(change.unreply.id), reply = change.unreply.reply;
      findings = findings.map(f => f.id === id ? { ...f, replies: (f.replies ?? []).filter(r => r.id !== reply) } : f);
    }
    if (change.retarget) {
      const id = find(change.retarget.id), seconds = change.retarget.seconds, text = typeof change.retarget.text === 'string' ? change.retarget.text.trim() : '';
      if (!findings.find(f => f.id === id)?.shorten || !(typeof seconds === 'number' && seconds > 0 && seconds < 600) || text.length > MAX_NOTE_CHARS) throw fail(400, 'Give a shorten comment its new seconds, and its words in at most the comment length.');
      findings = findings.map(f => f.id === id ? { ...f, shorten: { ...f.shorten!, seconds: Math.round(seconds * 100) / 100 }, ...(text && { text }) } : f);
    }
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
