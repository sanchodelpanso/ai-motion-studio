// The states every part shares, on one small module (a board, a chip, a row of bits): at rest, pale, half shown,
// glowing (its bits), ghosted, and alert.
// (glow is drawn on the bits and alert on the chip: a state goes on the thing it is about, never the whole board)
const STATES = [['REST', {}], ['PALE', { pale: 1 }], ['SHOW ½', { show: .5 }], ['GLOW', 'bits'], ['GHOST', { ghost: .8 }], ['ALERT', 'chip']];
const PX = 84;
function module() {
  const m = new THREE.Group();
  const b = DS.pcb(64, 1.6, 46, { role: 'board', holes: [[-27, -18, 1.6], [27, -18, 1.6]] }); m.add(b);
  const c = DS.chip(20, 20, 2.6, { pins: 'quad', pitch: 1.6, label: 'ALU' }); c.position.set(-14, 1.6, -4); b.add(c);
  const bits = DS.cells('1011', { size: 6.5, gap: 1.8, h: 2 }); bits.position.set(14, 1.6, 8); b.add(bits);
  m.userData.bits = bits; m.userData.chip = c;
  return m;
}
function build() {
  const g = new THREE.Group(), mods = [];
  STATES.forEach(([, s], i) => { const m = module(); m.position.set(-(STATES.length - 1) * PX / 2 + i * PX, 0, 0); g.add(m); mods.push(m); });
  const W = STATES.length * PX + 20, sheet = DS.print(W, 20, (c) => STATES.forEach(([name], i) => DS.text(c, name, 10 + PX / 2 + i * PX, 10, 4, { face: 'strong', col: 'ink', align: 'center', base: 'middle' })), { ppu: 10 });
  sheet.position.set(0, 0, 40); g.add(sheet);
  g.userData.mods = mods;
  return g;
}
function update(g, p, ch, x) {
  const t = (x && x.t) || 0;
  g.userData.mods.forEach((m, i) => {
    const s = STATES[i][1];
    if (s === 'bits') DS.state(m.userData.bits, { glow: 1 });
    else if (s === 'chip') DS.state(m.userData.chip, { alert: 1, t });
    else DS.state(m, { ...s, t });
  });
}
