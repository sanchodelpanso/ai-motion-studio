// The phone running VibeLens (the style frames: a thick black rounded outline, a white screen, standing at the left of
// the desk). Built lying flat (its top toward -z); the take stands it up facing the camera. The screen, by channel:
// app (0 → 1: the title VibeLens and a search bar), photo (0 → 1: the photo, params.photo, an asset), chips (0 → 3: the
// style chips, params.styles), pick (0 none, 1…3: the chip filled and the photo restyled: 1 posterised warm, 2 a pixel
// grid, 3 a magenta/cyan duotone), tap (0 → 1: a grey ripple across the picked chip), launch (0 → 1: a LAUNCH button
// rises and fills; 1: LIVE with a sage dot), chat (0 → 1: a group chat, params.chatTitle, with the link params.link
// sent; 1 → 2: up to ten replies counted in). A tap shows on the UI itself, never a
// finger. params.w, params.h (mm).
function build(p) {
  const Wd = Number(p.w) || 180, Ht = Number(p.h) || 360, photo = String(p.photo || ''), styles = Array.isArray(p.styles) && p.styles.length ? p.styles : ['90S ANIME', 'RETRO PIXEL', 'CYBERPUNK NOIR'];
  const off = document.createElement('canvas'), oc = off.getContext('2d');
  // the photo restyled into a box: k 0 the original, 1 anime, 2 pixel, 3 noir
  const styled = (c, k, x, y, w, h, a) => {
    const img = DS.asset(photo); if (!img || a <= 0) return;
    off.width = Math.max(2, Math.round(w * 4)); off.height = Math.max(2, Math.round(h * 4));
    const s = Math.max(off.width / img.w, off.height / img.h), dw = img.w * s, dh = img.h * s;
    oc.save(); oc.imageSmoothingEnabled = true; oc.filter = k === 1 ? 'contrast(1.5) brightness(1.08)' : k === 3 ? 'contrast(1.7) brightness(.9)' : 'none';
    if (k === 2) { const tw = 26, th = Math.round(26 * h / w); off.width = tw; off.height = th; const s2 = Math.max(tw / img.w, th / img.h); oc.drawImage(img.img, (tw - img.w * s2) / 2, (th - img.h * s2) / 2, img.w * s2, img.h * s2); }
    else oc.drawImage(img.img, (off.width - dw) / 2, (off.height - dh) / 2, dw, dh);
    oc.restore();
    if (k === 1) { oc.globalCompositeOperation = 'soft-light'; const g = oc.createLinearGradient(0, 0, 0, off.height); g.addColorStop(0, '#f6a6b8'); g.addColorStop(1, '#ffd38a'); oc.fillStyle = g; oc.fillRect(0, 0, off.width, off.height); oc.globalCompositeOperation = 'source-over'; }
    if (k === 2) { oc.globalCompositeOperation = 'color'; oc.fillStyle = '#7fb06a'; oc.fillRect(0, 0, off.width, off.height); oc.globalCompositeOperation = 'source-over'; }
    if (k === 3) { oc.globalCompositeOperation = 'multiply'; const g = oc.createLinearGradient(0, 0, off.width, off.height); g.addColorStop(0, '#ff3fb0'); g.addColorStop(1, '#3fd8ff'); oc.fillStyle = g; oc.fillRect(0, 0, off.width, off.height); oc.globalCompositeOperation = 'source-over'; }
    c.save(); c.globalAlpha = a; c.imageSmoothingEnabled = k !== 2; c.drawImage(off, x, y, w, h); c.restore();
  };
  const draw = (c, w, h, s) => {
    c.clearRect(0, 0, w, h);
    // the body: a thick black outline round a white screen
    c.fillStyle = '#16161a'; DS.rr(c, 0, 0, w, h, 26); c.fill();
    const sx = 10, sy = 14, sw = w - 20, sh = h - 28;
    c.fillStyle = '#fbfaf7'; DS.rr(c, sx, sy, sw, sh, 18); c.fill();
    c.fillStyle = '#16161a'; DS.rr(c, w / 2 - 22, sy + 4, 44, 9, 4.5); c.fill();
    const app = s?.app ?? 0, ph = s?.photo ?? 0, ch = s?.chips ?? 0, pk = s?.pick ?? 0, ln = s?.launch ?? 0, tap = s?.tap ?? 0;
    const L = sx + 12, R = sx + sw - 12;
    if (app > 0) {
      c.save(); c.globalAlpha = Math.min(1, app);
      DS.text(c, 'VibeLens', w / 2, sy + 36, 19, { face: 'strong', col: '#16161a', align: 'center', base: 'middle' });
      c.fillStyle = '#ebe8e1'; DS.rr(c, L, sy + 52, R - L, 16, 8); c.fill();
      c.strokeStyle = '#8a857c'; c.lineWidth = 1.4; c.beginPath(); c.arc(L + 10, sy + 60, 3.6, 0, 6.283); c.stroke(); c.beginPath(); c.moveTo(L + 12.6, sy + 62.6); c.lineTo(L + 15.5, sy + 65.5); c.stroke();
      c.restore();
    }
    // (review 1) the photo 4:3, a cream margin, its black lifted to a matte charcoal
    const px = L, py = sy + 76, pw = R - L, phh = Math.round(pw * .75);
    if (ph > 0) {
      c.save(); DS.rr(c, px, py, pw, phh, 8); c.clip();
      styled(c, Math.round(pk), px, py, pw, phh, ph);
      c.globalCompositeOperation = 'lighten'; c.fillStyle = 'rgba(58,56,53,' + ph + ')'; c.fillRect(px, py, pw, phh);
      c.restore();
    }
    // the chips, one column, ink fill with cream letters when picked; a grey ripple on the tap
    const pick = Math.round(pk), cy0 = py + phh + 10, chh = 21, gap = 5;
    for (let i = 0; i < 3; i++) {
      const a = Math.max(0, Math.min(1, ch - i)); if (a <= 0) continue;
      const y = cy0 + i * (chh + gap), on = pick === i + 1;
      c.save(); c.globalAlpha = a;
      c.fillStyle = on ? '#16161a' : '#fbfaf7'; DS.rr(c, L, y, R - L, chh, chh / 2); c.fill();
      c.strokeStyle = '#16161a'; c.lineWidth = 1.4; DS.rr(c, L, y, R - L, chh, chh / 2); c.stroke();
      if (on && tap > 0 && tap < 1) { c.save(); DS.rr(c, L, y, R - L, chh, chh / 2); c.clip(); c.fillStyle = `rgba(200,196,188,${.6 * (1 - tap)})`; c.beginPath(); c.arc(w / 2, y + chh / 2, 10 + tap * (R - L) * .6, 0, 6.283); c.fill(); c.restore(); }
      DS.text(c, styles[i], w / 2, y + chh / 2 + .4, 11, { face: 'label', col: on ? '#fbfaf7' : '#16161a', align: 'center', base: 'middle' });
      c.restore();
    }
    // the group chat (the phone's own chip language): the title typed (title 0 → 1), the link sent, the friends'
    // replies counted in as outlined pills with a word each (replies 0 → 10)
    const cht = s?.chat ?? 0;
    if (cht > 0) {
      c.save(); c.globalAlpha = Math.min(1, cht);
      c.fillStyle = '#fbfaf7'; DS.rr(c, sx, sy, sw, sh, 18); c.fill();
      const tt = String(p.chatTitle || ''), tn = Math.round((s?.title ?? 0) * tt.length);
      if (tn) DS.text(c, tt.slice(0, tn), w / 2 - DS.textWidth(tt, 13, { face: 'strong' }) / 2, sy + 36, 13, { face: 'strong', col: '#16161a', base: 'middle' });
      c.strokeStyle = 'rgba(22,22,26,.3)'; c.lineWidth = 1; c.beginPath(); c.moveTo(L, sy + 52); c.lineTo(R, sy + 52); c.stroke();
      const lk = String(p.link || 'vibelens.app'), lw = DS.textWidth(lk, 12, { face: 'label' }) + 26;
      c.fillStyle = '#16161a'; DS.rr(c, R - lw, sy + 62, lw, 26, 13); c.fill();
      DS.text(c, lk, R - lw / 2, sy + 75.5, 12, { face: 'label', col: '#fbfaf7', align: 'center', base: 'middle' });
      const words = ['LOL', 'NICE', 'OMG', 'SEND ME', 'WOW', 'HOW?', 'SO GOOD', 'MORE', 'YES', 'COOL'], n = Math.max(0, Math.min(10, Math.floor((s?.replies ?? 0) + 1e-6)));
      for (let i = 0; i < n; i++) { const col = i % 2, row = Math.floor(i / 2), bw2 = (R - L) / 2 - 4, bx = L + col * (bw2 + 8), by = sy + 98 + row * 28;
        c.strokeStyle = '#16161a'; c.lineWidth = 1.4; DS.rr(c, bx, by, bw2, 22, 11); c.stroke();
        DS.text(c, words[i], bx + bw2 / 2, by + 11.5, 10, { face: 'label', col: '#16161a', align: 'center', base: 'middle' }); }
      c.restore();
    }
    // generate (gen 0 → 1): a GENERATE button, as wide as the screen, filling; it takes LIVE's place
    const gn = s?.gen ?? 0;
    if (gn > 0 && !(cht > .5)) {
      const bh = 34, y = sy + sh - bh - 10, f = DS.clamp01(gn);
      c.fillStyle = '#fbfaf7'; DS.rr(c, L, y, R - L, bh, bh / 2); c.fill();
      c.strokeStyle = '#16161a'; c.lineWidth = 1.8; DS.rr(c, L, y, R - L, bh, bh / 2); c.stroke();
      c.save(); DS.rr(c, L, y, R - L, bh, bh / 2); c.clip(); c.fillStyle = '#16161a'; c.fillRect(L, y, (R - L) * f, bh); c.restore();
      DS.text(c, 'GENERATE', w / 2, y + bh / 2 + .5, 15, { face: 'strong', col: f > .55 ? '#fbfaf7' : '#16161a', align: 'center', base: 'middle' });
    }
    // launch: a button as wide as the screen, filling; at 1, LIVE with a sage dot
    if (ln > 0 && !(gn > 0 && !(cht > .5))) {
      const bh = 34, y = sy + sh - bh - 10 + (1 - Math.min(1, ln * 4)) * 20, f = Math.max(0, Math.min(1, (ln - .25) / .75));
      c.save(); c.globalAlpha = Math.min(1, ln * 4);
      c.fillStyle = '#fbfaf7'; DS.rr(c, L, y, R - L, bh, bh / 2); c.fill();
      c.strokeStyle = '#16161a'; c.lineWidth = 1.8; DS.rr(c, L, y, R - L, bh, bh / 2); c.stroke();
      c.save(); DS.rr(c, L, y, R - L, bh, bh / 2); c.clip(); c.fillStyle = '#16161a'; c.fillRect(L, y, (R - L) * f, bh); c.restore();
      if (ln >= 1) { c.fillStyle = '#9db58f'; c.beginPath(); c.arc(w / 2 - 30, y + bh / 2, 5.5, 0, 6.283); c.fill(); DS.text(c, 'LIVE', w / 2 + 6, y + bh / 2 + .5, 17, { face: 'strong', col: '#fbfaf7', align: 'center', base: 'middle' }); }
      else DS.text(c, 'LAUNCH', w / 2, y + bh / 2 + .5, 17, { face: 'strong', col: f > .55 ? '#fbfaf7' : '#16161a', align: 'center', base: 'middle' });
      c.restore();
    }
  };
  // (2026-11-19, frames) the body a black slab; the screen unlit (standing to face the camera it faced away from the
  // key and printed grey), its colours exact
  const body = DS.box(Wd, 9, Ht, '#16161a', { bevel: 'soft' }); body.castShadow = true;
  const screen = DS.print(Wd, Ht, draw, { ppu: 5, lit: false, y: 9.1, state: { app: 0, photo: 0, chips: 0, pick: 0, launch: 0, tap: 0, chat: 0, title: 0, replies: 0, gen: 0, ready: DS.ready(photo) } });
  screen.renderOrder = 1;
  const o = new THREE.Group(); o.add(DS.named(body, 'phone-body')); o.add(DS.named(screen, 'phone-screen'));
  o.userData.k = { print: screen, photo };
  return o;
}
function update(o, p, ch) {
  const q = (v, n) => Math.round((v ?? 0) * n) / n;
  DS.reprint(o.userData.k.print, { app: q(ch.app, 10), photo: q(ch.photo, 10), chips: q(ch.chips, 10), pick: Math.round(ch.pick ?? 0), launch: q(ch.launch, 20), tap: q(ch.tap, 12), chat: q(ch.chat, 10), title: q(ch.title, 20), replies: Math.floor(ch.replies ?? 0), gen: q(ch.gen, 20), ready: DS.ready(o.userData.k.photo) });
}
