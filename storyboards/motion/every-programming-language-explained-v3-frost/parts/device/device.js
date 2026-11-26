// Where it runs (2026-11-16 rebuild, chapter 4 on): a small device standing on the desk, its screen showing the work the
// language does there, in the video's graphite (as the phone). kind: laptop (a screen standing on its keyboard base),
// monitor (a screen on a slim foot), strip (no body: a lane on the paper that segments travel along). show: page (a
// browser window: its tab and address bar, the page painting itself top to bottom, then the video in it playing), game (a
// game's frame: sky, a road running to the horizon, posts rushing past, a car weaving, FPS and a frame counter ticking),
// segments (video segments leaving the lane's left end one after another and travelling right, fading at its end).
// params: kind, show, w (the screen's or lane's width), url (the address bar's text), fps (the counter's rate), from
// [dx, dz] (where it slides in from).
// channels: on 0 → 1 slides in along the desk (1 → 0 out the same way); paint 0 → 1 the page paints, block by block;
// run (seconds, drive it linearly): the clock the game, the video and the segments move on; lit 0 → 1 a soft glow at the
// screen (it is the one being named).
// (comments 585, 586) the chassis in the phone's graphite (P.case) with its eased bevel; the page P.card, its blank screen
// P.paperHi, never brighter than the paper; the game in muted dusk tones (P.screen*), clear of the meaning colours
const __dvK = { BODY: P.case, SIDE: P.caseSide, KEYS: P.ink, KEY: P.server, BEZEL: P.boardSide, PAGE: P.card, BLANK: P.paperHi, CHROME: P.paperHi, INK: P.ink, SOFT: P.core, YT: '#ff0033', SKY0: P.screenSky, SKY1: P.screenSkyLow, HILL: P.screenHill, ROAD: P.trace, GRASS: P.screenGround, LINE: P.paperHi, CAR: P.crease };
function __dvC(v) { return Math.max(0, Math.min(1, v)); }
function __dvE(k) { const t = __dvC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
// the browser: tab strip, address bar, then the page's blocks appearing top to bottom with paint, the video playing on t
function __dvPage(c, W, H, s) {
  s = s || {}; const p = s.paint ?? 1, t = s.t || 0, u = W / 100;
  c.fillStyle = __dvK.BLANK; c.fillRect(0, 0, W, H);
  // (comment 586) the page fades up from the soft blank screen on its word (paint), never a white slab before it
  { const up = __dvC(p * 4); if (up > .005) { c.save(); c.globalAlpha = up; c.fillStyle = __dvK.PAGE; c.fillRect(0, 0, W, H); c.restore(); } }
  c.fillStyle = __dvK.CHROME; c.fillRect(0, 0, W, 15 * u);
  for (let i = 0; i < 3; i++) { c.fillStyle = P.alu; c.beginPath(); c.arc(5 * u + i * 4.4 * u, 4.6 * u, 1.3 * u, 0, Math.PI * 2); c.fill(); }
  c.fillStyle = __dvK.PAGE; rr(c, 18 * u, 1.4 * u, 26 * u, 6.4 * u, 1.4 * u); c.fill();
  logo(c, 'google-chrome-logo', 19.4 * u, 2.3 * u, 4.6 * u, 4.6 * u);
  txt(c, 'YouTube', 25.4 * u, 4.9 * u, 3.4 * u, { font: 'sans', weight: 600, col: __dvK.INK, base: 'middle' });
  c.fillStyle = __dvK.PAGE; rr(c, 5 * u, 8.6 * u, 90 * u, 5 * u, 2.5 * u); c.fill();
  txt(c, String(s.url || 'youtube.com'), 9 * u, 11.2 * u, 3.2 * u, { font: 'sans', weight: 500, col: P.server, base: 'middle' });
  // the page: [x, y, w, h, kind] in hundredths of the width, painted in order
  // (2026-11-16) the page is 62.5 hundredths tall: the like (its count) sits in the right column beside the video, where it shows
  const blocks = [[4, 18, 18, 5, 'logo'], [30, 18.4, 44, 4.4, 'search'], [4, 26, 60, 33.75, 'video'], [4, 62, 52, 3.4, 'bar'], [4, 67, 34, 3, 'soft'], [4, 72.5, 6, 6, 'avatar'], [12, 73.6, 22, 3.2, 'soft'], [68, 26, 28, 9.5, 'like'], [68, 38.5, 28, 9.5, 'thumb'], [68, 50.5, 28, 9.5, 'thumb']];
  const n = blocks.length;
  blocks.forEach(([x, y, w, h, kind], i) => {
    const a = __dvC((p * (n + 1) - i) * .6); if (a <= .01) return;
    c.save(); c.globalAlpha = a; const X = x * u, Y = y * u, Wd = w * u, Hd = h * u;
    if (kind === 'logo') { logo(c, 'youtube-logo', X, Y, Wd, Hd); }
    else if (kind === 'search') { c.strokeStyle = __dvK.SOFT; c.lineWidth = .5 * u; rr(c, X, Y, Wd, Hd, Hd / 2); c.stroke(); }
    else if (kind === 'video') {
      c.fillStyle = P.board; rr(c, X, Y, Wd, Hd, 1.2 * u); c.fill();
      // the video playing: a slow sweep of light across it and its red progress bar growing on t
      const g = c.createLinearGradient(X, Y, X + Wd, Y + Hd); const ph = (t * .12) % 1;
      g.addColorStop(0, P.memory); g.addColorStop(__dvC(ph), P.silicon); g.addColorStop(1, P.ink); c.fillStyle = g; rr(c, X + .8 * u, Y + .8 * u, Wd - 1.6 * u, Hd - 4.4 * u, 1 * u); c.fill();
      c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(X + 1.5 * u, Y + Hd - 2.4 * u, Wd - 3 * u, .9 * u);
      c.fillStyle = __dvK.YT; c.fillRect(X + 1.5 * u, Y + Hd - 2.4 * u, (Wd - 3 * u) * (.18 + (t * .03) % .8), .9 * u);
    }
    else if (kind === 'thumb') { c.fillStyle = P.alu; rr(c, X, Y, Wd, Hd, 1 * u); c.fill(); }
    else if (kind === 'avatar') { c.fillStyle = P.core; c.beginPath(); c.arc(X + Wd / 2, Y + Hd / 2, Wd / 2, 0, Math.PI * 2); c.fill(); }
    else if (kind === 'like') { const lit = (s.press || 0) > .2; c.fillStyle = lit ? P.signalSoft : 'rgba(0,0,0,0)'; rr(c, X, Y, Wd, Hd, Hd / 2); c.fill(); c.strokeStyle = __dvK.SOFT; c.lineWidth = .5 * u; rr(c, X, Y, Wd, Hd, Hd / 2); c.stroke(); // (2026-11-16, comments 413, 420) the count rolls like a tape (the old number out at the top, the new in from below);
      // 411 is red and the pill's own face blinks red slowly
      // (comment 520) the alarm pill: its whole face the alarm red, pulsing toward a deeper red, its 411 and dot white on it
      if (s.bad) { c.save(); c.fillStyle = P.wrong; rr(c, X, Y, Wd, Hd, Hd / 2); c.fill(); c.globalAlpha = .3 * (1 - (s.blink ?? 1)); c.fillStyle = P.ink; rr(c, X, Y, Wd, Hd, Hd / 2); c.fill(); c.restore(); }
      { const cn = Number(s.cnt ?? 42), lo = Math.floor(cn + 1e-6), f = s.bad ? 0 : cn - lo, cx = X + Wd * .62, cy = Y + Hd / 2 + .3 * u, sz = 6.4 * u, col = s.bad ? P.crease : __dvK.INK;
        c.save(); c.beginPath(); rr(c, X, Y, Wd, Hd, Hd / 2); c.clip();
        if (f < .01) txt(c, s.bad ? '411' : String(lo), cx, cy, sz, { font: 'sans', weight: 800, col, align: 'center', base: 'middle' });
        else { txt(c, String(lo), cx, cy - f * Hd, sz, { font: 'sans', weight: 800, col, align: 'center', base: 'middle' }); txt(c, String(lo + 1), cx, cy + (1 - f) * Hd, sz, { font: 'sans', weight: 800, col, align: 'center', base: 'middle' }); }
        c.restore(); } c.fillStyle = s.bad ? P.crease : lit ? P.signal : __dvK.INK; c.beginPath(); c.arc(X + Wd * .24, Y + Hd / 2, 1.7 * u, 0, Math.PI * 2); c.fill();
      // (2026-11-16) a press: two rings spreading from the pill
      const pr = s.press || 0; if (pr > .01 && pr < 1) for (let r = 0; r < 2; r++) { const k = Math.max(0, Math.min(1, pr * 1.4 - r * .3)); if (k <= 0 || k >= 1) continue; c.save(); c.globalAlpha = 1 - k; c.strokeStyle = P.signal; c.lineWidth = .5 * u; c.beginPath(); c.ellipse(X + Wd / 2, Y + Hd / 2, Wd * (.5 + .5 * k), Hd * (.5 + .9 * k), 0, 0, Math.PI * 2); c.stroke(); c.restore(); } }
    else { c.fillStyle = kind === 'bar' ? P.trace : P.alu; rr(c, X, Y, Wd, Hd, Hd / 2); c.fill(); }
    c.restore();
  });
}
// the game: a road to the horizon, posts rushing past, a car weaving; FPS and the frame counter ticking on t
function __dvGame(c, W, H, s) {
  s = s || {}; const t = s.t || 0, fps = s.fps || 120, u = W / 100, hz = H * .42, vx = W / 2;
  const sky = c.createLinearGradient(0, 0, 0, hz); sky.addColorStop(0, __dvK.SKY0); sky.addColorStop(1, __dvK.SKY1); c.fillStyle = sky; c.fillRect(0, 0, W, hz);
  c.fillStyle = __dvK.HILL; c.beginPath(); c.moveTo(0, hz); for (let x = 0; x <= W; x += W / 12) c.lineTo(x, hz - (Math.sin(x * .07 + 1) * .5 + .7) * 6 * u); c.lineTo(W, hz); c.closePath(); c.fill();
  c.fillStyle = __dvK.GRASS; c.fillRect(0, hz, W, H - hz);
  // the road: a trapezoid to the vanishing point, its dashes running toward us
  c.fillStyle = __dvK.ROAD; c.beginPath(); c.moveTo(vx - 2 * u, hz); c.lineTo(vx + 2 * u, hz); c.lineTo(W * .9, H); c.lineTo(W * .1, H); c.closePath(); c.fill();
  const sp = t * 1.6;
  for (let i = 0; i < 8; i++) {
    const z0 = ((i / 8 + sp) % 1), z1 = z0 + .045, y0 = hz + (H - hz) * z0 * z0, y1 = hz + (H - hz) * Math.min(1, z1 * z1);
    const w0 = .4 * u + 1.6 * u * z0; c.fillStyle = __dvK.LINE; c.beginPath(); c.moveTo(vx - w0 / 2, y0); c.lineTo(vx + w0 / 2, y0); c.lineTo(vx + w0 * .8, y1); c.lineTo(vx - w0 * .8, y1); c.closePath(); c.fill();
    // posts at both sides
    for (const side of [-1, 1]) { const x = vx + side * (2 * u + (W * .44) * z0 * z0 * 1.05), ph = 1.5 * u + 9 * u * z0 * z0; c.fillStyle = P.paper; c.fillRect(x - .4 * u - z0 * u, y0 - ph, .8 * u + 2 * z0 * u, ph); }
  }
  // the car: weaving a little, its shadow under it
  const cx = vx + Math.sin(t * 1.3) * 12 * u, cy = H * .8;
  c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(cx, cy + 4 * u, 10 * u, 2 * u, 0, 0, Math.PI * 2); c.fill();
  // (comment 491) a white car, never the like's coral
  c.fillStyle = __dvK.CAR; rr(c, cx - 9 * u, cy - 5 * u, 18 * u, 8 * u, 2 * u); c.fill(); c.strokeStyle = P.memorySide; c.lineWidth = .5 * u; c.stroke();
  c.fillStyle = P.ink; rr(c, cx - 6 * u, cy - 9 * u, 12 * u, 5 * u, 1.6 * u); c.fill();
  c.fillStyle = P.board; c.fillRect(cx - 9.5 * u, cy + 1 * u, 3.4 * u, 3 * u); c.fillRect(cx + 6.1 * u, cy + 1 * u, 3.4 * u, 3 * u);
  // the counter: FPS and the frame number
  const fr = Math.floor(t * fps);
  // (comment 490) one counter, the frame number ticking, alone in its dark plate
  // (comment 585) a label as every label: the look's tagLabel, the label's condensed capitals, large enough for a phone
  tagLabel(c, 3 * u, 3 * u, 42 * u, 11 * u);
  txt(c, `FRAME ${String(fr).padStart(5, '0')}`, 24 * u, 8.8 * u, 6 * u, { font: 'cond', weight: 600, col: TAG_INK, align: 'center', base: 'middle', track: .02, max: 38 * u });
}
// the segments: blocks with a play mark leaving the lane's left end and travelling right on t, fading at its end
function __dvSeg(c, W, H, s) {
  s = s || {}; const t = s.t || 0, gap = H * 2.4, bw = H * 1.7, bh = H * .78, y = H / 2, sp = H * 1.9, a0 = s.a ?? 1;
  c.save(); c.globalAlpha = a0 * .9; c.strokeStyle = P.inkFaint; c.lineWidth = .7; c.setLineDash([2, 3]); c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); c.restore();
  const off = (t * sp) % gap, n0 = Math.floor(t * sp / gap);
  for (let i = -1; i < Math.ceil(W / gap) + 1; i++) {
    const x = off + i * gap - bw; if (x < -bw || x > W) continue;
    const f = __dvC(Math.min((x + bw) / (bw * 1.2), (W - x - bw) / (bw * 1.5))); if (f <= .01) continue;
    c.save(); c.globalAlpha = a0 * f; c.fillStyle = P.ink; rr(c, x, y - bh / 2, bw, bh, bh * .22); c.fill();
    c.fillStyle = P.crease; c.beginPath(); c.moveTo(x + bw * .2, y - bh * .26); c.lineTo(x + bw * .2, y + bh * .26); c.lineTo(x + bw * .2 + bh * .45, y); c.closePath(); c.fill();
    txt(c, `${(n0 - i + 2000) % 1000}`.padStart(3, '0'), x + bw * .86, y + .5, bh * .42, { font: 'mono', weight: 600, col: P.memoryInk, align: 'right', base: 'middle' });
    c.restore();
  }
}
function build(p) {
  const g = new THREE.Group(), U = {}, kind = String(p.kind || 'monitor'), show = String(p.show || 'page');
  const body = new THREE.Group(); g.add(body); U.body = body; U.kind = kind;
  const draw = show === 'game' ? __dvGame : show === 'segments' ? __dvSeg : __dvPage;
  if (kind === 'strip') {
    // the lane: a dashed line on the paper, and the segments as small dark blocks travelling along it (standing, so a
    // low camera still reads them), each with a play mark on its face
    const W = Number(p.w) || 260, D = 22;
    U.screen = ink(W, D, (c, w, d, st) => { st = st || {}; c.save(); c.globalAlpha = (st.a ?? 1) * .9; c.strokeStyle = P.inkFaint; c.lineWidth = .8; c.setLineDash([2.4, 3]); c.beginPath(); c.moveTo(0, d / 2); c.lineTo(w, d / 2); c.stroke(); c.restore(); }, { ppu: 8, state: {} });
    U.screen.position.set(W / 2, .06, 0); U.screen.material.depthWrite = false; body.add(U.screen);
    const dots = show === 'dots';
    // (comment 493) segments: video tiles travelling from the server to the screen (no line: creator, 2026-11-23)
    const bw = dots ? 24 : 34, bh = dots ? 13 : 21, bd = dots ? 14 : 5, gap = dots ? 40 : 46, n = Math.ceil(W / gap) + 1;
    if (!dots) { U.screen.visible = false; } // (creator, 2026-11-23: no teal line anywhere in the video) the tiles travel with no line under them
    const face = dots ? null : (c, w, h) => { const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, 'rgba(196,206,236,.55)'); gr.addColorStop(1, 'rgba(127,150,214,.7)'); /* (frosted) a soft blue thumb over the lit glass */ c.fillStyle = gr; rr(c, 0, 0, w, h, 2); c.fill(); c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath(); c.moveTo(w * .4, h * .26); c.lineTo(w * .4, h * .74); c.lineTo(w * .64, h * .5); c.closePath(); c.fill(); };
    const face0 = (c, w, h) => { c.fillStyle = P.crease; c.beginPath(); c.moveTo(w * .36, h * .24); c.lineTo(w * .36, h * .76); c.lineTo(w * .66, h * .5); c.closePath(); c.fill(); };
    U.segs = []; for (let i = 0; i < n; i++) { const q = new THREE.Group(); if (dots) { const m = new THREE.Mesh(__shared('dvDot', () => new THREE.SphereGeometry(6, 14, 10)), mat('#7f96d6')); m.position.y = 6; q.add(m); } else { const b = glassBox(bw, bh, bd, { r: 3, core: .62 }); b.userData.glow('#8fa5dd', .8); q.add(b); /* (frosted, comments 1100–1103) a video tile is glass lit from inside */ const f = ink(bw - 4, bh - 3, face || face0, { ppu: 10 }); f.rotation.x = Math.PI / 2; f.position.set(0, bh / 2, bd / 2 + .05); q.add(f); } q.traverse(o => { if (o.isMesh && !o.userData.flat) o.castShadow = true; }); body.add(q); U.segs.push(q); }
    U.lane = { W, gap, n, bw };
    g.userData = U; return g;
  }
  const W = Number(p.w) || (kind === 'laptop' ? 170 : kind === 'tv' ? 250 : 190), H = Math.round(W * (kind === 'tv' ? .5625 : .625)), T = 5;
  const lid = new THREE.Group(); body.add(lid); U.lid = lid;
  if (kind === 'laptop') {
    // (creator, 2026-11-19 "make keyboard same width") the base is as wide as the lid's shell (W + 8), edge on edge
    const D = Math.round(W * .66), base = rbox(W + 8, 6, D, __dvK.BODY, { r: 7, bevel: 1.8, side: __dvK.SIDE }); base.position.z = D / 2; body.add(base);
    const keys = ink(W - 10, D - 40, (c, w, d) => { c.fillStyle = __dvK.KEYS; rr(c, 0, 0, w, d, 3); c.fill(); for (let r = 0; r < 5; r++) for (let k = 0; k < 13; k++) { c.fillStyle = __dvK.KEY; rr(c, 2 + k * (w - 4) / 13, 2 + r * (d - 4) / 5, (w - 4) / 13 - 1.4, (d - 4) / 5 - 1.4, 1.2); c.fill(); } }, { ppu: 6 });
    keys.position.set(0, 6.05, 6 + (D - 40) / 2); body.add(keys);
    const pad = ink(W * .3, 22, (c, w, d) => { c.fillStyle = P.trace; rr(c, 0, 0, w, d, 3); c.fill(); }, { ppu: 6 }); pad.position.set(0, 6.06, D - 15); body.add(pad);
    lid.position.set(0, 5, 0); lid.rotation.x = -.16;
  } else if (kind === 'tv') {
    // (2026-11-16, comment 414) a TV: a wide 16:9 screen low over a long, low stand
    const bar = rbox(Math.round(W * .62), 4, 40, __dvK.BODY, { r: 8, bevel: 1, side: __dvK.SIDE }); body.add(bar);
    const neck = rbox(Math.round(W * .2), 9, 7, __dvK.SIDE, { r: 2 }); neck.position.set(0, 3, -6); body.add(neck);
    lid.position.set(0, 10, -2); lid.rotation.x = -.03;
  } else {
    const foot = rbox(70, 4, 46, __dvK.BODY, { r: 10, bevel: 1, side: __dvK.SIDE }); body.add(foot);
    const neck = rbox(16, 34, 8, __dvK.SIDE, { r: 3 }); neck.position.set(0, 3, -9); body.add(neck);
    lid.position.set(0, 30, -2); lid.rotation.x = -.05;
  }
  // (rbox stands on y 0: turned upright about x it lies between z 0 and T, spanning y ±(H+8)/2 about its place)
  const shell = rbox(W + 8, T, H + 8, __dvK.BODY, { r: 7, bevel: 1.8, side: __dvK.SIDE }); shell.rotation.x = Math.PI / 2; shell.position.set(0, (H + 8) / 2, -T / 2); lid.add(shell);
  // (creator 1102, "fix bevels") the screen's border has the frame's rounded corners (its own radius the frame's less the rim), so
  // no square black corner pokes out past the frame's rounded one
  const bez = rbox(W + 2, .6, H + 2, __dvK.BEZEL, { r: 4, bevel: .15 }); bez.rotation.x = Math.PI / 2; bez.position.set(0, (H + 8) / 2, T / 2 + .02); lid.add(bez);
  U.screen = ink(W - 2, H - 2, draw, { ppu: 10, lit: false, state: {} }); U.screen.rotation.x = Math.PI / 2; U.screen.position.set(0, (H + 8) / 2, T / 2 + .95); lid.add(U.screen);
  U.glowM = new THREE.Mesh(new THREE.PlaneGeometry(W + 30, H + 30), new THREE.MeshBasicMaterial({ color: new THREE.Color(P.signalSoft), transparent: true, opacity: 0, depthWrite: false })); U.glowM.position.set(0, (H + 8) / 2, -T / 2 - .5); U.glowM.userData.flat = true; U.glowM.visible = false; lid.add(U.glowM);
  g.traverse(o => { if (o.isMesh && !o.userData.flat) { o.castShadow = true; o.receiveShadow = true; } });
  g.userData = U;
  return g;
}
function update(g, p, ch, x) {
  const U = g.userData, from = (Array.isArray(p.from) ? p.from : [600, 0]).map(Number);
  const on = __dvE(ch.on ?? 1); g.visible = on > .002; U.body.position.set(from[0] * (1 - on), 0, from[1] * (1 - on));
  const t = Math.round(Number(ch.run ?? 0) * 60) / 60, paint = Math.round(__dvC(ch.paint ?? 1) * 60) / 60;
  reink(U.screen, { paint, t, fps: Number(p.fps) || 120, url: p.url || 'youtube.com', a: U.kind === 'strip' ? Math.round(on * 20) / 20 : 1, count: ch.count == null ? '42' : (ch.count >= 400 ? '411' : String(Math.round(ch.count))), cnt: Math.round(Number(ch.count ?? 42) * 30) / 30, bad: (ch.count ?? 42) >= 400, blink: (ch.count ?? 42) >= 400 ? Math.round((.5 + .5 * Math.cos(Number(x?.t ?? 0) * Math.PI * 2 / 1.6)) * 12) / 12 : 1, press: Math.round(Math.max(0, Math.min(1, ch.press ?? 0)) * 30) / 30 });
  if (U.line) { U.line.scale.x = Math.max(.001, U.lane.W * on); }
  if (U.segs) { const { W, gap, n, bw } = U.lane, sp = Number(p.speed) || 38, gp = ch.gap ?? -1;
    // (gap 0 → 1: the one segment nearest gap × the lane's length is missing: a hole travelling with the rest)
    let miss = -1; if (gp > 0 && gp < 1) { let best = 1e9; U.segs.forEach((q, i) => { const x = ((t * sp / gap + i) % n) * gap, dd = Math.abs(x - gp * W); if (dd < best) { best = dd; miss = i; } }); }
    U.segs.forEach((q, i) => { const x = ((t * sp / gap + i) % n) * gap, e = __dvC(Math.min(x / (bw * 1.1), (W - x) / (bw * 1.1))) * (on > .99 ? 1 : 0);
      q.visible = e > .02 && x <= W && i !== miss; if (!q.visible) return; const k = __dvE(e); q.position.set(x, 0, 0); q.scale.setScalar(Math.max(.02, k)); }); }
  // (comment 514) no peach pad behind a device any more: a highlight is never a fill; the device named is framed by the camera
  if (U.glowM) U.glowM.visible = false;
}
