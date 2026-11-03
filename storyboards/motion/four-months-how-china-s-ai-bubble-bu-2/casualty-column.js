// casualty-column: one group of the crash's casualties as a tall column of stacked cut-card cells in a white card sleeve,
// a foot strip with the label in letter tiles, and the loss figure standing on what remains once it lands.
function build(p, x) {
  const n = Math.max(1, Math.round(p.cells ?? 20)), PITCH = 8, CH = 7, H = n * PITCH;
  const seed = [...String(p.label || 'col')].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7);
  const r = rng(seed);
  const g = new THREE.Group();

  // the body: sleeve + stack + figure, stands up out of the board as one
  const body = new THREE.Group(); g.add(body);

  // sleeve: back and two sides, open at the front, always at the column's peak height
  const back = card(40, H, .6, P.card); back.position.z = -19.7; body.add(back);
  [-1, 1].forEach(sd => { const s = card(40, H, .6, P.card); s.rotation.y = Math.PI / 2; s.position.x = sd * 19.7; body.add(s); });

  // the stack of cells
  const stack = new THREE.Group(); body.add(stack);
  const col = p.color || 'kraft';
  const proto = col === 'fail' ? box(36, CH, 36, P.fail, P.failDeep) : col === 'calm' ? box(36, CH, 36, P.calm, P.calmDeep) : kraft(36, CH, 36);
  const half = Math.max(1, Math.floor(n / 2)), yb = half * PITCH;
  const blockPivot = new THREE.Group(); blockPivot.position.set(0, yb, -18); stack.add(blockPivot);
  const cells = [];
  for (let i = 0; i < n; i++) {
    const piv = new THREE.Group(), m = proto.clone();
    m.position.y = -CH / 2; hand(m, seed + i * 13, .35); piv.add(m);
    const inBlock = n > 1 && i >= half, parent = inBlock ? blockPivot : stack;
    const oy = inBlock ? yb : 0, oz = inBlock ? -18 : 0, y = i * PITCH + CH / 2;
    piv.position.set(0, y - oy, -oz); parent.add(piv);
    cells.push({ piv, y, oy, oz, jx: (r() - .5) * 10, jz: (r() - .5) * 8 });
  }

  // the cut: a crisp charcoal line over the pale card core, in the gap at mid-height
  const coreG = new THREE.BoxGeometry(37, 1, .3); coreG.translate(18.5, 0, 0);
  const core = new THREE.Mesh(coreG, mat(P.card)); core.position.set(-18.5, yb - .5, 18.15); stack.add(core);
  const lineG = new THREE.BoxGeometry(37, .45, .4); lineG.translate(18.5, 0, 0);
  const line = new THREE.Mesh(lineG, flat(P.ink)); line.position.set(-18.5, yb - .5, 18.35); stack.add(line);
  core.visible = line.visible = false;

  // the figure: tiles that stand on what remains
  let fig = null, figTiles = [], figRot = [], figSc = 1;
  if (p.figure) {
    const fail = col === 'fail';
    const wd = word(p.figure, 14, { paper: fail ? P.fail : P.card, ink: fail ? P.card : P.ink, seed: seed % 97 + 5 });
    fig = wd.group; figSc = Math.min(1, 37 / wd.width); fig.scale.setScalar(figSc);
    fig.position.set(0, 0, 3); body.add(fig);
    figTiles = wd.tiles; figRot = wd.tiles.map(t => t.rotation.z);
    fig.visible = false;
  }

  // foot strip with the label tiles
  const lw = p.label ? word(p.label, 10, { seed: seed % 89 + 3 }) : null;
  const lsx = lw ? Math.min(1, 40 / lw.width) : 1;
  const W = Math.max(44, lw ? lw.width * lsx + 6 : 44);
  const strip = card(W, 13, .6, P.card); strip.position.z = 22.5; g.add(strip);
  let labelTiles = [];
  if (lw) { lw.group.position.set(0, 1.5, 23.2); lw.group.scale.x = lsx; g.add(lw.group); labelTiles = lw.tiles; }

  g.userData = { n, H, PITCH, CH, half, yb, body, stack, blockPivot, cells, core, line, fig, figTiles, figRot, figSc, strip, labelTiles,
    remain: Math.max(1, Math.round(n * 3 / 20)) };
  return g;
}

function update(obj, p, ch, x) {
  const u = obj.userData, n = u.n, H = u.H;
  const cl = k => Math.max(0, Math.min(1, k)), sm = k => { const e = cl(k); return e * e * (3 - 2 * e); };
  const io = k => { const e = cl(k); return e < .5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2; };
  const cin = ch.in ?? 1, c = ch.contract ?? 0, s = ch.split ?? 0, em = ch.empty ?? 0, t = (x && x.t) || 0;

  // in: stand up out of the board with ~8% overshoot, then the foot tiles left to right
  const r = cl(cin / .7);
  const ov = r <= 0 ? 0 : r < .65 ? 1.08 * ease(r / .65) : 1.08 - .08 * sm((r - .65) / .35);
  u.body.visible = ov > .001;
  u.body.position.y = -(1 - ov) * (H + 4);
  rise(u.strip, r);
  const lt = cl((cin - .7) / .3), nl = u.labelTiles.length;
  u.labelTiles.forEach((tl, i) => rise(tl, cl((lt * (nl + 2) - i) / 2)));

  // cells
  const remain = u.remain, m = n - remain, D = 1.6, D2 = 4, top = H + 20;
  u.cells.forEach((cell, i) => {
    let px = 0, py = cell.y, pz = 0, rx = 0, ry = 0, vis = true;
    const j = n - 1 - i;
    if (c > 0 && i >= remain) {
      const k = cl((cl(c / .7) * (m + D) - j) / D);
      if (k > 0) {
        const peak = Math.max(top, cell.y + 2);
        py = cell.y + 2 * ease(k / .12) + Math.max(0, top - cell.y - 2) * ease(cl((k - .12) / .33));
        const b = cl((k - .6) / .28);
        if (b > 0) py = peak - (peak - u.CH / 2) * b * b;
        py -= 7.4 * cl((k - .88) / .12);
        const back = sm(cl((k - .4) / .22));
        pz = (-46 + cell.jz * .5) * back; px = cell.jx * back;
        rx = -Math.PI * sm(cl((k - .3) / .55));
        vis = k < 1;
      }
    }
    if (em > 0) {
      const k = cl((em * (n + D2) - j) / D2);
      if (k > 0) {
        const sl = cl(k / .25), base = cell.y - u.CH / 2;
        const hop = base < 20 ? (20 - base) * Math.sin(Math.PI * sl) : 0;
        pz = (52 + cell.jz) * io(sl);
        const b = cl((k - .2) / .25);
        py = cell.y + hop - (cell.y - u.CH / 2) * b * b;
        ry = Math.PI / 2 * sm(cl((k - .42) / .15));
        const sk = cl((k - .45) / .55); px = 1400 * sk * sk;
        vis = k < 1;
      }
    }
    cell.piv.position.set(px, py - cell.oy, pz - cell.oz);
    cell.piv.rotation.set(rx, ry, 0);
    cell.piv.visible = vis;
  });

  // split: the cut runs across, the top half lifts, tips back and falls flat behind the sleeve, one small settle
  const bp = u.blockPivot;
  if (s > 0) {
    const k0 = cl(s / .3);
    u.core.visible = u.line.visible = k0 > 0 && s <= .3;
    u.core.scale.x = u.line.scale.x = Math.max(.001, k0);
    const k1 = cl((s - .3) / .1), k2 = cl((s - .4) / .25), k3 = cl((s - .65) / .1);
    const f = k2 * k2, bump = Math.sin(Math.PI * k3) * (1 - k3 * .5);
    bp.position.set(0, (u.yb + 4 * ease(k1)) * (1 - f) + .8 * bump, -18 - 4 * sm(k2));
    bp.rotation.set(-Math.PI / 2 * f + .05 * bump, 0, 0);
  } else {
    u.core.visible = u.line.visible = false;
    bp.position.set(0, u.yb, -18); bp.rotation.set(0, 0, 0);
  }

  // the figure on what remains
  if (u.fig) {
    const nt = u.figTiles.length;
    let mode = 0, f = 0, base = 0;
    if (c > 0) { mode = 1; f = cl((c - .7) / .3); base = remain * u.PITCH - 1; }
    else if (s > 0) { mode = 2; f = cl((s - .75) / .25); base = u.yb - 1; }
    u.fig.visible = mode > 0 && f > 0;
    u.fig.position.y = base;
    u.figTiles.forEach((tl, i) => {
      const k = cl((f * (nt + 1.5) - i) / 1.5);
      const tremble = k >= 1 ? .012 * Math.sin(t * 2.6 + i * 1.7) : 0;
      tl.rotation.z = u.figRot[i] + tremble;
      if (mode === 1) {
        tl.visible = k > 0; tl.scale.y = 1;
        const dropY = k < .7 ? (1 - (k / .7) * (k / .7)) * 24 : 1.2 * Math.sin((k - .7) / .3 * Math.PI);
        tl.position.y = dropY / u.figSc;
      } else if (mode === 2) {
        tl.position.y = 0; rise(tl, k);
      } else tl.visible = false;
    });
  }
}
