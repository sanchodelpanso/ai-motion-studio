const MONO = '"JetBrains Mono", Menlo, monospace';
function build(p) {
  const g = new THREE.Group();
  const C = 11, COLS = 14, ROWS = 8, W = COLS * C, D = ROWS * C, T = 3;
  const base = rbox(W + 80, T, D + 58, P.silicon, { r: 3, side: P.siliconSide }); base.position.set(0, 0, 9); g.add(base);
  const open = new Set(), segs = [];
  const X = c => -W / 2 + (c + .5) * C, Z = r => -D / 2 + (r + .5) * C;
  const lane = (pts, col, wd) => { for (let i = 0; i < pts.length - 1; i++) { const [c0, r0] = pts[i], [c1, r1] = pts[i + 1]; const n = Math.max(Math.abs(c1 - c0), Math.abs(r1 - r0)); for (let k = 0; k <= n; k++) open.add((c0 + Math.sign(c1 - c0) * k) + ',' + (r0 + Math.sign(r1 - r0) * k)); segs.push([X(c0), Z(r0), X(c1), Z(r1), col, wd]); } };
  lane([[-1, 2], [4, 2], [4, 1], [9, 1], [9, 2], [14, 2]], P.signal, 1.6);
  lane([[-1, 5], [3, 5], [3, 4], [10, 4], [10, 3], [14, 3]], P.signal, 1.6);
  lane([[12, 8], [12, 4]], P.signal, .9);
  for (const [x0, z0, x1, z1, col, wd] of segs) {
    const len = Math.hypot(x1 - x0, z1 - z0) + wd, m = new THREE.Mesh(new THREE.BoxGeometry(x1 !== x0 ? len : wd, .3, z1 !== z0 ? len : wd), glow(col));
    m.position.set((x0 + x1) / 2, T + 1.2, (z0 + z1) / 2); g.add(m);
  }
  const KIND = ['AND', 'OR', 'XOR', 'NOT', 'NAND', 'OR', 'AND', 'NOR'];
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const key = c + ',' + r, x = X(c), z = Z(r), kind = KIND[Math.floor(rnd() * KIND.length)];
    if (open.has(key)) {
      const sunk = rbox(C - 2.4, .8, C - 2.4, '#262a31', { r: .8, side: '#1a1d22' }); sunk.position.set(x, T, z); g.add(sunk);
    } else {
      const h = 6 + rnd() * 1.2;
      const b = rbox(C - 2.2, h, C - 2.2, '#1c2027', { r: .9, bevel: .4, side: '#111419' }); b.position.set(x, T, z); g.add(b);
      const lab = printed(C - 3, 3, kind, { color: '#7d8896', size: 2, weight: 700, font: MONO }); lab.position.set(x, T + h + .06, z); g.add(lab);
    }
  }
  const block = (name, sym, x, z, w, d, lit, val, vz) => {
    const b = rbox(w, 9, d, '#15171b', { r: 1.4, bevel: .5, side: '#0e1013' }); b.position.set(x, T, z); g.add(b);
    const t = printed(w * .92, 5, name, { color: '#d6dde3', size: name.length > 6 ? 2.8 : 3.4, weight: 800, font: MONO }); t.position.set(x, T + 9.06, z - d * .2); g.add(t);
    if (sym) { const s = printed(10, 10, sym, { color: lit ? '#ffe2b3' : '#6b7480', size: 8, weight: 300, font: MONO }); s.position.set(x, T + 9.06, z + d * .18); g.add(s); }
    if (lit) { const ring = new THREE.Mesh(new THREE.BoxGeometry(w + 1.2, .3, d + 1.2), glow(P.signal)); ring.position.set(x, T + .2, z); g.add(ring); }
    if (val) { const v = printed(val.length * 4 + 4, 7, val, { color: P.signalHot, size: 5, weight: 800, font: MONO }); v.position.set(x, T + .2, z + vz); g.add(v); }
  };
  block('REG A', '', -W / 2 - 16, Z(2), 22, 16, true, 'A = 5', 13);
  block('REG B', '', -W / 2 - 16, Z(5), 22, 16, true, 'B = 3', 13);
  block('ADD', '+', W / 2 + 18, (Z(2) + Z(3)) / 2, 24, 22, true, '= 8', -17);
  block('MULTIPLY', '×', W / 2 + 18, (Z(5) + Z(6)) / 2 + 4, 24, 22, false, '', 0);
  const pat = '10010011';
  for (let i = 0; i < 8; i++) {
    const x = X(5 + i), on = pat[i] === '1';
    const pad = rbox(6, 1.4, 5, '#2a2e35', { r: .8, side: '#1d2025' }); pad.position.set(x, T, D / 2 + 7); g.add(pad);
    if (on) pad.traverse(o => { if (o.isMesh) o.material = glow(P.signal); });
  }
  const plate = rbox(120, .6, 11, '#0d0f12', { r: 2, side: '#08090b' }); plate.position.set(X(8.5), T, D / 2 + 20); g.add(plate);
  const k = printed(30, 6, 'COMMAND', { color: '#8d97a3', size: 3.4, weight: 600, font: MONO }); k.position.set(X(8.5) - 42, T + .66, D / 2 + 20); g.add(k);
  const tx = printed(80, 9, 'ADD A + B', { color: '#ffe2b3', size: 5.4, weight: 800, font: MONO }); tx.position.set(X(8.5) + 14, T + .66, D / 2 + 20); g.add(tx);
  return g;
}
function update(obj, p, ch) {}
