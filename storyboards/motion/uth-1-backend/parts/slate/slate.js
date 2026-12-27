// A piece of hardware the look prints on (a Blender model, p.src): a tray, a block, a plaque, a tile, a glass slab, a
// sheet of paper. The print (p.w × p.d mm) lies on its top at p.y, or stands on its front (p.on front: facing +z, its
// foot at p.y, p.off out from the middle) or its +x side (p.on side). Lines of p.text split by "|" ("#" the running
// value; p.cols a palette name a line, p.pxs a size a line), an icon over them (p.icon, p.is its size), a ruled frame
// (p.frame), or a drawing (p.kind chart: a paper's plot; traces: a wall of moving traces; check: a tick; spin: a ring
// that turns). p.emit k: the print glows (on crimson or teal glass; it stays lit in the dark). p.lamp (a palette name):
// the model's glass and light steel can light from inside (lit 0 → 1). p.seal ("sub: 4821|role: rider"): a token's
// seal at p.sx, p.sz (seal 0 → 1 it is pressed on; lit lights it).
// in types the print; value fills "#"; alt swaps the print to p.alt (in p.altcol, crimson); strike rules out line p.sl
// (drop then lets it fall away); mark rules under line 0 in teal; dim (0 → 1) the body goes dark (a store that died).
function build(p) {
  const k = { meshes: [] }, lampCol = p.lamp ? (P[p.lamp] || p.lamp) : null, g0 = new THREE.Group();
  let skin = {}; try { const j = p.skin ? JSON.parse(p.skin) : null; if (j) skin = Object.fromEntries(Object.entries(j).map(([a, b]) => [a, SKIN[b]])); } catch (e) { skin = {}; }
  if (lampCol) {
    const lit = (base) => () => { const m = base(); m.emissive = new THREE.Color(lampCol); m.emissiveIntensity = 0; m.userData.lamp = 1; m.userData.c0 = '#' + m.color.getHexString(); return m; };
    skin.glass = lit(() => glassMat(P.glass, { own: true })); skin.teal_glass = lit(() => tealGlass({ own: true })); skin.steel_light = lit(() => mat('#DCDDDD', { rough: .4, metal: .3, env: .8, own: true }));
  }
  const g = p.src ? model(String(p.src), { skin, ready: (root) => root.traverse(q => { if (!q.isMesh || !q.material) return; k.meshes.push(q); if (String(p.shadow) === 'no') q.customDepthMaterial = __noShadow; if (q.material.userData.pane) q.renderOrder = 6; }) }) : g0;
  g.name = 'slate';
  const W = Number(p.w) || 100, D = Number(p.d) || 60, px = Number(p.px) || 12, ink = P[p.col] || p.col || P.ink, altcol = P[p.altcol] || p.altcol || P.crimson, face = p.font || 'code';
  const lines = String(p.text ?? '').split('|').filter(t => t.length), alts = String(p.alt ?? '').split('|').filter(t => t.length), cols = String(p.cols || '').split('|'), pxs = String(p.pxs || '').split('|').map(Number);
  const kind = String(p.kind || 'text'), sl = Number(p.sl ?? lines.length - 1), r = rng((Number(p.seed) || 3) * 37), walk = Array.from({ length: 96 }, () => r());
  const fmt = (v) => p.fmt === 'fix1' ? (Math.round(v * 10) / 10).toFixed(1) : Math.round(v).toLocaleString('en-US');
  const draw = (c, w, h, st) => {
    const s = st || { k: 1, v: 0, alt: 0, s: 0, d: 0, m: 0, t: 0 }, pad = Number(p.pad ?? px * .8);
    if (p.fill) { c.fillStyle = P[p.fill] || p.fill; c.beginPath(); c.roundRect(0, 0, w, h, Number(p.round) || 0); c.fill(); }
    if (p.frame) { c.strokeStyle = s.alt > .5 ? altcol : P[p.frame] || P.ink; c.lineWidth = px * .11; c.beginPath(); c.roundRect(px * .12, px * .12, w - px * .24, h - px * .24, px * .45); c.stroke(); }
    if (kind === 'chart') {
      c.strokeStyle = P.inkSoft; c.fillStyle = P.inkFaint; c.lineWidth = .9; const x0 = pad + 12, x1 = w - pad, y0 = h * .40, y1 = h * .62, y2 = h * .9;
      for (let i = 0; i < 34; i++) { const bx = x0 + (x1 - x0) * i / 34, bh = (y1 - y0) * (.2 + .75 * walk[i] * (.3 + .7 * i / 34)); c.fillRect(bx, y1 - bh, (x1 - x0) / 34 * .55, bh); }
      c.beginPath(); let y = y2 - 6; for (let i = 0; i < 40; i++) { const lx = x0 + (x1 - x0) * i / 39; y = Math.max(y1 + 8, Math.min(y2, y + (walk[40 + i] - .56) * 13)); i ? c.lineTo(lx, y) : c.moveTo(lx, y); } c.stroke();
      c.beginPath(); c.moveTo(x0, y0 - 4); c.lineTo(x0, y2); c.lineTo(x1, y2); c.moveTo(x0, y1); c.lineTo(x1, y1); c.globalAlpha = .5; c.stroke(); c.globalAlpha = 1;
    } else if (kind === 'traces') {
      const rows = 4, x0 = pad, x1 = w - pad;
      for (let j = 0; j < rows; j++) { const yb = h * (.3 + j * .17); c.strokeStyle = j === 1 ? P.teal : P.inkSoft; c.lineWidth = j === 1 ? 2.2 : 1.4; c.beginPath(); for (let i = 0; i <= 80; i++) { const u = i / 80, q = walk[(i + j * 23 + s.t) % 96], a = Math.sin((u * 9 + j * 1.7 + s.t * .21)) * .5 + q * .9; const yy = yb - a * h * .055 - (j === 1 ? Math.exp(-Math.pow((u - .42) * 7, 2)) * h * .16 : 0); i ? c.lineTo(x0 + (x1 - x0) * u, yy) : c.moveTo(x0 + (x1 - x0) * u, yy); } c.stroke(); }
      c.strokeStyle = P.inkFaint; c.lineWidth = 1; c.beginPath(); for (let j = 0; j < 3; j++) { c.moveTo(w - pad - 160, h * .1 + j * 9); c.lineTo(w - pad, h * .1 + j * 9); } c.stroke();
    } else if (kind === 'check') { icon(c, 'check', w / 2 - h * .3, h / 2 - h * .3, h * .6, { col: '#F4FFFC', w: 1.5 }); }
    else if (kind === 'spin') { const a = s.t * .55, sr = w * (Number(p.spinr) || .2), sy = h / 2 + (Number(p.spiny) || 0); c.lineWidth = sr * .3; c.strokeStyle = P.gridMajor; c.beginPath(); c.arc(w / 2, sy, sr, 0, 6.3); c.stroke(); c.strokeStyle = P[p.spincol] || P.inkSoft; c.lineCap = 'round'; c.beginPath(); c.arc(w / 2, sy, sr, a, a + 1.9); c.stroke(); }
    if (p.ghost && s.g) { c.strokeStyle = P.inkFaint; c.lineWidth = 1.1; c.setLineDash([4, 4]); c.beginPath(); c.arc(w / 2 + (Number(p.sx) || 0), h / 2 + (Number(p.sz) || 0) - 4, (Number(p.ss) || 60) * .4, 0, 6.3); c.stroke(); c.setLineDash([]); }
    const use = s.alt > .5 && alts.length ? alts : lines, isAlt = s.alt > .5 && (alts.length || p.icon), n = use.length, L = Number(p.lead) || 1.75, lh = (i) => (pxs[i] || px) * L, is = p.icon ? Number(p.is) || Math.min(w, h) * .5 : 0;
    let tot = 0; for (let i = 0; i < n; i++) tot += lh(i);
    let y = p.valign === 'top' ? pad : (h - tot - (is ? is + (n ? px * .5 : 0) : 0)) / 2;
    if (is && s.k <= 0) y += is + (n ? px * .5 : 0); else if (is) { icon(c, String(p.icon), p.align === 'left' ? pad : w / 2 - is / 2, y, is, { col: s.alt > .5 ? altcol : P[p.icol] || ink, w: Number(p.iw) || 1.5 }); y += is + (n ? px * .5 : 0); }
    // "^" in a line: its colour starts there, ink before it
    const cuts = use.map(t => t.indexOf('^')), fulls = use.map(t => t.replace('^', '').replace('#', fmt(s.v))); let budget = Math.round(s.k * fulls.reduce((a, t) => a + t.length, 0));
    for (let i = 0; i < n; i++) {
      const size = pxs[i] || px, full = fulls[i], shown = full.slice(0, Math.max(0, budget)); budget -= full.length;
      // the type has no euro sign: it is drawn (an open ring and two bars), the figures after it
      const euro = full[0] === '€', ew = euro ? size * 1.02 : 0, body = euro ? full.slice(1) : full, shownBody = euro ? shown.slice(1) : shown;
      const ml = Number(p.ml) || 0, col = isAlt ? altcol : i === ml && s.m > .5 ? P.teal : P[cols[i]] || cols[i] || ink, tw = textW(body, size, { face }) + ew, x = p.align === 'left' ? pad : (w - tw) / 2, cy = y + lh(i) / 2;
      c.globalAlpha = i === sl ? 1 - s.d : 1;
      if (euro && shown.length) { const r = size * .44, ex = x + r + size * .1; c.strokeStyle = col; c.lineWidth = size * .14; c.lineCap = 'butt'; c.beginPath(); c.arc(ex, cy, r, .8, 6.2832 - .8); c.stroke(); c.beginPath(); for (const dy of [-.15, .15]) { c.moveTo(ex - r - size * .16, cy + dy * size); c.lineTo(ex + r * .2, cy + dy * size); } c.stroke(); }
      if (cuts[i] >= 0 && !euro) { write(c, shownBody.slice(0, cuts[i]), x, cy, size, { face, col: isAlt ? altcol : ink, align: 'left' }); write(c, shownBody.slice(cuts[i]), x + textW(body.slice(0, cuts[i]), size, { face }), cy, size, { face, col, align: 'left' }); }
      else write(c, shownBody, x + ew, cy, size, { face, col, align: 'left' });
      if (i === ml && s.m > .5) { c.fillStyle = P.teal; c.fillRect(x, cy + size * .5 + 2.6, tw, Math.max(1.2, size * .12)); }
      if (i === sl && s.s > .01) { c.strokeStyle = P.crimson; c.lineWidth = Math.max(1.2, size * .11); c.beginPath(); c.moveTo(x - size * .25, cy); c.lineTo(x - size * .25 + (tw + size * .5) * s.s, cy); c.stroke(); }
      c.globalAlpha = 1; y += lh(i);
    }
  };
  const S0 = { k: 1, v: 0, alt: 0, s: 0, d: 0, m: 0, t: 0 }, o = { state: S0, ppu: Number(p.ppu) || Math.min(14, 2600 / Math.max(W, D)), ...(p.emit && { lit: false, glow: Number(p.emit) }) };
  let m;
  if (p.on === 'front' || p.on === 'side') {
    m = decalFront(W, D, draw, { ...o, y: Number(p.y) || 0, z: 0 }); const h = new THREE.Group(); h.add(m);
    if (p.on === 'side') { h.rotation.y = Math.PI / 2; h.position.set(Number(p.off) || 0, 0, -(Number(p.dx) || 0)); } else h.position.set(Number(p.dx) || 0, 0, Number(p.off) || 0);
    g.add(h);
  } else { m = decal(W, D, draw, { ...o, y: Number(p.y) || 0 }); m.position.x = Number(p.dx) || 0; m.position.z = Number(p.dz) || 0; g.add(m); }
  k.m = m;
  if (p.seal) {
    const sw = Number(p.ss) || 60, sealLines = String(p.seal).split('|');
    k.seal = decal(sw, sw * 1.25, (c, w, h) => {
      const cx = w / 2, cy = w / 2, R = w * .4; c.strokeStyle = '#ffffff'; c.fillStyle = '#ffffff'; c.lineWidth = w * .028;
      c.beginPath(); c.moveTo(cx - R * .42, cy + R * .8); c.lineTo(cx - R * .62, h - 2); c.lineTo(cx - R * .2, h - w * .12); c.lineTo(cx, cy + R * .95); c.moveTo(cx + R * .42, cy + R * .8); c.lineTo(cx + R * .62, h - 2); c.lineTo(cx + R * .2, h - w * .12); c.lineTo(cx, cy + R * .95); c.stroke();
      c.beginPath(); for (let i = 0; i <= 96; i++) { const a = i / 96 * 6.2832, rr = R * (1 + .075 * Math.cos(a * 16)); i ? c.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr) : c.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } c.closePath(); c.stroke();
      c.lineWidth = w * .016; c.beginPath(); c.arc(cx, cy, R * .8, 0, 6.3); c.stroke();
      sealLines.forEach((t, i) => write(c, t, cx, cy + (i - (sealLines.length - 1) / 2) * w * .115, w * .058, { align: 'center', col: '#ffffff' }));
    }, { y: (Number(p.y) || 0) + .2, lit: false, glow: 1, ppu: 14 });
    k.seal.position.x = Number(p.sx) || 0; k.seal.position.z = Number(p.sz) || 0; k.seal.userData.dim = 0; k.seal.renderOrder = 2; g.add(k.seal);
  }
  k.dark = new THREE.Color('#3b4149'); g.userData.k = k; return g;
}
function update(g, p, ch, x) {
  const k = g.userData.k, n = Math.max(1, String(p.text ?? '').length + 6);
  redecal(k.m, { k: Math.round(clamp01(ch.in) * n) / n, v: p.fmt === 'fix1' ? Math.round(ch.value * 10) / 10 : Math.round(ch.value), alt: ch.alt > .5 ? 1 : 0, s: Math.round(clamp01(ch.strike) * 30) / 30, d: Math.round(clamp01(ch.drop) * 12) / 12, m: ch.mark > .5 ? 1 : 0, g: p.ghost && ch.seal > .5 ? 1 : 0, t: p.kind === 'traces' || p.kind === 'spin' ? Math.round(x.t * 12) : 0 });
  const lit = clamp01(ch.lit), dim = clamp01(ch.dim);
  if (p.lamp) for (const q of k.meshes) { const mm = q.material; if (!mm.userData.lamp) continue; mm.emissiveIntensity = Number(p.lampK ?? 1) * (mm.userData.pane || mm.transmission > 0 ? Number(p.glassK ?? 1) : 1) * lit * (1 - dim); if (mm.userData.c0) mm.color.set(mm.userData.c0).lerp(k.dark, dim * .8); }
  if (p.emit) { k.m.userData.dim = 0; k.m.material.color.setScalar(Number(p.emit) * (1 + clamp01(ch.glow) * .8) * (1 - dim * .8)); }
  if (k.seal) { const s = clamp01(ch.seal); k.seal.visible = s > .01; k.seal.material.opacity = Math.min(1, s * 2); k.seal.scale.setScalar(1.35 - .35 * snap(s)); k.seal.material.color.set(P.teal).multiplyScalar(1 + lit * 1.1); }
}
