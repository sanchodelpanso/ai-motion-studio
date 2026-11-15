// The system's materials and colours, each as a tile on the paper in the theme's light: surfaces, metal and glass,
// then what each colour means. Every tile is DS.mat of a role, so a theme's change shows here first.
const ROWS = [
  ['SURFACES', ['card', 'tag', 'case', 'panel', 'chip', 'pcb:board', 'pcb:boardMemory', 'smdCap']],
  ['METAL · GLASS', ['contact', 'solder', 'alu', 'chrome', 'glass']],
  ['MEANING', ['on', 'onHot', 'memory', 'bit1', 'bit0', 'network', 'wrong', 'right']],
];
const S = 30, H = 9, PX = 46, PZ = 70, X0 = -(7 * PX) / 2;
// the print under it all: its far-left corner in the world (SX, SZ); a world point (x, z) is (x - SX, z - SZ) on it
const SX = X0 - S / 2 - 78, SZ = -PZ - S / 2 - 8, W = X0 + 7 * PX + S / 2 + 10 - SX, D = PZ + S / 2 + 16 - SZ;
function build() {
  const g = new THREE.Group();
  ROWS.forEach(([, list], ri) => list.forEach((name, i) => {
    const x = X0 + i * PX, z = -PZ + ri * PZ;
    let tile;
    if (name.startsWith('pcb:')) { const role = name.slice(4); tile = DS.rbox(S, H, S, DS.pcbTop(role, 60), { side: DS.pcbSide(H, role) }); }
    else if (name === 'glass') {
      tile = new THREE.Group();
      tile.add(DS.rbox(S * .5, H * .6, S * .18, 'on', { bevel: 'soft' }));
      tile.add(DS.rbox(S, H, S, 'glass', { bevel: 'soft' }));
    } else tile = DS.rbox(S, H, S, name, { bevel: 'round' });
    tile.position.set(x, 0, z); g.add(tile);
  }));
  const sheet = DS.print(W, D, (c) => {
    ROWS.forEach(([title, list], ri) => {
      const zRow = -PZ + ri * PZ - SZ;
      DS.text(c, title, 4, zRow, 4.2, { face: 'strong', col: 'ink', base: 'middle' });
      list.forEach((name, i) => DS.text(c, name.replace('pcb:', ''), X0 + i * PX - SX, zRow + S / 2 + 7, 3.2, { col: 'inkSoft', align: 'center', base: 'middle' }));
    });
  }, { ppu: 10 });
  sheet.position.set(SX + W / 2, 0, SZ + D / 2);
  g.add(sheet);
  return g;
}
