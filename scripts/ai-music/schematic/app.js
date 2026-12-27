// "AI Music Explained in 7 Minutes", the schematic stage: the whole video on one canvas, keyed to the voice's words.
// window.__stage.seek(t) draws the frame for video time t from nothing. Scenes live in scenes/chN.js; each exports
// { [sceneId]: draw(s) } where s = { t, lt, S, T(word, n), TE(word, n), start, end, dur }. A scene draws from its start to
// its end (plus the dissolve into the next); between scenes the next one dissolves in over DISSOLVE seconds.
// Plan and look rules: docs/ai-music-explained/plans/schematic-stage.md.
import { W, H, C, E, bindCanvas, ground, setDark, setSong, setSpectrum, loadImage, g } from './kit.js';
import ch1 from './scenes/ch1.js';
import ch2 from './scenes/ch2.js';
import ch3 from './scenes/ch3.js';
import ch4 from './scenes/ch4.js';
import ch5 from './scenes/ch5.js';
import ch6 from './scenes/ch6.js';
import ch7 from './scenes/ch7.js';
import ch8 from './scenes/ch8.js';

const DRAW = { ...ch1, ...ch2, ...ch3, ...ch4, ...ch5, ...ch6, ...ch7, ...ch8 };
// How one scene gives way to the next. The video is one surface a camera travels over, so the default is a PAN: the
// old scene leaves one way while the new one arrives from the other, grounds included. A scene function may set
//   fn.enter = 'right' (default) | 'left' | 'down' | 'up'   the way the camera travels to reach it
//            | 'match'   no transition at all: the scene itself starts on the previous scene's last picture and carries
//                        an object over (draw the old end state at lt = 0 and move it)
//            | 'cross'   same set on both sides: a short cross-dissolve
//   fn.dark  = true | false | s => 0..1   full-bleed dark field (technical beats) or the cream paper (real-world beats)
const DISSOLVE = 0.6, PAN = 0.95;
const enterOf = S => DRAW[S.id]?.enter ?? 'right';
const cv = document.getElementById('c'), ctx = cv.getContext('2d');
bindCanvas(ctx);

let TL = null;
const bare = w => w.toLowerCase().replace(/[^a-z0-9]/g, '');
function scenesApi(S) {
  const find = (w, n = 1) => {
    let k = 0; for (const it of S.words) if (bare(it[0]) === bare(w) && ++k === n) return it;
    // a dash-joined word ("wave—the") holds both: match either half
    k = 0; for (const it of S.words) if (it[0].split(/[—–-]/).some(p => bare(p) === bare(w)) && ++k === n) return it;
    throw new Error(`timeline: "${w}" #${n} is not said in ${S.id}`);
  };
  return { T: (w, n) => find(w, n)[1], TE: (w, n) => find(w, n)[2] };
}

const ASSETS = {
  openai: '/scenes/assets/ai-music/openai-logo.svg', openaiMark: '/scenes/assets/ai-music/openai-mark.svg',
  google: '/scenes/assets/ai-music/google-logo.svg', meta: '/scenes/assets/ai-music/meta-logo.svg',
  sony: '/scenes/assets/ai-music/sony-logo.svg', suno: '/scenes/assets/ai-music/suno-logo.png',
  udio: '/scenes/assets/ai-music/udio-logo.png', universal: '/scenes/assets/ai-music/universal-logo.png',
  warner: '/scenes/assets/ai-music/warner-logo.png', stability: '/scenes/assets/ai-music/stability-ai-logo.png',
};

const ready = (async () => {
  // Data next to the page, resolved from the page's own address: the studio's dev server (Vite) rewrites
  // new URL('.', import.meta.url) to the folder without its trailing slash, which sent these fetches one folder up.
  const json = async name => { const r = await fetch(new URL(name, document.baseURI), { cache: 'no-store' }); if (!r.ok || !(r.headers.get('content-type') || '').includes('json')) throw new Error(`${name}: ${r.status} ${r.headers.get('content-type')}`); return r.json(); };
  const [tl, song, spectrum] = await Promise.all([json('timeline.json'), json('song.json'), json('spectrum.json')]);
  TL = tl; setSong(song); setSpectrum(spectrum);
  for (const S of TL.scenes) Object.assign(S, scenesApi(S));
  await Promise.all(Object.entries(ASSETS).map(([k, src]) => loadImage(k, src)));
  await document.fonts.load('700 20px "Archivo"'); await document.fonts.load('500 20px "JB Mono"'); await document.fonts.load('600 20px "Source Serif"');
  await document.fonts.ready;
})();

// Each scene is drawn with its own ground. The camera never sits still: a slow push-in or pull-back of ~3% over the
// scene (alternating, so consecutive scenes do not all creep the same way) plus a few pixels of drift, on the video's
// clock, so no frame ever repeats (memory no-frozen-frames).
function drawScene(S, t, ox = 0, oy = 0) {
  const fn = DRAW[S.id], c = g;
  const s = { t, lt: t - S.start, S, T: S.T, TE: S.TE, start: S.start, end: S.end, dur: S.end - S.start };
  const d = typeof fn?.dark === 'function' ? Math.max(0, Math.min(1, fn.dark(s))) : fn?.dark ? 1 : 0;
  ground(d, ox, oy); setDark(d > .5);
  if (!fn) { c.fillStyle = C.INK2; c.font = '600 28px Archivo'; c.fillText(`${S.id} (not staged yet)`, 80, 100); return d; }
  const u = Math.max(0, Math.min(1.15, s.lt / s.dur)), i = TL.scenes.indexOf(S);
  const k = 1.006 + (fn.still ? 0 : .03 * (i % 2 ? 1 - u : u)) + 0.004 * Math.sin(t / 11 + 2), dx = 6 * Math.sin(t / 7), dy = 4 * Math.sin(t / 9 + 1);
  c.save(); c.translate(W / 2 + dx, H / 2 + dy); c.scale(k, k); c.translate(-W / 2, -H / 2);
  try { fn(s); } finally { c.restore(); setDark(false); }
  return d;
}
const DIRS = { right: [1, 0], left: [-1, 0], down: [0, 1], up: [0, -1] };
function seek(t) {
  if (!TL) return;
  t = Math.max(0, Math.min(t, TL.duration - 1e-3));
  const i = TL.scenes.findIndex(S => t >= S.start && t < S.end), k = i < 0 ? TL.scenes.length - 1 : i;
  const S = TL.scenes[k], prev = TL.scenes[k - 1];
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
  const how = enterOf(S);
  if (prev && how === 'cross' && t < S.start + DISSOLVE) {
    // same set on both sides: the previous scene holds underneath while this one fades in
    const p = (t - S.start) / DISSOLVE, a = drawScene(prev, t), b = layer(S, t, p); finish(t, a + (b - a) * p, Math.min(a, b));
  } else if (prev && DIRS[how] && t < S.start + PAN) {
    // the camera travels: both scenes ride one surface, the old one leaving as the new one arrives
    const p = E.io((t - S.start) / PAN), [ux, uy] = DIRS[how];
    const ax = -ux * p * W, ay = -uy * p * H, bx = ux * (1 - p) * W, by = uy * (1 - p) * H;
    ctx.fillStyle = '#111828'; ctx.fillRect(0, 0, W, H);
    const a = layer(prev, t, 1, ax, ay), b = layer(S, t, 1, bx, by); finish(t, a + (b - a) * p, Math.min(a, b));
  } else { const d = drawScene(S, t); finish(t, d, d); }
}
/** Draws a scene on the offscreen canvas and lays it over the frame at alpha a. */
function layer(S, t, a, x = 0, y = 0) {
  if (a <= 0.001) return 0;
  OFF ??= Object.assign(document.createElement('canvas'), { width: W, height: H });
  const g2 = OFF.getContext('2d'); g2.setTransform(1, 0, 0, 1, 0, 0); g2.clearRect(0, 0, W, H); g2.globalAlpha = 1;
  let d = 0; bindCanvas(g2); try { d = drawScene(S, t, x, y); } finally { bindCanvas(ctx); }
  ctx.save(); ctx.globalAlpha = a; ctx.drawImage(OFF, Math.round(x), Math.round(y)); ctx.restore();
  return d;
}
let OFF = null;

// ── the finish: what a lens and a screen add to a drawing ──
// Laid over every finished frame (never drawn by a scene): bright lines on the dark field bleed a little light (bloom),
// the frame's edges fall off (vignette, with a faint lift in the middle so the field is not one flat colour), and a fine
// moving grain keeps dark gradients from banding once the video is compressed. dark = how dark the frame's ground is
// (0 cream … 1 dark field) and sets the vignette's tone; glowW = how much bloom (only full-bleed dark frames glow: on
// paper it would only fog). ?finish=0 switches it off. Tune here, nowhere else.
const FIN = { on: new URLSearchParams(location.search).get('finish') !== '0', bloom: .3, wide: .16, vig: .36, lift: .07, grain: .055 };
let B1 = null, B2 = null, B3 = null, GRAIN = null, VIG = null;
function finish(t, dark, glowW) {
  if (!FIN.on) return;
  if (globalThis.__theme) return globalThis.__theme.finish(ctx, t);     // a light version has its own (theme.js)
  const cvs = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
  const gw = Math.max(0, Math.min(1, (glowW - .8) / .2));
  if (gw > 0) {
    B1 ??= cvs(W / 4, H / 4); B2 ??= cvs(W / 16, H / 16);
    const b1 = B1.getContext('2d'), b2 = B2.getContext('2d');
    // only what is clearly brighter than the field keeps any light (contrast() cuts the rest to black), then it spreads
    b1.globalCompositeOperation = 'copy'; b1.filter = 'contrast(2.3) blur(5px)'; b1.drawImage(cv, 0, 0, W / 4, H / 4);
    const solid = (g, w, h) => { g.filter = 'none'; g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#000'; g.fillRect(0, 0, w, h); }; // a blur is see-through at the frame's edge
    solid(b1, W / 4, H / 4);
    // a large white area (a logo card, a page) must not fog the dark words on it: what stays bright under a wide blur is
    // area, not a line, and its light is taken back out
    B3 ??= cvs(W / 16, H / 16); const b3 = B3.getContext('2d');
    b3.globalCompositeOperation = 'copy'; b3.filter = 'grayscale(1) blur(2.2px) brightness(1.5)'; b3.drawImage(B1, 0, 0, W / 16, H / 16);
    solid(b3, W / 16, H / 16); b3.globalCompositeOperation = 'difference'; b3.fillStyle = '#fff'; b3.fillRect(0, 0, W / 16, H / 16); // … turned over: white = keep
    b1.globalCompositeOperation = 'multiply'; b1.filter = 'none'; b1.imageSmoothingQuality = 'high'; b1.drawImage(B3, 0, 0, W / 4, H / 4); b1.drawImage(B3, 0, 0, W / 4, H / 4);
    b2.globalCompositeOperation = 'copy'; b2.filter = 'blur(5px)'; b2.drawImage(B1, 0, 0, W / 16, H / 16);
    ctx.globalCompositeOperation = 'screen'; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.globalAlpha = FIN.bloom * gw; ctx.drawImage(B1, 0, 0, W, H);
    ctx.globalAlpha = FIN.wide * gw; ctx.drawImage(B2, 0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }
  // the light falls off toward the corners; on the dark field the middle is lifted a touch
  if (dark > .5 && FIN.lift) {
    const l = ctx.createRadialGradient(W / 2, H * .46, 0, W / 2, H * .46, W * .62);
    l.addColorStop(0, `rgba(70,104,176,${FIN.lift * dark})`); l.addColorStop(1, 'rgba(70,104,176,0)');
    ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = l; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
  }
  const v = ctx.createRadialGradient(W / 2, H / 2, H * .5, W / 2, H / 2, Math.hypot(W, H) / 2);
  const tone = dark > .5 ? '3,6,14' : '96,82,56', va = dark > .5 ? FIN.vig : FIN.vig * .3;
  v.addColorStop(0, `rgba(${tone},0)`); v.addColorStop(.6, `rgba(${tone},${va * .32})`); v.addColorStop(1, `rgba(${tone},${va})`);
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  // grain: one 256 px tile of grey noise, laid at a new offset every 1/30 s (the same for the same t)
  if (FIN.grain) {
    if (!GRAIN) {
      const n = cvs(256, 256), c = n.getContext('2d'), im = c.createImageData(256, 256); let sd = 1234567;
      for (let i = 0; i < 256 * 256; i++) { sd = (sd * 1664525 + 1013904223) >>> 0; const q = 128 + ((sd >>> 16) % 97 - 48); im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = q; im.data[i * 4 + 3] = 255; }
      c.putImageData(im, 0, 0); GRAIN = ctx.createPattern(n, 'repeat');
    }
    const k = Math.floor(t * 30), ox = (k * 97) % 256, oy = (k * 57) % 256;
    ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = FIN.grain * (dark > .5 ? 1 : .6);
    ctx.translate(-ox, -oy); ctx.fillStyle = GRAIN; ctx.fillRect(ox, oy, W, H);
  }
  ctx.restore();
}

window.__stage = { get duration() { return TL?.duration ?? 0; }, ready, seek: t => seek(Math.max(0, t)), events: () => [] };
ready.then(() => {
  const q = new URLSearchParams(location.search);
  seek(Number(q.get('t') ?? 0));
  if (q.has('play')) { const t0 = performance.now() - Number(q.get('t') ?? 0) * 1000; const loop = () => { seek((performance.now() - t0) / 1000 % TL.duration); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
}).catch(e => { document.body.innerHTML = `<pre style="padding:40px;font:20px monospace;color:#B9482B;background:#fff">${String(e.stack || e).replace(/</g, '&lt;')}</pre>`; console.error(e); });
