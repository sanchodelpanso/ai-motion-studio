// US data centres: a site of kraft cardboard halls on a warm-grey slab, roofs cut away on the camera's side (+z)
// to show rows of white-paper racks with drive bays, fan panels, perforated GPU doors and blinking indicator lights;
// kraft chillers with printed fans on the roofs; charcoal yarn linking the halls as a fibre network.
function build(p, x) {
  const g = new THREE.Group(), N = Math.max(1, Math.min(12, Math.round(p.halls ?? 6))), r = rng(N * 97 + 13);
  const slabT = 2;

  // ---- the site slab: warm-grey paper, corners nicked, service roads in a deeper grey
  const site = new THREE.Group();
  const outline = [[-196, -150], [196, -150], [200, -146], [200, 146], [196, 150], [-196, 150], [-200, 146], [-200, -146]];
  site.add(slab(outline, slabT, P.land, P.landEdge));
  const cols = Math.max(1, Math.ceil(Math.sqrt(N * 1.33))), rows = Math.ceil(N / cols);
  const cellW = 384 / cols, cellD = 284 / rows;
  for (let k = 1; k < rows; k++) site.add(at(box(388, .35, 7, P.landEdge), 0, slabT, -142 + cellD * k));
  for (let k = 1; k < cols; k++) site.add(at(box(5, .3, 284, P.landEdge), -192 + cellW * k, slabT, 0));
  site.add(at(box(388, .35, 7, P.landEdge), 0, slabT, 144));
  g.add(site);

  // ---- printed faces, shared
  const rackTex = printed('dcRackStd', 6, 12, (c, w, h) => {
    c.fillStyle = P.muted; c.fillRect(0, 0, .45, h); c.fillRect(w - .45, 0, .45, h);
    c.fillStyle = P.charcoal; c.fillRect(0, 0, w, .5); c.fillRect(0, h - .6, w, .6);
    c.strokeStyle = P.dim; c.lineWidth = .04;
    for (let y = .5; y < h - .6; y += .55) { c.beginPath(); c.moveTo(.45, y); c.lineTo(w - .45, y); c.stroke(); }
    for (let j = 0; j < 4; j++) {
      const y = 1 + j * 1.1;
      c.strokeStyle = P.pencil; c.lineWidth = .06; c.strokeRect(.7, y, w - 1.4, .9);
      for (let i = 0; i < 5; i++) { c.fillStyle = P.dim; c.fillRect(.85 + i * .7, y + .12, .55, .66); c.lineWidth = .04; c.strokeRect(.85 + i * .7, y + .12, .55, .66); }
      c.fillStyle = P.charcoal; c.fillRect(4.45, y + .15, .9, .6);
    }
    c.strokeStyle = P.pencil; c.lineWidth = .06; c.strokeRect(.7, 5.7, w - 1.4, 2);
    for (let i = 0; i < 3; i++) {
      const cx = 1.5 + i * 1.5; c.strokeStyle = P.muted; c.lineWidth = .08;
      c.beginPath(); c.arc(cx, 6.7, .6, 0, Math.PI * 2); c.stroke();
      c.beginPath(); c.moveTo(cx - .45, 6.7); c.lineTo(cx + .45, 6.7); c.moveTo(cx, 6.25); c.lineTo(cx, 7.15); c.stroke();
    }
    for (let j = 0; j < 2; j++) {
      const y = 8.2 + j * 1.3; c.strokeStyle = P.pencil; c.lineWidth = .06; c.strokeRect(.7, y, w - 1.4, 1.1);
      c.beginPath(); c.moveTo(1, y + .55); c.lineTo(3.4, y + .55); c.stroke();
    }
    c.fillStyle = P.charcoal; c.fillRect(4.45, 8.4, .9, .6);
    halftone(c, .7, 10.9, w - 1.4, .45, () => .5, .22);
  }, 24);
  const gpuTex = printed('dcRackGpu', 6, 12, (c, w, h) => {
    c.fillStyle = P.muted; c.fillRect(0, 0, .45, h); c.fillRect(w - .45, 0, .45, h);
    c.fillStyle = P.charcoal; c.fillRect(0, 0, w, .5); c.fillRect(0, h - .6, w, .6); c.fillRect(.8, .75, w - 1.6, .7);
    c.fillStyle = P.pencil;
    for (let y = 1.9; y < h - .9; y += .42) for (let xx = .75; xx < w - .6; xx += .42) {
      if (y > 5.6 && y < 6.6) continue;
      c.beginPath(); c.arc(xx + ((Math.round(y / .42) % 2) * .21), y, .11, 0, Math.PI * 2); c.fill();
    }
    c.fillStyle = P.steel; c.fillRect(.45, 5.6, w - .9, 1);
    c.fillStyle = P.charcoal; c.fillRect(2.6, 5.8, .8, .6);
    c.strokeStyle = P.muted; c.lineWidth = .06; c.strokeRect(.6, 1.6, w - 1.2, 3.8); c.strokeRect(.6, 6.8, w - 1.2, 4.4);
  }, 24);
  const fanTex = printed('dcFanTop', 8, 6, (c, w, h) => {
    c.fillStyle = P.card; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 2; i++) {
      const cx = 2 + i * 4, cy = 3;
      c.strokeStyle = P.charcoal; c.lineWidth = .18; c.beginPath(); c.arc(cx, cy, 1.6, 0, Math.PI * 2); c.stroke();
      c.lineWidth = .1; c.beginPath(); c.arc(cx, cy, 1.1, 0, Math.PI * 2); c.stroke();
      c.fillStyle = P.charcoal;
      for (let b = 0; b < 4; b++) { c.save(); c.translate(cx, cy); c.rotate(b * Math.PI / 2 + .4); c.beginPath(); c.ellipse(.6, 0, .55, .22, 0, 0, Math.PI * 2); c.fill(); c.restore(); }
      c.beginPath(); c.arc(cx, cy, .25, 0, Math.PI * 2); c.fill();
    }
  }, 24);
  const stdFace = new THREE.MeshLambertMaterial({ map: rackTex }), gpuFace = new THREE.MeshLambertMaterial({ map: gpuTex });
  const litMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(P.card) }), darkMat = flat(P.muted);
  const white = mat(P.card), whiteSide = mat(P.dim);

  // ---- halls
  const halls = [];
  for (let i = 0; i < N; i++) {
    const c = i % cols, rw = Math.floor(i / cols);
    const W = Math.min(cellW - 16, 60 + r() * 50), D = Math.min(cellD - 30, 66 + r() * 26), H = 30 + r() * 25;
    const hx = -192 + cellW * (c + .5) + (r() - .5) * Math.max(0, cellW - 16 - W) * .8;
    const hz = -142 + cellD * (rw + .5) + (r() - .5) * 6;
    const hall = new THREE.Group(); at(hall, hx, slabT, hz);
    const tw = 1.6, rD = D * .45, hf = H * .22;
    // floor, walls, roof over the back part; the camera's side is cut away
    hall.add(at(box(W - 2, .5, D - 2, P.dim, P.landEdge), 0, 0, 0));
    hall.add(at(kraft(W, H, tw), 0, 0, -D / 2 + tw / 2));
    for (const s of [-1, 1]) {
      hall.add(at(kraft(rD, H, tw), s * (W / 2 - tw / 2), 0, -D / 2 + rD / 2, Math.PI / 2));
      hall.add(at(kraft(D - rD, hf, tw), s * (W / 2 - tw / 2), 0, -D / 2 + rD + (D - rD) / 2, Math.PI / 2));
    }
    hall.add(at(kraft(W, hf, tw), 0, 0, D / 2 - tw / 2));
    hall.add(at(kraft(rD + 1, 1.4, W + 1), 0, H, -D / 2 + rD / 2, Math.PI / 2));

    // racks in rows, faces to the camera
    const hr = Math.max(12, Math.min(20, H * .42)), rkw = hr * .5, rkd = hr * .42, pitch = rkd + hr * .55;
    const xmin = -W / 2 + tw + 3, xr = W - 2 * tw - 6, zmin = -D / 2 + tw + 3, zr = D - 2 * tw - 9;
    const nRows = Math.max(2, Math.floor(zr / pitch)), nPer = Math.max(3, Math.floor(xr / rkw));
    const geo = new THREE.BoxGeometry(rkw * .94, hr, rkd); geo.translate(0, hr / 2, 0);
    const faceW = rkw * .94, std = [], gpu = [], lights = [];
    for (let j = 0; j < nRows; j++) {
      const rz = zmin + rkd / 2 + j * pitch, isGpu = j % 3 === 1;
      for (let k = 0; k < nPer; k++) {
        const rx = xmin + rkw * (k + .5) + (xr - nPer * rkw) / 2;
        (isGpu ? gpu : std).push([rx, .5, rz]);
        const fz = rz + rkd / 2 + .2;
        if (isGpu) { for (const uu of [2, 3, 4]) if (r() < .8) lights.push([rx + (uu / 6 - .5) * faceW, .5 + hr * (1 - 1.1 / 12), fz]); }
        else {
          for (let b = 0; b < 4; b++) if (r() < .75) lights.push([rx + (4.9 / 6 - .5) * faceW, .5 + hr * (1 - (1.45 + b * 1.1) / 12), fz]);
          if (r() < .6) lights.push([rx + (4.9 / 6 - .5) * faceW, .5 + hr * (1 - 8.7 / 12), fz]);
        }
      }
      // overhead cable tray (rail) along the row
      hall.add(at(box(nPer * rkw, .5, 1.4, P.charcoal), (xr - nPer * rkw) / 2 + xmin + nPer * rkw / 2, .5 + hr + 1.4, rz));
    }
    const m4 = new THREE.Matrix4();
    const inst = (list, face) => {
      if (!list.length) return;
      const im = new THREE.InstancedMesh(geo, [white, white, white, white, face, whiteSide], list.length);
      list.forEach((q, n) => im.setMatrixAt(n, m4.makeTranslation(q[0], q[1], q[2])));
      im.instanceMatrix.needsUpdate = true; hall.add(im);
    };
    inst(std, stdFace); inst(gpu, gpuFace);
    // indicator lights: a dark set always, lit runs over it that blink
    const lw = hr * .06, lgeo = new THREE.BoxGeometry(lw, lw * .6, .4);
    const dark = new THREE.InstancedMesh(lgeo, darkMat, Math.max(1, lights.length));
    lights.forEach((q, n) => dark.setMatrixAt(n, m4.makeTranslation(q[0], q[1], q[2])));
    dark.count = lights.length; dark.instanceMatrix.needsUpdate = true; hall.add(dark);
    const G = 6, groups = Array.from({ length: G }, () => []);
    for (let n = 0; n < lights.length;) { const len = 2 + Math.floor(r() * 4), gi = Math.floor(r() * G); for (let q = 0; q < len && n < lights.length; q++, n++) groups[gi].push(lights[n]); }
    const lit = groups.filter(a => a.length).map(a => {
      const im = new THREE.InstancedMesh(lgeo, litMat, a.length);
      a.forEach((q, n) => im.setMatrixAt(n, m4.makeTranslation(q[0], q[1], q[2] + .08)));
      im.instanceMatrix.needsUpdate = true; hall.add(im);
      return { m: im, rate: .5 + r() * .9, ph: r() * 10, seed: r() * 100 };
    });

    // rooftop chillers with printed fans
    const nCh = Math.max(2, Math.floor(W / 26));
    for (let k = 0; k < nCh; k++) {
      const ch = new THREE.Group(), cx = -W / 2 + 8 + (W - 16) * (nCh === 1 ? .5 : k / (nCh - 1));
      ch.add(kraft(9, 4, 7));
      ch.add(at(cardFlat(8, 6, .3, P.card, { face: fanTex }), 0, 4, -3));
      hand(at(ch, cx, H + 1.4, -D / 2 + rD * .32), 50 + i * 7 + k);
      hall.add(ch);
    }
    const pinZ = -D / 2 + rD * .78;
    hall.add(at(pin(P.charcoal, 6), 0, H + 1.4, pinZ));
    hall.visible = false;
    g.add(hall);
    halls.push({ g: hall, lit, dark, c, rw, top: [hx, slabT + H + 1.4 + 6, hz + pinZ], z: hz, x: hx });
  }

  // nearest the camera first
  const order = halls.map((h, i) => i).sort((a, b) => (halls[b].z - halls[a].z) || (halls[a].x - halls[b].x));
  order.forEach((hi, j) => { halls[hi].order = j; });

  // ---- the fibre network: yarn between neighbouring halls
  const links = [];
  halls.forEach((h, i) => {
    const right = halls.find(o => o.rw === h.rw && o.c === h.c + 1), below = halls.find(o => o.c === h.c && o.rw === h.rw + 1);
    for (const o of [right, below]) if (o) { const y = yarn([h.top, o.top], .6, P.charcoal); y.visible = false; g.add(y); links.push(y); }
  });

  g.userData = { site, halls, links, n: N };
  return g;
}

function update(obj, p, ch, x) {
  const u = obj.userData, k = ch.in ?? 1, t = (x && x.t) || 0, on = (p.lit ?? 'on') !== 'off';
  const hs = v => { const s = Math.sin(v * 12.9898) * 43758.5453; return s - Math.floor(s); };

  // the slab slides on flat
  const ks = k / .16;
  u.site.visible = ks > 0;
  u.site.position.x = -140 * (1 - ease(ks));

  // each hall stands up out of the board in turn, one small overshoot
  const n = u.halls.length, dur = .2, step = n > 1 ? (.68 - dur) / (n - 1) : 0;
  u.halls.forEach((h, i) => {
    const kh = k >= 1 ? 1 : (k - .14 - h.order * step) / dur;
    h.g.visible = kh > 0;
    h.g.scale.y = kh > 0 ? Math.max(.001, popEase(kh)) : .001;
    h.lit.forEach((L, gi) => {
      L.m.visible = on && hs(Math.floor(t * L.rate + L.ph) + L.seed + gi * 7.1 + i * 13) > .32;
    });
  });

  // yarn draws on once the halls stand
  const E = u.links.length, ky = (k - .84) / .15;
  u.links.forEach((m, e) => yarnShow(m, k >= 1 ? 1 : ky * 1.5 - (E > 1 ? e / (E - 1) : 0) * .5));
}
