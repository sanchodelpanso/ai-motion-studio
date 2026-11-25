// JavaScript's one runner and its queue (chapter 7, scene 29 "it never waits around"): on the paper, a small loop track
// with one runner going round it (an orange light), and beside it a queue of task cards (SCROLL, TAP, SCROLL) that it
// takes one at a time from the front. TAP too (2026-11-16: the like leaves on the browser's line as an orange dot while the
// runner takes the next card); later a REPLY card (the server's answer) joins the end of the queue.
// on 0 → 1 the loop and the queue come up; take 0 → 4 how many cards the runner has taken (the front one moves into the
// loop and is gone, the queue moves up); back 0 → 1 the REPLY card joins.
const __jqK = { CARD: '#f6f2e8', SIDE: '#dcd4c4', INK: '#26282c', SOFT: '#6b6f74', LED: '#ff6a3d', TRACK: '#3a3d42' };
const __jqTASKS = ['SCROLL', 'TAP', 'SCROLL', 'REPLY'], __jqCW = 66, __jqCD = 30, __jqGAP = 12, __jqLX = -70, __jqR = 30;
function __jqC(v) { return Math.max(0, Math.min(1, v)); }
function __jqE(k) { const t = __jqC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function build(p) {
  const g = new THREE.Group(), U = {};
  U.out = (Array.isArray(p.out) && p.out.length ? p.out : [[60, 120], [60, 175], [200, 175]]).map(q => [Number(q[0]), Number(q[1])]);
  // the loop: a dark ring on the paper, the runner on it
  const ring = new THREE.Mesh(__shared('jqRing', () => new THREE.TorusGeometry(__jqR, 2.2, 8, 48).rotateX(Math.PI / 2)), mat(__jqK.TRACK)); ring.position.set(__jqLX, 2.2, 0); g.add(ring); U.ring = ring;
  const rm = glow(__jqK.LED).clone(); U.runner = new THREE.Mesh(__shared('jqRun', () => new THREE.SphereGeometry(5.5, 16, 12)), rm); U.runner.userData.flat = true; g.add(U.runner);
  // (comment 517) a part's name: upright condensed capitals in ink; lean shears back the slant the long lens gives it off-axis
  const lean = Number(p.lean ?? .2); U.lab = ink(140, 24, (c, W, H) => { c.save(); c.translate(W / 2, H / 2 + 1); c.transform(1, 0, lean, 1, 0, 0); txt(c, 'ONE RUNNER', 0, 0, 12, { font: 'cond', weight: 800, col: '#26282c', align: 'center', base: 'middle', track: .16 }); c.restore(); }, { ppu: 8, state: 1 });
  U.lab.position.set(__jqLX, .05, __jqR + 22); U.lab.material.depthWrite = false; U.lab.material.transparent = true; g.add(U.lab);
  U.cards = __jqTASKS.map(t => { const o = new THREE.Group(); o.add(rbox(__jqCW, 3, __jqCD, __jqK.CARD, { r: 3, side: __jqK.SIDE }));
    const pr = ink(__jqCW - 4, __jqCD - 4, (c, W, H) => txt(c, t, W / 2, H / 2 + 1, 13, { font: 'cond', weight: 800, col: t === 'TAP' ? '#d4502a' : t === 'REPLY' ? '#16917a' : __jqK.INK, align: 'center', base: 'middle', track: .1 }), { ppu: 10, state: 1 }); pr.position.y = 3.1; pr.material.depthWrite = false; o.add(pr); o.visible = false; g.add(o); return o; });
  g.traverse(o => { if (o.isMesh && !o.userData.flat) { o.castShadow = true; o.receiveShadow = true; } });
  g.userData = U;
  return g;
}
function __jqPath(P, u) { let L = 0; const s = []; for (let i = 1; i < P.length; i++) { const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); s.push(l); L += l; } let d = __jqC(u) * L; for (let i = 0; i < s.length; i++) { if (d <= s[i] || i === s.length - 1) { const f = s[i] ? Math.min(1, d / s[i]) : 0; return [P[i][0] + (P[i + 1][0] - P[i][0]) * f, P[i][1] + (P[i + 1][1] - P[i][1]) * f]; } d -= s[i]; } return P[P.length - 1]; }
function update(g, p, ch, x) {
  const U = g.userData, on = __jqE(ch.on ?? 1), take = Math.max(0, Math.min(4, ch.take ?? 0)), back = __jqC(ch.back ?? 0), t = Number(x?.t ?? 0);
  g.visible = on > .002; U.ring.scale.setScalar(Math.max(.001, on)); U.lab.material.opacity = __jqC(on * 2 - 1);
  // the runner goes round all the time (one lap in 1.4 s)
  const a = t * Math.PI * 2 / 1.4; U.runner.position.set(__jqLX + Math.cos(a) * __jqR, 6, Math.sin(a) * __jqR); U.runner.scale.setScalar(Math.max(.001, on));
  // the queue: slot k sits k places from the front (the front just right of the loop)
  const slotX = (k) => __jqLX + __jqR + 22 + __jqCW / 2 + k * (__jqCW + __jqGAP);
  U.cards.forEach((o, i) => {
    const present = i < 3 ? on : on * __jqE(back), gone = __jqC(take - i), moved = Math.min(i, take), place = Math.max(0, i - moved), entering = i === 3 ? (1 - __jqE(back)) : 0;
    o.visible = present > .002 && gone < .999;
    if (!o.visible) return;
    let px = slotX(place) + entering * 120, pz = 0, s = 1;
    if (gone > 0) {
      // (2026-11-16, comment 417) every card, TAP too, is taken in its turn: it slides into the loop to the runner and
      // goes in there (the like itself leaves on the browser's line as its orange dot, not as a card)
      const e = __jqE(gone); px = slotX(0) + (__jqLX - slotX(0)) * e; s = 1 - __jqC((gone - .55) / .45);
    }
    o.position.set(px, 0, pz); o.scale.setScalar(Math.max(.001, s * Math.min(1, present * 1.2)));
  });
}
