// Four hundred shuffles (sorting video, chapter 13): Timsort's comparisons on 400 shuffles of 32 values (seeds
// 1001–1400, sim/sorts.js) as a dot plot facing the viewer: an axis of counts, the floor as a dashed line at 118, the
// race's own 114 as one orange dot, the 400 dots raining down into their stacks, the average's line at 120.
//   params: lo, hi (the axis, 108…132), floor (118), w (900), h (300)
//   in 0…1 the axis   one 0…1 the race's dot   rain 0…1 the dots fall in   avg 0…1 the average's line   fl 0…1 the floor line
const __dc = (v) => Math.max(0, Math.min(1, v));
let __dts = null;
const dotsCounts = () => __dts ??= Array.from({ length: 400 }, (_, i) => SORT_RUN('tim', SORT_INPUT(32, 1001 + i, 'shuffled')).ticks);
function build(p, x) {
  const g = new THREE.Group(), W = p.w || 900, Hh = p.h || 300, lo = p.lo || 108, hi = p.hi || 132, CW = W + 80, CH = Hh + 120;
  const counts = dotsCounts(), avg = counts.reduce((a, b) => a + b, 0) / counts.length, X = (v) => 40 + (v - lo) / (hi - lo) * W, base = Hh + 20;
  const slotOf = []; const seen = {}; counts.forEach((v, i) => { const s = seen[v] = (seen[v] ?? 0) + 1; slotOf[i] = s - 1; });
  const card = DS.printFront(CW, CH, (c, w, h, st) => {
    if (!st) return;
    c.save(); c.globalAlpha *= st.in;
    c.strokeStyle = DS.color('line'); c.lineWidth = 2.2; c.beginPath(); c.moveTo(30, base); c.lineTo(40 + W + 10, base); c.stroke();
    for (let v = lo; v <= hi; v += 2) { c.lineWidth = 1.4; c.beginPath(); c.moveTo(X(v), base); c.lineTo(X(v), base + 8); c.stroke(); DS.textEm(c, String(v), X(v), base + 24, 16, { face: 'code', align: 'center', base: 'middle', col: 'ink' }); }
    DS.captionDraw(c, 'comparisons, 400 shuffles of 32', 40 + W / 2, base + 52, { size: 13, spacing: 2, align: 'center' });
    // the floor: a dashed line at 118
    if (st.fl > 0.01) { c.save(); c.globalAlpha *= st.fl; c.setLineDash([8, 6]); c.lineWidth = 2.4; c.strokeStyle = DS.color('hero'); c.beginPath(); c.moveTo(X(p.floor || 118), base); c.lineTo(X(p.floor || 118), 26); c.stroke(); c.setLineDash([]); DS.textEm(c, `floor ${p.floor || 118}`, X(p.floor || 118) - 10, 18, 22, { face: 'strong', align: 'right', base: 'middle', col: 'hero' }); c.restore(); }
    const r = 3.4, step = 2 * r + 1.1;
    counts.forEach((v, i) => {
      const u = __dc((st.rain - (i / counts.length) * 0.8) / 0.2); if (u <= 0) return;
      const s = slotOf[i], col = s % 3, row = Math.floor(s / 3), tx = X(v) + (col - 1) * (2 * r + 0.8), ty = base - r - 2 - row * step, y = ty - (1 - u * u) * (ty - 10);
      c.fillStyle = DS.color('line'); c.globalAlpha = st.in * Math.min(1, u * 3) * 0.85; c.beginPath(); c.arc(tx, y, r, 0, Math.PI * 2); c.fill();
    });
    c.globalAlpha = st.in;
    if (st.avg > 0.01) { c.save(); c.globalAlpha *= st.avg; c.lineWidth = 2.4; c.strokeStyle = DS.color('line'); c.beginPath(); c.moveTo(X(avg), base); c.lineTo(X(avg), 26 + (1 - st.avg) * (base - 26)); c.stroke(); DS.textEm(c, `average ${avg.toFixed(0)}`, X(avg) + 10, 18, 22, { face: 'strong', align: 'left', base: 'middle', col: 'ink' }); c.restore(); }
    if (st.one > 0.01) { c.save(); c.globalAlpha *= st.one; const y = base - 60; c.fillStyle = DS.color('hero'); c.beginPath(); c.arc(X(114), y, 7, 0, Math.PI * 2); c.fill(); DS.textEm(c, 'race one: 114', X(114) - 14, y, 20, { face: 'strong', align: 'right', base: 'middle', col: 'hero' }); c.restore(); }
    c.restore();
  }, { ppu: 2, state: null });
  card.position.set(0, CH / 2, 0); card.userData.face = 'camera'; g.add(card);
  g.userData.dt = { card };
  return g;
}
function update(o, p, ch, x) {
  const C = o.userData.dt.card, a = __dc(ch.in ?? 1); C.visible = a > 0.01;
  DS.reprint(C, { in: +a.toFixed(2), one: +__dc(ch.one ?? 0).toFixed(2), rain: +__dc(ch.rain ?? 0).toFixed(3), avg: +__dc(ch.avg ?? 0).toFixed(2), fl: +__dc(ch.fl ?? 0).toFixed(2) });
}
