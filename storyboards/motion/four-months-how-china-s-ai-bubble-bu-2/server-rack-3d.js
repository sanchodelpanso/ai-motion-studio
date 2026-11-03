// server-rack-3d: an AI server rack as a kraft-cardboard model in isometric cutaway (60 × 190 × 100).
// The front is open and the +x side panel is cut away. 4U white-card server units carry charcoal drive bays and fan
// discs. Two accelerator trays sit mid-height with honeycomb bezels and finned heatsinks. A 1U switch is at the top,
// bundled charcoal cabling runs down the back, and the round status lights are warm grey and paper white.
// in rises it out of the board. build assembles it: cabinet, then units sliding in along z, then cables, then lights.
// run blinks the lights in uneven sequence and turns the fans.
// Parts are found by name in update, so the code still works if the engine clones the object or replaces its userData.

function build(p) {
  const n = Math.max(1, Math.min(14, Math.round(Number(p && p.units) || 8)));
  const W = 60, H = 190, D = 100;
  const root = new THREE.Group(), body = new THREE.Group(); body.name = 'rack-body'; root.add(body);
  const cab = new THREE.Group(); cab.name = 'rack-cab'; body.add(cab);
  const r = rng(n * 17 + 5);

  // ---- cabinet: kraft carcass with corrugated edges ----
  cab.add(kraft(W - 4, 8, D));
  cab.add(at(kraft(W, 4, D), 0, H - 4, 0));
  const ls = kraft(D, H, 2); ls.rotation.y = Math.PI / 2; ls.position.set(-29, 0, 0); cab.add(ls);
  cab.add(at(kraft(W - 4, H - 12, 2), 0, 8, -49));
  const cut = [[-50, 0], [50, 0], [50, 190], [37, 190]];
  [[34, 160], [31, 128], [28, 96], [25, 66], [21, 40]].forEach(([z, y]) => cut.push([z + (r() - .5) * 3, y + (r() - .5) * 4]));
  cut.push([-50, 27 + (r() - .5) * 2]);
  const shape = new THREE.Shape(cut.map(([z, y]) => new THREE.Vector2(-z, y)));
  const sg = new THREE.ExtrudeGeometry(shape, { depth: 2, bevelEnabled: false });
  const suv = sg.attributes.uv; for (let i = 0; i < suv.count; i++) suv.setXY(i, suv.getX(i) / 60, suv.getY(i) / 60);
  const rs = new THREE.Mesh(sg, [mat(P.kraft), corrugated()]); rs.rotation.y = Math.PI / 2; rs.position.x = 28; cab.add(rs);
  cab.add(at(box(W - 4, 6, 3, P.card, P.dim), 0, H - 10, 47.5));
  cab.add(at(box(W - 4, 3, 3, P.card, P.dim), 0, 8, 47.5));
  const holes = (c, w, h) => {
    c.fillStyle = P.card; c.fillRect(0, 0, w, h);
    c.fillStyle = P.charcoal; for (let y = 1.5; y < h - 1; y += 4.45) c.fillRect(w / 2 - .5, y, 1, 1.3);
  };
  [-26.5, 26.5].forEach(xr => {
    cab.add(at(box(3, H - 18, 3, P.card, P.dim), xr, 8, 46));
    cab.add(at(sheet(2.4, H - 18, 'rack-rail-holes', holes), xr, 8, 47.55));
    cab.add(at(box(3, H - 18, 3, P.card, P.dim), xr, 8, -45));
  });

  // ---- slots: units, two accelerator trays mid-height, a 1U switch on top ----
  const gap = 1.5, half = Math.floor(n / 2), S = n + 3;
  const fit = Math.min(1, (174 - S * gap - 6) / (n * 14 + 36));
  const hu = 14 * fit, ht = 18 * fit, hs = 6;
  const kinds = [];
  for (let i = 0; i < half; i++) kinds.push('unit');
  kinds.push('tray', 'tray');
  for (let i = half; i < n; i++) kinds.push('unit');
  kinds.push('switch');

  const lightGeo = new THREE.CylinderGeometry(.75, .75, .6, 12); lightGeo.rotateX(Math.PI / 2);
  const dark = flat(P.charcoal);
  const fr = Math.min(2.9, hu * .3);
  const fanGeo = new THREE.CircleGeometry(fr, 22);
  const fanTex = printed('rack-fan-blades', 10, 10, (c) => {
    c.fillStyle = P.charcoal; c.fillRect(0, 0, 10, 10);
    c.fillStyle = P.muted;
    for (let b = 0; b < 7; b++) {
      const a = b / 7 * Math.PI * 2;
      c.beginPath(); c.moveTo(5, 5); c.arc(5, 5, 4.7, a, a + .55);
      c.quadraticCurveTo(5 + Math.cos(a + .2) * 2.5, 5 + Math.sin(a + .2) * 2.5, 5, 5); c.fill();
    }
    c.fillStyle = P.grey; c.beginPath(); c.arc(5, 5, 1.3, 0, Math.PI * 2); c.fill();
    c.fillStyle = P.card; c.beginPath(); c.arc(5, 5, .45, 0, Math.PI * 2); c.fill();
  }, 24);
  const fanMat = new THREE.MeshLambertMaterial({ map: fanTex });
  const fh = Math.max(2, ht - 6.5);
  const finGeo = new THREE.BoxGeometry(.6, fh, 54); finGeo.translate(0, fh / 2, 0);

  const uw = 50, gx0 = 34, gw = uw - 37;
  const fanX = [gx0 + gw / 4 - uw / 2, gx0 + gw * 3 / 4 - uw / 2];

  const unitFront = printed(`rack-unit-${hu.toFixed(2)}`, uw, hu, (c, w, h) => {
    c.fillStyle = P.card; c.fillRect(0, 0, w, h);
    c.fillStyle = P.dim; c.fillRect(0, 0, 4, h); c.fillRect(w - 2, 0, 2, h);
    c.fillStyle = P.grey; [h * .12, h * .88].forEach(y => { c.beginPath(); c.arc(2, y, .55, 0, Math.PI * 2); c.fill(); });
    const bx = 5, bw = 28, cols = 6, rows = 2, g = .6, cw = (bw - g * (cols - 1)) / cols, rh = (h - 2.4 - g) / rows;
    for (let rr = 0; rr < rows; rr++) for (let cc = 0; cc < cols; cc++) {
      const x = bx + cc * (cw + g), y = 1.2 + rr * (rh + g);
      c.fillStyle = P.charcoal; c.fillRect(x, y, cw, rh);
      c.fillStyle = P.muted; c.fillRect(x + .5, y + rh - 1.5, cw - 1, .8);
      c.fillStyle = 'rgba(252,251,247,.28)'; for (let ly = y + .9; ly < y + rh - 2; ly += 1.1) c.fillRect(x + .5, ly, cw - 1, .25);
      c.fillStyle = P.grey; c.fillRect(x + cw - 1.2, y + .5, .6, .6);
    }
    c.fillStyle = P.dim; c.fillRect(gx0, 1, gw, h - 2);
    c.fillStyle = P.charcoal;
    for (let j = 0; j * 1.3 < h - 2; j++) for (let i = 0; i * 1.5 < gw; i++) {
      const x = gx0 + .75 + i * 1.5 + (j % 2) * .75, y = 1.6 + j * 1.3; if (x > gx0 + gw - .5) continue;
      c.beginPath(); c.arc(x, y, .45, 0, Math.PI * 2); c.fill();
    }
    c.strokeStyle = P.ink; c.lineWidth = .5;
    fanX.forEach(fx => { c.beginPath(); c.arc(fx + w / 2, h / 2, fr + .4, 0, Math.PI * 2); c.stroke(); });
    c.strokeStyle = P.pencil; c.lineWidth = .3; c.strokeRect(.15, .15, w - .3, h - .3);
  });
  const trayFront = printed(`rack-tray-${ht.toFixed(2)}`, uw, ht, (c, w, h) => {
    c.fillStyle = P.steel; c.fillRect(0, 0, w, h);
    c.fillStyle = P.charcoal;
    for (let j = 0; j * 1.6 < h; j++) for (let i = 0; i * 1.8 < w + 1; i++) {
      const x = i * 1.8 + (j % 2) * .9, y = j * 1.6 + .8;
      c.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + Math.PI / 6; c.lineTo(x + Math.cos(a) * .65, y + Math.sin(a) * .65); } c.fill();
    }
    c.fillStyle = P.steel; c.fillRect(0, 0, w, 1.2); c.fillRect(0, h - 1.2, w, 1.2); c.fillRect(0, 0, 5, h); c.fillRect(w - 5, 0, 5, h); c.fillRect(w / 2 - .5, 0, 1, h);
    c.fillStyle = P.card; c.fillRect(w / 2 - 4.5, h - 3.4, 9, 1.8);
    c.fillStyle = P.muted; c.fillRect(w / 2 - 3.5, h - 2.8, 7, .5);
    c.strokeStyle = P.pencil; c.lineWidth = .3; c.strokeRect(.15, .15, w - .3, h - .3);
  });
  const switchFront = printed('rack-switch', uw, hs, (c, w, h) => {
    c.fillStyle = P.dim; c.fillRect(0, 0, w, h);
    c.fillStyle = P.card; c.fillRect(0, 0, 4, h);
    for (let rr = 0; rr < 2; rr++) for (let i = 0; i < 14; i++) {
      const x = 6 + i * 2.6, y = .9 + rr * 2.3;
      c.fillStyle = P.charcoal; c.fillRect(x, y, 1.9, 1.7);
      c.fillStyle = P.grey; c.fillRect(x + .3, y + .3, 1.3, .35);
    }
    c.strokeStyle = P.pencil; c.lineWidth = .3; c.strokeRect(.15, .15, w - .3, h - .3);
  });
  const frontPlane = (tex, h) => {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(uw, h).translate(0, h / 2, 0), new THREE.MeshLambertMaterial({ map: tex }));
    f.position.z = 44.05; return f;
  };

  let nl = 0, nf = 0;
  const addLight = (g, lx, ly) => {
    const m = new THREE.Mesh(lightGeo, dark); m.position.set(lx, ly, 44.35);
    const lr = rng(nl * 13 + 7);
    m.name = 'rack-light-' + nl;
    m.userData = { idx: nl, rate: 9 + lr() * 9, ph: lr(), duty: .4 + lr() * .4, lit: lr() < .55 ? P.card : P.grey };
    nl++; g.add(m);
  };
  const slotData = [];
  let y = 10;
  kinds.forEach((kind, i) => {
    const g = new THREE.Group(), h = kind === 'unit' ? hu : kind === 'tray' ? ht : hs;
    if (kind === 'unit') {
      g.add(at(box(uw, h - .4, 80, P.card, P.dim), 0, 0, 4));
      g.add(at(box(uw - 4, .5, 70, P.dim), 0, h - .4, 2));
      g.add(frontPlane(unitFront, h));
      [.25, .5, .75].forEach(k => addLight(g, -23.2, h * k));
      fanX.forEach((fx, j) => {
        const m = new THREE.Mesh(fanGeo, fanMat); m.position.set(fx, h / 2, 44.25);
        m.name = 'rack-fan-' + nf; m.userData = { idx: nf, sp: 6 + ((i * 3 + j * 5) % 5) * .9 }; nf++;
        g.add(m);
      });
    } else if (kind === 'tray') {
      g.add(at(box(uw - 2, 1, 80, P.dim, P.landEdge), 0, 0, 4));
      [-24.5, 24.5].forEach(sx => g.add(at(box(1, h - 1, 80, P.steel, P.grey), sx, 0, 4)));
      g.add(at(box(46, .8, 74, P.charcoal, P.muted), 0, 1, 3));
      const fins = new THREE.InstancedMesh(finGeo, mat(P.steel), 28), mm = new THREE.Matrix4();
      [-17.5, -6, 6, 17.5].forEach((sx, si) => {
        g.add(at(box(10, 1.6, 56, P.grey, P.muted), sx, 1.8, 6));
        for (let f = 0; f < 7; f++) { mm.makeTranslation(sx - 4.2 + f * 1.4, 3.4, 6); fins.setMatrixAt(si * 7 + f, mm); }
        g.add(at(box(6, 2.4, 4, P.charcoal), sx, 1.8, -30));
      });
      fins.instanceMatrix.needsUpdate = true; g.add(fins);
      g.add(frontPlane(trayFront, h));
      [-22.2, 22.2].forEach(hx => g.add(at(box(1.2, h * .7, 1.6, P.charcoal), hx, h * .15, 45)));
      addLight(g, 18, h * .82); addLight(g, 15.6, h * .82);
    } else {
      g.add(at(box(uw, h - .3, 76, P.card, P.dim), 0, 0, 6));
      g.add(frontPlane(switchFront, h));
      [0, 1, 2, 3].forEach(k => addLight(g, -23.5 + (k % 2) * 1.8, h * (k < 2 ? .3 : .7)));
    }
    hand(g, 40 + i, .25);
    g.name = 'rack-slot-' + i;
    g.userData = { idx: i, y, h, kind };
    g.position.set(0, y, 0); body.add(g);
    slotData.push({ y, h, kind });
    y += h + gap;
  });

  // ---- bundled charcoal cabling down the back ----
  const wires = new THREE.Group(); wires.name = 'rack-wires'; body.add(wires);
  const tidy = (m, name, idx) => { m.name = name; m.userData = { idx, count: m.userData.count }; return m; };
  for (let j = 0; j < 5; j++) {
    const cr = rng(90 + j), x0 = 14 + (j % 3) * 2.1 + (j > 2 ? 1 : 0), z0 = -41.5 + (j > 2 ? 2 : 0), pts = [[x0, 184, z0 + 3]];
    for (let yy = 170; yy > 14; yy -= 26) pts.push([x0 + (cr() - .5) * .8, yy, z0 + (cr() - .5) * .6]);
    pts.push([x0, 11, z0 - 1], [x0 + 1, 8.5, z0 - 6]);
    wires.add(tidy(yarn(pts, 1.0, P.charcoal, 0), 'rack-cable-' + j, j));
  }
  let li = 0;
  slotData.forEach((s, i) => {
    if (s.kind === 'switch') return;
    const ly = s.y + s.h * .5, lx = 6 - (i % 3) * 7;
    wires.add(tidy(yarn([[lx, ly, -36.3], [11, ly - 1, -39.5], [15.5, ly - 3, -41]], .5, P.charcoal, .4), 'rack-lead-' + li, li));
    li++;
  });
  let ti = 0;
  for (let ty = 40; ty < 180; ty += 42) {
    const t = at(box(9, 1.4, 5.5, P.card, P.dim), 17, ty, -40.5); t.name = 'rack-tie-' + ti; t.userData = { idx: ti }; ti++; wires.add(t);
  }

  root.userData = { rack: true, units: n };
  return root;
}

// finds the parts by name once per object (kept on the object itself, not enumerable, so a clone finds its own)
function __rackParts(obj) {
  let c = obj.__rackParts;
  if (c && c.body && c.body.parent === obj) return c;
  c = { body: null, cab: null, slots: [], cables: [], leads: [], ties: [], lights: [], fans: [] };
  obj.traverse(o => {
    const nm = o.name || '';
    if (nm === 'rack-body') c.body = o;
    else if (nm === 'rack-cab') c.cab = o;
    else if (nm.startsWith('rack-slot-')) c.slots.push(o);
    else if (nm.startsWith('rack-cable-')) c.cables.push(o);
    else if (nm.startsWith('rack-lead-')) c.leads.push(o);
    else if (nm.startsWith('rack-tie-')) c.ties.push(o);
    else if (nm.startsWith('rack-light-')) c.lights.push(o);
    else if (nm.startsWith('rack-fan-')) c.fans.push(o);
  });
  const byIdx = (a, b) => (a.userData.idx || 0) - (b.userData.idx || 0);
  ['slots', 'cables', 'leads', 'ties', 'lights', 'fans'].forEach(k => c[k].sort(byIdx));
  c.lit = { [P.card]: flat(P.card), [P.grey]: flat(P.grey) };
  c.dark = flat(P.charcoal);
  try { Object.defineProperty(obj, '__rackParts', { value: c, writable: true, configurable: true, enumerable: false }); } catch (e) { /* keep going */ }
  return c;
}

function update(obj, p, ch, x) {
  if (!obj) return;
  const u = __rackParts(obj);
  if (!u.body) return;
  const c0 = ch || {};
  const inn = c0.in ?? 1, b = c0.build ?? 1, run = c0.run ?? 0;
  const cl = v => Math.max(0, Math.min(1, v));
  rise(u.body, inn);
  if (u.cab) rise(u.cab, b / .15);

  // units slide in along z, one after another, bottom up
  const t = (b - .15) / .59, S = Math.max(1, u.slots.length);
  u.slots.forEach((g, i) => {
    const k = cl(t * S - i), sy = g.userData.y || 0;
    g.visible = k > 0;
    slide(g, k, [0, 0, -130], [0, sy, 130]);
  });

  // cables draw down the back, then the leads, then the ties
  const kc = (b - .74) / .14, NL = Math.max(1, u.leads.length);
  const show = (m, k) => {
    const cnt = m.userData.count || 0, nn = Math.floor(cnt * cl(k) / 6) * 6;
    if (m.geometry) m.geometry.setDrawRange(0, nn);
    m.visible = nn > 0;
  };
  u.cables.forEach((m, j) => show(m, kc * 1.3 - j * .075));
  u.leads.forEach((m, j) => show(m, ((kc - .6) / .4) * 2 - j / NL));
  u.ties.forEach(m => { m.visible = kc > .9; });

  // lights pop on, then blink in uneven sequence while run turns; dark when still
  const kl = (b - .88) / .12, L = u.lights.length, st = 6;
  u.lights.forEach((m, i) => {
    const d = m.userData;
    pop(m, kl * (L / st + 1) - i / st);
    const ph = ((run * (d.rate || 10) + (d.ph || 0)) % 1 + 1) % 1;
    m.material = run > 0 && ph < (d.duty ?? .5) ? (u.lit[d.lit] || u.lit[P.card]) : u.dark;
  });

  // fans turn slowly with run
  u.fans.forEach(m => { m.rotation.z = -run * Math.PI * 2 * (m.userData.sp || 6); });
}
