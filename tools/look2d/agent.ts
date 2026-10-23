// Drawing a 2D look's scenes with agents (Look2DRequest.agent), in place of a run's one call per scene: a Claude Code
// or Codex session with the scene tools (mcp/scene-server.ts) reads a scene's brief and only the helpers it calls,
// drafts the scene, looks at its frames, and saves it once it reads. One session per scene, or one per chapter that
// draws the chapter's scenes in order; either way a scene opens from the scene before as that one ends, so the cuts
// need no pass of their own. The tools run here, in the run: a save goes through the run's own saving, a declined
// note or a rewritten beat through a fix run's own bookkeeping. The server passes the calls on and draws the frames.
import path from 'node:path';
import type { AgentProgress } from '../../src/agents/agent-events.ts';
import type { Look2DAgent, Look2DJob, Look2DLive, ShotEngine } from '../../src/storyboard/api.ts';
import { ANIMATIC_SYSTEM, DRIVE_HELPERS, animaticSource, styleCard } from '../../src/storyboard/animatic.ts';
import { readyAssets } from '../../src/storyboard/assets.ts';
import { topFunctions } from '../../src/storyboard/look-helpers.ts';
import { beatsOf, durationOf, type Look2D, type StoryAsset, type StoryboardDoc } from '../../src/storyboard/types.ts';
import { newTraceRun } from '../agent-trace.ts';
import { agentRunner, tsServer, usageLine, type AgentUsage, type CliAgentOptions, type CliAgentResult, type McpServerSpec } from '../cli-agent.ts';
import { DATA_ROOT, ROOT } from '../paths.ts';
import { checkSceneCode, sceneTransition } from './check.ts';
import { applyTextEdits } from './looks.ts';

/** The most a session may spend, in US dollars, for each scene it draws (Claude only). */
export const AGENT_SCENE_BUDGET = 3;
/** Sessions at once. */
const AT_ONCE = 3;
/** A chapter longer than this is drawn by more than one session, each taking this many scenes in order. */
const CHAPTER_SCENES = 8;
/** The most frames one call draws. */
const MOST_FRAMES = 4;
/** The style's head (P, LOOK and the rest above its first helper) is cut at this many characters. */
const HEAD_CHARS = 12_000;
/** What one helper() call hands back at most: the CLI refuses a tool result of about 70k characters or more. */
const HELPER_CHARS = 50_000;

export const SCENE_TOOLS = ['brief', 'helper', 'draft', 'edit', 'render', 'save', 'decline_note', 'edit_beat'];

export type AgentRunner = (o: CliAgentOptions) => Promise<CliAgentResult>;

/** What the run gives its agents: the scenes, the look as it is now, and its own saving and bookkeeping. */
export interface AgentRun {
  doc: StoryboardDoc;
  look(): Look2D;
  style(): string;
  /** The run's id. */
  run: string;
  scenes: string[];
  mode: Look2DAgent;
  kind: Look2DJob['kind'];
  engine: ShotEngine;
  model: string;
  effort?: string;
  /** In place of the engine's CLI (tests). */
  runner?: AgentRunner;
  signal: AbortSignal;
  pausing(): boolean;
  say(text: string, tone?: 'ok' | 'warn' | 'error'): void;
  scn(id: string): string;
  /** The scene's request and pictures, as the run draws it (an agent's wording for notes). */
  pieces(id: string): Promise<{ prompt: string; images: string[] }>;
  /** Any scene of the video as it is drawn now, with the style it runs on. */
  drawnAs(id: string): { code: string; style: string } | undefined;
  keep(id: string, code: string, connected: boolean): Promise<void>;
  failed(id: string, e: unknown): Promise<void>;
  /** A fix run's notes, by the scene they revise (or the cut into it), by number. */
  notes: Record<string, number[]>;
  decline(n: number, why: string): void;
  beat(id: string, k: number, words: string, staged: boolean): void;
  /** What an agent said as it ended. */
  note(scenes: string[], text: string): void;
  live(id: string, state?: Look2DLive): void;
  drawing(ids: string[]): void;
  spent(cost?: number, usage?: AgentUsage): void;
}

/** Frames for the scene server to draw: a scene's source on its style, at moments into it. */
export interface AgentRender { caption: string; source: string; d: number; times: number[]; assets: StoryAsset[] }
/** What a tool answers the scene server. */
export interface AgentReply { text: string; images?: { data: string; mime: string }[]; renders?: AgentRender[]; error?: boolean }

interface Session { run: AgentRun; scenes: string[]; saved: Set<string>; drafts: Map<string, string>; tries: Map<string, number>; at?: string }
/** The sessions going, by run and session ("<run>/s3"). */
const sessions = new Map<string, Session>();

const WAY = `HOW YOU WORK IN THIS RUN
You draw with the tools, not in your reply. Nothing reaches the video until you save it, and your last reply is only a line on what you did.
1. brief(scene): what the scene explains, says and shows when, its look and the style's helpers, and the pictures to match: its stills, look references, pictures attached to comments, and the scene before as it ends.
2. helper(names): the code of the helpers you will call, to know their options. Only those: the style is long.
3. draft(scene, code, times): the whole scene, function draw(c, s, d) and any helpers only it needs, drawn at the moments you name. Look at every frame as the viewer will see it: each beat on screen at its time, every word legible, inside the frame and clear of everything else, nothing covering what it should not, the look's palette, line and type, and the opening following on from the scene before. Change what is wrong with edit(scene, edits, times): only the snippets that change, each found once in the last draft, rather than the whole scene again. A draft that does not run says why, and so do its warnings.
4. save(scene) once its frames read. It saves the last draft.
Frames cost: look at the moments that matter (each beat as it lands, the end) rather than every second, and stop once the scene reads. render shows any scene of the video as it is drawn now, or your draft at other moments. Never save a scene you have not looked at.`;

const sniff = (b64: string) => b64.startsWith('/9j/') ? 'image/jpeg' : b64.startsWith('UklGR') ? 'image/webp' : 'image/png';
const answer = (text: string, error = false): AgentReply => ({ text, ...(error && { error: true }) });

/** The style above its first helper: its recipe, P, LOOK and the values every scene uses. */
function headOf(style: string): string {
  const first = topFunctions(style)[0]?.start ?? style.length, head = style.slice(0, first).trim();
  return head.length > HEAD_CHARS ? `${head.slice(0, HEAD_CHARS)}\n// …(the head goes on for ${head.length - HEAD_CHARS} more characters)` : head;
}

/** Every top-level definition of the style (function, const, let, class), from its line to the next one's. */
/** The style's top-level definitions, each with its code up to the next one (the comment that heads the next included). */
export function definitions(style: string) {
  const at = [...style.matchAll(/^(?:async\s+)?(?:function\*?|const|let|var|class)\s+([A-Za-z_$][\w$]*)/gm)].map(m => ({ name: m[1], start: m.index! }));
  return at.map((d, k) => ({ ...d, code: style.slice(d.start, at[k + 1]?.start ?? style.length).trimEnd() }));
}

/** The scene's request as an agent reads it: without the style itself (helper() gives its code) or the reply's form. */
function briefOf(prompt: string, style: string): string {
  const parts = prompt.split(/\n\n(?=## )/).filter(p => !/^## The video's style\b/.test(p))
    .map(p => p.startsWith('## Write it') ? p.replace(/\n?Reply with one ```js block[^\n]*/g, '').trim() : p).filter(p => p !== '## Write it');
  const card = styleCard(style);
  if (card && !parts.some(p => p.startsWith('## The style\'s helpers'))) parts.push(`## The style's helpers (call these; do not redraw what they draw)\n${card}`);
  return parts.join('\n\n');
}

function chapters(doc: StoryboardDoc, scenes: string[]): string[][] {
  const groups: string[][] = [];
  let last: unknown = Symbol('none');
  for (const s of doc.scenes) {
    if (!scenes.includes(s.id)) continue;
    const g = groups.at(-1);
    if (g && s.chapter === last && g.length < CHAPTER_SCENES) g.push(s.id); else groups.push([s.id]);
    last = s.chapter;
  }
  return groups;
}

function taskOf(run: AgentRun, scenes: string[]): string {
  const { doc } = run, style = run.style(), one = scenes.length === 1;
  const lines = scenes.map(id => {
    const s = doc.scenes.find(x => x.id === id)!, notes = run.notes[id] ?? [];
    return `- ${run.scn(id)} "${s.title}" (scene id ${id}), ${durationOf(s)} s${notes.length ? `: comment${notes.length === 1 ? '' : 's'} ${notes.join(', ')}` : ''}`;
  });
  return [
    `# ${doc.title}, in ${run.look().name}`,
    run.kind === 'fix'
      ? `Revise ${one ? 'this scene' : 'these scenes'} for the creator's comments. ${one ? 'It is' : 'Each is'} drawn already: the brief has the code as drawn and the comments. Change what they ask, keep everything else as it is drawn, and render the drawing as it is first to see what they are about. Change it with edit, not by drafting it whole.`
      : `Draw ${one ? 'this scene' : 'these scenes'} in the look.`,
    lines.join('\n'),
    one ? '' : 'One after another, in this order: brief, draft and look, save; then the next. Each opens from the one before it as that one ends, so start a scene only once the one before is saved.',
    `## The style's head\nThe style is loaded before your code. This is its head: P (its palette), LOOK and the values every scene uses. Each brief lists its helpers, and helper() gives their code.\n\`\`\`js\n${headOf(style)}\n\`\`\`\n${DRIVE_HELPERS}`,
  ].filter(Boolean).join('\n\n');
}

/** Moments into a d-second scene, as asked or three across it. */
const momentsOf = (times: unknown, d: number) => {
  const asked = Array.isArray(times) ? times.filter((t): t is number => typeof t === 'number' && Number.isFinite(t)) : [];
  return (asked.length ? asked : [d * 0.2, d * 0.6, d * 0.95]).slice(0, MOST_FRAMES).map(t => Math.round(Math.min(d, Math.max(0, t)) * 10) / 10);
};

function renderOf(run: AgentRun, caption: string, style: string, code: string, index: number, times: number[]): AgentRender {
  return { caption, source: animaticSource(style, code, sceneTransition(run.doc, run.look(), index)).source, d: durationOf(run.doc.scenes[index]), times, assets: readyAssets(run.doc) };
}

/** One tool call of a session, from the scene server. */
export async function agentTool(board: string, body: { run?: unknown; session?: unknown; tool?: unknown; args?: unknown }): Promise<AgentReply> {
  const s = sessions.get(`${String(body.run)}/${String(body.session)}`);
  if (!s || s.run.doc.id !== board) return answer('This session is over: its run ended or was stopped. Stop here.', true);
  const { run } = s, { doc } = run, a = (body.args && typeof body.args === 'object' ? body.args : {}) as Record<string, unknown>;
  const id = typeof a.scene === 'string' ? a.scene : '', index = doc.scenes.findIndex(x => x.id === id);
  const mine = () => s.scenes.includes(id) ? '' : `"${id}" is not one of this session's scenes: ${s.scenes.map(x => `${run.scn(x)} (${x})`).join(', ')}.`;
  try {
    switch (body.tool) {
      case 'brief': {
        if (mine()) return answer(mine(), true);
        s.at = id;
        const { prompt, images } = await run.pieces(id), before = index > 0 ? doc.scenes[index - 1] : undefined, was = before && run.drawnAs(before.id);
        const around = [before, doc.scenes[index + 1]].flatMap(x => x ? [`${run.scn(x.id)} "${x.title}" is ${x.id}`] : []);
        // A fix revises the drawing as it is; drawn anew, a scene starts over from its plan and is not shown its old drawing.
        const drawn = run.kind === 'fix' && run.drawnAs(id);
        return {
          text: `${briefOf(prompt, run.style())}${around.length ? `\n\nThe scenes around it, by the ids render takes: ${around.join('; ')}.` : ''}${drawn ? `\n\n${run.scn(id)} is drawn in the look already: render it to see it as it is.` : ''}${images.length ? `\n\nThe ${images.length === 1 ? 'picture' : `${images.length} pictures`} the brief names ${images.length === 1 ? 'follows' : 'follow, in its order'}.` : ''}`,
          images: images.map(data => ({ data, mime: sniff(data) })),
          ...(was && { renders: [renderOf(run, `${run.scn(before.id)} "${before.title}" as it ends, which this scene opens from`, was.style, was.code, index - 1, [durationOf(before)])] }),
        };
      }
      case 'helper': {
        const names = Array.isArray(a.names) ? a.names.filter((n): n is string => typeof n === 'string') : [];
        if (!names.length) return answer('Name the helpers: names: ["card", "chip"].', true);
        const defs = definitions(run.style()), found = names.map(n => defs.find(d => d.name === n));
        const missing = names.filter((_, k) => !found[k]);
        let out = found.flatMap(d => d ? [d.code] : []).join('\n\n');
        if (out.length > HELPER_CHARS) out = `${out.slice(0, HELPER_CHARS)}\n// …(cut at ${HELPER_CHARS} of ${out.length} characters: ask for fewer at once)`;
        return answer([out && `\`\`\`js\n${out}\n\`\`\``, missing.length && `The style has no ${missing.join(', ')}. It defines: ${defs.map(d => d.name).join(', ')}.`].filter(Boolean).join('\n\n'), !out);
      }
      case 'draft':
      case 'edit': {
        if (mine()) return answer(mine(), true);
        let code = typeof a.code === 'string' ? a.code : '';
        if (body.tool === 'edit') {
          // Only what changes is sent: each edit replaces text found once in the last draft (a fix's first, in the drawing).
          const base = s.drafts.get(id) ?? (run.kind === 'fix' ? run.drawnAs(id)?.code : undefined);
          if (!base) return answer(`${run.scn(id)} has no draft to edit yet: draft it whole first.`, true);
          const edits = Array.isArray(a.edits) ? a.edits as { find?: unknown; replace?: unknown }[] : [];
          if (!edits.length) return answer('Send edits: [{find, replace}], each find copied exactly from the code.', true);
          const made = applyTextEdits(base, edits.map(e => ({ find: typeof e.find === 'string' ? e.find : '', replace: typeof e.replace === 'string' ? e.replace : '' })));
          if ('error' in made) return answer(`${made.error}${made.error.endsWith('in the code.') ? ' Copy it exactly, or draft the scene whole.' : ''} Nothing was changed.`, true);
          code = made.text;
        }
        if (!code.trim()) return answer('Send the scene\'s whole code: function draw(c, s, d) and any helpers only it needs.', true);
        s.at = id;
        s.tries.set(id, (s.tries.get(id) ?? 0) + 1);
        const { errors, warnings, ownWay } = checkSceneCode(doc, run.look(), run.style(), code, index);
        if (errors.length) return answer(`It does not run, so it is not kept as the draft:\n${errors.map(e => `- ${e}`).join('\n')}`, true);
        s.drafts.set(id, code);
        const times = momentsOf(a.times, durationOf(doc.scenes[index]));
        return {
          text: `Draft ${s.tries.get(id)} of ${run.scn(id)} runs${warnings.length ? `, with ${warnings.length === 1 ? 'a warning' : `${warnings.length} warnings`} to fix:\n${warnings.map(w => `- ${w}`).join('\n')}` : '.'}${ownWay.length ? `\nIt draws ${ownWay.map(o => `${o.name} its own way, not with the style's ${o.helper}()`).join('; ')}: keep that if it is meant, else call the helper.` : ''}`,
          renders: [renderOf(run, `Your draft of ${run.scn(id)}`, run.style(), code, index, times)],
        };
      }
      case 'render': {
        if (index < 0) return answer(`The video has no scene "${id}".`, true);
        // A scene of its own is shown as drawn before only to a fix: drawn anew, it starts over from its plan.
        const draft = a.drawn !== true ? s.drafts.get(id) : undefined, drawn = s.scenes.includes(id) && run.kind !== 'fix' ? undefined : run.drawnAs(id);
        if (!draft && !drawn) return answer(`${run.scn(id)} is not drawn yet${s.scenes.includes(id) ? ': draft it first' : ''}.`, true);
        const times = momentsOf(a.times, durationOf(doc.scenes[index]));
        return { text: '', renders: [draft ? renderOf(run, `Your draft of ${run.scn(id)}`, run.style(), draft, index, times) : renderOf(run, `${run.scn(id)} "${doc.scenes[index].title}" as drawn now`, drawn!.style, drawn!.code, index, times)] };
      }
      case 'save': {
        if (mine()) return answer(mine(), true);
        const code = s.drafts.get(id);
        if (!code) return answer(`${run.scn(id)} has no draft that runs: draft it first.`, true);
        const before = index > 0 ? doc.scenes[index - 1].id : undefined;
        // Connected when it opened from the scene before as that one is drawn now: one this run still draws is not yet.
        const connected = !!before && !!run.drawnAs(before) && !(run.scenes.includes(before) && !savedIn(run).has(before));
        await run.keep(id, code, connected);
        s.saved.add(id);
        savedIn(run).add(id);
        settledIn(run).get(id)?.settle();
        const left = s.scenes.filter(x => !s.saved.has(x));
        return answer(`${run.scn(id)} is saved.${run.pausing() ? ' The run is pausing: stop here, and start no other scene.' : left.length ? ` Next: ${left.map(run.scn).join(', ')}.` : ' That was the last of your scenes.'}`);
      }
      case 'decline_note': {
        const n = Number(a.n), why = typeof a.why === 'string' ? a.why.trim() : '';
        if (!s.scenes.some(x => run.notes[x]?.includes(n))) return answer(`Comment ${a.n} is not one this session revises.`, true);
        if (!why) return answer('Say why, in one plain sentence.', true);
        run.decline(n, why.slice(0, 600));
        run.say(`Comment ${n} declined by its agent: ${why.slice(0, 160)}`, 'warn');
        return answer(`Comment ${n} is declined: it stays open, with your reason.`);
      }
      case 'edit_beat': {
        if (mine()) return answer(mine(), true);
        if (run.kind !== 'fix') return answer('Beats are rewritten only for a comment: the plan stays the plan.', true);
        const words = typeof a.words === 'string' ? a.words.trim().slice(0, 600) : '', staged = a.staged === true;
        const beats = beatsOf(doc.scenes[index]), k = beats.findIndex(([t]) => Math.abs(t - Number(a.at)) < 0.06);
        if (k < 0) return answer(`${run.scn(id)} has no beat at ${a.at} s. Its beats are at ${beats.map(([t]) => `${t.toFixed(1)} s`).join(', ')}.`, true);
        if (!words) return answer('Give the beat\'s new words.', true);
        if (staged && !run.look().direction?.scenes[id]?.beats[k]) return answer(`${run.scn(id)} has no staging for that beat.`, true);
        run.beat(id, k, words, staged);
        return answer(`The ${staged ? 'staging of the beat' : 'beat'} at ${beats[k][0].toFixed(1)} s will say so once the run ends.`);
      }
      default: return answer(`There is no tool "${String(body.tool)}".`, true);
    }
  } catch (e) { return answer((e as Error).message, true); }
}

const saved = new WeakMap<AgentRun, Set<string>>();
const savedIn = (run: AgentRun) => { if (!saved.has(run)) saved.set(run, new Set()); return saved.get(run)!; };
/** Per scene of the run: settled once it is saved, or its session ended without it. */
const settled = new WeakMap<AgentRun, Map<string, { done: Promise<void>; settle: () => void; over: boolean }>>();
const settledIn = (run: AgentRun) => {
  if (!settled.has(run)) settled.set(run, new Map(run.scenes.map(id => {
    const at = { done: Promise.resolve(), settle: () => {}, over: false };
    at.done = new Promise<void>(r => { at.settle = () => { at.over = true; r(); }; });
    return [id, at];
  })));
  return settled.get(run)!;
};

/** Draw the run's scenes with agents, a few sessions at once; a pause lets the sessions going finish their scene. */
export async function drawWithAgents(run: AgentRun): Promise<void> {
  const groups = run.mode === 'chapter' ? chapters(run.doc, run.scenes) : run.scenes.map(id => [id]);
  const trace = await newTraceRun(`look2d-${run.doc.id}`, { board: run.doc.id, look: run.look().id, mode: run.mode, engine: run.engine, model: run.model, effort: run.effort, scenes: run.scenes }).catch(() => null);
  run.say(`Agents draw ${run.scenes.length} scene${run.scenes.length === 1 ? '' : 's'} in ${groups.length} session${groups.length === 1 ? '' : 's'} (${run.mode === 'chapter' ? 'one per chapter' : 'one per scene'})${trace ? `, traced to ${path.relative(DATA_ROOT, trace)}` : ''}.`);
  const queue = groups.map((scenes, k) => ({ scenes, key: `s${k + 1}` })), drawing = new Set<string>();
  await Promise.all(Array.from({ length: Math.min(AT_ONCE, queue.length) }, async () => {
    while (!run.pausing() && !run.signal.aborted) {
      const next = queue.shift();
      if (!next) break;
      // A scene opens from the scene before as that one ends: when this run draws that one too, it waits for it.
      const i = run.doc.scenes.findIndex(x => x.id === next.scenes[0]), before = run.doc.scenes[i - 1]?.id;
      const wait = before ? settledIn(run).get(before) : undefined;
      if (wait && !wait.over) {
        run.say(`${run.scn(next.scenes[0])} waits for ${run.scn(before!)}, to open from it as it ends.`);
        await wait.done;
        if (run.pausing() || run.signal.aborted) break;
      }
      for (const id of next.scenes) drawing.add(id);
      run.drawing([...drawing]);
      try { await session(run, next.scenes, next.key, trace); }
      finally { for (const id of next.scenes) { drawing.delete(id); run.live(id); } run.drawing([...drawing]); }
    }
  }));
}

async function session(run: AgentRun, scenes: string[], key: string, trace: string | null) {
  const s: Session = { run, scenes, saved: new Set(), drafts: new Map(), tries: new Map() }, name = `${run.run}/${key}`;
  sessions.set(name, s);
  const label = scenes.length === 1 ? run.scn(scenes[0]) : `${run.scn(scenes[0])}–${run.scn(scenes.at(-1)!)}`;
  const server: McpServerSpec = { name: 'scenes', ...tsServer(path.join(ROOT, 'mcp', 'scene-server.ts'), { CS_MOTION_SCENE_AGENT: `${run.doc.id}/${run.run}/${key}` }), tools: SCENE_TOOLS };
  // What the agent is doing, shown on the scene it is on: the one it last read or drafted, else its first left.
  let shown: Look2DLive | undefined;
  const progress = (p: AgentProgress) => {
    const id = s.at && !s.saved.has(s.at) ? s.at : scenes.find(x => !s.saved.has(x));
    if (!id) return;
    const state = p.phase === 'thinking' ? 'thinking' : 'writing', attempt = (s.tries.get(id) ?? 0) + 1;
    shown = shown?.state === state && shown.attempt === attempt && p.chars >= shown.chars ? { ...shown, chars: p.chars } : { state, chars: p.chars, attempt, since: Date.now() };
    run.live(id, shown);
  };
  try {
    const r = await (run.runner ?? agentRunner(run.engine))({
      server, system: `${ANIMATIC_SYSTEM}\n\n${WAY}`, prompt: taskOf(run, scenes), model: run.model, effort: run.effort ?? 'medium',
      budget: AGENT_SCENE_BUDGET * scenes.length, signal: run.signal, onProgress: progress, ...(trace && { trace: { dir: trace, name: `${key}-${scenes.join('-')}`.slice(0, 80) } }),
    });
    run.spent(r.cost, r.usage);
    const drafts = scenes.reduce((n, id) => n + (s.tries.get(id) ?? 0), 0);
    if (r.text.trim()) run.note(scenes, r.text.trim().slice(0, 4000));
    run.say(`${label}: its agent ended after ${r.calls.length} tool call${r.calls.length === 1 ? '' : 's'}, ${drafts} draft${drafts === 1 ? '' : 's'}${r.usage ? ` · ${usageLine(r.usage)}` : ''}.`);
    // A scene left unsaved by a pause is left to carry on; any other is one the agent could not draw.
    const left = scenes.filter(id => !s.saved.has(id));
    if (!run.pausing()) for (const id of left) await run.failed(id, new Error(`Its agent ended without saving it${r.text.trim() ? `: ${r.text.trim().slice(0, 300)}` : '.'}`));
  } catch (e) {
    // A session cut short by its budget still spent it.
    const { cost, usage } = e as { cost?: number; usage?: AgentUsage };
    if (cost || usage) run.spent(cost, usage);
    for (const id of scenes.filter(x => !s.saved.has(x))) await run.failed(id, e);
  } finally {
    sessions.delete(name);
    for (const id of scenes) settledIn(run).get(id)?.settle();
  }
}
