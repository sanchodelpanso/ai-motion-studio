// The silicon inside a processor, as what it is: a maze of switches (a grid of transistor cells), input pads along its
// near edge carrying a pattern of bits (1 lit amber, 0 dark), two storage banks and two circuits, an adder and a
// multiplier; route lights the path the bits open through the maze ('add', 'mul', 'both': add lit and mul ghosted)
const MONO = '"JetBrains Mono", Menlo, monospace';
function build(p) {
  const g = new THREE.Group(), W = 180, D = 130, T = 3, bits = String(p.bits || '00000001'), route = String(p.route || 'none');
  if (p.solid === 'yes') g.userData.solid = true;
  g.add(rbox(W, T, D, P.silicon, { r: 3, side: P.siliconSide }));
  const top = surface(W - 6, D - 6, 'maze-' + bits + route, (c, w, d) => {
    c.fillStyle = P.silicon; c.fillRect(0, 0, w, d);
    const cell = 4.2, nx = Math.floor((w - 20) / cell), ny = Math.floor((d - 24) / cell), ox = 12, oy = 10;
    let a = 11; const r = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const x = ox + i * cell, y = oy + j * cell;
      c.fillStyle = r() < .5 ? '#323943' : '#2a3038'; c.fillRect(x + .5, y + .5, cell - 1, cell - 1);
      c.fillStyle = '#4e5866'; if (r() < .6) c.fillRect(x + cell * .3, y + .8, .6, cell - 1.6); if (r() < .6) c.fillRect(x + .8, y + cell * .55, cell - 1.6, .6);
    }
    const path = (pts, col, wd, dash) => { c.save(); c.strokeStyle = col; c.lineWidth = wd; c.lineJoin = 'round'; c.setLineDash(dash || []); c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); c.restore(); };
    const toAdd = [[36, d * .3], [70, d * .3], [70, d * .46], [112, d * .46], [112, d * .36], [w - 44, d * .36]], toAdd2 = [[36, d * .7], [84, d * .7], [84, d * .5], [112, d * .5]];
    const toMul = [[36, d * .3], [58, d * .3], [58, d * .62], [126, d * .62], [126, d * .72], [w - 44, d * .72]];
    if (route === 'add' || route === 'both') { path(toAdd, P.signal, 1.5); path(toAdd2, P.signal, 1.5); }
    if (route === 'mul' || route === 'both') path(toMul, route === 'both' ? 'rgba(255,166,48,.4)' : P.signal, 1.3, route === 'both' ? [3, 2] : null);
  }, 8);
  top.position.y = T + .02; g.add(top);
  const block = (x, z, w, d, name) => { const b = rbox(w, 4, d, P.part, { r: 1.2, side: P.partSide }); b.position.set(x, T, z); g.add(b); const t = printed(w * .9, d * .6, name, { color: P.chalk, size: 4.6, weight: 700, font: MONO }); t.position.set(x, T + 4.05, z); g.add(t); };
  block(-W / 2 + 22, -D * .2, 22, 18, 'A'); block(-W / 2 + 22, D * .2, 22, 18, 'B');
  block(W / 2 - 26, -D * .14, 30, 20, 'ADD'); block(W / 2 - 26, D * .22, 30, 20, 'MUL');
  if (route === 'add' || route === 'both') g.add(at(outline(35, 25, 1.2, { col: P.signal, y: T + .3 }), W / 2 - 26, 0, -D * .14));
  if (route === 'mul') g.add(at(outline(35, 25, 1.2, { col: P.signal, y: T + .3 }), W / 2 - 26, 0, D * .22));
  bits.split('').forEach((b, i) => {
    const x = -W * .32 + i * W * .09, pad = rbox(6, 1.4, 6, P.partTop, { r: .8, side: P.partSide }); pad.position.set(x, T, D / 2 - 6);
    if (b === '1') pad.traverse(o => { if (o.isMesh) o.material = glow(P.signal); });
    g.add(pad);
    const t = printed(6, 6, b, { color: b === '1' ? P.signalHot : P.chalkSoft, size: 4.6, weight: 700, font: MONO }); t.position.set(x, .1, D / 2 + 4); g.add(t);
  });
  return g;
}
function update() {}