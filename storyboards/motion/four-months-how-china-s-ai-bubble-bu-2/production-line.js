// A chip production line as a cardboard diorama: a kraft conveyor belt on paper legs, cut through at p.gaps,
// with three cardboard station arches (deposition, etch, packaging) and cut-card warning lamps at the breaks.
// in: the belt slides on from its left end, then the stations stand up in turn. stall: everything stops dead,
// the tread jerks back and settles, the gap lamps blink crimson.
const PL = { LEG: 4, BH: 8, BD: 24, END: 166, R: 4.5, SP: 4, V: 6, NS: 8 };

function plPanel(kind, w, h) {
  return printed(`pl-panel-${kind}`, w, h, (c) => {
    c.fillStyle = P.kraft; c.fillRect(0, 0, w, h);
    c.strokeStyle = P.kraftDeep; c.lineWidth = .8; c.strokeRect(1.5, 1.5, w - 3, h - 3);
    // vents
    c.fillStyle = P.charcoal;
    for (let i = 0; i < 6; i++) c.fillRect(4, 4.5 + i * 2.6, 15, 1.3);
    // hatch
    c.fillStyle = P.flute; c.fillRect(w - 17, h - 17, 13, 13);
    c.strokeStyle = P.kraftDeep; c.lineWidth = .7; c.strokeRect(w - 17, h - 17, 13, 13);
    c.fillStyle = P.charcoal; c.fillRect(w - 7.5, h - 12.5, 1.4, 4);
    c.fillStyle = P.muted;
    [[w - 16, h - 16], [w - 5, h - 16], [w - 16, h - 5], [w - 5, h - 5]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y, .5, 0, Math.PI * 2); c.fill(); });
    if (kind === 'dep') {
      // a round gauge with its needle
      c.fillStyle = P.card; c.beginPath(); c.arc(w - 11, 9, 4.6, 0, Math.PI * 2); c.fill();
      c.strokeStyle = P.charcoal; c.lineWidth = .7; c.stroke();
      c.beginPath(); c.moveTo(w - 11, 9); c.lineTo(w - 8.2, 6.4); c.stroke();
    } else if (kind === 'etch') {
      // a panel of process lights (square dots)
      c.fillStyle = P.charcoal; c.fillRect(w - 18, 4, 14, 9);
      c.fillStyle = P.grey;
      for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) c.fillRect(w - 16.5 + i * 3.3, 5.8 + j * 3.4, 2, 2);
    } else {
      // an output chute slot
      c.fillStyle = P.charcoal; c.fillRect(w - 19, 5, 15, 4);
      c.fillStyle = P.flute; c.fillRect(w - 19, 9, 15, 1.2);
    }
    // a lower panel seam
    c.strokeStyle = P.kraftDeep; c.lineWidth = .6;
    c.beginPath(); c.moveTo(4, h - 7); c.lineTo(w - 20, h - 7); c.stroke();
  });
}

function plStation(kind, seed) {
  const g = new THREE.Group();
  // two pillars either side of the belt and a beam over it: an arch 44 × 40 × 50
  [-21, 21].forEach(z => g.add(at(kraft(44, 30, 8), 0, 0, z)));
  g.add(at(kraft(44, 10, 50), 0, 30, 0));
  // printed front panels
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(40, 26).translate(0, 13, 0),
    new THREE.MeshLambertMaterial({ map: plPanel(kind, 40, 26) }));
  g.add(at(panel, 0, 2, 25.08));
  const strip = new THREE.Mesh(new THREE.PlaneGeometry(40, 6).translate(0, 3, 0),
    new THREE.MeshLambertMaterial({ map: printed('pl-beam', 40, 6, (c, w, h) => {
      c.fillStyle = P.kraft; c.fillRect(0, 0, w, h);
      c.fillStyle = P.charcoal; c.fillRect(3, 2.2, w - 6, 1.6);
      c.fillStyle = P.kraftDeep; [2, w - 2].forEach(x => { c.beginPath(); c.arc(x, h / 2, .6, 0, Math.PI * 2); c.fill(); });
    }) }));
  g.add(at(strip, 0, 32, 25.08));
  // the working head hanging over the belt
  g.add(at(box(26, 4, 18, P.muted, P.charcoal), 0, 26, 0));
  for (let i = -1; i <= 1; i++) g.add(at(box(2, 2, 2, P.charcoal), i * 7, 24, 0));
  const r = rng(seed);
  if (kind === 'dep') {
    // a cut-paper stack of wafers on a tray
    g.add(at(box(22, 1, 22, P.card, P.dim), -6, 40, 0));
    const waferTop = new THREE.MeshLambertMaterial({ map: printed('pl-wafer', 16, 16, (c, w, h) => {
      c.fillStyle = P.card; c.fillRect(0, 0, w, h);
      c.fillStyle = P.steel; c.beginPath(); c.arc(8, 8, 7.6, 0, Math.PI * 2); c.fill();
      c.save(); c.beginPath(); c.arc(8, 8, 6.6, 0, Math.PI * 2); c.clip();
      c.strokeStyle = P.grey; c.lineWidth = .35;
      for (let i = 1; i < 16; i += 1.6) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 16); c.stroke(); c.beginPath(); c.moveTo(0, i); c.lineTo(16, i); c.stroke(); }
      c.restore();
      c.fillStyle = P.card; c.beginPath(); c.arc(8, 15.6, .9, 0, Math.PI * 2); c.fill();
    }) });
    for (let i = 0; i < 7; i++) {
      const col = i % 2 ? P.card : P.steel;
      const geo = new THREE.CylinderGeometry(8, 8, .9, 28).translate(0, .45, 0);
      const m = new THREE.Mesh(geo, i === 6 ? [mat(P.steel), waferTop, mat(P.steel)] : mat(col));
      g.add(at(m, -6 + (r() - .5) * 1.2, 41 + i * 1, (r() - .5) * 1.2));
    }
  } else if (kind === 'etch') {
    // exhaust stacks and a chamber
    g.add(at(box(18, 6, 14, P.dim, P.landEdge), 6, 40, 4));
    [[-12, -10], [-3, -14]].forEach(([x, z]) => {
      g.add(at(cyl(3.2, 12, P.grey, 16), x, 40, z));
      g.add(at(cyl(4, 1.2, P.charcoal, 16), x, 52, z));
    });
  } else {
    // boxed chips ready to ship
    [[8, 0, 2], [8, 7, 2], [-6, 0, -6]].forEach(([x, y, z], i) => {
      const b = kraft(11, 7, 11); b.rotation.y = (r() - .5) * .3; g.add(at(b, x, 40 + y, z));
      if (i !== 0) g.add(at(box(11.2, .3, 2.2, P.dim, P.landEdge), x, 47 + y, z));
    });
  }
  return g;
}

function build(p, x) {
  const g = new THREE.Group(), { LEG, BH, BD, END, R, SP } = PL, TOP = LEG + BH;
  const gaps = (Array.isArray(p.gaps) ? p.gaps : [-40, 90]).map(Number).filter(Number.isFinite).sort((a, b) => a - b);

  // the tread: warm-grey paper with fine cross ribs, its texture coordinates in units along the line
  const tt = printed('pl-tread', 8, 8, (c, w, h) => {
    c.fillStyle = P.grey; c.fillRect(0, 0, w, h);
    const r = rng(23);
    for (let i = 0; i < 60; i++) { c.fillStyle = r() < .5 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.06)'; c.fillRect(r() * w, r() * h, .1 + r() * .2, .1); }
    c.fillStyle = P.muted; c.fillRect(w * .4, 0, w * .18, h);
    c.fillStyle = P.dim; c.fillRect(w * .58, 0, w * .06, h);
  }, 16).clone();
  tt.wrapS = tt.wrapT = THREE.RepeatWrapping; tt.needsUpdate = true;
  const treadMat = new THREE.MeshLambertMaterial({ map: tt });

  // belt segments between the cuts
  const segs = [], legs = [];
  let a = -END;
  gaps.forEach(c => { const c0 = c - 22, c1 = c + 22; if (Math.min(c0, END) - a > 1) segs.push([a, Math.min(c0, END)]); a = Math.max(a, c1); });
  if (END - a > 1) segs.push([a, END]);
  const segParts = segs.map(([x0, x1]) => {
    const len = x1 - x0, sg = new THREE.Group(); sg.position.x = x0;
    sg.add(at(kraft(len, BH, BD), len / 2, LEG, 0));
    const geo = new THREE.PlaneGeometry(len, BD); geo.rotateX(-Math.PI / 2); geo.translate(len / 2, TOP + .06, 0);
    const pos = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, (x0 + pos.getX(i)) / SP, pos.getZ(i) / BD + .5);
    sg.add(new THREE.Mesh(geo, treadMat));
    // side trim along the front and back
    [BD / 2 + .3, -BD / 2 - .3].forEach(z => sg.add(at(box(len, 1.2, .6, P.kraftDeep, P.kraftDeep), len / 2, TOP - 2.6, z)));
    g.add(sg);
    // legs
    const n = Math.max(2, Math.round(len / 36) + 1);
    for (let i = 0; i < n; i++) {
      const lx = x0 + 4 + (len - 8) * (i / (n - 1)), lg = new THREE.Group();
      [-9, 9].forEach(z => lg.add(at(box(2.6, LEG, 2.6, P.card, P.dim), 0, 0, z)));
      lg.add(at(box(1.6, 1, 18, P.dim, P.landEdge), 0, 1, 0));
      g.add(at(lg, lx, 0, 0)); legs.push({ o: lg, x: lx });
    }
    return { o: sg, x0, len };
  });

  // charcoal printed rollers at the belt's ends
  const rollTex = printed('pl-roller', 32, 4, (c, w, h) => {
    c.fillStyle = P.charcoal; c.fillRect(0, 0, w, h);
    c.fillStyle = P.muted; for (let i = 0; i < PL.NS; i++) c.fillRect(i * w / PL.NS, 0, w / PL.NS * .35, h);
  }, 8);
  const hubTex = printed('pl-hub', 16, 16, (c, w, h) => {
    c.fillStyle = P.charcoal; c.fillRect(0, 0, w, h);
    c.strokeStyle = P.grey; c.lineWidth = .75; c.beginPath(); c.arc(8, 8, 6, 0, Math.PI * 2); c.stroke();
    c.fillStyle = P.muted; for (let i = 0; i < PL.NS; i++) { const an = i / PL.NS * Math.PI * 2; c.beginPath(); c.arc(8 + Math.cos(an) * 4.25, 8 + Math.sin(an) * 4.25, .75, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = P.steel; c.beginPath(); c.arc(8, 8, 1.5, 0, Math.PI * 2); c.fill();
  }, 8);
  const rollSide = new THREE.MeshLambertMaterial({ map: rollTex }), rollCap = new THREE.MeshLambertMaterial({ map: hubTex });
  const rollers = [-END, END].map(rx => {
    const geo = new THREE.CylinderGeometry(R, R, BD + 3, 24); geo.rotateX(Math.PI / 2);
    const m = new THREE.Mesh(geo, [rollSide, rollCap, rollCap]);
    const holder = new THREE.Group(); holder.add(m);
    g.add(at(holder, rx, TOP + .3 - R, 0));
    return { o: holder, spin: m, x: rx };
  });

  // stations
  const stations = [[-110, 'dep'], [30, 'etch'], [140, 'pack']].map(([sx, kind], i) => {
    const st = plStation(kind, 40 + i * 7); hand(st, 61 + i, .4); g.add(at(st, sx, 0, 0)); return st;
  });

  // cut-card warning lamps on pins at the back of each break
  const lamps = gaps.map((gx, i) => {
    const lg = new THREE.Group();
    lg.add(cyl(2.2, .6, P.dim, 16));
    const needle = new THREE.Mesh(new THREE.CylinderGeometry(.35, .35, 18, 6), flat(P.steel)); needle.position.y = 9.3; lg.add(needle);
    const disc = (r, t, m) => { const d = new THREE.Mesh(new THREE.CylinderGeometry(r, r, t, 24), m); d.rotation.x = Math.PI / 2; return d; };
    const housing = disc(4.6, .7, mat(P.charcoal)); housing.position.set(0, 21, 0); lg.add(housing);
    const off = disc(3.4, .5, mat(P.dim)); off.position.set(0, 21, .55); lg.add(off);
    const on = disc(3.5, .5, mat(P.fail)); on.position.set(0, 21, .75); on.visible = false; lg.add(on);
    hand(lg, 80 + i, .5);
    g.add(at(lg, gx, 0, -20));
    return { o: lg, on, x: gx };
  });

  g.userData = { segs: segParts, legs, rollers, stations, lamps, treadTex: tt };
  return g;
}

function update(obj, p, ch, x) {
  const u = obj.userData, { END, R, SP, V, NS } = PL, t = (x && x.t) || 0;
  const cl = v => Math.max(0, Math.min(1, v));
  const inK = cl(ch.in ?? 1), s = cl(ch.stall ?? 0);

  // the belt slides on from its left end over the first half
  const e = ease(inK / .5), F = -END + 2 * END * e, done = e >= 1;
  u.segs.forEach(sg => { const k = done ? 1 : cl((F - sg.x0) / sg.len); sg.o.visible = k > .001; sg.o.scale.x = Math.max(.001, k); });
  u.legs.forEach(l => rise(l.o, done ? 1 : (F - l.x) / 6));
  pop(u.rollers[0].o, inK <= 0 ? 0 : (done ? 1 : (F + END) / 12));
  pop(u.rollers[1].o, done ? 1 : (F - (END - 12)) / 12);
  u.lamps.forEach(l => pop(l.o, inK <= 0 ? 0 : (done ? 1 : (F - l.x) / 14)));

  // the stations stand up in turn with a small overshoot
  u.stations.forEach((st, i) => {
    const k = (inK - .5 - i * .13) / .24;
    st.visible = k > 0; st.scale.y = k <= 0 ? .001 : Math.max(.001, popEase(k));
  });

  // running: tread creeps along +x, rollers turn; stall stops it dead with one jerk back
  const stop = cl(s / .1);
  const jerk = s <= 0 ? 0 : s < .2 ? -3.5 * (s / .2) : -3.5 + 1 * ease((s - .2) / .8);
  const tp = ((t * V) % SP + SP) % SP;
  const per = Math.PI * 2 / NS, rp = ((t * V / R) % per + per) % per;
  u.treadTex.offset.x = -((1 - stop) * tp + jerk) / SP;
  const ang = (1 - stop) * rp + jerk / R;
  u.rollers.forEach(r => { r.spin.rotation.z = -ang; });

  // the gap lamps blink crimson about once a second once stalled
  const on = s > .5 && ((t % 1) + 1) % 1 < .5;
  u.lamps.forEach(l => { l.on.visible = on; });
}
