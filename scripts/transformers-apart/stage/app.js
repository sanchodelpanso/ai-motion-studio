// "I Took an AI Apart", the Schematic stage: the video on one canvas, keyed to the voice's words.
// window.__stage.seek(t) draws the frame for video time t from nothing. Scenes live in scenes/chN.js; each exports
// { [sceneId]: draw(s) } with s = { ctx, t, lt, T(word, n), TE(word, n), dur, prev: { T, dur } }, times on the scene's own clock. One camera
// travels over one ground: a scene starts on the picture the one before ends on, or (draw.enter) the camera travels to its place.
// The shared drawings are parts.js. Plans: docs/transformers-apart/plans/. After a change: node scripts/stage-check.mjs transformers-apart
import { bindCanvas, loadImage } from '../../ai-music/schematic/kit.js';
import { bind, travel, TRAVEL, finish } from './parts.js';
import { loadMap } from './bits.js';
import ch1 from './scenes/ch1.js';
import ch2 from './scenes/ch2.js';
import ch3 from './scenes/ch3.js';
import ch4 from './scenes/ch4.js';
import ch5 from './scenes/ch5.js';
import ch6 from './scenes/ch6.js';
import ch7 from './scenes/ch7.js';
import ch8 from './scenes/ch8.js';
import ch9 from './scenes/ch9.js';
import ch10 from './scenes/ch10.js';
import ch11 from './scenes/ch11.js';

const DRAW = { ...ch1, ...ch2, ...ch3, ...ch4, ...ch5, ...ch6, ...ch7, ...ch8, ...ch9, ...ch10, ...ch11 };
const q = new URLSearchParams(location.search);
const cv = document.getElementById('c'), ctx = cv.getContext('2d');
bindCanvas(ctx); bind(ctx);
let TL = null, END = 0;
const bare = w => w.toLowerCase().replace(/[^a-z0-9]/g, '');
const ASSETS = { meta: '/scenes/assets/ai-music/meta-logo.svg', openai: '/scenes/assets/ai-music/openai-mark.svg', google: '/scenes/assets/ai-music/google-logo.svg' };
const ready = (async () => {
  // data next to the page, from the page's own address (Vite rewrites new URL('.', import.meta.url))
  const r = await fetch(new URL('timeline.json', document.baseURI), { cache: 'no-store' });
  if (!r.ok || !(r.headers.get('content-type') || '').includes('json')) throw new Error(`timeline.json: ${r.status} ${r.headers.get('content-type')}`);
  TL = await r.json();
  for (const S of TL.scenes) {
    const find = (w, n = 1) => { let k = 0; for (const it of S.words) if (bare(it[0]) === bare(w) && ++k === n) return it; throw new Error(`timeline: "${w}" #${n} is not said in ${S.id}`); };
    S.T = (w, n) => find(w, n)[1] - S.start; S.TE = (w, n) => find(w, n)[2] - S.start;
    S.after = (w, t) => { const it = S.words.find(q => bare(q[0]) === bare(w) && q[1] - S.start >= t); if (!it) throw new Error(`timeline: "${w}" is not said after ${t.toFixed(1)} s in ${S.id}`); return it[1] - S.start; };   // the first time a word is said from t on
  }
  // the staged part: the scenes drawn so far, from the start, with no gap
  const i = TL.scenes.findIndex(S => !DRAW[S.id]); END = (i < 0 ? TL.scenes.at(-1) : TL.scenes[Math.max(0, i - 1)]).end;
  await loadMap(new URL('europe.json', document.baseURI));
  await Promise.all(Object.entries(ASSETS).map(([k, src]) => loadImage(k, src)));
  await document.fonts.load('700 20px "Archivo"'); await document.fonts.load('500 20px "JB Mono"'); await document.fonts.load('700 20px "JB Mono"');
  await document.fonts.ready;
})();
const args = (S, t) => { const prev = TL.scenes[TL.scenes.indexOf(S) - 1]; return { ctx, t, lt: t - S.start, S, T: S.T, TE: S.TE, after: S.after, dur: S.end - S.start, prev: prev && { T: prev.T, TE: prev.TE, dur: prev.end - prev.start } }; };
/** A scene that stands where the last one stood dissolves into it: enter = 'fade'. */
const FADE = .5; let SNAP = null;
function fade(p, drawA, drawB) {
  const cv = ctx.canvas; drawA(); SNAP ??= document.createElement('canvas'); if (SNAP.width !== cv.width || SNAP.height !== cv.height) { SNAP.width = cv.width; SNAP.height = cv.height; }
  SNAP.getContext('2d').drawImage(cv, 0, 0); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; drawB();
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none'; ctx.globalAlpha = 1 - p * p * (3 - 2 * p); ctx.drawImage(SNAP, 0, 0); ctx.globalAlpha = 1;
}
function seek(t) {
  if (!TL) return;
  t = Math.max(0, Math.min(t, END - 1e-3));
  const S = TL.scenes.find(S => t >= S.start && t < S.end) ?? TL.scenes[0], prev = TL.scenes[TL.scenes.indexOf(S) - 1], fn = DRAW[S.id];
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none';
  if (fn.enter === 'fade') { if (prev && t - S.start < FADE) fade((t - S.start) / FADE, () => DRAW[prev.id](args(prev, t)), () => fn(args(S, t))); else fn(args(S, t)); }
  else if (fn.enter && prev && t - S.start < TRAVEL) travel((t - S.start) / TRAVEL, fn.enter, () => DRAW[prev.id](args(prev, t)), () => fn(args(S, t))); else fn(args(S, t));
  finish(ctx, t);
}
// duration = the staged part's length, so a check that seeks across "the video" stays inside what is drawn
window.__stage = { get duration() { return END; }, ready, seek: t => seek(Math.max(0, t)), events: () => [], scenes: () => TL.scenes.filter(S => DRAW[S.id]).map(S => ({ id: S.id, enter: DRAW[S.id].enter, start: S.start, end: S.end, words: S.words })) };
ready.then(() => {
  seek(Number(q.get('t') ?? 0));
  if (q.has('play')) { const t0 = performance.now() - Number(q.get('t') ?? 0) * 1000; const loop = () => { seek((performance.now() - t0) / 1000 % END); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
}).catch(e => { document.body.innerHTML = `<pre style="padding:40px;font:20px monospace;color:#B9482B;background:#fff">${String(e.stack || e).replace(/</g, '&lt;')}</pre>`; console.error(e); });
