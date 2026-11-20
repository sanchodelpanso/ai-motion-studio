// A short note written in ink straight on the desk paper (no card under it): a few words, typed in. params.text,
// params.px (mm, the letters' size), params.font (a font of the look's, e.g. 'hand'; default the typewriter face),
// params.w, params.d (mm, its area), params.align ('left' or centred), params.col. Unlit: its ink exact whether it
// lies on the paper or stands facing the camera (style-rules.md: every word reads flat to the screen). Channel typed.
function build(p) {
  // (review ch1–2: notes read ~2.4× the references' size) every note's letters at 0.72 of the asked size (≈ 28 mm)
  const s0 = String(p.text || ''), px = (Number(p.px) || 26) * (p.scale ?? .72), face = p.font ? {} : { face: String(p.face || 'code') }, font = p.font ? { font: String(p.font) } : {};
  // (style-rules.md: no word wider than its area) lines on "\n"; the area grows to fit its longest line and its lines
  const lines = s0.split('\n'), tw = Math.max(...lines.map(l => DS.textWidth(l, px, { ...face, ...font })));
  const arrow = Number(p.arrow) || 0, W = Math.max(Number(p.w) || 0, tw + px * .8), TD = lines.length * px * 1.25 + px * .5, D = Math.max(Number(p.d) || 0, TD + arrow), all = lines.join('').length;
  const marker = (p.font === 'pen' || p.font === 'marker') && p.ink !== 0;
  const print = DS.print(W, D, (c, w, h, s) => {
    c.clearRect(0, 0, w, h);
    let left = Math.round((s?.typed ?? 1) * all);
    // (the creator's target) params.arrow: a hand arrow straight down from the words, this many mm long
    const ty = arrow ? TD / 2 : h / 2;
    if (arrow && (s?.typed ?? 1) >= 1) { const ax = w / 2, a0 = TD - px * .1, a1 = h - 2, k = Math.min(1, ((s?.typed ?? 1) - 1) * 4 + 1); c.save(); c.strokeStyle = '#2a2622'; c.lineWidth = Math.max(2, px * .09); c.lineCap = 'round'; c.beginPath(); c.moveTo(ax, a0); c.quadraticCurveTo(ax + 3, (a0 + a1) / 2, ax, a1); c.moveTo(ax - px * .3, a1 - px * .42); c.lineTo(ax, a1); c.lineTo(ax + px * .3, a1 - px * .42); c.stroke(); c.restore(); }
    const marks = [];
    // params.hl: a soft marker swatch behind the words (the creator's "A massive scaling challenge!"), drawn as they type
    if (p.hl && (s?.typed ?? 1) > 0) { const R = DS.rng(5 + all), lw = Math.max(...lines.map(l => DS.textWidth(l, px, { ...face, ...font }))), x0 = w / 2 - lw / 2 - px * .25, yb = (arrow ? TD / 2 : h / 2) + (lines.length - 1) / 2 * px * 1.25, u = Math.min(1, (s?.typed ?? 1) * 1.15); c.save(); c.fillStyle = String(p.hl); c.globalAlpha = .55; c.beginPath(); c.moveTo(x0, yb - px * .05); for (let k = 0; k <= 10; k++) c.lineTo(x0 + (lw + px * .5) * u * k / 10, yb - px * .08 + (R() - .5) * px * .08); for (let k = 10; k >= 0; k--) c.lineTo(x0 + (lw + px * .5) * u * k / 10, yb + px * .42 + (R() - .5) * px * .08); c.closePath(); c.fill(); c.restore(); }
    lines.forEach((ln, i) => { const str = ln.slice(0, Math.max(0, left)); left -= ln.length; const y = ty + (i - (lines.length - 1) / 2) * px * 1.25;
      if (!str) return;
      const x0 = p.align === 'left' ? 2 : w / 2 - DS.textWidth(ln, px, { ...face, ...font }) / 2, o = { ...face, ...font, col: String(p.col || (marker ? 'rgba(24,22,20,.94)' : '#2a2622')), base: 'middle' };
      // (2026-11-19, the creator's "+47 MORE" picture) the hand notes in felt-tip marker: the letters thickened with
      // round ends (drawn round a small circle), then the ink made uneven below
      if (marker) for (let k = 0; k < 8; k++) DS.text(c, str, x0 + Math.cos(k * .785) * px * .02, y + Math.sin(k * .785) * px * .02, px, o);
      // params.slant: the letters leaned like an italic, about the baseline
      if (p.slant) { c.save(); c.translate(x0, y); c.transform(1, 0, -Number(p.slant), 1, 0, 0); DS.text(c, str, 0, 0, px, o); c.restore(); }
      else DS.text(c, str, x0, y, px, o);
      marks.push([str, x0, y]); });
    // (2026-11-19, the creator's "+47 MORE" close-up: "custom font rendering like this on paper with marker") a felt
    // tip's ink, only on what is drawn (source-atop): the middle of each stroke a little lighter than its rim (ink
    // gathers at a stroke's edge), darker pools where the tip rested, lighter dry streaks, a fine grain; and the whole
    // a translucent charcoal, so the paper's dots show faintly through it
    if (marker && marks.length) {
      const R = DS.rng(7 + all); c.save(); c.globalCompositeOperation = 'source-atop';
      for (const [str, x0, y] of marks) DS.text(c, str, x0, y, px, { ...face, ...font, col: 'rgba(128,122,114,.5)', base: 'middle' });
      const n = Math.round(all * 5);
      for (let i = 0; i < n; i++) { const bx = R() * w, by = h * (.1 + R() * .8), rr = px * (.14 + R() * .22), dark = R() < .6, g = c.createRadialGradient(bx, by, 0, bx, by, rr); g.addColorStop(0, dark ? `rgba(6,5,4,${.32 + R() * .22})` : `rgba(165,158,150,${.2 + R() * .16})`); g.addColorStop(1, dark ? 'rgba(8,6,5,0)' : 'rgba(150,144,136,0)'); c.fillStyle = g; c.fillRect(bx - rr, by - rr, rr * 2, rr * 2); }
      for (let i = 0; i < all * 3; i++) { c.fillStyle = `rgba(160,154,146,${.1 + R() * .14})`; const sx = R() * w, sy = R() * h; c.fillRect(sx, sy, px * (.15 + R() * .5), .35 + R() * .5); }
      for (let i = 0; i < w * h / 26; i++) { c.fillStyle = R() < .7 ? `rgba(130,124,116,${.06 + R() * .1})` : `rgba(10,8,6,${.1 + R() * .12})`; c.fillRect(R() * w, R() * h, .4 + R() * 1.2, .4 + R() * .7); }
      c.restore();
    }
    // (the creator's scene 2 picture) params.under: a marker underline under the words (drawn by channel under) and a
    // status dot at its right end, red, turning sage by channel ok
    if (p.under && (s?.under ?? 0) > 0) {
      const u = s.under, last = lines[lines.length - 1], lw = Math.max(...lines.map(l => DS.textWidth(l, px, { ...face, ...font }))), x0 = w / 2 - lw / 2 - px * .3, x1 = w / 2 + lw / 2 + px * .3, yy = ty + (lines.length - 1) / 2 * px * 1.25 + px * .62;
      c.save(); c.strokeStyle = String(p.under); c.lineWidth = Math.max(2, px * .1); c.lineCap = 'round'; c.globalAlpha = .9;
      // (comment 25: "line moving ahead of ball") the line is the ball's trail: it ends under the ball's middle, a little behind
      const rb = px * .24, xe = x0 + (x1 + rb * .5 - x0) * u - rb * .35; if (xe > x0) { c.beginPath(); c.moveTo(x0, yy + 1); c.quadraticCurveTo((x0 + xe) / 2, yy - 2 * u, xe, yy + .6 * u); c.stroke(); } c.restore();
      if (u >= 1 && p.flatDot) { const k = s.ok ?? 0, a = [199, 67, 46], b = [134, 167, 122], col = a.map((v, i) => Math.round(v + (b[i] - v) * k)); c.save(); c.fillStyle = `rgb(${col})`; c.beginPath(); c.arc(x1 + px * .35, yy - px * .05, px * .2, 0, 6.283); c.fill(); c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(x1 + px * .3, yy - px * .12, px * .07, 0, 6.283); c.fill(); c.restore(); }
    }
  }, { ppu: 6, y: 0, lit: false, state: { typed: -1, under: 0, ok: 0 } });
  // (frames) a note held to the frame (stand 0: a title) draws after everything, or the logo prints on tiles behind it
  // show through
  print.renderOrder = Number(p.stand) === 0 ? 10 : 2;
  // (style-rules.md §3) words stand facing the camera: the print tipped up by params.stand degrees (default 52, the
  // camera's pitch 38 from the other side) about its own x, its bottom edge resting on the paper; 0 lies flat
  const st = (p.stand ?? 52) * Math.PI / 180, pv = new THREE.Group(); pv.add(print); print.position.y = 0;
  pv.rotation.x = st; pv.position.y = Math.sin(st) * D / 2 + .3;
  const o = new THREE.Group(); o.add(DS.named(pv, 'note'));
  o.userData.k = { print };
  // (the creator, 2026-11-19: "this small sphere also like clay sphere and match light") the status dot at the
  // underline's end is a small clay sphere, lit by the scene's key and casting its own shadow, resting on the tipped
  // sheet; red, turning sage by channel ok
  if (p.under && !p.nodot) {
    const lw = Math.max(...lines.map(l => DS.textWidth(l, px, { ...face, ...font }))), ty = arrow ? TD / 2 : D / 2, yy = ty + (lines.length - 1) / 2 * px * 1.25 + px * .62;
    const r = px * .24, lx0 = W / 2 - lw / 2 - px * .3, lx1 = W / 2 + lw / 2 + px * .3, cx = lx1 + r * .5, cy = yy - px * .02;
    const mat = COL.press(DS.mat('#a8503c').clone(), .5); mat.roughness = .85; mat.emissive = new THREE.Color('#a8503c'); mat.emissiveIntensity = .08;
    const ball = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 20), mat); ball.castShadow = true; ball.receiveShadow = true;
    ball.position.set(cx - W / 2, r * .85, cy - D / 2); ball.visible = false;
    // (the creator's comment 30: "not fully rigid … change shape a bit during acceleration / deceleration") the ball
    // turns inside a holder; the holder travels and is stretched along its way while it is fast, pressed short as it
    // brakes, and it runs a hair past the line's end and comes back (soft clay, not a marble)
    const hold = new THREE.Group(); hold.position.copy(ball.position); ball.position.set(0, 0, 0); hold.add(ball); hold.visible = false;
    pv.add(DS.named(hold, 'status-dot')); o.userData.k.ball = ball; o.userData.k.hold = hold; o.userData.k.roll = { x0: lx0 - W / 2, x1: cx - W / 2, r, y: hold.position.y };
    const sh = COL.softShadow(r * 2.3, r * 1.7, { round: 1, alpha: .78, off: r * .95, blur: r * .42, at: [cx - W / 2, cy - D / 2], y: .1 }); sh.visible = false; pv.add(DS.named(sh, 'status-dot-shadow')); o.userData.k.ballShadow = sh;
  }
  return o;
}
function update(o, p, ch) {
  const b = o.userData.k.ball; if (b) {
    // (comment 17) the ball rolls along the paper and the red line is its trail; (comment 30) soft: under may run a
    // little past 1 (the take's overshoot), the holder stretches with speed and presses short as it brakes
    const raw = Math.max(0, Math.min(1.12, ch.under ?? 0)), u = Math.min(1, raw), k = DS.clamp01(ch.ok ?? 0), rl = o.userData.k.roll, h = o.userData.k.hold, sh = o.userData.k.ballShadow;
    const bx = rl.x0 + (rl.x1 - rl.x0) * raw, s = Math.min(1, Math.max(.001, u / .06));
    const fast = Math.sin(Math.PI * u) ** 1.5, brake = u > .78 && raw <= 1 ? Math.sin(Math.PI * (u - .78) / .22) : 0, over = Math.max(0, raw - 1) / .05;
    const sx = 1 + .3 * fast - .2 * brake + .16 * Math.min(1, over), sy = 1 - .42 * (sx - 1);
    h.visible = u > 0; b.visible = true; h.position.x = bx; h.scale.set(s * sx, s * sy, s * (1 - .2 * (sx - 1))); h.position.y = rl.y - rl.r * .85 * (1 - sy) * s;
    b.rotation.z = -(bx - rl.x0) / rl.r;
    if (sh) { sh.visible = u > 0; sh.scale.set(s * sx, 1, s); sh.position.x += bx - (sh.userData.bx ?? rl.x1); sh.userData.bx = bx; }
    const c = new THREE.Color('#a8503c').lerp(new THREE.Color('#8fa385'), k); b.material.color.copy(c); b.material.emissive.copy(c); }
  DS.reprint(o.userData.k.print, { typed: Math.round(DS.clamp01(ch.typed ?? 1) * 20) / 20, under: Math.round(DS.clamp01(ch.under ?? 0) * 80) / 80, ok: Math.round(DS.clamp01(ch.ok ?? 0) * 20) / 20 }); }
