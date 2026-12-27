// The v4 stage for "Schedule a Month of Content in 30 Minutes" (pilot: S01–S05, 0–42.4 s), built on 2026-12-17 to
// ../script-v4.md (an accounting firm; ideas, calendar, writing, scheduling). Same contract as ../stage-rework: every
// element's state is a pure function of t. seek(t) writes it; nothing animates by itself, so any frame renders alone
// and in any order. Copy comes from brand.json; every event is keyed to a spoken word in timeline.json (T / TE).
//
// Three fields, joined by a shape, never a cut:
//   ink (the problem)    S01: a full working day; social media is squeezed into its last half hour, runs over to
//                             1h 05m for one post; the day shrinks into January, where three weeks are stamped 0.
//   forest (the result)  S02: an iris opens on Buffer's February: 24 posts land on Tue/Wed/Thu, get tags and times;
//                             28 of 30 minutes.
//                        S03: Okafor & Lind's LinkedIn page; the four steps on a 30-minute track, each with its tool.
//   cream (the work)     S04: the camera dives into step 1. A blank doc is crossed out; Gmail's Sent folder; four
//                             client questions are highlighted and lift out as posts.
//                        S05: two more columns open: a story (a receipt that adds up to $9,000) and a reminder
//                             (Mar 15); the columns fill 4, 4, 4 and the ring closes on 12.

import {
  BF, GMF, GM_NAV, LI_BLUE, bufferFrame, bufferMark, chanChip, docsPage, fbLogo, gmailFrame, gmailLogo, gptLogo,
  inLogo, li20, liCompany, lucide, sheetsLogo,
} from './platforms.js';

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
const money = v => `$${Math.round(v).toLocaleString('en-US')}`;

// ── time: words ──
let TL, BR;
const bare = w => w.toLowerCase().replace(/[^a-z0-9é]/g, '');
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
let L1, L2, L3, L4, EVENTS = [];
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
/** Places el (transform-origin 0 0) so that its box goes from rect a to rect b, uniform scale, along an arc. */
function flight(el, a, b, p, lift = 0) {
  const x = lerp(a.x, b.x, p), y = lerp(a.y, b.y, p) - lift * Math.sin(Math.PI * p), s = Math.exp(lerp(Math.log(a.s), Math.log(b.s), p));
  tf(el, `translate(${f2(x)}px,${f2(y)}px) scale(${f4(s)})`);
}

// ════════════════════════════════════════ S01: the working day (ink) ════════════════════════════════════════
const DAY = { x: 220, y: 360, w: 1480, h: 380 };
const HX = h => 70 + (h - 9) * 128;              // an hour's x inside the day card: 9 AM → 70, 7 PM → 1350
const TR = { y: 126, h: 176 };                     // the day's track inside the card
const CAL = { x: 645, y: 255, w: 630, h: 570 };
const DEAD_ROWS = [2, 3, 4];
const calRowY = r => 124 + r * 78;
const hm = h => { const tm = Math.round(h * 60), hh = Math.floor(tm / 60), mm = tm % 60; return `${((hh + 11) % 12) + 1}:${String(mm).padStart(2, '0')} ${hh < 12 ? 'AM' : 'PM'}`; };
const hourLabel = h => (h < 12 ? `${h} AM` : h === 12 ? '12 PM' : `${h - 12} PM`);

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

  // January, behind the day: it shows when the day shrinks into its 6th
  const cal = BR.before.calendar, first = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].indexOf(cal.firstWeekday);
  K.first = first;
  R.cal = mk(w, 'card cal ondark'); box(R.cal, CAL.x, CAL.y, CAL.w, CAL.h);
  mk(R.cal, 'ch', esc(cal.month));
  ['M', 'T', 'W', 'T', 'F', 'S', 'S'].forEach((d, c) => box(mk(R.cal, 'wd mono', d), 24 + c * 62, 92));
  box(mk(R.cal, 'wd mono', 'POSTS'), 478, 92, 128);
  R.hatch = DEAD_ROWS.map(r => { const e = mk(R.cal, 'hatch'); box(e, 18, calRowY(r) - 4, 7 * 62 + 12, 70); return e; });
  const rows = Math.floor((cal.days - 1 + first) / 7) + 1;
  R.cells = [];
  for (let d = 1; d <= cal.days; d++) {
    const idx = d - 1 + first, r = Math.floor(idx / 7), c = idx % 7;
    const e = mk(R.cal, 'd', String(d)); box(e, 24 + c * 62, calRowY(r));
    R.cells.push({ e, r, d });
  }
  const pd = cal.posted[0], pi = pd - 1 + first;
  K.cellR = Math.floor(pi / 7); K.cellC = pi % 7;
  K.cellLocal = { x: 24 + K.cellC * 62 + 31, y: calRowY(K.cellR) + 31 };
  K.cellScreen = { x: CAL.x + K.cellLocal.x, y: CAL.y + K.cellLocal.y };
  R.calDot = mk(R.cal, 'd p', String(pd)); box(R.calDot, 24 + K.cellC * 62, calRowY(K.cellR));
  R.calPc = [];
  for (let r = 0; r < rows; r++) {
    const n = cal.posted.filter(d => Math.floor((d - 1 + first) / 7) === r).length;
    const e = mk(R.cal, 'pc', n ? `<span class="pill">${n}</span>` : '<span class="z">0</span>'); box(e, 478, calRowY(r));
    R.calPc.push({ e, n });
  }
  R.stamps = DEAD_ROWS.map(r => { const e = mk(R.cal, 'stamp0', '0'); box(e, 504, calRowY(r) - 7); return e; });
  mk(R.cal, 'foot', `<span class="mono">POSTS IN ${esc(cal.month.split(' ')[0].toUpperCase())}</span><b>${cal.posted.length}</b>`);
  R.cal.style.transformOrigin = `${K.cellLocal.x}px ${K.cellLocal.y}px`;

  // the day: its blocks, the leftover half hour, the line that marks now
  const D = BR.day;
  R.day = mk(w, 'card day ondark'); box(R.day, DAY.x, DAY.y, DAY.w, DAY.h); R.day.style.transformOrigin = '50% 50%';
  box(mk(R.day, 'dh', esc(D.title)), 40, 28);
  box(mk(R.day, 'dtrack'), HX(9), TR.y, HX(D.end) - HX(9), TR.h);
  R.over = mk(R.day, 'dover'); box(R.over, HX(D.end), TR.y, HX(D.spentTo) - HX(D.end), TR.h);
  R.endLine = mk(R.day, 'dend'); box(R.endLine, HX(D.end) - 2, TR.y - 12, 4, TR.h + 24);
  for (let h = 9; h <= 19; h++) box(mk(R.day, `druler mono${h === D.end ? ' end' : ''}`, hourLabel(h)), HX(h), TR.y + TR.h + 16);
  R.blocks = D.blocks.map(([s, e, label, col]) => { const el = mk(R.day, 'dblk', esc(label)); box(el, HX(s) + 3, TR.y + 6, (e - s) * 128 - 6, TR.h - 12); el.style.background = col; return el; });
  R.soc = mk(R.day, 'dsoc', `${inLogo(34)}${fbLogo(34)}`);
  R.now = mk(R.day, 'dnow', '<i class="dot"></i><span class="lab mono"></span>'); R.nowLab = R.now.querySelector('.lab');
  box(R.now, 0, TR.y - 10, null, TR.h + 16);
  R.read = mk(R.day, 'dread', `${lucide('timer', 50, C.tomato, 2.6)}<b class="mono">0h 00m</b>`); R.readB = R.read.querySelector('b');

  // the one post it makes
  R.mini = mk(R.day, 'card minipost sys', `<span class="mlogo"></span>
    <i style="left:62px;top:18px;width:86px;height:10px;border-radius:5px;background:rgba(0,0,0,.55)"></i>
    <i style="left:62px;top:36px;width:52px;height:8px;border-radius:4px;background:rgba(0,0,0,.2)"></i>
    <span class="inl">${inLogo(28)}</span>
    <i style="left:14px;top:66px;width:196px;height:10px;border-radius:5px;background:rgba(0,0,0,.16)"></i>
    <i style="left:14px;top:86px;width:160px;height:10px;border-radius:5px;background:rgba(0,0,0,.16)"></i>
    <i style="left:14px;top:106px;width:118px;height:10px;border-radius:5px;background:rgba(0,0,0,.16)"></i>
    <span class="likes">${li20('like', 26, 'rgba(0,0,0,.6)')}<b>0</b></span>`);
  box(R.mini, 880, -160, 230, 172); R.mini.style.transformOrigin = '50% 100%';
  R.mini.style.boxShadow = '0 2px 6px rgba(0,0,0,.35), 0 30px 60px -20px rgba(0,0,0,.7)';
  R.likes = R.mini.querySelector('.likes b');
}

function cam1(t) {
  const c = { x: 960 + 6 * Math.sin(t * 0.5), y: 540 + 4 * Math.sin(t * 0.4), s: lerp(1.03, 1, E.out(win(t, 0, 2.5))) * lerp(1, 1.05, E.io(win(t, K.pull + 0.5, 2.2))), rx: 0 };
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
  const D = BR.day;

  // the day fills with work, block by block, while "now" runs from 9 AM to the last half hour
  R.blocks.forEach((b, k) => {
    const a = 0.25 + k * 0.2, p = win(t, a, 0.55);
    tf(b, `translateY(${f2(-36 * (1 - spring(p)))}px) scale(${f4(0.9 + 0.1 * spring(p))})`);
    op(b, E.out(win(t, a, 0.15)));
  });
  const run1 = E.io(win(t, 0.3, K.left - 0.3)), run2 = E.io(win(t, K.an, 0.6));
  const nowH = lerp(lerp(9, D.gap, run1), D.spentTo, run2);
  tf(R.now, `translateX(${f2(HX(nowH) - 1.5)}px)`);
  R.nowLab.textContent = hm(nowH);
  op(R.now, E.out(win(t, 0.2, 0.3)));

  // social media arrives, and gets whatever is left: it is squeezed into the last half hour
  {
    const gx = HX(D.gap) + 3, gy = TR.y + 6, gw = HX(D.end) - HX(D.gap) - 6, gh = TR.h - 12;
    const fl = { x: gx + gw / 2 - 95, y: -96, w: 190, h: 84 };
    const pIn = spring(win(t, K.social - 0.05, 0.6));
    const pSq = spring(win(t, K.whatever + 0.15, 0.75), 5.6, 9.5);
    const pSt = E.io(win(t, K.an, 0.6));
    const wSq = lerp(fl.w, gw, pSq), hSq = lerp(fl.h, gh, pSq);
    const x = lerp(fl.x, gx, pSq), y = lerp(fl.y - 24 * (1 - pIn), gy, pSq);
    const wv = wSq + (HX(D.spentTo) - HX(D.gap) - 6 - gw) * pSt;
    box(R.soc, x, y, wv, hSq);
    tf(R.soc, `scale(${f4(0.7 + 0.3 * pIn)})`);
    R.soc.style.transformOrigin = '50% 100%';
    op(R.soc, E.out(win(t, K.social - 0.05, 0.2)));
    // past 6 PM: the overrun shows as hatching, the day's end line flashes
    const over = clamp((HX(lerp(D.gap, D.spentTo, pSt)) - HX(D.end)) / (HX(D.spentTo) - HX(D.end)));
    R.over.style.clipPath = `inset(0 ${f2(100 - 100 * over)}% 0 0)`; op(R.over, over > 0.01 ? 1 : 0);
    R.endLine.style.background = t > K.an + 0.15 && t < K.an + 0.55 ? C.tomato : '#141413';
  }
  // an hour (and five minutes) on one post
  {
    const m = 65 * E.io(win(t, K.an, 0.6));
    R.readB.textContent = `${Math.floor(m / 60)}h ${String(Math.floor(m % 60)).padStart(2, '0')}m`;
    op(R.read, E.out(win(t, K.an - 0.1, 0.2)));
    tf(R.read, `scale(${f4((0.85 + 0.15 * spring(win(t, K.an - 0.1, 0.5))) * (1 + 0.08 * bump(t, K.an + 0.6, 0.3)))})`);
    const dp = win(t, K.post - 0.12, 0.6);
    tf(R.mini, `translateY(${f2(-60 * (1 - spring(dp)))}px) scale(${f4(0.85 + 0.15 * spring(dp))})`);
    op(R.mini, E.out(win(t, K.post - 0.12, 0.15)));
    R.likes.textContent = String([K.post + 0.25, K.post + 0.45].filter(a => t >= a).length);
  }

  // then nothing for weeks: the day shrinks into January's 6th, three empty weeks are stamped 0
  const p = win(t, K.pull, 0.8), pe = E.io4(p);
  {
    const D0 = { x: DAY.x + DAY.w / 2, y: DAY.y + DAY.h / 2 }, s = Math.exp(lerp(0, Math.log(0.045), pe));
    tf(R.day, `translate(${f2((K.cellScreen.x - D0.x) * pe)}px,${f2((K.cellScreen.y - D0.y) * pe)}px) scale(${f4(s * (0.97 + 0.03 * spring(win(t, 0, 0.6))))})`);
    op(R.day, E.out(win(t, 0, 0.25)) * (1 - win(p, 0.68, 0.3)));
    R.day.style.zIndex = '5';
  }
  {
    tf(R.cal, `scale(${f4(lerp(1.3, 1, E.out(p)))}) translate(${f2(shake(t, K.stampT[0], 0.3, 7) + shake(t, K.stampT[1], 0.3, 7) + shake(t, K.stampT[2], 0.3, 7))}px,0)`);
    op(R.cal, E.out(win(p, 0.12, 0.45)));
    const dp = win(t, K.pull + 0.6, 0.45);
    tf(R.calDot, `scale(${f4(spring(dp) * (1 + 0.25 * bump(t, K.pull + 0.6, 0.35)))})`); op(R.calDot, dp > 0 ? 1 : 0);
    R.calPc.forEach((c, r) => {
      if (c.n) { op(c.e, E.out(win(t, K.pull + 0.75, 0.2))); tf(c.e, `scale(${f4(spring(win(t, K.pull + 0.75, 0.4)))})`); }
      else { const k = DEAD_ROWS.indexOf(r); op(c.e, k >= 0 ? 1 - win(t, K.stampT[k], 0.05) : 1); }
    });
    R.cells.forEach(cl => { const k = DEAD_ROWS.indexOf(cl.r); cl.e.style.color = k >= 0 && t >= K.stampT[k] - 0.05 ? '#B8B4AA' : '#141413'; });
    R.hatch.forEach((h, k) => { const q = E.out(win(t, K.stampT[k] - 0.18, 0.25)); h.style.clipPath = `inset(0 ${f2(100 - 100 * q)}% 0 0)`; op(h, q > 0 ? 1 : 0); });
    R.stamps.forEach((s, k) => {
      const q = win(t, K.stampT[k], 0.35);
      tf(s, `scale(${f4(lerp(2.1, 1, E.out5(q)))}) rotate(${f2(-16 + 8 * E.out(q))}deg)`);
      op(s, E.out(win(t, K.stampT[k], 0.07)));
    });
  }
}

// ════════════════════════════════════════ S02 + S03: Buffer, the firm and the steps (forest) ═════════════════
const BW = { x: 160, y: 205, w: BF.w, h: BF.h };
const TK = { x0: 240, y: 534, h: 236, ppm: 48 };   // the 30-minute track: 48 px a minute, 0:00 at x 240
const LC = { x: 320, y: 60, w: 1280, h: 420, drop: 210 };
let POSTS = [], STEPS = [];

function buildS2() {
  const w = L2.world, a = L2.amb;
  R.rings2 = mk(a, 'abs', `<svg width="1920" height="1080">${[560, 700, 840, 980].map((r, i) => `<circle class="rg" cx="960" cy="560" r="${r}" fill="none" stroke="rgba(255,255,255,${(0.07 - i * 0.012).toFixed(3)})" stroke-width="2" stroke-dasharray="${4 + i * 2} ${16 + i * 6}"/>`).join('')}</svg>`);
  box(R.rings2, 0, 0, 1920, 1080); R.ringEls = [...R.rings2.querySelectorAll('.rg')];
  R.blobs2 = blobs(L2.fore, [
    { x: 1750, y: 120, r: 420, c: 'rgba(255,197,61,.08)', ax: 70, ay: 40, f: 0.29, ph: 1, par: 0.4 },
    { x: 160, y: 980, r: 460, c: 'rgba(120,220,180,.09)', ax: 60, ay: 50, f: 0.33, ph: 3, par: 0.5 },
  ]);
  R.blobsB2 = blobs(a, [{ x: 960, y: 560, r: 760, c: 'rgba(60,160,120,.35)', ax: 40, ay: 20, f: 0.2, ph: 0, par: 0.1 }]);

  // the module's title
  R.title = mk(w, 'abs title', BR.title.split(' ').map(x => `<span>${esc(x)}&nbsp;</span>`).join(''));
  box(R.title, BW.x, 86); R.titleWords = [...R.title.querySelectorAll('span')];

  // Buffer's Publish calendar for February, and the 24 posts it ends up with
  const B = BR.buffer;
  R.bw = mk(w, 'bf onforest', bufferFrame({ org: BR.brand.short, month: B.month, days: B.days, firstCol: B.firstCol }));
  box(R.bw, BW.x, BW.y, BW.w, BW.h); R.bw.style.transformOrigin = '50% 0';
  R.bfNums = [...R.bw.querySelectorAll('.bf-dn')];
  const cells = Object.fromEntries([...R.bw.querySelectorAll('.bf-cell')].map(e => [e.dataset.d, e]));
  const KIND = BR.kinds;
  POSTS = [];
  for (let d = 1; d <= B.days; d++) {
    const col = (d - 1 + B.firstCol) % 7, kind = B.kindOf[String(col)];
    if (!kind) continue;
    const wk = Math.floor((d - 1 + B.firstCol) / 7), text = BR.ideas[kind][wk];
    ['li', 'fb'].forEach((ch, j) => {
      const e = mk(cells[d], 'bf-post', `<div class="r1">${chanChip(ch, 22)}<span class="tm"><span class="dr">Draft</span><span class="sc">${esc(B.time)}</span></span><i class="tag"></i></div><div class="tx">${esc(text)}</div>`);
      e.style.top = `${32 + j * 60}px`;
      const tag = e.querySelector('.tag'); tag.style.background = KIND[kind].colour;
      POSTS.push({ e, tag, dr: e.querySelector('.dr'), sc: e.querySelector('.sc') });
    });
  }
  // the count and the clock, pinned to the window's corner
  R.b24 = mk(w, 'badge24', `<b>0</b><span>${chanChip('li', 26)}${chanChip('fb', 26)}</span>`); box(R.b24, 1615, 48); R.b24N = R.b24.querySelector('b');
  R.timer = mk(w, 'timer', `<svg width="150" height="150" viewBox="-75 -75 150 150"><circle r="60" fill="none" stroke="#2C313D" stroke-width="12"/><circle class="arc" r="60" fill="none" stroke="${C.sun}" stroke-width="12" stroke-linecap="round" pathLength="100" stroke-dasharray="0 100" transform="rotate(-90)"/><line x1="0" y1="-74" x2="0" y2="-46" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg><b>0</b><span>of 30 min</span>`);
  box(R.timer, 1445, 48); R.timerArc = R.timer.querySelector('.arc'); R.timerN = R.timer.querySelector('b');
}

function buildS3() {
  const w = L2.world, b = BR.brand;
  // Okafor & Lind's LinkedIn page
  R.lc = mk(w, 'lc onforest sys', liCompany({ logo: esc(b.logo), name: b.name, tagline: b.tagline, meta: b.meta }));
  box(R.lc, LC.x, LC.y, LC.w, LC.h); R.lcLogo = R.lc.querySelector('.lc-logo');
  R.flap = mk(R.lc, 'abs flap', b.month.split('').map(ch => `<i class="${ch === ' ' ? 'sp' : ''}"></i>`).join(''));
  R.flapTiles = [...R.flap.querySelectorAll('i')].map((e, i) => ({ e, ch: b.month[i] }));

  // the four steps on a 30-minute track, each as wide as its minutes
  const LOGO = { gmail: gmailLogo(66), sheets: sheetsLogo(46), chatgpt: gptLogo(60), buffer: bufferMark(58) };
  let m0 = 0;
  STEPS = BR.steps.map((st, i) => {
    const x = TK.x0 + m0 * TK.ppm, wd = st.minutes * TK.ppm - 12;
    const el = mk(w, 'step'); box(el, x, TK.y, wd, TK.h);
    const slot = mk(el, 'slot');
    const face = mk(el, 'face', `<i class="band" style="background:${st.colour}"></i><span class="num mono">${i + 1}</span><span class="logo">${LOGO[st.tool]}</span><span class="nm">${esc(st.name)}</span><span class="mn mono">${st.minutes} min</span>`);
    const o = { el, slot, face, logo: face.querySelector('.logo'), nm: face.querySelector('.nm'), mn: face.querySelector('.mn'), num: face.querySelector('.num'), x, w: wd, m0, m1: m0 + st.minutes };
    m0 += st.minutes;
    return o;
  });
  K.usedMin = m0;
  R.spare = mk(w, 'spare'); box(R.spare, TK.x0 + m0 * TK.ppm, TK.y, (BR.promise.minutes - m0) * TK.ppm - 12, TK.h);
  const by = TK.y + TK.h + 26;
  R.rbar = mk(w, 'rbar', '<i class="fill"></i>'); box(R.rbar, TK.x0, by, BR.promise.minutes * TK.ppm - 12, 14); R.rfill = R.rbar.querySelector('.fill');
  const mark = (m, align) => { const e = mk(w, 'rmark mono', `${m}:00`); const x = TK.x0 + m * TK.ppm - (align === 'r' ? 12 : 0); box(e, x, by + 26); tf(e, align === 'c' ? 'translateX(-50%)' : align === 'r' ? 'translateX(-100%)' : 'none'); return e; };
  R.rm0 = mark(0, 'l');
  R.rmEnd = mark(BR.promise.minutes, 'r');
  STEPS.forEach(s => { s.mark = mark(s.m1, 'r'); });
}

function cam2(t) {
  const base = { x: 960 + 8 * Math.sin(t * 0.4), y: 540 + 5 * Math.sin(t * 0.33), s: lerp(1.1, 1, E.out(win(t, K.here, 1.3))), rx: 0 };
  const p = E.io4(win(t, K.dive, 1.1));
  if (p <= 0) return base;
  const s0 = STEPS[0], tgt = { x: s0.x + s0.w / 2, y: TK.y + TK.h / 2 }, s1 = 6.4;
  const s = Math.exp(lerp(Math.log(base.s), Math.log(s1), p));
  const Sx = lerp(W / 2 + (tgt.x - base.x) * base.s, W / 2, p), Sy = lerp(H / 2 + (tgt.y - base.y) * base.s, H / 2, p);
  return { x: tgt.x - (Sx - W / 2) / s, y: tgt.y - (Sy - H / 2) / s, s, rx: 0 };
}

function seekS2(t) {
  const r1 = 1160 * E.io(win(t, K.here, 0.72)), r2 = 1160 * E.io(win(t, K.here + 0.11, 0.72));
  if (r1 > 0.5 && r2 < 1159) { op(R.sunDisc, 1); box(R.sunDisc, 960 - r1, 560 - r1, 2 * r1, 2 * r1); } else op(R.sunDisc, 0);
  const shown = r2 > 0.5 && t < K.l3 + 0.4;
  op(L2.L, shown ? 1 : 0);
  if (!shown) return;
  L2.L.style.clipPath = r2 >= 1159 ? 'none' : `circle(${f2(r2)}px at 960px 560px)`;
  const c = cam2(t);
  camera(L2, c);
  moveBlobs(R.blobs2, t, c, { x: 960, y: 540 }); moveBlobs(R.blobsB2, t, c, { x: 960, y: 540 });
  R.ringEls.forEach((e, i) => e.setAttribute('transform', `rotate(${f2((i % 2 ? -1 : 1) * t * (4 + i * 1.5))} 960 560)`));

  // S02 leaves as the firm comes in
  const out = E.in2(win(t, K.out2, 0.55));
  // the title, word by word, held until the firm comes in
  R.titleWords.forEach((e, i) => {
    const p = win(t, K.way + 0.05 + i * 0.06, 0.5), q = win(t, K.out2 + i * 0.03, 0.4);
    tf(e, `translateY(${f2(34 * (1 - E.out(p)) - 60 * E.in2(q))}px)`); op(e, E.out(p) * (1 - q));
  });
  // the window rises, February's days appear
  {
    const p = spring(win(t, K.here + 0.3, 0.8));
    tf(R.bw, `translateY(${f2(140 * (1 - p) + 300 * out)}px) scale(${f4((0.94 + 0.06 * p) * (1 - 0.1 * out))})`);
    op(R.bw, E.out(win(t, K.here + 0.3, 0.3)) * (1 - out));
    R.bfNums.forEach((e, i) => { const r = Math.floor(i / 7), cc = i % 7, q = win(t, K.whole + r * 0.09 + cc * 0.025, 0.3); op(e, E.out(q)); tf(e, `translateY(${f2(8 * (1 - E.out(q)))}px)`); });
  }
  // 24 posts land, get their tags (planned) and their times (scheduled)
  let n = 0;
  POSTS.forEach((pp, k) => {
    const a = K.p24 + k * 0.045, q = win(t, a, 0.5);
    if (t >= a) n++;
    tf(pp.e, `scale(${f4((0.55 + 0.45 * spring(q)) * (1 + 0.08 * bump(t, K.scheduled + k * 0.02, 0.3)))})`); op(pp.e, E.out(win(t, a, 0.12)));
    const tg = E.out(win(t, K.planned + k * 0.02, 0.3));
    tf(pp.tag, `scaleX(${f4(tg)})`); pp.tag.style.transformOrigin = '100% 50%'; op(pp.tag, tg);
    const sc = win(t, K.scheduled + k * 0.02, 0.2);
    op(pp.dr, 1 - sc); op(pp.sc, sc);
  });
  {
    const p = win(t, K.p24 - 0.05, 0.6);
    R.b24N.textContent = String(n);
    tf(R.b24, `scale(${f4(spring(p) * (1 + 0.06 * bump(t, K.p24 + (n - 1) * 0.045, 0.12)) * (1 - out))})`); op(R.b24, (p > 0 ? 1 : 0) * (1 - out));
    const tp = E.io(win(t, K.under, K.t30 + 0.6 - K.under));
    R.timerArc.setAttribute('stroke-dasharray', `${f2(100 * tp * K.usedMin / BR.promise.minutes)} 100`);
    R.timerN.textContent = String(Math.round(K.usedMin * tp));
    const qp = win(t, K.under - 0.15, 0.6);
    tf(R.timer, `scale(${f4(spring(qp) * (1 + 0.08 * bump(t, K.t30 + 0.6, 0.3)) * (1 - out))})`); op(R.timer, (qp > 0 ? 1 : 0) * (1 - out));
  }
  seekS3(t);
}

function seekS3(t) {
  // the firm's LinkedIn page rises, then makes room for the steps
  {
    const p = spring(win(t, K.well - 0.05, 0.8)), up = E.io(win(t, K.four - 0.2, 0.6));
    tf(R.lc, `translateY(${f2(LC.drop * (1 - up) + 320 * (1 - p))}px) scale(${f4(0.95 + 0.05 * p)})`);
    op(R.lc, E.out(win(t, K.well - 0.05, 0.3)));
    tf(R.lcLogo, `scale(${f4(1 + 0.12 * bump(t, K.accounting - 0.05, 0.4))})`);
    const fp = spring(win(t, K.feb - 0.12, 0.5));
    box(R.flap, LC.w - 40 - K.flapW, 46);
    tf(R.flap, `scale(${f4(fp)})`); R.flap.style.transformOrigin = '100% 50%'; op(R.flap, fp > 0.01 ? 1 : 0);
    R.flapTiles.forEach((f, i) => { f.e.textContent = flapChar(t, K.feb, i, '–', f.ch); });
  }
  // four steps along 30 minutes: the slots, then each step lands on its word
  const at = [K.sIdeas, K.sCal, K.sWrite, K.sSched];
  const dv = win(t, K.dive, 0.45);
  STEPS.forEach((s, i) => {
    const sl = win(t, K.four + i * 0.06, 0.3);
    op(s.slot, E.out(sl) * (1 - win(t, at[i], 0.2))); tf(s.slot, `scale(${f4(0.92 + 0.08 * E.out(sl))})`);
    const fp = win(t, at[i] - 0.08, 0.6);
    tf(s.face, `scaleY(${f4(spring(fp))})`); op(s.face, fp > 0 ? 1 : 0);
    const lp = win(t, at[i] + 0.05, 0.5);
    tf(s.logo, `scale(${f4(spring(lp) * (1 + 0.15 * bump(t, at[i] + 0.05, 0.35)))})`);
    const inner = i === 0 ? 1 - dv : 1;
    op(s.logo, (lp > 0 ? 1 : 0) * inner); op(s.nm, E.out(win(t, at[i] + 0.1, 0.25)) * inner); op(s.mn, E.out(win(t, at[i] + 0.15, 0.25)) * inner); op(s.num, E.out(win(t, at[i] + 0.1, 0.25)) * inner);
    op(s.mark, E.out(win(t, at[i] + 0.2, 0.3)));
  });
  op(R.spare, E.out(win(t, K.four + 0.3, 0.3)));
  op(R.rbar, E.out(win(t, K.four, 0.3))); op(R.rm0, E.out(win(t, K.four, 0.3))); op(R.rmEnd, E.out(win(t, K.four + 0.3, 0.3)));
  let fillM = 0;
  STEPS.forEach((s, i) => { fillM = lerp(fillM, s.m1, E.out(win(t, at[i], 0.4))); });
  R.rfill.style.width = `${f2(100 * fillM / BR.promise.minutes)}%`;
}

// ════════════════════════════════════════ S04 + S05: the work (cream) ════════════════════════════════════════
const DOC = { x: 620, y: 200, w: 680, h: 640 };
const GM = { x: 210, y: 150, w: GMF.w, h: GMF.h };
const GRID = [{ x: 400, y: 300 }, { x: 980, y: 300 }, { x: 400, y: 560 }, { x: 980, y: 560 }];
const COL = k => ({ x: 200 + k * 520, y: 150, w: 480, h: 862 });
const SLOT = (k, i) => ({ x: COL(k).x + 17, y: 216 + i * 202, s: 0.826 });
const KINDS = ['tip', 'story', 'reminder'];
const SH = { x: 420, y: 210, w: 1080, h: 600 };
const RH = { x: 560, y: 240 };
let TIPS = [], ROWS = [], INROWS = [], COLS = [], LATE = [];

function ideaCard(parent, kind, text) {
  const K2 = BR.kinds[kind];
  const e = mk(parent, 'idea onlight sys', `<i class="bar" style="background:${K2.colour}"></i>
    <div class="hd"><span class="lg">${esc(BR.brand.logo)}</span><b>${esc(BR.brand.short)}</b><span class="pill" style="background:${K2.soft};color:${K2.dark}">${esc(K2.label)}</span></div>
    <div class="bd">${esc(text)}</div>
    <div class="ft">${chanChip('li', 34)}${chanChip('fb', 34)}</div>`);
  return { e, hd: e.querySelector('.hd'), bd: e.querySelector('.bd'), ft: e.querySelector('.ft') };
}

function buildS4() {
  const w = L3.world;
  R.blobs3 = blobs(L3.fore, [
    { x: 1780, y: 180, r: 420, c: 'rgba(255,197,61,.10)', ax: 60, ay: 40, f: 0.27, ph: 1, par: 0.4 },
    { x: 140, y: 960, r: 440, c: 'rgba(61,123,255,.06)', ax: 50, ay: 40, f: 0.31, ph: 2, par: 0.5 },
  ]);
  // "don't invent them": a blank page, crossed out
  R.doc = mk(w, 'abs'); box(R.doc, DOC.x, DOC.y, DOC.w, DOC.h); R.doc.style.transformOrigin = '50% 50%';
  const d = mk(R.doc, 'docs onlight'); box(d, 0, 0, DOC.w, DOC.h); d.style.position = 'absolute';
  d.innerHTML = docsPage(BR.blankDoc.title, BR.blankDoc.line);
  R.docCaret = d.querySelector('.d-caret'); if (R.docCaret) R.docCaret.className = 'caret';
  R.x = mk(R.doc, 'xmark', `<svg width="440" height="440" viewBox="0 0 440 440"><path class="a" d="M60 60 L380 380" stroke="${C.tomato}" stroke-width="34" stroke-linecap="round" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1" fill="none"/><path class="b" d="M380 60 L60 380" stroke="${C.tomato}" stroke-width="34" stroke-linecap="round" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1" fill="none"/></svg>`);
  box(R.x, DOC.w / 2 - 220, DOC.h / 2 - 200); R.xa = R.x.querySelector('.a'); R.xb = R.x.querySelector('.b');

  // Gmail: the inbox, then the Sent folder with this month's answers
  const G = BR.gmail;
  R.gm = mk(w, 'gm onlight', gmailFrame({ inboxCount: G.inboxCount, range: G.range })); box(R.gm, GM.x, GM.y, GM.w, GM.h);
  R.gmSel = R.gm.querySelector('.gm-sel'); R.gmNav = [...R.gm.querySelectorAll('.gm-nav')];
  const list = R.gm.querySelector('.gm-list');
  const row = (r, i, unread) => {
    const e = mk(list, `gm-row${unread ? ' unread' : ''}`, `${lucide('square', 24, '#8E918F')}${lucide('star', 24, '#8E918F')}<span class="gm-who">${esc(r.who)}</span><span class="gm-line"><span class="sj"><i class="hlb"></i><span class="tx">${esc(r.subject)}</span></span><span class="sn"> - ${esc(r.snippet)}</span></span><span class="gm-date">${esc(r.date)}</span>`);
    e.style.top = `${GMF.rowY + i * GMF.rowH}px`;
    const svgs = e.querySelectorAll(':scope > svg'); svgs[0].style.left = '22px'; svgs[1].style.left = '62px';
    return { e, sj: e.querySelector('.sj .tx'), hl: e.querySelector('.hlb'), q: r.q };
  };
  INROWS = G.inbox.map((r, i) => row(r, i, i < 2));
  ROWS = G.sent.map((r, i) => row(r, i, false));

  // the four questions, as the posts they become
  const qrows = ROWS.map((r, i) => ({ ...r, i })).filter(r => r.q);
  TIPS = qrows.map((r, k) => ({ ...ideaCard(w, 'tip', BR.ideas.tip[k]), row: r.i, src: r }));
}

function buildS5() {
  const w = L3.world;
  // the three columns
  COLS = KINDS.map((kind, k) => {
    const c = COL(k), K2 = BR.kinds[kind];
    const e = mk(w, 'col'); box(e, c.x, c.y, c.w, c.h);
    const ol = mk(e, 'ol'); ol.style.borderColor = K2.colour; ol.style.background = 'rgba(255,255,255,.35)';
    const ch = mk(e, 'ch', `<i style="background:${K2.colour}"></i>${{ tip: 'Tips', story: 'Stories', reminder: 'Reminders' }[kind]}`);
    const cn = mk(e, 'cn', '0'); cn.style.background = K2.colour;
    return { e, ol, ch, cn, kind };
  });
  // a veil over the board while a story or a reminder is shown big
  R.veil3 = mk(w, 'abs'); box(R.veil3, -40, -40, W + 80, H + 80); R.veil3.style.background = 'rgba(244,239,230,.8)'; R.veil3.style.zIndex = '40';

  // the story: a café's receipts that add up to $9,000
  const St = BR.story, KS = BR.kinds.story;
  R.sh = mk(w, 'hero onlight'); box(R.sh, 0, 0, SH.w, SH.h); R.sh.style.transformOrigin = '0 0'; R.sh.style.zIndex = '50';
  box(mk(R.sh, 'pill', esc(KS.label)), 40, 34).style.cssText += `;background:${KS.soft};color:${KS.dark}`;
  R.cafe = mk(R.sh, 'cafe', lucide('coffee', 92, KS.colour, 2)); R.cafe.style.background = KS.soft;
  R.who = mk(R.sh, 'who', esc(St.who));
  R.rc = mk(R.sh, 'receipt'); box(R.rc, 560, 96, 470, 410); R.rc.style.transform = 'rotate(-2deg)';
  mk(R.rc, 'rh mono', esc(St.receipt));
  const tick = `<span class="tick">${lucide('check', 20, '#fff', 3.2)}</span>`;
  R.rlines = St.lines.map(([name, amt], i) => { const e = mk(R.rc, 'rl', `${tick}<span>${esc(name)}</span><span class="am mono">${money(amt)}</span>`); e.style.top = `${74 + i * 58}px`; return { e, tick: e.querySelector('.tick') }; });
  const rule = mk(R.rc, 'rule'); rule.style.top = `${74 + St.lines.length * 58 + 22}px`;
  R.rtot = mk(R.rc, 'tot', `${tick}<span>${esc(St.totalLabel)}</span><b>$0</b>`); R.rtot.style.top = `${74 + St.lines.length * 58 + 44}px`;
  R.rtotB = R.rtot.querySelector('b'); R.rtotTick = R.rtot.querySelector('.tick');

  // the reminder: a deadline coming up
  const Rm = BR.reminder, KR = BR.kinds.reminder;
  R.rh = mk(w, 'abs'); box(R.rh, 0, 0); R.rh.style.zIndex = '50'; R.rh.style.transformOrigin = `${RH.x + 160}px ${RH.y + 170}px`;
  R.rhPill = box(mk(R.rh, 'pill', esc(KR.label)), RH.x, RH.y - 70); R.rhPill.style.cssText += `;position:absolute;height:44px;padding:0 20px;border-radius:22px;font-size:24px;font-weight:700;line-height:44px;white-space:nowrap;background:${KR.soft};color:${KR.dark}`;
  R.ring = mk(R.rh, 'abs'); box(R.ring, RH.x - 20, RH.y - 20, 360, 380); R.ring.style.cssText += ';border-radius:40px;border:6px solid #E0A100;transform-origin:50% 50%';
  R.tile = mk(R.rh, 'datetile onlight', `<div class="mt">${esc(Rm.month)}</div><div class="dy">${esc(Rm.day)}</div>`); box(R.tile, RH.x, RH.y); R.tile.style.transformOrigin = '50% 100%';
  R.rwhat = mk(R.rh, 'rwhat', esc(Rm.what)); box(R.rwhat, RH.x + 380, RH.y + 70);
  R.away = mk(R.rh, 'away', `${lucide('calendarClock', 30, KR.dark, 2.4)}${esc(Rm.away)}`); box(R.away, RH.x + 380, RH.y + 136);

  // the rest of each column: three more stories and three more reminders, plus the first of each (from the heroes)
  LATE = [];
  ['story', 'reminder'].forEach((kind, j) => BR.ideas[kind].forEach((text, i) => LATE.push({ ...ideaCard(w, kind, text), kind, col: j + 1, i })));
  // the ring that counts to 12
  R.ring12 = mk(w, 'ring12', `<svg width="132" height="132" viewBox="-66 -66 132 132">${Array.from({ length: 12 }, (_, k) => {
    const a0 = -90 + k * 30 + 2.5, a1 = a0 + 25, r = 56, p = a => [r * Math.cos(a * Math.PI / 180), r * Math.sin(a * Math.PI / 180)];
    const [x0, y0] = p(a0), [x1, y1] = p(a1);
    return `<path d="M${f2(x0)} ${f2(y0)} A${r} ${r} 0 0 1 ${f2(x1)} ${f2(y1)}" fill="none" stroke="#E4DDCF" stroke-width="14" stroke-linecap="butt"/><path class="sg" d="M${f2(x0)} ${f2(y0)} A${r} ${r} 0 0 1 ${f2(x1)} ${f2(y1)}" fill="none" stroke="${BR.kinds[KINDS[Math.floor(k / 4)]].colour}" stroke-width="14" stroke-linecap="butt"/>`;
  }).join('')}</svg><b>0</b>`);
  box(R.ring12, 1650, 18); R.ring12.style.zIndex = '60'; R.ring12.style.transformOrigin = '50% 50%'; R.ringSeg = [...R.ring12.querySelectorAll('.sg')]; R.ring12N = R.ring12.querySelector('b');
}

function buildHud() {
  R.hud = mk(stage); R.hud.id = 'hud';
  R.clock = mk(R.hud, 'clockp', `${lucide('timer', 30, C.sun, 2.4)}<b>00:00</b><span>/ 30:00</span>`); box(R.clock, 200, 34); R.clockB = R.clock.querySelector('b');
  R.clock.style.transformOrigin = '50% 50%';
  R.hbar = mk(R.hud, 'hbar'); box(R.hbar, 460, 57, 900);
  const ppm = 900 / BR.promise.minutes;
  let m0 = 0;
  R.hseg = BR.steps.map(st => {
    const e = mk(R.hbar, '', '<u></u>', 'i'); e.style.left = `${f2(m0 * ppm)}px`; e.style.width = `${f2(st.minutes * ppm - 8)}px`;
    e.style.background = `${st.colour}33`; const u = e.querySelector('u'); u.style.background = st.colour;
    const chk = mk(R.hbar, 'chk', lucide('check', 22, '#fff', 3.4)); chk.style.left = `${f2((m0 + st.minutes) * ppm - 26)}px`; chk.style.background = st.colour;
    const o = { e, u, chk, m0, m1: m0 + st.minutes }; m0 += st.minutes; return o;
  });
}

function cam3(t) {
  // S06 pulls back to show the sheet around the columns; S07 comes back to 1
  const z = E.io(win(t, K.calIn, 1.1)) * (1 - E.io(win(t, K.shOut, 0.9)));
  return { x: 960 + 6 * Math.sin(t * 0.37), y: lerp(540 + 4 * Math.cos(t * 0.31), 501, z), s: lerp(1.06, 1, E.out(win(t, K.l3, 1.4))) * lerp(1, 0.78, z), rx: 0 };
}

/** A tip card's rect on its way: over its Gmail row (as small as the subject), in the 2×2, then in its column. */
function tipRect(k, t) {
  const r = TIPS[k].row, sub = { x: GM.x + GMF.listX + 360 - 30 * 0.75, y: GM.y + GMF.listY + GMF.rowY + r * GMF.rowH + 33 - 134 * 0.75, s: 0.75 };
  const g = { ...GRID[k], s: 1 }, sl = SLOT(0, k);
  const p1 = E.io(win(t, K.lift + k * 0.08, 0.65)), p2 = E.io(win(t, K.toCols + k * 0.07, 0.7));
  return { a: p2 > 0 ? g : sub, b: p2 > 0 ? sl : g, p: p2 > 0 ? p2 : p1, lift: p2 > 0 ? 40 : 90 };
}

function seekS3c(t) {
  const shown = t >= K.l3 - 0.05 && t < K.iris2 + 0.95;
  op(L3.L, shown ? E.out(win(t, K.l3, 0.35)) : 0);
  if (!shown) return;
  const c = cam3(t);
  camera(L3, c);
  moveBlobs(R.blobs3, t, c, { x: 960, y: 540 });

  // S04 · the blank page, crossed out and dropped
  {
    const p = spring(win(t, K.l3 + 0.1, 0.7)), fall = E.in(win(t, K.them, 0.6));
    tf(R.doc, `translate(${f2(-260 * fall + shake(t, K.dont + 0.25, 0.35, 12))}px,${f2(40 * (1 - p) + 760 * fall)}px) rotate(${f2(-14 * fall)}deg) scale(${f4(0.92 + 0.08 * p)})`);
    op(R.doc, E.out(win(t, K.l3, 0.3)) * (1 - win(fall, 0.7, 0.3)));
    if (R.docCaret) R.docCaret.style.opacity = Math.floor((t - K.l3) / 0.45) % 2 === 0 ? '1' : '0';
    R.xa.setAttribute('stroke-dashoffset', f4(1 - E.out(win(t, K.dont - 0.02, 0.2))));
    R.xb.setAttribute('stroke-dashoffset', f4(1 - E.out(win(t, K.dont + 0.14, 0.2))));
  }
  // S04 · Gmail: the window slides in, the Sent folder opens, four questions are marked
  {
    const p = spring(win(t, K.them + 0.2, 0.85)), out = E.in2(win(t, K.lift + 0.25, 0.6));
    tf(R.gm, `translate(${f2(1200 * (1 - p))}px,${f2(140 * out)}px) scale(${f4(1 - 0.06 * out)})`);
    op(R.gm, (p > 0 ? 1 : 0) * (1 - out));
    const sp = E.io(win(t, K.sent - 0.05, 0.3));
    R.gmSel.style.top = `${f2(GMF.navY + 3 * GMF.navH * sp)}px`;
    R.gmNav.forEach((e, i) => e.classList.toggle('on', i === (sp > 0.5 ? 3 : 0)));
    INROWS.forEach((r, i) => { op(r.e, 1 - win(t, K.sent + 0.05, 0.15)); });
    ROWS.forEach((r, i) => {
      const q = win(t, K.sent + 0.18 + i * 0.04, 0.3);
      op(r.e, E.out(q)); tf(r.e, `translateY(${f2(14 * (1 - E.out(q)))}px)`);
    });
    let k = 0;
    ROWS.forEach(r => {
      if (!r.q) return;
      const a = K.pick + k * 0.42, h = E.out(win(t, a, 0.32));
      r.hl.style.width = `${f2(h * (K.sjW[k] + 8))}px`;
      op(r.sj, 1 - 0.75 * win(t, K.lift + k * 0.08, 0.15));
      k++;
    });
  }
  // S04 → S05 · the questions lift out as posts, then go to the Tips column
  TIPS.forEach((c, k) => {
    const fr = tipRect(k, t);
    flight(c.e, fr.a, fr.b, fr.p, fr.lift);
    const shown = win(t, K.lift + k * 0.08, 0.2);
    op(c.e, E.out(shown));
    const ph = E.out(win(t, K.each + k * 0.12, 0.35));
    op(c.hd, ph); op(c.ft, ph);
    tf(c.hd, `translateY(${f2(-10 * (1 - ph))}px)`);
    tf(c.bd, `translateY(${f2(30 * (1 - ph))}px)`);
    c.e.style.zIndex = fr.p < 1 || t < K.toCols ? String(30 + k) : '20';
  });

  // S05 · the columns
  const colIn = [K.toCols - 0.1, K.two - 0.05, K.kinds - 0.05];
  const landed = [0, 0, 0];
  TIPS.forEach((_, k) => { if (t >= K.toCols + k * 0.07 + 0.6) landed[0]++; });
  if (t >= K.storyOut + 0.45) landed[1]++;
  if (t >= K.remOut + 0.45) landed[2]++;
  LATE.forEach(l => { if (l.i > 0 && t >= (l.col === 1 ? K.n4b : K.n4c) + (l.i - 1) * 0.14 + 0.35) landed[l.col]++; });
  COLS.forEach((col, k) => {
    const p = win(t, colIn[k], 0.45);
    op(col.e, E.out(p) * (1 - E.out(win(t, K.calIn, 0.4)))); tf(col.e, `translateY(${f2(24 * (1 - E.out(p)))}px)`);
    col.cn.textContent = String(landed[k]);
    const done = [K.n4a, K.n4b + 0.45, K.n4c + 0.45][k];
    tf(col.cn, `scale(${f4(1 + 0.3 * bump(t, done, 0.35))})`);
    col.ol.style.borderStyle = landed[k] >= 4 && t >= done ? 'solid' : 'dashed';
  });
  // the story, big: a café's receipts, adding up
  {
    const inP = spring(win(t, K.storyIn, 0.7)), outP = E.io(win(t, K.storyOut, 0.55));
    const A = { x: SH.x, y: SH.y + 50 * (1 - inP), s: 0.9 + 0.1 * inP }, sl = SLOT(1, 0);
    flight(R.sh, A, { x: sl.x, y: sl.y, s: (446 / SH.w) }, outP, 30);
    op(R.sh, E.out(win(t, K.storyIn, 0.2)) * (1 - win(outP, 0.55, 0.35)));
    const cp = spring(win(t, K.cafe - 0.1, 0.5));
    tf(R.cafe, `scale(${f4(cp)})`); op(R.cafe, cp > 0 ? 1 : 0);
    op(R.who, E.out(win(t, K.cafe, 0.25))); tf(R.who, `translateY(${f2(16 * (1 - E.out(win(t, K.cafe, 0.3))))}px)`);
    const St = BR.story;
    R.rlines.forEach((l, i) => {
      const a = K.owner + i * 0.22; op(l.e, E.out(win(t, a, 0.2))); tf(l.e, `translateX(${f2(-20 * (1 - E.out(win(t, a, 0.3))))}px)`);
      const tk = spring(win(t, K.missed + i * 0.1, 0.4)); tf(l.tick, `scale(${f4(tk)})`);
    });
    const tot = E.out(win(t, K.nine, K.dollarsE - K.nine));
    R.rtotB.textContent = money(St.total * tot);
    tf(R.rtotB, `scale(${f4(1 + 0.12 * bump(t, K.dollarsE - 0.05, 0.35))})`); R.rtotB.style.transformOrigin = '100% 80%';
    op(R.rtot, E.out(win(t, K.nine - 0.15, 0.2)));
    tf(R.rtotTick, `scale(${f4(spring(win(t, K.deductions, 0.4)))})`);
  }
  // the reminder, big: Mar 15
  {
    const inP = spring(win(t, K.remIn, 0.65)), outP = E.io(win(t, K.remOut, 0.5));
    const sl = SLOT(2, 0), s1 = 0.45;
    const cx = RH.x + 160, cy = RH.y + 170;
    tf(R.rh, `translate(${f2((sl.x + 223 - cx) * outP)}px,${f2((sl.y + 95 - cy) * outP - 60 * (1 - inP))}px) scale(${f4(lerp(1, s1, outP) * (0.9 + 0.1 * inP))})`);
    op(R.rh, E.out(win(t, K.remIn, 0.2)) * (1 - win(outP, 0.5, 0.35)));
    tf(R.tile, `scale(${f4(1 + 0.08 * bump(t, K.deadline - 0.05, 0.35))})`);
    const rp = win(t, K.deadline, 0.7); tf(R.ring, `scale(${f4(1 + 0.25 * E.out(rp))})`); op(R.ring, rp > 0 && rp < 1 ? 1 - rp : 0);
    const wp = E.out(win(t, K.deadline + 0.05, 0.35));
    op(R.rwhat, wp); tf(R.rwhat, `translateX(${f2(-24 * (1 - wp))}px)`);
    const ap = spring(win(t, K.deadline + 0.2, 0.5)); op(R.away, ap > 0 ? 1 : 0); tf(R.away, `scale(${f4(ap)})`); R.away.style.transformOrigin = '0 50%';
  }
  op(R.veil3, E.out(win(t, K.storyIn - 0.1, 0.35)) * (1 - E.out(win(t, K.remOut + 0.15, 0.4))));
  // the rest of the columns: the first story and reminder from their heroes, then three more each
  LATE.forEach(l => {
    const sl = SLOT(l.col, l.i);
    let a, p;
    if (l.i === 0) { a = l.col === 1 ? K.storyOut + 0.3 : K.remOut + 0.3; p = spring(win(t, a, 0.5)); tf(l.e, `translate(${f2(sl.x)}px,${f2(sl.y)}px) scale(${f4(sl.s * (0.9 + 0.1 * p))})`); }
    else { a = (l.col === 1 ? K.n4b : K.n4c) + (l.i - 1) * 0.14; p = spring(win(t, a, 0.55)); tf(l.e, `translate(${f2(sl.x)}px,${f2(sl.y - 90 * (1 - p))}px) scale(${f4(sl.s)})`); }
    op(l.e, E.out(win(t, a, 0.15)));
    l.e.style.zIndex = '20';
  });
  // the ring closes on 12
  {
    const p = spring(win(t, K.toCols, 0.6));
    const n = landed[0] + landed[1] + landed[2];
    const order = [];
    [0, 1, 2].forEach(k => { for (let i = 0; i < 4; i++) order.push(i < landed[k]); });
    R.ringSeg.forEach((s, k) => { s.style.opacity = order[k] ? '1' : '0'; });
    R.ring12N.textContent = String(n);
    tf(R.ring12, `scale(${f4(p * (1 + 0.22 * bump(t, K.twelve - 0.05, 0.45)))})`); op(R.ring12, (p > 0 ? 1 : 0) * (1 - E.out(win(t, K.calIn, 0.35))));
  }
  seekS6(t); seekS7(t); seekS8(t);
}

/** Minutes on the step clock: each step's time runs while its scene does, and stops at 28. */
function clockAt(t) {
  const P = K.clockPts;
  if (t <= P[0][0]) return 0;
  for (let j = 1; j < P.length; j++) if (t < P[j][0]) return lerp(P[j - 1][1], P[j][1], (t - P[j - 1][0]) / (P[j][0] - P[j - 1][0]));
  return P[P.length - 1][1];
}
function seekHud(t) {
  const v = E.out(win(t, K.hud, 0.4));
  op(R.hud, v);
  if (v <= 0) return;
  tf(R.hud, `translateY(${f2(-24 * (1 - v))}px)`);
  const m = clockAt(t), s = Math.round(m * 60);
  setText(R.clockB, `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`);
  tf(R.clock, `scale(${f4(1 + 0.12 * bump(t, K.n28 - 0.05, 0.45))})`);
  R.hseg.forEach((sg, k) => {
    sg.u.style.width = `${f2(100 * clamp((m - sg.m0) / (sg.m1 - sg.m0)))}%`;
    const cp = spring(win(t, K.chkAt[k], 0.45)); tf(sg.chk, `scale(${f4(cp)})`); op(sg.chk, cp > 0 ? 1 : 0);
  });
}

// ════════════════════════════════════════ S06–S08: calendar, writing, the fixes (cream, continued) ══════════════════
// S06 is built around S05's three columns: the sheet's columns B, C and D are the columns the cards already stand in,
// so the cards turn into cells where they are (the camera pulls back to 0.78 to show the sheet around them).
const SG = { x: -10, y: -66, w: 1920, h: 1162, xs: [-10, 40, 180, 700, 1220, 1740, 1910], ys: [120, 150, 206, 408, 610, 812, 1014, 1050] };
const GW = { x: 100, y: 130, w: 1200, h: 880 };
const DG = { x: 1350, y: 140, rowY: 214, rowH: 66, w: 460 };
const LD = { x: 290, y: 320, w: 940, s: 1.1 };
let CARDS = [], DROWS = [], GTEXT = [];
const ORDER12 = [0, 1, 2, 3].flatMap(i => [0, 1, 2].map(k => ({ k, i })));          // calendar order: week by week, Tue → Thu

function buildS6() {
  const w = L3.world, S6 = BR.sheet;
  R.sheet = mk(w, 'sh'); R.sheet.style.zIndex = '5'; R.sheet.style.transformOrigin = '960px 540px';
  box(mk(R.sheet, 'sh-win onlight'), SG.x, SG.y, SG.w, SG.h);
  R.shTop = mk(R.sheet, 'abs');
  box(mk(R.shTop, 'sh-title', `${sheetsLogo(34)}<b>${esc(S6.title)}</b>`), 30, -60);
  box(mk(R.shTop, 'sh-menu', S6.menu.map(m => `<span>${m}</span>`).join('')), 84, -16);
  box(mk(R.shTop, 'sh-share', 'Share'), 1745, -60);
  const tb = mk(R.shTop, 'sh-tb'); box(tb, 10, 20, 1880);
  for (let i = 0; i < 24; i++) box(mk(tb, '', '', 'i'), 34 + i * 54 + (i > 5 ? 26 : 0) + (i > 13 ? 26 : 0), 15);
  R.fx = mk(R.shTop, 'sh-fx', '<span class="nb">B2</span><span class="f">fx</span><span class="v"></span>'); box(R.fx, 10, 78, 1880);
  R.fxNb = R.fx.querySelector('.nb'); R.fxV = R.fx.querySelector('.v');
  box(mk(R.sheet, 'sh-grid'), SG.x, SG.ys[0], SG.w, SG.ys[7] - SG.ys[0]);
  // the cells' colours and dates (behind the cards, which keep their words)
  R.fills = []; R.dates = [];
  [0, 1, 2].forEach(k => [0, 1, 2, 3].forEach(i => {
    const kind = BR.kinds[KINDS[k]], x = SG.xs[k + 2], y = SG.ys[i + 2];
    const f = mk(R.sheet, 'sh-fill', `<i style="background:${kind.colour}"></i>`); box(f, x + 1, y + 1, 518, 200); f.style.background = kind.soft;
    R.fills.push({ e: f, k, i });
    const d = mk(R.sheet, 'sh-date', `${S6.short[k]}, Feb ${S6.dates[k][i]}`); box(d, SLOT(k, i).x + 26, y + 26); d.style.color = kind.dark; d.style.transformOrigin = '0 50%';
    R.dates.push({ e: d, k, i });
  }));
  // grid lines, column letters, row numbers
  R.lines = [];
  SG.xs.slice(1, 6).forEach(x => { const l = mk(R.sheet, 'sh-ln'); box(l, x - 1, SG.ys[0], 2, SG.ys[7] - SG.ys[0]); l.style.transformOrigin = '50% 0'; R.lines.push({ e: l, v: true }); });
  SG.ys.forEach(y => { const l = mk(R.sheet, 'sh-ln'); box(l, SG.x, y - 1, SG.w, 2); l.style.transformOrigin = '0 50%'; R.lines.push({ e: l, v: false }); });
  R.letters = ['A', 'B', 'C', 'D', 'E'].map((L, j) => { const e = mk(R.sheet, 'sh-letter', L); box(e, SG.xs[j + 1] + 1, SG.ys[0] + 1, SG.xs[j + 2] - SG.xs[j + 1] - 2, 28); return e; });
  R.rown = [1, 2, 3, 4, 5, 6].map((n, j) => { const e = mk(R.sheet, 'sh-rown', String(n)); box(e, SG.x + 1, SG.ys[j + 1] + 1, 48, SG.ys[j + 2] - SG.ys[j + 1] - 2); return e; });
  box(mk(R.sheet, 'sh-letter', ''), SG.x + 1, SG.ys[0] + 1, 48, 28);
  // row 1: the days, each with the kind of post it gets; column A: the weeks
  R.heads = S6.days.map((d, k) => {
    const kind = BR.kinds[KINDS[k]];
    const e = mk(R.sheet, 'sh-head', `<span class="d"></span><span class="pill" style="background:${kind.soft};color:${kind.dark}">${esc(kind.label)}</span>`);
    box(e, SG.xs[k + 2], SG.ys[1], 520, 56);
    return { e, d: e.querySelector('.d'), pill: e.querySelector('.pill'), text: d };
  });
  R.weeks = S6.weeks.map(([a, b], i) => { const e = mk(R.sheet, 'sh-week', `<b>${esc(a)}</b>${esc(b)}`); box(e, SG.xs[1], SG.ys[i + 2] + 18, 140); return e; });
  // the active cell, the copied range
  R.shAct = mk(R.sheet, 'sh-sel'); R.shAct.style.background = 'none';
  R.shRange = mk(R.sheet, 'sh-sel'); box(R.shRange, SG.xs[2] - 2, SG.ys[2] - 2, SG.xs[5] - SG.xs[2] + 4, SG.ys[6] - SG.ys[2] + 4); R.shRange.style.transformOrigin = '0 0';
  const rw = SG.xs[5] - SG.xs[2] + 4, rh = SG.ys[6] - SG.ys[2] + 4;
  R.shAnts = mk(R.sheet, 'sh-ants', `<svg width="${rw}" height="${rh}"><rect x="2" y="2" width="${rw - 4}" height="${rh - 4}" fill="none" stroke="#1A73E8" stroke-width="5" stroke-dasharray="18 12"/></svg>`);
  box(R.shAnts, SG.xs[2] - 2, SG.ys[2] - 2); R.antsRect = R.shAnts.querySelector('rect');
  // the sheet tabs, and the chip that counts the days
  R.shTabs = mk(R.sheet, 'sh-tabs', `<span style="margin-left:70px">${lucide('plus', 28, '#444746')}</span>${lucide('menu', 28, '#444746')}
    <span class="sh-tab on"><span class="ck"></span>${esc(S6.tabs[0])}</span><span class="sh-tab">${esc(S6.tabs[1])}</span>`);
  box(R.shTabs, SG.x, SG.ys[7], SG.w, 46); R.shTabs.style.borderRadius = '0 0 22px 22px';
  R.tabCk = R.shTabs.querySelector('.ck'); R.tabCk.innerHTML = lucide('check', 24, '#1E8E3E', 3.2); R.tabCk.style.display = 'inline-flex';
  R.chip12 = mk(R.sheet, 'sh-chip', `<span class="ck">${lucide('check', 32, '#fff', 3.4)}</span><span>12 days</span>`); box(R.chip12, 1290, -62);
  R.chip12Ck = R.chip12.querySelector('.ck');
  CARDS = [...TIPS.map((c, k) => ({ c, k: 0, i: k, hb: t => E.out(win(t, K.each + k * 0.12, 0.35)) })), ...LATE.map(l => ({ c: l, k: l.col, i: l.i, hb: () => 1 }))];
  CARDS.forEach(o => { o.bar = o.c.e.querySelector('.bar'); });
}

function buildS7() {
  const w = L3.world, G = BR.gpt;
  R.gpt = mk(w, 'gpt onlight'); box(R.gpt, GW.x, GW.y, GW.w, GW.h); R.gpt.style.zIndex = '70';
  const side = mk(R.gpt, 'gpt-side');
  box(mk(side, 'abs', gptLogo(34)), 30, 24);
  [['pencil', 'New chat'], ['search', 'Search chats'], ['grid', 'Library']].forEach(([ic, l], i) => box(mk(side, 'gpt-row', `${lucide(ic, 24, '#0D0D0D')}<span>${l}</span>`), 18, 86 + i * 52));
  box(mk(side, 'gpt-sh', 'Chats'), 30, 262);
  G.chats.forEach((c, i) => box(mk(side, `gpt-row${i === 0 ? ' on' : ''}`, `<span>${esc(c)}</span>`), 18, 294 + i * 52));
  mk(R.gpt, 'gpt-top', `ChatGPT${lucide('down', 24, '#8F8F8F')}`);
  const att = `<div class="gpt-att"><span>${sheetsLogo(26)}</span><div class="mini">${ORDER12.map(o => `<i style="background:${BR.kinds[KINDS[o.k]].colour}"></i>`).join('')}</div><div><b>${esc(G.attach[0])}</b><span>${esc(G.attach[1])}</span></div></div>`;
  const view = mk(R.gpt, 'gpt-view');
  R.feed = mk(view, 'gpt-feed');
  R.ubub = mk(R.feed, 'gpt-user', `${att}<div>${esc(G.prompt)}</div>`);
  R.ans = mk(R.feed, 'gpt-ans');
  GTEXT = [];
  const block = (tag, cls, html, text) => { const e = mk(R.ans, cls, html, tag); const tx = text != null ? mk(e, '', '', 'span') : null; GTEXT.push({ e, tx, text: text ?? '' }); return e; };
  G.reply.forEach((r, j) => {
    block('h4', '', '', r.h);
    block('div', 'net', `${chanChip('li', 28)}LinkedIn`, null);
    block('p', '', '', r.li);
    if (r.fb) { block('div', 'net', `${chanChip('fb', 28)}Facebook`, null); block('p', '', '', r.fb); }
  });
  R.copyChip = mk(w, 'abs', att); R.copyChip.style.zIndex = '80'; R.copyChip.style.transformOrigin = '0 0';
  R.copyChip.firstElementChild.style.boxShadow = '0 24px 50px -18px rgba(40,30,10,.45)'; R.copyChip.firstElementChild.style.width = 'max-content'; R.copyChip.firstElementChild.style.margin = '0';
  R.comp = mk(R.gpt, 'gpt-comp');
  R.compAtt = mk(R.comp, 'abs', att); box(R.compAtt, 20, 14);
  R.compTx = mk(R.comp, 'tx', esc(G.prompt));
  R.compPh = mk(R.comp, 'ph', 'Ask anything');
  mk(R.comp, 'plus', lucide('plus', 28, '#0D0D0D'));
  mk(R.comp, 'mic', lucide('mic', 28, '#0D0D0D'));
  R.send = mk(R.comp, 'send', lucide('arrowUp', 26, '#fff', 2.6));
  R.note = mk(w, 'note onlight', `<b>${lucide('sticky', 24, '#8A6300')}${esc(G.note)}</b>${esc(G.prompt)}`); R.note.style.zIndex = '80'; R.note.style.transformOrigin = '0 0';
  // the drafts, two per idea, in calendar order
  R.dg = mk(w, 'dg'); box(R.dg, DG.x, DG.y); R.dg.style.zIndex = '72';
  R.dgH = mk(R.dg, 'dg-h', `<span>Drafts</span><span class="dg-n">0</span><span class="dg-min">${lucide('timer', 24, C.sun, 2.4)}1 min</span>`);
  R.dgN = R.dgH.querySelector('.dg-n'); R.dgMin = R.dgH.querySelector('.dg-min');
  DROWS = ORDER12.map(({ k, i }, r) => {
    const kind = KINDS[k], text = BR.ideas[kind][i];
    const e = mk(R.dg, 'dg-row onlight', `<i style="background:${BR.kinds[kind].colour}"></i>${chanChip('li', 30)}${chanChip('fb', 30)}<span>${esc(text)}</span><b class="ok">${lucide('check', 20, '#fff', 3.4)}</b>`);
    box(e, 0, DG.rowY - DG.y + r * DG.rowH + 0);
    return { e, ok: e.querySelector('.ok'), chips: [...e.querySelectorAll('svg')].slice(0, 2) };
  });
}

function buildS8() {
  const w = L3.world, D = BR.draft, b = BR.brand;
  R.ld = mk(w, 'ld onlight'); box(R.ld, 0, 0); R.ld.style.zIndex = '78';
  R.ld.innerHTML = `<div class="ld-hd"><div class="ld-logo">${esc(b.logo)}</div><div class="ld-name">${esc(b.name)}</div><div class="ld-sub">${esc(D.sub)}</div><div class="ld-draft">Draft</div></div>
    <div class="ld-body"><div class="ld-b b1"><span class="in">${esc(D.hype)}</span></div><div class="ld-b b2"><span class="in">${esc(D.vague)}</span></div><div class="ld-b b2n"><span class="in"></span></div><div class="ld-b b3"><span class="in">${esc(D.cta)}</span></div></div>
    <div class="ld-ft">${[['like', 'Like'], ['comment', 'Comment'], ['repost', 'Repost'], ['send', 'Send']].map(([k, l]) => `<span>${li20(k, 28, 'rgba(0,0,0,.6)')}${l}</span>`).join('')}</div>
    <div class="ld-ok">${lucide('check', 26, '#fff', 3.2)}${esc(D.ready)}</div>`;
  R.b1 = R.ld.querySelector('.b1'); R.b2 = R.ld.querySelector('.b2'); R.b2n = R.ld.querySelector('.b2n'); R.b2nIn = R.b2n.querySelector('.in');
  R.b1In = R.b1.querySelector('.in'); R.b2In = R.b2.querySelector('.in'); R.ldOk = R.ld.querySelector('.ld-ok');
  R.fxs = D.fixes.map((l, k) => { const e = mk(w, 'fx', `<b>${k + 1}</b><span>${esc(l)}</span>`); box(e, 40, 470 + k * 124); e.style.zIndex = '78'; return e; });
  R.ring30 = mk(w, 'ring30', `<svg width="132" height="132" viewBox="-66 -66 132 132"><circle r="54" fill="none" stroke="#2C313D" stroke-width="11"/><circle class="arc" r="54" fill="none" stroke="#C93B3B" stroke-width="11" stroke-linecap="round" pathLength="100" stroke-dasharray="0 100" transform="rotate(-90)"/></svg><b>0:00</b>`);
  box(R.ring30, 92, 300); R.ring30.style.zIndex = '78'; R.ring30Arc = R.ring30.querySelector('.arc'); R.ring30B = R.ring30.querySelector('b');
}

/** HTML for the first n characters of a run of [text, class] segments, with a caret while it types. */
function typed(segs, n, caret) {
  let out = '', left = n;
  for (const [tx, cls] of segs) {
    if (left <= 0) break;
    const part = esc(tx.slice(0, left)); left -= tx.length;
    out += cls ? `<span class="${cls}">${part}</span>` : part;
  }
  return out + (caret ? '<i class="car"></i>' : '');
}
const segLen = segs => segs.reduce((n, [tx]) => n + tx.length, 0);
function setHTML(e, html) { if (e._h !== html) { e.innerHTML = html; e._h = html; } }
function setText(e, text) { if (e._t !== text) { e.textContent = text; e._t = text; } }

function seekS6(t) {
  const shIn = E.out(win(t, K.calIn, 0.6)), out = E.in2(win(t, K.shOut, 0.75)), dx = -2150 * out, gone = 1 - win(out, 0.55, 0.45);
  op(R.sheet, shIn * gone);
  if (shIn <= 0) { CARDS.forEach(o => { o.c.e.style.background = ''; o.c.e.style.boxShadow = ''; op(o.bar, 1); }); return; }
  tf(R.sheet, `translateX(${f2(dx)}px) scale(${f4(lerp(0.97, 1, shIn))})`);
  tf(R.shTop, `translateY(${f2(-50 * (1 - E.out(win(t, K.calIn + 0.15, 0.5))))}px)`);
  R.lines.forEach((l, j) => { const p = E.out(win(t, K.calIn + 0.2 + j * 0.03, 0.45)); tf(l.e, l.v ? `scaleY(${f4(p)})` : `scaleX(${f4(p)})`); });
  const lp = E.out(win(t, K.calIn + 0.3, 0.4));
  R.letters.forEach(e => op(e, lp)); R.rown.forEach(e => op(e, lp));
  R.weeks.forEach((e, i) => { const p = E.out(win(t, K.cal + i * 0.1, 0.35)); op(e, p); tf(e, `translateX(${f2(-20 * (1 - p))}px)`); });
  // each column gets its day as the voice names it; its cards become its cells, one after another
  const morph = (k, i) => E.io(win(t, K.dayAt[k] + 0.15 + i * 0.09, 0.45));
  R.heads.forEach((h, k) => {
    const n = Math.round(h.text.length * win(t, K.dayAt[k] - 0.2, 0.3));
    setText(h.d, h.text.slice(0, n));
    const pp = spring(win(t, K.dayAt[k] + 0.1, 0.45)); op(h.pill, pp > 0 ? 1 : 0); tf(h.pill, `scale(${f4(pp)})`);
  });
  R.fills.forEach(f => { const m = morph(f.k, f.i); op(f.e, m > 0 ? 1 : 0); f.e.style.clipPath = `inset(0 ${f2(100 - 100 * m)}% 0 0)`; });
  R.dates.forEach(d => {
    const m = morph(d.k, d.i), n = ORDER12.findIndex(o => o.k === d.k && o.i === d.i);
    op(d.e, E.out(win(m, 0.4, 0.6)));
    tf(d.e, `scale(${f4(1 + 0.22 * bump(t, K.c12 + n * 0.1, 0.32))})`);
  });
  const chrome = 1 - E.out(win(t, K.calIn + 0.1, 0.35));
  CARDS.forEach(o => {
    const m = morph(o.k, o.i);
    o.c.e.style.background = `rgba(255,255,255,${f4(1 - m)})`;
    o.c.e.style.boxShadow = m >= 1 ? 'none' : `0 1px 2px rgba(70,50,20,${f4(0.08 * (1 - m))}), 0 22px 44px -16px rgba(70,50,20,${f4(0.3 * (1 - m))})`;
    op(o.bar, 1 - m);
    const hb = o.hb(t); op(o.c.hd, hb * chrome); op(o.c.ft, hb * chrome);
    // the cards go with the sheet when it is copied away
    o.c.e.style.transform = `translateX(${f2(dx)}px) ${o.c.e.style.transform}`;
    const oo = o.c.e.style.visibility === 'hidden' ? 0 : parseFloat(o.c.e.style.opacity || '1'); op(o.c.e, oo * gone);
  });
  // the active cell follows the cards as they turn into cells; the formula bar shows its words
  let act = { k: 0, i: 0 };
  ORDER12.slice().sort((a, b) => (K.dayAt[a.k] + a.i * 0.09) - (K.dayAt[b.k] + b.i * 0.09)).forEach(o => { if (t >= K.dayAt[o.k] + 0.15 + o.i * 0.09) act = o; });
  box(R.shAct, SG.xs[act.k + 2] - 2, SG.ys[act.i + 2] - 2, 524, 206);
  op(R.shAct, E.out(win(t, K.calIn + 0.5, 0.3)) * (1 - win(t, K.selIn, 0.2)));
  setText(R.fxNb, `${'BCD'[act.k]}${act.i + 2}`);
  setText(R.fxV, t >= K.dayAt[0] + 0.15 ? BR.ideas[KINDS[act.k]][act.i] : '');
  // twelve days counted, February planned
  const cp = spring(win(t, K.days12 - 0.1, 0.5)); op(R.chip12, cp > 0 ? 1 : 0); tf(R.chip12, `scale(${f4(cp * (1 + 0.1 * bump(t, K.planned2, 0.35)))})`);
  const kp = spring(win(t, K.planned2 - 0.05, 0.45));
  R.chip12Ck.style.display = kp > 0 ? 'inline-flex' : 'none'; tf(R.chip12Ck, `scale(${f4(kp)})`);
  op(R.tabCk, kp > 0 ? 1 : 0); tf(R.tabCk, `scale(${f4(kp)})`);
  // S07: the twelve cells are selected and copied
  const sp = E.out(win(t, K.selIn, 0.35)); op(R.shRange, sp > 0 && t < K.copy ? 1 : 0); tf(R.shRange, `scale(${f4(sp)})`);
  op(R.shAnts, t >= K.copy ? 1 : 0); R.antsRect.setAttribute('stroke-dashoffset', f2(-(t - K.copy) * 70));
}

function seekS7(t) {
  const G = BR.gpt;
  // the twelve copied cells, as a chip, hover while the sheet leaves, then drop into the message box
  {
    const show = spring(win(t, K.copy + 0.05, 0.5)), go = E.io(win(t, K.pasteGo, 0.55));
    const A = { x: 790 + 6 * Math.sin(t * 2.1), y: 560 + 8 * Math.sin(t * 1.7), s: 1.3 * (0.55 + 0.45 * Math.min(1, show)) };
    flight(R.copyChip, A, { x: 720, y: 812, s: 1 }, go, 120);
    op(R.copyChip, (show > 0 ? 1 : 0) * (go >= 1 ? 0 : 1));
  }
  const inP = spring(win(t, K.gptIn, 0.9)), outP = E.in2(win(t, K.fEach - 0.1, 0.6));
  op(R.gpt, (inP > 0 ? 1 : 0) * (1 - win(outP, 0.6, 0.4)));
  if (inP <= 0) { op(R.note, 0); op(R.dg, 0); return; }
  // centred while it works; it makes room on the right when the drafts come back
  const room = 260 * (1 - E.io(win(t, K.w24 - 1.0, 0.7)));
  tf(R.gpt, `translateX(${f2(1500 * (1 - inP) - 1600 * outP + room)}px)`);
  // the twelve ideas are pasted, then the saved prompt; sent
  const att = E.out(win(t, K.pasteGo + 0.2, 0.4)), txt = E.out(win(t, K.wSaved + 0.35, 0.25));
  const sent = win(t, K.send, 0.25), sentE = E.io(sent);
  const hAtt = 104 * Math.min(1, att), hTx = 112 * txt;
  const ch = 74 + (hAtt + hTx) * (1 - sentE);
  R.comp.style.height = `${f2(ch)}px`;
  op(R.compAtt, (t >= K.pasteLand ? 1 : 0) * (1 - sentE)); tf(R.compAtt, `scale(${f4(1 + 0.05 * bump(t, K.pasteLand, 0.25))})`); R.compAtt.style.transformOrigin = '0 0';
  R.compTx.style.top = `${f2(18 + hAtt)}px`; op(R.compTx, txt * (1 - sentE));
  R.compTx.style.background = `rgba(255,197,61,${f4(0.35 * bump(t, K.wSaved + 0.35, 0.6))})`;
  op(R.compPh, att > 0.02 && sent < 0.9 ? 0 : 1);
  tf(R.send, `scale(${f4(1 - 0.18 * bump(t, K.send - 0.05, 0.25))})`);
  // the saved prompt, on its note, goes into the box
  {
    const p = E.io(win(t, K.wSaved - 0.25, 0.6));
    flight(R.note, { x: 1440, y: 170, s: 1 }, { x: GW.x + 260 + 360, y: GW.y + GW.h - 34 - 74 - hAtt - 112, s: 0.55 }, p, 60);
    op(R.note, E.out(win(t, K.wSaved - 0.45, 0.2)) * (1 - win(p, 0.75, 0.25)));
  }
  // the question bubble, then the answer streams in
  const ub = spring(win(t, K.send + 0.1, 0.55)); op(R.ubub, ub > 0 ? 1 : 0); tf(R.ubub, `translateY(${f2(60 * (1 - ub))}px)`);
  const plan = K.gplan;
  GTEXT.forEach((g, j) => {
    const [a, d] = plan[j];
    const shown = t >= a;
    g.e.style.display = shown ? '' : 'none';
    if (g.tx) { const n = Math.round(g.text.length * win(t, a, d)); setText(g.tx, g.text.slice(0, n)); }
  });
  tf(R.feed, `translateY(${f2(-K.feedScroll * E.io(win(t, K.scroll0, 0.7)))}px)`);
  // the drafts come back: 24, in about a minute
  op(R.dg, E.out(win(t, K.w24 - 0.6, 0.3)));
  let n = 0;
  DROWS.forEach((r, j) => {
    const a = K.w24 - 0.45 + j * 0.075, p = spring(win(t, a, 0.45));
    if (t >= a + 0.05) n += 2;
    op(r.e, p > 0 ? 1 : 0); tf(r.e, `translateX(${f2(60 * (1 - p))}px)`);
  });
  setText(R.dgN, String(n));
  tf(R.dgN, `scale(${f4(1 + 0.15 * bump(t, K.w24 + 0.45, 0.3))})`);
  const mp = spring(win(t, K.wMin - 0.05, 0.45)); op(R.dgMin, mp > 0 ? 1 : 0); tf(R.dgMin, `scale(${f4(mp)})`);
}

function seekS8(t) {
  const D = BR.draft;
  const inP = E.io(win(t, K.fEach, 0.8)), back = E.io(win(t, K.fBack, 0.5));
  const row = { x: DG.x, y: DG.rowY + DG.rowH, s: DG.w / LD.w }, mid = { x: LD.x, y: LD.y, s: LD.s };
  if (t < K.fEach) { op(R.ld, 0); R.fxs.forEach(e => op(e, 0)); op(R.ring30, 0); DROWS.forEach(r => { op(r.ok, 0); }); return; }
  flight(R.ld, back > 0 ? mid : row, back > 0 ? row : mid, back > 0 ? back : inP, back > 0 ? 40 : 80);
  op(R.ld, E.out(win(t, K.fEach, 0.15)) * (1 - win(back, 0.7, 0.3)));
  // the other drafts wait, dimmed; at the end they all get the same fixes, fast
  DROWS.forEach((r, j) => {
    const dim = j === 1 ? 1 : 1 - 0.72 * E.out(win(t, K.fEach, 0.4)) * (1 - E.out(win(t, K.fBack, 0.4)));
    const o = r.e.style.visibility === 'hidden' ? 0 : parseFloat(r.e.style.opacity || '1'); op(r.e, o * dim);
    const kp = spring(win(t, K.fBack + 0.1 + j * 0.04, 0.35)); op(r.ok, kp > 0 ? 1 : 0); tf(r.ok, `scale(${f4(kp)})`);
  });
  // 30 seconds for this one
  const rp = spring(win(t, K.f30 - 0.1, 0.5)), rt = win(t, K.f30 + 0.3, K.fKnow - K.f30 - 0.3);
  op(R.ring30, (rp > 0 ? 1 : 0) * (1 - E.out(win(t, K.fBack, 0.3)))); tf(R.ring30, `scale(${f4(rp)})`);
  R.ring30Arc.setAttribute('stroke-dasharray', `${f2(100 * rt)} 100`);
  setText(R.ring30B, `0:${String(Math.round(30 * rt)).padStart(2, '0')}`);
  // the three fixes: the numbered steps beside the card
  [K.fCut, K.fSwap, K.fAdd].forEach((a, k) => { const p = spring(win(t, a - 0.05, 0.45)); op(R.fxs[k], (p > 0 ? 1 : 0) * (1 - E.out(win(t, K.fBack, 0.3)))); tf(R.fxs[k], `scale(${f4(p)})`); });
  // 1 · the hype goes
  {
    const s = E.out(win(t, K.fCut + 0.1, 0.25)), c = E.io(win(t, K.cutGo, 0.45)), g = E.out(win(t, K.cutGo, 0.3));
    R.st1.forEach(e => { tf(e, `scaleX(${f4(s)})`); op(e, s > 0 ? 1 - g : 0); });
    R.b1.style.height = `${f2(K.hB1 * (1 - c))}px`; R.b1.style.overflow = c > 0 ? 'hidden' : 'visible';
    tf(R.b1In, `scale(${f4(1 - 0.2 * g)})`); op(R.b1In, 1 - g);
  }
  // 2 · the vague claim is struck and gives way to the real number
  {
    R.st2.forEach((e, j) => { const s = E.out(win(t, K.fSwap + 0.35 + j * 0.2, 0.25)); tf(e, `scaleX(${f4(s)})`); op(e, s > 0 ? 1 : 0); });
    const c = E.io(win(t, K.swapGo, 0.35));
    R.b2.style.height = `${f2(K.hB2 * (1 - c))}px`; R.b2.style.overflow = c > 0 ? 'hidden' : 'visible'; op(R.b2, 1 - c);
    const n1 = Math.round(segLen(D.number) * win(t, K.swapGo + 0.05, 0.9)), n2 = Math.round(segLen(D.detail) * win(t, K.fAdd + 0.15, 1.1));
    const typing = (n1 > 0 && n1 < segLen(D.number)) || (n2 > 0 && n2 < segLen(D.detail));
    setHTML(R.b2nIn, typed(D.number, n1, false) + typed(D.detail, n2, false) + (typing ? '<i class="car"></i>' : ''));
    R.b2n.style.display = n1 > 0 ? '' : 'none';
  }
  const ok = spring(win(t, K.fKnow, 0.45)); op(R.ldOk, ok > 0 ? 1 : 0); tf(R.ldOk, `scale(${f4(ok)})`);
}

// ════════════════════════════════════════ S09–S10: Buffer, then next month (forest again) ════════════════════════
const BW2 = { x: 160, y: 205 };
const PS = { x: 560, y: 290, w: 800, h: 470 };
const CM = { x: 470, y: 270, w: 980, h: 540 };
const QSRC = { x: 1560, y: 640 };   // over the empty weekend columns
const TP = { x: 340, y: 100, w: 920, h: 930 };
let POSTS2 = [];

function buildS9() {
  const w = L4.world, B = BR.buffer, Sc = BR.schedule;
  R.rings4 = mk(L4.amb, 'abs', `<svg width="1920" height="1080">${[560, 700, 840, 980].map((r, i) => `<circle class="rg" cx="960" cy="560" r="${r}" fill="none" stroke="rgba(255,255,255,${(0.07 - i * 0.012).toFixed(3)})" stroke-width="2" stroke-dasharray="${4 + i * 2} ${16 + i * 6}"/>`).join('')}</svg>`);
  box(R.rings4, 0, 0, 1920, 1080); R.ringEls4 = [...R.rings4.querySelectorAll('.rg')];
  R.blobs4 = blobs(L4.fore, [
    { x: 1750, y: 120, r: 420, c: 'rgba(255,197,61,.08)', ax: 70, ay: 40, f: 0.29, ph: 1, par: 0.4 },
    { x: 160, y: 980, r: 460, c: 'rgba(120,220,180,.09)', ax: 60, ay: 50, f: 0.33, ph: 3, par: 0.5 },
  ]);
  R.blobsB4 = blobs(L4.amb, [{ x: 960, y: 560, r: 760, c: 'rgba(60,160,120,.35)', ax: 40, ay: 20, f: 0.2, ph: 0, par: 0.1 }]);
  // February in Buffer again, empty this time
  R.bw2 = mk(w, 'bf onforest', bufferFrame({ org: BR.brand.short, month: B.month, days: B.days, firstCol: B.firstCol }));
  box(R.bw2, BW2.x, BW2.y, BF.w, BF.h); R.bw2.style.transformOrigin = '50% 30%';
  R.bfDone = mk(R.bw2.querySelector('.bf-tools'), 'bf-done', `${lucide('check', 20, '#337047', 3)}${esc(Sc.done)}`);
  R.bw2.querySelector('.bf-today').after(R.bfDone);
  const cells = Object.fromEntries([...R.bw2.querySelectorAll('.bf-cell')].map(e => [e.dataset.d, e]));
  POSTS2 = [];
  for (let d = 1; d <= B.days; d++) {
    const col = (d - 1 + B.firstCol) % 7, kind = B.kindOf[String(col)];
    if (!kind) continue;
    const r = Math.floor((d - 1 + B.firstCol) / 7), text = BR.ideas[kind][r];
    ['li', 'fb'].forEach((ch, j) => {
      const e = mk(cells[d], 'bf-post', `<div class="r1">${chanChip(ch, 22)}<span class="tm"><span class="sc">${esc(B.time)}</span></span><i class="tag" style="background:${BR.kinds[kind].colour}"></i></div><div class="tx">${esc(text)}</div>`);
      e.style.top = `${32 + j * 60}px`;
      const at = { x: BW2.x + BF.side + BF.gx + col * BF.cw + 7, y: BW2.y + BF.gy + BF.head + r * BF.ch + 32 + j * 60 };
      POSTS2.push({ e, day: POSTS2.length >> 1, j, at });
    });
  }
  R.veil4 = mk(w, 'bf-veil'); box(R.veil4, BW2.x, BW2.y, BF.w, BF.h);
  // the posting schedule: three days, one time, every week
  R.ps = mk(w, 'ps onforest', `<h3>${esc(Sc.title)}</h3><div class="chn">${chanChip('li', 28)}${chanChip('fb', 28)}${esc(BR.brand.short)}</div>
    ${Sc.days.map((d, i) => `<div class="day" style="left:${40 + i * 104}px"><span class="ck"></span>${d}</div>`).join('')}
    <div class="lab">${lucide('clock', 26, '#5A5A59')}${esc(Sc.label)}</div><div class="time"></div>
    <div class="rep">${lucide('repeat', 22, '#337047', 2.6)}${esc(Sc.repeat)}</div><div class="save">${esc(Sc.save)}</div>`);
  box(R.ps, PS.x, PS.y, PS.w, PS.h);
  R.psDays = [...R.ps.querySelectorAll('.day')]; R.psTime = R.ps.querySelector('.time'); R.psRep = R.ps.querySelector('.rep'); R.psSave = R.ps.querySelector('.save');
  R.psDays.forEach(e => { e.querySelector('.ck').innerHTML = lucide('check', 20, '#fff', 3.4); });
  R.psRep.style.transformOrigin = '0 50%';
  // the composer: one post, both channels, Add to Queue
  const post = BR.draft.number.map(s => s[0]).join('') + BR.draft.detail.map(s => s[0]).join('') + ' ' + BR.draft.cta;
  R.cm = mk(w, 'cm onforest', `<h3>${esc(Sc.composer)}</h3><span class="x">${lucide('x', 30, '#5A5A59')}</span>
    <div class="chs"><span class="av">${esc(BR.brand.logo)}${chanChip('li', 26)}</span><span class="av">${esc(BR.brand.logo)}${chanChip('fb', 26)}</span>${esc(Sc.channels)}</div>
    <div class="box">${esc(post)}</div>
    <div class="aq"><span>${esc(Sc.queue)}</span><i>${lucide('down', 24, '#fff', 2.6)}</i></div>`);
  box(R.cm, CM.x, CM.y, CM.w, CM.h); R.cmAq = R.cm.querySelector('.aq');
  R.queue = mk(w, 'abs', `<span style="display:flex;align-items:center;gap:10px;height:58px;padding:0 22px;border-radius:29px;background:#2C4BFF;color:#fff;font:700 24px/58px Inter;white-space:nowrap">${lucide('list', 24, '#fff', 2.6)}${esc(Sc.queue.replace('Add to ', ''))}</span>`);
  box(R.queue, QSRC.x - 70, QSRC.y - 29); R.queue.style.zIndex = '30';
  // the counts, as in the result at the start
  R.b24b = mk(w, 'badge24', `<b>0</b><span>${chanChip('li', 26)}${chanChip('fb', 26)}</span>`); box(R.b24b, 1615, 48); R.b24bN = R.b24b.querySelector('b'); R.b24b.style.zIndex = '30';
  R.timer2 = mk(w, 'timer', `<svg width="150" height="150" viewBox="-75 -75 150 150"><circle r="60" fill="none" stroke="#2C313D" stroke-width="12"/><circle r="60" fill="none" stroke="${C.sun}" stroke-width="12" stroke-linecap="round" pathLength="100" stroke-dasharray="${f2(100 * K.usedMin / BR.promise.minutes)} 100" transform="rotate(-90)"/><line x1="0" y1="-74" x2="0" y2="-46" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg><b>${K.usedMin}</b><span>of 30 min</span>`);
  box(R.timer2, 1445, 48); R.timer2.style.zIndex = '30';
}

function buildS10() {
  const w = L4.world, Tp = BR.template;
  R.tp = mk(w, 'tp onforest', `<div class="lb">${esc(Tp.label)}</div><h2>${esc(Tp.title)}</h2><div class="sub">${esc(Tp.sub)}</div>
    <div class="tot">${lucide('timer', 28, '#141413', 2.4)}${esc(Tp.total)}</div><div class="dl">${lucide('download', 26, '#fff', 2.6)}${esc(Tp.file)}</div>`);
  box(R.tp, TP.x, TP.y, TP.w, TP.h); R.tp.style.transformOrigin = '50% 100%';
  const LOGO = { gmail: gmailLogo(56), sheets: sheetsLogo(40), chatgpt: gptLogo(52), buffer: bufferMark(50) };
  R.tpRows = Tp.rows.map(([nm, tool, mins, ds, tag], k) => {
    const e = mk(R.tp, 'tp-row', `<span class="n" style="background:${BR.steps[k].colour}">${k + 1}</span><span class="lg">${LOGO[tool]}</span><span class="nm">${esc(nm)}</span>
      <span class="mn">${mins} min</span><span class="ds">${esc(ds)}</span><span class="tg ${k ? 'set' : 'new'}">${k ? lucide('lock', 22, '#3F3D38', 2.6) : lucide('star', 22, '#141413', 2.4)}${esc(tag)}</span>`);
    box(e, 40, 196 + k * 152);
    e.style.transformOrigin = '50% 50%';
    return { e, tg: e.querySelector('.tg') };
  });
  const M = BR.template;
  R.feb = mk(w, 'mc onforest', `<h5>${chanChip('li', 26)}${chanChip('fb', 26)}${esc(M.feb[0])}</h5><div class="big">${esc(M.feb[1])}</div><div class="bf-done" style="margin-top:12px;width:fit-content">${lucide('check', 20, '#337047', 3)}${esc(M.feb[2])}</div>
    <div class="mg">${Array.from({ length: 28 }, (_, d) => `<i class="${[1, 2, 3].includes(d % 7) ? 'p' : ''}"></i>`).join('')}</div>`);
  box(R.feb, 1340, 210);
  R.mar = mk(w, 'mc onforest', `<h5>${esc(M.mar[0])}</h5><div class="big">${esc(M.mar[1])}</div><div class="mg">${Array.from({ length: 35 }, (_, d) => `<i data-c="${d % 7}"></i>`).join('')}</div>`);
  box(R.mar, 1340, 580);
  R.marSlots = [...R.mar.querySelectorAll('.mg i')].filter(e => ['1', '2', '3'].includes(e.dataset.c) && +e.dataset.c >= 0);
  R.qcs = [0, 1, 2, 3].map(i => { const e = mk(w, 'qc', '<b>?</b><span style="flex:1;margin-right:24px"><i></i><i style="width:70%"></i></span>'); box(e, 34, 250 + i * 136); return e; });
}

function cam4(t) {
  return { x: 960 + 8 * Math.sin(t * 0.4), y: 540 + 5 * Math.sin(t * 0.33), s: lerp(1.08, 1, E.out(win(t, K.iris2, 1.3))) * lerp(1, 0.97, E.io(win(t, K.nNext, 1.2))), rx: 0 };
}

function seekS9(t) {
  const r1 = 1160 * E.io(win(t, K.iris2, 0.72)), r2 = 1160 * E.io(win(t, K.iris2 + 0.11, 0.72));
  if (r1 > 0.5 && r2 < 1159) { op(R.sunDisc2, 1); box(R.sunDisc2, 960 - r1, 560 - r1, 2 * r1, 2 * r1); } else op(R.sunDisc2, 0);
  const shown = r2 > 0.5;
  op(L4.L, shown ? 1 : 0);
  if (!shown) return;
  L4.L.style.clipPath = r2 >= 1159 ? 'none' : `circle(${f2(r2)}px at 960px 560px)`;
  const c = cam4(t);
  camera(L4, c);
  moveBlobs(R.blobs4, t, c, { x: 960, y: 540 }); moveBlobs(R.blobsB4, t, c, { x: 960, y: 540 });
  R.ringEls4.forEach((e, i) => e.setAttribute('transform', `rotate(${f2((i % 2 ? -1 : 1) * t * (4 + i * 1.5))} 960 560)`));
  const Sc = BR.schedule;
  // Buffer rises, empty
  const away = E.in2(win(t, K.nNext - 0.05, 0.55));
  {
    const p = spring(win(t, K.iris2 + 0.3, 0.8));
    tf(R.bw2, `translateY(${f2(140 * (1 - p) + 320 * away)}px) scale(${f4((0.94 + 0.06 * p) * (1 - 0.12 * away))})`);
    op(R.bw2, E.out(win(t, K.iris2 + 0.3, 0.3)) * (1 - away));
  }
  // the posting schedule: set once
  const psIn = spring(win(t, K.psIn, 0.6)), psOut = E.in2(win(t, K.sAfter - 0.1, 0.35));
  op(R.ps, (psIn > 0 ? 1 : 0) * (1 - psOut)); tf(R.ps, `scale(${f4(1.12 * (0.85 + 0.15 * psIn) * (1 - 0.1 * psOut))})`);
  [null, K.sTue, K.sWed, K.sThu, null, null, null].forEach((a, i) => {
    const on = a != null && t >= a; R.psDays[i].classList.toggle('on', on);
    R.psDays[i].querySelector('.ck').style.display = on ? 'inline-flex' : 'none';
    tf(R.psDays[i], `scale(${f4(a != null ? 1 + 0.14 * bump(t, a, 0.3) : 1)})`);
  });
  setText(R.psTime, Sc.time.slice(0, Math.round(Sc.time.length * win(t, K.s9 - 0.05, 0.4))));
  tf(R.psTime, `scale(${f4(1 + 0.08 * bump(t, K.s9 + 0.35, 0.3))})`);
  const rp = spring(win(t, K.sOnce - 0.05, 0.45)); op(R.psRep, rp > 0 ? 1 : 0); tf(R.psRep, `scale(${f4(rp)})`);
  tf(R.psSave, `scale(${f4(1 - 0.1 * bump(t, K.sAfter - 0.3, 0.25))})`);
  // the composer: Add to Queue
  const cmIn = spring(win(t, K.sAfter + 0.1, 0.6)), cmOut = E.in2(win(t, K.sQueue + 0.1, 0.4));
  op(R.cm, (cmIn > 0 ? 1 : 0) * (1 - win(cmOut, 0.5, 0.5)));
  tf(R.cm, `translate(${f2((QSRC.x - CM.x - CM.w / 2) * cmOut)}px,${f2((QSRC.y - CM.y - CM.h / 2) * cmOut)}px) scale(${f4((0.88 + 0.12 * cmIn) * (1 - 0.85 * cmOut))})`);
  tf(R.cmAq, `scale(${f4(1 - 0.08 * bump(t, K.sQueue - 0.08, 0.25))})`);
  op(R.veil4, E.out(win(t, K.psIn, 0.3)) * (1 - E.out(win(t, K.sQueue + 0.2, 0.35))));
  const qv = E.out(win(t, K.sQueue + 0.25, 0.25)) * (1 - E.out(win(t, K.lastLand + 0.2, 0.3)));
  op(R.queue, qv); tf(R.queue, `scale(${f4(0.8 + 0.2 * qv + 0.06 * bump(t, K.sQueue + 0.3, 0.2))})`);
  // posts leave the queue for the next free slot, in calendar order
  let n = 0;
  POSTS2.forEach((pp, k) => {
    const a = K.postAt[pp.day] + pp.j * 0.05, p = E.io(win(t, a, 0.45));
    if (p >= 1) n++;
    const dx = QSRC.x - 88 - pp.at.x, dy = QSRC.y - 27 - pp.at.y;
    const wave = K.nGo + k * 0.03;
    tf(pp.e, `translate(${f2(dx * (1 - p))}px,${f2(dy * (1 - p) - 120 * Math.sin(Math.PI * p))}px) scale(${f4((0.85 + 0.15 * p) * (1 + 0.1 * bump(t, wave, 0.3)))})`);
    op(pp.e, p > 0 ? 1 : 0);
    pp.e.style.zIndex = p > 0 && p < 1 ? '40' : '';
    pp.e.style.boxShadow = bump(t, wave, 0.3) > 0 ? `0 0 0 ${f2(4 * bump(t, wave, 0.3))}px rgba(44,75,255,.35)` : '';
  });
  const bp = spring(win(t, K.postAt[0], 0.5));
  setText(R.b24bN, String(n));
  op(R.b24b, (bp > 0 ? 1 : 0) * (1 - away)); tf(R.b24b, `scale(${f4(bp * (1 + 0.06 * bump(t, K.lastLand, 0.2) + 0.12 * bump(t, K.n24 - 0.05, 0.4)))})`);
  const tp = spring(win(t, K.n28 - 0.05, 0.5)); op(R.timer2, (tp > 0 ? 1 : 0) * (1 - away)); tf(R.timer2, `scale(${f4(tp)})`);
  const dp = spring(win(t, K.nDone - 0.05, 0.45)); op(R.bfDone, dp > 0 ? 1 : 0); tf(R.bfDone, `scale(${f4(dp)})`);
  seekS10(t);
}

function seekS10(t) {
  const ip = spring(win(t, K.nNext + 0.1, 0.8));
  op(R.tp, ip > 0 ? 1 : 0); tf(R.tp, `translateY(${f2(260 * (1 - ip))}px) scale(${f4(0.92 + 0.08 * ip)})`);
  R.tpRows.forEach((r, k) => {
    const p = E.out(win(t, K.nNext + 0.35 + k * 0.1, 0.35)); op(r.e, p); tf(r.e, `translateY(${f2(24 * (1 - p))}px)`);
    const a = [K.nQ, K.nDays, K.nPrompt, K.nTimes][k], q = spring(win(t, a - 0.05, 0.45));
    const named = win(t, a - 0.1, 0.25) * (1 - win(t, k ? a + 0.6 : 99, 0.3));
    r.e.style.boxShadow = named > 0 ? `0 0 0 ${f2(4 * named)}px ${BR.steps[k].colour}` : '';
    tf(r.e, `translateY(${f2(24 * (1 - p))}px) scale(${f4(1 + 0.03 * named)})`);
    op(r.e, p * (k ? 1 - 0.45 * E.out(win(t, K.nBring, 0.4)) : 1));
    op(r.tg, q > 0 ? 1 : 0); tf(r.tg, `scale(${f4(q * (1 + (k ? 0.12 * bump(t, K.nSet - 0.05, 0.4) : 0.15 * bump(t, K.nQ + 0.3, 0.4))))})`);
  });
  const fp = spring(win(t, K.nNext + 0.3, 0.6)); op(R.feb, fp > 0 ? 1 : 0); tf(R.feb, `translateX(${f2(120 * (1 - fp))}px)`);
  const mp = spring(win(t, K.nNext + 0.5, 0.6)); op(R.mar, mp > 0 ? 1 : 0); tf(R.mar, `translateX(${f2(120 * (1 - mp))}px)`);
  R.marSlots.forEach((e, j) => { const on = t >= K.nSet + j * 0.03; e.className = on ? 'e' : ''; });
  R.qcs.forEach((e, i) => { const p = spring(win(t, K.nBring - 0.1 + i * 0.12, 0.55)); op(e, p > 0 ? 1 : 0); tf(e, `translateX(${f2(-260 * (1 - p))}px) rotate(${f2(-3 * (1 - p))}deg)`); });
}

// ── keys ──
function keys() {
  const a = 'an-hour', b = 'a-month', c = 'the-steps', d = 'ideas', e = 'twelve';
  Object.assign(K, {
    social: T(a, 'social'), whatever: T(a, 'whatever'), left: T(a, 'left'), an: T(a, 'an'), hour: T(a, 'hour'), post: T(a, 'post'),
    then: T(a, 'then'), nothing: T(a, 'nothing'), weeks: T(a, 'weeks'),
    here: T(b, 'heres'), way: T(b, 'way'), whole: T(b, 'whole'), p24: T(b, '24'), scheduled: T(b, 'schedule'),
    under: T(b, 'under'), t30: T(b, '30'),
    well: T(c, 'well'), accounting: T(c, 'accounting'), feb: T(c, 'february'), four: T(c, '4'),
    sIdeas: T(c, 'ideas'), sCal: T(c, 'calendar'), sWrite: T(c, 'writing'), sSched: T(c, 'scheduling'), sSchedE: TE(c, 'scheduling'),
    step1: T(d, 'start'), dont: T(d, 'dont'), them: T(d, 'them'), open: T(d, 'open'), sent: T(d, 'sent'), pick: T(d, 'questions'),
    monthD: T(d, 'month'), each: T(d, 'every'),
    thenE: T(e, 'then'), two: T(e, '2'), kinds: T(e, 'kinds'), story: T(e, 'story'), cafe: T(e, 'café'), owner: T(e, 'owner'),
    missed: T(e, 'missed'), nine: T(e, 'nine'), dollarsE: TE(e, 'dollars'), deductions: T(e, 'deductions'), deductionsE: TE(e, 'deductions'),
    reminder: T(e, 'reminder'), deadline: T(e, 'deadline'), upE: TE(e, 'up'),
    n4a: T(e, '4'), twelve: T(e, '12'),
  });
  K.planned = K.p24 + 0.75;                              // the posts get their tags once they have landed
  K.n4b = K.n4a + 0.35; K.n4c = K.n4a + 0.7;               // "Take 4 of each": the columns fill one after another
  K.pull = K.then;                                        // the day shrinks into January
  K.stampT = DEAD_ROWS.map((_, k) => K.nothing + 0.3 + k * 0.28);
  K.out2 = K.well - 0.15;                                 // Buffer leaves as the firm comes in
  K.dive = TE(c, 'them', 2) + 0.1;                              // into step 1
  K.l3 = K.dive + 0.75;                                   // the cream field takes over
  K.hud = K.l3 + 0.15;
  K.clock0 = K.step1; K.clock1 = K.twelve + 0.2;          // step 1's clock: 0:00 → 8:00
  K.lift = T(d, 'because') - 0.1;                                      // the four questions lift out
  K.toCols = K.thenE;
  K.storyIn = K.story - 0.35; K.storyOut = K.deductionsE + 0.05;
  K.remIn = K.reminder - 0.15; K.remOut = K.upE + 0.05;
  const f6 = 'calendar', w7 = 'writing', f8 = 'fixes', s9 = 'scheduling', n10 = 'next-month';
  Object.assign(K, {
    calIn: T(f6, 'next'), cal: T(f6, 'calendar'), dayAt: [T(f6, 'tuesdays'), T(f6, 'wednesdays'), T(f6, 'thursdays')],
    c12: T(f6, '12'), days12: T(f6, 'days'), planned2: T(f6, 'planned'),
    wThen: T(w7, 'then'), gptWord: T(w7, 'chatgpt'), wPaste: T(w7, 'paste'), wSaved: T(w7, 'saved'), wTwice: T(w7, 'twice'),
    wOnce1: T(w7, 'once'), wOnce2: T(w7, 'once', 2), w24: T(w7, '24'), wMin: T(w7, 'minute'),
    fEach: T(f8, 'each'), f30: T(f8, '30'), fCut: T(f8, 'cut'), fOpens: T(f8, 'opens'), fSwap: T(f8, 'swap'), fReal: T(f8, 'real'), fAdd: T(f8, 'add'), fKnow: T(f8, 'know'),
    sLast: T(s9, 'last'), sPosting: T(s9, 'posting'), sOnce: T(s9, 'once'), sTue: T(s9, 'tuesday'), sWed: T(s9, 'wednesday'), sThu: T(s9, 'thursday'),
    s9: T(s9, '9'), sAfter: T(s9, 'after'), sQueue: T(s9, 'queue'), sSlot: T(s9, 'slot'),
    n28: T(n10, '28'), nMin: T(n10, 'minutes'), nDone: T(n10, 'done'), n24: T(n10, '24'), nGo: T(n10, 'go'), nNext: T(n10, 'next'),
    nDays: T(n10, 'days'), nPrompt: T(n10, 'prompt'), nTimes: T(n10, 'times'), nSet: T(n10, 'set'), nBring: T(n10, 'bring'), nQ: T(n10, 'questions'),
  });
  K.selIn = K.wThen + 0.1; K.copy = K.wThen + 0.55; K.shOut = K.gptWord - 0.1; K.gptIn = K.gptWord - 0.05;
  K.pasteGo = K.wPaste - 0.2; K.pasteLand = K.pasteGo + 0.55;
  K.send = K.wTwice + 0.05;
  K.gplan = [[K.wOnce1 - 0.15, 0.3], [K.wOnce1 + 0.05, 0], [K.wOnce1 + 0.15, 1.35], [K.wOnce2 - 0.05, 0], [K.wOnce2 + 0.05, 0.95],
    [K.wOnce2 + 1.2, 0.3], [K.wOnce2 + 1.45, 0], [K.wOnce2 + 1.55, 0.8]];
  K.scroll0 = K.wOnce2 + 1.1;
  K.cutGo = K.fCut + 0.6; K.swapGo = K.fReal - 0.15; K.fBack = K.fKnow + 0.45;
  K.iris2 = K.sLast - 0.1; K.psIn = K.sPosting - 0.75;
  K.postAt = [0, 0.55, 1.1, ...Array.from({ length: 9 }, (_, k) => 1.55 + k * 0.2)].map(d => K.sQueue + 0.2 + d);
  K.lastLand = K.postAt[11] + 0.5;
  K.clockPts = [[K.clock0, 0], [K.clock1, 8], [K.calIn, 8], [K.planned2, 11], [K.wThen, 11], [K.wMin, 12], [K.fEach, 12], [K.fKnow, 16],
    [K.fBack + 0.6, 23], [K.sPosting - 0.3, 23], [K.lastLand, 28]];
  K.chkAt = [K.clock1, K.planned2, K.fBack + 0.6, K.lastLand];
  K.end = S(n10).end;
  EVENTS = [
    { t: 0.25, kind: 'tick', label: 'the day fills' }, { t: K.whatever + 0.15, kind: 'snap', label: 'social squeezed in' },
    { t: K.an, kind: 'tick', label: 'runs over: 1h 05m' }, { t: K.post, kind: 'snap', label: 'one post' },
    { t: K.pull, kind: 'whoosh', label: 'day into January' }, ...K.stampT.map(x => ({ t: x, kind: 'snap', label: 'week stamped 0' })),
    { t: K.here, kind: 'whoosh', label: 'iris to Buffer' }, { t: K.p24, kind: 'tick', label: '24 posts land' }, { t: K.under, kind: 'tick', label: 'timer to 28' },
    { t: K.well, kind: 'whoosh', label: 'the firm' }, { t: K.feb, kind: 'tick', label: 'FEB 2027 flaps' },
    { t: K.sIdeas, kind: 'snap', label: 'step 1' }, { t: K.sCal, kind: 'snap', label: 'step 2' }, { t: K.sWrite, kind: 'snap', label: 'step 3' }, { t: K.sSched, kind: 'snap', label: 'step 4' },
    { t: K.dive, kind: 'whoosh', label: 'dive into step 1' }, { t: K.dont, kind: 'snap', label: 'blank page crossed out' },
    { t: K.sent, kind: 'tick', label: 'Sent folder' }, { t: K.pick, kind: 'tick', label: 'questions marked' }, { t: K.lift, kind: 'whoosh', label: 'questions lift out' },
    { t: K.toCols, kind: 'whoosh', label: 'tips to their column' }, { t: K.nine, kind: 'tick', label: '$9,000 adds up' }, { t: K.deadline, kind: 'snap', label: 'Mar 15' },
    { t: K.n4b, kind: 'tick', label: 'stories fill' }, { t: K.n4c, kind: 'tick', label: 'reminders fill' }, { t: K.twelve, kind: 'snap', label: '12' },
    { t: K.calIn, kind: 'whoosh', label: 'the sheet comes in' }, ...K.dayAt.map((a, k) => ({ t: a + 0.15, kind: 'tick', label: `${BR.sheet.days[k]}: cards to cells` })),
    { t: K.days12, kind: 'tick', label: '12 days' }, { t: K.planned2, kind: 'chime', label: 'February planned' },
    { t: K.selIn, kind: 'tick', label: 'cells selected' }, { t: K.copy + 0.05, kind: 'pop', label: 'copied' }, { t: K.shOut, kind: 'whoosh', label: 'to ChatGPT' }, { t: K.pasteLand, kind: 'snap', label: 'twelve ideas pasted' },
    { t: K.wSaved, kind: 'snap', label: 'saved prompt' }, { t: K.send, kind: 'send', label: 'sent' }, { t: K.wOnce1, kind: 'type', label: 'drafts stream in' },
    { t: K.w24 - 0.45, kind: 'tick', label: '24 drafts' }, { t: K.fEach, kind: 'whoosh', label: 'one draft' }, { t: K.fCut + 0.15, kind: 'strike', label: 'hype struck' },
    { t: K.cutGo, kind: 'whoosh', label: 'hype removed' }, { t: K.fSwap + 0.35, kind: 'strike', label: 'vague claim struck' }, { t: K.swapGo + 0.05, kind: 'type', label: 'the real number' },
    { t: K.fAdd + 0.15, kind: 'type', label: 'the detail' }, { t: K.fKnow, kind: 'chime', label: 'ready' }, { t: K.fBack + 0.1, kind: 'tick', label: 'all drafts fixed' },
    { t: K.iris2, kind: 'whoosh', label: 'iris to Buffer' }, { t: K.psIn, kind: 'snap', label: 'posting schedule' },
    { t: K.sTue, kind: 'tick', label: 'Tue' }, { t: K.sWed, kind: 'tick', label: 'Wed' }, { t: K.sThu, kind: 'tick', label: 'Thu' }, { t: K.s9, kind: 'tick', label: '9:00 AM' },
    { t: K.sAfter + 0.1, kind: 'snap', label: 'composer' }, { t: K.sQueue - 0.08, kind: 'click', label: 'Add to Queue' },
    ...K.postAt.map((a, k) => ({ t: a + 0.45, kind: 'pop', label: `day ${k + 1} scheduled` })),
    { t: K.n28, kind: 'chime', label: '28 minutes' }, { t: K.nDone, kind: 'tick', label: 'Scheduled' }, { t: K.nGo, kind: 'whoosh', label: 'posts go out' },
    { t: K.nNext, kind: 'whoosh', label: 'next month' }, { t: K.nDays, kind: 'lock', label: 'days set' }, { t: K.nPrompt, kind: 'lock', label: 'prompt set' },
    { t: K.nTimes, kind: 'lock', label: 'times set' }, { t: K.nBring, kind: 'whoosh', label: 'new questions' }, { t: K.nQ, kind: 'chime', label: 'the end' },
  ].sort((x, y) => x.t - y.t);
}

function measure() {
  K.flapW = R.flap.offsetWidth;
  K.sjW = ROWS.filter(r => r.q).map(r => r.sj.offsetWidth);
  // the draft: its blocks' heights, and the lines to strike through
  K.hB1 = R.b1.offsetHeight; K.hB2 = R.b2.offsetHeight;
  const lines = (blk, inEl) => {
    const rng = document.createRange(); rng.selectNodeContents(inEl);
    const br = blk.getBoundingClientRect(), sc = br.width / blk.offsetWidth, out = [];
    for (const r of rng.getClientRects()) {
      if (r.width < 3) continue;
      const y = (r.top - br.top) / sc, x = (r.left - br.left) / sc, w = r.width / sc, h = r.height / sc;
      const same = out.find(o => Math.abs(o.y - y) < 10);
      if (same) { const x1 = Math.max(same.x + same.w, x + w); same.x = Math.min(same.x, x); same.w = x1 - same.x; } else out.push({ x, y, w, h });
    }
    return out;
  };
  R.st1 = lines(R.b1, R.b1In).map(r => { const e = mk(R.b1, 'ld-strike'); box(e, r.x - 4, r.y + r.h * 0.5 - 2, r.w + 8); return e; });
  R.st2 = lines(R.b2, R.b2In).map(r => { const e = mk(R.b2, 'ld-strike'); box(e, r.x - 4, r.y + r.h * 0.5 - 2, r.w + 8); return e; });
  // ChatGPT's answer, all of it written: how far the conversation scrolls
  GTEXT.forEach(g => { g.e.style.display = ''; if (g.tx) g.tx.textContent = g.text; });
  K.feedScroll = Math.max(0, R.feed.offsetHeight - 610);
  GTEXT.forEach(g => { if (g.tx) { g.tx.textContent = ''; g.tx._t = ''; } });
}

// ── seek ──
function seek(t) {
  seekS1(t);
  seekS2(t);
  seekS3c(t);
  seekS9(t);
  seekHud(t);
  const fr = Math.floor(t * 30);
  R.grain.style.backgroundPosition = `${Math.floor(hash(fr) * 240)}px ${Math.floor(hash(fr + 17) * 240)}px`;
  R.grain.style.opacity = t < K.here + 0.4 ? '0.2' : t < K.l3 + 0.3 ? '0.14' : t < K.iris2 + 0.4 ? '0.1' : '0.14';
}

// ── boot ──
function build() {
  Object.assign(C, BR.look);
  L1 = layer('l1', C.ink); buildS1();
  R.sunDisc = mk(stage, 'abs sundisc');
  L2 = layer('l2', C.forest); buildS2(); buildS3();
  L3 = layer('l3', C.cream); buildS4(); buildS5(); buildS6(); buildS7(); buildS8();
  R.sunDisc2 = mk(stage, 'abs sundisc');
  L4 = layer('l4', C.forest); buildS9(); buildS10();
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
