// A video produced from its reference pictures in one action (POST …/motion/produce), as a process of its own so it
// carries on through the API's restarts:
//   1. the look's base, written from the pictures: its palette, ground and drawing helpers (a library look, kept with
//      the pictures), when the board has no motion graph look yet;
//   2. every scene written as a graph by the sequence agent, played in the video, and the code of every type it places
//      that has none, written in the look, scene after scene;
//   3. the code the components repeat (a face, a shadow, an outline) lifted into the look's style as helpers, kept only
//      when every component still draws with it, so the look comes out of the video and serves the next one;
//   4. the review loop on the whole video (tools/chat/review-loop.ts) against the pictures, for the rounds asked
//      (none: it ends after 3).
// Its state is kept beside the motion graph (<board>.produce.json) for the page to follow; a scene already playing a
// take is not written again, so a run stopped part way carries on where it was when started again.
import { existsSync } from 'node:fs';
import { appendFile, copyFile, mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ANIMATIC_SYSTEM, extractCode, repairCodePrompt, stylePrompt } from '../../src/storyboard/animatic.ts';
import { applyEdits } from '../../src/storyboard/canvas-objects.ts';
import { LOOP_ROUNDS, type Chat, type ChatImage } from '../../src/chat/types.ts';
import type { ChatMessage } from '../../src/agents/ollama.ts';
import type { MotionDoc } from '../../src/mg/types.ts';
import type { StoryboardDoc } from '../../src/storyboard/types.ts';
import { checkAnimaticCode } from '../animatic-check.ts';
import { engineClient } from '../engine-client.ts';
import { readRef } from '../image-store.ts';
import { createLibraryLook, readLibraryLook, updateLibraryLook } from '../look-library-store.ts';
import { readStoryboard } from '../storyboard-store.ts';
import { imagesDir, newId, writeChat } from '../chat/store.ts';
import { runLoop } from '../chat/review-loop.ts';
import { checkComponent, writeComponent } from './component-agent.ts';
import { missingTypes } from './components-job.ts';
import { writeSequence } from './sequence-agent.ts';
import { codePath, componentsOf, motionPath, readMotion, updateMotion, writeMotion } from './store.ts';

export type ProduceStep = 'look' | 'scenes' | 'lift' | 'review' | 'done';
export interface ProduceRequest { engine: string; model: string; effort?: string; rounds: number }
export interface ProduceState extends ProduceRequest {
  status: 'running' | 'done' | 'failed' | 'stopped';
  step: ProduceStep;
  started: number; ended?: number; pid?: number;
  /** The library look it made (or the board's, when it had one). */
  look?: { library: string; version: string; name: string; made: boolean };
  /** The scene being written, and the scenes written so far (by id), with the take each plays. */
  scene?: string; written: Record<string, string>;
  /** The types whose code was written, and those that failed. */
  coded: string[]; failed: { what: string; error: string }[];
  /** What the lift moved into the look, or why it kept the code as it was. */
  lifted?: { helpers: string[]; types: string[] } | { kept: string };
  /** The review loop's chat, once it starts. */
  chat?: string;
  /** What it is doing now, in a line. */
  doing: string;
  error?: string;
}

/** The most the lift's reply may write: what the style gains, and its edits to the components. */
const LIFT_TOKENS = 32_000;
const REPAIRS = 2;

export const produceFile = (board: string) => motionPath(board).replace(/\.json$/, '.produce.json');
export async function readProduce(board: string): Promise<ProduceState | null> {
  return readFile(produceFile(board), 'utf8').then(t => JSON.parse(t) as ProduceState, () => null);
}
async function saveProduce(board: string, state: ProduceState) {
  const file = produceFile(board), tmp = `${file}.${process.pid}.tmp`;
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(tmp, JSON.stringify(state, null, 2));
  await rename(tmp, file);
}
/** Whether a state's process is still alive (a run killed with the machine leaves "running" behind). */
export function produceAlive(s: ProduceState | null): boolean {
  if (s?.status !== 'running' || !s.pid) return false;
  try { process.kill(s.pid, 0); return true; } catch { return false; }
}

/** What stands in the way of producing a board from its pictures, or null. */
export function produceProblem(doc: StoryboardDoc, motion: MotionDoc | null): string | null {
  if (doc.plan !== 'graph') return 'Only a storyboard planned as a motion graph is produced this way.';
  if (!doc.scenes.some(s => s.draft)) return 'No scene has a draft from the plan.';
  if (!motion?.look && !doc.planRefs?.length) return 'Attach reference pictures when planning, or pick the look in Look & style first: the look is written from the pictures.';
  if (!motion?.look && doc.approach && doc.approach !== 'paper-2d') return 'The look written from the pictures is a 2D look: for 2D and 3D or 3D, pick the 3D world in Look & style first.';
  return null;
}

class Stopped extends Error {}

export async function runProduce(board: string, request: ProduceRequest, signal: AbortSignal, log: (line: string) => void): Promise<ProduceState['status']> {
  let state: ProduceState = (await readProduce(board)) ?? { ...request, status: 'running', step: 'look', started: Date.now(), written: {}, coded: [], failed: [], doing: 'Starting' };
  state = { ...state, ...request, status: 'running', pid: process.pid, started: state.status === 'running' ? state.started : Date.now(), ended: undefined, error: undefined };
  const set = async (p: Partial<ProduceState>) => { state = { ...state, ...p }; await saveProduce(board, state); if (p.doing) log(p.doing); };
  const live = () => { if (signal.aborted) throw new Stopped(); };
  const engine = { engine: request.engine, model: request.model, ...(request.effort && { effort: request.effort }) };
  await set({ doing: 'Starting' });
  try {
    let doc = await readStoryboard(board);
    const problem = produceProblem(doc, await readMotion(board));
    if (problem) throw new Error(problem);
    const refs = (await Promise.all((doc.planRefs ?? []).map(r => readRef(r.src)))).filter(r => r !== null);

    // 1. the look
    let motion = await readMotion(board);
    if (!motion?.look) {
      await set({ step: 'look', doing: 'Writing the look from the reference pictures' });
      const made = await writeLookBase(doc, refs.map(r => r.bytes.toString('base64')), engine, signal);
      motion = { ...(motion ?? { version: 1, components: {}, sequences: {} }), look: { library: made.library, version: made.version } };
      await writeMotion(board, motion);
      await set({ look: { ...made, made: true } });
    } else if (!state.look) {
      const l = motion.look;
      await set({ look: typeof l === 'string' ? { library: l, version: '', name: l, made: false } : { library: l.library, version: l.version, name: (await readLibraryLook(l.library).catch(() => null))?.name ?? l.library, made: false } });
    }
    live();

    // 2. every scene, then the code of the types it places
    await set({ step: 'scenes' });
    for (const [i, scene] of doc.scenes.entries()) {
      live();
      motion = (await readMotion(board))!;
      // a scene already playing a take (written earlier, or a shot through it) is kept
      if (motion.play?.[scene.id]) { if (!state.written[scene.id]) await set({ written: { ...state.written, [scene.id]: motion.play[scene.id] } }); continue; }
      if (!scene.draft) continue;
      await set({ scene: scene.id, doing: `Writing scene ${i + 1} of ${doc.scenes.length} as a graph: ${scene.title}` });
      let key: string;
      try {
        const r = await writeSequence({ board, scene: scene.id, take: 'v1', ...engine }, line => log(`  ${scene.id}: ${line}`)) as { key: string };
        key = r.key;
      } catch (e) {
        if (signal.aborted) throw new Stopped();
        await set({ failed: [...state.failed, { what: `scene ${scene.id}`, error: (e as Error).message }] });
        continue;
      }
      await updateMotion(board, m => {
        if (!m) return null;
        const span = m.sequences[key]?.span ?? [scene.id];
        m.play = { ...m.play, ...Object.fromEntries(span.map(id => [id, key])) };
        return m;
      }, m => m);
      await set({ written: { ...state.written, [scene.id]: key } });
      for (const t of await missingTypes(board, key)) {
        live();
        await set({ doing: `Writing the code of ${t.type} (scene ${i + 1})` });
        try {
          const r = await writeComponent({ board, type: t.type, key: t.own ? key : undefined, ...engine }, line => log(`  ${t.type}: ${line}`));
          const errors = r.problems.filter(p => p.level === 'error');
          if (errors.length) await set({ failed: [...state.failed, { what: t.type, error: `saved with ${errors.length} errors left: ${errors[0].message}` }] });
          else await set({ coded: [...state.coded, t.type] });
        } catch (e) {
          if (signal.aborted) throw new Stopped();
          await set({ failed: [...state.failed, { what: t.type, error: (e as Error).message }] });
        }
      }
    }
    live();

    // 3. the lift
    motion = (await readMotion(board))!;
    if (typeof motion.look !== 'string' && motion.look.dim !== '3d' && state.look?.made) {
      await set({ step: 'lift', scene: undefined, doing: 'Lifting the code the components repeat into the look' });
      await set({ lifted: await lift(board, motion.look, refs.map(r => r.bytes.toString('base64')), engine, signal, log) });
    }
    live();

    // 4. the review loop
    if (request.rounds > 0) {
      doc = await readStoryboard(board);
      motion = (await readMotion(board))!;
      const scenes = doc.scenes.filter(s => motion!.play?.[s.id]).map(s => s.id);
      if (scenes.length) {
        const chat = await reviewChat(board, doc, scenes, request);
        await set({ step: 'review', chat, doing: `Reviewing the whole video against the pictures (${request.rounds} round${request.rounds === 1 ? '' : 's'})` });
        const status = await runLoop(board, chat, signal, log);
        if (status === 'stopped') throw new Stopped();
        if (status === 'failed') await set({ failed: [...state.failed, { what: 'review', error: 'the review loop failed: see its chat' }] });
      }
    }
    await set({ step: 'done', status: 'done', ended: Date.now(), scene: undefined, doing: `Done: ${Object.keys(state.written).length} scenes in ${state.look?.name ?? 'the look'}${state.failed.length ? `, ${state.failed.length} left to look at` : ''}` });
    return 'done';
  } catch (e) {
    if (e instanceof Stopped || signal.aborted) { await set({ status: 'stopped', ended: Date.now(), doing: 'Stopped: what it wrote stays' }); return 'stopped'; }
    await set({ status: 'failed', ended: Date.now(), error: (e as Error).message, doing: `Failed: ${(e as Error).message}` });
    return 'failed';
  }
}

type Engine = { engine: string; model: string; effort?: string };

/** Code asked for until it runs: errors sent back, warnings while there are repairs left. */
async function codeUntilItRuns(messages: ChatMessage[], check: (code: string) => { errors: string[]; warnings: string[] }, e: Engine, signal: AbortSignal, numPredict: number) {
  const client = engineClient(e.engine, { effort: e.effort, json: false });
  for (let attempt = 0; ; attempt++) {
    const reply = await client.chat({ model: e.model, messages, signal, temperature: 0.6, numCtx: 32_768, numPredict, job: 'motion:produce look' });
    const code = extractCode(reply.content);
    const { errors, warnings } = code ? check(code) : { errors: ['The reply has no code in it.'], warnings: [] };
    if (!errors.length && (!warnings.length || attempt >= REPAIRS)) return code;
    if (attempt >= REPAIRS) throw new Error(errors.slice(0, 2).join(' '));
    messages = [...messages, { role: 'assistant', content: reply.content }, { role: 'user', content: repairCodePrompt([...errors, ...warnings]) }];
  }
}

/**
 * The look's base from the pictures: one style (palette P, ground, LOOK and a helper for each of the video's kinds of
 * thing), checked until it runs, saved as a new library look with the pictures as its references.
 */
async function writeLookBase(doc: StoryboardDoc, images: string[], e: Engine, signal: AbortSignal): Promise<{ library: string; version: string; name: string }> {
  const name = `Look of ${doc.title}`.slice(0, 80);
  const depict = (doc.entities ?? []).map(x => `${x.name}: ${x.means}`);
  // the things in words only: each is drawn once, as its component, so none is written here and again there
  const prompt = stylePrompt({ doc, pictures: images.length, restyle: 'scenes', depict, base: true })
    + '\n\nThis style is the base of a motion graph look: every kind of thing in the video is a component written later on top of it, calling its palette and helpers, so put what they share here (the palette, the ground, the light, how a line, a fill, a shadow and a face are drawn) and keep each helper small and general.';
  const style = await codeUntilItRuns([{ role: 'system', content: ANIMATIC_SYSTEM }, { role: 'user', content: prompt, ...(images.length && { images }) }],
    code => checkAnimaticCode(code, null, 'cut', 6, [0, 1.7, 5]), e, signal, 12_000);
  const look = await createLibraryLook(name, `From the storyboard "${doc.title}", written from its reference pictures, and lifted from its components once they were written.`, (doc.planRefs ?? []).map(r => r.src));
  const version = look.versions[0].id;
  await updateLibraryLook(look.id, l => ({ ...l, versions: l.versions.map(v => v.id !== version ? v : { ...v, sketch: { style, scenes: {}, at: Date.now(), engine: e.engine, model: e.model } }) }));
  return { library: look.id, version, name };
}

const LIFT_SYSTEM = `You refactor the code of an explainer video's look. The look's style is Canvas 2D code that every component of the video runs on top of: its palette P, its ground, LOOK, and helpers. Each component is a function that draws one kind of thing, calling the style's palette and helpers.

Find what the components repeat: the same drawing written in several of them (a face, eyes, a soft shadow, an outline, a highlight, a rounded panel, a hand), or a colour written as a literal where P has it or should. Move each into the style as a small general helper, or a key of P, and make the components call it. Change nothing a viewer would see: every component must draw exactly as before.

Rules:
- Keep every name the style has now (P's keys, LOOK, every helper and its arguments): other code calls them. Add, never rename or remove.
- A helper takes the canvas context and plain values as arguments, and reads nothing but its arguments, P and LOOK.
- Only lift what at least two components repeat. Leave a component untouched when it shares nothing.

Reply with only what changes, never code that stays as it is:
- What the style gains, in one \`\`\`js block whose first line is "// style: add": the new helpers, and each new colour as a line P.<key> = '#…';. It is added after the style as it is.
- Then, for each component you changed, a line "// type: <its type>" followed by search and replace blocks:
<<<<<<< SEARCH
lines copied exactly from that component, enough of them to match one place only
=======
the lines to put there instead
>>>>>>> REPLACE
Nothing else.`;

/**
 * The reply's changes: what the style gains (added after it), and each component's code with its search and replace
 * blocks applied (a code block under its type line with no blocks is taken as the whole code), with the blocks that did not apply.
 */
function liftChanges(text: string, before: Record<string, string>): { add?: string; types: Record<string, string>; problems: string[] } {
  const out: { add?: string; types: Record<string, string>; problems: string[] } = { types: {}, problems: [] };
  for (const m of text.matchAll(/```(?:js|javascript)?\s*\n([\s\S]*?)```/g)) {
    const code = m[1].trim();
    if (/^\/\/\s*style\b/i.test(code.split('\n')[0].trim())) out.add = code.split('\n').slice(1).join('\n').trim();
  }
  const heads = [...text.matchAll(/^[ \t]*\/\/\s*type:\s*([\w-]+)[^\n]*$/gm)];
  for (const [i, h] of heads.entries()) {
    const type = h[1], part = text.slice(h.index! + h[0].length, heads[i + 1]?.index ?? text.length);
    if (!(type in before)) continue;
    const edited = applyEdits(before[type], part);
    if (edited) { out.types[type] = edited.code; out.problems.push(...edited.problems.map(p => `${type}: ${p}`)); continue; }
    const whole = /^([\s\S]*?)```/.exec(part)?.[1].trim();
    if (whole && /\bfunction\s+draw\s*\(/.test(whole)) out.types[type] = whole;
  }
  return out;
}

/**
 * The repeated code of the board's components lifted into the look's style: what the style gains is added after it,
 * and the components are changed by edits. The new style and the changed components are written, then every component is drawn again; if one fails, the errors go back once, and if it still fails,
 * everything is put back as it was.
 */
async function lift(board: string, look: { library: string; version: string }, images: string[], e: Engine, signal: AbortSignal, log: (line: string) => void): Promise<NonNullable<ProduceState['lifted']>> {
  const motion = (await readMotion(board))!;
  const { codes } = await componentsOf(board, motion);
  const board_ = codes.filter(c => motion.components[c.type]?.code?.file);
  if (board_.length < 2) return { kept: 'fewer than two components to share code' };
  const lib = await readLibraryLook(look.library), version = lib.versions.find(v => v.id === look.version);
  const style = version?.sketch?.style;
  if (!style) return { kept: 'the look has no style' };
  const files = Object.fromEntries(board_.map(c => [c.type, motion.components[c.type].code!.file]));
  const before = Object.fromEntries(await Promise.all(board_.map(async c => [c.type, await readFile(codePath(board, files[c.type]), 'utf8')] as const)));
  const client = engineClient(e.engine, { effort: e.effort, json: false });
  const messages: ChatMessage[] = [{ role: 'system', content: LIFT_SYSTEM }, {
    role: 'user',
    content: `# The look's style\n\`\`\`js\n${style}\n\`\`\`\n\n# The components\n${board_.map(c => `## ${c.type}\n\`\`\`js\n${before[c.type]}\n\`\`\``).join('\n\n')}${images.length ? '\n\nThe pictures attached are the look\'s references: what the helpers draw keeps their hand.' : ''}`,
    ...(images.length && { images: images.slice(0, 3) }),
  }];
  const putBack = async () => {
    await setStyle(look, style);
    for (const [type, code] of Object.entries(before)) await writeFile(codePath(board, files[type]), code);
  };
  for (let attempt = 0; attempt <= 1; attempt++) {
    if (signal.aborted) throw new Stopped();
    const reply = await client.chat({ model: e.model, messages, signal, temperature: 0.3, numCtx: 64_000, numPredict: LIFT_TOKENS, job: 'motion:produce lift' });
    const got = liftChanges(reply.content, before), changed = Object.keys(got.types).filter(t => t in files && got.types[t] !== before[t]);
    if (!got.add && !changed.length) return { kept: 'the lift found nothing the components repeat' };
    const next = got.add ? `${style}\n\n// lifted from the components\n${got.add}\n` : style;
    const errs = [...got.problems, ...checkAnimaticCode(next, null, 'cut', 6, [0, 1.7, 5]).errors];
    if (errs.length) {
      messages.push({ role: 'assistant', content: reply.content }, { role: 'user', content: `Not used: ${errs.slice(0, 4).join(' ')} Reply again with all of it, fixed, in the same form, against the style and the components as they were first shown.` });
      continue;
    }
    // the old code kept beside the new, as a hand edit is, so each can be put back from its history
    const history = codePath(board, '_history');
    await mkdir(history, { recursive: true });
    for (const t of changed) await copyFile(codePath(board, files[t]), path.join(history, `${files[t].replace(/[/@]/g, '_')}.${Date.now()}.js`)).catch(() => undefined);
    await setStyle(look, next);
    for (const t of changed) await writeFile(codePath(board, files[t]), got.types[t]);
    const broken: string[] = [];
    for (const c of board_) {
      const r = await checkComponent({ board, type: c.type }).catch(err => ({ problems: [{ level: 'error' as const, message: (err as Error).message }] }));
      const err = r.problems.find(p => p.level === 'error');
      if (err) broken.push(`${c.type}: ${err.message}`);
    }
    if (!broken.length) {
      const helpers = [...(got.add ?? '').matchAll(/^(?:function\s+|const\s+)(\w+)/gm)].map(m => m[1]);
      log(`lifted ${helpers.length} helpers into the look; ${changed.length} components now call them`);
      return { helpers, types: changed };
    }
    await putBack();
    if (attempt === 1) return { kept: `the lifted code broke ${broken.length} component${broken.length === 1 ? '' : 's'} (${broken[0]}), so it was put back` };
    messages.push({ role: 'assistant', content: reply.content }, { role: 'user', content: `With that style and those components, these no longer draw:\n${broken.slice(0, 8).map(b => `- ${b}`).join('\n')}\nReply again with all of it in the same form, against the style and the components as they were first shown, so every component draws as before.` });
  }
  return { kept: 'the lift could not be read' };
}

async function setStyle(look: { library: string; version: string }, style: string) {
  await updateLibraryLook(look.library, l => ({ ...l, versions: l.versions.map(v => v.id !== look.version || !v.sketch ? v : { ...v, sketch: { ...v.sketch, style, at: Date.now() } }) }));
}

/** The whole video's review loop, in a chat of its own, with the reference pictures and the aim to match them. */
async function reviewChat(board: string, doc: StoryboardDoc, scenes: string[], r: ProduceRequest): Promise<string> {
  const id = newId(), now = Date.now(), dir = imagesDir(board, id);
  await mkdir(dir, { recursive: true });
  const refs: ChatImage[] = [];
  for (const ref of (doc.planRefs ?? []).slice(0, 6)) {
    const got = await readRef(ref.src);
    if (!got) continue;
    const img = `img-${newId()}`, file = `${img}.${got.ext}`;
    await writeFile(path.join(dir, file), got.bytes);
    refs.push({ id: img, file, mime: got.ext === 'jpg' ? 'image/jpeg' : `image/${got.ext}`, ...(ref.note && { name: ref.note }) });
  }
  const notes = (doc.planRefs ?? []).filter(x => x.note).map(x => x.note).join('; ');
  const brief = `Match the reference pictures: the characters and things as they look there, their sizes against each other, the palette, line and shading.${notes ? ` The pictures show: ${notes}.` : ''}`;
  const chat: Chat = {
    id, scope: board, title: 'Review & improve · Whole video (produced from references)', at: now, updated: now,
    engine: { engine: r.engine as Chat['engine']['engine'], model: r.model, ...(r.effort && { effort: r.effort }) }, messages: [], approvals: [], changes: [], cost: 0, auto: true,
    loop: { kind: 'review', scope: 'video', scenes, brief, ...(refs.length && { refs }), round: 1, max: Math.min(LOOP_ROUNDS, Math.max(1, r.rounds)), step: 'review', status: 'running', started: now },
  };
  await writeChat(chat);
  return id;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [board, raw] = process.argv.slice(2);
  if (!board || !raw) { console.log('Usage: produce.ts <board> <request json>'); process.exit(1); }
  const { enableDetachedMonitor } = await import('../dev-monitor.ts');
  const { API_LOG } = await import('../api-process.ts');
  enableDetachedMonitor({ source: `Produce · ${board}`, board });
  const controller = new AbortController();
  process.on('SIGTERM', () => controller.abort());
  process.on('SIGINT', () => controller.abort());
  const log = (line: string) => { console.log(line); appendFile(API_LOG, `${new Date().toLocaleTimeString()} [produce ${board}] ${line}\n`).catch(() => undefined); };
  const status = await runProduce(board, JSON.parse(raw) as ProduceRequest, controller.signal, log).catch(e => { log(`failed: ${(e as Error).message}`); return 'failed' as const; });
  if (!existsSync(produceFile(board))) log('no state was written');
  process.exit(status === 'failed' ? 1 : 0);
}
