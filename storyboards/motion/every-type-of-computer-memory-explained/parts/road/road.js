// The road the memories stand on: a long pale slab of paper board (params.width wide, 5 mm thick) in tiles, one per
// place (params.n of them, params.step long), running from the processor at the origin away along -z, a thin dashed
// cobalt line along its far edge. Channel slots shows that many tiles (between whole values the next one grows out).
// Tiles are named tile-1… for the Blender round trip.
const TH = 5, SEAM = 2.5;

function build(p) {
  const o = new THREE.Group(), root = named(new THREE.Group(), 'road'); o.add(root);
  const n = p.n ?? 10, step = p.step ?? 240, w = p.width ?? 210, lead = p.lead ?? step / 2;
  const slab = mat('#f8f5ec', { rough: .85, env: .4 });
  const dashOf = (len) => print(6, len, (x, W, D) => { x.fillStyle = 'rgba(44,84,198,.6)'; for (let z = 3; z < D - 3; z += 11) x.fillRect(2.2, z, 1.6, 6); }, { ppu: 10, y: TH + .02, rough: .6 });
  const dash = dashOf(step - SEAM), tiles = [];
  for (let i = 0; i < n; i++) {
    // a tile grows from its near edge: its group sits there and its slab runs away from it (the first reaches lead
    // toward the camera from the first place)
    const len = i === 0 ? lead + step / 2 - SEAM : step - SEAM;
    const t = named(new THREE.Group(), `tile-${i + 1}`); t.position.z = i === 0 ? lead : -i * step + step / 2; root.add(t);
    t.add(at(rbox(w, TH, len, slab, { r: 1.2 }), 0, 0, -len / 2));
    const d = i === 0 ? dashOf(len) : dash.clone(); d.position.set(-w / 2 + 12, TH + .02, -len / 2); t.add(d);
    tiles.push(t);
  }
  o.userData.tiles = tiles;
  return o;
}

function update(o, p, ch) {
  const s = ch.slots ?? (p.n ?? 10);
  // a tile not out yet is shrunk to nothing as well as hidden (the Blender round trip records matrices, not visibility)
  o.userData.tiles.forEach((t, i) => { const k = Math.max(0, Math.min(1, s - i)); if (k > 0) t.scale.set(1, 1, eio(k)); else t.scale.setScalar(.0001); t.visible = k > 0; });
}
