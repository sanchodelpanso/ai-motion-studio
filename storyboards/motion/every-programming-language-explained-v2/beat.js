// The processor's heartbeat round its socket: three flat arcs lying on the board round the chip, FETCH, DECODE and
// EXECUTE printed beside them; the step under way glows amber, the others rest dark. beat counts steps as it rises
// (0 none lit, up to 1 fetch, up to 2 decode, up to 3 execute, up to 4 fetch again …)
const MONO = '"JetBrains Mono", Menlo, monospace';
function build(p) {
  const g = new THREE.Group(), R = Number(p.r) || 50, names = ['FETCH', 'DECODE', 'EXECUTE'], steps = [];
  for (let k = 0; k < 3; k++) {
    // fetch on the far side, then clockwise seen from above: decode to the right, execute to the left
    const len = 2 * Math.PI / 3 - .2, am = Math.PI / 2 - k * 2 * Math.PI / 3, a0 = am - len / 2;
    const dark = new THREE.Mesh(new THREE.RingGeometry(R + .55, R + .8, 96, 1, a0, len).rotateX(-Math.PI / 2), glow(P.chalkSoft, .12));
    const lit = new THREE.Mesh(new THREE.RingGeometry(R + .45, R + .9, 96, 1, a0, len).rotateX(-Math.PI / 2), glow(P.signal, .8));
    dark.position.y = .25; lit.position.y = .3; dark.userData.flat = lit.userData.flat = true; g.add(dark, lit);
    const lx = Math.cos(am) * (R + 13), lz = -Math.sin(am) * (R + 13);
    const dl = printed(36, 8, names[k], { color: P.chalkSoft, size: 5, weight: 700, font: MONO }), ll = printed(36, 8, names[k], { color: P.signal, size: 5, weight: 700, font: MONO });
    for (const t of [dl, ll]) { t.position.set(lx, .35, lz); g.add(t); }
    steps.push({ lit, dl, ll });
  }
  g.userData = { steps };
  return g;
}
function update(g, p, ch) {
  const v = ch.beat || 0, on = v > 0 ? (Math.ceil(v) - 1) % 3 : -1;
  g.userData.steps.forEach((s, k) => { s.lit.visible = s.ll.visible = k === on; s.dl.visible = k !== on; });
}
