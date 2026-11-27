// Healthy, done, working (the creator's comment 32: the check coin means verified, nothing else): a pool of teal light
// on the paper under a piece, as the sheets' glows tint the cream. p.size its width (mm). in (0 → 1) it comes up.
function build(p) {
  const o = new THREE.Group(), s = Number(p.size) || 200, pl = pool(P.tealGlow, s, 0);
  pl.userData.noOwn = true; o.add(pl); o.userData.k = { pl }; return o;
}
function update(o, p, ch) { const k = o.userData.k, a = clamp01(ch.in ?? 1); k.pl.material.opacity = a * .55; k.pl.visible = a > .01; }
