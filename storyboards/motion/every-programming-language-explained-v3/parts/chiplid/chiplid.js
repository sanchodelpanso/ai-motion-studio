// A closed processor (2026-11-16 rebuild: "from Java on, the CPU is one block"): a black package that comes down over an
// open processor and hides its insides for good, its name engraved large on top (ARM, X86) with the maker's logo, a row of
// core lamps along one edge and a busy lamp. From chapter 5 on a processor is only this.
// params: name, logo (maker's logo id), w, d (the package, 620 × 530), cores (core lamps, 4), coreCols (each lamp's colour
// when lit; the like's coral by default).
// channels: shut 0 → 1 the package comes down from above and settles over what is under it; busy 0 → 1 its busy lamp
// glows; cores 0 → n how many core lamps are lit (in order; a fraction fades the next one in).
const __clK = { PKG: '#17181b', PKGS: '#0e0f11', ENG: '#9aa0a8', ENGD: '#5d6168', LAMP: '#2a2d32', LED: '#ff6a3d' };
function __clC(v) { return Math.max(0, Math.min(1, v)); }
function __clE(k) { const t = __clC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function build(p) {
  const g = new THREE.Group(), U = {}, w = Number(p.w) || 620, d = Number(p.d) || 530, H = 52, n = Math.max(0, Number(p.cores ?? 4));
  const pkg = new THREE.Group(); g.add(pkg); U.pkg = pkg;
  pkg.add(rbox(w, H, d, __clK.PKG, { r: 10, side: __clK.PKGS }));
  // the engraving: the name large, the maker's logo, a part line
  const top = ink(w - 20, d - 20, (c, W, D) => {
    if (p.logo) logo(c, String(p.logo), 34, 30, 64, 64, '#8b9098');
    txt(c, String(p.name || 'CPU'), W / 2, D / 2 + 6, Math.min(150, D * .3), { font: 'cond', weight: 800, col: __clK.ENG, align: 'center', base: 'middle', track: .08 });
    txt(c, String(p.sub || ''), W / 2, D / 2 + Math.min(150, D * .3) * .62, 22, { font: 'cond', weight: 700, col: __clK.ENGD, align: 'center', base: 'middle', track: .3 });
    c.strokeStyle = __clK.ENGD; c.lineWidth = 2; c.beginPath(); c.arc(W - 46, D - 42, 9, 0, 7); c.stroke();
  }, { ppu: 4, lit: true, state: 1 }); top.position.y = H + .25; top.material.depthWrite = false; pkg.add(top);
  // core lamps along the near edge, a busy lamp at the corner
  const cols = (Array.isArray(p.coreCols) ? p.coreCols : []).map(String);
  U.lamps = [...Array(n)].map((_, i) => { const m = new THREE.Mesh(__shared('clLamp', () => new ADD.RoundedBoxGeometry(46, 4, 22, 2, 1.5)), mat(__clK.LAMP).clone()); m.position.set(-(n - 1) * 30 + i * 60, H + 2, d / 2 - 46); m.userData.on = cols[i] || __clK.LED; pkg.add(m); return m; });
  U.busy = new THREE.Mesh(__shared('clBusy', () => new THREE.SphereGeometry(7, 14, 10)), glow(__clK.LED).clone()); U.busy.material.transparent = true; U.busy.position.set(w / 2 - 40, H + 4, d / 2 - 46); U.busy.userData.flat = true; pkg.add(U.busy);
  pkg.traverse(o => { if (o.isMesh && !o.userData.flat) { o.castShadow = true; o.receiveShadow = true; } }); top.castShadow = false;
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, shut = __clE(ch.shut ?? 1), busy = __clC(ch.busy ?? 0), cores = Math.max(0, ch.cores ?? 0);
  g.visible = shut > .002; U.pkg.position.y = (Number(p.drop) || 320) * (1 - shut);
  U.busy.material.opacity = .15 + .85 * busy; U.busy.visible = busy > .01;
  U.lamps.forEach((m, i) => { const k = __clC(cores - i); m.material.color.set(__clK.LAMP).lerp(new THREE.Color(m.userData.on), Math.round(k * 20) / 20); if (m.material.emissive) m.material.emissive.set(m.userData.on).multiplyScalar(.55 * k); });
}
