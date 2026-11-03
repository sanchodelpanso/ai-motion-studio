// valuation-column: an index's price-to-earnings multiple as a kraft column to scale (1 unit of multiple = 1 cm).
// The column is two halves that meet on a jagged seam, so it can split. A 1 cm white earnings slice sits at its foot,
// a stencil tag sits on its front face, and glyph tiles stand on top.
// Note: the STAR 50 reference picture could not be read, so no logo is drawn. The tag carries the stencil label alone
// rather than a made-up copy of the exchange's mark.
function build(p, x) {
  const g = new THREE.Group();
  const H = Math.max(2, Number(p.multiple) || 250), W = 50, D = 50;
  const label = String(p.label || ''), value = String(p.value || '');
  const calm = /nasdaq|s&p|dow|ftse|dax/i.test(label);
  let seed = 17; for (const c of label) seed = (seed * 31 + c.charCodeAt(0)) | 0;
  const r = rng(seed);

  // the earnings slice: one year of earnings, a thin white card 1 cm tall
  const slice = box(52, 1, 52, P.card, P.dim); g.add(slice);

  // the jagged seam from foot to top, shared by both halves
  const N = Math.max(4, Math.round(H / 12)), seam = [];
  for (let i = 0; i <= N; i++) seam.push([i === 0 ? 0 : (r() - .5) * 5, i / N * H]);

  const kraftMats = [mat(P.kraft), corrugated(), corrugated()];
  const redMats = [mat(P.fail), mat(P.failDeep), corrugated()];

  // a half as an extruded outline, its triangles sorted into faces (0), outer edges (1) and the cut seam (2)
  function half(outline, px) {
    const shape = new THREE.Shape(outline.map(v => new THREE.Vector2(v[0], v[1])));
    let eg = new THREE.ExtrudeGeometry(shape, { depth: D, bevelEnabled: false });
    eg.translate(0, 0, -D / 2);
    if (eg.index) eg = eg.toNonIndexed();
    const pos = eg.attributes.position, bk = [[], [], []], bu = [[], [], []];
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
    for (let i = 0; i < pos.count; i += 3) {
      a.fromBufferAttribute(pos, i); b.fromBufferAttribute(pos, i + 1); c.fromBufferAttribute(pos, i + 2);
      e1.subVectors(b, a); e2.subVectors(c, a); const n = e1.cross(e2).normalize();
      const cx = (a.x + b.x + c.x) / 3;
      let k;
      if (Math.abs(n.z) > .5 || Math.abs(n.y) > .8) k = 0;
      else k = Math.abs(cx) < 5 ? 2 : 1;
      for (const v of [a, b, c]) {
        bk[k].push(v.x - px, v.y, v.z);
        if (k === 0) bu[k].push(v.x / 50, Math.abs(n.z) > .5 ? v.y / 50 : v.z / 50);
        else bu[k].push((v.z + D / 2) / 12, v.y / 24);
      }
    }
    eg.dispose();
    const ng = new THREE.BufferGeometry(), P3 = [], U = [];
    let start = 0;
    for (let k = 0; k < 3; k++) {
      P3.push(...bk[k]); U.push(...bu[k]);
      const cnt = bk[k].length / 3; ng.addGroup(start, cnt, k); start += cnt;
    }
    ng.setAttribute('position', new THREE.Float32BufferAttribute(P3, 3));
    ng.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    ng.computeVertexNormals();
    return new THREE.Mesh(ng, kraftMats);
  }

  const leftOutline = [[-W / 2, 0], ...seam, [-W / 2, H]];
  const rightOutline = [[W / 2, 0], [W / 2, H], ...seam.slice().reverse()];
  const pivL = new THREE.Group(), pivR = new THREE.Group();
  pivL.position.set(-W / 2, 1, 0); pivR.position.set(W / 2, 1, 0);
  const meshL = half(leftOutline, -W / 2), meshR = half(rightOutline, W / 2);
  pivL.add(meshL); pivR.add(meshR); g.add(pivL, pivR);

  // the crack as an ink line running down the front face from the top (built hanging down from y = 0)
  const lp = [];
  for (let i = N; i >= 0; i--) lp.push([seam[i][0] - .5, seam[i][1] - H]);
  for (let i = 0; i <= N; i++) lp.push([seam[i][0] + .5, seam[i][1] - H]);
  const lg = new THREE.ExtrudeGeometry(new THREE.Shape(lp.map(v => new THREE.Vector2(v[0], v[1] + H))), { depth: .3, bevelEnabled: false });
  lg.translate(0, -H, 0);
  const line = new THREE.Mesh(lg, flat(P.ink)); line.position.z = D / 2 + .02; g.add(line);

  // the calm comparison's steel-blue edge band round the top
  let band = null;
  if (calm) { band = box(W + 1.2, 3, D + 1.2, P.calm, P.calmDeep); g.add(band); }

  // the multiple as glyph tiles on top, each riding its own half
  const tiles = [];
  if (value.trim()) {
    const wd = word(value, 16, { ink: calm ? P.card : P.ink, paper: calm ? P.calm : P.card, seed: (seed & 255) + 3 });
    const s = Math.min(1, 46 / wd.width);
    wd.tiles.forEach((t, i) => {
      const rx = t.position.x * s, left = rx < 0, piv = left ? pivL : pivR;
      wd.group.remove(t); piv.add(t);
      t.position.set(rx - piv.position.x, 0, 8);
      tiles.push({ t, s, rz: t.rotation.z, i });
    });
  }

  // the stencil tag on the front face, near the foot
  let tag = null;
  if (label) {
    const tw = 40, th = 11;
    const face = printed(`vcTag:${label}`, tw, th, (c, w, h) => {
      c.strokeStyle = P.pencil; c.lineWidth = .35; c.strokeRect(1, 1, w - 2, h - 2);
      const size = Math.min(h * .62, (w - 6) / Math.max(1, label.length * .62));
      type(c, label.toUpperCase(), w / 2, h / 2 + .3, size, P.ink, { mono: true, weight: 700 });
      // stencil bridges cutting through the letters
      c.fillStyle = P.card; c.fillRect(3, h / 2 + .1, w - 6, size * .07);
      c.fillStyle = P.dim; c.beginPath(); c.arc(2.6, h / 2, .7, 0, Math.PI * 2); c.fill();
    }, 24);
    tag = card(tw, th, .6, P.card, { face, torn: .25, seed: seed & 1023 });
    tag.position.set(0, 4, D / 2 + .5); hand(tag, seed, .6);
    g.add(tag);
  }

  g.userData = { H, slice, pivL, pivR, meshL, meshR, line, band, tiles, tag, kraftMats, redMats };
  return g;
}

function update(obj, p, ch, x) {
  const u = obj.userData, H = u.H, cl = v => Math.max(0, Math.min(1, v));
  const inn = ch.in ?? 1, rs = ch.rise ?? 1, ck = ch.crack ?? 0, sk = ch.shrink ?? 0, t = (x && x.t) || 0;

  const kc = ease((inn - .15) / .85), kt = cl(inn / .2), ks = cl(inn / .12);
  const h = H * kc * ease(rs) * (1 - .9 * ease(sk));

  u.slice.visible = ks > .001; u.slice.scale.y = Math.max(.001, ks);

  const sy = Math.max(.001, h / H);
  [u.meshL, u.meshR].forEach(m => { m.visible = h > .05; m.scale.y = sy; });

  const lean = ease((ck - .35) / .65), a = lean * 2 * Math.PI / 180;
  u.pivL.rotation.z = a; u.pivR.rotation.z = -a;
  const mats = ck > .45 ? u.redMats : u.kraftMats;
  u.meshL.material = mats; u.meshR.material = mats;

  const lp = cl(ck / .45);
  u.line.visible = lp > .001 && lean < .5 && h > .5;
  u.line.position.y = 1 + h; u.line.scale.y = Math.max(.001, sy * lp);

  if (u.band) { u.band.visible = h > 3; u.band.position.y = 1 + Math.max(0, h - 3); }

  // tiles: last to go on exit, and absent while only the earnings slice stands (rise 0)
  const kr = cl(rs / .12), kv = Math.min(kt, kr);
  u.tiles.forEach(o => {
    o.t.visible = kv > .001;
    o.t.position.y = h;
    o.t.scale.set(o.s, o.s * Math.max(.001, kv), o.s);
    o.t.rotation.z = o.rz;
    o.t.rotation.x = ck > .5 ? Math.sin(t * 6.5 + o.i * 1.7) * .02 * lean : 0;
  });

  if (u.tag) { const k = cl((h - 3) / 14); u.tag.visible = k > .001; u.tag.scale.y = Math.max(.001, k); }
}
