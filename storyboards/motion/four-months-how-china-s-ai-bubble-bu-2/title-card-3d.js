// The film's title as a standing paper card: white face printed with the title in large condensed charcoal caps across
// the top two-thirds and the optional subtitle in smaller caps beneath, faint fibre grain, a slightly torn lower edge,
// 1.2 thick with its edge a shade darker. in stands it up out of the board; run backwards it sinks back in.
function build(p) {
  const W = 220, H = 120, T = 1.2;
  const title = String(p.title || '').toUpperCase(), sub = String(p.subtitle || '').toUpperCase();
  let seed = 17; for (const c of title + sub) seed = (seed * 31 + c.charCodeAt(0)) | 0;
  const g = new THREE.Group();

  // outline: straight sides and top, a lightly torn bottom edge that still stands on the board
  const r = rng(seed), pts = [];
  const n = 44;
  for (let i = 0; i <= n; i++) {
    const x = -W / 2 + W * i / n;
    const j = (i === 0 || i === n || i % 5 === 0) ? 0 : r() * 1.3;
    pts.push(new THREE.Vector2(x, j));
  }
  pts.push(new THREE.Vector2(W / 2, H), new THREE.Vector2(-W / 2, H));
  const shape = new THREE.Shape(pts);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: T, bevelEnabled: false });
  geo.translate(0, 0, -T / 2);
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + W / 2) / W, pos.getY(i) / H);

  // the printed face
  const face = printed(`titlecard:${title}|${sub}`, W, H, (c, w, h) => {
    const fr = rng(seed + 5);
    // faint fibre grain
    for (let i = 0; i < 900; i++) {
      c.fillStyle = fr() < .5 ? 'rgba(0,0,0,.035)' : 'rgba(255,255,255,.5)';
      c.fillRect(fr() * w, fr() * h, .2 + fr() * .6, .12);
    }
    c.strokeStyle = 'rgba(0,0,0,.035)'; c.lineWidth = .15;
    for (let i = 0; i < 70; i++) {
      const x = fr() * w, y = fr() * h;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + (fr() - .5) * 14, y + (fr() - .5) * 2); c.stroke();
    }
    const font = s => `700 ${s}px "Roboto Condensed", "Archivo Variable", sans-serif`;
    const squeeze = .8;
    // title: large condensed caps fitted across the top two-thirds
    if (title) {
      let size = 66;
      c.font = font(size);
      const tw = c.measureText(title).width * squeeze;
      if (tw > w - 22) size *= (w - 22) / tw;
      c.save(); c.translate(w / 2, sub ? 44 : 58); c.scale(squeeze, 1);
      type(c, title, 0, 0, size, P.charcoal);
      c.restore();
      // a little press wear in the ink
      c.fillStyle = 'rgba(252,251,247,.55)';
      for (let i = 0; i < 160; i++) c.fillRect(20 + fr() * (w - 40), 18 + fr() * 54, .3 + fr() * .5, .3);
    }
    if (sub) {
      // newsprint double rule, then the subtitle
      c.fillStyle = P.charcoal;
      c.fillRect(24, 80, w - 48, .9);
      c.fillRect(24, 82.2, w - 48, .35);
      let size = 15;
      c.font = font(size);
      const sw = c.measureText(sub).width * .88;
      if (sw > w - 36) size *= (w - 36) / sw;
      c.save(); c.translate(w / 2, 96); c.scale(.88, 1);
      type(c, sub, 0, 0, size, P.charcoal);
      c.restore();
    }
  }, 12);

  const front = new THREE.MeshLambertMaterial({ map: face });
  const cardMesh = new THREE.Mesh(geo, [front, mat(P.dim)]);
  hand(cardMesh, seed, .5);
  cardMesh.rotation.z = 0;
  g.add(cardMesh);

  g.userData = { cardMesh };
  return g;
}

function update(g, p, ch) {
  const u = g.userData, k = ch.in ?? 1;
  rise(u.cardMesh, k);
}
