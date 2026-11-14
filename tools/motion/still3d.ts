// A 3D still (the chat's still on a board made as a 3D world): one frozen moment of a scene, built from the video's own
// parts as data (nodes placed in world units with their params and channel values, and a camera) and drawn in the
// video's 3D look, as the players draw it. Past the data it is a sandbox of its own, as a canvas sketch was: copies of
// parts with their 3D code changed for this still alone, one-off objects of free 3D code, a canvas layer drawn over the
// picture, and a turn of the look; none of it touches the video until the creator picks the still. It is kept as a
// picture asset of the storyboard, its staging in the motion graph (motion.stills) and its code under the code folder's
// _stills/<asset>/, so a take written from it starts from exactly what it shows, and its parts can be made the video's.
// A reference picture the creator gave (ref) is only compared with: the still is drawn without it, and the chat gets the
// two side by side to judge how close it came. A still can start from a take frozen at a moment (from): its world, its
// camera and its own turn of the look as they are then, with the still's nodes added or put in place; a scene that plays
// inside a take spanning several scenes (one shot) is stilled that way, so the still shows the shot's world and look.
import { existsSync } from 'node:fs';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { changeAssets, uploadAssetFile } from '../asset-job.ts';
import { readStoryboard } from '../storyboard-store.ts';
import type { StoryboardDoc } from '../../src/storyboard/types.ts';
import { code3dProblems } from '../../src/mg/component-prompt.ts';
import { KIT_DEFS } from '../../src/mg/kit.ts';
import { solveTiming } from '../../src/mg/time.ts';
import { evaluate } from '../../src/mg/evaluate.ts';
import { validate } from '../../src/mg/validate.ts';
import type { ChannelSpec, Clip, ComponentDef, Instance, LayerState, LookPatch, MotionDoc, ParamSpec, Sequence, Transform, Value } from '../../src/mg/types.ts';
import { codeFile, codePath, componentsOf, readMotion, spanOf, takeVoice, timingOf, writeMotion } from './store.ts';
import { drawSequenceFrames } from './frames.ts';
import { applyEdits, editTypeCode } from './edits.ts';
import { readyMgPage } from './page.ts';

export interface StillNode { id: string; type: string; about?: string; params?: Record<string, Value>; at: Partial<Transform> & { x: number }; ch?: Record<string, number> }
type CodeChange = { code?: string; edits?: { find: string; replace: string }[] };
export interface StillOneoff { type: string; about: string; code: string; size?: [number, number]; params?: Record<string, ParamSpec>; channels?: Record<string, ChannelSpec> }
export interface StillRequest {
  scene: string; title: string; about?: string;
  /** The moment of the scene it shows, in seconds (what a take written from it keeps there). */
  at?: number;
  /** orbit: [target x, y, z, yaw°, pitch°, distance, lens°, ortho span (0: perspective)], or view3d: [eye x, y, z, target x, y, z, lens°, ortho?]. Left out with from: the take's camera at its moment. */
  camera?: { orbit?: number[]; view3d?: number[] };
  /** A take to start from, frozen at its moment (seconds on its clock): every node as it stands then, with its channels'
   *  values, its camera and its own turn of the look; nodes are added to it, or put in place of its node of the same id. */
  from?: { key: string; at: number };
  nodes: StillNode[];
  /** An asset of a still drawn before, to draw again in its place (its own code is the start of `parts` edits). */
  replace?: string;
  /** A turn of the look to try in this still (palette, knobs, code) on top of the board's: kept with it, to apply. */
  look?: LookPatch;
  /** Parts drawn with code of this still's own: edits of their code (the board's, or this still's from before), or whole. */
  parts?: Record<string, CodeChange>;
  /** Objects of free 3D code in this still alone (their nodes are among `nodes`, by type). */
  oneoffs?: StillOneoff[];
  /** A canvas layer over the picture: function draw(c, s, d) in frame px (1600 × 900); edits of the one before, or whole. */
  overlay?: CodeChange | null;
  /** A picture the creator gave (an asset) to compare the still with, side by side: never drawn into it. */
  ref?: string;
  /**
   * A dry run to read values the picture cannot show (materials, the finish shader as composed, what a turn's code
   * stashed on globalThis while drawing): a JavaScript expression run in the render page after the still draws, its
   * value returned as text. Nothing is saved: no asset, no still, the board untouched.
   */
  probe?: string;
}
export interface StillResult { /** A probe's value, as text: then nothing was saved (asset and src empty). */ probe?: string; asset: string; src: string; jpeg: string; nodes: number; compare?: string; compareError?: string; parts?: string[]; oneoffs?: string[]; /** The take that plays the scene when it spans several scenes (one shot): restage the scene in it. */ shot?: { key: string; scenes: number } }

const fail = (status: number, message: string) => Object.assign(new Error(message), { status });
const stillDir = (board: string, asset: string) => codePath(board, path.join('_stills', asset));

const hold = (node: string, channel: string, v: number) => ({ id: `${node}-${channel}`, target: node, verb: 'drive', channel, from: v, to: v, start: { at: 0 }, length: .05, ease: 'linear', by: 'model' }) as Clip;
const mergeLook = (a?: LookPatch, b?: LookPatch): LookPatch | undefined => !a ? b : !b ? a
  : { palette: { ...a.palette, ...b.palette }, tune: { ...a.tune, ...b.tune }, ...((a.code || b.code) && { code: [a.code, b.code].filter(Boolean).join('\n') }) };

/**
 * A take frozen at a moment (seconds on its clock), as a still's sequence: every node as it stands then (inside its
 * parent), every channel held at its value then, its camera where it is, its own types, and its turn of the look with
 * (in a span) the turn of the scene it is in then.
 */
export function frozenTake(doc: StoryboardDoc, motion: MotionDoc, key: string, at: number, defs: Record<string, ComponentDef>): Sequence {
  const seq = motion.sequences[key];
  if (!seq) throw fail(400, `from: no take "${key}" in this storyboard's motion graph.`);
  if (seq.dim !== '3d') throw fail(400, `from: "${key}" is not a 3D world.`);
  const { duration } = takeVoice(doc, seq);
  if (!(at >= 0 && at <= duration)) throw fail(400, `from.at: "${key}" runs 0–${duration.toFixed(2)} s on its clock.`);
  const frame = evaluate(seq, at, { timing: timingOf(doc, motion, key), defs });
  const instances: Instance[] = [{ id: 'camera', type: 'camera', about: `The camera of ${key} at ${at} s.`, at: { x: 0, y: 0 }, params: frame.view3d ? { view3d: [...frame.view3d] } : { view: [...frame.view] } }];
  const clips: Clip[] = [];
  const walk = (l: LayerState, parent?: string) => {
    if (l.type === 'camera') return;
    const box = seq.instances.find(n => n.id === l.id)?.box;
    instances.push({ id: l.id, type: l.type, about: l.about, params: { ...l.params }, at: { ...l.at }, ...(l.space === 'screen' && { space: 'screen' as const }), ...(parent && { parent }), ...(box && { box }) });
    for (const [channel, v] of Object.entries(l.ch)) clips.push(hold(l.id, channel, v));
    if (!l.composite) for (const c of l.children) walk(c, l.id);
  };
  for (const l of frame.layers) walk(l);
  const scene = (seq.span ? spanOf(doc, seq).filter(x => x.at <= at + 1e-6).at(-1)?.scene.id : undefined) ?? seq.scene, look = mergeLook(seq.look, seq.looks?.[scene]);
  return { scene, length: 1, dim: '3d', instances, clips, ...(seq.components && { components: seq.components }), ...(look && { look }) };
}

/** The still as a sequence one second long: its nodes where they stand, each channel held at its value from the start;
 *  from a frozen take, that take with its nodes added or put in place of the take's of the same id. */
export function stillSequence(r: StillRequest, base?: Sequence): Sequence {
  const cam: Record<string, Value> | null = r.camera?.orbit ? { orbit: r.camera.orbit } : r.camera?.view3d ? { view3d: r.camera.view3d } : null;
  if (!cam && !base) throw fail(400, 'camera: {orbit: [target x, y, z, yaw°, pitch°, distance, lens°, ortho span]} or {view3d: […]}.');
  const instances: Instance[] = base ? base.instances.map(n => (n.type === 'camera' && cam ? { ...n, params: cam } : n)) : [{ id: 'camera', type: 'camera', about: 'The still\'s camera.', at: { x: 0, y: 0 }, params: cam! }];
  let clips: Clip[] = base ? [...base.clips] : [];
  for (const n of r.nodes) {
    if (n.id === 'camera') throw fail(400, 'The camera is given as camera, not as a node.');
    const i = instances.findIndex(x => x.id === n.id), was = i >= 0 ? instances[i] : undefined, same = was?.type === n.type;
    const node: Instance = { ...(same ? was : {}), id: n.id, type: n.type, about: n.about ?? (same ? was!.about : n.id), params: { ...(same ? was!.params : {}), ...n.params }, at: { y: 0, z: 0, ...(same ? was!.at : {}), ...n.at }, ...(was?.parent && { parent: was.parent }) };
    if (i >= 0) instances[i] = node; else instances.push(node);
    const set = Object.entries(n.ch ?? {});
    if (set.length || !same) clips = clips.filter(c => !(c.target === n.id && (!same || set.some(([k]) => k === c.channel))));
    for (const [channel, v] of set) clips.push(hold(n.id, channel, v));
  }
  return { ...(base?.components && { components: base.components }), ...(base?.look && { look: base.look }), scene: r.scene, length: 1, dim: '3d', instances, clips };
}

/** A still's own code as kept: its part copies by type, its one-offs, its canvas layer (empty when it has none). */
export async function stillCode(board: string, asset: string) {
  const motion = await readMotion(board), st = motion?.stills?.[asset], dir = stillDir(board, asset);
  const read = (f: string) => readFile(path.join(dir, f), 'utf8').catch(() => null);
  const parts: Record<string, string> = {};
  for (const t of st?.parts ?? []) { const c = await read(`${t.replace(/[^\w.-]+/g, '-')}.js`); if (c !== null) parts[t] = c; }
  const oneoffs: (Omit<StillOneoff, 'code'> & { code: string })[] = [];
  for (const o of st?.oneoffs ?? []) { const c = await read(`oneoff-${o.type.replace(/[^\w.-]+/g, '-')}.js`); if (c !== null) oneoffs.push({ ...o, code: c }); }
  return { parts, oneoffs, overlay: st?.overlay ? await read('overlay.js') : null };
}

/** The still beside the creator's reference, each fitted into half of one picture and named, for the chat to compare. */
async function compareSheet(refSrc: string, still: string): Promise<string> {
  const page = await readyMgPage();
  // (plain browser code as text: the TypeScript runner's helpers do not exist in the page)
  const script = `(async (ref, mine) => {
    const load = src => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => no(new Error('could not load a picture')); im.src = src; });
    const [a, b] = await Promise.all([load(ref), load(mine)]), W = 960, H = 540, cv = document.createElement('canvas');
    cv.width = W * 2 + 12; cv.height = H + 34;
    const c = cv.getContext('2d');
    c.fillStyle = '#111'; c.fillRect(0, 0, cv.width, cv.height);
    for (const [im, x] of [[a, 0], [b, W + 12]]) { const k = Math.min(W / im.naturalWidth, H / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k; c.drawImage(im, x + (W - w) / 2, 34 + (H - h) / 2, w, h); }
    c.fillStyle = '#ddd'; c.font = '600 18px sans-serif'; c.fillText('REFERENCE (compare only)', 10, 23); c.fillText('THE STILL', W + 22, 23);
    return cv.toDataURL('image/jpeg', .85);
  })(${JSON.stringify(`/${refSrc}`)}, ${JSON.stringify(still)})`;
  return page.evaluate(script) as Promise<string>;
}

/** The most a probe's value says, in characters. */
const PROBE_TEXT = 12_000;

/** A probe run in the render page the still was just drawn in: its value as text (JSON for anything not a string), or why it failed. */
async function probeValue(expr: string): Promise<string> {
  const page = await readyMgPage();
  // (plain browser code as text: the expression is the model's, run where the look's code ran)
  const script = `(async () => { try { const v = await (${expr}\n); return typeof v === 'string' ? v : JSON.stringify(v, (k, x) => typeof x === 'bigint' ? String(x) : x, 1) ?? String(v); } catch (e) { return 'The probe failed: ' + (e && e.message || e); } })()`;
  const text = await (page.evaluate(script) as Promise<string>).catch(e => `The probe failed: ${(e as Error).message.split('\n')[0]}`);
  return text.length > PROBE_TEXT ? `${text.slice(0, PROBE_TEXT)}… (${text.length - PROBE_TEXT} more characters: probe a narrower value)` : text;
}

/** Stills of one board are drawn one at a time: each adds an asset and rewrites the graph's stills, so two at once
 *  would take the same new asset and drop each other's entry. */
const queues = new Map<string, Promise<unknown>>();
export function makeStill(board: string, r: StillRequest): Promise<StillResult> {
  const run = (queues.get(board) ?? Promise.resolve()).catch(() => undefined).then(() => drawStill(board, r));
  queues.set(board, run);
  void run.finally(() => { if (queues.get(board) === run) queues.delete(board); }).catch(() => undefined);
  return run;
}

async function drawStill(board: string, r: StillRequest): Promise<StillResult> {
  const doc = await readStoryboard(board), motion = await readMotion(board);
  if (!motion) throw fail(409, 'This storyboard has no motion graph yet: pick its look first.');
  const world = typeof motion.look === 'object' && motion.look.dim === '3d' ? motion.look.library : motion.look3d?.library;
  if (!world) throw fail(409, 'This storyboard is not a 3D world: its stills are sketches (the chat\'s sketch tool).');
  if (!doc.scenes.some(s => s.id === r.scene)) throw fail(400, `"${doc.title}" has no scene "${r.scene}".`);
  if (r.replace && !doc.assets?.some(a => a.id === r.replace)) throw fail(400, `"${doc.title}" has no asset "${r.replace}" to draw again.`);
  const ref = r.ref ? doc.assets?.find(a => a.id === r.ref)?.file?.src : undefined;
  if (r.ref && !ref) throw fail(400, `"${doc.title}" has no picture asset "${r.ref}" to compare with.`);
  const { defs, codes } = await componentsOf(board, motion), coded = new Set(codes.map(k => k.type));
  // this still's own code: what it had before (when drawn again), changed as asked
  const was = r.replace ? await stillCode(board, r.replace) : { parts: {} as Record<string, string>, oneoffs: [], overlay: null };
  const parts: Record<string, string> = { ...was.parts };
  for (const [type, ch] of Object.entries(r.parts ?? {})) {
    const base = parts[type] ?? codes.find(k => k.type === type)?.code;
    if (base === undefined) throw fail(400, `No part "${type}" to copy into the still: a new object is a one-off (oneoffs).`);
    parts[type] = ch.code ?? applyEdits(base, ch.edits ?? []);
  }
  const oneoffs = new Map(was.oneoffs.map(o => [o.type, o]));
  for (const o of r.oneoffs ?? []) {
    if (!/^[a-z][\w-]*$/.test(o.type)) throw fail(400, `A one-off's type is lowercase letters, digits and dashes ("${o.type}").`);
    if (coded.has(o.type) || o.type in KIT_DEFS) throw fail(400, `"${o.type}" is a part the video has: change it with parts, or name the one-off anew.`);
    oneoffs.set(o.type, o);
  }
  for (const [type, code] of [...Object.entries(parts), ...[...oneoffs.values()].map(o => [o.type, o.code] as const)]) {
    const rules = code3dProblems(code);
    if (rules.length) throw fail(422, `"${type}": ${rules.join(' ')}`);
  }
  const overlay = r.overlay === null ? null : r.overlay ? (r.overlay.code ?? applyEdits(was.overlay ?? '', r.overlay.edits ?? [])) : was.overlay;
  if (overlay && !/\bfunction\s+draw\s*\(/.test(overlay)) throw fail(400, 'The canvas layer defines function draw(c, s, d) in frame px (1600 × 900).');
  const own = Object.fromEntries([...oneoffs.values()].map(o => [o.type, { about: o.about, size: o.size ?? [20, 20] as [number, number], params: o.params ?? {}, channels: o.channels ?? { in: { kind: 'number', default: 1, about: 'how far it has come in' } as ChannelSpec } }]));
  const missing = [...new Set(r.nodes.map(n => n.type))].filter(t => !coded.has(t) && !(t in KIT_DEFS) && !own[t]);
  if (missing.length) throw fail(400, `No code for ${missing.map(t => `"${t}"`).join(', ')}: a still is built from the video's parts (${[...coded].join(', ')}), its one-offs and the kit's 2D types.`);
  if (!r.from && !r.nodes.length) throw fail(400, 'nodes: at least one, or from: {key, at} to start from a take.');
  const base = r.from ? frozenTake(doc, motion, r.from.key, r.from.at, defs) : undefined;
  for (const t of Object.keys(base?.components ?? {})) coded.add(t);
  const seq = stillSequence(r, base), all = { ...defs, ...Object.fromEntries(Object.entries({ ...base?.components, ...own }).map(([t, d]) => [t, { ...d, type: t }])) };
  const errors = validate(seq, { ...KIT_DEFS, ...Object.fromEntries(Object.entries(all).map(([t, d]) => [t, { ...d, type: t }])) }).filter(p => p.level === 'error');
  if (errors.length) throw fail(400, `The still does not hold together: ${errors.map(p => `${p.where}: ${p.message}`).join('; ')}`);
  const ownCodes = [...Object.entries(parts).map(([type, code]) => ({ type, code })), ...[...oneoffs.values()].map(o => ({ type: o.type, code: o.code }))];
  const [frame] = await drawSequenceFrames(doc, motion, seq, all as never, [.5], { width: 1600, timing: solveTiming(seq), look: r.look, codes: ownCodes, overlay });
  if (!frame || frame.error || !frame.jpeg) throw fail(422, `It did not draw: ${frame?.error ?? 'no picture came back'}.`);
  if (r.probe) return { probe: await probeValue(r.probe), asset: '', src: '', jpeg: frame.jpeg, nodes: r.nodes.length };
  let id = r.replace;
  if (!id) {
    const known = new Set((doc.assets ?? []).map(a => a.id));
    const after = await changeAssets(board, { add: { name: r.title, kind: 'illustration', format: 'jpg', description: r.about ?? r.title, query: r.title, scenes: [r.scene] } });
    id = after.assets?.find(a => !known.has(a.id))?.id;
    if (!id) throw fail(500, 'The still could not be added as an asset.');
  }
  const saved = await uploadAssetFile(board, id, Buffer.from(frame.jpeg.replace(/^data:image\/\w+;base64,/, ''), 'base64'), 'upload');
  const src = saved.assets?.find(a => a.id === id)?.file?.src ?? '';
  // its own code, kept beside the graph's
  const dir = stillDir(board, id);
  await rm(dir, { recursive: true, force: true });
  if (ownCodes.length || overlay) {
    await mkdir(dir, { recursive: true });
    for (const [t, code] of Object.entries(parts)) await writeFile(path.join(dir, `${t.replace(/[^\w.-]+/g, '-')}.js`), code);
    for (const o of oneoffs.values()) await writeFile(path.join(dir, `oneoff-${o.type.replace(/[^\w.-]+/g, '-')}.js`), o.code);
    if (overlay) await writeFile(path.join(dir, 'overlay.js'), overlay);
  }
  const now = await readMotion(board);
  if (now) await writeMotion(board, { ...now, stills: { ...now.stills, [id]: {
    scene: r.scene, title: r.title, at: r.at ?? 0, seq, made: Date.now(), ...(r.look && { look: r.look }), ...(r.from && { from: r.from }),
    ...(Object.keys(parts).length && { parts: Object.keys(parts) }), ...(oneoffs.size && { oneoffs: [...oneoffs.values()].map(({ code: _c, ...o }) => { void _c; return o; }) }), ...(overlay && { overlay: true }), ...(r.ref && { ref: r.ref }),
  } } });
  let compareError: string | undefined;
  const compare = ref ? await compareSheet(ref, frame.jpeg).catch(e => { compareError = (e as Error).message.split('\n')[0]; return undefined; }) : undefined;
  const playing = now?.play?.[r.scene], spans = playing ? now?.sequences[playing]?.span : undefined;
  return { asset: id, src, jpeg: frame.jpeg, nodes: r.nodes.length, ...(spans && spans.length > 1 && { shot: { key: playing!, scenes: spans.length } }), ...(compare && { compare }), ...(compareError && { compareError }), ...(Object.keys(parts).length && { parts: Object.keys(parts) }), ...(oneoffs.size && { oneoffs: [...oneoffs.keys()] }) };
}

/**
 * A still's own code made the video's: each part copy replaces the board type's code (checked, its old code kept), and
 * each one-off the video has no type of becomes a board type with its code (on a fresh board, its first parts).
 */
export async function applyStillParts(board: string, asset: string) {
  const { parts, oneoffs } = await stillCode(board, asset);
  if (!Object.keys(parts).length && !oneoffs.length) throw fail(400, `The still "${asset}" has no code of its own to apply.`);
  const done: string[] = [], added: string[] = [];
  for (const [type, code] of Object.entries(parts)) {
    try { await editTypeCode(board, { type, code }); done.push(type); }
    catch (e) { if ((e as Error).message !== 'Nothing changed.') throw fail(422, `${type}: ${(e as Error).message}${done.length ? ` (made the video's before it: ${done.join(', ')})` : ''}`); }
  }
  const motion = await readMotion(board);
  if (motion) {
    for (const o of oneoffs) {
      if (motion.components[o.type]) continue;
      const file = codeFile(o.type);
      await mkdir(path.dirname(codePath(board, file)), { recursive: true });
      await writeFile(codePath(board, file), o.code);
      motion.components[o.type] = { about: o.about, size: o.size ?? [20, 20], params: o.params ?? {}, channels: o.channels ?? { in: { kind: 'number', default: 1, about: 'how far it has come in' } as ChannelSpec }, code: { file }, made: { by: 'hand', at: Date.now() } as never };
      added.push(o.type);
    }
    if (added.length) await writeMotion(board, motion);
  }
  return { asset, parts: done, added };
}

export const hasStillCode = (board: string, asset: string) => existsSync(stillDir(board, asset));
