// A tool's real logo on a porcelain keycap (beside the piece the voice names): a rounded cap, the logo (p.logo, a board
// asset) printed on its top in one ink (p.mono 0: its own colours; the plan's review: brand reds read as alarms). in (0 → 1) it pops up out of the paper; glow (0 → 1) it lights.
function build(p) {
  const s = Number(p.size) || 44, t = s * .3, o = new THREE.Group(), body = new THREE.Group(); body.name = 'logotile';
  const m = mat(P.clay, { own: true }); body.add(slab(s, t, s, m, { r: s * .18, b: t * .32, bb: t * .16 }));
  const draw = (c, W, H) => { const img = DS.asset(String(p.logo || '')); if (!img) return; const k = Math.min(W / img.w, H / img.h); c.drawImage(img.img, (W - img.w * k) / 2, (H - img.h * k) / 2, img.w * k, img.h * k); if (p.mono !== 0) { c.globalCompositeOperation = 'source-in'; c.fillStyle = String(p.ink || '#4f493f'); c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over'; } };
  const face = decal(s * .66, s * .66, draw, { y: t, ppu: 14, lit: false, state: { ready: DS.ready([p.logo]) } }); body.add(face);
  const halo = glow(P.tealGlow, s * 2.8, 0); halo.position.y = t; o.add(halo);
  o.add(body); o.userData.k = { body, m, face, halo }; return o;
}
function update(o, p, ch) {
  const k = o.userData.k, inn = clamp01(ch.in ?? 1), gl = clamp01(ch.glow ?? 0);
  const s = inn <= 0 ? .001 : Math.min(1.1, (1 - Math.pow(1 - inn, 3)) * (1 + Math.sin(inn * Math.PI) * .12));
  k.body.scale.setScalar(s); k.body.visible = inn > .01;
  redecal(k.face, { ready: DS.ready([p.logo]) });
  k.m.emissive.set('#fff1d6'); k.m.emissiveIntensity = gl * .25; k.halo.material.opacity = gl * .4 * inn; k.halo.visible = gl > .01 && inn > .01;
}
