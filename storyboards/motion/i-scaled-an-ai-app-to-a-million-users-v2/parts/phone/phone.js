// VibeLens Phone (sheet 01; the experiment picture; the HUD props' error phone): a porcelain phone, its screen a print.
// p.screen: home (VibeLens, a teal Generate button and a coral one, a progress bar, a photo), selfie (VibeLens, the
// portrait, three filter chips), error (the screen glows coral, "Error"), off. p.next: a second screen it wipes to (the
// channel next). p.stand: standing, its screen to +z (else lying flat, its top to -z); p.leg: its kickstand drawn (the
// creator's comment 6 took it away: none by default). p.photo / p.portrait: the board's pictures.
// Channels: progress (the bar, 0 → 1), filter (the chip picked, 0 none → 3), fx (the portrait's look, 0 plain → 3, a
// wipe between whole numbers: comment 7, "show clicking buttons change the photo"), press (0 → 1 the button tapped
// sinks), ripple (0 → 1 a ring spreads from it: a tap shown on the screen itself, never a finger), result (0 → 1 the
// home photo becomes the returned, filtered picture), error (0 → 1 it fails, coral screen and glow), photo (0 → 1 the
// picture comes in), glow (0 → 1 the screen lights, warm), next (0 → 1 wipes to p.next).
// the portrait's three looks, made once a picture: Anime (flat bands, an ink outline), Pixel (24 cells across), Cyberpunk
// (a magenta to cyan wash, deep darks, scan lines)
const __looks = new Map();
function looksOf(img) {
  const key = img.img.src || img.img.currentSrc || String(img.w); if (__looks.has(key)) return __looks.get(key);
  const W = 240, H = Math.round(240 * img.h / img.w), base = document.createElement('canvas'); base.width = W; base.height = H;
  const b = base.getContext('2d', { willReadFrequently: true }); b.drawImage(img.img, 0, 0, W, H);
  const src = b.getImageData(0, 0, W, H), mk = () => { const k = document.createElement('canvas'); k.width = W; k.height = H; return k; };
  // anime: colours in few bands, stronger, and dark lines where the light steps
  const an = mk(), ac = an.getContext('2d'), ad = ac.createImageData(W, H), L = (i) => .3 * src.data[i] + .59 * src.data[i + 1] + .11 * src.data[i + 2];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, q = (v) => Math.min(255, Math.round(v / 64) * 64 + 24);
    const g = x > 0 && y > 0 && x < W - 1 && y < H - 1 ? Math.abs(L(i + 4) - L(i - 4)) + Math.abs(L(i + W * 4) - L(i - W * 4)) : 0, edge = g > 70;
    const r = src.data[i], gg = src.data[i + 1], bb = src.data[i + 2], m = (r + gg + bb) / 3, sat = 1.45;
    ad.data[i] = edge ? 40 : q(m + (r - m) * sat); ad.data[i + 1] = edge ? 34 : q(m + (gg - m) * sat); ad.data[i + 2] = edge ? 38 : q(m + (bb - m) * sat); ad.data[i + 3] = 255;
  }
  ac.putImageData(ad, 0, 0);
  // pixel: 24 cells across, no smoothing
  const px = mk(), pc = px.getContext('2d'), sm = document.createElement('canvas'); sm.width = 24; sm.height = Math.max(1, Math.round(24 * H / W));
  sm.getContext('2d').drawImage(base, 0, 0, sm.width, sm.height); pc.imageSmoothingEnabled = false; pc.drawImage(sm, 0, 0, W, H);
  // cyberpunk: the light mapped from deep violet through magenta to cyan, scan lines
  const cy = mk(), cc = cy.getContext('2d'), cd = cc.createImageData(W, H);
  for (let i = 0; i < src.data.length; i += 4) {
    const v = L(i) / 255, a = [24, 10, 60], m2 = [235, 52, 170], c2 = [70, 240, 255], t = v < .55 ? v / .55 : (v - .55) / .45, A = v < .55 ? a : m2, B = v < .55 ? m2 : c2, row = Math.floor(i / 4 / W);
    const s = row % 3 === 0 ? .82 : 1; cd.data[i] = (A[0] + (B[0] - A[0]) * t) * s; cd.data[i + 1] = (A[1] + (B[1] - A[1]) * t) * s; cd.data[i + 2] = (A[2] + (B[2] - A[2]) * t) * s; cd.data[i + 3] = 255;
  }
  cc.putImageData(cd, 0, 0);
  const out = [base, an, px, cy]; __looks.set(key, out); return out;
}
function screenDraw(c, W, H, st, p) {
  const ln = .9, r = W * .1;
  c.save(); c.beginPath(); c.roundRect(0, 0, W, H, r); c.clip();
  oneScreen(c, W, H, { ...st, screen: st.screen }, p);
  // the next screen wiping down over it
  if (st.next > 0 && st.nextScreen) { c.save(); c.beginPath(); c.rect(0, 0, W, H * st.next); c.clip(); oneScreen(c, W, H, { ...st, screen: st.nextScreen, err: 0 }, p); c.restore(); if (st.next < 1) { c.fillStyle = 'rgba(111,148,143,.55)'; c.fillRect(0, H * st.next - 1.2, W, 2.4); } }
  c.restore();
  c.strokeStyle = P.line; c.lineWidth = ln * 1.3; c.beginPath(); c.roundRect(.5, .5, W - 1, H - 1, r); c.stroke();
}
function oneScreen(c, W, H, st, p) {
  const ln = .9;
  const err = st.err, scr = st.screen;
  c.fillStyle = scr === 'off' ? '#3c3f40' : P.screen; c.fillRect(0, 0, W, H);
  if (scr !== 'off') {
    // the notch
    c.fillStyle = '#d9d3c5'; c.strokeStyle = P.line; c.lineWidth = ln * .8; c.beginPath(); c.roundRect(W / 2 - W * .12, H * .035, W * .24, H * .028, 4); c.fill(); c.stroke();
    if (scr === 'home') {
      write(c, 'VibeLens', W * .58, H * .14, W * .085, { align: 'center', col: P.ink });
      // a teal rounded square (the camera) and a pale coral round button
      const by = H * .21, bs = W * .26, sink = st.press * 1.4;
      // the Generate button: it sinks and darkens when tapped, a ring spreading from it
      c.fillStyle = st.press > .05 ? P.tealDeep : P.teal; c.beginPath(); c.roundRect(W * .3, by + sink, bs, bs, bs * .22); c.fill(); c.strokeStyle = P.line; c.lineWidth = ln; c.stroke();
      c.strokeStyle = '#f4f1e8'; c.lineWidth = 1.6; c.beginPath(); c.arc(W * .3 + bs / 2, by + sink + bs / 2, bs * .2, 0, 7); c.stroke(); c.fillStyle = '#f4f1e8'; c.beginPath(); c.arc(W * .3 + bs / 2, by + sink + bs / 2, bs * .07, 0, 7); c.fill();
      if (st.ripple > 0 && st.ripple < 1) { c.strokeStyle = `rgba(111,148,143,${.85 * (1 - st.ripple)})`; c.lineWidth = 2.4 * (1 - st.ripple) + .6; c.beginPath(); c.roundRect(W * .3 - st.ripple * bs * .5, by - st.ripple * bs * .5, bs * (1 + st.ripple), bs * (1 + st.ripple), bs * .3); c.stroke(); }
      write(c, 'Generate', W * .3 + bs / 2, by + bs + H * .03, W * .045, { align: 'center', col: P.inkSoft });
      c.fillStyle = P.coralSoft; c.beginPath(); c.arc(W * .74, by + bs * .55, bs * .36, 0, 7); c.fill();
      c.strokeStyle = P.coralDeep; c.lineWidth = 1.2; c.beginPath(); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; c.moveTo(W * .74, by + bs * .55); c.arc(W * .74 + Math.cos(a) * bs * .12, by + bs * .55 + Math.sin(a) * bs * .12, bs * .07, a + Math.PI, a + Math.PI * 3); } c.stroke();
      // Progress and its bar
      const py = H * .44; write(c, 'Progress', W * .12, py, W * .028, { col: P.inkSoft });
      c.strokeStyle = P.line; c.lineWidth = ln; c.fillStyle = '#e7e2d6'; c.beginPath(); c.roundRect(W * .12, py + H * .02, W * .76, H * .028, 3); c.fill(); c.stroke();
      c.fillStyle = P.tealSoft; c.beginPath(); c.roundRect(W * .12, py + H * .02, W * .76 * Math.max(.04, st.progress), H * .028, 3); c.fill(); c.stroke();
      // the photo (a seaside: p.photo, or drawn)
      const fx = W * .08, fy = H * .53, fw = W * .84, fh = H * .26;
      c.save(); c.beginPath(); c.roundRect(fx, fy, fw, fh, 4); c.clip();
      const img = DS.asset(String(p.photo || ''));
      if (img) {
        const s = Math.max(fw / img.w, fh / img.h); c.drawImage(img.img, fx + (fw - img.w * s) / 2, fy + (fh - img.h * s) / 2, img.w * s, img.h * s);
        // the result: the same picture in its new look, coming down over it
        if (st.result > 0) { const lk = looksOf(img)[3]; c.save(); c.beginPath(); c.rect(fx, fy, fw, fh * st.result); c.clip(); c.drawImage(lk, fx + (fw - img.w * s) / 2, fy + (fh - img.h * s) / 2, img.w * s, img.h * s); c.restore(); }
      }
      else {
        const g = c.createLinearGradient(0, fy, 0, fy + fh); g.addColorStop(0, '#c9d6d2'); g.addColorStop(.45, '#9fb8b6'); g.addColorStop(.5, '#6f8f8f'); g.addColorStop(1, '#4f6e70'); c.fillStyle = g; c.fillRect(fx, fy, fw, fh);
        c.fillStyle = '#6b5a48'; c.beginPath(); c.moveTo(fx, fy + fh * .35); c.bezierCurveTo(fx + fw * .2, fy + fh * .3, fx + fw * .28, fy + fh * .55, fx + fw * .45, fy + fh * .6); c.lineTo(fx + fw * .5, fy + fh); c.lineTo(fx, fy + fh); c.fill();
        c.fillStyle = '#8a7660'; c.beginPath(); c.moveTo(fx, fy + fh * .45); c.bezierCurveTo(fx + fw * .15, fy + fh * .42, fx + fw * .22, fy + fh * .62, fx + fw * .34, fy + fh * .7); c.lineTo(fx + fw * .3, fy + fh); c.lineTo(fx, fy + fh); c.fill();
        c.globalAlpha = st.photo; c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(fx, fy + fh * .48, fw, fh * .03); c.globalAlpha = 1;
      }
      c.restore(); c.strokeStyle = P.line; c.lineWidth = ln; c.beginPath(); c.roundRect(fx, fy, fw, fh, 4); c.stroke();
    } else if (scr === 'selfie') {
      write(c, 'VibeLens', W / 2, H * .115, W * .1, { align: 'center', col: P.ink });
      const fx = W * .2, fy = H * .19, fw = W * .6, fh = H * .4;
      c.save(); c.beginPath(); c.roundRect(fx, fy, fw, fh, 5); c.clip();
      const g = c.createLinearGradient(0, fy, 0, fy + fh); g.addColorStop(0, '#f2d3c8'); g.addColorStop(1, '#e9c1b3'); c.fillStyle = g; c.fillRect(fx, fy, fw, fh);
      const img = DS.asset(String(p.portrait || ''));
      if (img) {
        // the portrait in the look picked (fx), the next look wiping down over it between whole numbers
        c.globalAlpha = .2 + .8 * st.photo; const s = Math.max(fw / img.w, fh / img.h), looks = looksOf(img), f0 = Math.floor(st.fx), f1 = Math.min(3, f0 + 1), u = st.fx - f0;
        const put = (k) => c.drawImage(looks[k] ?? looks[0], fx + (fw - img.w * s) / 2, fy + (fh - img.h * s) / 2, img.w * s, img.h * s);
        put(f0);
        if (u > .001 && f1 !== f0) { c.save(); c.beginPath(); c.rect(fx, fy, fw, fh * u); c.clip(); put(f1); c.restore(); c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(fx, fy + fh * u - 1, fw, 2); }
        c.globalAlpha = 1;
      }
      else {
        // a drawn portrait until the picture is there: hair, face, shoulders in the sheets' soft colours
        const cx = fx + fw / 2; c.fillStyle = '#7a5a46'; c.beginPath(); c.ellipse(cx, fy + fh * .42, fw * .3, fh * .36, 0, Math.PI, 0); c.lineTo(cx + fw * .3, fy + fh * .78); c.lineTo(cx - fw * .3, fy + fh * .78); c.fill();
        c.fillStyle = '#f1d6c4'; c.beginPath(); c.ellipse(cx, fy + fh * .45, fw * .19, fh * .22, 0, 0, 7); c.fill();
        c.fillStyle = P.teal; c.beginPath(); c.ellipse(cx, fy + fh * 1.02, fw * .38, fh * .3, 0, Math.PI, 0); c.fill();
      }
      c.restore(); c.strokeStyle = P.line; c.lineWidth = ln * 1.1; c.beginPath(); c.roundRect(fx, fy, fw, fh, 5); c.stroke();
      // the viewfinder's corners round it
      const m = W * .05, L = W * .1, x0 = fx - m, y0 = fy - m, x1 = fx + fw + m, y1 = fy + fh + m; c.lineWidth = 1.3; c.strokeStyle = P.line; c.beginPath();
      for (const [x, y, sx, sy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) { c.moveTo(x, y + sy * L); c.lineTo(x, y); c.lineTo(x + sx * L, y); }
      c.stroke();
    }
    // it fails: the screen floods coral, "Error"
    if (err > 0) {
      c.globalAlpha = err; const g = c.createRadialGradient(W / 2, H * .45, 0, W / 2, H * .45, H * .6); g.addColorStop(0, '#ffd0c0'); g.addColorStop(1, '#f39a80'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      write(c, 'Error', W / 2, H * .45, W * .1, { align: 'center', col: P.coralDeep }); c.globalAlpha = 1;
    }
  }
}
function build(p) {
  const w = Number(p.w) || 150, d = Number(p.d) || 300, t = 17, o = new THREE.Group(), body = new THREE.Group(); body.name = 'phone-body';
  const shell = named(slab(w, t, d, mat(P.clay, { own: true }), { r: w * .17, b: 4.5, bb: 3.5 }), 'phone-shell'); body.add(shell);
  const k = { st: null, screen: null, glow: null, pool: null };
  const scr = named(decal(w - 17, d - 19, (c, W, H, st) => screenDraw(c, W, H, st, p), { y: t - .05, ppu: 7, lit: false, state: { screen: String(p.screen || 'home'), nextScreen: p.next ? String(p.next) : null, next: 0, progress: .62, filter: 0, fx: 0, press: 0, ripple: 0, result: 0, err: 0, photo: 1, ready: '' } }), 'phone-screen');
  body.add(scr); k.screen = scr;
  if (String(p.screen) === 'selfie') {
    const W = w - 17, H = d - 19, chips = Array.isArray(p.styles) && p.styles.length === 3 ? p.styles : ['Anime', 'Pixel', 'Cyberpunk'];
    // (plain clay chips with ink type; the one picked turns teal: colour only where it means something, art review)
    const cols = ['#e9e4d8', '#e9e4d8', '#e9e4d8'], deep = [P.tealSoft, P.tealSoft, P.tealSoft], rows = [[W * .3, H * .7], [W * .7, H * .7], [W * .5, H * .8]];
    k.chips = chips.map((tx, i) => {
      const px = W * .052, cw = Math.max(W * .34, textW(tx, px) + W * .12), chH = H * .075, [x, y] = rows[i], g = new THREE.Group(); g.name = `phone-filter-${i + 1}`;
      const m = mat(cols[i], { own: true }); g.add(slab(cw, 6, chH, m, { r: chH * .28, b: 2, bb: 1 }));
      const lab = decal(cw - 4, chH - 3, (c, Wd, Hd) => write(c, tx, Wd / 2, Hd / 2, px, { align: 'center', col: P.ink }), { y: 6, ppu: 10 }); g.add(lab);
      g.position.set(x - W / 2, t, y - H / 2); body.add(g); return { g, m, base: new THREE.Color(cols[i]), deep: new THREE.Color(deep[i]) };
    });
  }
  // the side keys (+x) and the port and speaker at its foot (+z)
  for (const [z, l] of [[-d * .2, 38], [-d * .02, 22]]) { const b = slab(3.4, 4.6, l, mat(P.clayDeep), { r: 1.5, b: 1.2, bb: .8, edges: 'top' }); b.position.set(w / 2 - .4, t * .5 - 2.3, z); body.add(b); }
  const foot = decalFront(w * .58, t * .42, (c, W, H) => { c.fillStyle = P.line; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(W * .14 + i * W * .035, H / 2, .7, 0, 7); c.fill(); } c.beginPath(); c.roundRect(W * .44, H * .28, W * .12, H * .44, 1.4); c.stroke(); for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(W * .66 + i * W * .035, H / 2, .7, 0, 7); c.fill(); } }, { y: t * .29, z: d / 2 - .4 });
  foot.material.depthTest = true; body.add(foot);
  // the error's glow: a coral halo over the screen and a pool on the paper; the screen lit is a warm white one (comment 16:
  // the lit phone glowed pink)
  const halo = glow(P.coralGlow, w * 2.6, 0); halo.position.set(0, t + 6, 0); body.add(halo); k.glow = halo;
  const lit = glow('#fff3dc', w * 2.2, 0); lit.position.set(0, t + 6, 0); body.add(lit); k.lit = lit;
  const pl = pool(P.coralGlow, w * 3.4, 0); o.add(pl); k.pool = pl;
  if (p.stand) {
    // standing on its kickstand, leaning back 14°, its foot on the paper
    const a = (90 - 14) * Math.PI / 180, holder = new THREE.Group(); holder.add(body);
    body.rotation.x = a; body.position.set(0, Math.sin(a) * d / 2 + Math.cos(a) * 1, -Math.cos(a) * d / 2 * 0 - t * .3);
    if (p.leg) { const leg = plate([[-w * .26, 0], [w * .26, 0], [w * .2, d * .5], [-w * .2, d * .5]], 6, mat(P.clayDeep), { r: 6, b: 2 }); leg.rotation.x = .64; leg.position.set(0, 0, -d * .38); holder.add(leg); }
    o.add(holder); k.pool.position.z = d * .25;
  } else o.add(body);
  k.t0 = t; o.userData.k = k; return o;
}
function update(o, p, ch) {
  const k = o.userData.k, err = clamp01(ch.error ?? 0), gl = clamp01(ch.glow ?? 0), q = (v, n = 50) => Math.round(v * n) / n;
  const st = { screen: String(p.screen || 'home'), nextScreen: p.next ? String(p.next) : null, next: q(clamp01(ch.next ?? 0), 40), progress: q(clamp01(ch.progress ?? .62), 100), filter: Math.round(ch.filter ?? 0),
    fx: q(Math.max(0, Math.min(3, ch.fx ?? 0)), 40), press: q(clamp01(ch.press ?? 0), 20), ripple: q(clamp01(ch.ripple ?? 0), 30), result: q(clamp01(ch.result ?? 0), 40),
    err: q(Math.max(err, p.screen === 'error' ? 1 : 0)), photo: q(clamp01(ch.photo ?? 1)), ready: DS.ready([p.photo, p.portrait]) };
  redecal(k.screen, st);
  // the filter chips: the one picked sinks and deepens; under the next screen's wipe they are gone
  if (k.chips) k.chips.forEach((c, i) => { const on = st.filter === i + 1, y = [.7, .7, .8][i]; c.m.color.copy(on ? c.deep : c.base); c.g.position.y = (on ? -3 - st.press * 1.5 : 0) + (k.t0 ?? 17); c.g.visible = st.next < y - .02; });
  const e = Math.max(err, p.screen === 'error' ? 1 : 0);
  k.glow.material.opacity = e * .55; k.glow.visible = e > .01;
  k.lit.material.opacity = gl * .35 * (1 - e); k.lit.visible = k.lit.material.opacity > .01;
  k.pool.material.opacity = e * .45; k.pool.visible = e > .01;
}
