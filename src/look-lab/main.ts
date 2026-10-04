// The look lab: each case's Canvas reference beside the WebGL renderer, at the same time and size, with a wipe, an
// amplified difference and exact statistics. The same page is driven headless by experiments/webgl-looks/lab.ts,
// through window.lab, so what the report measures is what this page shows.
import '@fontsource-variable/archivo';
import '@fontsource-variable/dm-sans';
import '@fontsource-variable/source-serif-4';
import '@fontsource/dm-mono/400.css';
import '@fontsource/dm-mono/500.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/700.css';
import '@fontsource/roboto-condensed/700.css';
import './lab.css';
import { animaticSource, type AnimaticScene } from '../storyboard/animatic.ts';
import { LookRenderer } from '../look-renderer/LookRenderer.ts';
import type { Look, Scene } from '../look-renderer/schema.ts';
import { validateLook, validateScene } from '../look-renderer/validate.ts';
import { compare, diffImage, heatImage, meetsTargets, objectMask, worstInterior, type Frame, type Rect, type Stats } from './compare.ts';

const W = 1600, H = 900;
const FONTS = ['700 40px "Archivo Variable"', '800 40px "Archivo Variable"', '600 28px "Archivo Variable"', '500 20px "JetBrains Mono"', '400 20px "JetBrains Mono"',
  '700 40px "DM Sans Variable"', '400 28px "DM Sans Variable"', '600 40px "Source Serif 4 Variable"', '400 28px "Source Serif 4 Variable"',
  '700 40px "Roboto Condensed"', '400 20px "DM Mono"', '500 20px "DM Mono"'];

interface Case {
  id: string; title: string; gate: number; kind: 'webgl' | 'baseline';
  canvas: { fixture: string; code?: string; plain?: string };
  webgl?: { look: string; scene: string };
  times: number[]; duration: number;
  regions?: Record<string, Rect>;
  note?: string;
}
interface Fixture { id: string; style: string; code: string; duration: number; transition: string; source: { application: string } }

const byName = <T>(files: Record<string, unknown>, suffix: string) =>
  Object.fromEntries(Object.entries(files).map(([path, v]) => [path.split('/').pop()!.replace(suffix, ''), v as T]));
const CASES = byName<Case>(import.meta.glob('/experiments/webgl-looks/cases/*.json', { eager: true, import: 'default' }), '.json');
const FIXTURES = byName<Fixture>(import.meta.glob('/experiments/webgl-looks/fixtures/*.json', { eager: true, import: 'default' }), '.json');
const LOOKS = byName<unknown>(import.meta.glob('/experiments/webgl-looks/scenes/*.look.json', { eager: true, import: 'default' }), '.look.json');
const SCENES = byName<unknown>(import.meta.glob('/experiments/webgl-looks/scenes/*.scene.json', { eager: true, import: 'default' }), '.scene.json');
const REFERENCES = import.meta.glob('/experiments/webgl-looks/references/*/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

// ---- Rendering both sides ---------------------------------------------------------------------------------------

const glCanvas = document.createElement('canvas');
glCanvas.width = W; glCanvas.height = H;
const gl = new LookRenderer(glCanvas);
gl.setSize(W, H);

const compiled = new Map<string, AnimaticScene>();
function canvasScene(c: Case): AnimaticScene {
  const f = FIXTURES[c.canvas.fixture];
  const code = c.canvas.code ?? f.code;
  const transition = c.canvas.plain ? 'cut' : f.transition;
  const key = `${c.canvas.fixture}|${transition}|${code}`;
  if (!compiled.has(key)) compiled.set(key, new Function(animaticSource(f.style, code, transition as 'cut').source)() as AnimaticScene);
  return compiled.get(key)!;
}

/**
 * The Canvas side exactly as the reference capture draws it: 1600 × 900, identity transform, and a fresh canvas
 * every time. Chrome moves a canvas to software raster after repeated readbacks, which rasterises differently.
 */
function renderCanvas(c: Case, t: number): Frame {
  const scene = canvasScene(c);
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d')!;
  if (c.canvas.plain) {
    ctx.fillStyle = c.canvas.plain; ctx.fillRect(0, 0, W, H);
    ctx.save(); scene.draw(ctx, t, c.duration); ctx.restore();
  } else {
    scene.frame(ctx, t, c.duration);
  }
  return { data: ctx.getImageData(0, 0, W, H).data, width: W, height: H };
}

async function frozenReference(c: Case, t: number): Promise<Frame> {
  const app = FIXTURES[c.canvas.fixture].source.application;
  const name = `t${t.toFixed(2).replace('.', '_')}.png`;
  const url = REFERENCES[`/experiments/webgl-looks/references/${app}/${name}`];
  if (!url) throw new Error(`no frozen reference ${app}/${name}`);
  const bitmap = await createImageBitmap(await (await fetch(url)).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c2 = cv.getContext('2d')!;
  c2.drawImage(bitmap, 0, 0);
  return { data: c2.getImageData(0, 0, W, H).data, width: W, height: H };
}

let loaded = '';
interface LoadOptions { follow?: 'view' | 'reference' }
function loadWebgl(c: Case, o: LoadOptions = {}) {
  const key = `${c.id}|${o.follow ?? ''}`;
  if (loaded === key) return;
  const lookRaw = structuredClone(LOOKS[c.webgl!.look]) as { materials: Record<string, Record<string, unknown>> };
  // An inspection switch, not an authoring change: which camera every gradient follows.
  if (o.follow) for (const m of Object.values(lookRaw.materials)) if (m.model === 'gradient') m.follow = o.follow;
  const look = validateLook(lookRaw), scene = validateScene(SCENES[c.webgl!.scene], look.value);
  if (!look.ok || !scene.ok) throw new Error(`${c.id} does not validate:\n${[...look.findings, ...scene.findings].map(f => `${f.kind} ${f.path} ${f.message}`).join('\n')}`);
  gl.load(look.value as Look, scene.value as Scene);
  loaded = key;
}

interface RenderRequest { time: number; inspect?: { yawDeg?: number; elevationDeg?: number }; follow?: 'view' | 'reference' }
async function renderWebgl(c: Case, r: RenderRequest): Promise<Frame> {
  loadWebgl(c, { follow: r.follow });
  await gl.ready();
  gl.render(r.time, { referenceCamera: !r.inspect, inspect: r.inspect });
  return { data: gl.read(), width: W, height: H };
}

// ---- One comparison ------------------------------------------------------------------------------------------------

export interface Result {
  /** exact: no byte differs. within-targets: the doc's provisional targets hold, pending review. */
  case: string; time: number; status: 'exact' | 'within-targets' | 'outside-targets';
  whole: Stats; object?: Stats; regions: Record<string, Stats>;
  images?: { reference: string; candidate: string; diff: string; heat: string };
}

const toPng = (f: Frame) => {
  const cv = document.createElement('canvas'); cv.width = f.width; cv.height = f.height;
  cv.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(f.data), f.width, f.height), 0, 0);
  return cv.toDataURL('image/png');
};

async function candidateAndReference(c: Case, r: RenderRequest): Promise<{ reference: Frame; candidate: Frame }> {
  if (c.kind === 'baseline') return { reference: await frozenReference(c, r.time), candidate: renderCanvas(c, r.time) };
  const reference = renderCanvas(c, r.time);
  return { reference, candidate: await renderWebgl(c, r) };
}

async function run(id: string, r: RenderRequest & { images?: boolean }): Promise<Result> {
  const c = CASES[id];
  if (!c) throw new Error(`no case "${id}"`);
  const { reference, candidate } = await candidateAndReference(c, r);
  const whole = compare(reference, candidate);
  const object = c.canvas.plain ? compare(reference, candidate, undefined, objectMask(reference, c.canvas.plain)) : undefined;
  const regions = Object.fromEntries(Object.entries(c.regions ?? {}).map(([name, rect]) => [name, compare(reference, candidate, rect)]));
  return {
    case: id, time: r.time, status: whole.differing === 0 ? 'exact' : meetsTargets(whole) ? 'within-targets' : 'outside-targets', whole, object, regions,
    images: r.images ? { reference: toPng(reference), candidate: toPng(candidate), diff: toPng(diffImage(reference, candidate)), heat: toPng(heatImage(reference, candidate)) } : undefined,
  };
}

/** WebGL frames of one case at a grid of inspection offsets, labelled, on one sheet; `rect` crops each frame. */
async function orbitSheet(id: string, o: { time: number; offsets: [number, number][]; follow?: 'view' | 'reference'; columns?: number; cell?: number; rect?: Rect }) {
  const c = CASES[id], columns = o.columns ?? 3, [sx, sy, sw, sh] = o.rect ?? [0, 0, W, H], cw = o.cell ?? 480, ch = Math.round(cw * sh / sw);
  const rows = Math.ceil(o.offsets.length / columns);
  const sheet = document.createElement('canvas'); sheet.width = columns * cw; sheet.height = rows * (ch + 28);
  const s = sheet.getContext('2d')!;
  s.fillStyle = '#ffffff'; s.fillRect(0, 0, sheet.width, sheet.height);
  for (const [k, [yaw, el]] of o.offsets.entries()) {
    const x = (k % columns) * cw, y = Math.floor(k / columns) * (ch + 28);
    loadWebgl(c, { follow: o.follow });
    await gl.ready();
    gl.render(o.time, { inspect: { yawDeg: yaw, elevationDeg: el } });
    s.drawImage(glCanvas, sx, sy, sw, sh, x, y, cw, ch);
    s.fillStyle = '#1F2328'; s.font = '500 15px "JetBrains Mono"'; s.textBaseline = 'middle';
    s.fillText(`yaw ${yaw >= 0 ? '+' : ''}${yaw}° · elevation ${30 + el}°`, x + 10, y + ch + 14);
  }
  return sheet.toDataURL('image/png');
}

/** Reference, candidate and heat map of one rectangle side by side, enlarged without smoothing, for close reading. */
async function crop(id: string, o: { time: number; rect: Rect; zoom?: number; inspect?: RenderRequest['inspect'] }) {
  const c = CASES[id], z = o.zoom ?? 4, [x, y, w, h] = o.rect;
  const { reference, candidate } = await candidateAndReference(c, { time: o.time, inspect: o.inspect });
  const panels = [reference, candidate, heatImage(reference, candidate)];
  const sheet = document.createElement('canvas'); sheet.width = (w * z + 8) * 3; sheet.height = h * z;
  const s = sheet.getContext('2d')!;
  s.imageSmoothingEnabled = false;
  s.fillStyle = '#E8603C'; s.fillRect(0, 0, sheet.width, sheet.height);
  panels.forEach((f, k) => {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    cv.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(f.data), W, H), -x, -y);
    s.drawImage(cv, k * (w * z + 8), 0, w * z, h * z);
  });
  return sheet.toDataURL('image/png');
}

/** Raw RGB of one rectangle on both sides, row by row, for numeric analysis. */
async function pixels(id: string, o: { time: number; rect: Rect }) {
  const c = CASES[id], [x, y, w, h] = o.rect;
  const { reference, candidate } = await candidateAndReference(c, { time: o.time });
  const take = (f: Frame) => { const out: number[][] = []; for (let j = y; j < y + h; j++) { const row: number[] = []; for (let i = x; i < x + w; i++) { const k = (j * W + i) * 4; row.push(f.data[k], f.data[k + 1], f.data[k + 2]); } out.push(row); } return out; };
  return { reference: take(reference), candidate: take(candidate) };
}

/** Where the interior target breaks: the interior pixels that differ most. */
async function worst(id: string, o: { time: number; limit?: number }) {
  const { reference, candidate } = await candidateAndReference(CASES[id], { time: o.time });
  return worstInterior(reference, candidate, o.limit);
}

// ---- Page ------------------------------------------------------------------------------------------------------------

const fontsReady = Promise.all(FONTS.map(f => document.fonts.load(f))).then(() => document.fonts.ready);

declare global { interface Window { lab: unknown } }
window.lab = {
  ready: fontsReady.then(() => true),
  cases: () => Object.values(CASES).map(({ id, title, gate, kind, times, note }) => ({ id, title, gate, kind, times, note })),
  environment: () => ({ ...gl.environment(), userAgent: navigator.userAgent }),
  run, orbitSheet, crop, pixels, worst,
};

if (!new URLSearchParams(location.search).has('headless')) void fontsReady.then(mountUi);

function mountUi() {
  const app = document.getElementById('app')!;
  app.innerHTML = `
    <header>
      <h1>Look lab</h1>
      <select id="case"></select>
      <label>time <input id="time" type="range" min="0" max="1" step="0.01" value="0"><output id="time-out"></output></label>
      <span class="modes">${['canvas', 'webgl', 'wipe', 'diff', 'heat'].map(m => `<button data-mode="${m}">${m}</button>`).join('')}</span>
      <label>yaw <input id="yaw" type="range" min="-180" max="180" step="1" value="0"><output id="yaw-out"></output></label>
      <label>elevation <input id="el" type="range" min="-29" max="55" step="1" value="0"><output id="el-out"></output></label>
      <label>gradients follow <select id="follow"><option value="view">view</option><option value="reference">reference</option></select></label>
      <button id="reset">reset view</button>
    </header>
    <p id="note"></p>
    <div id="stage"><canvas id="view" width="${W}" height="${H}"></canvas><input id="wipe" type="range" min="0" max="1" step="0.001" value="0.5"></div>
    <table id="stats"></table>`;
  const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  const select = $<HTMLSelectElement>('case'), time = $<HTMLInputElement>('time'), view = $<HTMLCanvasElement>('view');
  const yaw = $<HTMLInputElement>('yaw'), el = $<HTMLInputElement>('el'), follow = $<HTMLSelectElement>('follow'), wipe = $<HTMLInputElement>('wipe');
  let mode = 'wipe';
  for (const c of Object.values(CASES).sort((a, b) => a.gate - b.gate || a.id.localeCompare(b.id))) select.add(new Option(`Gate ${c.gate} · ${c.title}`, c.id));
  const vctx = view.getContext('2d')!;
  let busy = false, again = false;
  const draw = async () => {
    if (busy) { again = true; return; }
    busy = true;
    try {
      const c = CASES[select.value];
      time.max = String(c.duration);
      $('time-out').textContent = `${Number(time.value).toFixed(2)} s`;
      $('yaw-out').textContent = `${yaw.value}°`; $('el-out').textContent = `${30 + Number(el.value)}°`;
      $('note').textContent = c.note ?? '';
      const t = Number(time.value), inspecting = Number(yaw.value) !== 0 || Number(el.value) !== 0;
      const request: RenderRequest = { time: t, follow: follow.value as 'view' | 'reference', inspect: inspecting ? { yawDeg: Number(yaw.value), elevationDeg: Number(el.value) } : undefined };
      const { reference, candidate } = await candidateAndReference(c, request);
      const put = (f: Frame) => vctx.putImageData(new ImageData(new Uint8ClampedArray(f.data), W, H), 0, 0);
      if (mode === 'canvas') put(reference);
      else if (mode === 'webgl') put(candidate);
      else if (mode === 'diff') put(diffImage(reference, candidate));
      else if (mode === 'heat') put(heatImage(reference, candidate));
      else {
        put(candidate);
        const cut = Math.round(W * Number(wipe.value));
        vctx.putImageData(new ImageData(new Uint8ClampedArray(reference.data), W, H), 0, 0, 0, 0, cut, H);
        vctx.fillStyle = '#E8603C'; vctx.fillRect(cut - 1, 0, 2, H);
      }
      wipe.hidden = mode !== 'wipe';
      const whole = compare(reference, candidate);
      const rows: [string, Stats][] = [['whole frame', whole]];
      if (c.canvas.plain) rows.push(['drawn pixels', compare(reference, candidate, undefined, objectMask(reference, c.canvas.plain))]);
      for (const [name, rect] of Object.entries(c.regions ?? {})) rows.push([name, compare(reference, candidate, rect)]);
      const status = inspecting ? 'inspection view: differences are expected' : whole.differing === 0 ? 'exact' : meetsTargets(whole) ? 'within provisional targets' : 'outside provisional targets';
      $('stats').innerHTML = `<tr><th>${status}</th><th>pixels</th><th>differ</th><th>&gt;2</th><th>&gt;8</th><th>&gt;32</th><th>max</th><th>interior max</th><th>edge p95 / max px</th><th>MAE r/g/b</th><th>SSIM</th></tr>`
        + rows.map(([name, s]) => `<tr><td>${name}</td><td>${s.pixels}</td><td>${s.differing}</td><td>${s.over2}</td><td>${s.over8}</td><td>${s.over32}</td><td>${s.maxDiff}</td><td>${s.interior.maxDiff}</td><td>${s.edges.p95.toFixed(2)} / ${s.edges.max.toFixed(2)}</td><td>${s.mae.map(v => v.toFixed(3)).join(' / ')}</td><td>${s.ssim.toFixed(5)}</td></tr>`).join('');
    } catch (e) {
      $('stats').innerHTML = `<tr><td class="error">${String((e as Error).message ?? e)}</td></tr>`;
    } finally {
      busy = false;
      if (again) { again = false; void draw(); }
    }
  };
  for (const b of app.querySelectorAll<HTMLButtonElement>('[data-mode]')) b.onclick = () => { mode = b.dataset.mode!; app.querySelectorAll('[data-mode]').forEach(x => x.classList.toggle('on', x === b)); void draw(); };
  app.querySelector<HTMLButtonElement>('[data-mode="wipe"]')!.classList.add('on');
  for (const input of [time, yaw, el, wipe]) input.oninput = () => void draw();
  select.onchange = () => { time.value = String(CASES[select.value].times[0] ?? 0); void draw(); };
  follow.onchange = () => void draw();
  $('reset').onclick = () => { yaw.value = '0'; el.value = '0'; void draw(); };
  select.value = 'db-cylinder';
  void draw();
}
