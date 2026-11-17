// A magnifier over the wafer (review 1, 2026-11-17: "make it larger on screen with more details on cells"): a dark ring
// lying over the wafer, its lens showing one die enlarged (four banks of memory cells in rows, the wiring spine between
// them, gold pads), a thin line back to the die it shows, and its name under it. params.r (the lens radius, mm),
// params.from [x, z] (that die, mm from the node), params.label. Channels: open (it grows out of the die into its place,
// 0 → 1), cells (the cells light row by row, 0 → 1).
function build(p) {
  const R = Number(p.r) || 150, o = new THREE.Group(), lens = DS.named(new THREE.Group(), 'loupe'); o.add(lens);
  const ROWS = 40;
  const pr = DS.print(R * 2, R * 2, (c, w, h, s) => {
    const k = s?.c ?? 0;
    c.save(); c.beginPath(); c.arc(R, R, R * .97, 0, 6.283); c.clip();
    c.fillStyle = '#26231f'; c.fillRect(0, 0, w, h);
    const d0 = R * .2, dw = R * 1.6;
    c.fillStyle = '#3b352f'; c.fillRect(d0, d0, dw, dw);
    // scribe lines round the die and the neighbours' edges
    c.fillStyle = '#8d877e'; c.fillRect(0, d0 - 5, w, 3); c.fillRect(0, d0 + dw + 2, w, 3); c.fillRect(d0 - 5, 0, 3, h); c.fillRect(d0 + dw + 2, 0, 3, h);
    const banks = [[.04, .05], [.54, .05], [.04, .55], [.54, .55]], bw = dw * .42, bh = dw * .36, nx = 13, ny = 10;
    banks.forEach(([bx, by], bi) => {
      const ax = d0 + dw * bx, ay = d0 + dw * by, cw = bw / nx, ch = bh / ny;
      c.fillStyle = '#161412'; c.fillRect(ax - 2, ay - 2, bw + 4, bh + 4);
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const row = bi * ny + j, lit = Math.max(0, Math.min(1, k * ROWS - row));
        c.fillStyle = lit > 0 ? `rgba(${Math.round(70 + 40 * lit)},${Math.round(68 + 52 * lit)},${Math.round(64 + 110 * lit)},1)` : '#45403a';
        c.beginPath(); c.arc(ax + (i + .5) * cw, ay + (j + .5) * ch, Math.min(cw, ch) * .3, 0, 6.283); c.fill();
      }
      // word lines between the rows
      c.strokeStyle = 'rgba(190,180,160,.18)'; c.lineWidth = .5;
      for (let j = 1; j < ny; j++) { c.beginPath(); c.moveTo(ax, ay + j * ch); c.lineTo(ax + bw, ay + j * ch); c.stroke(); }
    });
    // the spine: fine wiring and a row of pads
    c.fillStyle = 'rgba(205,196,178,.25)'; c.fillRect(d0 + dw * .04, d0 + dw * .45, dw * .92, dw * .07); c.fillRect(d0 + dw * .47, d0 + dw * .05, dw * .05, dw * .86);
    c.strokeStyle = 'rgba(225,215,195,.35)'; c.lineWidth = .4; for (let i = 0; i < 9; i++) { const y = d0 + dw * (.455 + i * .007); c.beginPath(); c.moveTo(d0 + dw * .05, y); c.lineTo(d0 + dw * .95, y); c.stroke(); }
    c.fillStyle = '#d4b06a'; for (let i = 0; i < 12; i++) c.fillRect(d0 + dw * (.07 + i * .075), d0 + dw * .925, dw * .035, dw * .04);
    // the glass: a soft highlight across the top left
    const gl = c.createLinearGradient(0, 0, w, h); gl.addColorStop(0, 'rgba(255,255,255,.16)'); gl.addColorStop(.35, 'rgba(255,255,255,0)'); c.fillStyle = gl; c.fillRect(0, 0, w, h);
    c.restore();
  }, { ppu: Math.max(2, 900 / (R * 2)), y: 0, lit: false, state: { c: 0 } });
  pr.renderOrder = 4; lens.add(pr);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(R, R * .055, 18, 96), DS.mat('#2a2b2f', { material: 'satinDark' })); ring.rotation.x = Math.PI / 2; ring.position.y = R * .03; ring.castShadow = true; lens.add(DS.named(ring, 'loupe-ring'));
  const handle = DS.rbox(R * .7, R * .1, R * .16, '#2a2b2f', { r: R * .05 }); handle.position.set(R * 1.3, 0, R * .55); handle.rotation.y = -.4; handle.traverse(m => { if (m.isMesh) m.castShadow = true; }); lens.add(handle);
  // its name, under the ring
  const lab = String(p.label ?? '');
  const tag = lab ? DS.print(R * 2.4, 40, (c, w, h) => DS.text(c, lab, w / 2, h * .7, 24, { face: 'strong', col: '#1c1815', align: 'center' }), { ppu: 6, y: .2 }) : null;
  if (tag) { tag.position.z = R + 44; lens.add(tag); }
  // the line back to the die: a light thread with a dark edge, stretched in update
  const lineM = new THREE.MeshBasicMaterial({ color: '#f4efe4' }), edgeM = new THREE.MeshBasicMaterial({ color: '#1c1815' });
  const edge = new THREE.Mesh(new THREE.PlaneGeometry(1, 4.2).rotateX(-Math.PI / 2), edgeM), thread = new THREE.Mesh(new THREE.PlaneGeometry(1, 2.2).rotateX(-Math.PI / 2), lineM);
  edge.position.y = .3; thread.position.y = .35; const link = new THREE.Group(); link.add(edge, thread); o.add(link);
  const dot = new THREE.Mesh(new THREE.RingGeometry(9, 12.5, 4).rotateX(-Math.PI / 2), lineM); dot.rotation.y = Math.PI / 4; o.add(dot);
  o.userData.k = { lens, pr, link, dot, R, tag };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, op = DS.clamp01(ch.open ?? 0), E = op * op * (3 - 2 * op), from = Array.isArray(p.from) && p.from.length >= 2 ? p.from.map(Number) : [-200, 0];
  const lift = 14 + 26 * E;
  k.lens.visible = op > .002; k.lens.position.set(from[0] * (1 - E), lift, from[1] * (1 - E)); k.lens.scale.setScalar(Math.max(.02, .06 + .94 * E));
  const dx = k.lens.position.x - from[0], dz = k.lens.position.z - from[1], len = Math.max(0, Math.hypot(dx, dz) - k.R * k.lens.scale.x);
  k.link.visible = op > .05 && len > 2; k.link.position.set(from[0] + dx / Math.hypot(dx, dz || 1e-6) * len / 2, lift - 2, from[1] + dz / Math.hypot(dx, dz || 1e-6) * len / 2);
  k.link.rotation.y = -Math.atan2(dz, dx); k.link.scale.set(Math.max(.01, len), 1, 1);
  // (review 3) its name fades as the lens shrinks back to its die, gone by half way
  if (k.tag) { const ta = DS.clamp01((E - .5) * 2); k.tag.visible = ta > .01; k.tag.traverse(m => { if (m.material) { m.material.transparent = true; m.material.opacity = ta; } }); }
  k.dot.visible = op > .02; k.dot.position.set(from[0], 3, from[1]);
  DS.reprint(k.pr, { c: Math.round(DS.clamp01(ch.cells ?? 0) * 80) / 80 });
}
