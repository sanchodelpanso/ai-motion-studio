// A porcelain block with words printed on its faces (the pictures' big "API Server" cube with "99% CPU" on its top, the
// DENIED wall, a numbered tag): p.w × p.h × p.d mm, rounded (p.r, 0: 14% of its smaller side); p.top, p.front (+z) and
// p.right (+x) its words ("/" breaks a line), p.px their size (0: fitted to the face), p.face (code | strong | label);
// p.color its porcelain, p.ink the words' colour. in (0 → 1) it grows up out of the paper; glow warms it; hot turns it
// coral and glowing (overloaded); dim greys it (switched off); teal (0 → 1) turns it teal (done, it works).
function build(p) {
  const w = Number(p.w) || 150, h = Number(p.h) || 150, d = Number(p.d) || 150, col = String(p.color || P.clay), ink = String(p.ink || P.ink), face = String(p.face || 'code');
  const o = new THREE.Group(), body = new THREE.Group(); body.name = 'block';
  const m = mat(col, { own: true }), r = Number(p.r) || Math.min(w, d) * .14;
  body.add(slab(w, h, d, m, { r, b: Math.min(h, w, d) * .12, bb: Math.min(h, w, d) * .06 }));
  const fitPx = (s, W, H) => { const L = s.split('/'), n = Math.max(...L.map(x => x.trim().length), 1); return Number(p.px) || Math.min(H * .62 / L.length, W * .84 / n / .74); };
  const lines = (c, s, W, H) => { const L = s.split('/').map(x => x.trim()), px = fitPx(s, W, H); L.forEach((x, i) => write(c, x, W / 2, H / 2 + (i - (L.length - 1) / 2) * px * 1.25, px, { align: 'center', col: ink, face })); };
  if (p.top) body.add(decal(w * .86, d * .86, (c, W, H) => lines(c, String(p.top), W, H), { y: h, lit: false }));
  if (p.front) body.add(decalFront(w * .86, h * .7, (c, W, H) => lines(c, String(p.front), W, H), { y: h * .14, z: d / 2 + .05, lit: false }));
  if (p.right) { const f = decalFront(d * .86, h * .7, (c, W, H) => lines(c, String(p.right), W, H), { y: h * .14, z: 0, lit: false }); const g = new THREE.Group(); g.add(f); g.rotation.y = Math.PI / 2; g.position.x = w / 2 + .08; body.add(g); }
  const halo = glow(P.coralGlow, Math.max(w, d) * 3, 0); halo.position.y = h * .5; o.add(halo);
  o.add(body); o.userData.k = { body, m, halo, base: new THREE.Color(col) }; return o;
}
function update(o, p, ch) {
  const k = o.userData.k, inn = clamp01(ch.in ?? 1), gl = clamp01(ch.glow ?? 0), hot = clamp01(ch.hot ?? 0), dim = clamp01(ch.dim ?? 0);
  const e = inn <= 0 ? .001 : Math.min(1.06, (1 - Math.pow(1 - inn, 3)) * (1 + Math.sin(inn * Math.PI) * .07));
  k.body.scale.set(.6 + .4 * Math.min(1, e), e, .6 + .4 * Math.min(1, e)); k.body.visible = inn > .01;
  const tl = clamp01(ch.teal ?? 0);
  k.m.color.copy(k.base).lerp(new THREE.Color(P.tealSoft), tl * .9).lerp(new THREE.Color(P.coralSoft), hot * .85).lerp(new THREE.Color(P.clayDark), dim * .55);
  k.m.emissive.set(hot > gl ? P.coral : '#fff1d6'); k.m.emissiveIntensity = Math.max(gl * .22, hot * .2);
  k.halo.material.opacity = hot * .5 * inn; k.halo.visible = hot > .01 && inn > .01;
}
