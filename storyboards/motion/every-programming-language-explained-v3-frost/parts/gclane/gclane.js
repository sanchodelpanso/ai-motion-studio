// The time lane (chapter 5, scene 22; creator comments 996 "we show that GC does sweep but we don't show pauses in the
// program" and 999 "On a server, nobody notices…"): a cream card on the paper, read left to right as time.
// mode 'program': YOUR PROGRAM, its work a row of dark ticks entering at the right on a clock (run), the row moving left;
// wherever the collector runs (params.gcs, clock seconds) no tick comes: a grey GC stretch lies there instead, PROGRAM
// PAUSED over it. mode 'server': ONE REQUEST, a long pale NETWORK ~40 MS bar, then the short dark SERVER WORK 2 MS, both
// drawing out on build; on gc a 1 ms grey sliver appears inside the wait with GC PAUSE 1 MS: lost inside the wait.
// (creator 1064, 1067: "don't use this bright lemon colour") the pale fills are neutral greys: the warm beige read as lemon on the white card
const __glK = { CARD: P.paperHi, SIDE: P.paperEdge, INK: P.ink, SOFT: P.inkSoft, FAINT: P.inkFaint, GREY: 'rgba(141,146,153,.7)', NET: '#c9ccd2', BOX: '#e6e7ea', TILE: '#e4e6ea', BAD: '#f4d6d2', GOOD: '#d3ebdc' };
// (creator 1072, 1073) logo: the lane's name as its language's logo instead of the word
function __glName(c, p, x, yM, wMax, size) {
  if (p.logo) { const h = Math.min(46, size * 2.3), w = Math.min(wMax, h * (Number(p.lw) || 1.25)); if (logo(c, String(p.logo), x, yM - h / 2, w, h)) return; }
  txt(c, String(p.label || ''), x, yM + 1, size, { font: 'cond', weight: 800, col: __glK.INK, base: 'middle', track: .06, max: wMax });
}
// (creator 1074: "icons and muted text near, so it's visually attractive") a stage's icon, drawn in ink on its tile: centre x, y, size s
function __glIcon(c, word, x, y, s, col) {
  const h = s / 2, k = String(word).toUpperCase(); c.save(); c.translate(x, y); c.strokeStyle = col; c.fillStyle = col; c.lineWidth = Math.max(1.8, s * .085); c.lineCap = 'round'; c.lineJoin = 'round';
  if (/WRITE|CODE/.test(k)) { c.rotate(-Math.PI / 4); c.beginPath(); c.roundRect(-h * .55, -h * .24, h * 1.5, h * .48, h * .1); c.stroke();
    c.beginPath(); c.moveTo(-h * .55, -h * .24); c.lineTo(-h * .98, 0); c.lineTo(-h * .55, h * .24); c.stroke(); c.beginPath(); c.moveTo(h * .55, -h * .24); c.lineTo(h * .55, h * .24); c.stroke(); }
  else if (/BUILD|COMPIL/.test(k)) { const R = h * .55; c.beginPath(); c.arc(0, 0, R, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.arc(0, 0, R * .38, 0, Math.PI * 2); c.stroke();
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; c.beginPath(); c.moveTo(Math.cos(a) * R, Math.sin(a) * R); c.lineTo(Math.cos(a) * (R + h * .3), Math.sin(a) * (R + h * .3)); c.stroke(); } }
  else if (/SHIP|RUN|CHIP/.test(k)) { c.beginPath(); c.moveTo(-h * .95, h * .05); c.lineTo(h * .9, -h * .75); c.lineTo(h * .25, h * .85); c.lineTo(-h * .05, h * .2); c.closePath(); c.stroke(); c.beginPath(); c.moveTo(h * .9, -h * .75); c.lineTo(-h * .05, h * .2); c.stroke(); }
  else if (/REFUS|ERROR|BUG/.test(k)) { const R = h * .78; c.beginPath(); c.arc(0, 0, R, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.moveTo(-R * .7, -R * .7); c.lineTo(R * .7, R * .7); c.stroke(); }
  else if (/FIX/.test(k)) { c.beginPath(); c.moveTo(-h * .7, h * .7); c.lineTo(h * .12, -h * .12); c.stroke(); c.beginPath(); c.arc(h * .32, -h * .32, h * .38, Math.PI * .95, Math.PI * 2.55); c.stroke(); }
  else { c.beginPath(); c.arc(0, 0, h * .35, 0, Math.PI * 2); c.fill(); }
  c.restore();
}
const __glW = 440, __glH = 120, __glX0 = 128, __glSP = 12, __glRATE = 5;
function __glC(v) { return Math.max(0, Math.min(1, v)); }
function __glE(k) { const t = __glC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function __glProgram(c, W, H, s, p) {
  const xL = __glX0, xR = W - 14, yT = 44, yB = 84, t = s.t || 0, span = (xR - xL) / (__glSP * __glRATE);
  // (comment 1114) a logo before the name (the Go gopher's GO before COLLECTOR), so the lane says whose it is
  let lx = 14; if (p.logo) { const h = 22, w = h * (Number(p.lw) || 2.4); if (logo(c, String(p.logo), lx, (yT + yB) / 2 - h / 2, w, h)) lx += w + 7; }
  txt(c, String(p.label || 'YOUR PROGRAM'), lx, (yT + yB) / 2 + 1, 19, { font: 'cond', weight: 800, col: __glK.INK, base: 'middle', track: .06, max: xL - 6 - lx });
  txt(c, 'TIME →', xR, H - 12, 11, { font: 'cond', weight: 800, col: __glK.FAINT, align: 'right', base: 'middle', track: .2 });
  c.fillStyle = 'rgba(38,40,44,.18)'; c.fillRect(xL, yB + 3, xR - xL, 1.4);
  const gcs = Array.isArray(p.gcs) ? p.gcs : [], inGc = (u) => gcs.some(([a, b]) => u >= a && u < b);
  const X = (u) => xR - (t - u) * __glSP * __glRATE;
  c.save(); c.beginPath(); c.rect(xL - 2, 0, xR - xL + 4, H); c.clip();
  // the grey stretches, as far as the clock has got into them
  for (const [a, b] of gcs) { if (t <= a) continue; const x0 = Math.max(xL - 4, X(a)), x1 = X(Math.min(b, t)); if (x1 < xL - 4) continue;
    c.fillStyle = __glK.GREY; c.beginPath(); c.roundRect(x0, yT - 4, Math.max(2, x1 - x0), yB - yT + 8, 4); c.fill();
    if (x1 - x0 > 26) txt(c, 'GC', (x0 + x1) / 2, (yT + yB) / 2 + 1, 17, { font: 'cond', weight: 800, col: '#2f343a', /* (frosted) dark on the grey, not white */ align: 'center', base: 'middle', track: .1 });
    if (p.gcNote && x1 - x0 <= 26 && a === gcs[0][0]) txt(c, String(p.gcNote), (x0 + x1) / 2, yT - 17, 15, { font: 'cond', weight: 800, col: __glK.INK, align: 'center', base: 'middle', track: .12 });
    // (review 2026-11-25) the label kept on the card: centred over the pause, but never past the lane's ends (it read PROGRAM PAU at the right)
    if (x1 - x0 > 60) { const lw = 158, lcx = Math.min(xR - lw / 2, Math.max(xL + lw / 2, (x0 + x1) / 2)); txt(c, 'PROGRAM PAUSED', lcx, yT - 17, 16, { font: 'cond', weight: 800, col: __glK.INK, align: 'center', base: 'middle', track: .12 }); } }
  // the work: one tick per step of the clock, none while the collector holds it up
  const n = Math.floor(t * __glRATE);
  for (let i = Math.max(0, n - Math.ceil(span * __glRATE) - 1); i <= n; i++) { const u = i / __glRATE; if (inGc(u)) continue; const x = X(u); if (x < xL - 6) continue;
    const a = __glC((x - xL) / 16) * __glC((xR - x) / __glSP + .15); c.save(); c.globalAlpha = a; c.fillStyle = p.tone === 'grey' ? '#8d9299' : '#7f96d6' /* (frosted) the work in the bits' blue, not black */; c.beginPath(); c.roundRect(x - 3, yT, 6, yB - yT, 2); c.fill(); c.restore(); }
  c.restore();
}
function __glServer(c, W, H, s, p) {
  const x0 = 140, xr = W - 16, ms = (xr - x0) / 42.5, yT = 48, yB = 80, b = s.b ?? 1;
  txt(c, String(p.label || 'ONE REQUEST'), 14, (yT + yB) / 2 + 1, 19, { font: 'cond', weight: 800, col: __glK.INK, base: 'middle', track: .06, max: x0 - 20 });
  const net = 40 * ms * __glC(b / .8), work = 2 * ms * __glC((b - .8) / .2);
  c.fillStyle = __glK.NET; c.beginPath(); c.roundRect(x0, yT, Math.max(1, net), yB - yT, 4); c.fill();
  if (b > .5) { c.save(); c.globalAlpha = __glC((b - .5) / .2); txt(c, 'WAITING ON THE NETWORK: 40 MS', x0 + 12, (yT + yB) / 2 + 1, 18, { font: 'cond', weight: 800, col: P.ink, base: 'middle', track: .06, max: 37 * ms }); c.restore(); }
  if (work > .5) { c.fillStyle = '#7f96d6'; c.beginPath(); c.roundRect(x0 + 40 * ms + 1, yT, work, yB - yT, 3); c.fill();
    c.save(); c.globalAlpha = __glC((b - .9) / .1); txt(c, 'WORK 2 MS', xr, yB + 18, 14, { font: 'cond', weight: 800, col: __glK.INK, align: 'right', base: 'middle', track: .08 }); c.restore(); }
  const g = s.g || 0;
  if (g > .01) { const gx = x0 + 30 * ms; c.save(); c.globalAlpha = g; c.fillStyle = '#6f757d'; c.fillRect(gx, yT - 6, Math.max(3, ms), yB - yT + 12);
    c.strokeStyle = __glK.INK; c.lineWidth = 1.4; c.beginPath(); c.moveTo(gx + ms / 2, yT - 8); c.lineTo(gx + ms / 2, yT - 20); c.stroke();
    txt(c, 'GC PAUSE  1 MS', gx + ms / 2, yT - 31, 16, { font: 'cond', weight: 800, col: __glK.INK, align: 'center', base: 'middle', track: .08 }); c.restore(); }
}
// mode 'route' (creator 1009): one language's way from its code to the chip as boxes with arrows, left to right; the
// hot stage (the translator) dashed grey; marks at the right end, a green ✓ or red ✗ with a word, each on its own channel
// step; q: the row is a question (its label a large ?)
function __glRoute(c, W, H, s, p) {
  const st = Array.isArray(p.stages) ? p.stages.map(String) : [], mk = Array.isArray(p.marks) ? p.marks : [], b = s.b ?? 1, m = s.m || 0;
  const x0 = 120, yT = 34, yB = 76, gap = 26, mw = 150, xe = W - 14 - mw, nS = Math.max(st.length, Number(p.slots) || 0), bw = nS ? (xe - x0 - gap * (nS - 1)) / nS : 0;
  if (p.icons) return __glRouteIcons(c, W, H, s, p, st, mk, b, m, x0, xe, gap, bw);
  __glName(c, p, 14, (yT + yB) / 2, x0 - 24, p.q ? 40 : 20);
  st.forEach((t, i) => { const a = __glC(b * st.length - i); if (a <= 0) return; const x = x0 + i * (bw + gap), hot = i === Number(p.hot);
    c.save(); c.globalAlpha = a;
    if (i) { c.strokeStyle = __glK.SOFT; c.fillStyle = __glK.SOFT; c.lineWidth = 2; c.beginPath(); c.moveTo(x - gap + 4, (yT + yB) / 2); c.lineTo(x - 8, (yT + yB) / 2); c.stroke(); c.beginPath(); c.moveTo(x - 3, (yT + yB) / 2); c.lineTo(x - 10, (yT + yB) / 2 - 5); c.lineTo(x - 10, (yT + yB) / 2 + 5); c.fill(); }
    if (hot) { c.setLineDash([5, 4]); c.strokeStyle = '#7d838b'; c.lineWidth = 2; c.beginPath(); c.roundRect(x, yT, bw, yB - yT, 6); c.stroke(); c.setLineDash([]); c.fillStyle = 'rgba(141,146,153,.25)'; c.beginPath(); c.roundRect(x, yT, bw, yB - yT, 6); c.fill(); }
    else { c.fillStyle = t === 'CHIP' ? '#7d848d' : /REFUSED/.test(t) ? __glK.BAD : __glK.BOX; c.beginPath(); c.roundRect(x, yT, bw, yB - yT, 6); c.fill(); }
    txt(c, t, x + bw / 2, (yT + yB) / 2 + 1, 15, { font: 'cond', weight: 800, col: t === 'CHIP' ? '#eff2f7' : hot ? '#5d636b' : /REFUSED/.test(t) ? P.wrong : __glK.INK, align: 'center', base: 'middle', track: .06, max: bw - 10 });
    c.restore(); });
  mk.forEach(([t, tone], i) => { const a = __glC(m - i); if (a <= 0) return; const y = mk.length > 1 ? yT + 4 + i * ((yB - yT - 8) / (mk.length - 1)) : (yT + yB) / 2, good = tone !== 'bad', col = good ? '#2f9e62' : P.wrong;
    c.save(); c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = 3.2; c.lineCap = 'round'; c.beginPath();
    const gx = xe + 16; if (good) { c.moveTo(gx, y); c.lineTo(gx + 5, y + 5); c.lineTo(gx + 14, y - 6); } else { c.moveTo(gx + 1, y - 6); c.lineTo(gx + 12, y + 5); c.moveTo(gx + 12, y - 6); c.lineTo(gx + 1, y + 5); } c.stroke();
    txt(c, String(t).toUpperCase(), gx + 22, y + 1, 15, { font: 'cond', weight: 800, col, base: 'middle', track: .06, max: mw - 30 }); c.restore(); });
}
// (creator 1074) route with icons: each stage a round tile with its icon, its word under it small and muted; REFUSED in the
// wrong red, SHIP in the right green; with slots more than the stages, the row stops early (C++ ships at step 3 of Rust's 6)
// and its mark follows its last stage
function __glRouteIcons(c, W, H, s, p, st, mk, b, m, x0, xe, gap, bw) {
  const yM = H * .42, R = Math.min(32, H * .25), yW = yM + R + 16;
  __glName(c, p, 14, yM, x0 - 24, 20);
  let xEnd = x0;
  st.forEach((t, i) => { const a = __glC(b * st.length - i); if (a <= 0) return; const cx = x0 + i * (bw + gap) + bw / 2, bad = /REFUS/i.test(t), good = /SHIP/i.test(t) && !p.noGood;
    const col = bad ? P.wrong : good ? '#2f9e62' : '#3a3d42', tile = bad ? __glK.BAD : good ? __glK.GOOD : __glK.TILE;
    c.save(); c.globalAlpha = a;
    if (i) { const xa = cx - bw - gap + R + 8, xb = cx - R - 8; c.strokeStyle = __glK.FAINT; c.fillStyle = __glK.FAINT; c.lineWidth = 2; c.beginPath(); c.moveTo(xa, yM); c.lineTo(xb - 5, yM); c.stroke(); c.beginPath(); c.moveTo(xb, yM); c.lineTo(xb - 8, yM - 5); c.lineTo(xb - 8, yM + 5); c.fill(); }
    c.fillStyle = tile; c.beginPath(); c.arc(cx, yM, R, 0, Math.PI * 2); c.fill();
    __glIcon(c, t, cx, yM, R * 1.05, col);
    txt(c, t, cx, yW, 19, { font: 'cond', weight: 700, col: bad ? '#c4636a' : '#6b7077', align: 'center', base: 'middle', track: .1, max: bw + gap - 4 });
    c.restore(); xEnd = cx + R; });
  const gx0 = (Number(p.slots) || 0) > st.length ? xEnd + 22 : xe + 16;
  mk.forEach(([t, tone], i) => { const a = __glC(m - i); if (a <= 0) return; const y = mk.length > 1 ? yM - 12 + i * 24 : yM, good = tone !== 'bad', col = good ? '#2f9e62' : P.wrong;
    c.save(); c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = 3.2; c.lineCap = 'round'; c.beginPath();
    const gx = gx0; if (good) { c.moveTo(gx, y); c.lineTo(gx + 5, y + 5); c.lineTo(gx + 14, y - 6); } else { c.moveTo(gx + 1, y - 6); c.lineTo(gx + 12, y + 5); c.moveTo(gx + 12, y - 6); c.lineTo(gx + 1, y + 5); } c.stroke();
    txt(c, String(t).toUpperCase(), gx + 22, y + 1, 21, { font: 'cond', weight: 800, col, base: 'middle', track: .06, max: W - gx - 30 }); c.restore(); });
}
function __glDraw(p) { return (c, W, H, s) => { s = s || {}; (String(p.mode) === 'server' ? __glServer : String(p.mode) === 'route' ? __glRoute : __glProgram)(c, W, H, s, p); }; }
function build(p) {
  const g = new THREE.Group(), U = {};
  const stand = new THREE.Group(); stand.rotation.x = p.flat === false ? Math.PI / 2 : 0; g.add(stand); U.stand = stand; U.flat = p.flat !== false;
  const cd = card(Number(p.w) || __glW, Number(p.h) || __glH, __glDraw(p), { t: 2.4, col: __glK.CARD, side: __glK.SIDE, r: 5, ppu: 6, state: {} });
  stand.add(cd); U.print = cd.userData.print;
  g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; } });
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, on = __glE(ch.on ?? 1);
  g.visible = on > .002;
  U.stand.position.y = U.flat ? 0 : -40 * (1 - on); U.stand.scale.setScalar(Math.max(.001, .6 + .4 * on));
  reink(U.print, { m: Math.round(Math.max(0, ch.mark ?? 0) * 20) / 20, t: Math.round((ch.run ?? 0) * 60) / 60, b: Math.round(__glC(ch.build ?? 1) * 40) / 40, g: Math.round(__glC(ch.gc ?? 0) * 20) / 20 });
}
