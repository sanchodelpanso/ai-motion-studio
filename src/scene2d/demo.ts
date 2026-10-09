// The scene 2D vertical slice: one scene as data, drawn in two looks from the same logic, seekable to any time;
// with the measure contract shown as boxes, a determinism check, and edits applied as small patches.
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/dm-sans';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/dm-mono/400.css';
import '@fontsource/dm-mono/500.css';
import { loadFonts } from '../render/text.ts';
import { compileLook, frameAt, loadLookFonts, placeAt, prepare, type Prepared } from './runtime.ts';
import type { CastMember, Look2D, ObjectDef, Scene2D } from './types.ts';
import { animaticSource, transitionOf } from '../storyboard/animatic.ts';
import { compileV1 } from './compile-v1.ts';
import { validateSceneV1 } from './validate-v1.ts';
import { bubbleSortPassOne } from './fixtures/bubble-sort-pass-one.ts';
import { archetypeZoo } from './fixtures/archetype-zoo.ts';
import { layoutPages } from './fixtures/layouts.ts';
import type { ObjectDefV1, SceneDocV1 } from './schema-v1.ts';
import { showcaseDoc, type LibraryLook } from '../looks/library.ts';

const defs = Object.values(import.meta.glob('/library/objects/*.json', { eager: true, import: 'default' })) as ObjectDef[];
const lookFiles = import.meta.glob('/library/scene2d/looks/*/look.json', { eager: true, import: 'default' }) as Record<string, Omit<Look2D, 'skins'>>;
const skinFiles = import.meta.glob('/library/scene2d/looks/*/*.js', { eager: true, query: '?raw', import: 'default' }) as Record<string, string>;
type Example = { cast: CastMember[]; scene: Scene2D; reference?: { look: string; version: string; app: string }; defs?: ObjectDef[]; notes?: string[] };
const examples = Object.values(import.meta.glob('/library/scene2d/scenes/*.json', { eager: true, import: 'default' })) as Example[];
// Schema v1 documents, compiled to the runtime's scenes: the checked fixture, with its library.
const v1Library = Object.values(import.meta.glob('/library/objects-v1/*.json', { eager: true, import: 'default' })) as ObjectDefV1[];
for (const doc of [bubbleSortPassOne as SceneDocV1, ...archetypeZoo as SceneDocV1[], ...layoutPages as SceneDocV1[]]) {
  const problems = validateSceneV1(doc, v1Library), { scene, defs: v1Defs, notes } = compileV1(doc, v1Library);
  const [look, version, app] = doc.plan.ref.split('/');
  examples.push({ cast: [], scene: { ...scene, title: `${doc.title} (schema v1)` }, defs: v1Defs, notes: [...problems.map(x => `invalid: ${x}`), ...notes], ...(doc.plan.source === 'library' && { reference: { look, version, app } }) });
}
const example = examples.find(e => e.scene.id === (new URLSearchParams(location.search).get('scene') ?? 'failover')) ?? examples[0];

const looks: Look2D[] = Object.entries(lookFiles).map(([file, look]) => {
  const dir = file.replace(/look\.json$/, '');
  const skins = Object.fromEntries(Object.entries(skinFiles).filter(([f]) => f.startsWith(dir)).map(([f, src]) => [f.slice(dir.length, -3), src]));
  return { ...look, skins };
});
// Token skins: the kit and one skin per archetype, shared by every look.
const tokenFiles = import.meta.glob('/library/scene2d/token-skins/*.js', { eager: true, query: '?raw', import: 'default' }) as Record<string, string>;
const shared = {
  kit: Object.entries(tokenFiles).find(([f]) => f.endsWith('/_kit.js'))?.[1] ?? '',
  skins: Object.fromEntries(Object.entries(tokenFiles).filter(([f]) => !f.endsWith('/_kit.js')).map(([f, src]) => [f.split('/').pop()!.slice(0, -3), src])),
};
// ?tokens=only reviews the token skins: each look's own skins for archetypes are left out.
const tokenOnly = new URLSearchParams(location.search).get('tokens') === 'only';
const compiled = looks.map(l => compileLook(l, shared, { tokenOnly }));

let scene: Scene2D = structuredClone(example.scene);

// The scene as Claude drew it in its own look, when this one was written from its plan: compiled as the animatic is.
const libraryLooks = import.meta.glob('/library/looks/*.json', { import: 'default' });
let reference: { frame(c: CanvasRenderingContext2D, s: number, d: number): void; d: number; name: string } | null = null;
if (example.reference) {
  const ref = example.reference, look = await libraryLooks[`/library/looks/${ref.look}.json`]?.() as LibraryLook | undefined;
  const v = look?.versions.find(x => x.id === ref.version), code = v?.sketch?.scenes[ref.app];
  if (look && v?.sketch && code) {
    const doc = showcaseDoc(look, v), index = doc.scenes.findIndex(x => x.id === ref.app), sc = doc.scenes[index];
    const made = new Function(animaticSource(v.sketch.style, code, transitionOf(sc)).source)() as { frame(c: CanvasRenderingContext2D, s: number, d: number): void };
    reference = { frame: made.frame, d: sc.end - sc.start, name: `${look.name} ${v.id} · Claude's code` };
  }
}
let prepared: Prepared[] = [];
const rebuild = () => { prepared = compiled.map(({ compiled: c }) => prepare(scene, c, [...defs, ...(example.defs ?? [])], example.cast)); };
rebuild();

await loadFonts();
await Promise.all(looks.map(loadLookFonts));
const app = document.getElementById('app')!;
app.innerHTML = `
  <h1>Scene 2D slice: <select id="pick" aria-label="Scene">${examples.map(e => `<option value="${e.scene.id}"${e === example ? ' selected' : ''}>${e.scene.title}</option>`).join('')}</select></h1>
  <p class="hint">One scene as data (nodes, a cast, a timeline), drawn by two looks' skins. Same logic, different hands; any time is computed directly, never played up to.</p>
  <div class="bar">
    <button id="play">Play</button>
    <input id="t" type="range" min="0" max="${scene.duration}" step="0.01" value="0" aria-label="Time" />
    <span id="time" class="hint">0.00 s</span>
    <label class="hint"><input id="boxes" type="checkbox" /> layout boxes</label>
  </div>
  <div class="looks">${reference ? `<figure><figcaption>Reference: ${reference.name}</figcaption><canvas id="ref" width="1600" height="900"></canvas></figure>` : ''}${looks.map((l, i) => `<figure><figcaption>${l.name} · appears by ${l.motion.appear}</figcaption><canvas id="c${i}" width="1600" height="900"></canvas></figure>`).join('')}</div>
  <div class="panel">
    <div class="box"><h2>Determinism</h2><p class="hint">Renders 25 random times directly and again after playing through other times, and compares pixels.</p><button id="check">Run the check</button> <span id="checked"></span></div>
    <div class="box"><h2>Edits as patches</h2><p class="hint">Each changes a field or two of the scene; the look and the rest of the scene are untouched.</p><div class="bar" id="edits"></div><pre id="patch"></pre></div>
    <div class="box"><h2>Warnings</h2><pre id="warnings"></pre></div>
    <div class="box"><h2>Hierarchy at this time</h2><pre id="tree"></pre></div>
  </div>`;

const slider = document.getElementById('t') as HTMLInputElement, timeLabel = document.getElementById('time')!, boxes = document.getElementById('boxes') as HTMLInputElement;
const canvases = looks.map((_, i) => (document.getElementById(`c${i}`) as HTMLCanvasElement).getContext('2d')!);

const refCanvas = (document.getElementById('ref') as HTMLCanvasElement | null)?.getContext('2d') ?? null;
function draw(t: number) {
  const warnings = new Set<string>([...compiled.flatMap(x => x.errors), ...(example.notes ?? [])]);
  if (reference && refCanvas) { refCanvas.setTransform(1, 0, 0, 1, 0, 0); try { reference.frame(refCanvas, Math.min(t, reference.d), reference.d); } catch (e) { warnings.add(`reference: ${(e as Error).message}`); } }
  prepared.forEach((p, i) => {
    const c = canvases[i];
    c.setTransform(1, 0, 0, 1, 0, 0);
    for (const w of frameAt(p, c, t)) warnings.add(`${looks[i].id}: ${w}`);
    if (boxes.checked) {
      const { placed } = placeAt(p, t, c);
      c.save(); c.lineWidth = 2; c.setLineDash([6, 4]);
      for (const x of placed) { const b = x.screen?.layout; if (b && x.opacity > 0.01 && x.kind !== 'group') { c.strokeStyle = '#ff3b6b'; c.strokeRect(...b); c.fillStyle = '#ff3b6b'; c.font = '12px monospace'; c.fillText(x.id, b[0], b[1] - 4); } }
      c.restore();
    }
  });
  timeLabel.textContent = `${t.toFixed(2)} s`;
  document.getElementById('warnings')!.textContent = warnings.size ? [...warnings].join('\n') : 'None.';
  const { placed } = placeAt(prepared[0], t, canvases[0]);
  document.getElementById('tree')!.textContent = placed.filter(x => x.kind !== 'link').map(x => `${'  '.repeat(x.depth)}${x.id} (${x.kind}) opacity ${x.opacity.toFixed(2)}${x.input ? ` · state ${x.input.state.mix < 1 ? `${x.input.state.from}→${x.input.state.to}` : x.input.state.to}` : ''}${x.tier ? ` · ${x.tier} skin` : ''}${x.screen?.layout ? ` · [${x.screen.layout.map(v => Math.round(v)).join(', ')}]` : ''}`).join('\n');
}

let playing = false, last = 0;
const tick = (now: number) => {
  if (!playing) return;
  const t = Number(slider.value) + (now - last) / 1000;
  last = now;
  slider.value = String(t >= scene.duration ? 0 : t);
  draw(Number(slider.value));
  requestAnimationFrame(tick);
};
document.getElementById('play')!.onclick = e => {
  playing = !playing;
  (e.target as HTMLButtonElement).textContent = playing ? 'Pause' : 'Play';
  if (playing) { last = performance.now(); requestAnimationFrame(tick); }
};
slider.oninput = () => draw(Number(slider.value));
boxes.onchange = () => draw(Number(slider.value));

// Seeking: the same time gives the same pixels however it is reached.
document.getElementById('check')!.onclick = () => {
  const off = document.createElement('canvas'); off.width = 400; off.height = 225;
  // Read back often from the start: Chrome otherwise moves a canvas from GPU to CPU drawing after a few readbacks,
  // and the two anti-alias differently, which would look like the scene changing.
  const c = off.getContext('2d', { willReadFrequently: true })!;
  const shot = (p: Prepared, t: number) => { c.setTransform(0.25, 0, 0, 0.25, 0, 0); frameAt(p, c, t); return c.getImageData(0, 0, 400, 225).data; };
  const times = Array.from({ length: 25 }, (_, k) => Math.round(((k * 7919) % 1200) / 100 * 100) / 100);
  let same = 0;
  const differ: string[] = [];
  for (const [li, p] of prepared.entries()) {
    const direct = times.map(t => shot(p, t));
    for (let t = 0; t < scene.duration; t += 0.5) shot(p, t);
    [...times].reverse().forEach((t, k) => {
      const again = shot(p, t), first = direct[times.length - 1 - k];
      let diff = 0;
      for (let j = 0; j < again.length; j++) if (again[j] !== first[j]) diff++;
      if (!diff) same++; else differ.push(`${looks[li].id} at ${t.toFixed(2)} s: ${diff} values differ`);
    });
  }
  const total = times.length * prepared.length;
  document.getElementById('checked')!.innerHTML = `<span class="${same === total ? 'ok' : 'bad'}">${same}/${total} identical</span>${differ.length ? `<pre>${differ.join('\n')}</pre>` : ''}`;
};

// Realistic edits, each a small patch on the scene's data.
const edits: { label: string; patch: object; apply(s: Scene2D): void }[] = [
  { label: 'Server B fails at 5.5 s, not 6.6', patch: { timeline: { '[6.6, "set", "server-b"]': { at: 5.5 } } },
    apply: s => { for (const cmd of s.timeline) if (cmd[2] === 'server-b' && cmd[1] === 'set' && (cmd[3] as { to?: string })?.to === 'failed') cmd[0] = 5.5; } },
  { label: 'Balancer gets 2 units', patch: { nodes: { lb: { params: { units: 2 } } } },
    apply: s => { const lb = s.nodes.find(n => n.id === 'lb'); if (lb && lb.kind === 'object') lb.params = { ...lb.params, units: 2 }; } },
  { label: 'Move the database up 80', patch: { nodes: { db: { at: [1370, 420] } } },
    apply: s => { const db = s.nodes.find(n => n.id === 'db'); if (db && db.kind !== 'link') db.at = [1370, 420]; } },
  { label: 'Retitle', patch: { nodes: { title: { text: 'When a server fails, the balancer reroutes' } } },
    apply: s => { const t = s.nodes.find(n => n.id === 'title'); if (t && t.kind === 'text') t.text = 'When a server fails, the balancer reroutes'; } },
  { label: 'Reset', patch: {}, apply: () => undefined },
];
const editBar = document.getElementById('edits')!;
for (const e of edits) {
  const b = document.createElement('button');
  b.textContent = e.label;
  b.onclick = () => {
    if (e.label === 'Reset') scene = structuredClone(example.scene); else e.apply(scene);
    document.getElementById('patch')!.textContent = e.label === 'Reset' ? '' : JSON.stringify(e.patch, null, 2);
    rebuild();
    draw(Number(slider.value));
  };
  editBar.append(b);
}

(document.getElementById('pick') as HTMLSelectElement).onchange = e => { location.search = `?scene=${(e.target as HTMLSelectElement).value}`; };
const start = example.scene.id === 'failover' ? 7.4 : example.scene.id === 'bubble-sort-pass-one' ? 1.7 : example.scene.id.startsWith('archetype-zoo') || example.scene.id.startsWith('layouts-') ? example.scene.duration - 0.5 : example.reference ? 5.6 : 4.6;
slider.value = String(start);
draw(start);
