// amount-bar-3d: an amount as a cardboard column to scale. The solid part (fill) is kraft (or calm / fail card) from the foot up;
// the unfilled part is only its twelve edges as thin charcoal card strips (solid or cut into dashes), on a faint warm-grey
// floor plate, with a white card strip of letter tiles at its foot.
function __hash(s) { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h) || 7; }
function __clamp(k) { return Math.max(0, Math.min(1, k)); }
function __smooth(k) { const e = __clamp(k); return e * e * (3 - 2 * e); }
function __segs(L, dashed) {
  const out = [], on = dashed ? 8 : 10, off = dashed ? 5 : 0;
  for (let s = 0; s < L; s += on + off) out.push([s, Math.min(L, s + on)]);
  return out;
}

function build(p, x) {
  const H = Math.max(1, p.height ?? 120), W = Math.max(1, p.width ?? 60), D = Math.max(1, p.depth ?? 60);
  const fill = __clamp(p.fill ?? 1), dashed = p.outline === 'dashed';
  const face = p.color === 'fail' ? P.fail : p.color === 'calm' ? P.calm : P.kraft;
  const seed = __hash((p.label || '') + '|' + (p.figure || ''));
  const g = new THREE.Group();

  // the squeezable column body: floor plate and solid part
  const col = new THREE.Group(); g.add(col);
  const plate = cardFlat(W + 6, D + 6, .4, P.dim); col.add(plate);
  const solid = kraftTower(W, H, D, { face }); solid.position.y = .4; col.add(solid);

  // edge strips
  const geo = new THREE.BoxGeometry(1, 1, 1), sm = flat(P.charcoal);
  const hx = W / 2 + .3, hz = D / 2 + .3;
  const strip = () => { const m = new THREE.Mesh(geo, sm); m.visible = false; g.add(m); return m; };
  const verts = [];
  const Lmax = H * 1.5 + 14;
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([cx, cz]) => {
    __segs(Lmax, dashed).forEach(([s0, s1]) => verts.push({ m: strip(), cx, cz, s0, s1 }));
  });
  const edges = [
    { axis: 'x', dir: 1, fixed: -1, L: 2 * hx },
    { axis: 'z', dir: 1, fixed: 1, L: 2 * hz },
    { axis: 'x', dir: -1, fixed: 1, L: 2 * hx },
    { axis: 'z', dir: -1, fixed: -1, L: 2 * hz },
  ];
  const rings = { bottom: [], top: [] };
  ['bottom', 'top'].forEach(ring => edges.forEach((e, ei) => {
    __segs(e.L, dashed).forEach(([s0, s1]) => rings[ring].push({ m: strip(), e, s0, s1 }));
  }));

  // the foot: a white card strip with the label and figure in letter tiles
  const foot = new THREE.Group(); g.add(foot);
  const lab = String(p.label || ''), fig = String(p.figure || '');
  const tiles = [];
  let stripMesh = null;
  if (lab.trim() || fig.trim()) {
    const lw = lab ? word(lab, 10, { seed: seed % 997 + 1 }) : null;
    const fw = fig ? word(fig, 16, { seed: seed % 991 + 3 }) : null;
    const a = lw ? lw.width : 0, b = fw ? fw.width : 0, gap = a && b ? 6 : 0, total = a + gap + b;
    const sw = Math.max(W * .8, total + 10), zc = D / 2 + 13;
    stripMesh = cardFlat(sw, 16, .5, P.card); stripMesh.position.z = zc; foot.add(stripMesh);
    if (lw) { lw.group.position.set(-total / 2 + a / 2, .5, zc + 1); foot.add(lw.group); tiles.push(...lw.tiles); }
    if (fw) { fw.group.position.set(total / 2 - b / 2, .5, zc + 1); foot.add(fw.group); tiles.push(...fw.tiles); }
  }

  g.userData = { H, W, D, fill, hx, hz, col, plate, solid, verts, rings, foot, tiles, tileRot: tiles.map(t => t.rotation.z) };
  return g;
}

function update(obj, p, ch, x) {
  const u = obj.userData, t = (x && x.t) || 0;
  const inK = ch.in ?? 1, thin = __smooth(ch.thin ?? 0), riseK = ch.rise ?? 1, growK = ch.grow ?? 0;
  const sx = 1 - .9 * thin;
  u.col.scale.x = sx;

  // the foot settles first
  const footK = __clamp(inK / .3);
  settle(u.plate, footK, 20);
  settle(u.foot, footK, 30);
  u.tiles.forEach((tile, i) => { tile.rotation.z = u.tileRot[i] + Math.sin(t * 1.3 + i * 1.7) * .006; });

  // heights
  const drawK = __clamp((inK - .3) / .7);
  const top = u.H * (1 + .5 * ease(growK)) * ease(riseK);
  const hd = top * ease(drawK / .78);
  const st = u.fill * top;
  const showSolid = Math.min(st, hd);
  u.solid.visible = showSolid > .05;
  u.solid.scale.y = Math.max(.001, showSolid / u.H);

  const outline = u.fill < .999 && top > .5 && inK > .3;
  const bowA = thin * Math.min(4, u.W * .05), span = Math.max(.01, top - st);

  // vertical edges, drawn upward from the solid's top
  u.verts.forEach(v => {
    const a = Math.max(v.s0, st), b = Math.min(v.s1, hd);
    if (!outline || b - a < .05) { v.m.visible = false; return; }
    const y = (a + b) / 2, k = __clamp((y - st) / span);
    const bow = bowA * Math.sin(Math.PI * k), slope = bowA * Math.PI / span * Math.cos(Math.PI * k);
    v.m.visible = true;
    v.m.position.set(v.cx * (u.hx * sx + bow), .4 + y, v.cz * u.hz);
    v.m.scale.set(1, b - a, 1);
    v.m.rotation.z = -Math.atan(v.cx * slope);
  });

  // rings: the bottom one where the solid ends, the top rim closing last with a short overshoot
  const rK = __clamp((drawK - .7) / .3);
  const kb = __clamp((hd - st) / 20), kt = ease(rK);
  const bump = (popEase(rK) - ease(rK)) * 6;
  const ringDraw = (list, k, y) => list.forEach(s => {
    const e = s.e, b = Math.min(s.s1, k * e.L), a = s.s0;
    if (!outline || k <= 0 || b - a < .05) { s.m.visible = false; return; }
    s.m.visible = true;
    const along = (a + b) / 2, len = b - a;
    if (e.axis === 'x') {
      s.m.position.set((-e.dir * u.hx + e.dir * along) * sx, y, e.fixed * u.hz);
      s.m.scale.set(Math.max(.05, len * sx), 1, 1);
    } else {
      s.m.position.set(e.fixed * u.hx * sx, y, -e.dir * u.hz + e.dir * along);
      s.m.scale.set(1, 1, len);
    }
  });
  ringDraw(u.rings.bottom, kb, .4 + st + .5);
  ringDraw(u.rings.top, kt, .4 + top - .5 + bump);
}
