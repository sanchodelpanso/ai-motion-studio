// figure-3d: a row of cut-out numeral tiles on a kraft riser in front of a tall white card, with a kraft tag at its
// top left. Each digit is a drum of ten tiles that rolls upward like an odometer. With no text, the row is a prefix
// tile and p.digits drums with low comma tiles; run rolls them ever faster and never settles. With text, the digits
// in it roll up from zero to their value. crumble (only the falling number) cracks the tiles and drops them, the last
// first, into a small heap at the card's right foot.
function build(p, x) {
  const g = new THREE.Group();
  const text = String(p.text ?? ''), prefix = String(p.prefix ?? ''), label = String(p.label ?? '').trim();
  const riser = Math.max(4, +(p.riser ?? 30) || 30), size = Math.max(10, +(p.size ?? 50) || 50);
  const nd = Math.max(1, Math.min(15, Math.round(+(p.digits ?? 12) || 12)));
  const style = p.color === 'calm' ? 'calm' : (p.color === 'fail' || p.paper === 'fail') ? 'fail' : 'ink';
  const [paper, ink, edgeCol] = { ink: [P.card, P.ink, P.dim], calm: [P.calm, P.card, P.calmDeep], fail: [P.fail, P.card, P.failDeep] }[style];
  let seed = 17; for (const c of text + '|' + prefix + '|' + style + nd) seed = (Math.imul(seed, 31) + c.charCodeAt(0)) | 0;
  const r = rng(seed);
  const isNum = c => c >= '0' && c <= '9';

  const items = [], groups = [];
  const endless = !text.trim();
  for (const c of prefix) items.push(c === ' ' ? { kind: 'space' } : { kind: 'fixed', ch: c });
  if (endless) {
    const base = (style === 'fail' ? '480000000000' : '').padStart(nd, '0').slice(-nd);
    groups.push({ N: Number(base), endless: true });
    for (let i = 0; i < nd; i++) {
      const pw = nd - 1 - i;
      items.push({ kind: 'drum', ch: base[i], pw, grp: 0 });
      if (pw > 0 && pw % 3 === 0) items.push({ kind: 'comma', ch: ',' });
    }
  } else {
    const cs = [...text]; let cur = null;
    cs.forEach((c, i) => {
      if (isNum(c)) {
        if (!cur) { cur = { idx: [], str: '' }; groups.push(cur); }
        items.push({ kind: 'drum', ch: c, grp: groups.length - 1 }); cur.idx.push(items.length - 1); cur.str += c;
      } else if ((c === ',' || c === '.') && cur && isNum(cs[i + 1] || '')) items.push({ kind: 'comma', ch: c });
      else { cur = null; items.push(c === ' ' ? { kind: 'space' } : { kind: (c === ',' || c === '.') ? 'comma' : 'fixed', ch: c }); }
    });
    groups.forEach(gr => { gr.N = Number(gr.str); gr.idx.forEach((ii, j) => { items[ii].pw = gr.idx.length - 1 - j; }); });
  }

  const wOf = it => it.kind === 'drum' ? .58 : it.kind === 'comma' ? .3 : it.kind === 'space' ? .34 : (/[0-9$€¥£%#]/.test(it.ch) ? .58 : .62);
  const gap = .06;
  const row1 = items.reduce((a, it) => a + wOf(it), 0) + gap * Math.max(0, items.length - 1);
  const s = Math.max(.75, Math.min(1, 290 / (row1 * size)));
  const th = size * s, rowW = row1 * th, T = 1.5;

  const drawGlyph = (c, ch, w, h) => {
    c.fillStyle = paper; c.fillRect(0, 0, w, h);
    const fr = rng(ch.charCodeAt(0) * 7 + 3);
    for (let i = 0; i < 40; i++) { c.fillStyle = fr() < .5 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.08)'; c.fillRect(fr() * w, fr() * h, .3 + fr() * .8, .15); }
    c.strokeStyle = 'rgba(0,0,0,.1)'; c.lineWidth = .35; c.strokeRect(.5, .5, w - 1, h - 1);
    if (ch === '~') {
      c.save();
      for (let j = -3; j <= 3; j++) { c.globalAlpha = .2; type(c, String((j + 10) % 10), w / 2, h * .53 + j * h * .2, h * .74, ink, { mono: true, weight: 500 }); }
      c.globalAlpha = .45; c.fillStyle = ink;
      for (let j = 0; j < 5; j++) c.fillRect(w * (.27 + j * .11), h * .04, w * .035, h * .92);
      c.restore();
    } else if (ch === ',' || ch === '.') {
      c.fillStyle = ink; c.beginPath(); c.arc(w * .5, h * .36, w * .2, 0, Math.PI * 2); c.fill();
      if (ch === ',') { c.beginPath(); c.moveTo(w * .66, h * .4); c.lineTo(w * .36, h * .9); c.lineTo(w * .36, h * .42); c.closePath(); c.fill(); }
    } else {
      const mono = /[0-9$€¥£%#]/.test(ch);
      type(c, ch, w / 2, h * .53, h * (mono ? .74 : .8), ink, { mono, weight: mono ? 500 : 700 });
    }
  };
  const mats = {}, edgeM = mat(edgeCol);
  const face = (ch, w, h) => {
    const key = `fig:${ch}:${ink}:${paper}:${Math.round(w * 10)}x${Math.round(h * 10)}`;
    return mats[key] || (mats[key] = new THREE.MeshLambertMaterial({ map: printed(key, w, h, (c) => drawGlyph(c, ch, w, h), 12) }));
  };
  const tileGeo = (pts, w, h) => {
    const sh = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b)));
    const geo = new THREE.ExtrudeGeometry(sh, { depth: T, bevelEnabled: false }); geo.translate(0, 0, -T / 2);
    const pos = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + w / 2) / w, (pos.getY(i) + h / 2) / h);
    return geo;
  };

  const slots = [];
  let cx = -rowW / 2;
  items.forEach((it, i) => {
    const w = wOf(it) * th, h = it.kind === 'comma' ? th * .42 : th;
    if (it.kind !== 'space') {
      const sx = .95 + r() * .1, sy = it.kind === 'comma' ? 1 : .95 + r() * .1, tz = (r() - .5) * .07, ty = (r() - .5) * .08, dz = (r() - .5) * 1.2;
      const sg = new THREE.Group(); sg.position.set(cx + w / 2, riser, dz); sg.rotation.set(0, ty, tz); sg.scale.set(sx, sy, 1); g.add(sg);
      const sl = { kind: it.kind, sg, x: cx + w / 2, z: dz, w: w * sx, h: h * sy, hh: h, tz, ty, sy, pw: it.pw, grp: it.grp, tiles: [], blur: null, halves: [] };
      let tn = 0;
      const mk = (m) => { const mesh = new THREE.Mesh(tileGeo(torn(w, h, (seed ^ (i * 977 + (tn++) * 31)) & 0xffff || 3, th * .012), w, h), [m, edgeM]); mesh.position.y = h / 2; sg.add(mesh); return mesh; };
      if (it.kind === 'drum') {
        for (let k = 0; k < 10; k++) { const m = mk(face(String(k), w, h)); m.visible = String(k) === it.ch; sl.tiles.push(m); }
        sl.blur = mk(face('~', w, h)); sl.blur.visible = false;
      } else sl.tiles.push(mk(face(it.ch, w, h)));
      const xt = (r() - .5) * w * .3, xb = (r() - .5) * w * .3, crk = [];
      for (let j = 0; j <= 6; j++) { const t = j / 6; crk.push([xb + (xt - xb) * t + ((j > 0 && j < 6) ? (j % 2 ? 1 : -1) * w * .07 : 0), -h / 2 + h * t]); }
      const Lp = [[-w / 2, -h / 2], ...crk, [-w / 2, h / 2]], Rp = [[w / 2, -h / 2], [w / 2, h / 2], ...crk.slice().reverse()];
      const fm = face(it.ch, w, h);
      [Lp, Rp].forEach(pts => { const hm = new THREE.Mesh(tileGeo(pts, w, h), [fm, edgeM]); hm.scale.set(sx, sy, 1); hm.visible = false; g.add(hm); sl.halves.push(hm); });
      slots.push(sl);
    }
    cx += w + gap * th;
  });

  const W = Math.max(300, rowW + 34), H = Math.max(90, riser + th + 28);
  const n = slots.length;
  // a small heap at the card's right foot: pieces piled in a few spots, each layer a little higher
  slots.forEach((sl, i) => {
    const k = n - 1 - i, lr = rng(seed + k * 101);
    sl.land = [W / 2 - 14 + (k % 3) * th * .42 + (lr() - .5) * 6, 8 + (k % 2) * th * .3 + (lr() - .5) * 5, (lr() - .5) * 1.2, Math.floor(k / 3) * 1.7];
  });
  const cardG = new THREE.Group(); cardG.position.z = -12; g.add(cardG);
  const top = riser + th;
  const cface = printed(`figcard${Math.round(W)}x${Math.round(H)}x${Math.round(top)}`, W, H, (c, w, h) => {
    const fr = rng(23);
    for (let i = 0; i < 900; i++) { c.fillStyle = fr() < .5 ? 'rgba(0,0,0,.03)' : 'rgba(255,255,255,.06)'; c.fillRect(fr() * w, fr() * h, .4 + fr() * 1.2, .2); }
    c.strokeStyle = 'rgba(119,119,124,.3)'; c.lineWidth = .4; c.setLineDash([3, 2]);
    c.beginPath(); c.moveTo(8, h - top - 5); c.lineTo(w - 8, h - top - 5); c.stroke(); c.setLineDash([]);
    c.strokeStyle = 'rgba(24,24,27,.3)'; c.lineWidth = .5;
    [[5, 5, 1, 1], [w - 5, 5, -1, 1], [5, h - 5, 1, -1], [w - 5, h - 5, -1, -1]].forEach(([a, b, dx, dy]) => { c.beginPath(); c.moveTo(a, b + dy * 5); c.lineTo(a, b); c.lineTo(a + dx * 5, b); c.stroke(); });
  }, 6);
  cardG.add(card(W, H, 1.2, P.card, { face: cface, torn: .5, seed: 5 }));
  const ris = kraft(rowW + 16, riser, 16); ris.position.z = 9; cardG.add(ris);
  for (const sx of [-1, 1]) { const st = kraft(4, H * .72, 10); st.position.set(sx * W * .36, 0, -5.6); cardG.add(st); }

  let tag = null;
  if (label) {
    const tw = label.length * 5.3 + 18, tH = 13;
    const tf = printed(`figtag:${label}`, tw, tH, (c, w, h) => {
      c.fillStyle = P.kraft; c.fillRect(0, 0, w, h);
      const fr = rng(31);
      for (let i = 0; i < 80; i++) { c.fillStyle = fr() < .5 ? 'rgba(0,0,0,.06)' : 'rgba(255,255,255,.08)'; c.fillRect(fr() * w, fr() * h, .3 + fr(), .15); }
      c.fillStyle = P.flute; c.beginPath(); c.arc(6, h / 2, 2.4, 0, Math.PI * 2); c.fill();
      c.fillStyle = P.kraftDeep; c.beginPath(); c.arc(6, h / 2, 1.4, 0, Math.PI * 2); c.fill();
      c.fillStyle = P.ink; c.font = `700 7.4px "Allerta Stencil", "Stardos Stencil", "DM Mono", monospace`;
      c.textAlign = 'left'; c.textBaseline = 'middle'; if ('letterSpacing' in c) c.letterSpacing = '0.8px';
      c.fillText(label.toUpperCase(), 12, h * .54, w - 15);
    }, 16);
    tag = new THREE.Group();
    tag.add(card(tw, tH, .5, P.kraft, { face: tf, edge: P.flute }));
    const staple = new THREE.Mesh(new THREE.BoxGeometry(.8, 4, .4), flat(P.steel)); staple.position.set(-tw / 2 + 6, tH / 2, .4); tag.add(staple);
    tag.position.set(-W / 2 + tw / 2 + 10, H - tH - 7, .9); tag.rotation.z = .03;
    cardG.add(tag);
  }

  // only the falling number ever crumbles; a counter that is not failing ignores the channel
  g.userData = { cardG, tag, slots, groups, W, H, riser, th, R: th * .55, canFall: style === 'fail' };
  return g;
}

function update(obj, p, ch, x) {
  const u = obj.userData, t = (x && x.t) || 0, cl = v => Math.max(0, Math.min(1, +v || 0));
  const vin = cl(ch.in ?? 1), run = cl(ch.run ?? 0), cr = u.canFall ? cl(ch.crumble ?? 0) : 0, bare = cr >= .999, out = 1 - vin;
  const leaving = bare && vin < 1;

  if (leaving) {
    u.cardG.visible = vin > .001; u.cardG.rotation.x = -.42 * ease(out / .45);
    u.cardG.position.y = -ease((out - .3) / .7) * (u.H + 40);
    if (u.tag) pop(u.tag, 1);
  } else {
    const k = cl(vin / .35);
    u.cardG.visible = k > .001; u.cardG.rotation.x = 0; u.cardG.position.y = -(1 - ease(k)) * (u.H + 2);
    if (u.tag) pop(u.tag, (vin - .8) / .2);
  }

  const vals = u.groups.map(gr => {
    if (gr.endless) {
      const C = Math.pow(10, 10 * Math.pow(run, 1.6)) - 1;
      return [gr.N + C, run > 0 ? Math.LN10 * 16 * Math.pow(run, .6) * (C + 1) : 0];
    }
    const e = run < .5 ? 4 * run * run * run : 1 - Math.pow(2 - 2 * run, 3) / 2, de = run < .5 ? 12 * run * run : 3 * Math.pow(2 - 2 * run, 2);
    return [gr.N * e, gr.N * de];
  });
  const R = u.R, HP = Math.PI / 2;
  const drum = (m, hh, th) => {
    const s = cl((HP - Math.abs(th)) / (Math.PI / 6));
    m.visible = s > .01; m.position.set(0, hh / 2 - R * Math.sin(th), R * (Math.cos(th) - 1)); m.rotation.x = th; m.scale.setScalar(Math.max(.001, s));
  };

  const n = u.slots.length, S = 3, tin = cl((vin - .3) / .7);
  u.slots.forEach((sl, i) => {
    const k = n - 1 - i, kq = cl(cr * (n - 1 + S) / S - k / S);
    if (kq > 0 && vin > .001) {
      sl.sg.visible = false;
      const c = cl(kq / .25), s = cl((kq - .25) / .75), L = sl.land;
      sl.halves.forEach((hm, j) => {
        const sgn = j ? 1 : -1;
        const x0 = sl.x + sgn * c * 1.2, y0 = u.riser + sl.h / 2, z0 = sl.z;
        const lx = L[0] + sgn * sl.w * .26, lz = L[1] + j * 3, ly = .75 + j * .2 + L[3];
        let py = y0 + (ly - y0) * s * s + 18 * s * (1 - s);
        if (leaving) py -= ease(out) * 12;
        const shake = c < 1 ? Math.sin(kq * 120) * .03 * (1 - c) : 0;
        hm.visible = true;
        hm.position.set(x0 + (lx - x0) * s, py, z0 + (lz - z0) * s);
        hm.rotation.set(-HP * s, sl.ty * (1 - s), (sl.tz + sgn * c * .1 + shake) * (1 - s) + (L[2] + sgn * .25) * s);
      });
      return;
    }
    sl.halves.forEach(hm => { hm.visible = false; });

    const q = cl(tin * (n - 1 + S) / S - i / S), pe = popEase(q);
    sl.sg.visible = q > .001;
    sl.sg.position.y = u.riser + 60 * Math.max(0, 1 - pe);
    sl.sg.scale.y = sl.sy * (1 - Math.max(0, pe - 1) * .8);
    sl.sg.rotation.z = sl.tz + (q >= 1 ? Math.sin(t * 1.3 + i * 1.7) * .003 : (1 - q) * .08 * (i % 2 ? 1 : -1));

    if (sl.kind === 'drum') {
      const [V, dV] = vals[sl.grp], m = Math.pow(10, sl.pw), qv = V / m;
      let v = qv;
      if (sl.pw > 0) { const fl = Math.floor(qv); v = fl + cl((qv - fl - .9) / .1); }
      const blur = dV / m > 60;
      sl.tiles.forEach(tm => { tm.visible = false; });
      sl.blur.visible = blur;
      if (blur) sl.blur.position.y = sl.hh / 2 + Math.sin(t * 41 + i * 2.3) * u.th * .03;
      else {
        const d0 = Math.floor(v + 1e-7), f = cl(v - d0), c0 = ((d0 % 10) + 10) % 10;
        drum(sl.tiles[c0], sl.hh, -f * HP);
        if (f > 0) drum(sl.tiles[(c0 + 1) % 10], sl.hh, (1 - f) * HP);
      }
    }
  });
}
