// The frame strip above the phone (chapter 5, scene 22 "a phone screen drawing sixty pictures a second"): a cream card
// standing upright over the standing phone, its face toward the phone's screen side (+z): time as a row of evenly spaced
// dark ticks, one per picture drawn, new ticks entering at the right and the row moving left, 60 / s at its left end.
// When the collector walks at the wrong moment, one tick never comes: its slot stays empty, outlined red, DROPPED FRAME
// under it in red (the one red thing), and a grey GC bar lies over the slot while the collector holds the program up.
// on 0 → 1 the card rises into place; run: a clock in seconds (drive it linearly), the ticks' time; gap: the number of
// the tick that never comes (-1 none); gc 0 → 1 → 0 the grey GC bar over that slot.
const __fsK = { CARD: P.paperHi, SIDE: P.paperEdge, INK: P.ink, SOFT: P.inkSoft, RED: P.wrong, GREY: '#8d9299' };
const __fsW = 300, __fsH = 92, __fsX0 = 112, __fsSP = 14, __fsRATE = 7;
function __fsC(v) { return Math.max(0, Math.min(1, v)); }
function __fsE(k) { const t = __fsC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function __fsDraw(c, W, H, s) {
  s = s || {}; const xL = __fsX0, xR = W - 14, yT = 16, yB = 58, n = s.n || 0, gap = s.gap ?? -1;
  txt(c, '60 / s', 14, (yT + yB) / 2 + 2, 28, { font: 'cond', weight: 800, col: __fsK.INK, base: 'middle', track: .06 });
  c.save(); c.beginPath(); c.rect(xL - 2, 0, xR - xL + 4, H); c.clip();
  // the baseline the ticks stand on
  c.fillStyle = 'rgba(38,40,44,.18)'; c.fillRect(xL, yB + 3, xR - xL, 1.4);
  const first = Math.max(0, Math.ceil(n - (xR - xL) / __fsSP) - 1);
  for (let i = first; i <= Math.floor(n); i++) {
    const x = xR - (n - i) * __fsSP; if (x < xL - 6) continue;
    // (a new tick comes in at the right end growing from nothing as it moves, never popping in)
    const a = __fsC((x - xL) / 18) * __fsC((xR - x) / __fsSP + .1);
    const dv = (s.dv ?? -1) >= 0 && i >= s.dv; // (comment 442) from tick dv on, each frame delivered in time: green, one by one
    if (i === gap || (!dv && s.miss >= 0 && i >= s.miss)) {
      c.save(); c.globalAlpha = a; c.strokeStyle = __fsK.RED; c.lineWidth = 2.6; c.beginPath(); c.roundRect(x - 5.5, yT - 3, 11, yB - yT + 6, 3); c.stroke(); c.restore();
      continue;
    }
    c.save(); c.globalAlpha = a; c.fillStyle = (s.ok || 0) > .5 || dv ? '#2fa266' : '#7f96d6' /* (frosted) a frame in the bits' blue, not black */; c.beginPath(); c.roundRect(x - 2.6, yT, 5.2, yB - yT, 2); c.fill(); c.restore();
  }
  c.restore();
  // the dropped frame's name under its slot, and the collector's grey bar over it
  if (gap >= 0 && n >= gap) {
    const x = xR - (n - gap) * __fsSP;
    if (x > xL - 6) {
      const a = __fsC((x - xL) / 18) * __fsC((xR - x) / __fsSP + .1);
      c.save(); c.globalAlpha = a; txt(c, 'DROPPED FRAME', Math.max(xL + 52, Math.min(xR - 52, x)), yB + 22, 14, { font: 'cond', weight: 800, col: __fsK.RED, align: 'center', base: 'middle', track: .1 }); c.restore();
      if ((s.gc || 0) > .01) { c.save(); c.globalAlpha = s.gc * a; c.fillStyle = 'rgba(141,146,153,.62)'; c.beginPath(); c.roundRect(x - 3 * __fsSP, yT - 8, 4 * __fsSP, yB - yT + 16, 4); c.fill();
        txt(c, 'GC', x - 2 * __fsSP, (yT + yB) / 2 + 1, 14, { font: 'cond', weight: 800, col: '#2f343a', align: 'center', base: 'middle',   track: .1 });   /* (inside the bar: above it the card's edge cut it) */ c.restore(); }
    }
  }
}
function build(p) {
  const g = new THREE.Group(), U = {};
  // (flat: lying on the paper, for a camera square over it)
  const stand = new THREE.Group(); stand.rotation.x = p.flat ? 0 : Math.PI / 2; g.add(stand); U.stand = stand; U.flat = !!p.flat;
  const cd = card(__fsW, __fsH, __fsDraw, { t: 2.4, col: __fsK.CARD, side: __fsK.SIDE, r: 4, ppu: 6, state: {} });
  stand.add(cd); U.print = cd.userData.print; U.card = cd;
  g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, on = __fsE(ch.on ?? 1);
  g.visible = on > .002;
  U.stand.position.y = U.flat ? 0 : -40 * (1 - on); U.stand.scale.setScalar(Math.max(.001, .6 + .4 * on));
  const n = Math.max(0, (ch.run ?? 0) * __fsRATE);
  reink(U.print, { n: Math.round(n * 12) / 12, gap: Math.round(ch.gap ?? -1), gc: Math.round(__fsC(ch.gc ?? 0) * 20) / 20, miss: Math.round(ch.miss ?? -1), ok: (ch.ok ?? 0) > .5 ? 1 : 0, dv: Math.round(ch.deliver ?? -1) });
}
