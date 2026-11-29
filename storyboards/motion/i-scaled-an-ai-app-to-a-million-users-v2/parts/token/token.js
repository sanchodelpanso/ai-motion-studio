// Traffic tokens (sheet 01): what moves along the floor. p.kind request: a flat teal tile printed "request" (p.text;
// p.color and p.ink its colour and its type, by palette name: a response is inkSoft printed in paper);
// bot: a coral cube printed "bot" on its front; bead: a small ball (p.color, teal by default). glow (0 → 1) lights it;
// blocked (0 → 1) turns a request coral; pop (0 → 1) a bounce as it arrives.
function build(p) {
  const kind = String(p.kind || 'request'), o = new THREE.Group(), body = new THREE.Group(); body.name = `token-${kind}`;
  const k = { body, kind };
  if (kind === 'bot') {
    const s = Number(p.size) || 38; k.m = mat(String(p.color || P.coral), { own: true }); k.base = new THREE.Color(String(p.color || P.coral));
    body.add(slab(s, s, s, k.m, { r: s * .1, b: s * .09, bb: s * .06 }));
    const lab = decalFront(s * .7, s * .4, (c, W, H) => write(c, String(p.text ?? 'bot'), W / 2, H / 2, H * .42, { align: 'center', col: '#5a2a1f' }), { y: s * .26, z: s / 2 + .05 });
    body.add(lab);
  } else if (kind === 'bead') {
    const r = Number(p.size) || 8; k.m = mat(String(p.color || P.teal), { own: true }); k.base = new THREE.Color(String(p.color || P.teal));
    const b = ball(r, k.m); b.position.y = r; body.add(b);
  } else {
    // colour and ink by the palette name (P.<name>), or as given: a response is soft ink, printed in paper
    const pal = v => v ? String(P[v] ?? v) : "", col = pal(p.color) || P.teal, ink = pal(p.ink) || "#22332f";
    const w = Number(p.w) || 66, d = Number(p.d) || 40, t = 7; k.m = mat(col, { own: true }); k.base = new THREE.Color(col);
    body.add(slab(w, t, d, k.m, { r: 6, b: 2.2, bb: 1.4 }));
    const lab = decal(w * .86, d * .62, (c, W, H) => { const tx = String(p.text ?? 'request'), px0 = H * .42, px = Math.min(px0, px0 * W * .92 / Math.max(1, textW(tx, px0))); write(c, tx, W / 2, H / 2, px, { align: 'center', col: ink }); }, { y: t });
    lab.rotation.y = 0; body.add(lab);
  }
  const halo = glow(kind === 'bot' ? P.coralGlow : P.tealGlow, 120, 0); halo.position.y = 24; o.add(halo); k.halo = halo;
  o.add(body); o.userData.k = k; return o;
}
function update(o, p, ch) {
  const k = o.userData.k, gl = clamp01(ch.glow ?? 0), bl = clamp01(ch.blocked ?? 0), pop = clamp01(ch.pop ?? 1);
  k.m.color.copy(k.base).lerp(new THREE.Color(P.coral), k.kind === 'bot' ? 0 : bl);
  k.m.emissive.set(bl > .5 || k.kind === 'bot' ? P.coralGlow : P.tealGlow); k.m.emissiveIntensity = gl * .35;
  const s = pop >= 1 ? 1 : Math.max(.001, 1 + Math.sin(pop * Math.PI) * .25 - (1 - pop) * .6);
  k.body.scale.setScalar(s); k.body.visible = pop > .01;
  k.halo.material.opacity = gl * .45; k.halo.visible = gl > .01;
}
