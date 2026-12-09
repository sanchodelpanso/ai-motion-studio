// Reviewing a planned storyboard: edits and rewrites, findings, preparation, the plan regenerated from the
// creator's instructions, versions of a stretch, the visual review of its animatics.
import { startVisualReview, visualReviewStatus, cancelVisualReview } from '../animatic-review.ts';
import type { ShotEngine } from '../../src/storyboard/api.ts';
import { readSceneEdit, sceneEditProblem } from '../../src/storyboard/edit.ts';
import { MAX_NOTE_CHARS } from '../../src/storyboard/types.ts';
import { activityOf, during } from '../activity.ts';
import { sgActivity, sgEnded } from '../vite-sg.ts';
import { shortenSentences } from '../shorten.ts';
import { removeSentences } from '../remove-sentences.ts';
import { resyncBoard, syncScene, type AnchorIn } from '../voice-sync.ts';
import { MAX_EXTRA_CHARS, discardRegeneration, keepRegeneration, regenerationStatus, reviseByHand, startRegeneration, type HandRevision } from '../plan-regenerate.ts';
import { sceneForPrompt } from '../../src/storyboard/generate.ts';
import { dropVersionOn, keepVersionOn, playVersionOn, removeVersionsOn, renameVersionOn, startVersions, versionsStatus } from '../scene-versions.ts';
import { acceptPreparation, changeFindings, discardPreparation, editPlan, prepareForReview, readPreparationProposal, readRevisions, rewriteScene, type FindingChange } from '../plan-review.ts';
import { readStoryboard, storyboardPath } from '../storyboard-store.ts';
import { readBody, reply, type Routes } from '../http.ts';
import { ENGINES } from './common.ts';

/**
 *   POST  /api/storyboards/<name>/edit   {revision, scene, edit, author?, note?}: change one scene of a planned board
 *   POST  /api/storyboards/<name>/notes/<id>/proof  {save?}: the comment's frame beside its picture, checked (tools/note-proof.ts)
 *   POST  /api/storyboards/<name>/notes/<id>/close  {reply}: closed with its proof when the check passes; left open with why when not
 *   POST  /api/storyboards/<name>/rewrite  {scene, note}: that scene rewritten from the note, not saved
 *   GET   /api/storyboards/<name>/revisions  the plan's revision log
 *   GET   /api/storyboards/<name>/activity   everything running for it, and how each kind of work last ended
 *   POST  /api/storyboards/<name>/findings   {add? | resolve? | reopen? | remove?}: the review's findings
 *   POST  /api/storyboards/<name>/shorten    {engine?, model?, effort?} the sentences dragged shorter or commented on in the
 *                                            Editor rewritten and spoken again, on the engine chosen in the top bar
 *   POST  /api/storyboards/<name>/sync     {scene, anchors: [{moment, part, word, edge?, lead?}], drawn?, dry?}: the scene's
 *                                            animations moved onto those words and saved (tools/voice-sync.ts syncScene);
 *                                            {resync: true}: every synced scene that changed since, solved again
 *   POST  /api/storyboards/<name>/remove-sentences  {clips} the sentences of voice-over clips deleted in the Editor taken out
 *                                            of the plan (one revision), the voice laid out again (tools/remove-sentences.ts)
 *   GET   /api/storyboards/<name>/prepare    the preparation proposed and not kept yet ({proposal: … | null})
 *   POST  /api/storyboards/<name>/prepare    a plan from before planning v5 prepared for review: entities, links, anchors
 *   POST  /api/storyboards/<name>/prepare/accept   {revision}: keep it as one revision · /prepare/discard: drop it
 *   GET   /api/storyboards/<name>/regenerate        the plans regenerated, newest first, and whether one is being written
 *   POST  /api/storyboards/<name>/regenerate        RegenerateRun {engine?, model?, effort?, extra?, notes?, chapters?}:
 *                                                   regenerate the plan from extra (the creator's instructions: scenes or chapters split, merged, added, dropped or
 *                                                   moved; chapters: the ids it is held to, the rest sent in outline) (202; saved
 *                                                   as a proposal) · …/regenerate/keep {proposal, revision}: keep it as one
 *                                                   revision · …/regenerate/discard {proposal}
 *   POST  /api/storyboards/<name>/revise          HandRevision {revision, note, drop?, move?: [{scene, after}],
 *                                                   change?: {<scene id>: fields}, add?: [{after, scene}]}: change the
 *                                                   plan's shape by hand, no model run, kept at once as one revision:
 *                                                   scenes dropped, moved, added or rewritten (fields in the planner's
 *                                                   form, as GET …/plan-form/<scene> shows them); changed scenes keep
 *                                                   the time beyond their words, new ones are timed by their words. One
 *                                                   field alone (a link, a beat's words) goes through …/edit, which
 *                                                   keeps the timing
 *   GET   /api/storyboards/<name>/plan-form/<scene>  the scene in the planner's form, to rewrite for …/revise
 *   GET   /api/storyboards/<name>/versions          whether versions of a stretch are being written, and how the last run ended
 *   POST  /api/storyboards/<name>/versions/write    VersionsRun {from, to, directions, title?, engine?, model?, effort?}:
 *                                                   write one version of the stretch per direction (202; the page polls)
 *   POST  /api/storyboards/<name>/versions/play     {set, version, revision}: play a version in its place (a revision)
 *                                                   · …/keep the same: keep it, drop the others · …/drop {set, version,
 *                                                   revision}: drop one that waits · …/rename {…, label} · …/remove {set, revision}
 */
export const reviewRoutes: Routes = async (req, res, url, query) => {
  const form = /^\/api\/storyboards\/([^/]+)\/plan-form\/([^/]+)$/.exec(url);
  if (form && req.method === 'GET') {
    const doc = await readStoryboard(decodeURIComponent(form[1])), s = doc.scenes.find(x => x.id === decodeURIComponent(form[2]));
    return s ? reply(res, 200, sceneForPrompt(s)) : reply(res, 404, { error: `No scene "${form[2]}".` });
  }
  // a comment's fix held up to its picture (tools/note-proof.ts): proof {save?} draws it (and checks it, saving both onto
  // a closed comment); close {reply} closes it only when the check passes
  const proof = /^\/api\/storyboards\/([^/]+)\/notes\/([a-z0-9]{1,24})\/(proof|close)$/.exec(url);
  if (proof && req.method === 'POST') {
    const name = decodeURIComponent(proof[1]), id = proof[2], body = JSON.parse(await readBody(req) || '{}') as { reply?: string; save?: boolean };
    const { closeNote, proveNote } = await import('../note-proof.ts');
    if (proof[3] === 'close') {
      if (typeof body.reply !== 'string' || !body.reply.trim()) return reply(res, 400, { error: 'Say what changed: reply.' });
      return reply(res, 200, await closeNote(name, id, body.reply));
    }
    const p = await proveNote(name, id, { check: true });
    if (body.save) {
      const n = (await readStoryboard(name)).sequence?.notes?.find(x => x.id === id || String(x.n) === id);
      if (n?.done) await fetch(`http://127.0.0.1:${(await import('../api-process.ts')).API_PORT}/api/storyboards/${encodeURIComponent(name)}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ notes: { change: { [n.id]: { done: { ...n.done, proof: p.proof, check: p.check } } } } }) });
    }
    return reply(res, 200, p);
  }
  const sub = /^\/api\/storyboards\/([^/]+)\/(visual-review|visual-review\/cancel|edit|revise|rewrite|revisions|activity|findings|shorten|sync|remove-sentences|accept|prepare|prepare\/accept|prepare\/discard|regenerate|regenerate\/keep|regenerate\/discard|versions|versions\/write|versions\/play|versions\/keep|versions\/drop|versions\/rename|versions\/remove)$/.exec(url);
  if (sub) {
    const name = decodeURIComponent(sub[1]), what = sub[2];
    if (what === 'visual-review' && req.method === 'GET') return reply(res, 200, await visualReviewStatus(name));
    if (what === 'revisions' && req.method === 'GET') { storyboardPath(name); return reply(res, 200, await readRevisions(name)); }
    if (what === 'activity' && req.method === 'GET') {
      // A look being rewritten as a scene graph belongs to no storyboard: every storyboard's status shows it.
      const own = activityOf(name), [rewriting, rewritten] = await Promise.all([sgActivity(), sgEnded()]);
      return reply(res, 200, { running: [...own.running, ...rewriting], finished: [...own.finished, ...rewritten].sort((x, y) => y.finished! - x.finished!) });
    }
    if (what === 'prepare' && req.method === 'GET') { storyboardPath(name); return reply(res, 200, { proposal: await readPreparationProposal(name) }); }
    if (what === 'regenerate' && req.method === 'GET') { storyboardPath(name); return reply(res, 200, await regenerationStatus(name)); }
    if (what === 'versions' && req.method === 'GET') { storyboardPath(name); return reply(res, 200, versionsStatus(name)); }
    if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' });
    if (what === 'visual-review/cancel') return reply(res, 200, cancelVisualReview(name));
    const body = JSON.parse(await readBody(req)) as Record<string, unknown>;
    if (what === 'visual-review') return reply(res, 202, await startVisualReview(name, body));
    if (what === 'edit') {
      const edit = readSceneEdit(body.edit);
      if (!edit) return reply(res, 400, { error: sceneEditProblem(body.edit) });
      if (typeof body.scene !== 'string' || !Number.isInteger(body.revision)) return reply(res, 400, { error: 'An edit is {revision, scene, edit}.' });
      if (body.note !== undefined && (typeof body.note !== 'string' || body.note.length > MAX_NOTE_CHARS)) return reply(res, 400, { error: `Say why in at most ${MAX_NOTE_CHARS} characters.` });
      return reply(res, 200, await editPlan(name, {
        parent: body.revision as number, scene: body.scene, edit, author: body.author === 'rewrite' ? 'rewrite' : 'creator',
        ...(typeof body.note === 'string' && { note: body.note }),
        ...(body.author === 'rewrite' && { rewrite: body.rewrite }),
      }));
    }
    if (what === 'rewrite') {
      if (typeof body.scene !== 'string' || typeof body.note !== 'string' || !body.note.trim() || body.note.length > MAX_NOTE_CHARS) return reply(res, 400, { error: `Say which scene, and what to change in at most ${MAX_NOTE_CHARS} characters.` });
      return reply(res, 200, await during(name, 'Rewriting a scene from a note', () => rewriteScene(name, body.scene as string, body.note as string)));
    }
    if (what === 'findings') {
      // A guest's name is set by the share API alone (tools/vite-share.ts).
      const { guest: _, ...change } = body as FindingChange;
      return reply(res, 200, await changeFindings(name, change));
    }
    if (what === 'shorten') {
      if (body.engine !== undefined && (!ENGINES.includes(body.engine as ShotEngine) || typeof body.model !== 'string' || !body.model)) return reply(res, 400, { error: 'Choose an engine (ollama, claude, codex or gemini) and a model.' });
      return reply(res, 200, await shortenSentences(name, body.engine === undefined ? undefined : { engine: body.engine as ShotEngine, model: body.model as string, ...(typeof body.effort === 'string' && body.effort && { effort: body.effort }) }));
    }
    if (what === 'sync') {
      const { scene, anchors, drawn, dry } = body as { scene?: unknown; anchors?: unknown; drawn?: unknown; dry?: unknown };
      // Every synced scene whose voice, drawing or clock changed since it was solved, solved again (after a shared edit).
      if (body.resync === true) return reply(res, 200, await resyncBoard(name));
      const ok = (a: Record<string, unknown>) => a && typeof a.moment === 'string' && /^m\d+$/.test(a.moment) && typeof a.part === 'string' && Number.isInteger(a.word)
        && (a.edge === undefined || a.edge === 'start' || a.edge === 'end') && (a.lead === undefined || (typeof a.lead === 'number' && a.lead >= 0 && a.lead <= 1));
      if (typeof scene !== 'string' || !Array.isArray(anchors) || anchors.length > 200 || !anchors.every(ok)) return reply(res, 400, { error: 'A sync is {scene, anchors: [{moment: "m<ms>", part, word, edge?, lead?}], drawn?, dry?}.' });
      if (drawn !== undefined && !(typeof drawn === 'number' && drawn > 0 && drawn < 600)) return reply(res, 400, { error: 'drawn is the drawing\'s length in seconds.' });
      return reply(res, 200, await syncScene(name, scene, anchors as AnchorIn[], { ...(typeof drawn === 'number' && { drawn }), dry: dry === true }));
    }
    if (what === 'remove-sentences') {
      if (!Array.isArray(body.clips) || !body.clips.length || body.clips.length > 200 || !body.clips.every(c => typeof c === 'string')) return reply(res, 400, { error: 'Say which sentences: {clips: ["<scene>__<part>", …]}.' });
      return reply(res, 200, await removeSentences(name, body.clips as string[]));
    }
    if (what === 'prepare') return reply(res, 200, await during(name, 'Preparing the plan for review', () => prepareForReview(name)));
    if (what === 'regenerate') {
      const engine = body.engine === undefined ? undefined : (['claude', 'codex', 'gemini'] as const).find(e => e === body.engine);
      if (body.engine !== undefined && !engine) return reply(res, 400, { error: 'Regenerate on claude or codex.' });
      if ([body.model, body.effort, body.extra].some(v => v !== undefined && typeof v !== 'string')) return reply(res, 400, { error: 'model, effort and extra are strings.' });
      if (typeof body.extra === 'string' && body.extra.length > MAX_EXTRA_CHARS) return reply(res, 400, { error: `Say what else to change in at most ${MAX_EXTRA_CHARS} characters.` });
      if (body.notes !== undefined && typeof body.notes !== 'boolean') return reply(res, 400, { error: 'notes is true or false.' });
      if (body.chapters !== undefined && !(Array.isArray(body.chapters) && body.chapters.every((c: unknown) => typeof c === 'string'))) return reply(res, 400, { error: 'chapters is a list of chapter ids.' });
      storyboardPath(name);
      await startRegeneration(name, { ...(engine && { engine }), ...(typeof body.model === 'string' && { model: body.model }), ...(typeof body.effort === 'string' && { effort: body.effort }), ...(typeof body.extra === 'string' && { extra: body.extra }), ...(body.notes === false && { notes: false }), ...(Array.isArray(body.chapters) && body.chapters.length > 0 && { chapters: body.chapters as string[] }) });
      return reply(res, 202, { started: true });
    }
    if (what === 'versions/write') {
      const engine = body.engine === undefined ? undefined : (['claude', 'codex', 'gemini'] as const).find(e => e === body.engine);
      if (body.engine !== undefined && !engine) return reply(res, 400, { error: 'Write versions on claude, codex or gemini.' });
      if (typeof body.from !== 'string' || typeof body.to !== 'string' || !Array.isArray(body.directions)) return reply(res, 400, { error: 'Say the stretch by its first and last scene (from, to), and a direction for each version.' });
      if ([body.model, body.effort, body.title].some(v => v !== undefined && typeof v !== 'string')) return reply(res, 400, { error: 'model, effort and title are strings.' });
      return reply(res, 202, await startVersions(name, {
        from: body.from, to: body.to, directions: body.directions as string[],
        ...(typeof body.title === 'string' && { title: body.title }), ...(engine && { engine }),
        ...(typeof body.model === 'string' && { model: body.model }), ...(typeof body.effort === 'string' && { effort: body.effort }),
      }));
    }
    if (what === 'versions/play' || what === 'versions/keep' || what === 'versions/drop' || what === 'versions/rename' || what === 'versions/remove') {
      if (typeof body.set !== 'string' || !Number.isInteger(body.revision) || (what !== 'versions/remove' && typeof body.version !== 'string')) return reply(res, 400, { error: 'Say which versions (set) and version, and the revision you saw them at.' });
      const o = { set: body.set, version: body.version as string, revision: body.revision as number };
      if (what === 'versions/play') return reply(res, 200, await playVersionOn(name, o));
      if (what === 'versions/keep') return reply(res, 200, await keepVersionOn(name, o));
      if (what === 'versions/drop') return reply(res, 200, await dropVersionOn(name, o));
      if (what === 'versions/remove') return reply(res, 200, await removeVersionsOn(name, o));
      if (typeof body.label !== 'string') return reply(res, 400, { error: 'Give the version its new name.' });
      return reply(res, 200, await renameVersionOn(name, { ...o, label: body.label }));
    }
    if (what === 'revise') {
      const r = body as Partial<HandRevision>, ids = (v: unknown) => Array.isArray(v) && v.every(x => typeof x === 'string');
      const after = (v: unknown) => v === null || typeof v === 'string';
      if (!Number.isInteger(r.revision) || typeof r.note !== 'string' || !r.note.trim() || r.note.length > 600
        || (r.drop !== undefined && !ids(r.drop))
        || (r.move !== undefined && !(Array.isArray(r.move) && r.move.every(m => m && typeof m.scene === 'string' && after(m.after))))
        || (r.change !== undefined && !(r.change && typeof r.change === 'object' && !Array.isArray(r.change) && Object.values(r.change).every(f => f && typeof f === 'object' && !Array.isArray(f))))
        || (r.add !== undefined && !(Array.isArray(r.add) && r.add.every(a => a && after(a.after) && a.scene && typeof a.scene === 'object' && typeof (a.scene as { id?: unknown }).id === 'string')))
        || !(r.drop?.length || r.move?.length || Object.keys(r.change ?? {}).length || r.add?.length)) {
        return reply(res, 400, { error: 'A hand revision is {revision, note (at most 600 characters), drop?: [ids], move?: [{scene, after: id | null}], change?: {<id>: fields}, add?: [{after: id | null, scene: {id, …}}]}, with at least one change.' });
      }
      return reply(res, 200, await reviseByHand(name, r as HandRevision));
    }
    if (what === 'regenerate/keep') {
      if (typeof body.proposal !== 'string' || !Number.isInteger(body.revision)) return reply(res, 400, { error: 'Say which regenerated plan, and the revision you reviewed it at.' });
      return reply(res, 200, await keepRegeneration(name, body.proposal, body.revision as number));
    }
    if (what === 'regenerate/discard') {
      if (typeof body.proposal !== 'string') return reply(res, 400, { error: 'Say which regenerated plan.' });
      await discardRegeneration(name, body.proposal); return reply(res, 200, { ok: true });
    }
    if (what === 'prepare/discard') {
      if (typeof body.proposal !== 'string') return reply(res, 400, { error: 'Say which preparation you reviewed.' });
      await discardPreparation(name, body.proposal); return reply(res, 200, { ok: true });
    }
    if (what === 'prepare/accept') {
      if (!Number.isInteger(body.revision) || typeof body.proposal !== 'string') return reply(res, 400, { error: 'Say which revision and preparation you reviewed.' });
      return reply(res, 200, await acceptPreparation(name, body.revision as number, body.proposal));
    }
  }
  return false;
};
