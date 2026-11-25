// Go's tasks spread across the cores (chapter 5, scene 23; the creator's comments 1065–1066, 2026-11-25: "the explanation
// of the go prefix explains nothing visually, as a viewer I got zero useful information about Go's mechanics"; "the layout
// does not focus the viewer on the important thing"). One card: the Go loop on its left, its go keyword lit (hi); one 0 → 1
// a single task card leaves the go line (a call that no longer waits: it became a tiny task); on the right the GO
// SCHEDULER and four core lanes: spread 0 → 1 the tasks are dealt across the lanes, a trickle growing into a crowd, each
// running along its lane and done at its end; run: the clock the tasks move on (drive it linearly); count: the plate.
const __gsW = 1180, __gsD = 520, __gsCX = 520;
const __gsCODE = ['for _, like := range likes {', '    go save(like)', '}'];
const __gsK = { INK: P.ink, SOFT: '#8a8f96', TILE: '#e4e6ea', CORAL: P.signal, LANE: '#2c2e33', LANES: '#3a3d42', GO: '#00add8' };
function __gsC(v) { return Math.max(0, Math.min(1, v)); }
function __gsE(k) { const t = __gsC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
const __gsLY = (i) => 142 + i * 56, __gsCORE = (k) => 196 + k * 66;
function __gsChip(c, x, y, w, h, a, label) {
  c.save(); c.globalAlpha = a; c.fillStyle = __gsK.CORAL; rr(c, x - w / 2, y - h / 2, w, h, h * .3); c.fill();
  if (label) txt(c, label, x, y + 1, h * .5, { font: 'mono', weight: 700, col: '#ffffff', align: 'center', base: 'middle' }); c.restore();
}
function __gsDraw(c, W, H, s) {
  s = s || {};
  c.fillStyle = 'rgba(38,40,44,.05)'; rr(c, 0, 0, W, 60, 6); c.fill(); c.fillStyle = 'rgba(38,40,44,.12)'; c.fillRect(0, 59, W, 1.5);
  logo(c, 'go-logo', 20, 14, 56, 32); txt(c, 'GO', 86, 31, 20, { font: 'cond', weight: 800, col: __gsK.INK, base: 'middle', track: .14 });
  txt(c, 'ONE LIKE, ONE TASK', W - 24, 31, 18, { font: 'cond', weight: 800, col: __gsK.SOFT, align: 'right', base: 'middle', track: .16 });
  c.fillStyle = 'rgba(38,40,44,.10)'; c.fillRect(__gsCX, 76, 1.5, H - 96);
  // the code, its go keyword lit
  const hi = __gsC(s.hi || 0);
  // (comment 1115) no warm wash behind the line: under the studio light any pale warm tint reads as yellow; the coral bar marks it
  if (hi > .01) { c.save(); c.globalAlpha = hi; c.fillStyle = __gsK.CORAL; rr(c, 12, __gsLY(1) - 22, 5, 44, 2.5); c.fill(); c.restore(); }
  __gsCODE.forEach((ln, i) => txt(c, ln, 28, __gsLY(i) + 1, 26, { font: 'mono', weight: 500, col: __gsK.INK, base: 'middle' }));
  if (hi > .01) { const cw = 26 * .6, x0 = 28 + 4 * cw; c.save(); c.globalAlpha = hi; c.fillStyle = __gsK.CORAL; rr(c, x0 - 5, __gsLY(1) - 16, 2 * cw + 10, 32, 6); c.fill(); txt(c, 'go', x0, __gsLY(1) + 1, 26, { font: 'mono', weight: 700, col: '#ffffff', base: 'middle' }); c.restore();
    c.save(); c.globalAlpha = hi; txt(c, 'go: start it as its own task, and don’t wait for it', 28, __gsLY(3) + 4, 21, { font: 'cond', weight: 600, col: __gsK.CORAL, base: 'middle', track: .02 }); c.restore(); }
  const one = __gsC(s.one || 0), sp = __gsC(s.spread || 0);
  // the scheduler and the cores
  const X = __gsCX + 30, L0 = X + 96, L1 = W - 28;
  txt(c, 'GO SCHEDULER', X, 100, 30, { font: 'cond', weight: 800, col: __gsK.INK, base: 'middle', track: .04 });
  txt(c, 'deals the tasks across every core, all at once', X, 132, 21, { font: 'cond', weight: 500, col: __gsK.SOFT, base: 'middle', track: .02 });
  for (let k = 0; k < 4; k++) { const y = __gsCORE(k);
    txt(c, 'CORE ' + (k + 1), X, y + 1, 20, { font: 'cond', weight: 800, col: __gsK.INK, base: 'middle', track: .1 });
    c.fillStyle = __gsK.LANE; rr(c, L0, y - 22, L1 - L0, 44, 8); c.fill(); }
  // the stream of tasks on each lane: a trickle that grows to a crowd as spread goes 0 → 1
  const T = s.t || 0, N = 9;
  if (sp > .01) for (let k = 0; k < 4; k++) { const y = __gsCORE(k), live = Math.max(1, Math.round(N * (.15 + .85 * __gsE(sp))));
    for (let i = 0; i < N; i++) { if (i >= live) break; const ph = ((T * .45 + i / N + k * .19) % 1 + 1) % 1, x = L0 + 24 + (L1 - L0 - 48) * ph;
      const a = Math.min(1, ph * 8, (1 - ph) * 8) * __gsC(sp * 4); __gsChip(c, x, y, 30, 24, a, ''); } }
  // the single task: a card leaving the go line and landing on the first core's lane (drawn over the lanes)
  if (one > .01 && sp < .6) { const e = __gsE(one), x0 = 330, y0 = __gsLY(1), x1 = L0 + 70, y1 = __gsCORE(0), x = x0 + (x1 - x0) * e, y = y0 + (y1 - y0) * e - 50 * Math.sin(Math.PI * e);
    const a = Math.min(1, one * 3) * (1 - __gsC((sp - .2) / .3)); __gsChip(c, x, y, 128, 34, a, 'save(like)');
    c.save(); c.globalAlpha = a * (1 - __gsC(sp / .2)); txt(c, 'a tiny task', x, y - 30, 15, { font: 'cond', weight: 800, col: __gsK.CORAL, align: 'center', base: 'middle', track: .08 }); c.restore(); }
  // (comment 1115) the plate neutral grey, as the lanes' tiles: its old pale peach rendered as butter yellow
  const ct = Math.round(s.count || 0); if (ct > 0) { c.fillStyle = __gsK.TILE; rr(c, X, H - 62, W - X - 24, 44, 8); c.fill();
    txt(c, 'TASKS STARTED', X + 18, H - 39, 18, { font: 'cond', weight: 800, col: __gsK.CORAL, base: 'middle', track: .14 });
    txt(c, ct.toLocaleString('en-US'), W - 44, H - 39, 24, { font: 'mono', weight: 700, col: __gsK.INK, align: 'right', base: 'middle' }); }
}
function build(p) {
  const g = new THREE.Group(), U = {};
  const cd = card(__gsW, __gsD, __gsDraw, { t: 1.6, col: P.card, side: P.cardSide, r: 8, ppu: 3, state: {} });
  U.body = cd; g.add(cd); U.print = cd.userData.print; U.print.castShadow = false;
  g.traverse(o => { if (o.isMesh && o !== U.print) { o.castShadow = true; o.receiveShadow = true; } });
  g.userData = U;
  return g;
}
function update(g, p, ch, x) {
  const U = g.userData, on = __gsE(ch.on ?? 1); g.visible = on > .002; U.body.scale.setScalar(Math.max(.001, .9 + .1 * on));
  const q = (v, n) => Math.round(v * n) / n;
  reink(U.print, { hi: q(__gsC(ch.hi ?? 0), 20), one: q(__gsC(ch.one ?? 0), 40), spread: q(__gsC(ch.spread ?? 0), 40), count: Math.round(ch.count ?? 0), t: q(ch.run ?? 0, 30) });
}
