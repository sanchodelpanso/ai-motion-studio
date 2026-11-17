// The wafer, one of the four 3D objects: a 300 mm silicon disc printed with about a thousand chips (the look's
// RAM.wafer). Flat it lies on the desk; lifted it floats tilted toward the camera, turning slowly. Channels: lift
// (0 flat → 1 floating, tilted), spin (turns), shine (a band of light sweeping across the chips, 0 → 1).
function build(p) {
  const o = new THREE.Group(), tilt = DS.named(new THREE.Group(), 'wafer-tilt'), spin = DS.named(new THREE.Group(), 'wafer');
  o.add(tilt); tilt.add(spin);
  spin.add(DS.named(RAM.wafer(true), 'wafer-disc'));
  // the sweep: a band of light over the disc, additive, its place set by shine
  const band = DS.print(300, 300, (c, w, h, s) => {
    const k = s?.k ?? -1; if (k < 0 || k > 1) return;
    const x = -60 + k * 420, g = c.createLinearGradient(x - 38, 0, x + 38, 0);
    g.addColorStop(0, 'rgba(255,250,235,0)'); g.addColorStop(.5, 'rgba(255,250,235,.26)'); g.addColorStop(1, 'rgba(255,250,235,0)');
    c.save(); c.beginPath(); c.arc(150, 150, 146, 0, 6.283); c.clip(); c.translate(150, 150); c.rotate(-.5); c.translate(-150, -150); c.fillStyle = g; c.fillRect(-100, -100, 500, 500); c.restore();
  }, { ppu: 2, y: 1.9, lit: false, state: { k: -1 } });
  band.material.blending = THREE.AdditiveBlending; band.renderOrder = 4; spin.add(band);
  o.userData.k = { tilt, spin, band };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, L = DS.clamp01(ch.lift ?? 0), E = L * L * (3 - 2 * L);
  k.tilt.position.y = E * (Number(p.float) || 96);
  const tl = p.tilt === undefined || p.tilt === '' || !Number.isFinite(Number(p.tilt)) ? .52 : Number(p.tilt);
  k.tilt.rotation.x = E * tl; // (review 1: "dont tilt it": a tilt of 0 lies flat)
  k.spin.rotation.y = (Number(ch.spin) || 0) * Math.PI * 2;
  const s = Number(ch.shine ?? -1);
  DS.reprint(k.band, { k: s <= 0 || s >= 1 ? -1 : Math.round(s * 60) / 60 });
}
