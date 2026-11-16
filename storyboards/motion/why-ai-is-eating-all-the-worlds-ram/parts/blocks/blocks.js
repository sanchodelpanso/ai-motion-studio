// A company's quarter as blocks standing on the paper (intel-two-halves): one cream block for each business, its height
// its money (params.items [[name, value $B, change, chip kind], …], 30 mm a billion), its name, figure and change on its
// face (the change coral when it falls), a small chip of that business lying on its top. Channels: a, b (each block
// rising into place, 0 → 1), edge (the first block edging down and the second up: the trend, 0 → 1).
function build(p) {
  const items = Array.isArray(p.items) && p.items.length ? p.items : [['PCs', 8.1, '−5%', 'laptop'], ['DATA CENTRES', 7.3, '+78%', 'server']];
  const o = new THREE.Group(), blocks = [], W = 150, D = 110, K = 30;
  items.forEach(([name, v, chg, kind], i) => {
    const b = DS.named(new THREE.Group(), `block-${i + 1}`); b.position.x = (i - (items.length - 1) / 2) * (W + 16); o.add(b);
    const H = Number(v) * K, body = DS.box(W, H, D, 'plinth', { bevel: 2 }); b.add(body);
    const face = DS.printFront(W - 12, Math.min(H - 12, 150), (c, cw, chh) => {
      DS.text(c, String(name).toUpperCase(), cw / 2, 16, 10, { face: 'strong', col: 'ink', align: 'center', base: 'middle', track: .08 });
      DS.text(c, `$${v} BILLION`, cw / 2, 46, 17, { face: 'numeral', col: 'ink', align: 'center', base: 'middle' });
      DS.text(c, DS.say(String(chg)), cw / 2, 78, 20, { face: 'numeral', col: String(chg).match(/^[−-]/) ? 'loss' : 'ink', align: 'center', base: 'middle' });
    }, { ppu: 8 });
    face.position.set(0, H - Math.min(H - 12, 150) / 2 - 6, D / 2 + .3); b.add(face);
    const chip = DS.chip(56, 40, 4, { pins: 'none', label: kind === 'server' ? 'XEON' : 'CORE', sub: 'intel' }); chip.position.y = H; b.add(chip);
    blocks.push({ b, H });
  });
  o.userData.k = { blocks };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, edge = DS.clamp01(ch.edge ?? 0);
  k.blocks.forEach((q, i) => {
    const f = DS.ease.out(DS.clamp01(ch[i ? 'b' : 'a'] ?? 1));
    q.b.visible = f > .002; q.b.scale.y = Math.max(.001, f) * (1 + (i ? .03 : -.03) * edge);
  });
}
