// The room's shell: chevron oak parquet, limewash plaster walls 20 cm thick with a shadow-gap skirting, a smooth white
// ceiling with small recessed downlights in a loose grid, a shallow bulkhead over the doors for the curtain track, and
// two tall black-steel glass doors (back wall between backDoor x0..x1, right wall between rightDoor z0..z1), each with
// one thin mullion and a black lever, the sunlit garden 80 cm outside each on a pale terrace.
// Interior x −width/2..width/2, z −depth/2..depth/2, floor at y = 0. No channels: it is always whole.
function build(p, x) {
  const W = +p.width || 900, D = +p.depth || 660, H = +p.height || 280, T = 20;
  const DH = Math.min(H - 20, +p.doorHeight || 240);
  const g = new THREE.Group();
  const pm = plasterMat(P.plaster), skMat = plasterMat(P.plasterDeep), gapMat = paperMat(P.ink);

  const span = (v, def, len) => {
    const a = Array.isArray(v) && v.length >= 2 ? v.map(Number) : def;
    let s = Math.min(a[0], a[1]), e = Math.max(a[0], a[1]);
    s = Math.max(s, -len / 2 + 10); e = Math.min(e, len / 2 - 10);
    return e - s > 30 ? [s, e] : null;
  };
  const bd = span(p.backDoor, [165, 405], W), rd = span(p.rightDoor, [-305, -170], D);

  // a black steel door frame in a wall's local frame (wall along x, inside toward +z, wall body z −T..0)
  const frame = (a, b) => {
    const f = new THREE.Group(), ow = b - a, c = (a + b) / 2, ft = 5, fd = 6, z = -13, mw = 3.5;
    const part = (ww, hh, px, py) => { const m = box(ww, hh, fd, steel); m.position.set(px, py, z); f.add(m); };
    part(ft, DH, a + ft / 2, 0); part(ft, DH, b - ft / 2, 0);
    part(ow, ft, c, DH - ft); part(ow, 3, c, 0);
    part(mw, DH - ft - 3, c, 3);
    const pw = (ow - 2 * ft - mw) / 2;
    for (const s of [-1, 1]) {
      const gl = box(pw, DH - ft - 3, .6, glassMat()); gl.position.set(c + s * (mw / 2 + pw / 2), 3, z); gl.userData.flat = true; f.add(gl);
    }
    // the lever, on the right sash beside the mullion
    const lx = c + mw / 2 + 4, face = z + fd / 2;
    const plate = box(2.4, 15, 1.2, steel); plate.position.set(lx, 94, face + .6); f.add(plate);
    const lever = rod([[0, 0, 0], [0, 0, 4.5], [11, -1, 5]], .9, steel); lever.position.set(lx, 102, face + 1.2); f.add(lever);
    return f;
  };

  // a wall in its local frame from x = from to x = to, its skirting kept to the room's inside [inA, inB]
  const wall = (from, to, inA, inB, op) => {
    const grp = new THREE.Group();
    const solid = (a, b) => { if (b - a < .5) return; const m = box(b - a, H, T, pm); m.position.set((a + b) / 2, 0, -T / 2); grp.add(m); };
    const skirt = (a, b) => {
      a = Math.max(a, inA); b = Math.min(b, inB); if (b - a < 1) return;
      const board = box(b - a, 9, 1.2, skMat); board.position.set((a + b) / 2, 0, .6); grp.add(board);
      const gap = box(b - a, 1.2, .5, gapMat); gap.position.set((a + b) / 2, 9, .25); grp.add(gap);
    };
    if (op) {
      solid(from, op[0]); solid(op[1], to);
      const l = box(op[1] - op[0], H - DH, T, pm); l.position.set((op[0] + op[1]) / 2, DH, -T / 2); grp.add(l);
      skirt(from, op[0]); skirt(op[1], to);
      grp.add(frame(op[0], op[1]));
    } else { solid(from, to); skirt(from, to); }
    return grp;
  };

  // outside an opening: a pale terrace and the out-of-focus garden 80 cm beyond the wall
  const outside = (from, to) => {
    const grp = new THREE.Group(), len = to - from, cx = (from + to) / 2;
    const terrace = box(len, 3, 80, ceramic(P.clay)); terrace.position.set(cx, -3, -T - 40); grp.add(terrace);
    const gd = garden(Math.round(len), 540); gd.position.set(cx, -30, -T - 80); grp.add(gd);
    return grp;
  };

  // back wall (−z): spans the corners
  const back = new THREE.Group(); back.position.set(0, 0, -D / 2);
  back.add(wall(-W / 2 - T, W / 2 + T, -W / 2, W / 2, bd));
  if (bd) back.add(outside(-W / 2 - 400, W / 2 + T + 80));
  g.add(back);

  // right wall (+x): local x is world z, inside toward −x
  const right = new THREE.Group(); right.position.set(W / 2, 0, 0); right.rotation.y = -Math.PI / 2;
  right.add(wall(-D / 2, D / 2 + T, -D / 2, D / 2, rd));
  if (rd) right.add(outside(-D / 2 - T - 80, D / 2 + 400));
  g.add(right);

  // left wall (−x): local x is −world z
  const left = new THREE.Group(); left.position.set(-W / 2, 0, 0); left.rotation.y = Math.PI / 2;
  left.add(wall(-D / 2 - T, D / 2, -D / 2, D / 2, null));
  g.add(left);

  // front wall (+z): a plaster face seen only from inside, so a camera behind it still sees in
  const front = new THREE.Group(); front.position.set(0, 0, D / 2); front.rotation.y = Math.PI;
  const fg = cmUV(new THREE.PlaneGeometry(W, H), W, H);
  const fp = new THREE.Mesh(fg, pm); fp.position.set(0, H / 2, 0); front.add(fp);
  const fb = box(W, 9, 1.2, skMat); fb.position.set(0, 0, .6); front.add(fb);
  const fgap = box(W, 1.2, .5, gapMat); fgap.position.set(0, 9, .25); front.add(fgap);
  g.add(front);

  // floor and ceiling, past the walls so no light leaks at the corners
  const floorHoney = cached('roomFloorHoney', () => { const t = tiled(chevronTex(), 170, 170); return new THREE.MeshStandardMaterial({ map: t, color: '#d2c3a2', roughness: .55, bumpMap: t, bumpScale: .5 }); });
  const floor = box(W + 2 * T, 4, D + 2 * T, floorHoney); floor.position.y = -4; g.add(floor);
  const ceiling = box(W + 2 * T, 6, D + 2 * T, ceilingMat()); ceiling.position.y = H; g.add(ceiling);

  // the bulkhead over the doors, with a slim dark curtain track beneath
  const bulk = (holder, a, b) => {
    if (b - a < 10) return;
    // no bulkhead: only a thin black track flush under the ceiling, where the curtains hang
    const tr = box(b - a - 4, 1.4, 3, steel); tr.position.set((a + b) / 2, H - 1.4, 13); holder.add(tr);
  };
  if (bd) bulk(back, Math.max(-W / 2, bd[0] - 105), W / 2 - (rd ? 24 : 0));
  if (rd) bulk(right, -D / 2, Math.min(D / 2, rd[1] + 100));

  // recessed downlights in a loose grid, clear of the bulkhead
  const r = rng(Math.round(W * 7 + D * 3 + H));
  const nx = Math.max(2, Math.round((W - 260) / 230) + 1), nz = Math.max(2, Math.round((D - 240) / 210) + 1);
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
    const px = -W / 2 + 130 + i * (W - 260) / (nx - 1) + (r() - .5) * 36;
    const pz = -D / 2 + 120 + k * (D - 240) / (nz - 1) + (r() - .5) * 36;
    if (pz < -D / 2 + 45 || px > W / 2 - 45) continue;
    const trim = cyl(5, .3, ceramic(P.ceiling), 24); trim.position.set(px, H - .3, pz); g.add(trim);
    const hole = cyl(3.4, .4, gapMat, 24); hole.position.set(px, H - .45, pz); g.add(hole);
  }

  return g;
}

function update(obj, p, ch, x) {
  obj.visible = true;
}
