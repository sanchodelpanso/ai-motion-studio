// The component job (docs/motion-graph-plan.md, MG-07 and MG-13): one component type's drawing code written in the
// look from its description and the nodes that place it (src/mg/component-prompt.ts). The code is checked as it comes
// back, then drawn as a specimen sheet in headless Chrome (every node at rest, every channel at 0, ½ and 1) and sent
// back with what failed, at most REPAIRS times; the model then looks at its sheet once and fixes what does not match.
// A board type's code is kept beside the board's motion graph; a sequence's own type's in that sequence's folder.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { ChatMessage } from '../../src/agents/ollama.ts';
import { CODE_EDITS, code3dProblems, codeProblems, component3dPrompt, componentPrompt, refLine, type ComponentUse } from '../../src/mg/component-prompt.ts';
import { componentsSource } from '../../src/mg/flat.ts';
import { KIT_CODE, KIT_DEFS } from '../../src/mg/kit.ts';
import type { AtMeasureInput, CompareInput, CompareResult, SpecimenInput, SpecimenResult } from '../../src/mg/render-page.ts';
import type { Specimen3DInput } from '../../src/mg/render3d-page.ts';
import { examplesFor, is3d, readLook3d } from './looks3d.ts';
import type { ComponentDef, LookPatch, MotionDoc, Sequence, Value } from '../../src/mg/types.ts';
import { channelOf, resolveDefs, sequenceDefs, type Problem } from '../../src/mg/validate.ts';
import { addSpend, type Spend } from '../../src/agents/spend.ts';
import { extractCode } from '../../src/storyboard/animatic.ts';
import { applyEdits } from '../../src/storyboard/canvas-objects.ts';
import { readyAssets } from '../../src/storyboard/assets.ts';
import { engineClient } from '../engine-client.ts';
import { readRef } from '../image-store.ts';
import { readLibraryLook, versionOf } from '../look-library-store.ts';
import { readStoryboard } from '../storyboard-store.ts';
import { mgPageAlive, readyMgPage } from './page.ts';
import { codeFile, codePath, codesFor, componentsOf, lookCodeOf, readMotion, sheetFile, sheetUrl, updateMotion } from './store.ts';
import { isPause, type StoryboardDoc } from '../../src/storyboard/types.ts';
import { readDecisions } from '../chat/decisions.ts';
import { readApproach } from '../approaches.ts';
import { DATA_ROOT } from '../paths.ts';
import { checkLines, checkMeasure, measureFor, readMeasure, regionLines, type MeasureCheck } from './measures.ts';

/** Sends back code that fails its checks, at most this many times. */
const REPAIRS = 2;
/** How many times a part drawn from a measure is held up to its regions and sent back while it comes closer. */
const MEASURED_LOOKS = 3;

export interface ComponentRequest {
  board: string; type: string;
  /** The sequence the type belongs to, for a sequence's own type; left out, the board's type. */
  key?: string;
  engine?: string; model?: string; effort?: string;
  /** Leave out the look at its own sheet. */
  noReview?: boolean;
}

const fmt = (v: unknown) => typeof v === 'number' ? String(Math.round(v * 1000) / 1000) : JSON.stringify(v);
/** What a node's clips do to its channels, in words. */
function drivenOf(seq: Sequence, id: string): string[] {
  return seq.clips.filter(c => c.target === id && !(c.verb === 'keys' && channelOf(c).startsWith('at.'))).map(c => {
    const ch = channelOf(c);
    // keys on one of its own channels: a curve, given by the values it passes through
    if (c.verb === 'keys') { const vs = (c.keys ?? []).map(k => k[1]).filter((v): v is number => typeof v === 'number'); return `${ch} keyed through ${fmt(Math.min(...vs))} … ${fmt(Math.max(...vs))}`; }
    return c.verb === 'enter' ? `${ch} 0 → 1 (enters)` : c.verb === 'exit' ? `${ch} → 0 (leaves)` : `${ch} ${c.from !== undefined ? fmt(c.from) : 'from where it is'} → ${fmt(c.to ?? 1)}`;
  });
}

/** The first words of a text, whole words, at most n characters. */
const clip = (t: string, n: number) => t.length <= n ? t : `${t.slice(0, n).replace(/\s+\S*$/, '')} …`;

/**
 * Every node that places a type: in its own sequence for a sequence's type, else in every sequence that does not define
 * its own. With the storyboard, each comes with its moment: what the voice says over its scene, what else is on screen
 * with it, and whether the plan made it a set piece.
 */
export function usesOf(motion: MotionDoc, defs: Record<string, ComponentDef>, type: string, key?: string, doc?: StoryboardDoc): ComponentUse[] {
  const seqs = key ? [[key, motion.sequences[key]] as const] : Object.entries(motion.sequences).filter(([, s]) => !(type in (s.components ?? {})));
  return seqs.flatMap(([k, seq]) => {
    const d = resolveDefs(sequenceDefs(defs, seq))[type];
    if (!d) return [];
    const scene = doc?.scenes.find(s => s.id === seq.scene);
    const said = scene ? clip(scene.narration.flatMap(n => isPause(n) ? [] : [n.say]).join(' '), 420) : '';
    return seq.instances.filter(n => n.type === type).map(n => ({
      id: n.id, scene: k, about: n.about,
      params: { ...Object.fromEntries(Object.entries(d.params ?? {}).flatMap(([p, s]) => s.default === undefined ? [] : [[p, s.default as Value]])), ...n.params },
      box: n.box ?? [-d.size[0] / 2, -d.size[1] / 2, d.size[0], d.size[1]],
      driven: drivenOf(seq, n.id),
      ...(said && { moment: said }),
      ...(scene && { beside: seq.instances.filter(o => o.id !== n.id && o.type !== 'camera' && o.type !== 'group').slice(0, 10).map(o => `${o.id} (${o.type}): ${clip(o.about, 110)}`) }),
      ...(scene?.draft?.nodes.find(x => x.id === n.id)?.set && { set: true }),
    }));
  });
}

/** The types being written, by board: one at a time from the workspace, several side by side from a run. */
const running = new Map<string, string[]>();
/** The type the component job is writing for a board, if it is writing one. */
export const componentRunning = (board: string) => running.get(board)?.[0] ?? null;

export async function writeComponent(r: ComponentRequest & { alongside?: boolean }, log: (line: string) => void = () => {}) {
  const now = running.get(r.board) ?? [], id = `${r.type}${r.key ? ` (${r.key})` : ''}`;
  if (now.includes(id) || (now.length && !r.alongside)) throw Object.assign(new Error(`The component job is already writing ${now[0]} for this storyboard.`), { status: 409 });
  running.set(r.board, [...now, id]);
  try { return await write(r, log); } finally {
    const left = (running.get(r.board) ?? []).filter(t => t !== id);
    if (left.length) running.set(r.board, left); else running.delete(r.board);
  }
}

/** A picture to hold a part up to: its bytes in base64 and its type. */
export interface Picture { name: string; b64: string; mime: string }
/** The most of the creator's pictures a component's brief carries. */
const PICTURES = 2;
/** The creator's pictures of how the video looks: its plan's references, else its library look's. */
async function lookPictures(doc: StoryboardDoc, motion: MotionDoc): Promise<Picture[]> {
  let srcs = (doc.planRefs ?? []).map(r => ({ src: r.src, name: r.note || path.basename(r.src) }));
  if (!srcs.length && typeof motion.look === 'object' && motion.look.dim !== '3d') {
    const { library, version } = motion.look, lib = await readLibraryLook(library).catch(() => null);
    srcs = (lib ? versionOf(lib, version).refs ?? [] : []).map(src => ({ src, name: path.basename(src) }));
  }
  const got = await Promise.all(srcs.slice(0, PICTURES).map(async x => { const r = await readRef(x.src); return r && { name: x.name, b64: r.bytes.toString('base64'), mime: r.ext === 'jpg' ? 'image/jpeg' : `image/${r.ext}` }; }));
  return got.filter((x): x is Picture => !!x);
}

/**
 * Everything a type's code is written and drawn from: its definition, the nodes that place it, the look, its base, the
 * creator's pictures. patch: the board's turn of the look to draw with instead of the one it has (null: none).
 */
async function setup(r: ComponentRequest & { patch?: LookPatch | null; style?: string }) {
  const doc = await readStoryboard(r.board), saved = await readMotion(r.board);
  if (!saved) throw new Error('This storyboard has no motion graph.');
  const motion: MotionDoc = r.patch === undefined ? saved : { ...saved, lookPatch: r.patch ?? undefined };
  const seq = r.key ? motion.sequences[r.key] : undefined;
  if (r.key && !seq) throw new Error(`No motion graph "${r.key}".`);
  if (r.key && !(r.type in (seq!.components ?? {}))) throw new Error(`"${r.type}" is not a type of ${r.key} itself: write it as the board's.`);
  if (!r.key && !(r.type in motion.components)) throw new Error(`The board has no component type "${r.type}".`);
  if (r.type in KIT_DEFS) throw new Error(`"${r.type}" is a kit component: the engine draws it.`);
  const { defs } = await componentsOf(r.board, motion);
  const all = seq ? resolveDefs(sequenceDefs(defs, seq)) : resolveDefs(defs), def = all[r.type];
  if (def.parts) throw new Error(`"${r.type}" is made of parts: its parts draw it.`);
  const uses = usesOf(motion, defs, r.type, r.key, doc);
  // a type placed in 3D worlds of a board that mixes 2D and 3D is built in the board's 3D look
  const in3d = r.key ? seq!.dim === '3d' : uses.length > 0 && uses.every(u => motion.sequences[u.scene]?.dim === '3d');
  const world = is3d(motion) ? (motion.look as { library: string }).library : in3d ? motion.look3d?.library : undefined;
  // a style given (a look about to be the video's own) is drawn on in place of the look's, in 2D
  const lookCode = r.style !== undefined && !world ? { ...await lookCodeOf(doc, motion).catch(() => ({ shared: {} as Record<string, string> })), style: r.style } : await lookCodeOf(doc, motion, in3d ? '3d' : undefined), look3d = world ? await readLook3d(world) : null;
  const look = look3d ? { name: look3d.name, notes: look3d.notes, style: look3d.style } : typeof motion.look === 'string'
    ? { name: doc.looks2d?.find(l => l.id === motion.look)?.name ?? motion.look, notes: doc.looks2d?.find(l => l.id === motion.look)?.notes, style: lookCode.style }
    : await (async () => { const lib = await readLibraryLook((motion.look as { library: string }).library), v = versionOf(lib, (motion.look as { version: string }).version); return { name: lib.name, notes: v.notes, style: lookCode.style }; })();
  // a variant draws its base: the base's code, as the sequence would draw it
  const codes = r.key ? await codesFor(r.board, motion, r.key) : (await componentsOf(r.board, motion)).codes;
  const base = def.extends ? codes.find(k => k.type === def.extends) : undefined;
  if (def.extends && !base) throw new Error(`"${r.type}" extends "${def.extends}", which has no code yet: write that one first.`);

  const draw = async (code: string): Promise<SpecimenResult> => {
    // a 3D world's component: built by Three.js in the 3D look, seen from three-quarters at rest and through its channels
    if (look3d) {
      const input3d: Specimen3DInput = { style: look3d.style, codes: [{ type: r.type, code }], type: r.type, def, samples: uses.slice(0, 4).map(u => ({ label: u.id, params: u.params })) };
      const page = await readyMgPage();
      try { return await page.evaluate(i => window.__mg3d!.specimens(JSON.parse(i) as Specimen3DInput), JSON.stringify(input3d)); }
      catch (e) { if (!await mgPageAlive(page)) throw new Error(`The render page stopped while building ${r.type}'s specimens: ${(e as Error).message.split('\n')[0]}`); return { sheet: '', errors: [(e as Error).message.split('\n')[0]], impure: [], readsTime: [] }; }
    }
    const input: SpecimenInput = {
      components: componentsSource(lookCode.style, [...KIT_CODE, ...(base ? [base] : []), { type: r.type, base: def.extends, code }], lookCode.shared, 'cut'),
      type: r.type, def, samples: uses.slice(0, 4).map(u => ({ label: u.id, params: u.params, box: u.box })), assets: readyAssets(doc),
    };
    // the page gone (reloaded, crashed) is not the code's fault: it is drawn again once the page is back, and the job
    // stops rather than send the code back if it does not come back
    for (let tries = 0; ; tries++) {
      const page = await readyMgPage();
      try { return await page.evaluate(i => window.__mg!.specimens(JSON.parse(i) as SpecimenInput), JSON.stringify(input)); }
      catch (e) {
        const why = (e as Error).message.split('\n')[0];
        if (await mgPageAlive(page)) return { sheet: '', errors: [why], impure: [], readsTime: [] };
        if (tries) throw new Error(`The render page stopped while drawing ${r.type}'s specimens: ${why}`);
      }
    }
  };
  // the video's other kinds of thing, and the code of the two nearest to this one, so the family is drawn in one hand
  const words = (t: string) => new Set(t.toLowerCase().match(/[a-z]{4,}/g) ?? []), mine = words(`${r.type} ${def.about}`);
  const near = (t: string, about: string) => [...words(`${t} ${about}`)].filter(w => mine.has(w)).length;
  const others = Object.entries(all).filter(([t, d]) => t !== r.type && !(t in KIT_DEFS) && !d.parts).map(([t, d]) => ({ type: t, about: d.about, near: near(t, d.about) }));
  const coded = new Map(codes.map(k => [k.type, k.code]));
  const nearest = new Set(others.filter(o => coded.has(o.type) && o.near > 0).sort((a, b) => b.near - a.near).slice(0, 2).map(o => o.type));
  const siblings = look3d ? [] : others.slice(0, 30).map(o => ({ type: o.type, about: o.about, ...(nearest.has(o.type) && { code: coded.get(o.type)!.slice(0, 6000) }) }));
  // the pictures of the real thing, from the video's assets the type names
  const refAssets = (def.refs ?? []).flatMap(id => { const a = doc.assets?.find(x => x.id === id && x.file); return a ? [a] : []; }).slice(0, 4);
  const refs = (await Promise.all(refAssets.map(a => readFile(path.join(DATA_ROOT, a.file!.src)).then(b => ({ name: a.name, b64: b.toString('base64') }), () => null)))).filter((x): x is { name: string; b64: string } => !!x);
  const approach = doc.approach || doc.plan === 'graph' ? await readApproach(doc.approach).catch(() => undefined) : undefined;
  const pictures = look3d ? [] : await lookPictures(doc, motion);
  // the part at rest held up to the area of a picture: the one its ref line names, or one given
  const compare = async (code: string, given?: Picture & { area?: [number, number, number, number] }): Promise<CompareResult | null> => {
    if (look3d) return null;
    const at = given ? { picture: -1, area: given.area } : refLine(code), pic = given ?? (at ? pictures[at.picture] : undefined);
    if (!at || !pic) return null;
    const u = uses[0], sample = u ? { label: u.id, params: u.params, box: u.box } : { label: r.type, params: {}, box: [-def.size[0] / 2, -def.size[1] / 2, def.size[0], def.size[1]] as [number, number, number, number] };
    const input: CompareInput = {
      components: componentsSource(lookCode.style, [...KIT_CODE, ...(base ? [base] : []), { type: r.type, base: def.extends, code }], lookCode.shared, 'cut'),
      type: r.type, def, sample, assets: readyAssets(doc), picture: `data:${pic.mime};base64,${pic.b64}`, area: at.area, label: given ? pic.name : `picture ${at.picture + 1}`,
    };
    const page = await readyMgPage();
    try { const c = await page.evaluate(i => window.__mg!.compare(JSON.parse(i) as CompareInput), JSON.stringify(input)); return c.image ? c : null; }
    catch (e) { if (!await mgPageAlive(page)) throw new Error(`The render page stopped while holding ${r.type} up to the picture.`); return null; }
  };
  // the thing measured in the creator's picture that it is drawn from by hand, and the part held up to its regions
  const mfor = look3d ? null : measureFor(motion, r.type), measure = mfor && await readMeasure(r.board, mfor[1]);
  const measured = async (code: string): Promise<MeasureCheck | null> => {
    if (!mfor || !measure) return null;
    const u = uses[0], sample = u ? { label: u.id, params: u.params, box: u.box } : { label: r.type, params: {}, box: [-def.size[0] / 2, -def.size[1] / 2, def.size[0], def.size[1]] as [number, number, number, number] };
    const input: AtMeasureInput = {
      components: componentsSource(lookCode.style, [...KIT_CODE, ...(base ? [base] : []), { type: r.type, base: def.extends, code }], lookCode.shared, 'cut'),
      type: r.type, def, sample, assets: readyAssets(doc), units: measure.data.units,
    };
    const page = await readyMgPage();
    const got = await page.evaluate(i => window.__mg!.atMeasure(JSON.parse(i) as AtMeasureInput), JSON.stringify(input))
      .catch(async e => { if (!await mgPageAlive(page)) throw new Error(`The render page stopped while holding ${r.type} up to ${mfor[0]}.`); return { image: '', error: (e as Error).message }; });
    return got.image ? checkMeasure(r.board, mfor[0], mfor[1], got.image) : null;
  };
  const measuredBrief = mfor && measure ? { name: mfor[0], size: measure.data.size, regions: regionLines(measure.data), map: measure.map } : null;
  return { doc, motion, def, uses, look, base, draw, look3d, siblings, refs, approach, pictures, compare, measured, measuredBrief };
}

/**
 * A type's code drawn as it would be kept, with no model: its specimen sheet, and the part held up to the creator's
 * picture (where its ref line says it is in them, or a picture given). code: the code to draw (its kept code when left
 * out); patch: a turn of the look to draw it with instead of the board's.
 */
export async function partCheck(r: { board: string; type: string; key?: string; code?: string; patch?: LookPatch | null; style?: string; picture?: Picture & { area?: [number, number, number, number] } }) {
  const s = await setup(r), file = (r.key ? s.motion.sequences[r.key].components![r.type] : s.motion.components[r.type])?.code?.file;
  const code = r.code ?? (file ? await readFile(codePath(r.board, file), 'utf8') : null);
  if (code === null) throw new Error(`"${r.type}" has no code yet.`);
  const check = s.look3d ? code3dProblems : codeProblems, rules = check(code);
  const sheet = rules.length ? null : await s.draw(code), problems = problemsOf(code, sheet, !!s.look3d);
  const fine = sheet && !problems.some(p => p.level === 'error');
  const [compare, measured] = fine ? await Promise.all([s.compare(code, r.picture), s.measured(code)]) : [null, null];
  return { code, sheet, problems, compare, measured, ref: refLine(code), pictures: s.pictures.length };
}

const problemsOf = (code: string, s: SpecimenResult | null, dim3 = false): Problem[] => [
  ...(dim3 ? code3dProblems(code) : codeProblems(code)).map(m => ({ level: 'error' as const, where: 'code', message: m })),
  ...(s?.errors ?? []).map(m => ({ level: 'error' as const, where: 'specimen', message: m })),
  ...(s?.impure ?? []).map(m => ({ level: 'error' as const, where: 'specimen', message: `${m} draws differently twice with the same params and channels.` })),
  ...(s?.readsTime ?? []).map(m => ({ level: 'warning' as const, where: 'specimen', message: `${m} changes with the ambient clock alone (fine only for its own idle motion).` })),
];
async function saveSheet(r: ComponentRequest, sheet: SpecimenResult | null) {
  if (!sheet?.sheet) return;
  await mkdir(path.dirname(sheetFile(r.board, r.type, r.key)), { recursive: true });
  await writeFile(sheetFile(r.board, r.type, r.key), Buffer.from(sheet.sheet.replace(/^data:image\/\w+;base64,/, ''), 'base64'));
}

/** A type's code as it is kept, drawn again on its specimen sheet, with no model: the sheet is saved when it passes. */
export async function checkComponent(r: Pick<ComponentRequest, 'board' | 'type' | 'key'>) {
  const motion = await readMotion(r.board), file = (r.key ? motion?.sequences[r.key]?.components?.[r.type] : motion?.components[r.type])?.code?.file;
  if (!file) throw new Error(`"${r.type}" has no code yet.`);
  const { sheet, problems } = await partCheck(r);
  if (!problems.some(p => p.level === 'error')) await saveSheet(r, sheet);
  return { file, problems, sheet: sheet?.sheet ? sheetUrl(r.board, r.type, r.key) : null };
}

async function write(r: ComponentRequest, log: (line: string) => void) {
  const engine = r.engine ?? 'claude', model = r.model ?? 'claude-opus-5-5';
  const { motion, def, uses, look, base, draw, look3d, siblings, refs, approach, pictures, compare, measured, measuredBrief } = await setup(r), check = look3d ? code3dProblems : codeProblems;
  const chat = engineClient(engine, { effort: r.effort, json: false });
  let cost = 0, spend: Spend | undefined;
  const job = `motion:component ${r.type}${r.key ? ` (${r.key})` : ''}`;
  const ask = async (messages: ChatMessage[]) => { const reply = await chat.chat({ model, messages, job }); cost += reply.cost ?? 0; spend = addSpend(spend, reply); return reply.content; };

  // the creator's pictures of the look go after the real thing's, at most four pictures in all
  const shown = pictures.slice(0, Math.max(0, 4 - refs.length));
  const vectors = Object.entries(motion.vectors ?? {}).map(([name, v]) => ({ name, size: v.size, parts: Object.keys(v.parts ?? {}) }));
  const extra = { refs: refs.map(x => x.name), ...(shown.length && { pictures: shown.length }), ...(vectors.length && { vectors }), ...(approach && { approach: { name: approach.name, body: approach.body } }), ...(measuredBrief && { measured: measuredBrief }) };
  // the creator's rules for the video (kept by its chats), which every part is built to as well
  const rules = (await readDecisions(r.board).catch(() => [])).map(d => `- ${d.text}`).join('\n');
  const messages: ChatMessage[] = [{
    role: 'user', content: (rules ? `# The creator's rules for this video (keep every one)\n${rules}\n\n` : '') + (look3d ? component3dPrompt({ type: r.type, def, uses, look, examples: examplesFor(look3d, r.type), ...extra }) : componentPrompt({ type: r.type, def, uses, look, base: base && { type: base.type, code: base.code }, siblings, ...extra })),
    ...(refs.length + shown.length + (measuredBrief ? 1 : 0) && { images: [...refs.map(x => x.b64), ...shown.map(x => x.b64), ...(measuredBrief ? [measuredBrief.map.replace(/^data:image\/\w+;base64,/, '')] : [])] }),
  }];
  // a reply is search and replace blocks on the code it answers, or the whole code
  const codeOf = (reply: string, before: string): { code: string; problems: string[] } => {
    const edited = before ? applyEdits(before, reply) : null;
    return edited ?? { code: extractCode(reply), problems: [] };
  };
  let code = '', sheet: SpecimenResult | null = null, problems: Problem[] = [];
  for (let round = 0; round <= REPAIRS; round++) {
    log(round ? `Sending it back (${problems.filter(p => p.level === 'error').length} errors)…` : `Asking ${model} for ${r.type}…`);
    const reply = await ask(messages);
    messages.push({ role: 'assistant', content: reply });
    const got = codeOf(reply, code);
    code = got.code;
    sheet = check(code).length ? null : await draw(code);
    problems = [...got.problems.map(m => ({ level: 'error' as const, where: 'edit', message: m })), ...problemsOf(code, sheet, !!look3d)];
    const errors = problems.filter(p => p.level === 'error');
    log(`${code.split('\n').length} lines; ${errors.length} errors, ${problems.length - errors.length} warnings.`);
    if (!errors.length) break;
    messages.push({ role: 'user', content: `The code does not pass its checks:\n${errors.map(p => `- ${p.where}: ${p.message}`).join('\n')}\n\n${CODE_EDITS}` });
  }
  // It looks at its sheet once: what does not match the descriptions or the look, it fixes. A part drawn from a measure
  // looks again, held up to its regions, while each look brings it closer (at most MEASURED_LOOKS).
  let held3 = !r.noReview && sheet?.sheet && !problems.some(p => p.level === 'error') ? await measured(code) : null;
  for (let look = 0; held3 && look < MEASURED_LOOKS; look++) {
    log(`Holding it up to ${held3.name}: ${held3.colour}% in place…`);
    messages.push({ role: 'user', content: `Here is your component drawn: its specimen sheet, then your part at rest held up to the regions it was measured from. ${checkLines(held3)} Bring the shapes and colours closer to the regions' points, most off first. ${CODE_EDITS}\nIf it is as close as it can be, reply with the single word OK.`, images: [sheet!.sheet, held3.image].map(x => x.replace(/^data:image\/\w+;base64,/, '')) });
    const reply = await ask(messages);
    messages.push({ role: 'assistant', content: reply });
    if (/^\s*OK\.?\s*$/i.test(reply) || !(/```/.test(reply) || /<{3,}\s*SEARCH/.test(reply))) { log('It found it as close as it can be.'); break; }
    const got = codeOf(reply, code), s2 = got.problems.length || check(got.code).length ? null : await draw(got.code), p2 = problemsOf(got.code, s2, !!look3d);
    const h2 = s2 && !got.problems.length && !p2.some(p => p.level === 'error') ? await measured(got.code) : null;
    if (!h2 || h2.colour < held3.colour) { log(h2 ? `It came out further off (${h2.colour}%): the code before it is kept.` : 'Its fix did not pass the checks: the code before it is kept.'); break; }
    code = got.code; sheet = s2; problems = p2; held3 = h2;
  }
  if (!r.noReview && !held3 && sheet?.sheet && !problems.some(p => p.level === 'error')) {
    log('Looking at its specimen sheet…');
    const held = await compare(code);
    const said = `Here is your component drawn: its specimen sheet, each node at rest, then every channel at 0, ½ and 1 (the dashed rectangle is its box).${held ? ` Then your part at rest beside the area of the creator's picture your ref line names, at the same height, and laid over it at half strength, each under a grid of tenths, with the main colours of each and their hex (width over height: the area ${held.aspect.picture}, your part ${held.aspect.part}).${held.silhouette ? ` The cyan line is the thing cut out of the picture: its silhouette and yours overlap ${held.silhouette.overlap}%, and its outline in your part's own units is ${JSON.stringify(held.silhouette.points)}: draw the outer shapes as curves through those points.${held.silhouette.partial ? ' The cyan cut caught only a piece of the thing (its soft edges let the flood in): judge the rest by eye; the overlap and outline count only that piece.' : ''}` : ''} Match its silhouette, proportions, parts, pose, colours and shading to the picture; move the ref line if it misses the thing.` : ''} Compare it with the descriptions and the look. If anything is wrong (a part missing, a wrong colour, nothing at 1, a channel that changes nothing, drawing outside its box${held ? ', a shape or a colour unlike the picture' : ''}), fix it. ${CODE_EDITS}\nIf it is right, reply with the single word OK.`;
    messages.push({ role: 'user', content: said, images: [sheet.sheet, ...(held ? [held.image] : [])].map(x => x.replace(/^data:image\/\w+;base64,/, '')) });
    const reply = await ask(messages);
    if (!/^\s*OK\.?\s*$/i.test(reply) && (/```/.test(reply) || /<{3,}\s*SEARCH/.test(reply))) {
      const got = codeOf(reply, code), s2 = got.problems.length || check(got.code).length ? null : await draw(got.code), p2 = problemsOf(got.code, s2, !!look3d);
      if (!got.problems.length && s2 && !p2.some(p => p.level === 'error')) { code = got.code; sheet = s2; problems = p2; log('It fixed what it saw.'); }
      else log('Its fix did not pass the checks: the code before it is kept.');
    } else log('It found the sheet right.');
  }

  const file = codeFile(r.type, r.key);
  await mkdir(path.dirname(codePath(r.board, file)), { recursive: true });
  await writeFile(codePath(r.board, file), `${code.trim()}\n`);
  await saveSheet(r, sheet);
  const made = { by: engine, model, at: Date.now(), cost: Math.round(cost * 10000) / 10000, ...(spend && { spend }) };
  await updateMotion(r.board, () => undefined, current => {
    const latest = current ?? motion;
    if (r.key) latest.sequences[r.key].components![r.type] = { ...latest.sequences[r.key].components![r.type], code: { file }, made };
    else latest.components[r.type] = { ...latest.components[r.type], code: { ...latest.components[r.type].code, file }, made };
    return latest;
  });
  return { file, sheet: sheet?.sheet ? sheetUrl(r.board, r.type, r.key) : null, problems, cost: Math.round(cost * 10000) / 10000, spend };
}

/** A type's code as it is kept, for the workspace. */
export async function readComponentCode(board: string, file: string) { return readFile(codePath(board, file), 'utf8'); }
