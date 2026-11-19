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
    lines.forEach((ln, i) => { const str = ln.slice(0, Math.max(0, left)); left -= ln.length; const y = ty + (i - (lines.length - 1) / 2) * px * 1.25;
      if (!str) return;
      const x0 = p.align === 'left' ? 2 : w / 2 - DS.textWidth(ln, px, { ...face, ...font }) / 2, o = { ...face, ...font, col: String(p.col || '#2a2622'), base: 'middle' };
      // (2026-11-19, the creator's "+47 MORE" picture) the hand notes in felt-tip marker: the letters thickened with
      // round ends (drawn round a small circle), then the ink made uneven below
      if (marker) for (let k = 0; k < 8; k++) DS.text(c, str, x0 + Math.cos(k * .785) * px * .016, y + Math.sin(k * .785) * px * .016, px, o);
      // params.slant: the letters leaned like an italic (the creator's DATABASE MELTED picture), about the baseline
      if (p.slant) { c.save(); c.translate(x0, y); c.transform(1, 0, -Number(p.slant), 1, 0, 0); DS.text(c, str, 0, 0, px, o); c.restore(); }
      else DS.text(c, str, x0, y, px, o); });
    // the marker's ink: lighter where the felt ran dry, a few darker pools, only on what is drawn (source-atop)
    if (marker) { const R = DS.rng(7 + all); c.save(); c.globalCompositeOperation = 'source-atop';
      for (let i = 0; i < w * h / 18; i++) { c.fillStyle = R() < .8 ? `rgba(120,112,104,${.08 + R() * .16})` : `rgba(10,8,6,${.12 + R() * .15})`; c.fillRect(R() * w, R() * h, .5 + R() * 1.8, .4 + R() * .9); }
      c.restore(); }
    // (the creator's scene 2 picture) params.under: a marker underline under the words (drawn by channel under) and a
    // status dot at its right end, red, turning sage by channel ok
    if (p.under && (s?.under ?? 0) > 0) {
      const u = s.under, last = lines[lines.length - 1], lw = Math.max(...lines.map(l => DS.textWidth(l, px, { ...face, ...font }))), x0 = w / 2 - lw / 2 - px * .3, x1 = w / 2 + lw / 2 + px * .3, yy = ty + (lines.length - 1) / 2 * px * 1.25 + px * .62;
      c.save(); c.strokeStyle = String(p.under); c.lineWidth = Math.max(2, px * .1); c.lineCap = 'round'; c.globalAlpha = .9;
      c.beginPath(); c.moveTo(x0, yy + 1); c.quadraticCurveTo((x0 + x1) / 2, yy - 2, x0 + (x1 - x0) * u, yy + (u > .9 ? 1.5 : 0)); c.stroke(); c.restore();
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
  if (p.under) {
    const lw = Math.max(...lines.map(l => DS.textWidth(l, px, { ...face, ...font }))), ty = arrow ? TD / 2 : D / 2, yy = ty + (lines.length - 1) / 2 * px * 1.25 + px * .62;
    const r = px * .24, cx = W / 2 + lw / 2 + px * .3 + px * .45, cy = yy - px * .1;
    const mat = COL.press(DS.mat('#a8503c').clone(), .5); mat.roughness = .85; mat.emissive = new THREE.Color('#a8503c'); mat.emissiveIntensity = .08;
    const ball = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 20), mat); ball.castShadow = true; ball.receiveShadow = true;
    ball.position.set(cx - W / 2, r * .85, cy - D / 2); ball.visible = false;
    pv.add(DS.named(ball, 'status-dot')); o.userData.k.ball = ball;
  }
  return o;
}
function update(o, p, ch) {
  const b = o.userData.k.ball; if (b) { const u = DS.clamp01(ch.under ?? 0), k = DS.clamp01(ch.ok ?? 0); b.visible = u > .97; const s = Math.min(1, Math.max(.001, (u - .97) / .03)); b.scale.setScalar(s); const c = new THREE.Color('#a8503c').lerp(new THREE.Color('#8fa385'), k); b.material.color.copy(c); b.material.emissive.copy(c); }
  DS.reprint(o.userData.k.print, { typed: Math.round(DS.clamp01(ch.typed ?? 1) * 20) / 20, under: Math.round(DS.clamp01(ch.under ?? 0) * 20) / 20, ok: Math.round(DS.clamp01(ch.ok ?? 0) * 20) / 20 }); }
