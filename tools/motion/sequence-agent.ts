// The sequence agent (docs/motion-graph-plan.md, MG-13): one call writes a scene of the storyboard as a motion graph
// (src/mg/sequence-prompt.ts), completing the planner's draft where the scene has one (MG-20); the graph is checked
// (validate, every anchor on the word it names, the clips solved on the voice) and sent back with what is wrong, at
// most REPAIRS times; then once with what the checks that need no model see (src/mg/lint.ts, MG-21: off the frame,
// words that overlap, the voice talking over a still frame, a carried scene that opens elsewhere), and once with its
// own frames drawn, to look at. It is kept as a take beside the scene, "<scene>@<take>", so the Motion graph
// workspace shows it next to any other; nothing else of the board changes.
import { addSpend, type Spend } from '../../src/agents/spend.ts';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { engineClient } from '../engine-client.ts';
import { is3d, readLook3d } from './looks3d.ts';
import { STILLS_DIR } from '../stills-store.ts';
import { evaluate } from '../../src/mg/evaluate.ts';
import { readSequenceReply, sequencePrompt, videoChannels, type PromptPart } from '../../src/mg/sequence-prompt.ts';
import { isWord, solveTiming } from '../../src/mg/time.ts';
import type { ComponentDef, LayerState, MotionDoc, Sequence, View } from '../../src/mg/types.ts';
import { sequenceDefs, validate, type Problem } from '../../src/mg/validate.ts';
import { draftKept, lint, type EndState } from '../../src/mg/lint.ts';
import { componentsSource } from '../../src/mg/flat.ts';
import { transitionOf } from '../../src/storyboard/animatic.ts';
import { readyAssets } from '../../src/storyboard/assets.ts';
import type { FramesInput } from '../../src/mg/render-page.ts';
import { readyMgPage } from './page.ts';
import { drawSequenceFrames, settledMoments } from './frames.ts';
import { readApproach } from '../approaches.ts';
import { shareTypes } from './share.ts';
import { componentRunning } from './component-agent.ts';
import { applyOps, refused, type Op } from '../../src/mg/ops.ts';
import { KIT_DEFS } from '../../src/mg/kit.ts';
import { extractJson } from '../../src/storyboard/generate.ts';
import { durationOf, frameOf } from '../../src/storyboard/types.ts';
import { readLibraryLook, versionOf } from '../look-library-store.ts';
import { readStoryboard } from '../storyboard-store.ts';
import { codeFile, codePath, codesFor, componentsOf, lookCodeOf, overlayFile, readMotion, sayWords, spanOf, timingOf, updateMotion, wordAtIn } from './store.ts';
import { readDecisions } from '../chat/decisions.ts';
import { stillCode } from './still3d.ts';
import { mkdir, writeFile } from 'node:fs/promises';
import type { ChatMessage } from '../../src/agents/ollama.ts';
import type { StoryboardDoc } from '../../src/storyboard/types.ts';

/** How a follow-up (the checks, the look at the frames) is answered: the changes alone, as ops on the graph. */
const OPS_FORM = '{"ops": [ … ]}, each one of {"op": "set", "path": "instances.<id>.at.x" (or .at.y, .at.sc, .box, .params.<name>, .about), "value": …} · {"op": "set", "path": "clips.<id>.length" (or .start), "value": …} · {"op": "add", "instance": { a whole node }} · {"op": "remove", "id": "<node id>"} · {"op": "clip", "clip": { a whole clip, new or in place of the one with its id }} · {"op": "unclip", "id": "<clip id>"}.';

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
  /** Leave out the look at its own frames (the checks without a model still run). */
  noReview?: boolean;
  /** A 3D still the creator chose (its asset id, motion.stills): the take keeps its nodes and camera at its moment. */
  still?: string;
}

const bare = (w: string) => w.toLowerCase().replace(/[^\p{L}\p{N}']+/gu, '');

/**
 * The board's types placed only in 3D worlds (MG-19 on a board that mixes 2D and 3D): what a 3D world is offered to
 * place, and what a 2D scene is not. A type no scene places yet counts as 2D.
 */
export function worldTypes(motion: MotionDoc): Set<string> {
  const dims = new Map<string, Set<'2d' | '3d'>>();
  for (const seq of Object.values(motion.sequences)) for (const n of seq.instances) {
    if (!(n.type in motion.components) || (seq.components && n.type in seq.components)) continue;
    dims.set(n.type, (dims.get(n.type) ?? new Set()).add(seq.dim === '3d' ? '3d' : '2d'));
  }
  return new Set([...dims].filter(([, d]) => d.size === 1 && d.has('3d')).map(([t]) => t));
}

/** What is wrong with a sequence for its scene: validation, and every word start on the word it names. */
function problemsOf(seq: Sequence, defs: Parameters<typeof validate>[1], parts: PromptPart[], wordAt: ReturnType<typeof wordAtIn>, duration: number, offered: Record<string, unknown>): Problem[] {
  const out = validate(seq, defs);
  // a type of its own may not take the name of one it was offered (a 3D world may name one after a 2D type: it shadows it)
  for (const t of Object.keys(seq.components ?? {})) if (t in offered || t in KIT_DEFS) out.push({ level: 'error', where: `type ${t}`, message: 'the video already has a type of that name: place that one, or extend it under a new name.' });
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
    // (a flow or a focus draws between, or round, the nodes it points at: it is placed at the origin, with no box)
    if (n.type === 'camera' || n.type === 'group' || n.type === 'flow' || n.type === 'focus' || !all[n.type]) continue;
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
/** How a sequence ends: the camera's view and every node still drawn, a line each, for the scene after to carry on from
 *  (a take spanning several scenes: as it is at the end of `sceneId`, on its clock). */
function endOf(doc: StoryboardDoc, motion: MotionDoc, key: string, defs: Record<string, ComponentDef>, sceneId?: string): { key: string; view: View; nodes: string[]; state: EndState } {
  const seq = motion.sequences[key], row = spanOf(doc, seq).find(x => x.scene.id === (sceneId ?? seq.scene)) ?? spanOf(doc, seq)[0];
  const frame = evaluate(seq, row.at + durationOf(row.scene) - .001, { timing: timingOf(doc, motion, key), defs });
  const line = (l: LayerState, inside?: string): string[] => {
    if (l.at.a <= .01 || (l.ch.in ?? 1) <= .01 || l.type === 'camera') return [];
    const chs = Object.entries(l.ch).filter(([k]) => k !== 'in').map(([k, v]) => `${k} ${r3(v)}`).join(', ');
    const own = `${l.id} (${l.type}) at (${r3(l.at.x)}, ${r3(l.at.y)})${l.at.sc !== 1 ? ` scale ${r3(l.at.sc)}` : ''}${l.at.rot ? ` rot ${r3(l.at.rot)}` : ''}${l.at.a < 1 ? ` opacity ${r3(l.at.a)}` : ''}${inside ? ` inside ${inside}` : ''}, box ${JSON.stringify(l.box)}${Object.keys(l.params).length ? `, params ${JSON.stringify(l.params)}` : ''}${chs ? `, channels ${chs}` : ''}: ${l.about.split(/(?<=\.)\s/)[0]}`;
    return [own, ...(l.composite ? [] : l.children.flatMap(c => line(c, l.id)))];
  };
  const state: EndState = { view: frame.view.map(r3) as View, nodes: frame.layers.filter(l => l.at.a > .01 && (l.ch.in ?? 1) > .01 && l.type !== 'camera').map(l => ({ id: l.id, type: l.type, x: l.at.x, y: l.at.y })) };
  return { key, view: frame.view.map(r3) as View, nodes: frame.layers.flatMap(l => line(l)), state };
}

/** The scenes being written, by board: one at a time from the workspace, a chapter each side by side from a run. */
const running = new Map<string, string[]>();
/** The scene the agent is writing for a board, if it is writing one. */
export const sequenceRunning = (board: string) => running.get(board)?.[0] ?? null;

export async function writeSequence(r: SequenceRequest & { alongside?: boolean }, log: (line: string) => void = () => {}) {
  // what is being written: the scene, or (side by side) the scene's take by name
  const now = running.get(r.board) ?? [], what = r.alongside && r.take ? `${r.scene}@${r.take}` : r.scene;
  if (now.includes(what) || now.includes(r.scene) || (now.length && !r.alongside)) throw Object.assign(new Error(`The agent is already writing ${now[0]} for this storyboard.`), { status: 409 });
  running.set(r.board, [...now, what]);
  try { return await write(r, log); } finally {
    const left = (running.get(r.board) ?? []).filter(s => s !== what);
    if (left.length) running.set(r.board, left); else running.delete(r.board);
  }
}

async function write(r: SequenceRequest, log: (line: string) => void) {
  const engine = r.engine ?? 'claude', model = r.model ?? 'claude-opus-5-5';
  const doc = await readStoryboard(r.board), scene = doc.scenes.find(s => s.id === r.scene);
  if (!scene) throw new Error(`"${doc.title}" has no scene "${r.scene}".`);
  let motion: MotionDoc = await readMotion(r.board) ?? (r.look ? { version: 1, look: r.look, components: {}, sequences: {} } : (() => { throw new Error('This board has no motion graph yet: say which library look it is in ({library, version}).'); })());
  // One type per kind of thing for the whole video (MG-20, MG-21): the types earlier takes made for themselves that the
  // planner named, and those of the things this scene carries on from, are made the board's before it is written, so
  // it places them as known types (and their code is written once) instead of placing a type no one defines here.
  if (!r.fresh && !componentRunning(r.board)) {
    const named = new Set((doc.entities ?? []).map(e => e.id)), carried = new Set(scene.draft?.nodes.map(n => n.type) ?? []);
    const earlier = new Set(doc.scenes.slice(0, doc.scenes.indexOf(scene)).map(s => s.id)), before = doc.scenes[doc.scenes.indexOf(scene) - 1];
    // the take this scene carries on from gives all its types: its things may stay on screen, and be built on
    const from = r.after ?? (before && [motion.play?.[before.id], r.take && `${before.id}@${r.take}`, before.id].find(k => k && motion.sequences[k]));
    let shared = 0;
    for (const [key, q] of Object.entries(motion.sequences)) {
      if (!earlier.has(q.scene) || !q.components) continue;
      const types = Object.keys(q.components).filter(t => key === from || named.has(t) || carried.has(t));
      if (types.length) shared += (await shareTypes(r.board, key, types)).shared.length;
    }
    if (shared) { motion = (await readMotion(r.board))!; log(`Made ${shared} type${shared === 1 ? '' : 's'} of earlier takes the board's, for this scene to place.`); }
    // a board type the planner named takes every channel the drafts drive on it, so no scene has to drop a change
    motion = await updateMotion(r.board, latest => {
      if (!latest) return motion;
      for (const [t, d] of Object.entries(latest.components)) {
        if (!named.has(t)) continue;
        const missing = videoChannels(doc, t).filter(ch => !(ch in d.channels));
        if (!missing.length) continue;
        d.channels = { ...d.channels, ...Object.fromEntries(missing.map(ch => [ch, { kind: 'progress' as const, default: 0, about: `${ch}: 0 before, 1 after (a change the plan drives on it)` }])) };
        log(`"${t}" gains the channel${missing.length === 1 ? '' : 's'} ${missing.join(', ')} the plan drives on it${d.code ? ': its code does not draw them yet; write the type again (POST …/motion/component) once the graphs are settled' : ''}.`);
      }
      return latest;
    });
  }
  // The look as the brief describes it: its words, palette, recipe and what its helpers depict. A 3D scene of a board
  // that mixes 2D and 3D is written in the board's 3D look.
  const world = is3d(motion) ? (motion.look as { library: string }).library : scene.draft?.dim === '3d' ? motion.look3d?.library : undefined;
  if (scene.draft?.dim === '3d' && !world) throw new Error(`"${scene.title}" is a 3D world, and this board has no 3D look: pick one (POST …/motion/look {look3d}).`);
  const look = world
    ? await (async () => { const l = await readLook3d(world); return { name: l.name, notes: l.notes, style: l.style, dim: '3d' as const }; })()
    : typeof motion.look === 'string'
    ? (() => { const l = doc.looks2d?.find(x => x.id === motion.look); if (!l) throw new Error(`No look ${motion.look}.`); return { name: l.name, notes: l.notes, spec: l.spec, style: l.style }; })()
    : await (async () => { const lib = await readLibraryLook((motion.look as { library: string }).library), v = versionOf(lib, (motion.look as { version: string }).version); return { name: lib.name, notes: v.notes, spec: v.spec, style: v.sketch?.style ?? '' }; })();
  const { defs } = await componentsOf(r.board, motion);
  // the approach the video is shown in, read beside the look's recipe
  const approach = doc.approach || doc.plan === 'graph' ? await readApproach(doc.approach).catch(() => undefined) : undefined;
  // A 3D world on a board in 2D is offered the board's types that only 3D worlds place (one per kind of thing there
  // too), and a 2D scene none of those: each is drawn by code of its own dimension.
  const in3d = worldTypes(motion), mixed3d = !!world && !is3d(motion);
  const mine = (t: string) => t in KIT_DEFS || is3d(motion) || (mixed3d ? in3d.has(t) : !in3d.has(t));
  // a still the creator chose may bring objects of its own (one-offs): offered like the board's, their code comes with it
  const fromStill = r.still ? motion.stills?.[r.still] : undefined;
  for (const o of fromStill?.oneoffs ?? []) defs[o.type] = { type: o.type, about: o.about, size: o.size ?? [20, 20], params: o.params ?? {}, channels: o.channels ?? { in: { kind: 'number', default: 1, about: 'how far it has come in' } } } as ComponentDef;
  const offered = r.fresh ? {} : Object.fromEntries(Object.entries(defs).filter(([t]) => mine(t) || fromStill?.oneoffs?.some(o => o.type === t)));
  const parts = sayWords(doc, scene.id), wordAt = wordAtIn(doc, scene.id), duration = durationOf(scene);
  const prev = doc.scenes[doc.scenes.indexOf(scene) - 1];
  const afterKey = r.after ?? (prev && [motion.play?.[prev.id], r.take && `${prev.id}@${r.take}`, prev.id].find(k => k && motion.sequences[k]));
  let before: ReturnType<typeof endOf> | undefined;
  if (afterKey) {
    if (!motion.sequences[afterKey]) throw new Error(`No motion graph "${afterKey}" to carry on from.`);
    try { before = endOf(doc, motion, afterKey, defs, prev?.id); log(`Carrying on from ${afterKey}${motion.sequences[afterKey].span ? ` (at the end of ${prev?.id})` : ''}: ${before.nodes.length} nodes on screen there.`); }
    catch (e) { log(`${afterKey} could not be read to carry on from: ${(e as Error).message}`); }
  }
  // the look as the take it carries on from has it (its own turn, and in a span its scene's), so a cut into a shot keeps
  // the shot's look
  const was = afterKey ? motion.sequences[afterKey] : undefined, a1 = was?.look, a2 = prev ? was?.looks?.[prev.id] : undefined;
  const lookTurn = !a1 ? a2 : !a2 ? a1 : { palette: { ...a1.palette, ...a2.palette }, tune: { ...a1.tune, ...a2.tune }, ...((a1.code || a2.code) && { code: [a1.code, a2.code].filter(Boolean).join('\n') }) };
  const n = Object.keys(motion.sequences).filter(k => k.startsWith(`${scene.id}@agent-`)).length + 1, key = `${scene.id}@${r.take ?? `agent-${n}`}`;

  // the stills settled for the scene: their pictures go with the brief, as its design
  const frames = doc.stills?.scenes[scene.id]?.frames ?? [];
  const pictures = (await Promise.all(frames.map(f => readFile(path.join(STILLS_DIR, r.board, f.file)).then(b => ({ t: f.t, prompt: f.prompt, b64: b.toString('base64') }), () => null)))).filter(x => !!x);
  if (pictures.length) log(`With ${pictures.length} still${pictures.length > 1 ? 's' : ''} of the scene as its design.`);
  const chat = engineClient(engine, { effort: r.effort, json: false });
  let cost = 0, spend: Spend | undefined;
  const rules = (await readDecisions(r.board).catch(() => [])).map(d => `- ${d.text}`).join('\n');
  const messages: ChatMessage[] = [{ role: 'user', content: (rules ? `# The creator's rules for this video (keep every one)\n${rules}\n\n` : '') + sequencePrompt({ doc, scene, parts, look, components: offered, before, stills: pictures.map(p => ({ t: p.t, prompt: p.prompt })), ...(approach && { approach: { name: approach.name, body: approach.body } }) }), ...(pictures.length && { images: pictures.map(p => p.b64) }) }];
  const chosen = r.still ? motion.stills?.[r.still] : undefined;
  if (r.still && !chosen) throw Object.assign(new Error(`No 3D still "${r.still}" in this storyboard's motion graph.`), { status: 400 });
  // a still of another scene restages this one: its frame is kept, at the moment this scene's words call for it
  const borrowed = chosen && chosen.scene !== scene.id ? doc.scenes.find(s => s.id === chosen.scene)?.title ?? chosen.scene : undefined;
  if (chosen) {
    log(borrowed ? `Starting from the still "${chosen.title}", made for "${borrowed}": kept where this scene's words call for it.` : `Starting from the chosen still "${chosen.title}".`);
    const held = chosen.seq.clips.map(c => ({ node: c.target, channel: c.channel, value: c.to }));
    const when = borrowed ? `, made for the scene "${borrowed}" (${chosen.at} s into that one), to restage this one: at the moment this scene's words call for it` : ` for the scene: at about ${chosen.at} s into it`;
    messages[0].content += `\n\n# The chosen still: keep it\nThe creator chose this still${when} the frame is exactly this, built from the video's own parts. Keep its nodes (ids, types, params and places) and its camera as they are at that moment, with these channel values, and time the rest of the scene around it to the words: what comes in before it, what moves after.\n\`\`\`json\n${JSON.stringify({ instances: chosen.seq.instances, channels: held })}\n\`\`\``;
  }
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
    problems = problemsOf(result.sequence, defs, parts, wordAt, duration, offered);
    const errors = problems.filter(p => p.level === 'error');
    log(`${result.sequence.instances.length} nodes, ${result.sequence.clips.length} clips, ${Object.keys(result.sequence.components ?? {}).length} types of its own; ${errors.length} errors, ${problems.length - errors.length} warnings.${errors.length ? ` ${errors.slice(0, 4).map(p => `${p.where}: ${p.message}`).join(' | ')}` : ''}`);
    if (!errors.length) break;
    messages.push({ role: 'user', content: `The graph has these problems. Fix them and reply again with the whole JSON object, nothing else:\n${errors.map(p => `- ${p.where}: ${p.message}`).join('\n')}` });
  }
  if (!result) throw new Error(`No usable graph came back: ${problems.map(p => p.message).join(' ')}`);

  // What the checks that need no model see (MG-21), sent back once: fixed, or kept with the agent's reason.
  const spokenAt = parts.filter(p => p.say).map(p => [p.words.find(w => w.t != null)?.t ?? p.start, p.end] as const);
  const speech: [number, number] | undefined = spokenAt.length ? [spokenAt[0][0], spokenAt.at(-1)![1]] : undefined;
  const lintOf = (seq: Sequence) => { try { return [...(scene.draft ? draftKept(seq, scene.draft) : []), ...lint(seq, { timing: solveTiming(seq, { duration, wordAt }), defs, duration, speech, before: before?.state, frame: frameOf(doc) })]; } catch { return []; } };

  // A follow-up's changes as ops on the graph: kept when they apply and pass, else the graph before them stays, and why is said.
  const applyReply = (reply: string, what: string) => {
    try {
      const ops = (extractJson(reply) as { ops?: Op[] }).ops ?? [];
      if (!ops.length) { log(`It changed nothing for ${what}.`); return; }
      const all = { ...defs, ...Object.fromEntries(Object.entries(result!.sequence.components ?? {}).map(([t, d]) => [t, { type: t, ...d }])) };
      const applied = applyOps(result!.sequence, ops, { by: 'model', defs: all });
      if (refused(applied)) { log(`Its changes for ${what} were refused (${applied.error}): the graph before them is kept.`); return; }
      const p2 = problemsOf(applied.seq, defs, parts, wordAt, duration, offered), bad = p2.filter(p => p.level === 'error');
      if (bad.length) { log(`Its changes for ${what} did not pass (${bad[0].where}: ${bad[0].message}): the graph before them is kept.`); return; }
      result = { ...result!, sequence: applied.seq }; problems = p2;
      log(`It changed what ${what} showed: ${ops.length} op${ops.length === 1 ? '' : 's'}.`);
    } catch { log(`Its changes for ${what} could not be read: the graph before them is kept.`); }
  };
  const seen = lintOf(result.sequence);
  if (seen.length) {
    log(`The checks see ${seen.length} thing${seen.length === 1 ? '' : 's'} to fix…`);
    messages.push({ role: 'user', content: `The graph passes, but these checks of how it reads on screen do not. Fix each one where it is wrong; leave one that is right as it is. Reply with only the changes, as one JSON object of ops, nothing else: ${OPS_FORM}\n${seen.map(p => `- ${p.where}: ${p.message}`).join('\n')}` });
    const reply = await chat.chat({ model, messages, job: `motion:sequence ${key} checks` });
    cost += reply.cost ?? 0; spend = addSpend(spend, reply);
    messages.push({ role: 'assistant', content: reply.content });
    applyReply(reply.content, 'the checks');
  }

  // What the composition measures see in a 3D world (tools/motion/compose.ts; docs/staging-checks): things hidden or
  // cut, the subject off the middle or outweighed by what the voice is not on, names far from what they name, arrows
  // short of the piece they reach, sentences with nothing shown. Sent back once, as the checks above are.
  if (world && engine !== 'ollama') {
    const seqNow = result!.sequence, own = seqNow.components ?? {};
    const missing = [...new Set(seqNow.instances.map(x => x.type))].filter(t => t !== 'camera' && t !== 'group' && !(t in KIT_DEFS) && !motion.components[t]?.code && !own[t]);
    if (missing.length) log(`The composition was not measured: ${missing.join(', ')} ${missing.length === 1 ? 'has' : 'have'} no code yet.`);
    else try {
      const { composeSeq } = await import('./compose.ts');
      const rep = await composeSeq(doc, motion, seqNow, defs, { pictures: 'failing' }, key);
      const hard = rep.findings.filter(f => f.level === 'hard' && !f.allowed), soft = rep.findings.filter(f => f.level === 'soft' && !f.allowed).slice(0, 8);
      log(`The composition measures: ${hard.length} hard, ${rep.stats.soft} soft (${rep.stats.frames} frames).`);
      if (hard.length || soft.length) {
        messages.push({ role: 'user', content: `The graph passes, and these measures of how its frames read find what is listed below (measured with no model, in drawn frames: who covers whom, where the picture's weight sits against what the voice is on, names and arrows against what they name and join, what each sentence shows; "focus" and each node's "rel" are what they judge by, so give them). Fix each one where it is wrong; leave one that is meant as it is and add it to the graph's "allow" ({"op": "set", "path": "allow", "value": [{"key": "<its key>", "why": "<the reason>"}]}). Reply with only the changes, as one JSON object of ops, nothing else: ${OPS_FORM}\n${[...hard, ...soft].map(f => `- ${f.level === 'hard' ? 'HARD' : 'soft'} ${f.key} (${f.scene}, at ${f.at.slice(0, 3).join(', ')} s): ${f.line}`).join('\n')}`, ...(rep.pictures.length && { images: rep.pictures.map(x => x.jpeg.replace(/^data:image\/\w+;base64,/, '')) }) });
        const reply = await chat.chat({ model, messages, job: `motion:sequence ${key} composition` });
        cost += reply.cost ?? 0; spend = addSpend(spend, reply);
        messages.push({ role: 'assistant', content: reply.content });
        applyReply(reply.content, 'the composition measures');
      }
    } catch (e) { log(`The composition could not be measured: ${(e as Error).message.split('\n')[0]}`); }
  }

  // It looks at its own frames once (2D: each moment just after it settles, types with no code as placeholders).
  if (!r.noReview && !world && engine !== 'ollama') {
    try {
      const frames = await drawFrames(doc, motion, result!.sequence, defs, duration);
      if (frames.length) {
        log(`Looking at ${frames.length} frames of it…`);
        messages.push({ role: 'user', content: `Here is your scene drawn at ${frames.map(f => `${f.t} s`).join(', ')} (in this order; a type with no code yet is a dashed box at its box, with its channels as bars). Look at each against the draft, the narration and "How it reads on screen": something off the frame or crowded, words overlapping or unreadable, an empty half of the frame, the eye with nowhere to go. Look too at how it tells the idea: where a moment would read better staged another way (one node that owns a change, a set piece, in place of two drawings swapped; a thing that moves on through its words in place of one that only appears on a word; a node the picture needs; two nodes that are better one), restage it: the draft is where the scene starts, not a cage. Keep every event the narration names on its word. If it is right, reply OK. Otherwise reply with only the changes, as one JSON object of ops, nothing else: ${OPS_FORM}`, images: frames.map(f => f.jpeg.replace(/^data:image\/\w+;base64,/, '')) });
        const reply = await chat.chat({ model, messages, job: `motion:sequence ${key} look` });
        cost += reply.cost ?? 0; spend = addSpend(spend, reply);
        if (/^\s*OK\.?\s*$/i.test(reply.content)) log('It found its frames right.'); else applyReply(reply.content, 'its frames');
      }
    } catch (e) { log(`Its frames could not be drawn to look at: ${(e as Error).message.split('\n')[0]}`); }
  }
  const final = result!;
  // Saved even with errors left, so they can be looked at in the workspace (it lists them and does not play it).
  // a take written from a still keeps the still's own code: its part copies and one-offs as the take's own types, its
  // canvas layer as the take's overlay
  const own: NonNullable<Sequence['components']> = {};
  let overlay: Sequence['overlay'];
  if (r.still && fromStill) {
    const kept = await stillCode(r.board, r.still);
    for (const [type, code] of Object.entries(kept.parts)) {
      const file = codeFile(type, key), base = motion.components[type];
      if (!base) continue;
      await mkdir(path.dirname(codePath(r.board, file)), { recursive: true }); await writeFile(codePath(r.board, file), code);
      const { code: _c, made: _m, ...def } = base; void _c; void _m;
      own[type] = { ...def, code: { file }, made: { by: 'hand', at: Date.now() } as never };
    }
    for (const o of kept.oneoffs) {
      const file = codeFile(o.type, key), { code, ...def } = o;
      await mkdir(path.dirname(codePath(r.board, file)), { recursive: true }); await writeFile(codePath(r.board, file), code);
      own[o.type] = { ...defs[o.type], ...def, size: o.size ?? [20, 20], channels: o.channels ?? defs[o.type]?.channels ?? {}, code: { file }, made: { by: 'hand', at: Date.now() } as never };
    }
    if (kept.overlay) { const file = overlayFile(key); await mkdir(path.dirname(codePath(r.board, file)), { recursive: true }); await writeFile(codePath(r.board, file), kept.overlay); overlay = { file }; }
    if (Object.keys(own).length || overlay) log(`It keeps the still's own code: ${[...Object.keys(own), ...(overlay ? ['its canvas layer'] : [])].join(', ')}.`);
  }
  await updateMotion(r.board, () => undefined, latest => {
    const out = latest ?? motion;
    out.sequences[key] = { ...final.sequence, ...(lookTurn && !final.sequence.look && { look: lookTurn }), ...(Object.keys(own).length && { components: { ...final.sequence.components, ...own } }), ...(overlay && { overlay }), made: { by: engine, model, at: Date.now(), cost: Math.round(cost * 10000) / 10000, ...(spend && { spend }), notes: final.notes, ...(scene.draft && { from: 'draft' as const }) } };
    return out;
  });
  return { key, problems, cost, spend };
}

/** A take's frames at the moments it settles (at most six), drawn on the render page in the look (a 3D take in its 3D look), placeholders where a type has no code. */
async function drawFrames(doc: StoryboardDoc, motion: MotionDoc, seq: Sequence, defs: Record<string, ComponentDef>, d: number): Promise<{ t: number; jpeg: string }[]> {
  void d;
  // the board's code for the types it shares, and none for the take's own (not written yet)
  const local = { ...seq, components: {} }, times = settledMoments(doc, seq);
  const frames = await drawSequenceFrames(doc, motion, local, defs, times, { width: 800 });
  return frames.filter(f => !f.error && f.jpeg);
}

/**
 * A take written by hand (the chat's graph file): checked as the agent's takes are (validation, every word start on
 * the word it names, the timing solved on the voice), then kept, not played. Its types are the board's: a new one is
 * made first (POST …/motion/type/new).
 */
export async function writeTakeByHand(board: string, key: string, given: Partial<Sequence>) {
  const bad = (status: number, message: string) => Object.assign(new Error(message), { status });
  const doc = await readStoryboard(board), motion = await readMotion(board);
  if (!motion) throw bad(404, 'This storyboard has no motion graph: pick its look first.');
  const m = /^([^@/]+)@([a-z0-9][\w-]{0,30})$/i.exec(key);
  if (!m) throw bad(400, `A take is named "<scene>@<take>" ("listing@v2"), not "${key}".`);
  if (motion.sequences[key]) throw bad(409, `${key} exists: change it in its own file.`);
  const scene = doc.scenes.find(s => s.id === m[1]);
  if (!scene) throw bad(404, `No scene "${m[1]}".`);
  if (given.scene && given.scene !== scene.id) throw bad(400, `${key} is a take of ${scene.id}, but its graph says scene "${given.scene}".`);
  const shot = Object.entries(motion.sequences).find(([, q]) => (q.span?.length ?? 0) > 1 && q.span!.includes(scene.id));
  if (shot) throw bad(409, `${scene.id} plays inside ${shot[0]}, one shot through several scenes: restage it in that take's file.`);
  const { components: _c, made: _m, overlay: _o, ...rest } = given as Sequence;
  void _c; void _m; void _o;
  const seq: Sequence = { ...rest, scene: scene.id, length: typeof rest.length === 'number' ? rest.length : durationOf(scene), instances: rest.instances ?? [], clips: rest.clips ?? [] };
  const { defs } = await componentsOf(board, motion);
  const problems = problemsOf(seq, defs, sayWords(doc, scene.id), wordAtIn(doc, scene.id), durationOf(scene), {});
  const errors = problems.filter(p => p.level === 'error');
  if (errors.length) throw bad(422, `Not kept: ${errors.slice(0, 12).map(p => `${p.where}: ${p.message}`).join('; ')}`);
  await updateMotion(board, () => undefined, latest => {
    const out = latest ?? motion;
    out.sequences[key] = { ...seq, made: { by: 'hand', at: Date.now() } as never };
    return out;
  });
  // a 3D take: what the composition measures find in it, as warnings (tools/motion/compose.ts)
  const composed: string[] = [];
  if (seq.dim === '3d') {
    try {
      const { composeTake } = await import('./compose.ts');
      const rep = await composeTake(board, key, { pictures: 'none', most: 30 });
      composed.push(...rep.findings.filter(f => !f.allowed).slice(0, 30).map(f => `${f.level === 'hard' ? 'HARD' : 'soft'} ${f.key} (${f.scene}, at ${f.at.slice(0, 3).join(', ')} s): ${f.line}`));
    } catch (e) { composed.push(`the composition could not be measured: ${(e as Error).message.split('\n')[0]}`); }
  }
  const warnings = [...problems.map(p => `${p.where}: ${p.message}`), ...composed];
  return { key, plays: false, ...(warnings.length && { warnings }) };
}
