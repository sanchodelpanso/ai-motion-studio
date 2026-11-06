// The reader (die level, 1 unit = 1 µm): a small, chunky toy robot about 40 tall, standing on the floor. Its feet, legs,
// body and stubby arms are light grey blocks with darker sides, faced with rows of tiny cream bit tiles printed 1 and 0
// like a move strip. Its rounded charcoal-violet head carries one round lens eye, quiet grey when idle.
// The whole robot turns to face params.look.
// in: the robot rises out of the floor, and its tiles light briefly from bottom to top.
// read: between whole values the eye glows orange and a faint thin beam sweeps along the line across params.span
// (fraction 0 → 0.7). Then the bit tiles flicker orange in rows, bottom to top. At whole values the eye dims and the
// beam fades.

// A panel of bit tiles in the x-y plane, facing +z, its back on z = 0. It holds solid cream tiles with their digits
// printed on, and one orange overlay per row, shown while that row is lit. Returns {group, rows: [{mesh, y}], w, h}
function readerTiles(cols, rows, seed) {
  const T = 2.2, G = .6, w = cols * T + (cols - 1) * G, h = rows * T + (rows - 1) * G, g = new THREE.Group(), r = rng(seed);
  const bits = []; for (let i = 0; i < cols * rows; i++) bits.push(r() < .5 ? '1' : '0');
  const draw = (fill, ink) => (c) => {
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `700 ${T * .74}px "JetBrains Mono", Menlo, Consolas, monospace`;
    for (let rr = 0; rr < rows; rr++) for (let cc = 0; cc < cols; cc++) {
      const x = cc * (T + G), y = h - rr * (T + G) - T;
      c.fillStyle = fill; c.fillRect(x + .02, y + .02, T - .04, T - .04);
      c.fillStyle = ink; c.fillText(bits[rr * cols + cc], x + T / 2, y + T / 2 + T * .04);
    }
  };
  const tg = __shared(`readerTile${T}`, () => { const b = new THREE.BoxGeometry(T, T, .4); b.translate(0, 0, .2); return b; });
  const im = new THREE.InstancedMesh(tg, mat(P.latch), cols * rows), m = new THREE.Matrix4();
  for (let rr = 0; rr < rows; rr++) for (let cc = 0; cc < cols; cc++)
    im.setMatrixAt(rr * cols + cc, m.makeTranslation(-w / 2 + cc * (T + G) + T / 2, -h / 2 + rr * (T + G) + T / 2, 0));
  g.add(im);
  const print = surface(w, h, `readerTiles-${cols}x${rows}-${seed}`, draw(P.latch, P.ink), 28);
  print.rotation.x = Math.PI / 2; print.position.z = .42; print.castShadow = false; g.add(print);
  const hotSurf = surface(w, h, `readerTilesHot-${cols}x${rows}-${seed}`, draw(P.signal, P.ink), 28);
  const hot = new THREE.MeshBasicMaterial({ map: hotSurf.material.map, transparent: true, fog: false, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const out = [];
  for (let rr = 0; rr < rows; rr++) {
    const pg = new THREE.PlaneGeometry(w, T), v0 = rr * (T + G) / h, v1 = v0 + T / h;
    pg.setAttribute('uv', new THREE.Float32BufferAttribute([0, v1, 1, v1, 0, v0, 1, v0], 2));
    const pm = new THREE.Mesh(pg, hot), y = -h / 2 + rr * (T + G) + T / 2;
    pm.position.set(0, y, .46); pm.visible = false; pm.userData.flat = true; pm.castShadow = false;
    g.add(pm); out.push({ mesh: pm, y });
  }
  return { group: g, rows: out, w, h };
}

function build(p, x) {
  const look = p.look || [0, 30, -100];
  const g = new THREE.Group(), rig = new THREE.Group(), head = new THREE.Group();
  rig.rotation.y = Math.atan2(look[0], look[2]);
  g.add(rig);

  for (const sx of [-1, 1]) {
    rig.add(at(rbox(8, 2.5, 12, P.grey, { r: 1.6, bevel: .5, side: P.greyDark }), sx * 5.5, 0, .8));
    rig.add(at(rbox(7, 7.6, 9, P.light, { r: 1.2, bevel: .4, side: P.whiteSide }), sx * 5.5, 2.4, 0));
  }
  rig.add(at(rbox(16, 15, 14, P.light, { r: 2, bevel: .8, side: P.whiteSide }), 0, 10, 0));
  rig.add(at(rbox(14, 1, 12, P.grey, { r: 1.5, side: P.greyDark }), 0, 9.6, 0));
  const arms = [];
  for (const sx of [-1, 1]) {
    const arm = new THREE.Group();
    arm.add(at(rbox(4, 9, 5, P.light, { r: 1, bevel: .4, side: P.whiteSide }), 0, -9.5, 0));
    arm.add(at(rbox(4.6, 3, 5.6, P.grey, { r: 1.2, bevel: .5, side: P.greyDark }), 0, -11.5, 0));
    arm.position.set(sx * 10, 23, 0);
    rig.add(arm); arms.push(arm);
  }
  rig.add(at(cyl(3, 1.8, P.boardSide, 12), 0, 25, 0));
  head.add(rbox(15, 11, 13, P.board, { r: 3.5, bevel: 2, side: P.boardSide }));
  head.add(at(cyl(.55, 3, P.boardSide, 8), 0, 11, -1));
  head.add(at(new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 8), mat(P.grey)), 0, 14.2, -1));
  for (const sx of [-1, 1]) { const s = cyl(1.6, 1, P.boardSide, 12); s.rotation.z = Math.PI / 2; s.position.set(sx * 7.4, 5.5, 0); head.add(s); }
  const EY = 5.2, EZ = 6.5;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.3, 1, 20), mat(P.black)); rim.rotation.x = Math.PI / 2; rim.position.set(0, EY, EZ + .4);
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 1.1, 20), mat(P.greyDark)); lens.rotation.x = Math.PI / 2; lens.position.set(0, EY, EZ + .55);
  const shine = new THREE.Mesh(new THREE.CircleGeometry(.6, 10), mat(P.grey)); shine.position.set(-.9, EY + .9, EZ + 1.12);
  const eyeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(P.signal), transparent: true, opacity: 0, fog: false, depthWrite: false });
  const coreMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(P.signalHot), transparent: true, opacity: 0, fog: false, depthWrite: false });
  const eyeGlow = new THREE.Mesh(new THREE.CircleGeometry(2.6, 20), eyeMat); eyeGlow.position.set(0, EY, EZ + 1.15);
  const eyeCore = new THREE.Mesh(new THREE.CircleGeometry(1.1, 16), coreMat); eyeCore.position.set(0, EY, EZ + 1.2);
  for (const m of [eyeGlow, eyeCore]) { m.userData.flat = true; m.castShadow = false; m.visible = false; }
  head.add(rim, lens, shine, eyeGlow, eyeCore);
  head.position.y = 26.5;
  rig.add(head);

  const rows = [];
  const place = (panel, px, py, pz, turn) => {
    at(panel.group, px, py, pz, turn); rig.add(panel.group);
    for (const r of panel.rows) rows.push({ mesh: r.mesh, y: py + r.y });
  };
  place(readerTiles(5, 4, 11), 0, 17.5, 7, 0);
  place(readerTiles(5, 4, 23), 0, 17.5, -7, Math.PI);
  place(readerTiles(2, 2, 37), -5.5, 6.2, 4.5, 0);
  place(readerTiles(2, 2, 41), 5.5, 6.2, 4.5, 0);
  let lo = Infinity, hi = -Infinity;
  for (const r of rows) { lo = Math.min(lo, r.y); hi = Math.max(hi, r.y); }
  for (const r of rows) r.h = (r.y - lo) / Math.max(1, hi - lo);

  const beam = new THREE.Group();
  const coreBeamMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(P.signal), transparent: true, opacity: 0, fog: false, depthWrite: false });
  const haloBeamMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(P.signal), transparent: true, opacity: 0, fog: false, depthWrite: false });
  const spotMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(P.signalHot), transparent: true, opacity: 0, fog: false, depthWrite: false });
  const spotHaloMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(P.signal), transparent: true, opacity: 0, fog: false, depthWrite: false });
  const beamCore = new THREE.Mesh(new THREE.CylinderGeometry(.28, .28, 1, 8), coreBeamMat);
  const beamHalo = new THREE.Mesh(new THREE.CylinderGeometry(.9, .9, 1, 10), haloBeamMat);
  const spot = new THREE.Mesh(new THREE.SphereGeometry(1.3, 12, 8), spotMat);
  const spotHalo = new THREE.Mesh(new THREE.SphereGeometry(3, 14, 10), spotHaloMat);
  for (const m of [beamCore, beamHalo, spot, spotHalo]) { m.userData.flat = true; m.castShadow = false; m.receiveShadow = false; m.position.set(0, 30, 0); m.scale.set(.01, .01, .01); beam.add(m); }
  beam.visible = false;
  g.add(beam);

  g.userData = {
    rig, head, arms, rows, eyeGlow, eyeCore, eyeMat, coreMat, beam, beamCore, beamHalo, spot, spotHalo,
    coreBeamMat, haloBeamMat, spotMat, spotHaloMat, EY, EZ,
    v: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0),
  };
  return g;
}

function update(obj, p, ch, x) {
  const u = obj.userData, t = (x && x.t) || 0;
  const look = p.look || [0, 30, -100], span = p.span ?? 110;
  const inK = ch.in ?? 1, e = ease(inK);
  u.rig.visible = e > .001;
  const drop = -(1 - e) * 44;
  u.rig.position.y = drop;

  const bob = Math.sin(t * 1.3) * .25;
  u.head.position.y = 26.5 + bob;
  u.arms[0].rotation.x = Math.sin(t * 1.1) * .04;
  u.arms[1].rotation.x = -Math.sin(t * 1.1) * .04;

  const rd = ch.read || 0, f = rd - Math.floor(rd), active = e > .001 && rd > 0 && f > 1e-4;
  const eyeK = active ? Math.max(0, Math.min(1, f / .05, (1 - f) / .1)) : 0;
  u.eyeMat.opacity = eyeK; u.coreMat.opacity = eyeK * .9;
  u.eyeGlow.visible = u.eyeCore.visible = eyeK > .01;

  const beamK = active ? Math.max(0, Math.min(1, f / .06, (1 - f) / .25)) : 0;
  u.beam.visible = beamK > .01;
  if (u.beam.visible) {
    const yaw = u.rig.rotation.y, ey = drop + 26.5 + bob + u.EY, ez = u.EZ + 1.2;
    const ex = Math.sin(yaw) * ez, ezz = Math.cos(yaw) * ez;
    const hl = Math.hypot(look[0], look[2]) || 1, rx = -look[2] / hl, rz = look[0] / hl;
    const off = (eio(f / .7) - .5) * span;
    const sx = look[0] + rx * off, sy = look[1], sz = look[2] + rz * off;
    const v = u.v.set(sx - ex, sy - ey, sz - ezz), L = Math.max(.01, v.length());
    v.divideScalar(L);
    for (const m of [u.beamCore, u.beamHalo]) {
      m.position.set((ex + sx) / 2, (ey + sy) / 2, (ezz + sz) / 2);
      m.quaternion.setFromUnitVectors(u.up, v);
      m.scale.set(1, L, 1);
    }
    u.spot.position.set(sx, sy, sz); u.spotHalo.position.set(sx, sy, sz);
    u.spot.scale.set(1, 1, 1); u.spotHalo.scale.set(1, 1, 1);
    u.coreBeamMat.opacity = .45 * beamK; u.haloBeamMat.opacity = .1 * beamK;
    u.spotMat.opacity = .85 * beamK; u.spotHaloMat.opacity = .22 * beamK;
  } else {
    // when hidden, fold the beam back into the head so it adds nothing to the robot's bounds
    for (const m of [u.beamCore, u.beamHalo, u.spot, u.spotHalo]) { m.position.set(0, 30, 0); m.quaternion.identity(); m.scale.set(.01, .01, .01); }
    u.coreBeamMat.opacity = u.haloBeamMat.opacity = u.spotMat.opacity = u.spotHaloMat.opacity = 0;
  }

  const sIn = inK > 0 && inK < 1 ? (inK - .3) / .55 : -9;
  const sRd = active && f > .7 ? (f - .7) / .3 * 1.3 - .15 : -9;
  for (const r of u.rows) {
    r.mesh.visible = u.rig.visible && (Math.abs(sIn - r.h) < .12 || Math.abs(sRd - r.h) < .12);
  }
}
