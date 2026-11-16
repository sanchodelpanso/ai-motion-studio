// An everyday device opened like a model kit, its memory chips lit cobalt from within (it-is-in-everything, fewer-pcs):
// params.kind 'laptop' (its keyboard deck lifted off beside it: the board, two memory chips and, with params.cpu, the
// processor with that logo), 'phone' (its back off beside it), 'console' (a handheld console, Switch-like: a tablet with
// two side controllers, its back off), 'xbox' (a tall black box, its side off), 'gpu' (a graphics card, eight memory
// chips round its processor). params.logo a brand logo printed on it. Channels: open (the cover lifted off, 0 → 1),
// glow (its memory chips lit, 0 → 1).
function chipGlow(w, d) {
  const g = new THREE.Group(), c = DS.box(w, 1.2, d, 'chip', { bevel: .2 }); g.add(c);
  const m = new THREE.MeshBasicMaterial({ color: DS.color('memory'), transparent: true, opacity: 0, depthWrite: false });
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.8, d * 1.8).rotateX(-Math.PI / 2), m); halo.position.y = 1.3; g.add(halo);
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
    // (2026-11-16, sheet B2's laptop) brushed aluminium, a black keyboard deck and screen
    const W = 300, D = 210, base = DS.rbox(W, 12, D, 'alu', { r: 10 }); g.add(base);
    const board = DS.box(W * .86, 1.6, D * .7, 'board', { bevel: .3 }); board.position.set(0, 12, -10); g.add(board);
    for (let i = 0; i < 2; i++) { const c = add(chipGlow(36, 16)); c.position.set(-60 + i * 44, 13.6, -40); g.add(c); }
    if (cpuId) { const cpu = DS.box(44, 3, 44, 'alu', { bevel: .6 }); cpu.position.set(60, 13.6, -30); g.add(cpu); const lp = DS.print(36, 20, (c, cw, cd) => DS.logo(c, cpuId, 0, 0, cw, cd, { tint: '#3e4248' }), { ppu: 14, state: { r: '' } }); lp.userData.logoId = cpuId; lp.position.set(60, 16.7, -30); g.add(lp); prints.push(lp); }
    const lid = new THREE.Group(); lid.position.set(0, 12, -D / 2); lid.rotation.x = -1.9 + Math.PI / 2; g.add(lid);
    const lp2 = DS.rbox(W, 8, D, 'alu', { r: 10 }); lp2.rotation.x = Math.PI / 2; lp2.position.set(0, D / 2, 0); lid.add(lp2);
    // (2026-11-16, sheet B2's laptop) a black bezel round a dark screen; the deck aluminium with black chiclet keys, a
    // function row and a trackpad: the laptop looks itself shut, and the deck is what lifts off to show the memory
    const bez = new THREE.Mesh(new THREE.PlaneGeometry(W * .97, D * .93), new THREE.MeshStandardMaterial({ color: '#111214', roughness: .3 })); bez.position.set(0, D / 2, 4.15); lid.add(bez);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(W * .9, D * .84), DS.mat('#0e1013', { material: 'glass', opacity: 1 })); scr.position.set(0, D / 2 + D * .015, 4.25); lid.add(scr);
    cover = DS.rbox(W * .985, 5, D * .97, 'alu', { r: 9 }); coverRest = [0, 12.2, 0, 0]; coverOpen = [W * .62 + 30, 0, 40, .3]; g.add(cover);
    const keys = DS.print(W * .9, D * .92, (c, cw, cd) => {
      const kx = cw * .03, kw = cw * .94, rows = [[14, .55], [14, 1], [14, 1], [13, 1], [12, 1], [10, 1]], top = cd * .04, rh = cd * .56 / 5.55;
      let y = top;
      rows.forEach(([n, hk], j) => {
        const h = rh * hk, gap = 1.6, w = (kw - gap * (n - 1)) / n;
        for (let i = 0; i < n; i++) {
          const ww = j === 5 && i === Math.floor(n / 2) ? w * 4 + gap * 3 : w;
          if (j === 5 && i > Math.floor(n / 2) && i < Math.floor(n / 2) + 4) continue;
          c.fillStyle = '#18191b'; DS.rr(c, kx + i * (w + gap), y, ww, h - gap, 1.4); c.fill();
        }
        y += h;
      });
      // the trackpad, a shallow inset in the aluminium
      const tw = cw * .42, th = cd * .3, tx = (cw - tw) / 2, ty = cd * .66;
      c.fillStyle = 'rgba(120,124,130,.18)'; DS.rr(c, tx, ty, tw, th, 4); c.fill(); c.strokeStyle = 'rgba(90,94,100,.45)'; c.lineWidth = .6; DS.rr(c, tx, ty, tw, th, 4); c.stroke();
    }, { ppu: 4 });
    keys.position.set(0, 5.1, 0); cover.add(keys);
  } else if (kind === 'phone') {
    const ph = RAM.phone(160); g.add(ph);
    const c = add(chipGlow(16, 16)); c.position.set(0, 9, -20); g.add(c);
    cover = DS.rbox(72, 4, 156, 'graphite.700', { r: 12 }); coverRest = [0, 9, 0, 0]; coverOpen = [110, 0, 20, -.3]; g.add(cover);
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
