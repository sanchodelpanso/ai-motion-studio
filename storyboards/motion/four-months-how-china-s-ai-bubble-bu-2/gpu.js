// A GPU accelerator board as a paper model in cutaway: a printed PCB card with a die package, four HBM stacks,
// chokes, an I/O bracket and a kraft cooler shroud with two fan holes on its right half. made 0 is its blueprint,
// made 1 the physical board. in slides it out of its tray along +z with a small overshoot.
function build(p, x) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const W = 30, H = 12, T = 0.4, fz = T / 2;
  const DX = -7, DY = 6.5; // the die package centre (world units on the board face)
  const cx = wx => wx + W / 2, cy = wy => H - wy; // board units → canvas units

  // ---------- blueprint face: charcoal hairlines on white card ----------
  const bp = printed('gpu-blueprint', W, H, (c) => {
    c.fillStyle = P.card; c.fillRect(0, 0, W, H);
    c.strokeStyle = P.charcoal; c.lineWidth = .06; c.lineJoin = 'round';
    c.strokeRect(.15, .15, W - .3, H - .3);
    // package, die, HBM
    c.strokeRect(cx(DX - 3.5), cy(DY + 3), 7, 6);
    c.strokeRect(cx(DX - 1.4), cy(DY + 1.7), 2.8, 3.4);
    [[-2.2, -1.4], [-2.2, 1.4], [2.2, -1.4], [2.2, 1.4]].forEach(([ox, oy]) => c.strokeRect(cx(DX + ox - .7), cy(DY + oy + 1.1), 1.4, 2.2));
    c.save(); c.setLineDash([.3, .2]); c.lineWidth = .04;
    c.beginPath(); c.moveTo(cx(DX - 4.5), cy(DY)); c.lineTo(cx(DX + 4.5), cy(DY)); c.moveTo(cx(DX), cy(DY - 4)); c.lineTo(cx(DX), cy(DY + 4)); c.stroke();
    c.restore();
    // gold fingers outline and pin ticks
    c.strokeRect(cx(0), cy(1.2), 12, 1.05);
    for (let fx = .3; fx < 12; fx += .45) { if (Math.abs(fx - 4) < .3) continue; c.beginPath(); c.moveTo(cx(fx), cy(1.15)); c.lineTo(cx(fx), cy(.25)); c.stroke(); }
    // chokes
    for (let i = 0; i < 5; i++) c.strokeRect(cx(-13.9 + i * 1.1), cy(11), .8, .8);
    // shroud and fans, dashed
    c.save(); c.setLineDash([.45, .25]);
    c.beginPath(); c.moveTo(cx(3), cy(1.6)); c.lineTo(cx(15), cy(1.6)); c.lineTo(cx(15), cy(12)); c.lineTo(cx(0), cy(12)); c.closePath(); c.stroke();
    [6.2, 11.8].forEach(fx => { c.beginPath(); c.arc(cx(fx), cy(6.8), 2.6, 0, Math.PI * 2); c.stroke(); });
    c.restore();
    [6.2, 11.8].forEach(fx => { c.beginPath(); c.moveTo(cx(fx) - .5, cy(6.8)); c.lineTo(cx(fx) + .5, cy(6.8)); c.moveTo(cx(fx), cy(6.8) - .5); c.lineTo(cx(fx), cy(6.8) + .5); c.stroke(); });
    // dimension: width along the top
    c.lineWidth = .05;
    c.beginPath(); c.moveTo(.6, .9); c.lineTo(W - .6, .9);
    c.moveTo(.6, .55); c.lineTo(.6, 1.25); c.moveTo(W - .6, .55); c.lineTo(W - .6, 1.25);
    c.moveTo(.4, 1.1); c.lineTo(.8, .7); c.moveTo(W - .8, 1.1); c.lineTo(W - .4, .7); c.stroke();
    c.fillStyle = P.card; c.fillRect(W / 2 - 1.3, .45, 2.6, .9);
    type(c, '300', W / 2, .92, .8, P.charcoal, { mono: true });
    // dimension: height down the right
    c.beginPath(); c.moveTo(W - 1, .6); c.lineTo(W - 1, H - .6);
    c.moveTo(W - 1.35, .6); c.lineTo(W - .65, .6); c.moveTo(W - 1.35, H - .6); c.lineTo(W - .65, H - .6); c.stroke();
    c.save(); c.translate(W - 1, H / 2); c.rotate(-Math.PI / 2); c.fillStyle = P.card; c.fillRect(-1.3, -.45, 2.6, .9); type(c, '120', 0, .02, .8, P.charcoal, { mono: true }); c.restore();
    // ruler ticks along the bottom
    c.lineWidth = .04;
    for (let i = 1; i < W; i++) { c.beginPath(); c.moveTo(i, H - .15); c.lineTo(i, H - (i % 5 ? .4 : .7)); c.stroke(); }
  }, 48);
  const board = card(W, H, T, P.card, { face: bp, edge: P.dim });
  body.add(board);

  // ---------- printed PCB face: warm grey with charcoal traces ----------
  const pcb = printed('gpu-pcb', W, H, (c) => {
    c.fillStyle = P.dim; c.fillRect(0, 0, W, H);
    const r = rng(21);
    // power planes
    c.globalAlpha = .45; c.fillStyle = P.landEdge;
    for (let i = 0; i < 6; i++) c.fillRect(.6 + r() * 26, .6 + r() * 8, 1.5 + r() * 3, .8 + r() * 1.5);
    // traces fanning out of the package
    c.globalAlpha = .38; c.strokeStyle = P.charcoal; c.lineWidth = .07; c.lineJoin = 'round';
    const X0 = cx(DX - 3.5), X1 = cx(DX + 3.5), Y0 = cy(DY + 3), Y1 = cy(DY - 3);
    for (let i = 0; i < 90; i++) {
      const side = i % 4; let x0, y0, dx, dy;
      if (side === 0) { x0 = X0 + .3 + r() * 6.4; y0 = Y0; dx = 0; dy = -1; }
      else if (side === 1) { x0 = X0 + .3 + r() * 6.4; y0 = Y1; dx = 0; dy = 1; }
      else if (side === 2) { x0 = X0; y0 = Y0 + .3 + r() * 5.4; dx = -1; dy = 0; }
      else { x0 = X1; y0 = Y0 + .3 + r() * 5.4; dx = 1; dy = 0; }
      const s = r() < .5 ? -1 : 1, L1 = .4 + r() * 1.4, L2 = .6 + r() * 2.2, L3 = 1.5 + r() * 12;
      const cl = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
      const x1 = x0 + dx * L1, y1 = y0 + dy * L1;
      const x2 = x1 + (dx - dy * s) * L2 * .7, y2 = y1 + (dy + dx * s) * L2 * .7;
      const x3 = cl(x2 + dx * L3, .5, W - .5), y3 = cl(y2 + dy * L3, .5, H - 1.4);
      c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x3, y3); c.stroke();
      c.beginPath(); c.arc(x3, y3, .1, 0, Math.PI * 2); c.stroke();
    }
    // the bus down to the gold fingers
    c.globalAlpha = .5;
    for (let i = 0; i < 24; i++) {
      const xs = X0 + .7 + i * .24, fx = cx(.3) + i * .48;
      c.beginPath(); c.moveTo(xs, Y1); c.lineTo(xs, Y1 + .6 + i * .02); c.lineTo(fx, H - 1.5); c.lineTo(fx, H - 1.2); c.stroke();
    }
    // vias
    c.fillStyle = P.charcoal; c.globalAlpha = .55;
    for (let i = 0; i < 160; i++) { c.beginPath(); c.arc(.5 + r() * (W - 1), .5 + r() * (H - 2), .07, 0, Math.PI * 2); c.fill(); }
    // small parts
    c.globalAlpha = 1;
    for (let i = 0; i < 110; i++) {
      const px = .5 + r() * (W - 1.2), py = .5 + r() * (H - 2.2);
      if (px > X0 - .3 && px < X1 + .3 && py > Y0 - .3 && py < Y1 + .3) continue;
      const vert = r() < .5, pw = vert ? .16 : .34, ph = vert ? .34 : .16;
      c.fillStyle = P.muted; c.fillRect(px, py, pw, ph);
      c.fillStyle = P.grey; if (vert) { c.fillRect(px, py, pw, .07); c.fillRect(px, py + ph - .07, pw, .07); } else { c.fillRect(px, py, .07, ph); c.fillRect(px + pw - .07, py, .07, ph); }
    }
    // silkscreen
    c.strokeStyle = P.card; c.lineWidth = .05; c.globalAlpha = .85;
    c.strokeRect(X0 - .3, Y0 - .3, 7.6, 6.6);
    c.beginPath(); c.moveTo(X0 - .6, Y0 + .4); c.lineTo(X0 - .6, Y0 - .6); c.lineTo(X0 + .4, Y0 - .6); c.stroke();
    for (let i = 0; i < 5; i++) c.strokeRect(cx(-14 + i * 1.1), cy(11.1), 1, 1);
    // mounting holes
    [[.9, .9], [W - .9, .9], [.9, H - 2], [cx(DX - 4.4), cy(DY + 3.9)], [cx(DX + 4.4), cy(DY - 3.9)]].forEach(([hx, hy]) => {
      c.globalAlpha = 1; c.fillStyle = P.card; c.beginPath(); c.arc(hx, hy, .38, 0, Math.PI * 2); c.fill();
      c.fillStyle = P.muted; c.beginPath(); c.arc(hx, hy, .2, 0, Math.PI * 2); c.fill();
    });
    // gold fingers, printed in warm grey
    c.globalAlpha = 1; c.fillStyle = P.grey;
    for (let fx = .15; fx < 11.8; fx += .45) { if (Math.abs(fx + .15 - 4) < .3) continue; c.fillRect(cx(fx), cy(1.1), .3, .95); }
    c.fillStyle = P.muted; c.fillRect(cx(0), H - .18, 12, .08);
  }, 48);
  const tileMat = new THREE.MeshLambertMaterial({ map: pcb });
  const tiles = [], COLS = 12, ROWS = 5, tw = W / COLS, th = H / ROWS;
  let dmax = 0;
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
    const x0 = -W / 2 + (i + .5) * tw, y0 = (j + .5) * th;
    const geo = new THREE.PlaneGeometry(tw, th), pos = geo.attributes.position, uv = geo.attributes.uv;
    for (let k = 0; k < pos.count; k++) uv.setXY(k, (x0 + pos.getX(k) + W / 2) / W, (y0 + pos.getY(k)) / H);
    const t = new THREE.Mesh(geo, tileMat);
    t.position.set(x0, y0, fz + .02);
    t.userData.d = Math.hypot(x0 - DX, (y0 - DY) * 1.3);
    dmax = Math.max(dmax, t.userData.d);
    body.add(t); tiles.push(t);
  }
  tiles.forEach(t => { t.userData.d /= dmax; });

  // a block sticking out of the face (+z), its base on the face
  const zbox = (w, h, d, col, edge) => {
    const geo = new THREE.BoxGeometry(w, h, d); geo.translate(0, 0, d / 2);
    const s = mat(edge || col), f = mat(col);
    return new THREE.Mesh(geo, [s, s, s, s, f, f]);
  };
  // ---------- die package ----------
  const pkg = new THREE.Group(); pkg.position.set(DX, DY, fz + .02);
  pkg.add(zbox(7, 6, .25, P.grey, P.muted));
  const die = zbox(2.8, 3.4, .3, P.charcoal, P.muted); die.position.z = .25; pkg.add(die);
  body.add(pkg);
  const hbms = [[-2.2, -1.4], [-2.2, 1.4], [2.2, -1.4], [2.2, 1.4]].map(([ox, oy]) => {
    const hb = zbox(1.4, 2.2, .45, P.muted, P.charcoal); hb.position.set(DX + ox, DY + oy, fz + .27); body.add(hb); return hb;
  });
  // ---------- chokes along the top ----------
  const chokes = [];
  for (let i = 0; i < 5; i++) { const ck = zbox(.8, .8, .6, P.muted, P.charcoal); ck.position.set(-13.5 + i * 1.1, 10.6, fz); body.add(ck); chokes.push(ck); }
  // ---------- I/O bracket at the left end ----------
  const bracket = box(.3, 12.6, 2.2, P.steel, P.grey); bracket.position.set(-W / 2 - .15, 0, .5);
  [2.2, 4.6, 7, 9.4].forEach(py => { const port = new THREE.Mesh(new THREE.BoxGeometry(.12, 1.6, 1.1), flat(P.charcoal)); port.position.set(-.18, py, 0); bracket.add(port); });
  const tab = new THREE.Mesh(new THREE.BoxGeometry(1.6, .3, 2.2), mat(P.steel)); tab.position.set(-.8, 12.45, 0); bracket.add(tab);
  body.add(bracket);

  // ---------- kraft cooler shroud with two fan holes, hinged at its bottom edge ----------
  const shroud = new THREE.Group(); shroud.position.set(0, 1.6, fz);
  const shape = new THREE.Shape(); shape.moveTo(3, 0); shape.lineTo(15, 0); shape.lineTo(15, 10.4); shape.lineTo(0, 10.4); shape.closePath();
  const fans = [];
  [6.2, 11.8].forEach(fx => { const hole = new THREE.Path(); hole.absarc(fx, 5.2, 2.6, 0, Math.PI * 2, true); shape.holes.push(hole); });
  const sg = new THREE.ExtrudeGeometry(shape, { depth: .9, bevelEnabled: false, curveSegments: 28 });
  shroud.add(new THREE.Mesh(sg, [mat(P.kraft), corrugated()]));
  [6.2, 11.8].forEach((fx, n) => {
    const fan = new THREE.Group(); fan.position.set(fx, 5.2, .4);
    const hubG = new THREE.CylinderGeometry(.75, .75, .5, 16); hubG.rotateX(Math.PI / 2);
    fan.add(new THREE.Mesh(hubG, mat(P.kraftDeep)));
    for (let i = 0; i < 7; i++) {
      const bg = new THREE.BoxGeometry(.95, 1.75, .06); bg.translate(0, 1.5, 0);
      const bl = new THREE.Mesh(bg, mat(P.kraftDeep)); bl.rotation.set(0, .45, i / 7 * Math.PI * 2, 'ZYX'); fan.add(bl);
    }
    shroud.add(fan); fans.push(fan);
  });
  body.add(shroud);

  g.userData = { body, tiles, pkg, hbms, chokes, bracket, shroud, fans, fz };
  return g;
}

function update(obj, p, ch, x) {
  const u = obj.userData, m = ch.made ?? 0, inn = ch.in ?? 1, t = (x && x.t) || 0;
  const cl = v => Math.max(0, Math.min(1, v));
  // in: slid out of the tray along +z, settling with a small overshoot
  u.body.visible = inn > .001;
  u.body.position.z = -40 * (1 - popEase(inn));
  // made: the die package stands out of the drawing first
  const kp = ease(cl(m / .15));
  u.pkg.visible = kp > .001; u.pkg.scale.set(1, 1, Math.max(.001, kp));
  u.hbms.forEach((h, i) => { const k = ease(cl((m - .08 - i * .03) / .12)); h.visible = k > .001; h.scale.set(1, 1, Math.max(.001, k)); });
  // the printed face fills in from the die outward
  u.tiles.forEach(tl => { const s = ease(cl((m - .12 - tl.userData.d * .55) / .12)); tl.visible = s > .001; tl.scale.set(Math.max(.001, s), Math.max(.001, s), 1); });
  u.chokes.forEach((c, i) => { const k = ease(cl((m - .35 - i * .03) / .15)); c.visible = k > .001; c.scale.set(1, 1, Math.max(.001, k)); });
  rise(u.bracket, cl((m - .35) / .25));
  // the shroud appears lying flat in front, then folds up onto the board
  const ks = cl((m - .55) / .45), ap = ease(cl(ks / .3)), fd = ease(cl((ks - .25) / .75));
  u.shroud.visible = ap > .001;
  u.shroud.scale.setScalar(Math.max(.001, ap));
  u.shroud.rotation.x = Math.PI / 2 * (1 - fd);
  u.shroud.position.z = u.fz + (1 - ap) * 8;
  // the fans turn slowly while it runs
  u.fans.forEach((f, i) => { f.rotation.z = -t * 1.3 + i * .7; });
}
