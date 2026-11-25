// The collector's price in memory (chapter 5, the pause; the creator's comment 1113: "this 2 floating labels does not explain
// narration, lets show in better way that gc use memory 2x more"): one card, two rows of memory cells laid from the same left
// edge so their lengths compare at a glance. WHAT YOU USE: six filled cells. THE ROOM: the same six filled, then six more
// left empty (dashed), and ×2 at its end. on 0 → 1 the card; use 0 → 1 the used row's cells fill in turn; room 0 → 1 the
// room's row: its six used cells, then its six empty ones drawing out; x2 0 → 1 the ×2 badge; hi 0 → 1 the used row ringed
// ("what you actually use").
const __rxW = 720, __rxD = 168, __rxN = 6, __rxC = 28, __rxG = 7, __rxX0 = 186;
const __rxK = { INK: P.ink, SOFT: '#8a8f96', USED: '#8b929a', DASH: '#7d838b', CORAL: P.signal };
function __rxCl(v) { return Math.max(0, Math.min(1, v)); }
function __rxE(k) { const t = __rxCl(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function __rxDraw(c, W, H, s) {
  s = s || {};
  const use = __rxCl(s.use || 0), room = __rxCl(s.room || 0), x2 = __rxCl(s.x2 || 0), hi = __rxCl(s.hi || 0);
  const yA = 54, yB = 118, cell = (x, y, k, filled) => { if (k <= .01) return; c.save(); c.globalAlpha = k;
    if (filled) { c.fillStyle = __rxK.USED; rr(c, x, y - __rxC / 2, __rxC, __rxC, 5); c.fill(); }
    else { c.setLineDash([5, 4]); c.strokeStyle = __rxK.DASH; c.lineWidth = 2.6; rr(c, x + 1, y - __rxC / 2 + 1, __rxC - 2, __rxC - 2, 5); c.stroke(); c.setLineDash([]); }
    c.restore(); };
  const step = __rxC + __rxG;
  // the rows' names, at the left, both in ink
  txt(c, 'WHAT YOU USE', 22, yA + 1, 19, { font: 'cond', weight: 800, col: __rxK.INK, base: 'middle', track: .08 });
  txt(c, 'THE ROOM', 22, yB + 1, 19, { font: 'cond', weight: 800, col: __rxK.INK, base: 'middle', track: .08 });
  for (let i = 0; i < __rxN; i++) cell(__rxX0 + i * step, yA, __rxE(use * __rxN - i), true);
  for (let i = 0; i < 2 * __rxN; i++) { const k = i < __rxN ? __rxE(room * 2 * __rxN - i) : __rxE(room * 2 * __rxN - i); cell(__rxX0 + i * step, yB, k, i < __rxN); }
  // the used row ringed coral on "what you actually use"
  if (hi > .01) { c.save(); c.globalAlpha = hi; c.strokeStyle = __rxK.CORAL; c.lineWidth = 3; rr(c, __rxX0 - 8, yA - __rxC / 2 - 8, __rxN * step + 8, __rxC + 16, 9); c.stroke(); c.restore(); }
  // ×2 at the room's end
  if (x2 > .01) { const xe = __rxX0 + 2 * __rxN * step + 10; c.save(); c.globalAlpha = x2; txt(c, '×2', xe, yB + 2, 40, { font: 'cond', weight: 800, col: __rxK.CORAL, base: 'middle' }); c.restore(); }
}
function build(p) {
  const g = new THREE.Group(), U = {};
  const cd = card(__rxW, __rxD, __rxDraw, { t: 1.6, col: P.card, side: P.cardSide, r: 8, ppu: 3, state: {} });
  U.body = cd; g.add(cd); U.print = cd.userData.print; U.print.castShadow = false;
  g.traverse(o => { if (o.isMesh && o !== U.print) { o.castShadow = true; o.receiveShadow = true; } });
  g.userData = U;
  return g;
}
function update(g, p, ch, x) {
  const U = g.userData, on = __rxE(ch.on ?? 1); g.visible = on > .002; U.body.scale.setScalar(Math.max(.001, .9 + .1 * on));
  const q = (v, n) => Math.round(__rxCl(v) * n) / n;
  reink(U.print, { use: q(ch.use ?? 0, 48), room: q(ch.room ?? 0, 96), x2: q(ch.x2 ?? 0, 20), hi: q(ch.hi ?? 0, 20) });
}
