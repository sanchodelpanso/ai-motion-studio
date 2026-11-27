// Dev laptop (sheet 03): a porcelain laptop, its lid open, the screen a colour with its system's name on it: p.os mac
// (grey, macOS), win (teal, Win), linux (coral, Linux); p.label another name. open (0 → 1) the lid opens; glow (0 → 1)
// the screen lights; ok (0 → 1) a tick on the screen (it works on this machine), bad (0 → 1) a cross.
function build(p) {
  const os = String(p.os || 'mac'), w = 128, d = 88, t = 7, o = new THREE.Group();
  const scol = { mac: '#b9c0b9', win: '#78a39c', linux: '#ec9a83' }[os] ?? '#b9c0b9', name = String(p.label || { mac: 'macOS', win: 'Win', linux: 'Linux' }[os] || os);
  const base = slab(w, t, d, mat(P.clay), { r: 8, b: 2.4, bb: 1.6, edges: 'top' }); o.add(base);
  const keys = decal(w - 18, d * .5, (c, W, H) => { c.strokeStyle = P.inkSoft; c.lineWidth = .5; c.fillStyle = '#ddd7ca'; const cols = 12, rows = 4, kw = W / cols, kh = H / rows; for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) { c.beginPath(); c.roundRect(q * kw + .6, r * kh + .6, kw - 1.2, kh - 1.2, .8); c.fill(); c.stroke(); } }, { y: t, ppu: 10 });
  keys.position.z = -d * .16; o.add(keys);
  const pad = decal(w * .3, d * .2, (c, W, H) => { c.strokeStyle = P.inkSoft; c.lineWidth = .6; c.beginPath(); c.roundRect(.5, .5, W - 1, H - 1, 2); c.stroke(); }, { y: t }); pad.position.z = d * .3; o.add(pad);
  const hinge = new THREE.Group(); hinge.name = 'laptop-lid'; hinge.position.set(0, t, -d / 2 + 2); o.add(hinge);
  // the lid lies back from the hinge, its screen on its top face (y 0); the hinge turns it up (open) or over (shut)
  const lid = slab(w, 5.5, d * .92, mat(P.clay), { r: 8, b: 1.8, bb: 1.2, edges: false }); lid.position.set(0, -5.5, -d * .46); hinge.add(lid);
  const k = { hinge, st: null };
  const scr = decal(w - 20, d * .92 - 18, (c, W, H, st) => {
    c.fillStyle = scol; c.beginPath(); c.roundRect(.5, .5, W - 1, H - 1, 3); c.fill(); c.strokeStyle = '#5d574d'; c.lineWidth = .7; c.stroke();
    c.save(); c.translate(W * .5, H * .5); write(c, name, 0, 0, H * .24, { align: 'center', col: '#2b2622', face: 'label' }); c.restore();
    if (st.ok > 0) { c.globalAlpha = st.ok; icon(c, 'check', W * .72, H * .08, H * .32, { col: '#f6f2e8', w: 2.4 }); c.globalAlpha = 1; }
    if (st.bad > 0) { c.globalAlpha = st.bad; icon(c, 'cross', W * .72, H * .08, H * .32, { col: '#f6f2e8', w: 2.4 }); c.globalAlpha = 1; }
  }, { y: 0, lit: false, state: { ok: 0, bad: 0 } });
  scr.position.z = -d * .46; hinge.add(scr);
  // the lid's screen faces the keys when shut; open, it stands leaning back
  k.scr = scr; k.scol = scol; o.userData.k = k; return o;
}
function update(o, p, ch) {
  const k = o.userData.k, op = clamp01(ch.open ?? 1);
  k.hinge.rotation.x = Math.PI - op * Math.PI * .58;
  redecal(k.scr, { ok: Math.round(clamp01(ch.ok ?? 0) * 20) / 20, bad: Math.round(clamp01(ch.bad ?? 0) * 20) / 20 });
}
