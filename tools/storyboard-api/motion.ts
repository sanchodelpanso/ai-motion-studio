// The motion graph (docs/motion-graph-plan.md): a board's scenes as graphs of nodes, for the Motion graph workspace.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, openSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import path from 'node:path';
import { readBody, reply, type Routes } from '../http.ts';
import { ROOT } from '../paths.ts';
import { LOOP_ROUNDS } from '../../src/chat/types.ts';
import { produceAlive, produceFile, produceProblem, readProduce } from '../motion/produce.ts';
import { componentRunning, partCheck, writeComponent } from '../motion/component-agent.ts';
import { listVectors, removeVector, setVectorParts, traceRequest } from '../motion/vectors.ts';
import { checkLines, listMeasures, measureRequest, removeMeasure } from '../motion/measures.ts';
import { sequenceRunning, writeSequence, writeTakeByHand } from '../motion/sequence-agent.ts';
import { shareTypes } from '../motion/share.ts';
import { componentsJobStatus, startComponentsJob } from '../motion/components-job.ts';
import { focusText } from '../../src/mg/focus.ts';
import { overlapText } from '../../src/mg/overlap.ts';
import { isWord } from '../../src/mg/time.ts';
import { applyOps, refused, type Op } from '../../src/mg/ops.ts';
import { codeFallbacks, codeProblem, componentsOf, logOps, motionPlay, motionSource, motionView, readCode, readMotion, sceneView, spanOf, timingOf, writeMotion } from '../motion/store.ts';
import { validate } from '../../src/mg/validate.ts';
import { atMoment, projectMap, whereIs } from '../motion/project-map.ts';
import { MOTION_DIR, depsReport } from '../motion/continuity.ts';
import { ack as ackCopy, apply as applyCopy, dependentsOf, diff as diffCopy, drop as dropCopy, record as recordCopy } from '../motion/lineage.ts';
import { readStoryboard, updateStoryboard } from '../storyboard-store.ts';
import { readApproach } from '../approaches.ts';
import { listLibraryLooks } from '../look-library-store.ts';
import { listLooks3d } from '../motion/looks3d.ts';
import { applyStillParts, makeStill, stillCode, type StillRequest } from '../motion/still3d.ts';
import { drawSequenceFrames, settledMoments } from '../motion/frames.ts';
import { extractPalette, proposePalette, readExtracted, rolesOf } from '../motion/palette.ts';
import { ENGINE_IDS, type EngineId } from '../../src/agents/engines.ts';
import { paletteOf, readRules, rulesText, scanParts, scanText } from '../motion/rules.ts';
import { scanJumps } from '../motion/pops.ts';
import { addLocalType, applyLook, keepKnobs, copyTake, newBoardType, ownLook, editTypeCode, forkType, lookHelpers, lookKnobs, readTypeCode, restoreTypeCode, setOverlay, setSceneLook, takesOf, typeHistory } from '../motion/edits.ts';
import { during } from '../activity.ts';
import { codePart } from '../chat/code-read.ts';
import { restoreVersion, typeVersionCode, typeVersions } from '../motion/versions.ts';
import type { ChannelSpec, Clip, Instance, MotionDoc, MotionSceneView, MotionView } from '../../src/mg/types.ts';
import { durationOf, frameOf, type StoryboardDoc } from '../../src/storyboard/types.ts';

/** The engine of the Blender frame rendering now, if one is (one at a time: each is a whole Blender). */
let blenderFrame: string | null = null;
/** A Blender export of a stretch of the video's 3D takes (POST …/motion/blender-export), the last one per board. */
interface BlenderExportJob {
  id: string; board: string; state: 'rendering' | 'done' | 'failed' | 'cancelled'; engine: 'cycles' | 'eevee'; fps: number; width: number; samples: number; noise: number; denoise: boolean; motionBlur: boolean;
  windows: { key: string; from: number; to: number; frames: number; dir: string; done: boolean; ready?: number }[];
  started: number; finished?: number; error?: string; child?: import('node:child_process').ChildProcess;
  progress: { window: number; windows: number; frame: number; frames: number; sample: number; samples: number; recorded: number; phase: 'recording' | 'building' | 'rendering' };
}
/** The file a window's frames stream into as Blender writes them (scripts/model-trip/render-take.ts startStream): a fragmented MP4, playable while it grows. */
const LIVE = (engine: string) => `${engine}-live.mp4`;
const blenderExports = new Map<string, BlenderExportJob>();
/**
 * What recorded the take for Blender (scripts/world/world-page.ts recordTake, blender_take.py), written beside a finished
 * render: one made by an older recorder is not reused as it is. Until 2026-11-23 a code node's objects were carried by name
 * and its materials by their last look, so a render left out what a type moves without naming it and what fades.
 */
const BLENDER_REC_REV = 2;

/** The take that plays a scene when it spans several scenes (one shot through them), if one does. */
async function shotOf(board: string, scene: string): Promise<{ key: string; span: string[] } | null> {
  const motion = await readMotion(board), key = motion?.play?.[scene], span = key ? motion?.sequences[key]?.span : undefined;
  return key && span && span.length > 1 ? { key, span } : null;
}
/** Why a scene inside a shot is not given a take of its own: it is restaged in the shot (or cut, when the creator asks). */
const inShotError = (scene: string, shot: { key: string; span: string[] }, what: string) =>
  `${scene} plays inside ${shot.key}, one shot with no cuts through ${shot.span.length} scenes (${shot.span[0]} … ${shot.span.at(-1)}): to ${what} would cut the shot at both ends, and the new take would start from nothing, without the shot's world or look. Restage it in ${shot.key} itself: the parts it needs by hand (edit_motion code on the board's types, so each thing stays one model wherever it appears), ops on ${shot.key}'s clips on the scene's words, its overlay; its stills start from the shot (still3d from: {key: "${shot.key}", at}). To try a version of it while ${shot.key} plays on as it is, copy the shot (edit_motion copy) and change the copy alone. Send cut: true only when the creator asks for a cut there.`;

/**
 *   POST  /api/storyboards/<name>/approach                {approach}: how the board is shown (library/approaches), until its
 *                                                         first take is written; 409 once it has one
 *   GET   /api/storyboards/<name>/motion                  the board's graphs: components, and each scene's nodes and
 *                                                         clips solved on its voice, with its problems (MotionView)
 *   GET   /api/storyboards/<name>/motion/<scene>/source   the look's components compiled for that scene, to draw it in full
 *   GET   /api/storyboards/<name>/motion/<key>/summary    a take's graph in short, for the chat: where each scene of a shot
 *                                                         plays on its clock, its nodes and types, its clips one line each
 *                                                         while they fit, else counted by scene and node, and its problems;
 *                                                         ?scene=<id>,<id>: those scenes' clips and the nodes they move;
 *                                                         ?node=<id>,<id>: those nodes whole and their clips; ?clip=<id>,<id>:
 *                                                         those clips whole (keys and all), with where each plays
 *   POST  /api/storyboards/<name>/motion/still/apply-parts {asset}: a still's part copies made the video's (each kept old)
 *   POST  /api/storyboards/<name>/motion/still            StillRequest {scene, title, about?, at?, camera, nodes, replace?, look?,
 *                                                         parts?: {<type>: {edits | code}}, oneoffs?, overlay?, ref?, probe?}: a
 *                                                         3D still, one frozen moment built from the video's own parts and
 *                                                         drawn in its 3D look, kept as a picture asset and in motion.stills
 *                                                         (no model): {asset, src, jpeg}
 *                                                         probe: a JS expression run in the render page after it draws,
 *                                                         returned as {probe: <its value as text>}, nothing saved
 *   POST  /api/storyboards/<name>/motion/<key>/compose    {scenes?, from?, to?, pictures?, most?, rel?, focus?, still?}: a 3D
 *                                                         take's composition measured with no model (motion/compose.ts):
 *                                                         {key, findings, text, pictures, stats, edges}; kept under
 *                                                         renders/compose/<board>/<take>.json when the whole take is measured
 *   POST  /api/storyboards/<name>/motion/<key>/frames     {times?, width?}: a take drawn as the players draw it, at those
 *                                                         moments (left out, where its moments settle): {frames: [{t, jpeg}],
 *                                                         warnings?}: warnings name parts drawn with their last good code;
 *                                                         rects: true adds each node's place, plan: true (3D) the plan
 *                                                         from straight above, {jpeg, text} (src/mg/plan3d.ts),
 *                                                         crossings: true (3D) each frame's words measured: lines
 *                                                         through them, words over words, words cut by the edge;
 *                                                         view: "focus" draws each frame in the Focus view instead
 *                                                         (src/mg/focus-view.ts: greyed, what the voice is on filled
 *                                                         in, leftovers hatched), view: "overlap" in the Overlap view
 *                                                         (src/mg/overlap-view.ts: the frame in a margin of the world,
 *                                                         what hides what and what the edge cuts), each with what it
 *                                                         marks measured ({focus | overlap, viewText})
 *                                                         (src/mg/crossings.ts); words: true (3D) every word each
 *                                                         frame shows, [{s, box (frame px), by}], and covered: words
 *                                                         something of another node covers; own: true or {long?, pad?,
 *                                                         motion?, foot?, pairs?} (3D) each frame's owner map and
 *                                                         attention map (src/mg/own.ts, attention.ts); sig: true (3D) no
 *                                                         picture, each frame's brightness on a 48 px grid; area: [x, y, w, h]
 *                                                         (percent of the frame, 3D) only that area, drawn finer (a close-up)
 *   GET   /api/storyboards/<name>/motion/rules?types=     the video's design rules (look/rules.json) as text, and its parts'
 *                                                         code scanned against them (?types= only those): {rules, text, scan}
 *   POST  /api/storyboards/<name>/motion/<key>/jumps      {scene?}: where that scene of the take jumps (part of the frame
 *                                                         changing within one frame at a point of its graph): {points,
 *                                                         jumps: [{t, box, nodes, causes, size}], sheet, text}
 *   POST  /api/storyboards/<name>/motion/<key>/blender-frame  {t, engine: cycles | eevee}: one frame of a 3D take rendered
 *                                                         in Blender (scripts/model-trip/render-take.ts, its own folder
 *                                                         under renders/model-trip/<board>/frames): {url, seconds}; one at
 *                                                         a time (409 while one renders)
 *   POST  /api/storyboards/<name>/motion/blender-export    {windows: [{key, from, to}] (each a 3D take's window on its own
 *                                                         clock), fps, width, engine, samples, noise (Cycles' adaptive
 *                                                         threshold), denoise, motionBlur (Blender's own)}: those windows rendered in Blender, one after
 *                                                         another, under renders/model-trip/<board>/export/<stamp>; {cancel:
 *                                                         true} stops it; GET: the last job, its windows' frame folders, and per window
 *                                                         `ready` (frames in its live video) and `live` (<engine>-live.mp4, a fragmented MP4
 *                                                         the frames stream into as Blender writes them: playable while it grows); `resume: true` carries
 *                                                         on the newest unfinished render with the same settings and stretches from its first missing frame
 *   GET   /api/storyboards/<name>/motion/map               the board's map: each scene's take, clips file and parts; each
 *                                                         part's files, functions by line, channels and who drives them;
 *                                                         what holds (shots, spans out of step): {full, short}
 *   GET   /api/storyboards/<name>/motion/deps              what the board depends on: copies (lineage.json) and what changed
 *                                                         in their originals since, live links (carry, extends, a take's own
 *                                                         copy of a part), things that jump at a cut between takes: {lines,
 *                                                         links, jumps}; POST {action: diff | apply | ack | drop, id}, {action:
 *                                                         add, source, copy, note?} (record a copy made by hand), {action:
 *                                                         touched, file} (what depends on a file just changed: {lines})
 *   POST  /api/storyboards/<name>/motion/where             {text}: every place it is in the board's files, each named (a
 *                                                         part and where it plays, a clip and when): {lines}
 *   POST  /api/storyboards/<name>/motion/at                {scene, t} (seconds into it) or {take, t}: the clips playing and
 *                                                         starting, and every node's channels at that moment: {lines}
 *   POST  /api/storyboards/<name>/motion/check             {names?}: what would not build or play, nothing drawn: each
 *                                                         part's code parses (file:line in a part of several files), each
 *                                                         take's graph holds, its words found: {ok, lines}
 *   POST  /api/storyboards/<name>/motion/write-many       {scene, stills: [asset…], engine?, model?, effort?}: a take written
 *                                                         from each 3D still, side by side, at once (take "from-<asset>");
 *                                                         answers when all are done: {takes: [{still, key?, error?}]}
 *   POST  /api/storyboards/<name>/motion/write            {scene, fresh?, take?, still?, engine?, model?, cut?}: the sequence agent writes
 *                                                         the scene as a new take (from a still of it or of another scene,
 *                                                         kept), and answers when it is saved; GET says
 *                                                         which scene it is writing, if any. A scene that plays
 *                                                         inside a take spanning several scenes (one shot) is 409:
 *                                                         it is restaged in that take, unless cut: true (the
 *                                                         creator wants the shot cut there)
 *   GET   /api/storyboards/<name>/motion/code?type=&key=  a type's code (a take's own copy, with key, else the board's): whole
 *                                                         when short, else an outline; &find=, &lines=<a>-<b>, &from=: a part
 *   POST  /api/storyboards/<name>/motion/code             {type, key?, edits?: [{find, replace}] | code}: the code changed by
 *                                                         hand, checked (the contract, its specimen) and kept, the old one
 *                                                         under _history/: {file, local, specimen?, compare?: a 2D part held
 *                                                         up to the creator's picture where its "// ref:" line says it is}
 *   GET   /api/storyboards/<name>/motion/vectors          the things traced from pictures: each one's name, size, shapes, parts
 *   POST  /api/storyboards/<name>/motion/vector           {name, picture: {b64, mime?} | {plan: <its plan picture, from 1>},
 *                                                         area?: [x0, y0, x1, y1] as fractions, detail?: fine|medium|smooth}:
 *                                                         the thing in that area traced into vector shapes (vtracer, lifted
 *                                                         from its ground), kept as the board's vector for vec(): {sheet}
 *   POST  /api/storyboards/<name>/motion/vector/parts     {name, parts: {<part>: {box: [x0, y0, x1, y1], joint: [x, y],
 *                                                         parent?}}} as fractions of it: its shapes laid on its parts
 *   DELETE /api/storyboards/<name>/motion/vector?name=    a vector taken away
 *   GET   /api/storyboards/<name>/motion/measures         the things measured in pictures: each one's name, type, size, regions
 *   POST  /api/storyboards/<name>/motion/measure          {name, type?, picture: {b64, mime?} | {plan: n}, area?: [x0, y0, x1, y1]
 *                                                         as fractions, colours?, detail?, mask?: "all"}: the thing's regions of
 *                                                         colour as outlines in the part's units (tools/motion/measures.ts), to
 *                                                         draw it by hand from; the part `type` is held up to them when its code
 *                                                         changes: {regions (lines), map}
 *   DELETE /api/storyboards/<name>/motion/measure?name=   a measure taken away
 *   POST  /api/storyboards/<name>/motion/compare          {type, key?, picture?: {b64, mime?, area?, name?}}: a part's sheet,
 *                                                         and the part at rest beside the area of a picture (given, else the
 *                                                         creator's its ref line names) at the same height and laid over it,
 *                                                         under a grid of tenths, with the main colours of each (no model)
 *   GET   /api/storyboards/<name>/motion/versions?type=&key=  a type's earlier code for the component studio's filmstrip: the changes kept under _history/ and the commits of its file, newest first: [{id, at, label, lines}]
 *   POST  /api/storyboards/<name>/motion/versions/restore  {type, key?, id}: a version put back, checked like any change of the code (the code now is kept)
 *   GET   /api/storyboards/<name>/motion/<scene>/source?type=&version=<id>&key=  the scene's source with that one type drawn with that version of its code
 *   GET   /api/storyboards/<name>/motion/history?type=&key=  a type's earlier code, each version kept by a hand edit
 *   POST  /api/storyboards/<name>/motion/history/restore  {type, key?, at}: a kept version put back (the code now is kept)
 *   POST  /api/storyboards/<name>/motion/fork             {key, type}: a board type copied into the take, to change there alone
 *   GET   /api/storyboards/<name>/motion/takes            the board's takes in short: each one's key, scene, span (one shot through
 *                                                         several scenes) and the scenes it plays
 *   POST  /api/storyboards/<name>/motion/copy             {from, take}: the take copied whole as "<scene>@<take>", its own types'
 *                                                         code and overlay with it, not played: a version beside the one that
 *                                                         plays, to change on its own (a shot copies span and all)
 *   POST  /api/storyboards/<name>/motion/local            {key, type, about, code, size?, params?, channels?, node?: {id, at,
 *                                                         params?}}: a one-off type of the take with free code, and its node
 *   POST  /api/storyboards/<name>/motion/overlay          {key, code? | edits? | clear: true}: a 3D take's canvas code over its
 *                                                         picture, function draw(c, s, d) in frame px
 *   POST  /api/storyboards/<name>/motion/scene-look       {key, look: {palette?, tune?, code?} | null}: the take's own turn of
 *                                                         the 3D look, on top of the board's
 *   GET   /api/storyboards/<name>/motion/look/knobs       the 3D look's knobs as the board draws them (values: each one's worth
 *                                                         after every layer of code; live: the ones that change the picture;
 *                                                         hidden: set again by code, unread or overridden), palette, hand
 *   POST  /api/storyboards/<name>/motion/look/knobs       {tune?, palette?} | {back: true} | {clear: true}: knobs set by hand,
 *                                                         run after all the look's code (Blender renders read them too)
 *   POST  /api/storyboards/<name>/motion/look/palette     {action: "extract", video?, frames?}: the colours that dominate the video (its own
 *                                                         picture, or a video file by its full path), kept in look/extracted.json and
 *                                                         returned by GET …/look/knobs (extracted, roles) | {action: "propose", engine,
 *                                                         model?, effort?, brief?}: a colour per palette field from an agent, not kept
 *   GET   /api/storyboards/<name>/motion/look/helpers     what the look's code defines (P, LOOK, its helpers) and what the board
 *                                                         owns of it in its turn; ?name=<helper>: one as code (&from=)
 *   POST  /api/storyboards/<name>/motion/look/apply       {from: <still asset>} | {look, name?} | {own: [helpers], edits?} |
 *                                                         {edits: [{find, replace}]} | {clear: true} | {back: true}: the board's
 *                                                         turn of its look (2D or 3D), drawn everywhere; own copies the look's
 *                                                         helpers into the turn's code, so edits there change how every part
 *                                                         drawn with them looks (a 2D turn is kept only if every part draws)
 *   POST  /api/storyboards/<name>/motion/look/own         {code?, from?: {library, version?}, name?, notes?}: the video's own 2D
 *                                                         look (its style as code the board keeps, never the library's):
 *                                                         from code, a library look's style, or (neither) the look the parts
 *                                                         draw on now with the board's turn folded in; kept only if every part
 *                                                         still draws on it; the video then plays in it
 *   POST  /api/storyboards/<name>/motion/take             {key: "<scene>@<take>", graph}: a take written by hand, checked as the
 *                                                         agent's are (validation, words, timing), kept and not played
 *   POST  /api/storyboards/<name>/motion/type/new         {type, about, code, size?, params?, channels?}: a board type made by
 *                                                         hand, kept only if it draws on its specimen sheet
 *   POST  /api/storyboards/<name>/motion/type             {type, key?, about?, channels?}: a type's description, what its code
 *                                                         is written from (its code is not written again by this), and
 *                                                         channels added to it for clips to drive (key: a take's own copy)
 *   POST  /api/storyboards/<name>/motion/component        {type, key?, force?}: the component job writes a type's code in the look
 *                                                         (a type made by hand is refused without force: true)
 *                                                         (key: the take whose own type it is), checked on its specimen
 *                                                         sheet; answers when it is saved. GET says which type it is writing
 *   POST  /api/storyboards/<name>/motion/produce          {engine, model, effort?, rounds: 0–3}: the whole video produced from its
 *                                                         reference pictures in a process of its own (tools/motion/produce.ts):
 *                                                         the look's base, every scene's graph and its types' code, the
 *                                                         repeated code lifted into the look, then the review loop for the
 *                                                         rounds asked. GET its state (null: never run); DELETE stops it
 *   POST  /api/storyboards/<name>/motion/components       {key, engine?, model?, effort?}: the code of every type the take
 *                                                         places that has none, written one after another in the background
 *                                                         (each about a minute); GET says which it is on, and how the last ended
 *   POST  /api/storyboards/<name>/motion/ops              {key, ops}: ops on a scene's graph, by hand (src/mg/ops.ts),
 *                                                         checked as a batch and logged; answers the scene solved again
 *                                                         and the ops that undo them, or 422 with where it is refused
 *   GET   /api/storyboards/<name>/motion/play             the takes chosen to play in the video, solved and with their
 *                                                         components' code, for every player (src/mg/playback.ts)
 *   POST  /api/storyboards/<name>/motion/play             {scene, key, cut?}: that take plays the scene in the video; key null:
 *                                                         the scene plays its drawing again; a take put in the middle
 *                                                         of a shot (a take spanning several scenes) is 409 unless
 *                                                         cut: true
 *   POST  /api/storyboards/<name>/motion/share            {key, types?}: a take's own types made the board's, with their
 *                                                         code and sheets; says which stayed the take's and why
 *   GET   /api/storyboards/<name>/motion/look             the look its graphs are made in (null: the board is not a motion
 *                                                         graph yet), whether it can still change (no take written), and
 *                                                         the looks it can be made in: the board's own 2D looks, the
 *                                                         library's drawn 2D looks, and the library's 3D looks
 *   POST  /api/storyboards/<name>/motion/look             {look}: the board made a motion graph in that look ("<board look
 *                                                         id>", {library, version}, or {library, dim: "3d"}), or its look
 *                                                         changed while it has no take; 409 once it has one. {look3d}: the
 *                                                         3D world a board that mixes 2D and 3D makes its 3D scenes in
 *                                                         ({library}, or null), until one is written
 */
/** Ops on one board's graph one batch at a time, so two drags never read the same graph. */
const queues = new Map<string, Promise<unknown>>();
const inTurn = <T>(board: string, job: () => Promise<T>): Promise<T> => {
  const next = (queues.get(board) ?? Promise.resolve()).catch(() => {}).then(job);
  queues.set(board, next);
  return next;
};

/** Who wrote a board type's code ("hand": made by hand, often from the look's own parts; "model": the component job). */
const motionMade = (view: { defs: Record<string, unknown> }, type: string) => ((view.defs[type] as { made?: { by?: string } } | undefined)?.made?.by);

/** How much of a summary's clips come as lines before it says to read them by scene or by node (the chat's api answers are cut at 14k). */
const SUMMARY_CLIPS = 6000;
/**
 * A take's graph in short, for the chat: what it is, where each scene of a shot plays on its clock, its nodes and types,
 * and its clips one line each while they fit, else counted by scene and node. ?scene=<id>,…: those scenes' clips and
 * the nodes they move; ?node=<id>,…: those nodes whole and their clips; ?clip=<id>,…: clips whole (keys and all), with
 * the ids near any it does not have.
 */
export function takeSummary(doc: StoryboardDoc, view: MotionView, sv: MotionSceneView, q: URLSearchParams): [number, unknown] {
  const { key, seq } = sv, solved = new Map(sv.solved), cut = (t: string, n: number) => t.length > n ? `${t.slice(0, n - 1)}…` : t;
  const list = (k: string) => q.get(k)?.split(',').map(s => s.trim()).filter(Boolean) ?? [];
  const r2 = (t: number) => Math.round(t * 100) / 100;
  // where each scene of a shot plays on its clock; a take of one scene is that scene, through all of it
  const windows = (seq.span?.length ?? 0) > 1 ? spanOf(doc, seq).map(x => ({ scene: x.scene.id, title: x.scene.title, from: r2(x.at), to: r2(x.at + durationOf(x.scene)) }))
    : [{ scene: sv.scene, title: sv.title, from: 0, to: r2(sv.duration) }];
  const sceneOf = (c: Clip) => { const t = solved.get(c.id)?.[0] ?? 0; return (windows.findLast(w => t >= w.from - 0.001) ?? windows[0]).scene; };
  const does = (c: Clip) => c.verb === 'keys' ? `keys ${c.channel}` : c.verb === 'drive' ? `${c.channel} → ${c.to ?? 1}` : c.verb;
  const clipLine = (c: Clip) => { const p = solved.get(c.id); return `${c.id} · ${c.target} · ${does(c)}${p ? ` · ${r2(p[0])}–${r2(p[1])} s` : ''}${isWord(c.start) ? ` · on "${c.start.said}"` : ''}${c.by === 'hand' ? ' · by hand' : ''}`; };
  const at = (n: Instance) => [n.at.x, n.at.y, ...(n.at.z !== undefined ? [n.at.z] : [])].map(v => r2(v)).join(', ');
  const nodeLine = (n: Instance, about = 0) => `${n.id} (${n.type})${n.parent ? ` in ${n.parent}` : ''} at ${at(n)}${n.type === 'camera' || n.type === 'group' || sv.coded.includes(n.type) ? '' : ' · no code'}${about ? ` — ${cut(n.about, about)}` : ''}`;
  const clipsOf = (keep: (c: Clip) => boolean) => seq.clips.filter(keep).map(clipLine);
  const READ = 'Read more of it on this route: ?scene=<id>,… a scene\'s clips (one line each) and the nodes they move; ?node=<id>,… those nodes whole (params and all) and their clips; ?clip=<id>,… clips whole (keys and all): read one before changing it with ops.';

  const clips = list('clip');
  if (clips.length) {
    const found = clips.filter(id => seq.clips.some(c => c.id === id)), missing = clips.filter(id => !found.includes(id));
    // what a missing id comes near: clips that start the same way (up to its last part), the nearest numbers first,
    // else those on the node it names
    const near = (id: string) => {
      const stem = id.includes('-') ? id.slice(0, id.lastIndexOf('-') + 1) : id, head = id.split('-')[0], n = Number(id.slice(stem.length));
      const like = seq.clips.filter(c => c.id.startsWith(stem)), on = like.length ? like : seq.clips.filter(c => c.target === head || c.target === id);
      const by = Number.isFinite(n) && like.length ? [...on].sort((a, b) => Math.abs(Number(a.id.slice(stem.length)) - n) - Math.abs(Number(b.id.slice(stem.length)) - n) || 0) : on;
      return on.length ? `${id}: none; ${on.length > 12 ? `${on.length} like it, the nearest` : 'like it'}: ${by.slice(0, 12).map(c => `${c.id} (${solved.get(c.id)?.map(r2).join('–') ?? '?'} s)`).join(', ')}` : `${id}: none, and none like it (read the clips by ?scene= or ?node=)`;
    };
    if (!found.length) return [404, { error: `${key} has no clip ${missing.map(id => `"${id}"`).join(', ')}.\n${missing.map(near).join('\n')}` }];
    return [200, { key, clips: found.map(id => ({ ...seq.clips.find(c => c.id === id)!, plays: solved.get(id) })), ...(missing.length && { missing: missing.map(near) }) }];
  }
  const scenes = list('scene'), nodes = list('node');
  if (scenes.length) {
    const bad = scenes.filter(s => !windows.some(w => w.scene === s));
    if (bad.length) return [404, { error: `${key} does not play ${bad.join(', ')}: it plays ${windows.map(w => w.scene).join(', ')}.` }];
    const mine = seq.clips.filter(c => scenes.includes(sceneOf(c))), moved = new Set(mine.map(c => c.target));
    return [200, { key, scenes: windows.filter(w => scenes.includes(w.scene)).map(w => `${w.scene} "${w.title}": ${w.from}–${w.to} s on ${key}'s clock`),
      nodes: seq.instances.filter(n => moved.has(n.id)).map(n => nodeLine(n, 120)), clips: mine.map(clipLine), read: READ }];
  }
  if (nodes.length) {
    const bad = nodes.filter(id => !seq.instances.some(n => n.id === id));
    if (bad.length) return [404, { error: `${key} has no node ${bad.map(id => `"${id}"`).join(', ')}. Its nodes: ${seq.instances.map(n => n.id).join(', ')}.` }];
    return [200, { key, nodes: seq.instances.filter(n => nodes.includes(n.id)).map(n => ({ ...n, ...(seq.instances.some(x => x.parent === n.id) && { holds: seq.instances.filter(x => x.parent === n.id).map(x => x.id) }) })),
      clips: clipsOf(c => nodes.includes(c.target)), read: READ }];
  }
  const all = seq.clips.map(clipLine), fits = all.join('\n').length <= SUMMARY_CLIPS;
  const count = (by: (c: Clip) => string) => [...seq.clips.reduce((m, c) => m.set(by(c), (m.get(by(c)) ?? 0) + 1), new Map<string, number>())].map(([k, n]) => `${k} ${n}`).join(', ');
  return [200, {
    key, scene: sv.scene, title: sv.title, seconds: sv.duration, look: view.look, playsInTheVideo: view.play?.[sv.scene] === key,
    problems: sv.problems.length > 12 ? [...sv.problems.slice(0, 12).map(p => `${p.level} · ${p.where}: ${p.message}`), `…and ${sv.problems.length - 12} more`] : sv.problems.map(p => `${p.level} · ${p.where}: ${p.message}`),
    ...(windows.length > 1 && { shot: windows.map(w => `${w.scene} "${w.title}": ${w.from}–${w.to} s`) }),
    nodes: seq.instances.map(n => nodeLine(n, seq.instances.length > 30 ? 0 : 160)),
    types: [...new Set(seq.instances.map(n => n.type))].filter(t => t !== 'camera' && t !== 'group').map(t => `${t}${sv.coded.includes(t) ? '' : ' (no code)'}${motionMade(view, t) ? `, made by ${motionMade(view, t)}` : ''}: ${cut(view.defs[t]?.about ?? seq.components?.[t]?.about ?? '', 140)}`),
    ...(fits ? { clips: all } : { clips: `${all.length} clips, too many to list here: by scene ${count(sceneOf)}; by node ${count(c => c.target)}.` }),
    read: READ,
    ...(seq.transition && { transition: seq.transition }),
  }];
}

export const motionRoutes: Routes = async (req, res, url, query) => {
  const apr = /^\/api\/storyboards\/([^/]+)\/approach$/.exec(url);
  if (apr) {
    // how the board is shown (MG-20): changeable until the first take is written in it
    const board = decodeURIComponent(apr[1]);
    if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' });
    const body = JSON.parse((await readBody(req)) || '{}') as { approach?: unknown };
    const approach = typeof body.approach === 'string' ? await readApproach(body.approach).catch(() => null) : null;
    if (!approach) return reply(res, 400, { error: '{approach}: an approach of the library (GET /api/storyboards-new/approaches lists them).' });
    return inTurn(board, async () => {
      const motion = await readMotion(board);
      if (motion && Object.keys(motion.sequences).length) return reply(res, 409, { error: 'Its takes are written in the approach it has: a new approach is a new storyboard, or a new take of each scene.' });
      const { doc } = await updateStoryboard(board, d => { if (!d) throw Object.assign(new Error(`No storyboard "${board}".`), { status: 404 }); return { ...d, approach: approach.id }; });
      return reply(res, 200, { approach: approach.id, doc });
    });
  }
  const lk = /^\/api\/storyboards\/([^/]+)\/motion\/look$/.exec(url);
  if (lk) {
    const board = decodeURIComponent(lk[1]), doc = await readStoryboard(board);
    if (req.method === 'GET') {
      const motion = await readMotion(board), lib = await listLibraryLooks();
      return reply(res, 200, {
        look: motion?.look ?? null, look3d: motion?.look3d ?? null, open: !motion || !Object.keys(motion.sequences).length,
        board: (doc.looks2d ?? []).filter(l => l.style).map(l => ({ look: l.id, name: l.name })),
        library: lib.filter(l => l.drawnAt).map(l => ({ look: { library: l.id, version: l.version }, name: `${l.name} ${l.version}` })),
        worlds: (await listLooks3d()).map(l => ({ look: { library: l.id, version: 'v1', dim: '3d' }, name: l.name, notes: l.notes, palette: l.palette })),
      });
    }
    if (req.method !== 'POST') return reply(res, 405, { error: 'Use GET or POST.' });
    const body = JSON.parse((await readBody(req)) || '{}') as { look?: unknown; look3d?: unknown };
    // the 3D world the 3D scenes of a board that mixes 2D and 3D are made in, beside its 2D look
    if (body.look3d !== undefined && body.look === undefined) {
      const w = body.look3d as { library?: unknown } | null;
      if (w !== null && !(w && typeof w.library === 'string' && (await listLooks3d()).some(x => x.id === w.library))) return reply(res, 400, { error: '{look3d}: a 3D look {library} (GET lists them), or null.' });
      return inTurn(board, async () => {
        const motion = await readMotion(board);
        if (!motion) return reply(res, 409, { error: 'Pick the board\'s look first.' });
        if (Object.values(motion.sequences).some(q => q.dim === '3d')) return reply(res, 409, { error: 'Its 3D scenes are written in the world they have.' });
        if (w === null) delete motion.look3d; else motion.look3d = { library: w.library as string, version: 'v1', dim: '3d' };
        await writeMotion(board, motion);
        return reply(res, 200, { look: motion.look, look3d: motion.look3d ?? null });
      });
    }
    const l = body.look as MotionDoc['look'] | undefined;
    const ok = typeof l === 'string' ? !!doc.looks2d?.some(x => x.id === l && x.style)
      : !!l && typeof l === 'object' && typeof l.library === 'string' && (l.dim === '3d' ? (await listLooks3d()).some(x => x.id === l.library) : typeof l.version === 'string' && (await listLibraryLooks()).some(x => x.id === l.library));
    if (!ok) return reply(res, 400, { error: '{look}: one of the board\'s drawn 2D looks by id, a library look {library, version}, or a 3D look {library, dim: "3d"} (GET lists them).' });
    return inTurn(board, async () => {
      const motion = await readMotion(board);
      if (motion && Object.keys(motion.sequences).length) return reply(res, 409, { error: 'Its graphs are written in the look it has: a new look is a new storyboard.' });
      const look = typeof l === 'string' ? l : l!.dim === '3d' ? { library: l!.library, version: l!.version || 'v1', dim: '3d' as const } : { library: l!.library, version: l!.version };
      await writeMotion(board, { ...(motion ?? { version: 1, components: {}, sequences: {} }), look } as MotionDoc);
      return reply(res, 200, { look });
    });
  }
  const pl = /^\/api\/storyboards\/([^/]+)\/motion\/play$/.exec(url);
  if (pl) {
    const board = decodeURIComponent(pl[1]);
    // (asked for by anything the video's drawing draws, a look's preview of a stand-in board too: none chosen there)
    if (req.method === 'GET') {
      // a board planned as a graph plays its drafts before it has a motion graph; a stand-in board has neither
      const doc = await readStoryboard(board).catch(() => null);
      return reply(res, 200, doc && (doc.plan === 'graph' || await readMotion(board)) ? await motionPlay(doc) : { scenes: [], left: [] });
    }
    if (req.method !== 'POST') return reply(res, 405, { error: 'Use GET or POST.' });
    const body = JSON.parse((await readBody(req)) || '{}') as { scene?: unknown; key?: unknown; cut?: unknown };
    if (typeof body.scene !== 'string' || !(typeof body.key === 'string' || body.key === null)) return reply(res, 400, { error: '{scene, key}: the scene, and the take it plays (null: its drawing).' });
    const { scene, key } = body as { scene: string; key: string | null };
    return inTurn(board, async () => {
      const motion = await readMotion(board);
      if (!motion) return reply(res, 404, { error: 'This storyboard has no motion graph.' });
      const take = key === null ? null : motion.sequences[key], span = take?.span ?? (take ? [take.scene] : []);
      if (key !== null && !span.includes(scene)) return reply(res, 400, { error: `"${key}" is not a take of ${scene}.` });
      // a take played in the middle of a shot (a take spanning several scenes) cuts the shot there: only when asked to
      const shot = motion.play?.[scene], shotSpan = shot && shot !== key ? motion.sequences[shot]?.span ?? [] : [];
      if (key !== null && shotSpan.length > 1 && !shotSpan.every(id => span.includes(id)) && body.cut !== true)
        return reply(res, 409, { error: inShotError(scene, { key: shot!, span: shotSpan }, `play "${key}" in its place`) });
      const play = { ...motion.play };
      // a span (one shot through several scenes) plays in all of them, or none: taking one of its scenes off takes it off
      const playing = play[scene], was = playing ? motion.sequences[playing]?.span : undefined;
      if (key === null) { for (const id of was ?? [scene]) if (play[id] === playing) delete play[id]; }
      else for (const id of span) play[id] = key;
      motion.play = play;
      if (!Object.keys(play).length) delete motion.play;
      await writeMotion(board, motion);
      return reply(res, 200, { play });
    });
  }
  // The video's own look, a take and a board type, all made by hand (the chat's commit of its files)
  const hand = /^\/api\/storyboards\/([^/]+)\/motion\/(look\/own|take|type\/new)$/.exec(url);
  if (hand) {
    const board = decodeURIComponent(hand[1]);
    if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' });
    const b = JSON.parse((await readBody(req)) || '{}') as Record<string, unknown>;
    const str = (v: unknown) => (typeof v === 'string' && v ? v : undefined);
    return inTurn(board, async () => {
      try {
        if (hand[2] === 'look/own') {
          const from = b.from && typeof b.from === 'object' && str((b.from as { library?: unknown }).library) ? { library: (b.from as { library: string }).library, ...(str((b.from as { version?: unknown }).version) && { version: (b.from as { version: string }).version }) } : undefined;
          if (b.code !== undefined && typeof b.code !== 'string') return reply(res, 400, { error: '{code?, from?: {library, version?}, name?, notes?}.' });
          return reply(res, 200, await ownLook(board, { ...(typeof b.code === 'string' && { code: b.code }), ...(from && { from }), ...(str(b.name) && { name: str(b.name) }), ...(typeof b.notes === 'string' && { notes: b.notes }) }));
        }
        if (hand[2] === 'take') {
          if (!str(b.key) || !b.graph || typeof b.graph !== 'object') return reply(res, 400, { error: '{key: "<scene>@<take>", graph: {length?, instances, clips, transition?}}.' });
          return reply(res, 200, await writeTakeByHand(board, b.key as string, b.graph as never));
        }
        if (!str(b.type) || !str(b.about) || typeof b.code !== 'string') return reply(res, 400, { error: '{type, about, code, size?: [w, h], params?, channels?}.' });
        return reply(res, 200, await newBoardType(board, b as never));
      } catch (e) {
        const err = e as Error & { status?: number };
        return reply(res, err.status ?? 500, { error: err.message });
      }
    });
  }
  const o = /^\/api\/storyboards\/([^/]+)\/motion\/ops$/.exec(url);
  if (o) {
    const board = decodeURIComponent(o[1]);
    if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' });
    const body = JSON.parse((await readBody(req)) || '{}') as { key?: unknown; ops?: unknown };
    if (typeof body.key !== 'string' || !Array.isArray(body.ops)) return reply(res, 400, { error: '{key, ops}: the sequence and its ops.' });
    const { key } = body, ops = body.ops as Op[];
    return inTurn(board, async () => {
      const doc = await readStoryboard(board), motion = await readMotion(board), seq = motion?.sequences[key];
      if (!motion || !seq) return reply(res, 404, { error: `No motion graph "${key}".` });
      const { defs, codes } = await componentsOf(board, motion), r = applyOps(seq, ops, { by: 'hand', defs });
      if (refused(r)) return reply(res, 422, r);
      motion.sequences[key] = r.seq;
      await writeMotion(board, motion);
      await logOps(board, { key, by: 'hand', ops, inverse: r.inverse });
      return reply(res, 200, { view: sceneView(doc, motion, key, defs, codes), inverse: r.inverse });
    });
  }
  const w = /^\/api\/storyboards\/([^/]+)\/motion\/write$/.exec(url);
  if (w) {
    const board = decodeURIComponent(w[1]);
    if (req.method === 'GET') return reply(res, 200, { running: sequenceRunning(board) });
    if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' });
    const body = JSON.parse((await readBody(req)) || '{}') as { scene?: unknown; fresh?: unknown; take?: unknown; still?: unknown; engine?: unknown; model?: unknown; effort?: unknown; cut?: unknown };
    if (typeof body.scene !== 'string') return reply(res, 400, { error: '{scene}: the id of the scene to write.' });
    const inShot = await shotOf(board, body.scene);
    if (inShot && body.cut !== true) return reply(res, 409, { error: inShotError(body.scene, inShot, 'write a take of it alone') });
    const str = (v: unknown) => (typeof v === 'string' && v ? v : undefined);
    // counted as the board's work while it goes on (the status bar, the dev page's jobs), its steps as it says them
    const scene = body.scene;
    return reply(res, 200, await during(board, 'Writing a take', say => writeSequence({ board, scene, fresh: body.fresh === true, take: str(body.take), still: str(body.still), engine: str(body.engine), model: str(body.model), effort: str(body.effort) }, say), { scenes: [scene], drawing: [scene] }));
  }
  const pr = /^\/api\/storyboards\/([^/]+)\/motion\/produce$/.exec(url);
  if (pr) {
    const board = decodeURIComponent(pr[1]), state = await readProduce(board), alive = produceAlive(state);
    // a run whose process is gone (the machine slept, it was killed) reads as stopped
    const shown = state && state.status === 'running' && !alive ? { ...state, status: 'stopped' as const, doing: 'Stopped: its process ended' } : state;
    if (req.method === 'GET') return reply(res, 200, { state: shown });
    if (req.method === 'DELETE') {
      if (alive) process.kill(state!.pid!, 'SIGTERM');
      return reply(res, 200, { stopping: alive });
    }
    if (req.method !== 'POST') return reply(res, 405, { error: 'Use GET, POST or DELETE.' });
    if (alive) return reply(res, 409, { error: 'This video is being produced already: stop it first.' });
    if (sequenceRunning(board) || componentRunning(board)) return reply(res, 409, { error: 'An agent is writing for this storyboard: wait for it to end.' });
    const body = JSON.parse((await readBody(req)) || '{}') as { engine?: unknown; model?: unknown; effort?: unknown; rounds?: unknown };
    if (typeof body.engine !== 'string' || typeof body.model !== 'string' || !body.engine || !body.model) return reply(res, 400, { error: '{engine, model}: what it is written with.' });
    const rounds = typeof body.rounds === 'number' && Number.isInteger(body.rounds) ? Math.min(LOOP_ROUNDS, Math.max(0, body.rounds)) : NaN;
    if (Number.isNaN(rounds)) return reply(res, 400, { error: `{rounds}: how many review rounds, 0 to ${LOOP_ROUNDS}.` });
    const problem = produceProblem(await readStoryboard(board), await readMotion(board));
    if (problem) return reply(res, 400, { error: problem });
    const request = { engine: body.engine, model: body.model, ...(typeof body.effort === 'string' && body.effort && { effort: body.effort }), rounds };
    const out = openSync(produceFile(board).replace(/\.json$/, '.log'), 'a');
    const child = spawn(process.execPath, ['--import', 'tsx', path.join(ROOT, 'tools', 'motion', 'produce.ts'), board, JSON.stringify(request)], { cwd: ROOT, detached: true, stdio: ['ignore', out, out] });
    child.unref();
    return reply(res, 202, { started: true, pid: child.pid });
  }
  const vc = /^\/api\/storyboards\/([^/]+)\/motion\/(vectors|vector|vector\/parts)(?:\?.*)?$/.exec(url);
  if (vc) {
    const board = decodeURIComponent(vc[1]), what = vc[2];
    if (what === 'vectors') return req.method === 'GET' ? reply(res, 200, { vectors: await listVectors(board) }) : reply(res, 405, { error: 'Use GET.' });
    if (what === 'vector' && req.method === 'DELETE') {
      const name = new URL(req.url ?? url, 'http://localhost').searchParams.get('name');
      return name ? reply(res, 200, await removeVector(board, name)) : reply(res, 400, { error: '?name=<vector>' });
    }
    if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' });
    const b = JSON.parse((await readBody(req)) || '{}') as { name?: unknown; parts?: unknown };
    return inTurn(board, async () => {
      if (what === 'vector') return reply(res, 200, await traceRequest(board, b as never));
      if (typeof b.name !== 'string' || !b.parts || typeof b.parts !== 'object') return reply(res, 400, { error: '{name, parts: {<part>: {box: [x0, y0, x1, y1], joint: [x, y], parent?}}}, as fractions of the vector.' });
      return reply(res, 200, await setVectorParts(board, b.name, b.parts as never));
    });
  }
  const ms = /^\/api\/storyboards\/([^/]+)\/motion\/(measures|measure)(?:\?.*)?$/.exec(url);
  if (ms) {
    const board = decodeURIComponent(ms[1]);
    if (ms[2] === 'measures') return req.method === 'GET' ? reply(res, 200, { measures: await listMeasures(board) }) : reply(res, 405, { error: 'Use GET.' });
    if (req.method === 'DELETE') {
      const name = new URL(req.url ?? url, 'http://localhost').searchParams.get('name');
      return name ? reply(res, 200, await removeMeasure(board, name)) : reply(res, 400, { error: '?name=<measure>' });
    }
    if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' });
    const b = JSON.parse((await readBody(req)) || '{}');
    return inTurn(board, async () => reply(res, 200, await measureRequest(board, b)));
  }
  const wm = /^\/api\/storyboards\/([^/]+)\/motion\/write-many$/.exec(url);
  if (wm) {
    const board = decodeURIComponent(wm[1]);
    if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' });
    const body = JSON.parse((await readBody(req)) || '{}') as { scene?: unknown; stills?: unknown; engine?: unknown; model?: unknown; effort?: unknown };
    const stills = Array.isArray(body.stills) ? body.stills.filter((x): x is string => typeof x === 'string').slice(0, 4) : [];
    if (typeof body.scene !== 'string' || !stills.length) return reply(res, 400, { error: '{scene, stills: [asset…]}: up to four 3D stills of the scene, a take from each.' });
    const inShot = await shotOf(board, body.scene);
    if (inShot && (body as { cut?: unknown }).cut !== true) return reply(res, 409, { error: inShotError(body.scene, inShot, 'write takes of it alone') });
    const str = (v: unknown) => (typeof v === 'string' && v ? v : undefined), scene = body.scene;
    const takes = await during(board, `Writing ${stills.length} takes of ${scene} from stills`, say => Promise.all(stills.map(async still => {
      const take = `from-${still}`.slice(0, 48);
      try { const r = await writeSequence({ board, scene, take, still, alongside: true, engine: str(body.engine), model: str(body.model), effort: str(body.effort) }, line => say(`${take}: ${line}`)); return { still, key: (r as { key?: string }).key ?? `${scene}@${take}` }; }
      catch (e) { return { still, error: (e as Error).message }; }
    })), { scenes: [scene], drawing: [scene] });
    return reply(res, 200, { takes });
  }
  const k = /^\/api\/storyboards\/([^/]+)\/motion\/component$/.exec(url);
  if (k) {
    const board = decodeURIComponent(k[1]);
    if (req.method === 'GET') return reply(res, 200, { running: componentRunning(board) });
    if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' });
    const body = JSON.parse((await readBody(req)) || '{}') as { type?: unknown; key?: unknown; force?: unknown };
    if (typeof body.type !== 'string') return reply(res, 400, { error: '{type, key?}: the component type to write.' });
    // a type made by hand (the look's own part) is not written again by the job unless asked to, by name
    const made = typeof body.key === 'string' && body.key ? undefined : (await readMotion(board))?.components[body.type]?.made?.by;
    if (made === 'hand' && body.force !== true) return reply(res, 409, { error: `"${body.type}" is made by hand from the video's look: its code carries what the look gives every scene, so the component job does not write it again. Change it in the look, or send force: true to replace it anyway.` });
    const type = body.type, key = typeof body.key === 'string' && body.key ? body.key : undefined, scene = key?.split('@')[0];
    return reply(res, 200, await during(board, 'Writing a part\'s code', say => writeComponent({ board, type, key }, line => say(`${type}: ${line}`)), scene ? { scenes: [scene], drawing: [scene] } : {}));
  }
  const cj = /^\/api\/storyboards\/([^/]+)\/motion\/components$/.exec(url);
  if (cj) {
    const board = decodeURIComponent(cj[1]);
    if (req.method === 'GET') return reply(res, 200, componentsJobStatus(board));
    if (req.method !== 'POST') return reply(res, 405, { error: 'Use GET or POST.' });
    const body = JSON.parse((await readBody(req)) || '{}') as { key?: unknown; engine?: unknown; model?: unknown; effort?: unknown };
    if (typeof body.key !== 'string') return reply(res, 400, { error: '{key}: the take ("<scene>@<take>") whose types to write.' });
    const str = (v: unknown) => (typeof v === 'string' && v ? v : undefined);
    return reply(res, 200, await startComponentsJob(board, body.key, { engine: str(body.engine), model: str(body.model), effort: str(body.effort) }));
  }
  const ed = /^\/api\/storyboards\/([^/]+)\/motion\/(code|fork|copy|takes|local|overlay|scene-look|look\/apply|look\/knobs|look\/palette|look\/helpers|compare|history|history\/restore|versions|versions\/restore)(?:\?.*)?$/.exec(url);
  if (ed) {
    const board = decodeURIComponent(ed[1]), what = ed[2];
    if (req.method === 'GET' && what === 'code') {
      const q = new URL(req.url ?? url, 'http://localhost').searchParams, type = q.get('type'), still = q.get('still');
      const unknown = [...q.keys()].filter(k => !['type', 'key', 'still', 'find', 'lines', 'from'].includes(k));
      if (!type || unknown.length) return reply(res, 400, { error: `?type=<type>&key=<take> | still=<asset>: whose code; &find=<words> (several as "a | b"), &lines=<first>-<last> or &from=<character>: a part of it${unknown.length ? ` (not ${unknown.map(k => `?${k}=`).join(', ')})` : ''}.` });
      // a long part reads as an outline, then the stretch a change needs: the chat's api answers are cut at 14k
      const lines = /^(\d+)\s*[-–,]\s*(\d+)$/.exec(q.get('lines') ?? ''), part = { ...(q.get('find') && { find: q.get('find')! }), ...(lines && { lines: [Number(lines[1]), Number(lines[2])] as [number, number] }), ...(Number(q.get('from')) > 0 && { from: Number(q.get('from')) }) };
      const read = (code: string) => ({ size: `${code.split('\n').length} lines, ${code.length} characters`, code: codePart(code, part, 11_000, 11_000),
        ...(!Object.keys(part).length && code.length > 11_000 && { parts: 'Read the part you change with &find=<words in it> (several as "a | b") or &lines=<first>-<last>; the whole of it over several reads with &from=<character>.' }) });
      if (still) {
        // a 3D still's own copy of a part (or a one-off of it), else the part as the video has it
        const kept = await stillCode(board, still), one = kept.oneoffs.find(o => o.type === type);
        if (kept.parts[type] ?? one) return reply(res, 200, { type, still, own: true, ...read(kept.parts[type] ?? one!.code) });
      }
      const c = await readTypeCode(board, type, q.get('key') || undefined);
      return reply(res, 200, { ...c, ...read(c.code) });
    }
    if (req.method === 'GET' && what === 'look/knobs') return reply(res, 200, { ...await lookKnobs(board), roles: await rolesOf(board), extracted: await readExtracted(board) });
    if (what === 'takes') {
      if (req.method !== 'GET') return reply(res, 405, { error: 'Use GET.' });
      const motion = await readMotion(board);
      return reply(res, 200, { takes: motion ? takesOf(motion) : [] });
    }
    if (req.method === 'GET' && what === 'look/helpers') {
      const q = new URL(req.url ?? url, 'http://localhost').searchParams, unknown = [...q.keys()].filter(k => !['name', 'from'].includes(k));
      if (unknown.length) return reply(res, 400, { error: `?name=<helper>: one of them as code (&from=<character> for the rest of a long one); none: what the look defines and what the board owns (not ${unknown.map(k => `?${k}=`).join(', ')}).` });
      return reply(res, 200, await lookHelpers(board, q.get('name') || undefined, Math.max(0, Number(q.get('from')) || 0)));
    }
    if (req.method === 'GET' && what === 'history') {
      const q = new URL(req.url ?? url, 'http://localhost').searchParams, type = q.get('type');
      if (!type) return reply(res, 400, { error: '?type=<type>&key=<take>: whose code history.' });
      return reply(res, 200, await typeHistory(board, type, q.get('key') || undefined));
    }
    if (req.method === 'GET' && what === 'versions') {
      const q = new URL(req.url ?? url, 'http://localhost').searchParams, type = q.get('type');
      if (!type) return reply(res, 400, { error: '?type=<type>&key=<take>: whose earlier versions.' });
      return reply(res, 200, await typeVersions(board, type, q.get('key') || undefined));
    }
    if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' });
    const b = JSON.parse((await readBody(req)) || '{}') as Record<string, unknown>, str = (v: unknown) => (typeof v === 'string' && v ? v : undefined);
    const edits = Array.isArray(b.edits) && b.edits.every(e => e && typeof (e as { find?: unknown }).find === 'string' && typeof (e as { replace?: unknown }).replace === 'string') ? b.edits as { find: string; replace: string }[] : undefined;
    if (what === 'look/palette') {
      // the palette from the video, or a new one from an agent: neither changes the look (the popover tries what comes back, and keeps it as knobs by hand)
      if (b.action === 'extract') return reply(res, 200, await extractPalette(board, { video: str(b.video), frames: typeof b.frames === 'number' ? b.frames : undefined }));
      if (b.action === 'propose') {
        if (!ENGINE_IDS.includes(b.engine as EngineId) || (b.model !== undefined && typeof b.model !== 'string') || (b.effort !== undefined && typeof b.effort !== 'string')) return reply(res, 400, { error: '{action: "propose", engine, model?, effort?, brief?}: choose the engine to ask.' });
        return reply(res, 200, await proposePalette(board, (await lookKnobs(board)).palette, { brief: str(b.brief), engine: b.engine as EngineId, model: str(b.model), effort: str(b.effort) }));
      }
      return reply(res, 400, { error: '{action: "extract", video?: <full path of a video file>, frames?} | {action: "propose", engine, model?, effort?, brief?}.' });
    }
    return inTurn(board, async () => {
      if (what === 'compare') {
        // a part's sheet as kept, and the part held up to a picture: one given (its base64 and area), else the creator's its ref line names
        const pic = b.picture as { b64?: unknown; mime?: unknown; area?: unknown; name?: unknown } | undefined;
        const area = Array.isArray(pic?.area) && pic.area.length === 4 && pic.area.every(v => typeof v === 'number') ? pic.area as [number, number, number, number] : undefined;
        if (!str(b.type) || (pic && typeof pic.b64 !== 'string')) return reply(res, 400, { error: '{type, key?, picture?: {b64, mime?, area?: [x0, y0, x1, y1] as fractions, name?}}.' });
        const got = await partCheck({ board, type: b.type as string, key: str(b.key), ...(pic && { picture: { b64: pic.b64 as string, mime: str(pic.mime) ?? 'image/jpeg', name: str(pic.name) ?? 'the picture', ...(area && { area }) } }) });
        return reply(res, 200, { type: b.type, specimen: got.sheet?.sheet ?? null, problems: got.problems.map(p => `${p.level}: ${p.message}`), ref: got.ref, ...(got.compare && { compare: got.compare.image, palette: got.compare.palette, aspect: got.compare.aspect, ...(got.compare.silhouette && { silhouette: got.compare.silhouette }) }), ...(got.measured && { measured: checkLines(got.measured), measuredImage: got.measured.image }) });
      }
      if (what === 'code') {
        if (!str(b.type) || (typeof b.code !== 'string' && !edits)) return reply(res, 400, { error: '{type, key?, edits: [{find, replace}] | code}.' });
        return reply(res, 200, await editTypeCode(board, { type: b.type as string, key: str(b.key), ...(typeof b.code === 'string' ? { code: b.code } : { edits }) }));
      }
      if (what === 'versions/restore') {
        if (!str(b.type) || !str(b.id)) return reply(res, 400, { error: '{type, key?, id}: the version to put back (its id, from GET …/motion/versions).' });
        return reply(res, 200, await restoreVersion(board, { type: b.type as string, key: str(b.key), id: b.id as string }));
      }
      if (what === 'history/restore') {
        if (!str(b.type) || typeof b.at !== 'number') return reply(res, 400, { error: '{type, key?, at}: the version to put back (its at, from GET …/motion/history).' });
        return reply(res, 200, await restoreTypeCode(board, { type: b.type as string, key: str(b.key), at: b.at }));
      }
      if (what === 'fork') {
        if (!str(b.key) || !str(b.type)) return reply(res, 400, { error: '{key, type}: the take, and the board type to copy into it.' });
        return reply(res, 200, await forkType(board, b.key as string, b.type as string));
      }
      if (what === 'copy') {
        if (!str(b.from) || !str(b.take)) return reply(res, 400, { error: '{from, take}: the take to copy ("<scene>@<take>"), and the copy\'s take name ("light", "v2").' });
        return reply(res, 200, await copyTake(board, b.from as string, b.take as string));
      }
      if (what === 'local') {
        if (!str(b.key) || !str(b.type) || !str(b.about) || typeof b.code !== 'string') return reply(res, 400, { error: '{key, type, about, code, size?, params?, channels?, node?: {id, at: {x, y?, z?}, params?}}.' });
        return reply(res, 200, await addLocalType(board, b as never));
      }
      if (what === 'overlay') {
        if (!str(b.key) || (b.clear !== true && typeof b.code !== 'string' && !edits)) return reply(res, 400, { error: '{key, code | edits | clear: true}.' });
        return reply(res, 200, await setOverlay(board, b.key as string, b.clear === true ? null : typeof b.code === 'string' ? { code: b.code } : { edits }));
      }
      if (what === 'scene-look') {
        if (!str(b.key) || !('look' in b)) return reply(res, 400, { error: '{key, look: {palette?, tune?, code?} | null}.' });
        return reply(res, 200, await setSceneLook(board, b.key as string, (b.look ?? null) as never));
      }
      if (what === 'look/knobs') return reply(res, 200, await keepKnobs(board, b as never));
      return reply(res, 200, await applyLook(board, b as never));
    });
  }
  const ty = /^\/api\/storyboards\/([^/]+)\/motion\/type$/.exec(url);
  if (ty) {
    const board = decodeURIComponent(ty[1]);
    if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' });
    const body = JSON.parse((await readBody(req)) || '{}') as { type?: unknown; key?: unknown; about?: unknown; channels?: unknown };
    // channels added to a type (or put in place of those of their names), so a clip can drive what its code is given to read
    const about = typeof body.about === 'string' ? body.about.trim() : undefined, key = typeof body.key === 'string' && body.key ? body.key : undefined;
    const channels = body.channels && typeof body.channels === 'object' && !Array.isArray(body.channels) ? body.channels as Record<string, ChannelSpec> : undefined;
    const badChannel = channels && Object.entries(channels).some(([n, c]) => !/^[A-Za-z_]\w{0,39}$/.test(n) || !c || typeof c !== 'object' || !['progress', 'number', 'seconds'].includes(c.kind) || typeof c.default !== 'number' || typeof c.about !== 'string' || !c.about.trim());
    if (typeof body.type !== 'string' || (about === undefined && !channels) || (about !== undefined && (!about || about.length > 4000)) || badChannel)
      return reply(res, 400, { error: '{type, key?, about?, channels?}: a type (key: a take\'s own copy of it, else the board\'s), its new description (at most 4000 characters) and/or channels to add, each {"<name>": {kind: progress | number | seconds, default, about}}.' });
    const type = body.type;
    return inTurn(board, async () => {
      const motion = await readMotion(board), seq = key ? motion?.sequences[key] : undefined;
      if (key && !seq) return reply(res, 404, { error: `No motion graph "${key}".` });
      const owner = (key ? seq!.components ?? {} : motion?.components ?? {}) as Record<string, { about: string; channels: Record<string, ChannelSpec>; code?: unknown; made?: { by?: string } }>, def = owner[type];
      if (!motion || !def) return reply(res, 404, { error: key ? `${key} has no type "${type}" of its own: fork it into the take first (edit_motion fork), or leave out key for the board's.` : `No board type "${type}". Its types: ${Object.keys(motion?.components ?? {}).join(', ') || 'none'}.` });
      const was = def.about;
      owner[type] = { ...def, ...(about && { about }), ...(channels && { channels: { ...def.channels, ...channels } }) };
      await writeMotion(board, motion);
      return reply(res, 200, { type, ...(key && { key }), about: owner[type].about, channels: Object.keys(owner[type].channels), was, made: def.made?.by ?? null, code: !!def.code });
    });
  }
  const sp = /^\/api\/storyboards\/([^/]+)\/motion\/still\/apply-parts$/.exec(url);
  if (sp) {
    if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' });
    const body = JSON.parse((await readBody(req)) || '{}') as { asset?: unknown }, board = decodeURIComponent(sp[1]);
    if (typeof body.asset !== 'string') return reply(res, 400, { error: '{asset}: the 3D still whose part copies become the video\'s.' });
    return inTurn(board, async () => reply(res, 200, await applyStillParts(board, body.asset as string)));
  }
  const st = /^\/api\/storyboards\/([^/]+)\/motion\/still$/.exec(url);
  if (st) {
    if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' });
    const body = JSON.parse((await readBody(req)) || '{}') as Partial<StillRequest>;
    const from = body.from && typeof body.from === 'object' && typeof body.from.key === 'string' && typeof body.from.at === 'number';
    if (body.from !== undefined && !from) return reply(res, 400, { error: 'from: {key: <a take>, at: <seconds on its clock>}.' });
    body.nodes ??= [];
    if (body.probe !== undefined && (typeof body.probe !== 'string' || !body.probe.trim() || body.probe.length > 4000)) return reply(res, 400, { error: 'probe: a JavaScript expression (at most 4000 characters), run in the render page after the still draws.' });
    if (typeof body.scene !== 'string' || typeof body.title !== 'string' || !body.title.trim() || (!from && (!body.camera || typeof body.camera !== 'object' || !body.nodes.length)) || !Array.isArray(body.nodes)
      || !body.nodes.every(n => n && typeof n.id === 'string' && typeof n.type === 'string' && n.at && typeof n.at.x === 'number'))
      return reply(res, 400, { error: 'A 3D still is {scene, title, about?, at?, camera: {orbit: [target x, y, z, yaw°, pitch°, distance, lens°, ortho span]}, nodes: [{id, type, about?, params?, at: {x, y?, z?, rot?, sc?}, ch?: {<channel>: value}}], replace?: <asset>}, or from: {key, at} (a take frozen at that moment) with camera and nodes optional.' });
    return reply(res, 200, await makeStill(decodeURIComponent(st[1]), body as StillRequest));
  }
  // the video's design rules (look/rules.json) and its parts' code scanned against them: colours typed as hex (the
  // palette colour each is, or nearly is), boxes drawn by hand, the rules' helpers used (tools/motion/rules.ts)
  const ru = /^\/api\/storyboards\/([^/]+)\/motion\/rules(?:\?(.*))?$/.exec(url);
  if (ru) {
    if (req.method !== 'GET') return reply(res, 405, { error: 'Use GET.' });
    const board = decodeURIComponent(ru[1]), q = new URL(req.url ?? url, 'http://localhost').searchParams, unknown = [...q.keys()].filter(k => k !== 'types');
    if (unknown.length) return reply(res, 400, { error: `?types=<type>,<type>: the parts to scan (left out, every part); not ${unknown.map(k => `?${k}=`).join(', ')}.` });
    const motion = await readMotion(board), rules = await readRules(board), types = q.get('types')?.split(',').filter(Boolean);
    const scan = scanText(await scanParts(board, motion, rules, types), types ? 80 : 30);
    return reply(res, 200, { rules: rules ?? null, text: rules ? rulesText(rules, paletteOf(motion)) : 'This video has no design rules yet (look/rules.json).', scan });
  }
  const fr = /^\/api\/storyboards\/([^/]+)\/motion\/([^/]+)\/frames$/.exec(url);
  if (fr) {
    if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' });
    const board = decodeURIComponent(fr[1]), key = decodeURIComponent(fr[2]), doc = await readStoryboard(board), motion = await readMotion(board), seq = motion?.sequences[key];
    if (!motion || !seq) return reply(res, 404, { error: `No motion graph "${key}".` });
    const body = JSON.parse((await readBody(req)) || '{}') as { times?: unknown; width?: unknown; rects?: unknown; plan?: unknown; crossings?: unknown; words?: unknown; sig?: unknown; area?: unknown; own?: unknown; view?: unknown };
    const times = Array.isArray(body.times) && body.times.length ? body.times.filter((t): t is number => typeof t === 'number' && t >= 0).slice(0, body.sig === true ? 600 : 12) : settledMoments(doc, seq);
    // a close-up: the area drawn about 1100 px across (the whole frame up to 3200 wide for it), the rest cut away
    const area = Array.isArray(body.area) && body.area.length === 4 && body.area.every(v => typeof v === 'number' && Number.isFinite(v)) ? (body.area as number[]) : null;
    const crop = area && seq.dim === '3d' ? ((a: number[]) => { const x = Math.max(0, Math.min(99, a[0])), y = Math.max(0, Math.min(99, a[1])), w = Math.max(1, Math.min(100 - x, a[2])), h = Math.max(1, Math.min(100 - y, a[3])); return [x / 100, y / 100, w / 100, h / 100] as [number, number, number, number]; })(area) : undefined;
    const width = crop ? Math.max(960, Math.min(3200, Math.round(1100 / crop[2]))) : typeof body.width === 'number' ? Math.max(320, Math.min(1600, body.width)) : 960;
    // the composition measures' maps (docs/staging-checks/1-measures.md): true, or {long?, pad?, motion?, foot?, pairs?}
    const ownAsk = body.own === true ? {} : body.own && typeof body.own === 'object' && !Array.isArray(body.own) ? (() => {
      const o = body.own as Record<string, unknown>, bad = Object.keys(o).filter(k => !['long', 'pad', 'motion', 'foot', 'pairs'].includes(k));
      if (bad.length) throw Object.assign(new Error(`own: true, or {long?, pad?, motion?, foot?, pairs?: [[a, b], …]}; not ${bad.join(', ')}.`), { status: 400 });
      const num = (v: unknown, lo: number, hi: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : undefined);
      const pairs = Array.isArray(o.pairs) ? (o.pairs as unknown[]).filter((p): p is [string, string] => Array.isArray(p) && p.length === 2 && p.every(x => typeof x === 'string')).slice(0, 80) : undefined;
      return { ...(num(o.long, 96, 640) !== undefined && { long: num(o.long, 96, 640) }), ...(num(o.pad, 0, 0.5) !== undefined && { pad: num(o.pad, 0, 0.5) }), ...(num(o.motion, 0.04, 1) !== undefined && { motion: num(o.motion, 0.04, 1) }), ...(o.foot === true && { foot: true }), ...(pairs?.length && { pairs }) };
    })() : undefined;
    if (ownAsk && seq.dim !== '3d') return reply(res, 400, { error: 'own (the owner and attention maps) is for 3D takes.' });
    const { defs } = await componentsOf(board, motion), frames = await drawSequenceFrames(doc, motion, seq, defs, times, { width, rects: body.rects === true, plan: body.plan === true, crossings: body.crossings === true, words: body.words === true, sig: body.sig === true, crop, ...(ownAsk && { owners: ownAsk }), ...((body.view === 'focus' || body.view === 'overlap') && { view: body.view }) });
    const warnings = codeFallbacks(board);
    return reply(res, 200, { key, frames: frames.map(f => ({ t: f.t, jpeg: f.jpeg, ...(f.error && { error: f.error }), ...(f.nodes && { nodes: f.nodes }), ...(f.plan && { plan: f.plan }), ...(f.crossings && { crossings: f.crossings }), ...(f.words && { words: f.words }), ...(f.covered && { covered: f.covered }), ...(f.sig && { sig: f.sig }), ...(f.own && { own: f.own }), ...(f.focus && { focus: f.focus, viewText: focusText(f.focus, frameOf(doc)) }), ...(f.overlap && { overlap: f.overlap, viewText: overlapText(f.overlap, frameOf(doc)) }) })), ...(crop && { area: crop.map(v => Math.round(v * 1000) / 10) }), ...(warnings.length && { warnings }) });
  }
  // The composition measures of a 3D take (tools/motion/compose.ts, docs/staging-checks/1-measures.md): what reads wrong
  // on screen, measured with no model, as findings with their numbers, a short report and pictures of the worst
  const co = /^\/api\/storyboards\/([^/]+)\/motion\/([^/]+)\/compose$/.exec(url);
  if (co) {
    if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' });
    const board = decodeURIComponent(co[1]), key = decodeURIComponent(co[2]);
    const body = JSON.parse((await readBody(req)) || '{}') as Record<string, unknown>;
    const known = ['scenes', 'from', 'to', 'pictures', 'most', 'rel', 'focus', 'still', 'debug'], bad = Object.keys(body).filter(k => !known.includes(k));
    if (bad.length) return reply(res, 400, { error: `{${known.map(k => `${k}?`).join(', ')}}: scenes (ids), from / to (seconds on the take's clock), pictures ("failing" | "none"), most (lines of the report), rel ({<node>: {of?, from?, to?, role?, on?, bleed?}}) and focus ([{at: [from, to], ids}]) laid over the take, still ("sig" | "graph"); not ${bad.join(', ')}.` });
    const { composeTake } = await import('../motion/compose.ts');
    const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);
    const report = await composeTake(board, key, {
      ...(Array.isArray(body.scenes) && { scenes: (body.scenes as unknown[]).filter((x): x is string => typeof x === 'string') }),
      ...(num(body.from) !== undefined && { from: num(body.from) }), ...(num(body.to) !== undefined && { to: num(body.to) }),
      ...((body.pictures === 'none' || body.pictures === 'failing') && { pictures: body.pictures }), ...(num(body.most) !== undefined && { most: Math.max(4, Math.min(200, num(body.most)!)) }),
      ...(typeof body.rel === 'object' && body.rel !== null && !Array.isArray(body.rel) ? { rel: body.rel as Record<string, never> } : {}),
      ...(Array.isArray(body.focus) && { focus: body.focus as never }), ...((body.still === 'graph' || body.still === 'sig') && { still: body.still }), ...(body.debug === true && { debug: true }),
    });
    return reply(res, 200, report);
  }
  // Where a scene of a take jumps: part of the frame changing within one frame at a point of its graph (motion/pops.ts)
  const ju = /^\/api\/storyboards\/([^/]+)\/motion\/([^/]+)\/jumps$/.exec(url);
  if (ju) {
    if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' });
    const board = decodeURIComponent(ju[1]), key = decodeURIComponent(ju[2]), doc = await readStoryboard(board), motion = await readMotion(board), seq = motion?.sequences[key];
    if (!motion || !seq) return reply(res, 404, { error: `No motion graph "${key}".` });
    const body = JSON.parse((await readBody(req)) || '{}') as { scene?: unknown };
    const scene = typeof body.scene === 'string' ? body.scene : seq.scene;
    if (!(seq.span ?? [seq.scene]).includes(scene)) return reply(res, 400, { error: `${key} does not play ${scene}.` });
    const { defs } = await componentsOf(board, motion);
    return reply(res, 200, await scanJumps(doc, motion, key, defs, scene));
  }
  // One frame of a 3D take in Blender, Cycles or EEVEE (the round trip's render-take, one frame long, in a folder of its own)
  const bf = /^\/api\/storyboards\/([^/]+)\/motion\/([^/]+)\/blender-frame$/.exec(url);
  if (bf) {
    if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' });
    const board = decodeURIComponent(bf[1]), key = decodeURIComponent(bf[2]), motion = await readMotion(board), seq = motion?.sequences[key];
    if (!motion || !seq) return reply(res, 404, { error: `No motion graph "${key}".` });
    if (seq.dim !== '3d') return reply(res, 400, { error: 'Only a 3D take renders in Blender.' });
    const body = JSON.parse((await readBody(req)) || '{}') as { t?: unknown; engine?: unknown };
    const engine = body.engine === 'cycles' || body.engine === 'eevee' ? body.engine : null;
    if (typeof body.t !== 'number' || !(body.t >= 0) || !engine) return reply(res, 400, { error: 'Send {t: seconds on the take\'s clock, engine: "cycles" | "eevee"}.' });
    if (blenderFrame) return reply(res, 409, { error: `A ${blenderFrame} frame is rendering in Blender; wait for it.` });
    const t = Math.max(0, Math.min(body.t, seq.length - 1 / 30)), t0 = Date.now();
    const rel = path.join('renders/model-trip', board, 'frames', `${key.replace(/[@/]/g, '_')}-${t.toFixed(2)}s-${engine}`);
    // the studio's exposure as the chapter renders found it: Cycles reads brighter than the players on white paper, EEVEE not
    const args = ['--import', 'tsx', 'scripts/model-trip/render-take.ts', board, key, '--from', t.toFixed(4), '--to', (t + 1 / 30).toFixed(4),
      '--engine', engine, '--samples', engine === 'cycles' ? '64' : '48', '--width', '1920', '--exposure', engine === 'cycles' ? '-0.5' : '0', '--out', rel];
    blenderFrame = engine;
    // counted in the board's activity while it renders (the status bar up top): what it is at, and its samples
    const name = engine === 'cycles' ? 'Cycles' : 'EEVEE';
    try {
      await during(board, `Rendering a frame in ${name}`, (say, act) => new Promise<void>((done, fail) => {
        say(`Recording ${key} at ${t.toFixed(2)} s`);
        const p = spawn(process.execPath, args, { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
        const log: string[] = [];
        let part = '';
        p.stdout.on('data', d => {
          log.push(String(d));
          const lines = (part + d).split('\n'); part = lines.pop() ?? '';
          for (const l of lines) {
            const g = /^\[progress\] frame \d+\/\d+ sample (\d+)\/(\d+)/.exec(l);
            if (g) { if (!act.progress) say(`${name}: rendering`); act.progress = { done: Number(g[1]), of: Number(g[2]), unit: 'samples' }; }
            else if (l.startsWith('recorded ')) say('Building it in Blender');
            else if (l.startsWith('[model-trip] keyed')) say(`${name}: rendering`);
          }
        });
        p.stderr.on('data', d => log.push(String(d)));
        p.on('error', e => fail(e));
        p.on('close', code => code === 0 ? done() : fail(new Error(`Blender could not render the frame: ${log.join('').slice(-800)}`)));
      }));   // a request: in the status bar while it renders, no start and end notices (the frame opens by itself)
      return reply(res, 200, { url: `/${rel}/${engine}/0001.png?v=${Date.now()}`, seconds: Math.round((Date.now() - t0) / 100) / 10, t, engine });
    } catch (e) {
      return reply(res, 500, { error: (e as Error).message });
    } finally { blenderFrame = null; }
  }
  // A stretch of the video's 3D takes rendered in Blender for an export (ExportPanel's Blender video): each window of a
  // take (its own clock) recorded and rendered by render-take into a folder of its own, one window after another, at the
  // noise the creator picks (a fast preview first, the final later). The export then draws these frames as the picture
  // of those scenes, with the app's labels, transitions and sound over and round them.
  const be = /^\/api\/storyboards\/([^/]+)\/motion\/blender-export$/.exec(url);
  if (be) {
    const board = decodeURIComponent(be[1]), job = blenderExports.get(board);
    const view = (j: BlenderExportJob) => ({ id: j.id, state: j.state, engine: j.engine, fps: j.fps, width: j.width, samples: j.samples, noise: j.noise, denoise: j.denoise, motionBlur: j.motionBlur,
      seconds: Math.round(((j.finished ?? Date.now()) - j.started) / 1000), ...(j.error && { error: j.error }), progress: j.progress,
      windows: j.windows.map(w => ({ key: w.key, from: w.from, to: w.to, frames: w.frames, done: w.done, base: `/${w.dir}/${j.engine}/`,
        // frames encoded so far into the window's live video (the contiguous start of it), and where it is, once there is one
        ready: w.done ? w.frames : w.ready ?? 0, live: existsSync(path.join(ROOT, w.dir, LIVE(j.engine))) ? `/${w.dir}/${LIVE(j.engine)}` : null })) });
    if (req.method === 'GET') return reply(res, 200, job ? view(job) : { state: 'none' });
    // the frames of a finished render, deleted once its MP4 is written (?id=<the render's id>, its export folder)
    if (req.method === 'DELETE') {
      const id = new URLSearchParams(query ?? '').get('id') ?? '';
      if (!/^\d{8}-\d{6}$/.test(id)) return reply(res, 400, { error: 'DELETE ?id=<the render id, as yyyymmdd-hhmmss>.' });
      if (job?.id === id && job.state === 'rendering') return reply(res, 409, { error: 'That render is still going.' });
      await rm(path.join(ROOT, 'renders/model-trip', board, 'export', id), { recursive: true, force: true });
      if (job?.id === id) blenderExports.delete(board);
      return reply(res, 200, { ok: true });
    }
    if (req.method !== 'POST') return reply(res, 405, { error: 'GET the job; POST {windows, fps, width, engine, samples, noise, denoise} | {cancel: true}; DELETE ?id= its frames.' });
    const b = JSON.parse((await readBody(req)) || '{}') as Record<string, unknown>;
    if (b.cancel === true) {
      if (job?.state !== 'rendering') return reply(res, 409, { error: 'No Blender export is rendering.' });
      job.state = 'cancelled'; job.child?.kill('SIGTERM');
      return reply(res, 200, { ok: true });
    }
    if (job?.state === 'rendering') return reply(res, 409, { error: 'A Blender export is rendering already: wait for it or stop it.' });
    if (blenderFrame) return reply(res, 409, { error: `A ${blenderFrame} frame is rendering in Blender; wait for it.` });
    const motion = await readMotion(board);
    if (!motion) return reply(res, 404, { error: 'This board has no motion graph.' });
    const num = (v: unknown, lo: number, hi: number, d: number) => typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d;
    const engine = b.engine === 'eevee' ? 'eevee' : 'cycles', fps = num(b.fps, 1, 60, 30), width = Math.round(num(b.width, 160, 7680, 1920) / 2) * 2;
    const samples = Math.round(num(b.samples, 1, 4096, 64)), noise = num(b.noise, .001, .5, .05), denoise = b.denoise !== false; const motionBlur = b.motionBlur === true;
    const raw = Array.isArray(b.windows) ? b.windows as { key?: unknown; from?: unknown; to?: unknown }[] : [];
    const windows: BlenderExportJob['windows'] = [];
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\..*/, '').replace('T', '-');
    for (const [i, w] of raw.entries()) {
      const seq = typeof w.key === 'string' ? motion.sequences[w.key] : undefined;
      if (!seq || seq.dim !== '3d') return reply(res, 400, { error: `windows[${i}]: no 3D take "${String(w.key)}".` });
      const from = num(w.from, 0, seq.length, 0), to = num(w.to, from, seq.length, seq.length);
      if (to - from < 1 / fps) continue;
      windows.push({ key: w.key as string, from, to, frames: Math.round((to - from) * fps), done: false,
        dir: path.join('renders/model-trip', board, 'export', stamp, `${String(i + 1).padStart(2, '0')}-${(w.key as string).replace(/[@/]/g, '_')}`) });
    }
    if (!windows.length) return reply(res, 400, { error: 'Send {windows: [{key: <3D take>, from, to} (seconds on the take\'s clock)], fps, width, engine, samples, noise, denoise}.' });
    // a render already finished with the same settings and stretches, its frames all on disk, is used as it is: the MP4
    // is drawn by the page after Blender, so leaving the Export panel lost it, and exporting again rendered it all again
    // (2026-11-20). Each finished render leaves a job.json beside its windows' folders.
    {
      const root = path.join(ROOT, 'renders/model-trip', board, 'export');
      const same = (x: number, y: number) => Math.abs(x - y) < 1e-3;
      for (const stamp0 of existsSync(root) ? readdirSync(root).sort().reverse() : []) {
        const f = path.join(root, stamp0, 'job.json');
        if (!existsSync(f)) continue;
        try {
          const o = JSON.parse(readFileSync(f, 'utf8')) as Pick<BlenderExportJob, 'engine' | 'fps' | 'width' | 'samples' | 'noise' | 'denoise' | 'motionBlur' | 'windows'> & { rev?: number };
          if (o.rev !== BLENDER_REC_REV || o.engine !== engine || o.fps !== fps || o.width !== width || o.samples !== samples || o.denoise !== denoise || o.motionBlur !== motionBlur || (engine === 'cycles' && !same(o.noise, noise))) continue;
          if (o.windows.length !== windows.length || o.windows.some((w, i) => w.key !== windows[i].key || !same(w.from, windows[i].from) || !same(w.to, windows[i].to) || w.frames !== windows[i].frames)) continue;
          const full = o.windows.every(w => { const d = path.join(ROOT, w.dir, engine); return existsSync(d) && readdirSync(d).filter(n => n.endsWith('.png')).length >= w.frames; });
          if (!full) continue;
          const now = Date.now(), frames = o.windows.reduce((t, w) => t + w.frames, 0);
          const j: BlenderExportJob = { id: stamp0, board, state: 'done', engine, fps, width, samples, noise, denoise, motionBlur, windows: o.windows.map(w => ({ ...w, done: true })), started: now, finished: now,
            progress: { window: o.windows.length, windows: o.windows.length, frame: frames, frames, sample: samples, samples, recorded: frames, phase: 'rendering' } };
          blenderExports.set(board, j);
          return reply(res, 200, view(j));
        } catch { /* an unreadable job.json: render anew */ }
      }
    }
    // resume: true carries on the newest unfinished render with these settings and stretches, in its folder: its recording and its
    // finished frames are kept and Blender renders from the first missing frame (render-take --resume). The job file is written at
    // the start for that, and again when the render ends.
    let jobStamp = stamp, resumed = false;
    if (b.resume === true) {
      const root = path.join(ROOT, 'renders/model-trip', board, 'export'), same = (x: number, y: number) => Math.abs(x - y) < 1e-3;
      for (const stamp0 of existsSync(root) ? readdirSync(root).sort().reverse() : []) {
        const f = path.join(root, stamp0, 'job.json');
        if (!existsSync(f)) continue;
        try {
          const o = JSON.parse(readFileSync(f, 'utf8')) as Pick<BlenderExportJob, 'engine' | 'fps' | 'width' | 'samples' | 'noise' | 'denoise' | 'motionBlur' | 'windows'> & { rev?: number };
          if (o.rev !== BLENDER_REC_REV || o.engine !== engine || o.fps !== fps || o.width !== width || o.samples !== samples || o.denoise !== denoise || o.motionBlur !== motionBlur || (engine === 'cycles' && !same(o.noise, noise))) continue;
          if (o.windows.length !== windows.length || o.windows.some((w, i) => w.key !== windows[i].key || !same(w.from, windows[i].from) || !same(w.to, windows[i].to) || w.frames !== windows[i].frames)) continue;
          jobStamp = stamp0; resumed = true; windows.forEach((w, i) => { w.dir = o.windows[i].dir; });
          break;
        } catch { /* unreadable: not this one */ }
      }
    }
    try { mkdirSync(path.join(ROOT, path.dirname(windows[0].dir)), { recursive: true }); writeFileSync(path.join(ROOT, path.dirname(windows[0].dir), 'job.json'), JSON.stringify({ rev: BLENDER_REC_REV, engine, fps, width, samples, noise, denoise, motionBlur, windows })); } catch { /* reuse only */ }
    const j: BlenderExportJob = { id: jobStamp, board, state: 'rendering', engine, fps, width, samples, noise, denoise, motionBlur, windows, started: Date.now(), progress: { window: 0, windows: windows.length, frame: 0, frames: windows.reduce((t, w) => t + w.frames, 0), sample: 0, samples, recorded: 0, phase: 'recording' } };
    blenderExports.set(board, j);
    const name = engine === 'cycles' ? 'Cycles' : 'EEVEE';
    void during(board, `Rendering the export in ${name}`, async (say, act) => {
      let before = 0;
      for (const [k, w] of windows.entries()) {
        if (j.state !== 'rendering') break;
        j.progress.window = k + 1; j.progress.phase = 'recording';
        say(`${w.key}: recording ${w.frames} frames (${k + 1} of ${windows.length})`);
        // several Blenders side by side, each on its own stretch of the frames (the GPU idles while one does its CPU work)
        const jobs = Math.max(1, Math.min(engine === 'eevee' ? 3 : 2, Math.floor(w.frames / 8)));
        const args = ['--import', 'tsx', 'scripts/model-trip/render-take.ts', board, w.key, '--from', w.from.toFixed(4), '--to', w.to.toFixed(4), '--fps', String(fps),
          '--engine', engine, '--samples', String(samples), '--width', String(width), '--noise', String(noise), ...(denoise ? [] : ['--no-denoise']), ...(motionBlur ? ['--motion-blur'] : []),
          '--exposure', engine === 'cycles' ? '-0.5' : '0', '--jobs', String(jobs), ...(resumed ? ['--resume'] : []), '--out', w.dir];
        await new Promise<void>((done, fail) => {
          const p = j.child = spawn(process.execPath, args, { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
          const log: string[] = [];
          let part = '';
          p.stdout.on('data', d => {
            log.push(String(d)); if (log.length > 400) log.splice(0, 200);
            const lines = (part + d).split('\n'); part = lines.pop() ?? '';
            for (const l of lines) {
              const rc = /^\[record\] frame (\d+)\/(\d+)/.exec(l);
              if (rc) { j.progress.recorded = before + Number(rc[1]); act.progress = { done: j.progress.recorded, of: j.progress.frames, unit: 'frames recorded' }; say(`${w.key}: recording frame ${rc[1]} of ${rc[2]} (${k + 1} of ${windows.length})`); continue; }
              const st = /^\[stream\] frame (\d+)\/\d+/.exec(l);
              if (st) { w.ready = Number(st[1]); continue; }
              const g = /^\[progress\] frame (\d+)\/\d+ sample (\d+)\/(\d+)/.exec(l);
              if (g) {
                j.progress.phase = 'rendering';
                j.progress.frame = before + Number(g[1]) - 1 + Number(g[2]) / Math.max(1, Number(g[3])); j.progress.sample = Number(g[2]); j.progress.samples = Number(g[3]);
                act.progress = { done: Math.floor(j.progress.frame), of: j.progress.frames, unit: 'frames' };
                say(`${w.key}: ${name} frame ${g[1]} of ${w.frames} (${k + 1} of ${windows.length})`);
              } else if (l.startsWith('recorded ') || l.startsWith('[model-trip] keyed')) {
                // recorded: Blender now imports and keys the take before its first sample (minutes on a long chapter)
                j.progress.phase = 'building'; say(`${w.key}: building it in Blender (${k + 1} of ${windows.length})`);
              }
            }
          });
          p.stderr.on('data', d => { log.push(String(d)); if (log.length > 400) log.splice(0, 200); });
          p.on('error', e => fail(e));
          p.on('close', code => code === 0 ? done() : fail(new Error(j.state === 'cancelled' ? 'Stopped.' : `Blender could not render ${w.key}: ${log.join('').slice(-800)}`)));
        });
        w.done = true; before += w.frames;
      }
    }, { stop: { path: `/api/storyboards/${encodeURIComponent(board)}/motion/blender-export`, body: { cancel: true } } }).then(
      () => {
        if (j.state === 'rendering') {
          j.state = 'done';
          try { writeFileSync(path.join(ROOT, path.dirname(windows[0].dir), 'job.json'), JSON.stringify({ rev: BLENDER_REC_REV, engine, fps, width, samples, noise, denoise, motionBlur, windows })); } catch { /* reuse only */ }
        }
        j.finished = Date.now(); j.child = undefined;
      },
      e => { if (j.state === 'rendering') { j.state = 'failed'; j.error = (e as Error).message; } j.finished = Date.now(); j.child = undefined; });
    return reply(res, 200, view(j));
  }
  // What the board depends on (tools/motion/continuity.ts, lineage.ts; `studio deps`): copies and what changed since,
  // live links (carry, extends, a take's own copy of a part), and things that jump at a cut between takes
  const dp = /^\/api\/storyboards\/([^/]+)\/motion\/deps$/.exec(url);
  if (dp) {
    const board = decodeURIComponent(dp[1]);
    try {
      if (req.method === 'GET') { const r = await depsReport(board); return reply(res, 200, { lines: r.lines, links: r.links.map(l => ({ id: l.id, kind: l.kind, source: l.source, copy: l.copy, state: l.state })), jumps: r.jumps }); }
      if (req.method !== 'POST') return reply(res, 405, { error: 'GET the report; POST {action: diff | apply | ack | drop, id} | {action: add, source, copy, note?} | {action: touched, file}.' });
      const b = JSON.parse((await readBody(req)) || '{}') as Record<string, unknown>, id = typeof b.id === 'string' ? b.id : '';
      switch (b.action) {
        case 'diff': return reply(res, 200, { text: diffCopy(MOTION_DIR, board, id) });
        case 'apply': return reply(res, 200, applyCopy(MOTION_DIR, board, id));
        case 'ack': return reply(res, 200, ackCopy(MOTION_DIR, board, id));
        case 'drop': return reply(res, 200, dropCopy(MOTION_DIR, board, id));
        case 'add': {
          if (typeof b.source !== 'string' || typeof b.copy !== 'string') return reply(res, 400, { error: '{action: add, source, copy, note?}: paths from the board\'s folder (or the data folder\'s, from storyboards/).' });
          const rel = (p: string) => (p.startsWith('storyboards/') || p.startsWith('renders/') ? path.join(MOTION_DIR, '..', '..', p) : p);
          return reply(res, 200, recordCopy(MOTION_DIR, board, { kind: 'copy', source: rel(b.source), copy: rel(b.copy), by: 'hand', ...(typeof b.note === 'string' && { note: b.note }) }));
        }
        case 'touched': {
          if (typeof b.file !== 'string') return reply(res, 400, { error: '{action: touched, file}.' });
          return reply(res, 200, { lines: dependentsOf(MOTION_DIR, board, b.file, (await readMotion(board)) as never) });
        }
        default: return reply(res, 400, { error: 'action: diff | apply | ack | drop | add | touched.' });
      }
    } catch (e) { return reply(res, (e as { status?: number }).status ?? 500, { error: (e as Error).message }); }
  }
  // The board's map, and where a thing is or what happens at a moment (tools/motion/project-map.ts; `studio map/where/at`)
  const mp = /^\/api\/storyboards\/([^/]+)\/motion\/(map|where|at)$/.exec(url);
  if (mp) {
    const board = decodeURIComponent(mp[1]);
    if (mp[2] === 'map') { if (req.method !== 'GET') return reply(res, 405, { error: 'Use GET.' }); return reply(res, 200, await projectMap(board)); }
    if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' });
    const body = JSON.parse((await readBody(req)) || '{}') as { text?: unknown; scene?: unknown; take?: unknown; t?: unknown };
    if (mp[2] === 'where') {
      if (typeof body.text !== 'string' || !body.text.trim()) return reply(res, 400, { error: '{text}: what to find.' });
      return reply(res, 200, { lines: await whereIs(board, body.text) });
    }
    if (typeof body.t !== 'number' || (typeof body.scene !== 'string' && typeof body.take !== 'string')) return reply(res, 400, { error: '{scene, t} (seconds into the scene) or {take, t} (on its clock).' });
    return reply(res, 200, { lines: await atMoment(board, { ...(typeof body.scene === 'string' && { scene: body.scene }), ...(typeof body.take === 'string' && { take: body.take }), t: body.t }) });
  }
  // What would not build or play, cheaply, nothing drawn (the chat's `studio check`): each part's code parses, each
  // take's graph holds (its nodes' types, its clips' targets and channels, its span), its words found on the voice.
  const ck = /^\/api\/storyboards\/([^/]+)\/motion\/check$/.exec(url);
  if (ck) {
    if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' });
    const board = decodeURIComponent(ck[1]), doc = await readStoryboard(board), motion = await readMotion(board);
    if (!motion) return reply(res, 404, { error: 'This storyboard has no motion graph.' });
    const body = JSON.parse((await readBody(req)) || '{}') as { names?: unknown };
    const names = Array.isArray(body.names) ? body.names.map(String).filter(Boolean) : [], asked = (n: string) => !names.length || names.includes(n);
    const lines: string[] = [];
    let parts = 0, takes = 0, problems = 0;
    const part = async (label: string, file: string) => {
      parts++;
      const p = await readCode(board, file).then(codeProblem, (e: Error) => `cannot be read: ${e.message}`);
      if (p) { problems++; lines.push(`part ${label} (${file}): ${p}`); }
    };
    for (const [type, d] of Object.entries(motion.components)) if (d.code && asked(type)) await part(type, d.code.file);
    const { defs } = await componentsOf(board, motion);
    for (const [key, seq] of Object.entries(motion.sequences)) {
      const own = Object.entries(seq.components ?? {});
      for (const [type, d] of own) if (d.code && (asked(key) || asked(type))) await part(`${type} of ${key}`, d.code.file);
      if (!asked(key)) continue;
      takes++;
      const all = { ...defs, ...Object.fromEntries(own.map(([t, d]) => [t, { ...d, type: t }])) };
      const errs = validate(seq, all as never).filter(p => p.level === 'error');
      for (const e of errs) { problems++; lines.push(`take ${key}: ${e.where}: ${e.message}`); }
      if (seq.span && seq.span.length > 1) { try { spanOf(doc, seq); } catch (e) { problems++; lines.push(`take ${key}: ${(e as Error).message}`); } }
      if (!errs.length) { try { for (const d of timingOf(doc, motion, key).dropped) lines.push(`take ${key}: moment ${d.moment} not on its word: ${d.why}`); } catch { /* not voiced: its layout times stand */ } }
    }
    lines.push(`${parts} part${parts === 1 ? '' : 's'} and ${takes} take${takes === 1 ? '' : 's'} checked: ${problems ? `${problems} problem${problems === 1 ? '' : 's'}` : 'nothing wrong'}.`);
    return reply(res, 200, { ok: !problems, lines });
  }
  const sm = /^\/api\/storyboards\/([^/]+)\/motion\/([^/]+)\/summary$/.exec(url);
  if (sm) {
    if (req.method !== 'GET') return reply(res, 405, { error: 'Use GET.' });
    const q = new URL(req.url ?? url, 'http://localhost').searchParams, unknown = [...q.keys()].filter(k => !['clip', 'scene', 'node'].includes(k));
    if (unknown.length) return reply(res, 400, { error: `…/summary reads ?scene=, ?node= or ?clip= alone, not ${unknown.map(k => `?${k}=`).join(', ')}.` });
    const doc = await readStoryboard(decodeURIComponent(sm[1])), view = await motionView(doc), key = decodeURIComponent(sm[2]), sv = view.scenes.find(x => x.key === key);
    if (!sv) return reply(res, 404, { error: `No motion graph "${key}". Takes: ${view.scenes.map(x => x.key).join(', ')}.` });
    return reply(res, ...takeSummary(doc, view, sv, q));
  }
  const s = /^\/api\/storyboards\/([^/]+)\/motion\/share$/.exec(url);
  if (s) {
    const board = decodeURIComponent(s[1]);
    if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' });
    if (componentRunning(board)) return reply(res, 409, { error: `The component job is writing ${componentRunning(board)}: share types once it is done.` });
    const body = JSON.parse((await readBody(req)) || '{}') as { key?: unknown; types?: unknown };
    if (typeof body.key !== 'string') return reply(res, 400, { error: '{key, types?}: the take whose types become the board\'s.' });
    const types = Array.isArray(body.types) ? body.types.filter((t): t is string => typeof t === 'string') : undefined;
    return reply(res, 200, await shareTypes(board, body.key, types));
  }
  const m = /^\/api\/storyboards\/([^/]+)\/motion(?:\/([^/]+)\/source)?$/.exec(url);
  if (!m) return false;
  if (req.method !== 'GET') return reply(res, 405, { error: 'Use GET.' });
  const doc = await readStoryboard(decodeURIComponent(m[1]));
  if (!m[2]) return reply(res, 200, await motionView(doc));
  // ?type=<type>&version=<id>[&key=<take>]: that type drawn with an earlier version of its code (GET …/motion/versions)
  const q = new URLSearchParams(query ?? ''), type = q.get('type'), version = q.get('version');
  if (!type || !version) return reply(res, 200, await motionSource(doc, decodeURIComponent(m[2])));
  return reply(res, 200, await motionSource(doc, decodeURIComponent(m[2]), undefined, { type, code: await typeVersionCode(doc.id, type, q.get('key') || undefined, version) }));
};
