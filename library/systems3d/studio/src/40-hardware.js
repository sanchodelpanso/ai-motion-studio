// ── hardware: one circuit board, one chip, one set of small parts and gold contacts for every video ──
// From v3's black PCB kit (creator, 2026-11-14, asked three times: "consistent across all scenes and more premium"):
// satin under a clearcoat with fine raised circuitry, layered edges, natural outlines with plated holes, gold for every
// pin, finger and pad. Its colour is a role: 'board' for logic, 'boardMemory' for memory (the memory video's cobalt,
// v3's black), so one construction carries each video's meaning.

// the raised circuitry, a bump map: pad arrays, fine track bundles with 45° jogs, chip outlines with pad rows, vias
function __pcbRelief() {
  return DS.shared('dsPcbRelief', () => {
    const N = 1024, a = document.createElement('canvas'); a.width = a.height = N;
    const c = a.getContext('2d'), r = DS.rng(2026), q = (v) => Math.round(v / 6) * 6;
    c.fillStyle = '#808080'; c.fillRect(0, 0, N, N);
    for (let i = 0; i < 16; i++) { const w = q(60 + r() * 150), h = q(50 + r() * 120), x = q(r() * (N - w)), y = q(r() * (N - h));
      c.fillStyle = '#6a6a6a'; c.fillRect(x, y, w, h); c.strokeStyle = '#bdbdbd'; c.lineWidth = 4; c.strokeRect(x + 3, y + 3, w - 6, h - 6);
      c.fillStyle = '#9a9a9a'; c.fillRect(x + 12, y + 12, w - 24, h - 24); c.fillStyle = '#707070'; c.fillRect(x + 15, y + 15, w - 30, h - 30);
      for (let k = 10; k < w - 10; k += 7) { c.fillStyle = '#cfcfcf'; c.fillRect(x + k, y - 8, 3.5, 6); c.fillRect(x + k, y + h + 2, 3.5, 6); }
      for (let k = 10; k < h - 10; k += 7) { c.fillStyle = '#cfcfcf'; c.fillRect(x - 8, y + k, 6, 3.5); c.fillRect(x + w + 2, y + k, 6, 3.5); } }
    for (let i = 0; i < 46; i++) {
      const n = 3 + Math.floor(r() * 6), x0 = q(r() * N), y0 = q(r() * N), L1 = q(30 + r() * 160), L2 = q(30 + r() * 200), J = q(12 + r() * 40), hz = r() > .5;
      c.strokeStyle = '#c6c6c6'; c.lineWidth = 2.2;
      for (let k = 0; k < n; k++) { const o = k * 5.5; c.beginPath();
        if (hz) { c.moveTo(x0, y0 + o); c.lineTo(x0 + L1 + o, y0 + o); c.lineTo(x0 + L1 + o + J, y0 + o + J); c.lineTo(x0 + L1 + o + J + L2, y0 + o + J); }
        else { c.moveTo(x0 + o, y0); c.lineTo(x0 + o, y0 + L1 + o); c.lineTo(x0 + o + J, y0 + L1 + o + J); c.lineTo(x0 + o + J, y0 + L1 + o + J + L2); }
        c.stroke(); }
    }
    for (let i = 0; i < 26; i++) { const x0 = q(r() * N), y0 = q(r() * N), nx = 3 + Math.floor(r() * 8), ny = 2 + Math.floor(r() * 4);
      for (let u = 0; u < nx; u++) for (let v = 0; v < ny; v++) { c.fillStyle = '#d4d4d4'; c.fillRect(x0 + u * 9, y0 + v * 9, 5, 5); } }
    for (let i = 0; i < 160; i++) { c.fillStyle = '#b8b8b8'; c.beginPath(); c.arc(r() * N, r() * N, 2.2, 0, Math.PI * 2); c.fill(); }
    const b = document.createElement('canvas'); b.width = b.height = N; const cb = b.getContext('2d'); cb.filter = 'blur(1.2px)'; cb.drawImage(a, 0, 0);
    const t = new THREE.CanvasTexture(b); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
  });
}
// DS.pcbTop(role, tile, rx, ry): a board's face in a role's colour. tile: mm the circuitry repeats over on an extruded
// board (its caps are in mm); on a box face (0 … 1 across) give its width and depth as rx, ry
DS.pcbTop = (role, tile, rx, ry) => {
  const col = DS.color(role ?? 'board'), m = T.material.pcb, tl = tile ?? m.tile ?? 120;
  return DS.shared(`dsPcbTop|${col}|${tl}|${rx ?? ''}|${ry ?? ''}`, () => {
    const t = __pcbRelief().clone(); t.needsUpdate = true; rx === undefined ? t.repeat.set(1 / tl, 1 / tl) : t.repeat.set(rx / tl, ry / tl);
    return new THREE.MeshPhysicalMaterial({ color: col, roughness: m.rough, metalness: m.metal, clearcoat: m.clearcoat, clearcoatRoughness: m.clearcoatRough, envMapIntensity: m.env, bumpMap: t, bumpScale: m.bump ?? .9 });
  });
};
// DS.pcbSide(rep, role): a board's edge, its layers: a lighter mask lip in the board's colour, dark laminate, two thin
// copper planes. rep: the edge's height in mm on an extruded board (1 on a box)
DS.pcbSide = (rep, role) => {
  const col = DS.color(role ?? 'board');
  return DS.shared(`dsPcbSide|${col}|${rep}`, () => {
    const lip = '#' + new THREE.Color(col).lerp(new THREE.Color('#ffffff'), .12).getHexString();
    const cv = document.createElement('canvas'); cv.width = 4; cv.height = 64; const c = cv.getContext('2d');
    c.fillStyle = '#1b1c1f'; c.fillRect(0, 0, 4, 64); c.fillStyle = lip; c.fillRect(0, 0, 4, 4); c.fillStyle = DS.color('gold.700'); c.fillRect(0, 19, 4, 1.6); c.fillRect(0, 43, 4, 1.6);
    c.fillStyle = '#25272b'; c.fillRect(0, 27, 4, 9); c.fillStyle = '#101113'; c.fillRect(0, 60, 4, 4);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 1 / rep);
    const m = T.material.pcb;
    return new THREE.MeshPhysicalMaterial({ map: t, roughness: m.rough, metalness: m.metal, clearcoat: m.clearcoat, clearcoatRoughness: m.clearcoatRough, envMapIntensity: m.env * 1.2 });
  });
};
// DS.pcb(w, h, d, o): a circuit board with natural edges (the creator's board picture): rounded corners (o.r), half-moon
// notches in its near or far edge (o.notches [[x, side ±1, radius]]), mounting holes through it (o.holes [[x, z, r]]),
// each plated in gold. o.role: 'board' (logic) or 'boardMemory'; o.tile the circuitry's repeat. Stands on y = 0, centred.
DS.pcb = (w, h, d, o) => {
  const q = o || {}, h0 = h ?? T.form.pcbT, r = Math.min(q.r ?? Math.min(w, d) * .04, w / 2 - .1, d / 2 - .1), g = new THREE.Group();
  const notches = (q.notches || []).slice().sort((a, b) => a[0] - b[0]), sh = new THREE.Shape(), S = 6;
  const edge = (side, x0, x1) => {
    const y = -side * d / 2, list = notches.filter(n => n[1] === side).sort((a, b) => (x1 > x0 ? a[0] - b[0] : b[0] - a[0]));
    for (const [nx, , nr] of list) { sh.lineTo(nx - Math.sign(x1 - x0) * nr, y);
      for (let i = 1; i <= 12; i++) { const t = Math.PI * i / 12; sh.lineTo(nx - Math.cos(t) * nr * Math.sign(x1 - x0), y + Math.sin(t) * nr * (side < 0 ? -1 : 1)); } }
    sh.lineTo(x1, y);
  };
  const corner = (cx, cy, a0) => { for (let i = 1; i <= S; i++) { const a = a0 - Math.PI / 2 * i / S; sh.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } };
  sh.moveTo(-w / 2 + r, d / 2);
  edge(-1, -w / 2 + r, w / 2 - r); corner(w / 2 - r, d / 2 - r, Math.PI / 2); sh.lineTo(w / 2, -d / 2 + r);
  corner(w / 2 - r, -d / 2 + r, 0); edge(1, w / 2 - r, -w / 2 + r); corner(-w / 2 + r, -d / 2 + r, -Math.PI / 2); sh.lineTo(-w / 2, d / 2 - r); corner(-w / 2 + r, d / 2 - r, Math.PI);
  for (const [hx, hz, hr] of q.holes || []) { const p = new THREE.Path(); p.absarc(hx, -hz, hr, 0, Math.PI * 2, true); sh.holes.push(p); }
  const b = Math.min(T.form.bevel.round, h0 * .3);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: Math.max(.001, h0 - 2 * b), bevelEnabled: b > .02, bevelThickness: b, bevelSize: b * .7, bevelOffset: -b * .7, bevelSegments: 2, curveSegments: 16 });
  geo.rotateX(-Math.PI / 2); geo.translate(0, b, 0);
  const m = new THREE.Mesh(geo, [DS.pcbTop(q.role, q.tile), DS.pcbSide(h0, q.role)]); g.add(DS.named(m, 'pcb'));
  const plate = (x, z, rr, half, side) => {
    const ring = new THREE.Mesh(new THREE.RingGeometry(rr, rr + Math.max(.6, rr * .28), 28, 1, half ? (side > 0 ? 0 : Math.PI) : 0, half ? Math.PI : Math.PI * 2), DS.gold());
    ring.rotation.x = -Math.PI / 2; ring.position.set(x, h0 + .03, z); g.add(ring);
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, h0 * .98, 28, 1, true, half ? (side > 0 ? Math.PI / 2 : -Math.PI / 2) : 0, half ? Math.PI : Math.PI * 2), DS.mat('contact', { side: 'double' }));
    wall.position.set(x, h0 / 2, z); g.add(wall);
  };
  for (const [hx, hz, hr] of q.holes || []) plate(hx, hz, hr, false, 0);
  for (const [nx, side, nr] of notches) plate(nx, side * d / 2, nr, true, side);
  g.userData.top = h0;
  return g;
};
// DS.fingers(len, n, d, t): a memory stick's gold fingers along an edge (across x, each running along z), n over len,
// each d long and t thick, the key notch after ~40%
DS.fingers = (len, n, d, t) => {
  const grp = new THREE.Group(), pitch = len / n, w = pitch * .64, th = t ?? Math.max(.2, d * .04), notch = Math.round(n * .4);
  const geo = DS.shared(`dsFinger${w.toFixed(2)}_${d.toFixed(2)}_${th.toFixed(2)}`, () => new ADD.RoundedBoxGeometry(w, th, d, 2, Math.min(w, th) * .45).translate(0, th / 2, 0));
  const m = new THREE.InstancedMesh(geo, DS.gold(), n), o = new THREE.Object3D(); let k = 0;
  for (let i = 0; i < n; i++) { if (i === notch) continue; o.position.set(-len / 2 + (i + .5) * pitch, 0, 0); o.updateMatrix(); m.setMatrixAt(k++, o.matrix); }
  m.count = k; m.castShadow = false; grp.add(DS.named(m, 'fingers')); return grp;
};
// the soft dark patch under a small part (on a near-black board a cast shadow alone never reads, 2026-11-15), as a
// colour map: glTF keeps its alpha
function __contactShadow() {
  return DS.shared('dsContactShadow', () => {
    const N = 64, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d');
    x.filter = 'blur(7px)'; x.fillStyle = '#000'; x.beginPath(); x.roundRect(14, 16, N - 28, N - 32, 8); x.fill();
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshBasicMaterial({ color: '#ffffff', map: t, transparent: true, opacity: T.lift.rest.shadow, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  });
}
// DS.smd(kind, u): one surface-mount part, u long along x: 'cap' (a tan ceramic body), 'res' (a low black body), 'ind'
// (a squarish black inductor); its two ends silver solder caps and a contact shadow under it
DS.smd = (kind, u) => {
  const L = u ?? T.form.smd, W = kind === 'ind' ? L * .78 : L * .5, H = kind === 'res' ? L * .24 : kind === 'ind' ? L * .42 : L * .4, e = kind === 'ind' ? L * .12 : L * .2, g = new THREE.Group();
  const bodyM = kind === 'cap' ? DS.mat('smdCap', { material: 'ceramic' }) : DS.mat('smdBody', { material: 'epoxy' });
  g.add(new THREE.Mesh(DS.shared(`dsSmdB${kind}${L}`, () => new ADD.RoundedBoxGeometry(L - 2 * e + .2, H * .96, W * .96, 2, H * .12).translate(0, H * .48, 0)), bodyM));
  const endG = DS.shared(`dsSmdE${kind}${L}`, () => new ADD.RoundedBoxGeometry(e, H, W, 2, Math.min(e, H) * .3).translate(0, H / 2, 0));
  for (const s of [-1, 1]) { const m = new THREE.Mesh(endG, DS.solder()); m.position.x = s * (L / 2 - e / 2); g.add(m); }
  const sh = new THREE.Mesh(DS.shared(`dsSmdS${kind}${L}`, () => new THREE.PlaneGeometry(L + H * 2.2, W + H * 2.2).rotateX(-Math.PI / 2)), __contactShadow());
  sh.position.y = .04; sh.userData.flat = true; sh.renderOrder = -1; g.add(sh);
  return g;
};
// DS.parts(w, d, unit, seed, free, count): small parts scattered on a board w × d (centred): black resistors and tan
// capacitors with gold ends, unit long, wherever free(x, z, unit) says there is room, never touching each other
DS.parts = (w, d, unit, seed, free, count) => {
  const grp = new THREE.Group(), r = DS.rng(seed ?? 1), places = [], n = count ?? 60, U = unit ?? T.form.smd;
  for (let tries = 0; places.length < n && tries < n * 30; tries++) {
    const x = (r() - .5) * (w - U * 3), z = (r() - .5) * (d - U * 3), rot = r() > .5;
    if (free && !free(x, z, U)) continue;
    if (places.some(p => Math.abs(p.x - x) < U * 1.6 && Math.abs(p.z - z) < U * 1.6)) continue;
    places.push({ x, z, rot, tan: r() > .62 });
  }
  const bodyG = DS.shared('dsPartB' + U, () => new ADD.RoundedBoxGeometry(U * .66, U * .42, U * .5, 2, U * .06).translate(0, U * .21, 0));
  const endG = DS.shared('dsPartE' + U, () => new ADD.RoundedBoxGeometry(U * .18, U * .44, U * .52, 2, U * .05).translate(0, U * .22, 0));
  const blk = new THREE.InstancedMesh(bodyG, DS.mat('smdBody', { material: 'epoxy' }), places.length), tan = new THREE.InstancedMesh(bodyG, DS.mat('smdCap', { material: 'ceramic' }), places.length), ends = new THREE.InstancedMesh(endG, DS.gold(), places.length * 2);
  const o = new THREE.Object3D(); let nb = 0, nt = 0, ne = 0;
  for (const p of places) {
    o.position.set(p.x, 0, p.z); o.rotation.set(0, p.rot ? Math.PI / 2 : 0, 0); o.updateMatrix();
    (p.tan ? tan : blk).setMatrixAt(p.tan ? nt++ : nb++, o.matrix);
    for (const s of [-1, 1]) { const dx = s * U * .42; o.position.set(p.x + (p.rot ? 0 : dx), 0, p.z + (p.rot ? dx : 0)); o.updateMatrix(); ends.setMatrixAt(ne++, o.matrix); }
  }
  blk.count = nb; tan.count = nt; ends.count = ne;
  grp.add(blk, tan, ends);
  return grp;
};
// DS.chip(w, d, h, o): a chip: black epoxy, softened edges, a pin-1 dot, gold gull-wing pins (o.pins 'quad' on four
// sides, 'two' on the long sides as a memory chip, 'none' a bare package), n a side or o.pitch apart (every chip of one
// kind then has the same density whatever its size); o.label engraved on top in the strong face, o.sub smaller in code.
DS.chip = (w, d, h, o) => {
  const q = o || {}, pins = q.pins ?? 'quad', g = new THREE.Group(), lift = pins === 'none' ? 0 : h * .32;
  const body = new THREE.Mesh(DS.shared(`dsChipB${w}_${d}_${h}`, () => new ADD.RoundedBoxGeometry(w, h, d, 3, Math.min(w, d, h) * .14).translate(0, h / 2, 0)), DS.mat('chip'));
  body.position.y = lift; g.add(DS.named(body, q.name ?? 'chip'));
  if (pins !== 'none') {
    const n = q.n ?? 12, nW = q.pitch ? Math.max(2, Math.round(w / q.pitch)) : n, nD = q.pitch ? Math.max(2, Math.round(d / q.pitch)) : n, longX = w >= d;
    const pl = q.pitch ? Math.min(w, d) * .14 : Math.max(w, d) * .11, pw = (q.pitch ? q.pitch : Math.min(w, d) / n) * .42, pt = Math.max(.12, h * .09);
    const pinG = DS.shared(`dsPin${pl.toFixed(2)}_${pw.toFixed(2)}_${pt.toFixed(2)}_${lift.toFixed(2)}_${h}`, () => {
      const s = new THREE.Shape(); s.moveTo(0, lift + h * .35); s.lineTo(pl * .35, lift + h * .35); s.lineTo(pl * .6, 0); s.lineTo(pl, 0); s.lineTo(pl, pt); s.lineTo(pl * .6 + pt * .4, pt); s.lineTo(pl * .35 + pt * .4, lift + h * .35 + pt); s.lineTo(0, lift + h * .35 + pt); s.closePath();
      const e = new THREE.ExtrudeGeometry(s, { depth: pw, bevelEnabled: false, curveSegments: 1 }); e.translate(0, 0, -pw / 2); return e; });
    const im = new THREE.InstancedMesh(pinG, DS.gold(), (nW + nD) * 2), o2 = new THREE.Object3D(); let k = 0;
    if (pins !== 'two' || longX) for (let i = 0; i < nW; i++) { const tx = -w / 2 + w * (i + .5) / nW; for (const [pz, ry] of [[d / 2, -Math.PI / 2], [-d / 2, Math.PI / 2]]) { o2.position.set(tx, 0, pz); o2.rotation.set(0, ry, 0); o2.updateMatrix(); im.setMatrixAt(k++, o2.matrix); } }
    if (pins !== 'two' || !longX) for (let i = 0; i < nD; i++) { const tz = -d / 2 + d * (i + .5) / nD; for (const [px, ry] of [[w / 2, 0], [-w / 2, Math.PI]]) { o2.position.set(px, 0, tz); o2.rotation.set(0, ry, 0); o2.updateMatrix(); im.setMatrixAt(k++, o2.matrix); } }
    im.count = k; g.add(DS.named(im, 'pins'));
  }
  const s0 = Math.min(w, d);
  const dot = new THREE.Mesh(DS.shared('dsChipDot', () => new THREE.CircleGeometry(1, 20)), DS.mat('graphite.800'));
  dot.rotation.x = -Math.PI / 2; dot.scale.setScalar(s0 * .05); dot.position.set(-w / 2 + s0 * .14, lift + h + .02, -d / 2 + s0 * .14); g.add(dot);
  if (q.label) {
    const top = DS.print(w * .86, d * .7, (c, cw, cd) => {
      const px = Math.min(cd * (q.sub ? .26 : .32), cw * .8 / Math.max(1, DS.textWidth(q.label, 1, { face: 'strong' })));
      DS.text(c, q.label, cw / 2, cd * (q.sub ? .42 : .5), px, { face: 'strong', col: 'chipMark', align: 'center', base: 'middle', track: .1 });
      if (q.sub) DS.text(c, q.sub, cw / 2, cd * .78, px * .45, { face: 'code', col: 'graphite.300', align: 'center', base: 'middle' });
    }, { ppu: 30, rough: .55 });
    top.position.y = lift + h + .03; g.add(top);
  }
  g.userData.top = lift + h;
  return g;
};
// DS.traces(c, W, D, seed, col): copper traces under the solder mask on a print: short runs with 45° jogs, some in
// parallel buses, a via at each end (on a print lying over a board)
DS.traces = (c, W, D, seed, col) => {
  const R = DS.rng(seed ?? 1), n = Math.round(W * D / 220);
  c.save(); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = col ?? 'rgba(255,255,255,.08)'; c.fillStyle = c.strokeStyle; c.lineWidth = .3;
  for (let i = 0; i < n; i++) {
    const bus = R() < .3 ? 2 + Math.floor(R() * 4) : 1, horiz = R() < .5, sx = R() < .5 ? -1 : 1, sz = R() < .5 ? -1 : 1;
    const x0 = R() * W, z0 = R() * D, L1 = 3 + R() * 16, J = 2 + R() * 6, L2 = 3 + R() * 14;
    for (let b = 0; b < bus; b++) {
      const off = b * .85; let px = x0 + (horiz ? 0 : off), pz = z0 + (horiz ? off : 0);
      c.beginPath(); c.moveTo(px, pz);
      if (horiz) px += sx * L1; else pz += sz * L1; c.lineTo(px, pz);
      px += J * sx; pz += J * sz; c.lineTo(px, pz);
      if (horiz) px += sx * L2; else pz += sz * L2; c.lineTo(px, pz); c.stroke();
      c.beginPath(); c.arc(px, pz, .42, 0, 7); c.fill();
    }
  }
  c.restore();
};
