// Who supplies the most (samsung: HBM's makers ranked): params.logos (asset ids) as cream bars standing side by side,
// tallest first (params.heights, mm), each logo on its face; there are no figures. Channel n: how many bars have risen,
// 0 → count.
function build(p) {
  const logos = Array.isArray(p.logos) && p.logos.length ? p.logos.map(String) : ['sk-hynix-logo', 'samsung-logo', 'micron-logo'];
  const hs = Array.isArray(p.heights) && p.heights.length ? p.heights.map(Number) : [260, 170, 110];
  const o = new THREE.Group(), bars = [], W = 110;
  logos.forEach((id, i) => {
    const b = DS.named(new THREE.Group(), `rank-${i + 1}`); b.position.x = i * (W + 14); o.add(b);
    const H = hs[i] ?? 100, body = DS.box(W, H, 80, 'plinth', { bevel: 2 }); b.add(body);
    const face = DS.printFront(W - 14, 46, (c, cw, chh) => DS.logo(c, id, 4, 4, cw - 8, chh - 8), { ppu: 10, state: { r: '' } });
    face.position.set(0, H - 32, 40.4); b.add(face);
    bars.push({ b, face, id });
  });
  o.userData.k = { bars };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, n = ch.n ?? k.bars.length;
  k.bars.forEach((q, i) => { DS.reprint(q.face, { r: DS.ready(q.id) }); const f = DS.ease.out(DS.clamp01(n - i)); q.b.visible = f > .002; q.b.scale.y = Math.max(.001, f); });
}
