import { startVisualReview, visualReviewStatus, cancelVisualReview } from './animatic-review.ts';
import { existsSync } from 'node:fs';
import path from 'node:path';
import type { ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import { VARIANT_COUNTS, MAX_ASK_CHARS, MAX_VARIANT_REFS } from '../src/storyboard/look-variants.ts';
import { BLOCKING_AT, LOOK2D_PARTS, LOOK_PRESETS, MAX_ANIMATIC_FRAMES, MAX_BLOCKING_CHARS, MAX_KEY_FRAMES, MAX_LOOK2D_FRAMES, MAX_SEQUENCE_FRAMES, MAX_SEQUENCE_FRAME_CHARS, type AnimaticRequest, type BoardJobRequest, type BriefSuggestRequest, type HookSuggestRequest, type Look2DRequest, type LookTestRequest, type VariantsJobRequest, type SequenceRequest, type ShotEngine, type ShotRequest } from '../src/storyboard/api.ts';
import { BOARD_MINUTES } from '../src/storyboard/generate.ts';
import { animaticJobStatus, cancelAnimaticJob, restoreAnimatic, startAnimaticJob } from './animatic-job.ts';
import { boardJobStatus, cancelBoardJob, startBoardJob } from './storyboard-job.ts';
import { removeStoryboard } from './storyboard-delete.ts';
import { webglBusyUnder } from './webgl-job.ts';
import { voiceJobStatus } from './voice.ts';
import { readSceneEdit } from '../src/storyboard/edit.ts';
import { ASSET_ID, LOOK_ID, MAX_BOARD_TITLE, MAX_LOOK_MOMENTS, MAX_LOOK_PICKS, MAX_NOTE_CHARS, NOTE_ID, briefErrors, checkStoryboard, durationOf, mergeStoryboard, openNotes, sameMoments, scenesIn, type LookRender, type LookVariant, type LookPick, type SceneStills, type StoryboardDoc, type StoryboardPatch } from '../src/storyboard/types.ts';
import { listBriefs, listProfiles, saveProfile } from './learning.ts';
import { hookErrors, suggestBrief, suggestErrors, suggestHooks } from './brief-suggest.ts';
import { listLibraryLooks } from './look-library-store.ts';
import { cancelMockJob, mockJobStatus, saveMockScene, startMockJob } from './mock-job.ts';
import { shownVersion, stillsCount } from '../src/storyboard/stills-versions.ts';
import { cancelStillsJob, pickStill, removeStillsVersion, renameStillsVersion, saveGuide, saveStillsVersion, setSceneStills, startStillsJob, stillFile, stillsJobStatus, useStillsVersion } from './stills-job.ts';
import { activityOf, during } from './activity.ts';
import { sgActivity, sgEnded } from './vite-sg.ts';
import { cancelThumbnailJob, deleteThumbnail, startThumbnailJob, thumbnailJobStatus } from './thumbnail-job.ts';
import { MAX_THUMBNAIL_COUNT, MAX_THUMBNAIL_PROMPT } from '../src/storyboard/thumbnail.ts';
import { MAX_ASK_CHARS as MAX_ASSET_ASK, MAX_ASSET_BYTES, type AssetChange } from '../src/storyboard/assets.ts';
import { assetJobStatus, cancelAssetJob, changeAssets, copyAssets, pickCandidate, proposeAssets, startAssetFind, startAssetVector, uploadAssetFile, useEarlierFile } from './asset-job.ts';
import { cancelExplore, exploreStatus, pickExploreOption, startExplore } from './explore-job.ts';
import { cancelChapterDraft, chapterDraftStatus, deleteChapterDraft, startChapterDraft } from './chapter-draft-job.ts';
import { cancelLook2DJob, clearLook2DScenes, composeLook2D, setLook2DFromStills, setSceneLook, deleteLook2D, discardLook2DRun, look2DJobStatus, pauseLook2DJob, putBackClearedScene, restoreLook2DScene, restoreLook2DStyle, resumeLook2DJob, startLook2DJob, useLook2D, useSketchForScene } from './look2d-job.ts';
import { sketchCode } from './chat/index.ts';
import { recordOutcome } from './training-log.ts';
import { decideNote, discardSpecialistProposal, keepSpecialistProposal, proposalAsVersion, recordMisconceptions, specialistStatus, startSpecialists } from './specialist-review.ts';
import { MAX_EXTRA_CHARS, discardRegeneration, keepRegeneration, regenerationStatus, startRegeneration } from './plan-regenerate.ts';
import { dropVersionOn, keepVersionOn, playVersionOn, removeVersionsOn, renameVersionOn, startVersions, versionsStatus } from './scene-versions.ts';
import { ALL_SPECIALISTS } from '../src/storyboard/specialists.ts';
import { acceptPreparation, changeFindings, discardPreparation, editPlan, importCut, prepareForReview, readPreparationProposal, readRevisions, rewriteScene, type FindingChange } from './plan-review.ts';
import { upgradeStoryboard } from '../src/storyboard/upgrade.ts';
import { readBinaryBody, readBody, sameOrigin } from './vite-claude.ts';
import { generateVideoTags, scoreVideoTag, tagGenerateErrors, tagScoreErrors } from './tag-explorer.ts';
import { takeRenderStatus } from './blender-shot-render.ts';
import { exportKit, lookFile, lookStillsDir, removeLookTest } from './look-test.ts';
import { serveFile } from './serve-file.ts';
import { cancelVariantsJob, startVariantsJob, variantsJobStatus } from './look-variants-job.ts';
import { runningShotJob, startLookBatch, startLookJob, startSequenceJob, startShotJob, cancelShotJob, shotJobStatus, type LookJobInput } from './shot-job.ts';
import { listStoryboards, readStoryboard, storyboardPath, updateStoryboard } from './storyboard-store.ts';
import { previewOf } from '../src/storyboard/board-preview.ts';
import type { CandidatePatch, ObjectsRequest, ReviseRequest } from '../src/storyboard/canvas-objects.ts';
import { cancelObjectsJob, clearReview, keepObject, mergeCandidates, removeThings, startHelpersJob, objectsJobStatus, patchReview, putBackObject, readObjects, readReview, reviseObject, startAnalyzeJob, startExtractJob, syncObjects } from './objects-job.ts';
import { parsePptx } from './pptx.ts';
import { draftSources, scaleDraftSource } from './board-sources.ts';

const ENGINES: ShotEngine[] = ['ollama', 'claude', 'codex', 'gemini'];
const bad = (message: string) => Object.assign(new Error(message), { status: 400 });

/** A note change the page sends: new notes inside the video with something to say, changes to notes that exist. */
function checkNotes(notes: NonNullable<StoryboardPatch['notes']>, doc: StoryboardDoc) {
  const ids = new Set((doc.sequence?.notes ?? []).map(n => n.id));
  for (const a of notes.add ?? []) {
    if (!a || typeof a.id !== 'string' || !NOTE_ID.test(a.id)) throw bad('A new note needs an id of 4 to 24 lowercase letters and digits.');
    if (typeof a.start !== 'number' || typeof a.end !== 'number' || !(a.start >= 0 && a.end > a.start && a.end <= doc.duration + 0.5)) throw bad(`A note's range must lie inside the video (0–${doc.duration} s), its end after its start.`);
    if (typeof a.text !== 'string' || !a.text.trim() || a.text.length > MAX_NOTE_CHARS) throw bad(`Say what to change, in at most ${MAX_NOTE_CHARS} characters.`);
    if (a.image !== undefined && typeof a.image !== 'string') throw bad('A note image must be a string path or URL.');
    if (typeof a.at !== 'number') throw bad('A new note needs the time it was written.');
  }
  const unknown = [...Object.keys(notes.change ?? {}), ...(notes.remove ?? [])].filter(id => !ids.has(id));
  if (unknown.length) throw Object.assign(new Error(`No note ${unknown.map(id => `"${id}"`).join(', ')} in "${doc.id}".`), { status: 404 });
  for (const c of Object.values(notes.change ?? {})) {
    if (c.text !== undefined && (typeof c.text !== 'string' || !c.text.trim() || c.text.length > MAX_NOTE_CHARS)) throw bad(`A note says what to change, in at most ${MAX_NOTE_CHARS} characters.`);
    if (c.image !== undefined && c.image !== null && typeof c.image !== 'string') throw bad('A note image must be a string path or URL.');
  }
}

const reply = (res: ServerResponse, status: number, body: unknown) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
};

const png = (dataUrl: string) => Buffer.from(dataUrl.replace(/^data:image\/png;base64,/, ''), 'base64');
const PICTURE = /^data:image\/(png|jpeg);base64,/;
/** An uploaded reference picture, as /api/assets/reference names it. */
const REF_PATH = /^refs\/[a-z0-9_-]+\.(png|jpe?g|webp)$/;
const picture = (dataUrl: string) => Buffer.from(dataUrl.replace(PICTURE, ''), 'base64');

/**
 * Storyboards and the 3D shots built from their scenes.
 *   GET   /api/storyboards               every storyboard in storyboards/
 *   GET   /api/storyboards/<name>        one storyboard
 *   PUT   /api/storyboards/<name>        import a (newer cut of a) storyboard; production state carries over
 *   PATCH /api/storyboards/<name>        {look?, voice?, shots?: {<scene id>: {...}}, narration?: {<scene id>: [...]}}
 *                                        change the look, the voice-over, a shot or a scene's narration
 *   DELETE /api/storyboards/<name>       delete it and everything made for it (not while anything runs on it)
 *   GET   /api/shots/status?since=N      the running shot build and its events after N, and the last result
 *   POST  /api/shots/build               ShotRequest: build or revise one scene's shot
 *   POST  /api/shots/sequence            SequenceRequest: build or revise the whole video as one Blender sequence
 *   POST  /api/shots/cancel              stop the running build
 *   POST  /api/looks/test                LookTestRequest: test the art direction as stills (followed like a build)
 *   GET   /api/looks/<board>/<test>/<NNNN>.jpg   a look test's still
 *   POST  /api/looks/delete              {board, test}: remove a look test and its files
 *   POST  /api/looks/apply               {board, test}: make a test's look the one every run reads, with its kit
 *   POST  /api/looks/variants/start      VariantsJobRequest: write art directions to try
 *   GET   /api/looks/variants/status     the art directions being written, and the last result
 *   POST  /api/looks/variants/cancel
 *   POST  /api/looks/variants/delete     {board, variant}: forget a written art direction
 *   POST  /api/storyboards-new/start     BoardJobRequest: plan a new storyboard from a brief
 *   GET   /api/storyboards-new/status    the storyboard being written, and the last result
 *   POST  /api/storyboards-new/cancel
 *   GET   /api/storyboards-new/profiles  the audience profiles; POST {name, knows, newTo, notes?} saves one
 *   GET   /api/storyboards-new/briefs    the example briefs the form can start from
 *   POST  /api/storyboards-new/suggest   BriefSuggestRequest: new points for the brief from what the video explains
 *   POST  /api/storyboards-new/hooks     HookSuggestRequest: three or four ways to open the video, each a different kind
 *   POST  /api/storyboards/<name>/tags/generate   generate 100 relevant YouTube tags with the selected AI model
 *   POST  /api/storyboards/<name>/tags/score      score one tag through TubeBuddy (server-throttled)
 *   POST  /api/storyboards/<name>/edit   {revision, scene, edit, author?, note?}: change one scene of a planned board
 *   POST  /api/storyboards/<name>/rewrite  {scene, note}: that scene rewritten from the note, not saved
 *   GET   /api/storyboards/<name>/revisions  the plan's revision log
 *   GET   /api/storyboards/<name>/activity   everything running for it, and how each kind of work last ended
 *   POST  /api/storyboards/<name>/findings   {add? | resolve? | reopen? | remove?}: the review's findings
 *   GET   /api/storyboards/<name>/prepare    the preparation proposed and not kept yet ({proposal: … | null})
 *   POST  /api/storyboards/<name>/prepare    a plan from before planning v5 prepared for review: entities, links, anchors
 *   POST  /api/storyboards/<name>/prepare/accept   {revision}: keep it as one revision · /prepare/discard: drop it
 *   GET   /api/storyboards/<name>/specialists       the specialists' reviews, newest first, which are running, and the plans
 *                                                   regenerated from review notes, newest first
 *   POST  /api/storyboards/<name>/specialists/run   SpecialistRun: start one specialist or all (202; the page polls)
 *   POST  /api/storyboards/<name>/specialists/keep  {review, proposal}: keep a proposal as one revision · …/discard: drop it
 *                                                   · …/version: try an opening or closing rewrite as a version of its scene
 *   POST  /api/storyboards/<name>/specialists/note  {review, note, decision: accept|reject|reopen}: a review note
 *   POST  /api/storyboards/<name>/specialists/misconceptions  {review}: the educator's word on each misconception, as findings
 *   POST  /api/storyboards/<name>/regenerate        RegenerateRun {engine?, model?, effort?, extra?, notes?}: regenerate the
 *                                                   plan from the accepted notes and extra (notes: false, from extra alone:
 *                                                   scenes or chapters split, merged, added, dropped or moved) (202; saved
 *                                                   as a proposal) · …/regenerate/keep {proposal, revision}: keep it as one
 *                                                   revision · …/regenerate/discard {proposal}
 *   GET   /api/storyboards/<name>/versions          whether versions of a stretch are being written, and how the last run ended
 *   POST  /api/storyboards/<name>/versions/write    VersionsRun {from, to, directions, title?, engine?, model?, effort?}:
 *                                                   write one version of the stretch per direction (202; the page polls)
 *   POST  /api/storyboards/<name>/versions/play     {set, version, revision}: play a version in its place (a revision)
 *                                                   · …/keep the same: keep it, drop the others · …/drop {set, version,
 *                                                   revision}: drop one that waits · …/rename {…, label} · …/remove {set, revision}
 *   POST  /api/storyboards/<name>/sketch     MockRequest: sketch the mock (all, some or the stale scenes)
 *   GET   /api/storyboards/<name>/sketch/status, POST …/sketch/cancel
 *   POST  /api/storyboards/<name>/sketch/plan  {scene, plan}: a scene's mock plan fixed by hand
 *   POST  /api/storyboards/<name>/stills     StillsRequest: draw the sketch as stills in its look with a local image model
 *   GET   /api/storyboards/<name>/stills/status, POST …/stills/cancel, GET …/stills/file/<file>.png
 *   POST  …/stills/versions/save {name?}: save the stills shown now as a version, with copies of their pictures
 *   POST  …/stills/versions/use {version}: show a version's stills again (those shown before are saved first unless saved)
 *   POST  …/stills/versions/rename {version, name} · …/stills/versions/remove {version}: rename or delete a version
 *   POST  …/stills/place  {scene, stills: SceneStills | null}: show pictures already in the board's stills folder as a scene's
 *                         stills (null: none); answers {doc, was}, what the scene had, to put back
 *   POST  /api/storyboards/<name>/look2d     Look2DRequest: try a look in 2D, draw more scenes in one, or connect them
 *   GET   /api/storyboards/<name>/look2d/status, POST …/look2d/cancel
 *   POST  /api/storyboards/<name>/look2d/pause    the calls in hand finish, nothing new starts; …/look2d/resume
 *                                            {engine?, model?, effort?} carries on the run that ended with work left
 *                                            (paused, stopped, out of allowance, cut off); …/look2d/discard forgets it
 *   POST  /api/storyboards/<name>/thumbnails      {look, prompt, count, engine, model, effort?}: draw thumbnails in a 2D look
 *   GET   …/thumbnails/status, POST …/thumbnails/cancel, POST …/thumbnails/delete {id}
 *   POST  /api/storyboards/<name>/assets/propose  {engine, model, effort?, ask?}: propose the real-world pictures the script needs
 *   POST  …/assets/change  AssetChange {add?, change?, remove?}: add, accept, reject, edit or remove assets
 *   POST  …/assets/copy    {from, assets: [{id, scenes?}]}: copy assets of another storyboard, files and credits, onto these scenes
 *   POST  …/assets/find    AssetFindRequest {assets?, engine, model, effort?, vision, web?}: find pictures for accepted assets (202)
 *   POST  …/assets/vector  {asset, engine, model, effort?}: redraw an asset's picture as an SVG (202)
 *   GET   …/assets/status, POST …/assets/cancel: the find or redraw running, and how the last one ended
 *   POST  …/assets/pick {asset, candidate} · …/assets/use {asset, src}: keep a search result, or an earlier file, instead
 *   POST  …/assets/file?asset=<id>&how=upload|transparent  (a PNG, JPEG, WebP or SVG body): a picture of the creator's
 *   POST  /api/storyboards/<name>/look2d/use      {look}: produce the video in that 2D look ({} for none)
 *   GET   /api/storyboards/<name>/explore         the exploration running and those kept; POST ExploreRequest starts one,
 *                                                 …/explore/pick {exploration, option} uses one, …/explore/cancel stops it
 *   GET   /api/storyboards/<name>/chapter-drafts  the chapter draft running and those kept; POST ChapterDraftRequest starts one,
 *                                                 …/chapter-drafts/cancel stops it, …/chapter-drafts/delete {draft} removes one
 *   POST  /api/storyboards/<name>/look2d/scene-look {scene, look}: draw, play and export a scene in another 2D look (null: the video's)
 *   POST  /api/storyboards/<name>/look2d/compose  {roles: {ground, things, type, motion}}: combine 2D looks by role into a new one
 *   POST  /api/storyboards/<name>/look2d/delete   {look}; …/look2d/restore {look, scene, index?}: put back one of a scene's
 *                                                 earlier drawings (0: the newest)
 *   POST  /api/storyboards/<name>/look2d/from-sketch {look, scene, asset}: a sketch the chat drew (an asset) becomes the
 *                                                 scene's drawing as it is, its code unchanged; the one it replaces is kept
 *   POST  /api/storyboards/<name>/look2d/restore-style {look, index?}: put back one of the look's earlier styles
 *   POST  /api/animatics/start           AnimaticRequest: draw a storyboard's 2D animatic, some of its scenes again, or redo its look
 *   GET   /api/animatics/<board>/status  the animatic being drawn, and the last result
 *   POST  /api/animatics/cancel          {board}
 *   POST  /api/animatics/restore         {board}: swap in the animatic as it was before the last run
 * Open pages hear `cs-motion:storyboard-changed` whenever a storyboard file changes (storyboardChanges in vite-api.ts).
 */
export function storyboardApi(): Plugin {
  return {
    name: 'cs-motion-storyboards',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const [url, query] = (req.url ?? '').split('?');
        if (!url.startsWith('/api/storyboards') && !url.startsWith('/api/shots/') && !url.startsWith('/api/looks/') && !url.startsWith('/api/animatics/')) return next();
        // A build runs a language model and writes files, and a storyboard is the brief it follows: only this
        // server's own pages may ask for either.
        if (!sameOrigin(req)) return reply(res, 403, { error: 'Cross-site requests are not allowed.' });
        try {
          if (url === '/api/storyboards' && req.method === 'GET') return reply(res, 200, await listStoryboards());
          const preview = /^\/api\/storyboards\/([^/]+)\/preview$/.exec(url);
          if (preview && req.method === 'GET') return reply(res, 200, previewOf(await readStoryboard(decodeURIComponent(preview[1]))));
          if (url === '/api/storyboards-new/status' && req.method === 'GET') return reply(res, 200, boardJobStatus());
          if (url === '/api/storyboards-new/cancel' && req.method === 'POST') return reply(res, 200, { ok: cancelBoardJob() });
          if (url === '/api/storyboards-new/start' && req.method === 'POST') {
            const body = JSON.parse(await readBody(req)) as Partial<BoardJobRequest>;
            // A brief says what the video is about itself; a bare prompt has to be a sentence or two.
            const brief = body.brief, wrong = brief === undefined ? [] : briefErrors(brief);
            if (wrong.length) return reply(res, 400, { error: wrong.join(' ') });
            const prompt = brief?.topic ?? body.prompt;
            if (typeof prompt !== 'string' || prompt.trim().length < 8) return reply(res, 400, { error: 'Say what the video is about, in a sentence or two.' });
            if (!ENGINES.includes(body.engine as ShotEngine)) return reply(res, 400, { error: 'Choose an engine: ollama, claude, codex or gemini.' });
            if (typeof body.model !== 'string' || !body.model) return reply(res, 400, { error: 'Choose a model.' });
            const minutes = Number(brief?.minutes ?? body.minutes);
            if (!(BOARD_MINUTES as readonly number[]).includes(minutes)) return reply(res, 400, { error: `Length must be one of ${BOARD_MINUTES.join(', ')} minutes.` });
            if (brief?.buildsOn?.length) {
              const boards = new Set((await listStoryboards()).map(b => b.name));
              if (!brief.buildsOn.every(id => boards.has(id))) return reply(res, 400, { error: 'Some of the earlier videos it builds on are gone. Pick them again.' });
            }
            // The look to try it in first: one library look that still exists, kept with its name.
            const asked = body.looks ?? [];
            if (!Array.isArray(asked) || asked.length > MAX_LOOK_PICKS || !asked.every(l => l && typeof l.look === 'string' && typeof l.version === 'string')
              || new Set(asked.map(l => l.look)).size !== asked.length) return reply(res, 400, { error: 'Pick one look from the library. To use more than one, mix them into a new look in the Looks library.' });
            const library = asked.length ? await listLibraryLooks() : [];
            const lookPicks: LookPick[] = asked.flatMap(l => { const found = library.find(x => x.id === l.look); return found ? [{ look: found.id, version: l.version, name: found.name }] : []; });
            if (lookPicks.length < asked.length) return reply(res, 400, { error: 'The look picked is no longer in the library. Pick it again.' });
            return reply(res, 202, startBoardJob({
              prompt: prompt.slice(0, 8000), minutes, engine: body.engine as ShotEngine, model: body.model,
              ...(brief && { brief: { ...brief, minutes } }),
              ...(body.presentation && { presentation: body.presentation }),
              ...(lookPicks.length && { lookPicks }),
              ...(typeof body.look === 'string' && body.look.trim() && { look: body.look.slice(0, 4000) }),
              ...((body.target === 'canvas' || body.target === 'blender') && { target: body.target }),
              ...(typeof body.effort === 'string' && { effort: body.effort }),
            }));
          }
          if (url === '/api/storyboards-new/profiles' && req.method === 'GET') return reply(res, 200, await listProfiles());
          if (url === '/api/storyboards-new/profiles' && req.method === 'POST') return reply(res, 200, await saveProfile(JSON.parse(await readBody(req))));
          if (url === '/api/storyboards-new/briefs' && req.method === 'GET') return reply(res, 200, await listBriefs());
          if (url === '/api/storyboards-new/suggest' && req.method === 'POST') {
            const body = JSON.parse(await readBody(req)) as BriefSuggestRequest, wrong = suggestErrors(body);
            if (wrong.length) return reply(res, 400, { error: wrong.join(' ') });
            return reply(res, 200, await suggestBrief(body));
          }
          if (url === '/api/storyboards-new/hooks' && req.method === 'POST') {
            const body = JSON.parse(await readBody(req)) as HookSuggestRequest, wrong = hookErrors(body);
            if (wrong.length) return reply(res, 400, { error: wrong.join(' ') });
            return reply(res, 200, await suggestHooks(body));
          }
          if (url.startsWith('/api/storyboards-new/presentation/picture') && req.method === 'POST') {
            // The page's scaled copy of a picture of the deck just attached, in place of the original.
            const src = new URL(req.url ?? '', 'http://127.0.0.1').searchParams.get('src') ?? '';
            return reply(res, 200, { path: await scaleDraftSource(src, await readBinaryBody(req, 20_000_000)) });
          }
          if (url === '/api/storyboards-new/presentation' && req.method === 'POST') {
            try {
              const contentType = req.headers['content-type'] ?? '';
              let buffer: Buffer;
              let filename = 'presentation.pptx';

              if (contentType.includes('application/json')) {
                const body = JSON.parse(await readBody(req, 350_000_000)) as { filename?: string; data?: string };
                if (!body.data || typeof body.data !== 'string') return reply(res, 400, { error: 'Send presentation file data as base64 or upload as binary stream.' });
                const raw = body.data.replace(/^data:[^;]+;base64,/, '');
                buffer = Buffer.from(raw, 'base64');
                if (body.filename) filename = body.filename;
              } else {
                // Direct binary upload: fast, streamable, zero base64 memory overhead
                const urlParams = new URL(req.url ?? '', 'http://127.0.0.1').searchParams;
                filename = decodeURIComponent((req.headers['x-filename'] as string) || urlParams.get('filename') || 'presentation.pptx');
                buffer = await readBinaryBody(req, 350_000_000);
              }

              if (!buffer.length) return reply(res, 400, { error: 'Empty presentation file.' });
              const presentation = await parsePptx(buffer, filename, await draftSources(buffer));
              return reply(res, 200, { ok: true, presentation });
            } catch (err) {
              return reply(res, 400, { error: (err as Error).message });
            }
          }

          const tags = /^\/api\/storyboards\/([^/]+)\/tags\/(generate|score)$/.exec(url);
          if (tags) {
            if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' });
            const name = decodeURIComponent(tags[1]), action = tags[2], body = JSON.parse(await readBody(req));
            if (action === 'generate') {
              const wrong = tagGenerateErrors(body);
              if (wrong.length) return reply(res, 400, { error: wrong.join(' ') });
              return reply(res, 200, await generateVideoTags(await readStoryboard(name), body));
            }
            const wrong = tagScoreErrors(body);
            if (wrong.length) return reply(res, 400, { error: wrong.join(' ') });
            // The board lookup keeps this endpoint scoped to an open storyboard, like the rest of this API.
            await readStoryboard(name);
            const abort = new AbortController();
            req.once('aborted', () => abort.abort());
            res.once('close', () => { if (!res.writableFinished) abort.abort(); });
            return reply(res, 200, await scoreVideoTag(body, abort.signal));
          }

          // Thumbnails drawn from a prompt in one of the 2D looks.
          const thumbs = /^\/api\/storyboards\/([^/]+)\/thumbnails(?:\/(status|cancel|delete))?$/.exec(url);
          if (thumbs) {
            const name = decodeURIComponent(thumbs[1]), what = thumbs[2];
            if (what === 'status' && req.method === 'GET') return reply(res, 200, thumbnailJobStatus(name));
            if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' });
            if (what === 'cancel') return reply(res, 200, { ok: cancelThumbnailJob(name) });
            const body = JSON.parse(await readBody(req)) as Record<string, unknown>;
            if (what === 'delete') {
              if (typeof body.id !== 'string') return reply(res, 400, { error: 'Say which thumbnail.' });
              return reply(res, 200, await deleteThumbnail(name, body.id));
            }
            if (!ENGINES.includes(body.engine as ShotEngine)) return reply(res, 400, { error: 'Choose an engine: ollama, claude, codex or gemini.' });
            if (typeof body.model !== 'string' || !body.model) return reply(res, 400, { error: 'Choose a model.' });
            if (typeof body.look !== 'string') return reply(res, 400, { error: 'Say which look.' });
            if (typeof body.prompt !== 'string' || !body.prompt.trim() || body.prompt.length > MAX_THUMBNAIL_PROMPT) return reply(res, 400, { error: `Describe the thumbnail in at most ${MAX_THUMBNAIL_PROMPT} characters.` });
            const count = body.count ?? 1;
            if (!Number.isInteger(count) || (count as number) < 1 || (count as number) > MAX_THUMBNAIL_COUNT) return reply(res, 400, { error: `count is 1 to ${MAX_THUMBNAIL_COUNT}.` });
            return reply(res, 202, await startThumbnailJob(await readStoryboard(name), {
              look: body.look, prompt: body.prompt, count: count as number, engine: body.engine as ShotEngine, model: body.model,
              ...(typeof body.effort === 'string' && { effort: body.effort }),
            }));
          }

          // Assets: real-world pictures proposed from the script, found among free sources and kept with the project.
          const assets = /^\/api\/storyboards\/([^/]+)\/assets(?:\/(status|propose|change|copy|find|cancel|pick|use|file|vector))?$/.exec(url);
          if (assets) {
            const name = decodeURIComponent(assets[1]), what = assets[2];
            if (what === 'status' && req.method === 'GET') return reply(res, 200, assetJobStatus(name));
            if (req.method !== 'POST' || !what) return reply(res, 405, { error: 'Use POST.' });
            if (what === 'cancel') return reply(res, 200, { ok: cancelAssetJob(name) });
            if (what === 'file') {
              const params = new URLSearchParams(query ?? ''), asset = params.get('asset') ?? '', how = params.get('how') ?? 'upload';
              if (!ASSET_ID.test(asset)) return reply(res, 400, { error: 'Say which asset.' });
              if (how !== 'upload' && how !== 'transparent') return reply(res, 400, { error: 'how is upload or transparent.' });
              return reply(res, 200, await uploadAssetFile(name, asset, await readBinaryBody(req, MAX_ASSET_BYTES), how));
            }
            const body = JSON.parse((await readBody(req)) || '{}') as Record<string, unknown>;
            if (what === 'change') return reply(res, 200, await changeAssets(name, body as AssetChange));
            if (what === 'copy') {
              if (typeof body.from !== 'string' || !Array.isArray(body.assets) || !body.assets.every(a => a && typeof (a as { id?: unknown }).id === 'string' && ((a as { scenes?: unknown }).scenes === undefined || (Array.isArray((a as { scenes?: unknown }).scenes) && ((a as { scenes: unknown[] }).scenes).every(x => typeof x === 'string'))))) return reply(res, 400, { error: 'A copy is {from, assets: [{id, scenes?}]}.' });
              return reply(res, 200, await copyAssets(name, body.from, body.assets as { id: string; scenes?: string[] }[]));
            }
            if (typeof body.asset !== 'string' && (what === 'pick' || what === 'use' || what === 'vector')) return reply(res, 400, { error: 'Say which asset.' });
            if (what === 'pick') {
              if (typeof body.candidate !== 'string') return reply(res, 400, { error: 'Say which picture.' });
              return reply(res, 200, await pickCandidate(name, body.asset as string, body.candidate));
            }
            if (what === 'use') {
              if (typeof body.src !== 'string') return reply(res, 400, { error: 'Say which file.' });
              return reply(res, 200, await useEarlierFile(name, body.asset as string, body.src));
            }
            if (!ENGINES.includes(body.engine as ShotEngine)) return reply(res, 400, { error: 'Choose an engine: ollama, claude, codex or gemini.' });
            if (typeof body.model !== 'string' || !body.model) return reply(res, 400, { error: 'Choose a model.' });
            const engine = { engine: body.engine as ShotEngine, model: body.model, ...(typeof body.effort === 'string' && { effort: body.effort }) };
            if (what === 'propose') {
              if (body.ask !== undefined && (typeof body.ask !== 'string' || body.ask.length > MAX_ASSET_ASK)) return reply(res, 400, { error: `Say what to look for in at most ${MAX_ASSET_ASK} characters.` });
              return reply(res, 200, await during(name, 'Proposing assets', () => proposeAssets(name, { ...engine, ...(typeof body.ask === 'string' && { ask: body.ask }) })));
            }
            if (what === 'find') {
              if (body.assets !== undefined && !(Array.isArray(body.assets) && body.assets.every(a => typeof a === 'string'))) return reply(res, 400, { error: 'assets is a list of asset ids.' });
              return reply(res, 202, await startAssetFind(name, { ...engine, vision: body.vision === true, web: body.web === true, ...(Array.isArray(body.assets) && { assets: body.assets as string[] }) }));
            }
            if (what === 'vector') return reply(res, 202, await startAssetVector(name, { ...engine, asset: body.asset as string }));
          }

          // Objects lifted out of a canvas look's scenes into the look library (objects-job.ts), and copied back in.
          const objs = /^\/api\/storyboards\/([^/]+)\/objects\/(analyze|extract|review|status|cancel|library|sync|revise|keep|put-back|things-remove|things-write)$/.exec(url);
          if (objs) {
            const name = decodeURIComponent(objs[1]), what = objs[2];
            storyboardPath(name);
            if (what === 'status' && req.method === 'GET') return reply(res, 200, objectsJobStatus(name));
            if (what === 'library' && req.method === 'GET') {
              const look = new URLSearchParams(query ?? '').get('look') ?? '';
              return reply(res, 200, await readObjects(look));
            }
            if (what === 'review' && req.method === 'GET') return reply(res, 200, { review: await readReview(name, new URLSearchParams(query ?? '').get('look') ?? '') });
            if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' });
            if (what === 'cancel') return reply(res, 200, { ok: cancelObjectsJob(name) });
            const body = JSON.parse((await readBody(req)) || '{}') as Partial<ObjectsRequest> & { names?: unknown; candidates?: unknown; clear?: unknown };
            if (typeof body.look !== 'string') return reply(res, 400, { error: 'Say which look.' });
            // The look's things: a helper deleted, or written from its depiction.
            const things = (body as { things?: unknown }).things;
            if (what === 'things-remove' || what === 'things-write') {
              if (!Array.isArray(things) || !things.length || !things.every(x => typeof x === 'string')) return reply(res, 400, { error: 'things is a list of entity ids.' });
              if (what === 'things-remove') return reply(res, 200, await removeThings(name, body.look, things as string[]));
              if (!ENGINES.includes(body.engine as ShotEngine) || typeof body.model !== 'string' || !body.model) return reply(res, 400, { error: 'Choose an engine and a model.' });
              const st = (body as { state?: { name?: unknown; means?: unknown } }).state;
              if (st !== undefined && !(st && typeof st.name === 'string' && typeof st.means === 'string')) return reply(res, 400, { error: 'state is {name, means}.' });
              return reply(res, 200, await startHelpersJob(name, { look: body.look, things: things as string[], again: (body as { again?: unknown }).again === true, ...(st && { state: { name: st.name as string, means: st.means as string } }), engine: body.engine as ShotEngine, model: body.model, ...(typeof body.effort === 'string' && { effort: body.effort }) }));
            }
            // The creator's review of the candidates, and the page's measure of where each draws.
            if (what === 'review') {
              if (body.clear === true) { await clearReview(name, body.look); return reply(res, 200, { review: null }); }
              const merge = (body as { merge?: { into?: unknown; from?: unknown } }).merge;
              if (merge) {
                if (typeof merge.into !== 'string' || !Array.isArray(merge.from) || !merge.from.every(x => typeof x === 'string')) return reply(res, 400, { error: 'merge is {into, from: [candidate ids]}.' });
                return reply(res, 200, { review: await mergeCandidates(name, body.look, merge.into, merge.from as string[]) });
              }
              if (!Array.isArray(body.candidates) || body.candidates.length > 200 || !body.candidates.every(c => c && typeof c === 'object' && typeof (c as CandidatePatch).id === 'string')) return reply(res, 400, { error: 'candidates is a list of changes, each with an id.' });
              return reply(res, 200, { review: await patchReview(name, body.look, body.candidates as CandidatePatch[]) });
            }
            if (what === 'sync') return reply(res, 200, await syncObjects(name, body.look, Array.isArray(body.names) ? body.names.map(String) : undefined));
            const o = body as Partial<ReviseRequest> & { code?: unknown };
            if (what === 'keep' || what === 'put-back' || what === 'revise') {
              if (typeof o.name !== 'string' || !o.name) return reply(res, 400, { error: 'Say which object.' });
              if (what === 'put-back') return reply(res, 200, await putBackObject(name, body.look, o.name));
              if (what === 'keep') {
                if (typeof o.code !== 'string') return reply(res, 400, { error: 'Send the code to keep.' });
                return reply(res, 200, await keepObject(name, body.look, { name: o.name, code: o.code, note: typeof o.note === 'string' ? o.note.slice(0, MAX_NOTE_CHARS) : '' }));
              }
              if (typeof o.note !== 'string' || !o.note.trim() || o.note.length > MAX_NOTE_CHARS) return reply(res, 400, { error: `Say what to change, in at most ${MAX_NOTE_CHARS} characters.` });
              if (!ENGINES.includes(o.engine as ShotEngine) || typeof o.model !== 'string' || !o.model) return reply(res, 400, { error: 'Choose an engine and a model.' });
              const picture = typeof o.picture === 'string' && o.picture.length <= 4_000_000 ? o.picture : undefined;
              return reply(res, 200, await during(name, `Revising the object ${o.name}`, () => reviseObject(name, { look: body.look!, name: o.name!, note: o.note!, engine: o.engine as ShotEngine, model: o.model!, ...(typeof o.effort === 'string' && { effort: o.effort }), ...(picture && { picture }) })));
            }
            if (!ENGINES.includes(body.engine as ShotEngine)) return reply(res, 400, { error: 'Choose an engine: ollama, claude, codex or gemini.' });
            if (typeof body.model !== 'string' || !body.model) return reply(res, 400, { error: 'Choose a model.' });
            const effort = typeof body.effort === 'string' ? { effort: body.effort } : {};
            if (what === 'extract') return reply(res, 200, await startExtractJob(name, { look: body.look, engine: body.engine as ShotEngine, model: body.model, ...effort }));
            if (!Array.isArray(body.scenes) || !body.scenes.every(x => typeof x === 'string')) return reply(res, 400, { error: 'scenes is a list of scene ids.' });
            return reply(res, 200, await startAnalyzeJob(name, { look: body.look, scenes: body.scenes, engine: body.engine as ShotEngine, model: body.model, ...effort, ...(body.from === 'style' && { from: 'style' as const }) }));
          }

          // Exploring a thing's depiction or a scene's staging in a 2D look: ideas drawn side by side, one picked.
          const explore = /^\/api\/storyboards\/([^/]+)\/explore(?:\/(cancel|pick))?$/.exec(url);
          if (explore) {
            const name = decodeURIComponent(explore[1]), what = explore[2];
            if (!what && req.method === 'GET') return reply(res, 200, await exploreStatus(name));
            if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' });
            if (what === 'cancel') return reply(res, 200, cancelExplore(name));
            const body = JSON.parse((await readBody(req)) || '{}') as { exploration?: unknown; option?: unknown };
            if (what === 'pick') {
              if (typeof body.exploration !== 'string' || typeof body.option !== 'string') return reply(res, 400, { error: '{exploration, option}: the ids of an exploration and one of its options.' });
              return reply(res, 200, await pickExploreOption(name, body.exploration, body.option));
            }
            return reply(res, 202, await startExplore(name, body));
          }
          // A chapter drawn freestyle from a brief and a look, for exploring ideas: drafts kept beside the storyboard.
          const drafts = /^\/api\/storyboards\/([^/]+)\/chapter-drafts(?:\/(cancel|delete))?$/.exec(url);
          if (drafts) {
            const name = decodeURIComponent(drafts[1]), what = drafts[2];
            if (!what && req.method === 'GET') return reply(res, 200, await chapterDraftStatus(name));
            if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' });
            if (what === 'cancel') return reply(res, 200, cancelChapterDraft(name));
            const body = JSON.parse((await readBody(req)) || '{}') as { draft?: unknown };
            if (what === 'delete') {
              if (typeof body.draft !== 'string') return reply(res, 400, { error: '{draft}: the id of a chapter draft.' });
              return reply(res, 200, await deleteChapterDraft(name, body.draft));
            }
            return reply(res, 202, await startChapterDraft(name, body));
          }
          // The video in a look, in 2D: tries, drawing more scenes, connecting them, and the one it is produced in.
          const in2d = /^\/api\/storyboards\/([^/]+)\/look2d(?:\/(status|cancel|pause|resume|discard|use|compose|scene-look|delete|restore-style|restore|clear|put-back-cleared|from-stills|from-sketch))?$/.exec(url);
          if (in2d) {
            const name = decodeURIComponent(in2d[1]), what = in2d[2];
            if (what === 'status' && req.method === 'GET') return reply(res, 200, look2DJobStatus(name));
            if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' });
            if (what === 'cancel') {
              // One run by its id (tries go side by side), or every run on the storyboard.
              const { id } = JSON.parse((await readBody(req)) || '{}') as { id?: unknown };
              return reply(res, 200, { ok: cancelLook2DJob(name, typeof id === 'string' ? id : undefined) });
            }
            if (what === 'pause') return reply(res, 200, { ok: pauseLook2DJob(name) });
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
            if (what === 'from-stills') return reply(res, 200, await setLook2DFromStills(name, body.look!, (body as { on?: unknown }).on === true));
            if (what === 'put-back-cleared') {
              if (typeof body.scene !== 'string') return reply(res, 400, { error: 'Say which scene.' });
              return reply(res, 200, await putBackClearedScene(name, body.look!, body.scene));
            }
            if (what === 'from-sketch') {
              const { scene, asset } = body as { scene?: unknown; asset?: unknown };
              if (typeof scene !== 'string' || typeof asset !== 'string') return reply(res, 400, { error: 'Say which scene, and which sketch (its asset id).' });
              const code = await sketchCode(name, asset);
              if (!code) return reply(res, 404, { error: `No sketch code for asset "${asset}": only sketches the chat drew have it.` });
              // The two lines the chat heads a sketch's file with (its title, the moment it was drawn at) are not the scene's.
              const own = code.replace(/^\/\/ [^\n]*\n\/\/ Drawn in [^\n]*\n/, ''), doc = await useSketchForScene(name, body.look!, scene, own);
              void recordOutcome({ kind: 'sketch', verdict: 'approved', board: name, code: own, asset, scene, look: body.look! });
              return reply(res, 200, doc);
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
              ...(restage && { restage: { ...(restage.note?.trim() && { note: restage.note.trim() }), ...(restage.draw && { draw: restage.draw }), ...(restage.revise && { revise: true }) } }),
              ...(typeof body.direction === 'string' && body.direction.trim() && { direction: body.direction }),
            }));
          }

          // The sketch as stills, drawn by a local image model.
          const stills = /^\/api\/storyboards\/([^/]+)\/stills(?:\/(status|cancel|guide|pick|place|versions\/save|versions\/use|versions\/rename|versions\/remove|file\/([^/]+)))?$/.exec(url);
          if (stills) {
            const name = decodeURIComponent(stills[1]), what = stills[2] ?? '';
            if (stills[3] && (req.method === 'GET' || req.method === 'HEAD')) {
              const full = await stillFile(name, decodeURIComponent(stills[3]));
              if (!existsSync(full)) return reply(res, 404, { error: 'No such still.' });
              // An image model's stills are PNGs; the chat's are JPEGs, or the asset it showed.
              return await serveFile(req, res, full, /\.jpe?g$/.test(full) ? 'image/jpeg' : full.endsWith('.webp') ? 'image/webp' : 'image/png');
            }
            if (what === 'status' && req.method === 'GET') return reply(res, 200, stillsJobStatus(name));
            if (what === 'guide' && req.method === 'POST') {
              const file = new URLSearchParams(query ?? '').get('name') ?? '';
              await saveGuide(name, file, await readBinaryBody(req, 8 * 1024 * 1024));
              return reply(res, 200, { ok: true });
            }
            if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' });
            if (what === 'cancel') return reply(res, 200, { ok: cancelStillsJob(name) });
            const body = JSON.parse(await readBody(req)) as Record<string, unknown>, doc = await readStoryboard(name), scenes = body.scenes ?? [];
            if (what.startsWith('versions/')) {
              const id = typeof body.version === 'string' ? body.version : '';
              if (what === 'versions/save') return reply(res, 200, await saveStillsVersion(name, typeof body.name === 'string' ? body.name : undefined));
              if (!id) return reply(res, 400, { error: 'Say which version.' });
              if (what === 'versions/use') return reply(res, 200, await useStillsVersion(name, id));
              if (what === 'versions/rename') return reply(res, 200, await renameStillsVersion(name, id, typeof body.name === 'string' ? body.name : ''));
              return reply(res, 200, await removeStillsVersion(name, id));
            }
            if (what === 'place') {
              const st = body.stills as SceneStills | null | undefined;
              const ok = st === null || (!!st && typeof st.hash === 'string' && typeof st.at === 'number' && typeof st.model === 'string' && Array.isArray(st.frames) && st.frames.length > 0
                && st.frames.every(f => typeof f?.t === 'number' && typeof f.file === 'string' && typeof f.prompt === 'string'));
              if (typeof body.scene !== 'string' || !ok) return reply(res, 400, { error: 'A place is {scene, stills: {frames: [{t, file, prompt}], hash, at, model} | null}.' });
              return reply(res, 200, await setSceneStills(name, body.scene, st ?? null));
            }
            if (what === 'pick') {
              if (typeof body.scene !== 'string' || !Number.isInteger(body.k) || typeof body.file !== 'string') return reply(res, 400, { error: 'A pick is {scene, k, file}.' });
              return reply(res, 200, await pickStill(name, body.scene, body.k as number, body.file));
            }
            if (typeof body.model !== 'string') return reply(res, 400, { error: 'Choose an image model.' });
            const w = body.writer as { engine?: unknown; model?: unknown; effort?: unknown } | undefined, f = body.frame as { k?: unknown; brief?: unknown } | undefined;
            if (w !== undefined && (!ENGINES.includes(w?.engine as ShotEngine) || typeof w.model !== 'string' || !w.model)) return reply(res, 400, { error: 'The brief writer is {engine, model, effort?}.' });
            if (f !== undefined && (!Number.isInteger(f?.k) || typeof f.brief !== 'string' || f.brief.length > 4000)) return reply(res, 400, { error: 'One beat again is {k, brief}.' });
            if (body.direction !== undefined && (typeof body.direction !== 'string' || body.direction.length > 4000)) return reply(res, 400, { error: 'Say what to explore in at most 4000 characters.' });
            if (!Array.isArray(scenes) || !scenes.every(id => typeof id === 'string' && doc.scenes.some(s => s.id === id))) return reply(res, 400, { error: 'scenes must be scene ids of this storyboard.' });
            // A run over the sequence replaces the stills shown now: they are saved as a version first, unless they are one.
            if (!(scenes as string[]).length && !f && doc.stills && stillsCount(doc.stills).frames && !shownVersion(doc.stills, doc.stillsVersions)) {
              await saveStillsVersion(name, `Before the run of ${new Date().toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`);
            }
            return reply(res, 202, startStillsJob({
              doc: await readStoryboard(name), model: body.model as never, ...(scenes.length && { scenes: scenes as string[] }), ...(body.stale === true && { stale: true }), ...(body.match === false && { match: false }),
              ...(w && { writer: { engine: w.engine as ShotEngine, model: w.model as string, ...(typeof w.effort === 'string' && w.effort && { effort: w.effort }) } }),
              ...(typeof body.variants === 'number' && { variants: body.variants }), ...(typeof body.direction === 'string' && body.direction.trim() && { direction: body.direction }),
              ...(f && { frame: { k: f.k as number, brief: f.brief as string } })
            }));
          }

          // Reviewing a planned storyboard, and its sketch mock.
          const sub = /^\/api\/storyboards\/([^/]+)\/(visual-review|visual-review\/cancel|edit|rewrite|revisions|activity|findings|accept|prepare|prepare\/accept|prepare\/discard|specialists|specialists\/run|specialists\/keep|specialists\/discard|specialists\/version|specialists\/note|specialists\/misconceptions|regenerate|regenerate\/keep|regenerate\/discard|versions|versions\/write|versions\/play|versions\/keep|versions\/drop|versions\/rename|versions\/remove|sketch|sketch\/status|sketch\/cancel|sketch\/plan)$/.exec(url);
          if (sub) {
            const name = decodeURIComponent(sub[1]), what = sub[2];
            if (what === 'visual-review' && req.method === 'GET') return reply(res, 200, await visualReviewStatus(name));
            if (what === 'revisions' && req.method === 'GET') { storyboardPath(name); return reply(res, 200, await readRevisions(name)); }
            if (what === 'sketch/status' && req.method === 'GET') return reply(res, 200, mockJobStatus(name));
            if (what === 'activity' && req.method === 'GET') {
              // A look being rewritten as a scene graph belongs to no storyboard: every storyboard's status shows it.
              const own = activityOf(name), [rewriting, rewritten] = await Promise.all([sgActivity(), sgEnded()]);
              return reply(res, 200, { running: [...own.running, ...rewriting], finished: [...own.finished, ...rewritten].sort((x, y) => y.finished! - x.finished!) });
            }
            if (what === 'prepare' && req.method === 'GET') { storyboardPath(name); return reply(res, 200, { proposal: await readPreparationProposal(name) }); }
            if (what === 'specialists' && req.method === 'GET') { storyboardPath(name); return reply(res, 200, { ...await specialistStatus(name), ...await regenerationStatus(name) }); }
            if (what === 'versions' && req.method === 'GET') { storyboardPath(name); return reply(res, 200, versionsStatus(name)); }
            if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' });
            if (what === 'visual-review/cancel') return reply(res, 200, cancelVisualReview(name));
            if (what === 'sketch/cancel') return reply(res, 200, { ok: cancelMockJob(name) });
            const body = JSON.parse(await readBody(req)) as Record<string, unknown>;
            if (what === 'visual-review') return reply(res, 202, await startVisualReview(name, body));
            if (what === 'sketch') {
              const doc = await readStoryboard(name), scenes = body.scenes ?? [];
              if (!Array.isArray(scenes) || !scenes.every(id => typeof id === 'string' && doc.scenes.some(s => s.id === id))) return reply(res, 400, { error: 'scenes must be scene ids of this storyboard.' });
              if (body.direction !== undefined && (typeof body.direction !== 'string' || body.direction.length > 4000)) return reply(res, 400, { error: 'Say what to change in at most 4000 characters.' });
              // The engine chosen in the top bar; left out, the cheap default sketches.
              if (body.engine !== undefined && (!ENGINES.includes(body.engine as ShotEngine) || typeof body.model !== 'string' || !body.model)) return reply(res, 400, { error: 'Choose an engine (ollama, claude, codex or gemini) and a model.' });
              const engine = body.engine === undefined ? {} : { engine: body.engine as ShotEngine, model: body.model as string, ...(typeof body.effort === 'string' && body.effort && { effort: body.effort }) };
              return reply(res, 202, startMockJob({ doc, ...engine, ...(scenes.length && { scenes: scenes as string[] }), ...(body.stale === true && { stale: true }), ...(typeof body.direction === 'string' && body.direction.trim() && { direction: body.direction }) }));
            }
            if (what === 'sketch/plan') {
              if (typeof body.scene !== 'string' || !Number.isInteger(body.revision) || typeof body.at !== 'number' || !Number.isFinite(body.at) || typeof body.hash !== 'string') return reply(res, 400, { error: 'A mock fix needs scene, revision, at and hash from the plan being edited.' });
              return reply(res, 200, await saveMockScene(name, body.scene, body.plan, { revision: body.revision as number, at: body.at, hash: body.hash }));
            }
            if (what === 'edit') {
              const edit = readSceneEdit(body.edit);
              if (!edit || typeof body.scene !== 'string' || !Number.isInteger(body.revision)) return reply(res, 400, { error: 'An edit is {revision, scene, edit: {title?, narration?, beats?, type?, sfx?, motion?, composition?, duration?}}.' });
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
            if (what === 'prepare') return reply(res, 200, await during(name, 'Preparing the plan for review', () => prepareForReview(name)));
            if (what === 'specialists/run') {
              const kind = body.kind === undefined ? undefined : ALL_SPECIALISTS.find(k => k === body.kind);
              const engine = body.engine === undefined ? undefined : (['claude', 'codex', 'gemini'] as const).find(e => e === body.engine);
              if ((body.kind !== undefined && !kind) || (body.engine !== undefined && !engine)) return reply(res, 400, { error: `Run ${ALL_SPECIALISTS.join(' or ')}, on claude or codex.` });
              if ([body.model, body.effort].some(v => v !== undefined && typeof v !== 'string')) return reply(res, 400, { error: 'model and effort are strings.' });
              storyboardPath(name);
              if (body.research !== undefined && typeof body.research !== 'boolean') return reply(res, 400, { error: 'research is true or false.' });
              return reply(res, 202, { started: startSpecialists(name, { ...(kind && { kind }), ...(engine && { engine }), ...(typeof body.model === 'string' && { model: body.model }), ...(typeof body.effort === 'string' && { effort: body.effort }), ...(typeof body.research === 'boolean' && { research: body.research }) }) });
            }
            if (what === 'specialists/note') {
              const decision = (['accept', 'reject', 'reopen'] as const).find(d => d === body.decision);
              if (typeof body.review !== 'string' || typeof body.note !== 'string' || !decision) return reply(res, 400, { error: 'Say which review and note, and accept, reject or reopen.' });
              await decideNote(name, body.review, body.note, decision); return reply(res, 200, { ok: true });
            }
            if (what === 'specialists/misconceptions') {
              if (typeof body.review !== 'string') return reply(res, 400, { error: 'Say which review.' });
              return reply(res, 200, await recordMisconceptions(name, body.review));
            }
            if (what === 'regenerate') {
              const engine = body.engine === undefined ? undefined : (['claude', 'codex', 'gemini'] as const).find(e => e === body.engine);
              if (body.engine !== undefined && !engine) return reply(res, 400, { error: 'Regenerate on claude or codex.' });
              if ([body.model, body.effort, body.extra].some(v => v !== undefined && typeof v !== 'string')) return reply(res, 400, { error: 'model, effort and extra are strings.' });
              if (typeof body.extra === 'string' && body.extra.length > MAX_EXTRA_CHARS) return reply(res, 400, { error: `Say what else to change in at most ${MAX_EXTRA_CHARS} characters.` });
              if (body.notes !== undefined && typeof body.notes !== 'boolean') return reply(res, 400, { error: 'notes is true or false.' });
              storyboardPath(name);
              await startRegeneration(name, { ...(engine && { engine }), ...(typeof body.model === 'string' && { model: body.model }), ...(typeof body.effort === 'string' && { effort: body.effort }), ...(typeof body.extra === 'string' && { extra: body.extra }), ...(body.notes === false && { notes: false }) });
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
            if (what === 'regenerate/keep') {
              if (typeof body.proposal !== 'string' || !Number.isInteger(body.revision)) return reply(res, 400, { error: 'Say which regenerated plan, and the revision you reviewed it at.' });
              return reply(res, 200, await keepRegeneration(name, body.proposal, body.revision as number));
            }
            if (what === 'regenerate/discard') {
              if (typeof body.proposal !== 'string') return reply(res, 400, { error: 'Say which regenerated plan.' });
              await discardRegeneration(name, body.proposal); return reply(res, 200, { ok: true });
            }
            if (what === 'specialists/keep' || what === 'specialists/discard' || what === 'specialists/version') {
              if (typeof body.review !== 'string' || typeof body.proposal !== 'string') return reply(res, 400, { error: 'Say which review and proposal.' });
              if (what === 'specialists/keep') return reply(res, 200, await keepSpecialistProposal(name, body.review, body.proposal));
              if (what === 'specialists/version') return reply(res, 200, await proposalAsVersion(name, body.review, body.proposal));
              await discardSpecialistProposal(name, body.review, body.proposal); return reply(res, 200, { ok: true });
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
          const animaticStatus = /^\/api\/animatics\/([^/]+)\/status$/.exec(url);
          if (animaticStatus && req.method === 'GET') return reply(res, 200, animaticJobStatus(decodeURIComponent(animaticStatus[1])));
          if (url === '/api/animatics/cancel' && req.method === 'POST') {
            const body = JSON.parse(await readBody(req)) as { board?: unknown };
            return reply(res, 200, { ok: typeof body.board === 'string' && cancelAnimaticJob(body.board) });
          }
          if (url === '/api/animatics/restore' && req.method === 'POST') {
            const body = JSON.parse(await readBody(req)) as { board?: unknown };
            if (typeof body.board !== 'string') return reply(res, 400, { error: 'Say which storyboard.' });
            return reply(res, 200, (await restoreAnimatic(body.board)).doc);
          }
          if (url === '/api/animatics/start' && req.method === 'POST') {
            const body = JSON.parse(await readBody(req)) as Partial<AnimaticRequest>;
            if (!ENGINES.includes(body.engine as ShotEngine)) return reply(res, 400, { error: 'Choose an engine: ollama, claude, codex or gemini.' });
            if (typeof body.model !== 'string' || !body.model) return reply(res, 400, { error: 'Choose a model.' });
            if (typeof body.board !== 'string') return reply(res, 400, { error: 'Say which storyboard.' });
            const doc = await readStoryboard(body.board), scenes = body.scenes ?? [];
            if (!Array.isArray(scenes) || !scenes.every(id => typeof id === 'string' && doc.scenes.some(s => s.id === id))) return reply(res, 400, { error: 'scenes must be scene ids of this storyboard.' });
            if (body.direction !== undefined && (typeof body.direction !== 'string' || body.direction.length > 4000)) return reply(res, 400, { error: 'Say what to change in at most 4000 characters.' });
            if (body.restyle !== undefined && body.restyle !== 'style' && body.restyle !== 'scenes') return reply(res, 400, { error: 'restyle must be "style" or "scenes".' });
            const blocking = body.blocking ?? {};
            if (!blocking || typeof blocking !== 'object' || Array.isArray(blocking) || !Object.entries(blocking).every(([id, b]) => doc.scenes.some(s => s.id === id)
              && !!b && Array.isArray(b.at) && b.at.length <= MAX_ANIMATIC_FRAMES && b.at.every(t => typeof t === 'number' && t >= 0)
              && Array.isArray(b.frames) && b.frames.length === b.at.length && b.frames.every(f => typeof f === 'string' && PICTURE.test(f) && f.length <= MAX_SEQUENCE_FRAME_CHARS))) {
              return reply(res, 400, { error: `blocking must map scene ids to at most ${MAX_ANIMATIC_FRAMES} frames each ({at: seconds, frames: PNG or JPEG data URLs}).` });
            }
            return reply(res, 202, startAnimaticJob({
              doc, engine: body.engine as ShotEngine, model: body.model,
              ...(typeof body.effort === 'string' && { effort: body.effort }),
              ...(body.direction?.trim() && { direction: body.direction }),
              ...(scenes.length && { scenes }),
              ...(body.restyle && { restyle: body.restyle }),
              ...(body.restyle && Object.keys(blocking).length && { blocking }),
            }));
          }
          const board = /^\/api\/storyboards\/([^/]+)$/.exec(url);
          if (board) {
            const name = decodeURIComponent(board[1]);
            if (req.method === 'GET') return reply(res, 200, await readStoryboard(name));
            if (req.method === 'DELETE') {
              // Nothing may be writing into its files while they go.
              const busy = [
                runningShotJob()?.board === name && 'A run is working on one of its shots',
                takeRenderStatus().job?.board === name && 'Its shots are rendering',
                voiceJobStatus().job?.board === name && 'Its voice-over is being spoken',
                variantsJobStatus().job?.board === name && 'Art directions are being written for it',
                animaticJobStatus(name).job && 'Its 2D animatic is being drawn',
                mockJobStatus(name).job && 'Its sketch is being drawn',
                stillsJobStatus(name).job && 'Its stills are being drawn',
                look2DJobStatus(name).job && 'It is being drawn in a look',
                (await visualReviewStatus(name)).job && 'Its 2D animatics are being reviewed',
                webglBusyUnder({ board: name }) && 'It is being rerendered with WebGL',
                assetJobStatus(name).job && 'Pictures are being found for its assets',
              ].find(Boolean);
              if (busy) return reply(res, 409, { error: `${busy}. Stop that first, then delete it.` });
              return reply(res, 200, { removed: await removeStoryboard(name) });
            }
            if (req.method === 'PUT') {
              const { doc, errors } = checkStoryboard(upgradeStoryboard(JSON.parse(await readBody(req))));
              if (!doc) return reply(res, 422, { error: errors.join(' ') });
              // A planned board's revision log records what the new cut changed.
              return reply(res, 200, await importCut(name, doc));
            }
            if (req.method === 'PATCH') {
              const patch = JSON.parse(await readBody(req)) as StoryboardPatch;
              const saved = await updateStoryboard(name, doc => {
                if (!doc) throw Object.assign(new Error(`No storyboard "${name}".`), { status: 404 });
                const unknown = [...Object.keys(patch.shots ?? {}), ...Object.keys(patch.narration ?? {})].filter(id => !doc.scenes.some(s => s.id === id));
                if (unknown.length) throw Object.assign(new Error(`No scene ${unknown.map(id => `"${id}"`).join(', ')} in "${name}".`), { status: 400 });
                if (patch.narration && doc.brief) throw Object.assign(new Error('A planned storyboard\'s narration is changed in Edit scene, where every change is kept in its revision log.'), { status: 409 });
                if (patch.notes) checkNotes(patch.notes, doc);
                if (patch.title !== undefined && (typeof patch.title !== 'string' || !patch.title.trim() || patch.title.trim().length > MAX_BOARD_TITLE))
                  throw Object.assign(new Error(`A title is 1 to ${MAX_BOARD_TITLE} characters.`), { status: 400 });
                return mergeStoryboard(doc, { ...(patch.title !== undefined && { title: patch.title }), ...(patch.look && { look: patch.look }), ...(patch.voice && { voice: patch.voice }), ...(patch.shots && { shots: patch.shots }), ...(patch.narration && { narration: patch.narration }), ...(patch.notes && { notes: patch.notes }) });
              });
              return reply(res, 200, saved.doc);
            }
          }
          if (url === '/api/shots/status' && req.method === 'GET') {
            const since = Number(new URLSearchParams(query ?? '').get('since') ?? 0);
            return reply(res, 200, shotJobStatus(Number.isFinite(since) ? since : 0));
          }
          if (url === '/api/shots/cancel' && req.method === 'POST') return reply(res, 200, { ok: cancelShotJob() });
          const still = /^\/api\/looks\/([^/]+)\/([^/]+)\/(\d{4}\.jpg)$/.exec(url);
          if (still && (req.method === 'GET' || req.method === 'HEAD')) {
            const full = path.join(lookStillsDir(decodeURIComponent(still[1]), still[2]), still[3]);
            if (!existsSync(full)) return reply(res, 404, { error: 'No such still.' });
            return await serveFile(req, res, full, 'image/jpeg');
          }
          if (url === '/api/looks/delete' && req.method === 'POST') {
            const body = JSON.parse(await readBody(req)) as { board?: unknown; test?: unknown };
            if (typeof body.board !== 'string' || typeof body.test !== 'string' || !LOOK_ID.test(body.test)) return reply(res, 400, { error: 'Say which look test.' });
            const job = runningShotJob();
            if (job?.look && job.name === body.test) return reply(res, 409, { error: 'That look test is still running. Stop it first.' });
            const test = body.test;
            const saved = await updateStoryboard(body.board, doc => {
              if (!doc) throw Object.assign(new Error(`No storyboard "${body.board}".`), { status: 404 });
              return { ...doc, lookTests: (doc.lookTests ?? []).filter(t => t.id !== test) };
            });
            await removeLookTest(body.board, test);
            return reply(res, 200, saved.doc);
          }
          if (url === '/api/looks/variants/status' && req.method === 'GET') return reply(res, 200, variantsJobStatus());
          if (url === '/api/looks/variants/cancel' && req.method === 'POST') return reply(res, 200, { ok: cancelVariantsJob() });
          if (url === '/api/looks/variants/start' && req.method === 'POST') {
            const body = JSON.parse(await readBody(req)) as Partial<VariantsJobRequest>;
            if (!ENGINES.includes(body.engine as ShotEngine)) return reply(res, 400, { error: 'Choose an engine: ollama, claude, codex or gemini.' });
            if (typeof body.model !== 'string' || !body.model) return reply(res, 400, { error: 'Choose a model.' });
            if (typeof body.board !== 'string') return reply(res, 400, { error: 'Say which storyboard.' });
            const read = body.read === true;
            if (!read && !(VARIANT_COUNTS as readonly number[]).includes(body.count as number)) return reply(res, 400, { error: `Ask for ${VARIANT_COUNTS.join(', ')} art directions.` });
            if (body.ask !== undefined && (typeof body.ask !== 'string' || body.ask.length > MAX_ASK_CHARS)) return reply(res, 400, { error: `Say what to explore in at most ${MAX_ASK_CHARS} characters.` });
            const given = body.refs ?? [];
            if (!Array.isArray(given) || given.length > MAX_VARIANT_REFS || !given.every(r => typeof r === 'string' && REF_PATH.test(r))) {
              return reply(res, 400, { error: `Give at most ${MAX_VARIANT_REFS} pictures, each an uploaded reference (refs/…).` });
            }
            return reply(res, 202, startVariantsJob({
              doc: await readStoryboard(body.board), engine: body.engine as ShotEngine, model: body.model, count: read ? 1 : body.count as number, ...(read && { read }),
              ...(body.ask?.trim() && { ask: body.ask.trim() }), ...(given.length && { refs: given }), ...(typeof body.effort === 'string' && { effort: body.effort }),
            }));
          }
          if (url === '/api/looks/variants/delete' && req.method === 'POST') {
            const body = JSON.parse(await readBody(req)) as { board?: unknown; variant?: unknown };
            if (typeof body.board !== 'string' || typeof body.variant !== 'string') return reply(res, 400, { error: 'Say which art direction.' });
            const variant = body.variant;
            const saved = await updateStoryboard(body.board, doc => {
              if (!doc) throw Object.assign(new Error(`No storyboard "${body.board}".`), { status: 404 });
              return { ...doc, lookVariants: (doc.lookVariants ?? []).filter(v => v.id !== variant) };
            });
            return reply(res, 200, saved.doc);
          }
          if (url === '/api/looks/test' && req.method === 'POST') {
            const body = JSON.parse(await readBody(req)) as Partial<LookTestRequest>;
            if (!ENGINES.includes(body.engine as ShotEngine)) return reply(res, 400, { error: 'Choose an engine: ollama, claude, codex or gemini.' });
            if (typeof body.model !== 'string' || !body.model) return reply(res, 400, { error: 'Choose a model.' });
            if (typeof body.board !== 'string') return reply(res, 400, { error: 'Say which storyboard.' });
            const doc = await readStoryboard(body.board);
            if (typeof body.notes !== 'string' || body.notes.length > 8000) return reply(res, 400, { error: 'The art direction is text of at most 8000 characters.' });
            const moments = body.moments;
            if (!Array.isArray(moments) || !moments.length || moments.length > MAX_LOOK_MOMENTS || !moments.every(m => {
              const scene = m && typeof m.scene === 'string' ? doc.scenes.find(s => s.id === m.scene) : undefined;
              return scene && typeof m.t === 'number' && m.t >= 0 && m.t <= durationOf(scene);
            })) return reply(res, 400, { error: `Pick 1 to ${MAX_LOOK_MOMENTS} moments, each a scene of this storyboard and seconds into it.` });
            if (typeof body.render !== 'string' || !Object.hasOwn(LOOK_PRESETS, body.render)) return reply(res, 400, { error: 'Render the stills with eevee or cycles.' });
            const frames = body.frames ?? [];
            if (!Array.isArray(frames) || frames.length > moments.length || !frames.every(f => typeof f === 'string' && PICTURE.test(f) && f.length <= MAX_SEQUENCE_FRAME_CHARS)) {
              return reply(res, 400, { error: 'Send at most one animatic frame per moment, as PNG or JPEG data URLs.' });
            }
            // Restyling needs the earlier test's file, made for the very same moments.
            const from = body.from !== undefined ? doc.lookTests?.find(t => t.id === body.from) : undefined;
            if (body.from !== undefined && (!from || !existsSync(lookFile(doc.id, from.id)))) return reply(res, 404, { error: 'That look test is gone, or has no file to restyle.' });
            if (from && !sameMoments(from.moments, moments)) return reply(res, 400, { error: 'Only a test of the same moments can be restyled. Build the stills again instead.' });
            // Generated art directions are tested by their own text, as saved; several run one after another.
            const asked = body.variants ?? [];
            if (!Array.isArray(asked) || asked.length > MAX_LOOK_MOMENTS || !asked.every(id => typeof id === 'string')) return reply(res, 400, { error: `variants must be at most ${MAX_LOOK_MOMENTS} art direction ids.` });
            const variants = asked.map(id => doc.lookVariants?.find(v => v.id === id));
            if (variants.some(v => !v)) return reply(res, 404, { error: 'Some of those art directions are gone. Reload the page.' });
            const base: Omit<LookJobInput, 'id' | 'notes'> = {
              doc, engine: body.engine as ShotEngine, model: body.model, moments: moments.map(m => ({ scene: m.scene, t: Math.round(m.t * 100) / 100 })),
              render: body.render as LookRender, frames: frames.map(picture), ...(from && { from }), ...(body.review === false && { review: false }),
              ...(typeof body.effort === 'string' && { effort: body.effort }),
              ...(typeof body.vision === 'boolean' && { vision: body.vision }),
              ...(typeof body.numCtx === 'number' && { numCtx: body.numCtx }),
            };
            const newId = (k: number) => `${Date.now().toString(36)}${k}${Math.random().toString(36).slice(2, 6)}`;
            // A variant written from pictures of its own is tested with them beside the look references.
            const own = (v?: LookVariant) => v?.refs?.length ? { refs: v.refs } : {};
            // A variant is tested with its own parts; the field with the look's, as long as it has them.
            const spec = (v?: LookVariant) => v ? v.spec && { spec: v.spec } : doc.look?.spec && { spec: doc.look.spec };
            if (variants.length > 1) return reply(res, 202, startLookBatch(variants.map((v, k) => ({ ...base, id: newId(k), notes: v!.notes, variant: v!.id, ...own(v), ...spec(v) }))));
            return reply(res, 202, startLookJob({ ...base, id: newId(0), notes: variants[0]?.notes ?? body.notes, ...(variants[0] && { variant: variants[0].id }), ...own(variants[0]), ...spec(variants[0]) }));
          }
          if (url === '/api/looks/apply' && req.method === 'POST') {
            const body = JSON.parse(await readBody(req)) as { board?: unknown; test?: unknown };
            if (typeof body.board !== 'string' || typeof body.test !== 'string' || !LOOK_ID.test(body.test)) return reply(res, 400, { error: 'Say which look test.' });
            const doc = await readStoryboard(body.board), test = doc.lookTests?.find(t => t.id === body.test);
            if (!test) return reply(res, 404, { error: 'That look test is gone. Reload the page.' });
            const job = runningShotJob();
            if (job?.look && job.name === test.id) return reply(res, 409, { error: 'That look test is still running.' });
            // A test from before kits were written gets one now, from its file.
            const kit = test.kit ?? (test.stills && existsSync(lookFile(doc.id, test.id)) ? await exportKit(doc.id, test.id) : undefined);
            const id = test.id;
            const saved = await updateStoryboard(body.board, board => {
              if (!board) throw Object.assign(new Error(`No storyboard "${body.board}".`), { status: 404 });
              return {
                ...mergeStoryboard(board, { look: { notes: test.notes, spec: test.spec ?? board.look?.spec ?? null, kit: kit ? { test: id, at: Date.now() } : null } }),
                lookTests: (board.lookTests ?? []).map(t => t.id === id && kit && !t.kit ? { ...t, kit } : t),
              };
            });
            return reply(res, 200, saved.doc);
          }
          if (url === '/api/shots/sequence' && req.method === 'POST') {
            const body = JSON.parse(await readBody(req)) as Partial<SequenceRequest>;
            if (!ENGINES.includes(body.engine as ShotEngine)) return reply(res, 400, { error: 'Choose an engine: ollama, claude, codex or gemini.' });
            if (typeof body.model !== 'string' || !body.model) return reply(res, 400, { error: 'Choose a model.' });
            if (typeof body.board !== 'string') return reply(res, 400, { error: 'Say which storyboard to build.' });
            const doc = await readStoryboard(body.board), ids = new Set(doc.scenes.map(s => s.id));
            // A render of the sequence opens the file again for every shot: changing it halfway would mix two versions.
            const render = takeRenderStatus().job;
            if (render?.sequence && render.board === doc.id) return reply(res, 409, { error: 'The whole video is rendering. Wait for it or cancel it first.' });
            const shots = body.shots ?? [];
            if (!Array.isArray(shots) || !shots.every(id => typeof id === 'string' && ids.has(id))) return reply(res, 400, { error: 'shots must be scene ids of this storyboard.' });
            const blocking = body.blocking ?? {};
            if (!blocking || typeof blocking !== 'object' || Array.isArray(blocking)) return reply(res, 400, { error: 'blocking must map scene ids to their animatic frames.' });
            for (const [id, b] of Object.entries(blocking)) {
              if (!ids.has(id)) return reply(res, 400, { error: `No scene "${id}" in "${doc.id}".` });
              if (!b || !Array.isArray(b.at) || b.at.length > MAX_SEQUENCE_FRAMES || !b.at.every(f => typeof f === 'number' && f >= 0 && f <= 1)
                || !Array.isArray(b.frames) || b.frames.length > b.at.length || !b.frames.every(f => typeof f === 'string' && PICTURE.test(f) && f.length <= MAX_SEQUENCE_FRAME_CHARS)) {
                return reply(res, 400, { error: `Send at most ${MAX_SEQUENCE_FRAMES} animatic frames per scene, as PNG or JPEG data URLs, each with its fraction of the scene.` });
              }
            }
            if (body.restyle !== undefined && !['surface', 'form', 'motion'].includes(body.restyle)) return reply(res, 400, { error: 'restyle is surface, form or motion.' });
            const stopped = typeof body.continues === 'number' ? doc.sequence?.runs?.find(r => r.at === body.continues) : undefined;
            if (body.continues !== undefined && !stopped) return reply(res, 404, { error: 'That run is not in the sequence\'s history.' });
            // The notes to address: the ones asked for, or the stopped run's that are still open.
            const asked = stopped ? stopped.notes ?? [] : body.notes ?? [];
            if (!Array.isArray(asked) || !asked.every(id => typeof id === 'string')) return reply(res, 400, { error: 'notes must be note ids.' });
            const notes = openNotes(doc).filter(n => asked.includes(n.id));
            if (!stopped && notes.length < asked.length) return reply(res, 409, { error: 'Some of those notes are gone or already addressed. Reload the page and try again.' });
            // A run given notes works on their shots too, unless it works on every shot.
            const picked = stopped ? stopped.shots ?? [] : shots;
            const focus = picked.length ? doc.scenes.flatMap((s, i) => picked.includes(s.id) || notes.some(n => scenesIn(doc, n.start, n.end).includes(i)) ? [s.id] : []) : [];
            return reply(res, 202, startSequenceJob({
              doc, engine: body.engine as ShotEngine, model: body.model,
              ...(typeof body.effort === 'string' && { effort: body.effort }),
              direction: typeof body.direction === 'string' ? body.direction.slice(0, 4000) : '',
              fresh: body.fresh === true,
              // A run that continues works on what the stopped one was asked to.
              focus, notes,
              ...(stopped && { continues: stopped.at, continuing: { direction: stopped.direction, error: stopped.error ?? '', steps: stopped.steps ?? [] } }),
              blocking: Object.fromEntries(Object.entries(blocking).map(([id, b]) => [id, b.frames.map((f, i) => ({ at: b.at[i], image: picture(f) }))])),
              ...(typeof body.vision === 'boolean' && { vision: body.vision }),
              ...(typeof body.numCtx === 'number' && { numCtx: body.numCtx }),
              ...(body.restyle && { restyle: body.restyle }),
            }));
          }
          if (url === '/api/shots/build' && req.method === 'POST') {
            const body = JSON.parse(await readBody(req)) as Partial<ShotRequest>;
            if (!ENGINES.includes(body.engine as ShotEngine)) return reply(res, 400, { error: 'Choose an engine: ollama, claude, codex or gemini.' });
            if (typeof body.model !== 'string' || !body.model) return reply(res, 400, { error: 'Choose a model.' });
            if (typeof body.board !== 'string' || typeof body.scene !== 'string') return reply(res, 400, { error: 'Say which storyboard scene to build.' });
            const doc = await readStoryboard(body.board);
            const index = doc.scenes.findIndex(s => s.id === body.scene);
            if (index < 0) return reply(res, 404, { error: `No scene "${body.scene}" in "${body.board}".` });
            const blocking = body.blocking ?? [];
            const at = body.blockingAt ?? BLOCKING_AT;
            if (!Array.isArray(at) || at.length > MAX_KEY_FRAMES || !at.every(f => typeof f === 'number' && f >= 0 && f <= 1)) {
              return reply(res, 400, { error: `blockingAt must be at most ${MAX_KEY_FRAMES} fractions of the scene.` });
            }
            if (!Array.isArray(blocking) || blocking.length > at.length || !blocking.every(b => typeof b === 'string' && b.startsWith('data:image/png;base64,') && b.length <= MAX_BLOCKING_CHARS)) {
              return reply(res, 400, { error: `Send at most ${at.length} blocking frames, as PNG data URLs.` });
            }
            // The studio this request came through, which the run renders its scene in.
            const studioUrl = req.headers.host ? `http://${req.headers.host}` : undefined;
            const stopped = typeof body.continues === 'number' ? doc.scenes[index].shot?.runs?.find(r => r.at === body.continues) : undefined;
            if (body.continues !== undefined && !stopped) return reply(res, 404, { error: 'That run is not in this shot\'s history.' });
            return reply(res, 202, startShotJob({
              doc, index, engine: body.engine as ShotEngine, model: body.model,
              ...(typeof body.effort === 'string' && { effort: body.effort }),
              direction: typeof body.direction === 'string' ? body.direction.slice(0, 4000) : '',
              fresh: body.fresh === true,
              ...(body.target === 'blender' && { target: 'blender' as const }),
              ...(stopped && { continues: stopped.at, continuing: { direction: stopped.direction, error: stopped.error ?? '', steps: stopped.steps ?? [] } }),
              blocking: blocking.map((b, i) => ({ at: at[i], image: png(b) })),
              ...(typeof body.vision === 'boolean' && { vision: body.vision }),
              ...(typeof body.numCtx === 'number' && { numCtx: body.numCtx }),
              ...(studioUrl && { studioUrl }),
            }));
          }
          reply(res, 404, { error: 'Not found' });
        } catch (e) {
          const err = e as NodeJS.ErrnoException & { status?: number };
          reply(res, err.status ?? (err.code === 'ENOENT' ? 404 : err instanceof SyntaxError ? 400 : 500), { error: err.code === 'ENOENT' ? 'No such storyboard.' : err.message });
        }
      });
    },
  };
}
