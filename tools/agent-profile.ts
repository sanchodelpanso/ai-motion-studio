// Reading an agent run's trace (renders/agent-runs/<run>, tools/agent-trace.ts): each session's calls, model turns,
// tokens and time, what in it was wasted, and for a 2D look's drawing agents what each scene took. scripts/profile.ts
// prints it; the app serves it (GET /api/storyboards/<name>/look2d/traces) so the chat can read why a run was slow.
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { TRACE_DIR } from './agent-trace.ts';
import { ROOT } from './paths.ts';

// ---- reading a trace ----

interface Line { t: number; bytes: number; ev: Record<string, any> }
interface Call { id: string; name: string; args: Record<string, any>; start: number; end?: number; ok?: boolean; bytes?: number; images?: number; lost?: number; text?: string }
interface Turn { t: number; context: number; cached: number; written: number; output: number }

export interface Session {
  name: string; engine: string; model: string; seconds?: number; ok?: boolean; error?: string; cost?: number;
  system: number; brief: number; briefFiles: string[]; briefSizes: Record<string, number>;
  init?: { tools: string[]; mcp: { name: string; status: string }[]; extras: Record<string, number> };
  calls: Call[]; turns: Turn[]; texts: { t: number; text: string }[]; shells: string[]; otherItems: Record<string, number>;
  usage?: { input: number; cached: number; cacheWrite?: number; output: number };
}

const k = (n: number) => n >= 1_000_000 ? `${(n / 1e6).toFixed(2)}M` : n >= 1000 ? `${(n / 1000).toFixed(n >= 100_000 ? 0 : 1)}k` : String(Math.round(n));
const secs = (ms: number) => `${(ms / 1000).toFixed(ms < 10_000 ? 1 : 0)}s`;
const imagesIn = (content: unknown) => Array.isArray(content) ? content.filter((c: any) => c?.type === 'image').length : 0;
const textIn = (content: unknown) => typeof content === 'string' ? content : Array.isArray(content) ? content.filter((c: any) => c?.type === 'text').map((c: any) => c.text ?? '').join('\n') : '';

export async function readSession(dir: string, name: string): Promise<Session> {
  const meta = JSON.parse(await readFile(path.join(dir, `${name}.meta.json`), 'utf8').catch(() => '{}'));
  const prompt = await readFile(path.join(dir, `${name}.prompt.md`), 'utf8').catch(() => '');
  const sys = /# System prompt \((\d+) chars\)/.exec(prompt), brief = /# Brief \((\d+) chars\)/.exec(prompt);
  const briefText = prompt.slice(prompt.indexOf('# Brief ('));
  // Files the brief carried whole: "### lib.py, as it is" / "### The world (world.py), as it is".
  const carried = [...briefText.matchAll(/^### (?:The world \()?([\w/.-]+\.py)\)?, as it is[^\n]*\n```python\n([\s\S]*?)\n```/gm)];
  const briefFiles = carried.map(m => m[1]), briefSizes = Object.fromEntries(carried.map(m => [m[1], m[2].length]));
  const lines: Line[] = (await readFile(path.join(dir, `${name}.stream.jsonl`), 'utf8').catch(() => '')).split('\n').filter(Boolean).map(l => JSON.parse(l));
  const s: Session = {
    name, engine: meta.engine ?? '?', model: meta.model ?? '?', seconds: meta.seconds, ok: meta.ok, error: meta.error, cost: meta.cost, usage: meta.usage,
    system: Number(sys?.[1] ?? 0), brief: Number(brief?.[1] ?? 0), briefFiles, briefSizes, calls: [], turns: [], texts: [], shells: [], otherItems: {},
  };
  const calls = new Map<string, Call>();
  const turns = new Map<string, Turn>();
  for (const { t, bytes, ev } of lines) {
    // Claude Code's stream-json.
    if (ev.type === 'system' && ev.subtype === 'init') {
      s.init = {
        tools: ev.tools ?? [], mcp: ev.mcp_servers ?? [],
        // Built-in agents and plugins are listed too, but cost nothing without the Agent tool (measured ≈500 tokens in all).
        extras: Object.fromEntries(['slash_commands', 'skills'].map(key => [key, Array.isArray(ev[key]) ? ev[key].length : 0])),
      };
    }
    if (ev.type === 'stream_event' && ev.event?.type === 'message_start') {
      const m = ev.event.message, u = m?.usage ?? {};
      turns.set(m.id, { t, context: (u.input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0), cached: u.cache_read_input_tokens ?? 0, written: u.cache_creation_input_tokens ?? 0, output: 0 });
    }
    if (ev.type === 'assistant' && ev.message) {
      const m = ev.message, u = m.usage ?? {};
      const turn = turns.get(m.id) ?? { t, context: 0, cached: 0, written: 0, output: 0 };
      if (!turn.context) Object.assign(turn, { context: (u.input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0), cached: u.cache_read_input_tokens ?? 0, written: u.cache_creation_input_tokens ?? 0 });
      turn.output = Math.max(turn.output, u.output_tokens ?? 0);
      turns.set(m.id, turn);
      for (const b of m.content ?? []) {
        if (b.type === 'tool_use') calls.set(b.id, { id: b.id, name: String(b.name).replace(/^mcp__[^_]+(?:_[^_]+)*?__/, ''), args: b.input ?? {}, start: t });
        if (b.type === 'text' && b.text?.trim()) s.texts.push({ t, text: b.text.trim() });
      }
    }
    if (ev.type === 'stream_event' && ev.event?.type === 'message_delta') {
      const last = [...turns.values()].at(-1);
      if (last) last.output = Math.max(last.output, ev.event.usage?.output_tokens ?? 0);
    }
    if (ev.type === 'user' && Array.isArray(ev.message?.content)) {
      for (const b of ev.message.content) {
        const c = b.type === 'tool_result' ? calls.get(b.tool_use_id) : undefined;
        if (!c) continue;
        Object.assign(c, { end: t, ok: !b.is_error, bytes, images: imagesIn(b.content), text: textIn(b.content).slice(0, b.is_error ? 2000 : 300) });
      }
    }
    // Codex's exec --json.
    const item = ev.item;
    if (item && (ev.type === 'item.started' || ev.type === 'item.completed')) {
      if (item.type === 'mcp_tool_call') {
        if (ev.type === 'item.started') calls.set(item.id, { id: item.id, name: item.tool, args: typeof item.arguments === 'string' ? safe(item.arguments) : item.arguments ?? {}, start: t });
        else {
          const c = calls.get(item.id) ?? { id: item.id, name: item.tool, args: {}, start: t };
          const body = typeof item.result === 'string' ? item.result : textIn(item.result?.content);
          const lost = body.startsWith('{"content":[') ? (body.match(/"type":"image"/g) ?? []).length : 0;
          Object.assign(c, { end: t, ok: item.status !== 'failed' && !item.error, bytes, images: imagesIn(item.result?.content), lost, text: body.slice(0, 300) });
          calls.set(item.id, c);
        }
      } else if (item.type === 'command_execution') {
        if (ev.type === 'item.completed') s.shells.push(`${item.command} → exit ${item.exit_code}`);
      } else if (item.type === 'agent_message') {
        if (ev.type === 'item.completed' && item.text) s.texts.push({ t, text: item.text });
      } else if (ev.type === 'item.completed') s.otherItems[item.type] = (s.otherItems[item.type] ?? 0) + 1;
    }
    if (ev.type === 'turn.completed' && ev.usage) {
      const u = ev.usage;
      s.turns.push({ t, context: u.input_tokens ?? 0, cached: u.cached_input_tokens ?? 0, written: 0, output: u.output_tokens ?? 0 });
    }
  }
  s.calls = [...calls.values()].sort((a, b) => a.start - b.start);
  if (s.engine === 'claude') s.turns = [...turns.values()].sort((a, b) => a.t - b.t);
  return s;
}

function safe(t: string): unknown { try { return JSON.parse(t); } catch { return {}; } }

// ---- what to say about a session ----

const LAYERS = new Set(['surface.py', 'form.py', 'motion.py']);
const fileOf = (c: Call) => typeof c.args.file === 'string' ? c.args.file.replace(/^\.?\//, '').replace(/^src\//, '') : undefined;
const viewFrames = (c: Call) => {
  const v = c.name === 'blender_view' ? c.args : c.args.view;
  return v ? (v.detail ? 1 : Math.max(1, (v.times ?? v.frames ?? [1]).length)) : 0;
};

export function findings(s: Session): string[] {
  const out: string[] = [];
  const failed = s.calls.filter(c => c.ok === false);
  const misnamed = failed.filter(c => /No such tool available/.test(c.text ?? ''));
  if (misnamed.length) out.push(`WRONG TOOL NAME ×${misnamed.length}: ${misnamed.map(c => c.name).join(', ')} called by the prompt's short name, then sent again`);
  // The line that names the error: a traceback's last "SomethingError: …", else the first line.
  const why = (t = '') => t.split('\n').map(l => l.trim()).filter(l => /^\w*(Error|Exception)\b|occurs|not /.test(l)).at(-1) ?? t.split('\n')[0];
  for (const c of failed.filter(c => !misnamed.includes(c))) out.push(`FAILED ${c.name}${fileOf(c) ? ` ${fileOf(c)}` : ''}: ${why(c.text).slice(0, 180)}`);
  const unfinished = s.calls.filter(c => c.end === undefined);
  if (unfinished.length) out.push(`UNFINISHED ${unfinished.map(c => c.name).join(', ')} (the session ended inside them)`);
  // Exact repeats of a call.
  const real = s.calls.filter(c => !/No such tool available/.test(c.text ?? ''));
  const seen = new Map<string, number>();
  for (const c of real) { const key = `${c.name} ${JSON.stringify(c.args)}`; seen.set(key, (seen.get(key) ?? 0) + 1); }
  for (const [key, n] of seen) if (n > 1) out.push(`DUPLICATE ×${n}: ${key.slice(0, 150)}`);
  // Calls on one file fired together, each building (and looking) again.
  const edits = real.filter(c => (c.name === 'source_edit' || c.name === 'source_write') && fileOf(c));
  for (let i = 0; i < edits.length; i++) {
    const together = edits.filter(c => c !== edits[i] && fileOf(c) === fileOf(edits[i]) && Math.abs(c.start - edits[i].start) < 150 && edits.indexOf(c) > i);
    if (together.length) out.push(`SAME FILE AT ONCE ×${together.length + 1}: ${fileOf(edits[i])} (one call with edits would build once)`);
  }
  // Whole files written again (not a template next to nothing, like an empty lib.py).
  const known = new Set(s.briefFiles.filter(f => (s.briefSizes[f] ?? 0) > 2000));
  for (const c of real) {
    const f = fileOf(c);
    if (!f) continue;
    if (c.name === 'source_write' && known.has(f)) out.push(`REWRITE ${f}: written whole (${k(String(c.args.code ?? '').length)} chars) though it existed; source_edit sends only the change`);
    if (c.name === 'source_write' || c.name === 'source_edit') known.add(f);
  }
  // Reads of what the brief already carried.
  for (const c of s.calls.filter(c => c.name === 'source_read')) {
    // A malformed call can carry the list as a JSON string.
    const files = typeof c.args.files === 'string' ? [].concat(safe(c.args.files) as never) : Array.isArray(c.args.files) ? c.args.files as string[] : [];
    const again = files.filter(f => typeof f === 'string' && s.briefFiles.includes(f));
    if (again.length) out.push(`RE-READ ${again.join(', ')}: already in the brief`);
  }
  // The look restyled from a shot session.
  if (/^s\d+-shot/.test(s.name)) {
    const touched = [...new Set(s.calls.filter(c => (c.name === 'source_edit' || c.name === 'source_write') && LAYERS.has(fileOf(c) ?? '')).map(c => fileOf(c)!))];
    if (touched.length) out.push(`LOOK CHANGED IN A SHOT SESSION: ${touched.join(', ')}`);
  }
  // Pictures the model never saw, and results heavy enough to matter.
  const lost = s.calls.filter(c => c.lost);
  if (lost.length) out.push(`PICTURES LOST: ${lost.reduce((n, c) => n + (c.lost ?? 0), 0)} frames in ${lost.length} results came back as text (over the CLI's size limit)`);
  // Bytes matter where a CLI caps a result (Codex, about 1 MB); a picture's tokens go by its pixels.
  for (const c of s.calls.filter(c => (c.bytes ?? 0) > (s.engine === 'codex' ? 700_000 : 2_000_000))) out.push(`HEAVY RESULT ${c.name}: ${k(c.bytes!)}B${c.images ? ` with ${c.images} pictures` : ''}`);
  // What the CLI brought along that the run did not ask for.
  if (s.init) {
    const foreign = s.init.mcp.filter(m => m.name !== 'blender');
    if (foreign.length) out.push(`EXTRA MCP SERVERS: ${foreign.map(m => m.name).join(', ')}`);
    const extras = Object.entries(s.init.extras).filter(([, n]) => n > 0);
    if (extras.length) out.push(`CLI EXTRAS IN CONTEXT: ${extras.map(([key, n]) => `${n} ${key}`).join(', ')}`);
    const builtin = s.init.tools.filter(t => !t.startsWith('mcp__'));
    if (builtin.length) out.push(`BUILT-IN TOOLS: ${builtin.join(', ')}`);
  }
  if (s.shells.length) out.push(`SHELL COMMANDS: ${s.shells.slice(0, 5).join(' | ')}`);
  // Context the session carried before its first word: the CLI's own on top of the prompt.
  // Measured: Claude Code adds ≈500 tokens of its own, each MCP tool's definition ≈420, and this prompt runs ≈3
  // chars a token. Much more than that on the first turn is context nobody asked for.
  const first = s.turns[0];
  if (first && s.engine === 'claude') {
    const ours = (s.system + s.brief) / 3 + (s.init?.tools.length ?? 0) * 420 + 500;
    const extra = first.context - ours;
    if (extra > 4000) out.push(`HIDDEN CONTEXT ≈${k(extra)} tokens on the first turn beyond the prompt and tools (≈${k(ours)} expected)`);
  }
  return out;
}

/**
 * What each scene took a 2D look's drawing agent (its scene tools, mcp/scene-server.ts): from its brief to its save,
 * how many drafts and edits, how many of them did not run, and a warning it was sent back on draft after draft.
 */
export function sceneLines(s: Session): string[] {
  const at = new Map<string, { start: number; saved?: number; drafts: number; broken: number; warned: Map<string, number> }>();
  for (const c of s.calls) {
    const scene = typeof c.args.scene === 'string' ? c.args.scene : undefined;
    if (!scene || !['brief', 'draft', 'edit', 'save'].includes(c.name)) continue;
    // A brief read to look ahead counts from the first call that is about the scene.
    const one = at.get(scene) ?? { start: c.start, drafts: 0, broken: 0, warned: new Map<string, number>() };
    at.set(scene, one);
    if (c.name === 'save') { if (c.ok !== false) one.saved = c.end ?? c.start; continue; }
    if (c.name === 'brief') continue;
    one.drafts++;
    if (/does not run/.test(c.text ?? '')) one.broken++;
    // The first warning a draft was sent back on: "- This scene shows …".
    const warning = /warnings? to fix:\n- ([^\n]{0,140})/.exec(c.text ?? '')?.[1];
    if (warning) one.warned.set(warning, (one.warned.get(warning) ?? 0) + 1);
  }
  const last = s.calls.at(-1)?.end ?? 0;
  return [...at].map(([scene, one]) => {
    const again = [...one.warned].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1])[0];
    return `${scene}: ${secs((one.saved ?? last) - one.start)}, ${one.drafts} draft${one.drafts === 1 ? '' : 's'}${one.broken ? ` (${one.broken} did not run)` : ''}${one.saved ? '' : ', not saved'}`
      + (again ? `; sent back ${again[1]} times on: ${again[0]}` : '');
  });
}

export function report(run: string, sessions: Session[]): string {
  const lines: string[] = [`# ${path.basename(run)}`, ''];
  let total = { input: 0, cached: 0, output: 0, cost: 0, seconds: 0 };
  for (const s of sessions) {
    const t0 = s.calls[0]?.start ?? 0;
    const tools = new Map<string, number>();
    for (const c of s.calls) tools.set(c.name, (tools.get(c.name) ?? 0) + 1);
    const toolTime = s.calls.reduce((n, c) => n + Math.max(0, (c.end ?? c.start) - c.start), 0);
    const pics = s.calls.reduce((n, c) => n + (c.images ?? 0), 0);
    const frames = s.calls.reduce((n, c) => n + viewFrames(c), 0);
    const peak = s.turns.reduce((m, t) => Math.max(m, t.context), 0);
    const u = s.usage;
    lines.push(`## ${s.name}: ${s.engine} ${s.model}, ${s.seconds ? secs(s.seconds * 1000) : '?'}${s.ok === false ? ` FAILED: ${s.error}` : ''}`);
    lines.push(`prompt: system ${k(s.system)} chars + brief ${k(s.brief)} chars${s.briefFiles.length ? ` (carries ${s.briefFiles.join(', ')})` : ''}`);
    if (u) lines.push(`tokens: ${k(u.input + u.cached + (u.cacheWrite ?? 0))} input (${k(u.cached)} cached${u.cacheWrite ? `, ${k(u.cacheWrite)} written to cache` : ''}), ${k(u.output)} output${s.cost !== undefined ? `, $${s.cost.toFixed(2)}` : ''}; ${s.turns.length} model turns, peak context ${k(peak)}`);
    if (s.init) lines.push(`cli: ${s.init.tools.length} tools, mcp ${s.init.mcp.map(m => `${m.name}:${m.status}`).join(', ')}`);
    lines.push(`calls ${s.calls.length}: ${[...tools].map(([n, c]) => `${n}×${c}`).join(', ')}`);
    lines.push(`time: ${secs(toolTime)} in tools, the rest in the model; first call after ${secs(t0)}; pictures in ${pics}, frames rendered ${frames}`);
    if (Object.keys(s.otherItems).length) lines.push(`codex items: ${Object.entries(s.otherItems).map(([n, c]) => `${n}×${c}`).join(', ')}`);
    const slow = s.calls.map((c, i) => ({ c, gap: (s.calls[i + 1]?.start ?? c.end ?? c.start) - (c.end ?? c.start) })).sort((a, b) => b.gap - a.gap).slice(0, 3).filter(x => x.gap > 20_000);
    if (slow.length) lines.push(`longest thinking: ${slow.map(x => `${secs(x.gap)} after ${x.c.name}${fileOf(x.c) ? ` ${fileOf(x.c)}` : ''}`).join('; ')}`);
    const f = findings(s);
    lines.push(f.length ? f.map(x => `- ${x}`).join('\n') : '- nothing wasteful found');
    const scenes = sceneLines(s);
    if (scenes.length) lines.push('scenes:', ...scenes.map(x => `- ${x}`));
    lines.push('');
    if (u) { total.input += u.input + (u.cacheWrite ?? 0); total.cached += u.cached; total.output += u.output; }
    total.cost += s.cost ?? 0; total.seconds += s.seconds ?? 0;
  }
  lines.push(`## Run: ${sessions.length} sessions, ${secs(total.seconds * 1000)}${total.input + total.cached ? `, ${k(total.input + total.cached)} input (${k(total.cached)} cached), ${k(total.output)} output` : ''}${total.cost ? `, $${total.cost.toFixed(2)}` : ''}`);
  return lines.join('\n');
}

/** A run's sessions, in the order they ran. */
export async function readRun(dir: string): Promise<Session[]> {
  const names = [...new Set((await readdir(dir)).filter(f => f.endsWith('.stream.jsonl')).map(f => f.replace(/\.stream\.jsonl$/, '')))]
    .sort((a, b) => (Number(/^s(\d+)/.exec(a)?.[1] ?? 0) - Number(/^s(\d+)/.exec(b)?.[1] ?? 0)) || a.localeCompare(b));
  return Promise.all(names.map(n => readSession(dir, n)));
}

export interface RunSummary { run: string; started?: number; mode?: string; engine?: string; model?: string; effort?: string; scenes?: string[]; seconds: number; cost: number }

/** The traced agent runs made for a storyboard, newest first: what each drew, how long it took and what it cost. */
export async function runsOf(board: string, most = 20): Promise<RunSummary[]> {
  const runs = (await readdir(TRACE_DIR).catch(() => [] as string[])).filter(f => /^\d{8}-\d{6}-/.test(f)).sort().reverse();
  const out: RunSummary[] = [];
  for (const run of runs) {
    if (out.length >= most) break;
    const dir = path.join(TRACE_DIR, run);
    const info = JSON.parse(await readFile(path.join(dir, 'run.json'), 'utf8').catch(() => '{}')) as Record<string, any>;
    if (info.board !== board) continue;
    const metas = await Promise.all((await readdir(dir)).filter(f => f.endsWith('.meta.json')).map(f => readFile(path.join(dir, f), 'utf8').then(t => JSON.parse(t) as Record<string, any>).catch(() => ({}) as Record<string, any>)));
    out.push({
      run, started: info.started, mode: info.mode, engine: info.engine, model: info.model, effort: info.effort, scenes: info.scenes,
      seconds: metas.reduce((n, m) => n + (m.seconds ?? 0), 0), cost: metas.reduce((n, m) => n + (m.cost ?? 0), 0),
    });
  }
  return out;
}

/** A run of a storyboard by its folder name, read and reported. */
export async function reportOf(board: string, run: string): Promise<string | null> {
  if (!/^\d{8}-\d{6}-[\w.-]+$/.test(run)) return null;
  const dir = path.join(TRACE_DIR, run);
  const info = JSON.parse(await readFile(path.join(dir, 'run.json'), 'utf8').catch(() => '{}')) as Record<string, any>;
  return info.board === board ? report(dir, await readRun(dir)) : null;
}

export async function findRun(which?: string) {
  const runs = (await readdir(TRACE_DIR).catch(() => [] as string[])).filter(f => /^\d{8}-\d{6}-/.test(f)).sort();
  const run = which ? runs.filter(r => r.includes(which)).at(-1) : runs.at(-1);
  if (!run) throw new Error(which ? `No run matches "${which}" in ${path.relative(ROOT, TRACE_DIR)}.` : `No runs in ${path.relative(ROOT, TRACE_DIR)} yet.`);
  return path.join(TRACE_DIR, run);
}
