// Heap sort's tree (sorting video, chapter 10): the race's 32 values as columns that lift from the row into a binary
// tree drawn flat above it (place 0 at the peak, place i's children at 2i+1 and 2i+2, pencil lines from parents to
// children), sorted by heap sort a comparison a tick (sim/sorts.js 'heap'): parents sink, the top is swapped to the end
// of the part still in the tree and drops into its slot in the row, where it belongs. A flat front view.
//   params: n, seed, kind, tall (units a value adds, 2.2), lv (a level's drop, 100), tw (the tree's width, 768)
//   in 0…1      the row shows                 tree 0…1    the columns lift into the tree (0: all in the row)
//   tick        the clock, in comparisons     hot 0…1     the compared parent and child in orange
//   lines 0…1   the tree's pencil lines       ptr 0…1     the `parent` chip by the sinking value
//   values 0…1  each value's number over it   name, meter, loop, m1, m2 (memo lines, params.memo) as the stage's
const HP = { step: 24, w: 21 };
const __hq = {};
const __hc = (v) => Math.max(0, Math.min(1, v)), __he = (p) => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2, __hsm = (u) => { u = __hc(u); return u * u * (3 - 2 * u); };
const heapRun = (p) => __hq[`${p.n}|${p.seed}|${p.kind}`] ??= SORT_RUN('heap', SORT_INPUT(p.n || 32, p.seed || 5, p.kind || 'shuffled'));
function build(p, x) {
  const g = new THREE.Group(), run = heapRun(p), n = run.n, H = (v) => 6 + (p.tall || 2.6) * v, LV = p.lv || 112, TW = p.tw || 1000, TY = 5 * LV + 130;
  const slot = (i) => { const d = Math.floor(Math.log2(i + 1)), j = i + 1 - (1 << d); return [((j + 0.5) / (1 << d) - 0.5) * TW, TY - d * LV]; };
  const rowX = (i) => (i - (n - 1) / 2) * HP.step;
  const bars = DS.bars(Array.from({ length: n }, (_, v) => H(v + 1)), 1, { w: HP.w, d: HP.w, r: 4, seed: 23 }); g.add(bars);
  g.add(DS.ground({ x0: rowX(0) - 40, x1: rowX(n - 1) + 40, z: HP.w / 2 + 2 }));
  // the tree's lines (parent slot to child slot) and a short ground under each slot in the tree
  const ln = DS.mark('under', (c, m) => {
    const st = m.state; if (!(st.a > 0.01)) return;
    c.save(); c.strokeStyle = DS.color('line'); c.lineCap = 'round';
    for (let i = 0; i < st.size; i++) {
      const [x0, y0] = slot(i), A = m.at([x0 - 14, y0, HP.w / 2 + 2]), B = m.at([x0 + 14, y0, HP.w / 2 + 2]);
      c.globalAlpha = st.a; c.lineWidth = DS.T.line.ground; c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(B[0], B[1]); c.stroke();
      if (i > 0) { const [px, py] = slot((i - 1) >> 1), P = m.at([px, py, 0]), C = m.at([x0, y0 + 40, 0]); c.globalAlpha = st.a * 0.8; c.lineWidth = DS.T.line.mark; KIT2D.pline(c, P[0], P[1] + 3, C[0], C[1], 1, { lw: DS.T.line.mark, seed: 300 + i }); }
    }
    c.restore();
  }, { a: 0, size: 0 });
  // the compare line between the two compared columns' tops
  const cm = DS.mark('over', (c, m) => {
    const st = m.state; if (!(st.a > 0.01)) return;
    const A = m.at([st.xa, st.ya + 10, 0]), B = m.at([st.xb, st.yb + 10, 0]);
    c.save(); c.globalAlpha *= st.a; c.strokeStyle = DS.color('hero'); c.lineWidth = 2.6; c.setLineDash([6, 5]); c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(B[0], B[1]); c.stroke(); c.restore();
  }, { a: 0 });
  g.add(ln, cm);
  const vals = Array.from({ length: n }, (_, v) => { const m = DS.printFront(34, 22, (c, w, h) => DS.textEm(c, String(v + 1), w / 2, h / 2, 17, { face: 'numeral', align: 'center', base: 'middle', col: 'ink' }), { ppu: 8 }); m.userData.face = 'camera'; m.visible = false; g.add(m); return m; });
  const po = { size: 16, fill: 'cream', txt: 'ink' }, ps = DS.chipSize('parent', po), ptr = DS.printFront(ps[0] + 10, ps[1] + 12, (c, w, h) => DS.chipDraw(c, 'parent', w / 2 - 2, h / 2 - 3, po), { ppu: 6 }); ptr.userData.face = 'camera'; ptr.visible = false; g.add(ptr);
  const name = p.name || 'heap', cs = DS.chipSize(name, { size: 26 }), nm = DS.printFront(cs[0] + 12, cs[1] + 14, (c, w, h) => DS.chipDraw(c, name, w / 2 - 2, h / 2 - 3, { size: 26 }), { ppu: 5 });
  nm.position.set(-TW / 2 + (cs[0] + 12) / 2, TY + 60, 0); nm.userData.face = 'camera'; g.add(nm);
  const cw = 118, chh = 84, cnt = DS.printFront(cw, chh, (c, w, h, st) => {
    c.save(); c.translate(w / 2, h / 2); c.fillStyle = DS.color('cream'); KIT2D.wobRR(c, w - 6, h - 6, 8, 61, 0.5); c.fill(); c.strokeStyle = DS.color('line'); c.lineWidth = 1.6; c.stroke(); c.restore();
    DS.textEm(c, String(st ? st.n : 0), w / 2, h * 0.44, 34, { face: 'numeral', align: 'center', base: 'middle', col: 'ink' });
    DS.captionDraw(c, 'comparisons', w / 2, h * 0.8, { size: 9, spacing: 2, align: 'center' });
  }, { ppu: 5, state: { n: 0 } });
  cnt.position.set(TW / 2 - cw / 2, TY + 66, 0); cnt.userData.face = 'camera'; g.add(cnt);
  const loop = DS.loop(cnt, { pad: 9, p: 0 }); g.add(loop);
  const memo = String(p.memo || '').split('|').filter(s => s.trim());
  const mm = DS.mark('over', (c, m) => {
    const st = m.state, r = m.rect(cnt); if (!r) return;
    const em = Math.max(17, r[3] * 0.27), lh = em * 1.32, rx = r[0] - em * 0.7, yb = r[1] + r[3] * 0.62;
    c.save(); st.lines.forEach(([txt, a], i) => { if (!(a > 0.01)) return; const hero = txt[0] === '*'; c.globalAlpha = a; DS.textEm(c, hero ? txt.slice(1) : txt, rx, yb - (st.lines.length - 1 - i) * lh, em, { face: 'code', align: 'right', base: 'middle', col: hero ? 'hero' : 'ink' }); }); c.restore();
  }, { lines: [] }, { track: [cnt] });
  g.add(mm);
  g.userData.hp = { bars, ln, cm, vals, ptr, nm, cnt, loop, mm, memo, slot, rowX, H };
  return g;
}
function update(o, p, ch, x) {
  const S = o.userData.hp, run = heapRun(p), n = run.n, T = run.ticks, tr = __hc(ch.tree ?? 0), hot = __hc(ch.hot ?? 0), va = __hc(ch.values ?? 0), inA = __hc(ch.in ?? 1);
  const t = Math.max(0, Math.min(T, ch.tick ?? 0)), k = Math.floor(t), f0 = k >= T ? 0 : t - k, f = __hsm((f0 - 0.35) / 0.65);
  const size = (q) => q >= T ? 0 : run.spans[2 * q + 1];
  // a place's spot at tick q: its slot in the tree (lifting in, staggered by place, as `tree` goes 0 → 1) or in the row
  const lag = (i) => __he(__hc(tr * 1.6 - (i / n) * 0.6));
  const pos = (q, i) => { const r = S.rowX(i); if (i >= size(q)) return [r, 0]; const s = S.slot(i), e = lag(i); return [r + (s[0] - r) * e, s[1] * e]; };
  const fa = k * n, fb = Math.min(T, k + 1) * n, ia = new Int16Array(n), ib = new Int16Array(n);
  for (let i = 0; i < n; i++) { ia[run.frames[fa + i] - 1] = i; ib[run.frames[fb + i] - 1] = i; }
  const live = k < T, cmp = live ? [run.pairs[2 * k], run.pairs[2 * k + 1]] : null, cmpV = cmp ? cmp.map(i => run.frames[fa + i]) : [];
  for (let v = 1; v <= n; v++) {
    const A = pos(k, ia[v - 1]), B = live ? pos(k + 1, ib[v - 1]) : A, e = __he(f), moving = A[0] !== B[0] || A[1] !== B[1];
    // a value in the tree lifts on its way in (staggered by place); one leaving drops along an arc
    const xx = A[0] + (B[0] - A[0]) * e, yy = A[1] + (B[1] - A[1]) * e;
    const lift = moving ? Math.sin(Math.PI * f) * 26 : 0, kk = live && f0 < 0.6 && cmpV.includes(v) ? hot * __hsm(f0 / 0.1) : 0;
    S.bars.userData.set(v - 1, 0, { x: xx, y: inA > 0.01 ? yy + lift : -10000, z: moving ? 12 : 0, k: kk });
    const m = S.vals[v - 1]; m.visible = va > 0.01 && inA > 0.01; m.material.opacity = va; m.position.set(xx, yy + lift + S.H(v) + 12, 2);
  }
  DS.set(S.ln, { a: __hc(ch.lines ?? 0) * tr, size: Math.max(size(k), k < T ? size(k) : 0) });
  if (live && f0 < 0.6) {
    const [i, j] = cmp, A = pos(k, i), B = pos(k, j);
    DS.set(S.cm, { a: hot * __hsm(f0 / 0.1) * (1 - __hc((f0 - 0.45) / 0.15)), xa: A[0], ya: A[1] + S.H(cmpV[0]), xb: B[0], yb: B[1] + S.H(cmpV[1]) });
  } else DS.set(S.cm, { a: 0 });
  { const h = live ? run.held[k] : -1, a = __hc(ch.ptr ?? 0) * (h >= 0 ? 1 : 0); S.ptr.visible = a > 0.01 && tr > 0.5; S.ptr.material.opacity = a; if (h >= 0) { const P = pos(k, h); S.ptr.position.set(P[0] - 52, P[1] + 22, 4); } }
  const counted = Math.min(T, k + (live && f0 >= 0.15 ? 1 : 0)); DS.reprint(S.cnt, { n: counted });
  { const a = __hc(ch.meter ?? 1) * inA; S.cnt.visible = a > 0.01; S.cnt.material.opacity = a; }
  { const a = __hc(ch.name ?? 1) * inA; S.nm.visible = a > 0.01; S.nm.material.opacity = a; }
  DS.set(S.loop, { p: __hc(ch.loop ?? 0) });
  DS.set(S.mm, { lines: S.memo.map((tx, i) => [tx, __hc(ch[`m${i + 1}`] ?? 0)]) });
}
