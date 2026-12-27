// The tug of war (cut 3): a rope between a small blue house (the renter, left) and a small amber house (the buyer,
// right) over a rail ticked 0–100, raised on a stand behind the subject; a red knot marks who is ahead. A plate under the
// rail says it in words. Two ways to drive it:
//   params.hero (+ channel m): the pair's own net worth (pack/heroes.json); the knot sits at ½ + ½·tanh(gap / scale);
//     the plate reads RENTER AHEAD $71K / BUYER AHEAD $78K / EVEN.
//   no hero: channel v (0 every renter ahead → 1 every buyer), the plate reads N IN 10 BUYERS AHEAD only when channel
//     show is 1 (the run's checkpoints), otherwise just the rope.
function build(p) {
  const o = new THREE.Group(), L = p.len ?? 760, lift = p.lift ?? 230;
  const rail = new THREE.Mesh(boxUV(box(L, 10, 26, 0, lift, 0)), card(P.plate, 1)); rail.castShadow = rail.receiveShadow = true; o.add(rail);
  for (let i = 0; i <= 10; i++) { const t = new THREE.Mesh(box(i % 5 ? 2.5 : 4, i % 5 ? 10 : 18, 2, (i / 10 - .5) * L, lift + 10, 13.5), inkMat()); o.add(t); }
  for (const s of [-1, 1]) { const post = new THREE.Mesh(boxUV(box(14, lift, 14, s * L * .42, lift / 2, -4)), card(P.wall, 1)); post.castShadow = true; o.add(post); }
  const ends = {};
  for (const [k, s] of [['rent', -1], ['buy', 1]]) {
    const h = house(k, { pool: false }); h.scale.setScalar(.62); h.position.set(s * (L / 2 + 50), lift - 10, -6); o.add(named(h, k)); ends[k] = h;
    const deck = new THREE.Mesh(boxUV(box(90, 10, 80, s * (L / 2 + 50), lift - 15, -6)), card(P.wall, 1)); deck.castShadow = true; o.add(deck);
  }
  const ropeM = new THREE.MeshStandardMaterial({ color: '#b08a5a', roughness: .9 });
  const rope = named(new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 1, 10), ropeM), 'rope'); rope.rotation.z = Math.PI / 2; rope.position.set(0, lift + 34, 4); rope.scale.y = L + 60; o.add(rope);
  const knot = named(new THREE.Group(), 'knot'); knot.position.set(0, lift + 34, 4); o.add(knot);
  const k1 = new THREE.Mesh(new THREE.SphereGeometry(10, 16, 12), new THREE.MeshStandardMaterial({ color: '#c8402c', roughness: .6 })); knot.add(k1);
  const pin = new THREE.Mesh(box(3, 34, 3, 0, -17, 0), inkMat()); knot.add(pin);
  const lab = plate(p.pw ?? 300, 60, [''], { depth: 3, name: 'label' }); lab.position.set(0, lift - 52, 16); o.add(lab);
  o.userData = { L, knot, lab, ends, x: null };
  return o;
}
function update(o, p, ch) {
  const U = o.userData;
  let v, words;
  if (p.hero) {
    const H = RVB.heroes[p.hero], t = Math.max(0, Math.min(H.horizon, Math.round(ch.m ?? 0)));
    const gap = H.buy.nw[t] - H.rent.nw[t], sc = p.scale ?? 60000;
    v = .5 + .5 * Math.tanh(gap / sc);
    words = Math.abs(gap) < 2000 ? ['EVEN'] : [gap > 0 ? `BUYER AHEAD ${k$(gap)}` : `RENTER AHEAD ${k$(-gap)}`];
    U.ends.buy.userData.set(H.buy.state[t] === 0 ? 0 : 1, 150, 1); U.ends.rent.userData.set(2, 150, 1);
  } else {
    v = ch.v ?? .5; const n = Math.round(v * 10);
    words = (ch.show ?? 0) > .5 ? [`${n} IN 10 BUYERS AHEAD`] : [''];
    U.ends.buy.userData.set(1, 150, 1); U.ends.rent.userData.set(2, 150, 1);
  }
  const sw = ch.swing ?? 0; if (Math.abs(sw) > .02) { v = Math.max(.04, Math.min(.96, v + sw)); words = ['WHO WINS?']; }
  U.knot.position.x = (v - .5) * U.L;
  // the label's card says who leads at a glance: blue while the renter is ahead, amber once the buyer is
  if (U.lab.userData.style) U.lab.userData.style(words[0].startsWith('BUYER') ? '#e8a250' : words[0].startsWith('RENTER') ? '#7fa9d6' : 'rgba(238,225,204,0.86)', P.ink);
  U.lab.userData.text(words); U.lab.visible = !!words[0];
  const s = ch.on ?? 1; o.scale.setScalar(Math.max(.0001, s)); o.visible = s > .001;
}
