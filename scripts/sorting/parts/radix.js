// Radix sort (sorting video, chapter 13's coda): the race's 32 values as thin bars facing the viewer, ten buckets
// 0…9 under them. Pass one drops each value into the bucket of its last digit and collects them back bucket by bucket;
// pass two does the same by the tens digit, and the row is sorted. The digit in use is orange on each value's number.
// No comparison is made: the counter stays at 0.
//   params: n (32), seed (5), w (640), name ('radix')
//   in 0…1   the row and the buckets    pass 0…4   0→1 drop by ones, 1→2 collect, 2→3 drop by tens, 3→4 collect
//   meter 0…1  the counter (0 comparisons)
const __rx = (v) => Math.max(0, Math.min(1, v)), __rxe = (p) => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
function radixPlan(p) {
  const n = p.n || 32, a0 = SORT_INPUT(n, p.seed || 5, 'shuffled'), passes = [];
  let row = a0.slice();
  for (const div of [1, 10]) {
    const buckets = Array.from({ length: 10 }, () => []); row.forEach(v => buckets[Math.floor(v / div) % 10].push(v));
    const next = buckets.flat(); passes.push({ div, from: row.slice(), buckets, to: next }); row = next;
  }
  return { n, a0, passes };
}
function build(p, x) {
  const g = new THREE.Group(), Pl = radixPlan(p), n = Pl.n, W = p.w || 640, CW = W + 60, CH = 520;
  const card = DS.printFront(CW, CH, (c, w, h, st) => {
    if (!st) return;
    const x0 = 30, step = W / n, bw = step * 0.66, rowBase = 170, hk = 3.4, bkTop = 300, bkH = 150, bkW = W / 10 - 10, bkX = (b) => x0 + b * (W / 10) + 5;
    const rowPos = (i) => [x0 + i * step + (step - bw) / 2, rowBase, bw];
    const bkPos = (b, j) => { const sw = (bkW - 8) / 10; return [bkX(b) + 4 + j * sw, bkTop + bkH - 6, sw - 1.5]; };
    c.save(); c.globalAlpha *= st.in;
    // buckets: open boxes with their digit under them
    for (let b = 0; b < 10; b++) { const bx = bkX(b); c.strokeStyle = DS.color('line'); c.lineWidth = 2.2; c.beginPath(); c.moveTo(bx, bkTop); c.lineTo(bx, bkTop + bkH); c.lineTo(bx + bkW, bkTop + bkH); c.lineTo(bx + bkW, bkTop); c.stroke(); DS.textEm(c, String(b), bx + bkW / 2, bkTop + bkH + 24, 24, { face: 'numeral', align: 'center', base: 'middle', col: 'ink' }); }
    c.strokeStyle = DS.color('line'); c.lineWidth = 2.2; c.beginPath(); c.moveTo(x0 - 8, rowBase); c.lineTo(x0 + W + 8, rowBase); c.stroke();
    // which pass: a value's spot is a mix of where it was and where it goes, staggered
    const ps = st.pass, q = Math.min(1, Math.floor(ps / 2)), phase = ps - 2 * q, P = Pl.passes[Math.min(1, q)], done = ps >= 4;
    const bars = [];
    for (const v of Pl.a0) {
      let A, B, u;
      const bi = Math.floor(v / P.div) % 10, j = P.buckets[bi].indexOf(v);
      if (done) { A = B = rowPos(Pl.passes[1].to.indexOf(v)); u = 1; }
      else if (phase < 1) { const i = P.from.indexOf(v); A = rowPos(i); B = bkPos(bi, j); u = __rxe(__rx((phase - (i / n) * 0.5) / 0.5)); }
      else { const k = P.to.indexOf(v); A = bkPos(bi, j); B = rowPos(k); u = __rxe(__rx((phase - 1 - (k / n) * 0.5) / 0.5)); }
      const xx = A[0] + (B[0] - A[0]) * u, yy = A[1] + (B[1] - A[1]) * u - Math.sin(Math.PI * u) * 40, ww = A[2] + (B[2] - A[2]) * u;
      bars.push([v, xx, yy, ww]);
    }
    for (const [v, xx, yy, ww] of bars) {
      const hh = 6 + v * hk; c.fillStyle = DS.color('rest'); c.beginPath(); KIT2D.rr(c, xx, yy - hh, ww, hh, 2); c.fill(); c.strokeStyle = DS.color('line'); c.lineWidth = 1.4; c.stroke();
      if (ww > 9) { const s = String(v).padStart(2, ' '), digit = q === 0 ? 1 : 0, fs = 12; const tx = xx + ww / 2; const t0 = s[0] === ' ' ? '' : s[0], t1 = s[1];
        DS.textEm(c, t0, tx - 3.5, yy - hh - 10, fs, { face: 'numeral', align: 'center', base: 'middle', col: !done && digit === 0 ? 'hero' : 'ink' });
        DS.textEm(c, t1, tx + 3.5, yy - hh - 10, fs, { face: 'numeral', align: 'center', base: 'middle', col: !done && digit === 1 ? 'hero' : 'ink' }); }
    }
    if (st.meter > 0.01) { c.globalAlpha = st.in * st.meter; DS.textEm(c, '0', x0 + W, 40, 48, { face: 'numeral', align: 'right', base: 'middle', col: 'ink' }); DS.captionDraw(c, 'comparisons', x0 + W, 76, { size: 12, spacing: 2, align: 'right' }); }
    { const o = { size: 26 }; c.globalAlpha = st.in; DS.chipDraw(c, p.name || 'radix', x0 + DS.chipSize(p.name || 'radix', o)[0] / 2, 40, o); }
    c.restore();
  }, { ppu: 2, state: null });
  card.position.set(0, CH / 2, 0); card.userData.face = 'camera'; g.add(card);
  g.userData.rx = { card };
  return g;
}
function update(o, p, ch, x) {
  const C = o.userData.rx.card, a = __rx(ch.in ?? 1); C.visible = a > 0.01;
  DS.reprint(C, { in: +a.toFixed(2), pass: +Math.max(0, Math.min(4, ch.pass ?? 0)).toFixed(3), meter: +__rx(ch.meter ?? 1).toFixed(2) });
}
