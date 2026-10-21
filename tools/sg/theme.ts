// Rewrites a look's style into a theme with Claude (docs/scene-graph.md): palette, fonts, camera, materials, shadows,
// background and overlay subtrees, and each drawing helper as a prefab. Each prefab comes with a specimen: the
// original helper called with some parameters, and the same thing as an entity; both are drawn side by side, with
// the background alone, for a visual round. The bar is the same style by eye, not equal pixels.
//   npx tsx tools/sg/theme.ts <library-look> <version> [--rounds 3] [--model …] [--effort …]
// Writes library/sg/looks/<look>-<version>/theme.json and specimens.json; renders/sg/<look>-<version>/theme*.jpg.
import { existsSync } from 'node:fs';
import { appendFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { ChatMessage } from '../../src/agents/ollama.ts';
import type { LibraryLook } from '../../src/looks/library.ts';
import { evaluate } from '../../src/sg/evaluate.ts';
import type { Entity, Kit, SceneDoc, Theme } from '../../src/sg/types.ts';
import { animaticSource } from '../../src/storyboard/animatic.ts';
import { API_LOG } from '../api-process.ts';
import { NodeClaudeClient, probeLimits } from '../claude-cli.ts';
import { enableDetachedMonitor } from '../dev-monitor.ts';
import { ROOT } from '../paths.ts';
import { changed, closeFrames, renderOriginal, renderRewrite, sheet } from './frames.ts';

const args = process.argv.slice(2), opt = (name: string) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : undefined; };
const [lookId, version] = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'));
if (!lookId || !version) { console.log('Usage: theme.ts <library-look> <version> [--rounds 3]'); process.exit(1); }
const ROUNDS = Number(opt('rounds') ?? 3), MODEL = opt('model') ?? 'claude-opus-5-5', EFFORT = (opt('effort') ?? 'medium') as 'low' | 'medium' | 'high' | 'xhigh' | 'max';
const LIB = path.join(ROOT, 'library'), themeId = `${lookId}-${version}`, DIR = path.join(LIB, 'sg', 'looks', themeId), OUT = path.join(ROOT, 'renders', 'sg', themeId);
const log = (text: string) => { console.log(text); return appendFile(API_LOG, `${new Date().toLocaleTimeString()} [sg] ${text}\n`).catch(() => undefined); };
// It runs outside the API process: its model calls are mirrored for the Dev page, which finds them by the look's id.
enableDetachedMonitor({ source: `Scene graph rewrite · ${themeId} · theme` });
if (existsSync(path.join(DIR, 'theme.json'))) { console.log(`${themeId} has a theme already; a rerun never overwrites it.`); process.exit(0); }

const look = JSON.parse(await readFile(path.join(LIB, 'looks', `${lookId}.json`), 'utf8')) as LibraryLook, lv = look.versions.find(v => v.id === version);
if (!lv?.sketch?.style) throw new Error(`${lookId} ${version} has no sketch.`);
const kit = JSON.parse(await readFile(path.join(LIB, 'sg', 'kit.json'), 'utf8')) as Kit;
const typesSrc = await readFile(path.join(ROOT, 'src', 'sg', 'types.ts'), 'utf8');
// The worked example: the theme rewritten (by hand, then grown by scene rewrites) beside the style it came from.
const exLook = JSON.parse(await readFile(path.join(LIB, 'looks', 'white-blue-isomentrics.json'), 'utf8')) as LibraryLook;
const exStyle = exLook.versions.find(v => v.id === 'v1')!.sketch!.style, exTheme = await readFile(path.join(LIB, 'sg', 'looks', 'white-blue-isomentrics-v1', 'theme.json'), 'utf8');
// Its scenes show how the helpers are called: what the prefabs' parameters must cover.
const calls = Object.values(lv.sketch.scenes).join('\n\n');

const SYSTEM = `You rewrite a look's style — its palette, its background, its finish and its drawing helpers, as raw canvas code — into a theme for a scene graph engine: data a renderer draws. Scenes of this look will then be rewritten as trees that use the theme's prefabs, so each helper must become a prefab that draws like it, with the parameters the scenes pass it.

# The format: its types are the contract
\`\`\`ts
${typesSrc}
\`\`\`

# How it behaves
- Projection: theme.camera. 'iso': world [x, y, z] lands on the frame at ((x − y)·0.866, (x + y)·0.5 − z) — the style's own isoP(x, y, sc, u, v, z) around a ground point; set "circle" to how the style draws a ground circle (rx, ry per unit radius; most iso styles use [1, 0.5]). 'flat': world is frame pixels (most 2D styles). 'perspective': a lens (eye, focal, center) for styles with a real vanishing point.
- A prefab draws around its entity's origin: in world space its ground point (offsets in local u, v, z), in plane or screen space its frame point (offsets in pixels). Write each helper so that what the original drew at (x, y) the prefab draws at its origin; its other arguments become params with the helper's defaults.
- Prefab params: a number default takes numbers or expressions; a list of numbers is a point; a string is text or a colour (palette key: use "=param" as the paint); booleans as 0/1. Expressions: + − * / %, comparisons, && || !, ?:, text in single quotes, a[i]; functions min max clamp lerp seg abs floor ceil round fract sqrt pow exp sin cos atan2 hash str fixed count textw pop fade spring(s, t, how, dur) and the eases (linear ein eout eio expo bout elastic smooth snappy bouncy). In scope: the params, repeat indices, t, PI, and kitShadow, kitShadowDx, kitShadowDy, kitR.
- Shapes: box (iso faces left/right/top, perspective front/side/top, by material), cylinder (side + top), ellipse (ground or flat; front/back half), circle (or an arc with from/sweep), rect (rounded), poly (3D local points or 2D pixel offsets), line (with stroke layers, draw-on progress), curve (the kit's arrow), grid, text (words, type, spacing, stroke), path (SVG-like: M L Q C A E R Z). Masks: mask: true clips children to the shape. repeat {count, as} and if for loops and conditions.
- Paints: palette keys, #hex, rgba(), mix(a, b, k), "=param", linear gradients with ends in the shape's unit frame (box faces: [s, t] along the face; others: their bounds) and axis 'x'/'y', radial gradients, the kit's textures as {"pattern": "halftone" | "hatch" | "grain", col, size, gap, density, lw, angle}. Style: shadow (soft drop shadow), blend, rule, dash, cap, join, alpha. A cast shadow on a 3D shape: shadow {dx, dy} with theme.shadows.cast giving colour, blur and alpha.
- Materials name the face treatments boxes and cylinders use (their gradients, edges, top strokes), so every prefab shades alike.
- The background (the style's background(c, s)) and overlay (its overlay(c, s): grain, vignette, dust — the kit's grain and vignette prefabs) are subtrees drawn under and over every frame, in screen space, with t for drift.
- theme.kit: how the shared kit draws in this look — "shadow" from the style's LOOK.shadow (true, false, or [dx, dy]); "radius" from LOOK.r. Fonts from LOOK.font / LOOK.mono / LOOK.weight.

# The shared kit (every theme inherits these; do not redefine them)
${Object.entries(kit.prefabs).map(([k, p]) => `- ${k}: ${p.note ?? ''}`).join('\n')}

# Rules
- No code: only the format. Every helper of the style that draws something becomes a prefab (pure maths helpers like mix, ramp or isoP become expressions where used).
- Draw each helper as it draws: shapes, colours, gradients, textures, line weights, shadows, its states and parameters.
- With each prefab, specimens: {"name": prefab, "label": which state, "call": one call of the original helper as the scenes call it, e.g. "pedestal(c, 800, 520, 90, 1)", "entity": the same thing as an entity using the prefab, "t": a time}. One fully drawn; and for a prefab with a progress (p, sc, a…) or states (hot, active, open…), one at the start (p = 0: often nothing is drawn), one midway, and one per state. They are checked: a specimen whose original draws nothing must draw nothing, and the other way round.

# Reply
A \`\`\`json theme block (the whole Theme; id "${themeId}", source {"look": "${lookId}", "version": "${version}"}), then a \`\`\`json specimens block (a list), then one short paragraph: anything the format could not say. When asked to repair, send both blocks again whole.`;

const USER = `# A worked example: a style and its theme
\`\`\`js
${exStyle}
\`\`\`
\`\`\`json
${exTheme}
\`\`\`

# Rewrite this look's style: ${look.name} ${version}
${lv.spec ? `Its art direction: ${JSON.stringify(lv.spec)}\n` : ''}
\`\`\`js
${lv.sketch.style}
\`\`\`

## How its scenes call the helpers (for the parameters the prefabs must take)
\`\`\`js
${calls.slice(0, 40000)}
\`\`\``;

interface Specimen { name: string; label?: string; call: string; entity: Entity; t?: number }
const claude = new NodeClaudeClient(EFFORT);
const take = (text: string): { theme: Theme | null; specimens: Specimen[]; note: string; problems: string[] } => {
  const problems: string[] = [];
  let theme: Theme | null = null, specimens: Specimen[] = [];
  for (const m of text.matchAll(/```json[ \t]*(\w*)[^\n]*\n([\s\S]*?)```/g)) {
    try { const v = JSON.parse(m[2]); if (Array.isArray(v)) specimens = v; else if (v.palette) theme = v; }
    catch (e) { problems.push(`The ${m[1] || 'json'} block is not valid JSON: ${(e as Error).message}`); }
  }
  if (!theme && !problems.length) problems.push('No ```json theme block in the reply.');
  return { theme, specimens, note: text.slice(text.lastIndexOf('```') + 3).trim(), problems };
};
const docOf = (th: Theme, e: Entity[]): SceneDoc => ({ sg: 1, id: 'specimen', look: th.id, duration: 6, transition: 'cut', root: { children: e } });

/** A specimen drawn by the original and by the theme, each beside its own background at the same time. */
async function drawn(th: Theme, s: Specimen, width = 480) {
  const t = s.t ?? 2, src = animaticSource(lv!.sketch!.style, `function draw(c, s, d) {\n${s.call};\n}`, 'cut').source, bgSrc = animaticSource(lv!.sketch!.style, 'function draw(c, s, d) {}', 'cut').source;
  const [o, ob, r, rb] = await Promise.all([
    renderOriginal(src, 6, [t], width).catch(() => [''] as string[]), renderOriginal(bgSrc, 6, [t], width),
    renderRewrite(docOf(th, [s.entity]), th, kit, [t], width), renderRewrite(docOf(th, []), th, kit, [t], width),
  ]);
  return { orig: o[0], origBg: ob[0], rewrite: r.frames[0], rewriteBg: rb.frames[0], errors: r.errors };
}
/** What a specimen draws against what its original draws, from the frames: drawn where nothing should be, or nothing. */
async function visualProblems(th: Theme, specimens: Specimen[]): Promise<string[]> {
  const out: string[] = [];
  for (const s of specimens) {
    const f = await drawn(th, s, 640);
    // A helper some scene defines for itself has no call against the style alone: nothing to compare it with.
    if (!f.orig) continue;
    // Shares of pixels each draws over its own background: a small chip is a few tenths of a percent.
    const o = await changed(f.orig, f.origBg), r = await changed(f.rewrite, f.rewriteBg), name = `specimen ${s.name}${s.label ? ` (${s.label})` : ''}`;
    if (o < 0.0002 && r > 0.0006) out.push(`${name}: the original draws nothing here, but the prefab draws something.`);
    if (o > 0.0006 && r < 0.0002) out.push(`${name}: the original draws something here, but the prefab draws nothing.`);
  }
  return out;
}

async function problemsOf(th: Theme, specimens: Specimen[]): Promise<string[]> {
  const out = new Set<string>();
  for (const k of ['palette', 'fonts', 'camera', 'materials', 'shadows', 'background', 'prefabs'] as const) if (!th[k]) out.add(`theme.${k} is missing.`);
  if (out.size) return [...out];
  for (const k of Object.keys(th.prefabs)) if (kit.prefabs[k]) out.add(`prefab "${k}" redefines the shared kit's; name it differently.`);
  for (const k of Object.keys(th.prefabs)) if (!specimens.some(s => s.name === k)) out.add(`prefab "${k}" has no specimen.`);
  for (const s of specimens) {
    try { for (const w of evaluate(docOf(th, [s.entity]), th, s.t ?? 2, kit).warnings) out.add(`specimen ${s.name}: ${w}`); }
    catch (e) { out.add(`specimen ${s.name}: ${(e as Error).message}`); }
  }
  for (const t of [0.5, 3]) { try { for (const w of evaluate(docOf(th, []), th, t, kit).warnings) out.add(`background: ${w}`); } catch (e) { out.add(`background: ${(e as Error).message}`); } }
  const r = await renderRewrite(docOf(th, specimens.map(s => s.entity)), th, kit, [2], 320).catch(e => ({ frames: [], warnings: [], errors: [(e as Error).message] }));
  r.errors.forEach(e => out.add(`drawing ${e}`));
  if (!out.size) for (const p of await visualProblems(th, specimens)) out.add(p);
  return [...out].slice(0, 30);
}

/** The background alone at two times, then each specimen: the original's drawing beside the theme's, in sheets of eight rows. */
async function sheets(th: Theme, specimens: Specimen[]): Promise<string[]> {
  const rows: { label: string; frames: string[] }[] = [];
  const bgSource = animaticSource(lv!.sketch!.style, 'function draw(c, s, d) {}', 'cut').source;
  const [ob, rb] = await Promise.all([renderOriginal(bgSource, 6, [0.8, 4], 480), renderRewrite(docOf(th, []), th, kit, [0.8, 4], 480)]);
  rows.push({ label: 'background and overlay, 0.8 s', frames: [ob[0], rb.frames[0]] }, { label: 'background and overlay, 4 s', frames: [ob[1], rb.frames[1]] });
  for (const s of specimens) {
    const f = await drawn(th, s);
    rows.push({ label: `${s.name}${s.label ? ` · ${s.label}` : ''}: ${s.call.slice(0, 80)}`, frames: [f.orig || f.rewrite, f.rewrite] });
  }
  const out: string[] = [];
  for (let i = 0; i < rows.length; i += 8) out.push(await sheet(rows.slice(i, i + 8), ['original (raw canvas code)', 'theme (scene graph)'], 480));
  return out;
}

await mkdir(OUT, { recursive: true }); await mkdir(DIR, { recursive: true });
// The look's style and the worked example go with the system prompt, which the CLI caches across the repair turns.
const messages: ChatMessage[] = [{ role: 'system', content: `${SYSTEM}\n\n${USER}` }, { role: 'user', content: 'Rewrite this style as a theme now, as the reply format says.' }];
const rounds: { kind: string; at: string; cost: number; seconds: number; problems: string[] }[] = [];
let best: { theme: Theme; specimens: Specimen[]; problems: string[]; note: string } | null = null;
const turn = async (kind: string) => {
  const t0 = Date.now(), r = await claude.chat({ model: MODEL, messages });
  messages.push({ role: 'assistant', content: r.content });
  const reply = take(r.content);
  let problems = reply.problems;
  if (reply.theme) {
    reply.theme = { ...reply.theme, id: themeId, source: { look: lookId, version } };
    problems = [...problems, ...(await problemsOf(reply.theme, reply.specimens))];
    if (!best || problems.length <= best.problems.length) best = { theme: reply.theme, specimens: reply.specimens, problems, note: reply.note };
  }
  rounds.push({ kind, at: new Date(t0).toISOString(), cost: r.cost ?? 0, seconds: r.totalSeconds, problems });
  await log(`${themeId}/theme: ${kind}: ${problems.length} problems ($${(r.cost ?? 0).toFixed(2)}, ${Math.round(r.totalSeconds)} s)`);
  return problems;
};
const before = await probeLimits();
try {
  await log(`${themeId}/theme: rewriting the style with ${MODEL} (${EFFORT}).`);
  let problems = await turn('write');
  for (let k = 0; k < ROUNDS && problems.length; k++) {
    messages.push({ role: 'user', content: `Checked, the theme has these problems. Repair them; send both blocks again whole:\n${problems.map(p => `- ${p}`).join('\n')}` });
    problems = await turn('repair');
  }
  if (best) {
    const b = best as { theme: Theme; specimens: Specimen[] };
    const shots = await sheets(b.theme, b.specimens);
    messages.push({ role: 'user', content: `Here are the background and each specimen: the original helper (left) and your prefab (right). Judge style, not pixels: shape, proportions, colours, gradients, textures, line weights, shadows, type. Fix what differs; send both blocks again whole. If they match, send them unchanged.`, images: shots });
    problems = await turn('visual');
    for (let k = 0; k < 2 && problems.length; k++) {
      messages.push({ role: 'user', content: `Checked again, these problems. Repair them; send both blocks again whole:\n${problems.map(p => `- ${p}`).join('\n')}` });
      problems = await turn('repair');
    }
  }
  const done = best as { theme: Theme; specimens: Specimen[]; problems: string[]; note: string } | null;
  const cost = rounds.reduce((a, r) => a + r.cost, 0);
  if (done) {
    await writeFile(path.join(DIR, 'theme.json'), JSON.stringify(done.theme, null, 2) + '\n');
    await writeFile(path.join(DIR, 'specimens.json'), JSON.stringify(done.specimens, null, 1) + '\n');
    const shots = await sheets(done.theme, done.specimens);
    for (const [i, s] of shots.entries()) await writeFile(path.join(OUT, `theme${shots.length > 1 ? `-${i + 1}` : ''}.jpg`), Buffer.from(s, 'base64'));
  }
  const after = await probeLimits(), usage = before && after ? { session: Math.round((after.session - before.session) * 1000) / 10, week: Math.round((after.week - before.week) * 1000) / 10, after: { session: after.session, week: after.week } } : null;
  await writeFile(path.join(OUT, 'theme.written.json'), JSON.stringify({ model: MODEL, effort: EFFORT, cost, ...(usage && { usage }), rounds, problems: done?.problems ?? ['no theme'], note: done?.note ?? '' }, null, 2) + '\n');
  await log(`${themeId}/theme: done, ${done?.problems.length ?? '—'} problems left, ${Object.keys(done?.theme.prefabs ?? {}).length} prefabs, $${cost.toFixed(2)}, ${rounds.length} rounds.`);
} catch (e) {
  await writeFile(path.join(OUT, 'theme.written.json'), JSON.stringify({ model: MODEL, effort: EFFORT, rounds, error: (e as Error).message }, null, 2) + '\n');
  await log(`${themeId}/theme: stopped: ${(e as Error).message}`);
  process.exitCode = 1;
}
await closeFrames();
// A CLI child's pipes can outlive its answer: leave now rather than wait for them.
process.exit(process.exitCode ?? 0);
