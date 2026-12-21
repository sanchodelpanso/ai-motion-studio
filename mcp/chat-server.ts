#!/usr/bin/env node
// The chat's tools (docs/chat-plan.md): reading everything the creator has made, looking at scenes as drawn, drawing
// concept sketches, and changing things. A small change (a scene's plan, a comment, assets copied, a sketch) is made
// at once through the app's own API, with how to take it back; any other change to the app is asked for, and waits
// for the creator's OK in the chat, or, in a chat set to run by itself, runs at once (deleting still waits). Started by a CLI for one turn of one chat (CS_MOTION_CHAT = scope/chat/turn).
// Speaks JSON-RPC on stdout, so nothing else may be printed there.
import { copyFile, readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { McpServer } from '@modelcontextprotocol/server';
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { z } from 'zod';
import { ANIMATIC_SYSTEM, DRIVE_HELPERS, animaticSource, promptStyle, sceneBrief, scenePrompt, styleCard, styleHead } from '../src/storyboard/animatic.ts';
import { readyAssets } from '../src/storyboard/assets.ts';
import { contentHash } from '../src/storyboard/content-hash.ts';
import { scriptOf } from '../src/storyboard/graph-plan.ts';
import { ownCode, scenesOn, sharedLine } from '../src/storyboard/shared-code.ts';
import { stillMoments } from '../src/storyboard/still-moments.ts';
import { ENGINE_IDS } from '../src/agents/engines.ts';
import { durationOf, frameOf, MAX_NOTE_CHARS, MAX_THEME_CHARS, MAX_THEME_COLOURS, NOTE_REVIEWER, noteImages, sceneLookOf, type EditNote, type SceneStills, type StillFrame, type StoryboardDoc, type StoryScene } from '../src/storyboard/types.ts';
import { currentVersion } from '../src/looks/library.ts';
import { MAX_EXTRA_CHARS } from '../src/storyboard/regenerate.ts';
import { boardRef, findChatRefs } from '../src/chat/refs.ts';
import { alwaysAsks, MAX_OPTIONS, MAX_PLAN_STEPS, MAX_QUESTIONS, pastTake, SPECIALIST_LABEL, SPECIALISTS, specialistOf, specialistTag, type ChatApproval, type ChatChange, type ChatEffect, type ChatUndo, type Specialist } from '../src/chat/types.ts';
import type { Look2DPaused, Look2DStatus } from '../src/storyboard/api.ts';
import { board, describeRef, search, sketchCode } from '../tools/chat/index.ts';
import { READ_BUDGET, codePart, codeWindow } from '../tools/chat/code-read.ts';
import { whereNodes } from '../tools/chat/where-nodes.ts';
import { attachedFile, clipSheet, readAttached } from '../tools/chat/files.ts';
import { addEffect, chatDir, filesDir, imagesDir, keepText, newId, readChat } from '../tools/chat/store.ts';
import { keptAsFiles, namesOf, revertVersion, versionChange, versionSince } from '../tools/chat/project.ts';
import { requestTypes, routeDocs, routePatterns, typeDefs } from '../tools/chat/routes.ts';
import { readLibraryLooks } from '../tools/look-library-store.ts';
import { ensureStudio } from '../tools/studio-server.ts';
import { DATA_ROOT } from '../tools/paths.ts';
import { stillsCode } from '../tools/stills-store.ts';
import { changed, closeFrames, cropPicture, renderStill, sheet, shrinkPictures } from '../tools/sg/frames.ts';
import { grepBoard } from '../tools/chat/grep.ts';
import { codeFile, codePath, motionPath, overlayFile, readMotion, readMotionFile, spanOf } from '../tools/motion/store.ts';
import { componentsOf } from '../tools/motion/store.ts';
import { craftOf, screenText, watchOf, watchText, type Sig } from '../tools/motion/watch.ts';
import { readRules } from '../tools/motion/rules.ts';
import type { MotionDoc } from '../src/mg/types.ts';
import { readLook3d, type Look3D } from '../tools/motion/looks3d.ts';
import { existsSync as fileThere } from 'node:fs';
import { MAX_DECISION_CHARS, forgetDecision, readDecisions, rememberDecision } from '../tools/chat/decisions.ts';
import { baseHash, discard, fieldOf, graphOps, hashOf, kindOf, listVersions, planFieldsOf, readBlob, readWorkspaceFile, recordVersion, settle, storeFiles, workspaceDir, workspaceStatus, type FileKind } from '../tools/chat/workspace.ts';

const [SCOPE = '_library', CHAT = '', TURN = ''] = (process.env.CS_MOTION_CHAT ?? '').split('/');
/** A review loop's specialist answering in this turn: its comments carry its tag, and it judges only its own. */
/** The review loop's comment cap, per run: from each specialist on a scene, from all of them on a scene, from each across every scene. */
const REVIEW_PER_SPEC = 2, REVIEW_PER_SCENE = 3, REVIEW_ACROSS = 2;
const SPECIALIST = (SPECIALISTS as readonly string[]).includes(process.env.CS_MOTION_SPECIALIST ?? '') ? process.env.CS_MOTION_SPECIALIST as Specialist : undefined;
const HERE = SCOPE === '_library' ? undefined : SCOPE;
/**
 * The take a review loop on one version works on (ChatLoop.take), read once: every change this chat makes stays inside
 * it, for the version that plays draws with what the board shares (its types, its turn of the look, the plan).
 */
let loopTake: Promise<string | undefined> | undefined;
const takeOfLoop = () => (loopTake ??= CHAT ? readChat(SCOPE, CHAT).then(c => c.loop?.take, () => undefined) : Promise.resolve(undefined));
const takeOnly = (take: string, what: string) => `This review loop works on ${take} alone, and ${what} would reach past it: the version that plays draws with what the board shares. Change ${take} itself: ops on its key, its own copy of a part (edit_motion code with key "${take}"), its own turn of the look (edit_motion scene_look with that key), one-off parts and its overlay with that key.`;
/** The loop's take, when it plays this scene (in its own scene, or anywhere in its span). */
const loopTakeOf = async (motion: MotionDoc | null, scene: string) => {
  const take = await takeOfLoop(), seq = take ? motion?.sequences[take] : undefined;
  return seq && (seq.span ?? [seq.scene]).includes(scene) ? take : undefined;
};

type Content = { type: 'text'; text: string } | { type: 'image'; data: string; mimeType: string };
const text = (t: string): Content => ({ type: 'text', text: t });
const done = (...content: Content[]) => ({ content });
const fail = (t: string) => ({ content: [text(t)], isError: true });
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n)}\n…(cut at ${n} of ${s.length} characters)` : s);
/** What is left of a read's budget for code once its other parts are in. */
const room = (parts: string[]) => Math.max(4_000, READ_BUDGET - parts.join('\n\n').length);

/**
 * A 3D look of the library read by its @reference (library/looks3d/<id>): what it is, how a turn of it runs over its
 * code, the board's turn now, and its code (look.js), an outline of its functions when long, read on with find or
 * lines as a scene's is; with an example's name (@<look>/v1/<example>), that example component's code.
 */
async function look3dRead(l: Look3D, example: string | undefined, part: { find?: string; lines?: [number, number]; from?: number }) {
  if (example) {
    const ex = l.examples.find(e => e.type === example);
    return ex ? done(text(`The example component "${ex.type}" of the 3D look ${l.name} (@${l.id}):\n${codePart(ex.code, part)}`))
      : fail(`@${l.id} has no example "${example}": it has ${l.examples.map(e => e.type).join(', ') || 'none'}.`);
  }
  // a part of its code: the code alone, what it is and how a turn runs came with the first read
  if (part.find || part.lines || part.from) return done(text(`The code of the 3D look ${l.name} (@${l.id}, look.js):\n${codePart(l.style, part)}`));
  const motion = HERE ? await readMotion(HERE).catch(() => null) : null;
  const mine = !!motion && (typeof motion.look === 'object' && motion.look.dim === '3d' ? motion.look.library : motion.look3d?.library) === l.id;
  const turn = mine ? motion!.lookPatch : undefined;
  const parts = [
    `@${l.id}: the 3D look "${l.name}" (library/looks3d/${l.id})${mine ? `, the one ${boardRef(HERE!)}'s 3D worlds are drawn in` : ''}. ${l.notes}`,
    `How it runs: every picture runs the code below, then the board's turn of it (edit_motion apply_look), a take's own (scene_look) and a scene's, each as its palette into P, its tune into TUNE, then its code. A turn's code runs after this code, so it can put any function of it anew: keep the look's first (const __setup = setup), then assign (setup = function (scene, renderer) { __setup(scene, renderer); … }). setup builds the lights and the studio round the board, render the passes and the finish, mat, glow and surface the materials. This file is the library's, every board's: a video changes it through a turn (try it on still3d with look, then apply_look), never here.`,
    turn ? `The board's turn now, "${turn.name ?? 'by hand'}": ${[turn.palette && `palette ${JSON.stringify(turn.palette)}`, turn.tune && `tune ${JSON.stringify(turn.tune)}`].filter(Boolean).join('; ') || 'no palette or tune'}${turn.code?.trim() ? `; its code:\n${codeWindow(turn.code, 0, 12_000)}` : '; no code.'}`
      : mine ? 'The board has no turn of it yet: it draws as the code below.' : '',
    l.examples.length ? `Its example components (@${l.id}/v1/<example>): ${l.examples.map(e => e.type).join(', ')}.` : '',
  ].filter(Boolean);
  parts.push(`Its code (look.js):\n${codePart(l.style, part, room(parts))}`);
  return done(text(parts.join('\n\n')));
}

/** What the chat's tools did, for the turn and the page: written as it happens. */
const effect = (e: ChatEffect) => (CHAT && TURN ? addEffect(SCOPE, CHAT, TURN, e) : Promise.resolve());
/**
 * A comment's picture as a fix run reads it, a path under scenes/: an asset of the storyboard (its file), or a picture
 * pasted in this chat, copied into scenes/refs/ as the timeline's own comment pictures are.
 */
async function notePicture(doc: StoryboardDoc, image: string): Promise<string> {
  const asset = doc.assets?.find(a => a.id === image);
  if (asset) {
    if (!asset.file?.src.startsWith('scenes/')) throw new Error(`The asset "${image}" has no picture yet.`);
    return asset.file.src.slice('scenes/'.length);
  }
  if (/^img-/.test(image)) {
    const dir = imagesDir(SCOPE, CHAT), file = (await readdir(dir).catch(() => [] as string[])).find(f => f.startsWith(`${image}.`));
    if (!file) throw new Error(`No picture "${image}" in this chat.`);
    const name = `image-${Date.now()}${path.extname(file)}`;
    await mkdir(path.join(DATA_ROOT, 'scenes', 'refs'), { recursive: true });
    await copyFile(path.join(dir, file), path.join(DATA_ROOT, 'scenes', 'refs', name));
    return `refs/${name}`;
  }
  throw new Error(`"${image}" is neither an asset of ${boardRef(doc.id)} nor a picture pasted in this chat (img-…).`);
}

/** How much of an attached file's words one read hands out. */
const FILE_WINDOW = 40_000;

const change = (boardId: string, what: string, undo: ChatUndo) =>
  effect({ type: 'change', change: { id: newId(), turn: TURN, at: Date.now(), board: boardId, what, undo } satisfies ChatChange });

/** The app's API, through the dev server (which starts the API process when it is not running); `ms`, how long it waits. */
async function api<T = unknown>(method: string, p: string, body?: unknown, type = 'application/json', ms = 120_000): Promise<T> {
  const base = await ensureStudio();
  const res = await fetch(`${base}${p}`, {
    method, ...(body !== undefined && { headers: { 'Content-Type': type }, body: Buffer.isBuffer(body) ? new Uint8Array(body) : JSON.stringify(body) }),
    signal: AbortSignal.timeout(ms),
  });
  const raw = await res.text();
  let json: unknown;
  try { json = JSON.parse(raw); } catch { json = undefined; }
  if (!res.ok) throw new Error(`${method} ${p}: ${(json as { error?: string })?.error ?? `${res.status} ${raw.slice(0, 300)}`}`);
  return (json ?? raw) as T;
}
const boardPath = (b: string) => `/api/storyboards/${encodeURIComponent(b)}`;
const WHY: Record<Look2DPaused['why'], string> = { paused: 'was paused', stopped: 'was stopped', limit: 'hit a usage limit', failed: 'failed', interrupted: 'was cut off when the app\'s server stopped' };
/** A run that ended with work left, and how to carry it on rather than start anew. */
const pausedText = (b: string, p: Look2DPaused) =>
  `The ${p.kind === 'produce' ? 'whole-video' : p.kind} run in ${p.name} (${p.look}) ${WHY[p.why]}${p.reason && p.why !== 'interrupted' ? ` (${clip(p.reason, 200)})` : ''} at its ${p.phase} step, with ${p.done.length} of ${p.scenes.length} scenes drawn; what it saved is kept. `
  + `Carry it on where it stopped: POST ${boardPath(b)}/look2d/resume {"engine", "model", "effort"} with this chat's engine. Any other 2D run started on this storyboard drops it: only if the creator wants it dropped, POST ${boardPath(b)}/look2d/discard first.`;
/** The 2D runs on a storyboard: those going, and one that ended with work left. */
async function runsText(b: string): Promise<string> {
  const s = await api<Look2DStatus>('GET', `${boardPath(b)}/look2d/status`).catch(() => null);
  if (!s) return '';
  const going = s.jobs ?? (s.job ? [s.job] : []);
  return [going.length ? `2D runs going: ${going.map(j => `${j.kind} in ${j.name} (${j.look}), ${j.phase} step, ${j.done.length} of ${j.scenes.length} scenes drawn`).join('; ')}.` : '',
    s.paused ? pausedText(b, s.paused) : ''].filter(Boolean).join('\n');
}
/**
 * A run's engine as the routes read it, top-level fields engine, model, effort: one written as an object
 * ({engine: {engine, model, effort}}) is spread out, so the request is not refused after the creator's OK.
 */
function flatEngine(body: unknown): unknown {
  const b = body as Record<string, unknown> | null;
  if (!b || typeof b !== 'object' || Array.isArray(b) || !b.engine || typeof b.engine !== 'object') return body;
  const e = b.engine as Record<string, unknown>;
  return { ...b, engine: e.engine, ...(e.model !== undefined && b.model === undefined && { model: e.model }), ...(e.effort !== undefined && b.effort === undefined && { effort: e.effort }) };
}

// ---------------------------------------------------------------------------------------------------------------
// Drawing: a scene or a sketch compiled on a look's style and drawn in the render page.

/** ref: the look as it was named ("@<look>", a board look's id), when one was: kept with stills drawn in it. */
interface Style { style: string; name: string; ref?: string }

/**
 * The look this chat last drew a board's sketches or stills in, named by hand: on a board with no look of its own,
 * a call that leaves look out draws in it again rather than failing after its whole code was written.
 */
const drawLookFile = (b: string) => path.join(chatDir(SCOPE, CHAT || 'none'), `draw-look-${b}.txt`);
const rememberLook = (b: string, look: string) => CHAT ? mkdir(chatDir(SCOPE, CHAT), { recursive: true }).then(() => writeFile(drawLookFile(b), look)).catch(() => undefined) : Promise.resolve();
/** The look a call that names none draws in on a board with no look: the scene's stills', any stills', else this chat's last. */
async function keptLook(doc: StoryboardDoc, scene?: string): Promise<string | undefined> {
  const stills = doc.stills?.scenes ?? {};
  return (scene && stills[scene]?.look) || Object.values(stills).find(x => x.look)?.look
    || (CHAT ? (await readFile(drawLookFile(doc.id), 'utf8').catch(() => '')).trim() || undefined : undefined);
}

/** The style to draw in: a look of the board (by id), a library look (@look or @look/vN), or the board's own. */
async function styleOf(doc: StoryboardDoc, look?: string, scene?: string): Promise<Style> {
  if (look?.startsWith('@')) {
    const [id, version] = look.slice(1).split('/'), lib = (await readLibraryLooks()).find(l => l.id === id);
    const v = lib && (version ? lib.versions.find(x => x.id === version) : currentVersion(lib));
    if (!v?.sketch?.style) throw new Error(`${look} is not a drawn 2D look of the library.`);
    await rememberLook(doc.id, look);
    return { style: v.sketch.style, name: `${lib!.name} ${v.id}`, ref: look };
  }
  if (look) {
    const l = doc.looks2d?.find(x => x.id === look || x.name.toLowerCase() === look.toLowerCase());
    if (!l || l.graph || !l.style.trim()) throw new Error(`"${doc.title}" has no 2D canvas look "${look}". Its looks: ${(doc.looks2d ?? []).filter(x => !x.graph).map(x => `${x.id} (${x.name})`).join(', ') || 'none'}.`);
    await rememberLook(doc.id, look);
    return { style: l.style, name: l.name, ref: look };
  }
  const own = scene ? sceneLookOf(doc, scene) : doc.looks2d?.find(l => l.id === doc.look2d);
  const l = own && !own.graph && own.style.trim() ? own : doc.looks2d?.find(x => !x.graph && x.style.trim());
  if (l) return { style: l.style, name: l.name };
  if (doc.animatic?.style) return { style: doc.animatic.style, name: 'the mock' };
  const kept = await keptLook(doc, scene).catch(() => undefined);
  if (kept) return styleOf(doc, kept, scene);
  throw new Error(`"${doc.title}" has no 2D look or mock to draw in yet: name a library look (look: "@<look>"; canvas_guide without look lists none, the library's looks are in the catalog). After the first call that draws in it, calls that leave look out draw in it too.`);
}

/** The code `edits` make of `code`: each find (exactly once) replaced. */
function editCode(code: string, edits: { find: string; replace: string }[]): string {
  let out = code;
  for (const [i, e] of edits.entries()) {
    const n = out.split(e.find).length - 1;
    if (n !== 1) throw new Error(`Edit ${i + 1}: its find is ${n ? `in the code ${n} times` : 'not in the code'} (it must be there exactly once, as written): ${JSON.stringify(e.find.slice(0, 120))}`);
    out = out.replace(e.find, () => e.replace);
  }
  return out;
}

const ready = (doc: StoryboardDoc) => readyAssets(doc);
/** The types of a board that are drawings or writing (a write or draw channel): they lie over boards and things by design (tools/motion/watch.ts craftOf). */
async function drawnTypes(b: string, motion: MotionDoc): Promise<Set<string>> {
  const { defs } = await componentsOf(b, motion).catch(() => ({ defs: {} as Record<string, { channels?: Record<string, unknown> }> }));
  return new Set(Object.entries(defs).filter(([, d]) => 'write' in (d.channels ?? {}) || 'draw' in (d.channels ?? {})).map(([k]) => k));
}
/** A take's frames as their brightness at moments of its clock (frames route, sig): for still stretches as a viewer sees them. */
const sigsOf = (b: string) => async (key: string, times: number[]): Promise<Sig[]> =>
  (await api<{ frames: { t: number; sig?: number[] }[] }>('POST', `${boardPath(b)}/motion/${encodeURIComponent(key)}/frames`, { times, width: 320, sig: true }, 'application/json', 300_000)).frames.flatMap(f => (f.sig ? [{ t: f.t, sig: f.sig }] : []));
/** look_at: the most frames one look takes, how many a stretch takes by default, how far into a scene its cut is
 *  looked through, and how wide each frame of a contact sheet is. */
const MAX_LOOK = 12, STRETCH_COUNT = 6, CUT_SPAN = 2.5, SHEET_FRAME = 640;
/** A review loop's looks in one turn (look_at calls): enough to look through what moves and take close-ups, not to
 *  stare (one check made 63, at the same moments again and again); repeats are not counted, they are refused. */
const LOOK_BUDGET = { review: 24, check: 12, fix: 60 } as const, LOOKED = new Map<string, number>();

async function draw(doc: StoryboardDoc, style: string, code: string, d: number, times: number[]) {
  const { source } = animaticSource(style, code, 'cut');
  return renderStill(source, d, times, ready(doc));
}

// ---------------------------------------------------------------------------------------------------------------

/** The values of the types the request shapes name without listing (an engine). */
const VALUES: Record<string, readonly (string | { id: string; note: string })[]> = {
  ShotEngine: ENGINE_IDS, EngineId: ENGINE_IDS,
};

/** The most stills a scene's request shows, as a drawing run's does. */
const SCENE_STILLS = 3;

/**
 * What the chat draws a scene by, as a drawing run is given it: the run's rules (all but how to write a style), the
 * look's style, and the scene's request with its stills attached. Sketches and stills read the shorter guide, so they
 * stay free to try ideas; this is where a scene is fitted to the look.
 */
async function sceneGuide(doc: StoryboardDoc, scene: string, lookId?: string, from = 0) {
  const index = doc.scenes.findIndex(s => s.id === scene);
  if (index < 0) return fail(`"${doc.title}" has no scene "${scene}".`);
  const look = lookId ? doc.looks2d?.find(l => l.id === lookId || l.name.toLowerCase() === lookId.toLowerCase()) : sceneLookOf(doc, scene);
  if (!look || look.graph || !look.style.trim()) return fail(`Say which 2D canvas look to draw it in: ${(doc.looks2d ?? []).filter(l => !l.graph && l.style.trim()).map(l => `${l.id} (${l.name})`).join(', ') || 'the storyboard has none drawn yet'}.`);
  const staging = look.staging ?? 'keep', shots = staging === 'free' ? look.direction?.scenes : undefined, directed = !!shots?.[scene];
  const plan = !directed && staging === 'keep' && doc.animatic?.compiled ? doc.mockPlan?.scenes[scene]?.plan : undefined;
  // A drawing run draws a scene close to the chat's stills of it, and to any stills when the look is drawn from them.
  const st = doc.stills?.scenes[scene], frames = st && (st.writer === 'chat' || (staging === 'keep' && look.fromStills)) ? st.frames.slice(0, SCENE_STILLS) : [];
  const url = (file: string) => `/api/storyboards/${encodeURIComponent(doc.id)}/stills/file/${encodeURIComponent(file)}`;
  const pictures = frames.length && !from ? await shrinkPictures(frames.map(f => url(f.file))) : [];
  const shown = from ? frames : frames.filter((_, i) => pictures[i]);
  const request = scenePrompt({
    doc: { ...doc, look: { notes: look.notes, refs: look.refs, ...(look.spec && { spec: look.spec }) } }, index, style: look.style, styled: true, sharedStyle: true,
    ...(directed && { shots }), ...(plan && { plan: JSON.stringify(plan), stage: staging }),
    ...(shown.length && { frames: shown.map(f => f.t), stills: shown.map(f => f.prompt.trim()) }),
  });
  const style = ANIMATIC_SYSTEM.indexOf('THE STYLE'), moves = ANIMATIC_SYSTEM.indexOf('HOW A SCENE MOVES');
  const whole = [
    `HOW A DRAWING RUN DRAWS (draw ${boardRef(doc.id, scene)} by these)\n${ANIMATIC_SYSTEM.slice(0, style).trim()}\n\n${ANIMATIC_SYSTEM.slice(moves).trim()}`,
    `THE LOOK: ${look.name} (look id ${look.id}). Its style is defined before your code: call its helpers (listed with the request below; api GET ${boardPath(doc.id)}/look2d/helpers/${look.id}/<name> gives one as code, to know its options) and use P's colours. ${DRIVE_HELPERS} Its head:\n\`\`\`js\n${styleHead(look.style)}\n\`\`\``,
    ...(look.shared && Object.keys(look.shared).length ? [`THE LOOK'S SHARED CODE (kept once, a copy in each scene on it): ${Object.entries(look.shared).map(([id, x]) => `"${id}", ${x.about} (${x.code.split('\n').length} lines; scenes on it: ${scenesOn(look, id).join(', ') || 'none'})`).join('; ')}. A scene that draws what one of them draws runs on it: its line ${sharedLine('<id>')} goes at the top of the code, and the code calls what it defines (read it with read {ref: "${boardRef(doc.id)}", shared: id, find}), never a copy of its own.`] : []),
    `THE SCENE'S REQUEST\n${sceneBrief(request, look.style)}`,
    `Write the whole scene, function draw(c, s, d) and the helpers only it needs, and send it with edit_drawing (code). Then look_at it at its beats and fix what does not read with edits.`,
  ].join('\n\n');
  // Over what one answer may hold, it comes in windows; the stills come with the first.
  const next = Math.min(whole.length, from + READ_BUDGET), more = next < whole.length;
  const window = `${from || more ? `(Characters ${from}–${next} of ${whole.length}.)\n` : ''}${whole.slice(from, next)}${more ? `\n…(read on: canvas_guide with scene and from: ${next})` : ''}`;
  return done(text(window), ...(from ? [] : pictures.flatMap(p => (p ? [{ type: 'image' as const, data: p, mimeType: 'image/jpeg' }] : []))));
}

/** A scene's drawing as edit_drawing sends it (POST …/look2d/code). */
type HandDrawing = { look?: string; scene?: string; edits?: { find: string; replace: string }[]; code?: string; cut?: boolean; notes?: (number | string)[]; change?: string };

/**
 * Draw a scene, or change its drawing, by hand: at once, as a change the creator can take back (the drawing before it
 * is kept). The look is the one the scene plays in unless one is named.
 */
async function drawByHand(b: string, req: HandDrawing) {
  try {
    const doc = await api<StoryboardDoc>('GET', boardPath(b)), lookId = req.look ?? (req.scene ? sceneLookOf(doc, req.scene)?.id : undefined);
    if (!lookId) return fail(`Say which look to draw ${req.scene ? boardRef(b, req.scene) : 'the scene'} in: ${(doc.looks2d ?? []).map(l => `${l.id} (${l.name})`).join(', ') || 'the storyboard has no 2D look yet'}.`);
    const had = !!doc.looks2d?.find(l => l.id === lookId)?.scenes[req.scene ?? ''];
    const r = await api<{ doc: StoryboardDoc; warnings: string[]; missed?: string[] }>('POST', `${boardPath(b)}/look2d/code`, { ...req, look: lookId });
    const look = r.doc.looks2d?.find(l => l.id === lookId), drawn = look?.scenes[req.scene ?? ''];
    if (!look || !drawn) return fail('The scene\'s drawing was not changed.');
    await change(b, `${boardRef(b, req.scene!)} ${had ? 'changed' : 'drawn'} by hand in ${look.name}${req.change ? `: ${clip(req.change, 200)}` : ''}`, { kind: 'drawing', look: look.id, scene: req.scene!, code: drawn.code, had, hand: true });
    const missed = r.missed?.length ? ` Not made: ${clip(r.missed.join(' '), 1500)} The other edits are made: send only the missed ones again, their finds copied from the code as it is now.` : '';
    return done(text(`Done at once: ${boardRef(b, req.scene!)} is ${had ? 'changed' : 'drawn'} in ${look.name}${had ? '; the drawing before it is kept, to put back' : ''}.${missed}${r.warnings.length ? ` Warnings a run would be sent back on: ${clip(r.warnings.join(' · '), 1500)}` : ''} Now look_at it.`));
  } catch (e) { return fail((e as Error).message); }
}

/** A look's shared code as edit_shared sends it (POST …/look2d/shared). */
type SharedEdit = { look?: string; id: string; about?: string; edits?: { find: string; replace: string }[]; code?: string; join?: { scene: string; from?: string; to?: string }[]; change: string };

/** Make or change a look's shared code by hand, and put scenes on it: at once, as one change the creator can take back. */
async function shareByHand(b: string, req: SharedEdit) {
  try {
    const doc = await api<StoryboardDoc>('GET', boardPath(b)), lookId = req.look ?? doc.look2d ?? req.join?.map(j => sceneLookOf(doc, j.scene)?.id).find(Boolean);
    if (!lookId) return fail(`Say which look: ${(doc.looks2d ?? []).map(l => `${l.id} (${l.name})`).join(', ') || 'the storyboard has no 2D look yet'}.`);
    const was = doc.looks2d?.find(l => l.id === lookId)?.shared?.[req.id]?.code ?? null;
    const r = await api<{ doc: StoryboardDoc; scenes: string[] }>('POST', `${boardPath(b)}/look2d/shared`, { ...req, look: lookId });
    const look = r.doc.looks2d?.find(l => l.id === lookId), now = look?.shared?.[req.id];
    if (!look || !now) return fail('The shared code was not changed.');
    await change(b, `Shared code "${req.id}" ${was === null ? 'made' : 'changed'} in ${look.name}${r.scenes.length ? `, in ${r.scenes.length} scene${r.scenes.length === 1 ? '' : 's'}` : ''}: ${clip(req.change, 200)}`,
      { kind: 'shared', look: look.id, id: req.id, code: now.code, was, scenes: r.scenes.map(scene => ({ scene, code: look.scenes[scene].code, ...(req.join?.some(j => j.scene === scene) && { joined: true }) })) });
    return done(text(`Done at once: the shared code "${req.id}" is ${was === null ? 'made' : 'changed'} in ${look.name}. ${r.scenes.length ? `Changed in ${r.scenes.map(x => boardRef(b, x)).join(', ')}; the shared code before is kept, to put back.` : 'No scene\'s drawing changed.'} Scenes on it: ${scenesOn(look, req.id).join(', ') || 'none'}. Now look_at the scenes it changes most.`));
  } catch (e) { return fail((e as Error).message); }
}

const boardArg = z.string().regex(/^[a-z0-9][a-z0-9_-]{0,47}$/).describe('A storyboard id, as in @board:<id>.');
const sceneArg = z.string().min(1).max(80).describe('A scene id of that storyboard.');

/** Storyboards whose stills this answer has saved as a version before changing them. */
const savedStills = new Set<string>();

function createServer() {
  const server = new McpServer({ name: 'studio', version: '0.1.0' }, { capabilities: { tools: {} } });
  // A turn given only some of the tools (the review loop's reviewer, which looks and comments) is served only those.
  const only = process.env.CS_MOTION_TOOLS?.split(',').filter(Boolean);
  if (only?.length) {
    const register = server.registerTool.bind(server) as (...a: unknown[]) => unknown;
    server.registerTool = ((name: string, ...rest: unknown[]) => (only.includes(name) ? register(name, ...rest) : undefined)) as unknown as typeof server.registerTool;
  }

  server.registerTool('find', {
    title: 'Search everything',
    description: 'Search everything the creator has made by words: storyboards, scenes (their titles, narration, beats, type, what they keep, assume, establish and link to), assets, library looks, their versions and showcase examples, machines, perspectives (ways of seeing) and objects. Returns references to read, the best matches first. Inside one storyboard, grep finds every place, not only the best matches.',
    inputSchema: z.object({ query: z.string().min(1).max(300), kinds: z.array(z.enum(['board', 'scene', 'assets', 'asset', 'look', 'version', 'example', 'machine', 'perspective', 'object'])).optional() }),
    annotations: { readOnlyHint: true },
  }, async ({ query, kinds }) => done(text(await search(query, kinds))));

  server.registerTool('grep', {
    title: 'Search one storyboard whole',
    description: 'Every place a storyboard names something, across the whole video: each scene\'s plan, every field of it (title, narration, beats, type, sound, what it keeps, its purpose, what it assumes and establishes, its link to the next, composition, motion, camera), the chapters\' themes, each scene\'s drawing code (by line) and the look\'s shared code. pattern is a case-blind regex ("Meta | Llama" for either). Use it before and after a change that alters what a thing is, where it stands or how it looks, to find every scene that sets it up, shows it or pays it off; and to find where an idea, a place or an object comes back across the video. in: "plan" or "code" to look in one; scenes: only those.',
    inputSchema: z.object({ board: boardArg, pattern: z.string().min(1).max(300), in: z.enum(['plan', 'code', 'all']).optional(), scenes: z.array(sceneArg).max(80).optional() }),
    annotations: { readOnlyHint: true },
  }, async ({ board: b, pattern, in: where, scenes }) => {
    try { return done(text(grepBoard(await board(b), pattern, { ...(where && { in: where }), ...(scenes && { scenes }) }))); }
    catch (e) { return fail((e as Error).message); }
  });

  server.registerTool('remember', {
    title: 'Keep a decision for every chat on this storyboard',
    description: `Keep what the creator decided about this storyboard, for every answer of every chat on it from now on (they are given to you with each message): a rule for the video ("Meta lives in the hub as an engine, never on a plot of its own"; "no chapter labels on screen"; "strong colour only for the companies"), not a step of today's work. Keep one when the creator settles something that later scenes must follow, or corrects you in a way that holds beyond this scene; one line each, saying why when it is not plain. id with text changes a kept one, id with forget: true drops one that no longer holds (the creator changed their mind). Done at once; the creator can take it back from the chat.`,
    inputSchema: z.object({ text: z.string().min(1).optional(), id: z.string().max(40).optional(), forget: z.boolean().optional() }),
  }, async ({ text: given, id, forget }) => {
    // a decision is a line or two: a longer one is cut to its length, never refused
    const cut = given && given.length > MAX_DECISION_CHARS, words = cut ? `${given!.slice(0, MAX_DECISION_CHARS - 1).trimEnd()}…` : given;
    try {
      const board = HERE ?? SCOPE;
      if (forget) {
        if (!id) return fail('Name the decision to forget by its id.');
        const was = await forgetDecision(SCOPE, id);
        if (was === null) return fail(`No decision "${id}" is kept.`);
        await change(board, `Decision forgotten: ${clip(was, 200)}`, { kind: 'decision', scope: SCOPE, id, was });
        return done(text(`Forgotten: "${was}".`));
      }
      if (!words) return fail('Say the decision (text), or forget one by id.');
      const { decision, was } = await rememberDecision(SCOPE, words, id);
      await change(board, `${was === null ? 'Decision kept' : 'Decision changed'}: ${clip(decision.text, 200)}`, { kind: 'decision', scope: SCOPE, id: decision.id, was });
      const all = await readDecisions(SCOPE);
      return done(text(`Kept as ${decision.id}${was === null ? '' : `, in place of "${was}"`}${cut ? ` (cut to ${MAX_DECISION_CHARS} characters: keep a decision to a line or two)` : ''}. ${all.length} decision${all.length === 1 ? '' : 's'} kept for ${HERE ? boardRef(HERE) : 'the library'}.`));
    } catch (e) { return fail((e as Error).message); }
  });

  server.registerTool('ask', {
    title: 'Put choices to the creator',
    description: `When your answer ends waiting on the creator (a choice they have not made, a go-ahead for a restage or a layout change, which of two ways), put each question here instead of only in your words: the chat shows them under your answer as options to pick, each with a box for their own words, and their picks come back as their next message. One call with every question, at the end of the work you could do without them (call it again to replace them). Each: id (short, unique), header (a short label the creator knows it by: "#135 logo", "Layout"), the question in a sentence, and 2–${MAX_OPTIONS} options, each a short label with a line of what it does; the one you recommend first, its label ending " (recommended)". multi: true when several can be picked together. No "Other" option: the creator can always write their own. Still say in your answer what you did and what you ask, briefly.`,
    inputSchema: z.object({
      questions: z.array(z.object({
        id: z.string().regex(/^[a-z0-9][a-z0-9_-]{0,30}$/i),
        header: z.string().min(1).max(40).optional(),
        question: z.string().min(1).max(400),
        options: z.array(z.object({ label: z.string().min(1).max(80), description: z.string().max(300).optional() })).min(2).max(MAX_OPTIONS),
        multi: z.boolean().optional(),
      })).min(1).max(MAX_QUESTIONS),
    }),
  }, async ({ questions }) => {
    if (new Set(questions.map(q => q.id)).size !== questions.length) return fail('Give each question its own id.');
    await effect({ type: 'questions', questions });
    return done(text(`The creator sees ${questions.length} question${questions.length === 1 ? '' : 's'} under your answer, with options and a box for their own words; their picks come back as their next message. End your answer now.`));
  });

  server.registerTool('fix_plan', {
    title: 'Plan several comments\' fixes, one job at a time',
    description: `When the creator asks for several comments fixed (or all of them): read every one first (read @board:<id>/note:N, a lesson's by id as @board:<id>/note:<id>, and its scene where it needs it), then set the plan here instead of fixing them in this answer. steps in the order to do them, each one job: comments that ask for the same thing, overlap, or that one change answers go in one step; a change other steps build on (a shared part, a colour, a component) goes before them. Each: title (a few words), do (what to change and where, in a few lines, from what you read: the step starts fresh and has only this and the conversation's words), notes (its comments: a timeline one's number, a lesson's review comment's id). Change nothing in the answer that sets it: end it with the plan in a few lines. The app then runs each step as an answer of its own and goes on to the next when one ends; it stops at an error, a stop, a question or a request waiting for the creator's OK. Steps sent again replace the steps not done yet. action resume: carry on a plan that stopped, when the creator says to (then end your answer); cancel: drop the steps left. At most ${MAX_PLAN_STEPS} steps.`,
    inputSchema: z.object({
      action: z.enum(['set', 'resume', 'cancel']).optional().describe('Left out: set.'),
      board: boardArg.optional().describe('The board the comments are on. Left out: this chat\'s board.'),
      steps: z.array(z.object({
        title: z.string().min(1).max(120), do: z.string().min(1).max(1500), notes: z.array(z.union([z.number().int().min(1), z.string().min(6).max(40)])).max(30),
      })).min(1).max(MAX_PLAN_STEPS).optional(),
    }),
  }, async ({ action = 'set', board: given, steps }) => {
    if (action !== 'set') { await effect({ type: 'plan', action }); return done(text(action === 'resume' ? 'The plan carries on with its next step once this answer ends. End your answer now, in a line.' : 'The steps left are dropped.')); }
    const b = given ?? HERE;
    if (!b) return fail('Name the board the comments are on.');
    if (!steps?.length) return fail('Send the steps: [{title, do, notes}], in the order to do them.');
    try {
      const doc = await api<StoryboardDoc>('GET', boardPath(b)), all = doc.sequence?.notes ?? [], findings = doc.review?.findings ?? [];
      // a timeline comment by its number; a review comment (a lesson's) by its id
      const known = (n: number | string) => typeof n === 'number' ? all.some(x => x.n === n) : findings.some(x => x.id === n);
      const shut = (n: number | string) => typeof n === 'number' ? all.some(x => x.n === n && (x.done || x.declined)) : findings.some(x => x.id === n && x.resolved);
      const open: (number | string)[] = doc.kind === 'lesson' ? findings.filter(f => !f.resolved).map(f => f.id) : all.filter(n => !n.done && !n.declined).map(n => n.n);
      const named = steps.flatMap(s => s.notes);
      const missing = named.filter(n => !known(n)), closed = named.filter(shut);
      if (missing.length) return fail(`No comment ${missing.join(', ')} on ${boardRef(b)}: name a timeline comment by its number, a review comment (a lesson's) by its id.`);
      const twice = named.filter((n, i) => named.indexOf(n) !== i);
      await effect({ type: 'plan', action: 'set', board: b, steps });
      const left = open.filter(n => !named.includes(n));
      return done(text([
        `The plan is set: ${steps.length} step${steps.length === 1 ? '' : 's'} for ${new Set(named).size} comment${new Set(named).size === 1 ? '' : 's'}. The app runs the first once this answer ends: end it now with the plan in a few lines, and change nothing in it.`,
        closed.length ? `Already done or declined: ${[...new Set(closed)].join(', ')}.` : '',
        twice.length ? `In more than one step: ${[...new Set(twice)].join(', ')}.` : '',
        left.length ? `Open and in no step: ${left.join(', ')} (send the steps again to take them in, or say why they are left).` : '',
      ].filter(Boolean).join(' ')));
    } catch (e) { return fail((e as Error).message); }
  });

  server.registerTool('read', {
    title: 'Read by reference',
    description: `Read anything by its @reference: @board:<id> (its chapters and scenes with times, looks, assets), @board:<id>/<scene> (the whole plan of a scene: narration with part ids, beats, type, sound, camera, what it must keep, where it is drawn, open comments), @board:<id>/assets, @board:<id>/asset:<asset> or @asset:<asset> (one asset, with its picture to look at; code: true adds the code of a sketch the chat drew), @board:<id>/t:2:14-2:40 or @t:… (what plays in that stretch), @board:<id>/note:12 (a comment on the timeline: what it asks, its scene and moment, how it stands, with its picture when it has one; @board:<id>/note:<id> a review comment by its id, as a lesson's are), @<look>, @<look>/vN, @<look>/vN/<example> (a library look, a version, a showcase example with its code), @<3D look> (a 3D look of library/looks3d, as the one a 3D world is drawn in: how a turn of it runs, the board's turn now, and its code, look.js: its lights and studio in setup, its passes in render, its materials in mat, glow and surface; read those with find or lines), @machine:<id>, @perspective:<id> (a way of seeing: how it is drawn in canvas code, and the examples in the look library drawn that way). code: true adds a scene\'s drawing code in the look it plays in, and that look\'s helpers; long code comes as an outline of what it holds (its functions, by line). Read the part you change with code: true and find (words or text in it; several as "a | b"), which answers the lines that have it with the lines around them, or lines: [first, last]. Those come numbered in a gutter that is not part of the code: copy an edit\'s find without it. from reads the code a window of characters at a time, only when you need all of it. A scene\'s code shows each copy of shared code it runs on (code several scenes draw with, kept once) folded to its first line: read that with ref @board:<id> and shared: its id (with find, lines or from as for a scene), and change it with edit_shared.`,
    inputSchema: z.object({
      ref: z.string().min(2).max(200), code: z.boolean().optional(), from: z.number().int().min(0).optional(),
      find: z.string().min(2).max(300).optional(), lines: z.tuple([z.number().int().min(1), z.number().int().min(1)]).optional(),
      shared: z.string().max(40).optional().describe('With ref @board:<id>: read the shared code of that id in the look (look: its id; left out, the video\'s look).'), look: z.string().max(80).optional(),
    }),
    annotations: { readOnlyHint: true },
  }, async ({ ref, code, from, find, lines, shared, look: lookId }) => {
    const part = { ...(find && { find }), ...(lines && { lines: lines as [number, number] }), ...(from && { from }) };
    const refs = findChatRefs(ref.startsWith('@') ? ref : `@${ref}`);
    if (!refs.length) return fail(`"${ref}" is not a reference. Write @board:<id>, @board:<id>/<scene>, @board:<id>/assets, @board:<id>/asset:<asset>, @asset:<asset>, @t:<from>-<to>, @board:<id>/note:<n>, @<look>[/vN[/example]], @machine:<id> or @perspective:<id>.`);
    try {
      const r = refs[0];
      // A 3D look (library/looks3d), which the 2D look library does not hold: its code, read as a scene's is.
      if (r.kind === 'look' && !shared) {
        const l3 = await readLook3d(r.look).catch(() => null);
        if (l3) return await look3dRead(l3, r.app, part);
      }
      // Code several scenes of a look draw with, kept once.
      if (shared) {
        if (r.kind !== 'board') return fail('Read shared code with ref @board:<id> and shared: its id.');
        const doc = await board(r.board), l = doc.looks2d?.find(x => x.id === (lookId ?? doc.look2d)), s = l?.shared?.[shared];
        if (!l || !s) return fail(`${l ? l.name : 'The look'} has no shared code "${shared}"${l?.shared ? `: it has ${Object.keys(l.shared).join(', ')}` : ''}.`);
        return done(text(`The shared code "${shared}" of ${l.name} (look id ${l.id}): ${s.about}. Scenes on it: ${scenesOn(l, shared).join(', ') || 'none'}.\n${codePart(s.code, part)}`));
      }
      // A part of a scene's code: the code alone, the plan and the look's card came with the first read.
      if (code && (from || find || lines) && r.kind === 'scene') {
        const doc = await board(r.board), look = sceneLookOf(doc, r.scene), drawn = look?.scenes[r.scene]?.code ?? doc.animatic?.scenes[r.scene];
        return drawn ? done(text(`The code of ${boardRef(r.board, r.scene)}${look ? ` in ${look.name} (look id ${look.id})` : ''}:\n${codePart(ownCode(drawn), part)}`)) : fail(`${boardRef(r.board, r.scene)} is not drawn yet.`);
      }
      const parts = [await describeRef(r, HERE)];
      if (r.kind === 'board') { const runs = await runsText(r.board); if (runs) parts.push(runs); }
      if (code && r.kind === 'scene') {
        const doc = await board(r.board), look = sceneLookOf(doc, r.scene), drawn = look?.scenes[r.scene]?.code ?? doc.animatic?.scenes[r.scene];
        if (!drawn) parts.push('It is not drawn yet.');
        else if (look?.graph) parts.push(`It is drawn as a scene graph in ${look.name} (look id ${look.id}):\n${codeWindow(drawn, 0, room(parts))}`);
        else {
          const style = look?.style ?? doc.animatic?.style ?? '';
          // The look's id, not only its name: tries are often named alike, and an edit sent to the wrong one changes another look.
          parts.push(`Drawn in ${look ? `${look.name} (look id ${look.id}: send this id to change this drawing)` : 'the mock'}. ${styleCard(style)}`);
          parts.push(codePart(ownCode(drawn), {}, room(parts)));
        }
      }
      // An asset: its picture to look at, and the code of a sketch the chat drew.
      if (r.kind === 'asset') {
        const b = r.board ?? HERE, doc = b ? await board(b) : null, a = doc?.assets?.find(x => x.id === r.asset);
        if (b && a?.file) {
          if (code) { const c = await sketchCode(b, a.id); parts.push(c ? `The code it was drawn from:\n${codePart(c, part, room(parts))}` : 'It was not drawn by the chat: there is no code for it.'); }
          const [picture] = await shrinkPictures([`/${a.file.src}`], a.file.clip ? 1600 : 768);
          return done(text(parts.join('\n\n')), ...(picture ? [{ type: 'image' as const, data: picture, mimeType: 'image/jpeg' }] : []));
        }
      }
      // A comment: every picture it was left with, to look at.
      if (r.kind === 'note') {
        const note = (await board(r.board)).sequence?.notes?.find(n => n.n === r.note), images = note ? noteImages(note) : [];
        const pictures = (images.length ? await shrinkPictures(images.map(image => /^(https?:|data:|\/)/.test(image) ? image : `/scenes/${image}`)) : []).filter((x): x is string => !!x);
        if (pictures.length) return done(text(parts.join('\n\n')), ...pictures.map(picture => ({ type: 'image' as const, data: picture, mimeType: 'image/jpeg' })));
      }
      return done(text(parts.join('\n\n')));
    } catch (e) { return fail((e as Error).message); }
  });

  server.registerTool('look_at', {
    title: 'Look at a scene as drawn',
    description: `See a scene of a storyboard as it is drawn, at moments into it (times: seconds into the scene, at most ${MAX_LOOK}), or through a stretch of it (stretch: {from, to, count?}, count frames evenly from from to to, ${STRETCH_COUNT} when left out): motion lives between beats, so look through the stretches where things move, appear or change, not only at the beats. cut: true also shows the last frame of the scene before, first, and says how much of the picture differs across the cut; with no times or stretch it looks through the first ${CUT_SPAN} s, where the cut plays out. More than four frames come as one contact sheet. Without look it is drawn in the look it plays in; look names another 2D look of the board (its id) to see it in that one. On a 3D motion graph each frame also comes with its words measured: a line running through a word, two words printed over each other, a word cut by the frame's edge. area {x, y, w, h} (percent of the frame) is a close-up: only that area, drawn finer (about 1100 px across), for small type, thin lines and edges the whole frame shows too small to judge. A review's looks are counted: ${LOOK_BUDGET.review} in a review, ${LOOK_BUDGET.check} in a check; the same look again is not drawn again.`,
    inputSchema: z.object({
      board: boardArg, scene: sceneArg, times: z.array(z.number().min(0).max(600)).max(MAX_LOOK).optional(),
      stretch: z.object({ from: z.number().min(0).max(600), to: z.number().min(0).max(600), count: z.number().int().min(2).max(MAX_LOOK).optional() }).optional(),
      cut: z.boolean().optional(), look: z.string().max(80).optional(),
      area: z.object({ x: z.number().min(0).max(100), y: z.number().min(0).max(100), w: z.number().min(2).max(100), h: z.number().min(2).max(100) }).optional()
        .describe('On a 3D motion graph: a close-up of this area of the frame (percent), drawn finer, at most 4 moments.'),
      key: z.string().max(120).optional().describe('On a storyboard made as a motion graph: the take to look at ("<scene>@<take>"); left out, the take the scene plays in the video.'),
      jumps: z.boolean().optional().describe('On a motion graph, instead of the frames: where the scene jumps, measured at every point of its graph where something starts, ends, lands on a key or crosses a whole number (a jump: part of the frame changing within one frame, 1/24 s, while the frames either side hold still: something popping in or out, a value snapping), each with what happens in the graph there, and a sheet of each as the frame before and the frame after. Still stretches and smooth transitions are skipped: they are not jumps.'),
      measure: z.boolean().optional().describe('On a 3D take, instead of the frames: the scene watched with its voice, measured (no pictures): a number or name said that no words or logo on screen show (or show only after it is said), the hold after the last word and after a question, what lands just before the cut, stretches where nothing on screen changes for 2 s or more, and what the cut into it undoes. Look again after changing timing, holds or what a scene carries over.'),
      plan: z.boolean().optional().describe('On a 3D take, instead of the frames: the plan from straight above at those moments (at most 4; left out, its last settled one): each part\'s own shape from above, its footprint outlined and named, what parts stand on shaded by height, red where parts overlap, orange where a part runs past the edge of what it stands on; with the same measured in words, and the room each crowded surface needs for what stands on it set apart. For whether things fit and keep clear of each other, which the camera\'s frames hide.'),
      view: z.enum(['focus', 'overlap']).optional().describe('On a motion graph, the frames in one of the player\'s checking views instead of as they play, each with what it marks measured in words. "focus": the picture greyed, and only what the voice is on at that moment filled in (its declared beats; guessed from what moves when the take declares none), each subject in a colour of its own with its name, so it shows at a glance whether the subject is the biggest thing in the middle: the dashed box is the centre zone, the ring the middle of everything in focus (coral when outside the zone); hatched amber inside a dotted outline is a leftover, something every use of which is over that still shows, with the seconds it has stood unused: clear it or move the camera off it. "overlap": the frame (the white line) inside a margin of the world past its edge, greyed; pink, cross-hatched, the part of a thing another thing hides (one standing on the other by design, or an arrow under its own end, is not marked); orange the part of a thing past the frame\'s edge. A thing coming in, going out or travelling is not marked, nor is anything against the edge while the camera travels.'),
      part: z.string().max(80).optional().describe('On a motion graph, instead of the scene: one of its parts (a type) on its specimen sheet, and held up to the creator\'s picture: beside the area of it the part\'s "// ref:" line names (or ref), at the same height, then laid over it, under a grid of tenths, with the main colours of each and their hex. key: a take\'s own copy of it.'),
      ref: z.object({ image: z.string().regex(/^img-[a-z0-9-]{4,40}$/), area: z.object({ x: z.number().min(0).max(100), y: z.number().min(0).max(100), w: z.number().min(0.5).max(100), h: z.number().min(0.5).max(100) }).optional() }).optional()
        .describe('With part: the picture to hold it up to instead (one of this chat\'s, img-…, such as a comment\'s "How it should look"), and the area of it in percent (whole when left out).'),
    }),
    annotations: { readOnlyHint: true },
  }, async ({ board: b, scene, times, stretch, cut, look, key, part, ref, plan, jumps, area, measure, view }) => {
    try {
      // a review's looks, counted and never drawn twice (a check once spent 29 minutes on 63 looks, the same moments again
      // and again, judging nothing): the same look again says where it was; past the budget, judge from what was seen
      if (!part && process.env.CS_MOTION_LOOKER !== '1') {
        const step = CHAT ? (await readChat(SCOPE, CHAT).catch(() => null))?.loop : undefined, most = step?.status === 'running' ? LOOK_BUDGET[step.step === 'check' ? 'check' : step.step === 'review' ? 'review' : 'fix'] : undefined;
        // (a reviewer changes nothing, so the same look shows the same: a fixer or a chat looks again after each change)
        const judging = step?.status === 'running' && step.step !== 'fix';
        const sig = JSON.stringify([b, scene, key ?? '', times ?? null, stretch ?? null, !!cut, look ?? '', !!plan, !!jumps, area ?? null, !!measure, view ?? '']), was = LOOKED.get(sig);
        if (judging && was) return done(text(`This look was drawn already in this turn (look ${was}): it is above. Judge from it, or look at other moments or a close-up (area).`));
        if (most !== undefined && LOOKED.size >= most) return fail(`This ${step!.step}'s ${most} looks are spent. Judge from the frames you have: a fault you saw is a comment, a comment you could not settle stays open with what you saw.`);
        if (!was) LOOKED.set(sig, LOOKED.size + 1);
      }
      if (part) {
        let picture: { b64: string; mime: string; name: string; area?: number[] } | undefined;
        if (ref) {
          if (!CHAT) return fail('This is not a chat: it has no pictures.');
          const dir = imagesDir(SCOPE, CHAT), file = (await readdir(dir).catch(() => [] as string[])).find(f => f.startsWith(`${ref.image}.`));
          if (!file) return fail(`This chat has no picture ${ref.image}.`);
          const ext = file.split('.').pop()!, a = ref.area;
          picture = { b64: (await readFile(path.join(dir, file))).toString('base64'), mime: ext === 'jpg' ? 'image/jpeg' : `image/${ext}`, name: ref.image, ...(a && { area: [a.x / 100, a.y / 100, Math.min(1, (a.x + a.w) / 100), Math.min(1, (a.y + a.h) / 100)] }) };
        }
        const got = await api<{ specimen: string | null; problems: string[]; ref: unknown; compare?: string; palette?: unknown; aspect?: unknown; silhouette?: { overlap: number; points: number[][]; box: number[]; partial?: boolean } }>('POST', `${boardPath(b)}/motion/compare`, { type: part, ...(key && { key }), ...(picture && { picture }) });
        const pics = [got.specimen, got.compare, (got as { measuredImage?: string }).measuredImage].filter((x): x is string => !!x && x.startsWith('data:'));
        const said = `${part} of ${boardRef(b)}: its specimen sheet (each node at rest, then every channel at 0, ½ and 1)${got.compare ? `, then the part at rest beside ${ref ? ref.image : 'the area of the creator\'s picture its ref line names'} at the same height and laid over it, under a grid of tenths. Main colours: ${JSON.stringify(got.palette)}; width over height: ${JSON.stringify(got.aspect)}.${got.silhouette ? ` The cyan line is the thing cut out of the picture: its silhouette and the part's overlap ${got.silhouette.overlap}%; its outline in the part's own units: ${JSON.stringify(got.silhouette.points)} (box ${JSON.stringify(got.silhouette.box)}): draw the part's outer shapes as curves through those points.${got.silhouette.partial ? ' The cyan cut caught only a piece of the thing (its soft edges let the flood in): judge the rest by eye; the overlap and outline count only that piece.' : ''}` : ''}` : `. ${ref ? 'It could not be held up to the picture.' : 'It names no area of the creator\'s picture (a "// ref: <picture> x <left>–<right>, y <top>–<bottom>" line, in percent, at the top of its code), so it is not held up to it.'}`}${got.problems.length ? ` Problems: ${got.problems.join('; ')}` : ''}${(got as { measured?: string }).measured ? ` ${(got as { measured?: string }).measured}` : ''}`;
        return done(text(said), ...pics.map(x => ({ type: 'image' as const, data: x.replace(/^data:image\/\w+;base64,/, ''), mimeType: x.slice(5, x.indexOf(';')) })));
      }
      const doc = await board(b), index = doc.scenes.findIndex(x => x.id === scene), s = doc.scenes[index];
      if (!s) return fail(`"${doc.title}" has no scene "${scene}".`);
      // a scene played from its motion graph (2D or a 3D world): drawn by the API as the players draw it
      const motion = await readMotion(b).catch(() => null), take = key ?? await loopTakeOf(motion, scene) ?? motion?.play?.[scene];
      if (key && !motion?.sequences[key]) return fail(`No motion graph "${key}" in ${boardRef(b)}. Its takes of ${scene}: ${Object.keys(motion?.sequences ?? {}).filter(k => motion!.sequences[k].scene === scene).join(', ') || 'none'}.`);
      if (take && motion?.sequences[take]) {
        const d = durationOf(s), r1 = (t: number) => Math.min(d, Math.round(t * 100) / 100);
        const n = stretch?.count ?? STRETCH_COUNT;
        let at = stretch ? Array.from({ length: n }, (_v: unknown, i: number) => stretch.from + (Math.min(stretch.to, d) - stretch.from) * i / (n - 1)).map(r1) : times?.map(r1);
        // A scene inside a shot is drawn on the shot's clock, from where the scene starts in it: its own moments by default.
        const seq = motion.sequences[take], inShot = (seq.span?.length ?? 0) > 1, off = inShot ? spanOf(doc, seq).find(x => x.scene.id === scene)?.at ?? 0 : 0;
        if (!at?.length && inShot) {
          const { settledMoments } = await import('../tools/motion/frames.ts');
          const mine = settledMoments(doc, seq, 48).filter(t => t >= off && t < off + d).map(t => r1(t - off));
          at = mine.length > 6 ? Array.from({ length: 6 }, (_v: unknown, k: number) => mine[Math.round(k * (mine.length - 1) / 5)]) : mine.length ? mine : [d * 0.2, d * 0.6, d * 0.95].map(r1);
        }
        if (measure) {
          if (seq.dim !== '3d') return fail(`${take} is a 2D take: the watch is measured on 3D takes.`);
          const ws = await watchOf(doc, motion, [s], () => take, sigsOf(b));
          return done(text(`${boardRef(b, scene)}, take ${take}, watched with its voice (times in the video):\n${watchText(doc, ws, [s], ['sync', 'endings', 'stills', 'cuts'])}`));
        }
        if (jumps) {
          const got = await api<{ text: string; sheet: string | null }>('POST', `${boardPath(b)}/motion/${encodeURIComponent(take)}/jumps`, { scene });
          const said = `${boardRef(b, scene)}, take ${take}${motion.play?.[scene] === take ? ' (plays in the video)' : ''}.\n${got.text}`;
          return done(text(said), ...(got.sheet ? [{ type: 'image' as const, data: got.sheet.replace(/^data:image\/\w+;base64,/, ''), mimeType: 'image/jpeg' }] : []));
        }
        if (plan) {
          if (seq.dim !== '3d') return fail(`${take} is a 2D take: the plan from above is for 3D takes.`);
          const { settledMoments } = await import('../tools/motion/frames.ts');
          const last = settledMoments(doc, seq, 48).filter(t => t >= off && t < off + d).map(t => r1(t - off)).at(-1) ?? r1(d * 0.95);
          // asked for no moment: its last settled one, where everything stands in place
          const when = (times?.length || stretch ? at ?? [] : [last]).slice(0, 4);
          const got = await api<{ frames: { t: number; error?: string; plan?: { jpeg: string; text: string } }[] }>('POST', `${boardPath(b)}/motion/${encodeURIComponent(take)}/frames`, { times: when.map(t => Math.round((t + off) * 100) / 100), width: 320, plan: true });
          const said = got.frames.map(f => `${boardRef(b, scene)}, take ${take}, at ${Math.round((f.t - off) * 100) / 100} s into the scene${f.error ? `: it failed to draw: ${f.error}` : ''}.\n${f.plan?.text ?? '(no plan)'}`).join('\n\n');
          return done(text(said), ...got.frames.flatMap(f => (f.plan?.jpeg ? [{ type: 'image' as const, data: f.plan.jpeg.replace(/^data:image\/\w+;base64,/, ''), mimeType: 'image/jpeg' }] : [])));
        }
        if (view) {
          // one of the player's checking views in place of the picture, each frame measured in words
          const got = await api<{ frames: { t: number; jpeg: string; error?: string; viewText?: string }[] }>('POST', `${boardPath(b)}/motion/${encodeURIComponent(take)}/frames`, { ...(at?.length && { times: at.map(t => Math.round((t + off) * 100) / 100) }), width: 960, view });
          const fs = got.frames.map(f => ({ ...f, t: Math.round((f.t - off) * 100) / 100 })), ok = fs.filter(f => f.jpeg && !f.error);
          const what = view === 'focus' ? 'the Focus view: the picture greyed, what the voice is on filled in (a colour a subject, named), the dashed box the centre zone, the ring the middle of everything in focus (coral: outside the zone), hatched amber in a dotted outline what the voice has left behind and still shows'
            : 'the Overlap view: the frame (the white line) inside a margin of the world past its edge, greyed; pink, cross-hatched, the part of a thing another hides; orange the part of a thing past the frame\'s edge; nothing coming in, going out or travelling is marked';
          const said = `${boardRef(b, scene)}, take ${take}${motion.play?.[scene] === take ? ' (plays in the video)' : ''}, in ${what}.\n${fs.map(f => `${f.t} s into the scene${f.error ? `: it failed to draw: ${f.error}` : `:\n${f.viewText ?? ''}`}`).join('\n\n')}`;
          const shown = ok.map(f => f.jpeg.replace(/^data:image\/\w+;base64,/, ''));
          if (shown.length <= 4) return done(text(said), ...shown.map(f => ({ type: 'image' as const, data: f, mimeType: 'image/jpeg' })));
          const rows = Array.from({ length: Math.ceil(shown.length / 3) }, (_, r) => ({ label: ok.slice(r * 3, r * 3 + 3).map(f => `${f.t} s`).join('   ·   '), frames: shown.slice(r * 3, r * 3 + 3) }));
          return done(text(said), { type: 'image', data: await sheet(rows, [], SHEET_FRAME), mimeType: 'image/jpeg' });
        }
        if (area && seq.dim !== '3d') return fail(`${take} is a 2D take: a close-up (area) is for 3D takes; look at it whole.`);
        const zoom = area ? (at ?? []).slice(0, 4) : at;
        if (area && !zoom?.length) return fail('A close-up needs its moments: times (at most 4).');
        // (a 3D frame whole: its owner and attention maps too, for what covers what and where the eye goes)
        const pairs = seq.dim === '3d' ? seq.instances.filter(n => n.rel?.role === 'name' && n.rel.of).map(n => [n.id, n.rel!.of!]) : [];
        const drawn = await api<{ frames: { t: number; jpeg: string; error?: string; nodes?: { id: string; type: string; rect: [number, number, number, number]; off?: true }[]; crossings?: string[]; words?: { s: string; box: [number, number, number, number]; by: string }[]; covered?: import('../src/mg/crossings.ts').CoveredWord[]; own?: import('../src/mg/render3d-page.ts').FrameOwn }[] }>('POST', `${boardPath(b)}/motion/${encodeURIComponent(take)}/frames`, { ...(zoom?.length && { times: zoom.map(t => Math.round((t + off) * 100) / 100) }), width: 960, rects: !area, crossings: seq.dim === '3d', ...(seq.dim === '3d' && !area && { words: true, own: { foot: true, ...(pairs.length && { pairs }) } }), ...(area && { area: [area.x, area.y, area.w, area.h] }) });
        const got = { frames: drawn.frames.map(f => ({ ...f, t: Math.round((f.t - off) * 100) / 100 })) };
        const ok = got.frames.filter(f => f.jpeg && !f.error), broken = got.frames.flatMap(f => f.error ?? []);
        const where = area ? '' : whereNodes(got.frames);
        // its words, measured in each frame (a line through a word, words over words, a word cut by the edge)
        const words = seq.dim === '3d' ? got.frames.filter(f => !f.error).map(f => `${f.t} s: ${f.crossings?.length ? f.crossings.join('; ') : 'none'}`).join('\n') : '';
        // the frame's craft, measured from where its nodes and words are; what its words say, as written (watch.ts)
        const fine = got.frames.filter(f => !f.error);
        const craft = seq.dim === '3d' && !area ? craftOf(fine, frameOf(doc), await drawnTypes(b, motion), !!(await readRules(b).catch(() => null))?.layout?.onBoard, { skip: ['over', 'onto'] }) : [];
        // the composition, measured (tools/motion/compose.ts): who covers whom, the subject against what the voice is on
        const composed = seq.dim === '3d' && !area ? await import('../tools/motion/compose.ts').then(m => m.composeLines(doc, motion, take, fine.map(f => ({ ...f, t: Math.round((f.t + off) * 100) / 100 })))).catch(() => []) : [];
        const shares = seq.dim === '3d' && !area ? fine.filter(f => f.own?.attention).map(f => `${f.t} s: ${[...f.own!.nodes].sort((p, q) => (q.weight ?? 0) - (p.weight ?? 0)).slice(0, 4).map(n => `${n.id}${n.held ? ' (held)' : ''} ${Math.round((n.weight ?? 0) * 100)}%`).join(', ')} · weight's middle x ${Math.round(f.own!.attention!.centre[0] / frameOf(doc)[0] * 100)}%, y ${Math.round(f.own!.attention!.centre[1] / frameOf(doc)[1] * 100)}%`) : [];
        const screen = seq.dim === '3d' && !area ? screenText(fine) : [];
        const said = `${boardRef(b, scene)}, take ${take}${motion.play?.[scene] === take ? ' (plays in the video)' : ''}, drawn in its look at ${got.frames.map(f => f.t).join(', ')} s into the scene${off ? ` (${off} s later on the shot's clock: ${take} starts with ${seq.span![0]})` : ''}${area ? `, a close-up of x ${area.x}–${area.x + area.w}%, y ${area.y}–${area.y + area.h}% of the frame` : ''}.${broken.length ? ` It failed to draw: ${broken.join('; ')}` : ''}${words ? `\nIts words, measured in the whole frame (a line through a word, words over words, a word cut by the frame's edge):\n${words}` : ''}${craft.length ? `\nIts frame craft, measured (over a board's edge or pressed against an edge, words too small for a phone; judge each, some are meant):\n${craft.map(l => `- ${l}`).join('\n')}` : ''}${composed.length ? `\nIts composition, measured (who covers whom, things cut by the frame, the subject against what the voice is on, names and arrows against what they name and join; a finding a take lists in "allow" is meant):\n${composed.slice(0, 16).map(f => `- ${f.level === 'hard' ? 'HARD' : 'soft'} ${f.key} at ${f.at.map(t => Math.round((t - off) * 100) / 100).join(', ')} s: ${f.line}`).join('\n')}` : ''}${shares.length ? `\nWhere the picture's weight goes (each node's share of it):\n${shares.join('\n')}` : ''}${screen.length ? `\nOn screen, as written (each line of words once, when it shows, whose it is):\n${screen.join('; ')}` : ''}${area ? '' : `\nWhere each node shows (in percent of the frame${got.frames.length > 1 ? '; where it moves, at each moment' : ''}):\n${where || '(none)'}`}\nA change to it: ops on its graph (api POST …/motion/ops) for places, text and timing; edit_motion for code, a scene's own copy of a part, a one-off part, an overlay or the look; or a new take.`;
        const shown = ok.map(f => f.jpeg.replace(/^data:image\/\w+;base64,/, ''));
        if (shown.length <= 4) return done(text(said), ...shown.map(f => ({ type: 'image' as const, data: f, mimeType: 'image/jpeg' })));
        const rows = Array.from({ length: Math.ceil(shown.length / 3) }, (_, r) => ({ label: ok.slice(r * 3, r * 3 + 3).map(f => `${f.t} s`).join('   ·   '), frames: shown.slice(r * 3, r * 3 + 3) }));
        return done(text(said), { type: 'image', data: await sheet(rows, [], SHEET_FRAME), mimeType: 'image/jpeg' });
      }
      const l = look ? doc.looks2d?.find(x => x.id === look) : sceneLookOf(doc, scene);
      const code = l?.scenes[scene]?.code ?? (look ? undefined : doc.animatic?.scenes[scene]);
      if (!code) return fail(`${boardRef(b, scene)} is not drawn${l ? ` in ${l.name}` : ''} yet.`);
      if (l?.graph) return fail(`${boardRef(b, scene)} is drawn as a scene graph in ${l.name}: read its plan instead.`);
      const d = durationOf(s), r1 = (t: number) => Math.min(d, Math.round(t * 100) / 100);
      const through = (from: number, to: number, n: number) => Array.from({ length: n }, (_, i) => from + (to - from) * i / (n - 1));
      const at = (stretch ? through(stretch.from, Math.min(stretch.to, d), stretch.count ?? STRETCH_COUNT)
        : times?.length ? times : cut ? through(0, Math.min(CUT_SPAN, d), STRETCH_COUNT) : [d * 0.2, d * 0.6, d * 0.95]).map(r1);
      const style = l?.style ?? doc.animatic!.style, frames = await draw(doc, style, code, d, at);
      const errors = frames.flatMap(f => f.error ?? []), said = [`${boardRef(b, scene)} in ${l?.name ?? 'the mock'} at ${at.join(', ')} s into the scene.`];
      let shown = frames.map(f => f.jpeg), labels = at.map(t => `${t} s`);
      if (cut) {
        const prev = doc.scenes[index - 1], pl = prev && sceneLookOf(doc, prev.id), pc = prev && (pl?.scenes[prev.id]?.code ?? doc.animatic?.scenes[prev.id]);
        if (!prev) said.push('It opens the video: there is no cut into it.');
        else if (!pc || pl?.graph) said.push(`${boardRef(b, prev.id)}, the scene before, is not drawn yet.`);
        else {
          const pd = durationOf(prev), [end] = await draw(doc, pl?.style ?? doc.animatic!.style, pc, pd, [pd]);
          const [open] = at[0] === 0 ? frames : await draw(doc, style, code, d, [0]);
          const share = await changed(end.jpeg, open.jpeg);
          said.push(`First: the last frame of ${boardRef(b, prev.id)} (${Math.round(pd * 100) / 100} s). Across the cut ${(share * 100).toFixed(1)}% of the picture differs${share < 0.01 ? ': it opens on it' : share < 0.08 ? ': nearly the same, look at what moved' : ': it does not open on it'}.`);
          shown = [end.jpeg, ...shown]; labels = [`end of ${prev.id}`, ...labels];
        }
      }
      if (errors.length) said.push(`It failed to draw: ${errors.join('; ')}`);
      if (shown.length <= 4) return done(text(said.join(' ')), ...shown.map(f => ({ type: 'image' as const, data: f, mimeType: 'image/jpeg' })));
      // Many frames as one picture, in rows of three, each row named by its moments.
      const rows = Array.from({ length: Math.ceil(shown.length / 3) }, (_, r) => ({ label: labels.slice(r * 3, r * 3 + 3).join('   ·   '), frames: shown.slice(r * 3, r * 3 + 3) }));
      const picture = await sheet(rows, [], SHEET_FRAME);
      return done(text(`${said.join(' ')} One contact sheet: left to right, top to bottom.`), { type: 'image' as const, data: picture, mimeType: 'image/jpeg' });
    } catch (e) { return fail((e as Error).message); }
  });

  server.registerTool('attachment', {
    title: 'A picture or file the creator attached',
    description: `See a picture the creator pasted or dropped into a message of this chat, or read a file they attached, by its id (img-… or file-…, named with their message). A file reads as its words (text and code, PDF, Word, PowerPoint, Excel, RTF…), ${FILE_WINDOW} characters at a time from from (0 when left out: the answer says where the next window starts); a clip (a video, or an animated WebP, GIF or PNG) as frames through it, or with stretch: {from, to, count?} (seconds into it) as up to 8 frames through that stretch, to find a moment; anything else as what it is. asset: {name, about, board?, scenes?} also saves a picture as an illustration asset of a storyboard (this chat\'s, or board), meant for those scenes: then set_stills can show it in a scene\'s Images view, a scene can draw it with pic(), and a look can take it as a reference picture. With a clip, asset and stretch save that stretch of it as a clip asset, which plays in a scene: pic(c, id, x, y, w, h, {at}), at being seconds into the stretch (at: (s - 2) / 4 plays it from s = 2 at a quarter speed); it holds up to 160 frames, so a long stretch keeps fewer a second. Saving it is a change the creator can take back.`,
    inputSchema: z.object({
      id: z.string().regex(/^(?:img|file)-[a-z0-9-]{4,40}$/),
      from: z.number().int().min(0).optional(),
      stretch: z.object({ from: z.number().min(0).max(36_000), to: z.number().min(0).max(36_000), count: z.number().int().min(1).max(8).optional() }).optional(),
      asset: z.object({ name: z.string().min(1).max(80), about: z.string().min(1).describe('A sentence or two (cut at 600 characters).'), board: boardArg.optional(), scenes: z.array(sceneArg).max(30).optional() }).optional(),
    }),
  }, async ({ id, from = 0, stretch, asset }) => {
    try {
      if (!CHAT) return fail('This is not a chat: it has nothing attached.');
      if (stretch && stretch.to <= stretch.from) return fail('A stretch ends after it starts: to is past from.');
      /** A clip asset's sheet as kept, made small enough to look at. */
      const sheetPicture = async (b: string, added: string) => {
        const src = (await board(b)).assets?.find(a => a.id === added)?.file?.src, [picture] = src ? await shrinkPictures([`/${src}`], 1600) : [];
        return picture ? [{ type: 'image' as const, data: picture, mimeType: 'image/jpeg' }] : [];
      };
      /** Add an asset to a storyboard and give it this file; its id. */
      const saveAsset = async (b: string, kind: 'illustration' | 'screenshot', format: 'png' | 'jpg', what: string, bytes: Buffer, mime: string, query = '') => {
        const doc = await board(b), known = new Set((doc.assets ?? []).map(a => a.id));
        const after = await api<StoryboardDoc>('POST', `${boardPath(b)}/assets/change`, { add: { name: asset!.name, kind, format, description: asset!.about.trim().slice(0, 600), query: asset!.name, scenes: asset!.scenes ?? [] } });
        const added = after.assets?.find(a => !known.has(a.id))?.id;
        if (!added) throw new Error(`The ${what} could not be added as an asset.`);
        await change(b, `${what[0].toUpperCase()}${what.slice(1)} saved as asset ${added} "${asset!.name}"`, { kind: 'assets', remove: [added] });
        await api('POST', `${boardPath(b)}/assets/file?asset=${added}&how=upload${query}`, bytes, mime);
        return added;
      };
      if (id.startsWith('file-')) {
        const found = (await readChat(SCOPE, CHAT)).messages.flatMap(m => m.files ?? []).find(f => f.id === id), file = await attachedFile(filesDir(SCOPE, CHAT), id);
        if (!found || !file) return fail(`This chat has no file ${id}.`);
        if (asset) {
          if (!stretch) return fail('Only a picture (img-…), or a stretch of a clip (stretch: {from, to}), can be saved as an asset.');
          const b = asset.board ?? HERE;
          if (!b) return fail('Say which storyboard to save it to (asset.board): this chat is on the library.');
          const sheet = await clipSheet(path.join(filesDir(SCOPE, CHAT), file), found.name, found.mime, stretch.from, stretch.to);
          const added = await saveAsset(b, 'screenshot', 'jpg', 'clip', sheet.bytes, 'image/jpeg', `&clip=${sheet.clip.frames},${sheet.clip.cols},${sheet.clip.fps}`);
          const seconds = Math.round(sheet.clip.frames / sheet.clip.fps * 10) / 10;
          return done(text(`Saved ${sheet.from}–${sheet.to} s of ${found.name} as clip asset ${added} of ${boardRef(b)}: ${sheet.clip.frames} frames at ${sheet.clip.fps} a second, ${seconds} s at its own speed. A scene plays it with pic(c, '${added}', x, y, w, h, {at}), at being seconds into it: at: s - t0 at its own speed from s = t0, at: (s - t0) / 4 at a quarter of it (${Math.round(seconds * 40) / 10} s long then); past its end it holds its last frame. The picture below is its sheet of frames, in rows.`),
            ...await sheetPicture(b, added));
        }
        const r = await readAttached(path.join(filesDir(SCOPE, CHAT), file), found.name, found.mime, stretch);
        const out: Content[] = [text(`File ${id}: ${r.about}.${r.unread ? ` ${r.unread}` : ''}`)];
        if (r.text !== undefined) {
          const window = r.text.slice(from, from + FILE_WINDOW), next = from + window.length;
          out.push(text(!r.text.trim() ? '(It has no words in it.)' : from >= r.text.length ? `(It is ${r.text.length} characters long: nothing from ${from}.)`
            : `${from || next < r.text.length ? `Characters ${from}–${next} of ${r.text.length}:\n` : ''}${window}${next < r.text.length ? `\n…(read on with from: ${next})` : ''}`));
        }
        for (const p of r.pictures ?? []) out.push(text(p.caption), { type: 'image', data: p.data, mimeType: p.mime });
        return done(...out);
      }
      const dir = imagesDir(SCOPE, CHAT), file = (await readdir(dir).catch(() => [] as string[])).find(f => f.startsWith(`${id}.`));
      if (!file) return fail(`This chat has no picture ${id}.`);
      const bytes = await readFile(path.join(dir, file)), ext = file.split('.').pop()!;
      const mime = ({ png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif' } as Record<string, string>)[ext];
      if (!asset) return done(text(`Picture ${id}, as the creator pasted it.`), { type: 'image', data: bytes.toString('base64'), mimeType: mime });
      const b = asset.board ?? HERE;
      if (!b) return fail('Say which storyboard to save it to (asset.board): this chat is on the library.');
      if (ext === 'gif') return fail('A GIF cannot be an asset: ask the creator for a PNG or JPEG.');
      const added = await saveAsset(b, 'illustration', ext === 'jpg' ? 'jpg' : 'png', 'pasted picture', bytes, mime);
      return done(text(`Saved as asset ${added} of ${boardRef(b)} (pic(c, '${added}', …) shows it in a scene; set_stills with asset: '${added}' holds it as a scene's still).`),
        { type: 'image', data: bytes.toString('base64'), mimeType: mime });
    } catch (e) { return fail((e as Error).message); }
  });

  server.registerTool('stills', {
    title: 'The storyboard as pictures',
    description: 'The stills of a storyboard: the sketch as pictures, one per beat (the Images view), drawn by you with set_stills. Without scenes: which scenes have them, and which are out of date or missing. With scenes (at most 4, 8 pictures): the pictures, each with its moment and the brief it was drawn from, and the code you drew them from with set_stills (change it and call set_stills again rather than drawing anew); show: true also puts them in the chat for the creator.',
    inputSchema: z.object({ board: boardArg, scenes: z.array(sceneArg).max(4).optional(), show: z.boolean().optional() }),
    annotations: { readOnlyHint: true },
  }, async ({ board: b, scenes, show }) => {
    try {
      const doc = await board(b), st = doc.stills, has = (id: string) => !!st?.scenes[id]?.frames.length;
      const stale = (s: StoryScene) => !!st?.scenes[s.id] && st.scenes[s.id].hash !== contentHash(s);
      if (!scenes?.length) {
        if (!st || !Object.keys(st.scenes).length) return done(text(`${boardRef(b)} has no stills yet (${doc.scenes.length} scenes to draw).`));
        const drawn = doc.scenes.filter(s => has(s.id)), missing = doc.scenes.filter(s => !has(s.id)), old = drawn.filter(stale);
        return done(text([
          `${boardRef(b)}: stills of ${drawn.length} of ${doc.scenes.length} scenes, ${drawn.reduce((n, s) => n + st.scenes[s.id].frames.length, 0)} pictures.`,
          `Drawn: ${drawn.map(s => `${s.id} (${st.scenes[s.id].frames.length}${stale(s) ? ', out of date' : ''})`).join(', ')}.`,
          missing.length ? `Missing: ${missing.map(s => s.id).join(', ')}.` : 'Every scene has them.',
          old.length ? `${old.length} are out of date: their scene changed since they were drawn.` : '',
        ].filter(Boolean).join('\n')));
      }
      const unknown = scenes.filter(id => !doc.scenes.some(s => s.id === id));
      if (unknown.length) return fail(`"${doc.title}" has no scene ${unknown.join(', ')}.`);
      const frames = scenes.flatMap(id => (st?.scenes[id]?.frames ?? []).map(f => ({ id, ...f }))).slice(0, 8);
      if (!frames.length) return done(text(`${scenes.map(id => boardRef(b, id)).join(', ')} ${scenes.length === 1 ? 'has' : 'have'} no stills yet.`));
      const url = (file: string) => `/api/storyboards/${encodeURIComponent(b)}/stills/file/${encodeURIComponent(file)}`;
      const pictures = await shrinkPictures(frames.map(f => url(f.file)));
      if (show) for (const f of frames) await effect({ type: 'part', part: { type: 'image', at: Date.now(), src: url(f.file), caption: `${f.id} at ${f.t} s`, board: b } });
      const out: Content[] = [];
      frames.forEach((f, i) => {
        const s = doc.scenes.find(x => x.id === f.id)!;
        out.push(text(`${boardRef(b, f.id)} at ${f.t} s${stale(s) ? ' (out of date: the scene changed since)' : ''}: ${f.prompt.slice(0, 400)}`));
        if (pictures[i]) out.push({ type: 'image', data: pictures[i]!, mimeType: 'image/jpeg' });
      });
      // The code each scene's stills were drawn from, to change rather than write again.
      for (const id of [...new Set(frames.map(f => f.id))]) {
        const c = await stillsCode(b, id);
        if (c) out.push(text(`The code ${boardRef(b, id)}'s stills were drawn from:\n\`\`\`js\n${clip(c, 14_000)}\n\`\`\``));
      }
      return done(...out);
    } catch (e) { return fail((e as Error).message); }
  });

  type StillsArgs = { board: string; scene: string; asset?: string; code?: string; edits?: { find: string; replace: string }[]; look?: string; times?: number[]; clear?: boolean; about?: string };
  /** set_stills, and a commit of a stills file: the pictures drawn from code (or an asset), placed as the scene's stills. */
  const setStills = async ({ board: b, scene, asset, code: whole, edits, look, times, clear, about: told }: StillsArgs) => {
    if ([asset, whole, edits, clear].filter(Boolean).length !== 1) return fail('Give one of asset, code, edits or clear: true.');
    const about = told?.trim().slice(0, 400) || undefined;
    try {
      const doc = await board(b), s = doc.scenes.find(x => x.id === scene);
      if (!s) return fail(`"${doc.title}" has no scene "${scene}".`);
      const before = doc.stills?.scenes[scene];
      let code = whole;
      if (edits) {
        const was = await stillsCode(b, scene);
        if (!was) return fail(`${boardRef(b, scene)} has no stills drawn from code to change: send code.`);
        try { code = editCode(was, edits); } catch (e) { return fail(`${(e as Error).message}. Read the code with the stills tool (scenes: ["${scene}"]) and copy each find from it.`); }
        times ??= before?.frames.map(f => f.t);
        look ??= before?.look;
      }
      const dir = path.join(DATA_ROOT, 'renders', 'stills', b), stamp = Date.now().toString(36), frames: StillFrame[] = [], seen: string[] = [];
      let codeFile: string | undefined, drewIn: string | undefined;
      await mkdir(dir, { recursive: true });
      if (asset) {
        const a = doc.assets?.find(x => x.id === asset);
        if (!a?.file) return fail(`"${doc.title}" has no asset "${asset}" with a picture. Its assets: ${(doc.assets ?? []).map(x => x.id).join(', ') || 'none'}.`);
        const ext = ({ 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' } as Record<string, string>)[a.file.mime];
        if (!ext) return fail(`${asset} is an SVG: draw the still with code instead.`);
        const file = `${scene}-chat-0-${stamp}.${ext}`;
        await copyFile(path.resolve(DATA_ROOT, a.file.src), path.join(dir, file));
        frames.push({ t: 0, file, prompt: about ?? a.description });
      } else if (code) {
        const st = await styleOf(doc, look, scene), d = durationOf(s), at = (times ?? stillMoments(s).map(m => m.t)).map(t => Math.min(d, Math.round(t * 100) / 100));
        drewIn = st.ref;
        const drawn = await draw(doc, st.style, code, d, at);
        const broken = drawn.flatMap(f => f.error ?? []);
        if (broken.length) return fail(`It did not draw: ${broken.join('; ')}. Fix the code and call set_stills again.`);
        for (const [k, f] of drawn.entries()) {
          const file = `${scene}-chat-${k}-${stamp}.jpg`;
          await writeFile(path.join(dir, file), Buffer.from(f.full, 'base64'));
          frames.push({ t: at[k], file, prompt: about ?? `Drawn by the chat in ${st.name}.` });
          seen.push(f.jpeg);
        }
        // Kept beside the pictures: the scene's drawing can be this code as it is (look2d/from-sketch with stills: true).
        codeFile = `${scene}-chat-${stamp}.js`;
        await writeFile(path.join(dir, codeFile), code);
      }
      // The first change to a storyboard's stills in an answer saves those shown now as a version, unless they are one.
      if (!savedStills.has(b)) {
        savedStills.add(b);
        await api('POST', `${boardPath(b)}/stills/versions/save`, { name: `Before the chat's changes, ${new Date().toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}` }).catch(() => undefined);
      }
      const next: SceneStills | null = clear ? null : { frames, hash: contentHash(s), at: Date.now(), model: 'chat', writer: 'chat', ...(codeFile && { code: codeFile }), ...(drewIn && { look: drewIn }) };
      const r = await api<{ was: SceneStills | null }>('POST', `${boardPath(b)}/stills/place`, { scene, stills: next });
      await change(b, `Stills of ${boardRef(b, scene)}: ${clear ? 'none' : `${frames.length} picture${frames.length === 1 ? '' : 's'} ${asset ? `from asset ${asset}` : edits ? `drawn from its code with ${edits.length} edit${edits.length === 1 ? '' : 's'}` : 'drawn from sketch code'}`}${r.was ? `, in place of ${r.was.frames.length} by ${r.was.model}` : ''}`, { kind: 'stills', scene, was: r.was });
      const url = (file: string) => `/api/storyboards/${encodeURIComponent(b)}/stills/file/${encodeURIComponent(file)}`;
      if (code) for (const f of frames) await effect({ type: 'part', part: { type: 'image', at: Date.now(), src: url(f.file), caption: `${scene} at ${f.t} s`, board: b } });
      return done(text(clear ? `${boardRef(b, scene)} has no stills now.` : `${boardRef(b, scene)} shows ${frames.length} picture${frames.length === 1 ? '' : 's'} in the Images view now, at ${frames.map(f => `${f.t} s`).join(', ')}, and in the 2D animatic while the scene is not drawn. A drawing run of it draws it close to them.`),
        ...seen.map(data => ({ type: 'image' as const, data, mimeType: 'image/jpeg' })));
    } catch (e) { return fail((e as Error).message); }
  };

  server.registerTool('set_stills', {
    title: 'Put pictures in a scene\'s Images view',
    description: 'Show your own pictures as a scene\'s stills (the Images view: the sketch as pictures, one per beat). Give one of: asset, a picture of the storyboard (a sketch you drew), held for the whole scene; code, draw(c, s, d) in a look\'s style (read canvas_guide first) timed to the scene\'s beats (read the scene for them), drawn at each beat\'s moment, or at times (seconds into the scene, at most 6), and kept with the stills; edits, [{find, replace}] on the code the scene\'s stills were drawn from (each find exactly once, copied from that code: the stills tool shows it), drawn again at the same moments and in the same look unless times or look say otherwise: always edits to change stills you drew, never the whole code again; clear: true, no stills for the scene. The look is remembered: once a call draws in one, later calls may leave look out. A drawing of the scene, by hand (edit_drawing) or by a run, is drawn close to its stills, and the 2D animatic shows them for the scene until it is drawn. Saved at once, and the creator can take it back.',
    inputSchema: z.object({
      board: boardArg, scene: sceneArg, asset: z.string().max(48).optional(), code: z.string().min(20).max(60_000).optional(),
      edits: z.array(z.object({ find: z.string().min(1), replace: z.string() })).min(1).max(40).optional(), look: z.string().max(80).optional(),
      times: z.array(z.number().min(0).max(600)).min(1).max(6).optional(), clear: z.boolean().optional(), about: z.string().optional().describe('What the pictures show, kept as their brief: a sentence or two (cut at 400 characters).'),
    }),
  }, setStills);

  // ---------------------------------------------------------------------------------------------------------------
  // The workspace (tools/chat/workspace.ts): the storyboard as files the chat edits with its file tools, then commits.

  // the board's graph as one text even when it is kept as files (tools/motion/store.ts readMotionFile)
  const readMaybe = (f: string) => readMotionFile(f);
  /** Motion graph files a commit wrote, as they were and as it left them: one change, put back on undo. */
  const motionFiles = async (b: string, why: string, files: string[], was: (string | null)[]) => {
    const after = await Promise.all(files.map(readMaybe));
    const keep = (t: string | null) => (CHAT ? keepText(SCOPE, CHAT, t) : t);
    const touched = await Promise.all(files.flatMap((f, i) => was[i] === after[i] ? [] : [(async () => ({ path: path.relative(DATA_ROOT, f), was: await keep(was[i]), after: await keep(after[i]) }))()]));
    if (touched.length) await change(b, why, { kind: 'motion-files', files: touched });
  };
  const said = (r: { content: Content[] }) => r.content.flatMap(c => (c.type === 'text' ? [c.text] : [])).join(' ');
  const pictures = (r: { content: Content[] }) => r.content.filter((c): c is Extract<Content, { type: 'image' }> => c.type === 'image');
  const dataPictures = (...xs: unknown[]) => xs.filter((x): x is string => typeof x === 'string' && x.startsWith('data:'))
    .map(x => ({ type: 'image' as const, data: x.replace(/^data:image\/\w+;base64,/, ''), mimeType: x.slice(5, x.indexOf(';')) }));
  const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
  const parse = (f: string, t: string) => { try { return JSON.parse(t) as Record<string, unknown>; } catch (e) { throw new Error(`${f} is not JSON: ${(e as Error).message}`); } };

  /** One changed file applied the way its tool applies it: what came of it, and the pictures to see. */
  async function applyFile(b: string, k: FileKind, f: string, mine: string, message: string): Promise<{ said: string; images?: Content[] }> {
    switch (k.kind) {
      case 'plan': {
        const doc = await api<StoryboardDoc>('GET', boardPath(b)), s = doc.scenes.find(x => x.id === k.scene);
        if (!s) throw new Error(`the storyboard has no scene "${k.scene}" (scenes are added, dropped and moved with …/revise, not as files)`);
        const given = parse(f, mine), fields = planFieldsOf(s), extra = Object.keys(given).filter(x => !fields.includes(x));
        if (extra.length) throw new Error(`a scene's plan file holds ${fields.join(', ')}; not ${extra.join(', ')}`);
        const edit = Object.fromEntries(fields.filter(x => x in given && JSON.stringify(given[x]) !== JSON.stringify(fieldOf(s, x))).map(x => [x, given[x]]));
        if (!Object.keys(edit).length) return { said: 'unchanged' };
        const before = Object.fromEntries(Object.keys(edit).map(x => [x, fieldOf(s, x)]));
        const r = await api<{ doc: StoryboardDoc; warnings: string[] }>('POST', `${boardPath(b)}/edit`, { revision: doc.review?.revision ?? 0, scene: k.scene, edit, note: `From the chat: ${message}` });
        const now = r.doc.scenes.find(x => x.id === k.scene);
        await change(b, `${boardRef(b, k.scene)}: ${Object.keys(edit).join(', ')} (${message})`, { kind: 'scene', scene: k.scene, edit: before, was: s, ...(now && { after: now }) });
        return { said: `kept as plan revision ${r.doc.review?.revision} (${Object.keys(edit).join(', ')})${now ? `, the scene runs ${Math.round(durationOf(now) * 10) / 10} s` : ''}${r.warnings.length ? `; warnings: ${r.warnings.join(' ')}` : ''}` };
      }
      case 'stills': {
        const st = (await board(b)).stills?.scenes[k.scene];
        const r = await setStills({ board: b, scene: k.scene, code: mine, ...(st?.code && st.frames.length && { times: st.frames.map(x => x.t) }), ...(st?.look && { look: st.look }) });
        if ('isError' in r && r.isError) throw new Error(said(r));
        return { said: said(r), images: pictures(r) };
      }
      case 'type': case 'own-type': {
        const motion = await readMotion(b);
        if (motion && k.kind === 'type' && !motion.components[k.type]) {
          // a new part: its description from its .json beside it
          const spec = await readWorkspaceFile(b, `motion/types/${k.type}.json`).then(t => parse(`motion/types/${k.type}.json`, t), () => null);
          if (!spec || typeof spec.about !== 'string' || !spec.about.trim()) throw new Error(`a new part needs motion/types/${k.type}.json beside it: {"about": what it is and how it moves, "size": [w, h], "params": {…}, "channels": {…}}`);
          const files = [motionPath(b)], was = await Promise.all(files.map(readMaybe));
          const r = await api<Record<string, unknown>>('POST', `${boardPath(b)}/motion/type/new`, { type: k.type, about: spec.about, code: mine, ...(Array.isArray(spec.size) && { size: spec.size }), ...(isObj(spec.params) ? { params: spec.params } : {}), ...(isObj(spec.channels) && Object.keys(spec.channels).length ? { channels: spec.channels } : {}) });
          await motionFiles(b, `New part ${k.type}: ${message}`, [...files, codePath(b, String(r.file))], [...was, null]);
          return { said: `a new part of the video, drawn on its sheet (below)`, images: dataPictures(r.specimen) };
        }
        const def = !motion ? undefined : k.kind === 'own-type' ? motion.sequences[k.key]?.components?.[k.type] : motion.components[k.type];
        if (!def?.code) throw new Error(k.kind === 'own-type' ? `${k.key} has no part "${k.type}" of its own with code: a new part is made with edit_motion local` : `the board has no part "${k.type}" with code: a new part is made with edit_motion local, and a take's own made the board's with POST …/motion/share`);
        const files = [codePath(b, def.code.file), motionPath(b)], was = await Promise.all(files.map(readMaybe));
        const r = await api<Record<string, unknown>>('POST', `${boardPath(b)}/motion/code`, { type: k.type, ...(k.kind === 'own-type' && { key: k.key }), code: mine });
        await motionFiles(b, `${k.type}${k.kind === 'own-type' ? ` of ${k.key}` : ''}: ${message}`, files, was);
        const warnings = Array.isArray(r.warnings) ? (r.warnings as string[]) : [];
        return { said: `kept and drawn on its sheet (below)${warnings.length ? `; warnings: ${clip(warnings.join(' · '), 600)}` : ''}`, images: dataPictures(r.specimen, r.compare, r.measuredImage) };
      }
      case 'type-def': {
        const def = (await readMotion(b))?.components[k.type];
        if (!def) throw new Error(`there is no part "${k.type}" yet: commit motion/types/${k.type}.js with it, and the two make the part`);
        const given = parse(f, mine);
        if (JSON.stringify(given.size) !== JSON.stringify(def.size) || JSON.stringify(given.params ?? {}) !== JSON.stringify(def.params ?? {})) throw new Error('a part\'s size and params stay as they are (every node of it is placed by them): put them back, and make a new part for another shape');
        const was = (def.channels ?? {}) as Record<string, unknown>, now = (given.channels ?? {}) as Record<string, unknown>;
        const gone = Object.keys(was).filter(c => !(c in now));
        if (gone.length) throw new Error(`a channel is not taken off a part (clips may drive it): put back ${gone.join(', ')}`);
        const channels = Object.fromEntries(Object.entries(now).filter(([c, v]) => JSON.stringify(v) !== JSON.stringify(was[c])));
        const about = typeof given.about === 'string' && given.about.trim() !== def.about ? given.about.trim() : undefined;
        if (!about && !Object.keys(channels).length) return { said: 'unchanged' };
        const files = [motionPath(b)], before = await Promise.all(files.map(readMaybe));
        await api('POST', `${boardPath(b)}/motion/type`, { type: k.type, ...(about && { about }), ...(Object.keys(channels).length && { channels }) });
        await motionFiles(b, `${k.type}'s description: ${message}`, files, before);
        return { said: `kept (${[about && 'about', Object.keys(channels).length && `channels ${Object.keys(channels).join(', ')}`].filter(Boolean).join(', ')}): its code reads the new channels once you write them in` };
      }
      case 'look': {
        const files = [motionPath(b)], was = await Promise.all(files.map(readMaybe));
        const r = await api<{ made?: boolean; startedFrom?: string; foldedTurn?: boolean; warnings?: string[] }>('POST', `${boardPath(b)}/motion/look/own`, { code: mine });
        await motionFiles(b, `The video's look: ${message}`, files, was);
        return { said: `${r.made ? `the video's own look now${r.startedFrom ? ` (started from ${r.startedFrom}, which stays as it is)` : ''}` : 'the video\'s look changed'}: every part still draws on it${r.warnings?.length ? `; warnings: ${clip(r.warnings.join(' · '), 400)}` : ''}` };
      }
      case 'overlay': {
        const seq = (await readMotion(b))?.sequences[k.key];
        if (!seq?.overlay) throw new Error(`${k.key} has no overlay: make one with edit_motion overlay`);
        const files = [codePath(b, seq.overlay.file), motionPath(b)], was = await Promise.all(files.map(readMaybe));
        await api('POST', `${boardPath(b)}/motion/overlay`, { key: k.key, code: mine });
        await motionFiles(b, `Overlay of ${k.key}: ${message}`, files, was);
        return { said: 'kept' };
      }
      case 'graph': {
        const seq = (await readMotion(b))?.sequences[k.key];
        if (!seq) {
          // a new take of its scene, written by hand
          const files = [motionPath(b)], was = await Promise.all(files.map(readMaybe));
          const r = await api<{ warnings?: string[] }>('POST', `${boardPath(b)}/motion/take`, { key: k.key, graph: parse(f, mine) });
          await motionFiles(b, `New take ${k.key}: ${message}`, files, was);
          return { said: `a new take, kept and not played (look_at it with key "${k.key}"; it plays with POST …/motion/play {scene, key})${r.warnings?.length ? `; warnings: ${clip(r.warnings.join(' · '), 800)}` : ''}` };
        }
        const r = graphOps(seq as unknown as Record<string, unknown>, parse(f, mine));
        if ('error' in r) throw new Error(r.error);
        if (!r.ops.length) return { said: 'unchanged' };
        const files = [motionPath(b)], was = await Promise.all(files.map(readMaybe));
        await api('POST', `${boardPath(b)}/motion/ops`, { key: k.key, ops: r.ops });
        await motionFiles(b, `${k.key}: ${message}`, files, was);
        return { said: `${r.ops.length} change${r.ops.length === 1 ? '' : 's'} to the graph (${[...new Set(r.ops.map(o => String(o.op)))].join(', ')}): look_at it` };
      }
      case 'drawing': {
        const r = await drawByHand(b, { scene: k.scene, code: mine, change: message });
        if ('isError' in r && r.isError) throw new Error(said(r));
        return { said: said(r) };
      }
      case 'shared': {
        const r = await shareByHand(b, { id: k.id, code: mine, change: message });
        if ('isError' in r && r.isError) throw new Error(said(r));
        return { said: said(r) };
      }
    }
  }

  const KIND_ORDER: FileKind['kind'][] = ['look', 'type', 'type-def', 'own-type', 'overlay', 'graph', 'plan', 'stills', 'shared', 'drawing'];

  /** Commit these files of the workspace: each applied, the ones that took kept as one version. */
  async function commitFiles(b: string, todo: string[], message: string, reverts?: string) {
    const store = await storeFiles(b);
    const kinds = new Map(todo.map(f => [f, kindOf(f)] as const));
    const order = [...todo].sort((x, y) => KIND_ORDER.indexOf(kinds.get(x)?.kind ?? 'drawing') - KIND_ORDER.indexOf(kinds.get(y)?.kind ?? 'drawing'));
    const lines: string[] = [], images: Content[] = [], applied: { path: string; before: string | null }[] = [];
    for (const f of order) {
      const k = kinds.get(f);
      if (!k) { lines.push(`- ${f}: not committed: not a file the app reads (README.md lists them)`); continue; }
      const before = store.files.get(f) ?? null, base = await baseHash(b, f);
      if (before !== null && base !== undefined && hashOf(before) !== base) {
        lines.push(`- ${f}: not committed: the app changed it since it was written here. Commit with discard: ["${f}"] to read it as it is now, then make your change again.`);
        continue;
      }
      try {
        const r = await applyFile(b, k, f, await readWorkspaceFile(b, f), message);
        if (r.said !== 'unchanged') applied.push({ path: f, before });
        lines.push(`- ${f}: ${r.said}`);
        images.push(...(r.images ?? []).slice(0, 4));
      } catch (e) { lines.push(`- ${f}: not committed, still changed here: ${clip((e as Error).message, 1500)}`); }
    }
    const now = applied.length ? await settle(b, applied.map(x => x.path)) : {};
    // a file applied as "unchanged" (its plan reads the same) takes the app's version as its base too
    await settle(b, order.filter(f => lines.some(l => l.startsWith(`- ${f}: unchanged`))));
    const v = applied.length ? await recordVersion(b, { message, ...(CHAT && { chat: CHAT }), ...(reverts && { reverts }), files: applied.map(x => ({ path: x.path, before: x.before, after: now[x.path] ?? null })) }) : null;
    const left = await workspaceStatus(b), open = [...left.changed, ...left.added];
    return done(text([
      v ? `Committed ${v.files.length} file${v.files.length === 1 ? '' : 's'} as version ${v.id}: "${message}".` : 'Nothing was committed.',
      ...lines,
      open.length ? `Still changed, not committed: ${open.join(', ')}.` : 'The workspace matches the app.',
    ].join('\n')), ...images.slice(0, 8));
  }

  server.registerTool('commit', {
    title: 'Commit the storyboard\'s files',
    description: 'Apply what you changed in the storyboard\'s files (your working directory: README.md there lists them) to the app, as one version. Each changed file is applied the way its tool would apply it, and checked the same way: a part\'s code drawn on its sheet, stills drawn again at their moments in their look, a take\'s graph made into ops on it, a plan kept as a revision. A file that fails stays changed in the workspace with the reason: fix it and commit again. files: only these (paths as in the workspace); left out, every changed file. discard: put these files back as the app has them (your changes to them dropped), committing nothing. The creator can take each commit back from the chat; versions lists them and reverts one.',
    inputSchema: z.object({
      board: boardArg, message: z.string().min(1).max(400).optional().describe('What the commit does, in a line: the version\'s name.'),
      files: z.array(z.string().min(1).max(200)).max(80).optional(), discard: z.array(z.string().min(1).max(200)).max(80).optional(),
    }),
  }, async ({ board: b, message, files, discard: drop }) => {
    try {
      // a board kept as files: what changed in its folder so far kept as a version of its own, its check with it
      if (keptAsFiles(b)) {
        if (drop?.length) return fail('Nothing here waits to be applied: your changes are live. Put a file back as it was with versions revert, or edit it back.');
        if (!message) return fail('Say what the commit does: message.');
        const v = await versionSince(b, message, CHAT || undefined);
        if (!v) return done(text('Nothing changed since the last version.'));
        const c = await versionChange(b, v, t => (CHAT ? keepText(SCOPE, CHAT, t) : Promise.resolve(t)));
        await change(b, c.what, c.undo);
        // checked: the parts and takes it touched
        const names = namesOf(v.files.map(f => f.path));
        const ck = names.length ? await api<{ ok: boolean; lines: string[] }>('POST', `${boardPath(b)}/motion/check`, { names }).catch((e: Error) => ({ ok: false, lines: [`check not run: ${e.message}`] })) : { ok: true, lines: [] };
        return done(text([`Kept as version ${v.id}: "${message}".`, ...v.files.map(f => `- ${f.path}${f.before === null ? ' (new)' : f.after === null ? ' (gone)' : ''}`), ck.ok ? ck.lines.at(-1) ?? '' : `Check: ${ck.lines.join('\n')}`].join('\n')));
      }
      if (drop?.length) return done(text(`Put back as the app has them: ${(await discard(b, drop)).join(', ')}.`));
      if (!message) return fail('Say what the commit does: message.');
      const st = await workspaceStatus(b);
      const todo = [...st.changed, ...st.added].filter(f => !files || files.includes(f));
      const gone = st.removed.length ? `\nTaken out of the workspace, not applied (nothing is deleted by a commit): ${st.removed.join(', ')}. Put them back with discard.` : '';
      if (!todo.length) return done(text(`Nothing changed to commit${files ? ' among those files' : ''}.${gone}`));
      const r = await commitFiles(b, todo, message);
      if (gone) r.content[0] = text(`${(r.content[0] as { text: string }).text}${gone}`);
      return r;
    } catch (e) { return fail((e as Error).message); }
  });

  server.registerTool('versions', {
    title: 'Versions of the storyboard\'s files',
    description: 'Every commit of the storyboard\'s files is a version. list: the newest (id, when, message, its files); show: one version\'s files, and with path that file before and after it; revert: put back what a version changed (each of its files as it was before it), applied and committed as a new version with the same checks as a commit.',
    inputSchema: z.object({ board: boardArg, action: z.enum(['list', 'show', 'revert']), id: z.string().max(40).optional(), path: z.string().max(200).optional(), limit: z.number().int().min(1).max(50).optional() }),
  }, async ({ board: b, action, id, path: file, limit = 12 }) => {
    try {
      const all = await listVersions(b);
      const when = (t: number) => new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
      if (action === 'list') return done(text(all.length ? all.slice(-limit).reverse().map(v => `${v.id} · ${when(v.at)} · ${v.message}${v.reverts ? ` (reverts ${v.reverts})` : ''} · ${v.files.map(f => f.path).join(', ')}`).join('\n') : 'No versions yet: nothing was committed.'));
      const v = all.find(x => x.id === id);
      if (!v) return fail(`No version "${id ?? ''}". The newest: ${all.slice(-5).map(x => x.id).join(', ') || 'none'}.`);
      if (action === 'show') {
        if (!file) return done(text(`${v.id} · ${when(v.at)} · ${v.message}\n${v.files.map(f => `- ${f.path}${f.before === null ? ' (new)' : ''}`).join('\n')}`));
        const f = v.files.find(x => x.path === file);
        if (!f) return fail(`${v.id} did not change ${file}.`);
        const read = async (h: string | null) => (h ? clip(await readBlob(b, h), 12_000) : '(none)');
        return done(text(`${file} before ${v.id}:\n\`\`\`\n${await read(f.before)}\n\`\`\`\nafter:\n\`\`\`\n${await read(f.after)}\n\`\`\``));
      }
      if (keptAsFiles(b)) {
        const { version: r, skipped } = await revertVersion(b, v.id, CHAT || undefined);
        const kept = skipped.length ? `\nLeft as they are, changed again since ${v.id} (putting them back would undo that too): ${skipped.join(', ')}.` : '';
        if (!r) return done(text(`Nothing put back.${kept}`));
        const c = await versionChange(b, r, t => (CHAT ? keepText(SCOPE, CHAT, t) : Promise.resolve(t)));
        await change(b, c.what, c.undo);
        return done(text(`Reverted ${v.id} as version ${r.id}: ${r.files.map(f => f.path).join(', ')}.${kept}`));
      }
      const st = await workspaceStatus(b), dirty = v.files.map(f => f.path).filter(p => [...st.changed, ...st.added].includes(p));
      if (dirty.length) return fail(`Changed in the workspace and not committed: ${dirty.join(', ')}. Commit or discard them first.`);
      const back = v.files.filter(f => f.before !== null), skipped = v.files.filter(f => f.before === null).map(f => f.path);
      for (const f of back) await writeFile(path.join(workspaceDir(b), f.path), await readBlob(b, f.before!));
      const r = await commitFiles(b, back.map(f => f.path), `Revert ${v.id}: ${v.message}`, v.id);
      if (skipped.length) r.content[0] = text(`${(r.content[0] as { text: string }).text}\nNot reverted (they were new in ${v.id}, and a commit deletes nothing): ${skipped.join(', ')}.`);
      return r;
    } catch (e) { return fail((e as Error).message); }
  });

  server.registerTool('canvas_guide', {
    title: 'How to draw a sketch',
    description: 'Read before the first sketch: the canvas, the motion kit\'s helpers, and the style of the look the sketch will be drawn in (its palette, LOOK and helpers). With scene, read it before drawing that scene with edit_drawing instead: it adds the rules a drawing run draws by and the scene\'s request as a run is given it (its beats, direction, stills, theme and the scenes around it), with its stills to look at.',
    inputSchema: z.object({
      board: boardArg, look: z.string().max(80).optional().describe('A 2D look of the board (its id), or a library look (@look or @look/vN). Left out: the video\'s look, else the newest look tried on it.'),
      scene: sceneArg.optional().describe('Only to draw the scene itself (edit_drawing), not for a sketch or a still.'),
      from: z.number().int().min(0).optional().describe('With scene: the character to read on from, as the answer says.'),
    }),
    annotations: { readOnlyHint: true },
  }, async ({ board: b, look, scene, from }) => {
    try {
      const doc = await board(b);
      if (scene) return await sceneGuide(doc, scene, look, from);
      const st = await styleOf(doc, look), at = ANIMATIC_SYSTEM.indexOf('THE CANVAS'), to = ANIMATIC_SYSTEM.indexOf('HOW A SCENE MOVES');
      const assets = ready(doc);
      return done(text([
        ANIMATIC_SYSTEM.slice(at, to > at ? to : undefined).trim(),
        `THE LOOK: ${st.name}. Its style, defined before your code (call its helpers, use P's colours):\n\`\`\`js\n${clip(promptStyle(st.style), 16_000)}\n\`\`\``,
        assets.length ? `The video's pictures pic() draws: ${assets.map(a => `${a.id} (${a.name}, ${a.file.width}×${a.file.height})`).join(', ')}.` : 'The video has no pictures for pic() yet.',
      ].join('\n\n')));
    } catch (e) { return fail((e as Error).message); }
  });

  server.registerTool('sketch', {
    title: 'Draw a concept sketch',
    description: 'Draw a still that proposes how to show an idea on screen: code defining function draw(c, s, d) in a look\'s style (read canvas_guide first), drawn at moment `at` of a `d`-second scene. It is saved as an asset of the storyboard (an illustration a scene can show with pic(c, id, …)), shown to the creator in the chat, and returned to you: look at it, and draw again if it does not read. replace: an asset id of a sketch you drew, to draw it anew.',
    inputSchema: z.object({
      board: boardArg, title: z.string().min(1).max(80), about: z.string().min(1).describe('What it shows and how it explains the idea, in a sentence or two (cut at 400 characters).'),
      code: z.string().min(20).max(60_000), at: z.number().min(0).max(120).optional(), d: z.number().min(0.5).max(120).optional(),
      look: z.string().max(80).optional(), scenes: z.array(sceneArg).max(12).optional().describe('The scenes it is for.'), replace: z.string().max(48).optional(),
    }),
  }, async ({ board: b, title, about: told, code, at, d = 6, look, scenes, replace }) => {
    const about = told.trim().slice(0, 400);
    try {
      const doc = await board(b), st = await styleOf(doc, look, scenes?.[0]), when = Math.min(d, at ?? d);
      const [frame] = await draw(doc, st.style, code, d, [when]);
      if (frame.error) return fail(`It did not draw: ${frame.error}. Fix the code and call sketch again.`);
      let id = replace;
      if (replace) {
        if (!doc.assets?.some(a => a.id === replace)) return fail(`"${doc.title}" has no asset "${replace}" to draw anew.`);
      } else {
        const after = await api<StoryboardDoc>('POST', `${boardPath(b)}/assets/change`, { add: { name: title, kind: 'illustration', format: 'png', description: about, query: title, scenes: scenes ?? [] } });
        const known = new Set((doc.assets ?? []).map(a => a.id));
        id = after.assets?.find(a => !known.has(a.id))?.id;
        if (!id) return fail('The sketch could not be added as an asset.');
        await change(b, `Sketch "${title}" added as asset ${id}`, { kind: 'assets', remove: [id] });
      }
      const saved = await api<StoryboardDoc>('POST', `${boardPath(b)}/assets/file?asset=${id}&how=upload`, Buffer.from(frame.png, 'base64'), 'image/png');
      const file = saved.assets?.find(a => a.id === id)?.file;
      await mkdir(path.join(chatDir(SCOPE, CHAT || 'none'), 'sketches'), { recursive: true }).catch(() => undefined);
      if (CHAT) await writeFile(path.join(chatDir(SCOPE, CHAT), 'sketches', `${b}-${id}.js`), `// ${title}: ${about}\n// Drawn in ${st.name} at ${when} s of ${d} s.\n${code}\n`).catch(() => undefined);
      if (file) await effect({ type: 'part', part: { type: 'image', at: Date.now(), src: `/${file.src}`, caption: title, board: b, asset: id } });
      return done(text(`Drawn in ${st.name} and saved as asset ${id} of ${boardRef(b)} (pic(c, '${id}', …) shows it in a scene). The creator sees it in the chat.`),
        { type: 'image', data: frame.jpeg, mimeType: 'image/jpeg' });
    } catch (e) { return fail((e as Error).message); }
  });

  server.registerTool('still3d', {
    title: 'Build a 3D still',
    description: 'On a storyboard made as a 3D world: a still of one moment of a scene, built from the video\'s own parts (no code, no model): its nodes placed in world units with their params and channel values, and a camera, drawn in the video\'s 3D look as the players draw it. It is saved as a picture asset of the storyboard, shown to the creator in the chat and returned to you: look at it, and build it again (replace) until it reads. The parts and their params and channels: api GET /api/storyboards/<board>/motion (defs); how a take places them: api GET …/motion/<key>/summary (a shot\'s scenes one at a time with ?scene=<id>, a node whole with ?node=<id>). from: {key, at} starts it from a take frozen at that moment (seconds on its clock): its whole world, its camera and its look as the video shows them then, your nodes added or put in place of its nodes of the same id, camera optional; a scene that plays inside a shot (a take spanning several scenes) is always stilled that way. It is for pictures, not for reading code: the look\'s code reads with read @<look>, a type\'s with api GET …/motion/code?type= (a long one comes as an outline: then &find= or &lines=). When the creator picks one, set_stills with its asset makes it the scene\'s still; then write the take yourself, a graph file (motion/graph/<scene>@<take>.json) with the still\'s nodes and camera at its moment, except for a scene inside a shot, which is restaged in the shot itself (never a take of it alone).',
    inputSchema: z.object({
      board: boardArg, scene: sceneArg, title: z.string().min(1).max(80), about: z.string().min(1).max(400).describe('What moment it shows and how it explains the idea.'),
      at: z.number().min(0).max(600).optional().describe('The moment of the scene it shows, in seconds.'),
      from: z.object({ key: z.string().min(1).max(100), at: z.number().min(0) }).optional()
        .describe('Start from a take frozen at this moment (at: seconds on the take\'s clock; a span\'s clock runs through all its scenes): its world, camera and look as they are then. nodes are then only what changes.'),
      camera: z.object({ orbit: z.array(z.number()).min(7).max(8).optional().describe('[target x, y, z, yaw°, pitch°, distance, lens°, ortho span (the world height in frame; 0 or left out: perspective)]'), view3d: z.array(z.number()).min(7).max(8).optional() }).optional()
        .describe('Left out with from: the take\'s camera at that moment.'),
      nodes: z.array(z.object({
        id: z.string().min(1).max(40), type: z.string().min(1).max(60), about: z.string().max(300).optional(), params: z.record(z.string(), z.any()).optional(),
        at: z.object({ x: z.number(), y: z.number().optional(), z: z.number().optional(), rot: z.number().optional(), sc: z.number().optional() }),
        ch: z.record(z.string(), z.number()).optional().describe('Channel values at this moment, e.g. {"open": 1, "on": 1}; the rest at their defaults.'),
      })).max(80).default([]),
      replace: z.string().max(48).optional().describe('A 3D still drawn before (its asset), to build again in its place.'),
      look: z.object({ palette: z.record(z.string(), z.string()).optional(), tune: z.record(z.string(), z.union([z.number(), z.string()])).optional(), code: z.string().max(20_000).optional() }).optional()
        .describe('A turn of the look to try in this still only (a variation): palette entries (P), knobs (TUNE), code run after the look\'s; api GET …/motion/look/knobs lists them. Kept with the still, so it can be applied (edit_motion apply_look from).'),
      parts: z.record(z.string(), z.object({ code: z.string().max(80_000).optional(), edits: z.array(z.object({ find: z.string().min(1), replace: z.string() })).max(40).optional() })).optional()
        .describe('Parts drawn with code of this still alone, to reshape them toward the reference: {<type>: {edits: [{find, replace}]} | {code}}. Edits apply to the still\'s own copy when building it again (replace), else to the part as the video has it; read it with api GET /api/storyboards/<board>/motion/code?type=<type>&still=<asset>. The video\'s parts are untouched until the creator applies them.'),
      oneoffs: z.array(z.object({ type: z.string().min(1).max(60), about: z.string().min(1).max(600), code: z.string().max(80_000), size: z.tuple([z.number(), z.number()]).optional(), params: z.record(z.string(), z.any()).optional(), channels: z.record(z.string(), z.any()).optional() })).max(12).optional()
        .describe('Objects of free 3D code in this still alone (function build(p, x), update(obj, p, ch, x), in the look\'s helpers): place their nodes among nodes by type. A one-off kept from before stays unless given anew.'),
      overlay: z.object({ code: z.string().max(60_000).optional(), edits: z.array(z.object({ find: z.string().min(1), replace: z.string() })).max(40).optional() }).nullable().optional()
        .describe('A canvas layer drawn over the still: function draw(c, s, d) in frame px (1600 × 900), the look\'s code in scope; null takes it away.'),
      ref: z.string().max(48).optional().describe('A picture the creator gave (its asset) to compare with: the still comes back beside it. It is never drawn into the still or the scene.'),
      probe: z.string().max(4000).optional().describe('A dry run, to read what a picture cannot show: a JavaScript expression run in the render page after the still draws (with look code that stashed values on globalThis while drawing, read them here), its value coming back as text. Nothing is saved or shown to the creator. Never paint values onto a still to read them off the picture: probe them.'),
    }),
  }, async ({ board: b, scene, title, about, at, from, camera, nodes, replace, look, parts, oneoffs, overlay, ref, probe }) => {
    try {
      const r = await api<{ probe?: string; asset: string; src: string; jpeg: string; compare?: string; parts?: string[]; oneoffs?: string[]; shot?: { key: string; scenes: number } }>('POST', `${boardPath(b)}/motion/still`, { scene, title, about, ...(at !== undefined && { at }), ...(from && { from }), ...(camera && { camera }), nodes, ...(replace && { replace }), ...(look && { look }), ...(parts && { parts }), ...(oneoffs && { oneoffs }), ...(overlay !== undefined && { overlay }), ...(ref && { ref }), ...(probe && { probe }) });
      // a probe: its value, nothing saved (no asset, nothing for the creator to see)
      if (r.probe !== undefined) return done(text(`Probed (nothing saved, nothing shown to the creator):\n${r.probe}`));
      if (!replace) await change(b, `3D still "${title}" added as asset ${r.asset}`, { kind: 'assets', remove: [r.asset] });
      if (r.src) await effect({ type: 'part', part: { type: 'image', at: Date.now(), src: `/${r.src}`, caption: title, board: b, asset: r.asset } });
      const own = [...(r.parts ?? []).map(t => `its own ${t}`), ...(r.oneoffs ?? []).map(t => `one-off ${t}`)];
      const pick = r.shot
        ? `set_stills {scene: "${scene}", asset: "${r.asset}"}, then restage ${scene} in ${r.shot.key}, the shot it plays in (${r.shot.scenes} scenes, no cuts): its parts by hand (edit_motion code on the board's types${r.parts?.length ? `, or edit_motion apply_still {from: "${r.asset}"} for the parts this still reshaped` : ''}), ops on ${r.shot.key}'s clips on the scene's words, its overlay. Never a take of ${scene} alone: it would cut the shot and lose its world and look.${from ? '' : ` This still was built on an empty stage: build it again from the shot (from: {key: "${r.shot.key}", at}) so it shows the shot's world.`}`
        : `set_stills {scene: "${scene}", asset: "${r.asset}"}, then the take written by you: motion/graph/${scene}@<v1, v2…>.json with this still's nodes and camera, committed${r.parts?.length ? `, and edit_motion apply_still {from: "${r.asset}"} to make its parts the video's` : ''}`;
      return done(text(`Built in the video's 3D look and saved as asset ${r.asset} of ${boardRef(b)}${own.length ? `, with ${own.join(', ')}` : ''}. The creator sees it in the chat.${r.compare ? ' Beside it, the reference it is compared with: say how close it comes and what is still off, and build it again (replace) to get closer.' : ''} When they pick it: ${pick}${look ? `, or edit_motion apply_look {from: "${r.asset}"} for its look` : ''}.`),
        { type: 'image', data: (r.compare ?? r.jpeg).replace(/^data:image\/\w+;base64,/, ''), mimeType: 'image/jpeg' });
    } catch (e) { return fail((e as Error).message); }
  });

  server.registerTool('edit_motion', {
    title: 'Change a motion graph by hand',
    description: 'On a storyboard made as a motion graph, change what its data cannot: the code itself, as you changed canvas code. Done at once, each one undoable by the creator from the chat. action:\n- code: a type\'s code (key: a take\'s own copy of it; else the board\'s), by edits ([{find, replace}], each find exactly once) or whole; read it first with api GET /api/storyboards/<board>/motion/code?type=<type>&key=<take> (a long one comes as an outline of its functions, by line: then read the part you change with &find=<words in it> or &lines=<first>-<last>). It is checked (the contract; its specimen must build and draw) before it is kept, and its specimen sheet comes back; a 2D part whose code begins with a "// ref: <picture> x <left>–<right>, y <top>–<bottom>" line (percent of the creator\'s picture) also comes back beside that area of the picture and laid over it, with the main colours of each. A board type changes in every scene that places it.\n(A take\'s own type is made the board\'s with api POST /api/storyboards/<board>/motion/share {key, types}, never by sending its code to the board: code without key changes a board type that exists.)\n- fork: copy a board type into one take (key, type), so code edits with key change it there alone.\n- copy: a take copied whole under a new name (key: the take; name: the copy\'s take name, "light"), its own types\' code and overlay with it, not played: a version beside the one that plays, to change on its own (a shot copies span and all). Then change the copy alone: ops on its key, scene_look, fork and code with its key, local, overlay; never the board\'s types or the board\'s turn of the look, which the version that plays draws with. It plays when the creator picks it (api POST …/motion/play {scene, key}; a shot\'s copy plays in all its scenes, and the other takes back its place the same way).\n- local: a one-off type of a take with free code (key, type, about, code, size?, params?, channels?) and a node of it (node: {id, at: {x, y?, z?}, params?}): anything no part does, built in the look\'s helpers.\n- overlay: a 3D take\'s canvas code drawn over its picture (key, code | edits | clear): function draw(c, s, d, x), c the frame in frame px (1600 × 900), s seconds into the scene (a span\'s: the whole shot), d its length, x.scenes[id] each scene\'s [start, end] and x.word(scene, text, nth) the time a word is spoken; the look\'s code is in scope (P, ease, eio). For what is drawn on the screen rather than in the world: hand-drawn arrows, callouts, a highlight, a sketch.\n- scene_look: a take\'s own turn of the 3D look, on top of the board\'s (key, look: {palette?, tune?, code?} | null).\n(A take may span several scenes, a shot with no cuts: "span": [its scene, the scenes after it] in its graph, one clock through all of them, its word refs naming their scene, a keys clip\'s first key null to move from wherever it is; it plays in every scene of it.)\n- apply_look: the board\'s turn of its look (2D or 3D), everywhere it plays: from a 3D still that tried one (from: <asset>), or look, or clear, or back (the turn before). own: [names of the look\'s helpers] copies them into the turn\'s code, so the board owns them (api GET /api/storyboards/<board>/motion/look/helpers lists what the look defines; ?name= reads one); then edits ([{find, replace}]) change them there, and every part drawn with them changes. A 2D turn is kept only if every part still draws, and the sheets of the parts an edited helper draws come back. This is how what the look draws for every part (a body, a face, the line, the shading) is changed: never by wrapping the canvas or swapping colours in a part.\n- apply_still: a 3D still\'s own code made the video\'s (from: <asset>): its reshaped parts replace the video\'s (every scene that places them changes), and its one-offs the video has no type of become its parts.\n- vector: a thing in a picture (a character, a prop) traced into vector shapes in that picture\'s own shapes and colours, lifted from its ground, kept as the board\'s vector name (lowercase): picture (one of this chat\'s, img-…, or "plan 1" for the storyboard\'s first plan picture), area {x, y, w, h} in percent of it, a box round the thing with a little margin, detail (fine, medium, smooth). Its sheet comes back with a grid in percent of it. A part\'s code draws it with the kit\'s vec(); never draw a traced thing by hand.\n- measure: the other way to draw a thing from a picture, for a character or a prop that has to be drawn by hand to be posed, reshaped and kept whole when it moves: the thing in that picture\'s area (picture, area as for vector) measured into its regions of colour, each outlined as points in the part\'s own units (type: the part it is for, its box the thing\'s box fitted into the part\'s size; name lowercase), colours (how many to group them into, 4–24, 14), mask "all" to keep every piece the subject mask finds; or points {on: [{x, y}, …], off?: [{x, y}, …]} in percent of the area, on the thing and off it, to cut it out with SAM instead (where the subject mask leaves a piece out or takes in something else: one point on each part of it, one on what is not it). Back come the regions as lines and a map of them numbered; write the part\'s code (action code) drawing each of its parts as whole shapes of curves through those points, each region in its own colour, each moving part about its joint; from then on every code edit of that part comes back held up to the regions (how much of each it covers in its colour, and a picture of where it differs): bring the most-off regions closer.\n- vector_parts: the vector\'s parts (name, parts: {<part>: {box: {x, y, w, h}, joint: {x, y}, parent?}} in percent of it, read off its sheet): each shape goes to the smallest box holding its middle, and vec()\'s pose turns a part about its joint (a head on its neck, an arm at its shoulder, a forearm at its elbow, hanging from the arm). Its sheet comes back with the parts tinted.\nThen look_at the scene to see it.',
    inputSchema: z.object({
      board: boardArg, action: z.enum(['code', 'fork', 'copy', 'local', 'overlay', 'scene_look', 'apply_look', 'apply_still', 'vector', 'vector_parts', 'measure']), why: z.string().min(1).max(300).describe('What it changes, in a line, as the creator will read it.'),
      type: z.string().max(80).optional(), key: z.string().max(120).optional(),
      edits: z.array(z.object({ find: z.string().min(1), replace: z.string() })).max(40).optional(), code: z.string().max(80_000).optional(),
      about: z.string().max(2000).optional(), size: z.tuple([z.number(), z.number()]).optional(), params: z.record(z.string(), z.any()).optional(), channels: z.record(z.string(), z.any()).optional(),
      node: z.object({ id: z.string().min(1).max(40), at: z.object({ x: z.number(), y: z.number().optional(), z: z.number().optional(), rot: z.number().optional(), sc: z.number().optional() }), params: z.record(z.string(), z.any()).optional(), about: z.string().max(300).optional() }).optional(),
      look: z.object({ palette: z.record(z.string(), z.string()).optional(), tune: z.record(z.string(), z.union([z.number(), z.string()])).optional(), code: z.string().max(20_000).optional() }).nullable().optional(),
      clear: z.boolean().optional(), from: z.string().max(48).optional(), back: z.boolean().optional(), name: z.string().max(80).optional(),
      picture: z.string().max(60).optional().describe('vector, measure: one of this chat\'s pictures (img-…), or "plan <n>" for a plan picture of the storyboard.'),
      area: z.object({ x: z.number().min(0).max(100), y: z.number().min(0).max(100), w: z.number().min(.5).max(100), h: z.number().min(.5).max(100) }).optional(),
      detail: z.enum(['fine', 'medium', 'smooth']).optional(),
      colours: z.number().int().min(4).max(24).optional(), mask: z.literal('all').optional(),
      points: z.object({ on: z.array(z.object({ x: z.number().min(0).max(100), y: z.number().min(0).max(100) })).min(1).max(24), off: z.array(z.object({ x: z.number().min(0).max(100), y: z.number().min(0).max(100) })).max(24).optional() }).optional(),
      parts: z.record(z.string(), z.object({ box: z.object({ x: z.number(), y: z.number(), w: z.number(), h: z.number() }), joint: z.object({ x: z.number(), y: z.number() }), parent: z.string().max(30).optional() })).optional(),
      own: z.array(z.string().min(1).max(80)).max(20).optional().describe('apply_look: the look\'s helpers to copy into the board\'s turn, to change there with edits.'),
    }),
  }, async (given) => {
    let a = given;
    const b = a.board;
    try {
      const motion = await readMotion(b);
      if (!motion) return fail(`${boardRef(b)} is not made as a motion graph.`);
      // a review loop on one version changes that take alone: its own copy of a board type, copied into it first
      const version = await takeOfLoop();
      let fork = false;
      if (version) {
        if (a.action === 'apply_look' || a.action === 'apply_still' || a.action === 'copy') return fail(takeOnly(version, a.action === 'apply_look' ? 'the board\'s turn of the look' : a.action === 'apply_still' ? 'a still\'s parts made the video\'s' : 'another take'));
        if (['code', 'fork', 'local', 'overlay', 'scene_look'].includes(a.action)) {
          if (a.key && a.key !== version) return fail(takeOnly(version, `a change to ${a.key}`));
          a = { ...a, key: version };
          fork = a.action === 'code' && !!a.type && !motion.sequences[version]?.components?.[a.type] && !!motion.components[a.type]?.code;
        }
      }
      // the files this change may write, as they are now, to put back on undo
      const files = [motionPath(b)];
      const own = a.key ? motion.sequences[a.key]?.components?.[a.type ?? ''] : undefined;
      if (a.action === 'code' && a.type) files.push(codePath(b, own?.code?.file ?? motion.components[a.type]?.code?.file ?? codeFile(a.type)));
      if ((a.action === 'fork' || a.action === 'local' || fork) && a.type && a.key) files.push(codePath(b, codeFile(a.type, a.key)));
      if (a.action === 'overlay' && a.key) files.push(codePath(b, motion.sequences[a.key]?.overlay?.file ?? overlayFile(a.key)));
      if ((a.action === 'vector' || a.action === 'vector_parts') && a.name) files.push(codePath(b, motion.vectors?.[a.name]?.file ?? `vectors/${a.name}.json`));
      if (a.action === 'measure' && a.name) files.push(codePath(b, `measures/${a.name}/measure.json`));
      // a picture of this chat to trace, as base64; "plan <n>" is the storyboard's own
      let picture: Record<string, unknown> | undefined;
      if (a.action === 'vector' || a.action === 'measure') {
        const plan = /^plan\s*(\d+)$/i.exec(a.picture ?? '');
        if (plan) picture = { plan: Number(plan[1]) };
        else if (a.picture && CHAT) {
          const dir = imagesDir(SCOPE, CHAT), file = (await readdir(dir).catch(() => [] as string[])).find(f => f.startsWith(`${a.picture}.`));
          if (!file) return fail(`This chat has no picture ${a.picture}.`);
          picture = { b64: (await readFile(path.join(dir, file))).toString('base64'), mime: file.endsWith('.png') ? 'image/png' : 'image/jpeg' };
        } else return fail(`${a.action}: picture (img-… of this chat, or "plan 1") and area {x, y, w, h} in percent of it.`);
      }
      if (a.action === 'apply_still' && a.from) { for (const t of motion.stills?.[a.from]?.parts ?? []) if (motion.components[t]?.code) files.push(codePath(b, motion.components[t].code!.file)); for (const o of motion.stills?.[a.from]?.oneoffs ?? []) if (!motion.components[o.type]) files.push(codePath(b, codeFile(o.type))); }
      const read = (f: string) => readMotionFile(f);
      const was = await Promise.all(files.map(read));
      if (fork) await api('POST', `${boardPath(b)}/motion/fork`, { key: a.key, type: a.type });
      const body: Record<string, unknown> = a.action === 'code' ? { type: a.type, key: a.key, ...(a.code !== undefined ? { code: a.code } : { edits: a.edits }) }
        : a.action === 'fork' ? { key: a.key, type: a.type }
        : a.action === 'copy' ? { from: a.key, take: a.name }
        : a.action === 'local' ? { key: a.key, type: a.type, about: a.about, code: a.code, size: a.size, params: a.params, channels: a.channels, node: a.node }
        : a.action === 'overlay' ? { key: a.key, ...(a.clear ? { clear: true } : a.code !== undefined ? { code: a.code } : { edits: a.edits }) }
        : a.action === 'scene_look' ? { key: a.key, look: a.look ?? null }
        : a.action === 'apply_still' ? { asset: a.from }
        : a.action === 'vector' ? { name: a.name, picture, ...(a.area && { area: [a.area.x / 100, a.area.y / 100, Math.min(1, (a.area.x + a.area.w) / 100), Math.min(1, (a.area.y + a.area.h) / 100)] }), ...(a.detail && { detail: a.detail }) }
        : a.action === 'measure' ? { name: a.name, ...(a.type && { type: a.type }), picture, ...(a.area && { area: [a.area.x / 100, a.area.y / 100, Math.min(1, (a.area.x + a.area.w) / 100), Math.min(1, (a.area.y + a.area.h) / 100)] }), ...(a.detail && { detail: a.detail }), ...(a.colours && { colours: a.colours }), ...(a.mask && { mask: a.mask }), ...(a.points && { points: { on: a.points.on.map(q => [q.x / 100, q.y / 100]), off: (a.points.off ?? []).map(q => [q.x / 100, q.y / 100]) } }) }
        : a.action === 'vector_parts' ? { name: a.name, parts: Object.fromEntries(Object.entries(a.parts ?? {}).map(([n, p]) => [n, { box: [p.box.x / 100, p.box.y / 100, (p.box.x + p.box.w) / 100, (p.box.y + p.box.h) / 100], joint: [p.joint.x / 100, p.joint.y / 100], ...(p.parent && { parent: p.parent }) }])) }
        : { ...(a.from && { from: a.from }), ...(a.look && { look: a.look }), ...(a.clear && { clear: true }), ...(a.back && { back: true }), ...(a.name && { name: a.name }), ...(a.own?.length && { own: a.own }), ...(a.edits?.length && { edits: a.edits }) };
      const route = { code: 'code', fork: 'fork', copy: 'copy', local: 'local', overlay: 'overlay', scene_look: 'scene-look', apply_look: 'look/apply', apply_still: 'still/apply-parts', vector: 'vector', vector_parts: 'vector/parts', measure: 'measure' }[a.action];
      // the files it wrote as they were and as it left them, kept to put back on undo
      const record = async (why: string) => {
        const after = await Promise.all(files.map(read));
        // the texts kept in the chat's folder, the change naming them: a motion graph is megabytes, and the chat file is read every second
        const keep = (t: string | null) => (CHAT ? keepText(SCOPE, CHAT, t) : t);
        const touched = await Promise.all(files.flatMap((f, i) => was[i] === after[i] ? [] : [(async () => ({ path: path.relative(DATA_ROOT, f), was: await keep(was[i]), after: await keep(after[i]) }))()]));
        if (touched.length) await change(b, why, { kind: 'motion-files', files: touched });
      };
      // a fork made for a code edit that is not kept stays, to take back on its own
      const r = await api<Record<string, unknown>>('POST', `${boardPath(b)}/motion/${route}`, body).catch(async (e: Error) => { if (fork) await record(`${a.type} copied into ${a.key}, for a change that was not kept`); throw e; });
      // the files a copy made (none before it): taken away with it on undo
      if (a.action === 'copy') for (const f of (r.files as string[] | undefined) ?? []) { files.push(codePath(b, f)); was.push(null); }
      await record(a.why);
      const { specimen, compare, specimens, sheet: vsheet, measuredImage, map, ...said } = r as { specimen?: string; compare?: string; specimens?: { type: string; sheet: string }[]; sheet?: string; measuredImage?: string; map?: string };
      const pictures = [specimen, compare, measuredImage, map, vsheet, ...(specimens ?? []).map(x => x.sheet)].filter((x): x is string => typeof x === 'string' && x.startsWith('data:'));
      const shown = [...(compare ? ['its sheet, then the part beside the area of the creator\'s picture its ref line names and laid over it'] : []), ...(measuredImage ? ['the part held up to its measure: the area, the part at rest, where they differ'] : []), ...(map ? ['the measure\'s map: the area, then its regions numbered, under the part\'s units'] : []), ...(specimens?.length ? [`the sheets of ${specimens.map(x => x.type).join(' and ')}, drawn with the changed helpers`] : [])];
      const out = text(`Done: ${a.why}.${fork ? ` (${a.type} was copied into ${a.key} first: the board's stays as it is.)` : ''} ${JSON.stringify(said)}.${shown.length ? ` Below: ${shown.join('; ')}.` : ''} Look at the scene with look_at to see it${a.action === 'code' && !a.key ? ' (a board type: every scene that places it)' : ''}.`);
      return done(out, ...pictures.map(x => ({ type: 'image' as const, data: x.replace(/^data:image\/\w+;base64,/, ''), mimeType: x.slice(5, x.indexOf(';')) })));
    } catch (e) { return fail((e as Error).message); }
  });

  server.registerTool('edit_scene', {
    title: 'Change a scene\'s plan',
    description: `Change one scene of a storyboard's plan, saved at once as a revision of the plan (the creator can take it back). On a storyboard planned as a graph (its scenes have a draft), edit holds title, script (the whole narration with its tags, as one text: [pause 2], [in a b], [out a], [a.channel], [a.channel=2], [sfx …]), nodes (the whole list of the things on screen, each {id, type, about, params?}), dim ("3d" or "2d") and duration; nothing else. Otherwise edit holds only the fields to change, each whole: title, narration, beats, type, sfx, motion, composition, keep, purpose, assumes, establishes, link, duration (seconds). narration is the whole list of parts in order, each {"id","say"} or a pause {"id","pause","seconds"?,"reason"?}: keep the id of every part you keep or reword, leave id out of a new one. beats, type and sfx are [seconds into the scene, text] lists. Read the scene first.`,
    inputSchema: z.object({ board: boardArg, scene: sceneArg, edit: z.record(z.string(), z.unknown()), why: z.string().min(1).max(400) }),
  }, async ({ board: b, scene, edit, why }) => {
    try {
      const version = await takeOfLoop();
      if (version) return fail(takeOnly(version, 'the scene\'s plan, which every take of it plays from,'));
      const doc = await api<StoryboardDoc>('GET', boardPath(b)), s = doc.scenes.find(x => x.id === scene);
      if (!s) return fail(`"${doc.title}" has no scene "${scene}".`);
      const before = Object.fromEntries(Object.keys(edit).map(k => [k, fieldOf(s, k)]));
      const r = await api<{ doc: StoryboardDoc; warnings: string[] }>('POST', `${boardPath(b)}/edit`, { revision: doc.review?.revision ?? 0, scene, edit, note: `From the chat: ${why}` });
      const now = r.doc.scenes.find(x => x.id === scene);
      await change(b, `${boardRef(b, scene)}: ${Object.keys(edit).join(', ')} (${why})`, { kind: 'scene', scene, edit: before, was: s, ...(now && { after: now }) });
      return done(text(`Saved as revision ${r.doc.review?.revision}.${r.warnings.length ? ` Warnings: ${r.warnings.join(' ')}` : ''}${now ? ` The scene runs ${Math.round(durationOf(now) * 10) / 10} s now.` : ''}`));
    } catch (e) { return fail((e as Error).message); }
  });

  server.registerTool('edit_chapter', {
    title: 'Set a chapter\'s theme',
    description: `Give a chapter of a storyboard a theme of its own inside the video's look, or take it away (theme: null), saved at once (the creator can take it back). Its scenes keep the look's line, type and ground and add what the theme names: brief says what they show their own way (who or what is drawn how, what is coloured), colours (at most ${MAX_THEME_COLOURS}) are {hex: "#rrggbb", means: what it colours}. Every run that draws, fixes or connects a scene of the chapter from then on is given it, and it wins over the look's palette there; scenes drawn already change only when they are drawn or fixed again. Replaces the chapter's theme whole.`,
    inputSchema: z.object({
      board: boardArg, chapter: z.string().min(1).max(80).describe('A chapter id of that storyboard.'),
      theme: z.object({ brief: z.string().min(1).max(MAX_THEME_CHARS), colours: z.array(z.object({ hex: z.string().regex(/^#[0-9a-fA-F]{6}$/), means: z.string().min(1).max(120) })).max(MAX_THEME_COLOURS) }).nullable(),
      why: z.string().min(1).max(400),
    }),
  }, async ({ board: b, chapter, theme, why }) => {
    try {
      const doc = await api<StoryboardDoc>('GET', boardPath(b)), ch = doc.chapters.find(c => c.id === chapter);
      if (!ch) return fail(`"${doc.title}" has no chapter "${chapter}". Its chapters: ${doc.chapters.map(c => `${c.id} (${c.title})`).join(', ')}.`);
      const was = doc.themes?.[chapter] ?? null;
      await api<StoryboardDoc>('PATCH', boardPath(b), { themes: { [chapter]: theme } });
      await change(b, `Chapter "${ch.title}": ${theme ? 'theme set' : 'theme removed'} (${why})`, { kind: 'theme', chapter, was });
      const scenes = doc.scenes.filter(s => s.chapter === chapter), look = doc.looks2d?.find(l => l.id === doc.look2d), drawn = scenes.filter(s => look?.scenes[s.id]);
      return done(text(`${theme ? 'Theme set on' : 'Theme taken off'} chapter "${ch.title}" (${scenes.length} scenes).${drawn.length ? ` ${drawn.length} of them are drawn already (${drawn.map(s => s.id).join(', ')}) and keep their drawing until they are drawn or fixed again: a comment on each saying what the theme changes there, then one fix run for them all.` : ''}`));
    } catch (e) { return fail((e as Error).message); }
  });

  server.registerTool('comment', {
    title: 'Leave a comment on a scene',
    description: 'Leave a comment on a scene, as the creator would. On its drawing (the default): a note on the video\'s timeline at a moment of the scene (from and to, seconds into it; the whole scene left out), which a fix run addresses by revising the scene\'s drawing as it is, keeping what earlier comments changed; it answers with the note\'s id and the fix run to ask for. cut: true puts it on the cut into the scene instead (half a second either side): the fix run then rewrites how the scene opens from the one before, and redraws neither. On its plan (on: "plan"): a comment for the plan\'s review, anchored by section (scene, role, narration, visuals, onScreen, keep) and quote; no drawing run reads it. image (or images, a list of up to 12): a picture the fix run looks at with the comment (a reference of how it should look): an asset id of the storyboard, or a picture the creator pasted in this chat (img-…). edit: the id of a comment on the drawing to change instead of leaving a new one: text (and image, if given) replace its own, and a comment done already opens again, for a new fix run.',
    inputSchema: z.object({
      board: boardArg, scene: sceneArg, text: z.string().min(1).max(MAX_NOTE_CHARS), on: z.enum(['drawing', 'plan']).optional(),
      from: z.number().min(0).optional(), to: z.number().min(0).optional(), cut: z.boolean().optional(),
      section: z.enum(['scene', 'role', 'narration', 'visuals', 'onScreen', 'keep']).optional(), quote: z.string().max(400).optional(),
      image: z.string().max(120).optional(), images: z.array(z.string().max(120)).max(12).optional(), edit: z.string().max(40).optional(),
    }),
  }, async ({ board: b, scene, text: words, on = 'drawing', from, to, cut, section, quote, image, images, edit }) => {
    try {
      if (on === 'plan' && (image || images?.length || edit)) return fail('image, images and edit are for a comment on the drawing.');
      if (on === 'plan') {
        const before = await api<StoryboardDoc>('GET', boardPath(b)), known = new Set((before.review?.findings ?? []).map(f => f.id));
        const after = await api<StoryboardDoc>('POST', `${boardPath(b)}/findings`, { add: { kind: 'note', text: words, scenes: [scene], ...(section && { anchor: { section, ...(quote && { quote }) } }) } });
        const added = after.review?.findings.find(f => !known.has(f.id));
        if (added) await change(b, `Plan comment on ${boardRef(b, scene)}: ${words.slice(0, 80)}`, { kind: 'finding', remove: added.id });
        return done(text(`Plan comment ${added?.id ?? ''} left on ${boardRef(b, scene)}. It is for the plan's review: no drawing run reads it.`));
      }
      const doc = await api<StoryboardDoc>('GET', boardPath(b)), s = doc.scenes.find(x => x.id === scene);
      if (!s) return fail(`No scene "${scene}" in ${boardRef(b)}.`);
      // its pictures: image and images together, each found (or fetched) as the creator's would be
      const asked = [...(image ? [image] : []), ...(images ?? [])], pics: string[] = [];
      for (const one of asked) pics.push(await notePicture(doc, one));
      const picture = pics.length ? pics.join(', ') : undefined;
      if (edit) {
        const was = doc.sequence?.notes?.find(n => n.id === edit);
        if (!was) return fail(`No comment "${edit}" on ${boardRef(b)}'s timeline. Read the scene: its comments are listed with their ids.`);
        await api<StoryboardDoc>('PATCH', boardPath(b), { notes: { change: { [edit]: { text: words, ...(pics.length && { images: pics }), ...(was.done && { done: null }) } } } });
        await change(b, `Comment ${was.n} on ${boardRef(b, scene)} changed: ${words.slice(0, 80)}`, { kind: 'note-edit', id: edit, was: { text: was.text, image: was.image ?? null, images: was.images ?? null, done: was.done ?? null } });
        const look = sceneLookOf(doc, scene);
        return done(text(`Comment ${was.n} (id ${edit}) changed${picture ? `, with the picture ${picture}` : ''}${was.done ? '; it was done, and is open again' : ''}.${look?.scenes[scene] ? ` To have the drawing changed for it, change it by hand: edit_drawing {"board": "${b}", "scene": "${scene}", edits, "notes": [${was.n}], change}; the fix run (POST ${boardPath(b)}/look2d {"look": "${look.id}", "notes": ["${edit}"], with this chat's engine}) only when the creator wants a run.` : ''}`));
      }
      // Inside the scene and clear of its cuts: a note across a cut would reconnect the scenes too.
      const d = durationOf(s), a = Math.min(Math.max(from ?? 0, 0.05), d - 0.2), z = Math.max(Math.min(to ?? d, d - 0.05), a + 0.1);
      const r2 = (t: number) => Math.round(t * 100) / 100, id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
      // On the cut into the scene: half a second either side, too little of the scene before to redraw it.
      const prev = doc.scenes[doc.scenes.indexOf(s) - 1];
      if (cut && !prev) return fail(`${boardRef(b, scene)} opens the video: there is no cut into it.`);
      const [start, end] = cut ? [Math.max(prev.start, s.start - 0.5), Math.min(s.end, s.start + 0.5)] : [s.start + a, s.start + z];
      const after = await api<StoryboardDoc>('PATCH', boardPath(b), { notes: { add: [{ id, start: r2(start), end: r2(end), text: words, at: Date.now(), ...(pics.length && { images: pics }) }] } });
      const n = after.sequence?.notes?.find(x => x.id === id)?.n;
      await change(b, `Comment ${n ?? ''} on ${boardRef(b, scene)}: ${words.slice(0, 80)}`, { kind: 'note', remove: id });
      const look = sceneLookOf(after, scene), drawn = !!look?.scenes[scene];
      return done(text(`Comment ${n ?? ''} (id ${id})${picture ? `, with the picture ${picture},` : ''} left on ${cut ? `the cut into ${boardRef(b, scene)}` : `${boardRef(b, scene)}, ${a.toFixed(1)}–${z.toFixed(1)} s into it`}.${drawn
        ? ` To have the drawing changed for it, change it by hand: edit_drawing {"board": "${b}", "scene": "${scene}", edits, "notes": [${n}], change${cut ? ', "cut": true' : ''}}${cut ? ', rewriting how the scene opens from the one before' : ', keeping what earlier comments changed'}. The fix run (POST ${boardPath(b)}/look2d {"look": "${look!.id}", "notes": ["${id}"], with this chat's engine}) only when the creator wants a run.`
        : ' The scene is not drawn in a look yet.'}`));
    } catch (e) { return fail((e as Error).message); }
  });

  /** A timeline comment by its number or id. */
  const noteOf = (doc: StoryboardDoc, note: number | string) => doc.sequence?.notes?.find(n => (typeof note === 'number' ? n.n === note : n.id === note || n.n === Number(note)));
  const wasOf = (n: EditNote) => ({ text: n.text, image: n.image ?? null, images: n.images ?? null, done: n.done ?? null });
  const noteArg = z.union([z.number().int().min(1), z.string().max(40)]).describe('The comment: its number (Comment 3) or its id.');

  /** A picture a reviewer's comment points at: one the creator gave (img-…, in this chat) or an asset of the storyboard, as a data: URL. */
  const pictureData = async (doc: StoryboardDoc, image: string) => {
    const MIME: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif' };
    let file: string | undefined;
    if (/^img-/.test(image)) {
      const name = (await readdir(imagesDir(SCOPE, CHAT)).catch(() => [] as string[])).find(f => f.startsWith(`${image}.`));
      file = name && path.join(imagesDir(SCOPE, CHAT), name);
    } else {
      const src = doc.assets?.find(a => a.id === image)?.file?.src;
      file = src && path.join(DATA_ROOT, src);
    }
    if (!file || !fileThere(file)) throw new Error(`No picture "${image}": a picture the creator gave this chat (img-…) or an asset of ${boardRef(doc.id)}.`);
    return `data:${MIME[path.extname(file).slice(1).toLowerCase()] ?? 'image/png'};base64,${(await readFile(file)).toString('base64')}`;
  };
  const pctBox = z.object({ x: z.number().min(0).max(100), y: z.number().min(0).max(100), w: z.number().min(0).max(100), h: z.number().min(0).max(100) });
  /** A box in percent kept inside the frame, whole numbers. */
  const inFrame = (a: z.infer<typeof pctBox>) => { const x = Math.round(Math.min(a.x, 99)), y = Math.round(Math.min(a.y, 99)); return { x, y, w: Math.round(Math.max(1, Math.min(a.w, 100 - x))), h: Math.round(Math.max(1, Math.min(a.h, 100 - y))) }; };

  server.registerTool('review_note', {
    title: 'Comment on an area of a frame, or judge a fix',
    description: `For the review loop's reviewer. At most ${REVIEW_PER_SPEC} comments of yours on a scene (${REVIEW_PER_SCENE} from all reviewers) and ${REVIEW_ACROSS} across every scene in one loop: before adding, rank what you found and file only the most important, which is what is wrong (a false fact, code or number; something a viewer misreads; a regression; a stray left in frame), not polish (a picture landing a beat late, type under phone size, a beat that could be added). action "add": a comment on an area of a scene's frame at a moment of it, as the creator leaves one in the player: at (seconds into the scene: a moment you looked at), area {x, y, w, h} in percent of the frame from its top left (put it on the thing you mean: look_at lists where each node shows), kind (the lens it is found by: story, the narration and what it tells; sync, picture against voice; continuity, what carries from frame to frame and scene to scene; language, what a picture means and that one thing is drawn one way; retention, where attention drops; or what is wrong: layout, content, text, artifact, colour, light, material, style, motion, cut, redraw), and text: what is wrong there and what right looks like, in a sentence or two, concrete enough to act on without you. Kind "redraw": what is built or finished unlike the creator's picture, to be drawn again from it rather than adjusted. Left without a scene (and without at and area), it is a comment on everything the loop reviews: what holds across all of its scenes (the look's light, materials, colour, finish), said once. ref {image, area?}: a picture that shows how it should look, given to the fixer with the comment: one the creator gave the loop (img-…) or an asset of the storyboard, and area {x, y, w, h} in percent of that picture to cut out the part that shows it (the answer shows you the cut). It answers with the comment's number. action "accept" (note: its number): the fix of one of your comments is right, or its reason for leaving it is sound; text says what you checked. action "reopen": it is not fixed, or the fix broke something: text says what is still wrong; the comment opens again for the next round. action "creator": still wrong, but only the creator can settle it (a re-voice, or a change against one of their decisions, which the fixer rightly left): text says what they should decide; it stays open for them, no fixer works on it again, and it holds up no other specialist. Only your own comments are judged.`,
    inputSchema: z.object({
      board: boardArg, action: z.enum(['add', 'accept', 'reopen', 'creator']),
      scene: sceneArg.optional(), at: z.number().min(0).max(600).optional(), area: pctBox.optional(),
      kind: z.enum(['story', 'sync', 'continuity', 'language', 'retention', 'layout', 'content', 'light', 'material', 'colour', 'style', 'artifact', 'text', 'motion', 'cut', 'redraw']).optional(),
      ref: z.object({ image: z.string().min(1).max(120), area: pctBox.optional() }).optional(),
      note: noteArg.optional(), text: z.string().min(1).max(1500),
    }),
  }, async ({ board: b, action, scene, at, area, kind, ref, note, text: words }) => {
    try {
      const doc = await api<StoryboardDoc>('GET', boardPath(b));
      if (action !== 'add') {
        if (note === undefined) return fail('Say which comment: note, its number.');
        const n = noteOf(doc, note);
        if (!n) return fail(`No comment ${note} on ${boardRef(b)}'s timeline.`);
        if (n.by !== NOTE_REVIEWER) return fail(`Comment ${n.n} is the creator's: only your own comments are judged.`);
        const whose = specialistOf(n.text);
        if (SPECIALIST && whose && whose !== SPECIALIST) return fail(`Comment ${n.n} is the ${SPECIALIST_LABEL[whose]}'s: only your own comments are judged.`);
        const now = Date.now(), reply = { by: NOTE_REVIEWER, at: now, text: words, verdict: action === 'accept' ? 'accepted' as const : action === 'creator' ? 'creator' as const : 'reopened' as const };
        // accepted: settled, the fixer's reason kept when it left the comment as it was; reopened: open for the next round;
        // creator: open, for the creator alone
        const settle = action === 'accept' ? (n.done ? {} : { done: { at: now, reply: n.declined ? `Left as it was: ${n.declined.reason}` : 'Accepted by the reviewer.' }, declined: null }) : { done: null, declined: null };
        await api('PATCH', boardPath(b), { notes: { change: { [n.id]: { ...settle, reply } } } });
        await change(b, `Comment ${n.n} ${action === 'accept' ? 'accepted' : action === 'creator' ? 'handed to the creator' : 'opened again'}: ${words.slice(0, 80)}`, { kind: 'note-edit', id: n.id, was: wasOf(n) });
        return done(text(`Comment ${n.n} ${action === 'accept' ? 'accepted: it is settled' : action === 'creator' ? 'handed to the creator: it waits for them, and holds up no one' : 'opened again, for the next round'}.`));
      }
      // where it goes: an area of a scene's frame at a moment, or across everything the loop reviews
      const s = scene ? doc.scenes.find(x => x.id === scene) : undefined;
      if (scene && !s) return fail(`No scene "${scene}" in ${boardRef(b)}.`);
      // a cap on comments per loop (creator, 2026-11-19: a whole-video loop left ~300 comments in two days, most of them
      // polish): per scene REVIEW_PER_SPEC from each specialist and REVIEW_PER_SCENE in all, REVIEW_ACROSS across scenes
      const since = CHAT ? (await readChat(SCOPE, CHAT)).at ?? 0 : 0;
      const ours = (doc.sequence?.notes ?? []).filter(n => n.by === NOTE_REVIEWER && n.at >= since && !/^\[Staging\] \[layout\] Made by this round's fixes/.test(n.text));
      const inScene = s ? ours.filter(n => n.start >= s.start && n.start < s.end && !/\[Across every scene/.test(n.text)) : ours.filter(n => /\[Across every scene/.test(n.text));
      const fromMe = inScene.filter(n => !SPECIALIST || specialistOf(n.text) === SPECIALIST);
      const full = s ? (fromMe.length >= REVIEW_PER_SPEC ? `you have left ${fromMe.length} on it already (at most ${REVIEW_PER_SPEC} each)` : inScene.length >= REVIEW_PER_SCENE ? `the reviewers have left ${inScene.length} on it already (at most ${REVIEW_PER_SCENE} a scene)` : '')
        : fromMe.length >= REVIEW_ACROSS ? `you have left ${fromMe.length} across every scene already (at most ${REVIEW_ACROSS})` : '';
      if (full) return fail(`No more comments ${s ? `on ${boardRef(b, s.id)}` : 'across the scenes'}: ${full} (${fromMe.map(n => `comment ${n.n}`).join(', ') || 'others\''}). Drop it; if it matters more than one already left, say so for the creator in your answer.`);
      let start: number, end: number, place: string, covers: string[] = [], box: ReturnType<typeof inFrame> | undefined;
      if (s) {
        if (at === undefined || !area) return fail('A comment on the frame needs at (seconds into the scene) and area {x, y, w, h} in percent of the frame. Left without a scene, it is on everything the loop reviews.');
        const d = durationOf(s), t = Math.round(Math.min(Math.max(at, 0), d - 0.05) * 100) / 100;
        box = inFrame(area);
        const { x, y, w, h } = box;
        // what the area covers, as the player names it: the nodes of a motion graph's frame at that moment
        const motion = await readMotion(b).catch(() => null), take = await loopTakeOf(motion, s.id) ?? motion?.play?.[s.id], seq = take ? motion?.sequences[take] : undefined;
        if (take && seq) {
          try {
            const off = (seq.span?.length ?? 0) > 1 ? spanOf(doc, seq).find(v => v.scene.id === s.id)?.at ?? 0 : 0;
            const got = await api<{ frames: { nodes?: { id: string; type: string; rect: number[] }[] }[] }>('POST', `${boardPath(b)}/motion/${encodeURIComponent(take)}/frames`, { times: [Math.round((t + off) * 100) / 100], width: 480, rects: true });
            covers = (got.frames[0]?.nodes ?? []).filter(n => { const [nx, ny, nw, nh] = [n.rect[0] / 16, n.rect[1] / 9, n.rect[2] / 16, n.rect[3] / 9]; return nx < x + w && x < nx + nw && ny < y + h && y < ny + nh; })
              .map(n => `${n.type} "${n.id}"`).slice(0, 12);
          } catch { /* named by its words alone */ }
        }
        [start, end, place] = [s.start + t, Math.min(s.end, s.start + t + 1), `${boardRef(b, s.id)} at ${t} s, the area x ${x}–${x + w}%, y ${y}–${y + h}%`];
      } else {
        const loop = CHAT ? (await readChat(SCOPE, CHAT)).loop : undefined, mine = doc.scenes.filter(x => loop?.scenes.includes(x.id));
        if (!mine.length) return fail('Say which scene the comment is on (scene, at and area): only a review loop comments on all of its scenes at once.');
        [start, end, place] = [mine[0].start, mine.at(-1)!.end, `all ${mine.length} scenes the loop reviews`];
      }
      // the picture that shows how it should look: the part of it the reviewer cut out, kept in this chat (for the fixer
      // to look at by its id) and with the comment (for the creator)
      let shown: string | undefined, picked: string | undefined, picture: string | undefined;
      if (ref) {
        if (!CHAT) return fail('A picture goes with a comment only in a chat.');
        const whole = await pictureData(doc, ref.image), cut = ref.area && inFrame(ref.area);
        shown = cut ? await cropPicture(whole, [cut.x, cut.y, cut.w, cut.h], 1200) : (await shrinkPictures([whole], 1600))[0] ?? undefined;
        if (!shown) return fail(`The picture ${ref.image} did not load.`);
        picked = `img-${newId()}`;
        await mkdir(imagesDir(SCOPE, CHAT), { recursive: true });
        await writeFile(path.join(imagesDir(SCOPE, CHAT), `${picked}.jpg`), Buffer.from(shown, 'base64'));
        await mkdir(path.join(DATA_ROOT, 'scenes', 'refs'), { recursive: true });
        picture = `refs/review-${picked}.jpg`;
        await copyFile(path.join(imagesDir(SCOPE, CHAT), `${picked}.jpg`), path.join(DATA_ROOT, 'scenes', picture));
        place += `, with ${picked} (${cut ? `x ${cut.x}–${cut.x + cut.w}%, y ${cut.y}–${cut.y + cut.h}% of ${ref.image}` : ref.image}) as how it should look`;
      }
      // (the area last: the player reads it off the end)
      const version = await takeOfLoop();
      // (the reviewer's own tag at the start of its words is said once: "[Teacher] [story] [Teacher] …" read twice)
      const body = words.trim().replace(/^(\[(?:Teacher|Art director|Staging|Motion)\]\s*)+(\[[a-z]+\]\s*)?/, '');
      const lines = [`${SPECIALIST ? `${specialistTag(SPECIALIST)} ` : ''}${kind ? `[${kind}] ` : ''}${body}`,
        ...(picked ? [`[Reference: ${picked}, ${ref!.area ? 'cut from' : 'the whole of'} ${ref!.image}]`] : []),
        ...(version ? [`[Take: ${version}]`] : []),
        box ? `[Area: x ${box.x}–${box.x + box.w}%, y ${box.y}–${box.y + box.h}% of the frame${covers.length ? `; covers ${covers.join(', ')}` : ''}]` : '[Across every scene the loop reviews]'];
      const r2 = (v: number) => Math.round(v * 100) / 100, id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
      const after = await api<StoryboardDoc>('PATCH', boardPath(b), { notes: { add: [{ id, start: r2(start), end: r2(end), text: lines.join('\n').slice(0, MAX_NOTE_CHARS), at: Date.now(), by: NOTE_REVIEWER, ...(picture && { images: [picture] }) }] } });
      const n = after.sequence?.notes?.find(v => v.id === id)?.n;
      await change(b, `Reviewer's comment ${n ?? ''} on ${s ? boardRef(b, s.id) : 'the loop\'s scenes'}: ${words.slice(0, 80)}`, { kind: 'note', remove: id });
      const said = text(`Comment ${n ?? ''} (id ${id}) left on ${place}${covers.length ? ` (it covers ${covers.join(', ')})` : ''}.${shown ? ' The picture given with it, below:' : ''}`);
      return shown ? done(said, { type: 'image' as const, data: shown, mimeType: 'image/jpeg' }) : done(said);
    } catch (e) { return fail((e as Error).message); }
  });

  server.registerTool('answer_note', {
    title: 'Answer a comment on the timeline',
    description: 'Say how a comment stands once you have worked on it: a note on the timeline (by its number), or a review comment (a lesson\'s, by its id, as @board:<id>/note:<id>). done: what you changed for it, in a line or two (it is marked done, resolved; the creator\'s comment with a picture is first held up to its picture by a check that can see, and stays open, with what is missing, until the frame has what defines the thing in the picture; a comment that says it repeats an earlier one means that fix missed: build it again from the picture); or declined: why you left it as it is (it stays open, with your reason as a reply). Answer each comment you carried out, after looking at it as it is now. It is applied at once; the creator can take it back.',
    inputSchema: z.object({ board: boardArg, note: noteArg, done: z.string().min(1).max(1500).optional(), declined: z.string().min(1).max(1500).optional() }),
  }, async ({ board: b, note, done: did, declined }) => {
    try {
      if (!did === !declined) return fail('Give one of done (what you changed) or declined (why not).');
      const doc = await api<StoryboardDoc>('GET', boardPath(b)), n = noteOf(doc, note);
      // a review comment (a lesson's visual review, or the creator's on the plan), by its id
      const f = !n ? doc.review?.findings.find(x => x.id === String(note)) : undefined;
      if (f) {
        const reason = (did ?? declined!).trim();
        if (did) {
          if (f.resolved) return done(text(`That comment was resolved already${f.resolved.why ? `: ${f.resolved.why}` : ''}.`));
          await api('POST', `${boardPath(b)}/findings`, { resolve: { id: f.id, why: reason } });
          await change(b, `Comment ${f.id} resolved: ${reason.slice(0, 80)}`, { kind: 'finding-edit', id: f.id, reopen: true });
          return done(text(`Comment ${f.id} resolved.`));
        }
        const after = await api<StoryboardDoc>('POST', `${boardPath(b)}/findings`, { reply: { id: f.id, text: reason } });
        const reply = after.review?.findings.find(x => x.id === f.id)?.replies?.at(-1)?.id;
        await change(b, `Comment ${f.id} declined: ${reason.slice(0, 80)}`, { kind: 'finding-edit', id: f.id, ...(reply && { reply }) });
        return done(text(`Comment ${f.id} left open, with your reason as its reply.`));
      }
      if (!n) return fail(`No comment ${note} on ${boardRef(b)}: ${doc.kind === 'lesson' ? 'a lesson\'s comments are its review\'s, by id (read @board:<id> lists them)' : 'name a timeline comment by its number'}.`);
      const at = Date.now();
      // the creator's comment with a picture closes only when the fix, held up to the picture, has what defines it
      if (did && !n.by && noteImages(n).length) {
        const r = await api<{ closed: boolean; proof?: string; check?: { verdict: string; features: { feature: string; pass: boolean; seen: string }[]; differs: string[] } }>('POST', `${boardPath(b)}/notes/${n.id}/close`, { reply: did }, 'application/json', 600_000);
        const feats = (r.check?.features ?? []).map(f => `${f.pass ? 'has' : 'MISSING'} ${f.feature} (${f.seen})`).join('; ');
        if (!r.closed) return fail(`Comment ${n.n} is not closed: held up to its picture, the frame is not it yet. ${feats}. Build what is missing (a shape is built again from the picture, not tuned from the old one), look_at it beside the picture, then answer again.`);
        await change(b, `Comment ${n.n} done, checked against its picture: ${did.slice(0, 80)}`, { kind: 'note-edit', id: n.id, was: wasOf(n) });
        return done(text(`Comment ${n.n} closed with its proof (${r.check?.verdict}): ${feats}.${r.check?.differs.length ? ` Still differs, told to the creator: ${r.check.differs.join(' ')}` : ''} It waits for the creator to accept it.`));
      }
      await api('PATCH', boardPath(b), { notes: { change: { [n.id]: did ? { done: { at, reply: did.slice(0, 400) }, declined: null } : { done: null, declined: { at, reason: declined! } } } } });
      await change(b, `Comment ${n.n} ${did ? 'done' : 'declined'}: ${(did ?? declined!).slice(0, 80)}`, { kind: 'note-edit', id: n.id, was: wasOf(n) });
      return done(text(`Comment ${n.n} ${did ? 'marked done' : 'left open, with your reason'}.`));
    } catch (e) { return fail((e as Error).message); }
  });

  server.registerTool('copy_assets', {
    title: 'Copy assets between storyboards',
    description: 'Copy assets (logos, photos, sketches) from one storyboard to another, files and credits with them, each meant for the scenes of the other storyboard you name (read both storyboards to match the scenes). An asset the other storyboard has already is left alone.',
    inputSchema: z.object({ from: boardArg, to: boardArg, assets: z.array(z.object({ id: z.string().max(48), scenes: z.array(sceneArg).max(30) })).min(1).max(80) }),
  }, async ({ from, to, assets }) => {
    try {
      const r = await api<{ doc: StoryboardDoc; copied: { from: string; id: string }[]; skipped: string[] }>('POST', `${boardPath(to)}/assets/copy`, { from, assets });
      if (r.copied.length) await change(to, `${r.copied.length} assets copied from ${boardRef(from)}: ${r.copied.map(c => c.id).join(', ')}`, { kind: 'assets', remove: r.copied.map(c => c.id) });
      return done(text(`Copied ${r.copied.length} into ${boardRef(to)}: ${r.copied.map(c => `${c.id} → ${assets.find(a => a.id === c.from)?.scenes.join(', ') || 'no scene'}`).join('; ') || 'none'}.${r.skipped.length ? ` Left alone: ${r.skipped.join('; ')}.` : ''}`));
    } catch (e) { return fail((e as Error).message); }
  });

  server.registerTool('generate_image', {
    title: 'Generate a picture for a prop',
    description: 'Generate pictures on this Mac (Qwen-Image 2.1 Turbo, free, about a minute for the first and some seconds more for each next) for a generic thing a scene shows as a picture: old paper, a file card, a torn scrap, a map, a blueprint, a generic archival photo, a generic object, a surface. Never a real person, a logo, or a real product or place the viewer should recognise (a named car, laptop or building): those are found (api POST …/assets/find, the creator\'s OK). Each seed comes back as a candidate, lifted from its plain ground for paper, map, blueprint and object (torn edges kept, see-through around it), saved as an asset of the storyboard in its Generated folder; the first is kept as its file. Look at them and pick the best yourself (pick: {asset, candidate: "gen-<seed>"}); generate again (asset: its id) with a better prompt when none fits. Ask for blank surfaces: every word the video shows on a sheet (a name, a date, a stamp) is typed on it in code, and marks (circles, underlines, arrows) are drawn in code, so they are exact and can move with the voice. A scene draws the asset with pic(c, id, …) in 2D, or as a print in 3D (DS.asset(id) gives its image).',
    inputSchema: z.object({
      board: boardArg,
      kind: z.enum(['paper', 'map', 'blueprint', 'photo', 'object', 'texture']).optional().describe('What it is; it frames the prompt (paper, map, blueprint, object: whole, from above, on a plain ground, cut out; photo and texture fill the frame).'),
      prompt: z.string().min(3).max(1200).optional().describe('What it shows: "a blank military file card, yellowed, brown water stains, ragged torn edges, one corner folded".'),
      name: z.string().min(1).max(80).optional().describe('A new asset\'s name.'),
      scenes: z.array(sceneArg).max(30).optional().describe('The scenes it is meant for.'),
      asset: z.string().max(48).optional().describe('An asset generated before, to generate again (its kind and prompt kept unless given).'),
      n: z.number().int().min(1).max(6).optional().describe('How many candidates (3).'),
      size: z.tuple([z.number().min(256).max(1536), z.number().min(256).max(1536)]).optional().describe('[width, height] px; the kind\'s own when left out.'),
      cut: z.boolean().optional().describe('Lift it from its ground; the kind\'s own when left out.'),
      seed: z.number().int().min(0).optional(),
      pick: z.object({ asset: z.string().max(48), candidate: z.string().max(40) }).optional().describe('Keep another candidate as the asset\'s file (nothing is generated).'),
    }),
  }, async ({ board: b, kind, prompt, name, scenes, asset, n, size, cut, seed, pick }) => {
    try {
      if (pick) {
        await api('POST', `${boardPath(b)}/assets/pick`, pick);
        return done(text(`Kept ${pick.candidate} as ${pick.asset}'s picture (the one before stays among its earlier files).`));
      }
      let doc = await board(b), id = asset;
      const before = id ? doc.assets?.find(a => a.id === id) : undefined;
      if (id && !before) return fail(`No asset "${id}" on ${boardRef(b)}.`);
      const k = kind ?? before?.gen?.kind, p = prompt ?? before?.gen?.prompt;
      if (!k || !p) return fail('Say what to generate: kind and prompt (or asset, one generated before).');
      if (!id) {
        if (!name) return fail('Name the new asset (name), or give asset to generate one again.');
        const known = new Set((doc.assets ?? []).map(a => a.id));
        doc = await api<StoryboardDoc>('POST', `${boardPath(b)}/assets/change`, { add: { name, kind: k === 'photo' ? 'photo' : 'illustration', format: k === 'photo' || k === 'texture' ? 'jpg' : 'png', description: p.slice(0, 400), query: name, scenes: scenes ?? [] } });
        id = doc.assets?.find(a => !known.has(a.id))?.id;
        if (!id) return fail('The asset could not be added.');
        await change(b, `Generated asset ${id} "${name}" added`, { kind: 'assets', remove: [id] });
      }
      const job = await api<{ id: string }>('POST', `${boardPath(b)}/assets/generate`, { asset: id, kind: k, prompt: p, ...(n && { n }), ...(size && { size }), ...(cut !== undefined && { cut }), ...(seed !== undefined && { seed }) });
      // the job runs in the API process: follow it until it ends
      const until = Date.now() + 30 * 60_000;
      for (;;) {
        await new Promise(r => setTimeout(r, 3000));
        const s = await api<{ job: { id: string } | null; last: { id: string; ok: boolean; error?: string } | null }>('GET', `${boardPath(b)}/assets/status`);
        if (s.job?.id === job.id) { if (Date.now() > until) return fail('Generating is taking over 30 minutes: it goes on; read the asset later.'); continue; }
        if (s.last?.id === job.id && !s.last.ok) return fail(`Generating failed: ${s.last.error ?? 'no picture came back'}`);
        break;
      }
      const a = (await board(b)).assets?.find(x => x.id === id);
      const cands = (a?.candidates ?? []).filter(c => c.source === 'generated');
      if (!a || !cands.length) return fail('Generating ended with no picture.');
      const pictures = await shrinkPictures(cands.map(c => c.url), 512);
      for (const c of cands) await effect({ type: 'part', part: { type: 'image', at: Date.now(), src: c.url, caption: `${a.name}: ${c.id}`, board: b, asset: a.id } });
      const kept = cands.find(c => a.file?.credit?.title === c.title)?.id;
      return done(text(`Generated ${cands.length} for asset ${a.id} of ${boardRef(b)} (${a.gen?.cut ? 'cut out of their ground' : 'whole'}), in this order: ${cands.map(c => `${c.id} (${c.width}×${c.height})`).join(', ')}. ${kept ? `${kept} is its file now.` : ''} Look at them: keep the best with pick {asset: "${a.id}", candidate}, or generate again (asset: "${a.id}") with a better prompt. Words and marks on it go in code.`),
        ...pictures.flatMap(d => d ? [{ type: 'image' as const, data: d, mimeType: 'image/jpeg' }] : []));
    } catch (e) { return fail((e as Error).message); }
  });

  server.registerTool('routes', {
    title: 'The app\'s API',
    description: 'The documentation of the app\'s API routes, from their source, for the api tool: everything the pages can do (storyboards, the plan and its review, 2D looks and drawing scenes, connecting scenes, stills, assets, voice, sound, the Editor (music cues, fades, levels: /api/edit/), video export, the look library, machines…). Without a filter: every route\'s method and path, by file. filter: words or paths, several in one call ("music fade duck"), keeps the routes whose line has any of them (a file name, "vite-edit", keeps all its routes), and adds the definitions of the requests they take. One call with several words, not one call a word.',
    inputSchema: z.object({ filter: z.string().max(120).optional() }),
    annotations: { readOnlyHint: true },
  }, async ({ filter }) => {
    const docs = await routeDocs(), words = (filter ?? '').toLowerCase().split(/[\s|,]+/).filter(Boolean);
    // The map: each route's method and path, so a route is found by its path, never by trying words or letters.
    const index = () => docs.map(d => `## ${d.file}\n${d.lines.flatMap(l => { const r = /^\s*((?:GET|POST|PUT|PATCH|DELETE)(?:\s*[,/]\s*(?:GET|POST|PUT|PATCH|DELETE))*)\s+(\S+)/.exec(l); return r ? [`${r[1]} ${r[2].replace(/,$/, '')}`] : []; }).join('\n')}`).join('\n');
    if (!words.length) return done(text(`${clip(index(), 20_000)}\n\nFor what a route takes and answers, call routes again with words from its path or its file (several at once).`));
    const out = docs.map(d => ({ file: d.file, lines: words.some(w => d.file.toLowerCase().replace(/\.ts$/, '').endsWith(w)) ? d.lines : d.lines.filter(l => words.some(w => l.toLowerCase().includes(w))) })).filter(d => d.lines.length);
    if (!out.length) return done(text(`No route mentions ${words.map(w => `"${w}"`).join(' or ')}. Every route, by file: pick one by its path and ask for its file or path words.\n\n${clip(index(), 20_000)}`));
    const f = words.join(' ');
    // With a filter, the requests those routes take, as the code defines them.
    const shapes = f ? await typeDefs(requestTypes(out.flatMap(d => d.lines)).slice(0, 8)) : [];
    // The names the shapes take their values from, which the code builds from lists rather than spelling out.
    const values = Object.entries(VALUES).filter(([name]) => shapes.some(d => new RegExp(`\\b${name}\\b`).test(d))).map(([name, list]) => `type ${name} =\n${list.map(v => (typeof v === 'string' ? `  | '${v}'` : `  | '${v.id}'  // ${v.note}`)).join('\n')}\n;`);
    if (values.length) shapes.push(values.join('\n'));
    return done(text(clip([out.map(d => `## ${d.file}\n${d.lines.join('\n')}`).join('\n\n'),
      shapes.length ? `## The requests they take\n\`\`\`ts\n${shapes.join('\n\n')}\n\`\`\`` : ''].filter(Boolean).join('\n\n'), 40_000)));
  });

  server.registerTool('edit_drawing', {
    title: 'Draw a scene, or change its drawing, by hand',
    description: 'Draw a scene in a 2D look, or change its drawing, with code you write: no run, nothing spent, done at once, and the creator can take it back (the drawing it replaces is kept). edits: [{find, replace}], each find copied exactly from the code as drawn (read it with code: true and find or lines) and found there once; an edit whose find is missing is left out and said why while the others are made, so send only that one again. scenes instead of scene makes the same edits in each of those scenes (code they each have a copy of). Or code: the whole draw(c, s, d), for a scene the look has not drawn yet (read canvas_guide with scene first) or when most of it changes. Copies of shared code show folded to one line: leave that line as it is (edit_shared changes the shared code). It must run on the look\'s style, and the answer gives the warnings a run would be sent back on: answer them too. cut: true when it now opens on the last frame of the scene before; whole code is otherwise not connected. notes: the comments it carries out (numbers), marked done with change (what it did, in a line).',
    inputSchema: z.object({
      board: boardArg, scene: sceneArg.optional(), scenes: z.array(sceneArg).min(2).max(20).optional(), look: z.string().max(80).optional().describe('The look\'s id. Left out: the look the scene plays in.'),
      edits: z.array(z.object({ find: z.string().min(1), replace: z.string() })).min(1).optional(), code: z.string().min(1).optional(),
      cut: z.boolean().optional(), notes: z.array(z.union([z.number().int().min(1), z.string()])).optional(), change: z.string().max(4000).optional().describe('What it did, in a line: kept to 400 characters.'),
    }),
  }, async ({ board: b, scenes, ...req }) => {
    if (!req.edits === !req.code) return fail('Send edits ([{find, replace}], each find copied exactly) or the whole code, one of them.');
    if (!req.scene === !scenes) return fail('Name the scene, or scenes for the same edits in several.');
    if (!scenes) return drawByHand(b, req);
    if (req.code || req.cut !== undefined) return fail('scenes takes edits alone: the same edits made in each scene.');
    const each = [];
    for (const scene of scenes) each.push({ scene, r: await drawByHand(b, { ...req, scene }) });
    const said = each.map(({ scene, r }) => `${scene}: ${r.content.map(c => (c.type === 'text' ? c.text : '')).join(' ')}`).join('\n');
    return each.every(({ r }) => 'isError' in r && r.isError) ? fail(said) : done(text(said));
  });

  server.registerTool('edit_shared', {
    title: 'Make or change code several scenes share',
    description: 'Code several scenes of a 2D look draw with (a world, a map, a thing that comes back in many scenes) is kept once in the look as shared code, and each scene on it carries a copy that its code shows folded to one line. Change it here once and every scene on it changes, at once; the creator can take it back (each drawing before is kept). edits: [{find, replace}], copied from it as read {ref: "@board:<id>", shared: id, find}; or code: its whole code, to make it (with about: what it draws, in a line). join: scenes put on it, each\'s own copy of the code replaced by it: from and to are the first and the last lines of that copy, as in its code, to found once after from (left out, the shared code goes first in the scene). Only top-level definitions belong in it (constants, helpers, a world\'s layout and how it is drawn), never a scene\'s draw(c, s, d) or its beats: a scene that needs it otherwise passes options to it. It must run on the look\'s style and run every scene on it.',
    inputSchema: z.object({
      board: boardArg, id: z.string().regex(/^[a-z0-9][a-z0-9-]{0,39}$/).describe('A short name: "city".'), look: z.string().max(80).optional().describe('The look\'s id. Left out: the video\'s look.'),
      about: z.string().max(200).optional(), edits: z.array(z.object({ find: z.string().min(1), replace: z.string() })).min(1).optional(), code: z.string().min(1).optional(),
      join: z.array(z.object({ scene: sceneArg, from: z.string().min(1).optional(), to: z.string().min(1).optional() })).max(30).optional(),
      change: z.string().min(1).max(4000).describe('What the change does, in a line: kept to 400 characters.'),
    }),
  }, async ({ board: b, ...req }) => {
    if (req.edits && req.code) return fail('Send edits or the whole code, not both.');
    if (!req.edits && !req.code && !req.join?.length) return fail('Send edits, the whole code, or join.');
    return shareByHand(b, req);
  });

  server.registerTool('api', {
    title: 'Call the app\'s API',
    description: 'Call any route of the app (read routes first). GET runs at once and returns what the app answers, and so does stopping a run (a POST to a route ending in /cancel, /stop or /pause). Any other POST, PUT, PATCH or DELETE is put to the creator to approve in the chat, with your title (what it will do, in their words) and why, and runs when they approve it; in a chat set to run by itself it runs at once, and only deleting waits. Use it for anything the other tools do not do: starting runs (drawing or connecting scenes, voice, finding assets, regenerating the plan, export), using a look, deleting. The Editor\'s cut (music cues, fades, crossfades, levels, ducking): read it with GET /api/edit/layer/<board>, change it with POST /api/edit/ops/<board> {ops: EditOp[]} ("musicSet" changes some fields of a cue and keeps the rest). Never change, remove or hide anything to read something: an answer cut short is read by asking the route for less.',
    inputSchema: z.object({
      method: z.enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']), path: z.string().regex(/^\/api\/[\w\-./%?=&:@,]+$/).max(400), body: z.unknown().optional(),
      title: z.string().max(120).optional(), why: z.string().max(600).optional(),
      fromScratch: z.boolean().optional().describe('Only when the creator asked for scenes drawn already in a look to be redrawn from scratch: their comment fixes are lost.'),
      fromPlan: z.boolean().optional().describe('Only when the creator wants a scene you made a sketch asset for drawn anew from its plan rather than as the sketch (look2d/from-sketch).'),
    }),
  }, async ({ method, path: p, body: given, title, why, fromScratch, fromPlan }) => {
    const body = flatEngine(given);
    const refused = agentRun(method, p, body);
    if (refused) return fail(refused);
    if (method === 'GET') {
      try {
        const r = await api('GET', p), out = typeof r === 'string' ? r : JSON.stringify(r);
        // a storyboard itself reads shorter by reference; any other long answer, by the part of it the route can give
        return done(text(clip(out, 14_000) + (out.length <= 14_000 ? '' : /^\/api\/storyboards\/[^/?]+\/?$/.test(p) ? '\nRead a storyboard with read(@board:<id>) instead: it is shorter.' : '\nThe rest was not read: ask the route for the part you need (routes lists what it takes), never the same path again, and never change or take anything out to make it fit.')));
      } catch (e) { return fail((e as Error).message); }
    }
    const bare = p.split('?')[0];
    if (bare.startsWith('/api/chat/')) return fail('The chat\'s own settings are the creator\'s to change, in the chat.');
    // The Editor page's assistant is a model run of its own: the chat reads the cut and writes the edits itself.
    if (/^\/api\/edit\/propose\//.test(bare)) return fail(`That starts the Editor page's own assistant, a model run, and saves nothing. Read the cut with api GET /api/edit/layer/${bare.split('/').pop()} (music cues whole, levels, ducking, each music file's length), then make the change yourself with POST /api/edit/ops/${bare.split('/').pop()} {ops: [...]} (routes "vite-edit" gives EditOp).`);
    if (!routePatterns(await routeDocs()).some(r => r.test(bare))) return fail(`No route of the app is ${method} ${bare}. Read routes (with a filter) and use one of them exactly.`);
    // Stopping a run spends nothing and loses only what it had not drawn yet; saving the stills as a version, and
    // adding pictures to a draft look's references, only add: they happen at once.
    if (method === 'POST' && (/\/(cancel|stop|pause)$/.test(bare) || /\/stills\/versions\/save$/.test(bare) || /^\/api\/library\/looks\/[^/]+\/refs$/.test(bare))) {
      try { const r = await api('POST', p, body ?? {}); return done(text(`Done at once (stopping needs no OK): ${clip(typeof r === 'string' ? r : JSON.stringify(r), 2000)}`)); }
      catch (e) { return fail((e as Error).message); }
    }
    // A review loop on one version changes that take alone: its graph, its own parts and look; stills and pictures traced add only.
    const version = await takeOfLoop(), past = version && pastTake(version, method, bare, body);
    if (past) return fail(takeOnly(version!, past));
    // A sketch made a scene's drawing spends nothing, and the drawing before it is kept: it happens at once, to take back.
    const fromSketch = method === 'POST' && /^\/api\/storyboards\/([^/]+)\/look2d\/from-sketch$/.exec(bare);
    if (fromSketch) {
      try {
        const b = decodeURIComponent(fromSketch[1]), req = (body ?? {}) as { look?: string; scene?: string; asset?: string; stills?: boolean };
        const had = !!(await api<StoryboardDoc>('GET', boardPath(b))).looks2d?.find(l => l.id === req.look)?.scenes[req.scene ?? ''];
        const doc = await api<StoryboardDoc>('POST', p, body ?? {}), look = doc.looks2d?.find(l => l.id === req.look), drawn = look?.scenes[req.scene ?? ''];
        if (!look || !drawn) return fail('The sketch was not made the scene\'s drawing.');
        await change(b, `${boardRef(b, req.scene!)} drawn in ${look.name} from ${req.asset ? `the sketch ${req.asset}` : 'the code of its stills'}`, { kind: 'drawing', look: look.id, scene: req.scene!, code: drawn.code, had });
        const prev = doc.scenes[doc.scenes.findIndex(s => s.id === req.scene) - 1];
        return done(text(`Done at once: ${boardRef(b, req.scene!)} is drawn in ${look.name} with the sketch's own code${had ? '; the drawing before it is kept, to put back' : ''}.${prev && look.scenes[prev.id] ? ` The cut into it from ${boardRef(b, prev.id)} is not connected yet: offer to connect it by hand (edit_drawing {"board": "${b}", "scene": "${req.scene}", edits to its opening, "cut": true}).` : ''}`));
      } catch (e) { return fail((e as Error).message); }
    }
    // A scene drawn or changed by hand spends nothing, and the drawing before it is kept: it happens at once, to take back.
    const byHand = method === 'POST' && /^\/api\/storyboards\/([^/]+)\/look2d\/code$/.exec(bare);
    if (byHand) return drawByHand(decodeURIComponent(byHand[1]), (body ?? {}) as HandDrawing);
    if (!title) return fail('Give the request a title: what it will do, in the creator\'s words.');
    // A brief for the planner too long to run is sent back now, not after the creator has approved it.
    const extra = (body as { extra?: unknown } | undefined)?.extra;
    if (method === 'POST' && /^\/api\/storyboards\/[^/]+\/regenerate$/.test(bare) && typeof extra === 'string' && extra.length > MAX_EXTRA_CHARS) {
      return fail(`The brief is ${extra.length} characters; the planner takes at most ${MAX_EXTRA_CHARS}. Shorten it (say each change once, name scenes by id, leave out what the planner can read in the plan) and ask again.`);
    }
    // Drawing scenes a look has drawn already starts them again from the plan: every comment fixed on them is lost.
    const draw = method === 'POST' && /^\/api\/storyboards\/([^/]+)\/look2d$/.exec(bare), req = (body ?? {}) as Record<string, unknown>;
    // A scene with a sketch of the chat's drawn for it: the creator liked that picture, and a run drawing from the plan only comes close to it.
    if (draw && !fromPlan && typeof req.look === 'string' && Array.isArray(req.scenes) && !req.notes && !req.connect) {
      try {
        const b = decodeURIComponent(draw[1]), doc = await api<StoryboardDoc>('GET', boardPath(b));
        const sketched = await Promise.all((req.scenes as unknown[]).filter((id): id is string => typeof id === 'string').map(async id => {
          for (const a of (doc.assets ?? []).filter(a => a.scenes.includes(id))) if (await sketchCode(b, a.id)) return [id, a.id] as const;
          return null;
        }));
        const found = sketched.filter((x): x is readonly [string, string] => !!x);
        if (found.length) return fail(`${found.map(([id, a]) => `${boardRef(b, id)} has your sketch ${a}`).join('; ')}. To make the scene what you sketched, use that code as the drawing: POST ${boardPath(b)}/look2d/from-sketch {"look": "${req.look}", "scene": <scene>, "asset": <asset>} for each (at once, nothing spent), then connect the cut into it by hand (edit_drawing with "cut": true). A drawing run starts from the plan and only comes close to the sketch (unlike stills from set_stills, which it follows): send this again with fromPlan: true only if the creator wants the scene drawn anew rather than as sketched.`);
      } catch (e) { return fail((e as Error).message); }
    }
    // A run that ended with work left is carried on, not started over: a new run would drop its record.
    if (draw) {
      const paused = await api<Look2DStatus>('GET', `${boardPath(decodeURIComponent(draw[1]))}/look2d/status`).then(s => s.paused, () => null);
      if (paused) return fail(pausedText(decodeURIComponent(draw[1]), paused));
    }
    if (draw && !fromScratch && typeof req.look === 'string' && Array.isArray(req.scenes) && !req.notes && !req.restyle && !req.restage && !req.resume) {
      try {
        const doc = await api<StoryboardDoc>('GET', boardPath(decodeURIComponent(draw[1]))), look = doc.looks2d?.find(l => l.id === req.look);
        const drawn = (req.scenes as unknown[]).filter((id): id is string => typeof id === 'string' && !!look?.scenes[id]);
        if (look && drawn.length) return fail(`${drawn.map(id => boardRef(doc.id, id)).join(', ')} ${drawn.length === 1 ? 'is' : 'are'} drawn in ${look.name} already: drawing ${drawn.length === 1 ? 'it' : 'them'} again starts from the plan and loses every comment fixed on ${drawn.length === 1 ? 'it' : 'them'}. To change a drawn scene, change its drawing by hand (edit_drawing {"board": "${doc.id}", "scene", edits}), which keeps it as it is otherwise; a fix run ({"look": "${look.id}", "notes": [<comment id>]}) only when the creator wants a run. Only if the creator asked to redraw from scratch, send this again with fromScratch: true.`);
      } catch (e) { return fail((e as Error).message); }
    }
    const approval: ChatApproval = { id: newId(), turn: TURN, at: Date.now(), title, ...(why && { why }), method, path: p, ...(body !== undefined && { body }), status: 'waiting' };
    // A chat set to run by itself: the API runs it now and follows a 2D run it starts to its end.
    if (!alwaysAsks(method, p) && (await readChat(SCOPE, CHAT).catch(() => null))?.auto) {
      const ran: ChatApproval = { ...approval, status: 'running', auto: true };
      // as long as the run route waits on it (a take written takes minutes): cut off sooner, it reads as failed while it goes on
      const r = await api<{ ok: boolean; result: string }>('POST', `/api/chat/${SCOPE}/${CHAT}/run`, { approval: ran }, 'application/json', 10 * 60_000).catch(e => ({ ok: false, result: (e as Error).message }));
      await effect({ type: 'approval', approval: { ...ran, status: r.ok ? 'done' : 'failed', result: r.result, decided: Date.now() } });
      if (!r.ok) return fail(`"${title}" failed: ${r.result}`);
      const run = method === 'POST' && (/\/look2d(?:\/resume)?$/.test(bare) || /\/motion\/components$/.test(bare) || /^\/api\/library\/looks\/[^/]+\/sketch$/.test(bare));
      return done(text(`Ran at once (this chat runs without asking): "${title}". The app answered ${r.result}${run ? '\nThe run is followed: when it ends, a note says how it went, and you carry on in a new answer. End this answer now unless there is other work that does not wait on it: say what you started and what comes after it.' : ''}`));
    }
    await effect({ type: 'approval', approval });
    return done(text(`Waiting for the creator's OK: "${title}" (${method} ${p}). It runs when they approve it in the chat; tell them what it will do. Do not say it ran.`));
  });

  return server;
}

/** A scene's value of an edit field, as an edit would set it back. */

/**
 * Requests that would hand drawing to agents of their own (a take written by the sequence agent, parts by the component
 * job, scenes by a 2D run, a look's style or showcase by a look run): the chat makes these by changing code itself, in
 * its files, with the stills and the conversation in hand. The creator starts such runs from the app, not the chat.
 */
export function agentRun(method: string, p: string, body: unknown): string | null {
  if (method !== 'POST') return null;
  const bare = p.split('?')[0], b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  const files = 'Change the code yourself, in your files: a take is motion/graph/<scene>@<take>.json (a new file is a new take), a part motion/types/<type>.js with its .json, the look look/style.js; then commit. Port what your stills draw from their code (stills/<scene>.js), never have it written again.';
  if (/^\/api\/storyboards\/[^/]+\/motion\/(write|write-many|components|component|produce)$/.test(bare)) return `Not the chat's to start: ${bare.split('/').pop() === 'write' || bare.endsWith('write-many') ? 'the sequence agent writing a take' : bare.endsWith('produce') ? 'the whole video produced by agents' : 'the component job writing parts'} works without your stills' code or this conversation. ${files}`;
  if (/^\/api\/storyboards\/[^/]+\/look2d(\/resume)?$/.test(bare)) return 'Not the chat\'s to start: a 2D run draws scenes with agents of its own. Draw and fix scenes by hand (scenes/<scene>.js and shared/<id>.js in your files, or edit_drawing), then commit; the creator starts runs from the app.';
  if (/^\/api\/library\/looks\/[^/]+\/(sketch|propose|add|teach|palettes|build3d)$/.test(bare)) return `Not the chat's to start: a look run draws a style and a showcase with agents of its own. The video's look is code you write: look/style.js in your files (P, LOOK and the helpers its parts draw with, from your stills' code), committed as the video's own look.`;
  if (/^\/api\/library\/looks$/.test(bare) && (b.board !== undefined || b.mix !== undefined || b.deck !== undefined)) return 'Not the chat\'s to start: a new library look is written by a run of its own. The video\'s look is code you write: look/style.js in your files, committed as the video\'s own look (or POST …/motion/look/own {from: {library, version}} to start it from a library look).';
  return null;
}

const handle = serveStdio(() => createServer(), { onerror: e => console.error('[chat]', e) });
const stop = async () => { await closeFrames().catch(() => undefined); await handle.close().catch(() => undefined); process.exit(0); };
process.stdin.on('end', stop);
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
