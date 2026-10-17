// The Engine chapter's five scenes as scene graphs, staged on the token engine by hand (docs/machine-plan.md, M-12
// phase 0, and M-14's camera): one camera travelling over one machine and turning about it, each scene opening where
// the one before ended. Times are the board's beats. The scenes are the same in every look but for the callout, which
// each look draws its own way. Writes renders/machine-spike/scenes/<look>/<scene>.json, which board.ts puts on the
// spike board.
// node scripts/machine-spike/engine-scenes.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const AMBER = '#D9A441';
/** The scene graph looks the chapter is drawn in, and how each draws a callout: a heading tied to a point. */
const LOOKS = {
  'two-ink-riso-v1': ({ head, at, to, size, t0 }) => ({ use: 'callout', props: { ax: to[0], ay: to[1], tx: at[0], ty: at[1], head, size, p: `eout(seg(t, ${t0}, ${t0 + 0.8}))` } }),
  'white-blue-isomentrics-v1': ({ head, at, to, size, t0 }) => ({ use: 'callout', props: { title: head, x: at[0], y: at[1], to, lines: 0, w: 220, size, p: `eout(seg(t, ${t0}, ${t0 + 0.8}))` } }),
  'futuristic-v2-v2': ({ head, at, to, size, t0 }) => ({ use: 'callout', props: { ax: to[0], ay: to[1], tx: at[0], ty: at[1], text: head, size: size - 6, t0, end: 'dot' } }),
  'penil-drawing-v1': ({ head, at, to, size, t0 }) => ({ use: 'callout', props: { ax: to[0], ay: to[1], tx: at[0], ty: at[1], head, size, p: `eout(seg(t, ${t0}, ${t0 + 0.8}))` } }),
};
let LOOK = 'two-ink-riso-v1', DIR = '';
/** Where the machine stands (a ground pixel of the isometric frame) and its scale. */
const G = [830, 500], K = 0.78;
const ISO = { yaw: 45, pitch: 35.264 };

// ── Where a point of the machine lands on the frame from a camera (the evaluator's orbit, src/sg/evaluate.ts) ───
const isoG = (px, py) => [(px / 0.866 + 2 * py) / 2, (2 * py - px / 0.866) / 2];
const isoS = ([x, y, z]) => [(x - y) * 0.866, (x + y) * 0.5 - z];
/** A machine point (its units) of the machine standing at ground pixel g, scaled k, in the world. */
const world = (p, g = G, k = K) => { const o = isoG(g[0], g[1]); return [o[0] + k * p[0], o[1] + k * p[1], k * p[2]]; };
/** The ground pixel and height above which a machine point is: how a camera names the point it turns about. */
const above = (p, g = G, k = K) => { const w = world(p, g, k), s = isoS([w[0], w[1], 0]); return [Math.round(s[0]), Math.round(s[1]), Math.round(w[2])]; };
/** Where a world point lands on the frame, from a camera turned by yaw and pitch about target ([px, py, h]). */
function frameOf(w, { yaw, pitch }, target) {
  const T = [...isoG(target[0], target[1]), target[2]], o = isoS(T), y = yaw * Math.PI / 180, p = pitch * Math.PI / 180, k = Math.sqrt(1.5);
  const x = w[0] - T[0], yy = w[1] - T[1], z = w[2] - T[2], d = x * Math.sin(y) + yy * Math.cos(y);
  return [Math.round(o[0] + k * (x * Math.cos(y) - yy * Math.sin(y))), Math.round(o[1] + k * (d * Math.sin(p) - z * Math.cos(p)))];
}
// The camera's pivots: the machine's middle, the cutter, the scoring columns, the wall of dials.
const MID = above([0, 0, 150]), CUTTER = above([-300, 0, 100]), COLUMNS = above([205, -45, 150]), DIALS = above([205, -101, 170]);
/** Where a point of the machine is on the frame in the isometric view: the frame point a camera looks at to frame it. */
const lookAt = p => isoS(world(p));

/**
 * A camera through keys of {t, at, zoom, yaw, pitch, fov, target, e}: a key leaves out what it does not change.
 * Each move is eased in and out.
 */
function camera(note, path) {
  const props = { at: 'camera.at', zoom: 'camera.zoom', yaw: 'camera.yaw', pitch: 'camera.pitch', fov: 'camera.fov', target: 'camera.target' };
  const first = { yaw: ISO.yaw, pitch: ISO.pitch, fov: 0, ...path[0] }, keys = {};
  for (const [k, name] of Object.entries(props)) {
    let last = first[k];
    const ks = path.map(p => { if (p[k] !== undefined) last = p[k]; return [p.t, last, p.e ?? 'eio']; });
    if (last !== undefined && ks.some(x => x[1] !== undefined)) keys[name] = ks;
  }
  return { id: 'camera', note, camera: { projection: 'orbit', at: first.at, zoom: first.zoom, yaw: first.yaw, pitch: first.pitch, fov: first.fov, target: first.target }, anim: [{ keys }] };
}
const machine = (id, note, o = {}) => ({ id, note, use: 'machine:token-engine', ground: o.ground ?? G, scale: o.scale ?? K, props: o.props ?? {}, ...(o.drive && { drive: o.drive }), ...(o.start && { start: o.start }), ...(o.anim && { anim: o.anim }), ...(o.children && { children: o.children }) });
/** Words on a plate fixed to the frame (a type cue), from t0 to t1. */
const caption = (id, text, t0, t1, y = 772) => ({ id, note: `type cue: ${text}`, space: 'screen', at: [800, y], layer: 10, use: 'pill', props: { text, size: 30, fill: 'ink', txt: 'ind' }, anim: [{ pop: t0, dur: 0.35 }, ...(t1 ? [{ fade: { out: [t1, 0.3] } }] : [])] });
/** A tag hung on a point of a machine (its units): it follows the machine wherever the camera turns. */
const hung = (id, text, at, t0, o = {}) => ({ id, note: `tag: ${text}`, at, children: [{ space: 'plane', at: [0, 0], use: 'pill', props: { text, size: o.size ?? 34, fill: o.fill ?? 'accent', txt: 'ind' }, anim: [{ pop: t0, dur: 0.35 }, ...(o.out ? [{ fade: { out: [o.out, 0.4] } }] : [])] }] });
const scene = (id, title, duration, children) => ({ sg: 1, id, title, look: LOOK, duration, transition: 'cut', root: { id: 'scene', children } });
const write = doc => { writeFileSync(`${DIR}/${doc.id}.json`, JSON.stringify(doc, null, 1) + '\n'); console.log(LOOK, doc.id, JSON.stringify(doc).length); };
const callout = (id, note, o) => ({ id, note, space: 'plane', at: [0, 0], layer: 8, ...LOOKS[LOOK](o) });

for (LOOK of Object.keys(LOOKS)) {
DIR = `${ROOT}renders/machine-spike/scenes/${LOOK}`;
mkdirSync(DIR, { recursive: true });

// ── SC 01 · The car and the engine (21.974 s) ─────────────────────────────────────────────────────────────────
// 0 the ChatGPT app, "the AI?", seen front-on, flat as an app's tile · 2.967 open it up: the camera turns to the
// isometric view as the lid lifts on GPT · 7.372 the app a car, the model its engine · 10.18 a Copilot car on the
// same engine · 16.019 Claude and Gemini open on engines of their own name · 21.624 the cars fall away, leaving the model.
const FRONT = { yaw: 0, pitch: 0 }, appName = frameOf(world([5, 250.6, 208]), FRONT, MID);
write(scene('app-not-model', 'The car and the engine', 21.974, [
  camera('front-on on the app, flat; turns to isometric as it opens; out to take in the Copilot car; across to Claude and Gemini; back to the GPT engine alone', [
    { t: 0, at: lookAt([0, 0, 150]), zoom: 0.92, ...FRONT, target: MID }, { t: 2.9, ...FRONT }, { t: 4.4, at: [830, 410], zoom: 1.02, ...ISO },
    { t: 7.2, at: [830, 410], zoom: 1.02 }, { t: 8.4, at: [800, 430], zoom: 0.8 }, { t: 10.2, at: [800, 430], zoom: 0.8 }, { t: 11.6, at: [1150, 500], zoom: 0.62 },
    { t: 15.8, at: [1150, 500], zoom: 0.62 }, { t: 17.0, at: [2125, 450], zoom: 0.95 }, { t: 20.2, at: [2125, 450], zoom: 0.95 }, { t: 21.5, at: [815, 430], zoom: 0.9 },
  ]),
  { id: 'belt', note: 'Copilot draws on the same GPT engine: a drive belt from the engine to the Copilot car', if: 't > 10.6 && t < 20.8', layer: 3, shape: { kind: 'line', points: ['engine.top', 'copilot.top'], progress: 'eio(seg(t, 10.7, 11.6))' }, style: { stroke: 'accent', width: 9, dash: [18, 10], cap: 'round' }, anim: [{ fade: { out: [20.2, 0.5] } }] },
  machine('engine', 'the ChatGPT app around the GPT engine: closed, opened, a see-through car, then lifted away', {
    props: { app: 'ChatGPT', name: 'GPT', lit: "=t >= 2.967 && t < 7.372 ? 'sign' : ''" },
    anim: [{ keys: {
      'props.open': [[0, 0], [2.967, 0], [4.3, 1, 'eio'], [7.372, 1], [8.3, 0, 'eio'], [20.3, 0], [21.4, 1, 'ein']],
      'props.ghost': [[0, 0], [7.3, 0], [7.35, 1]],
      'props.car': [[0, 0], [7.9, 0], [8.6, 1, 'eout'], [20.3, 1], [21.0, 0]],
    } }],
  }),
  { ...callout('the-ai', '"the AI?" on the closed app', { head: 'THE AI?', at: [appName[0] - 330, appName[1] - 200], to: appName, size: 46, t0: 0.3 }), anim: [{ fade: { out: [2.6, 0.4] } }] },
  machine('copilot', 'a Copilot car, no engine of its own', { ground: [1480, 660], scale: 0.5, props: { engine: 0, app: 'Copilot', open: 0, car: 1 }, anim: [{ show: 10.18 }, { keys: { 'nudge.x': [[10.18, 900], [11.3, 0, 'eout'], [20.2, 0], [21.0, 700, 'ein']] } }, { fade: { out: [20.4, 0.6] } }] }),
  machine('claude', 'Claude: the app and the model share a name', { ground: [1850, 560], scale: 0.5, props: { name: 'Claude', app: 'Claude', open: 0 }, anim: [{ show: 15.9 }, { keys: { 'props.open': [[16.9, 0], [17.9, 1, 'eio']] } }, { fade: { in: [15.9, 0.4], out: [20.2, 0.6] } }],
    children: [hung('claude-model', 'model: Claude', [-170, -106, 330], 18.2, { out: 20.0, size: 64 })] }),
  machine('gemini', 'Gemini: the app and the model share a name', { ground: [2400, 560], scale: 0.5, props: { name: 'Gemini', app: 'Gemini', open: 0 }, anim: [{ show: 16.1 }, { keys: { 'props.open': [[17.4, 0], [18.4, 1, 'eio']] } }, { fade: { in: [16.1, 0.4], out: [20.2, 0.6] } }],
    children: [hung('gemini-model', 'model: Gemini', [-170, -106, 330], 18.6, { out: 20.0, size: 64 })] }),
  caption('app-model', 'ChatGPT (app) → GPT (model)', 2.967, 15.8),
  caption('same-names', 'Claude: app & model · Gemini: app & model', 16.019),
]));

// ── SC 02 · Text becomes tokens (12.509 s) ────────────────────────────────────────────────────────────────────
// 0 the sentence reaches the model · 2.466 cut into five whole-word tokens: the camera has turned front-on to the
// cutter, so the strip reads flat, as a line of text · 6.853 "tokenization" into two · 7.033 a paragraph cut beside
// the average rule, the camera back to isometric to follow it along the tray.
const cutterAt = lookAt([-300, 0, 110]);
write(scene('tokens', 'Text becomes tokens', 12.509, [
  camera('turns front-on to the cutter and pushes in; turns back to isometric to follow the paragraph along the tray', [
    { t: 0, at: [815, 430], zoom: 0.9, ...ISO, target: MID }, { t: 0.9, target: MID }, { t: 1.0, target: CUTTER, at: [815, 430], zoom: 0.9, ...ISO },
    { t: 2.4, at: [cutterAt[0] + 40, cutterAt[1] + 30], zoom: 1.6, yaw: 0, pitch: 8 }, { t: 7.4, at: [cutterAt[0] + 40, cutterAt[1] + 30], zoom: 1.6, yaw: 0, pitch: 8 },
    { t: 8.6, at: [740, 370], zoom: 1.25, ...ISO },
  ]),
  machine('engine', 'the GPT engine, opened', {
    props: { readout: 0 },
    anim: [{ keys: { 'props.readout': [[0, 0], [2.3, 0], [2.7, 1]] } }],
    drive: [[0, 'feed', { text: 'sentence', wait: 2.466, gap: 0.45 }], [5.0, 'clear'], [5.1, 'feed', { text: 'tokenization', wait: 1.75, gap: 0.28 }], [7.55, 'clear'], [7.6, 'feed', { text: 'paragraph', wait: 0.25, gap: 0.14, conveyor: 1 }]],
  }),
  caption('rule', '1 token ≈ 4 characters ≈ ¾ word (English average) · Source: OpenAI', 7.033),
]));

// ── SC 03 · Predict the next token (12.719 s) ─────────────────────────────────────────────────────────────────
// 0 an empty slot after the five tokens · 1.726 candidates scored, Paris highest · 7.529 Paris fills the slot,
// then the next slot opens and fills.
write(scene('next-token', 'Predict the next token', 12.719, [
  camera('pans along the tray to the slot and the scoring columns, and holds', [
    { t: 0, at: [740, 370], zoom: 1.25, ...ISO, target: CUTTER }, { t: 0.1, target: COLUMNS }, { t: 0.2, at: [740, 370], zoom: 1.25 }, { t: 1.6, at: [925, 455], zoom: 1.8 },
  ]),
  machine('engine', 'the GPT engine: the sentence in the tray, scored, Paris picked, then the full stop', {
    props: { readout: 1 },
    anim: [{ keys: { 'props.readout': [[0, 1], [0.5, 0]] } }],
    drive: [[0, 'lay', { text: 'sentence' }], [0, 'slot'], [1.726, 'score'], [7.529, 'pick'], [8.9, 'score', { list: 'then' }], [10.5, 'pick']],
  }),
]));

// ── SC 04 · Training sets the weights (13.648 s) ──────────────────────────────────────────────────────────────
// 0 documents flow in while the chips work · 1.749 the weights shift, Paris climbs to the top: the camera turns
// front-on to the wall of dials, the columns rising in front of it, the chips below · 11.136 the trained weights lift
// out as one object, the camera back to isometric and up with them.
const dialsAt = lookAt([205, -101, 150]);
write(scene('weights', 'Training sets the weights', 13.648, [
  camera('pulls back to the whole machine; turns front-on to the wall of dials while it trains; back to isometric and up with the weights as they lift out', [
    { t: 0, at: [925, 455], zoom: 1.8, ...ISO, target: COLUMNS }, { t: 0.05, target: DIALS }, { t: 1.4, at: [800, 380], zoom: 0.95, ...ISO },
    { t: 1.75, at: [800, 380], zoom: 0.95, ...ISO }, { t: 3.4, at: [dialsAt[0] - 60, dialsAt[1] + 60], zoom: 1.05, yaw: 0, pitch: 12 },
    { t: 10.9, at: [dialsAt[0] - 60, dialsAt[1] + 60], zoom: 1.05, yaw: 0, pitch: 12 }, { t: 12.6, at: [880, 250], zoom: 0.95, ...ISO },
  ]),
  machine('engine', 'the GPT engine before training: flat scores, then documents, chips and turning dials until Paris leads', {
    start: 'untrained',
    props: { lit: "=t < 1.749 ? 'chips' : 'cartridge'" },
    anim: [{ keys: { 'props.lift': [[0, 0], [11.136, 0], [12.5, 1, 'eio']] } }],
    drive: [[0, 'lay', { text: 'sentence' }], [0, 'score'], [0.5, 'train', { to: 1, dur: 9.4 }]],
  }),
  caption('weights', 'Weights: billions of internal numbers', 1.749),
]));

// ── SC 05 · From raw model to chatbot (14.488 s) ──────────────────────────────────────────────────────────────
// 0 the leaky-tap question in, more questions out · 3.394 Q&A pairs in, the same prompt answered ·
// 7.982 three apps with different tools outside, the same core inside each, on the amber line: the camera pulls
// wide and turns slowly about them, a lens's perspective coming in.
const TOOL = [5, 50, 470];
write(scene('raw-to-chat', 'From raw model to chatbot', 14.488, [
  camera('the weights back in, on the tray and the answers; wide on three apps, turning slowly about them in perspective', [
    { t: 0, at: [880, 250], zoom: 0.95, ...ISO, target: DIALS }, { t: 0.05, target: MID }, { t: 1.2, at: [930, 440], zoom: 1.05 },
    { t: 7.8, at: [930, 440], zoom: 1.05, ...ISO, target: MID }, { t: 7.85, target: above([0, 0, 150], [1930, 500]) },
    { t: 9.4, at: [1930, 470], zoom: 0.47, ...ISO, fov: 0 }, { t: 14.4, at: [1720, 470], zoom: 0.5, yaw: 24, pitch: 24, fov: 32, e: 'smooth' },
  ]),
  { id: 'amber-line', note: 'the 2017 Transformer line every core rests on', layer: -1, shape: { kind: 'line', points: [{ ground: [-200, 500] }, { ground: [4000, 500] }], progress: 'eio(seg(t, 8.2, 9.6))' }, style: { stroke: AMBER, width: 18, cap: 'round' } },
  machine('engine', 'the GPT engine: raw, then tuned for chat; then the ChatGPT app around it, see-through', {
    props: { app: 'ChatGPT', ghost: 1 },
    anim: [{ keys: { 'props.lift': [[0, 1], [0.3, 1], [1.1, 0, 'eio']], 'props.open': [[0, 1], [8.0, 1], [8.9, 0, 'eio']] } }],
    drive: [[0, 'clear'], [0.05, 'lay', { text: 'leaky' }], [0.9, 'ask'], [3.394, 'chat', { to: 1, dur: 2.2 }], [5.9, 'ask']],
    children: [hung('search', '+ web search', TOOL, 8.9, { size: 52, fill: 'ink' })],
  }),
  machine('claude', 'the Claude app: the same design inside', { ground: [1930, 500], props: { app: 'Claude', name: 'Claude', ghost: 1, open: 0 }, anim: [{ show: 8.0 }, { fade: { in: [8.0, 0.6] } }],
    children: [hung('files', '+ files', TOOL, 8.9, { size: 52, fill: 'ink' })] }),
  machine('gemini', 'the Gemini app: the same design inside', { ground: [3030, 500], props: { app: 'Gemini', name: 'Gemini', ghost: 1, open: 0 }, anim: [{ show: 8.2 }, { fade: { in: [8.2, 0.6] } }],
    children: [hung('voice', '+ voice', TOOL, 8.9, { size: 52, fill: 'ink' })] }),
  caption('raw-chat', 'Raw model → chat model', 3.394),
]));
}
