// The recap board (PS-07 scoreboard-row, the recap-board template's stage): every algorithm's result on one board.
// Rows lie on the paper, one per algorithm, ranked front (first) to back: a name chip, a putty bar as long as its
// comparisons (1 unit a comparison), the count at its end. Switching to the rematch (race 2, almost in order) grows
// the bars to their new lengths and slides the rows into their new order. From scripts/sorting/sim/sorts.js, seed 5.
//   in 0…1     the rows appear, front first          grow 0…1   the bars grow from the left
//   race 0…1   race 1 (shuffled) → race 2 (almost in order): new lengths, new order
//   hot 0…8    the row in the hero colour (1 bubble … 8 the ? lane; 0 none)   star 0…1  the winner's ✦
const RC = { x0: -230, gap: 64, d: 34, h: 16, k: 1 };
let __rc = null;
function recapRuns() {
  if (__rc) return __rc;
  const one = (kind) => { const input = SORT_INPUT(32, 5, kind), t = SORTS.map(a => SORT_RUN(a, input).ticks), order = SORTS.map((_, i) => i).sort((a, b) => t[a] - t[b] || a - b); return { t, rank: SORTS.map((_, i) => order.indexOf(i)) }; };
  return (__rc = [one('shuffled'), one('almost')]);
}
const __re = (p) => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2, __rcl = (v) => Math.max(0, Math.min(1, v));
function build(p, x) {
  const g = new THREE.Group(), R = recapRuns(), N = SORTS.length;
  const rows = SORTS.map((a, i) => {
    const row = new THREE.Group(), name = a === 'tim' ? '?' : a;
    const cs = DS.chipSize(name, { size: 22 }), chip = DS.printFront(cs[0] + 12, cs[1] + 14, (c, w, h, st) => DS.chipDraw(c, name, w / 2 - 2, h / 2 - 3, { size: 22, star: !!(st && st.star) }), { ppu: 5, state: { star: false } });
    chip.position.set(RC.x0 - 24 - (cs[0] + 12) / 2 - 10, (cs[1] + 14) / 2, 0); chip.userData.face = 'camera'; row.add(chip);
    // a bar for each race, grown by its scale from the left (a thin block lying on the paper)
    const bars = [0, 1].map(r => { const len = R[r].t[i] * RC.k, b = DS.block(len, RC.h, RC.d, { fill: 'rest', r: 5, seed: 90 + i * 2 + r }); const piv = new THREE.Group(); piv.position.x = RC.x0; b.position.x = len / 2; piv.add(b); row.add(piv); return piv; });
    const num = DS.printFront(96, 40, (c, w, h, st) => DS.textEm(c, String(st ? st.n : 0), 6, h / 2, 26, { face: 'numeral', align: 'left', base: 'middle', col: 'ink' }), { ppu: 5, state: { n: 0 } });
    num.userData.face = 'camera'; row.add(num);
    g.add(row); return { row, chip, bars, num };
  });
  g.add(DS.mark('under', (c, m) => { const A = m.at([RC.x0 - 4, 0, -RC.gap * N / 2]), B = m.at([RC.x0 - 4, 0, RC.gap * N / 2]); KIT2D.pline(c, A[0], A[1], B[0], B[1], 1, { lw: DS.T.line.ground, seed: 5, wob: 0.6 }); }, {}));
  g.userData.rc = { rows };
  return g;
}
function update(o, p, ch, x) {
  const S = o.userData.rc, R = recapRuns(), N = SORTS.length, race = __rcl(ch.race ?? 0), grow = __rcl(ch.grow ?? 1), inK = __rcl(ch.in ?? 1), hot = Math.round(ch.hot ?? 0);
  S.rows.forEach((r, i) => {
    // place: rank 1 at the front (+z), sliding to race 2's rank
    const z0 = (R[0].rank[i] - (N - 1) / 2) * -RC.gap, z1 = (R[1].rank[i] - (N - 1) / 2) * -RC.gap, mv = __re(__rcl((race - 0.35) / 0.4));
    // a row moving forward lifts over the ones it passes
    r.row.position.z = z0 + (z1 - z0) * mv; r.row.position.y = z1 > z0 ? Math.sin(Math.PI * mv) * 40 : 0;
    const a = __rcl(inK * N - (N - 1 - R[0].rank[i]) * 0.7) ; r.row.visible = a > 0.01;
    r.chip.material.opacity = a;
    // race 1's bar shrinks away, race 2's grows (the first 35 % of the switch, then the rows slide)
    const g1 = grow * (1 - __re(__rcl(race / 0.35))), g2 = __re(__rcl((race - 0.75) / 0.25));
    r.bars[0].scale.x = Math.max(0.001, g1 * a); r.bars[1].scale.x = Math.max(0.001, g2);
    r.bars[0].visible = g1 * a > 0.002; r.bars[1].visible = g2 > 0.002;
    const k = hot === i + 1 ? 1 : 0; DS.wash(r.bars[0], k); DS.wash(r.bars[1], k);
    const t = race < 0.5 ? R[0].t[i] : R[1].t[i], len = race < 0.5 ? R[0].t[i] * g1 * a : R[1].t[i] * g2;
    r.num.position.set(RC.x0 + len * RC.k + 54, 20, 0); r.num.material.opacity = race < 0.5 ? g1 * a : g2; r.num.visible = r.num.material.opacity > 0.01;
    DS.reprint(r.num, { n: Math.round(t * (race < 0.5 ? __rcl(g1 * 1.05) : __rcl(g2 * 1.05))) });
    const first = (race < 0.5 ? R[0].rank[i] : R[1].rank[i]) === 0; DS.reprint(r.chip, { star: first && (ch.star ?? 0) > 0.5 });
  });
}
