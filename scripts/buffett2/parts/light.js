// The light: the reference sheets are evenly lit, so the desk's sun band is off (the paper fully in the sun, short
// shadows down-left). Its channels are kept so the take kit can key them; k brings the series' band back if ever wanted.
function build(p, x) { const g = new THREE.Group(); g.userData.noShadow = true; return g; }
function update(o, p, ch, x) {
  PD.U.pdRect.value.set(-1600, -900, 1 / 3200, 1 / 1800);
  pdGoboDraw(ch.x === undefined ? 800 : ch.x, ch.y === undefined ? 450 : ch.y, ch.size || 1100, ch.k ? clamp(ch.k) * .8 : 0, (x && x.t) || 0);
}
