// The pile: 100 small houses, one per percentile of buyer − renter (params.group: 'history' or 'dial' in RVB.piles,
// params.keys: which of its piles, in order), stacked two wide on a cardboard ruler with $0 in the middle and equal-width bins
// (a stack's height is how many pairs ended there; the end bins hold everything beyond). Blue left of $0 (the renter
// ahead), amber right (the buyer ahead), grey where the buyer lost the home. A plate says which pile (params.titles).
// Channels: drop (the houses fall in, lowest first, 0 → 1); i (which pile, 0, 1, 2…: between two whole values every
// house slides along the ruler to its place in the next).
const PILE = { s: .4, gap: 8 };   // two houses side by side in each bin
function pileLayout(p) {
  const G = RVB.piles[p.group || 'history'], keys = p.keys || Object.keys(G.piles), nb = 24, hw = HOUSE.W * PILE.s + 3, bw = 2 * hw + PILE.gap, hh = (HOUSE.WALL + HOUSE.PEAK + 6) * PILE.s;
  const spots = keys.map(k => { const c = {}; return G.piles[k].houses.map(([win, v, lost]) => { const b = Math.max(-1, Math.min(nb, Math.floor((v + G.R) / G.step))), n = (c[b] = (c[b] ?? -1) + 1), lv = n >> 1; return { x: (b + .5 - nb / 2) * bw + ((n & 1) - .5) * hw, y: 30 + lv * hh, win, lost, lv }; }); });
  return { G, keys, nb, bw, spots };
}
function build(p) {
  const o = new THREE.Group(), L = pileLayout(p), len = (L.nb + 2) * L.bw + 60;
  const ruler = named(new THREE.Mesh(boxUV(box(len, 30, 190, 0, 15, 20)), card(P.plate, 1)), 'ruler'); ruler.castShadow = ruler.receiveShadow = true; o.add(ruler);
  const ink = inkMat(), fmt = v => v === 0 ? '$0' : `${v < 0 ? '−' : '+'}${k$(Math.abs(v))}`;
  for (let b = 0; b <= L.nb; b++) { const v = -L.G.R + b * L.G.step, major = b % 4 === 0, t = new THREE.Mesh(box(major ? 3.5 : 2, 2, major ? 30 : 16, (b - L.nb / 2) * L.bw, 31, 100 - (major ? 0 : 7)), ink); o.add(t);
    if (major) { const lb = plate(150, 40, [fmt(v)], { depth: 2, name: `tick${b}` }); lb.position.set((b - L.nb / 2) * L.bw, 22, 140); lb.rotation.x = -.5; o.add(lb); } }
  const cap = plate(560, 60, ['BUYER MINUS RENTER'], { depth: 2, name: 'caption' }); cap.position.set(0, 22, 200); cap.rotation.x = -.6; o.add(cap);
  const title = standing(300, 110, [p.titles?.[0] || ''], .15); title.position.set(len * (p.titleAt ?? -.34), 0, 330); o.add(named(title, 'title')); o.userData.title = title;
  o.userData.hs = L.spots[0].map(() => { const h = house('buy', { pool: false }); h.scale.setScalar(PILE.s); o.add(h); return h; });
  o.userData.L = L;
  return o;
}
function update(o, p, ch) {
  const L = o.userData.L, i = Math.max(0, Math.min(L.keys.length - 1, ch.i ?? 0)), a = Math.floor(i), b = Math.min(L.keys.length - 1, a + 1), f = i - a, drop = ch.drop ?? 1;
  o.userData.hs.forEach((h, k) => {
    const A = L.spots[a][k], B = L.spots[b][k], u = eio(Math.min(1, Math.max(0, f * 1.6 - (k % 10) * .06)));
    const x = A.x + (B.x - A.x) * u, y = A.y + (B.y - A.y) * u + Math.sin(u * Math.PI) * 40;
    const lvl = Math.min(A.lv, 12), dk = smooth((drop * 1.7 - lvl * .05 - (k % 7) * .02) / .3);
    h.position.set(x, y + (1 - dk) * 260, 0); h.scale.setScalar(PILE.s * Math.max(.0001, dk));
    const S = u < .5 ? A : B; h.userData.set(S.lost ? 0 : S.win ? 1 : 2, 150, 1);
  });
  o.userData.title.userData.text([p.titles?.[Math.round(i)] ?? '']);
}
