// One switch of the silicon's maze, magnified: a round patch of transistors laid on the die's grid (cell units each: a
// source and a drain, raised doped strips with their metal contacts, the gate bar across the channel between them),
// smaller towards the patch's edge where it melts into the die's own print; the cell in the middle is the switch we
// follow. on lights its gate amber, opens the channel under it (a glow from source to drain) and draws its output wire,
// then current runs down that wire, pulse after pulse on the clock (t0). labels names its parts flat beside them
// (source, gate, drain, and what it is), with thin leader lines.
const MONO = '"JetBrains Mono", Menlo, monospace';
function build(p) {
  const g = new THREE.Group(), cell = Number(p.cell) || 4.2, R = Math.max(1, Number(p.r) || 4);
  const cells = [];
  for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) if (i * i + j * j <= R * R + R * .5) cells.push([i, j]);
  const well = new THREE.BoxGeometry(cell * .9, .08, cell * .78), diff = new THREE.BoxGeometry(cell * .26, .24, cell * .62), bar = new THREE.BoxGeometry(cell * .13, .46, cell * .86), plug = new THREE.CylinderGeometry(cell * .045, cell * .045, .34, 12);
  well.translate(0, .04, 0); diff.translate(0, .12, 0); bar.translate(0, .23, 0); plug.translate(0, .41, 0);
  const std = (col, m, r) => new THREE.MeshStandardMaterial({ color: new THREE.Color(col), metalness: m, roughness: r });
  const wells = new THREE.InstancedMesh(well, std('#222830', .2, .6), cells.length), diffs = new THREE.InstancedMesh(diff, std('#4d5866', .35, .45), cells.length * 2);
  const bars = new THREE.InstancedMesh(bar, std('#9aa3ad', .7, .3), cells.length), plugs = new THREE.InstancedMesh(plug, std('#c9ced5', .9, .25), cells.length * 4);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(), pos = new THREE.Vector3();
  cells.forEach(([i, j], k) => {
    const e = Math.hypot(i, j) / (R + .5), sc = 1 - .45 * Math.pow(e, 3), x = i * cell, z = j * cell;
    one.setScalar(sc);
    wells.setMatrixAt(k, m4.compose(pos.set(x, 0, z), q, one));
    diffs.setMatrixAt(2 * k, m4.compose(pos.set(x - cell * .3 * sc, 0, z), q, one)); diffs.setMatrixAt(2 * k + 1, m4.compose(pos.set(x + cell * .3 * sc, 0, z), q, one));
    bars.setMatrixAt(k, m4.compose(pos.set(x, 0, z), q, one));
    for (const [n, sx, sz] of [[0, -1, -1], [1, -1, 1], [2, 1, -1], [3, 1, 1]]) plugs.setMatrixAt(4 * k + n, m4.compose(pos.set(x + sx * cell * .3 * sc, 0, z + sz * cell * .16 * sc), q, one));
  });
  for (const m of [wells, diffs, bars, plugs]) { m.instanceMatrix.needsUpdate = true; g.add(m); }
  // the switch we follow: its gate lit, the channel under it, its output wire out of its drain, its input dim
  const lit = new THREE.Mesh(new THREE.BoxGeometry(cell * .14, .48, cell * .88), glow(P.signal)); lit.position.y = .24; g.add(lit);
  const chanM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb25a'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false });
  const chan = new THREE.Mesh(new THREE.PlaneGeometry(cell * .62, cell * .5).rotateX(-Math.PI / 2), chanM); chan.position.y = .1; chan.userData.flat = true; g.add(chan);
  const path = [[cell * .3, cell * .2], [cell * 1.5, cell * .2], [cell * 1.5, cell * 1.5], [cell * 3.8, cell * 1.5]];
  const out = wire(path, { width: .9, y: .52 }); g.add(out.group);
  const input = new THREE.Mesh(new THREE.BoxGeometry(cell * 2.2, .12, .35), std('#3c434d', .4, .5)); input.position.set(-cell * 1.4, .47, -cell * .3); g.add(input);
  const pulses = [0, 1, 2].map(() => {
    const core = new THREE.Mesh(new THREE.SphereGeometry(.34, 12, 8), glow(P.signalHot)), halo = new THREE.Mesh(new THREE.SphereGeometry(.62, 12, 8), glow(P.signal, .45));
    for (const m of [core, halo]) { m.userData.flat = true; m.visible = false; g.add(m); }
    return { core, halo };
  });
  const at = [0];
  for (let i = 1; i < path.length; i++) at.push(at[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  // the names of its parts, flat on the silicon beside them, each with a thin leader line
  const labels = new THREE.Group(); labels.visible = false; g.add(labels);
  const lineM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#d9e3ec'), transparent: true, opacity: .75, depthWrite: false, fog: false, toneMapped: false });
  const tag = (text, x, z, size, col, from, align) => {
    // (drawn eight times larger and shrunk, so the type stays sharp this close)
    const w = text.length * size * .66 + .6, pr = printed(w * 8, size * 12, text, { color: col, size: size * 8, weight: 800, font: MONO });
    pr.scale.setScalar(1 / 8); pr.position.set(x + (align === 'left' ? w / 2 : align === 'right' ? -w / 2 : 0), .62, z); labels.add(pr);
    if (from) {
      const [fx, fz] = from, len = Math.hypot(x - fx, z - fz), ln = new THREE.Mesh(new THREE.BoxGeometry(len, .02, .05), lineM);
      ln.position.set((x + fx) / 2, .6, (z + fz) / 2); ln.rotation.y = -Math.atan2(z - fz, x - fx); ln.userData.flat = true; labels.add(ln);
      const dot = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .03, 12), lineM); dot.position.set(fx, .62, fz); dot.userData.flat = true; labels.add(dot);
    }
    return pr;
  };
  tag('SOURCE', -2.3, 2.75, .6, '#e8ecf0', [-cell * .3, cell * .22], 'right');
  tag('DRAIN', 2.3, 2.75, .6, '#e8ecf0', [cell * .3, cell * .22], 'left');
  tag('GATE', .9, -2.9, .6, '#ffe2b3', [0, -cell * .3], 'left');
  tag('ONE SWITCH · A TRANSISTOR (MOSFET)', -5.3, -4.15, .46, '#aab4bf', null, 'left');
  const onTag = tag('ON: CURRENT FLOWS', .2, 3.95, .48, '#ffb04a', null, 'left');
  g.userData = { lit, chanM, out, pulses, path, at, L: at[at.length - 1], t0: Number(p.t0) || 0, labels, onTag };
  return g;
}
function update(g, p, ch, x) {
  const u = g.userData, on = Math.max(0, Math.min(1, ch.on || 0));
  u.lit.visible = on > .02; u.lit.scale.y = .2 + .8 * on;
  u.chanM.opacity = on * .85;
  u.out.draw(on);
  u.labels.visible = (ch.labels || 0) > .5; u.onTag.visible = on > .9;
  u.pulses.forEach((s, k) => {
    const f = (((u.t0 + x.t) * .9 + k / 3) % 1 + 1) % 1, d = f * u.L;
    let i = 1;
    while (i < u.at.length - 1 && u.at[i] < d) i++;
    const a = u.path[i - 1], b = u.path[i], e = (d - u.at[i - 1]) / ((u.at[i] - u.at[i - 1]) || 1);
    const show = on >= .999;
    s.core.visible = s.halo.visible = show;
    s.core.position.set(a[0] + (b[0] - a[0]) * e, .9, a[1] + (b[1] - a[1]) * e); s.halo.position.copy(s.core.position);
  });
}
