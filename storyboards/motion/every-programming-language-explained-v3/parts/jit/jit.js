// The hot spot compiled (2026-11-16 rebuild, chapter 7, scene 29): a speed dial lying on the paper, its needle low while
// the engine reads text, swinging high once the hot line is compiled; beside it a row of eight machine cells for this
// device's chip, stamped in one after another, MACHINE CODE under them.
// channels: on 0 → 1; stamp 0 → 1 the cells drop in; speed 0 → 1 the needle swings from SLOW to FAST.
// (2026-11-16) feed 0 → 1 a gold trace draws on the paper from the hot line (param feed) to the strip and a signal runs
// it in; runs (number) each whole run a pulse passes through the cells. MACHINE CODE now sits above the strip.
const __jtK = { INK: P.ink, SOFT: P.inkSoft, ON: P.blue, OFF: '#060607', PANE: P.caseSide, LED: P.signal, DIAL: P.card, DIALS: P.paperEdge };
function __jtC(v) { return Math.max(0, Math.min(1, v)); }
function __jtE(k) { const t = __jtC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function build(p) {
  const g = new THREE.Group(), U = {}, bits = String(p.bits || '10110010');
  U.dial = card(150, 96, (c, W, D, s) => { s = s || {}; const cx = W / 2, cy = D - 22, R = 58, a = Math.PI * (1 - (.12 + .76 * (s.v || 0)));
    // (creator, 2026-11-19 "colour of gauge is almost invisible, don't use that light yellow") the dial's track is the ink's soft grey
    c.save(); c.globalAlpha = .38; c.strokeStyle = __jtK.SOFT; c.lineWidth = 10; c.beginPath(); c.arc(cx, cy, R, Math.PI, 0); c.stroke(); c.restore();
    c.strokeStyle = __jtK.LED; c.lineWidth = 10; c.beginPath(); c.arc(cx, cy, R, Math.PI, Math.PI + Math.PI * (.12 + .76 * (s.v || 0))); c.stroke();
    c.strokeStyle = __jtK.INK; c.lineWidth = 3.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * (R - 12), cy - Math.sin(a) * (R - 12)); c.stroke(); c.fillStyle = __jtK.INK; c.beginPath(); c.arc(cx, cy, 5, 0, 7); c.fill();
    txt(c, 'SLOW', cx - R, cy + 14, 11, { font: 'cond', weight: 800, col: __jtK.SOFT, align: 'center', base: 'middle', track: .14 }); txt(c, 'FAST', cx + R, cy + 14, 11, { font: 'cond', weight: 800, col: __jtK.SOFT, align: 'center', base: 'middle', track: .14 });
  }, { t: 2, col: __jtK.DIAL, side: __jtK.DIALS, r: 6, ppu: 8, state: { v: 0 } });
  U.dial.traverse(m => { if (m.isMesh && !m.userData.flat) m.castShadow = true; }); g.add(U.dial);
  const pane = rbox(176, 4, 30, __jtK.PANE, { r: 5, bevel: .6 }); pane.position.set(200, 0, 0); g.add(pane); U.pane = pane;
  const cellG = __shared('kcell', () => rbox(14, 4, 14, '#060607', { r: 2, bevel: .6 }).geometry);
  U.cells = [...bits].map((b, j) => { const m = new THREE.Mesh(cellG, mat(b === '1' ? __jtK.ON : __jtK.OFF)); m.position.set(200 - 88 + 15.5 + 20.1 * j, 4, 0); m.visible = false; g.add(m); return m; });
  U.label = ink(200, 22, (c, W, D) => txt(c, 'MACHINE CODE', W / 2, D / 2 + 1, 13, { font: 'cond', weight: 800, col: __jtK.SOFT, align: 'center', base: 'middle', track: .2 }), { ppu: 8, state: 1 });
  U.label.position.set(200, .05, -32); U.label.material.depthWrite = false; U.label.material.transparent = true; g.add(U.label);
  // (2026-11-16, comment 416) the hot line's way into the strip: a flat gold trace on the paper from the line (feed:
  // [[x, z], …] from the node) to the strip, a signal running it as the cells fill; then a pulse through the cells per run
  U.feed = (Array.isArray(p.feed) && p.feed.length > 1 ? p.feed : [[200, 120], [200, 15]]).map(q => [Number(q[0]), Number(q[1])]);
  U.fL = []; U.fLen = 0; for (let i = 1; i < U.feed.length; i++) { const l = Math.hypot(U.feed[i][0] - U.feed[i - 1][0], U.feed[i][1] - U.feed[i - 1][1]); U.fL.push(l); U.fLen += l; }
  const gold = mat(P.pad);
  U.traces = U.fL.map((l, i) => { const a = U.feed[i], b = U.feed[i + 1], m = new THREE.Mesh(__shared('jtTr', () => new THREE.BoxGeometry(1, .5, 1)), gold); m.userData.seg = { a, b, l }; m.visible = false; g.add(m); return m; });
  U.sig = likeDot(5); U.sig.visible = false; g.add(U.sig);
  U.pulse = new THREE.Mesh(__shared('jtPulse', () => new THREE.SphereGeometry(5, 16, 10)), glow(P.signal || P.signal)); U.pulse.userData.flat = true; U.pulse.visible = false; g.add(U.pulse);
  g.userData = U; return g;
}
function __jtAt(U, d) { d = Math.max(0, Math.min(U.fLen, d)); for (let i = 0; i < U.fL.length; i++) { if (d <= U.fL[i] || i === U.fL.length - 1) { const a = U.feed[i], b = U.feed[i + 1], f = U.fL[i] ? Math.min(1, d / U.fL[i]) : 0; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; } d -= U.fL[i]; } return U.feed[0]; }
function update(g, p, ch) {
  const U = g.userData, on = __jtE(ch.on ?? 1), st = __jtC(ch.stamp ?? 0), sp = __jtC(ch.speed ?? 0);
  g.visible = on > .002; U.dial.scale.setScalar(Math.max(.001, on)); U.pane.visible = on > .5;
  reink(U.dial.userData.print, { v: Math.round(__jtE(sp) * 40) / 40 });
  U.cells.forEach((m, j) => { const k = __jtC(st * 9 - j); m.visible = k > .002; if (m.visible) { const e = __jtE(k), s = Math.max(.001, .15 + .85 * e); m.position.y = 4 + (1 - e) * 14; m.scale.set(s, s, s); } });
  U.label.material.opacity = Math.round(__jtC(st * 3) * 20) / 20;
  // the trace draws from the line, the signal runs it into the strip
  const fd = __jtC(ch.feed ?? 0), drawn = U.fLen * __jtE(__jtC(fd / .45)); let acc = 0;
  U.traces.forEach(m => { const { a, b, l } = m.userData.seg, k = Math.max(0, Math.min(l, drawn - acc)); acc += l; m.visible = k > .5 && on > .5; if (!m.visible) return; const dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l; m.position.set(a[0] + dx * k / 2, .3, a[1] + dz * k / 2); m.scale.set(Math.abs(dx) * k + 2.2 * Math.abs(dz), 1, Math.abs(dz) * k + 2.2 * Math.abs(dx)); });
  { const k = __jtC((fd - .3) / .7); U.sig.visible = k > .002 && k < .995 && on > .5; if (U.sig.visible) { const q = __jtAt(U, U.fLen * __jtE(k)); U.sig.position.set(q[0], 1, q[1]); } }
  // each whole run of runs: a pulse passes through the eight cells, left to right
  { const r = Number(ch.runs ?? 0), f = r - Math.floor(r); U.pulse.visible = r > .002 && f > .01 && f < .99 && st > .99; if (U.pulse.visible) { U.pulse.position.set(200 - 88 + 15.5 + 20.1 * 7 * f, 9, 0); U.pulse.scale.setScalar(Math.min(1, f * 8, (1 - f) * 8)); }
    U.cells.forEach((m, j) => { const d = U.pulse.visible ? Math.abs(f * 7 - j) : 9; m.position.y = st > .99 ? 4 + Math.max(0, 1 - d) * 3 : m.position.y; }); }
}
