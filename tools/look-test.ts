// Testing the art direction as still frames: a Blender run builds a few moments of the video, one frame each,
// in a file of its own (blender/looks/<board>/<test>/look.blend), and the dev server renders them to
// renders/looks/<board>/<test>/0001.jpg… with no further tokens spent. A test can restyle an earlier test's
// stills instead of building the sets again, which is cheaper still.
//
// The stills are then reviewed against the look references (look-review.ts) and, when they miss the look, a fix
// pass gets the review to work from. Last, the test's look is written out as a kit (kit.blend and kit.json
// beside look.blend): its world, materials, node groups and render settings, which every shot and the sequence
// load once the director applies the test.
import { constants } from 'node:fs';
import { copyFile, mkdir, mkdtemp, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { LOOK_PRESETS, lookBudget } from '../src/storyboard/api.ts';
import { blenderLookSystem, lookCaption, lookFixBrief, lookTestBrief, stillId } from '../src/storyboard/prompt.ts';
import { BLENDER_FPS, BOARD_NAME, LOOK_ID, familyEngine, parseDecided, type LookKitInfo, type LookMoment, type LookRender, type LookReview, type LookSpec, type StoryboardDoc } from '../src/storyboard/types.ts';
import { connectBlenderTools } from './blender-agent.ts';
import { BLENDER_SHOT_MCP } from './blender-shot-agent.ts';
import { renderBlend, renderSetup } from './blender-shot-render.ts';
import { SHOT_ENV, type ShotSetup } from './blender-shot-store.ts';
import { runClaudeAgent, runGeminiAgent, runCodexAgent } from './cli-agent.ts';
import { reviewLook } from './look-review.ts';
import { imageType } from './mesh-store.ts';
import { runToolAgent } from './mcp-agent.ts';
import { exportKit, lookFile } from './look-kit.ts';
import { RENDERS_DIR, SCENES_DIR } from './scene-store.ts';
import { EXT, readRef, type ShotOptions, type ShotResult } from './shot-agent.ts';

export { LOOKS_DIR, exportKit, kitFile, lookFile, lookKit } from './look-kit.ts';
export const LOOK_RENDERS_DIR = path.join(RENDERS_DIR, 'looks');

const checked = (board: string, id: string) => {
  if (!BOARD_NAME.test(board) || !LOOK_ID.test(id)) throw Object.assign(new Error(`Invalid look test "${board}/${id}".`), { status: 400 });
  return [board, id];
};
export const lookStillsDir = (board: string, id: string) => path.join(LOOK_RENDERS_DIR, ...checked(board, id));

/** The look test's file: one frame per still, each marked with its moment, at the video's rate and frame. */
export function lookSetup(doc: StoryboardDoc, id: string, moments: LookMoment[], render: LookRender = 'cycles', spec?: LookSpec): ShotSetup {
  const preset = LOOK_PRESETS[render], family = spec?.family ?? 'realistic';
  return {
    path: lookFile(doc.id, id), name: doc.id, fps: BLENDER_FPS, frames: moments.length, width: 1920, height: 1080, still: true,
    shots: moments.map((m, k) => ({ id: stillId(moments, k), n: k + 1, title: doc.scenes.find(s => s.id === m.scene)!.title, start: k + 1, frames: 1 })),
    family, output: { engine: familyEngine(family, preset.engine), width: preset.width, height: preset.height },
  };
}

/** Remove a look test's file and stills. */
export async function removeLookTest(board: string, id: string) {
  await rm(path.dirname(lookFile(board, id)), { recursive: true, force: true });
  await rm(lookStillsDir(board, id), { recursive: true, force: true });
}

export interface LookOptions extends Omit<ShotOptions, 'index' | 'blocking' | 'direction' | 'fresh' | 'continuing'> {
  /** The test's id: where its files go. */
  id: string;
  notes: string;
  /** The art direction's parts, as tested: its family picks the recipes and the engine, its signatures are reviewed. */
  spec?: LookSpec;
  moments: LookMoment[];
  render: LookRender;
  /** An earlier test of the same moments whose stills this one restyles. */
  from?: { id: string; notes: string };
  /** Pictures beside the look references: those a generated art direction was written from. */
  refs?: string[];
  /** The animatic at each moment, as JPEG or PNG bytes, in the order of `moments`. */
  frames: Buffer[];
  /** Review the stills against the look references (on unless false). */
  review?: boolean;
  /** Fix passes a review may start when the stills miss the look (1 when left out; 0 reviews only). */
  fixes?: number;
  /** Told how many stills were rendered, also when the run then fails. */
  onStills?(n: number): void;
}

export interface LookResult extends ShotResult { decided: string[]; stills: number; review?: LookReview; kit?: LookKitInfo }

/** The pictures a look test aims for: the look references, then those its art direction was written from. */
export const lookRefs = (doc: StoryboardDoc, also: string[] = []) => [...new Set([...(doc.look?.refs ?? []), ...also])];

/** The pictures for a look test: the look references for every still, then each still's animatic, marked with its number. */
async function writeLookReferences(doc: StoryboardDoc, moments: LookMoment[], frames: Buffer[], also?: string[]) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'cs-motion-look-'));
  const look = (await Promise.all(lookRefs(doc, also).map(readRef))).filter(r => r !== null);
  const entries = [
    ...look.map((r, i) => ({ file: `look-${i + 1}.${r.ext}`, caption: `Look reference ${i + 1} of ${look.length}: "${r.src}". The look to aim for.`, bytes: r.bytes })),
    ...frames.slice(0, moments.length).map((bytes, k) => ({
      file: `still-${k + 1}.${EXT[imageType(new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength)) ?? ''] ?? 'png'}`,
      caption: lookCaption(doc, moments, k), shot: k + 1, bytes,
    })),
  ];
  await Promise.all(entries.map(e => writeFile(path.join(dir, e.file), e.bytes)));
  await writeFile(path.join(dir, 'references.json'), JSON.stringify(entries.map(({ bytes: _, ...e }) => e)));
  return { dir, refs: look.map(r => r.src), pictures: look.map(r => r.bytes) };
}

/** Render every still of the file, with no agent involved. Resolves with how many were written. */
async function renderStills(o: LookOptions, file: string): Promise<number> {
  const out = lookStillsDir(o.doc.id, o.id), base = LOOK_PRESETS[o.render];
  const preset = { ...base, engine: familyEngine(o.spec?.family ?? 'realistic', base.engine) };
  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  let done = 0;
  o.onEvent?.({ type: 'text', text: `Rendering ${o.moments.length} still${o.moments.length === 1 ? '' : 's'} with ${preset.engine === 'CYCLES' ? 'Cycles' : 'EEVEE'}${preset.engine !== base.engine ? ' (the look is stylised: its shading needs EEVEE)' : ''}.` });
  const tail = await renderBlend(file, renderSetup(preset, o.moments.length, out), { frame: () => { done++; }, signal: o.signal });
  const written = (await readdir(out)).filter(f => /^\d{4}\.jpg$/.test(f)).length;
  if (!written) throw new Error(`No still was rendered. ${tail}`.trim());
  o.onEvent?.({ type: 'text', text: `Rendered ${written} of ${o.moments.length} stills.` });
  return written;
}

const stillFiles = (o: LookOptions, n: number) => Promise.all(Array.from({ length: n }, (_, k) => readFile(path.join(lookStillsDir(o.doc.id, o.id), `${String(k + 1).padStart(4, '0')}.jpg`))));

export async function runLookTest(o: LookOptions): Promise<LookResult> {
  const started = performance.now();
  const setup = lookSetup(o.doc, o.id, o.moments, o.render, o.spec), file = setup.path;
  await mkdir(path.dirname(file), { recursive: true });
  // Restyling starts from a copy of the earlier test's file, which keeps that test as it was.
  if (o.from) await copyFile(lookFile(o.doc.id, o.from.id), file, constants.COPYFILE_FICLONE);
  const before = await stat(file).then(s => s.mtimeMs, () => 0);

  const { dir, refs, pictures } = await writeLookReferences(o.doc, o.moments, o.frames, o.refs);
  const env: Record<string, string> = { CS_MOTION_REFERENCES: dir, [SHOT_ENV]: JSON.stringify(setup) };
  const system = blenderLookSystem(o.spec?.family ?? 'realistic');
  const brief = lookTestBrief({ doc: o.doc, notes: o.notes, refs, moments: o.moments, file, scenesDir: SCENES_DIR, ...(o.spec && { spec: o.spec }), ...(o.from && { from: { notes: o.from.notes } }) });
  const run = async (prompt: string) => {
    if (o.engine === 'ollama') {
      const r = await runToolAgent({
        system, connect: () => connectBlenderTools('headless', env), prompt,
        model: o.model, vision: o.vision, maxSteps: o.maxSteps ?? 12 + 6 * o.moments.length, numCtx: o.numCtx, client: o.client, signal: o.signal, onEvent: o.onEvent,
      });
      return { text: r.text, calls: r.calls, cost: undefined as number | undefined };
    }
    const cli = o.engine === 'claude' ? runClaudeAgent : o.engine === 'gemini' ? runGeminiAgent : runCodexAgent;
    const r = await cli({
      server: { ...BLENDER_SHOT_MCP, env: { ...BLENDER_SHOT_MCP.env, ...env } }, system, prompt,
      model: o.model, effort: o.effort ?? 'medium', budget: lookBudget(o.moments.length), signal: o.signal, onEvent: o.onEvent, onProgress: o.onProgress,
    });
    return { text: r.text, calls: r.calls, cost: r.cost };
  };
  /** A review of the stills as rendered now; a review that fails is reported and skipped, never the test. */
  let reviewCost = 0;
  const review = async (stills: number) => {
    if (o.review === false || !stills || o.signal?.aborted) return undefined;
    o.onEvent?.({ type: 'text', text: 'Reviewing the stills against the look references.' });
    try {
      const r = await reviewLook({ doc: o.doc, notes: o.notes, spec: o.spec, refs: pictures, stills: await stillFiles(o, stills), engine: o.engine, model: o.model, vision: o.vision, signal: o.signal });
      reviewCost += r?.cost ?? 0;
      if (r) o.onEvent?.({ type: 'text', text: `Review: ${r.score}/10, ${r.verdict}. ${r.traits.map(t => `${t.pass ? '✓' : '✗'} ${t.trait}`).join(' · ')}` });
      return r;
    } catch (e) {
      o.onEvent?.({ type: 'text', text: `The review did not work: ${(e as Error).message}` });
      return undefined;
    }
  };

  const written = async () => (await stat(file).then(s => s.mtimeMs, () => 0)) > before;
  try {
    let result;
    try {
      result = await run(brief);
    } catch (e) {
      // A run that stopped short (a limit, an error) may still have built stills worth seeing; one the user
      // stopped is left as it is.
      if (!o.signal?.aborted && await written()) o.onStills?.(await renderStills(o, file).catch(() => 0));
      throw e;
    }
    if (!result.calls.length) throw new Error(`${o.model} made no tool calls at all: the Blender tools never reached it.`);
    const changed = await written();
    let stills = changed || o.from ? await renderStills(o, file) : 0;
    o.onStills?.(stills);
    let { summary, decided } = parseDecided(result.text);
    let cost = result.cost, text = result.text;
    const calls = [...result.calls];

    // Review, and fix what the review found while there are passes left and the stills miss the look.
    let found = await review(stills);
    const first = found?.score;
    let passes = 0;
    while (found && found.verdict !== 'match' && passes < (o.fixes ?? 1) && !o.signal?.aborted) {
      passes++;
      o.onEvent?.({ type: 'text', text: `The review scored the stills ${found.score}/10 (${found.verdict}). Fix pass ${passes}: ${found.fixes.slice(0, 3).join(' · ') || 'the missing traits'}.` });
      const fix = await run(lookFixBrief({ doc: o.doc, notes: o.notes, spec: o.spec, refs, moments: o.moments, file, review: { ...found, passes: 0 }, pass: passes }));
      calls.push(...fix.calls);
      cost = cost === undefined && fix.cost === undefined ? undefined : (cost ?? 0) + (fix.cost ?? 0);
      if (!fix.calls.length) break;
      stills = await renderStills(o, file);
      o.onStills?.(stills);
      const parsed = parseDecided(fix.text);
      if (parsed.summary) ({ summary } = parsed);
      decided = [...new Set([...decided, ...parsed.decided])];
      text = fix.text;
      found = await review(stills);
    }

    // The kit: written whenever there are stills, so the test can be applied straight away.
    const kit = stills ? await exportKit(o.doc.id, o.id).catch(e => { o.onEvent?.({ type: 'text', text: (e as Error).message }); return undefined; }) : undefined;
    return {
      name: o.id, written: changed, text, summary, gaps: [], decided, stills, calls, seconds: (performance.now() - started) / 1000,
      cost: cost === undefined && !reviewCost ? undefined : (cost ?? 0) + reviewCost,
      ...(found && { review: { ...found, passes, ...(passes && first !== undefined && { first }), ...(reviewCost && { cost: reviewCost }) } }), ...(kit && { kit }),
    };
  } finally {
    await rm(dir, { recursive: true, force: true }).catch(() => undefined);
  }
}
