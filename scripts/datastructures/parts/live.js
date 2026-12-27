// The restaged stage ("One app, breaking"): states of elements as in ds.js (its drawing core is put in front of this
// file), with a world that pulls back and machines that run.
//   view   {fx, fy, ox, oy, lz}: the world point (fx, fy) sits at the screen point (ox, oy): screen = (world − f) × e^lz + o. Elements with wd: 1 are in it.
//   slot   an empty place (outline, its number); tok: a name block (3D) that hops when it moves (dl: how late it starts)
//   phone  the app's screen: screen 'signup' | 'wait' | 'app', with its values (users, name, typed, ans, waiting, ins, spin)
//   flood  a hash table being filled: kn ordinary words landed, k chosen words landed (all on slot tgt, each climbing the tower)
//   field  a wall of N cells (cols a row): filled from s0 to s1 (counted on, wrapping), wave: shifts done (its fraction sweeps)
//   ring   n slots in a circle, filled from s0 to s1;  num: a counter (num, fmt int | clock | pct);  doc: a request card
//   dial2  the dial at any size, with the structures at its marks struck out as the needle passes
const CL = (v) => Math.max(0, Math.min(1, v));
let NOW = 0;   // the take's time in seconds (channel t): counters with a rate and the spinner run on it
const FMT = (v, fmt) => fmt === 'clock' ? `${Math.floor(v / 60)}:${String(Math.floor(v % 60)).padStart(2, '0')}` : fmt === 'pct' ? `${Math.round(v)} %` : Math.round(v).toLocaleString('en-US');
function mix3(A, B, f) {
  const mA = new Map(A.map(e => [e.id, e])), mB = new Map(B.map(e => [e.id, e])), out = [];
  for (const b of B) {
    const a = mA.get(b.id);
    if (!a) { out.push({ ...b, _a: (b.a ?? 1) * Math.min(1, f * 1.6), _p: f, _new: 1, _f: f }); continue; }
    const fe = b.dl ? CL((f - b.dl) / 0.4) : f;     // a late starter: its move takes 0.4 of the change
    const e = { ...b, _p: 1, _f: fe };
    for (const k of Object.keys(b)) if (typeof b[k] === 'number' && typeof a[k] === 'number') e[k] = a[k] + (b[k] - a[k]) * fe;
    for (const k of Object.keys(b)) if (typeof b[k] === 'string' && a[k] !== b[k]) { e['_0' + k] = a[k]; e._tf = fe; }
    e._a = (a.a ?? 1) + ((b.a ?? 1) - (a.a ?? 1)) * fe;
    if (b.k === 'tok' && (a.x !== b.x || a.y !== b.y)) { e._hop = Math.sin(Math.PI * fe); e._mv = fe > 0.001 && fe < 0.999 ? 1 : 0; }
    out.push(e);
  }
  for (const a of A) if (!mB.has(a.id)) out.push({ ...a, _a: (a.a ?? 1) * Math.max(0, 1 - f * 1.6), _p: 1, _old: 1, _f: f });
  return out;
}
function stateAt3(S, b) {
  const n = S.states.length, i = Math.max(0, Math.min(n - 1, Math.floor(b))), f = CL(b - i);
  if (i >= n - 1 || f <= 0) return S.states[i].map(e => ({ ...e, _a: e.a ?? 1, _p: 1, _f: 1 }));
  return mix3(S.states[i], S.states[i + 1], f);
}
const HOTK = (e) => Math.max(e.hot ?? 0, e.mvhot && e._mv ? 1 : 0);

DRAW.slot = (c, e, z = 1) => {
  const hot = HOTC(e);
  P.box(c, e.x, e.y, e.w, e.h, { col: hot ? 'hero' : 'muted', lw: (hot ? 3.2 : 2) / Math.max(z, 0.35), r: 10, dash: e.dash ? [9, 8] : undefined });
  if (e.n != null && e.w * z > 44) TX(c, e.n, e.x + e.w / 2, e.y + e.h + 26, 18, { face: 'label', col: hot ? 'hero' : 'muted' });
};
DRAW.tok = (c, e, z = 1) => {
  const hy = (e._hop ?? 0) * (e.hop ?? 34), x = e.x + 5, y = e.y + 5 - hy, w = e.w - 10, h = e.h - 10, hot = HOTK(e);
  if (hot > 0.01) { c.save(); c.globalAlpha *= Math.min(1, hot); P.box(c, x + 3, y + 1, w - 6, h - 2, { fill: 'hero', col: 'hero', lw: 2, r: 8 }); c.restore(); }
  if (e.t != null && w * z > 40) TXf(c, e, x + w / 2, y + h / 2 + 1, e.s ?? 30, { face: 'strong', col: hot > 0.5 ? 'cream' : 'ink' });
};
DRAW.num = (c, e) => {
  const col = e.col ?? (HOTC(e) ? 'hero' : 'ink'), al = e.align ?? 'left', s = e.s ?? 44;
  let v = e.num + (e.rate ?? 0) * Math.max(0, NOW - (e.t0 ?? 0));
  if (e.fmt === 'tri') v = Math.round(v) * (Math.round(v) - 1) / 2; else if (e.fmt === 'drain') v = v * (2 * e.n0 - v - 1) / 2;
  const txt = (e.pre ?? '') + FMT(Math.max(0, v), e.fmt) + (e.unit ?? '');
  if (e.plate) { const lt = e.label ? String(e.label).toUpperCase() : '', l0 = lt ? tw(lt, s * 0.42, 'label') + s * 0.45 : 0, W = l0 + tw(txt, s, 'numeral') + s * 0.9, H = s * 1.5;
    P.box(c, e.x, e.y - H / 2, W, H, { fill: 'chip', col: false, r: 10 }); if (lt) TX(c, lt, e.x + s * 0.45, e.y + 2, s * 0.42, { face: 'label', col: 'cream', align: 'left' });
    TX(c, txt, e.x + s * 0.45 + l0, e.y + 2, s, { face: 'numeral', col: HOTC(e) ? 'hero' : 'cream', align: 'left' }); return; }
  if (e.label) TX(c, String(e.label).toUpperCase(), e.x, e.y - s * 0.62 - 16, e.ls ?? 19, { face: 'label', col: 'muted', align: al === 'center' ? undefined : al });
  TX(c, txt, e.x, e.y, s, { face: e.face ?? 'numeral', col, align: al === 'center' ? undefined : al });
};
// paper laid over the frame (v of it), with one clear opening: what matters stays lit, the rest dims
DRAW.veil = (c, e) => { c.save(); c.globalAlpha *= e.v ?? 0.8; c.fillStyle = DS.color('paper'); c.beginPath(); c.rect(-40, -40, 1680, 980); if (e.w > 0 && e.h > 0) c.rect(e.x, e.y, e.w, e.h); c.fill('evenodd'); c.restore(); };
// a textbook picture that can be pressed flat (sy) and stretched (sx)
DRAW.pic = (c, e) => { const f = ICONS[e.name]; if (!f) return; c.save(); c.translate(e.x, e.y); c.scale(e.sx ?? 1, e.sy ?? 1); f(c, 0, 0, e.s ?? 220, { col: e.col ?? 'ink', lw: e.lw ?? 2.8 }); c.restore(); };
DRAW.gauge = (c, e) => {
  const hot = HOTC(e), h = e.h ?? 30;
  TX(c, String(e.label).toUpperCase(), e.x, e.y - 26, 19, { face: 'label', col: 'muted', align: 'left' });
  TXf(c, { t: e.val, _0t: e._0val, _tf: e._tf }, e.x + e.w, e.y - 30, 34, { face: 'numeral', align: 'right', col: hot ? 'hero' : 'ink' });
  P.box(c, e.x, e.y, e.w, h, { fill: 'cream', lw: 2.2, r: 7 });
  if (e.v > 0) P.box(c, e.x + 3, e.y + 3, Math.max(6, (e.w - 6) * Math.min(1, e.v)), h - 6, { fill: hot ? 'hero' : 'ink', col: false, r: 5 });
};
DRAW.lat = (c, e) => {
  const x0 = e.x, x1 = e.x + e.w, y = e.y, pos = (lv) => x0 + (x1 - x0) * CL((lv + 9) / 9);
  TX(c, 'LATENCY', x0, y - 46, 20, { col: 'muted', align: 'left' }); TXf(c, e, x1, y - 50, 42, { face: 'numeral', col: 'ink', align: 'right' });
  P.line(c, x0, y, x1, y, { lw: 2.4, col: 'line' });
  [['1 ns', -9], ['1 µs', -6], ['1 ms', -3], ['1 s', 0]].forEach(([t, lv]) => { const px = pos(lv), h = lv === -3; P.line(c, px, y - 9, px, y + 9, { lw: 2.2, col: h ? 'hero' : 'muted' }); TX(c, t, px, y + 32, 19, { col: h ? 'hero' : 'muted', face: h ? 'strong' : 'label' }); });
  P.line(c, x0, y, pos(e.lv), y, { lw: 10, col: 'ink' }); P.dot(c, pos(e.lv), y, 10, { fill: 'ink', col: false });
};
DRAW.doc = (c, e) => {
  P.box(c, e.x, e.y, e.w, e.h, { fill: e.grey ? 'paper' : 'cream', col: e.grey ? 'muted' : 'line', lw: 2.2, r: 8 });
  TX(c, e.head ?? 'POST /login', e.x + 20, e.y + 34, 24, { face: 'strong', align: 'left' });
  P.line(c, e.x + 14, e.y + 60, e.x + e.w - 14, e.y + 60, { col: 'muted', lw: 1.6 });
  if (e.roll) { const n0 = (e.r0 ?? 0) + (e.rate ?? 0) * Math.max(0, NOW - (e.t0 ?? 0)), i0 = Math.floor(n0), fr = n0 - i0, top = e.y + 68, lh = 38, rows = Math.floor((e.h - 68 - 48) / lh);
    c.save(); c.beginPath(); c.rect(e.x, top, e.w, rows * lh); c.clip();
    for (let i = 0; i <= rows; i++) { const k = i0 + i, yy = top + 22 + (i - fr) * lh; TX(c, AW(k % 8) + AW((k >> 3) % 8).slice(0, 2) + '=1', e.x + 20, yy, 24, { face: 'label', align: 'left', col: e.odd ? 'hero' : 'ink' }); TX(c, FMT(k + 1), e.x + e.w - 18, yy, 17, { face: 'label', align: 'right', col: 'muted' }); }
    c.restore(); }
  else (e.lines ?? []).forEach((t, i) => TX(c, t, e.x + 20, e.y + 94 + i * 38, 24, { face: 'label', align: 'left', col: e.odd ? 'hero' : 'ink' }));
  if (e.foot) TX(c, e.foot, e.x + 20, e.y + e.h - 26, 21 + 5 * (e.fhot ?? 0), { face: 'strong', align: 'left', col: (e.fhot ?? 0) > 0.5 ? 'hero' : 'muted' });
};
const NM = ['ora', 'pia', 'raj', 'sam', 'tia', 'uma', 'val', 'wes', 'yan', 'zed', 'abe', 'bea', 'cal', 'dee', 'eve', 'fay', 'gus', 'hal', 'ivy', 'jon', 'kit', 'lou', 'meg', 'ned', 'oto', 'pam'];
DRAW.stream = (c, e) => { const n = e.n ?? 26, sp = e.sp ?? 0.5;
  for (let i = 0; i < n; i++) { const p = ((NOW * sp + i * 0.618) % 1 + 1) % 1, q = p * p * (3 - 2 * p), y0 = e.y0 + (((i * 0.37) % 1) - 0.5) * (e.spread ?? 600), x = e.x0 + (e.x1 - e.x0) * q, y = y0 + (e.y1 - y0) * q, sc = 1 - 0.5 * q, al = Math.min(1, p * 6) * Math.min(1, (1 - p) * 6) * CL(e.v ?? 1);
    if (al < 0.02) continue; c.save(); c.globalAlpha *= al; c.translate(x, y); c.scale(sc, sc); P.box(c, -46, -25, 92, 50, { fill: 'cream', col: 'line', lw: 2.2, r: 8 }); TX(c, NM[i % NM.length], 0, 1, 26, { face: 'strong' }); c.restore(); } };
// ── the phone ──
const SCREENS = {
  signup(c, e, x, y, w, h) {
    TX(c, 'CREATE ACCOUNT', x + w / 2, y + 26, 15, { col: 'muted' });
    { const us = FMT(e.users ?? 10); TX(c, us, x + w / 2, y + 96, Math.min(58, 400 / us.length), { face: 'numeral' }); } TX(c, 'users', x + w / 2, y + 140, 17, { col: 'muted' });
    const fy = y + 196; TX(c, 'USERNAME', x + 16, fy - 16, 13, { col: 'muted', align: 'left' });
    P.box(c, x + 12, fy, w - 24, 56, { fill: 'paper', col: 'line', lw: 2, r: 9 });
    const t = String(e.name ?? '').slice(0, Math.round(e.typed ?? 0)), tw0 = t ? tw(t, 26, 'strong') : 0;
    if (t) TX(c, t, x + 26, fy + 29, 26, { face: 'strong', align: 'left' });
    P.line(c, x + 30 + tw0, fy + 14, x + 30 + tw0, fy + 42, { col: 'hero', lw: 2.4 });
    if (e.ans) { c.save(); c.globalAlpha *= e._0ans !== undefined ? e._tf : 1; const hot = e.ans === 'taken', bw = tw(e.ans, 24, 'strong') + 30; P.box(c, x + w / 2 - bw / 2, fy + 76, bw, 42, { fill: hot ? 'hero' : 'cream', col: hot ? 'hero' : 'line', lw: 2, r: 8 }); TX(c, e.ans, x + w / 2, fy + 98, 24, { face: 'strong', col: hot ? 'cream' : 'ink' }); c.restore(); }
  },
  wait(c, e, x, y, w, h) {
    TX(c, 'WAITING ROOM', x + w / 2, y + 26, 15, { col: 'muted' });
    const stuck = (e.stuck ?? 0) > 0.5;
    TX(c, FMT(e.waiting ?? 0), x + w / 2, y + 100, 60, { face: 'numeral', col: stuck ? 'hero' : 'ink' }); TX(c, 'waiting', x + w / 2, y + 146, 17, { col: 'muted' });
    // the spinner: an arc that turns
    const cx = x + w / 2, cy = y + 214, an = ((e.spin ?? 0) + NOW * (e.spinr ?? 0)) * Math.PI * 2;
    c.save(); P.path(c, { col: 'muted', lw: 5 }); c.globalAlpha *= 0.35; c.beginPath(); c.arc(cx, cy, 24, 0, Math.PI * 2); c.stroke(); c.restore();
    c.save(); P.path(c, { col: stuck ? 'hero' : 'ink', lw: 5 }); c.beginPath(); c.arc(cx, cy, 24, an, an + Math.PI * 0.6); c.stroke(); c.restore();
    P.line(c, x + 16, y + 268, x + w - 16, y + 268, { col: 'muted', lw: 1.6 });
    TX(c, 'IN', x + 22, y + 306, 15, { col: 'muted', align: 'left' }); TX(c, FMT(e.ins ?? 0), x + w - 22, y + 306, 34, { face: 'numeral', align: 'right' });
    if (e.last) { c.save(); c.globalAlpha *= e._0last !== undefined ? e._tf : 1; TX(c, e.last, x + 22, y + 352, 22, { face: 'strong', align: 'left' }); P.line(c, x + w - 46, y + 352, x + w - 38, y + 360, { col: 'hero', lw: 3 }); P.line(c, x + w - 38, y + 360, x + w - 22, y + 342, { col: 'hero', lw: 3 }); c.restore(); }
  },
  app(c, e, x, y, w, h) {
    TX(c, 'HOME', x + w / 2, y + 26, 15, { col: 'muted' });
    TX(c, FMT(e.users ?? 10000), x + w / 2, y + 86, 46, { face: 'numeral' }); TX(c, 'users', x + w / 2, y + 122, 17, { col: 'muted' });
    for (let i = 0; i < 4; i++) { const ry = y + 160 + i * 62, hot = i === 0 && (e.flash ?? 0) > 0.5; P.box(c, x + 12, ry, w - 24, 50, { fill: hot ? 'hero' : 'paper', col: hot ? 'hero' : 'muted', lw: 1.8, r: 9 }); P.dot(c, x + 38, ry + 25, 13, { fill: 'cream', col: hot ? 'cream' : 'line', lw: 1.8 }); P.line(c, x + 62, ry + 18, x + w - 60 - i * 12, ry + 18, { col: hot ? 'cream' : 'line', lw: 3 }); P.line(c, x + 62, ry + 33, x + w - 96 + i * 8, ry + 33, { col: hot ? 'cream' : 'muted', lw: 2.4 }); }
  },
};
DRAW.phone = (c, e) => {
  const { x, y, w, h } = e, q = e.sc ?? 1; c.translate(x + w / 2, y + h / 2); c.scale(q, q); c.translate(-(x + w / 2), -(y + h / 2));
  const sx = x + 14, sy = y + 20, sw = w - 28, sh = h - 40;
  P.box(c, sx, sy, sw, sh, { fill: 'cream', col: 'line', lw: 2.2, r: 16 });
  P.box(c, x + w / 2 - 30, sy + 9, 60, 9, { fill: 'line', col: false, r: 4.5 });
  const scr = (name, al) => { if (al <= 0.01 || !SCREENS[name]) return; c.save(); c.globalAlpha *= al; SCREENS[name](c, e, sx, sy + 26, sw, sh - 26); c.restore(); };
  if (e._0screen != null) { scr(e._0screen, 1 - e._tf); scr(e.screen, e._tf); } else scr(e.screen, 1);
};
// ── the flood: words filed in a hash table ──
const NS = [3, 10, 5, 1], NW = ['name', 'email', 'city', 'age'];
const AW = (i) => { let s = ''; for (let b = 2; b >= 0; b--) s += (i >> b) & 1 ? 'BB' : 'Aa'; return s; };
function floodUnits(e) {
  const bw = e.bw ?? 100, bh = e.bh ?? 40, st = bh + 4, out = [], kn = e.kn ?? 0, k = e.ka ?? 0, K = e.K ?? 40;
  const rest = (slot, lvl) => [e.x0 + slot * e.pw + (e.pw - bw) / 2, e.y + (e.sh - bh) / 2 - lvl * st];
  const path = (fr, slot, lvl, sx = e.cx, sy = e.cy) => {
    const [tx, ty] = rest(slot, lvl), [bx, by] = rest(slot, 0), hx = e.hx - bw / 2, hy = e.hy - bh / 2;
    if (fr < 0.3) { const f = EZ(fr / 0.3); return [sx + (hx - sx) * f, sy + (hy - sy) * f - Math.sin(Math.PI * f) * 46, 0]; }
    if (fr < 0.42) return [hx, hy, 1];
    if (lvl === 0) { const f = EZ((fr - 0.42) / 0.58); return [hx + (tx - hx) * f, hy + (ty - hy) * f - Math.sin(Math.PI * f) * 60, 1]; }
    const side = bx + bw + 10;
    if (fr < 0.56) { const f = EZ((fr - 0.42) / 0.14); return [hx + (side - hx) * f, hy + (by - hy) * f - Math.sin(Math.PI * f) * 60, 1]; }
    if (fr < 0.92) { const f = (fr - 0.56) / 0.36; return [side, by + (ty - by) * f, 2, f * lvl]; }
    const f = EZ((fr - 0.92) / 0.08); return [side + (tx - side) * f, ty, 1];
  };
  let cmp = -1, give = null;
  for (let j = 0; j < Math.min(4, Math.floor(kn)); j++) { const [x, y] = rest(NS[j], 0); out.push({ x, y, t: NW[j], hot: 0 }); }
  if (kn < 4 && kn - Math.floor(kn) > 0.001) { const j = Math.floor(kn), [x, y, ph] = path(kn - j, NS[j], 0, e.ncx ?? e.cx, e.ncy ?? e.cy); out.push({ x, y, t: NW[j], hot: 1 }); if (ph) give = NS[j]; }
  const n = Math.min(K, Math.floor(k));
  if (k < K && k - Math.floor(k) > 0.001) { const [x, y, ph, at] = path(k - n, e.tgt, n); if (ph === 2) cmp = Math.min(n - 1, Math.floor(at)); if (ph) give = e.tgt; out.push({ x, y, t: AW(n % 8), hot: 1 }); }
  for (let i = 0; i < n; i++) { const [x, y] = rest(e.tgt, i); out.push({ x, y, t: AW(i % 8), hot: i === cmp ? 1 : 0 }); }
  return { units: out, give, bw, bh };
}
DRAW.flood = (c, e, z = 1) => {
  const F = floodUnits(e), s = e.hs ?? 104;
  P.box(c, e.hx - s / 2, e.hy - s / 2, s, s, { fill: 'cream', lw: 2.4, r: s * 0.16, col: F.give != null ? 'hero' : 'line' }); TX(c, 'H(x)', e.hx, e.hy + 1, s * 0.3, { face: 'strong' });
  if (F.give != null) TX(c, '→ ' + F.give, e.hx + s / 2 + 74, e.hy + 1, 46, { face: 'strong', col: 'hero' });
  if (e.rule) { const st = F.bh + 4, n = Math.floor(e.ka ?? 0), bx = e.x0 + e.tgt * e.pw - 26, step = e.rstep ?? 20;
    for (let l = step / 2; l <= n; l += step) { const yy = e.y + e.sh / 2 - l * st; P.line(c, bx - 22, yy, bx, yy, { col: 'muted', lw: 2 }); }
    for (let l = step; l <= n; l += step) { const yy = e.y + e.sh / 2 - l * st; P.line(c, bx - 46, yy, bx, yy, { col: 'muted', lw: 2.4 }); TX(c, FMT(l / (e.K ?? 40) * (e.total ?? 65536)), bx - 60, yy + 1, 30, { face: 'numeral', col: 'muted', align: 'right' }); } }
  for (const u of F.units) {
    if (u.hot) P.box(c, u.x + 3, u.y + 1, F.bw - 6, F.bh - 2, { fill: 'hero', col: 'hero', lw: 2, r: 6 });
    if (F.bh * z > 17) TX(c, u.t, u.x + F.bw / 2, u.y + F.bh / 2 + 1, e.ts ?? 20, { face: 'strong', col: u.hot ? 'cream' : 'ink' });
  }
};
// ── the wall: N cells, one line wrapped like text ──
DRAW.field = (c, e, z = 1) => {
  const { x, y, cols, N, pw, ph } = e, g = pw * 0.1, gy = ph * 0.1, len = Math.max(0, Math.min(N, e.s1 - e.s0)), s0 = ((Math.floor(e.s0) % N) + N) % N;
  const fr = e.wave - Math.floor(e.wave), band = e.band ?? 0.07, lw = 1.1 / z, sweeping = (e.wave ?? 0) > 0.0005 && fr > 0.0005;
  if (z * pw < 2.6) { const rows = Math.ceil(N / cols), W = cols * pw;
    c.save(); c.globalAlpha *= 0.22; c.fillStyle = DS.color('muted'); c.fillRect(x, y, W, rows * ph); c.restore();
    for (let r = 0; r < rows; r++) { const a = Math.max(r * cols, s0), b = Math.min((r + 1) * cols, s0 + len); if (b <= a) continue; const u = (a - s0) / Math.max(1, len), h = sweeping && u <= fr && u > fr - band * 2.4;
      c.save(); c.globalAlpha *= h ? 1 : 0.8; c.fillStyle = DS.color(h ? 'hero' : 'muted'); c.fillRect(x + (a - r * cols) * pw, y + r * ph, (b - a) * pw, ph * 0.86); c.restore(); }
    return; }
  const R = (i) => c.rect(x + (i % cols) * pw + g, y + Math.floor(i / cols) * ph + gy, pw - 2 * g, ph - 2 * gy);
  c.save(); c.strokeStyle = DS.color('muted'); c.globalAlpha *= z * pw >= 9 ? 0.28 : 0.4; c.lineWidth = lw; c.beginPath();
  for (let i = 0; i < N; i++) if ((i - s0 + N) % N >= len) R(i);
  c.stroke(); c.restore();
  const big = z * pw >= 9, hot = [[], [], []];
  c.save(); if (big) { c.fillStyle = DS.color('cream'); c.strokeStyle = DS.color('muted'); c.lineWidth = 0.9 / z; } else { c.globalAlpha *= 0.8; c.fillStyle = DS.color('muted'); } c.beginPath();
  for (let i = 0; i < N; i++) { const rel = (i - s0 + N) % N; if (rel >= len) continue; const u = rel / Math.max(1, len); if (sweeping && u <= fr && u > fr - band) hot[Math.min(2, Math.floor((fr - u) / band * 3))].push(i); R(i); }
  c.fill(); if (big) c.stroke(); c.restore();
  if (z * pw >= 30) { c.save(); c.globalAlpha *= 0.5; c.fillStyle = DS.color('line'); c.beginPath(); for (let i = 0; i < N; i++) { if ((i - s0 + N) % N >= len) continue; c.rect(x + (i % cols) * pw + pw * 0.26, y + Math.floor(i / cols) * ph + ph * 0.41, pw * 0.48, ph * 0.18); } c.fill(); c.restore(); }
  hot.forEach((h, k) => { if (!h.length) return; c.save(); c.globalAlpha *= [1, 0.62, 0.3][k]; c.fillStyle = DS.color('hero'); c.beginPath(); for (const i of h) R(i); c.fill(); c.restore(); });
  if ((e.h0 ?? 0) > 0.01 && len > 0) { c.save(); c.globalAlpha *= CL(e.h0); c.fillStyle = DS.color('hero'); c.beginPath(); R(s0); c.fill(); c.restore(); }   // the first one waiting, marked
  // the wrap: one leap from the last cell over the wall to cell 0
  if ((e.leap ?? 0) > 0.001) {
    const rows = Math.ceil(N / cols), W = cols * pw, H = rows * ph, a = [x + W - pw * 0.5, y + H - ph * 0.5], b = [x + pw * 0.5, y + ph * 0.5], m = [x + W * 1.07, y - H * 0.16], q = CL(e.leap), n = 40;
    const at = (t) => [(1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * m[0] + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * m[1] + t * t * b[1]];
    c.save(); P.path(c, { col: 'hero', lw: 8 / z }); c.beginPath(); c.moveTo(a[0], a[1]); for (let k = 1; k <= n * q; k++) { const p = at(k / n); c.lineTo(p[0], p[1]); } c.stroke(); c.restore();
    if (q > 0.95) { const p = at(0.96); P.head(c, b[0], b[1], Math.atan2(b[1] - p[1], b[0] - p[0]), { col: 'hero', lw: 8 / z, hs: 26 / z }); }
  }
  // the two signs: a flag planted on its cell (front on the first one waiting, back on the next free one)
  const mark = (al, idx, t, up) => { if (al <= 0.01) return; const i = ((Math.floor(idx) % N) + N) % N, cx = x + (i % cols + 0.5) * pw, cy = y + (Math.floor(i / cols) + 0.5) * ph, rows = Math.ceil(N / cols);
    const w0 = tw(t, 34, 'strong') + 32, right = (i % cols) < cols * 0.8, above = up ? cy > y + rows * ph * 0.12 : cy > y + rows * ph * 0.88, dx = right ? 1 : -1, dy = above ? -1 : 1;
    c.save(); c.globalAlpha *= CL(al);
    P.line(c, cx, cy, cx + dx * 26 / z, cy + dy * 44 / z, { col: 'hero', lw: 5 / z });
    P.box(c, cx - pw * 1.3, cy - ph * 1.3, pw * 2.6, ph * 2.6, { fill: 'hero', col: 'cream', lw: 2.4 / z, r: 4 / z });
    c.save(); c.translate(cx + dx * 26 / z, cy + dy * 44 / z); c.scale(1 / z, 1 / z); P.box(c, right ? -10 : -w0 + 10, above ? -56 : 0, w0, 56, { fill: 'cream', col: 'hero', lw: 3.4, r: 9 }); TX(c, t, (right ? -10 : -w0 + 10) + w0 / 2, (above ? -56 : 0) + 29, 34, { face: 'strong', col: 'hero' }); c.restore();
    c.restore(); };
  mark(e.mb ?? 0, e.mbi ?? e.s1, 'back', false); mark(e.mf ?? 0, e.s0, 'front', true);
};
DRAW.ring = (c, e) => {
  const n = e.n ?? 40, R = e.R ?? 250, len = Math.max(0, e.s1 - e.s0), sw = (2 * Math.PI * R / n) * 0.8, sh = e.sh ?? 58;
  const an = (v) => -Math.PI / 2 + v * 2 * Math.PI / n;
  for (let i = 0; i < n; i++) { const rel = ((i - Math.floor(e.s0)) % n + n) % n, on = rel < Math.round(len); c.save(); c.translate(e.x + Math.cos(an(i)) * R, e.y + Math.sin(an(i)) * R); c.rotate(an(i) + Math.PI / 2); P.box(c, -sw / 2, -sh / 2, sw, sh, { fill: on ? 'cream' : undefined, col: on ? 'line' : 'muted', lw: on ? 2.4 : 1.6, r: 6, a: on ? 1 : 0.7 }); c.restore(); }
  const mark = (v, t) => { const a = an(v), r1 = R + sh / 2 + 10, r2 = R + sh / 2 + 52; P.arrow(c, e.x + Math.cos(a) * r2, e.y + Math.sin(a) * r2, e.x + Math.cos(a) * r1, e.y + Math.sin(a) * r1, { col: 'hero', lw: 3.4, hs: 12 }); TX(c, t, e.x + Math.cos(a) * (r2 + 46), e.y + Math.sin(a) * (r2 + 22), 24, { face: 'strong', col: 'hero' }); };
  mark(Math.floor(e.s0), 'front'); if (Math.round(len) > 0) mark(Math.floor(e.s0) + Math.round(len), 'back');
};
// the dial at any size; e.icons: the structures at its marks, struck out as the needle passes
DRAW.dial2 = (c, e) => {
  const cx = e.x ?? 1416, cy = e.y ?? 132, R = e.R ?? 72, q = R / 72, L = ['10', '10K', '1M', '100M', '1B', '10B'], IC = ['row', 'ring', 'table', 'tree', 'web', 'pages'];
  c.save(); P.path(c, { lw: 2.4 * Math.sqrt(q) }); c.beginPath(); c.arc(cx, cy, R, Math.PI * 1.02, Math.PI * 1.98); c.stroke(); c.restore();
  const pos = (i) => Math.PI * 1.04 + i * (Math.PI * 0.92) / 5;
  L.forEach((t, i) => { const a = pos(i), on = Math.abs(i - e.i) < 0.5; if (e.tk === i && (e.tka ?? 0) > 0.01) { c.save(); c.globalAlpha *= CL(e.tka); ICONS[IC[i]](c, cx + Math.cos(a) * (R + 205), cy + Math.sin(a) * (R + 150) + 20, 170, { col: 'hero', lw: 3 }); P.line(c, cx + Math.cos(a) * (R - 16 * q), cy + Math.sin(a) * (R - 16 * q), cx + Math.cos(a) * (R + 4 * q), cy + Math.sin(a) * (R + 4 * q), { lw: 5 * Math.sqrt(q), col: 'hero' }); c.restore(); } P.line(c, cx + Math.cos(a) * (R - 8 * q), cy + Math.sin(a) * (R - 8 * q), cx + Math.cos(a) * R, cy + Math.sin(a) * R, { lw: 2 * Math.sqrt(q), col: 'line' }); TX(c, t, cx + Math.cos(a) * (R + 22 * Math.sqrt(q) + 6 * q), cy + Math.sin(a) * (R + 15 * Math.sqrt(q) + 4 * q), 14 * Math.sqrt(q) * (q > 1.5 ? 1.25 : 1), { face: on ? 'strong' : 'label', col: on ? 'ink' : 'muted' });
    if ((e.icons ?? 0) > 0.01) { const TH = i === 5 ? 4.7 : i + 0.25, al = CL((e.i - i + 0.7) * 2.2) * CL(e.icons); if (al > 0.01 && !(e.tk === i && (e.tka ?? 0) > 0.5)) { const ix = cx + Math.cos(a) * (R + 205), iy = cy + Math.sin(a) * (R + 150) + 20; c.save(); c.globalAlpha *= al; ICONS[IC[i]](c, ix, iy, 170, { col: 'ink', lw: 2.6 }); if (e.i >= TH) P.line(c, ix - 80, iy + 54, ix - 80 + 160 * CL((e.i - TH) * 3), iy + 54 - 108 * CL((e.i - TH) * 3), { col: 'hero', lw: 6 }); c.restore(); } } });
  const a = pos(e.i); P.line(c, cx, cy, cx + Math.cos(a) * (R - 14 * q), cy + Math.sin(a) * (R - 14 * q), { lw: 4 * Math.sqrt(q), col: 'hero' }); P.dot(c, cx, cy, 6 * Math.sqrt(q), { fill: 'ink', col: false });
  const ix = Math.round(CL(e.i / 5) * 5), big = ['10', '10,000', '1,000,000', '100,000,000', '1,000,000,000', '10,000,000,000'];
  TX(c, e.t ?? big[ix], cx, cy + 38 * q, (q > 1.5 ? 30 : 34) * q, { face: q > 1.5 ? 'numeral' : 'strong', col: 'ink' });
  if (e.place) { const pe = { t: e.place, _0t: e._0place, _tf: e._tf }; TXf(c, pe, cx, cy + 38 * q + 34 * Math.sqrt(q) + 4 * q, 17 * Math.sqrt(q), { face: 'label', col: 'muted' }); }
};

function build(p, x) {
  const S = P.spec(p), g = new THREE.Group(), blocks = new Map(); let pool = null, pn = 0;
  S.states = S.states ?? [[]];
  for (const st of S.states) for (const e of st) {
    if ((e.k === 'tok' || e.k === 'phone') && !blocks.has(e.id)) {
      const ph = e.k === 'phone', w = ph ? e.w : e.w - 10, h = ph ? e.h : e.h - 10;
      const b = DS.block(w, h, ph ? 30 : 52, { fill: ph ? 'rest' : 'cream', r: ph ? 'l' : 's', seed: 5 + blocks.size * 3, smudge: false });
      b.userData.w0 = w; b.userData.h0 = h; b.visible = false; g.add(b); blocks.set(e.id, b);
    }
    if (e.k === 'flood' && !pool) { pn = (e.K ?? 40) + 6; pool = DS.many({ w: e.bw ?? 100, h: e.bh ?? 40, d: 40, r: 's' }, pn, (i) => ({ x: 0, y: -20000, z: 0, k: 0, seed: 3 + i * 7 }), { fill: 'cream', smudge: false }); pool.traverse(m => { m.frustumCulled = false; }); g.add(pool); }
  }
  let cur = [], view = {};
  const card = P.card((c) => {
    const z = Math.exp(view.lz ?? 0);
    const pass = (wd) => { for (const e of cur) { if (!!e.wd !== wd || e.k === 'view' || (e._a ?? 1) <= 0.004) continue; const f = DRAW[e.k]; if (!f) continue; c.save(); c.globalAlpha *= Math.min(1, e._a ?? 1); f(c, e, wd ? z : 1); c.restore(); } };
    c.save(); c.translate((view.ox ?? 0) - (view.fx ?? 0) * z, (view.oy ?? 0) - (view.fy ?? 0) * z); c.scale(z, z); pass(true); c.restore();
    pass(false);
  }, 34);
  g.add(card); g.userData.sc = { card, blocks, pool, pn, pk: [], S, set: (v, vw) => { cur = v; view = vw; } };
  return g;
}
function update(o, p, ch, x) {
  const U = o.userData.sc, b = Math.max(0, ch.b ?? 0), els = stateAt3(U.S, b), seen = new Set();
  const V = els.find(e => e.k === 'view') ?? {}, z = Math.exp(V.lz ?? 0), ox = (V.ox ?? 0) - (V.fx ?? 0) * z, oy = (V.oy ?? 0) - (V.fy ?? 0) * z;
  for (const e of els) {
    if (e.k !== 'tok' && e.k !== 'phone') continue; const m = U.blocks.get(e.id); if (!m) continue; seen.add(e.id);
    const a = CL(e._a ?? 1), gr = e._new ? EZ(Math.min(1, e._p * 1.4)) : a, zz = e.wd ? z : 1, inn = e.k === 'tok' ? 5 : 0;
    const q = e.k === 'phone' ? e.sc ?? 1 : 1, hy = (e._hop ?? 0) * (e.hop ?? 34), w = (e.w - 2 * inn) * q, h = (e.h - 2 * inn) * q, X = e.x + e.w / 2 - w / 2, Y = e.y + e.h / 2 - h / 2 - hy;
    const sx = e.wd ? X * z + ox : X, sy = e.wd ? Y * z + oy : Y;
    m.visible = gr > 0.03 && w * zz > 5;
    m.scale.set(zz * w / m.userData.w0, Math.max(0.02, gr) * zz * h / m.userData.h0, Math.max(0.2, Math.min(1, zz)));
    m.position.set(sx + w * zz / 2 - FW / 2, GY - (sy + h * zz), 0);
    DS.wash(m, CL(HOTK(e)));
  }
  for (const [id, m] of U.blocks) if (!seen.has(id)) m.visible = false;
  if (U.pool) {
    const fl = els.find(e => e.k === 'flood'), on = !!fl && (fl._a ?? 1) > 0.3;
    U.pool.visible = on;
    if (on) {
      const F = floodUnits(fl), zz = fl.wd ? z : 1;
      U.pool.position.set((fl.wd ? ox : 0) - FW / 2, GY - (fl.wd ? oy : 0), 0); U.pool.scale.set(zz, zz, Math.max(0.2, Math.min(1, zz)));
      for (let i = 0; i < U.pn; i++) { const u = F.units[i], key = u ? `${u.x.toFixed(1)}|${u.y.toFixed(1)}|${u.hot}` : '-'; if (U.pk[i] === key) continue; U.pk[i] = key; U.pool.userData.set(i, u ? { x: u.x + F.bw / 2, y: -(u.y + F.bh), z: 0, k: u.hot ? 1 : 0 } : { x: 0, y: -20000, z: 0, k: 0 }); }
    }
  }
  NOW = ch.t ?? 0; U.set(els, V);
  DS.reprint(U.card, { b: +b.toFixed(4), ...(els.some(e => e.rate || e.spinr || e.k === 'stream') && { t: +NOW.toFixed(3) }) });
}
