// One FinFET transistor (transistor level, 1 unit = 1 nm): a silicon base under a grey oxide, light fins standing up out of it, orange gates straddling the fins, lavender source and drain blocks grown on the fins between and beside the gates, cream contacts on them; in builds it up (oxide, fins, gates, source and drain, contacts), explode lifts its layers apart, on switches it on (the fins and the source and drain light up, from the source end to the drain end).
function build(p) {
  const nf = p.fins || 3, ng = p.gates || 2, fp = 30, gp = 50, fl = ng * gp + 70, W = nf * fp + 40, g = new THREE.Group();
  g.add(silicon(fl + 30, W, 18));
  const oxide = at(box(fl + 30, 10, W, P.oxide), 0, 18, 0); g.add(oxide);
  const fins = new THREE.Group(), gates = new THREE.Group(), sd = new THREE.Group(), contacts = new THREE.Group();
  // its own materials for what lights up as it switches on (the palette's are shared by every node)
  const finMat = new THREE.MeshLambertMaterial({ color: new THREE.Color(P.fin), flatShading: true }), sdMat = new THREE.MeshLambertMaterial({ color: new THREE.Color(P.epi), flatShading: true });
  finMat.userData.owner = 'fet'; sdMat.userData.owner = 'fet';
  const lit = (o, m) => { o.material = m; return o; };
  const gateX = k => -ng * gp / 2 + (k + .5) * gp, sdX = k => -ng * gp / 2 + k * gp;
  for (let i = 0; i < nf; i++) {
    const z = (i - (nf - 1) / 2) * fp;
    fins.add(lit(at(box(fl, 42, 8, P.fin), 0, 18, z), finMat));
    for (let k = 0; k <= ng; k++) sd.add(lit(at(box(gp * .55, 34, 16, P.epi), sdX(k), 30, z), sdMat));
  }
  for (let k = 0; k < ng; k++) gates.add(at(box(16, 62, W - 14, P.gate), gateX(k), 26, 0));
  for (let k = 0; k <= ng; k++) contacts.add(at(box(14, 40, W - 30, P.contact), sdX(k), 64, 0));
  g.add(fins); g.add(sd); g.add(gates); g.add(contacts);
  g.userData = { fins, gates, sd, contacts, fl, oxide, finMat, sdMat };
  return g;
}
function update(g, p, ch) {
  const u = g.userData, k = ch.in * 5, ex = ch.in >= 1 ? ch.explode || 0 : 0;
  rise(u.oxide, k);
  rise(u.fins, k - 1);
  settle(u.gates, k - 2, 80);
  rise(u.sd, k - 3);
  settle(u.contacts, k - 4, 60);
  if (ch.in >= 1) { lift(u.sd, ex, 20); lift(u.gates, ex, 45); lift(u.contacts, ex, 85); }
  const on = Math.max(0, Math.min(1, ch.on || 0));
  u.finMat.color.set(P.fin).lerp(new THREE.Color(P.cream), on).multiplyScalar(1 + on * .35);
  u.sdMat.color.set(P.epi).lerp(new THREE.Color('#c9bdf5'), on);
}
