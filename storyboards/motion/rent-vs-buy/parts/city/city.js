// A city of the run (params.metro): its 2003–2010 start districts on the calendar, one district per start year (oldest
// at the back), one pair a month, buyer and renter on neighbouring lots. Channel ym (calendar year + month/12) sets the
// lights from the run's grid every quarter; districts that have not started yet are empty lots and rise as their months
// come. params.built: every house stands from the start, unlit until its month. params.skip: a start month whose pair is drawn by a pair part instead (its lots stay empty).
const CITY = { PX: 145, PZ: 210, STREET: 260 };
function cityLayout(metro) {
  const c = RVB.cities[metro], { PX, PZ, STREET } = CITY, NR = Math.ceil(c.years.length / 2), dW = 8 * PX, PITCH = 3 * PZ + STREET;
  const pos = c.houses.map(([date, ten]) => {
    const y = +date.slice(0, 4), m = +date.slice(5, 7) - 1, i = c.years.indexOf(y), r = Math.floor(i / 2);
    return [(i % 2) * (dW + STREET) + ((m % 4) * 2 + (ten === 'rent' ? 1 : 0)) * PX, -(NR - 1 - r) * PITCH - Math.floor(m / 4) * PZ];
  });
  return { c, pos, W: 2 * dW + STREET - PX, D: (NR - 1) * PITCH + 2 * PZ, NR, PITCH, dW };
}
function build(p) {
  const o = new THREE.Group(), L = cityLayout(p.metro || 'detroit'), R = rng(7);
  const buf = s => Uint8Array.from(atob(s), ch => ch.charCodeAt(0));
  o.userData.state = buf(L.c.state); o.userData.bright = buf(L.c.bright); o.userData.houses = [];
  const sm = card(P.street, 1);
  for (let r = 0; r < L.NR; r++) { const s = new THREE.Mesh(boxUV(box(L.W + 600, 3, 190, L.W / 2, 1.5, -(L.NR - 1 - r) * L.PITCH + 235)), sm); s.receiveShadow = true; o.add(s); }
  const cross = new THREE.Mesh(boxUV(box(190, 3, L.D + 700, L.dW + CITY.STREET / 2 - CITY.PX / 2, 1.4, -L.D / 2 + 250)), sm); cross.receiveShadow = true; o.add(cross);
  L.c.houses.forEach(([date, ten], k) => {
    const [x, z] = L.pos[k], lt = lot(); lt.position.set(x, 0, z); o.add(lt);
    if (date === p.skip) { o.userData.houses.push(null); return; }
    const h = house(ten, { pool: true }); h.position.set(x, 0, z); o.add(h);
    const [y, m] = date.split('-').map(Number); o.userData.houses.push({ h, start: y + (m - 1) / 12 });
  });
  for (let i = 0; i < 40; i++) { const r = i % L.NR, x = -150 + R() * (L.W + 300), z = -(L.NR - 1 - r) * L.PITCH + 235 + (R() < .5 ? -1 : 1) * 115; if (Math.abs(x - (L.dW + CITY.STREET / 2 - CITY.PX / 2)) < 140) continue; const t = tree(.8 + R() * .5); t.position.set(x, 0, z); t.rotation.y = (R() - .5) * .3; o.add(t); }
  if (p.label) { const pl = standing(520, 130, [p.label], .2); pl.position.set(L.W / 2, 0, 520); o.add(named(pl, 'label')); }
  return o;
}
function update(o, p, ch) {
  const c = RVB.cities[p.metro || 'detroit'], ym = ch.ym ?? 2006.17, [fy, fm] = c.frame0.split('-').map(Number), f0 = fy + (fm - 1) / 12;
  const f = Math.max(0, Math.min(c.frames - 1, Math.floor((ym - f0) * 12 / c.step + 1e-6)));
  o.userData.houses.forEach((x, k) => {
    if (!x) return;
    const rise = p.built ? 1 : ym < x.start ? 0 : smooth((ym - x.start) * 12 / 2.5), j = k * c.frames + f;
    x.h.userData.set(ym < x.start ? 5 : o.userData.state[j], o.userData.bright[j], rise);
  });
}
