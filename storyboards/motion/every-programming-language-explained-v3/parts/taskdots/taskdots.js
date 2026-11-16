// Go's tasks (2026-11-16 rebuild, chapter 5, scene 23): each turn of the loop sends a task, a small coral dot, from the Go
// card's go line across the paper to one of the chip's core lamps, dealt round them in turn; few at first, then a crowd;
// a counter plate on the paper counts the tasks started (TASKS and the number, commas).
// params: src [x, z] (where the dots leave, from the node), dst [[x, y, z], …] (the core lamps, from the node), plate
// [x, z] (the counter, from the node).
// channels: on 0 → 1 the counter plate comes up; run (seconds, drive it linearly): the dots' clock; go 0 → 1 how many are
// in flight (a trickle, then a crowd); count: the number on the plate.
const __tdK = { LED: '#ff6a3d', CARD: '#f7f4ee', SIDE: '#dcd4c4', INK: '#26282c', SOFT: '#6f695d' };
const __tdN = 40, __tdT = .9;
function __tdC(v) { return Math.max(0, Math.min(1, v)); }
function __tdE(k) { const t = __tdC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function build(p) {
  const g = new THREE.Group(), U = {};
  U.src = (Array.isArray(p.src) ? p.src : [0, 0]).map(Number);
  U.dst = (Array.isArray(p.dst) && p.dst.length ? p.dst : [[200, 50, 0]]).map(q => q.map(Number));
  U.dots = [...Array(__tdN)].map(() => { const m = new THREE.Mesh(__shared('tdDot', () => new THREE.SphereGeometry(3.6, 12, 8)), glow(__tdK.LED)); m.visible = false; m.userData.flat = true; g.add(m); return m; });
  const pl = (Array.isArray(p.plate) ? p.plate : [0, 80]).map(Number);
  U.plate = card(250, 54, (c, W, D, s) => { s = s || {}; txt(c, 'TASKS', 12, D / 2 + 1, 15, { font: 'cond', weight: 800, col: __tdK.SOFT, base: 'middle', track: .2 }); txt(c, Number(s.n || 0).toLocaleString('en-US'), W - 12, D / 2 + 1, 25, { font: 'mono', weight: 700, col: __tdK.INK, align: 'right', base: 'middle' }); }, { t: 2, col: __tdK.CARD, side: __tdK.SIDE, r: 5, ppu: 8, state: { n: 0 } });
  U.plate.position.set(pl[0], 0, pl[1]); U.plate.traverse(m => { if (m.isMesh && !m.userData.flat) m.castShadow = true; }); g.add(U.plate);
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, on = __tdE(ch.on ?? 1), t = Number(ch.run ?? 0), go = __tdC(ch.go ?? 0);
  U.plate.visible = on > .002; U.plate.position.y = -8 * (1 - on); U.plate.scale.setScalar(Math.max(.001, on));
  reink(U.plate.userData.print, { n: Math.round(ch.count ?? 0) });
  // dot i leaves every period, at its own phase; only the first (go × N) are in flight
  const live = Math.round(go * __tdN), period = __tdT * 2.2;
  U.dots.forEach((m, i) => {
    if (i >= live) { m.visible = false; return; }
    const ph = (i * .6180339) % 1, u = ((t / period + ph) % 1) * 2.2 / 1; const k = u; // 0 → 2.2: travelling for the first 1
    if (k > 1) { m.visible = false; return; }
    const D = U.dst[i % U.dst.length], e = __tdE(k), arc = Math.sin(Math.PI * k) * (Number(p.arc) || 26);
    m.visible = true; m.position.set(U.src[0] + (D[0] - U.src[0]) * e, 6 + (D[1] - 6) * e + arc, U.src[1] + (D[2] - U.src[1]) * e);
  });
}
