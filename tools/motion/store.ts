// The motion graph on disk (MG-15): kept as files in storyboards/motion/<board>/ (format 2, project-files.ts) or, on
// an older board, as storyboards/motion/<board>.json with its components' code beside it in that folder; and a
// sequence's timing solved on the board's voice, the words found as voice sync finds them (tools/voice-sync.ts).
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import vm from 'node:vm';
import { appendFile, mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { isProject, readProject, safeName, writeProject, type ClipScenes } from './project-files.ts';
import path from 'node:path';
import { KIT_CODE, KIT_DEFS } from '../../src/mg/kit.ts';
import { componentsSource } from '../../src/mg/flat.ts';
import { wordAtOf } from '../../src/mg/edit.ts';
import { isWord, solveTiming, type Timing } from '../../src/mg/time.ts';
import { resolveDefs, sequenceDefs, validate } from '../../src/mg/validate.ts';
import { transitionOf } from '../../src/storyboard/animatic.ts';
import type { PlayedScene } from '../../src/mg/playback.ts';
import { motionPreviewAt, type BoardPreview } from '../../src/storyboard/board-preview.ts';
import type { PromptPart } from '../../src/mg/sequence-prompt.ts';
import type { ComponentCode, ComponentDef, LookPatch, MotionDoc, MotionPart, MotionSceneView, MotionView, Sequence, WordRef } from '../../src/mg/types.ts';
import { narrationClipId } from '../../src/storyboard/narration.ts';
import { clipWord } from '../../src/storyboard/sync.ts';
import { durationOf, frameOf, isPause, narrationParts, type DraftClip, type StoryboardDoc } from '../../src/storyboard/types.ts';
import { DRAFT_STYLE, draftSequence } from '../../src/mg/draft.ts';
import { lint } from '../../src/mg/lint.ts';
import { alignmentWords } from '../../src/voice/alignment.ts';
import { readLibraryLook, versionOf } from '../look-library-store.ts';
import { is3d, readLook3d } from './looks3d.ts';
import { systemOf } from './systems3d.ts';
import { look3dSource, lookPatchSource, type Overlay3D } from '../../src/mg/source3d.ts';
import { STORYBOARDS_DIR, readStoryboard } from '../storyboard-store.ts';
import { alignFile, boardVoiceDir } from '../voice.ts';
import { RENDERS_DIR } from '../paths.ts';

/**
 * Where a board's motion graph is kept. A board moved to files (format 2, tools/motion/project-files.ts) keeps it in
 * its folder, storyboards/motion/<board>/, with project.json as its index; older boards keep it in one file,
 * storyboards/motion/<board>.json (motionPath), next to the folder of their parts' code. A board made now is kept as
 * files from its first write.
 */
export const motionPath = (board: string) => path.join(STORYBOARDS_DIR, 'motion', `${board}.json`);
const codeDir = (board: string) => path.join(STORYBOARDS_DIR, 'motion', board);
export const projectDir = codeDir;
/** Is the board's graph kept as files (its folder holds project.json)? */
export const keptAsFiles = (board: string) => isProject(codeDir(board));

export async function readMotion(board: string): Promise<MotionDoc | null> {
  // kept as files: a file that does not parse is an error naming it, never "no graph" (a write after would lose it)
  if (keptAsFiles(board)) return readProject(codeDir(board)) as unknown as MotionDoc | null;
  try { return JSON.parse(await readFile(motionPath(board), 'utf8')) as MotionDoc; } catch { return null; }
}
let tmpN = 0;
export async function writeMotion(board: string, motion: MotionDoc) {
  if (keptAsFiles(board) || !existsSync(motionPath(board))) {
    const doc = await readStoryboard(board).catch(() => null);
    writeProject(codeDir(board), motion as unknown as Record<string, unknown>, { clipScenes: (key, seq) => (doc ? clipScenesOf(doc, motion, key, seq as unknown as Sequence) : null) });
    return;
  }
  await mkdir(path.dirname(motionPath(board)), { recursive: true });
  // a name of its own for every write, so two writes of one process never share a temporary file
  const tmp = `${motionPath(board)}.${process.pid}.${++tmpN}.tmp`;
  await writeFile(tmp, `${JSON.stringify(motion, null, 1)}\n`);
  await rename(tmp, motionPath(board));
}
const updating = new Map<string, Promise<unknown>>();
/**
 * The board's motion graph read, changed and written as one step, after every other update of this process to the
 * same board: jobs running side by side (a chapter each, several components at once) never write over each other.
 */
export function updateMotion<T>(board: string, change: (motion: MotionDoc | null) => Promise<T> | T, write: (motion: MotionDoc | null) => MotionDoc | null = m => m): Promise<T> {
  const run = (updating.get(board) ?? Promise.resolve()).catch(() => undefined).then(async () => {
    const motion = await readMotion(board), out = await change(motion), next = write(motion);
    if (next) await writeMotion(board, next);
    return out;
  });
  updating.set(board, run);
  return run;
}
/**
 * Which scene of a shot each clip starts in, for its scene file (project-files.ts): where the voice puts it, or where
 * its layout does when the shot cannot be timed on the voice; null when the span's scenes cannot be placed (the
 * shot keeps one clips file then).
 */
function clipScenesOf(doc: StoryboardDoc, motion: MotionDoc, key: string, seq: Sequence): ClipScenes | null {
  try {
    const scenes = spanOf(doc, seq).map(x => ({ scene: x.scene.id, at: x.at }));
    let starts: Map<string, [number, number]>;
    try { starts = timingOf(doc, motion, key).solved; } catch { starts = solveTiming(seq).laid; }
    const of = new Map<string, string>();
    for (const c of seq.clips) {
      const t = starts.get(c.id)?.[0];
      if (t !== undefined) of.set(c.id, [...scenes].reverse().find(x => x.at <= t + 1e-6)?.scene ?? scenes[0].scene);
    }
    return { scenes, of };
  } catch { return null; }
}

/**
 * A part's code. Kept in one file, or in a folder of files (its code.file ends in "/"): the folder's .js files are
 * joined in name order into the one source the engine compiles, each after a "//# file: <name>" line (a folder of one
 * file reads as that file, with no such line). Written back, the text is split at those lines into its files again;
 * a text with none of them replaces the folder's files with one, <folder>.js.
 */
export const PART_FILE_LINE = /^\/\/# file: ([\w.@-]+\.js)[ \t]*$/;
const isFolderFile = (abs: string) => abs.endsWith('/') || abs.endsWith(path.sep) || (existsSync(abs) && statSync(abs).isDirectory());
async function readFolderCode(dir: string): Promise<string> {
  const names = (await readdir(dir)).filter(n => n.endsWith('.js') && !n.startsWith('.')).sort();
  if (!names.length) throw Object.assign(new Error(`${dir} holds no .js files.`), { code: 'ENOENT' });
  const texts = await Promise.all(names.map(n => readFile(path.join(dir, n), 'utf8')));
  if (names.length === 1) return texts[0];
  return names.map((n, i) => `//# file: ${n}\n${texts[i].endsWith('\n') ? texts[i] : `${texts[i]}\n`}`).join('');
}
async function writeFolderCode(dir: string, text: string) {
  const parts = new Map<string, string>(), lines = text.split('\n');
  let name = '', at: string[] = [];
  const flush = () => { if (name) parts.set(name, at.join('\n').replace(/\n*$/, '\n')); else if (at.join('').trim()) parts.set('', at.join('\n')); };
  for (const l of lines) { const m = PART_FILE_LINE.exec(l); if (m) { flush(); name = m[1]; at = []; } else at.push(l); }
  flush();
  // no file lines at all: the whole text is one file; text before the first file line goes at the head of that file
  const one = parts.size === 1 && parts.has('');
  if (one) { parts.clear(); parts.set(`${path.basename(dir.replace(/[/\\]+$/, ''))}.js`, text); }
  else if (parts.has('')) { const head = parts.get('')!, first = [...parts.keys()].find(k => k)!; parts.delete(''); parts.set(first, `${head}\n${parts.get(first)}`); }
  await mkdir(dir, { recursive: true });
  const have = (await readdir(dir)).filter(n => n.endsWith('.js'));
  for (const [n, t] of parts) { const f = path.join(dir, n); if (!existsSync(f) || await readFile(f, 'utf8') !== t) await writeFile(f, t); }
  for (const n of have) if (!parts.has(n)) await rm(path.join(dir, n), { force: true });
}
export async function readCode(board: string, file: string): Promise<string> {
  return codeOfFile(codePath(board, file));
}
/** A part's code wherever it is set out: a file, or a folder of files read as one. */
export async function codeOfFile(abs: string): Promise<string> {
  return isFolderFile(abs) ? readFolderCode(abs) : readFile(abs, 'utf8');
}
export async function writeCode(board: string, file: string, text: string) {
  const abs = codePath(board, file);
  if (isFolderFile(abs)) return writeFolderCode(abs, text);
  await mkdir(path.dirname(abs), { recursive: true });
  await writeFile(abs, text);
}

/**
 * Whether a part's code parses, as the engine compiles it (a function body; a
 * leading export dropped), and where it does not: the line in the code, and in a part kept in several files, the file
 * and its line ("60-update.js:12").
 */
const parsedOk = new Map<string, string | null>();
export function codeProblem(code: string): string | null {
  const h = createHash('sha1').update(code).digest('hex');
  if (parsedOk.has(h)) return parsedOk.get(h)!;
  let out: string | null = null;
  try { new vm.Script(`(function () {\n${code.replace(/^export\s+(?=(async\s+)?function|const|let|class)/gm, '')}\n})`, { filename: 'part.js' }); }
  catch (e) {
    const err = e as Error, at = /part\.js:(\d+)/.exec(err.stack ?? ''), line = at ? Number(at[1]) - 1 : 0;
    out = `${err.name}: ${err.message}${line ? ` at ${whereInPart(code, line)}` : ''}`;
  }
  if (parsedOk.size > 2000) parsedOk.clear();
  parsedOk.set(h, out);
  return out;
}
/** A line of a part's code as its files have it: "60-update.js:12" in a part kept in several files, else "line 12". */
export function whereInPart(code: string, line: number): string {
  const lines = code.split('\n');
  for (let i = Math.min(line, lines.length) - 1; i >= 0; i--) {
    const m = PART_FILE_LINE.exec(lines[i]);
    if (m) return `${m[1]}:${line - i - 1}`;
  }
  return `line ${line}`;
}
/**
 * The code a part is drawn with: its code as kept, or, while that does not parse (a file half-changed, an edit that
 * broke it), the last code of it that did, so the scenes that place it keep playing. Which parts fall back, and why,
 * is in codeFallbacks(board) (said with frames and checks).
 */
const fallbacks = new Map<string, Map<string, string>>();
export const codeFallbacks = (board: string) => [...(fallbacks.get(board) ?? new Map<string, string>()).entries()].map(([type, why]) => `${type}: ${why}; drawn with its last good code`);
async function goodCode(board: string, type: string, file: string, code: string): Promise<string> {
  const kept = path.join(RENDERS_DIR, 'good-code', board, `${file.replace(/\/$/, '')}${file.endsWith('/') ? '.joined.js' : ''}`);
  const problem = codeProblem(code), mine = fallbacks.get(board) ?? new Map<string, string>();
  fallbacks.set(board, mine);
  if (!problem) {
    mine.delete(type);
    if (await readFile(kept, 'utf8').catch(() => null) !== code) { await mkdir(path.dirname(kept), { recursive: true }); await writeFile(kept, code); }
    return code;
  }
  const good = await readFile(kept, 'utf8').catch(() => null);
  if (good === null) return code;
  mine.set(type, problem);
  return good;
}

/**
 * A file of the motion store as a change keeps it, to put back on undo: the board's graph as one JSON text at
 * motionPath even when it is kept as files (the same text for the same graph), any other file as it is on disk.
 */
const graphBoardOf = (file: string) => {
  const name = path.basename(file, '.json');
  return path.dirname(path.resolve(file)) === path.join(STORYBOARDS_DIR, 'motion') && file.endsWith('.json') && !name.includes('.') && keptAsFiles(name) ? name : null;
};
export async function readMotionFile(file: string): Promise<string | null> {
  const board = graphBoardOf(file);
  if (board) { const m = await readMotion(board); return m ? `${JSON.stringify(m, null, 1)}\n` : null; }
  if (isFolderFile(file)) return readFolderCode(file).catch(() => null);
  return existsSync(file) ? readFile(file, 'utf8') : null;
}
export async function writeMotionFile(file: string, text: string | null) {
  const board = graphBoardOf(file);
  if (board) { if (text !== null) await updateMotion(board, () => undefined, () => JSON.parse(text) as MotionDoc); return; }
  if (isFolderFile(file)) { if (text === null) await rm(file, { recursive: true, force: true }); else await writeFolderCode(file, text); return; }
  if (text === null) await rm(file, { force: true });
  else { await mkdir(path.dirname(file), { recursive: true }); await writeFile(file, text); }
}
/** Every op kept on a board's graph, one JSON line each, with what undoes it (MG-15: revisions log ops, not copies). */
export const opsLogPath = (board: string) => path.join(STORYBOARDS_DIR, 'motion', `${board}.ops.jsonl`);
export async function logOps(board: string, entry: { key: string; by: 'hand' | 'model'; ops: unknown[]; inverse: unknown[] }) {
  await appendFile(opsLogPath(board), `${JSON.stringify({ at: Date.now(), ...entry })}\n`);
}
/** The sequence kept under a key: a scene's id, or "<scene>@<take>". */
function sequenceAt(motion: MotionDoc | null, key: string) {
  const seq = motion?.sequences[key];
  if (!seq) throw Object.assign(new Error(`No motion graph "${key}".`), { status: 404 });
  return seq;
}

/**
 * Every component a board's graph can place, the kit's and the board's, and the code of those the component job has
 * written in its look (a variant's names its base; a component made of parts needs none).
 */
export async function componentsOf(board: string, motion: MotionDoc): Promise<{ defs: Record<string, ComponentDef>; codes: ComponentCode[] }> {
  const own = Object.entries(motion.components).map(([type, { code, ...def }]) => ({ def: { type, ...def } as ComponentDef, code }));
  const codes = await Promise.all(own.filter(o => o.code).map(async ({ def, code }) =>
    ({ type: def.type, base: def.extends, uses: code!.uses, code: await goodCode(board, def.type, code!.file, await readCode(board, code!.file)) })));
  return { defs: { ...KIT_DEFS, ...Object.fromEntries(own.map(o => [o.def.type, o.def])) }, codes: [...KIT_CODE, ...codes] };
}

/**
 * The code a sequence's components draw with: the board's, less the types the sequence defines for itself, and those
 * of its own types whose code is written (key: a scene's id, or "<scene>@<take>").
 */
export async function codesFor(board: string, motion: MotionDoc, key: string): Promise<ComponentCode[]> {
  const seq = sequenceAt(motion, key), own = seq.components ?? {};
  const local = await Promise.all(Object.entries(own).filter(([, d]) => d.code).map(async ([type, d]) =>
    ({ type, base: d.extends, uses: d.code!.uses, code: await goodCode(board, `${key}/${type}`, d.code!.file, await readCode(board, d.code!.file)) })));
  // Only the types the sequence places, with what they are built on: a board that mixes 2D and 3D keeps each
  // dimension's code apart (a 2D scene never compiles a 3D type's build, nor a 3D world a 2D type's draw).
  const { defs, codes } = await componentsOf(board, motion), all = resolveDefs(sequenceDefs(defs, seq)), need = new Set<string>();
  const add = (t: string) => { if (need.has(t)) return; need.add(t); const d = all[t]; if (d?.extends) add(d.extends); for (const p of d?.parts ?? []) add(p.type); };
  for (const n of seq.instances) add(n.type);
  return [...codes.filter(k => !(k.type in own) && (k.type in KIT_DEFS || need.has(k.type))), ...local];
}
/**
 * Where a new type's code is kept, in the board's folder: a board part's in parts/<type>/ (its description's folder,
 * on a board kept as files), a take's own in takes/<key>/ beside its take. The file a part's code is in is what its
 * code.file says, so code kept before stays where it is.
 */
export function codeFile(type: string, key?: string) {
  const name = safeName(type);
  return key ? `takes/${safeName(key)}/${name}.js` : `parts/${name}/${name}.js`;
}
/** Where a take's overlay is kept when it has none yet. */
export const overlayFile = (key: string) => `takes/${safeName(key)}/overlay.js`;
export const codePath = (board: string, file: string) => path.join(codeDir(board), file);

/** A traced vector's file (tools/motion/vectors.ts): its size as traced, and its shapes in stacking order with the part each is on. */
export interface VectorFile { size: [number, number]; scale: number; paths: { d: string; fill: string; box: [number, number, number, number]; area: number; part?: string }[] }
const vectorCache = new Map<string, { at: number; code: string }>();
/**
 * The board's vectors as code for the kit's vec(), one shared entry each ("__vec:<name>": its size, its parts' joints,
 * its shapes): componentsSource puts in only those a component's code names.
 */
export async function vectorData(board: string, motion: MotionDoc): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  for (const [name, v] of Object.entries(motion.vectors ?? {})) {
    const key = `${board}/${name}`, hit = vectorCache.get(key);
    if (hit?.at === v.at) { out[`__vec:${name}`] = hit.code; continue; }
    const data = await readFile(codePath(board, v.file), 'utf8').then(t => JSON.parse(t) as VectorFile, () => null);
    if (!data) continue;
    const parts = Object.entries(v.parts ?? {}), index = new Map(parts.map(([n], i) => [n, i])), [w, h] = data.size;
    const compact = { s: data.size, j: parts.map(([n, p]) => [n, Math.round(p.joint[0] * w * 10) / 10, Math.round(p.joint[1] * h * 10) / 10, p.parent ? index.get(p.parent)! : -1]), p: data.paths.map(q => [q.d, q.fill, q.part ? index.get(q.part) ?? -1 : -1]) };
    const code = `__VEC[${JSON.stringify(name)}] = ${JSON.stringify(compact)};`;
    vectorCache.set(key, { at: v.at, code });
    out[`__vec:${name}`] = code;
  }
  return out;
}

/** The look's code the components run in: its style with the board's turn of it, and the shared kits they may use (a library look has none). */
export async function lookCodeOf(doc: StoryboardDoc, motion: MotionDoc, dim?: '3d'): Promise<{ style: string; shared: Record<string, string>; labels?: string }> {
  // a 3D scene of a board that mixes 2D and 3D: the board's 3D look
  if (dim === '3d' && motion.look3d && !is3d(motion)) { const l = await readLook3d(motion.look3d.library); return { style: l.style + await systemOf(motion.look3d) + lookPatchSource(motion.lookPatch) + lookPatchSource(motion.lookKnobs), shared: {}, labels: l.labels }; }
  if (typeof motion.look === 'string') {
    const look = doc.looks2d?.find(l => l.id === motion.look);
    if (!look) throw new Error(`"${doc.title}" has no look ${motion.look}.`);
    return { style: withTurn(look.style, motion.lookPatch), shared: { ...Object.fromEntries(Object.entries(look.shared ?? {}).map(([id, k]) => [id, k.code])), ...await vectorData(doc.id, motion) } };
  }
  // (a 3D look may name a design system, library/systems3d: its code between the look's and the board's turn)
  if (motion.look.dim === '3d') { const l = await readLook3d(motion.look.library); return { style: l.style + await systemOf(motion.look) + lookPatchSource(motion.lookPatch) + lookPatchSource(motion.lookKnobs), shared: {}, labels: l.labels }; }
  const { library, version } = motion.look, style = versionOf(await readLibraryLook(library), version).sketch?.style;
  if (!style) throw new Error(`The library look ${library} ${version} has no style drawn.`);
  // the board's turn of it: its palette, and its code, where the helpers the board owns are put anew
  return { style: withTurn(style, motion.lookPatch), shared: await vectorData(doc.id, motion) };
}

/**
 * A 2D look's code with the board's turn after it. A turn that writes its own /* RECIPE *\/ or /* FINISH *\/ says how the
 * look is drawn now: the look's own block is left out, so whoever reads the code (a part's writer, the chat) follows the turn's.
 */
export function withTurn(style: string, patch?: LookPatch | null): string {
  const code = patch?.code ?? '';
  for (const block of ['RECIPE', 'FINISH']) if (new RegExp(`/\\*\\s*${block}\\b`).test(code)) style = style.replace(new RegExp(`/\\*\\s*${block}\\b[\\s\\S]*?\\*/\\n?`), '');
  return style + lookPatchSource(patch);
}

/**
 * A 3D scene's look as it draws: the board's look with its turn, then the scene's own turn (and, in a span, its
 * turn for `sceneId`) and any `extra` (a still trying one); and the scene's canvas overlay, if it has one, on the take's
 * clock with its scenes' times and words.
 */
export async function scene3dLook(doc: StoryboardDoc, motion: MotionDoc, seq: Sequence, extra?: LookPatch | null, sceneId?: string): Promise<{ style: string; labels?: string; overlay?: Overlay3D }> {
  const look = await lookCodeOf(doc, motion, '3d');
  const code = seq.overlay ? await readFile(codePath(doc.id, seq.overlay.file), 'utf8').catch(() => '') : '';
  return { style: look.style + lookPatchSource(seq.look) + lookPatchSource(sceneId ? seq.looks?.[sceneId] : undefined) + lookPatchSource(extra), labels: look.labels, ...(code.trim() && { overlay: overlayOf(doc, seq, code) }) };
}

/** An overlay's code with the take's length, its scenes' [start, end] and their words, on the take's clock. */
export function overlayOf(doc: StoryboardDoc, seq: Sequence, code: string): Overlay3D {
  let span: ReturnType<typeof spanOf>;
  try { span = spanOf(doc, seq); } catch { return { code, d: seq.length }; }
  const words = takeWords(doc, seq);
  return {
    code, d: spanLength(span),
    scenes: Object.fromEntries(span.map(x => [x.scene.id, [x.at, ms(x.at + durationOf(x.scene))]])),
    words: Object.fromEntries(span.map(x => [x.scene.id, words.filter(p => (p.scene ?? seq.scene) === x.scene.id).flatMap(p => p.words.map(w => [w.text, w.start] as [string, number]))])),
  };
}

/**
 * The scenes a take plays through, each with where it starts on the take's clock: its span (a shot with no cuts,
 * MG-23), scenes that follow each other in the video, or its one scene.
 */
export function spanOf(doc: StoryboardDoc, seq: Sequence): { scene: StoryboardDoc['scenes'][number]; at: number }[] {
  const ids = seq.span ?? [seq.scene], i0 = doc.scenes.findIndex(s => s.id === ids[0]);
  if (i0 < 0) throw new Error(`"${doc.title}" has no scene "${ids[0]}".`);
  ids.forEach((id, k) => {
    if (doc.scenes[i0 + k]?.id !== id) throw new Error(`its span runs ${ids.join(', ')}, which do not follow each other in the video: after ${ids[k - 1]} comes ${doc.scenes[i0 + k]?.id ?? 'nothing'}.`);
  });
  const t0 = doc.scenes[i0].start;
  return ids.map((_, k) => ({ scene: doc.scenes[i0 + k], at: ms(doc.scenes[i0 + k].start - t0) }));
}
/** How long a take plays: its scene's length, or its span's, from the first's start to the last's end. */
const spanLength = (span: ReturnType<typeof spanOf>) => ms(span.at(-1)!.at + durationOf(span.at(-1)!.scene));

/** A take's voice on its clock: its scene's sentences, or each of its span's, moved to where its scene starts and named by it. */
export function takeWords(doc: StoryboardDoc, seq: Sequence): MotionPart[] {
  if (!seq.span) return voiceWords(doc, seq.scene);
  return spanOf(doc, seq).flatMap(({ scene, at }) => voiceWords(doc, scene.id).map(p => ({
    ...p, scene: scene.id, start: ms(p.start + at), end: ms(p.end + at), words: p.words.map(w => ({ ...w, start: ms(w.start + at), end: ms(w.end + at) })),
  })));
}
/** The voice time a take's word refs land on (a span's in any of its scenes), on the take's clock. */
export const takeWordAt = (doc: StoryboardDoc, seq: Sequence) => wordAtOf(takeWords(doc, seq), doc.voice?.numbers ?? true);
/** How long a take plays on the voice, and where its words are: what its clips are solved on. */
export function takeVoice(doc: StoryboardDoc, seq: Sequence): { duration: number; wordAt: (ref: WordRef) => number | null; voiced: boolean } {
  const span = spanOf(doc, seq);
  return { duration: spanLength(span), wordAt: takeWordAt(doc, seq), voiced: span.every(x => !!x.scene.voiceTiming) };
}

/** The voice time a word ref's moment lands on in a scene: its word's start in its part, less the lead (VS-05). */
export function wordAtIn(doc: StoryboardDoc, sceneId: string): (ref: WordRef) => number | null {
  if (!doc.scenes.some(s => s.id === sceneId)) throw new Error(`"${doc.title}" has no scene "${sceneId}".`);
  // from the words the workspace is sent, as the page finds them, so a clip dropped plays where it was seen
  return wordAtOf(voiceWords(doc, sceneId), doc.voice?.numbers ?? true);
}

/** A sequence's clips on its scene's voice as it is now (key: the scene's id, or "<scene>@<take>"). */
export function timingOf(doc: StoryboardDoc, motion: MotionDoc, key: string): Timing {
  const seq = sequenceAt(motion, key), { voiced, ...env } = takeVoice(doc, seq);
  return solveTiming(seq, voiced ? env : undefined);
}

/** A scene's sentences on its voice, each with its words' times in scene seconds where its clip is aligned. */
export function voiceWords(doc: StoryboardDoc, sceneId: string): MotionPart[] {
  const scene = doc.scenes.find(s => s.id === sceneId);
  return (scene?.voiceTiming?.parts ?? []).map(p => {
    const n = scene!.narration.find(x => x.id === p.id);
    if (!n || isPause(n)) return { id: p.id, start: p.start, end: p.end, pause: n && isPause(n) ? n.pause : '', words: [] };
    const file = path.join(boardVoiceDir(doc.id), alignFile(narrationClipId(sceneId, p.id)));
    const words = existsSync(file) ? alignmentWords(JSON.parse(readFileSync(file, 'utf8'))) : [];
    return { id: p.id, start: p.start, end: p.end, say: n.say, words: words.map(w => ({ text: w.text, start: ms(p.start + w.start), end: ms(p.start + w.end) })) };
  });
}
const ms = (v: number) => Math.round(v * 1000) / 1000;

/** Everything the Motion graph workspace shows of a board: its components, and each scene's graph on its voice. */
export async function motionView(doc: StoryboardDoc): Promise<MotionView> {
  const motion = await readMotion(doc.id);
  if (!motion) return { look: null, defs: {}, coded: [], scenes: [] };
  const { defs, codes } = await componentsOf(doc.id, motion);
  const look = typeof motion.look === 'string' ? doc.looks2d?.find(l => l.id === motion.look)?.name ?? motion.look
    : motion.look.dim === '3d' ? `${(await readLook3d(motion.look.library).catch(() => null))?.name ?? motion.look.library} (3D)` : `${(await readLibraryLook(motion.look.library).catch(() => null))?.name ?? motion.look.library} ${motion.look.version}`;
  const scenes = Object.keys(motion.sequences).flatMap(key => sceneView(doc, motion, key, defs, codes) ?? []);
  const stills = Object.entries(motion.stills ?? {}).map(([asset, st]) => ({ asset, scene: st.scene, title: st.title, at: st.at, made: st.made, look: !!st.look, parts: st.parts ?? [], oneoffs: (st.oneoffs ?? []).map(o => o.type), overlay: !!st.overlay, src: doc.assets?.find(a => a.id === asset)?.file?.src ?? null }));
  return { look, defs: resolveDefs(defs), coded: codes.map(k => k.type), scenes: scenes.sort((a, b) => a.index - b.index || a.key.localeCompare(b.key)), play: motion.play ?? {}, stills, lookTurn: motion.lookPatch?.name ?? (motion.lookPatch ? 'by hand' : null) };
}

/**
 * The takes chosen to play in the video, for every player (src/mg/playback.ts): each solved on its voice, with the
 * look's components compiled for its scene. One with errors is left out, and says why: its scene plays as before.
 */
export async function motionPlay(doc: StoryboardDoc): Promise<{ scenes: PlayedScene[]; left: { scene: string; key: string; why: string }[] }> {
  const motion = await readMotion(doc.id), scenes: PlayedScene[] = [], left: { scene: string; key: string; why: string }[] = [];
  // A board planned as a graph plays every scene no take plays as its draft, at once (MG-20).
  if (doc.plan === 'graph') for (const s of doc.scenes) {
    if (motion?.play?.[s.id] || !s.draft) continue;
    try { scenes.push(draftPlayed(doc, s.id)); } catch (e) { left.push({ scene: s.id, key: `${s.id}@draft`, why: `draft: ${(e as Error).message}` }); }
  }
  if (!motion?.play) return { scenes, left };
  const { defs, codes } = await componentsOf(doc.id, motion), resolved = resolveDefs(defs);
  for (const [scene, key] of Object.entries(motion.play)) {
    const played = await playedTake(doc, motion, scene, key, defs, codes, resolved);
    if ('why' in played) left.push({ scene, key, why: played.why }); else scenes.push(played);
  }
  return { scenes, left };
}

/**
 * One scene's chosen take as it plays, or why it does not. A scene of a span plays the shot from where it starts in
 * it, opening on a cut (the frame the scene before ended on); only the span's first opens on the take's transition.
 */
async function playedTake(doc: StoryboardDoc, motion: MotionDoc, scene: string, key: string, defs: Record<string, ComponentDef>, codes: ComponentCode[], resolved = resolveDefs(defs)): Promise<PlayedScene | { why: string }> {
  const view = motion.sequences[key] ? sceneView(doc, motion, key, defs, codes) : null;
  const error = view ? view.problems.find(p => p.level === 'error') : { where: key, message: 'there is no such take' };
  if (!view || error) return { why: `${error!.where}: ${error!.message}` };
  const at = view.seq.span && spanOf(doc, view.seq).find(x => x.scene.id === scene);
  if (view.seq.span && !at) return { why: `${key} does not play through ${scene} (its span)` };
  const first = !at || at.at === 0;
  return { scene, key, duration: view.duration, seq: view.seq, laid: view.laid, solved: view.solved, defs: resolved, source: (await motionSource(doc, key, scene)).source, parts: view.parts, numbers: doc.voice?.numbers ?? true,
    transition: first ? view.seq.transition ?? transitionOf(doc.scenes.find(s => s.id === scene)!) : 'cut',
    ...(at && { span: { offset: at.at, length: durationOf(at.scene) } }), ...(doc.frame && { frame: frameOf(doc) }) };
}

/** The frame the storyboards list shows of a board the motion graph plays (src/storyboard/board-preview.ts), or null. */
export async function motionPreview(doc: StoryboardDoc): Promise<BoardPreview | null> {
  const motion = await readMotion(doc.id), at = motion && motionPreviewAt(doc, motion.play);
  if (!motion || !at) return null;
  const { defs, codes } = await componentsOf(doc.id, motion);
  const played = await playedTake(doc, motion, at.scene, at.key, defs, codes);
  return 'why' in played ? null : { motion: played, assets: doc.assets, s: at.s, d: at.d };
}

/**
 * A scene's draft as a played scene: the planner's nodes as placeholders in the plain draft style, each clip on the
 * time its word is spoken where the voice is aligned, else where the plan's estimate puts it.
 */
export function draftPlayed(doc: StoryboardDoc, sceneId: string): PlayedScene {
  const scene = doc.scenes.find(s => s.id === sceneId);
  if (!scene?.draft) throw new Error(`"${sceneId}" has no draft.`);
  const wordAt = wordAtIn(doc, sceneId), voice = voiceWords(doc, sceneId);
  const timeOf = (c: DraftClip) => {
    const item = scene.narration.find(n => n.id === c.part);
    if (!item) return null;
    if (isPause(item)) { const p = voice.find(v => v.id === c.part); return p ? p.start + (p.end - p.start) * .15 : null; }
    const said = item.say.split(/\s+/).filter(Boolean)[c.word] ?? '';
    return wordAt({ part: c.part, word: c.word, said, ...(c.end && { edge: 'end' as const }), by: 'model', at: 0 });
  };
  const seq = draftSequence(scene, { entities: doc.entities, timeOf, ...(doc.frame && { frame: frameOf(doc) }) }), defs = resolveDefs(KIT_DEFS);
  const problem = validate(seq, KIT_DEFS).find(p => p.level === 'error');
  if (problem) throw new Error(`${problem.where}: ${problem.message}`);
  const timing = solveTiming(seq);
  return {
    scene: sceneId, key: `${sceneId}@draft`, duration: durationOf(scene), seq, laid: [...timing.laid], solved: [...timing.solved], defs,
    source: componentsSource(DRAFT_STYLE, KIT_CODE, {}, transitionOf(scene)), parts: voice, numbers: doc.voice?.numbers ?? true, transition: transitionOf(scene),
    ...(doc.frame && { frame: frameOf(doc) }),
  };
}

/** One sequence as the workspace shows it: solved on its voice, with its problems, the types with code and their sheets. */
export function sceneView(doc: StoryboardDoc, motion: MotionDoc, key: string, defs: Record<string, ComponentDef>, codes: ComponentCode[]): MotionSceneView | null {
  const seq = sequenceAt(motion, key), scene = doc.scenes.find(s => s.id === seq.scene);
  if (!scene) return null;
  const problems = validate(seq, defs);
  let span: ReturnType<typeof spanOf> = [{ scene, at: 0 }];
  try { span = spanOf(doc, seq); } catch (e) { problems.push({ level: 'error', where: 'span', message: (e as Error).message }); }
  const spanned = span.length === (seq.span?.length ?? 1), duration = spanLength(span), parts = spanned ? takeWords(doc, seq) : voiceWords(doc, seq.scene);
  let timing: Timing | null = null;
  try { timing = timingOf(doc, motion, key); } catch (e) { problems.push({ level: 'error', where: 'timing', message: (e as Error).message }); }
  const wordAt = wordAtOf(parts, doc.voice?.numbers ?? true);
  const anchors = Object.fromEntries(seq.clips.flatMap(c => isWord(c.start) ? [[c.id, wordAt(c.start)]] : []));
  for (const [id, a] of Object.entries(anchors)) if (a === null) problems.push({ level: 'warning', where: `clip ${id}`, message: 'its word is not found in the voice: it plays where it is laid out.' });
  for (const d of timing?.dropped ?? []) problems.push({ level: 'warning', where: `moment ${d.moment}`, message: `left its word: ${d.why}.` });
  // what the checks that need no model see (MG-21): off the frame, words over words, the voice over a still frame
  if (timing && !problems.some(p => p.level === 'error')) {
    const spoken = parts.filter(p => p.say), speech: [number, number] | undefined = spoken.length ? [spoken[0].words[0]?.start ?? spoken[0].start, spoken.at(-1)!.end] : undefined;
    try { problems.push(...lint(seq, { timing, defs, duration, speech, frame: frameOf(doc) })); } catch { /* a frame that cannot be evaluated is validate's to say */ }
  }
  const own = seq.components ?? {};
  const coded = [...codes.map(k => k.type).filter(t => !(t in own)), ...Object.keys(own).filter(t => own[t].code)];
  const sheets = Object.fromEntries([...new Set(seq.instances.map(n => n.type))].flatMap(t => {
    const where = t in own ? key : undefined;
    return existsSync(sheetFile(doc.id, t, where)) ? [[t, `${sheetUrl(doc.id, t, where)}?v=${Math.round(statSync(sheetFile(doc.id, t, where)).mtimeMs)}`]] : [];
  }));
  return { coded, sheets,
    key, scene: seq.scene, index: doc.scenes.indexOf(scene), title: span.length > 1 ? `${scene.title} → ${span.at(-1)!.scene.title} (one shot, ${span.length} scenes)` : scene.title, duration, seq, problems, anchors,
    laid: timing ? [...timing.laid] : [], solved: timing ? [...timing.solved] : [], dropped: timing?.dropped ?? [], parts,
  };
}

/** The look's components compiled for one scene (its transition in), to draw it in full; and the types with no code yet. */
export async function motionSource(doc: StoryboardDoc, key: string, sceneId?: string, instead?: { type: string; code: string }): Promise<{ source: string; missing: string[] }> {
  const motion = await readMotion(doc.id), seq = sequenceAt(motion, key), scene = doc.scenes.find(s => s.id === seq.scene);
  if (!scene) throw Object.assign(new Error(`"${doc.title}" has no scene "${seq.scene}".`), { status: 404 });
  const { defs } = await componentsOf(doc.id, motion!), look = await lookCodeOf(doc, motion!, seq.dim), resolved = resolveDefs(sequenceDefs(defs, seq));
  // A type the sequence defines for itself draws with its own code, never a board type's of the same name. `instead`: one
  // type drawn with another version of its code (the studio's filmstrip), the rest as they are.
  const codes = (await codesFor(doc.id, motion!, key)).map(k => instead && k.type === instead.type ? { ...k, code: instead.code } : k), coded = new Set(codes.map(k => k.type));
  const missing = [...new Set(seq.instances.map(n => n.type))].filter(t => !coded.has(t) && !resolved[t]?.parts && t !== 'camera');
  // a 3D world compiles its components in the 3D look, without the 2D kit's code (its group is built in)
  if (seq.dim === '3d' || is3d(motion!)) {
    const l3 = await scene3dLook(doc, motion!, seq, null, sceneId);
    return { source: look3dSource(l3.style, codes.filter(k => !(k.type in KIT_DEFS)), l3.labels, l3.overlay), missing: missing.filter(t => t !== 'group') };
  }
  return { source: componentsSource(look.style, codes, look.shared, seq.transition ?? transitionOf(scene)), missing };
}

/** A scene's sentences with their words numbered as anchors count them (on the text's spaces), each with its voice time. */
export function sayWords(doc: StoryboardDoc, sceneId: string): PromptPart[] {
  const scene = doc.scenes.find(s => s.id === sceneId);
  // A scene not voiced yet: its sentences where the plan's estimate puts them, their words with no time (MG-20: a
  // draft is completed before its voice is made); the take is solved onto the voice once there is one.
  if (scene && !scene.voiceTiming) {
    const d = durationOf(scene);
    return narrationParts(scene).map(p => {
      const n = scene.narration.find(x => x.id === p.id)!, start = ms(p.a * d), end = ms(p.b * d);
      return isPause(n) ? { id: p.id, start, end, pause: n.pause, words: [] }
        : { id: p.id, start, end, say: n.say, words: n.say.split(/\s+/).filter(Boolean).map((text, i) => ({ i, text, t: null })) };
    });
  }
  return (scene?.voiceTiming?.parts ?? []).map(p => {
    const n = scene!.narration.find(x => x.id === p.id);
    if (!n || isPause(n)) return { id: p.id, start: p.start, end: p.end, pause: n && isPause(n) ? n.pause : '', words: [] };
    const file = path.join(boardVoiceDir(doc.id), alignFile(narrationClipId(sceneId, p.id)));
    const spoken = existsSync(file) ? alignmentWords(JSON.parse(readFileSync(file, 'utf8'))) : [];
    return {
      id: p.id, start: p.start, end: p.end, say: n.say,
      words: n.say.split(/\s+/).filter(Boolean).map((text, i) => {
        const w = spoken[Math.min(clipWord(n.say, i, doc.voice?.numbers ?? true), spoken.length - 1)];
        return { i, text, t: w ? ms(p.start + w.start) : null };
      }),
    };
  });
}

/** Where a type's specimen sheet is kept, and the path pages load it from (a sequence's own type under its key). */
export const sheetFile = (board: string, type: string, key?: string) => path.join(RENDERS_DIR, 'mg-components', board, key ?? '_board', `${type.replace(/[^\w.-]+/g, '-')}.png`);
// (Vite serves files by their path as written: "@" stays as it is, "%40" would not be found)
export const sheetUrl = (board: string, type: string, key?: string) => `/renders/mg-components/${encodeURIComponent(board)}/${encodeURIComponent(key ?? '_board').replace(/%40/g, '@')}/${encodeURIComponent(type.replace(/[^\w.-]+/g, '-'))}.png`;
