// One register bit, enlarged to 160 × 110 mm: two inverting gates on silicon, each a satin charcoal wedge pointing the
// way its signal goes, a ring at its tip (the inverter's bubble). The upper one points right, the lower one left; the
// output of each runs round and into the input of the other, so each holds the other where it is. A wire carrying a
// one glows coral, a zero is dark; a white badge at the output tap on the right reads the bit, 1 or 0. A write line comes in from the right
// to the upper gate's output. Channels: q the stored bit (0 or 1; between, the two wires trade places), write a pulse
// travelling in along the write line, badges shows the badges.
const GL = 40, GW = 34, GH = 13, ZU = -26, ZL = 26, Y = 7.5;
const Q_PATH = [[GL / 2 + 6, ZU], [54, ZU], [54, ZL], [GL / 2, ZL]];          // the upper gate's output → the lower's input
const QB_PATH = [[-GL / 2 - 6, ZL], [-54, ZL], [-54, ZU], [-GL / 2, ZU]];     // the lower gate's output → the upper's input
const W_PATH = [[96, 0], [54, 0]];

function wire(pts, w, material) {
  const parts = [], unit = new THREE.BoxGeometry(1, 1, 1);
  for (let i = 1; i < pts.length; i++) {
    const [x0, z0] = pts[i - 1], [x1, z1] = pts[i], len = Math.hypot(x1 - x0, z1 - z0) + w;
    parts.push([unit, M4((x0 + x1) / 2, Y, (z0 + z1) / 2, Math.atan2(-(z1 - z0), x1 - x0), len, w * .7, w)]);
  }
  const m = new THREE.Mesh(merged(parts), material); m.castShadow = m.receiveShadow = true; return m;
}
/** A gate: a wedge pointing +x (its base at -GL/2, its tip at +GL/2) with its bubble ring past the tip. */
function gate(material) {
  const g = new THREE.Group(), S = new THREE.Shape();
  S.moveTo(-GL / 2, -GW / 2); S.lineTo(GL / 2, 0); S.lineTo(-GL / 2, GW / 2); S.lineTo(-GL / 2, -GW / 2);
  g.add(named(extrude(S, GH, material, 1.4), 'gate-body'));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.6, 1.3, 10, 28), material); ring.rotation.x = Math.PI / 2; ring.position.set(GL / 2 + 3, Y - 4, 0); ring.castShadow = true;   // (the gate stands at y 4)
  g.add(named(ring, 'gate-bubble'));
  return g;
}
function badge() {
  const g = new THREE.Group();
  g.add(rbox(14, 16, 1.4, mat(P.card, { rough: .55 }), { r: 1.2 }));
  const face = printFront(14, 16, () => {}, { ppu: 28, rough: .5 }); face.position.z = .72; g.add(face);
  return { g, face, shown: null };
}

function build(p) {
  const o = new THREE.Group(), root = named(new THREE.Group(), 'latch'); o.add(root);
  root.add(named(rbox(160, 4, 110, mat('#2b3038', { rough: .45, env: .7 }), { r: 1 }), 'silicon'));
  root.add(at(print(156, 106, (x, w, d) => { x.strokeStyle = 'rgba(255,255,255,.05)'; x.lineWidth = .3; for (let u = 0; u < w; u += 4) { x.beginPath(); x.moveTo(u, 0); x.lineTo(u, d); x.stroke(); } }, { ppu: 6, y: 4.02 }), 0, undefined, 0));
  const body = mat('#3a3f46', { rough: .38, env: .8 });
  const up = named(gate(body), 'gate-upper'); up.position.set(0, 4, ZU); root.add(up);
  const lo = named(gate(body), 'gate-lower'); lo.position.set(0, 4, ZL); lo.rotation.y = Math.PI; root.add(lo);
  // the two wires: each its own material, warmed toward coral by the bit it carries
  const wm = () => new THREE.MeshStandardMaterial({ color: '#4a4f57', emissive: P.coral, emissiveIntensity: 0, roughness: .4, metalness: .2 });
  const qm = wm(), qbm = wm();
  root.add(named(wire(Q_PATH, 3.4, qm), 'wire-q'), named(wire(QB_PATH, 3.4, qbm), 'wire-qbar'));
  // the write line and its pulse
  root.add(named(wire(W_PATH, 2.4, mat('#6a7078', { rough: .4, metal: .3 })), 'write-line'));
  const pulse = new THREE.Mesh(new THREE.SphereGeometry(3.4, 20, 14), new THREE.MeshStandardMaterial({ color: P.coral, emissive: P.coral, emissiveIntensity: 1.3, roughness: .35 }));
  pulse.name = 'write-pulse'; root.add(pulse);
  // one badge, at the output tap on the right where the bit leaves: the bit is read there alone (a second badge on the
  // left wire read 1 before the flip, and the viewer saw a 1 before and a 1 after)
  const bq = badge();
  bq.g.position.set(66, 4, -14); root.add(bq.g);
  o.userData.k = { qm, qbm, pulse, bq };
  return o;
}

function update(o, p, ch) {
  const k = o.userData.k, q = Math.max(0, Math.min(1, ch.q || 0)), w = ch.write || 0, b = Math.max(0, Math.min(1, ch.badges ?? 1));
  const hot = new THREE.Color(P.coral), cold = new THREE.Color('#4a4f57');
  const paint = (m, v) => { m.color.copy(cold).lerp(hot, v); m.emissiveIntensity = 1.1 * v; };
  paint(k.qm, q); paint(k.qbm, 1 - q);
  // the pulse runs in along the write line, then is gone into the wire it set
  k.pulse.visible = w > 0 && w < 1;
  if (k.pulse.visible) k.pulse.position.set(W_PATH[0][0] + (W_PATH[1][0] - W_PATH[0][0]) * eio(w), Y + 1.5, 0);
  for (const [bd, v] of [[k.bq, q]]) {
    bd.g.visible = b > .02; bd.g.scale.setScalar(Math.max(.001, ease(b)));
    const d = v >= .5 ? '1' : '0';
    if (bd.shown !== d) { bd.face.userData.redraw((x, W, H) => { x.fillStyle = d === '1' ? P.coral : P.ink; drawText(x, d, W / 2, H / 2, 11, 'bold', { align: 'center', mid: true }); }); bd.shown = d; }
  }
}
