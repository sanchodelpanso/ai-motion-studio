// The phone running VibeLens (2026-11-20, the creator's comment 33 and its two pictures): first a pencil wireframe drawn
// on the paper, then a slim black phone lying flat on it whose screen is the same pencil drawing. Built lying flat, its
// top toward -z. The screen: the status bar and notch, VibeLens, the photo in a square frame (params.photo, drawn as
// graphite), a heart and two squares, three filter pills (params.styles), a bottom bar (gallery, shutter, camera).
// Channels:
//   sketch  0 → 1  the drawing made, in the order the voice names it: outline .3, photo .5, row .62, pills .78,
//                  bottom bar .88, title 1 (default 1: drawn)
//   solid   0 → 1  the body rises out of the outline and the screen whitens (may run past 1: an overshoot; default 1)
//   chat    0 → 1  the group chat (params.chatTitle typed by title 0 → 1, the link params.link, replies 0 → 10)
//   gen     0 → 1  a Generate pill filling (a tap shows on the UI, never a finger)
//   pick    0 none, 1–3 a filter pill filled;  tap 0 → 1 a ripple across what was tapped
//   noir    0 → 1  the photo turns into its CYBERPUNK NOIR result
//   launch  0 → 1  a LIVE tag under the title
// params.w, params.h (mm).
function build(p) {
  const Wd = Number(p.w) || 180, Ht = Number(p.h) || 360, photo = String(p.photo || ''), styles = Array.isArray(p.styles) && p.styles.length === 3 ? p.styles : ['Anime', 'Pixel', 'Cyberpunk'];
  const G = 'rgba(50,46,43,', R0 = DS.rng(DS.seed('vibelens-wire') * 1000);
  // a pencil line: drawn twice a hair apart, the second fainter (graphite, not ink)
  const pen = (c, pts, w, a) => { if (pts.length < 2) return; c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = G + (.86 * a) + ')'; c.lineWidth = w; COL.path(c, pts); c.stroke(); c.strokeStyle = G + (.28 * a) + ')'; c.lineWidth = w * .7; c.translate(.35, .25); COL.path(c, pts); c.stroke(); c.restore(); };
  const rrPts = (x, y, w, h, r) => COL.rrect(x, y, w, h, r, 7);
  const circle = (cx, cy, r) => COL.circle(cx, cy, r, 30);
  // ── the layout (mm, (0, 0) the body's far-left corner) ──
  const S = { x: 9, y: 9, w: Wd - 18, h: Ht - 18 }, L = S.x + 14, Rr = S.x + S.w - 14, cx = Wd / 2;
  const F = { x: L + 2, y: 64, w: Rr - L - 4 }; F.h = Math.round(F.w * 1.14);              // the photo's frame (a portrait)
  const rowY = F.y + F.h + 15, pillY = rowY + 14, pillH = 19, barY = Ht - 52;
  // the pills are measured when drawn (the hand's glyphs arrive after build): widths from their words, spread evenly
  const pillGeo = () => { const pw = styles.map(t => Math.max(18, DS.textWidth(t, 10.5, { font: 'pen' }) + 11)), sum = pw.reduce((a, b) => a + b, 0), k = Math.min(1, (Rr - L - 8) / sum), w2 = pw.map(v => v * k), gap = (Rr - L - w2.reduce((a, b) => a + b, 0)) / 2; return { pillW: w2, pillX: [L, L + w2[0] + gap, L + w2[0] + w2[1] + gap * 2] }; };
  // the outline's strokes (the body, the screen, the notch, the side keys) and the drawn shadow (hatching, right and below)
  const outline = [rrPts(1, 1, Wd - 2, Ht - 2, 26), rrPts(S.x, S.y, S.w, S.h, 18), rrPts(cx - 21, 15, 42, 9, 4.5), [[0, 82], [0, 104]], [[0, 112], [0, 134]], [[Wd, 96], [Wd, 136]]];
  const hatch = []; for (let i = 0; i < 16; i++) { const t = 30 + i * 21; hatch.push([[Wd + 3, t], [Wd + 11, t - 8]]); } for (let i = 0; i < 8; i++) { const t = 30 + i * 18; hatch.push([[t, Ht + 3], [t + 9, Ht - 4 + 11]]); }
  const frame = [rrPts(F.x, F.y, F.w, F.h, 3)];
  const row = [rrPts(cx + 8, rowY - 4, 8, 8, 1.2), rrPts(cx + 22, rowY - 4, 8, 8, 1.2)];
  const bar = [rrPts(L + 10, barY - 7, 15, 15, 2.5), circle(cx, barY, 13), circle(cx, barY, 9.5), rrPts(Rr - 27, barY - 6, 18, 13, 2.5), circle(Rr - 18, barY + .5, 3.6), [[cx - 22, Ht - 22], [cx + 22, Ht - 22]]];
  const status = [[[S.x + 124, 21], [S.x + 124, 19]], [[S.x + 127, 21], [S.x + 127, 18]], [[S.x + 130, 21], [S.x + 130, 17]], rrPts(S.x + 134, 16.5, 10, 5, 1.2)];
  // ── the photo as graphite: the drawing's paper keyed out, its lines kept (once, when the asset is in) ──
  let wire = null, noirCv = null;
  const prep = () => {
    const a = DS.asset(photo); if (!a || wire) return wire;
    const px = 520, cv = document.createElement('canvas'); cv.width = cv.height = px; const g = cv.getContext('2d');
    // the face: the top of the portrait, square
    const s = px / a.w, sh = a.h * s; g.drawImage(a.img, 0, -sh * .06, px, sh);
    const id = g.getImageData(0, 0, px, px), d = id.data;
    for (let i = 0; i < d.length; i += 4) { const l = (.3 * d[i] + .59 * d[i + 1] + .11 * d[i + 2]) / 255, k = Math.max(0, Math.min(1, (.88 - l) / .62)); d[i] = 48; d[i + 1] = 44; d[i + 2] = 41; d[i + 3] = Math.round(255 * Math.pow(k, .8)); }
    g.putImageData(id, 0, 0); wire = cv;
    // the CYBERPUNK NOIR result: the same face dark, lit magenta to cyan
    const n = document.createElement('canvas'); n.width = n.height = px; const ng = n.getContext('2d');
    ng.fillStyle = '#16131c'; ng.fillRect(0, 0, px, px); ng.filter = 'grayscale(1) contrast(1.9) brightness(.95)'; ng.drawImage(a.img, 0, -sh * .06, px, sh); ng.filter = 'none';
    ng.globalCompositeOperation = 'multiply'; const gr = ng.createLinearGradient(0, 0, px, px); gr.addColorStop(0, '#ff3fb0'); gr.addColorStop(1, '#3fd8ff'); ng.fillStyle = gr; ng.fillRect(0, 0, px, px);
    ng.globalCompositeOperation = 'source-over'; noirCv = n;
    return wire;
  };
  // part of a group of strokes, by its share k (0 → 1) of their length
  const some = (c, strokes, k, w, a) => { if (k <= 0) return; COL.reveal(c, strokes, Math.min(1, k), (cc, q) => pen(cc, q, w, a)); };
  const seg = (s, a, b) => Math.max(0, Math.min(1, (s - a) / (b - a)));
  const draw = (c, w, h, st) => {
    c.clearRect(0, 0, w, h);
    const sk = st?.sketch ?? 1, so = Math.min(1, st?.solid ?? 1), white = Math.min(1, so * 1.6), edge = 1 - Math.min(1, so * 2.5);
    const cht = st?.chat ?? 0, gn = st?.gen ?? 0, pk = Math.round(st?.pick ?? 0), tap = st?.tap ?? 0, nr = st?.noir ?? 0, ln = st?.launch ?? 0;
    // the screen whitens as the body rises (on the paper it was the paper)
    if (white > 0) { c.save(); c.globalAlpha = white; c.fillStyle = '#f7f6f2'; DS.rr(c, S.x, S.y, S.w, S.h, 18); c.fill(); c.restore(); }
    // the outline and its drawn shadow belong to the drawing: they go as the black body takes their place
    if (edge > 0) { some(c, outline, seg(sk, 0, .3), 1.5, edge); some(c, hatch, seg(sk, .18, .3), .9, edge * .7); }
    else { c.save(); c.fillStyle = '#16161a'; DS.rr(c, cx - 21, 15, 42, 9, 4.5); c.fill(); c.restore(); }
    // the status bar and the title, last, on its name
    const tk = seg(sk, .88, 1);
    if (tk > 0) {
      c.save(); c.globalAlpha = Math.min(1, tk * 3); DS.text(c, '9:41', S.x + 14, 20, 7, { face: 'label', col: G + '.8)', base: 'middle' }); c.restore();
      some(c, status, tk * 2, 1, 1);
      const t = 'VibeLens', n = Math.round(tk * t.length); if (n) DS.text(c, t.slice(0, n), cx - DS.textWidth(t, 17, { face: 'strong' }) / 2, 46, 17, { face: 'strong', col: '#2c2926', base: 'middle' });
    }
    if (ln > 0) { c.save(); c.globalAlpha = Math.min(1, ln * 2); DS.rr(c, Rr - 30, 38, 30, 13, 6.5); c.fillStyle = 'rgba(247,246,242,1)'; c.fill(); pen(c, rrPts(Rr - 30, 38, 30, 13, 6.5), 1, 1); c.fillStyle = '#8fae84'; c.beginPath(); c.arc(Rr - 23.5, 44.5, 2.6, 0, 6.283); c.fill(); DS.text(c, 'LIVE', Rr - 18.5, 44.8, 8, { face: 'strong', col: '#2c2926', base: 'middle' }); c.restore(); }
    // the photo's frame, then the face drawn in from the top (a pencil working down the page)
    const fk = seg(sk, .3, .5);
    if (fk > 0) {
      some(c, frame, fk * 1.6, 1.3, 1);
      const img = prep();
      if (img) { const k = Math.min(1, Math.max(0, fk * 1.25 - .15)); if (k > 0) { c.save(); c.beginPath(); c.rect(F.x + 1, F.y + 1, F.w - 2, (F.h - 2) * k); c.clip(); c.drawImage(img, F.x + 1, F.y + 1, F.w - 2, F.h - 2); c.restore(); } }
      if (nr > 0 && noirCv) { c.save(); c.globalAlpha = Math.min(1, nr); DS.rr(c, F.x + 1, F.y + 1, F.w - 2, F.h - 2, 2); c.clip(); c.drawImage(noirCv, F.x + 1, F.y + 1, F.w - 2, F.h - 2); c.restore(); }
    }
    // a heart and two squares
    const rk = seg(sk, .5, .62);
    if (rk > 0) {
      c.save(); c.globalAlpha = Math.min(1, rk * 2.2); c.fillStyle = '#2c2926'; const hx = cx - 13, hy = rowY; c.beginPath(); c.moveTo(hx, hy + 4.2); c.bezierCurveTo(hx - 7, hy - .5, hx - 4, hy - 6, hx, hy - 2.6); c.bezierCurveTo(hx + 4, hy - 6, hx + 7, hy - .5, hx, hy + 4.2); c.fill(); c.restore();
      some(c, row, rk * 1.5, 1.2, 1);
    }
    // the filter pills, their words written in; the picked one filled
    const pkk = seg(sk, .62, .78);
    if (pkk > 0) {
      const { pillW, pillX } = pillGeo(), pills = pillX.map((x, i) => rrPts(x, pillY, pillW[i], pillH, pillH / 2)), fs = Math.min(10.5, ...styles.map((t, i) => (pillW[i] - 8) / Math.max(1, DS.textWidth(t, 1, { font: 'pen' }))));
      some(c, pills, pkk * 1.4, 1.2, 1);
      styles.forEach((t, i) => {
        const on = pk === i + 1, tx = pillX[i] + pillW[i] / 2, ty = pillY + pillH / 2 + .5, n = Math.round(Math.min(1, Math.max(0, pkk * 1.6 - .6 + i * 0)) * t.length);
        if (on) { c.save(); c.fillStyle = 'rgba(44,41,38,.92)'; DS.rr(c, pillX[i], pillY, pillW[i], pillH, pillH / 2); c.fill(); if (tap > 0 && tap < 1) { DS.rr(c, pillX[i], pillY, pillW[i], pillH, pillH / 2); c.clip(); c.fillStyle = `rgba(247,246,242,${.4 * (1 - tap)})`; c.beginPath(); c.arc(tx, ty, 4 + tap * pillW[i], 0, 6.283); c.fill(); } c.restore(); }
        if (n) DS.text(c, t.slice(0, n), tx - DS.textWidth(t, fs, { font: 'pen' }) / 2, ty, fs, { font: 'pen', col: on ? '#f7f6f2' : '#2c2926', base: 'middle' });
      });
    }
    // the bottom bar: gallery, shutter, camera, the home line
    some(c, bar, seg(sk, .78, .88), 1.2, 1);
    // Generate: a wide pill above the bar, filling on the tap
    if (gn > 0 && cht < .5) {
      const y = barY - 40, bh = 21, f = DS.clamp01(gn); c.save();
      c.fillStyle = '#f7f6f2'; DS.rr(c, L, y, Rr - L, bh, bh / 2); c.fill(); pen(c, rrPts(L, y, Rr - L, bh, bh / 2), 1.4, 1);
      DS.rr(c, L, y, Rr - L, bh, bh / 2); c.clip(); c.fillStyle = 'rgba(44,41,38,.94)'; c.fillRect(L, y, (Rr - L) * f, bh);
      if (tap > 0 && tap < 1 && f >= 1) { c.fillStyle = `rgba(247,246,242,${.4 * (1 - tap)})`; c.beginPath(); c.arc(cx, y + bh / 2, 6 + tap * (Rr - L) * .6, 0, 6.283); c.fill(); }
      c.restore();
      DS.text(c, 'Generate', cx - DS.textWidth('Generate', 12, { face: 'strong' }) / 2, y + bh / 2 + .5, 12, { face: 'strong', col: f > .55 ? '#f7f6f2' : '#2c2926', base: 'middle' });
    }
    // the group chat over the app: its title typed, the link sent, the friends' replies counted in
    if (cht > 0) {
      c.save(); c.globalAlpha = Math.min(1, cht);
      c.fillStyle = '#f7f6f2'; c.fillRect(S.x + 2, 30, S.w - 4, S.h - 30);
      const tt = String(p.chatTitle || ''), tn = Math.round((st?.title ?? 0) * tt.length);
      if (tn) DS.text(c, tt.slice(0, tn), cx - DS.textWidth(tt, 11, { face: 'strong' }) / 2, 46, 11, { face: 'strong', col: '#2c2926', base: 'middle' });
      pen(c, [[L, 58], [Rr, 58]], .8, .7);
      const lk = String(p.link || 'vibelens.app'), lw = DS.textWidth(lk, 10.5, { font: 'pen' }) + 18;
      c.fillStyle = 'rgba(44,41,38,.94)'; DS.rr(c, Rr - lw, 68, lw, 22, 11); c.fill();
      DS.text(c, lk, Rr - lw / 2 - DS.textWidth(lk, 10.5, { font: 'pen' }) / 2, 79.5, 10.5, { font: 'pen', col: '#f7f6f2', base: 'middle' });
      const words = ['LOL', 'NICE', 'OMG', 'SEND ME', 'WOW', 'HOW?', 'SO GOOD', 'MORE', 'YES', 'COOL'], n = Math.max(0, Math.min(10, Math.floor((st?.replies ?? 0) + 1e-6)));
      for (let i = 0; i < n; i++) { const col = i % 2, rw = (Rr - L) / 2 - 4, bx = L + col * (rw + 8), by = 102 + Math.floor(i / 2) * 26; pen(c, rrPts(bx, by, rw, 19, 9.5), 1.1, 1); DS.text(c, words[i], bx + rw / 2 - DS.textWidth(words[i], 9.5, { font: 'pen' }) / 2, by + 10, 9.5, { font: 'pen', col: '#2c2926', base: 'middle' }); }
      c.restore();
    }
    // (2026-11-26) other screens over the app: params.overlays [{ kind, … }], channel ov picks one (1 … n, 0 none;
    // its fraction fades it in), channel ovk is its own progress
    const ovf = st?.ov ?? 0, ovi = Math.ceil(ovf - 1e-6), ovd = ovi > 0 && Array.isArray(p.overlays) ? p.overlays[ovi - 1] : null, ok = st?.ovk ?? 0;
    if (ovd) {
      c.save(); c.globalAlpha = Math.min(1, (ovf - (ovi - 1)) * 1.0 || 1);
      c.fillStyle = ovd.kind === 'blank' ? '#1b1b1f' : '#f7f6f2'; c.fillRect(S.x + 2, 30, S.w - 4, S.h - 34);
      const mid = S.y + S.h * .5, T = (t, y, px, o = {}) => DS.text(c, t, cx - DS.textWidth(t, px, o) / 2, y, px, { col: '#2c2926', base: 'middle', ...o });
      if (ovd.kind === 'oauth') {
        T('Sign in', mid - 62, 15, { face: 'strong' }); T('to save your portraits', mid - 44, 8.5, { font: 'pen' });
        const bw = Rr - L, bh = 27, by = mid - 14, f = seg(ok, .35, .7);
        c.fillStyle = '#ffffff'; DS.rr(c, L, by, bw, bh, 6); c.fill(); c.strokeStyle = 'rgba(60,56,52,.75)'; c.lineWidth = 1.1; DS.rr(c, L, by, bw, bh, 6); c.stroke();
        if (f > 0) { c.save(); DS.rr(c, L, by, bw, bh, 6); c.clip(); c.fillStyle = 'rgba(66,133,244,.22)'; c.fillRect(L, by, bw * f, bh); if (f < 1) { c.fillStyle = `rgba(66,133,244,${.3 * (1 - f)})`; c.beginPath(); c.arc(cx, by + bh / 2, 6 + f * bw * .6, 0, 6.283); c.fill(); } c.restore(); }
        const g = String(ovd.logo || ''); if (g && DS.asset(g)) DS.logo(c, g, L + 7, by + bh / 2 - 7, 14, 14);
        DS.text(c, 'Continue with Google', L + 26, by + bh / 2 + .5, 8.6, { face: 'strong', col: '#2c2926', base: 'middle' });
        if (ok >= .95) { c.fillStyle = P.sage; c.beginPath(); c.arc(cx - 26, mid + 38, 6.5, 0, 6.283); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(cx - 29.5, mid + 38); c.lineTo(cx - 27, mid + 40.8); c.lineTo(cx - 22.6, mid + 35.4); c.stroke(); DS.text(c, 'Signed in', cx - 14, mid + 38.5, 9.5, { font: 'pen', col: '#2c2926', base: 'middle' }); }
      }
      // a render in progress: the portrait dimmed under a turning ring, a timer under it (ovd.secs at ovk 1)
      if (ovd.kind === 'spinner') {
        const img = DS.asset(photo), fw = Rr - L, fh = fw * 1.05, fy = 44;
        if (img) { c.save(); c.beginPath(); c.rect(L, fy, fw, fh); c.clip(); c.filter = 'grayscale(1) contrast(1.6) brightness(1.1)'; const sc = fw / img.w; c.drawImage(img.img, L, fy - img.h * sc * .04, fw, img.h * sc); c.filter = 'none'; c.fillStyle = 'rgba(247,246,242,.72)'; c.fillRect(L, fy, fw, fh); c.restore(); }
        c.strokeStyle = 'rgba(60,56,52,.6)'; c.lineWidth = 1; c.strokeRect(L, fy, fw, fh);
        const sx = cx, sy = fy + fh / 2, sr = 19, turn = ok * (Number(ovd.secs) || 12) * 4.4;
        c.strokeStyle = 'rgba(60,56,52,.22)'; c.lineWidth = 4.2; c.beginPath(); c.arc(sx, sy, sr, 0, 6.283); c.stroke();
        c.strokeStyle = '#2c2926'; c.lineCap = 'round'; c.beginPath(); c.arc(sx, sy, sr, turn, turn + 1.9); c.stroke();
        const sec = Math.floor(ok * (Number(ovd.secs) || 12) + 1e-6), tm = `00:${String(sec).padStart(2, '0')}`;
        T(tm, fy + fh + 26, 24, { face: 'strong', col: sec >= 8 ? '#b23a28' : '#2c2926' }); T(String(ovd.label || 'Applying filter...'), fy + fh + 50, 10, { font: 'pen' });
      }
      // a public gallery that scrolls by itself: its title, a grid of small restyled portraits (ovk: how far it has scrolled)
      if (ovd.kind === 'grid') {
        T(String(ovd.title || 'TRENDING CREATIONS'), 44, 9.6, { face: 'strong' });
        const cols = 2, gap = 6, tw = (Rr - L - gap) / cols, th = tw * 1.12, top = 56, rows = 9, off = ok * (rows - 3) * (th + gap), imgs = (Array.isArray(ovd.photos) ? ovd.photos : [photo]).map(a => DS.asset(String(a))), tint = ['#ff3fb0', '#3fd8ff', '#f0a650', '#8fb07f', '#b9a6d6', '#e0775f'];
        c.save(); c.beginPath(); c.rect(S.x + 2, top - 2, S.w - 4, S.h - top - 8); c.clip();
        for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) { const x = L + k * (tw + gap), y = top + r * (th + gap) - off; if (y > S.y + S.h || y + th < top - 4) continue; const im = imgs[(r * cols + k) % imgs.length];
          c.save(); c.beginPath(); c.rect(x, y, tw, th); c.clip(); c.fillStyle = '#1d1a22'; c.fillRect(x, y, tw, th);
          if (im) { c.filter = 'grayscale(1) contrast(1.8)'; const sc = tw / im.w; c.drawImage(im.img, x, y - im.h * sc * .03, tw, im.h * sc); c.filter = 'none'; }
          c.globalCompositeOperation = 'multiply'; const g = c.createLinearGradient(x, y, x + tw, y + th); g.addColorStop(0, tint[(r * 2 + k) % tint.length]); g.addColorStop(1, tint[(r * 2 + k + 3) % tint.length]); c.fillStyle = g; c.fillRect(x, y, tw, th); c.restore(); }
        c.restore();
      }
      // a search by words or by a picture: the query typing itself (ovk 0 → .5), a photo tapped (.5 → .7), a button
      // filling (.7 → 1); ovd.query, ovd.button
      if (ovd.kind === 'search') {
        const q0 = String(ovd.query || ''), n = Math.round(DS.clamp01(ok / .5) * q0.length), bh = 22, by = 42;
        c.fillStyle = '#ffffff'; DS.rr(c, L, by, Rr - L, bh, bh / 2); c.fill(); c.strokeStyle = 'rgba(60,56,52,.8)'; c.lineWidth = 1.1; DS.rr(c, L, by, Rr - L, bh, bh / 2); c.stroke();
        c.strokeStyle = '#2c2926'; c.lineWidth = 1.3; c.beginPath(); c.arc(L + 11, by + bh / 2 - 1, 4, 0, 6.283); c.stroke(); c.beginPath(); c.moveTo(L + 14, by + bh / 2 + 2); c.lineTo(L + 17, by + bh / 2 + 5); c.stroke();
        const qp = Math.min(9.4, (Rr - L - 30) / Math.max(1, DS.textWidth(q0, 1, { font: 'pen' }))); DS.text(c, q0.slice(0, n), L + 22, by + bh / 2 + .5, qp, { font: 'pen', col: '#2c2926', base: 'middle' });
        const img = DS.asset(String(ovd.photo || photo)), fw = Rr - L, fh = fw * .92, fy = by + bh + 12;
        if (img) { c.save(); c.beginPath(); c.rect(L, fy, fw, fh); c.clip(); c.fillStyle = '#16131c'; c.fillRect(L, fy, fw, fh); c.filter = 'grayscale(1) contrast(1.9)'; const sc = fw / img.w; c.drawImage(img.img, L, fy - img.h * sc * .05, fw, img.h * sc); c.filter = 'none'; c.globalCompositeOperation = 'multiply'; const g = c.createLinearGradient(L, fy, L + fw, fy + fh); g.addColorStop(0, '#ff3fb0'); g.addColorStop(1, '#3fd8ff'); c.fillStyle = g; c.fillRect(L, fy, fw, fh); c.restore(); }
        const tp = seg(ok, .5, .7); if (tp > 0 && tp < 1) { c.fillStyle = `rgba(255,255,255,${.5 * (1 - tp)})`; c.beginPath(); c.arc(cx, fy + fh / 2, 8 + tp * fw * .5, 0, 6.283); c.fill(); }
        const bt = String(ovd.button || 'Find Similar Vibes'), f = seg(ok, .7, 1), b2 = fy + fh + 12, b2h = 24;
        c.fillStyle = '#f7f6f2'; DS.rr(c, L, b2, fw, b2h, b2h / 2); c.fill(); c.strokeStyle = 'rgba(60,56,52,.85)'; c.lineWidth = 1.2; DS.rr(c, L, b2, fw, b2h, b2h / 2); c.stroke();
        if (f > 0) { c.save(); DS.rr(c, L, b2, fw, b2h, b2h / 2); c.clip(); c.fillStyle = 'rgba(44,41,38,.94)'; c.fillRect(L, b2, fw * f, b2h); c.restore(); }
        T(bt, b2 + b2h / 2 + .5, 9.6, { face: 'strong', col: f > .55 ? '#f7f6f2' : '#2c2926' });
      }
      // what the search brought back: small tiles with their titles (ovk: how many show)
      if (ovd.kind === 'results') {
        T(String(ovd.title || 'Similar vibes'), 44, 10, { face: 'strong' });
        const rows = Array.isArray(ovd.rows) ? ovd.rows : [], n = Math.round(DS.clamp01(ok) * rows.length), img = DS.asset(String(ovd.photo || photo)), rh = 62, fw = Rr - L, tint = [['#ff3fb0', '#3fd8ff'], ['#3fd8ff', '#b9a6d6'], ['#b9a6d6', '#ff3fb0'], ['#3fd8ff', '#ff3fb0']];
        for (let i = 0; i < n; i++) { const y = 56 + i * (rh + 6); c.save(); c.beginPath(); c.rect(L, y, 58, rh); c.clip(); c.fillStyle = '#16131c'; c.fillRect(L, y, 58, rh); if (img) { c.filter = 'grayscale(1) contrast(1.9)'; const sc = 58 / img.w; c.drawImage(img.img, L, y - img.h * sc * .04, 58, img.h * sc); c.filter = 'none'; } c.globalCompositeOperation = 'multiply'; const g = c.createLinearGradient(L, y, L + 58, y + rh); g.addColorStop(0, tint[i % 4][0]); g.addColorStop(1, tint[i % 4][1]); c.fillStyle = g; c.fillRect(L, y, 58, rh); c.restore();
          DS.text(c, String(rows[i]), L + 66, y + rh / 2, Math.min(10.5, (fw - 70) / Math.max(1, DS.textWidth(String(rows[i]), 1, { font: 'pen' }))), { font: 'pen', col: '#2c2926', base: 'middle' }); }
      }
      // answered at once: Got it!, the work goes on elsewhere
      if (ovd.kind === 'generating') {
        c.fillStyle = P.sage; c.beginPath(); c.arc(cx, mid - 46, 15, 0, 6.283); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 3; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(cx - 7, mid - 46); c.lineTo(cx - 2, mid - 40.5); c.lineTo(cx + 7.5, mid - 52); c.stroke();
        T('Got it!', mid - 12, 19, { face: 'strong' }); T('Generating...', mid + 12, 11.5, { font: 'pen' }); T('check back in a moment', mid + 28, 9, { font: 'pen' });
        const n = Math.floor(ok * 12) % 4; for (let i = 0; i < 3; i++) { c.fillStyle = i < n ? '#2c2926' : 'rgba(60,56,52,.25)'; c.beginPath(); c.arc(cx - 12 + i * 12, mid + 50, 2.6, 0, 6.283); c.fill(); }
      }
      c.restore();
    }
  };
  // the body: a slim black slab that rises out of the outline (scaled up from the paper), the screen riding on it
  const body = DS.box(Wd, 9, Ht, '#16161a', { bevel: 'soft' }); body.castShadow = true; body.receiveShadow = true;
  const screen = DS.print(Wd, Ht, draw, { ppu: 5.5, lit: false, y: 9.1, state: { sketch: 1, solid: 1, chat: 0, title: 0, replies: 0, gen: 0, pick: 0, tap: 0, noir: 0, launch: 0, ready: DS.ready(photo) } });
  screen.renderOrder = 1;
  const o = new THREE.Group(); o.add(DS.named(body, 'phone-body')); o.add(DS.named(screen, 'phone-screen'));
  // its contact shadow stays on the paper (the soft key washes a 9 mm slab's own shadow out)
  const sh = COL.softShadow(Wd * 1.02, Ht * 1.01, { alpha: .4, off: 7, blur: 15, y: .08 }); o.add(DS.named(sh, 'phone-shadow'));
  o.userData.k = { print: screen, body, sh, photo };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, q = (v, n) => Math.round((v ?? 0) * n) / n, so = Math.max(0, ch.solid ?? 1);
  // the body rises from the paper: 0 → its 9 mm (an overshoot past 1 runs a little taller and settles)
  k.body.visible = so > .015; k.body.scale.y = Math.max(.02, so); k.print.position.y = 9.1 * Math.max(0, Math.min(1.2, so)) + .32;
  // (review: the rise reads as a lift) the drawing peels up off the paper as the body forms and lands back: its contact
  // shadow stays on the paper, softer and further off the higher it is
  COL.keepOnDesk(k.sh, o); k.sh.visible = so > .05; k.sh.material.opacity *= Math.min(1, so);
  DS.reprint(k.print, { sketch: q(DS.clamp01(ch.sketch ?? 1), 60), solid: q(Math.min(1, so), 20), chat: q(ch.chat, 10), title: q(ch.title, 20), replies: Math.floor(ch.replies ?? 0), gen: q(ch.gen, 20), pick: Math.round(ch.pick ?? 0), tap: q(ch.tap, 12), noir: q(ch.noir, 10), launch: q(ch.launch, 10), ov: q(ch.ov, 8), ovk: q(ch.ovk, 40), ready: DS.ready(k.photo) && (!Array.isArray(p.overlays) || p.overlays.every(v => !v.logo || DS.ready(String(v.logo)))) });
}
