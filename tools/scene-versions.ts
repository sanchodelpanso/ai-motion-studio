// Versions of a stretch of a board's video (src/storyboard/versions.ts): written by a model from the creator's
// directions, one call a version (each sees the versions before it, so it takes another way, and a whole video fits
// in one reply), with the planner's instructions and today's guidance; then played one at a time in their place in
// the whole video, and one kept. Writing versions, dropping one that waits or renaming one changes only the set
// beside the plan. Playing one changes the plan's scenes, so it is one revision of it (author "creator"), refused
// when the page showed an older revision, like any edit.
import type { ChatMessage } from '../src/agents/ollama.ts';
import { CODEX_DEFAULT_MODEL } from '../src/agents/codex.ts';
import { isClaude } from '../src/agents/engines.ts';
import type { ShotEngine } from '../src/storyboard/api.ts';
import { planChanges } from '../src/storyboard/edit.ts';
import { extractJson, planTokens } from '../src/storyboard/generate.ts';
import { MAX_NOTE_CHARS, durationOf, type GuidanceStamp, type StoryboardDoc } from '../src/storyboard/types.ts';
import { MAX_WRITTEN, addVersions, dropVersion, keepVersion, playVersion, readVersion, removeSet, renameVersion, sceneIds, spanOf, stretchTitle, versionPrompt, type NewVersion, type VersionsRun, type VersionsStatus } from '../src/storyboard/versions.ts';
import { during } from './activity.ts';
import { hold } from './busy.ts';
import { earlierVideos, guidanceFor } from './learning.ts';
import { fullSource } from './board-sources.ts';
import { explainFailure } from './limits.ts';
import { append, clientFor, readRevisions, serially, startRevisions } from './plan-review.ts';
import { readStoryboard, updateStoryboard } from './storyboard-store.ts';
import { fail } from './http.ts';

const running = new Set<string>();
const failed = new Map<string, { at: number; error: string }>();
const wrote = new Map<string, { at: number; set: string; count: number }>();

export function versionsStatus(board: string): VersionsStatus {
  const f = failed.get(board), w = wrote.get(board);
  return { writing: running.has(board), ...(f && { failed: f }), ...(w && { wrote: w }) };
}

/** The engine it runs on: the one asked for, else the one that planned the board, as it planned it. */
function engineFor(doc: StoryboardDoc, run: Pick<VersionsRun, 'engine' | 'model' | 'effort'>): { engine: ShotEngine; model: string; effort: string } {
  const planned = ['claude', 'codex', 'gemini'].includes(doc.guidance?.engine ?? '') ? doc.guidance!.engine as ShotEngine : 'claude';
  const engine = run.engine ?? planned, same = engine === doc.guidance?.engine;
  return {
    engine,
    model: run.model ?? (same ? doc.guidance?.model : undefined) ?? (isClaude(engine) ? 'opus' : CODEX_DEFAULT_MODEL),
    effort: run.effort ?? (same ? doc.guidance?.effort : undefined) ?? 'medium',
  };
}

/** The stretch from scene `from` to scene `to` as indices, or why it is not one. */
function stretchOf(doc: StoryboardDoc, run: Pick<VersionsRun, 'from' | 'to'>) {
  const from = doc.scenes.findIndex(s => s.id === run.from), to = doc.scenes.findIndex(s => s.id === run.to);
  if (from < 0 || to < 0) throw fail(404, `No scene "${from < 0 ? run.from : run.to}" in "${doc.id}".`);
  if (from > to) throw fail(400, 'The stretch starts before it ends: give its first scene, then its last.');
  return { from, to };
}

/** Write the versions and add them to the board, waiting for it: the page starts it with startVersions. */
export function writeVersions(board: string, run: VersionsRun): Promise<StoryboardDoc> {
  const n = run.directions.length;
  return during(board, `Writing ${n} version${n === 1 ? '' : 's'} of a stretch of the video`, async () => {
    const doc = await readStoryboard(board), { from, to } = stretchOf(doc, run), ids = doc.scenes.slice(from, to + 1).map(s => s.id);
    const loaded = await guidanceFor(doc), { system, hash, cards, prompt } = loaded;
    const { engine, model, effort } = engineFor(doc, run);
    const client = clientFor(engine, effort);
    const brief = doc.brief && { ...doc.brief, presentation: await fullSource(doc.brief.presentation) };
    const approach = loaded.approach && { name: loaded.approach.name, medium: loaded.approach.medium };
    const request = brief
      ? { prompt: brief.topic, minutes: brief.minutes, brief, earlier: await earlierVideos(brief.buildsOn), ...(approach && { approach }) }
      : { prompt: doc.title, minutes: Math.max(1, Math.round(doc.duration / 60)), ...(approach && { approach }) };
    // The versions the stretch has already, so each new one takes another way.
    const set = (doc.versions ?? []).find(s => { const span = spanOf(doc, s); return span?.from === from && span.to === to; });
    const others = set?.versions.map(v => ({ label: v.label, ...(v.note && { note: v.note }) })) ?? [];
    const seconds = doc.scenes.slice(from, to + 1).reduce((t, s) => t + durationOf(s), 0), minutes = Math.max(1, Math.ceil(seconds / 60));
    const taken = sceneIds(doc), written: NewVersion[] = [];
    try {
      for (const direction of run.directions) {
        const messages: ChatMessage[] = [{ role: 'system', content: system }, { role: 'user', content: versionPrompt(request, doc, from, to, { direction, others: [...others, ...written] }) }];
        let cost = 0;
        for (let attempt = 0; ; attempt++) {
          const reply = await client.chat({ model, messages, temperature: 0.8, numCtx: planTokens(request.minutes) + planTokens(minutes) + 16_384, numPredict: Math.max(8_000, planTokens(minutes)), research: !!doc.brief?.research });
          cost += reply.cost ?? 0;
          let errors: string[];
          try {
            const read = readVersion(extractJson(reply.content), doc, from, taken);
            if (read.version) {
              read.version.scenes.forEach(s => taken.add(s.id));
              const guidance: GuidanceStamp = { prompt, hash, cards, engine, model, effort, at: Date.now(), ...(cost && { cost }) };
              written.push({ ...read.version, author: 'versions', guidance });
              break;
            }
            errors = read.errors;
          } catch (e) { errors = [(e as Error).message]; }
          if (attempt >= 1) throw fail(422, `A version could not be used: ${errors.slice(0, 4).join(' ')}`);
          messages.push({ role: 'assistant', content: reply.content }, { role: 'user', content: `That could not be used:\n${errors.slice(0, 12).map(e => `- ${e}`).join('\n')}\n\nReply with the whole corrected JSON object, nothing else.` });
        }
      }
    } catch (e) {
      const err = e as Error & { status?: number };
      throw Object.assign(new Error(explainFailure(err.message)), { status: err.status ?? 502 });
    }
    // Saved together, where the stretch is now: the plan may have changed while they were written.
    return serially(board, async () => {
      let added = '';
      const saved = await updateStoryboard(board, now => {
        if (!now) throw fail(404, `No storyboard "${board}".`);
        const at = now.scenes.findIndex(s => s.id === ids[0]);
        if (at < 0 || ids.some((id, k) => now.scenes[at + k]?.id !== id)) throw fail(409, 'The stretch changed while its versions were written. Write them again.');
        const result = addVersions(now, at, at + ids.length - 1, written, { now: Date.now(), ...(run.title?.trim() && { title: run.title }) });
        if (!result.doc) throw fail(409, result.error!);
        added = result.set!.id;
        return result.doc;
      });
      wrote.set(board, { at: Date.now(), set: added, count: written.length });
      return saved.doc;
    });
  });
}

/** Start writing versions without waiting: the page polls versionsStatus. */
export async function startVersions(board: string, run: VersionsRun): Promise<{ started: true; title: string }> {
  if (running.has(board)) throw fail(409, 'Versions are already being written for this storyboard. Wait for them.');
  if (!Array.isArray(run.directions) || !run.directions.length || run.directions.length > MAX_WRITTEN
    || !run.directions.every(d => typeof d === 'string' && d.trim() && d.length <= MAX_NOTE_CHARS)) throw fail(400, `Give one to ${MAX_WRITTEN} directions, each what a version tries in at most ${MAX_NOTE_CHARS} characters.`);
  const doc = await readStoryboard(board), { from, to } = stretchOf(doc, run);
  running.add(board);
  failed.delete(board);
  hold(writeVersions(board, run)).catch((e: Error) => { failed.set(board, { at: Date.now(), error: e.message }); }).finally(() => running.delete(board));
  return { started: true, title: stretchTitle(doc, from, to) };
}

/**
 * A change to the board's versions, on the revision the page showed: when it changes the plan's scenes (a version
 * played), it is the plan's next revision, logged with what changed.
 */
function changeVersions(board: string, revision: number, change: (doc: StoryboardDoc) => { doc?: StoryboardDoc; error?: string }, note: (doc: StoryboardDoc) => string) {
  return serially(board, async () => {
    let before: StoryboardDoc | null = null, said = '';
    const saved = await updateStoryboard(board, doc => {
      if (!doc) throw fail(404, `No storyboard "${board}".`);
      const now = doc.review?.revision ?? 0;
      if (revision !== now) throw fail(409, `The plan is at revision ${now}, not ${revision} as this page shows it. Reload, then try again.`);
      const result = change(doc);
      if (!result.doc) throw fail(409, result.error ?? 'That could not be done.');
      if (!planChanges(doc, result.doc).length) return result.doc;
      before = doc;
      said = note(doc);
      return { ...result.doc, review: { findings: [], ...doc.review, revision: now + 1 } };
    });
    const was = before as StoryboardDoc | null;
    if (was) {
      const n = saved.doc.review!.revision, changes = planChanges(was, saved.doc);
      if (!(await readRevisions(board)).revisions.length) await startRevisions(board, was.scenes, 'import', was.guidance);
      await append(board, { n, parent: n - 1, at: Date.now(), author: 'creator', note: said.slice(0, MAX_NOTE_CHARS), scenes: [...new Set(changes.map(c => c.scene).filter(s => s !== '$board'))], changes });
    }
    return saved.doc;
  });
}

const named = (doc: StoryboardDoc, set: string, version: string) => {
  const s = doc.versions?.find(x => x.id === set), v = s?.versions.find(x => x.id === version);
  return `“${v?.label ?? 'a version'}” of ${s?.title ?? 'a stretch'}`;
};

export const playVersionOn = (board: string, o: { set: string; version: string; revision: number }) =>
  changeVersions(board, o.revision, doc => playVersion(doc, o.set, o.version), doc => `Played version ${named(doc, o.set, o.version)}.`);

export const keepVersionOn = (board: string, o: { set: string; version: string; revision: number }) =>
  changeVersions(board, o.revision, doc => keepVersion(doc, o.set, o.version), doc => `Kept version ${named(doc, o.set, o.version)}; the others were dropped.`);

export const dropVersionOn = (board: string, o: { set: string; version: string; revision: number }) =>
  changeVersions(board, o.revision, doc => dropVersion(doc, o.set, o.version), () => '');

export const renameVersionOn = (board: string, o: { set: string; version: string; label: string; revision: number }) =>
  changeVersions(board, o.revision, doc => renameVersion(doc, o.set, o.version, o.label), () => '');

export const removeVersionsOn = (board: string, o: { set: string; revision: number }) =>
  changeVersions(board, o.revision, doc => doc.versions?.some(s => s.id === o.set) ? { doc: removeSet(doc, o.set) } : { error: 'Those versions are gone. Reload the page.' }, () => '');
