// The rework stage for "Schedule a Month of Content in 30 Minutes" (pilot: S01–S04), built to ../rework.md after the
// 2026-12-17 verdict on the first pilot (flat in colour, no motion graphics, no infographics, nothing happening).
// Same contract as ../stage: every element's state is a pure function of t. seek(t) writes it; nothing animates by
// itself, so any frame renders alone and in any order. Copy comes from brand.json; every event is keyed to a spoken
// word in timeline.json (T / TE).
//
// Three fields, three worlds, changed by a shape, never a cut:
//   the night desk (ink)   S01: a stopwatch races to 3h 10m for one tiny post; tabs squeeze, a draft types and
//                               deletes itself, empty weeks get stamped 0.
//   the machine (forest)   S02: an iris opens it. 4 photos in, 24 posts out, 30 min on top; four chambers sized by
//                               their minutes light left to right; the months flip and it runs again.
//   the bench (cream)      S03: the camera dives into chamber 1. A prompt is typed and shoved off by four panels;
//                               each input happens as an event (a hinge snaps at 400, 40 store pins, 19 of 20 foam
//                               blocks binned, an opinion bubble that keeps inflating).
//                          S04: the blank prompt comes back and makes a generic post; the hinge feeds a real one, a
//                               meter swings, and the post ends up standing on its detail.

import { IG_BG, LI_BLUE, docsPage, igGlyph, inLogo, li20, liComposer, liFeedPage, liPost, mi as chromeIcon, serpPage, tabFav, tabKind, tabTitle, tabUrl } from './platforms.js';

const W = 1920, H = 1080;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, p) => a + (b - a) * p;
const win = (t, a, d) => clamp((t - a) / d);
const E = {
  out: p => 1 - (1 - p) ** 3,
  out5: p => 1 - (1 - p) ** 5,
  in: p => p ** 3,
  in2: p => p * p,
  io: p => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2),
  io4: p => (p < 0.5 ? 8 * p ** 4 : 1 - (-2 * p + 2) ** 4 / 2),
};
/** A damped spring from 0 to 1 over p in [0, 1]: a small overshoot, settled at 1. */
const spring = (p, k = 5.2, w = 8.5) => (p <= 0 ? 0 : p >= 1 ? 1 : 1 - Math.exp(-k * p) * Math.cos(w * p));
/** 0 → 1 → 0 over [a, a + d]. */
const bump = (t, a, d) => { const p = win(t, a, d); return p > 0 && p < 1 ? Math.sin(Math.PI * p) : 0; };
/** A decaying shake starting at a. */
const shake = (t, a, d, amp, f = 52) => { const p = win(t, a, d); return p > 0 && p < 1 ? amp * (1 - p) ** 2 * Math.sin((t - a) * f) : 0; };
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const f2 = v => v.toFixed(2), f4 = v => v.toFixed(4);
const mmss = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// ── time: words ──
let TL, BR;
const bare = w => w.toLowerCase().replace(/[^a-z0-9−]/g, '');
function word(scene, w, nth) {
  const s = TL.scenes.find(x => x.id === scene);
  if (!s) throw new Error(`timeline: no scene "${scene}"`);
  let n = 0;
  for (const it of s.words) if (bare(it[0]) === bare(w) && ++n === nth) return it;
  throw new Error(`timeline: "${w}" #${nth} is not said in ${scene}`);
}
const T = (scene, w, nth = 1) => word(scene, w, nth)[1];
const TE = (scene, w, nth = 1) => word(scene, w, nth)[2];
const S = scene => { const s = TL.scenes.find(x => x.id === scene); return { start: s.start, end: s.end }; };

// ── DOM ──
const stage = document.getElementById('stage');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
function mk(parent, cls = '', html = '', tag = 'div') { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; parent.appendChild(e); return e; }
function box(e, x, y, w, h) { const s = e.style; s.left = `${x}px`; s.top = `${y}px`; if (w != null) s.width = `${w}px`; if (h != null) s.height = `${h}px`; return e; }
function op(e, v) { const s = e.style; if (v <= 0.001) { s.opacity = '0'; s.visibility = 'hidden'; } else { s.opacity = v >= 0.999 ? '1' : v.toFixed(3); s.visibility = 'visible'; } }
const tf = (e, v) => { e.style.transform = v; };
const R = {}, K = {}, C = {};
let L1, L2, L3, EVENTS = [];

const ICON = {
  alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  award: '<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>',
  layers: '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
  quote: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
  spark: '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  cycle: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
  image: '<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
  smile: '<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" x2="9.01" y1="9" y2="9"/><line x1="15" x2="15.01" y1="9" y2="9"/>',
};
const icon = (name, size, color, sw = 2) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${ICON[name]}</svg>`;
const KIND_ICON = { hinge: 'alert', lamp: 'award', foam: 'layers', cardboard: 'quote' };
const NOISE = `url("data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0.33 0.33 0.33 0 0  0.33 0.33 0.33 0 0  0.33 0.33 0.33 0 0  0 0 0 0 1"/></filter><rect width="240" height="240" filter="url(#n)"/></svg>')}")`;

// ── fields ──
function layer(id, bg) {
  const L = mk(stage, 'layer'); L.id = id;
  const o = { L, bg: mk(L, 'bg'), amb: mk(L, 'amb'), tilt: mk(L, 'tilt') };
  o.bg.style.background = bg;
  o.world = mk(o.tilt, 'world');
  o.fore = mk(L, 'fore');
  return o;
}
function camera(o, c) {
  const tx = W / 2 - c.x * c.s, ty = H / 2 - c.y * c.s;
  o.world.style.transform = `translate(${f2(tx)}px,${f2(ty)}px) scale(${c.s.toFixed(5)})`;
  o.tilt.style.transform = c.rx ? `rotateX(${c.rx.toFixed(3)}deg)` : 'none';
}
/** Soft glows: in front of the world they move faster than it (parallax), behind it they drift. */
function blobs(parent, list) {
  return list.map(b => { const e = mk(parent, 'blob'); box(e, 0, 0, b.r * 2, b.r * 2); e.style.background = `radial-gradient(closest-side, ${b.c}, rgba(0,0,0,0))`; return { e, ...b }; });
}
function moveBlobs(arr, t, c, rest) {
  for (const b of arr) {
    const x = b.x + b.ax * Math.sin(t * b.f + b.ph) - (c.x - rest.x) * b.par * c.s;
    const y = b.y + b.ay * Math.cos(t * b.f * 0.8 + b.ph) - (c.y - rest.y) * b.par * c.s;
    tf(b.e, `translate(${f2(x - b.r)}px,${f2(y - b.r)}px) scale(${f4(1 + 0.06 * Math.sin(t * b.f * 1.3))})`);
  }
}
const GLYPHS = 'ABCDEFGHJKLMNOPRSTUVWXYZ0123456789';
/** A split-flap tile: the old character until a, cycling glyphs, then the new one from its settle time. */
function flapChar(t, a, i, from, to) {
  if (to === ' ' || from === to) return to;
  const st = a + 0.1 + i * 0.035;
  if (t < a) return from;
  if (t >= st) return to;
  return GLYPHS[Math.floor(hash(Math.floor(t * 26) * 31 + i * 7) * GLYPHS.length)];
}

// ════════════════════════════════════════ S01: the night desk ════════════════════════════════════════
// World px; at scale 1 the mess shot shows about x 0–1920, y 20–1100. The hero shot is the same world at ×2.
const S1 = {
  ring: { x: 665, y: 215, r: 110 },
  read: { x: 805, y: 172 },
  arrow: { x: 1122, y: 215 },
  mini: { x: 1226, y: 163, w: 140, h: 104 },
  br: { x: 110, y: 400, w: 680, h: 560, rot: -2 },
  cmp: { x: 640, y: 455, w: 620, h: 420, rot: 1.2 },
  cal: { x: 1180, y: 380, w: 630, h: 570, rot: 2 },
};
const FAV = ['#3D7BFF', '#FF5A36', '#FFC53D', '#1F6F54', '#0A66C2', '#D94F5C', '#8B5CF6', '#14B8A6', '#F97316', '#64748B', '#EC4899'];
const DEAD_ROWS = [0, 2, 3];

function buildS1() {
  const w = L1.world, a = L1.amb;
  R.glow1 = mk(a, 'blob'); box(R.glow1, 0, 0, 1500, 1100);
  R.glow1.style.background = 'radial-gradient(closest-side, rgba(255,197,61,.10), rgba(255,197,61,0))';
  const vig = mk(a, 'abs'); vig.style.inset = '0'; vig.style.background = 'radial-gradient(120% 90% at 50% 40%, rgba(255,255,255,.035), rgba(0,0,0,.4))';
  R.dust = Array.from({ length: 22 }, (_, i) => { const d = mk(a, 'dust'); const r = 2 + Math.round(hash(i + 40) * 3); box(d, 0, 0, r, r); d.style.opacity = (0.08 + 0.22 * hash(i + 70)).toFixed(2); return d; });
  R.blobs1 = blobs(L1.fore, [
    { x: 1700, y: 960, r: 440, c: 'rgba(61,123,255,.10)', ax: 60, ay: 40, f: 0.31, ph: 0, par: 0.35 },
    { x: 220, y: 140, r: 380, c: 'rgba(255,197,61,.06)', ax: 50, ay: 30, f: 0.27, ph: 2, par: 0.5 },
  ]);

  // the stopwatch: four lap rings, three full hours in sun and the extra 10 minutes in tomato
  const g = S1.ring, rr = [90, 73, 56, 39];
  R.sw = mk(w, 'abs'); box(R.sw, g.x - 150, g.y - 150, 300, 300); R.sw.style.transformOrigin = '150px 150px';
  R.sw.innerHTML = `<svg width="300" height="300" viewBox="-150 -150 300 300">
    <g class="crown"><rect x="-17" y="-143" width="34" height="18" rx="6" fill="#3A404E"/><rect x="-7" y="-127" width="14" height="20" fill="#3A404E"/></g>
    <g transform="rotate(40)"><rect x="-9" y="-129" width="18" height="17" rx="4" fill="#3A404E"/></g>
    <circle r="${g.r}" fill="#1D2129" stroke="#3A404E" stroke-width="5"/>
    ${rr.map(r => `<circle r="${r}" fill="none" stroke="#272C36" stroke-width="12"/>`).join('')}
    ${rr.map((r, k) => `<circle class="lap" r="${r}" fill="none" stroke="${k < 3 ? C.sun : C.tomato}" stroke-width="12" stroke-linecap="round" pathLength="100" stroke-dasharray="0 100" transform="rotate(-90)"/>`).join('')}
    <line class="hand" x1="0" y1="14" x2="0" y2="-100" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
    <circle r="9" fill="#fff"/><circle r="3.5" fill="#1D2129"/>
    <circle class="ding" r="${g.r + 4}" fill="none" stroke="${C.sun}" stroke-width="6"/>
  </svg>`;
  R.laps = [...R.sw.querySelectorAll('.lap')]; R.hand = R.sw.querySelector('.hand'); R.crown = R.sw.querySelector('.crown'); R.ding = R.sw.querySelector('.ding');

  R.read = mk(w, 'abs readout mono', '<b class="h">0</b><span class="u">h</span>&nbsp;<b class="m">00</b><span class="u">m</span>');
  box(R.read, S1.read.x, S1.read.y); R.readH = R.read.querySelector('.h'); R.readM = R.read.querySelector('.m');

  R.arrow = mk(w, 'abs', `<svg width="100" height="44" viewBox="0 -22 100 44"><path class="sh" d="M4 0 H84" stroke="${C.sun}" stroke-width="8" stroke-linecap="round" fill="none" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1"/><path class="hd" d="M66 -17 L87 0 L66 17" stroke="${C.sun}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>`);
  box(R.arrow, S1.arrow.x, S1.arrow.y - 22); R.arrowSh = R.arrow.querySelector('.sh'); R.arrowHd = R.arrow.querySelector('.hd');

  // the one tiny LinkedIn post, and its three reactions
  R.mini = mk(w, 'card minipost ondark', `<span class="mlogo"></span>
    <i style="left:42px;top:13px;width:52px;height:7px;border-radius:4px;background:rgba(0,0,0,.55)"></i>
    <i style="left:42px;top:25px;width:30px;height:6px;border-radius:3px;background:rgba(0,0,0,.2)"></i>
    <span class="inl">${inLogo(22)}</span>
    <i style="left:10px;top:46px;width:118px;height:7px;border-radius:4px;background:rgba(0,0,0,.16)"></i>
    <i style="left:10px;top:58px;width:90px;height:7px;border-radius:4px;background:rgba(0,0,0,.16)"></i>
    <span class="likes">${li20('like', 24, 'rgba(0,0,0,.6)')}<b>0</b></span>`);
  box(R.mini, S1.mini.x, S1.mini.y, S1.mini.w, S1.mini.h); R.mini.style.transformOrigin = '50% 100%';
  R.likes = R.mini.querySelector('.likes b');
  R.plus = [0, 1, 2].map(() => mk(w, 'abs plus mono', '+1'));

  // the browser: tabs squeeze as they pile up
  R.brw = mk(w, 'abs'); box(R.brw, S1.br.x, S1.br.y, S1.br.w, S1.br.h); R.brw.style.transformOrigin = '50% 50%';
  const br = mk(R.brw, 'browser ondark');
  mk(br, 'lights', `<i style="background:#FF5F57"></i><i style="background:#FEBC2E"></i><i style="background:#28C840"></i>`);
  const strip = mk(br, 'strip');
  R.tabs = BR.before.tabs.map((title, i) => {
    const kind = tabKind(title);
    const e = mk(strip, 'tab', `<span class="fav">${tabFav(kind, 20)}</span><span class="tt">${esc(tabTitle(title, kind))}</span><span class="tx">${chromeIcon('close', 18, '#474747')}</span><i class="sep"></i>`);
    e.style.zIndex = String(i + 1);
    return { e, kind, tt: e.querySelector('.tt'), tx: e.querySelector('.tx'), sep: e.querySelector('.sep') };
  });
  mk(br, 'bar', `<span class="nav" style="left:16px">${chromeIcon('back', 26)}</span><span class="nav" style="left:52px">${chromeIcon('fwd', 26, '#C4C7C5')}</span><span class="nav" style="left:88px">${chromeIcon('reload', 26)}</span>`);
  R.url = mk(br, 'url');
  const page = mk(br, 'page');
  R.pages = BR.before.tabs.map((title, i) => {
    const kind = R.tabs[i].kind;
    const p = mk(page, `pg ${kind === 'doc' ? 'docs' : kind === 'li' ? 'lfeed' : 'serp'}`, kind === 'doc' ? docsPage(BR.before.doc.title, BR.before.doc.line) : kind === 'li' ? liFeedPage() : serpPage(title));
    p.style.zIndex = String(i + 1);
    return p;
  });
  R.brVeil = mk(br, 'veil'); R.brVeil.style.background = C.ink;
  R.badge = mk(R.brw, 'badge', '0'); box(R.badge, S1.br.w - 44, -30);

  // the blank LinkedIn draft
  R.cmp = mk(w, 'card composer ondark', liComposer({ logo: esc(BR.brand.short[0]), name: BR.brand.name, placeholder: BR.composer.placeholder }));
  box(R.cmp, S1.cmp.x, S1.cmp.y, S1.cmp.w, S1.cmp.h); R.cmp.style.transformOrigin = '50% 50%';
  R.cmpPt = R.cmp.querySelector('.pt'); R.cmpCaret = R.cmp.querySelector('.caret'); R.cmpPh = R.cmp.querySelector('.ph');
  R.cmpBtn = R.cmp.querySelector('.post-btn');
  R.cmpVeil = mk(R.cmp, 'veil'); R.cmpVeil.style.background = C.ink;

  // January: weeks with nothing posted get stamped 0
  const cal = BR.before.calendar, days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const first = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].indexOf(cal.firstWeekday);
  R.cal = mk(w, 'card cal ondark'); box(R.cal, S1.cal.x, S1.cal.y, S1.cal.w, S1.cal.h); R.cal.style.transformOrigin = '50% 50%';
  days.forEach((d, c) => box(mk(R.cal, 'wd mono', d), 24 + c * 62, 92));
  box(mk(R.cal, 'wd mono', 'POSTS'), 478, 92, 128);
  const rowY = r => 124 + r * 78;
  R.hatch = DEAD_ROWS.map(r => {
    const c0 = r === 0 ? first : 0;
    const e = mk(R.cal, 'hatch'); box(e, 18 + c0 * 62, rowY(r) - 4, (7 - c0) * 62 + 12, 70); return e;
  });
  R.cells = [];
  for (let d = 1; d <= cal.days; d++) {
    const idx = d - 1 + first, r = Math.floor(idx / 7), c = idx % 7;
    const e = mk(R.cal, `d${cal.posted.includes(d) ? ' p' : ''}`, String(d)); box(e, 24 + c * 62, rowY(r));
    R.cells.push({ e, r });
  }
  const rows = Math.floor((cal.days - 1 + first) / 7) + 1;
  R.calPc = [];
  for (let r = 0; r < rows; r++) {
    const n = cal.posted.filter(d => Math.floor((d - 1 + first) / 7) === r).length;
    const e = mk(R.cal, 'pc', n ? `<span class="pill">${n}</span>` : '<span class="z">0</span>'); box(e, 478, rowY(r));
    R.calPc.push(e);
  }
  R.stamps = DEAD_ROWS.map(r => { const e = mk(R.cal, 'stamp0', '0'); box(e, 542 - 38, rowY(r) - 7); return e; });
  R.calFoot = mk(R.cal, 'foot', `<span class="mono">${esc(cal.month.toUpperCase())}</span><b>${cal.posted.length} posts</b>`);
  R.calFootB = R.calFoot.querySelector('b');
  R.calVeil = mk(R.cal, 'veil'); R.calVeil.style.background = C.ink;

  // the studio's nameplate (it flies into the calendar's head when the camera pulls back)
  const m = BR.before.calendar.month, flapText = `${m.slice(0, 3).toUpperCase()} ${m.slice(-4)}`;
  R.plate = mk(w, 'abs plate', `<span class="mark">${esc(BR.brand.short[0])}</span><span class="nm"><b>${esc(BR.brand.name)}</b><span>${esc(BR.brand.whatShort)}</span></span><span class="flap">${flapText.split('').map(ch => `<i class="${ch === ' ' ? 'sp' : ''}"></i>`).join('')}</span>`);
  box(R.plate, 0, 0);
  R.plateFlaps = [...R.plate.querySelectorAll('.flap i')].map((e, i) => ({ e, ch: flapText[i] }));
  R.plateVeil = mk(R.plate, 'veil'); R.plateVeil.style.background = C.ink;
}

const tabAt = i => (i === 0 ? K.brIn + 0.05 : K.eleven + (i - 1) * 0.088);
function focus1(t) {
  const a = win(t, 6.05, 0.3), b = win(t, K.blank - 0.1, 0.35), k = win(t, K.weeks - 0.18, 0.35);
  return [a * (1 - b), b * (1 - k), (1 - a) + k];
}
function calState(t, fw) {
  const p = E.out(win(t, K.pull, 0.55));
  let sx = 0, sr = 0;
  K.stampT.forEach(a => { sx += shake(t, a, 0.32, 9); sr += shake(t, a, 0.32, 0.9, 47); });
  return { dx: sx, dy: 110 * (1 - p), rot: S1.cal.rot + sr, s: 1 + 0.03 * fw, o: p };
}
/** A point in the calendar card's own px, in world px, given the card's state. */
function calPoint(st, lx, ly) {
  const c = S1.cal, cx = c.x + c.w / 2, cy = c.y + c.h / 2, a = st.rot * Math.PI / 180;
  const ux = (lx - c.w / 2) * st.s, uy = (ly - c.h / 2) * st.s;
  return { x: cx + st.dx + ux * Math.cos(a) - uy * Math.sin(a), y: cy + st.dy + ux * Math.sin(a) + uy * Math.cos(a) };
}
function cam1(t) {
  const hero = { x: 960 + 7 * Math.sin(t * 0.6), y: 222 + 4 * Math.sin(t * 0.45), s: lerp(2.0, 2.1, E.io(win(t, 0, K.pull))) };
  const fw = focus1(t), fx = (fw[0] * 450 + fw[1] * 950 + fw[2] * 1495) / Math.max(1e-3, fw[0] + fw[1] + fw[2]);
  const mess = { x: 960 + 0.12 * (fx - 960) + 6 * Math.sin(t * 0.5), y: 562, s: lerp(1, 1.035, win(t, 6.4, 4.4)) };
  const p = E.io4(win(t, K.pull, 1.0));
  let c;
  if (p <= 0) c = { ...hero, rx: 0 };
  else if (p >= 1) c = { ...mess, rx: 0 };
  else c = { x: lerp(hero.x, mess.x, p), y: lerp(hero.y, mess.y, p), s: Math.exp(lerp(Math.log(hero.s), Math.log(mess.s), p)), rx: 10 * Math.sin(Math.PI * p) };
  c.s *= lerp(1, 0.84, E.in(win(t, K.here, 0.75))); // the desk falls away as the iris opens
  return c;
}

function seekS1(t) {
  const shown = t < K.here + 0.95;
  op(L1.L, shown ? 1 : 0);
  if (!shown) return;
  const c = cam1(t);
  camera(L1, c);
  moveBlobs(R.blobs1, t, c, { x: 960, y: 540 });
  tf(R.glow1, `translate(${f2(520 + 120 * Math.sin(t * 0.21))}px,${f2(-380 + 60 * Math.cos(t * 0.17))}px)`);
  R.dust.forEach((d, i) => {
    const x = ((hash(i) * 2100 + t * (10 + 14 * hash(i + 9))) % 2100) - 90, y = 1100 - ((hash(i + 3) * 1200 + t * (18 + 20 * hash(i + 5))) % 1200);
    tf(d, `translate(${f2(x)}px,${f2(y)}px)`);
  });

  // the stopwatch races to 3h 10m, stops with a ding
  const run = E.out(win(t, 0.05, K.minEnd - 0.05)), m = 190 * run;
  R.laps.forEach((el, k) => { const p = clamp((m - 60 * k) / 60); el.setAttribute('stroke-dasharray', `${f2(p * 100)} 100`); el.style.opacity = p > 0.003 ? '1' : '0'; });
  R.hand.setAttribute('transform', `rotate(${f2(m * 6)})`);
  R.crown.setAttribute('transform', `translate(0 ${f2(7 * (bump(t, 0, 0.24) + bump(t, K.minEnd - 0.05, 0.24)))})`);
  const dp = win(t, K.minEnd, 0.6);
  R.ding.setAttribute('transform', `scale(${f4(1 + 0.45 * E.out(dp))})`); R.ding.style.opacity = dp > 0 && dp < 1 ? f2(0.9 * (1 - dp)) : '0';
  tf(R.sw, `scale(${f4(0.84 + 0.16 * spring(win(t, 0, 0.55)))}) rotate(${f2(shake(t, K.minEnd, 0.4, 3))}deg)`);
  op(R.sw, 1);
  const mi = Math.round(m);
  R.readH.textContent = String(Math.floor(mi / 60)); R.readM.textContent = String(mi % 60).padStart(2, '0');
  tf(R.read, `scale(${f4(1 + 0.07 * bump(t, K.minEnd, 0.3))})`);
  op(R.read, 1);
  R.read.style.color = t >= K.minEnd ? '#fff' : '#E8EAF0';

  // → one tiny post, which collects three reactions
  R.arrowSh.setAttribute('stroke-dashoffset', f4(1 - E.out(win(t, K.one, 0.3))));
  op(R.arrowHd, E.out(win(t, K.one + 0.2, 0.15)));
  const dropP = win(t, K.li, 0.6);
  tf(R.mini, `translateY(${f2(-70 * (1 - spring(dropP)))}px) scale(${f4(1 + 0.06 * bump(t, K.li + 0.15, 0.3))})`);
  op(R.mini, E.out(win(t, K.li, 0.15)));
  const likeT = [K.that + 0.15, K.founder - 0.1, K.last + 0.2];
  R.likes.textContent = String(likeT.filter(a => t >= a).length);
  R.plus.forEach((e, k) => {
    const p = win(t, likeT[k], 0.7);
    box(e, S1.mini.x + 70, S1.mini.y + 70 - 46 * E.out(p));
    op(e, p > 0 && p < 1 ? 1 - E.in(p) : 0);
  });

  // the desk: the browser, the draft and January, one of them lifted at a time
  const fw = focus1(t), veil = w => 0.52 * (1 - w);
  {
    const p = E.out(win(t, K.brIn, 0.5));
    const wob = t > 7.15 ? 1.8 * Math.sin((t - 7.15) * 24) * Math.exp(-(t - 7.15) * 5) : 0;
    tf(R.brw, `translate(${f2(-170 * (1 - p))}px,0) rotate(${f2(S1.br.rot + wob)}deg) scale(${f4(1 + 0.03 * fw[0])})`);
    op(R.brw, p); op(R.brVeil, veil(fw[0])); R.brw.style.zIndex = String(10 + Math.round(fw[0] * 20));
    let nEff = 0, active = 0;
    const g = R.tabs.map((_, i) => { const v = E.out(win(t, tabAt(i), 0.14)); nEff += v; if (t >= tabAt(i)) active = i; return v; });
    const tw = Math.min(240, 584 / Math.max(1, nEff));   // Chrome's widest tab, squeezed as they pile up
    let x = 0;
    R.tabs.forEach((tb, i) => {
      const wv = g[i] * tw;
      op(tb.e, g[i] > 0.01 ? 1 : 0);
      tb.e.style.width = `${f2(Math.max(0, wv - 4))}px`;
      tb.e.style.transform = `translateX(${f2(x)}px)`;
      tb.e.style.background = i === active ? '#FFFFFF' : 'transparent';
      op(tb.tt, clamp((wv - 64) / 36));
      op(tb.tx, i === active ? clamp((wv - 96) / 30) : 0);
      op(tb.sep, i !== active && i + 1 !== active && g[i + 1] > 0.5 ? 1 : 0);
      x += wv;
    });
    const [dom, path] = tabUrl(BR.before.tabs[active], R.tabs[active].kind);
    const uh = `${chromeIcon('tune', 20, '#474747')}<span class="dom">${esc(dom)}</span>${esc(path)}`;
    if (R.url.dataset.h !== uh) { R.url.innerHTML = uh; R.url.dataset.h = uh; }
    const pin = E.out(win(t, tabAt(active), 0.2));
    R.pages.forEach((pg, i) => { op(pg, i === active || i === active - 1 ? 1 : 0); tf(pg, i === active ? `translateY(${f2(30 * (1 - pin))}px)` : 'none'); });
    const n = R.tabs.filter((_, i) => t >= tabAt(i)).length;
    R.badge.textContent = String(n);
    tf(R.badge, `scale(${f4(spring(win(t, tabAt(0), 0.4)) * (1 + 0.28 * bump(t, tabAt(Math.max(0, n - 1)), 0.2)))})`);
  }
  {
    const sp = spring(win(t, K.blank, 0.6));
    tf(R.cmp, `translateY(${f2(60 * (1 - sp))}px) rotate(${S1.cmp.rot}deg) scale(${f4((0.9 + 0.1 * sp) * (1 + 0.03 * fw[1]))})`);
    op(R.cmp, E.out(win(t, K.blank, 0.2))); op(R.cmpVeil, veil(fw[1])); R.cmp.style.zIndex = String(10 + Math.round(fw[1] * 20));
    const typed = BR.composer.typed;
    let n = Math.floor(typed.length * win(t, K.draft + 0.08, 0.55));
    n = Math.round(n * (1 - win(t, 8.62, 0.26)));
    const txt = typed.slice(0, n);
    R.cmpPt.textContent = txt;
    op(R.cmpPh, n ? 0 : 1);
    const typing = t > K.draft + 0.05 && t < 8.92;
    R.cmpCaret.style.opacity = typing || Math.floor((t - K.blank) / 0.5) % 2 === 0 ? '1' : '0';
    R.cmpBtn.style.background = n ? LI_BLUE : 'rgba(140,140,140,.2)'; R.cmpBtn.style.color = n ? '#fff' : 'rgba(0,0,0,.3)';
  }
  const st = calState(t, fw[2]);
  {
    tf(R.cal, `translate(${f2(st.dx)}px,${f2(st.dy)}px) rotate(${f2(st.rot)}deg) scale(${f4(st.s)})`);
    op(R.cal, st.o); op(R.calVeil, veil(fw[2])); R.cal.style.zIndex = String(10 + Math.round(fw[2] * 20));
    R.cells.forEach((cl, j) => {
      const q = win(t, K.pull + 0.1 + j * 0.012, 0.45);
      tf(cl.e, `scale(${f4(0.5 + 0.5 * spring(q))})`); op(cl.e, E.out(win(q, 0, 0.4)));
      const k = DEAD_ROWS.indexOf(cl.r);
      if (k >= 0) cl.e.style.color = t >= K.stampT[k] - 0.05 ? '#B8B4AA' : '#141413';
    });
    R.hatch.forEach((h, k) => { const p = E.out(win(t, K.stampT[k] - 0.2, 0.3)); h.style.clipPath = `inset(0 ${f2(100 - 100 * p)}% 0 0)`; op(h, p > 0 ? 1 : 0); });
    R.stamps.forEach((s, k) => {
      const p = win(t, K.stampT[k], 0.35);
      tf(s, `scale(${f4(lerp(2.1, 1, E.out5(p)))}) rotate(${f2(-16 + 8 * E.out(p))}deg)`);
      op(s, E.out(win(t, K.stampT[k], 0.07)));
    });
    DEAD_ROWS.forEach((r, k) => op(R.calPc[r], 1 - win(t, K.stampT[k], 0.05)));
    tf(R.calFootB, `scale(${f4(1 + 0.25 * bump(t, K.posted, 0.3))})`);
    R.calFootB.style.color = t >= K.posted ? C.tomato : '#A3A199';
  }
  // the nameplate: pops above the stopwatch, flips to the month, then flies into January's head
  {
    const sp = spring(win(t, K.studio, 0.55)), heroX = 960 - K.plateW / 2, heroY = 4 - 26 * (1 - sp);
    const land = calPoint(st, 20, 14), p = E.io(win(t, K.pull, 0.85));
    // right along the top first, then down onto the calendar: never across the readout
    const px = E.out(win(t, K.pull, 0.6)), py = E.in2(win(t, K.pull + 0.1, 0.75));
    const x = lerp(heroX, land.x, px), y = lerp(heroY, land.y, py);
    tf(R.plate, `translate(${f2(x)}px,${f2(y)}px) rotate(${f2(lerp(0, st.rot, p))}deg) scale(${f4(lerp(1, st.s, p))})`);
    op(R.plate, E.out(win(t, K.studio, 0.2)));
    op(R.plateVeil, p >= 1 ? veil(fw[2]) : 0);
    R.plate.style.zIndex = String(11 + Math.round(fw[2] * 20));
    R.plateFlaps.forEach((f, i) => { f.e.textContent = flapChar(t, K.last, i, '–', f.ch); });
  }
}

// ════════════════════════════════════════ S02: the machine ════════════════════════════════════════
// World px = screen px at scale 1. The chambers are as wide as their minutes (5, 8, 12, 5 of 30).
const MB = { x: 400, y: 410, w: 1120, h: 290 };
const CHC = [{ bg: '#F4EFE6', fg: '#141413' }, { bg: '#3D7BFF', fg: '#fff' }, { bg: '#FFFFFF', fg: '#141413' }, { bg: '#15171C', fg: '#fff' }];
const INLET = { x: 255, y: 560 }, OUT0 = { x: 1570, y: 472 };
const FAN = [{ dx: -34, dy: -14, r: -9 }, { dx: -12, dy: -5, r: -3 }, { dx: 12, dy: 5, r: 4 }, { dx: 34, dy: 14, r: 9 }];
let CH = [];

function buildS2() {
  const w = L2.world, a = L2.amb;
  R.rings2 = mk(a, 'abs', `<svg width="1920" height="1080">${[560, 700, 840, 980].map((r, i) => `<circle class="rg" cx="960" cy="560" r="${r}" fill="none" stroke="rgba(255,255,255,${(0.07 - i * 0.012).toFixed(3)})" stroke-width="2" stroke-dasharray="${4 + i * 2} ${16 + i * 6}"/>`).join('')}</svg>`);
  box(R.rings2, 0, 0, 1920, 1080); R.ringEls = [...R.rings2.querySelectorAll('.rg')];
  R.blobs2 = blobs(L2.fore, [
    { x: 1750, y: 120, r: 420, c: 'rgba(255,197,61,.08)', ax: 70, ay: 40, f: 0.29, ph: 1, par: 0.4 },
    { x: 160, y: 980, r: 460, c: 'rgba(120,220,180,.09)', ax: 60, ay: 50, f: 0.33, ph: 3, par: 0.5 },
  ]);
  R.blobsB2 = blobs(a, [{ x: 960, y: 560, r: 760, c: 'rgba(60,160,120,.35)', ax: 40, ay: 20, f: 0.2, ph: 0, par: 0.1 }]);

  // the machine, drawn: an outline that draws itself, then the body, then the four chambers
  R.mach = mk(w, 'abs machine'); box(R.mach, MB.x, MB.y, MB.w, MB.h);
  R.machLine = mk(w, 'abs', `<svg width="${MB.w}" height="${MB.h}"><rect x="2" y="2" width="${MB.w - 4}" height="${MB.h - 4}" rx="40" fill="none" stroke="#BFE3D3" stroke-width="4" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1"/></svg>`);
  box(R.machLine, MB.x, MB.y); R.machRect = R.machLine.querySelector('rect');
  R.pipeIn = mk(w, 'abs pipe'); box(R.pipeIn, 338, 548, 80, 24); R.pipeIn.style.transformOrigin = '100% 50%';
  R.pipeOut = mk(w, 'abs pipe'); box(R.pipeOut, 1520, 548, 52, 24); R.pipeOut.style.transformOrigin = '0 50%';
  const total = BR.stations.reduce((s, x) => s + x.minutes, 0), inner = MB.w - 36, gap = 12;
  let cx = MB.x + 18;
  CH = BR.stations.map((st, i) => {
    const cw = (inner - gap * 3) * st.minutes / total, r = { x: cx, y: MB.y + 18, w: cw, h: MB.h - 36 };
    cx += cw + gap;
    const el = mk(w, 'chamber'); box(el, r.x, r.y, r.w, r.h); el.style.background = CHC[i].bg; el.style.color = CHC[i].fg;
    const lab = mk(el, 'lab', `<span class="mono">${st.num}</span>${esc(st.short)}`);
    const min = mk(el, 'min mono', `${st.minutes} min`);
    const prev = [];
    const pc = { x: r.w / 2, y: 132 };
    if (i === 0) for (let k = 0; k < 4; k++) { const e = mk(el, 'cell'); box(e, pc.x - 60 + (k % 2) * 64, pc.y - 46 + Math.floor(k / 2) * 50, 56, 42); e.style.border = '2px dashed rgba(20,20,19,.28)'; prev.push(e); }
    if (i === 1) for (let k = 0; k < 12; k++) { const e = mk(el, 'cell'); box(e, pc.x - 95 + (k % 3) * 66, pc.y - 60 + Math.floor(k / 3) * 32, 58, 24); prev.push(e); }
    if (i === 2) for (let k = 0; k < 24; k++) { const e = mk(el, 'cell'); box(e, pc.x - 152 + (k % 6) * 52, pc.y - 56 + Math.floor(k / 6) * 30, 44, 22); prev.push(e); }
    if (i === 3) for (let k = 0; k < 28; k++) {
      const e = mk(el, 'cell'); box(e, pc.x - 74 + (k % 7) * 22, pc.y - 41 + Math.floor(k / 7) * 22, 16, 16); e.style.border = '1.5px solid rgba(255,255,255,.25)'; e.style.borderRadius = '4px';
      prev.push(e);
    }
    const lit = mk(el, 'lit');
    return { ...r, i, el, lab, min, prev, lit, cxw: r.x + r.w / 2 };
  });
  // the four moments (photos) at the inlet
  R.photos = BR.inputs.map((inp, i) => { const e = mk(w, 'photo onforest', `<img src="${inp.photo}" alt="${esc(inp.photoAlt)}">`); box(e, 0, 0, 150, 112); e.style.transformOrigin = '0 0'; e.style.zIndex = String(10 + i); return e; });
  R.num4 = mk(w, 'abs numeral', String(BR.promise.inputs)); box(R.num4, INLET.x - 150, 196, 300);
  R.num24 = mk(w, 'abs numeral', String(BR.promise.posts)); box(R.num24, 1698 - 170, 196, 340);
  // 24 posts pour out: LinkedIn and Instagram, half each
  R.tiles = Array.from({ length: BR.promise.posts }, (_, k) => {
    const ig = (k + Math.floor(k / 6)) % 2, e = mk(w, 'tile', ig ? igGlyph(26) : inLogo(36));
    if (ig) e.style.background = IG_BG;
    e.style.left = '0'; e.style.top = '0'; return e;
  });
  // 30 min, on top
  R.timer = mk(w, 'abs timer30', `<svg width="112" height="112" viewBox="-56 -56 112 112"><circle r="46" stroke="#164E3B" stroke-width="13" fill="none"/><circle class="arc" r="46" stroke="${C.sun}" stroke-width="13" fill="none" pathLength="100" stroke-dasharray="0 100" stroke-linecap="round" transform="rotate(-90)"/><line class="hand" x1="0" y1="0" x2="0" y2="-32" stroke="#fff" stroke-width="6" stroke-linecap="round"/><circle r="6" fill="#fff"/></svg><b>0</b><span>min</span>`);
  box(R.timer, 0, 232); R.timerArc = R.timer.querySelector('.arc'); R.timerHand = R.timer.querySelector('.hand'); R.timerN = R.timer.querySelector('b');
  R.timer.style.transformOrigin = '50% 50%';
  // the 30:00 bar under the chambers
  R.bar = mk(w, 'abs bar30', '<i class="fill"></i><i class="glint"></i>'); box(R.bar, MB.x + 18, 724, MB.w - 36, 14);
  R.barFill = R.bar.querySelector('.fill'); R.barGlint = R.bar.querySelector('.glint');
  R.barMarks = [mk(w, 'barmark mono', '0:00')]; box(R.barMarks[0], MB.x + 18, 750);
  CH.forEach((ch, i) => { const e = mk(w, 'barmark mono', BR.stations[i].trackEnd); box(e, ch.x + ch.w - 120, 750, 120); e.style.textAlign = 'right'; R.barMarks.push(e); });
  // the months: the same machine every month
  const m0 = BR.month.name, mon = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const mi = mon.indexOf(m0.slice(0, 3).toUpperCase()), yr = m0.slice(-4);
  R.months = [0, 1, 2].map(k => `${mon[(mi + k) % 12]} ${yr}`);
  R.mflap = mk(w, 'abs mflap', `${icon('cycle', 44, '#BFE3D3', 2.4)}<span class="flap">${R.months[0].split('').map(ch => `<i class="${ch === ' ' ? 'sp' : ''}"></i>`).join('')}</span>`);
  box(R.mflap, 0, 826); R.mflapIcon = R.mflap.querySelector('svg'); R.mflapTiles = [...R.mflap.querySelectorAll('.flap i')];
  R.pulse = mk(w, 'abs pulse'); box(R.pulse, 0, 0);
}

function runs() { return [{ a: K.left, d: 0.95 }, ...K.flips.map(a => ({ a: a + 0.12, d: 0.45 }))]; }
const PULSE_X0 = 330, PULSE_X1 = 1580;
function cam2(t) {
  const base = { x: 960 + 8 * Math.sin(t * 0.4), y: lerp(462, 548, E.io(win(t, K.st4 - 0.3, 1.3))) + 5 * Math.sin(t * 0.33), s: (1 + 0.035 * E.io(win(t, K.st4, 3.4))) * lerp(1.1, 1, E.out(win(t, K.here, 1.3))), rx: 0 };
  const p = E.io4(win(t, K.dive, 1.1));
  if (p <= 0) return base;
  const tgt = { x: CH[0].cxw, y: CH[0].y + CH[0].h / 2 }, s1 = 11.6;
  const s = Math.exp(lerp(Math.log(base.s), Math.log(s1), p));
  const Sx = lerp(W / 2 + (tgt.x - base.x) * base.s, W / 2, p), Sy = lerp(H / 2 + (tgt.y - base.y) * base.s, H / 2, p);
  return { x: tgt.x - (Sx - W / 2) / s, y: tgt.y - (Sy - H / 2) / s, s, rx: 0 };
}

function seekS2(t) {
  const r1 = 1160 * E.io(win(t, K.here, 0.72)), r2 = 1160 * E.io(win(t, K.here + 0.11, 0.72));
  // the iris: a sun ring leads, the forest follows
  if (r1 > 0.5 && r2 < 1159) { op(R.sunDisc, 1); box(R.sunDisc, 960 - r1, 560 - r1, 2 * r1, 2 * r1); } else op(R.sunDisc, 0);
  const shown = r2 > 0.5 && t < K.dive + 1.25;
  op(L2.L, shown ? 1 : 0);
  if (!shown) return;
  L2.L.style.clipPath = r2 >= 1159 ? 'none' : `circle(${f2(r2)}px at 960px 560px)`;
  const c = cam2(t);
  camera(L2, c);
  moveBlobs(R.blobs2, t, c, { x: 960, y: 548 }); moveBlobs(R.blobsB2, t, c, { x: 960, y: 548 });
  R.ringEls.forEach((e, i) => e.setAttribute('transform', `rotate(${f2((i % 2 ? -1 : 1) * t * (4 + i * 1.5))} 960 560)`));

  // the machine draws itself
  R.machRect.setAttribute('stroke-dashoffset', f4(1 - E.io(win(t, K.here + 0.15, 0.7))));
  op(R.machLine, 1 - win(t, K.replaced + 0.3, 0.4));
  op(R.mach, E.out(win(t, K.system - 0.05, 0.45)));
  CH.forEach((ch, i) => {
    const p = win(t, K.system + 0.25 + i * 0.1, 0.55);
    const lit = runs().reduce((acc, r) => acc + bump(t, r.a + r.d * (ch.cxw - PULSE_X0) / (PULSE_X1 - PULSE_X0) - 0.12, 0.42), 0);
    // the dive: chamber 1 grows square-cornered and empties
    const dv = win(t, K.dive, 0.5);
    tf(ch.el, `scaleY(${f4(spring(p))})`); op(ch.el, p > 0 ? 1 : 0);
    ch.el.style.borderRadius = `${f2(i === 0 ? 16 * (1 - E.out(win(t, K.dive + 0.2, 0.7))) : 16)}px`;
    const labIn = E.out(win(t, K.st4 + i * 0.15, 0.35));
    op(ch.lab, labIn * (i === 0 ? 1 - dv : 1)); op(ch.min, labIn * (i === 0 ? 1 - dv : 1));
    tf(ch.lab, `translateY(${f2(12 * (1 - labIn))}px)`);
    op(ch.lit, clamp(lit));
    const fillAt = K.left + 0.95 * (ch.cxw - PULSE_X0) / (PULSE_X1 - PULSE_X0);
    ch.prev.forEach((e, k) => {
      const sh = E.out(win(t, K.st4 + i * 0.15 + 0.1 + k * 0.008, 0.3)), fl = spring(win(t, fillAt - 0.05 + k * 0.012, 0.4));
      op(e, sh * (i === 0 ? 1 - dv : 1));
      if (i === 0) return;
      if (i === 1) { e.style.background = `rgba(255,255,255,${f2(0.22 + 0.7 * fl)})`; }
      if (i === 2) { e.style.background = fl > 0.02 ? ((k + Math.floor(k / 6)) % 2 ? C.ig : C.li) : 'rgba(20,20,19,.08)'; }
      if (i === 3) { const dot = k % 7 !== 6 && k % 7 !== 3; e.style.background = fl > 0.02 && dot ? ((k % 7) % 2 ? C.ig : C.li) : 'transparent'; }
      tf(e, `scale(${f4(1 + 0.3 * bump(t, fillAt - 0.05 + k * 0.012, 0.35))})`);
    });
  });
  const pin = E.out(win(t, K.system + 0.5, 0.35));
  tf(R.pipeIn, `scaleX(${f4(pin)})`); tf(R.pipeOut, `scaleX(${f4(pin)})`); op(R.pipeIn, pin); op(R.pipeOut, pin);

  // 4 in: the four photos fly to the inlet, nudge in, and at "left to right" travel into chamber 1
  R.photos.forEach((e, i) => {
    const f = FAN[i], a = K.four + i * 0.09, sp = spring(win(t, a, 0.6)), home = { x: INLET.x - 75 + f.dx, y: INLET.y - 56 + f.dy };
    const nudge = 26 * bump(t, K.in, 0.45);
    let x = lerp(-420, home.x, E.out(win(t, a, 0.5))) + nudge, y = home.y - 60 * (1 - sp), s = 1, rot = f.r * sp + (1 - sp) * -30;
    const tp = E.io(win(t, K.left + i * 0.07, 0.5));
    if (tp > 0) {
      const ch = CH[0], to = { x: ch.x + ch.w / 2 - 60 + (i % 2) * 64, y: ch.y + 132 - 46 + Math.floor(i / 2) * 50 };
      x = lerp(x, to.x, tp); y = lerp(y, to.y, tp) - 80 * Math.sin(Math.PI * tp); s = lerp(1, 56 / 150, tp); rot = lerp(rot, 0, tp);
    }
    tf(e, `translate(${f2(x)}px,${f2(y)}px) rotate(${f2(rot)}deg) scale(${f4(s)})`);
    op(e, E.out(win(t, a, 0.12)) * (1 - win(t, K.dive, 0.35)));
  });
  const n4 = win(t, K.four, 0.5), n24 = win(t, K.p24, 0.5);
  tf(R.num4, `scale(${f4(lerp(1.5, 1, spring(n4)))})`); op(R.num4, E.out(win(n4, 0, 0.3)));
  tf(R.num24, `scale(${f4(lerp(1.5, 1, spring(n24)))})`); op(R.num24, E.out(win(n24, 0, 0.3)));

  // 24 out: the posts pour from the outlet into a 6 × 4 grid; every run sends a wave through them
  R.tiles.forEach((e, k) => {
    const a = K.p24 + k * 0.03, p = win(t, a, 0.42), col = k % 6, row = Math.floor(k / 6);
    const to = { x: OUT0.x + col * 44, y: OUT0.y + row * 44 }, from = { x: 1530, y: 542 };
    const u = E.out(p);
    const x = lerp(from.x, to.x, u), y = lerp(from.y, to.y, u) - 90 * Math.sin(Math.PI * u);
    const wave = runs().slice(1).reduce((acc, r) => acc + bump(t, r.a + r.d * 0.85 + col * 0.03, 0.3), 0) + bump(t, K.left + 0.9 + col * 0.03, 0.3);
    tf(e, `translate(${f2(x)}px,${f2(y - 10 * wave)}px) scale(${f4((0.4 + 0.6 * spring(p)) * (1 + 0.12 * wave))})`);
    op(e, p > 0 ? 1 : 0);
  });

  // 30 min on top
  const tp = win(t, K.t30, 0.65);
  R.timerArc.setAttribute('stroke-dasharray', `${f2(100 * E.io(tp))} 100`);
  R.timerHand.setAttribute('transform', `rotate(${f2(360 * E.io(tp))})`);
  R.timerN.textContent = String(Math.round(BR.promise.minutes * E.io(tp)));
  box(R.timer, 962 - K.timerW / 2, 232);
  tf(R.timer, `scale(${f4(lerp(1.4, 1, spring(win(t, K.t30 - 0.05, 0.6))))})`);
  op(R.timer, E.out(win(t, K.t30 - 0.05, 0.2)));

  // the bar fills as the first run passes; later runs send a glint
  const r0 = win(t, K.left, 0.95);
  R.barFill.style.width = `${f2(100 * r0)}%`;
  const rs = runs().slice(1), cur = rs.find(r => t >= r.a && t < r.a + r.d);
  if (cur) { op(R.barGlint, 1); tf(R.barGlint, `translateX(${f2(-120 + (MB.w - 36 + 120) * win(t, cur.a, cur.d))}px)`); } else op(R.barGlint, 0);
  op(R.bar, E.out(win(t, K.st4, 0.4)));
  R.barMarks.forEach((e, i) => op(e, E.out(win(t, K.st4 + 0.1 + i * 0.1, 0.3))));
  const pr = runs().find(r => t >= r.a - 0.05 && t < r.a + r.d + 0.1);
  if (pr) { op(R.pulse, 1); const x = lerp(PULSE_X0, PULSE_X1, E.io(win(t, pr.a, pr.d))); tf(R.pulse, `translate(${f2(x - 130)}px,${f2(560 - 130)}px)`); } else op(R.pulse, 0);

  // same every month: the month flips and the machine runs again
  box(R.mflap, 962 - K.mflapW / 2, 826);
  op(R.mflap, E.out(win(t, K.same - 0.05, 0.3)));
  tf(R.mflap, `translateY(${f2(16 * (1 - E.out(win(t, K.same - 0.05, 0.4))))}px)`);
  const fi = K.flips.filter(a => t >= a).length;
  const cur2 = R.months[Math.min(fi, 2)], prev2 = R.months[Math.max(0, fi - 1)];
  R.mflapTiles.forEach((e, i) => { e.textContent = fi > 0 ? flapChar(t, K.flips[fi - 1], i, prev2[i], cur2[i]) : R.months[0][i]; });
  R.mflapIcon.style.transform = `rotate(${f2(360 * K.flips.reduce((a, f) => a + E.io(win(t, f, 0.5)), 0))}deg)`;
}

// ════════════════════════════════════════ S03 + S04: the bench ════════════════════════════════════════
const PX = i => 160 + i * 408, PY = 230;
const ASK = { x: 460, y: 460, w: 1000, h: 140 };
const AXIS = { x0: 160, x1: 1764, y: 872 };
const P4 = { slop: { x: 140, y: 360, w: 620, h: 520 }, real: { x: 1160, y: 360, w: 620, h: 520 }, meter: { x: 960, y: 600 }, plinth: { x: 1320, y: 900, w: 300, h: 74 }, mini: { x: 1160, y: 52, s: 0.5 } };
const KIND_COL = { hinge: '#FF5A36', lamp: '#1F6F54', foam: '#3D7BFF', cardboard: '#E0A100' };
const dayX = d => AXIS.x0 + (d - 1) / 30 * (AXIS.x1 - AXIS.x0);

function buildS3() {
  const w = L3.world, a = L3.amb;
  R.dots3 = mk(a, 'abs'); box(R.dots3, -60, -60, 2040, 1200);
  R.dots3.style.backgroundImage = 'radial-gradient(circle, rgba(120,95,60,.16) 2px, transparent 2.5px)'; R.dots3.style.backgroundSize = '40px 40px';
  R.blobs3 = blobs(L3.fore, [
    { x: 1780, y: 980, r: 420, c: 'rgba(255,197,61,.16)', ax: 60, ay: 40, f: 0.3, ph: 0, par: 0.45 },
    { x: 120, y: 120, r: 380, c: 'rgba(61,123,255,.07)', ax: 50, ay: 30, f: 0.26, ph: 2, par: 0.55 },
  ]);
  R.blobsB3 = blobs(a, [{ x: 960, y: 520, r: 820, c: 'rgba(255,255,255,.55)', ax: 30, ay: 20, f: 0.18, ph: 1, par: 0.1 }]);

  // the blank prompt
  R.ask = mk(w, 'card ask onlight', `${icon('spark', 40, C.sky, 2)}<span class="line"><span class="pt"></span><i class="caret"></i><span class="ph">${esc(BR.askPlaceholder)}</span><i class="strike"></i></span><span class="gen">${icon('spark', 22, '#fff', 2.2)}<span class="gl">Generate</span></span>`);
  box(R.ask, ASK.x, ASK.y, ASK.w, ASK.h);
  R.askPt = R.ask.querySelector('.pt'); R.askPh = R.ask.querySelector('.ph'); R.askCaret = R.ask.querySelector('.caret'); R.askStrike = R.ask.querySelector('.strike'); R.askGen = R.ask.querySelector('.gen'); R.askGl = R.ask.querySelector('.gl');

  // the head: the studio and the inputs tally
  R.head3 = mk(w, 'abs trayhead', `<span class="mark">${esc(BR.brand.short[0])}</span><b>${esc(BR.brand.name)}</b><span class="mono">${esc(BR.before.calendar.month.toUpperCase())}</span>`);
  box(R.head3, PX(0), 118);
  R.tally = mk(w, 'abs tally', `<svg width="64" height="64" viewBox="-32 -32 64 64"><circle r="24" stroke="#E4DDCF" stroke-width="9" fill="none"/><circle class="arc" r="24" stroke="${C.sun}" stroke-width="9" fill="none" pathLength="100" stroke-dasharray="0 100" stroke-linecap="round" transform="rotate(-90)"/></svg><b>0</b><span>/ ${BR.inputs.length}</span>`);
  box(R.tally, 0, 112); R.tallyArc = R.tally.querySelector('.arc'); R.tallyN = R.tally.querySelector('b');

  // the January axis the four moments sit on
  R.axis = mk(w, 'abs', `<svg width="${AXIS.x1 - AXIS.x0}" height="40"><line x1="0" y1="0" x2="${AXIS.x1 - AXIS.x0}" y2="0" stroke="rgba(20,20,19,.3)" stroke-width="3"/>${Array.from({ length: 31 }, (_, d) => `<line x1="${f2(dayX(d + 1) - AXIS.x0)}" y1="-6" x2="${f2(dayX(d + 1) - AXIS.x0)}" y2="6" stroke="rgba(20,20,19,.3)" stroke-width="2"/>`).join('')}</svg>`);
  box(R.axis, AXIS.x0, AXIS.y); R.axis.style.transformOrigin = '0 0';
  R.axisL = mk(w, 'abs mono', 'JAN 1'); box(R.axisL, AXIS.x0, AXIS.y + 18); R.axisL.style.cssText += ';font-size:18px;color:#68665F;white-space:nowrap';
  R.axisR = mk(w, 'abs mono', 'JAN 31'); box(R.axisR, AXIS.x1 - 100, AXIS.y + 18, 100); R.axisR.style.cssText += ';font-size:18px;color:#68665F;text-align:right';
  R.conns = mk(w, 'abs', `<svg width="1920" height="1080">${BR.inputs.map((inp, i) => {
    const d = Number(inp.date.slice(-2)), x0 = dayX(d), x1 = PX(i) + 190;
    return `<path class="cn" d="M${f2(x0)} ${AXIS.y} C ${f2(x0)} ${AXIS.y - 50}, ${f2(x1)} ${PY + 560 + 40}, ${f2(x1)} ${PY + 560 + 4}" stroke="rgba(20,20,19,.35)" stroke-width="2.5" fill="none" stroke-dasharray="1 1" pathLength="1"/>`;
  }).join('')}</svg>`);
  box(R.conns, 0, 0); R.connEls = [...R.conns.querySelectorAll('.cn')];
  R.markers = BR.inputs.map((inp, i) => { const e = mk(w, 'abs'); e.style.cssText += `;width:26px;height:26px;border-radius:50%;background:${C.sun};border:3px solid #141413`; box(e, dayX(Number(inp.date.slice(-2))) - 13, AXIS.y - 13); return e; });

  // the four panels: an empty slot that flips to the moment when it is named
  R.pan = BR.inputs.map((inp, i) => {
    const el = mk(w, 'panel'); box(el, 0, 0); el.style.zIndex = String(20 + i);
    const kindHtml = `<span class="kind mono up"><span class="dot" style="width:12px;height:12px;background:${KIND_COL[inp.id]}"></span>${esc(inp.kind)}</span>`;
    const empty = mk(el, 'face empty', `${icon(KIND_ICON[inp.id], 52, '#8F8676', 1.8)}${kindHtml}`);
    const full = mk(el, 'face full onlight', `${kindHtml}<div class="ph"><img src="${inp.photo}" alt="${esc(inp.photoAlt)}"></div><div class="ev"></div>`);
    const flash = mk(full, 'flash'), veil = mk(el, 'veil'); veil.style.background = C.cream; veil.style.borderRadius = '22px';
    const date = mk(el, 'datetag', esc(inp.date)); box(date, 380 - 110, -19); date.style.transformOrigin = '50% 50%';
    return { el, empty, full, flash, veil, date, ev: full.querySelector('.ev'), ph: full.querySelector('.ph') };
  });
  buildEvents();
}

function buildEvents() {
  // hinge: a hinge flaps open and shut while a counter races to 400, then it snaps
  {
    const p = R.pan[0];
    p.hg = mk(p.ev, 'abs', `<svg width="200" height="140" viewBox="0 30 170 120">
      <rect x="14" y="78" width="72" height="22" rx="5" fill="#E9E4D8" stroke="#141413" stroke-width="3"/>
      <g class="leaf"><rect x="92" y="78" width="26" height="22" rx="3" fill="#E9E4D8" stroke="#141413" stroke-width="3"/>
      <g class="far"><path d="M118 78 h44 a5 5 0 0 1 5 5 v12 a5 5 0 0 1 -5 5 h-44 l5 -6 l-6 -5 l6 -5 z" fill="#E9E4D8" stroke="#141413" stroke-width="3" stroke-linejoin="round"/></g></g>
      <circle cx="92" cy="89" r="11" fill="#fff" stroke="#141413" stroke-width="3"/></svg>`);
    box(p.hg, 0, 30);
    p.leaf = p.hg.querySelector('.leaf'); p.far = p.hg.querySelector('.far');
    p.cnt = mk(p.ev, 'abs count', '<b>0</b><span class="mono">opens</span>'); box(p.cnt, 214, 34); p.cnt.style.flexDirection = 'column'; p.cnt.style.alignItems = 'flex-start'; p.cnt.style.gap = '6px'; p.cntN = p.cnt.querySelector('b');
    p.note = mk(p.ev, 'abs note', 'Wall too thin · v4 adds a rib'); box(p.note, 4, 192);
    p.small = [p.full.querySelector('.kind'), p.cnt.querySelector('span'), p.note];
    p.crack = mk(p.ph, 'abs', `<svg width="348" height="240"><circle cx="184" cy="122" r="40" fill="none" stroke="${C.tomato}" stroke-width="7" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1" transform="rotate(-80 184 122)"/></svg>`);
    box(p.crack, 0, 0); p.crackC = p.crack.querySelector('circle');
  }
  // lamp: one pin, then 40 stores
  {
    const p = R.pan[1];
    p.map = mk(p.ev, 'map', `<svg width="348" height="168"><g stroke="#DCD1BB" stroke-width="7" stroke-linecap="round" fill="none">
      <path d="M-10 40 L360 22"/><path d="M-10 96 L360 112"/><path d="M-10 150 L360 138"/><path d="M60 -10 L80 180"/><path d="M168 -10 L156 180"/><path d="M262 -10 L282 180"/></g>
      <path d="M-10 128 C 80 100, 140 160, 220 120 S 330 90, 360 100" stroke="rgba(61,123,255,.25)" stroke-width="12" fill="none"/></svg>`);
    p.pins = Array.from({ length: 40 }, (_, j) => {
      const e = mk(p.map, j ? 'pin' : 'pin home');
      const r = j ? 11.5 * Math.sqrt(j) : 0, an = j * 137.508 * Math.PI / 180;
      const x = 174 + r * Math.cos(an) * 1.75, y = 84 + r * Math.sin(an) * 0.95, sz = j ? 14 : 24;
      e.style.left = `${f2(x - sz / 2)}px`; e.style.top = `${f2(y - sz / 2)}px`;
      return e;
    });
    p.cnt = mk(p.ev, 'abs count', '<b>1</b><span class="mono">stores</span>'); box(p.cnt, 4, 182); p.cntN = p.cnt.querySelector('b'); p.cntN.style.fontSize = '44px';
  }
  // foam: 20 blocks, 19 go in the bin
  {
    const p = R.pan[2];
    p.keep = 12;
    p.blocks = Array.from({ length: 20 }, (_, j) => { const e = mk(p.ev, 'foam'); return { e, x: 6 + (j % 5) * 39, y: 12 + Math.floor(j / 5) * 45 }; });
    p.bin = mk(p.ev, 'bin'); box(p.bin, 250, 88);
    p.lid = mk(p.ev, 'lid'); box(p.lid, 244, 72);
    p.cnt = mk(p.ev, 'abs count', '<b>20</b><span class="mono">/ 20</span>'); box(p.cnt, 236, 0); p.cntN = p.cnt.querySelector('b');
    p.cnt.querySelector('b').style.fontSize = '44px';
  }
  // opinion: a bubble that keeps inflating, and the replies it starts
  {
    const p = R.pan[3];
    p.bub = mk(p.ev, 'bubble', esc(BR.opinion.line)); box(p.bub, 24, 40, 300, 124);
    p.replies = BR.opinion.replies.map((txt, k) => { const e = mk(p.ev, 'reply', esc(txt)); box(e, [214, 0, 190][k], [0, 186, 184][k]); return e; });
  }
}

function buildS4() {
  const w = L3.world, po = BR.posts;
  const F = esc(BR.brand.short[0]);
  // left: what a blank prompt makes
  const words = po.slop.text.split(' ').map(wd => { const core = wd.replace(/[^\w'-]/g, ''); return `<span class="w${po.slop.filler.includes(core) ? ' fill' : ''}">${esc(wd)}</span>`; }).join(' ');
  R.slop = mk(w, 'card post onlight', liPost({ logo: F, name: BR.brand.name, time: '1h', body: words, likes: po.slop.reactions, rx: ['like'],
    image: `<div style="position:absolute;inset:0;background:linear-gradient(120deg,#C9C2F7,#9FD8F2 60%,#F5C7E0)"></div><span class="abs" style="left:280px;top:85px">${icon('spark', 60, 'rgba(255,255,255,.9)', 2)}</span>` }));
  R.slop.querySelector('.li-logo').style.cssText = 'background:#D9D4C8;color:#8F887A';
  box(R.slop, P4.slop.x, P4.slop.y, P4.slop.w, P4.slop.h); R.slop.style.transformOrigin = '50% 100%';
  R.slopWords = [...R.slop.querySelectorAll('.w')]; R.slopFill = [...R.slop.querySelectorAll('.fill')];
  R.slopRing = mk(R.slop, 'ring'); R.slopRing.style.borderColor = C.tomato; R.slopRing.style.inset = '0'; R.slopRing.style.borderRadius = '12px';
  R.stamp = mk(R.slop, 'stamp', esc(po.slop.stamp)); box(R.stamp, 0, 0); R.stamp.style.transformOrigin = '50% 50%';
  R.slopVeil = mk(R.slop, 'veil'); R.slopVeil.style.background = C.cream;

  // right: an empty slot until the hinge's details fill it
  R.realGhost = mk(w, 'abs', `<span class="li-logo" style="background:rgba(31,111,84,.18);color:rgba(31,111,84,.5)">${F}</span>`);
  box(R.realGhost, P4.real.x, P4.real.y, P4.real.w, P4.real.h); R.realGhost.style.cssText += ';border:3px dashed #CDC3AF;border-radius:12px;background:rgba(255,255,255,.25)';
  // right: what one real detail makes
  const txt = po.real.text, ranges = po.real.details.map(d => { const i0 = txt.indexOf(d); return [i0, i0 + d.length]; });
  let html = '';
  for (let i = 0; i < txt.length; i++) {
    const k = ranges.findIndex(r => r[0] === i); if (k >= 0) html += `<span class="hl" data-k="${k}">`;
    html += `<span class="c">${txt[i] === ' ' ? ' ' : esc(txt[i])}</span>`;
    if (ranges.some(r => r[1] - 1 === i)) html += '</span>';
  }
  R.real = mk(w, 'card post onlight', liPost({ logo: F, name: BR.brand.name, time: 'Now', likes: '', rx: ['like', 'celebrate', 'love'],
    body: `${html}<i class="caret abs" style="left:0;top:0;height:32px"></i>`,
    image: `<img src="${BR.inputs[0].photo}" alt="${esc(BR.inputs[0].photoAlt)}">` }));
  box(R.real, P4.real.x, P4.real.y, P4.real.w, P4.real.h); R.real.style.transformOrigin = '50% 100%';
  R.realChars = [...R.real.querySelectorAll('.c')]; R.realHl = [...R.real.querySelectorAll('.hl')]; R.realCaret = R.real.querySelector('.caret');
  R.realBody = R.real.querySelector('.body'); R.realReact = R.real.querySelector('.n-like');
  R.realCm = R.real.querySelector('.n-cm'); R.realRp = R.real.querySelector('.n-rp'); R.realRx = [...R.real.querySelectorAll('.li-rx svg')];
  R.realRanges = ranges;
  R.realRing = mk(R.real, 'ring'); R.realRing.style.borderColor = C.forest; R.realRing.style.inset = '0'; R.realRing.style.borderRadius = '12px';
  R.chips = po.real.details.map(d => mk(w, 'chip', esc(d)));
  R.plinth = mk(w, 'abs plinth', esc(po.real.plinth)); box(R.plinth, 0, 0);

  // the meter between them
  const arc = (a0, a1, col) => { const p = a => [120 * Math.cos(a * Math.PI / 180), 120 * Math.sin(a * Math.PI / 180)]; const [x0, y0] = p(a0), [x1, y1] = p(a1); return `<path d="M${f2(x0)} ${f2(y0)} A120 120 0 0 1 ${f2(x1)} ${f2(y1)}" stroke="${col}" stroke-width="26" fill="none"/>`; };
  R.meter = mk(w, 'abs meter', `<svg width="300" height="170" viewBox="-150 -150 300 170">${arc(180, 238, C.tomato)}${arc(242, 298, C.sun)}${arc(302, 360, C.forest)}
    <g class="needle"><path d="M-7 0 L0 -104 L7 0 Z" fill="#141413"/><circle r="15" fill="#141413"/><circle r="5" fill="#fff"/></g></svg><div class="lab" style="top:178px">${esc(BR.meter)}</div>`);
  box(R.meter, P4.meter.x - 150, P4.meter.y - 150); R.meter.style.transformOrigin = '150px 150px';
  R.needle = R.meter.querySelector('.needle'); R.meterLab = R.meter.querySelector('.lab');
  R.meterLab.style.left = '-10px';
}

function buildHud() {
  R.hud = mk(stage, 'abs'); R.hud.style.inset = '0'; R.hud.style.pointerEvents = 'none';
  R.clock = mk(R.hud, 'abs clock', `<svg width="34" height="34" viewBox="-17 -17 34 34"><circle r="13" stroke="#2C313D" stroke-width="5" fill="none"/><circle class="arc" r="13" stroke="${C.sun}" stroke-width="5" fill="none" pathLength="100" stroke-dasharray="0 100" transform="rotate(-90)"/></svg><b>00:00</b><span>/ ${esc(BR.track.length)}</span>`);
  box(R.clock, 1620, 38); R.clockArc = R.clock.querySelector('.arc'); R.clockN = R.clock.querySelector('b');
}

function focusP(t, i) {
  const a = win(t, K.ev[i], 0.35), b = i < 3 ? win(t, K.ev[i + 1], 0.35) : win(t, K.clear, 0.3);
  return a * (1 - b);
}
function cam3(t) {
  const fs = [0, 1, 2, 3].map(i => focusP(t, i)), any = Math.min(1, fs.reduce((a, b) => a + b, 0));
  const fx = any > 0.001 ? fs.reduce((a, f, i) => a + f * (PX(i) + 190), 0) / fs.reduce((a, b) => a + b, 0) : 960;
  const c = { x: 960 + 0.07 * (fx - 960) * any + 6 * Math.sin(t * 0.4), y: 540 + 4 * Math.sin(t * 0.37), s: 1 + 0.02 * any, rx: 0 };
  c.s *= lerp(1.05, 1, E.out(win(t, K.dive + 1.1, 0.9)));
  c.s *= lerp(1, 0.95, E.io(win(t, K.on - 0.05, 0.6)));
  return c;
}

function seekS3(t) {
  const shown = t >= K.dive + 0.95;
  op(L3.L, shown ? E.out(win(t, K.dive + 0.95, 0.15)) : 0);
  if (!shown) return;
  const c = cam3(t);
  camera(L3, c);
  moveBlobs(R.blobs3, t, c, { x: 960, y: 540 }); moveBlobs(R.blobsB3, t, c, { x: 960, y: 540 });
  tf(R.dots3, `translate(${f2((-(c.x - 960) * 0.5 * c.s + t * 6) % 40)}px,${f2((-(c.y - 540) * 0.5 * c.s + t * 3) % 40)}px)`);
  const clear = K.clear;

  // the prompt: typed, struck, shoved off by the panels; in S04 it comes back and makes the generic post
  {
    const sp = spring(win(t, K.askIn, 0.55)), sh = E.in(win(t, K.start2 + 0.12, 0.5)), rt = E.out(win(t, clear + 0.2, 0.65));
    const str = BR.blankPrompt, n = Math.floor(str.length * win(t, K.dont + 0.2, 0.85));
    R.askPt.textContent = str.slice(0, n); op(R.askPh, n ? 0 : 1);
    R.askCaret.style.opacity = (t < K.prompt || (t > clear && Math.floor(t / 0.5) % 2 === 0)) && (n < str.length || Math.floor(t / 0.5) % 2 === 0) ? '1' : '0';
    R.askStrike.style.width = `${f2(K.askLineW * E.io(win(t, K.prompt, 0.35)) * (1 - rt))}px`;
    R.askPt.style.color = t >= K.prompt + 0.2 && rt < 0.5 ? '#A3A199' : '#141413';
    const press = 0.07 * (bump(t, K.pblank + 0.3, 0.25) + bump(t, K.ai, 0.25));
    tf(R.askGen, `scale(${f4(1 - press)})`); op(R.askGl, 1 - rt);
    let x, y, s, rot;
    if (t < clear) { x = -1750 * sh; y = 50 * (1 - sp) + 90 * sh; s = 0.92 + 0.08 * sp; rot = -18 * sh; }
    else { x = lerp(-1750, P4.slop.x - ASK.x, rt); y = lerp(90, 200 - ASK.y, rt); s = lerp(1, P4.slop.w / ASK.w, rt); rot = lerp(-18, 0, rt); }
    tf(R.ask, `translate(${f2(x)}px,${f2(y)}px) rotate(${f2(rot)}deg) scale(${f4(s)})`);
    op(R.ask, E.out(win(t, K.askIn, 0.2)) * (t < clear ? 1 - win(sh, 0.8, 0.2) : win(rt, 0, 0.15)));
  }

  // the head and the tally
  {
    const hi = E.out(win(t, K.start2 + 0.25, 0.45)), ho = E.in(win(t, clear, 0.4));
    tf(R.head3, `translateY(${f2(-30 * (1 - hi) - 120 * ho)}px)`); op(R.head3, hi * (1 - ho));
    tf(R.tally, `translateY(${f2(-30 * (1 - hi) - 120 * ho)}px) scale(${f4(1 + 0.18 * K.done.reduce((a, d) => a + bump(t, d, 0.3), 0))})`); op(R.tally, hi * (1 - ho));
    box(R.tally, PX(3) + 380 - K.tallyW, 112);
    const prog = K.done.reduce((a, d) => a + E.out(win(t, d, 0.4)), 0);
    R.tallyArc.setAttribute('stroke-dasharray', `${f2(25 * prog)} 100`);
    R.tallyN.textContent = String(K.done.filter(d => t >= d).length);
  }
  // January: the axis draws, the four days drop on it and tie to their panels
  {
    const ax = E.io(win(t, K.really, 0.5)), ao = E.in(win(t, clear, 0.4));
    tf(R.axis, `translateY(${f2(160 * ao)}px) scaleX(${f4(ax)})`); op(R.axis, ax > 0 ? 1 - ao : 0);
    [R.axisL, R.axisR].forEach(e => { op(e, E.out(win(t, K.really + 0.3, 0.3)) * (1 - ao)); tf(e, `translateY(${f2(160 * ao)}px)`); });
    R.markers.forEach((e, i) => { const p = win(t, K.really + 0.3 + i * 0.13, 0.5); tf(e, `translateY(${f2(-40 * (1 - spring(p)) + 160 * ao)}px)`); op(e, E.out(win(p, 0, 0.2)) * (1 - ao)); });
    R.connEls.forEach((e, i) => { e.setAttribute('stroke-dashoffset', f4(1 - E.io(win(t, K.really + 0.45 + i * 0.13, 0.45)))); });
    op(R.conns, 1 - win(t, clear - 0.05, 0.2));
  }

  // the panels
  const any = Math.min(1, [0, 1, 2, 3].reduce((a, i) => a + focusP(t, i), 0));
  R.pan.forEach((p, i) => {
    const f = focusP(t, i), inP = E.out(win(t, K.start2 + 0.02 + i * 0.07, 0.6));
    let cx = PX(i) + 190 + 1500 * (1 - inP) + shake(t, i === 0 ? K.snapped : -9, 0.4, 12), cy = PY + 280 - 16 * f, s = 1 + 0.09 * f, rot = 0;
    if (i > 0) { const d = E.in(win(t, clear + (i - 1) * 0.07, 0.55)); cy += 1150 * d; rot = (i % 2 ? 16 : -12) * d; }
    else {
      const m = E.io(win(t, clear + 0.1, 0.7)); cx = lerp(cx, P4.mini.x + 190 * P4.mini.s, m); cy = lerp(cy, P4.mini.y + 280 * P4.mini.s, m); s = lerp(s, P4.mini.s, m);
      // shrunk to a thumbnail: its small words go, the photo and the 400 stay
      for (const e of p.small) op(e, (e === p.note ? E.out(win(t, K.testing, 0.3)) : 1) * (1 - E.out(win(t, clear + 0.1, 0.35))));
    }
    tf(p.el, `translate(${f2(cx - 190 * s)}px,${f2(cy - 280 * s)}px) rotate(${f2(rot)}deg) scale(${f4(s)})`);
    op(p.el, inP > 0 ? 1 : 0);
    op(p.veil, 0.45 * clamp(any - f) * (1 - win(t, clear, 0.3)));
    const fp = win(t, K.ev[i], 0.5);
    tf(p.empty, `perspective(1400px) rotateY(${f2(fp < 0.4 ? 90 * E.in(fp / 0.4) : 90)}deg)`); op(p.empty, fp < 0.4 ? 1 : 0);
    tf(p.full, `perspective(1400px) rotateY(${f2(fp < 0.4 ? -90 : -90 * (1 - spring((fp - 0.4) / 0.6)))}deg)`); op(p.full, fp >= 0.4 ? 1 : 0);
    const dp = win(t, K.really + 0.3 + i * 0.13, 0.4);
    tf(p.date, `scale(${f4(lerp(1.7, 1, E.out5(dp)))}) rotate(${f2(lerp(-10, 3, E.out(dp)))}deg)`); op(p.date, E.out(win(dp, 0, 0.15)) * (1 - win(t, clear, 0.2)));
  });
  seekEvents(t);
  seekS4(t);

  // the clock: station 1's five minutes
  const ci = E.out(win(t, K.dive + 1.2, 0.4)), work = 300 * clamp((t - (K.dive + 1.1)) / (K.end - (K.dive + 1.1)));
  op(R.clock, ci); tf(R.clock, `translateY(${f2(-24 * (1 - ci))}px)`);
  R.clockN.textContent = mmss(work); R.clockArc.setAttribute('stroke-dasharray', `${f2(100 * work / 1800)} 100`);
}

function seekEvents(t) {
  // hinge
  {
    const p = R.pan[0], a = K.hinge + 0.05, d = K.snapped - a, ph = win(t, a, d);
    p.cntN.textContent = String(Math.round(400 * E.out(ph)));
    p.cntN.style.color = t >= K.snapped ? C.tomato : '#141413';
    const ang = -42 + 42 * Math.cos(ph * Math.PI * 2 * 7);
    p.leaf.setAttribute('transform', `rotate(${f2(ang)} 92 89)`);
    const fall = E.in2(win(t, K.snapped, 0.7));
    p.far.setAttribute('transform', `translate(${f2(24 * fall)} ${f2(160 * fall)}) rotate(${f2(120 * fall)} 118 89)`);
    p.far.style.opacity = f2(1 - win(t, K.snapped + 0.45, 0.25));
    op(p.flash, t >= K.snapped ? 0.6 * (1 - E.out(win(t, K.snapped, 0.45))) : 0);
    p.crackC.setAttribute('stroke-dashoffset', f4(1 - E.out(win(t, K.snapped + 0.05, 0.45))));
    tf(p.cnt, `scale(${f4(1 + 0.2 * bump(t, K.snapped, 0.3))})`);
  }
  // lamp
  {
    const p = R.pan[1];
    let n = 0;
    p.pins.forEach((e, j) => {
      const a = j ? K.forty + (j - 1) * 0.016 : K.lamp, q = win(t, a, j ? 0.3 : 0.5);
      tf(e, j ? `scale(${f4(spring(q))})` : `translateY(${f2(-36 * (1 - spring(q)))}px)`);
      op(e, j ? (q > 0 ? 1 : 0) : E.out(win(q, 0, 0.2)));
      if (t >= a + 0.05) n++;
    });
    p.cntN.textContent = String(Math.max(1, n));
    op(p.cnt, E.out(win(t, K.lamp, 0.3)));
    tf(p.cnt, `scale(${f4(1 + 0.15 * bump(t, K.stores, 0.35))})`);
  }
  // foam
  {
    const p = R.pan[2], order = p.blocks.map((_, j) => j).filter(j => j !== p.keep);
    let gone = 0;
    const bx = 250 + 43 - 15, by = 70;
    p.blocks.forEach((b, j) => {
      const dp = win(t, K.foam + j * 0.018, 0.45);
      let x = b.x, y = b.y - 70 * (1 - spring(dp)), s = 1, o = E.out(win(dp, 0, 0.2));
      const oi = order.indexOf(j);
      if (oi >= 0) {
        const q = win(t, K.bench + oi * 0.024, 0.36);
        if (q > 0) { x = lerp(b.x, bx, E.io(q)); y = lerp(b.y, by, q) - 80 * Math.sin(Math.PI * q); s = lerp(1, 0.6, q); o *= 1 - win(q, 0.85, 0.15); }
        if (q >= 0.9) gone++;
      } else {
        const k = E.out(win(t, K.bench + 0.5, 0.35));
        y -= 8 * k; b.e.style.borderColor = k > 0.5 ? C.sun : '#D4C673'; b.e.style.boxShadow = k > 0.5 ? `0 0 0 3px ${C.sun}` : 'none';
      }
      tf(b.e, `translate(${f2(x)}px,${f2(y)}px) scale(${f4(s)})`); op(b.e, o);
    });
    const lidOpen = win(t, K.bench - 0.1, 0.15) * (1 - win(t, K.bench + 0.024 * 18 + 0.36, 0.2));
    tf(p.lid, `rotate(${f2(-38 * lidOpen + 3 * Math.sin(t * 30) * lidOpen)}deg)`);
    tf(p.bin, `scaleY(${f4(1 + 0.04 * Math.sin(t * 30) * lidOpen)})`); p.bin.style.transformOrigin = '50% 100%';
    p.cntN.textContent = String(20 - gone);
    p.cntN.style.color = gone >= 19 ? C.forest : '#141413';
    op(p.cnt, E.out(win(t, K.foam + 0.2, 0.3)));
  }
  // opinion
  {
    const p = R.pan[3], sp = spring(win(t, K.opinion, 0.6), 4.5, 9);
    const pump = 0.08 * (bump(t, K.cant, 0.3) + bump(t, K.stop, 0.3) + bump(t, K.arguing, 0.3) + bump(t, K.about, 0.3)) + 0.06 * win(t, K.cant, 1.2);
    tf(p.bub, `scale(${f4((0.2 + 0.8 * sp) * (1 + pump))}) rotate(${f2(2 * Math.sin(t * 7) * win(t, K.cant, 0.4))}deg)`);
    op(p.bub, E.out(win(t, K.opinion, 0.15)));
    p.replies.forEach((e, k) => { const q = win(t, [K.stop, K.arguing, K.about][k], 0.45); tf(e, `scale(${f4(spring(q))}) rotate(${[-6, 5, -3][k]}deg)`); op(e, q > 0 ? 1 : 0); });
  }
}

function seekS4(t) {
  const clear = K.clear;
  // the meter
  const mi = spring(win(t, K.ai + 0.3, 0.6));
  tf(R.meter, `scale(${f4(mi)})`); op(R.meter, win(t, K.ai + 0.3, 0.1));
  const ang = 3 * Math.sin(t * 3.1) - 64 * spring(win(t, K.fake + 0.1, 0.8), 4, 10) + 128 * spring(win(t, K.every4, 0.9), 3.6, 9);
  R.needle.setAttribute('transform', `rotate(${f2(ang)})`);

  // left: the blank prompt's post
  {
    const g = E.out(win(t, K.ai + 0.2, 0.5));
    const droop = E.out(win(t, K.stand, 0.6));
    R.slop.style.clipPath = `inset(0 0 ${f2(100 * (1 - g))}% 0 round 12px)`;
    tf(R.slop, `translateY(${f2(-40 * (1 - g) + 26 * droop)}px) rotate(${f2(-3 * droop)}deg)`);
    op(R.slop, g > 0 ? 1 : 0);
    R.slopWords.forEach((e, j) => { const q = E.out(win(t, K.ai + 0.4 + j * 0.04, 0.25)); op(e, q); });
    R.slopFill.forEach((e, k) => { const q = E.out(win(t, K.fake + k * 0.18, 0.3)); e.style.backgroundSize = `${f2(100 * q)}% 0.16em`; e.style.color = q > 0.5 ? C.tomato : '#141413'; });
    op(R.slopRing, E.out(win(t, K.fake, 0.3)) * (1 - win(t, K.every4, 0.3)));
    const sp = win(t, K.nothing4, 0.35);
    box(R.stamp, 310 - K.stampW / 2, 352);
    tf(R.stamp, `scale(${f4(lerp(2.2, 1, E.out5(sp)))}) rotate(${f2(-14 + 6 * E.out(sp))}deg)`); op(R.stamp, E.out(win(t, K.nothing4, 0.07)));
    op(R.slopVeil, 0.3 * droop);
  }
  // right: the real post types itself from the hinge's details, then stands on one
  {
    const gi = E.out(win(t, K.ai + 0.35, 0.4)), go = win(t, K.these + 0.3, 0.3);
    op(R.realGhost, gi * (1 - go)); tf(R.realGhost, `scale(${f4(0.96 + 0.04 * spring(win(t, K.ai + 0.35, 0.6)))})`);
    const g = E.out(win(t, K.these + 0.15, 0.5));
    const lift = -28 * E.out(win(t, K.real + 0.36, 0.33)), land = 48 * E.in2(win(t, K.stand - 0.12, 0.14));
    const squash = 1 - 0.035 * bump(t, K.stand + 0.02, 0.28);
    R.real.style.clipPath = `inset(0 0 ${f2(100 * (1 - g))}% 0 round 12px)`;
    tf(R.real, `translateY(${f2(-40 * (1 - g) + lift + land)}px) scaleY(${f4(squash)})`);
    op(R.real, g > 0 ? 1 : 0);
    const len = R.realChars.length, nf = len * win(t, K.typeA, K.typeD), n = Math.floor(nf);
    R.realChars.forEach((e, i) => { e.style.opacity = i < n ? '1' : '0'; });
    const cp = K.charPos[Math.max(0, n - 1)];
    if (cp) { R.realCaret.style.left = `${f2(n ? cp.x + cp.w : cp.x)}px`; R.realCaret.style.top = `${f2(cp.y + 2)}px`; }
    R.realCaret.style.opacity = (n > 0 && n < len) || (t > K.typeA - 0.3 && Math.floor(t / 0.5) % 2 === 0 && t < K.real) ? '1' : '0';
    R.realHl.forEach((e, k) => { const [i0, i1] = R.realRanges[k]; e.style.backgroundSize = `${f2(100 * clamp((nf - i0) / (i1 - i0)))}% 100%`; });
    op(R.realRing, E.out(win(t, K.every4 + 0.2, 0.3)));
    // LinkedIn shows no number until there is one, and the reaction stack fills as reactions come in
    const rq = E.out(win(t, K.every4 + 0.1, 2.3)), likes = Math.round(BR.posts.real.reactions * rq);
    const cm = Math.round(19 * E.out(win(t, K.every4 + 0.5, 2.0))), rp = Math.round(7 * E.out(win(t, K.every4 + 0.8, 1.8)));
    R.realReact.textContent = likes ? String(likes) : ''; R.realCm.textContent = cm ? String(cm) : ''; R.realRp.textContent = rp ? String(rp) : '';
    R.realRx.forEach((e, k) => op(e, likes && rq >= [0, 0.15, 0.4][k] ? 1 : 0));
  }
  // the details: out of the hinge panel, then into the post as they are typed
  R.chips.forEach((e, k) => {
    const a = K.these + k * 0.12, pop = E.out(win(t, a, 0.45)), spot = { x: 1388, y: 96 + k * 76 };
    const from = { x: P4.mini.x + 95 - K.chipW[k] / 2, y: P4.mini.y + 140 };
    let x = lerp(from.x, spot.x, pop), y = lerp(from.y, spot.y, pop) - 50 * Math.sin(Math.PI * pop), s = lerp(0.4, 1, spring(win(t, a, 0.5)));
    const ta = K.detT[k], fl = E.io(win(t, ta - 0.38, 0.38)), to = K.hlRect[k];
    if (fl > 0) { x = lerp(spot.x, to.x, fl); y = lerp(spot.y, to.y, fl) - 60 * Math.sin(Math.PI * fl); s = lerp(1, to.h / 46, fl); }
    tf(e, `translate(${f2(x)}px,${f2(y)}px) scale(${f4(s)})`);
    op(e, win(t, a, 0.1) * (1 - win(t, ta, 0.12)));
  });
  // the detail becomes the plinth the post stands on
  {
    const m = E.io(win(t, K.real, 0.55)), r0 = K.hlRect[0], r1 = P4.plinth;
    box(R.plinth, lerp(r0.x, r1.x, m), lerp(r0.y, r1.y, m) + 60 * Math.sin(Math.PI * m), lerp(r0.w, r1.w, m), lerp(r0.h, r1.h, m));
    R.plinth.style.fontSize = `${f2(lerp(30, 30, m))}px`;
    tf(R.plinth, `scaleY(${f4(1 - 0.06 * bump(t, K.stand + 0.02, 0.28))})`); R.plinth.style.transformOrigin = '50% 100%';
    op(R.plinth, t >= K.real ? 1 : 0);
  }
}

// ── keys ──
function keys() {
  const a = 'one-post', b = 'four-in', c = 'capture', d = 'real-detail';
  Object.assign(K, {
    minEnd: TE(a, 'minutes'), one: T(a, '1'), li: T(a, 'linkedin'), post: T(a, 'post'), that: T(a, 'that'), studio: T(a, 'design'),
    founder: T(a, 'founder'), last: T(a, 'last'), month: T(a, 'month'), eleven: T(a, '11'), blank: T(a, 'blank'), draft: T(a, 'draft'),
    weeks: T(a, 'weeks'), posted: T(a, 'posted'),
    here: T(b, 'heres'), system: T(b, 'system'), replaced: T(b, 'replaced'), four: T(b, '4'), in: T(b, 'in'), p24: T(b, '24'), t30: T(b, '30'),
    st4: T(b, '4', 2), left: T(b, 'left'), same: T(b, 'same'), every: T(b, 'every'), month2: T(b, 'month'),
    station: T(c, 'station'), dont: T(c, 'dont'), pblank: T(c, 'blank'), prompt: T(c, 'prompt'), start2: T(c, 'start', 2), really: T(c, 'really'),
    hinge: T(c, 'hinge'), snapped: T(c, 'snapped'), testing: T(c, 'testing'), clients: T(c, 'clients'), lamp: T(c, 'lamp'), forty: T(c, '40'),
    stores: T(c, 'stores'), foam: T(c, 'foam'), bench: T(c, 'bench'), and: T(c, 'and'), opinion: T(c, 'opinion'), cant: T(c, 'cant'),
    stop: T(c, 'stop'), arguing: T(c, 'arguing'), about: T(c, 'about'),
    ai: T(d, 'ai'), fake: T(d, 'fake'), nothing4: T(d, 'nothing'), these: T(d, 'these'), something: T(d, 'something'), every4: T(d, 'every'),
    real: T(d, 'real'), stand: T(d, 'stand'), on: T(d, 'on'),
  });
  K.pull = K.month + 0.02;               // the camera pulls back from the stopwatch on "month"
  K.brIn = K.pull + 0.25;                // the browser slides in with its first tab
  K.stampT = DEAD_ROWS.map((_, k) => K.weeks + k * 0.36);
  K.dive = K.station;
  K.askIn = K.dive + 1.0;
  K.flips = [K.every, K.every + 0.55];
  K.ev = [K.hinge - 0.12, K.clients - 0.1, K.foam - 0.12, K.and];
  K.done = [K.testing + 0.2, K.stores + 0.45, K.bench + 0.65, K.about + 0.15];
  K.clear = S(c).end - 0.2;
  K.typeA = K.something - 0.15; K.typeD = 1.55;
  K.end = S(d).end;
  EVENTS = [
    { t: 0, kind: 'tick', label: 'stopwatch starts' }, { t: K.minEnd, kind: 'snap', label: 'stopwatch stops (ding)' },
    { t: K.li, kind: 'snap', label: 'one post drops' }, ...K.stampT.map(x => ({ t: x, kind: 'snap', label: 'week stamped 0' })),
    { t: K.here, kind: 'whoosh', label: 'iris to the machine' }, { t: K.four, kind: 'snap', label: '4 photos in' }, { t: K.p24, kind: 'tick', label: '24 posts pour out' },
    { t: K.left, kind: 'whoosh', label: 'the run, left to right' }, ...K.flips.map(x => ({ t: x, kind: 'tick', label: 'month flips' })),
    { t: K.dive, kind: 'whoosh', label: 'dive into chamber 1' }, { t: K.start2, kind: 'whoosh', label: 'prompt shoved off' },
    { t: K.snapped, kind: 'snap', label: 'hinge snaps' }, { t: K.forty, kind: 'tick', label: '40 pins' }, { t: K.bench, kind: 'tick', label: '19 blocks binned' },
    { t: K.opinion, kind: 'snap', label: 'bubble inflates' }, { t: K.nothing4, kind: 'snap', label: 'stamp' }, { t: K.every4, kind: 'whoosh', label: 'meter swings' },
    { t: K.stand, kind: 'snap', label: 'post lands on its detail' },
  ].sort((x, y) => x.t - y.t);
}

function measure() {
  K.plateW = R.plate.offsetWidth;
  K.timerW = R.timer.offsetWidth; K.mflapW = R.mflap.offsetWidth;
  K.tallyW = R.tally.offsetWidth;
  K.askLineW = R.askPt.parentElement.offsetWidth;
  R.askPt.textContent = BR.blankPrompt; K.askLineW = Math.min(K.askLineW, R.askPt.offsetWidth + 8); R.askPt.textContent = '';
  K.stampW = R.stamp.offsetWidth;
  K.chipW = R.chips.map(e => e.offsetWidth);
  // where each character of the real post sits (the caret follows them), and the details' rects in world px
  K.charPos = R.realChars.map(e => ({ x: e.offsetLeft, y: e.offsetTop, w: e.offsetWidth }));
  const bx = P4.real.x + R.realBody.offsetLeft, by = P4.real.y + R.realBody.offsetTop;
  K.hlRect = R.realHl.map(e => ({ x: bx + e.offsetLeft - 4, y: by + e.offsetTop, w: e.offsetWidth + 8, h: e.offsetHeight }));
  K.detT = R.realRanges.map(([i0]) => K.typeA + K.typeD * i0 / R.realChars.length);
}

// ── seek ──
function seek(t) {
  seekS1(t);
  seekS2(t);
  seekS3(t);
  if (t < K.dive + 0.95) op(R.clock, 0);
  // film grain: a new offset every frame
  const fr = Math.floor(t * 30);
  R.grain.style.backgroundPosition = `${Math.floor(hash(fr) * 240)}px ${Math.floor(hash(fr + 17) * 240)}px`;
  R.grain.style.opacity = t < K.here + 0.4 ? '0.2' : t < K.dive + 1 ? '0.14' : '0.12';
}

// ── boot ──
function build() {
  Object.assign(C, BR.look);
  L1 = layer('l1', C.ink); buildS1();
  R.sunDisc = mk(stage, 'abs sundisc');
  L2 = layer('l2', C.forest); buildS2();
  L3 = layer('l3', C.cream); buildS3(); buildS4();
  buildHud();
  R.grain = mk(stage); R.grain.id = 'grain'; R.grain.style.backgroundImage = NOISE;
}
async function load() {
  const get = f => fetch(f, { cache: 'no-store' }).then(r => { if (!r.ok) throw new Error(`${f}: ${r.status}`); return r.json(); });
  [BR, TL] = await Promise.all([get('brand.json'), get('timeline.json')]);
  keys();
  build();
  await Promise.all([
    document.fonts.load('800 200px Inter'), document.fonts.load('600 30px Inter'), document.fonts.load('400 24px Inter'), document.fonts.load('500 24px Inter'), document.fonts.load('700 24px Inter'),
    document.fonts.load('600 30px "JetBrains Mono"'), document.fonts.load('400 18px "JetBrains Mono"'), document.fonts.load('700 18px "JetBrains Mono"'),
  ]);
  await document.fonts.ready;
  await Promise.all([...document.images].map(i => i.decode().catch(() => {})));
  measure();
  seek(0);
}
const ready = load();
window.__stage = {
  get duration() { return K.end ?? 0; },
  ready,
  seek: t => seek(Math.max(0, t)),
  events: () => EVENTS.slice(),
};
ready.then(() => {
  const q = new URLSearchParams(location.search);
  if (q.has('t')) seek(Number(q.get('t')));
  if (q.has('play')) { const t0 = performance.now() - Number(q.get('t') ?? 0) * 1000; const loop = () => { seek((performance.now() - t0) / 1000 % K.end); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
}).catch(e => { document.body.innerHTML = `<pre style="padding:40px;font:20px monospace;color:#FF5A36;background:#fff">${esc(e.stack || e)}</pre>`; console.error(e); });
