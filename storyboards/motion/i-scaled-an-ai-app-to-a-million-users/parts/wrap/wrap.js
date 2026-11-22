// A paper slip stuck round a cylinder's side (2026-11-20, the creator's comment 36: Postgres "with paper notes on its
// side", their picture of the pot with typed notes): a strip of white paper bent to the cylinder (params.r, mm), its
// middle at angle params.a (degrees about the vertical, 0 facing the node's +z), params.w along the side and params.h
// high (mm), its foot params.y above the node. Typed in the worn typewriter: params.title, then params.lines.
// Channels: stick (0 → 1: it comes in a little off the clay and settles flat on it), typed (0 → 1: title and lines typed
// in), hi (0 → 1: the last line outlined, an address that matters), flash (0 → 1: a highlighter band runs down it).
function build(p) {
  const R = Number(p.r) || 72, W = Number(p.w) || 70, H = Number(p.h) || 40, a0 = (Number(p.a) || 0) * Math.PI / 180, title = String(p.title || ''), lines = Array.isArray(p.lines) ? p.lines.map(String) : [];
  const ppu = 9, cv = document.createElement('canvas'); cv.width = Math.round(W * ppu); cv.height = Math.round(H * ppu);
  const g2 = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const tilt = (Number(p.tilt) || 0) * Math.PI / 180, all = title.length + lines.join('').length;
  const paint = (s) => {
    const c = g2; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.scale(ppu, ppu);
    // the paper, a little off-white, its edges a hair darker (cut paper, no outline)
    c.fillStyle = P.card; c.fillRect(0, 0, W, H);
    const gr = c.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, 'rgba(120,108,92,.10)'); gr.addColorStop(.06, 'rgba(120,108,92,0)'); gr.addColorStop(.94, 'rgba(120,108,92,0)'); gr.addColorStop(1, 'rgba(120,108,92,.12)'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
    c.save(); c.translate(W / 2, H / 2); c.rotate(tilt); c.translate(-W / 2, -H / 2);
    let left = Math.round(DS.clamp01(s.typed) * all);
    const px = Number(p.px) || Math.min(H / (lines.length + 1.6) * .78, 8.5), x0 = 5.5, ink = 'rgba(40,36,33,.9)';
    let y = 4 + px * .7;
    if (title) { const t = title.slice(0, Math.max(0, left)); left -= title.length; if (t) DS.text(c, t, x0, y, px * 1.08, { font: 'pen', face: 'code', col: ink, base: 'middle' }); y += px * 3.0; }
    lines.forEach((ln, i) => {
      const t = ln.slice(0, Math.max(0, left)); left -= ln.length; if (t) DS.text(c, t, x0, y, px, { font: 'pen', face: 'code', col: ink, base: 'middle' });
      // the ring (review comment 41): coral like every emphasis, about twice the old hairline, held clear of the glyphs
      if (i === lines.length - 1 && s.hi > 0) { c.save(); c.globalAlpha = Math.min(1, s.hi); c.strokeStyle = P.coral; c.lineWidth = 1.4; DS.rr(c, x0 - 3.4, y - px * 1.3, Math.min(W - x0 * 2 + 6.8, DS.textWidth(ln, px, { font: 'pen', face: 'code' }) + 6.8), px * 2.55, 2.4); c.stroke(); c.restore(); }
      y += px * 1.75;
    });
    // the rule (review comment 41): under the values, never through them
    if (title && DS.clamp01(s.typed) >= 1) { const yr = y - px * 1.75 + px * 1.5; c.strokeStyle = 'rgba(40,36,33,.45)'; c.lineWidth = .35; c.beginPath(); c.moveTo(x0, yr); c.lineTo(W - x0, yr); c.stroke(); }
    c.restore();
    // flash (0 → 1): a soft highlighter band runs down the slip once (rows being read)
    if (s.flash > 0 && s.flash < 1) { const yb = -6 + s.flash * (H + 12); c.fillStyle = 'rgba(236,206,96,.42)'; c.fillRect(2, yb - 4, W - 4, 8); }
    tex.needsUpdate = true;
  };
  // the strip: a piece of an open cylinder a hair outside the clay, centred on a0
  const span = W / R, geo = new THREE.CylinderGeometry(R + .7, R + .7, H, Math.max(8, Math.round(span * 24)), 1, true, a0 - span / 2, span);
  geo.translate(0, H / 2, 0);
  const mat = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: new THREE.Color('#ffffff'), emissiveIntensity: .32, roughness: .92, metalness: 0, envMapIntensity: .5, transparent: true, side: THREE.FrontSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const strip = new THREE.Mesh(geo, mat); strip.castShadow = false; strip.receiveShadow = true;
  const o = new THREE.Group(), lift = new THREE.Group(); lift.position.y = Number(p.y) || 0; lift.add(DS.named(strip, 'wrap-paper')); o.add(DS.named(lift, 'wrap'));
  o.userData.k = { strip, mat, paint, a0, want: '' };
  paint({ typed: 1, hi: 0, flash: 0 });
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, st = DS.clamp01(ch.stick ?? 1);
  // it comes in a little off the clay (pushed out along its own middle) and settles; unseen until it starts
  const off = (1 - st) * 9; k.strip.position.set(Math.sin(k.a0) * off, (1 - st) * 4, Math.cos(k.a0) * off); k.strip.visible = st > .01; k.mat.opacity = Math.min(1, st * 2.5);
  const s = { typed: Math.round(DS.clamp01(ch.typed ?? 1) * 40) / 40, hi: Math.round(DS.clamp01(ch.hi ?? 0) * 20) / 20, flash: Math.round(DS.clamp01(ch.flash ?? 0) * 30) / 30 }, want = JSON.stringify(s);
  if (want !== k.want) { k.want = want; k.paint(s); }
}
