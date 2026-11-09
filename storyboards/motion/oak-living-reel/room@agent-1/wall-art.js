// Wall art: a large abstract canvas, 100 wide × 130 high, in a thin 3 cm pale oak floater frame standing 4 cm off the
// wall. The painting is broad soft sweeps of sand, terracotta and cocoa over a pale cream field. It stands on y = 0
// round its origin, its back against the wall at z = −2, facing +z.
// in (rest 0): it slides 30 cm down onto its hook as it fades up from hidden (0 hidden, 1 hanging).

// the painting, drawn once: a cream field, a sand sweep, a terracotta band, a cocoa mass, dry-brush streaks, canvas weave
function wallArtTex() {
  return canvasTex('wallArtCanvas', 760, 1006, (c, w, h) => {
    const r = rng(207);
    // the cream field, a little lighter at its top left
    c.fillStyle = P.paper; c.fillRect(0, 0, w, h);
    const wash = c.createLinearGradient(0, 0, w, h);
    wash.addColorStop(0, 'rgba(255,252,246,.55)'); wash.addColorStop(.6, 'rgba(255,252,246,0)'); wash.addColorStop(1, 'rgba(150,125,95,.12)');
    c.fillStyle = wash; c.fillRect(0, 0, w, h);
    const shape = (col, alpha, blur, draw) => {
      c.save(); c.filter = `blur(${blur}px)`; c.globalAlpha = alpha; c.fillStyle = col;
      c.beginPath(); draw(); c.closePath(); c.fill(); c.restore();
    };
    // a broad sand sweep from the left edge, curving up toward the top right
    shape(P.sand, .75, 18, () => {
      c.moveTo(-40, h * .62);
      c.bezierCurveTo(w * .2, h * .42, w * .55, h * .18, w + 40, h * .08);
      c.lineTo(w + 40, h * .36);
      c.bezierCurveTo(w * .62, h * .4, w * .3, h * .62, -40, h * .86);
    });
    shape(P.clay, .55, 26, () => {
      c.moveTo(w * .1, h * .3);
      c.bezierCurveTo(w * .35, h * .2, w * .6, h * .12, w * .95, h * .02);
      c.lineTo(w * .98, h * .14);
      c.bezierCurveTo(w * .6, h * .24, w * .35, h * .36, w * .12, h * .42);
    });
    // the terracotta band, sweeping across the middle
    shape(P.rust, .82, 14, () => {
      c.moveTo(-40, h * .74);
      c.bezierCurveTo(w * .25, h * .6, w * .55, h * .5, w + 40, h * .44);
      c.lineTo(w + 40, h * .58);
      c.bezierCurveTo(w * .62, h * .6, w * .3, h * .74, -40, h * .9);
    });
    // the cocoa mass, heavy at the bottom right
    shape(P.cocoa, .9, 16, () => {
      c.moveTo(w * .2, h + 40);
      c.bezierCurveTo(w * .35, h * .82, w * .65, h * .66, w + 40, h * .6);
      c.lineTo(w + 40, h + 40);
    });
    shape(P.walnutDeep, .35, 30, () => {
      c.moveTo(w * .55, h + 40);
      c.bezierCurveTo(w * .7, h * .86, w * .85, h * .78, w + 40, h * .74);
      c.lineTo(w + 40, h + 40);
    });
    // a thin pale line of cream left between the sweeps
    c.save(); c.filter = 'blur(3px)'; c.globalAlpha = .6; c.strokeStyle = P.paper; c.lineWidth = 9;
    c.beginPath(); c.moveTo(-20, h * .8); c.bezierCurveTo(w * .3, h * .66, w * .6, h * .56, w + 20, h * .52); c.stroke(); c.restore();
    // dry-brush streaks along the sweeps
    const cols = [P.sand, P.rust, P.cocoa, P.paper, P.clay];
    for (let i = 0; i < 160; i++) {
      const t0 = r(), y0 = h * (.15 + r() * .8), amp = 30 + r() * 80, col = cols[Math.floor(r() * cols.length)];
      c.globalAlpha = .04 + r() * .09; c.strokeStyle = col; c.lineWidth = 1 + r() * 4;
      c.beginPath();
      for (let k = 0; k <= 12; k++) {
        const u = k / 12, x = (t0 - .3 + u * .7) * w, y = y0 - u * h * .2 + Math.sin(u * 3 + i) * amp * .2;
        if (k) c.lineTo(x, y); else c.moveTo(x, y);
      }
      c.stroke();
    }
    // the canvas weave and a fine speck
    c.globalAlpha = 1;
    for (let y = 0; y < h; y += 3) { c.fillStyle = `rgba(${r() < .5 ? '255,255,255' : '90,70,50'},.035)`; c.fillRect(0, y, w, 1); }
    for (let x = 0; x < w; x += 3) { c.fillStyle = 'rgba(90,70,50,.025)'; c.fillRect(x, 0, 1, h); }
    for (let i = 0; i < 3000; i++) { c.fillStyle = `rgba(${r() < .5 ? '255,250,240' : '70,50,35'},${.03 + r() * .05})`; c.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
  });
}

function build(p, x) {
  const W = 100, H = 130, D = 4, f = 3, g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const mats = [];
  const own = m => { const c = m.clone(); c.transparent = false; c.opacity = 1; mats.push(c); return c; };
  // the pale oak frame: grain up the sides, along the top and bottom
  const mV = own(oak('light')), mH = own(oak('light', true));
  for (const sx of [-1, 1]) { const s = box(f, H, D, mV); s.position.set(sx * (W / 2 - f / 2), 0, 0); body.add(s); }
  const bot = box(W - 2 * f, f, D, mH); bot.position.set(0, 0, 0); body.add(bot);
  const top = box(W - 2 * f, f, D, mH); top.position.set(0, H - f, 0); body.add(top);
  // the shadow gap's dark back board
  const back = box(W - 2 * f, H - 2 * f, .6, own(new THREE.MeshStandardMaterial({ color: P.walnutDeep, roughness: .8 })));
  back.position.set(0, f, -D / 2 + .3); body.add(back);
  // the stretched canvas floating in the frame, its edges wrapped in the painting's cream
  const gap = .8, cw = W - 2 * f - 2 * gap, chh = H - 2 * f - 2 * gap, cd = 2.6;
  const slab = box(cw, chh, cd, own(new THREE.MeshStandardMaterial({ color: P.paper, roughness: .9 })));
  slab.position.set(0, f + gap, -D / 2 + .6); slab.position.z += cd / 2; body.add(slab);
  // the painted face
  const faceMat = own(new THREE.MeshStandardMaterial({ map: wallArtTex(), roughness: .88 }));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(cw, chh), faceMat);
  face.position.set(0, f + gap + chh / 2, -D / 2 + .6 + cd + .02); body.add(face);
  g.userData.body = body; g.userData.mats = mats; g.userData.clear = true;
  return g;
}

function update(obj, p, ch, x) {
  const k = clamp01(ch.in ?? 0), u = obj.userData;
  slideIn(u.body, k, [0, -30, 0]);
  const a = eio(Math.min(1, k / .8)), clear = a >= .999;
  for (const m of u.mats) {
    m.opacity = clear ? 1 : a;
    if (m.transparent === clear) { m.transparent = !clear; m.needsUpdate = true; }
  }
}
