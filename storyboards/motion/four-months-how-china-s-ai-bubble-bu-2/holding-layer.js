// holding-layer: one layer of investors' holdings as a nested paper box (kraft carton) or, with color 'calm',
// the steel-blue core bundle of share certificates tied with charcoal string.

function hlSm(k) { const e = Math.max(0, Math.min(1, k)); return e < .5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2; }

function hlSeed(p) {
  const s = String(p.text || '') + '|' + (p.width || 200) + '|' + (p.depth || 140) + '|' + (p.height || 90) + '|' + (p.color || 'kraft');
  let h = 17; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0;
  return Math.abs(h) || 7;
}

// the white label card's printed face: condensed charcoal newsprint caps between two rules
function hlLabelTex(text, w, h) {
  return printed(`hl-label:${text}:${w.toFixed(1)}x${h.toFixed(1)}`, w, h, (c, W, H) => {
    const m = H * .12;
    c.strokeStyle = P.ink; c.lineWidth = Math.max(.2, H * .022);
    c.strokeRect(m * .6, m * .6, W - m * 1.2, H - m * 1.2);
    c.fillStyle = P.ink;
    c.fillRect(m * 1.5, H * .2, W - m * 3, H * .035);
    c.fillRect(m * 1.5, H * .8 - H * .035, W - m * 3, H * .035);
    if (text) {
      const fam = '"Roboto Condensed", "Archivo Variable", sans-serif';
      let s = H * .4; c.font = `700 ${s}px ${fam}`;
      const mw = c.measureText(text).width || 1, max = W - m * 3.4;
      if (mw > max) s *= max / mw;
      type(c, text, W / 2, H * .52, s, P.ink);
    }
  }, 20);
}

// the carton's side face: kraft with fibre, two "this way up" arrows and a box maker's round stamp
function hlSideTex(w, h) {
  return printed(`hl-side:${Math.round(w)}x${Math.round(h)}`, w, h, (c, W, H) => {
    c.fillStyle = P.kraft; c.fillRect(0, 0, W, H);
    const r = rng(31);
    for (let i = 0; i < 500; i++) { c.fillStyle = r() < .5 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.06)'; c.fillRect(r() * W, r() * H, .4 + r() * 1.2, .25); }
    const a = Math.min(H * .2, W * .12);
    c.fillStyle = P.charcoal; c.globalAlpha = .72;
    for (let k = 0; k < 2; k++) {
      const x0 = W * .1 + k * a * .75, y0 = H * .1;
      c.fillRect(x0 + a * .26, y0 + a * .38, a * .14, a * .62);
      c.beginPath(); c.moveTo(x0 + a * .06, y0 + a * .42); c.lineTo(x0 + a * .33, y0); c.lineTo(x0 + a * .6, y0 + a * .42); c.closePath(); c.fill();
    }
    c.fillRect(W * .1, H * .1 + a * 1.12, a * 1.35, a * .1);
    c.globalAlpha = 1;
    const R = Math.min(W, H) * .13, cx = W * .78, cy = H * .7;
    c.strokeStyle = P.kraftDeep; c.lineWidth = R * .09;
    c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.stroke();
    c.lineWidth = R * .05;
    c.beginPath(); c.arc(cx, cy, R * .74, 0, Math.PI * 2); c.stroke();
    c.fillStyle = P.kraftDeep;
    for (let i = -1; i <= 1; i++) c.fillRect(cx - R * (.45 - Math.abs(i) * .12), cy + i * R * .28 - R * .05, R * (.9 - Math.abs(i) * .24), R * .1);
  }, 6);
}

// the top certificate: steel-blue paper with a pale double border, corner rosettes and guilloche bands
function hlCertTex(w, d) {
  return printed(`hl-cert:${Math.round(w)}x${Math.round(d)}`, w, d, (c, W, H) => {
    c.fillStyle = P.calm; c.fillRect(0, 0, W, H);
    const m = Math.min(W, H) * .06;
    c.strokeStyle = P.water; c.lineWidth = m * .25; c.strokeRect(m, m, W - 2 * m, H - 2 * m);
    c.lineWidth = m * .1; c.strokeRect(m * 1.6, m * 1.6, W - 3.2 * m, H - 3.2 * m);
    [[m * 1.6, m * 1.6], [W - m * 1.6, m * 1.6], [m * 1.6, H - m * 1.6], [W - m * 1.6, H - m * 1.6]].forEach(([x, y]) => {
      c.beginPath(); c.arc(x, y, m * .9, 0, Math.PI * 2); c.fillStyle = P.calmDeep; c.fill(); c.stroke();
      c.beginPath(); c.arc(x, y, m * .45, 0, Math.PI * 2); c.stroke();
    });
    c.lineWidth = m * .07;
    for (const yb of [m * 2.6, H - m * 2.6]) for (let k = 0; k < 3; k++) {
      c.beginPath();
      for (let x = m * 3; x <= W - m * 3; x += .5) c.lineTo(x, yb + Math.sin(x / (m * .7) + k * 2.1) * m * .35);
      c.stroke();
    }
  }, 14);
}

// a wall (or flap) in its hinge frame: w across x, h up y, t thick behind its outer face (z from -t to 0)
function hlPanel(w, h, t, outerMat) {
  const geo = new THREE.BoxGeometry(w, h, t); geo.translate(0, h / 2, -t / 2);
  const e = corrugated(), f = mat(P.kraft);
  return new THREE.Mesh(geo, [e, e, e, e, outerMat || f, f]);
}

function hlBundle(body, W, D, H, text, seed) {
  const r = rng(seed), N = Math.max(6, Math.min(16, Math.round(H / 2.5))), th = H / N;
  const top = mat(P.calm), deep = mat(P.calmDeep), cert = new THREE.MeshLambertMaterial({ map: hlCertTex(W, D) });
  for (let i = 0; i < N; i++) {
    const hh = th * .97, geo = new THREE.BoxGeometry(W * (.975 + r() * .02), hh, D * (.975 + r() * .02));
    geo.translate(0, hh / 2, 0);
    const m = new THREE.Mesh(geo, [deep, deep, i === N - 1 ? cert : top, top, deep, deep]);
    m.position.set((r() - .5) * W * .012, i * th, (r() - .5) * D * .012);
    m.rotation.y = (r() - .5) * .025;
    body.add(m);
  }
  const r0 = Math.max(.3, Math.min(W, D) * .009), ink = flat(P.charcoal), zs = D * .36, xs = -W * .4, ty = H + r0 * .4;
  const bar = (sx, sy, sz, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), ink); m.position.set(x, y, z); body.add(m); return m; };
  const ox = W * .508 + r0, oz = D * .508 + r0;
  bar(ox * 2 + r0 * 2, r0 * 2, r0 * 2, 0, ty, zs);
  bar(r0 * 2, H, r0 * 2, ox, H / 2, zs); bar(r0 * 2, H, r0 * 2, -ox, H / 2, zs);
  bar(r0 * 2, r0 * 2, oz * 2 + r0 * 2, xs, ty + r0 * .2, 0);
  bar(r0 * 2, H, r0 * 2, xs, H / 2, oz); bar(r0 * 2, H, r0 * 2, xs, H / 2, -oz);
  const knot = new THREE.Mesh(new THREE.SphereGeometry(r0 * 2.2, 10, 8), ink); knot.position.set(xs, ty + r0 * 1.2, zs); body.add(knot);
  const bow = new THREE.Group(), R = Math.min(W, D) * .07;
  bow.position.set(xs, ty + r0 * 1.6, zs);
  [-1, 1].forEach(s => {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(R, r0 * .8, 6, 16), ink);
    loop.rotation.set(-Math.PI / 2 + .35, 0, 0); loop.position.set(s * R * 1.05, R * .25, 0); bow.add(loop);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(r0 * 1.4, r0 * 1.4, R * 1.8), ink);
    tail.position.set(s * R * .5, 0, R * .9); tail.rotation.y = s * .5; bow.add(tail);
  });
  body.add(bow);
  const lw = W * .7, lh = D * .4;
  const label = cardFlat(lw, lh, .5, P.card, { face: hlLabelTex(text, lw, lh) });
  label.position.set(W * .05, H + .05, -D * .08); label.rotation.y = (r() - .5) * .06;
  body.add(label);
  return { bow };
}

function build(p) {
  const W = +p.width || 200, D = +p.depth || 140, H = +p.height || 90, calm = p.color === 'calm';
  const text = String(p.text || '').toUpperCase(), seed = hlSeed(p);
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const outer = !calm && W >= 180;
  const t = 1.2 + Math.max(0, 200 - W) * .016, tf = t * .7;
  g.userData = { body, W, D, H, t, tf, calm, outer };
  if (calm) { Object.assign(g.userData, hlBundle(body, W, D, H, text, seed)); return g; }

  // the floor of the carton
  const e = corrugated(), f = mat(P.kraft);
  const fg = new THREE.BoxGeometry(W, tf, D); fg.translate(0, tf / 2, 0);
  body.add(new THREE.Mesh(fg, [e, e, f, f, e, e]));

  // four walls hinged at their foot, each with its top flap hinged at its top edge
  const sideH = H - t, sideMat = new THREE.MeshLambertMaterial({ map: hlSideTex(D - 2 * t, sideH) });
  const tw = Math.max(5, Math.min(W, D) * .085), tape = mat(P.kraftDeep);
  const defs = [
    { x: 0, z: D / 2, ry: 0, w: W, h: H, major: true },
    { x: W / 2, z: 0, ry: Math.PI / 2, w: D - 2 * t, h: sideH, major: false },
    { x: 0, z: -D / 2, ry: Math.PI, w: W, h: H, major: true },
    { x: -W / 2, z: 0, ry: -Math.PI / 2, w: D - 2 * t, h: sideH, major: false },
  ];
  const sides = defs.map(d => {
    const holder = new THREE.Group(); holder.position.set(d.x, 0, d.z); holder.rotation.y = d.ry; body.add(holder);
    const pivot = new THREE.Group(); holder.add(pivot);
    pivot.add(hlPanel(d.w, d.h, t, d.major ? null : sideMat));
    const flap = new THREE.Group(); flap.position.set(0, d.h, 0); pivot.add(flap);
    const L = d.major ? D / 2 - .4 : Math.min(W / 2 - t - 1.5, D * .42);
    const fw = d.major ? W - .6 : D - 2 * t - 1.2;
    flap.add(hlPanel(fw, L, t));
    if (d.major) {
      const tg = new THREE.BoxGeometry(fw, tw / 2, .25); tg.translate(0, L - tw / 4, .125);
      flap.add(new THREE.Mesh(tg, tape));
    } else {
      const tg = new THREE.BoxGeometry(tw, tw * 1.4, .25); tg.translate(0, d.h - tw * .7, .125);
      pivot.add(new THREE.Mesh(tg, tape));
    }
    flap.rotation.x = -Math.PI / 2;
    return { pivot, flap, major: d.major };
  });

  // the white label card pasted on the front face
  const lw = W * .6, lh = Math.min(H * .38, lw * .36), lt = .6;
  const label = card(lw, lh, lt, P.card, { face: hlLabelTex(text, lw, lh) });
  label.rotation.z = (rng(seed)() - .5) * .03;
  body.add(label);
  Object.assign(g.userData, {
    sides, label,
    l0: { y: H * .55 - lh / 2, z: D / 2 + lt / 2 + .25 },
    l1: { y: t + lt / 2 + .1, z: D / 2 + H * .5 + lh / 2 },
  });
  return g;
}

function update(obj, p, ch, x) {
  const u = obj.userData, b = u.body, k = Math.max(0, Math.min(1, ch.in ?? 1)), tt = (x && x.t) || 0;
  if (k <= .001) { b.visible = false; return; }
  b.visible = true;
  b.scale.set(1, 1, 1); b.position.y = 0;
  if (u.outer) {
    // drops from about 60 above, then one small settle (a squash and recover)
    if (k < .75) { const f = k / .75; b.position.y = 60 * (1 - f * f); }
    else { const s = Math.sin(Math.PI * (k - .75) / .25); b.scale.set(1 + .015 * s, 1 - .04 * s, 1 + .015 * s); }
  } else {
    // stands up out of the floor of the layer that holds it
    b.position.y = -(u.H + u.tf + 4) * (1 - ease(k));
  }

  if (u.calm) { if (u.bow) u.bow.rotation.y = Math.sin(tt * 1.3) * .05; return; }

  const o = Math.max(0, Math.min(1, ch.open ?? 0));
  const fMaj = hlSm(o / .32), fMin = hlSm((o - .08) / .32), lin = Math.max(0, Math.min(1, (o - .4) / .6)), wk = hlSm(lin);
  u.sides.forEach(s => {
    const fk = s.major ? fMaj : fMin;
    s.pivot.rotation.x = Math.PI / 2 * wk;
    s.flap.rotation.x = (-Math.PI / 2 + (Math.PI + .35) * fk) * (1 - wk);
  });

  // the label card lifts off the front face and comes to lie flat on the unfolded front wall
  const L = u.label, a = u.l0, z = u.l1, bump = Math.sin(Math.PI * lin);
  L.position.set(0,
    a.y + (z.y - a.y) * wk + bump * (u.H * .55 + 12),
    a.z + (z.z - a.z) * wk + bump * u.H * .3);
  L.rotation.x = -Math.PI / 2 * wk;
}
