// The kit of RAM (32 GB: two bare black 16 GB DDR5 sticks, chips and gold contacts showing), one of the collage's four
// 3D objects (2026-11-17). Lying flat on the desk it is its own print; lifted, it floats above the desk tilted toward
// the camera and turns slowly on that tilt, like a record on a tilted turntable. The sticks are the look's (RAM.stick).
// Channels: lift (0 flat on the desk → 1 floating, tilted), spin (turns: 1 is a whole revolution).
function build(p) {
  const o = new THREE.Group(), tilt = DS.named(new THREE.Group(), 'kit-tilt'), spin = DS.named(new THREE.Group(), 'kit');
  o.add(tilt); tilt.add(spin);
  const role = p.board || 'boardBlack', a = DS.named(RAM.stick(31, role), 'stick-1'), b = DS.named(RAM.stick(36, role), 'stick-2');
  a.position.set(0, 0, 21); b.position.set(-4, 0, -21);
  spin.add(a, b);
  o.userData.k = { tilt, spin, a };
  return o;
}
function update(o, p, ch, x) {
  const k = o.userData.k, L = DS.ease.inOut ? DS.ease.inOut(DS.clamp01(ch.lift ?? 0)) : DS.clamp01(ch.lift ?? 0);
  k.tilt.position.y = L * (Number(p.float) || 30);
  k.tilt.rotation.x = L * (Number(p.tilt) || .62);
  // (2026-11-17) a long stick turning whole circles swept the frame: the takes key a slow sway instead (keys, not the
  // clock, so a chapter can hand the kit on to the next as it stands)
  k.spin.rotation.y = (Number(ch.spin) || 0) * Math.PI * 2;
  // a chip missing from the first stick (params.gap its place, 0 → 7), until channel gap goes to 0
  const g = Number(p.gap), chips = k.a.userData.chips ?? [];
  chips.forEach((c, i) => { c.visible = !(i === g && (Number(ch.gap) || 0) > .5); });
}
