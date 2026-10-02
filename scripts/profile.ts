// Profile an agent run from its trace (renders/agent-runs/<run>), or make a short test run and profile it.
//
//   npm run profile                       the newest run
//   npm run profile -- <run>              a run by folder name (or part of it)
//   npm run profile -- test <look> [--version v1] [--apps 2] [--engine claude] [--model opus] [--effort medium] [--skip-setup [--layers <src dir>]]
//
// A test run builds the first few applications of a look's version into a scratch folder (renders/profile-tests),
// never touching the look: setup (unless --skip-setup, which starts from the version's own layers) and one shot
// session, with the 2D animatic frames drawn by the app itself in a headless browser, as the page does.
import { existsSync } from 'node:fs';
import { copyFile, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { TRACE_DIR } from '../tools/agent-trace.ts';
import { ROOT } from '../tools/scene-store.ts';

// ---- reading a trace ----

interface Line { t: number; bytes: number; ev: Record<string, any> }
interface Call { id: string; name: string; args: Record<string, any>; start: number; end?: number; ok?: boolean; bytes?: number; images?: number; lost?: number; text?: string }
interface Turn { t: number; context: number; cached: number; written: number; output: number }

interface Session {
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

async function readSession(dir: string, name: string): Promise<Session> {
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

function findings(s: Session): string[] {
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

function report(run: string, sessions: Session[]): string {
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
    lines.push('');
    if (u) { total.input += u.input + (u.cacheWrite ?? 0); total.cached += u.cached; total.output += u.output; }
    total.cost += s.cost ?? 0; total.seconds += s.seconds ?? 0;
  }
  lines.push(`## Run: ${sessions.length} sessions, ${secs(total.seconds * 1000)}${total.input + total.cached ? `, ${k(total.input + total.cached)} input (${k(total.cached)} cached), ${k(total.output)} output` : ''}${total.cost ? `, $${total.cost.toFixed(2)}` : ''}`);
  return lines.join('\n');
}

async function profileRun(run: string) {
  const names = [...new Set((await readdir(run)).filter(f => f.endsWith('.stream.jsonl')).map(f => f.replace(/\.stream\.jsonl$/, '')))]
    .sort((a, b) => (Number(/^s(\d+)/.exec(a)?.[1] ?? 0) - Number(/^s(\d+)/.exec(b)?.[1] ?? 0)) || a.localeCompare(b));
  const sessions = await Promise.all(names.map(n => readSession(run, n)));
  const text = report(run, sessions);
  await writeFile(path.join(run, 'report.md'), `${text}\n`);
  console.log(text);
  console.log(`\n(${path.relative(ROOT, path.join(run, 'report.md'))})`);
}

async function findRun(which?: string) {
  const runs = (await readdir(TRACE_DIR).catch(() => [] as string[])).filter(f => /^\d{8}-\d{6}-/.test(f)).sort();
  const run = which ? runs.filter(r => r.includes(which)).at(-1) : runs.at(-1);
  if (!run) throw new Error(which ? `No run matches "${which}" in ${path.relative(ROOT, TRACE_DIR)}.` : `No runs in ${path.relative(ROOT, TRACE_DIR)} yet.`);
  return path.join(TRACE_DIR, run);
}

// ---- a short test run ----

async function animaticFrames(lookId: string, version: string, apps: number): Promise<Record<string, { at: number; image: Buffer }[]>> {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch().catch(() => chromium.launch({ channel: 'chrome' }));
  try {
    const page = await browser.newPage();
    await page.goto('http://127.0.0.1:5174/looks.html', { waitUntil: 'networkidle' });
    const frames = await page.evaluate(async ({ lookId, version, apps }) => {
      await document.fonts.ready;
      const { showcaseDoc } = await import('/src/looks/library.ts' as string);
      const { blockingFrames } = await import('/src/storyboard/sketches/index.ts' as string);
      const { MAX_SEQUENCE_FRAMES } = await import('/src/storyboard/api.ts' as string);
      const look = await (await fetch(`/api/library/looks/${lookId}`)).json();
      const v0 = look.versions.find((x: { id: string }) => x.id === version);
      const v = { ...v0, applications: v0.applications.slice(0, apps) };
      const doc = showcaseDoc(look, v);
      // As the page's own build does (Showcase3D): each drawn application at its beats.
      return Object.fromEntries(doc.scenes.flatMap((s: any, i: number) => {
        if (!v.sketch?.scenes[s.id]) return [];
        const d = s.end - s.start;
        const at = (s.beats?.length ? s.beats.map(([t]: [number]) => Math.min(0.97, (t + 0.6) / d)) : [0.25, 0.6, 0.9]).slice(0, MAX_SEQUENCE_FRAMES);
        return [[s.id, { at, frames: blockingFrames(doc, i, at, 768, 'image/jpeg', false) }]];
      }));
    }, { lookId, version, apps });
    return Object.fromEntries(Object.entries(frames as Record<string, { at: number[]; frames: string[] }>).map(([id, f]) =>
      [id, f.frames.map((d, i) => ({ at: f.at[i], image: Buffer.from(d.replace(/^data:image\/\w+;base64,/, ''), 'base64') }))]));
  } finally {
    await browser.close();
  }
}

async function testRun(args: string[]) {
  const flag = (name: string, fallback: string) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback; };
  const lookId = args[0]?.startsWith('--') ? undefined : args[0];
  if (!lookId) throw new Error('Name a look: npm run profile -- test <look>');
  const { readLibraryLook, versionOf, showcaseSource } = await import('../tools/look-library-store.ts');
  const { showcaseDoc } = await import('../src/looks/library.ts');
  const { BLENDER_FPS, sequenceFrames, sequenceShots, shotCues, pad2 } = await import('../src/storyboard/types.ts');
  const { runSourceSessions } = await import('../tools/blender-shot-agent.ts');
  const { SHOWCASE_ABOUT } = await import('../tools/look-library-3d.ts');
  const look = await readLibraryLook(lookId);
  const v0 = versionOf(look, flag('version', look.current ?? look.versions.find(v => v.sketch)?.id ?? look.versions[0].id));
  const apps = Math.max(1, Math.min(v0.applications.length, Number(flag('apps', '2'))));
  const { CODEX_DEFAULT_MODEL } = await import('../src/generator/codex.ts');
  const engine = flag('engine', 'claude'), model = flag('model', engine === 'claude' ? 'opus' : CODEX_DEFAULT_MODEL), effort = flag('effort', 'medium');
  const skipSetup = args.includes('--skip-setup');
  const v = { ...v0, applications: v0.applications.slice(0, apps) };
  const doc = showcaseDoc(look, v);

  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
  const dir = path.join(ROOT, 'renders', 'profile-tests', `${stamp}-${look.id}-${v.id}`), src = path.join(dir, 'src');
  await mkdir(src, { recursive: true });
  if (skipSetup) {
    const from = flag('layers', showcaseSource(look.id, v.id));
    for (const f of ['surface.py', 'form.py', 'motion.py', 'lib.py', 'world.py']) if (existsSync(path.join(from, f))) await copyFile(path.join(from, f), path.join(src, f));
  }
  console.log(`Test run: ${look.name} ${v.id}, ${apps} application${apps === 1 ? '' : 's'}, ${engine} ${model} (${effort})${skipSetup ? ', from its built layers' : ''}.\nDrawing the animatic in a headless browser…`);
  const blocking = v.sketch ? await animaticFrames(look.id, v.id, apps) : {};
  console.log(`${Object.values(blocking).reduce((n, f) => n + f.length, 0)} animatic frames.`);

  const shots = sequenceShots(doc);
  const setup = {
    path: path.join(dir, 'showcase.blend'), name: `test-${look.id}-${v.id}`, fps: BLENDER_FPS, frames: sequenceFrames(doc), width: 1920, height: 1080, src,
    family: v.spec?.family ?? 'realistic', shots: shots.map((s, i) => ({ ...s, cues: shotCues(doc.scenes[i], s.start) })),
  };
  const indices = v.applications.map((_, i) => i);
  const plan = [
    ...(skipSetup ? [] : [{ kind: 'setup' as const, title: 'The look and the stations' }]),
    { kind: 'shot' as const, indices, title: `Applications ${indices.map(i => pad2(i + 1)).join(', ')} of ${apps}` },
  ];
  const started = Date.now();
  const show = (e: { type: string; [k: string]: any }) => {
    const at = `${String(Math.round((Date.now() - started) / 1000)).padStart(4)}s`;
    if (e.type === 'text') console.log(`${at}  ${e.text.replace(/\s+/g, ' ').slice(0, 220)}`);
    if (e.type === 'tool') console.log(`${at}  → ${e.name} ${JSON.stringify(e.arguments, (key, val) => typeof val === 'string' && val.length > 60 ? `<${val.length} chars>` : val).slice(0, 160)}`);
    if (e.type === 'result') console.log(`${at}  ${e.ok ? '←' : '✗'} ${e.name}${e.images ? ` [${e.images} pictures]` : ''} ${e.summary.slice(0, 140)}`);
  };
  try {
    await runSourceSessions({ doc, engine: engine as 'claude' | 'codex' | 'ollama', model, effort, direction: '', notes: [], blocking, fresh: !skipSetup, onEvent: show },
      { src, setup, about: SHOWCASE_ABOUT, inLook: !!v.sketch }, plan);
  } catch (e) {
    console.log(`\nThe run stopped: ${(e as Error).message}`);
  }
  console.log(`\nProject: ${path.relative(ROOT, dir)}\n`);
  await profileRun(await findRun(`test-${look.id}-${v.id}`));
}

const [first, ...rest] = process.argv.slice(2);
(first === 'test' ? testRun(rest) : findRun(first).then(profileRun)).catch(e => { console.error((e as Error).message); process.exit(1); });
