// A processor, by params.kind: 'core' Intel's desktop processor today (a dark green substrate, a silver heat spreader
// with Intel's logo and CORE ULTRA etched on it, gold pads round its edge); '386' the 1985 processor (a square grey
// ceramic package with a gold lid, i386); 'laptop' and 'server' (black packages, CORE and XEON). params.scale its size
// (1 = 108 mm across for 'core'). Channel glow: its mark lit warm, never a pool on the paper (0 → 1).
function build(p) {
  const kind = String(p.kind || 'core'), s = Number(p.scale) || 1, o = new THREE.Group(), g = DS.named(new THREE.Group(), `cpu-${kind}`); o.add(g);
  const logoId = String(p.logo || 'intel-logo');
  let mark = null;
  if (kind === '386') {
    const W = 64 * s, body = DS.box(W, 5 * s, W, '#b9b4ab', { bevel: 1.2 * s }); g.add(body);
    const lid = DS.box(W * .5, .7 * s, W * .5, 'contact', { bevel: .3 }); lid.position.y = 5 * s; g.add(lid);
    mark = DS.print(W * .46, W * .3, (c, cw, cd) => { DS.text(c, 'i386', cw / 2, cd * .45, cd * .34, { face: 'strong', col: '#3a352f', align: 'center', base: 'middle' }); DS.text(c, 'DX', cw / 2, cd * .82, cd * .18, { face: 'code', col: '#3a352f', align: 'center', base: 'middle' }); }, { ppu: 16, state: {} });
    mark.position.set(0, 5.8 * s, W * .34); g.add(mark);
  } else if (kind === 'core') {
    const W = 108 * s, D = 90 * s;
    const sub = DS.box(W, 2.6 * s, D, '#1f3a30', { bevel: .6 * s }); g.add(DS.named(sub, 'cpu-substrate'));
    const pads = []; for (let i = 0; i < 22; i++) for (const zz of [-1, 1]) pads.push([-W * .42 + i * W * .84 / 21, 2.6 * s, zz * D * .45, 1.6 * s, .25, 2.4 * s]);
    g.add(DS.boxes(pads, 'contact'));
    const ihs = DS.rbox(W * .76, 3.4 * s, D * .82, 'alu', { r: 6 * s, bevel: .8 * s }); ihs.position.y = 2.6 * s; g.add(DS.named(ihs, 'cpu-lid'));
    mark = DS.print(W * .7, D * .7, (c, cw, cd) => {
      if (!DS.logo(c, logoId, cw * .12, cd * .1, cw * .5, cd * .36, { tint: '#55595f' })) DS.text(c, 'intel', cw * .14, cd * .3, cd * .2, { face: 'strong', col: '#55595f' });
      DS.text(c, 'CORE ULTRA', cw * .12, cd * .62, cd * .1, { face: 'strong', col: '#55595f', track: .12 });
      DS.text(c, '9  285K', cw * .12, cd * .8, cd * .075, { face: 'code', col: '#6a6e74' });
    }, { ppu: 10, state: { r: '' } });
    mark.position.y = 6.05 * s; g.add(DS.named(mark, 'cpu-mark'));
  } else {
    const W = 70 * s, c0 = DS.chip(W, W * .8, 4 * s, { pins: 'none', label: kind === 'server' ? 'XEON' : 'CORE', sub: 'intel' }); g.add(c0);
    const sub = DS.box(W * 1.25, 1.6 * s, W, '#1f3a30', { bevel: .4 }); sub.position.y = -1.6 * s; g.position.y = 1.6 * s; g.add(sub);
  }
  // (2026-11-16, review) no ring of light on the paper: the glow warms the chip's own top
  const glowM = []; g.traverse(m => { if (m.isMesh && m.material && !m.material.map && 'emissive' in m.material) { m.material = m.material.clone(); m.material.emissive = new THREE.Color('#ffb070'); m.material.emissiveIntensity = 0; glowM.push(m.material); } });
  o.userData.k = { mark, glowM, logoId };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k;
  if (k.mark) DS.reprint(k.mark, { r: DS.ready(k.logoId) });
  for (const m of k.glowM) m.emissiveIntensity = DS.clamp01(ch.glow ?? 0) * .3;
}
