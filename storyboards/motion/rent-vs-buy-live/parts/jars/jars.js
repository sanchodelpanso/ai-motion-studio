// What the other money does: a row of params.n houses, each with a glass jar on the table in front. Each house's
// coins leave it month by month (channel flow, in coins so far): the savers' (all but params.none of them, spread
// along the row) drop into their jar and stack, the others' roll off the edge of the table and are gone. Channel
// empty: 0 → 1 every jar's coins go (the line where nobody invests the surplus).
function build(p) {
  const o = new THREE.Group(), n = p.n ?? 9, gx = 165, w = (n - 1) * gx, none = new Set(p.none ?? [1, 3, 5, 7]);
  const edge = new THREE.Mesh(boxUV(box(w + 400, 3, 300, 0, 1.5, 150)), card(P.lot, 1)); edge.receiveShadow = true; o.add(edge);
  const glass = new THREE.MeshStandardMaterial({ color: '#eef4f4', roughness: .12, metalness: .1, transparent: true, opacity: .32, side: THREE.DoubleSide, depthWrite: false }), rimM = new THREE.MeshStandardMaterial({ color: '#f6fafa', roughness: .2 });
  const coinM = new THREE.MeshStandardMaterial({ color: '#c9a25a', metalness: .6, roughness: .35 });
  const coinG = new THREE.CylinderGeometry(15, 15, 4, 24);
  o.userData.cols = Array.from({ length: n }, (_, i) => {
    const x = -w / 2 + i * gx, h = house(none.has(i) ? 'rent' : 'buy', { pool: false }); h.position.x = x; o.add(h);
    let jar = null;
    if (!none.has(i)) { jar = new THREE.Mesh(new THREE.CylinderGeometry(26, 24, 70, 28, 1, true), glass); jar.position.set(x, 35, 120); o.add(named(jar, `jar${i}`)); for (const y of [2, 70]) { const r = new THREE.Mesh(new THREE.TorusGeometry(y > 10 ? 26 : 24, 1.6, 8, 32), rimM); r.rotation.x = Math.PI / 2; r.position.set(x, y, 120); o.add(r); } const bot = new THREE.Mesh(new THREE.CylinderGeometry(24, 24, 2, 28), glass); bot.position.set(x, 1, 120); o.add(bot); }
    const coins = Array.from({ length: 12 }, (_, k) => { const c = new THREE.Mesh(coinG, coinM); c.castShadow = true; o.add(named(c, `coin${i}-${k}`)); return c; });
    return { x, h, saver: !none.has(i), coins, losing: i === 3 ? .2 : i === 7 ? .6 : 0 };
  });
  return o;
}
function update(o, p, ch) {
  const flow = ch.flow ?? 0, empty = ch.empty ?? 0;
  for (const c of o.userData.cols) {
    // dark: the households that save none are forced out more often: two of them lose the home (0 → 1)
    c.h.userData.set(!c.saver && c.losing && (ch.dark ?? 0) > c.losing ? 0 : c.saver ? 1 : 2, 170, 1);
    c.coins.forEach((m, k) => {
      const f = flow - k * .9 - (c.x % 7) * .02; if (f <= 0) { m.visible = false; return; }
      m.visible = true; const u = Math.min(1, f);
      if (c.saver) {
        const land = 5 + k * 4.4, drop = smooth((empty - k / 24) * 3);
        m.position.set(c.x + (1 - u) * -10, u < 1 ? 60 + Math.sin(u * Math.PI) * 50 - u * (56 - land) : land - drop * 200, 75 + 45 * u); m.rotation.set(u < 1 ? u * 6 : 0, 0, 0); m.visible = drop < .99;
      } else {
        const g = Math.min(1.6, f); m.position.set(c.x, g < 1 ? 60 + Math.sin(g * Math.PI) * 40 - g * 56 : 4 - (g - 1) * (g - 1) * 600, 75 + g * 170); m.rotation.set(g * 8, 0, 0); m.visible = g < 1.55;
      }
    });
  }
}
