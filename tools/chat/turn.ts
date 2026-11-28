// One answer of a chat (docs/chat-plan.md), in a process of its own so it carries on through the API's restarts:
// the chat's engine with the chat's tool server (mcp/chat-server.ts), what it does written to the chat's turn file
// as it goes, and the answer, with the pictures it drew, the changes it made and the requests it put to the
// creator, added to the chat as it ends.
//   node --import tsx tools/chat/turn.ts <scope> <chat> <turn>
import { appendFile, readFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { AgentEvent, AgentProgress } from '../../src/agents/agent-events.ts';
import type { Chat, ChatApproval, ChatChange, ChatEngine, ChatImage, ChatPart, ChatQuestion, ChatTurn, LoopAgent, Specialist } from '../../src/chat/types.ts';
import { agentRunner, tsServer, type McpServerSpec } from '../cli-agent.ts';
import { runToolAgent } from '../mcp-agent.ts';
import { ROOT } from '../paths.ts';
import { guideTopics, projectSystemFor, promptFor, systemFor, workspaceGuide } from './prompt.ts';
import { checkout, workspaceDir } from './workspace.ts';
import { readMotion } from '../motion/store.ts';
import type { MotionDoc } from '../../src/mg/types.ts';
import { addEffect, imagesDir, keepText, newId, readChat, readEffects, startTurn, updateChat, writeTurn } from './store.ts';
import { afterTurn, asksForSeveral, nextStep, PLAN_TOOLS, withPlanEffects } from './plan.ts';
import { board } from './index.ts';
import { keptAsFiles, markBase, projectGuide, projectMap, versionChange, versionSince, writeStudio } from './project.ts';
import { projectDir } from '../motion/store.ts';
import { API_PORT } from '../api-process.ts';

export const CHAT_TOOLS = ['find', 'grep', 'read', 'look_at', 'stills', 'attachment', 'canvas_guide', 'sketch', 'still3d', 'edit_motion', 'set_stills', 'edit_scene', 'edit_chapter', 'comment', 'answer_note', 'fix_plan', 'edit_drawing', 'edit_shared', 'copy_assets', 'generate_image', 'remember', 'ask', 'routes', 'api', 'commit', 'versions'];
/** A review loop's reviewer (tools/chat/review-loop.ts): it reads, looks and comments on areas of frames, and changes nothing else. */
export const REVIEWER_TOOLS = ['find', 'grep', 'read', 'look_at', 'stills', 'attachment', 'review_note'];
/**
 * A review loop's fixer: what reads and looks, answer_note, and what changes the kind of board it is on (a motion
 * graph's code and ops, a 3D world's stills, else scenes drawn as canvas code); none of the creator's own (sketches,
 * stills, themes, decisions, comments, copying assets).
 */
export function fixerTools(motion: MotionDoc | null): string[] {
  const world = !!motion && typeof motion.look === 'object' && motion.look.dim === '3d';
  return ['find', 'grep', 'read', 'look_at', 'stills', 'attachment', 'edit_scene', 'answer_note', 'routes', 'api', 'commit', 'versions',
    ...(motion ? ['edit_motion'] : ['edit_drawing', 'edit_shared']), world ? 'still3d' : 'canvas_guide'];
}
/**
 * A chat in a board's own folder (tools/chat/project.ts): its file tools and shell do what grep and the canvas tools
 * (sketches, scenes drawn as canvas code, shared canvas code) did; still3d only in a 3D world. Each tool's definition
 * is re-read at every step, so the ones it cannot use are not sent.
 */
export function projectTools(motion: MotionDoc | null): string[] {
  const world = !!motion && typeof motion.look === 'object' && motion.look.dim === '3d';
  return CHAT_TOOLS.filter(t => !['grep', 'canvas_guide', 'sketch', 'edit_drawing', 'edit_shared'].includes(t) && (t !== 'still3d' || world));
}
// No cap on what one answer spends (removed 2026-11-12 at the creator's ask: a $5 cap cut long passes, like working
// through a video's comments, into answers that each stopped for "go on"). CLAUDE_MAX_BUDGET_USD still caps it if set.

/** The engine an answer runs on: a review loop's reviewer its own when it has one, else the chat's. */
export const engineFor = (chat: Pick<Chat, 'engine' | 'loop'>, agent?: LoopAgent): ChatEngine => (agent === 'reviewer' && chat.loop?.reviewer) || chat.engine;

/** A chat's pictures, read from its images, to go with a prompt; one that is gone is left out. */
async function picturesOf(scope: string, chat: string, images: ChatImage[]): Promise<{ data: string; mime: string }[]> {
  const read = await Promise.all(images.map(i => readFile(path.join(imagesDir(scope, chat), i.file)).then(b => ({ data: b.toString('base64'), mime: i.mime }), () => null)));
  return read.filter((x): x is { data: string; mime: string } => !!x);
}

export const chatServer = (scope: string, chat: string, turn: string, tools = CHAT_TOOLS, specialist?: Specialist): McpServerSpec =>
  ({ name: 'studio', ...tsServer(path.join(ROOT, 'mcp', 'chat-server.ts'), { CS_MOTION_CHAT: `${scope}/${chat}/${turn}`, ...(tools !== CHAT_TOOLS && { CS_MOTION_TOOLS: tools.join(',') }), ...(specialist && { CS_MOTION_SPECIALIST: specialist }) }), tools });

const str = (v: unknown) => (typeof v === 'string' ? v : '');
/** A path in a storyboard's workspace, as the workspace names it: "plan/scenes/01-hook.json". */
const inWorkspace = (p: unknown) => str(p).replace(/^.*\/workspaces\/[^/]+\/files\//, '');
/** A tool call as the chat shows it: "read @board:…/tokens". */
export function labelOf(name: string, a: Record<string, unknown>): string {
  const scene = (b: unknown, s: unknown) => `@board:${str(b)}${s ? `/${str(s)}` : ''}`;
  switch (name) {
    case 'find': return `find "${str(a.query)}"`;
    case 'read': return `read ${str(a.ref)}${a.shared ? ` shared code "${str(a.shared)}"` : ''}${a.find ? ` where its code has "${str(a.find)}"` : Array.isArray(a.lines) ? ` lines ${(a.lines as unknown[]).join('–')} of its code` : a.code ? ' with its code' : ''}`;
    case 'grep': return `search @board:${str(a.board)} for "${str(a.pattern)}"${a.in && a.in !== 'all' ? ` in its ${a.in === 'plan' ? 'plan' : 'drawings'}` : ''}`;
    case 'look_at': {
      const st = a.stretch as { from?: unknown; to?: unknown } | undefined;
      return `look at ${a.cut ? 'the cut into ' : ''}${scene(a.board, a.scene)}${st ? ` from ${String(st.from)} to ${String(st.to)} s` : ''}`;
    }
    case 'remember': return a.forget ? `forget decision ${str(a.id)}` : `${a.id ? 'change decision' : 'remember'}: "${str(a.text).slice(0, 80)}"`;
    case 'stills': return `look at the stills of ${Array.isArray(a.scenes) && a.scenes.length ? (a.scenes as unknown[]).map(x => scene(a.board, x)).join(', ') : scene(a.board, '')}`;
    case 'canvas_guide': return a.scene ? `read how to draw ${scene(a.board, a.scene)}` : 'read the canvas guide';
    case 'edit_drawing': return `${a.code ? 'draw' : 'change the drawing of'} ${Array.isArray(a.scenes) ? (a.scenes as unknown[]).map(x => scene(a.board, x)).join(', ') : scene(a.board, a.scene)} by hand${a.cut ? ', opening on the scene before' : ''}`;
    case 'edit_shared': return `${a.code ? 'make' : a.edits ? 'change' : 'put scenes on'} the shared code "${str(a.id)}" of @board:${str(a.board)}${Array.isArray(a.join) && a.join.length ? `, joining ${(a.join as { scene?: unknown }[]).map(j => str(j.scene)).join(', ')}` : ''}`;
    case 'attachment': return a.asset ? `save picture ${str(a.id)} as asset "${str((a.asset as { name?: unknown }).name)}"` : str(a.id).startsWith('file-') ? `read file ${str(a.id)}${a.from ? ` from ${String(a.from)}` : ''}` : `look at picture ${str(a.id)}`;
    case 'sketch': return `sketch "${str(a.title)}"`;
    case 'edit_motion': return `${String(a.action ?? 'change').replace('_', ' ')} on @board:${str(a.board)}${a.key ? ` ${str(a.key)}` : ''}${a.type ? ` (${str(a.type)})` : ''}: ${str(a.why)}`;
    case 'still3d': return `${a.replace ? 'build again' : 'build'} the 3D still "${str(a.title)}" of ${scene(a.board, a.scene)}`;
    case 'set_stills': return `${a.clear ? 'clear the stills of' : 'set the stills of'} ${scene(a.board, a.scene)}${a.asset ? ` to asset ${str(a.asset)}` : a.code ? ' from sketch code' : ''}`;
    case 'edit_scene': return `edit ${scene(a.board, a.scene)} (${Object.keys((a.edit as object) ?? {}).join(', ')})`;
    case 'edit_chapter': return `${a.theme ? 'set the theme of' : 'take the theme off'} chapter ${str(a.chapter)} of @board:${str(a.board)}`;
    case 'comment': return `comment on ${scene(a.board, a.scene)}`;
    case 'review_note': return a.action === 'add' ? `comment on an area of ${scene(a.board, a.scene)} at ${String(a.at)} s` : `${a.action === 'accept' ? 'accept the fix of' : 'open again'} comment ${String(a.note)}`;
    case 'ask': return `ask the creator ${Array.isArray(a.questions) ? a.questions.length : ''} question${Array.isArray(a.questions) && a.questions.length === 1 ? '' : 's'}`;
    case 'answer_note': return `${a.done ? 'mark done' : 'decline'} comment ${String(a.note)}`;
    case 'generate_image': return a.pick ? `keep ${str((a.pick as { candidate?: unknown }).candidate)} as asset ${str((a.pick as { asset?: unknown }).asset)}` : `generate ${a.asset ? `asset ${str(a.asset)} again` : `"${str(a.name)}"`}${a.kind ? ` (${str(a.kind)})` : ''}`;
    case 'copy_assets': return `copy ${Array.isArray(a.assets) ? a.assets.length : ''} assets from @board:${str(a.from)} to @board:${str(a.to)}`;
    case 'routes': return `read the API${a.filter ? ` (${str(a.filter)})` : ''}`;
    case 'api': return `${str(a.method)} ${str(a.path)}`;
    case 'WebSearch': return `search the web for "${str(a.query)}"`;
    // the chat's own file tools, on its storyboard's workspace: paths shown as the workspace names them
    case 'Read': return `read ${inWorkspace(a.file_path)}`;
    case 'Edit': return `edit ${inWorkspace(a.file_path)}`;
    case 'Write': return `write ${inWorkspace(a.file_path)}`;
    case 'Glob': return `list files ${str(a.pattern)}`;
    case 'Grep': return `search the files for "${str(a.pattern)}"`;
    case 'commit': return Array.isArray(a.discard) && a.discard.length ? `put back ${(a.discard as unknown[]).length} file${a.discard.length === 1 ? '' : 's'}` : `commit "${str(a.message)}"`;
    case 'versions': return a.action === 'revert' ? `revert version ${str(a.id)}` : a.action === 'show' ? `show version ${str(a.id)}` : 'list the versions';
    case 'WebFetch': return `read ${str(a.url)}`;
    default: return name;
  }
}

export interface TurnOptions {
  scope: string; chat: string; turn: string; signal?: AbortSignal;
  /** Stands in for the engine in tests. */
  run?: (o: { system: string; prompt: string; onEvent(e: AgentEvent): void; onProgress(p: AgentProgress): void }) => Promise<{ text: string; cost?: number }>;
  log?(line: string): void;
}

export async function runTurn(o: TurnOptions): Promise<ChatTurn> {
  const chat = await readChat(o.scope, o.chat), message = [...chat.messages].reverse().find(m => m.role === 'user');
  const started = Date.now();
  const state: ChatTurn = { chat: o.chat, turn: o.turn, phase: 'working', pid: process.pid, started, text: '', parts: [], doing: 'Reading' };
  let pending: NodeJS.Timeout | null = null;
  const save = (now = false) => {
    if (now) { if (pending) clearTimeout(pending); pending = null; return writeTurn(o.scope, o.chat, state); }
    pending ??= setTimeout(() => { pending = null; void writeTurn(o.scope, o.chat, state); }, 300);
    return Promise.resolve();
  };
  await save(true);
  const calls = new Map<string, number>();
  // every block of text it writes in the turn, in order: the answer is all of them, not the last (a review written
  // before an ask, then "the questions are below", is one answer)
  const said: string[] = [];
  const say = (t: string) => { const x = t.trim(); if (x && said.at(-1) !== x) { said.push(x); state.text = said.join('\n\n'); } };
  const onEvent = (e: AgentEvent) => {
    if (e.type === 'tool') { const label = labelOf(e.name, e.arguments); state.parts.push({ type: 'tool', at: Date.now(), name: e.name, label }); state.doing = label; if (e.id) calls.set(e.id, state.parts.length - 1); }
    if (e.type === 'result') {
      // a result goes to its own call: by the call's id, else the oldest call of that tool still waiting (calls side by side
      // answer in the order they were made)
      const mine = e.id !== undefined ? state.parts[calls.get(e.id) ?? -1] : undefined;
      const p = mine?.type === 'tool' ? mine : state.parts.find((x): x is Extract<ChatPart, { type: 'tool' }> => x.type === 'tool' && x.name === e.name && x.ok === undefined);
      if (p) { p.ok = e.ok; p.summary = e.summary.slice(0, 200); }
    }
    // the end's text is the last block again (Claude's result): only one not written yet is added
    if (e.type === 'text') say(e.text);
    if (e.type === 'done' && e.text.trim() && !said.includes(e.text.trim())) say(e.text);
    void save();
  };
  const onProgress = (p: AgentProgress) => {
    state.doing = p.phase === 'thinking' ? 'Thinking' : p.phase === 'writing' ? `Writing ${p.tool ?? 'a call'}` : 'Answering';
    void save();
  };

  let cost: number | undefined, error: string | undefined, phase: ChatTurn['phase'] = 'done', project = false;
  try {
    if (!message) throw new Error('The chat has no message to answer.');
    // a review loop's message is for one of its agents: the reviewer has only the tools that look and comment, the
    // fixer those that change what its board is made of
    const agent = message.agent, e = engineFor(chat, agent);
    // several comments asked for at once: this answer reads them and plans, with nothing that changes the board, and
    // each step then runs as an answer of its own (tools/chat/plan.ts)
    const open = !agent && o.scope !== '_library' ? await board(o.scope).then(d => (d.sequence?.notes ?? []).filter(n => !n.done && !n.declined).length, () => 0) : 0;
    const planning = asksForSeveral(chat, message, open);
    // On Claude, a chat on a storyboard (not a review loop's reviewer) works on its files. A board kept as files: in its
    // own folder, live, with a shell (tools/chat/project.ts); an older board: a workspace copy, brought up to the app first.
    const files = !planning && e.engine === 'claude' && !o.run && agent !== 'reviewer' && o.scope !== '_library';
    project = files && keptAsFiles(o.scope);
    const motion = project || agent === 'fixer' ? await readMotion(o.scope).catch(() => null) : null;
    const tools = planning ? PLAN_TOOLS : agent === 'reviewer' ? REVIEWER_TOOLS : agent === 'fixer' ? fixerTools(motion) : project ? projectTools(motion) : CHAT_TOOLS;
    // a loop's task on Claude carries its pictures (the creator's, then the frames the loop drew) with its words
    const inline = !!agent && e.engine === 'claude' && !o.run ? await picturesOf(o.scope, o.chat, [...(message.images ?? []), ...(message.frames ?? [])]) : [];
    // in the folder, a chat's own answer gets the short core of the guide; the rest is written into .studio/guide/
    const compact = project && !agent && !!motion;
    const [base, prompt] = await Promise.all([compact ? projectSystemFor(chat) : systemFor(chat, agent, message.specialist), promptFor(chat, message, inline.length > 0)]);
    const topics = project && motion ? guideTopics(o.scope, motion) : [];
    if (project) { await writeStudio(o.scope, topics); await markBase(o.scope); }
    const ws = files && !project
      ? await checkout(o.scope).catch(err => { o.log?.(`workspace of ${o.scope} not written: ${(err as Error).message}`); return null; }) : null;
    const map = project ? (await projectMap(o.scope).catch(() => ({ short: '' }))).short : '';
    const system = project ? `${base}\n\n${projectGuide(o.scope, topics)}${map ? `\n\n${map}` : ''}` : ws ? `${base}\n\n${workspaceGuide(o.scope, ws)}` : base;
    // its shell: writes in the board's folder alone, the app's own code unread, the API on this computer its one host
    const shell = project ? { denyRead: ['tools', 'src', 'mcp', 'scripts', 'electron', 'tests'].map(d => path.join(ROOT, d)), path: [path.join(ROOT, 'bin'), path.dirname(process.execPath)], env: { STUDIO_BOARD: o.scope, STUDIO_API: `http://127.0.0.1:${API_PORT}` } } : undefined;
    const run = o.run ?? (async ({ system, prompt, onEvent, onProgress }) => {
      if (e.engine === 'ollama') {
        const { Client } = await import('@modelcontextprotocol/client');
        const { StdioClientTransport } = await import('@modelcontextprotocol/client/stdio');
        const r = await runToolAgent({
          model: e.model, prompt, system, vision: true, maxSteps: 24, numCtx: 65_536, signal: o.signal, onEvent,
          connect() {
            const client = new Client({ name: 'cs-motion-chat', version: '0.1.0' });
            const transport = new StdioClientTransport({ command: process.execPath, args: ['--import', 'tsx', 'mcp/chat-server.ts'], cwd: ROOT, stderr: 'ignore', env: { ...process.env, CS_MOTION_CHAT: `${o.scope}/${o.chat}/${o.turn}`, ...(tools !== CHAT_TOOLS && { CS_MOTION_TOOLS: tools.join(',') }) } as Record<string, string> });
            return { client, connected: client.connect(transport) };
          },
        });
        return { text: r.text };
      }
      const r = await agentRunner(e.engine)({ system, prompt, model: e.model, effort: e.effort ?? 'medium', server: chatServer(o.scope, o.chat, o.turn, tools, message.specialist), research: e.engine === 'claude' && !agent, signal: o.signal, onEvent, onProgress, ...(inline.length && { images: inline }), ...(project ? { workspace: projectDir(o.scope), shell } : ws ? { workspace: workspaceDir(o.scope) } : {}) });
      return { text: r.text, ...(r.cost !== undefined && { cost: r.cost }) };
    });
    const r = await run({ system, prompt, onEvent, onProgress });
    // the engine's final text is its last block: what it wrote on the way stays ahead of it
    if (!said.includes(r.text.trim())) say(r.text);
    cost = r.cost;
  } catch (e) {
    const err = e as Error;
    phase = err.name === 'AbortError' || o.signal?.aborted ? 'stopped' : 'failed';
    error = phase === 'stopped' ? 'Stopped.' : err.message;
    o.log?.(`turn ${o.turn} ${phase}: ${error}`);
  }

  // A board kept as files: what the answer changed in its folder, however it changed it, kept as a version, with Take back.
  if (project) {
    try {
      const label = (message?.text ?? '').replace(/\s+/g, ' ').trim();
      const v = await versionSince(o.scope, label ? `Chat: ${label.length > 90 ? `${label.slice(0, 89)}…` : label}` : 'Chat answer', o.chat);
      if (v) {
        const c = await versionChange(o.scope, v, t => keepText(o.scope, o.chat, t));
        await addEffect(o.scope, o.chat, o.turn, { type: 'change', change: { id: newId(), turn: o.turn, at: Date.now(), board: o.scope, ...c } });
      }
    } catch (err) { o.log?.(`version of ${o.scope} not kept: ${(err as Error).message}`); }
  }
  // What the tools did, now in the chat for good.
  const effects = await readEffects(o.scope, o.chat, o.turn);
  const images = effects.flatMap(x => (x.type === 'part' ? [x.part] : []));
  const approvals = effects.flatMap((x): ChatApproval[] => (x.type === 'approval' ? [x.approval] : []));
  const changes = effects.flatMap((x): ChatChange[] => (x.type === 'change' ? [x.change] : []));
  // the questions it ends on: the last ones it put (a later ask replaces an earlier); none on an answer that failed
  const questions = phase === 'done' ? effects.reduce<ChatQuestion[] | undefined>((q, x) => (x.type === 'questions' ? x.questions : q), undefined) : undefined;
  const parts = [...state.parts, ...images].sort((a, b) => a.at - b.at);
  const seconds = Math.round((Date.now() - started) / 100) / 10;
  await updateChat(o.scope, o.chat, c => ({
    ...c, updated: Date.now(), cost: Math.round((c.cost + (cost ?? 0)) * 10_000) / 10_000,
    messages: [...c.messages, { id: newId(), role: 'assistant', at: Date.now(), text: state.text, ...(parts.length && { parts }), turn: o.turn, engine: engineFor(c, message?.agent),...(cost !== undefined && { cost }), seconds, ...(error && { error }), ...(message?.agent && { agent: message.agent }), ...(message?.specialist && { specialist: message.specialist }), ...(questions?.length && { questions }) }],
    approvals: [...c.approvals, ...approvals.filter(a => !c.approvals.some(x => x.id === a.id))],
    changes: [...c.changes, ...changes.filter(x => !c.changes.some(y => y.id === x.id))],
  }));
  Object.assign(state, { phase, finished: Date.now(), parts, ...(error && { error }), doing: undefined });
  await save(true);
  o.log?.(`turn ${o.turn} ${phase} in ${seconds} s${cost !== undefined ? `, $${cost.toFixed(2)}` : ''}: ${parts.length} steps, ${changes.length} changes, ${approvals.length} to approve`);
  // A fix plan: this turn's step marked, and the next one started as an answer of its own (tools/chat/plan.ts). In
  // tests (o.run) nothing is started.
  if (!message?.agent) {
    try {
      let next = false;
      await updateChat(o.scope, o.chat, c => {
        const had = withPlanEffects(c.plan, effects);
        if (!had) return c;
        const plan = afterTurn(had, message, phase, error, c.approvals.filter(a => a.status === 'waiting').length, !!questions?.length);
        const go = nextStep(plan);
        next = !!go && !o.run;
        return { ...c, plan: go && !o.run ? go.plan : plan, messages: go && !o.run ? [...c.messages, go.message] : c.messages };
      });
      if (next) { await startTurn(o.scope, o.chat); o.log?.(`fix plan: next step started`); }
    } catch (err) { o.log?.(`fix plan not carried on: ${(err as Error).message}`); }
  }
  return state;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [scope, chat, turn] = process.argv.slice(2);
  if (!scope || !chat || !turn) { console.log('Usage: turn.ts <scope> <chat> <turn>'); process.exit(1); }
  const { enableDetachedMonitor } = await import('../dev-monitor.ts');
  const { API_LOG } = await import('../api-process.ts');
  enableDetachedMonitor({ source: `Chat · ${scope}`, ...(scope !== '_library' && { board: scope }) });
  const controller = new AbortController();
  process.on('SIGTERM', () => controller.abort());
  process.on('SIGINT', () => controller.abort());
  const r = await runTurn({ scope, chat, turn, signal: controller.signal, log: line => { console.log(line); appendFile(API_LOG, `${new Date().toLocaleTimeString()} [chat ${scope}/${chat}] ${line}\n`).catch(() => undefined); } });
  process.exit(r.phase === 'failed' ? 1 : 0);
}
