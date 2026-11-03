// A loose rank of orange round bales in two short rows on a ploughed plot; in raises the plot, then the bales one by one.
function build(p) {
  const g = new THREE.Group(), r = rng(p.seed == null ? 3 : p.seed), n = Math.max(0, Math.round(p.count == null ? 8 : p.count));

  // the plot under them: a low pale patch with fine furrows across it
  const plot = new THREE.Group();
  plot.add(box(10, .12, 6, P.soilLight));
  const f = furrows(9.6, 5.6, (r() < .5 ? 0 : Math.PI / 2) + (r() - .5) * .2, 1.1, P.furrow);
  f.group.scale.y = .35; f.group.position.y = .02;
  plot.add(f.group);
  g.add(plot);

  // bales: two rows along x, axes along x, spaced to fit the 10 × 6 footprint
  const perRow = Math.max(1, Math.ceil(n / 2)), step = Math.min(2.5, 8.2 / Math.max(1, perRow - 1 || 1));
  const bales = [];
  for (let i = 0; i < n; i++) {
    const row = i % 2, k = Math.floor(i / 2), inRow = row === 0 ? Math.ceil(n / 2) : Math.floor(n / 2);
    const x = (k - (inRow - 1) / 2) * step + (r() - .5) * .4 + (row ? .5 : -.3);
    const z = (row ? 1.45 : -1.45) + (r() - .5) * .35;
    const b = at(hay(), Math.max(-4.1, Math.min(4.1, x)), .12, z, (r() - .5) * .3);
    g.add(b); bales.push(b);
  }
  g.userData = { plot, bales };
  return g;
}

function update(g, p, ch) {
  const u = g.userData, v = Math.max(0, Math.min(1, ch.in || 0)), n = u.bales.length;
  rise(u.plot, v / .15);
  const t = (v - .1) / .9, d = .35;
  for (let i = 0; i < n; i++) {
    const start = n > 1 ? i * (1 - d) / (n - 1) : 0;
    rise(u.bales[i], (t - start) / d);
  }
}
