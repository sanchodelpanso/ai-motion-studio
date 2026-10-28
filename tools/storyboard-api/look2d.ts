// The video in a look, in 2D: tries, drawing more scenes, connecting them, and the one it is produced in.
import { LOOK2D_AGENTS, LOOK2D_PARTS, MAX_LOOK2D_FRAMES, MAX_SEQUENCE_FRAME_CHARS, type Look2DRequest, type ShotEngine } from '../../src/storyboard/api.ts';
import { MAX_LOOK_PICKS, earlierDrawings } from '../../src/storyboard/types.ts';
import { cancelLook2DJob, clearLook2DScenes, markLook2DCurrent, composeLook2D, compactShared, editLook2DSceneCode, editLook2DShared, editLook2DStyle, setLook2DFromStills, setSceneLook, deleteLook2D, discardLook2DRun, look2DJobStatus, pauseLook2DJob, putBackClearedScene, restoreLook2DScene, restoreLook2DStyle, resumeLook2DJob, startLook2DJob, useLook2D, useSketchForScene } from '../look2d-job.ts';
import { sketchCode } from '../chat/index.ts';
import { stillsCode } from '../stills-store.ts';
import { recordOutcome } from '../training-log.ts';
import { readStoryboard } from '../storyboard-store.ts';
import { readBody, reply, type Routes } from '../http.ts';
import { ENGINES, PICTURE } from './common.ts';
import { agentTool, definitions } from '../look2d/agent.ts';
import { warmCaches } from '../look2d/cache.ts';
import { reportOf, runsOf } from '../agent-profile.ts';

/**
 *   POST  /api/storyboards/<name>/look2d     Look2DRequest: try a look in 2D, draw more scenes in one, or connect them
 *   GET   /api/storyboards/<name>/look2d/status, POST …/look2d/cancel
 *   POST  /api/storyboards/<name>/look2d/agent    {run, session, tool, args}: one tool call of a run's drawing agent (mcp/scene-server.ts)
 *   POST  /api/storyboards/<name>/look2d/pause    the calls in hand finish, nothing new starts; …/look2d/resume
 *                                            {engine?, model?, effort?} carries on the run that ended with work left
 *                                            (paused, stopped, out of allowance, cut off); …/look2d/discard forgets it
 *   POST  /api/storyboards/<name>/look2d/use      {look}: produce the video in that 2D look ({} for none)
 *   POST  /api/storyboards/<name>/look2d/scene-look {scene, look}: draw, play and export a scene in another 2D look (null: the video's)
 *   POST  /api/storyboards/<name>/look2d/compose  {roles: {ground, things, type, motion}}: combine 2D looks by role into a new one
 *   POST  /api/storyboards/<name>/look2d/delete   {look}; …/look2d/restore {look, scene, index?}: put back one of a scene's
 *                                                 earlier drawings (0: the newest)
 *   GET   /api/storyboards/<name>/look2d/earlier?look&scene&index  {code, at}: one of a scene's earlier drawings (0: the
 *                                                 newest); boards come without their code (tools/http.ts)
 *   POST  /api/storyboards/<name>/look2d/from-sketch {look, scene, asset} or {look, scene, stills: true}: a sketch the
 *                                                 chat drew (an asset), or the code the chat drew the scene's stills
 *                                                 from, becomes the scene's drawing as it is, its code unchanged; the
 *                                                 one it replaces is kept
 *   POST  /api/storyboards/<name>/look2d/restore-style {look, index?}: put back one of the look's earlier styles
 *   POST  /api/storyboards/<name>/look2d/from-stills {look, on}: draw the look's scenes from the stills (on: true, the
 *                                                 mock's layout) or from the director's staging (on: false, staging
 *                                                 "free", where the direction's camera, carry-overs and cuts reach the
 *                                                 drawings); scenes drawn already keep their drawing
 *   POST  /api/storyboards/<name>/look2d/clear    {look, scenes}: set drawings aside so the scenes are drawn from scratch;
 *                                                 …/look2d/put-back-cleared {look, scene} puts one back
 *   POST  /api/storyboards/<name>/look2d/current  {look, scenes}: keep the scenes' drawings as they are for the plan as
 *                                                 it is now: stamped as drawn for it, so they stop reading as changed
 *   POST  /api/storyboards/<name>/look2d/style    {look, change, edits: [{find, replace}] | style}: change the look's
 *                                                 style by hand, no model run: each find copied exactly and found once,
 *                                                 or the whole style. It must run, and run every scene drawn in the
 *                                                 look; the style it replaces is kept (…/restore-style puts it back)
 *   POST  /api/storyboards/<name>/look2d/code     {look, scene, edits: [{find, replace}] | code, cut?, notes?, change?}:
 *                                                 change a scene's drawing by hand, no model run; it must run on the
 *                                                 look's style; the drawing it replaces is kept (…/restore puts it
 *                                                 back). cut: true when it now opens on the scene before (connected),
 *                                                 false when not; left out, edits keep what was so and whole code is
 *                                                 not connected. notes: the comments it carries out (numbers or ids), marked
 *                                                 done with change (what it did; cut to 400 characters). Answers
 *                                                 {doc, warnings, missed?}, what a run would have sent it back on;
 *                                                 an edit whose find is missing is left out (missed says why) while
 *                                                 the others still run. Each copy of shared code in it is folded to
 *                                                 one line for edits, and is the shared code as it is
 *   POST  /api/storyboards/<name>/look2d/shared   {look, id, change, edits | code, about?, join?: [{scene, from?, to?}]}:
 *                                                 code several scenes draw with, kept once (src/storyboard/shared-code.ts):
 *                                                 make it or change it, and put scenes on it (join: their own copy, the
 *                                                 lines from … to, replaced by it). Every scene on it gets the change;
 *                                                 one it breaks refuses it. Answers {doc, scenes} (the scenes changed).
 *                                                 A scene it only syncs keeps no earlier drawing: the shared code keeps
 *                                                 its own. {look, id, compact: true} drops the earlier drawings of its
 *                                                 scenes that differ only in its copy: {doc, dropped}
 *   GET   /api/storyboards/<name>/look2d/helpers/<look>  the names a look's style defines (P, LOOK and its helpers);
 *                                                 …/helpers/<look>/<helper> one of them as code, to copy a find from for …/style
 *   GET   /api/storyboards/<name>/look2d/traces   the agent runs drawn for it, newest first: mode, model, scenes, time, cost
 *   GET   /api/storyboards/<name>/look2d/traces/<run>  {run, report}: why that run took what it took: per session its
 *                                                 tokens, calls, time in tools against the model, what failed or was
 *                                                 wasted, and per scene its time, drafts and the warning it was sent
 *                                                 back on again and again
 */
/** A note kept with a hand edit, cut to 400 characters at a word if it runs long. */
const clipNote = (text: string) => text.length <= 400 ? text : `${text.slice(0, 399).replace(/\s+\S*$/, '')}…`;

export const look2dRoutes: Routes = async (req, res, url, query) => {
  const helpers = /^\/api\/storyboards\/([^/]+)\/look2d\/helpers\/([^/]+)(?:\/([^/]+))?$/.exec(url);
  if (helpers && req.method === 'GET') {
    const look = (await readStoryboard(decodeURIComponent(helpers[1]))).looks2d?.find(l => l.id === decodeURIComponent(helpers[2]));
    if (!look || look.graph || !look.style.trim()) return reply(res, 404, { error: `No canvas look "${helpers[2]}" with a style here.` });
    const defs = definitions(look.style);
    if (!helpers[3]) return reply(res, 200, { names: defs.map(d => d.name), chars: look.style.length });
    const one = defs.find(d => d.name === decodeURIComponent(helpers[3]!));
    return one ? reply(res, 200, { name: one.name, code: one.code }) : reply(res, 404, { error: `The style defines no "${helpers[3]}".` });
  }
  const traced = /^\/api\/storyboards\/([^/]+)\/look2d\/traces(?:\/([^/]+))?$/.exec(url);
  if (traced && req.method === 'GET') {
    const name = decodeURIComponent(traced[1]);
    if (!traced[2]) return reply(res, 200, await runsOf(name));
    const report = await reportOf(name, decodeURIComponent(traced[2]));
    return report === null ? reply(res, 404, { error: `No traced run "${traced[2]}" of "${name}".` }) : reply(res, 200, { run: traced[2], report });
  }
  const earlierOne = /^\/api\/storyboards\/([^/]+)\/look2d\/earlier$/.exec(url);
  if (earlierOne && req.method === 'GET') {
    const q = new URLSearchParams(query ?? ''), doc = await readStoryboard(decodeURIComponent(earlierOne[1]));
    const s = doc.looks2d?.find(l => l.id === q.get('look'))?.scenes[q.get('scene') ?? ''], drawing = s && earlierDrawings(s)[Number(q.get('index'))];
    return drawing ? reply(res, 200, { code: drawing.code, at: drawing.at }) : reply(res, 404, { error: 'No such earlier drawing.' });
  }
  const in2d = /^\/api\/storyboards\/([^/]+)\/look2d(?:\/(status|cancel|pause|resume|discard|use|compose|scene-look|delete|restore-style|restore|clear|put-back-cleared|current|from-stills|from-sketch|agent|style|code|shared))?$/.exec(url);
  if (in2d) {
    const name = decodeURIComponent(in2d[1]), what = in2d[2];
    if (what === 'status' && req.method === 'GET') return reply(res, 200, { ...look2DJobStatus(name), caches: await warmCaches(name) });
    if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' });
    if (what === 'cancel') {
      // One run by its id (tries go side by side), or every run on the storyboard.
      const { id } = JSON.parse((await readBody(req)) || '{}') as { id?: unknown };
      return reply(res, 200, { ok: cancelLook2DJob(name, typeof id === 'string' ? id : undefined) });
    }
    if (what === 'pause') return reply(res, 200, { ok: pauseLook2DJob(name) });
    if (what === 'agent') return reply(res, 200, await agentTool(name, JSON.parse((await readBody(req)) || '{}')));
    if (what === 'discard') return reply(res, 200, { ok: await discardLook2DRun(name) });
    if (what === 'resume') {
      // Carried on with the engine it had, or the one chosen on the page now (another, when its limit is why it paused).
      const with_ = JSON.parse((await readBody(req)) || '{}') as { engine?: unknown; model?: unknown; effort?: unknown };
      const chosen = ENGINES.includes(with_.engine as ShotEngine) && typeof with_.model === 'string' && with_.model
        ? { engine: with_.engine as ShotEngine, model: with_.model, ...(typeof with_.effort === 'string' && { effort: with_.effort }) } : undefined;
      return reply(res, 202, await resumeLook2DJob(name, chosen));
    }
    const body = JSON.parse(await readBody(req)) as Partial<Look2DRequest> & { scene?: unknown };
    if (what === 'use') return reply(res, 200, await useLook2D(name, typeof body.look === 'string' ? body.look : null));
    if (what === 'scene-look') {
      const { scene, look } = body as { scene?: unknown; look?: unknown };
      if (typeof scene !== 'string' || (look !== null && look !== undefined && typeof look !== 'string')) return reply(res, 400, { error: '{scene, look}: a scene id, and a 2D look id or null for the video\'s look.' });
      return reply(res, 200, await setSceneLook(name, scene, (look as string | null | undefined) ?? null));
    }
    if (what === 'compose') {
      const roles = (body as { roles?: unknown }).roles;
      if (!roles || typeof roles !== 'object' || Array.isArray(roles) || !Object.values(roles).every(v => typeof v === 'string')) return reply(res, 400, { error: 'roles is {ground, things, type, motion}: a 2D look of this storyboard for each.' });
      return reply(res, 200, await composeLook2D(name, roles as Record<string, string>));
    }
    if (typeof body.look !== 'string' && what) return reply(res, 400, { error: 'Say which look.' });
    if (what === 'delete') return reply(res, 200, await deleteLook2D(name, body.look!));
    if (what === 'restore-style') {
      const index = (body as { index?: unknown }).index;
      return reply(res, 200, await restoreLook2DStyle(name, body.look!, Number.isInteger(index) && (index as number) >= 0 ? index as number : 0));
    }
    if (what === 'clear') {
      const ids = (body as { scenes?: unknown }).scenes;
      if (!Array.isArray(ids) || !ids.length || !ids.every(x => typeof x === 'string')) return reply(res, 400, { error: 'scenes is a list of scene ids.' });
      return reply(res, 200, await clearLook2DScenes(name, body.look!, ids as string[]));
    }
    if (what === 'current') {
      const ids = (body as { scenes?: unknown }).scenes;
      if (!Array.isArray(ids) || !ids.length || !ids.every(x => typeof x === 'string')) return reply(res, 400, { error: 'scenes is a list of scene ids.' });
      return reply(res, 200, await markLook2DCurrent(name, body.look!, ids as string[]));
    }
    if (what === 'from-stills') return reply(res, 200, await setLook2DFromStills(name, body.look!, (body as { on?: unknown }).on === true));
    if (what === 'put-back-cleared') {
      if (typeof body.scene !== 'string') return reply(res, 400, { error: 'Say which scene.' });
      return reply(res, 200, await putBackClearedScene(name, body.look!, body.scene));
    }
    if (what === 'from-sketch') {
      const { scene, asset, stills } = body as { scene?: unknown; asset?: unknown; stills?: unknown };
      if (typeof scene !== 'string' || (typeof asset === 'string') === (stills === true)) return reply(res, 400, { error: 'Say which scene, and which sketch: its asset id, or stills: true for the code the scene\'s stills were drawn from.' });
      const code = typeof asset === 'string' ? await sketchCode(name, asset) : await stillsCode(name, scene);
      if (!code) return reply(res, 404, { error: typeof asset === 'string' ? `No sketch code for asset "${asset}": only sketches the chat drew have it.` : `The stills of "${scene}" were not drawn from the chat's code: only stills drawn with set_stills code have it.` });
      // The two lines the chat heads a sketch's file with (its title, the moment it was drawn at) are not the scene's.
      const own = code.replace(/^\/\/ [^\n]*\n\/\/ Drawn in [^\n]*\n/, ''), doc = await useSketchForScene(name, body.look!, scene, own);
      void recordOutcome({ kind: 'sketch', verdict: 'approved', board: name, code: own, ...(typeof asset === 'string' && { asset }), scene, look: body.look! });
      return reply(res, 200, doc);
    }
    if (what === 'shared') {
      const { id, edits, code, about, join, change } = body as { id?: unknown; edits?: unknown; code?: unknown; about?: unknown; join?: unknown; change?: unknown };
      const list = Array.isArray(edits) && edits.length && edits.every(e => e && typeof e.find === 'string' && e.find && typeof e.replace === 'string') ? edits as { find: string; replace: string }[] : undefined;
      if (typeof id !== 'string') return reply(res, 400, { error: 'Say which shared code (id).' });
      if ((body as { compact?: unknown }).compact === true) return reply(res, 200, await compactShared(name, body.look!, id));
      if (!list === (typeof code !== 'string' || !code.trim()) && !(join && !edits && code === undefined)) return reply(res, 400, { error: 'Send edits ([{find, replace}], each find copied exactly) or the whole code, one of them, or only join.' });
      if (typeof change !== 'string' || !change.trim()) return reply(res, 400, { error: 'Say what the change does (change).' });
      if (about !== undefined && (typeof about !== 'string' || about.length > 200)) return reply(res, 400, { error: 'about is what it draws, in a line (at most 200 characters).' });
      const joins = join === undefined ? undefined : Array.isArray(join) && join.every(j => j && typeof j.scene === 'string' && (j.from === undefined || typeof j.from === 'string') && (j.to === undefined || typeof j.to === 'string')) ? join as { scene: string; from?: string; to?: string }[] : null;
      if (joins === null) return reply(res, 400, { error: 'join is [{scene, from?, to?}]: from and to are the first and last line of the scene\'s own copy.' });
      return reply(res, 200, await editLook2DShared(name, body.look!, id, { ...(list && { edits: list }), ...(typeof code === 'string' && code.trim() && { code }), ...(typeof about === 'string' && { about }), ...(joins && { join: joins }), change: clipNote(change.trim()) }));
    }
    if (what === 'style' || what === 'code') {
      const { edits, change } = body as { edits?: unknown; change?: unknown };
      const whole = what === 'style' ? (body as { style?: unknown }).style : (body as { code?: unknown }).code;
      const list = Array.isArray(edits) && edits.length && edits.every(e => e && typeof e.find === 'string' && e.find && typeof e.replace === 'string') ? edits as { find: string; replace: string }[] : undefined;
      if (!list === (typeof whole !== 'string' || !whole.trim())) return reply(res, 400, { error: `Send edits ([{find, replace}], each find copied exactly) or the whole ${what}, one of them.` });
      // what the change does is a note kept with it: one that runs long is cut to 400 characters, never a reason to
      // throw the edit away
      const said = typeof change === 'string' ? clipNote(change.trim()) : undefined;
      if (what === 'style') {
        if (!said) return reply(res, 400, { error: 'Say what the change does (change).' });
        return reply(res, 200, await editLook2DStyle(name, body.look!, said, list, list ? undefined : whole as string));
      }
      if (typeof body.scene !== 'string') return reply(res, 400, { error: 'Say which scene.' });
      const { cut, notes } = body as { cut?: unknown; notes?: unknown };
      if (cut !== undefined && typeof cut !== 'boolean') return reply(res, 400, { error: 'cut is true or false.' });
      // the comments it carries out, by number (12) or by id, as the chat reads them both
      let ns: number[] | undefined;
      if (notes !== undefined) {
        const all = Array.isArray(notes) && notes.some(n => typeof n === 'string') ? (await readStoryboard(name)).sequence?.notes ?? [] : [];
        const asNumber = (n: unknown) => Number.isInteger(n) && (n as number) > 0 ? n as number
          : typeof n === 'string' ? (/^\d+$/.test(n) ? Number(n) : all.find(x => x.id === n)?.n) : undefined;
        const got = Array.isArray(notes) ? notes.map(asNumber) : [undefined];
        if (got.some(n => n === undefined)) return reply(res, 400, { error: 'notes are the comments it carries out, by number or id ([12, 13]).' });
        ns = got as number[];
      }
      return reply(res, 200, await editLook2DSceneCode(name, body.look!, body.scene, list, list ? undefined : whole as string, {
        ...(cut !== undefined && { cut }), ...(ns && { notes: ns }), ...(said && { change: said }) }));
    }
    if (what === 'restore') {
      if (typeof body.scene !== 'string') return reply(res, 400, { error: 'Say which scene.' });
      const index = (body as { index?: unknown }).index;
      return reply(res, 200, await restoreLook2DScene(name, body.look!, body.scene, Number.isInteger(index) && (index as number) >= 0 ? index as number : 0));
    }
    if (!ENGINES.includes(body.engine as ShotEngine)) return reply(res, 400, { error: 'Choose an engine: ollama, claude, codex or gemini.' });
    if (typeof body.model !== 'string' || !body.model) return reply(res, 400, { error: 'Choose a model.' });
    const doc = await readStoryboard(name), scenes = body.scenes ?? [], restyle = body.restyle;
    if (restyle !== undefined && !(restyle && typeof restyle.thing === 'string' && typeof restyle.change === 'string' && restyle.change.trim() && restyle.change.length <= 4000
      && (restyle.from === undefined || (typeof restyle.from === 'string' && doc.scenes.some(s => s.id === restyle.from)))
      && (restyle.image === undefined || (typeof restyle.image === 'string' && restyle.image.length <= 500)))) {
      return reply(res, 400, { error: 'restyle is {thing, change (at most 4000 characters), from?: a scene id, image?: a reference path}.' });
    }
    if (restyle && (typeof body.look !== 'string' || body.produce || body.connect || body.notes?.length || body.next?.length)) return reply(res, 400, { error: 'A thing is changed in a look drawn already, on its own.' });
    // A fix run finds its scenes from its notes, so it may name none.
    if (!Array.isArray(scenes) || (!scenes.length && !restyle && !body.notes?.length) || !scenes.every(id => typeof id === 'string' && doc.scenes.some(s => s.id === id))) return reply(res, 400, { error: 'scenes must be scene ids of this storyboard.' });
    if (body.direction !== undefined && (typeof body.direction !== 'string' || body.direction.length > 4000)) return reply(res, 400, { error: 'Say what to change in at most 4000 characters.' });
    if (body.staging !== undefined && body.staging !== 'free' && body.staging !== 'keep') return reply(res, 400, { error: 'staging is "free" or "keep".' });
    const lib = body.source?.library;
    if (lib !== undefined && !(lib && typeof lib.look === 'string' && typeof lib.version === 'string')) return reply(res, 400, { error: 'A library look is {look, version}.' });
    const next = body.next ?? [];
    if (!Array.isArray(next) || next.length > MAX_LOOK_PICKS || !next.every(l => l && typeof l.look === 'string' && typeof l.version === 'string')) return reply(res, 400, { error: `next is at most ${MAX_LOOK_PICKS} library looks ({look, version}) to try after this one.` });
    if (next.length && (typeof body.look === 'string' || body.connect || body.produce)) return reply(res, 400, { error: 'Only a new try can have looks queued after it.' });
    if (body.produce && body.connect) return reply(res, 400, { error: 'Producing connects the cuts itself.' });
    if (body.quick !== undefined && (body.quick !== true || !(lib || typeof body.look === 'string') || body.graph === true || body.produce || body.connect || body.notes?.length || body.restage || body.restyle))
      return reply(res, 400, { error: 'quick is a new try of a library look, or a redraw in a look drawn already, drawn as canvas code.' });
    if (body.forScene !== undefined && (typeof body.forScene !== 'string' || !scenes.includes(body.forScene) || !lib || typeof body.look === 'string' || next.length || body.produce))
      return reply(res, 400, { error: 'forScene is a new try of a library look, made for the scenes it draws (one of them named).' });
    const agent = body.agent;
    if (agent !== undefined && !LOOK2D_AGENTS.includes(agent)) return reply(res, 400, { error: `agent is ${LOOK2D_AGENTS.map(a => `"${a}"`).join(' or ')}.` });
    if (agent && body.engine !== 'claude' && body.engine !== 'codex') return reply(res, 400, { error: 'Agents run on Claude or Codex.' });
    if (agent && (body.connect || body.restyle || body.restage || body.quick || body.graph || next.length)) return reply(res, 400, { error: 'Agents draw, produce or fix scenes: not connecting alone, restyling, staging anew, quick tries or scene graphs.' });
    const restage = body.restage;
    if (restage !== undefined && !(restage && typeof restage === 'object' && (restage.note === undefined || (typeof restage.note === 'string' && restage.note.length <= 4000)) && (restage.draw === undefined || (Array.isArray(restage.draw) && restage.draw.every((id: unknown) => typeof id === 'string' && scenes.includes(id)))) && (restage.revise === undefined || typeof restage.revise === 'boolean'))) return reply(res, 400, { error: 'restage is {note?: at most 4000 characters, draw?: some of the scenes}.' });
    if (restage && (typeof body.look !== 'string' || body.produce || body.connect || body.notes?.length || restyle || next.length)) return reply(res, 400, { error: 'Scenes are staged anew in a look drawn already, on their own.' });
    // A model for each part of the run, where one is given.
    const models = body.models ?? {};
    if (!models || typeof models !== 'object' || Array.isArray(models) || !Object.entries(models).every(([part, m]) => (LOOK2D_PARTS as readonly string[]).includes(part)
      && !!m && ENGINES.includes(m.engine as ShotEngine) && typeof m.model === 'string' && !!m.model && (m.effort === undefined || typeof m.effort === 'string'))) {
      return reply(res, 400, { error: `models maps ${LOOK2D_PARTS.join(', ')} to {engine, model, effort?}.` });
    }
    const notes = body.notes ?? [];
    if (!Array.isArray(notes) || !notes.every(id => typeof id === 'string' && doc.sequence?.notes?.some(n => n.id === id))) return reply(res, 400, { error: 'notes must be ids of this storyboard\'s timeline notes.' });
    if (notes.length && (typeof body.look !== 'string' || body.produce || body.connect || next.length)) return reply(res, 400, { error: 'Notes are fixed in a look drawn already, on their own.' });
    const frames = body.frames ?? {};
    if (!frames || typeof frames !== 'object' || Array.isArray(frames) || !Object.entries(frames).every(([id, f]) => doc.scenes.some(s => s.id === id)
      && !!f && Array.isArray(f.at) && f.at.length <= MAX_LOOK2D_FRAMES && f.at.every(t => typeof t === 'number' && t >= 0)
      && Array.isArray(f.frames) && f.frames.length === f.at.length && f.frames.every(x => typeof x === 'string' && PICTURE.test(x) && x.length <= MAX_SEQUENCE_FRAME_CHARS))) {
      return reply(res, 400, { error: `frames must map scene ids to at most ${MAX_LOOK2D_FRAMES} frames each ({at: seconds, frames: PNG or JPEG data URLs}).` });
    }
    return reply(res, 202, await startLook2DJob({
      doc, scenes, engine: body.engine as ShotEngine, model: body.model, frames,
      ...(typeof body.effort === 'string' && { effort: body.effort }),
      ...(typeof body.look === 'string' && { look: body.look }),
      ...(lib && { source: { library: { look: lib.look, version: lib.version } } }),
      ...(lib && body.graph === true && { graph: true }),
      ...(next.length && { next: next.map(l => ({ look: l.look, version: l.version })) }),
      ...(body.connect === true && { connect: true }),
      ...(body.produce === true && { produce: true }),
      ...(Object.keys(models).length && { models: Object.fromEntries(Object.entries(models).map(([part, m]) => [part, { engine: m!.engine, model: m!.model, ...(m!.effort && { effort: m!.effort }) }])) }),
      ...(notes.length && { notes }),
      ...(restyle && { restyle: { thing: restyle.thing, change: restyle.change.trim(), ...(restyle.from && { from: restyle.from }), ...(restyle.image && { image: restyle.image }) } }),
      ...(body.staging && { staging: body.staging }),
      ...(typeof body.forScene === 'string' && { forScene: body.forScene }),
      ...(body.quick === true && { quick: true }),
      ...(agent && { agent }),
      ...(restage && { restage: { ...(restage.note?.trim() && { note: restage.note.trim() }), ...(restage.draw && { draw: restage.draw }), ...(restage.revise && { revise: true }) } }),
      ...(typeof body.direction === 'string' && body.direction.trim() && { direction: body.direction }),
    }));
  }
  return false;
};
