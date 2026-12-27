// A hero pair for cut 3 (beats-v3.md), run live month by month from pack/heroes.json (params.hero). The buyer's house
// (right) and the renter's (left) — the order of the tug-of-war rope — each with a card of that month's own numbers
// (WORTH / OWES for the buyer, SAVINGS for the renter) and a glass tube of coins beside it: its savings, one coin per
// params.unit dollars (44 at most). The run's own events happen to it as m passes them:
//   a repair: a red brick printed with its cost falls onto the roof and sits there a few months;
//   owes more than it is worth: the buyer's card turns red and an UNDERWATER tag stands up;
//   a job-loss spell (both households: the run's rule): a JOB LOSS tag on both lots;
//   the months behind before a forced sale: a red tally a month; the sale: the light goes out, a red flag on the roof,
//   the card reads FORCED SALE.
// Channels: m (months since the start; runs backwards for a rewind), dropBuy / dropRent (each house falls onto the
// table, 0 → 1), litBuy / litRent (its light switched on), cards (the cards and tubes, 0 → 1), tilt (the buyer's lot
// tips as the money runs out, 0 → 1), on (the whole pair, 0 → 1). params.house: the Blender house GLB.
function __uvInPlace2(g) {
  if (g.userData.uvMm) return; g.userData.uvMm = true;
  if (!g.attributes.normal) g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); const [u, v] = ax >= ay && ax >= az ? [p.getZ(i), p.getY(i)] : ay >= az ? [p.getX(i), p.getZ(i)] : [p.getX(i), p.getY(i)]; uv[2 * i] = u; uv[2 * i + 1] = v; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}
const __RED = '#c8402c', __coinM = () => __mats.get('coin') ?? (__mats.set('coin', new THREE.MeshStandardMaterial({ color: '#c98a4b', metalness: .55, roughness: .38 })), __mats.get('coin'));
function build(p) {
  const o = new THREE.Group(), H = RVB.heroes[p.hero || 'detroit-2006'], unit = p.unit ?? 2000;
  const cut = new THREE.MeshBasicMaterial({ color: P.cut }), bulb = new THREE.MeshBasicMaterial({ color: '#fff6e0' });
  const sides = {}, GAP = p.gap ?? 125, ROOF = HOUSE.WALL + HOUSE.PEAK;
  for (const [ten, s] of [['rent', -1], ['buy', 1]]) {
    const g = named(new THREE.Group(), ten); g.position.x = s * GAP; o.add(g);
    const tiltG = named(new THREE.Group(), 'tilt'); g.add(tiltG);
    const drop = named(new THREE.Group(), 'drop'); tiltG.add(drop);
    drop.add(lot());
    const h = house(ten); drop.add(h);
    if (p.house) {
      const body = h.children[0], shellCode = body.children[0], wallM = shellCode.material;
      body.add(named(MODELS.load(p.house, m => {
        m.traverse(x => { if (!x.isMesh) return; const n = `${x.name} ${x.parent?.name ?? ''}`; if (/door/.test(n)) { x.visible = false; return; } __uvInPlace2(x.geometry); x.material = /core/.test(n) ? card('#b9a58a', 1) : wallM; x.castShadow = x.receiveShadow = true; });
        shellCode.visible = false;
      }), 'model'));
    }
    const big = HOUSE.windows[1], z = HOUSE.D / 2 - HOUSE.INSET + 5, y0 = big.y - big.h / 2;
    const bx = (w, hh, dx, y) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, hh, 1.2), cut); b.position.set(big.x + dx, y, z); h.children[0].add(b); };
    if (ten === 'buy') { bx(16, 1.2, 10, y0 + 10); bx(1.2, 10, 5, y0 + 5); bx(1.2, 10, 15, y0 + 5); bx(1.2, 16, -3, y0 + 8); bx(5, 1.2, -.5, y0 + 7.5); bx(5, 9, -13, y0 + 4.5); }
    else { bx(22, 6, 7, y0 + 5); bx(3, 11, -4, y0 + 5.5); bx(3, 11, 18, y0 + 5.5); bx(.8, 20, -13, y0 + 10); }
    for (const dx of [-10, 10]) { const bl = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.8, 1.2), bulb); bl.position.set(big.x + dx, y0 + big.h - 7.2, z); h.children[0].add(bl); }
    // the card, the coin tube (outside each house, away from the middle)
    const cardM = standing(160, 96, ['', ''], .3); cardM.position.set(0, 3, HOUSE.D / 2 + 70); g.add(named(cardM, 'card'));
    const tube = named(new THREE.Group(), 'tube'); tube.position.set(s * 92, 0, 20); g.add(tube);
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(19, 19, 180, 28, 1, true), new THREE.MeshStandardMaterial({ color: '#dfe8ea', transparent: true, opacity: .13, roughness: .35, side: THREE.DoubleSide, depthWrite: false }));
    glass.position.y = 90 + 6; tube.add(glass);
    const cap = new THREE.Mesh(boxUV(box(46, 6, 46, 0, 3, 0)), card(P.wall, 1)); cap.castShadow = true; tube.add(cap);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(19, 1.6, 6, 28), card(P.wall, 1)); rim.rotation.x = Math.PI / 2; rim.position.y = 186; tube.add(rim);
    const coins = [], R = rng(ten === 'buy' ? 11 : 12);
    for (let i = 0; i < 44; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(15, 15, 3.6, 20), __coinM()); c.position.set((R() - .5) * 4, 7 + 1.8 + i * 4, (R() - .5) * 4); c.rotation.y = R() * 6; c.castShadow = true; tube.add(c); coins.push(c); }
    // job loss tag (both), under / tally / flag (buyer)
    const job = standing(96, 32, ['JOB LOSS'], .25, { bg: 'rgba(44,36,30,0.94)', ink: '#f4e6cf' }); job.position.set(ten === 'buy' ? -52 : -s * 8, 3, HOUSE.D / 2 + 205); g.add(named(job, 'job'));
    sides[ten] = { g, drop, tiltG, h, cardM, coins, job, tube };
  }
  // the buyer's extras
  const B = sides.buy;
  const under = standing(120, 34, ['UNDERWATER'], .2, { bg: __RED, ink: '#fff4ea' }); under.position.set(62, 3, HOUSE.D / 2 + 205); B.g.add(named(under, 'under'));
  const tallies = []; for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(boxUV(box(7, 40, 4, 0, 20, 0)), new THREE.MeshStandardMaterial({ color: __RED, roughness: .7 })); t.position.set(-30 + i * 20, 58, HOUSE.D / 2 + 70); t.rotation.z = i === 3 ? 0 : 0; B.g.add(t); tallies.push(t); }
  const flag = named(new THREE.Group(), 'flag'); flag.position.set(-6, ROOF + 2, 0); B.drop.add(flag);
  const pole = new THREE.Mesh(box(3, 90, 3, 0, 45, 0), inkMat()); flag.add(pole);
  const cloth = new THREE.Mesh(boxUV(box(46, 30, 2, 24, 74, 0)), new THREE.MeshStandardMaterial({ color: __RED, roughness: .7 })); flag.add(cloth);
  const bricks = (H.buy.events || []).filter(e => e[1] === 'repair').map(([m, , amt]) => {
    const b = plate(92, 50, ['REPAIR', `−${k$(amt)}`], { depth: 34, name: 'brick', bg: __RED, ink: '#fff4ea' }); b.userData.m = m; o.add(b); return b;
  });
  o.userData = { sides, under, tallies, flag, bricks, unit, GAP, ROOF };
  return o;
}
function update(o, p, ch) {
  const H = RVB.heroes[p.hero || 'detroit-2006'], U = o.userData, S = U.sides, mf = Math.max(0, Math.min(H.horizon, ch.m ?? 0)), t = Math.round(mf);
  const $ = v => k$(H.mode === 'today' ? v / H.cpiRel[t] : v);
  const bs = H.buy.state[t], under = bs === 1 && H.buy.owed[t] > H.buy.value[t];
  const sale = H.buy.flags.forcedSale ? H.buy.flags.saleMonth : null;
  const lb = ch.litBuy ?? 1, lr = ch.litRent ?? 1;
  S.buy.h.userData.set(lb < .02 ? 5 : under ? 6 : bs, Math.round(H.buy.bright[t] * Math.min(1, lb)));
  S.rent.h.userData.set(lr < .02 ? 5 : H.rent.state[t], Math.round(H.rent.bright[t] * Math.min(1, lr)));
  // cards
  // the buyer's card carries its savings too: the job loss drains them (pack/heroes.json buy.savings)
  S.buy.cardM.userData.text(bs === 0 ? ['FORCED SALE', 'NO HOUSE', `OWES ${$(H.buy.owed[t])}`, `SAVINGS ${$(H.buy.savings[t])}`] : ['BUYER', `WORTH ${$(H.buy.value[t])}`, `OWES ${$(H.buy.owed[t])}`, `SAVINGS ${$(H.buy.savings[t])}`]);
  S.buy.cardM.userData.style(under ? '#c8402c' : bs === 0 ? 'rgba(44,36,30,0.94)' : 'rgba(238,225,204,0.86)', under || bs === 0 ? '#fff4ea' : P.ink);
  S.rent.cardM.userData.text(['RENTER', 'NO HOUSE', 'OWES $0', `SAVINGS ${$(H.rent.savings[t])}`]);
  const c = ch.cards ?? 1;
  for (const k of ['buy', 'rent']) {
    const s = S[k], n = Math.max(0, Math.min(s.coins.length, Math.round(H[k].savings[t] / U.unit)));
    s.cardM.scale.setScalar(Math.max(.0001, c)); s.cardM.visible = c > .001; s.tube.scale.setScalar(Math.max(.0001, c)); s.tube.visible = c > .001;
    s.coins.forEach((x, i) => { x.visible = i < n; });
    const d = Math.max(0, Math.min(1, k === 'buy' ? ch.dropBuy ?? 1 : ch.dropRent ?? 1));
    s.drop.position.y = 700 * (1 - d * d); s.drop.visible = d > .001;
    const sp = 1 - .1 * Math.max(0, 1 - Math.abs(d - 1) * 40) ; s.drop.scale.set(1, sp, 1);
    const inJob = (H.jobLossSpells || []).some(([a, b]) => t >= a && t <= b);
    s.job.visible = inJob && c > .001;
  }
  U.under.visible = under && c > .001;
  // tallies: the months behind before the sale
  U.tallies.forEach((x, i) => { x.visible = sale != null && mf >= sale - 4 + i && mf < sale + .5 && c > .001; });
  // the flag pops up at the sale
  const fk = sale == null ? 0 : Math.max(0, Math.min(1, (mf - sale) / .8));
  U.flag.scale.setScalar(Math.max(.0001, fk)); U.flag.visible = fk > .001;
  // the buyer's lot tips as the money runs out
  const tl = ch.tilt ?? 0; S.buy.tiltG.rotation.z = -.1 * tl; S.buy.tiltG.position.y = 6 * tl;
  // repair bricks fall onto the roof over 1.2 months before their month, sit 5 months, then sink away
  for (const b of U.bricks) {
    const e = b.userData.m, f = Math.max(0, Math.min(1, (mf - (e - 1.2)) / 1.2)), gone = Math.max(0, Math.min(1, (mf - e - 5)));
    b.visible = f > 0 && gone < 1;
    b.position.set(U.GAP - 8, U.ROOF + 20 + 520 * (1 - f * f), 10); b.rotation.set(.05, .25, f >= 1 ? -.18 : -.18 * f);
    b.scale.setScalar(Math.max(.0001, 1 - gone));
  }
  const on = ch.on ?? 1; o.scale.setScalar(Math.max(.0001, on)); o.visible = on > .001;
}
