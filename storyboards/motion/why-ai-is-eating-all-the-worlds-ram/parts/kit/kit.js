// The kit of RAM (32 GB: two 16 GB DDR5 sticks) lying loose on the paper, the second a little behind and along the
// first (sheet B, panel 3): cobalt boards, black chips, gold contacts. The sticks are the look's (RAM.stick). Channels:
// pale (an unlit model, 0 → 1), lift (both sticks rise a little off the paper).
function build(p) {
  const o = new THREE.Group(), kit = DS.named(new THREE.Group(), 'kit'); o.add(kit);
  const a = DS.named(RAM.stick(31), 'stick-1'), b = DS.named(RAM.stick(36), 'stick-2');
  a.position.set(0, 0, 18); b.position.set(14, 0, -18); b.rotation.y = .03;
  kit.add(a, b);
  o.userData.k = { kit, a, b };
  return o;
}
function update(o, p, ch, x) {
  const k = o.userData.k, lift = DS.clamp01(ch.lift ?? 0);
  k.a.position.y = lift * 6; k.b.position.y = lift * 10;
  DS.state(k.kit, { pale: ch.pale ?? 0 });
}
