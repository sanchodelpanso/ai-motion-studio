// The processor's heartbeat round its socket: three flat arcs lying on the board round the chip, FETCH, DECODE and
// EXECUTE printed beside them; the step under way glows amber, the others rest dark. beat counts steps as it rises
// (0 none lit, up to 1 fetch, up to 2 decode, up to 3 execute, up to 4 fetch again …)
const MONO = '"JetBrains Mono", Menlo, monospace';
// a label on its own flat cream plate with a crisp dark-grey outline, so nothing on the board shows through it;
// the lit one is amber ink edged in dark (dark copies just under it, nudged round)
function plate(text, lit) {
  const w = 22, d = 6, g = new THREE.Group();
  const bg = printed(w, d, '', { bg: '#f3efe4' }); bg.material.transparent = false; bg.renderOrder = 1; g.add(bg);
  const edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2)), new THREE.LineBasicMaterial({ color: '#4a4e52' }));
  edge.position.y = .03; g.add(edge);
  const fr = new THREE.Mesh(new THREE.RingGeometry(1, 1.0001, 4), new THREE.MeshBasicMaterial({ color: '#4a4e52' })); fr.visible = false;
  // thicker border: four thin bars
  for (const [bx, bz, bw, bd] of [[0, -d / 2 + .2, w, .4], [0, d / 2 - .2, w, .4], [-w / 2 + .2, 0, .4, d], [w / 2 - .2, 0, .4, d]]) {
    const bar = new THREE.Mesh(new THREE.PlaneGeometry(bw, bd).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#4a4e52', toneMapped: false }));
    bar.position.set(bx, .1, bz); bar.renderOrder = 4; bar.userData.flat = true; g.add(bar);
  }
  const o = { size: 3.9, weight: 800, font: MONO };
  if (lit) for (const [dx, dz] of [[.1, 0], [-.1, 0], [0, .1], [0, -.1], [.07, .07], [-.07, -.07], [.07, -.07], [-.07, .07]]) {
    const s = printed(w, d, text, { ...o, color: '#3a3d40' }); s.position.set(dx, .05, dz); s.material.depthWrite = false; s.renderOrder = 2; g.add(s);
  }
  const t = printed(w, d, text, { ...o, color: lit ? P.signal : '#3a3d40' }); t.position.y = .08; t.material.depthWrite = false; t.renderOrder = 3; g.add(t);
  g.userData.flat = true;
  return g;
}
function build(p) {
  const g = new THREE.Group(), R = Number(p.r) || 50, names = ['FETCH', 'DECODE', 'EXECUTE'], steps = [];
  for (let k = 0; k < 3; k++) {
    // fetch on the far side, then clockwise seen from above: decode to the right, execute to the left
    const len = 2 * Math.PI / 3 - .2, am = Math.PI / 2 - k * 2 * Math.PI / 3, a0 = am - len / 2;
    const dark = new THREE.Mesh(new THREE.RingGeometry(R + .55, R + .8, 96, 1, a0, len).rotateX(-Math.PI / 2), glow(P.chalkSoft, .12));
    const lit = new THREE.Mesh(new THREE.RingGeometry(R + .45, R + .9, 96, 1, a0, len).rotateX(-Math.PI / 2), glow(P.signal, .8));
    dark.position.y = .25; lit.position.y = .3; dark.userData.flat = lit.userData.flat = true; g.add(dark, lit);
    const off = R + (k === 0 ? 9 : 10), lx = Math.cos(am) * off, lz = -Math.sin(am) * off;
    const dl = plate(names[k], false), ll = plate(names[k], true);
    for (const t of [dl, ll]) { t.position.set(lx, 3.2, lz); g.add(t); }
    steps.push({ lit, dl, ll });
  }
  g.userData = { steps };
  return g;
}
function update(g, p, ch) {
  const v = ch.beat || 0, on = v > 0 ? (Math.ceil(v) - 1) % 3 : -1;
  g.userData.steps.forEach((s, k) => { s.lit.visible = s.ll.visible = k === on; s.dl.visible = k !== on; });
}
