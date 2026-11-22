// A short loop of instructions (chapter 4: programs repeat themselves): eight small white tiles lying in a ring
// (radius 7 mm), each printed with one instruction in bold capitals and kept upright to the front as the ring turns,
// a faint ink circle with an arrowhead under them showing the way round. lap counts laps: the ring turns once a lap,
// the tile at the front (the side toward params.from) lights coral as it runs, and for each one a coral byte hops
// in from params.from ([x, z] mm from the ring's centre: the tray it is served from). on draws it in.
const OPS = ['LOAD', 'ADD', 'MUL', 'STORE', 'LOAD', 'INC', 'CMP', 'JUMP'];
const R = 7, TW = 4.6, TD = 2.4, TT = .45;
function build(p) {
  const o = new THREE.Group(), root = named(new THREE.Group(), 'loop-ring'); o.add(root);
  // the circle and its arrowhead, printed on a clear sheet
  root.add(named(print(2 * R + 6, 2 * R + 6, (x, W, D) => {
    const cx = W / 2, cz = D / 2; x.strokeStyle = 'rgba(31,31,33,.55)'; x.lineWidth = .28;
    x.beginPath(); x.arc(cx, cz, R, 0, Math.PI * 2); x.stroke();
    for (const a of [Math.PI * .25, Math.PI * 1.25]) {
      const px = cx + Math.cos(a) * R, pz = cz + Math.sin(a) * R, tx = -Math.sin(a), tz = Math.cos(a), nx = Math.cos(a), nz = Math.sin(a);
      x.fillStyle = 'rgba(31,31,33,.6)'; x.beginPath();
      x.moveTo(px + tx * 1.1, pz + tz * 1.1); x.lineTo(px - tx * .6 + nx * .7, pz - tz * .6 + nz * .7); x.lineTo(px - tx * .6 - nx * .7, pz - tz * .6 - nz * .7); x.closePath(); x.fill();
    }
  }, { ppu: 40, y: .02, rough: .7 }), 'circle'));
  const tiles = [];
  OPS.forEach((op, i) => {
    const t = named(new THREE.Group(), `tile-${i}`), m = new THREE.MeshStandardMaterial({ color: P.card || '#f7f5f0', roughness: .5, envMapIntensity: .6, emissive: P.coral, emissiveIntensity: 0 });
    t.add(rbox(TW, TT, TD, m, { r: .25 }));
    t.add(print(TW - .3, TD - .3, (x, W, D) => { x.fillStyle = '#262628'; let px = 1.15; while (textWidth(op, px, 'bold', .05) > W - .5 && px > .4) px -= .05; drawText(x, op, W / 2, D / 2, px, 'bold', { align: 'center', mid: true, track: .05 }); }, { ppu: 90, y: TT + .015, rough: .5 }));
    root.add(t); tiles.push({ t, m });
  });
  const hop = named(rbox(1.1, 1.1, 1.1, new THREE.MeshStandardMaterial({ color: P.coral, emissive: P.coral, emissiveIntensity: 1.6, roughness: .3 }), { r: .2 }), 'hop');
  hop.castShadow = false; root.add(hop);
  Object.assign(o.userData, { tiles, hop, root });
  return o;
}
function update(o, p, ch) {
  const u = o.userData, lap = Math.max(0, ch.lap || 0), on = Math.max(0, Math.min(1, ch.on ?? 1));
  const from = Array.isArray(p.from) ? p.from : [16, 0], front = Math.atan2(from[1], from[0]);
  o.visible = on > .002; u.root.scale.setScalar(Math.max(.001, eio(on)));
  const step = lap * 8, cur = Math.floor(step), f = step - cur;
  u.tiles.forEach(({ t, m }, i) => {
    // tile i sits at the front when step = i (mod 8): the ring turns so each comes round in order
    const a = front + (i - step) * Math.PI / 4;
    t.position.set(Math.cos(a) * R, 0, Math.sin(a) * R);
    let d = ((i - step) % 8 + 8) % 8; d = Math.min(d, 8 - d);
    m.emissiveIntensity = lap > 0 ? Math.max(0, 1 - d * 1.6) * .9 : 0;
    m.color.set(P.card || '#f7f5f0').lerp(new THREE.Color(P.coral), lap > 0 ? Math.max(0, 1 - d * 1.6) * .85 : 0);
  });
  // the byte served from the tray for the tile coming round: an arc from params.from to the front of the ring
  const k = f / .6, show = lap > 0 && k < 1;
  u.hop.visible = show;
  if (show) {
    const fx = from[0], fz = from[1], tx = Math.cos(front) * (R - TW / 2), tz = Math.sin(front) * (R - TW / 2), e = eio(k);
    u.hop.position.set(fx + (tx - fx) * e, TT + Math.sin(Math.PI * k) * 4, fz + (tz - fz) * e);
  }
}
