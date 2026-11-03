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
import { durationOf, MAX_NOTE_CHARS, MAX_THEME_CHARS, MAX_THEME_COLOURS, sceneLookOf, type SceneStills, type StillFrame, type StoryboardDoc, type StoryScene } from '../src/storyboard/types.ts';
import { currentVersion } from '../src/looks/library.ts';
import { MAX_EXTRA_CHARS } from '../src/storyboard/regenerate.ts';
import { boardRef, findChatRefs } from '../src/chat/refs.ts';
import { alwaysAsks, type ChatApproval, type ChatChange, type ChatEffect, type ChatUndo } from '../src/chat/types.ts';
import type { Look2DPaused, Look2DStatus } from '../src/storyboard/api.ts';
import { board, describeRef, search, sketchCode } from '../tools/chat/index.ts';
import { READ_BUDGET, codePart, codeWindow } from '../tools/chat/code-read.ts';
import { attachedFile, clipSheet, readAttached } from '../tools/chat/files.ts';
import { addEffect, chatDir, filesDir, imagesDir, newId, readChat } from '../tools/chat/store.ts';
import { requestTypes, routeDocs, routePatterns, typeDefs } from '../tools/chat/routes.ts';
import { readLibraryLooks } from '../tools/look-library-store.ts';
import { ensureStudio } from '../tools/studio-server.ts';
import { DATA_ROOT } from '../tools/paths.ts';
import { stillsCode } from '../tools/stills-store.ts';
import { changed, closeFrames, renderStill, sheet, shrinkPictures } from '../tools/sg/frames.ts';
import { grepBoard } from '../tools/chat/grep.ts';
import { MAX_DECISION_CHARS, forgetDecision, readDecisions, rememberDecision } from '../tools/chat/decisions.ts';

const [SCOPE = '_library', CHAT = '', TURN = ''] = (process.env.CS_MOTION_CHAT ?? '').split('/');
const HERE = SCOPE === '_library' ? undefined : SCOPE;

type Content = { type: 'text'; text: string } | { type: 'image'; data: string; mimeType: string };
const text = (t: string): Content => ({ type: 'text', text: t });
const done = (...content: Content[]) => ({ content });
const fail = (t: string) => ({ content: [text(t)], isError: true });
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n)}\n…(cut at ${n} of ${s.length} characters)` : s);
/** What is left of a read's budget for code once its other parts are in. */
const room = (parts: string[]) => Math.max(4_000, READ_BUDGET - parts.join('\n\n').length);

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

/** The app's API, through the dev server (which starts the API process when it is not running). */
async function api<T = unknown>(method: string, p: string, body?: unknown, type = 'application/json'): Promise<T> {
  const base = await ensureStudio();
  const res = await fetch(`${base}${p}`, {
    method, ...(body !== undefined && { headers: { 'Content-Type': type }, body: Buffer.isBuffer(body) ? new Uint8Array(body) : JSON.stringify(body) }),
    signal: AbortSignal.timeout(120_000),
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

interface Style { style: string; name: string }

/** The style to draw in: a look of the board (by id), a library look (@look or @look/vN), or the board's own. */
async function styleOf(doc: StoryboardDoc, look?: string, scene?: string): Promise<Style> {
  if (look?.startsWith('@')) {
    const [id, version] = look.slice(1).split('/'), lib = (await readLibraryLooks()).find(l => l.id === id);
    const v = lib && (version ? lib.versions.find(x => x.id === version) : currentVersion(lib));
    if (!v?.sketch?.style) throw new Error(`${look} is not a drawn 2D look of the library.`);
    return { style: v.sketch.style, name: `${lib!.name} ${v.id}` };
  }
  if (look) {
    const l = doc.looks2d?.find(x => x.id === look || x.name.toLowerCase() === look.toLowerCase());
    if (!l || l.graph || !l.style.trim()) throw new Error(`"${doc.title}" has no 2D canvas look "${look}". Its looks: ${(doc.looks2d ?? []).filter(x => !x.graph).map(x => `${x.id} (${x.name})`).join(', ') || 'none'}.`);
    return { style: l.style, name: l.name };
  }
  const own = scene ? sceneLookOf(doc, scene) : doc.looks2d?.find(l => l.id === doc.look2d);
  const l = own && !own.graph && own.style.trim() ? own : doc.looks2d?.find(x => !x.graph && x.style.trim());
  if (l) return { style: l.style, name: l.name };
  if (doc.animatic?.style) return { style: doc.animatic.style, name: 'the mock' };
  throw new Error(`"${doc.title}" has no 2D look or mock to draw in yet: name a library look (look: "@<look>").`);
}

const ready = (doc: StoryboardDoc) => readyAssets(doc);
/** look_at: the most frames one look takes, how many a stretch takes by default, how far into a scene its cut is
 *  looked through, and how wide each frame of a contact sheet is. */
const MAX_LOOK = 12, STRETCH_COUNT = 6, CUT_SPAN = 2.5, SHEET_FRAME = 640;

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
    inputSchema: z.object({ text: z.string().min(1).max(MAX_DECISION_CHARS).optional(), id: z.string().max(40).optional(), forget: z.boolean().optional() }),
  }, async ({ text: words, id, forget }) => {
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
      return done(text(`Kept as ${decision.id}${was === null ? '' : `, in place of "${was}"`}. ${all.length} decision${all.length === 1 ? '' : 's'} kept for ${HERE ? boardRef(HERE) : 'the library'}.`));
    } catch (e) { return fail((e as Error).message); }
  });

  server.registerTool('read', {
    title: 'Read by reference',
    description: `Read anything by its @reference: @board:<id> (its chapters and scenes with times, looks, assets), @board:<id>/<scene> (the whole plan of a scene: narration with part ids, beats, type, sound, camera, what it must keep, where it is drawn, open comments), @board:<id>/assets, @board:<id>/asset:<asset> or @asset:<asset> (one asset, with its picture to look at; code: true adds the code of a sketch the chat drew), @board:<id>/t:2:14-2:40 or @t:… (what plays in that stretch), @board:<id>/note:12 (a comment on the timeline: what it asks, its scene and moment, how it stands, with its picture when it has one), @<look>, @<look>/vN, @<look>/vN/<example> (a library look, a version, a showcase example with its code), @machine:<id>, @perspective:<id> (a way of seeing: how it is drawn in canvas code, and the examples in the look library drawn that way). code: true adds a scene\'s drawing code in the look it plays in, and that look\'s helpers; long code comes as an outline of what it holds (its functions, by line). Read the part you change with code: true and find (words or text in it; several as "a | b"), which answers the lines that have it with the lines around them, or lines: [first, last]. Those come numbered in a gutter that is not part of the code: copy an edit\'s find without it. from reads the code a window of characters at a time, only when you need all of it. A scene\'s code shows each copy of shared code it runs on (code several scenes draw with, kept once) folded to its first line: read that with ref @board:<id> and shared: its id (with find, lines or from as for a scene), and change it with edit_shared.`,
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
      // A comment: the picture it was left with, to look at.
      if (r.kind === 'note') {
        const image = (await board(r.board)).sequence?.notes?.find(n => n.n === r.note)?.image;
        const [picture] = image ? await shrinkPictures([/^(https?:|data:|\/)/.test(image) ? image : `/scenes/${image}`]) : [];
        if (picture) return done(text(parts.join('\n\n')), { type: 'image' as const, data: picture, mimeType: 'image/jpeg' });
      }
      return done(text(parts.join('\n\n')));
    } catch (e) { return fail((e as Error).message); }
  });

  server.registerTool('look_at', {
    title: 'Look at a scene as drawn',
    description: `See a scene of a storyboard as it is drawn, at moments into it (times: seconds into the scene, at most ${MAX_LOOK}), or through a stretch of it (stretch: {from, to, count?}, count frames evenly from from to to, ${STRETCH_COUNT} when left out): motion lives between beats, so look through the stretches where things move, appear or change, not only at the beats. cut: true also shows the last frame of the scene before, first, and says how much of the picture differs across the cut; with no times or stretch it looks through the first ${CUT_SPAN} s, where the cut plays out. More than four frames come as one contact sheet. Without look it is drawn in the look it plays in; look names another 2D look of the board (its id) to see it in that one.`,
    inputSchema: z.object({
      board: boardArg, scene: sceneArg, times: z.array(z.number().min(0).max(600)).max(MAX_LOOK).optional(),
      stretch: z.object({ from: z.number().min(0).max(600), to: z.number().min(0).max(600), count: z.number().int().min(2).max(MAX_LOOK).optional() }).optional(),
      cut: z.boolean().optional(), look: z.string().max(80).optional(),
    }),
    annotations: { readOnlyHint: true },
  }, async ({ board: b, scene, times, stretch, cut, look }) => {
    try {
      const doc = await board(b), index = doc.scenes.findIndex(x => x.id === scene), s = doc.scenes[index];
      if (!s) return fail(`"${doc.title}" has no scene "${scene}".`);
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
      asset: z.object({ name: z.string().min(1).max(80), about: z.string().min(1).max(600), board: boardArg.optional(), scenes: z.array(sceneArg).max(30).optional() }).optional(),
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
        const after = await api<StoryboardDoc>('POST', `${boardPath(b)}/assets/change`, { add: { name: asset!.name, kind, format, description: asset!.about, query: asset!.name, scenes: asset!.scenes ?? [] } });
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

  server.registerTool('set_stills', {
    title: 'Put pictures in a scene\'s Images view',
    description: 'Show your own pictures as a scene\'s stills (the Images view: the sketch as pictures, one per beat). Give one of: asset, a picture of the storyboard (a sketch you drew), held for the whole scene; code, draw(c, s, d) in a look\'s style (read canvas_guide first) timed to the scene\'s beats (read the scene for them), drawn at each beat\'s moment, or at times (seconds into the scene, at most 6), and kept with the stills; clear: true, no stills for the scene. A drawing of the scene, by hand (edit_drawing) or by a run, is drawn close to its stills, and the 2D animatic shows them for the scene until it is drawn. Saved at once, and the creator can take it back.',
    inputSchema: z.object({
      board: boardArg, scene: sceneArg, asset: z.string().max(48).optional(), code: z.string().min(20).max(60_000).optional(), look: z.string().max(80).optional(),
      times: z.array(z.number().min(0).max(600)).min(1).max(6).optional(), clear: z.boolean().optional(), about: z.string().max(400).optional().describe('What the pictures show, kept as their brief.'),
    }),
  }, async ({ board: b, scene, asset, code, look, times, clear, about }) => {
    if ([asset, code, clear].filter(Boolean).length !== 1) return fail('Give one of asset, code or clear: true.');
    try {
      const doc = await board(b), s = doc.scenes.find(x => x.id === scene);
      if (!s) return fail(`"${doc.title}" has no scene "${scene}".`);
      const dir = path.join(DATA_ROOT, 'renders', 'stills', b), stamp = Date.now().toString(36), frames: StillFrame[] = [], seen: string[] = [];
      let codeFile: string | undefined;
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
      const next: SceneStills | null = clear ? null : { frames, hash: contentHash(s), at: Date.now(), model: 'chat', writer: 'chat', ...(codeFile && { code: codeFile }) };
      const r = await api<{ was: SceneStills | null }>('POST', `${boardPath(b)}/stills/place`, { scene, stills: next });
      await change(b, `Stills of ${boardRef(b, scene)}: ${clear ? 'none' : `${frames.length} picture${frames.length === 1 ? '' : 's'} ${asset ? `from asset ${asset}` : 'drawn from sketch code'}`}${r.was ? `, in place of ${r.was.frames.length} by ${r.was.model}` : ''}`, { kind: 'stills', scene, was: r.was });
      const url = (file: string) => `/api/storyboards/${encodeURIComponent(b)}/stills/file/${encodeURIComponent(file)}`;
      if (code) for (const f of frames) await effect({ type: 'part', part: { type: 'image', at: Date.now(), src: url(f.file), caption: `${scene} at ${f.t} s`, board: b } });
      return done(text(clear ? `${boardRef(b, scene)} has no stills now.` : `${boardRef(b, scene)} shows ${frames.length} picture${frames.length === 1 ? '' : 's'} in the Images view now, at ${frames.map(f => `${f.t} s`).join(', ')}, and in the 2D animatic while the scene is not drawn. A drawing run of it draws it close to them.`),
        ...seen.map(data => ({ type: 'image' as const, data, mimeType: 'image/jpeg' })));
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
      board: boardArg, title: z.string().min(1).max(80), about: z.string().min(1).max(400).describe('What it shows and how it explains the idea, in a sentence or two.'),
      code: z.string().min(20).max(60_000), at: z.number().min(0).max(120).optional(), d: z.number().min(0.5).max(120).optional(),
      look: z.string().max(80).optional(), scenes: z.array(sceneArg).max(12).optional().describe('The scenes it is for.'), replace: z.string().max(48).optional(),
    }),
  }, async ({ board: b, title, about, code, at, d = 6, look, scenes, replace }) => {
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

  server.registerTool('edit_scene', {
    title: 'Change a scene\'s plan',
    description: `Change one scene of a storyboard's plan, saved at once as a revision of the plan (the creator can take it back). On a storyboard planned as a graph (its scenes have a draft), edit holds title, script (the whole narration with its tags, as one text: [pause 2], [in a b], [out a], [a.channel], [a.channel=2], [sfx …]), nodes (the whole list of the things on screen, each {id, type, about, params?}), dim ("3d" or "2d") and duration; nothing else. Otherwise edit holds only the fields to change, each whole: title, narration, beats, type, sfx, motion, composition, keep, purpose, assumes, establishes, link, duration (seconds). narration is the whole list of parts in order, each {"id","say"} or a pause {"id","pause","seconds"?,"reason"?}: keep the id of every part you keep or reword, leave id out of a new one. beats, type and sfx are [seconds into the scene, text] lists. Read the scene first.`,
    inputSchema: z.object({ board: boardArg, scene: sceneArg, edit: z.record(z.string(), z.unknown()), why: z.string().min(1).max(400) }),
  }, async ({ board: b, scene, edit, why }) => {
    try {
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
    description: 'Leave a comment on a scene, as the creator would. On its drawing (the default): a note on the video\'s timeline at a moment of the scene (from and to, seconds into it; the whole scene left out), which a fix run addresses by revising the scene\'s drawing as it is, keeping what earlier comments changed; it answers with the note\'s id and the fix run to ask for. cut: true puts it on the cut into the scene instead (half a second either side): the fix run then rewrites how the scene opens from the one before, and redraws neither. On its plan (on: "plan"): a comment for the plan\'s review, anchored by section (scene, role, narration, visuals, onScreen, keep) and quote; no drawing run reads it. image: a picture the fix run looks at with the comment (a reference of how it should look): an asset id of the storyboard, or a picture the creator pasted in this chat (img-…). edit: the id of a comment on the drawing to change instead of leaving a new one: text (and image, if given) replace its own, and a comment done already opens again, for a new fix run.',
    inputSchema: z.object({
      board: boardArg, scene: sceneArg, text: z.string().min(1).max(MAX_NOTE_CHARS), on: z.enum(['drawing', 'plan']).optional(),
      from: z.number().min(0).optional(), to: z.number().min(0).optional(), cut: z.boolean().optional(),
      section: z.enum(['scene', 'role', 'narration', 'visuals', 'onScreen', 'keep']).optional(), quote: z.string().max(400).optional(),
      image: z.string().max(120).optional(), edit: z.string().max(40).optional(),
    }),
  }, async ({ board: b, scene, text: words, on = 'drawing', from, to, cut, section, quote, image, edit }) => {
    try {
      if (on === 'plan' && (image || edit)) return fail('image and edit are for a comment on the drawing.');
      if (on === 'plan') {
        const before = await api<StoryboardDoc>('GET', boardPath(b)), known = new Set((before.review?.findings ?? []).map(f => f.id));
        const after = await api<StoryboardDoc>('POST', `${boardPath(b)}/findings`, { add: { kind: 'note', text: words, scenes: [scene], ...(section && { anchor: { section, ...(quote && { quote }) } }) } });
        const added = after.review?.findings.find(f => !known.has(f.id));
        if (added) await change(b, `Plan comment on ${boardRef(b, scene)}: ${words.slice(0, 80)}`, { kind: 'finding', remove: added.id });
        return done(text(`Plan comment ${added?.id ?? ''} left on ${boardRef(b, scene)}. It is for the plan's review: no drawing run reads it.`));
      }
      const doc = await api<StoryboardDoc>('GET', boardPath(b)), s = doc.scenes.find(x => x.id === scene);
      if (!s) return fail(`No scene "${scene}" in ${boardRef(b)}.`);
      const picture = image ? await notePicture(doc, image) : undefined;
      if (edit) {
        const was = doc.sequence?.notes?.find(n => n.id === edit);
        if (!was) return fail(`No comment "${edit}" on ${boardRef(b)}'s timeline. Read the scene: its comments are listed with their ids.`);
        await api<StoryboardDoc>('PATCH', boardPath(b), { notes: { change: { [edit]: { text: words, ...(picture && { image: picture }), ...(was.done && { done: null }) } } } });
        await change(b, `Comment ${was.n} on ${boardRef(b, scene)} changed: ${words.slice(0, 80)}`, { kind: 'note-edit', id: edit, was: { text: was.text, image: was.image ?? null, done: was.done ?? null } });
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
      const after = await api<StoryboardDoc>('PATCH', boardPath(b), { notes: { add: [{ id, start: r2(start), end: r2(end), text: words, at: Date.now(), ...(picture && { image: picture }) }] } });
      const n = after.sequence?.notes?.find(x => x.id === id)?.n;
      await change(b, `Comment ${n ?? ''} on ${boardRef(b, scene)}: ${words.slice(0, 80)}`, { kind: 'note', remove: id });
      const look = sceneLookOf(after, scene), drawn = !!look?.scenes[scene];
      return done(text(`Comment ${n ?? ''} (id ${id})${picture ? `, with the picture ${picture},` : ''} left on ${cut ? `the cut into ${boardRef(b, scene)}` : `${boardRef(b, scene)}, ${a.toFixed(1)}–${z.toFixed(1)} s into it`}.${drawn
        ? ` To have the drawing changed for it, change it by hand: edit_drawing {"board": "${b}", "scene": "${scene}", edits, "notes": [${n}], change${cut ? ', "cut": true' : ''}}${cut ? ', rewriting how the scene opens from the one before' : ', keeping what earlier comments changed'}. The fix run (POST ${boardPath(b)}/look2d {"look": "${look!.id}", "notes": ["${id}"], with this chat's engine}) only when the creator wants a run.`
        : ' The scene is not drawn in a look yet.'}`));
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

  server.registerTool('routes', {
    title: 'The app\'s API',
    description: 'The documentation of the app\'s API routes, from their source, for the api tool: everything the pages can do (storyboards, the plan and its review, 2D looks and drawing scenes, connecting scenes, stills, assets, voice, sound, the editor, video export, the look library, machines…). filter keeps the routes whose line has that word, and adds the definitions of the requests they take.',
    inputSchema: z.object({ filter: z.string().max(60).optional() }),
    annotations: { readOnlyHint: true },
  }, async ({ filter }) => {
    const docs = await routeDocs(), f = filter?.toLowerCase();
    const out = docs.map(d => ({ file: d.file, lines: f ? d.lines.filter(l => l.toLowerCase().includes(f)) : d.lines })).filter(d => d.lines.length);
    // With a filter, the requests those routes take, as the code defines them.
    const shapes = f ? await typeDefs(requestTypes(out.flatMap(d => d.lines)).slice(0, 8)) : [];
    // The names the shapes take their values from, which the code builds from lists rather than spelling out.
    const values = Object.entries(VALUES).filter(([name]) => shapes.some(d => new RegExp(`\\b${name}\\b`).test(d))).map(([name, list]) => `type ${name} =\n${list.map(v => (typeof v === 'string' ? `  | '${v}'` : `  | '${v.id}'  // ${v.note}`)).join('\n')}\n;`);
    if (values.length) shapes.push(values.join('\n'));
    return done(text(clip([out.map(d => `## ${d.file}\n${d.lines.join('\n')}`).join('\n\n') || `No route mentions "${filter}".`,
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
    description: 'Call any route of the app (read routes first). GET runs at once and returns what the app answers, and so does stopping a run (a POST to a route ending in /cancel, /stop or /pause). Any other POST, PUT, PATCH or DELETE is put to the creator to approve in the chat, with your title (what it will do, in their words) and why, and runs when they approve it; in a chat set to run by itself it runs at once, and only deleting waits. Use it for anything the other tools do not do: starting runs (drawing or connecting scenes, voice, finding assets, regenerating the plan, export), using a look, deleting.',
    inputSchema: z.object({
      method: z.enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']), path: z.string().regex(/^\/api\/[\w\-./%?=&:@,]+$/).max(400), body: z.unknown().optional(),
      title: z.string().max(120).optional(), why: z.string().max(600).optional(),
      fromScratch: z.boolean().optional().describe('Only when the creator asked for scenes drawn already in a look to be redrawn from scratch: their comment fixes are lost.'),
      fromPlan: z.boolean().optional().describe('Only when the creator wants a scene you made a sketch asset for drawn anew from its plan rather than as the sketch (look2d/from-sketch).'),
    }),
  }, async ({ method, path: p, body: given, title, why, fromScratch, fromPlan }) => {
    const body = flatEngine(given);
    if (method === 'GET') {
      try {
        const r = await api('GET', p), out = typeof r === 'string' ? r : JSON.stringify(r);
        return done(text(clip(out, 14_000) + (out.length > 14_000 && p.startsWith('/api/storyboards/') ? '\nRead a storyboard with read(@board:<id>) instead: it is shorter.' : '')));
      } catch (e) { return fail((e as Error).message); }
    }
    const bare = p.split('?')[0];
    if (bare.startsWith('/api/chat/')) return fail('The chat\'s own settings are the creator\'s to change, in the chat.');
    if (!routePatterns(await routeDocs()).some(r => r.test(bare))) return fail(`No route of the app is ${method} ${bare}. Read routes (with a filter) and use one of them exactly.`);
    // Stopping a run spends nothing and loses only what it had not drawn yet; saving the stills as a version, and
    // adding pictures to a draft look's references, only add: they happen at once.
    if (method === 'POST' && (/\/(cancel|stop|pause)$/.test(bare) || /\/stills\/versions\/save$/.test(bare) || /^\/api\/library\/looks\/[^/]+\/refs$/.test(bare))) {
      try { const r = await api('POST', p, body ?? {}); return done(text(`Done at once (stopping needs no OK): ${clip(typeof r === 'string' ? r : JSON.stringify(r), 2000)}`)); }
      catch (e) { return fail((e as Error).message); }
    }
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
      const r = await api<{ ok: boolean; result: string }>('POST', `/api/chat/${SCOPE}/${CHAT}/run`, { approval: ran }).catch(e => ({ ok: false, result: (e as Error).message }));
      await effect({ type: 'approval', approval: { ...ran, status: r.ok ? 'done' : 'failed', result: r.result, decided: Date.now() } });
      if (!r.ok) return fail(`"${title}" failed: ${r.result}`);
      const run = method === 'POST' && /\/look2d(?:\/resume)?$/.test(bare);
      return done(text(`Ran at once (this chat runs without asking): "${title}". The app answered ${r.result}${run ? '\nThe run is followed: when it ends, a note says how it went, and you carry on in a new answer. End this answer now unless there is other work that does not wait on it: say what you started and what comes after it.' : ''}`));
    }
    await effect({ type: 'approval', approval });
    return done(text(`Waiting for the creator's OK: "${title}" (${method} ${p}). It runs when they approve it in the chat; tell them what it will do. Do not say it ran.`));
  });

  return server;
}

/** A scene's value of an edit field, as an edit would set it back. */
function fieldOf(s: StoryScene, k: string): unknown {
  if (k === 'duration') return Math.round(durationOf(s) * 10) / 10;
  if (k === 'script') return scriptOf(s);
  if (k === 'nodes') return s.draft?.nodes ?? [];
  if (k === 'dim') return s.draft?.dim ?? '2d';
  if (['beats', 'type', 'sfx', 'motion', 'keep', 'assumes', 'establishes'].includes(k)) return (s as unknown as Record<string, unknown>)[k] ?? [];
  if (['purpose', 'link', 'composition'].includes(k)) return (s as unknown as Record<string, unknown>)[k] ?? '';
  return (s as unknown as Record<string, unknown>)[k];
}

const handle = serveStdio(() => createServer(), { onerror: e => console.error('[chat]', e) });
const stop = async () => { await closeFrames().catch(() => undefined); await handle.close().catch(() => undefined); process.exit(0); };
process.stdin.on('end', stop);
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
