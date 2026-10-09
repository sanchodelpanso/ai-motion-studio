// A model writes a scene 2D graph from an application's plan: the schema in brief, the library as a card, one worked
// example from another subject. The reply is parsed and validated (src/scene2d/validate.ts); errors are sent back,
// twice at most. The scene is saved beside the others with the plan's own scene as its reference, to compare.
//
//   node --import tsx tools/scene2d/generate.ts --look penil-drawing --version v1 --app finding-row-4271 \
//     --model mlx-community/Qwen3.5-9B-MLX-8bit [--label qwen35-9b] [--think] [--patch-model <hf repo>] [--resume <scene file>]
//
// A model given as claude:<model> (claude:claude-opus-5-5) runs through the Claude Code CLI, at --effort (medium).
//
// With --patch-model, the first attempt (the whole scene) is the model's, thinking if asked, and every repair (a patch)
// goes to the patch model, without thinking: a strong planner once, a fast fixer after.
//
// Progress goes to the API log (shown by `npm run dev`), tagged [scene2d]. Needs the MLX server (tools/mlx-server.ts).
import { appendFile, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { extractJson } from '../../src/storyboard/generate.ts';
import { validateScene } from '../../src/scene2d/validate.ts';
import { checkScene } from '../../src/scene2d/checks.ts';
import { compileLook, prepare } from '../../src/scene2d/runtime.ts';
import type { CastMember, Look2D, ObjectDef, Scene2D } from '../../src/scene2d/types.ts';
import type { LibraryLook } from '../../src/looks/library.ts';
import { API_LOG } from '../api-process.ts';
import { ROOT } from '../scene-store.ts';
import { ensureMlxServer } from '../mlx-server.ts';
import { NodeClaudeClient } from '../claude-cli.ts';
import type { ChatMessage } from '../../src/agents/ollama.ts';

const args = process.argv.slice(2);
const opt = (name: string) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : undefined; };
const lookId = opt('look'), versionId = opt('version'), appId = opt('app'), planModel = opt('model');
if (!lookId || !versionId || !appId || !planModel) throw new Error('Usage: generate.ts --look <id> --version <vN> --app <id> --model <hf repo> [--label name] [--think]');
const resume = opt('resume');
const label = opt('label') ?? planModel.split('/').at(-1)!.toLowerCase(), thinkFirst = args.includes('--think'), patchModel = opt('patch-model');
const base = process.env.MLX_URL ?? 'http://127.0.0.1:8090';
/** Repairs are patches, small and quick: more of them than a whole-scene rewrite could afford. */
const REPAIRS = 4;
const claude = new NodeClaudeClient((opt('effort') ?? 'medium') as 'low' | 'medium' | 'high');
/** Most a reply reasons for, in tokens, with --think. */
const THINKING = 4000;

const log = (text: string) => { console.log(text); return appendFile(API_LOG, `${new Date().toLocaleTimeString()} [scene2d] ${text}\n`).catch(() => undefined); };

const LIB = path.join(ROOT, 'library');
const defs = await Promise.all((await readdir(path.join(LIB, 'objects'))).filter(f => f.endsWith('.json')).map(async f => JSON.parse(await readFile(path.join(LIB, 'objects', f), 'utf8')) as ObjectDef));
const lookDir = path.join(LIB, 'scene2d', 'looks', 'riso');
const look = JSON.parse(await readFile(path.join(lookDir, 'look.json'), 'utf8')) as Look2D;
look.skins = Object.fromEntries(await Promise.all((await readdir(lookDir)).filter(f => f.endsWith('.js')).map(async f => [f.slice(0, -3), await readFile(path.join(lookDir, f), 'utf8')] as const)));
const compiled = compileLook(look).compiled;
const example = JSON.parse(await readFile(path.join(LIB, 'scene2d', 'scenes', 'failover.json'), 'utf8')) as { cast: CastMember[]; scene: Scene2D };
const library = JSON.parse(await readFile(path.join(LIB, 'looks', `${lookId}.json`), 'utf8')) as LibraryLook;
const app = library.versions.find(v => v.id === versionId)?.applications.find(a => a.id === appId);
if (!app) throw new Error(`No application ${appId} in ${lookId} ${versionId}.`);
const duration = app.d ?? 6;

const GUIDE = `# Scene 2D: write a scene as data

A scene is JSON: what is on a 1600 × 900 frame (nodes) and what happens when (a timeline). A look draws it; you only say what is where and when. Positions are centres, in pixels, origin top left. Keep everything inside x 80–1520, y 45–855.

## Nodes
- {"kind":"object","id","object":"<library id>","params":{…},"state":"<a state>","at":[x,y]}: a thing from the library below.
- {"kind":"text","id","text","role":"title"|"label"|"note","at":[x,y]}: words on screen, exactly as the plan writes them.
- {"kind":"group","id","at":[x,y],"children":[…]}: things held together.
- {"kind":"link","id","from":"<node>.<anchor>","to":"<node>.<anchor>"}: a line between two anchors (things can travel along it).
Every node may have "children" (their "at" is relative to the parent), "shown": false (not on screen until an appear), "scale", "z".
"layout" places children for you: {"type":"row"|"column","gap":px} side by side, or {"type":"tree","gap":px,"level":px} as a tree, each child centred under its parent, "level" px below (it reaches every descendant). With a layout, children's "at" is [0,0].

## Timeline
Each command is [seconds, verb, target, {args}]. Verbs:
- appear: come on (needs "shown": false on the node). {"dur"}; with {"stagger": s} the target's whole subtree comes on, parents first, s seconds apart, links with what they lead to.
- vanish, fade {"to": 0–1}, dim {"except": [ids], "to": 0.25}: dim fades a subtree except the listed nodes and what holds them.
- move {"to": [x,y] or "node.anchor", "dur"}, scale {"to"}
- set {"to": "<state>"}: an object's state, from its library states.
- highlight, unhighlight; focus: frame a thing (or "node.part"), {"hold": s}
- flow: a packet travels along a link (target = the link id), {"dur", "count"}
- trace: a line drawn through anchors, {"through": ["a.bottom","b.top"], "dur", "hop": true}; the target is a new name for it.
- camera: target "camera", {"to": [x,y], "zoom", "dur"}
Time every beat of the plan exactly. Use the plan's words exactly.

## Short examples of each
- A tree, placed for you: {"kind":"object","id":"hq","object":"server","params":{"label":"HQ"},"at":[800,230],"layout":{"type":"tree","gap":20,"level":200},"children":[{"kind":"object","id":"east","object":"server","params":{"label":"East"},"at":[0,0],"shown":false},{"kind":"object","id":"west","object":"server","params":{"label":"West"},"at":[0,0],"shown":false}]}
- Bring a whole tree in, top first: [0, "appear", "hq", {"stagger": 0.12}]
- Draw a path through things: [2.0, "trace", "route", {"through": ["hq.bottom", "west.top"], "dur": 0.6, "hop": true}]
- Fade everything under hq except west (and what holds it): [4.0, "dim", "hq", {"except": ["west"], "to": 0.25}]
- Words on screen at 1.5 s: a node {"kind":"text","id":"note","text":"…","role":"label","at":[400,120],"shown":false} and [1.5, "appear", "note"]. Words are never "set".

## Compose
Fill the frame: the main subject spans most of its width (a row of seven things ~1400 px wide), large enough to read. Nothing overlaps anything else unless it sits on it. Keep the things the plan follows bright and fade the rest.

Reply with one JSON object and nothing else: {"duration": ${duration}, "nodes": [...], "timeline": [...]}`;

const CARD = defs.map(d => `- ${d.id}: ${d.role} Params: ${Object.entries(d.params).map(([k, p]) => `${k} (${p.type}${p.type === 'enum' ? `: ${p.values.join('|')}` : ''}, default ${JSON.stringify(p.default)})`).join(', ') || 'none'}. States: ${d.states.join(', ')}. Anchors: ${d.anchors.join(', ')}.${Object.keys(d.parts).length ? ` Parts: ${Object.keys(d.parts).join(', ')}.` : ''} About ${d.size[0]} × ${d.size[1]} px.`).join('\n');

const PLAN = `# The scene to write: ${app.title}
${app.brief}
Seen: ${app.perspective}. Subject: ${app.domain}. Duration: ${duration} s.
Beats (seconds into the scene):
${(app.beats ?? []).map(([t, what]) => `- ${t} s: ${what}`).join('\n')}
${app.type?.length ? `Words on screen (at their time, exactly):\n${app.type.map(([t, w]) => `- ${t} s: "${w}"`).join('\n')}` : ''}`;

const prompt = `${GUIDE}

## The library
${CARD}

## An example, from another video (do not copy its content)
${JSON.stringify(example.scene)}

${PLAN}`;

const messages: { role: string; content: string }[] = [{ role: 'user', content: prompt }];
const started = performance.now();
const history: { attempt: number; seconds: number; tokens: number; cost?: number; errors: string[]; reply: string }[] = [];
await log(`${label}: writing "${app.title}" as a scene graph with ${planModel}${thinkFirst ? ', thinking' : ''}${patchModel ? `, patches by ${patchModel}` : ''} (prompt ~${Math.round(prompt.length / 3.4)} tokens). ${[planModel, patchModel].some(m => m && !m.startsWith('claude:')) ? await ensureMlxServer() : ''}`);

/** Decoding constrained to these shapes: replies are always JSON, so a stray bracket cannot sink a repair. */
const SCENE_SCHEMA = { type: 'object', properties: { duration: { type: 'number' }, nodes: { type: 'array', items: { type: 'object' } }, timeline: { type: 'array', items: { type: 'array' } } }, required: ['nodes', 'timeline'] };
const PATCH_SCHEMA = { type: 'object', properties: {
  replace: { type: 'object' },
  add: { type: 'object', properties: { timeline: { type: 'array', items: { type: 'array' } }, nodes: { type: 'array', items: { type: 'object' } } } },
  remove: { type: 'array', items: { type: 'string' } },
} };

const PATCH = `Reply with a patch, one JSON object and nothing else:
{"replace": {"timeline[12]": [3.0, "appear", "x"], "node:<id>": {…the whole node…}}, "add": {"timeline": [[…]], "nodes": [{…}]}, "remove": ["timeline[7]", "node:<id>"]}
Use only what you need. Indexes are those of the scene as it is now.`;

/**
 * A model's patch on the scene: commands and nodes replaced, added or removed, by index or id. Lenient about shape, as
 * small models write it: a node given in part is merged into the one it names; "replace": {"nodes": {id: {…}}} and
 * "replace": {"timeline": {"3": […]}} work as "node:id" and "timeline[3]" do; an added node with an existing id
 * replaces it; any "timeline…" key under add holding commands adds them.
 */
function applyPatch(base: Scene2D, patch: Record<string, unknown>): Scene2D {
  const next = structuredClone(base);
  const findNode = (list: Scene2D['nodes'], id: string): [Scene2D['nodes'], number] | null => {
    for (let i = 0; i < list.length; i++) {
      if (list[i].id === id) return [list, i];
      const inside = list[i].children ? findNode(list[i].children!, id) : null;
      if (inside) return inside;
    }
    return null;
  };
  const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
  const merge = (was: Record<string, unknown>, part: Record<string, unknown>): Record<string, unknown> =>
    Object.fromEntries([...new Set([...Object.keys(was), ...Object.keys(part)])].map(k => [k, isObj(was[k]) && isObj(part[k]) ? { ...was[k] as object, ...part[k] as object } : k in part ? part[k] : was[k]]));
  const upsert = (id: string, node: Record<string, unknown>) => {
    const at = findNode(next.nodes, id);
    if (at) at[0][at[1]] = merge(at[0][at[1]] as unknown as Record<string, unknown>, node) as unknown as Scene2D['nodes'][number];
    else if (node.kind) next.nodes.push({ id, ...node } as unknown as Scene2D['nodes'][number]);
  };
  const isCommand = (v: unknown): v is Scene2D['timeline'][number] => Array.isArray(v) && typeof v[0] === 'number' && typeof v[1] === 'string';
  const replace = isObj(patch.replace) ? patch.replace : {};
  for (const [key, value] of Object.entries(replace)) {
    const ti = /^timeline\[+(\d+)\]+$/.exec(key), ni = /^node:(.+)$/.exec(key);
    // A replace past the end adds, rather than leaving holes in the timeline.
    if (ti && isCommand(value)) { if (Number(ti[1]) < next.timeline.length) next.timeline[Number(ti[1])] = value; else next.timeline.push(value); }
    else if (ni && isObj(value)) upsert(ni[1], value);
    else if (key === 'nodes' && isObj(value)) for (const [id, part] of Object.entries(value)) { if (isObj(part)) upsert(id, part); }
    else if (key === 'timeline' && isObj(value)) for (const [k, cmd] of Object.entries(value)) {
      const i = /^(?:timeline\[+)?(\d+)\]*$/.exec(k)?.[1];
      if (!isCommand(cmd) || i === undefined) continue;
      if (Number(i) < next.timeline.length) next.timeline[Number(i)] = cmd; else next.timeline.push(cmd);
    }
  }
  const removals = Array.isArray(patch.remove) ? patch.remove.map(String) : [];
  const dropTimeline = new Set(removals.map(r => /^timeline\[+(\d+)\]+$/.exec(r)?.[1]).filter(Boolean).map(Number));
  next.timeline = next.timeline.filter((_, i) => !dropTimeline.has(i));
  for (const r of removals) { const id = /^node:(.+)$/.exec(r)?.[1]; const at = id ? findNode(next.nodes, id) : null; if (at) at[0].splice(at[1], 1); }
  const add = isObj(patch.add) ? patch.add : {};
  for (const [key, value] of Object.entries(add)) {
    if (key.startsWith('timeline')) { if (isCommand(value)) next.timeline.push(value); else if (Array.isArray(value)) next.timeline.push(...value.filter(isCommand)); }
    if (key === 'nodes' && Array.isArray(value)) for (const node of value) if (isObj(node) && typeof node.id === 'string') upsert(node.id, node);
  }
  return next;
}

/** Structure first; once it holds, how well it tells the plan. */
const review = (sc: Scene2D) => {
  const structural = validateScene(sc, defs, [], look);
  if (structural.length) return { errors: structural, kind: 'structure' as const };
  return { errors: checkScene(prepare(sc, compiled, defs, []), { beats: (app.beats ?? []).map(([t, w]) => [t, String(w)] as [number, string]), type: (app.type ?? []).map(([t, w]) => [t, String(w)] as [number, string]), duration }), kind: 'plan' as const };
};

/** One reply: from Claude (a model given as "claude:<model>", through the Claude Code CLI) or from MLX. */
async function ask(model: string, think: boolean, attempt: number, hasScene: boolean, t0: number): Promise<{ content: string; tokens: number; cost?: number }> {
  if (model.startsWith('claude:')) {
    const reply = await claude.chat({ model: model.slice('claude:'.length), messages: messages as ChatMessage[],
      onStatus: st => { void log(`${label} attempt ${attempt + 1}: Claude ${st} (${((performance.now() - t0) / 1000).toFixed(0)} s)`); } });
    return { content: reply.content, tokens: reply.evalCount, ...(reply.cost && { cost: reply.cost }) };
  }
  const scene = hasScene;
  // MLX, streamed: the first bytes come at once (a cold model and its thinking can take minutes), with progress as it goes.
  const res = await fetch(`${base}/v1/chat/completions`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, messages, stream: true, stream_options: { include_usage: true }, enable_thinking: think, ...(think && { thinking_budget: THINKING }),
      temperature: attempt ? 0.5 : 0.3, max_tokens: 8000 + (think ? THINKING : 0),
      // Constrained decoding forces JSON from the first token, which a thinking model cannot start with: only without thinking.
      ...(!think && { response_format: { type: 'json_schema', json_schema: { name: scene ? 'patch' : 'scene', schema: scene ? PATCH_SCHEMA : SCENE_SCHEMA } } }) }),
  });
  if (!res.ok || !res.body) throw new Error(`MLX ${res.status}: ${await res.text()}`);
  let content = '', thought = 0, tokens = 0, said = performance.now(), buffer = '';
  const reader = res.body.getReader(), decoder = new TextDecoder();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let nl: number;
    while ((nl = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, nl).trim();
      buffer = buffer.slice(nl + 1);
      if (!line.startsWith('data:') || line === 'data: [DONE]') continue;
      const chunk = JSON.parse(line.slice(5));
      if (chunk.error) throw new Error(`MLX: ${chunk.error.message ?? JSON.stringify(chunk.error)}`);
      const delta = chunk.choices?.[0]?.delta ?? {};
      if (delta.reasoning_content || delta.reasoning) thought++;
      if (delta.content) content += delta.content;
      if (chunk.usage?.completion_tokens) tokens = chunk.usage.completion_tokens;
    }
    if (performance.now() - said > 30_000) {
      said = performance.now();
      await log(`${label} attempt ${attempt + 1}: ${((said - t0) / 1000).toFixed(0)} s, ${thought ? `thinking (${thought} pieces)` : ''}${content ? ` writing (${content.length} characters)` : thought ? '' : 'reading the prompt or loading the model'}`);
    }
  }
  return { content, tokens };
}

let scene: Scene2D | null = null;
// Carrying on from a saved scene: its problems are the first thing the patch model is asked to fix.
if (resume) {
  scene = (JSON.parse(await readFile(path.resolve(resume), 'utf8')) as { scene: Scene2D }).scene;
  const { errors, kind } = review(scene);
  await log(`${label}: resuming ${path.basename(resume)}, ${errors.length} ${kind} problem${errors.length === 1 ? '' : 's'}: ${errors.slice(0, 3).join(' | ')}`);
  if (!errors.length) process.exit(0);
  messages.push({ role: 'assistant', content: JSON.stringify({ duration: scene.duration, nodes: scene.nodes, timeline: scene.timeline }) },
    { role: 'user', content: `${kind === 'structure' ? 'That scene has problems' : 'The scene is valid, but it does not tell its plan well yet'}:\n${errors.slice(0, 12).map(e => `- ${e}`).join('\n')}\n\n${PATCH}` });
}
for (let attempt = resume ? 1 : 0; attempt <= REPAIRS; attempt++) {
  const t0 = performance.now();
  // A repair goes to the patch model when there is one (and a scene to patch), never thinking.
  const fixing = !!(patchModel && scene), model = fixing ? patchModel! : planModel, think = thinkFirst && !fixing;
  const { content, tokens, cost } = await ask(model, think, attempt, !!scene, t0);
  const seconds = (performance.now() - t0) / 1000;
  let errors: string[], kind = 'structure';
  let candidate: Scene2D | null = null;
  try {
    const raw = extractJson(content) as Record<string, unknown>;
    // The first reply is a whole scene; a repair is a patch (or, if the model sends one, a whole scene again).
    candidate = Array.isArray(raw.nodes) && Array.isArray(raw.timeline)
      ? { id: `${appId}-${label}`, title: `${app.title} (${label})`, duration: Number(raw.duration) || duration, nodes: raw.nodes, timeline: raw.timeline } as Scene2D
      : scene ? applyPatch(scene, raw) : null;
    if (!candidate) throw new Error('expected a scene with nodes and timeline');
    ({ errors, kind } = review(candidate));
  } catch (e) { errors = [`The reply is not usable JSON: ${(e as Error).message}`]; }
  history.push({ attempt, seconds, tokens, ...(cost && { cost }), errors, reply: attempt ? content : content.slice(0, 200) });
  await log(`${label} attempt ${attempt + 1} (${model.split('/').at(-1)}): ${tokens} tokens in ${seconds.toFixed(0)} s${cost ? ` (≈ $${cost.toFixed(2)})` : ''}, ${errors.length ? `${errors.length} ${kind} problem${errors.length === 1 ? '' : 's'}: ${errors.slice(0, 3).join(' | ')}` : 'valid, and it tells the plan'}`);
  if (candidate) scene = candidate;
  if (!errors.length) break;
  // A command the structure check cannot use is dropped here, and the model told: it only has to add what it meant.
  const broken: number[] = kind === 'structure' && scene ? [...new Set(errors.map(e => /^timeline\[(\d+)\]/.exec(e)?.[1]).filter((x): x is string => !!x).map(Number))] : [];
  const dropped = broken.map(i => scene!.timeline[i]);
  if (scene && broken.length) scene = { ...scene, timeline: scene.timeline.filter((_, i) => !broken.includes(i)) };
  const quoted = errors.slice(0, 12).map(e => {
    const i = /^timeline\[(\d+)\]/.exec(e)?.[1];
    return `- ${e}${i !== undefined ? ` It was ${JSON.stringify(dropped[broken.indexOf(Number(i))])}: removed; add what it meant.` : ''}`;
  });
  // No scene yet (nothing usable came back): ask for the whole scene again rather than a patch on nothing.
  messages.push({ role: 'assistant', content }, { role: 'user', content: scene
    ? `${kind === 'structure' ? 'That scene has problems' : 'The scene is valid, but it does not tell its plan well yet'}:\n${quoted.join('\n')}\n\n${PATCH}`
    : `${errors.join(' ')} Reply with the whole scene as one JSON object: {"duration": ${duration}, "nodes": [...], "timeline": [...]}, nothing else.` });
}

const file = path.join(LIB, 'scene2d', 'scenes', `${appId}-${label}.json`);
const valid = history.at(-1)?.errors.length === 0;
await writeFile(file, JSON.stringify({ reference: { look: lookId, version: versionId, app: appId }, cast: [], generated: { model: planModel, think: thinkFirst, ...(patchModel && { patchModel }), valid, seconds: Math.round((performance.now() - started) / 1000), history }, scene }, null, 1));
await log(`${label}: ${valid ? 'valid' : 'still invalid'} after ${history.length} attempt${history.length === 1 ? '' : 's'}, ${Math.round((performance.now() - started) / 1000)} s · ${path.relative(ROOT, file)} · view /scene2d.html?scene=${appId}-${label}`);
