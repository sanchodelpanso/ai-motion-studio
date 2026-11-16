// An everyday device opened like a model kit, its memory chips lit cobalt from within (it-is-in-everything, fewer-pcs):
// params.kind 'laptop' (its keyboard deck lifted off beside it: the board, two memory chips and, with params.cpu, the
// processor with that logo), 'phone' (its back off beside it), 'console' (a handheld console, Switch-like: a tablet with
// two side controllers, its back off), 'xbox' (a tall black box, its side off), 'gpu' (a graphics card, eight memory
// chips round its processor). params.logo a brand logo printed on it. Channels: open (the cover lifted off, 0 → 1),
// glow (its memory chips lit, 0 → 1).
function chipGlow(w, d, k = 1.8) {
  const g = new THREE.Group(), c = DS.box(w, 1.2, d, 'chip', { bevel: .2 }); g.add(c);
  const m = new THREE.MeshBasicMaterial({ color: DS.color('memory'), transparent: true, opacity: 0, depthWrite: false });
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(w * k, d * k).rotateX(-Math.PI / 2), m); halo.position.y = k > 1.3 ? 1.3 : -.1; g.add(halo);
  g.userData.m = m; return g;
}
function build(p) {
  const kind = String(p.kind || 'laptop'), o = new THREE.Group(), g = DS.named(new THREE.Group(), `device-${kind}`); o.add(g);
  const glows = [], add = (x) => { glows.push(x.userData.m); return x; };
  let cover = null, coverRest = null, coverOpen = null;
  const id = String(p.logo || ''), cpuId = String(p.cpu || '');
  const logoPrint = (w, d, tint) => { const m = DS.print(w, d, (c, cw, cd) => { DS.logo(c, id, 0, 0, cw, cd, tint ? { tint } : undefined); }, { ppu: 12, state: { r: '' } }); m.userData.logoId = id; return m; };
  const prints = [];
  if (kind === 'laptop') {
    // (2026-11-16, sheet B2's laptop, "as close to image as possible") a light silver aluminium wedge; its lid open past
    // upright, the inner face all black glass; on the deck black keys standing in their well and a wide trackpad. The
    // deck is what lifts off to show the memory (and the processor, params.cpu) on the board beneath.
    const W = 300, D = 210, T0 = 7, alu = new THREE.MeshStandardMaterial({ color: '#d4d3d0', metalness: .8, roughness: .34 }); alu.userData.env = 1.3;
    const base = DS.rbox(W, T0, D, alu, { r: 12, bevel: 1.6 }); g.add(base);
    const board = DS.box(W * .86, 1.6, D * .7, 'board', { bevel: .3 }); board.position.set(0, T0, -10); g.add(board);
    for (let i = 0; i < 2; i++) { const c = add(chipGlow(36, 16)); c.position.set(-60 + i * 44, T0 + 1.6, -40); g.add(c); }
    if (cpuId) { const cpu = DS.box(44, 3, 44, 'alu', { bevel: .6 }); cpu.position.set(60, T0 + 1.6, -30); g.add(cpu); const lp = DS.print(36, 20, (c, cw, cd) => DS.logo(c, cpuId, 0, 0, cw, cd, { tint: '#3e4248' }), { ppu: 14, state: { r: '' } }); lp.userData.logoId = cpuId; lp.position.set(60, T0 + 4.7, -30); g.add(lp); prints.push(lp); }
    const deckY = T0 + 3.6, lid = new THREE.Group(); lid.position.set(0, deckY + 4, -D / 2 + 3); lid.rotation.x = -(1.95 - Math.PI / 2); g.add(lid);
    const panel = DS.rbox(W, 5, D, alu, { r: 12, bevel: 1.4 }); panel.rotation.x = Math.PI / 2; panel.position.set(0, D / 2, 0); lid.add(panel);
    const glassM = new THREE.MeshStandardMaterial({ color: '#0c0d0f', roughness: .12, metalness: .2 }); glassM.userData.env = 1.2;
    const face = new THREE.Mesh(new THREE.ShapeGeometry(DS.rshape(W - 6, D - 6, 9)), glassM); face.position.set(0, D / 2, 5.15); lid.add(face);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(W - 22, D - 26), new THREE.MeshStandardMaterial({ color: '#131519', roughness: .06, metalness: .15 })); scr.position.set(0, D / 2 + 2, 5.25); lid.add(scr);
    cover = new THREE.Group(); coverRest = [0, deckY, 0, 0]; coverOpen = [W * .62 + 30, 0, 40, .3]; g.add(cover);
    const deck = DS.rbox(W * .99, 4, D * .98, alu, { r: 11, bevel: 1.2 }); cover.add(deck);
    // the keys' well, a dark tray under the keys, and the keys themselves (rows as a MacBook's: a short function row,
    // four rows, a bottom row with the space bar)
    const kw0 = W * .84, kz0 = -D / 2 + 16, well = DS.box(kw0 + 6, .6, D * .44 + 6, '#1d1e20', { bevel: .3 }); well.position.set(0, 4, kz0 + D * .22); cover.add(well);
    const keyM = new THREE.MeshStandardMaterial({ color: '#141416', roughness: .5, metalness: .1 }), keys = [];
    const rows = [[14, .55], [14, 1], [14, 1], [13, 1], [12, 1], [9, 1]], gap = 2.2, rh = (D * .44 - gap * 5) / 5.55;
    let z = kz0;
    rows.forEach(([n, hk], j) => {
      const h = rh * hk, w = (kw0 - gap * (n - 1)) / n;
      let x = -kw0 / 2;
      for (let i = 0; i < n; i++) {
        const ww = j === 5 && i === 3 ? w * 4.1 : j === 5 ? (kw0 - w * 4.1 - gap * 8) / 8 : (j === 3 && (i === 0 || i === n - 1)) ? w : w;
        keys.push([x + ww / 2, z + h / 2, ww, h]); x += ww + gap;
      }
      z += h + gap;
    });
    const keyG = new ADD.RoundedBoxGeometry(1, 1.4, 1, 1, .2);
    const km = new THREE.InstancedMesh(keyG, keyM, keys.length); keys.forEach(([x, zz, ww, hh], i) => km.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(x, 4.9, zz), new THREE.Quaternion(), new THREE.Vector3(ww, 1, hh)))); km.castShadow = true; km.receiveShadow = true; cover.add(km);
    // the trackpad: a wide glass-smooth inset, a hairline round it
    const tp = DS.print(W * .44, D * .3, (c, cw, cd) => { c.fillStyle = 'rgba(255,255,255,.10)'; DS.rr(c, 0, 0, cw, cd, 5); c.fill(); c.strokeStyle = 'rgba(70,70,74,.5)'; c.lineWidth = .7; DS.rr(c, .5, .5, cw - 1, cd - 1, 5); c.stroke(); }, { ppu: 4 });
    tp.position.set(0, 4.05, D / 2 - D * .19); cover.add(tp);
  } else if (kind === 'phone') {
    // (2026-11-16, sheet B2's phone) a graphite slab lying on its face, its back off: two memory sockets side by side,
    // each a dark recess with its chip, its rim lit when the memory glows
    const PW = 160, PD = 78, PT = 8, body = DS.rbox(PW, PT, PD, '#3d3c3a', { r: 14, bevel: 2 }); g.add(body);
    for (const sx of [-1, 1]) {
      const sw = 40, sd = 46, cxs = sx * 25, well = DS.box(sw, .8, sd, '#121212', { bevel: .2 }); well.position.set(cxs, PT - .2, 0); g.add(well);
      // the socket's raised frame
      for (const [w2, d2, x2, z2] of [[sw + 9, 3, 0, -sd / 2 - 3.5], [sw + 9, 3, 0, sd / 2 + 3.5], [3, sd + 4, -sw / 2 - 3.5, 0], [3, sd + 4, sw / 2 + 3.5, 0]]) {
        const f = DS.box(w2, 2.6, d2, '#5a5855', { bevel: .6 }); f.position.set(cxs + x2, PT - .2, z2); g.add(f);
      }
      const c = add(chipGlow(sw * .7, sd * .72, 1.08)); c.position.set(cxs, PT + .6, 0); g.add(c);
      const rimM = new THREE.MeshBasicMaterial({ color: DS.color('memory'), transparent: true, opacity: 0, depthWrite: false }); glows.push(rimM);
      for (const [w2, d2, x2, z2] of [[sw + 2, 1.2, 0, -sd / 2 - .6], [sw + 2, 1.2, 0, sd / 2 + .6], [1.2, sd, -sw / 2 - .6, 0], [1.2, sd, sw / 2 + .6, 0]]) {
        const r = new THREE.Mesh(new THREE.BoxGeometry(w2, 1.2, d2), rimM); r.position.set(cxs + x2, PT + 1.8, z2); g.add(r);
      }
    }
    cover = DS.rbox(PW - 4, 3, PD - 4, '#4a4946', { r: 12, bevel: 1 }); coverRest = [0, PT + 2.6, 0, 0]; coverOpen = [0, 0, 120, -.2]; g.add(cover);
  } else if (kind === 'console') {
    const tab = DS.rbox(230, 14, 120, 'graphite.800', { r: 12 }); g.add(tab);
    for (const s of [-1, 1]) { const jc = DS.rbox(40, 16, 120, s < 0 ? '#3e5c8a' : '#4a4f57', { r: 14 }); jc.position.x = s * 138; g.add(jc); }
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(200, 104).rotateX(-Math.PI / 2), DS.mat('#0d0f12', { material: 'glass', opacity: 1 })); scr.position.y = 14.2; g.add(scr);
    const c = add(chipGlow(22, 18)); c.position.set(0, 14.6, 0); g.add(c);
    cover = DS.rbox(226, 3, 116, 'graphite.600', { r: 12 }); coverRest = [0, 14.4, 0, 0]; coverOpen = [0, 0, 170, .25]; g.add(cover);
  } else if (kind === 'xbox') {
    const box = DS.rbox(150, 300, 150, 'graphite.900', { r: 8 }); g.add(box);
    const vent = new THREE.Mesh(new THREE.CylinderGeometry(60, 60, 1, 48), DS.mat('#0a0a0b')); vent.position.y = 300.6; g.add(vent);
    for (let i = 0; i < 4; i++) { const c = add(chipGlow(18, 18)); c.rotation.z = Math.PI / 2; c.position.set(76, 120 + i * 30, -30 + (i % 2) * 40); g.add(c); }
    cover = DS.box(4, 290, 144, 'graphite.800', { bevel: 1 }); coverRest = [77, 4, 0, 0]; coverOpen = [190, 0, 30, -.5]; g.add(cover);
  } else {
    const card = DS.pcb(240, 2, 110, { role: 'board' }); g.add(card);
    const gpu = DS.box(50, 3, 50, 'alu', { bevel: .6 }); gpu.position.set(-20, 2, 0); g.add(gpu);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, c = add(chipGlow(14, 12)); c.position.set(-20 + Math.cos(a) * 46, 2, Math.sin(a) * 40); g.add(c); }
    const bracket = DS.box(4, 40, 110, 'alu', { bevel: .5 }); bracket.position.set(122, 0, 0); g.add(bracket);
    cover = DS.box(220, 22, 104, 'graphite.700', { bevel: 2 }); coverRest = [-10, 2, 0, 0]; coverOpen = [0, 0, 150, .2]; g.add(cover);
  }
  if (id) { const lp = logoPrint(60, 22, kind === 'xbox' ? '#e9e9e9' : null); lp.position.set(0, .5, kind === 'laptop' ? 140 : kind === 'console' ? 90 : kind === 'phone' ? 110 : kind === 'xbox' ? 110 : 90); g.add(lp); prints.push(lp); }
  o.userData.k = { cover, coverRest, coverOpen, glows, prints };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, open = DS.ease.inOut(DS.clamp01(ch.open ?? 0)), glow = DS.clamp01(ch.glow ?? 0);
  for (const pr of k.prints) DS.reprint(pr, { r: DS.ready(pr.userData.logoId) });
  if (k.cover) { const a = k.coverRest, b = k.coverOpen; k.cover.position.set(a[0] + (b[0] - a[0]) * open, a[1] + (b[1] - a[1]) * open + Math.sin(Math.PI * open) * 40, a[2] + (b[2] - a[2]) * open); k.cover.rotation.set(0, (a[3] + (b[3] - a[3]) * open), 0); }
  for (const m of k.glows) m.opacity = glow * .7;
}
