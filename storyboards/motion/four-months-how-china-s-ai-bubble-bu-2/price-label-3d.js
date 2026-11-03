// A paper swing tag standing on the board: white card 44 × 30 × 1 with clipped left corners, a punched hole with a
// reinforcement ring, a loop of charcoal string, a steel-blue stripe on its top edge and a big charcoal '$' tile.
// in: tips up from flat out of the board with a short overshoot. shrink: scales down about its foot, the tile last.
function build(p, x) {
  const root = new THREE.Group(), pivot = new THREE.Group(), body = new THREE.Group();
  root.add(pivot); pivot.add(body);
  const X0 = -20, X1 = 24, W = X1 - X0, H = 30, T = 1, Z = 2, hx = -14.5, hy = 15, hr = 1.7;

  const face = printed('price-tag-face', W, H, (c, w, h) => {
    const r = rng(41);
    for (let i = 0; i < 260; i++) { c.fillStyle = r() < .5 ? 'rgba(0,0,0,.035)' : 'rgba(255,255,255,.06)'; c.fillRect(r() * w, r() * h, .2 + r() * .5, .08); }
    c.fillStyle = P.calm; c.fillRect(0, 0, w, 4.2);
    c.fillStyle = P.calmDeep; c.fillRect(0, 4.2, w, .35);
    c.strokeStyle = P.dim; c.lineWidth = .9;
    c.beginPath(); c.arc(hx - X0, h - hy, hr + 1.1, 0, Math.PI * 2); c.stroke();
  }, 24);
  const faceMat = __mats['price-tag-face'] || (__mats['price-tag-face'] = new THREE.MeshLambertMaterial({ map: face }));

  const shape = new THREE.Shape();
  shape.moveTo(-13, 0); shape.lineTo(X1, 0); shape.lineTo(X1, H); shape.lineTo(-13, H);
  shape.lineTo(X0, H - 7); shape.lineTo(X0, 7); shape.closePath();
  const hole = new THREE.Path(); hole.absarc(hx, hy, hr, 0, Math.PI * 2, true); shape.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(shape, { depth: T, bevelEnabled: false, curveSegments: 18 });
  g.translate(0, 0, -T / 2);
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) - X0) / W, pos.getY(i) / H);
  const tag = new THREE.Mesh(g, [faceMat, mat(P.dim)]);
  tag.position.z = Z; body.add(tag);

  const strut = card(5, 23.3, .6, P.card);
  strut.position.set(6, 0, -3.5); strut.rotation.x = Math.atan2(Z - T / 2 + 3.5, 22);
  body.add(strut);

  const sm = flat(P.charcoal);
  const loopPts = [[hx, hy, Z + 1.2], [hx - 2.5, hy + .8, Z + 1.4], [-20.8, hy + .6, Z + .9], [-21.4, hy, Z], [-20.8, hy - .6, Z - .9], [hx - 2.5, hy - .8, Z - 1.4], [hx, hy, Z - 1.2]]
    .map(a => new THREE.Vector3(...a));
  body.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(loopPts, true), 48, .35, 6, true), sm));
  const tail = new THREE.Group(); tail.position.set(hx, hy, Z); body.add(tail);
  const strand = pts => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(a => new THREE.Vector3(...a))), 24, .33, 6, false), sm);
  tail.add(strand([[0, 0, 1.2], [-1, -1.5, 2.2], [-4, -4, 3], [-7, -6.5, 3.2], [-9.5, -8.5, 3]]));
  tail.add(strand([[-4, -4, 3], [-6.5, -8, 3.6], [-8, -10, 3.3]]));
  const knot = new THREE.Mesh(new THREE.SphereGeometry(.75, 10, 8), sm); knot.position.set(-4, -4, 3); tail.add(knot);

  const text = String(p && p.value != null && p.value !== '' ? p.value : '$');
  const wd = word(text, 22, { paper: P.charcoal, ink: P.card, seed: 5 });
  const tileG = new THREE.Group(); tileG.add(wd.group);
  if (wd.width > 32) wd.group.scale.setScalar(32 / wd.width);
  const tileHome = new THREE.Vector3(5, 3, Z + T / 2 + .75);
  tileG.position.copy(tileHome);
  pivot.add(tileG);

  hand(pivot, 23, .6);
  root.userData = { pivot, body, strut, tail, tileG, tileHome };
  return root;
}

function update(obj, p, ch, x) {
  const u = obj.userData, c = ch || {};
  const num = (v, d) => { const n = Number(v); return v == null || v === '' || !Number.isFinite(n) ? d : Math.max(0, Math.min(1, n)); };
  const k = num(c.in, 1), s = num(c.shrink, 0);
  const show = k > .001 && s < .999;
  u.pivot.visible = show;
  if (!show) return;

  const e = popEase(k);
  u.pivot.rotation.x = -(Math.PI / 2) * (1 - e);
  u.pivot.position.y = -(1 - ease(k)) * 1.2;
  const sk = ease((k - .55) / .45);
  u.strut.visible = sk > .001; u.strut.scale.y = Math.max(.001, sk);

  const bs = 1 - ease(s / .7), ts = 1 - ease((s - .2) / .8);
  u.body.visible = bs > .001; u.body.scale.setScalar(Math.max(.001, bs));
  u.tileG.visible = ts > .001; u.tileG.scale.setScalar(Math.max(.001, ts));
  u.tileG.position.set(u.tileHome.x * bs, u.tileHome.y * bs, u.tileHome.z * Math.max(bs, .3));

  const t = (x && Number.isFinite(x.t)) ? x.t : 0;
  u.tail.rotation.z = Math.sin(t * 1.3) * .06;
  u.tail.rotation.x = Math.sin(t * .9 + 1) * .04;
}
