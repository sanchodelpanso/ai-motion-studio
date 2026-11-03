// equation-display-3d: an equation as rows of cut-out letter tiles standing on the board, each term its own block,
// operators as their own tiles, the answer "?" alone with more air round it.
// in raises the tiles out of the board left to right; shrink steps the row back and greys it; swell pushes the terms
// apart and grows them; glitch jostles the tiles, knocks a few over, flips some and topples the '?'.
function build(p) {
  const text = String(p.text ?? 'REVENUE − COMPUTE − R&D = ?');
  let seed = 7;
  for (const c of text) seed = (seed * 31 + c.charCodeAt(0)) | 0;
  const toks = text.split(/\s+/).filter(Boolean);
  const isOp = s => /^[−\-+=×÷*\/–]$/.test(s);
  const isQ = s => s === '?';

  const g = new THREE.Group(), row = new THREE.Group();
  g.add(row);

  // lay out the tokens at a size; returns items and the row's width
  const layout = size => {
    const items = toks.map((tok, i) => {
      const wd = word(tok, size, { seed: Math.abs(seed % 997) + i * 13 + 1, t: 1 });
      return { tok, wd, op: isOp(tok), q: isQ(tok) };
    });
    const gap = size * .55, air = size * .55;
    let total = 0;
    items.forEach((it, i) => {
      it.left = total;
      total += it.wd.width;
      if (i < items.length - 1) total += gap + ((it.q || items[i + 1].q) ? air : 0);
    });
    return { items, total };
  };

  let size = 22, L = layout(size);
  if (L.total > 380) { size = 22 * 380 / L.total; L = layout(size); }

  const terms = [], tiles = [], greyC = new THREE.Color(P.grey), r = rng(Math.abs(seed) + 3);
  L.items.forEach(it => {
    const tg = new THREE.Group(), x0 = it.left + it.wd.width / 2 - L.total / 2;
    tg.position.x = x0;
    row.add(tg);
    terms.push({ g: tg, x0, op: it.op, q: it.q });
    it.wd.tiles.forEach(m => {
      const pv = new THREE.Group();
      pv.position.x = m.position.x;
      m.position.x = 0;
      pv.add(m);
      tg.add(pv);
      hand(pv, Math.abs(seed) + tiles.length * 7 + 1, .8);
      const front = Array.isArray(m.material) ? m.material[0] : m.material;
      const roll = r();
      tiles.push({
        pv, mesh: m, mat: front, base: front.color.clone(),
        x: pv.position.x, ry0: pv.rotation.y, rz0: pv.rotation.z,
        q: it.q,
        jx: (r() - .5) * size * .5, jz: (r() - .5) * size * 1.1,
        ry: (r() - .5) * .9, rz: (r() - .5) * .5,
        // a few knocked over (forward or back), a few flipped
        fall: it.q ? 1.52 : roll < .14 ? 1.5 : roll < .24 ? -1.45 : 0,
        flip: !it.q && roll > .86,
        ph: r() * 6.28,
      });
    });
  });

  // left-to-right order for the entrance
  const order = tiles.map((t, i) => i).sort((a, b) => {
    const ta = tiles[a], tb = tiles[b];
    return (ta.pv.parent.position.x + ta.x) - (tb.pv.parent.position.x + tb.x);
  });
  order.forEach((ti, k) => { tiles[ti].rank = k; });

  g.userData = { row, terms, tiles, size, greyC, H: size * 1.08 };
  return g;
}

function update(g, p, ch, x) {
  const u = g.userData, n = u.tiles.length, t = (x && x.t) || 0;
  const sm = k => { const e = Math.max(0, Math.min(1, k)); return e * e * (3 - 2 * e); };
  const inn = ch.in ?? 1, es = sm(ch.shrink ?? 0), ew = sm(ch.swell ?? 0), eg = sm(ch.glitch ?? 0);

  // stepped back as a thing the scene has moved past
  u.row.scale.setScalar(1 - .35 * es);
  u.row.position.z = -30 * es;

  // terms pushed apart and grown; operators barely grow, so the gaps balloon
  u.terms.forEach(tm => {
    tm.g.position.x = tm.x0 * (1 + .32 * ew);
    tm.g.scale.setScalar(tm.op ? 1 + .04 * ew : 1 + .2 * ew);
  });

  const span = 5;
  u.tiles.forEach((tl, i) => {
    const pv = tl.pv;
    const e = ease(inn * (n + span) / span - tl.rank / span);
    pv.visible = e > .001;
    if (!pv.visible) return;

    const fallK = tl.fall * eg;
    pv.position.x = tl.x + tl.jx * eg;
    pv.position.z = tl.jz * eg;
    pv.position.y = -(1 - e) * (u.H + 2) + Math.abs(Math.sin(fallK)) * .5;

    const idle = Math.sin(t * (tl.q ? 3.3 : 1.7) + tl.ph) * (tl.q ? .012 : .003) * (1 - eg * .7);
    pv.rotation.x = -.09 * es + fallK;
    pv.rotation.y = tl.ry0 + tl.ry * eg + (tl.flip ? Math.PI * eg : 0);
    pv.rotation.z = tl.rz0 + tl.rz * eg * (tl.fall ? .3 : 1) + idle;

    tl.mat.color.copy(tl.base).lerp(u.greyC, .55 * es);
  });
}
