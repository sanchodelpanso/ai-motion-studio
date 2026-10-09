// What Claude's 2D scenes are made of: the evidence for (and against) a scene graph with a shared object library.
// Every scene Claude drew in a look-library version or a storyboard 2D look, once each, with the style it ran on.
//
//   node --import tsx tools/scene2d/vocabulary.ts        → docs/scene2d-vocabulary.md
//
// Calls are counted by class (timing math, kit drawing, style helpers, the scene's own helpers, raw canvas drawing,
// canvas state), and code volume beside them: calls say how often, not how much of the picture or the work.
import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { ROOT } from '../scene-store.ts';

interface Scene { source: string; style: string; code: string }

const scenes = new Map<string, Scene>(), styles = new Map<string, { style: string; where: string }>();
const sha = (t: string) => createHash('sha1').update(t).digest('hex');
const addScene = (source: string, style: string, code: string, where: string) => {
  styles.set(sha(style), { style, where });
  scenes.set(sha(code), { source, style, code });
};

for (const file of (await readdir(path.join(ROOT, 'library', 'looks'))).filter(f => f.endsWith('.json'))) {
  const look = JSON.parse(await readFile(path.join(ROOT, 'library', 'looks', file), 'utf8'));
  for (const v of look.versions ?? []) {
    if (v.sketch?.engine !== 'claude') continue;
    for (const code of Object.values(v.sketch.scenes ?? {}) as string[]) addScene('library', v.sketch.style, code, `${look.id} ${v.id}`);
  }
}
for (const file of (await readdir(path.join(ROOT, 'storyboards'))).filter(f => f.endsWith('.json'))) {
  const doc = JSON.parse(await readFile(path.join(ROOT, 'storyboards', file), 'utf8'));
  for (const l of doc.looks2d ?? []) {
    if (l.engine !== 'claude' || !l.style) continue;
    for (const x of Object.values(l.scenes ?? {}) as { code?: string }[]) if (x.code) addScene('storyboard', l.style, x.code, `${doc.id} · ${l.name}`);
  }
}

const TIMING = 'seg lerp clamp ein eout eio expo bout elastic pop fade land shake count hash qpt'.split(' ');
const KIT_DRAW = 'rr box dot arrow trace ring tick cross burst streaks pill kin typeOn camera flash dots vignette texture grain'.split(' ');
const RAW_DRAW = 'beginPath moveTo lineTo arc arcTo bezierCurveTo quadraticCurveTo ellipse rect fillRect strokeRect clearRect fillText strokeText fill stroke closePath clip setLineDash createLinearGradient createRadialGradient drawImage'.split(' ');
const RAW_STATE = 'save restore translate rotate scale setTransform resetTransform'.split(' ');

const calls = (code: string, name: string) => code.match(new RegExp(`(?<![\\w.$])${name}\\s*\\(`, 'g'))?.length ?? 0;
const ctxCalls = (code: string, name: string) => code.match(new RegExp(`\\bc\\.${name}\\s*\\(`, 'g'))?.length ?? 0;
const definedIn = (code: string) => [...code.matchAll(/^\s*(?:function\s+([A-Za-z_$][\w$]*)\s*\(|(?:const|let)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:function\b|\([^)]*\)\s*=>|[A-Za-z_$][\w$]*\s*=>))/gm)]
  .map(m => m[1] ?? m[2]);
/** Top-level functions of a style, without the backdrop and finish every style has. */
const styleHelpers = (style: string) => definedIn(style).filter(n => !n.startsWith('_') && n !== 'background' && n !== 'overlay');
/** The source of a function defined at the top of some code: from its line to the next top-level definition. */
const bodyOf = (code: string, name: string) => {
  const lines = code.split('\n'), i = lines.findIndex(l => new RegExp(`^(?:function\\s+${name}\\s*\\(|(?:const|let)\\s+${name}\\s*=)`).test(l));
  if (i < 0) return '';
  const end = lines.findIndex((l, k) => k > i && /^(?:function\s|const\s|let\s|\/\/|\/\*)/.test(l));
  return lines.slice(i, end < 0 ? undefined : end).join('\n');
};

const total = { timing: 0, kitDraw: 0, style: 0, local: 0, rawDraw: 0, rawState: 0 };
let localChars = 0, allChars = 0, withLocal = 0;
const localPerScene: number[] = [], rawShare: number[] = [];
for (const s of scenes.values()) {
  const helpers = styleHelpers(s.style), local = definedIn(s.code).filter(n => n !== 'draw');
  const n = {
    timing: TIMING.reduce((a, k) => a + calls(s.code, k), 0),
    kitDraw: KIT_DRAW.reduce((a, k) => a + calls(s.code, k), 0),
    style: helpers.reduce((a, k) => a + calls(s.code, k), 0),
    local: local.reduce((a, k) => a + Math.max(0, calls(s.code, k) - 1), 0),
    rawDraw: RAW_DRAW.reduce((a, k) => a + ctxCalls(s.code, k), 0),
    rawState: RAW_STATE.reduce((a, k) => a + ctxCalls(s.code, k), 0),
  };
  for (const k of Object.keys(total) as (keyof typeof total)[]) total[k] += n[k];
  const localSrc = local.map(name => bodyOf(s.code, name)).join('\n').length;
  localChars += localSrc; allChars += s.code.length;
  if (local.length) withLocal++;
  localPerScene.push(localSrc / s.code.length);
  const drawing = n.kitDraw + n.style + n.local + n.rawDraw;
  if (drawing) rawShare.push(n.rawDraw / drawing);
}
const pct = (a: number, b: number) => `${Math.round((100 * a) / Math.max(1, b))}%`;
const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? 0;
const drawingCalls = total.kitDraw + total.style + total.local + total.rawDraw;

// Same-named style helpers across looks: what each one takes, to judge whether the name means the same thing.
const byName = new Map<string, { where: string; signature: string; note: string }[]>();
for (const { style, where } of styles.values()) {
  const lines = style.split('\n');
  for (const name of styleHelpers(style)) {
    const i = lines.findIndex(l => new RegExp(`^(?:function\\s+${name}\\s*\\(|(?:const|let)\\s+${name}\\s*=)`).test(l));
    const note = /^\s*\/\/\s*(.+)$/.exec(lines[i - 1] ?? '')?.[1] ?? '';
    const key = name.toLowerCase();
    byName.set(key, [...(byName.get(key) ?? []), { where, signature: lines[i]?.replace(/\s*\{\s*$/, '').trim().slice(0, 110) ?? name, note: note.slice(0, 110) }]);
  }
}
const shared = [...byName.entries()].filter(([, v]) => v.length >= 3).sort((a, b) => b[1].length - a[1].length);

const report = `# What Claude's 2D scenes are made of

Generated by \`tools/scene2d/vocabulary.ts\` on ${new Date().toISOString().slice(0, 10)}. Corpus: every scene Claude drew in a look-library version or a storyboard 2D look, counted once: **${scenes.size} scenes** (${[...scenes.values()].filter(s => s.source === 'library').length} look applications, ${[...scenes.values()].filter(s => s.source === 'storyboard').length} storyboard scenes) on **${styles.size} styles**.

## Calls by class

| Class | Calls | What it is |
|---|---:|---|
| Timing math | ${total.timing} | \`seg\`, eases, \`lerp\`, \`pop\`, \`fade\`, \`count\`…: when and how things change |
| Kit drawing | ${total.kitDraw} | the kit's shapes and type: \`rr\`, \`box\`, \`arrow\`, \`kin\`, \`camera\`… |
| Style helpers | ${total.style} | the look's own helpers, defined in its style |
| Scene-local helpers | ${total.local} | functions a scene defines for itself, then calls |
| Raw canvas drawing | ${total.rawDraw} | \`c.beginPath\`, \`c.lineTo\`, \`c.fillText\`, \`c.arc\`… |
| Raw canvas state | ${total.rawState} | \`c.save\`, \`c.restore\`, \`c.translate\`, \`c.scale\`… |

Of the **${drawingCalls} drawing calls** (kit, style, scene-local, raw): raw canvas **${pct(total.rawDraw, drawingCalls)}**, style helpers ${pct(total.style, drawingCalls)}, kit ${pct(total.kitDraw, drawingCalls)}, scene-local helpers ${pct(total.local, drawingCalls)}. Raw against style helpers alone: ${pct(total.rawDraw, total.rawDraw + total.style)} raw. The median scene makes ${pct(median(rawShare), 1)} of its drawing calls raw.

## Code volume

- **${withLocal} of ${scenes.size} scenes (${pct(withLocal, scenes.size)})** define helper functions of their own.
- Those definitions are **${pct(localChars, allChars)} of all scene code** (${Math.round(localChars / 1000)}k of ${Math.round(allChars / 1000)}k characters); the median scene puts ${pct(median(localPerScene), 1)} of its code in them.

## Same names across styles

A name shared by several styles is a lead, not proof: below is what each one takes and says it draws. Where signatures and notes differ, the name covers different things.

${shared.slice(0, 10).map(([name, v]) => `### \`${name}\` · in ${v.length} styles\n\n| Style | Signature | Its note |\n|---|---|---|\n${v.slice(0, 6).map(x => `| ${x.where} | \`${x.signature.replace(/\|/g, '\\|')}\` | ${x.note.replace(/\|/g, '\\|')} |`).join('\n')}${v.length > 6 ? `\n| … ${v.length - 6} more | | |` : ''}`).join('\n\n')}

## What this does and does not show

- It shows **how the code is built**: raw drawing dominates, a large share of code is helpers a scene writes for itself, and timing is a small set of patterns (\`seg\` plus an ease).
- It does not show **visual coverage**: a call count says nothing of how much of the frame a call draws, and one helper call can draw a whole server.
- It does not show **that same names are the same objects**: see the signatures above.
- Whether a library carries its weight is for the vertical slice to show: the same scene logic in two looks, deterministic seeking, edits that stay small, and a held-out scene generated with less correction than raw canvas.
`;
await writeFile(path.join(ROOT, 'docs', 'scene2d-vocabulary.md'), report);
console.log(report.split('## Same names')[0]);
