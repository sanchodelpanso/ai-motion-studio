// A closed processor (2026-11-16 rebuild: "from Java on, the CPU is one block"): a black package that comes down over an
// open processor and hides its insides for good, its name engraved large on top (ARM, X86) with the maker's logo, a row of
// core lamps along one edge and a busy lamp. From chapter 5 on a processor is only this.
// params: name, logo (maker's logo id), w, d (the package, 620 × 530), cores (core lamps, 4), coreCols (each lamp's colour
// when lit; the on-switch coral #ec6240 by default, a core glowing inside the dark glass pad).
// channels: shut 0 → 1 the package comes down from above and settles over what is under it; busy 0 → 1 its busy lamp
// glows; cores 0 → n how many core lamps are lit (in order; a fraction fades the next one in).
const __clK = { PKG: '#e9ecef', PKGS: '#cfd4da', /* (frosted try) */ ENG: '#6b727b', ENGD: '#8a9098', LAMP: '#c9ced5', /* (frosted) a core at rest is a light grey lamp */ LED: P.signal };
function __clC(v) { return Math.max(0, Math.min(1, v)); }
function __clE(k) { const t = __clC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function build(p) {
  const g = new THREE.Group(), U = {}, w = Number(p.w) || 620, d = Number(p.d) || 530, H = 52, n = Math.max(0, Number(p.cores ?? 4));
  const pkg = new THREE.Group(); g.add(pkg); U.pkg = pkg;
  // (frosted, the creator's comment 1104: "make cpu also with glass like cover so its partially visible internals") the package is
  // frosted glass; inside it a die, white blocks and orange traces with warm lights at their ends, softened by the glass
  // (a big package carries diagrams on its top (the race lanes): its glass milkier and its insides sparser, kept to the edges)
  { const big = w > 400, shell = rbox(w, H, d, '#ffffff', { r: 10, bevel: 1.6 }); shell.material = big ? frostGlass({ trans: .86, rough: .5, thick: 6 }) : frostGlass({ trans: .9, rough: .36, thick: 6 }); pkg.add(shell); U.shell = shell;
    const inn = innards(w - 30, d - 30, { seed: 3 + (String(p.name || 'CPU').charCodeAt(0) || 7), die: big ? [w * .62, d * .56] : [w * .34, d * .34], dieH: big ? 10 : undefined, blocks: big ? 12 : 7, traces: big ? 12 : 10, lights: big ? 10 : 10, unit: Math.min(w, d) * (big ? .07 : .11) });
    inn.position.y = 1.2; pkg.add(inn); }
  // the engraving: the name large, the maker's logo, a part line
  // (creator 1010) quiet 0 → 1: the engraved name, part line and logo fade, leaving the core lamps for what happens on them
  const top = ink(w - 20, d - 20, (c, W, D, st) => {
    const qa = 1 - Math.max(0, Math.min(1, (st && st.q) || 0)); c.save(); c.globalAlpha = qa;
    if (p.logo) logo(c, String(p.logo), 34, 30, 64, 64, '#8b9098');
    txt(c, String(p.name || 'CPU'), W / 2, D / 2 + 6, Math.min(150, D * .3), { font: 'cond', weight: 800, col: __clK.ENG, align: 'center', base: 'middle', track: .08 });
    txt(c, String(p.sub || ''), W / 2, D / 2 + Math.min(150, D * .3) * .62, 22, { font: 'cond', weight: 700, col: __clK.ENGD, align: 'center', base: 'middle', track: .3 });
    c.restore();
    // (creator, 2026-11-19 "why 2 circles?") bare: no engraved ring and no busy lamp, two circles that said nothing
    if (!p.bare) { c.strokeStyle = __clK.ENGD; c.lineWidth = 2; c.beginPath(); c.arc(W - 46, D - 42, 9, 0, 7); c.stroke(); }
    // the cores' names engraved under their lamps (near edge)
    (Array.isArray(p.coreNames) ? p.coreNames : []).slice(0, n).forEach((nm, i) => txt(c, String(nm), W / 2 - (n - 1) * 30 + i * 60, D - 13, 14, { font: 'cond', weight: 800, col: __clK.ENG, align: 'center', base: 'middle', track: .06 }));
  }, { ppu: 4, lit: true, state: { q: 0 } }); top.position.y = H + .25; top.material.depthWrite = false; pkg.add(top); U.top = top; U.H = H;
  // core lamps along the near edge, a busy lamp at the corner
  const cols = (Array.isArray(p.coreCols) ? p.coreCols : []).map(String).map(c => /^#2350d6$/i.test(c) ? '#6f8ee0' : c); // (frosted) core 2 a soft blue
  U.lamps = [...Array(n)].map((_, i) => { const m = new THREE.Mesh(__shared('clLamp', () => new ADD.RoundedBoxGeometry(46, 4, 22, 2, 1.5)), mat(__clK.LAMP).clone()); m.position.set(-(n - 1) * 30 + i * 60, H + 2, d / 2 - 46); m.userData.on = cols[i] || P.signal; pkg.add(m);
    // (comment 494) a lit pad is dark glass with a coral core glowing softly inside it, as a switch that is on; never a pad filled with the accent
    const warm = /^#(ff6a3d|ec6240)$/i.test(m.userData.on); // only coral glows (comment 503): a cobalt core lamp is lit cobalt, not a sky-blue glow
    const core = new THREE.Mesh(__shared('clCore', () => new ADD.RoundedBoxGeometry(24, 1.2, 7, 2, .5)), (warm ? glow(m.userData.on) : mat(m.userData.on)).clone()); core.material.transparent = true; core.material.opacity = 0; core.position.set(0, 1.5, 0); core.userData.flat = true; core.visible = false; m.add(core); m.userData.core = core;
    const halo = new THREE.Mesh(__shared('clHalo', () => new ADD.RoundedBoxGeometry(40, .6, 17, 2, .25)), glow(m.userData.on).clone()); halo.material.transparent = true; halo.material.opacity = 0; halo.userData.cold = !warm; halo.position.set(0, 1.2, 0); halo.userData.flat = true; halo.visible = false; m.add(halo); m.userData.halo = halo;
    // (frosted) a lit core also glows inside the glass under its lamp
    const ig = new THREE.Mesh(__shared('clInner', () => new ADD.RoundedBoxGeometry(50, 6, 24, 2, 2)), new THREE.MeshBasicMaterial({ color: new THREE.Color('#dfe3e8'), fog: false })); ig.position.set(m.position.x, H - 14, m.position.z); ig.castShadow = false; ig.userData.flat = true; pkg.add(ig); m.userData.inner = ig;
    return m; });
  U.busy = new THREE.Mesh(__shared('clBusy', () => new THREE.SphereGeometry(7, 14, 10)), glow(__clK.LED).clone()); U.busy.material.transparent = true; U.busy.position.set(w / 2 - 40, H + 4, d / 2 - 46); U.busy.userData.flat = true; pkg.add(U.busy);
  pkg.traverse(o => { if (o.isMesh && !o.userData.flat) { o.castShadow = true; o.receiveShadow = true; } }); top.castShadow = false;
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, shut = __clE(ch.shut ?? 1), busy = __clC(ch.busy ?? 0), cores = Math.max(0, ch.cores ?? 0);
  g.visible = shut > .002; U.pkg.position.y = (Number(p.drop) || 320) * (1 - shut);
  reink(U.top, { q: Math.round(__clC(ch.quiet ?? 0) * 20) / 20 });
  U.busy.material.opacity = .15 + .85 * busy; U.busy.visible = busy > .01 && !p.bare;
  U.lamps.forEach((m, i) => { const k = Math.round(__clC(cores - i) * 20) / 20, cr = m.userData.core; m.material.color.set(__clK.LAMP); if (m.material.emissive) m.material.emissive.set(m.userData.on).multiplyScalar(0); cr.visible = k > .01; cr.material.opacity = .9 * k; if (m.userData.inner) m.userData.inner.material.color.set('#dfe3e8').lerp(new THREE.Color(m.userData.on), k * .95); const hl = m.userData.halo; hl.visible = k > .01 && !hl.userData.cold; hl.material.opacity = .22 * k; });
}
