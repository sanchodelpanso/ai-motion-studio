// The sequence agent (docs/motion-graph-plan.md, MG-13): one call writes a scene of the storyboard as a motion graph
// (src/mg/sequence-prompt.ts); the graph is checked (validate, every anchor on the word it names, the clips solved on
// the voice) and sent back with what is wrong, at most REPAIRS times. It is kept as a take beside the scene,
// "<scene>@<take>", so the Motion graph workspace shows it next to any other; nothing else of the board changes.
import { addSpend, type Spend } from '../../src/agents/spend.ts';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { engineClient } from '../engine-client.ts';
import { is3d, readLook3d } from './looks3d.ts';
import { STILLS_DIR } from '../stills-store.ts';
import { evaluate } from '../../src/mg/evaluate.ts';
import { readSequenceReply, sequencePrompt, type PromptPart } from '../../src/mg/sequence-prompt.ts';
import { isWord, solveTiming } from '../../src/mg/time.ts';
import type { ComponentDef, LayerState, MotionDoc, Sequence, View } from '../../src/mg/types.ts';
import { sequenceDefs, validate, type Problem } from '../../src/mg/validate.ts';
import { extractJson } from '../../src/storyboard/generate.ts';
import { durationOf } from '../../src/storyboard/types.ts';
import { readLibraryLook, versionOf } from '../look-library-store.ts';
import { readStoryboard } from '../storyboard-store.ts';
import { componentsOf, readMotion, sayWords, timingOf, wordAtIn, writeMotion } from './store.ts';
import type { ChatMessage } from '../../src/agents/ollama.ts';
import type { StoryboardDoc } from '../../src/storyboard/types.ts';

/** Sends back a graph with errors, at most this many times. */
const REPAIRS = 2;

export interface SequenceRequest {
  board: string; scene: string;
  /** The take's name; left out, the next "agent-<n>". */
  take?: string;
  /** Without the board's component types: the agent names every type itself. */
  fresh?: boolean;
  /** The graph of the scene before, to carry on from: left out, the scene before's take of the same name, else its own graph. */
  after?: string;
  /** The look, for a board with no motion graph yet. */
  look?: { library: string; version: string };
  engine?: string; model?: string; effort?: string;
}

const bare = (w: string) => w.toLowerCase().replace(/[^\p{L}\p{N}']+/gu, '');

/** What is wrong with a sequence for its scene: validation, and every word start on the word it names. */
function problemsOf(seq: Sequence, defs: Parameters<typeof validate>[1], parts: PromptPart[], wordAt: ReturnType<typeof wordAtIn>, duration: number, offered: boolean): Problem[] {
  const out = validate(seq, defs);
  if (offered) for (const t of Object.keys(seq.components ?? {})) if (t in defs) out.push({ level: 'error', where: `type ${t}`, message: 'the video already has a type of that name: place that one, or extend it under a new name.' });
  for (const c of seq.clips) {
    const ref = c.start;
    if (!ref || !isWord(ref)) continue;
    const p = parts.find(x => x.id === ref.part), w = p?.words.find(x => x.i === ref.word);
    if (!p) out.push({ level: 'error', where: `clip ${c.id}`, message: `starts on part "${ref.part}", which is not a part of this scene's narration.` });
    else if (!w) out.push({ level: 'error', where: `clip ${c.id}`, message: `starts on word ${ref.word} of part ${p.id}, which has words 0–${p.words.length - 1}.` });
    else if (bare(w.text) !== bare(ref.said)) out.push({ level: 'error', where: `clip ${c.id}`, message: `starts on word ${w.i} of part ${p.id} as "${ref.said}", but word ${w.i} is "${w.text}".` });
    else if (wordAt(ref) === null) out.push({ level: 'warning', where: `clip ${c.id}`, message: 'its word has no time in the voice yet.' });
  }
  // Every node shows where it draws: a box too small to see is a node drawn from somewhere else (a link between two
  // points placed at the frame's corner), which needs its box.
  const all = sequenceDefs(defs, seq);
  // (in a 3D world, nodes are placed in world units: no box to see on a frame)
  if (seq.dim !== '3d') for (const n of seq.instances) {
    if (n.type === 'camera' || n.type === 'group' || !all[n.type]) continue;
    const [w, h] = n.box ? [n.box[2], n.box[3]] : all[n.type].size ?? [0, 0];
    if (!(w * (n.at?.sc ?? 1) >= 16 && h * (n.at?.sc ?? 1) >= 16)) out.push({ level: 'error', where: `node ${n.id}`, message: `draws in a box of ${w} × ${h} px round its origin, too small to see where it is: give it "box": [x, y, w, h] covering where it draws, in its own px from its origin.` });
  }
  if (!out.some(p => p.level === 'error')) {
    const t = solveTiming(seq, { duration, wordAt });
    for (const d of t.dropped) out.push({ level: 'warning', where: `moment ${d.moment}`, message: `could not stay on its word: ${d.why}.` });
    for (const [id, [, b]] of t.solved) if (b > duration + .01) out.push({ level: 'error', where: `clip ${id}`, message: `ends at ${b.toFixed(2)} s, after the scene (${duration.toFixed(2)} s).` });
  }
  return out;
}

const r3 = (v: number) => Math.round(v * 1000) / 1000;
/** How a sequence ends: the camera's view and every node still drawn, a line each, for the scene after to carry on from. */
function endOf(doc: StoryboardDoc, motion: MotionDoc, key: string, defs: Record<string, ComponentDef>): { key: string; view: View; nodes: string[] } {
  const seq = motion.sequences[key], scene = doc.scenes.find(s => s.id === seq.scene)!, d = durationOf(scene);
  const frame = evaluate(seq, d - .001, { timing: timingOf(doc, motion, key), defs });
  const line = (l: LayerState, inside?: string): string[] => {
    if (l.at.a <= .01 || (l.ch.in ?? 1) <= .01 || l.type === 'camera') return [];
    const chs = Object.entries(l.ch).filter(([k]) => k !== 'in').map(([k, v]) => `${k} ${r3(v)}`).join(', ');
    const own = `${l.id} (${l.type}) at (${r3(l.at.x)}, ${r3(l.at.y)})${l.at.sc !== 1 ? ` scale ${r3(l.at.sc)}` : ''}${l.at.rot ? ` rot ${r3(l.at.rot)}` : ''}${l.at.a < 1 ? ` opacity ${r3(l.at.a)}` : ''}${inside ? ` inside ${inside}` : ''}, box ${JSON.stringify(l.box)}${Object.keys(l.params).length ? `, params ${JSON.stringify(l.params)}` : ''}${chs ? `, channels ${chs}` : ''}: ${l.about.split(/(?<=\.)\s/)[0]}`;
    return [own, ...(l.composite ? [] : l.children.flatMap(c => line(c, l.id)))];
  };
  return { key, view: frame.view.map(r3) as View, nodes: frame.layers.flatMap(l => line(l)) };
}

const running = new Map<string, string>();
/** The scene the agent is writing for a board, if it is writing one. */
export const sequenceRunning = (board: string) => running.get(board) ?? null;

export async function writeSequence(r: SequenceRequest, log: (line: string) => void = () => {}) {
  if (running.has(r.board)) throw Object.assign(new Error(`The agent is already writing ${running.get(r.board)} for this storyboard.`), { status: 409 });
  running.set(r.board, r.scene);
  try { return await write(r, log); } finally { running.delete(r.board); }
}

async function write(r: SequenceRequest, log: (line: string) => void) {
  const engine = r.engine ?? 'claude', model = r.model ?? 'claude-opus-5-5';
  const doc = await readStoryboard(r.board), scene = doc.scenes.find(s => s.id === r.scene);
  if (!scene) throw new Error(`"${doc.title}" has no scene "${r.scene}".`);
  const motion: MotionDoc = await readMotion(r.board) ?? (r.look ? { version: 1, look: r.look, components: {}, sequences: {} } : (() => { throw new Error('This board has no motion graph yet: say which library look it is in ({library, version}).'); })());
  // The look as the brief describes it: its words, palette, recipe and what its helpers depict.
  const look = is3d(motion)
    ? await (async () => { const l = await readLook3d((motion.look as { library: string }).library); return { name: l.name, notes: l.notes, style: l.style, dim: '3d' as const }; })()
    : typeof motion.look === 'string'
    ? (() => { const l = doc.looks2d?.find(x => x.id === motion.look); if (!l) throw new Error(`No look ${motion.look}.`); return { name: l.name, notes: l.notes, spec: l.spec, style: l.style }; })()
    : await (async () => { const lib = await readLibraryLook((motion.look as { library: string }).library), v = versionOf(lib, (motion.look as { version: string }).version); return { name: lib.name, notes: v.notes, spec: v.spec, style: v.sketch?.style ?? '' }; })();
  const { defs } = await componentsOf(r.board, motion);
  const parts = sayWords(doc, scene.id), wordAt = wordAtIn(doc, scene.id), duration = durationOf(scene);
  const prev = doc.scenes[doc.scenes.indexOf(scene) - 1];
  const afterKey = r.after ?? (prev && [r.take && `${prev.id}@${r.take}`, prev.id].find(k => k && motion.sequences[k]));
  let before: ReturnType<typeof endOf> | undefined;
  if (afterKey) {
    if (!motion.sequences[afterKey]) throw new Error(`No motion graph "${afterKey}" to carry on from.`);
    try { before = endOf(doc, motion, afterKey, defs); log(`Carrying on from ${afterKey}: ${before.nodes.length} nodes on screen at its end.`); }
    catch (e) { log(`${afterKey} could not be read to carry on from: ${(e as Error).message}`); }
  }
  const n = Object.keys(motion.sequences).filter(k => k.startsWith(`${scene.id}@agent-`)).length + 1, key = `${scene.id}@${r.take ?? `agent-${n}`}`;

  // the stills settled for the scene: their pictures go with the brief, as its design
  const frames = doc.stills?.scenes[scene.id]?.frames ?? [];
  const pictures = (await Promise.all(frames.map(f => readFile(path.join(STILLS_DIR, r.board, f.file)).then(b => ({ t: f.t, prompt: f.prompt, b64: b.toString('base64') }), () => null)))).filter(x => !!x);
  if (pictures.length) log(`With ${pictures.length} still${pictures.length > 1 ? 's' : ''} of the scene as its design.`);
  const chat = engineClient(engine, { effort: r.effort, json: false });
  let cost = 0, spend: Spend | undefined;
  const messages: ChatMessage[] = [{ role: 'user', content: sequencePrompt({ doc, scene, parts, look, components: r.fresh ? {} : defs, before, stills: pictures.map(p => ({ t: p.t, prompt: p.prompt })) }), ...(pictures.length && { images: pictures.map(p => p.b64) }) }];
  let result: { sequence: Sequence; notes: string } | null = null, problems: Problem[] = [];
  for (let round = 0; round <= REPAIRS; round++) {
    log(round ? `Sending it back (${problems.filter(p => p.level === 'error').length} errors)…` : `Asking ${model} for ${key}…`);
    const reply = await chat.chat({ model, messages, job: `motion:sequence ${key}` });
    cost += reply.cost ?? 0; spend = addSpend(spend, reply);
    messages.push({ role: 'assistant', content: reply.content });
    try { result = readSequenceReply(extractJson(reply.content), scene.id); }
    catch (e) {
      problems = [{ level: 'error', where: 'reply', message: (e as Error).message }];
      messages.push({ role: 'user', content: `That reply could not be used: ${(e as Error).message} Reply again with the whole JSON object, nothing else.` });
      continue;
    }
    if ('dim' in look) result.sequence.dim = '3d';
    problems = problemsOf(result.sequence, defs, parts, wordAt, duration, !r.fresh);
    const errors = problems.filter(p => p.level === 'error');
    log(`${result.sequence.instances.length} nodes, ${result.sequence.clips.length} clips, ${Object.keys(result.sequence.components ?? {}).length} types of its own; ${errors.length} errors, ${problems.length - errors.length} warnings.`);
    if (!errors.length) break;
    messages.push({ role: 'user', content: `The graph has these problems. Fix them and reply again with the whole JSON object, nothing else:\n${errors.map(p => `- ${p.where}: ${p.message}`).join('\n')}` });
  }
  if (!result) throw new Error(`No usable graph came back: ${problems.map(p => p.message).join(' ')}`);
  // Saved even with errors left, so they can be looked at in the workspace (it lists them and does not play it).
  const latest = await readMotion(r.board) ?? motion;
  latest.sequences[key] = { ...result.sequence, made: { by: engine, model, at: Date.now(), cost: Math.round(cost * 10000) / 10000, ...(spend && { spend }), notes: result.notes } };
  await writeMotion(r.board, latest);
  return { key, problems, cost, spend };
}
