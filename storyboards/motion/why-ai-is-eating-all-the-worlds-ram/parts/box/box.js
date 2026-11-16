// A cardboard box with a lid (samsung: a team's work put away): tan board, taped edges, a hinged lid at its back.
// params.w, h, d its size (mm). Channel lid: the lid closed, 0 (open, standing up at the back) → 1 (shut).
function build(p) {
  const w = Number(p.w) || 140, h = Number(p.h) || 120, d = Number(p.d) || 140, t = 3, o = new THREE.Group(), g = DS.named(new THREE.Group(), 'box'); o.add(g);
  const card = '#c49a64';
  const side = (sw, sh, sd, x, y, z) => { const m = DS.box(sw, sh, sd, card, { bevel: .4 }); m.position.set(x, y, z); g.add(m); };
  side(w, t, d, 0, 0, 0); side(t, h, d, -w / 2 + t / 2, 0, 0); side(t, h, d, w / 2 - t / 2, 0, 0); side(w, h, t, 0, 0, -d / 2 + t / 2); side(w, h, t, 0, 0, d / 2 - t / 2);
  const tape = DS.box(w + .5, h * .12, d + .5, '#d9c08a', { bevel: .2 }); tape.position.y = h * .44; tape.scale.set(1, 1, 1); g.add(tape);
  const hinge = DS.named(new THREE.Group(), 'box-lid'); hinge.position.set(0, h, -d / 2); g.add(hinge);
  const lid = DS.box(w, t, d, card, { bevel: .4 }); lid.position.set(0, 0, d / 2); hinge.add(lid);
  o.userData.k = { hinge };
  return o;
}
function update(o, p, ch) { const l = DS.ease.inOut(DS.clamp01(ch.lid ?? 0)); o.userData.k.hinge.rotation.set(-(1 - l) * Math.PI * .55, 0, 0); }
