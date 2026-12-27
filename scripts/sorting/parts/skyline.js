// A skyline (sorting video, chapter 11): a big row (1,000 values) drawn as one pencil skyline on a card-less strip
// facing the viewer, sorted by one algorithm (sim/sorts.js, the row kept every `every` comparisons), its name chip at
// the left, its counter card at the right. Under it, brackets under the stretches already in order (runs).
//   params: n (1000), algo (tim | merge), kind (shuffled | reversed | runs), seed (5), w (1100), h (230), name, every
//   in 0…1      the skyline draws on, left to right     tick       the clock, in comparisons
//   runs 0…1    brackets under the stretches in order (at least 2 % of the row)
//   name 0…1, meter 0…1, loop 0…1 (a pencil loop round the counter), hot 0…1 (the skyline's top line in orange)
const __sk = {};
const __skc = (v) => Math.max(0, Math.min(1, v));
const skyRun = (p) => __sk[`${p.algo}|${p.kind}|${p.n}|${p.seed}|${p.every}`] ??= SORT_RUN(p.algo || 'tim', SORT_INPUT(p.n || 1000, p.seed || 5, p.kind || 'shuffled'), p.every || 20);
function skyRow(run, t) { const q = t >= run.ticks ? run.frames.length / run.n - 1 : Math.floor(Math.max(0, t) / run.every); return run.frames.subarray(q * run.n, (q + 1) * run.n); }
function build(p, x) {
  const g = new THREE.Group(), run = skyRun(p), n = run.n, W = p.w || 1100, Hh = p.h || 230, PAD = 14;
  const sky = DS.printFront(W + 2 * PAD, Hh + 70, (c, w, h, st) => {
    if (!st) return;
    const row = skyRow(run, st.t), x0 = PAD, base = Hh + 8, bw = W / n, reach = __skc(st.in) * n;
    c.save();
    c.beginPath(); c.moveTo(x0, base);
    for (let i = 0; i < reach; i++) { const y = base - row[i] / n * Hh; c.lineTo(x0 + i * bw, y); c.lineTo(x0 + (i + 1) * bw, y); }
    c.lineTo(x0 + reach * bw, base); c.closePath();
    c.fillStyle = DS.color('rest'); c.fill();
    c.globalAlpha = 0.35; c.fillStyle = KIT2D.tx('hatch', { col: DS.color('line'), gap: 4, lw: 1, angle: -0.6 }); c.fill(); c.globalAlpha = 1;
    c.strokeStyle = DS.color(st.hot > 0.5 ? 'hero' : 'line'); c.lineWidth = 1; c.globalAlpha = 0.7; c.lineJoin = 'round'; c.beginPath();
    for (let i = 0; i < reach; i++) { const y = base - row[i] / n * Hh; if (i === 0) c.moveTo(x0, y); c.lineTo(x0 + i * bw, y); c.lineTo(x0 + (i + 1) * bw, y); }
    c.stroke(); c.globalAlpha = 1;
    c.strokeStyle = DS.color('line'); c.lineWidth = 2.2; c.beginPath(); c.moveTo(x0 - 6, base); c.lineTo(x0 + W * __skc(st.in) + 6, base); c.stroke();
    // the runs: brackets under each stretch already in order
    if (st.runs > 0.01) {
      c.globalAlpha = st.runs; c.strokeStyle = DS.color('line'); c.lineWidth = 2;
      const min = Math.max(8, Math.round(n * 0.02));
      for (let a = 0; a < n;) { let b = a + 1; while (b < n && row[b] > row[b - 1]) b++; if (b - a >= min) { const xa = x0 + a * bw + 2, xb = x0 + b * bw - 2, y = base + 14; c.beginPath(); c.moveTo(xa, y - 8); c.lineTo(xa, y); c.lineTo(xb, y); c.lineTo(xb, y - 8); c.stroke(); } a = b; }
      c.globalAlpha = 1;
    }
    c.restore();
  }, { ppu: 2, state: null });
  sky.position.set(0, (Hh + 70) / 2 - 8, 0); sky.userData.face = 'camera'; g.add(sky);
  const name = p.name || p.algo || 'tim', cs = DS.chipSize(name, { size: 26 }), nm = DS.printFront(cs[0] + 12, cs[1] + 14, (c, w, h) => DS.chipDraw(c, name, w / 2 - 2, h / 2 - 3, { size: 26 }), { ppu: 5 });
  nm.position.set(-W / 2 - 24 - (cs[0] + 12) / 2, Hh * 0.55, 0); nm.userData.face = 'camera'; g.add(nm);
  const cw = 150, chh = 84, cnt = DS.printFront(cw, chh, (c, w, h, st) => {
    c.save(); c.translate(w / 2, h / 2); c.fillStyle = DS.color('cream'); KIT2D.wobRR(c, w - 6, h - 6, 8, 61, 0.5); c.fill(); c.strokeStyle = DS.color('line'); c.lineWidth = 1.6; c.stroke(); c.restore();
    DS.textEm(c, (st ? st.n : 0).toLocaleString('en-US'), w / 2, h * 0.44, 34, { face: 'numeral', align: 'center', base: 'middle', col: 'ink' });
    DS.captionDraw(c, 'comparisons', w / 2, h * 0.8, { size: 9, spacing: 2, align: 'center' });
  }, { ppu: 5, state: { n: 0 } });
  cnt.position.set(W / 2 + 24 + cw / 2, Hh * 0.55, 0); cnt.userData.face = 'camera'; g.add(cnt);
  const loop = DS.loop(cnt, { pad: 9, p: 0 }); g.add(loop);
  g.userData.sky = { sky, nm, cnt, loop };
  return g;
}
function update(o, p, ch, x) {
  const S = o.userData.sky, run = skyRun(p), t = Math.max(0, Math.min(run.ticks, ch.tick ?? 0)), inA = __skc(ch.in ?? 1);
  S.sky.visible = inA > 0.005;
  DS.reprint(S.sky, { t: t >= run.ticks ? run.ticks : Math.floor(t / run.every) * run.every, in: +inA.toFixed(3), runs: +__skc(ch.runs ?? 0).toFixed(2), hot: __skc(ch.hot ?? 0) > 0.5 ? 1 : 0 });
  DS.reprint(S.cnt, { n: Math.floor(t) });
  { const a = __skc(ch.meter ?? 1) * (inA > 0.3 ? 1 : 0); S.cnt.visible = a > 0.01; S.cnt.material.opacity = a; }
  { const a = __skc(ch.name ?? 1) * (inA > 0.05 ? 1 : 0); S.nm.visible = a > 0.01; S.nm.material.opacity = a; }
  DS.set(S.loop, { p: __skc(ch.loop ?? 0) });
}
