// product-box: an AI model as a stacked core of printed wafers inside a kraft carton with a hinged lid.
// in drops it onto the board with one small squash; lock wraps two accent tape bands over the lid one after the other
// and swings a cut-card padlock down onto the front flap; open swings the lid back 110° and raises the core 40 above the rim
// (an opened box is never sealed: opening strips the tape and the padlock first).
function build(p, x) {
  const acc = p.accent === 'fail' ? P.fail : P.calm, accD = p.accent === 'fail' ? P.failDeep : P.calmDeep;
  const g = new THREE.Group(), rig = new THREE.Group(); g.add(rig);
  const f = mat(P.kraft), e = corrugated(), T = 1.5, W = 100, H = 70, D = 80;
  const blk = (w, h, d, m) => { const geo = new THREE.BoxGeometry(w, h, d); geo.translate(0, h / 2, 0); return new THREE.Mesh(geo, m); };

  // the carton: four walls and a floor, kraft faces, corrugated cut edges (the rim shows its fluting)
  rig.add(at(blk(W, H, T, [e, e, e, e, f, f]), 0, 0, D / 2 - T / 2));
  rig.add(at(blk(W, H, T, [e, e, e, e, f, f]), 0, 0, -D / 2 + T / 2));
  rig.add(at(blk(T, H, D - 2 * T, [f, f, e, e, e, e]), W / 2 - T / 2, 0, 0));
  rig.add(at(blk(T, H, D - 2 * T, [f, f, e, e, e, e]), -W / 2 + T / 2, 0, 0));
  rig.add(at(blk(W - 2 * T, T, D - 2 * T, [e, e, f, f, e, e]), 0, 0, 0));

  // a white shipping label on the front: barcode and a stencil line
  const labelFace = printed('pbLabel', 30, 16, (c, w, h) => {
    c.strokeStyle = P.ink; c.lineWidth = .3; c.strokeRect(1, 1, w - 2, h - 2);
    type(c, 'MODEL CORE', 2, 3.6, 2.6, P.ink, { align: 'left', mono: true });
    type(c, 'NO. 0417', w - 2, 3.6, 2, P.muted, { align: 'right', mono: true });
    const r = rng(41); let xx = 2.2; c.fillStyle = P.ink;
    while (xx < 21) { const bw = .3 + r() * .9; if (r() > .35) c.fillRect(xx, 6.2, bw, 7.4); xx += bw + .35; }
    c.lineWidth = .3; c.strokeRect(22.5, 6.2, 5.5, 7.4); type(c, '1/1', 25.25, 9.9, 2.4, P.ink, { mono: true });
  }, 24);
  rig.add(at(card(30, 16, .3, P.card, { face: labelFace }), -28, 20, D / 2 + .15));

  // "this way up" arrows printed on the kraft
  const arrows = () => sheet(20, 20, 'pbArrows', (c, w, h) => {
    c.clearRect(0, 0, w, h); c.fillStyle = P.kraftDeep;
    [6, 14].forEach(ax => { c.fillRect(ax - 1, 7, 2, 9); c.beginPath(); c.moveTo(ax - 3.2, 8); c.lineTo(ax, 2.5); c.lineTo(ax + 3.2, 8); c.closePath(); c.fill(); });
    c.fillRect(2, 17.5, 16, 1.4);
  });
  rig.add(at(arrows(), 30, 14, D / 2 + .1));
  rig.add(at(arrows(), W / 2 + .1, 24, 0, Math.PI / 2));
  rig.add(at(arrows(), -W / 2 - .1, 24, 0, -Math.PI / 2));

  // the model core: a kraft plinth and five printed wafers on charcoal standoffs, accent on their edges
  const core = new THREE.Group(); rig.add(core);
  core.add(kraft(44, 28, 30));
  const am = mat(acc), cm = mat(P.card), wafers = [];
  const postGeo = new THREE.CylinderGeometry(.9, .9, 1, 8); postGeo.translate(0, -.5, 0);
  for (let i = 0; i < 5; i++) {
    const face = printed(`pbWafer${i}`, 70, 50, (c, w, h) => {
      const r = rng(101 + i * 17);
      c.strokeStyle = 'rgba(24,24,27,.22)'; c.lineWidth = .12;
      for (let gx = 5; gx < w; gx += 5) { c.beginPath(); c.moveTo(gx, 2); c.lineTo(gx, h - 2); c.stroke(); }
      for (let gy = 5; gy < h; gy += 5) { c.beginPath(); c.moveTo(2, gy); c.lineTo(w - 2, gy); c.stroke(); }
      c.strokeStyle = P.ink; c.lineWidth = .35; c.strokeRect(2, 2, w - 4, h - 4);
      const cols = 5, layers = [];
      for (let k = 0; k < cols; k++) {
        const n = 3 + Math.floor(r() * 4), xx = 10 + k * (w - 20) / (cols - 1), col = [];
        for (let j = 0; j < n; j++) col.push([xx, 9 + (j + .5) * (h - 18) / n]);
        layers.push(col);
      }
      c.strokeStyle = 'rgba(24,24,27,.6)'; c.lineWidth = .22;
      for (let k = 0; k < cols - 1; k++) layers[k].forEach(a => layers[k + 1].forEach(b => { c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }));
      layers.forEach(col => col.forEach(([nx, ny]) => {
        c.fillStyle = P.ink; c.beginPath(); c.arc(nx, ny, 1.4, 0, Math.PI * 2); c.fill();
        c.fillStyle = P.card; c.beginPath(); c.arc(nx, ny, .55, 0, Math.PI * 2); c.fill();
      }));
      type(c, `L${i + 1}`, 4, h - 4.2, 2.6, P.muted, { align: 'left', mono: true });
    }, 12);
    const top = new THREE.MeshLambertMaterial({ map: face });
    const wg = new THREE.Group(), sl = blk(70, 2.4, 50, [am, am, top, cm, am, am]); wg.add(sl);
    const posts = [];
    if (i > 0) [[-27, -18], [27, -18], [-27, 18], [27, 18]].forEach(([px, pz]) => { const m = new THREE.Mesh(postGeo, flat(P.charcoal)); m.position.set(px, 0, pz); wg.add(m); posts.push(m); });
    const ox = (i - 2) * 2.4, oz = (2 - i) * 1.6;
    wg.position.set(ox, 28 + i * 9, oz); core.add(wg);
    wafers.push({ g: wg, posts });
  }

  // the hinged lid along the back edge, with its tuck flap over the front wall
  const Ld = D + T, lid = new THREE.Group(); lid.position.set(0, H, -D / 2); rig.add(lid);
  lid.add(at(blk(W + 1, T, Ld, [e, e, f, f, e, e]), 0, 0, Ld / 2));
  lid.add(at(blk(W + 1, 10, T, [e, e, e, e, f, f]), 0, -10, D + T / 2));

  // two tape bands, each wrapping up the back, over the lid, down the flap and onto the front wall
  const tm = mat(acc), bands = [];
  [-26, 26].forEach(bx => {
    const segs = [];
    const back = new THREE.Mesh(new THREE.BoxGeometry(9, 24, .3).translate(0, 12, 0), tm); at(back, bx, 47.5, -D / 2 - .15); rig.add(back); segs.push({ m: back, axis: 'y', len: 24 });
    const topT = new THREE.Mesh(new THREE.BoxGeometry(9, .3, Ld).translate(0, .15, Ld / 2), tm); at(topT, bx, T, 0); lid.add(topT); segs.push({ m: topT, axis: 'z', len: Ld });
    const lipT = new THREE.Mesh(new THREE.BoxGeometry(9, 11.5, .3).translate(0, -5.75, 0), tm); at(lipT, bx, H + T, D / 2 + T + .15); rig.add(lipT); segs.push({ m: lipT, axis: 'y', len: 11.5 });
    const wallT = new THREE.Mesh(new THREE.BoxGeometry(9, 14, .3).translate(0, -7, 0), tm); at(wallT, bx, 60, D / 2 + .15); rig.add(wallT); segs.push({ m: wallT, axis: 'y', len: 14 });
    let s = 0; segs.forEach(q => { q.start = s; s += q.len; });
    bands.push({ segs, total: s });
  });

  // the hasp on the flap and the cut-card padlock hanging from it
  const hasp = new THREE.Group(); lid.add(hasp);
  hasp.add(at(blk(8, 9, .5, flat(P.steel)), 0, -10, Ld + .25));
  const staple = new THREE.Mesh(new THREE.TorusGeometry(2, .45, 6, 14), flat(P.steel)); staple.rotation.y = Math.PI / 2; staple.position.set(0, -6.5, Ld + .5); hasp.add(staple);
  const lockG = new THREE.Group(); lockG.position.set(0, -6, Ld + 2); lid.add(lockG);
  const sh = mat(accD);
  const arc = new THREE.Mesh(new THREE.TorusGeometry(3.6, .75, 8, 16, Math.PI), sh); arc.position.y = -3.6; lockG.add(arc);
  [-3.6, 3.6].forEach(lx => { const leg = new THREE.Mesh(new THREE.CylinderGeometry(.75, .75, 4, 8), sh); leg.position.set(lx, -5.6, 0); lockG.add(leg); });
  const lockFace = printed(`pbLock${acc}`, 14, 12, (c, w, h) => {
    c.fillStyle = acc; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = .4; c.strokeRect(1.2, 1.2, w - 2.4, h - 2.4);
    c.fillStyle = 'rgba(255,255,255,.45)'; [[2.2, 2.2], [w - 2.2, 2.2], [2.2, h - 2.2], [w - 2.2, h - 2.2]].forEach(([a, b]) => { c.beginPath(); c.arc(a, b, .45, 0, Math.PI * 2); c.fill(); });
    c.fillStyle = P.charcoal; c.beginPath(); c.arc(w / 2, 5, 1.6, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.moveTo(w / 2 - .8, 5.5); c.lineTo(w / 2 + .8, 5.5); c.lineTo(w / 2 + 1.2, 9); c.lineTo(w / 2 - 1.2, 9); c.closePath(); c.fill();
  }, 24);
  const body = card(14, 12, 1.4, acc, { face: lockFace, edge: accD }); body.position.y = -18.6; lockG.add(body);

  g.userData = { rig, lid, core, wafers, bands, hasp, lockG, body, bodyY: -18.6 };
  return g;
}

function update(g, p, ch, x) {
  const u = g.userData, cl = v => Math.max(0, Math.min(1, v));
  const kin = ch.in ?? 1, op = ch.open ?? 0, t = (x && x.t) || 0;
  // an opened box is unsealed: opening strips the seal away in its first moments
  const lk = (ch.lock ?? 0) * (1 - cl(op / .08));
  const io = k => { const e = cl(k); return e < .5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2; };

  // in: dropped from 60 above, one small squash as it lands
  u.rig.visible = kin > .001;
  const e = kin <= 0 ? 0 : popEase(kin), sq = Math.max(0, e - 1);
  u.rig.position.y = Math.max(0, 1 - e) * 60;
  u.rig.scale.set(1 + sq * .4, Math.max(.001, 1 - sq * .8), 1 + sq * .4);

  // lid: loose and a crack ajar until the tape pulls it shut; open swings it back 110°
  const loose = .055 * (1 - ease(lk / .12)) * (1 - cl(op / .08));
  u.lid.rotation.x = -(loose + io(op / .5) * 110 * Math.PI / 180);

  // tape bands, one after the other, drawn on along their length
  u.bands.forEach((b, j) => {
    const d = cl((lk - j * .35) / .35) * b.total;
    b.segs.forEach(s => { const k = cl((d - s.start) / s.len); s.m.visible = k > .001; s.m.scale[s.axis] = Math.max(.001, k); });
  });

  // padlock: swings down onto the flap (0.7–0.9), then the body clicks up onto the shackle (0.9–1)
  const on = lk > .7, sw = cl((lk - .7) / .2), c = cl((lk - .9) / .1);
  u.hasp.visible = on; u.lockG.visible = on;
  u.lockG.rotation.x = -1.7 * (1 - ease(sw));
  u.body.position.y = u.bodyY - 3 * (1 - (c <= 0 ? 0 : popEase(c)));

  // core: slides up out of the box and settles (0.4–1), its layers easing a little apart and breathing
  const k = cl((op - .4) / .6), ke = ease(k);
  u.core.position.y = 38 * (k <= 0 ? 0 : popEase(k));
  const s = 9 + 1.5 * ke; let prevTop = 28;
  u.wafers.forEach((w, i) => {
    const y = 28 + i * s + .35 * ke * Math.sin(t * 1.6 + i * .9);
    w.g.position.y = y;
    const gap = Math.max(.001, y - prevTop);
    w.posts.forEach(m => { m.scale.y = gap; });
    prevTop = y + 2.4;
  });
}
