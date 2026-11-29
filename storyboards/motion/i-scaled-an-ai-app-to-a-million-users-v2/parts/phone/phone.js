// VibeLens Phone (sheet 01; the experiment picture; the HUD props' error phone): a porcelain phone, its screen a print.
// One app screen (comment 78): VibeLens, the portrait (p.portrait, always the human selfie, never a landscape), three
// filter chips; the channel ui (0 → 1) eases a teal Generate button and a progress bar onto it, the portrait and chips
// moving up to make room. p.screen: selfie (that screen, ui as driven), home (the same screen, ui on), error (the screen
// glows coral, "Error"), off. p.next: a second screen it wipes to (the channel next). p.stand: standing, its screen to
// +z (else lying flat, its top to -z); p.leg: its kickstand drawn (the creator's comment 6 took it away: none by
// default). p.photo: retired (the landscape photo, comment 78).
// Channels: ui (0 → 1 the Generate button and the bar come on), progress (the bar, 0 → 1), filter (the chip picked, 0
// none → 3), fx (the portrait's look, 0 plain → 3, a wipe between whole numbers: comment 7, "show clicking buttons
// change the photo"), press (0 → 1 the button tapped sinks: a chip before ui, Generate after), ripple (0 → 1 a ring
// spreads from it: a tap shown on the screen itself, never a finger), result (0 → 1 the returned picture, the portrait
// in the Cyberpunk look, comes down over it), error (0 → 1 it fails, coral screen and glow), photo (0 → 1 the picture
// comes in), glow (0 → 1 the screen lights, warm), next (0 → 1 wipes to p.next), chat (0 → 1 a group chat slides in
// over the app from the right, the chips sinking under it: comment 79), sent (0 → 1 the link typed, sent, its card rising
// into place), replies (0 → n the friends' replies arriving one by one, names only, the older scrolling up).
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
// where things sit on the screen (fractions of its height), ui 0 → 1: the portrait and the chips move up to make room
// for the progress bar and the Generate button (comment 78)
function phoneLayout(u) {
  const m = (a, b) => a + (b - a) * u;
  return { title: m(.115, .095), fy: m(.19, .168), fh: m(.4, .35), chips: [m(.7, .6), m(.7, .6), m(.8, .69)], bar: .765, button: .83 };
}
// the group chat (comment 79): a messaging screen that slides in over the app from the right (chat 0 → 1); the link to
// VibeLens is typed into its field and sent as a card (sent 0 → 1: typed by .4, the send button tapped at .45, the card
// rising into place by 1); the friends' replies arrive one by one as a wave (replies 0 → n), the older ones scrolling up,
// a few reactions settling on the card. Names only, never pictures of people. p.group, p.link and p.replies ([name,
// words] each) say what it holds.
const CHAT_REPLIES = [['ana', 'trying it now'], ['ben', 'omg anime me'], ['cai', 'pixel mode lol'], ['dev', 'how??'], ['eve', 'cyberpunk!!'], ['fay', 'it works'], ['gus', 'sending to mom'], ['hal', 'do my dog next'], ['ivy', 'you made this?'], ['jo', 'best app ever']];
function chatSm(x) { x = clamp01(x); return x * x * (3 - 2 * x); }
function chatScreen(c, W, H, st, p) {
  const ln = .9, group = String(p.group || 'the crew'), link = String(p.link || 'vibelens.app'), reps = Array.isArray(p.replies) && p.replies.length ? p.replies : CHAT_REPLIES;
  c.fillStyle = P.screen; c.fillRect(0, 0, W, H);
  // the header: a back chevron, the group's name, its members
  const hy1 = H * .158;
  c.fillStyle = P.clay; c.fillRect(0, 0, W, hy1); c.strokeStyle = P.line; c.lineWidth = ln; c.beginPath(); c.moveTo(0, hy1); c.lineTo(W, hy1); c.stroke();
  c.fillStyle = P.clayDeep; c.lineWidth = ln * .8; c.beginPath(); c.roundRect(W / 2 - W * .12, H * .035, W * .24, H * .028, 4); c.fill(); c.stroke();
  c.lineWidth = W * .014; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(W * .1, H * .093); c.lineTo(W * .065, H * .113); c.lineTo(W * .1, H * .133); c.stroke();
  write(c, group, W / 2, H * .095, W * .062, { align: 'center', col: P.ink });
  write(c, reps.slice(0, 3).map((r) => r[0]).join(', ') + (reps.length > 3 ? ` +${reps.length - 3}` : ''), W / 2, H * .137, W * .048, { align: 'center', col: P.inkSoft });
  // the messages, the newest at the bottom, the older scrolling up under the header
  const top = hy1, bot = H * .866, items = [{ kind: 'in', name: 'eve', text: 'anyone around?', k: 1 }, { kind: 'in', name: 'dev', text: 'plans tonight?', k: 1 }];
  const sk = clamp01((st.sent - .45) / .55); if (sk > 0) items.push({ kind: 'card', k: sk });
  reps.forEach((r, i) => { const k = clamp01(st.replies - i); if (k > 0) items.push({ kind: 'in', name: String(r[0]), text: String(r[1]), k }); });
  const hIn = H * .096, hCard = H * .285;
  c.save(); c.beginPath(); c.rect(0, top, W, bot - top); c.clip();
  let y = bot - H * .012;
  for (let i = items.length - 1; i >= 0 && y > top; i--) {
    const it = items[i], e = chatSm(it.k), h = it.kind === 'card' ? hCard : hIn, y0 = y - h * e;
    c.save(); c.globalAlpha = Math.min(1, e * 1.6);
    if (it.kind === 'in') {
      // a friend's reply: the name over a clay bubble, at the left
      write(c, it.name, W * .075, y0 + H * .017, W * .05, { col: P.inkSoft });
      const px = W * .058, bw = Math.min(W * .86, textW(it.text, px) + W * .09), by = y0 + H * .035, bh = H * .052;
      c.fillStyle = P.clay; c.strokeStyle = P.line; c.lineWidth = ln; c.beginPath(); c.roundRect(W * .05, by, bw, bh, bh * .42); c.fill(); c.stroke();
      write(c, it.text, W * .05 + W * .045, by + bh / 2, px, { col: P.ink });
    } else {
      // our message: the link as a card in a teal bubble at the right: the app's picture (the portrait, Cyberpunk), its
      // name and address
      const x0 = W * .22, x1 = W * .95, by = y0 + H * .008, bh = H * .232, r = W * .05;
      c.fillStyle = P.teal; c.strokeStyle = P.line; c.lineWidth = ln; c.beginPath(); c.roundRect(x0, by, x1 - x0, bh, r); c.fill(); c.stroke();
      const ix = x0 + W * .03, iy = by + W * .03, iw = x1 - x0 - W * .06, ih = H * .125, img = DS.asset(String(p.portrait || ''));
      c.save(); c.beginPath(); c.roundRect(ix, iy, iw, ih, W * .03); c.clip(); c.fillStyle = P.tealSoft; c.fillRect(ix, iy, iw, ih);
      if (img) { const looks = looksOf(img), s = Math.max(iw / img.w, ih / img.h); c.drawImage(looks[3] ?? looks[0], ix + (iw - img.w * s) / 2, iy + (ih - img.h * s) * .3, img.w * s, img.h * s); }
      c.restore(); c.strokeStyle = P.line; c.beginPath(); c.roundRect(ix, iy, iw, ih, W * .03); c.stroke();
      write(c, 'VibeLens', ix, iy + ih + H * .028, W * .06, { col: P.screen });
      write(c, link, ix, iy + ih + H * .064, W * .05, { col: P.tealSoft });
      // reactions settling on its corner as the replies come in: a heart, a star, a spark, drawn in ink
      [1.2, 2.6, 4].forEach((at, j) => {
        const rk = chatSm((st.replies - at) / .6); if (rk <= 0) return;
        const rw = W * .115, rh = H * .038, rx = x1 - W * .04 - (3 - j) * (rw + W * .015), ry = by + bh - rh * .2, cx = rx + rw / 2, cy = ry + rh / 2, s = rh * .26 * (.6 + .4 * rk);
        c.save(); c.globalAlpha *= rk; c.fillStyle = P.screen; c.strokeStyle = P.line; c.lineWidth = ln; c.beginPath(); c.roundRect(rx, ry + (1 - rk) * rh * .4, rw, rh, rh / 2); c.fill(); c.stroke();
        c.translate(0, (1 - rk) * rh * .4); c.fillStyle = P.ink; c.beginPath();
        if (j === 0) { c.moveTo(cx, cy + s * 1.1); c.bezierCurveTo(cx - s * 2.2, cy - s * .2, cx - s * .9, cy - s * 1.9, cx, cy - s * .6); c.bezierCurveTo(cx + s * .9, cy - s * 1.9, cx + s * 2.2, cy - s * .2, cx, cy + s * 1.1); }
        else if (j === 1) { for (let q = 0; q < 10; q++) { const a = -Math.PI / 2 + q * Math.PI / 5, rr = q % 2 ? s * .55 : s * 1.3; c.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } c.closePath(); }
        else { for (let q = 0; q < 8; q++) { const a = q * Math.PI / 4, rr = q % 2 ? s * .35 : s * 1.3; c.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } c.closePath(); }
        c.fill(); c.restore();
      });
    }
    c.restore(); y = y0;
  }
  c.restore();
  // the field at the foot: the link typed into it, the send button tapped (it sinks, a ring spreads: a tap shown on the
  // screen itself), then empty again
  const fy = H * .878, fh = H * .062;
  c.fillStyle = P.clay; c.fillRect(0, bot, W, H - bot); c.strokeStyle = P.line; c.lineWidth = ln; c.beginPath(); c.moveTo(0, bot); c.lineTo(W, bot); c.stroke();
  c.fillStyle = P.screen; c.beginPath(); c.roundRect(W * .05, fy, W * .7, fh, fh / 2); c.fill(); c.stroke();
  const typed = st.sent < .45 ? link.slice(0, Math.round(link.length * clamp01(st.sent / .4))) : '';
  if (typed) { const tw = write(c, typed, W * .1, fy + fh / 2, W * .05, { col: P.ink }); if (st.sent < .42) { c.fillStyle = P.teal; c.fillRect(W * .1 + (Number(tw) || textW(typed, W * .05)) + 3, fy + fh * .25, 3, fh * .5); } }
  else write(c, 'Message', W * .1, fy + fh / 2, W * .05, { col: P.inkFaint });
  const press = st.sent > .4 && st.sent < .52 ? Math.sin(Math.PI * (st.sent - .4) / .12) : 0, sx = W * .86, sy = fy + fh / 2 + press * 2, sr = fh * .52;
  c.fillStyle = press > .05 ? P.tealDeep : P.teal; c.beginPath(); c.arc(sx, sy, sr, 0, 7); c.fill(); c.stroke();
  c.strokeStyle = P.screen; c.lineWidth = W * .014; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(sx, sy + sr * .45); c.lineTo(sx, sy - sr * .45); c.moveTo(sx - sr * .38, sy - sr * .08); c.lineTo(sx, sy - sr * .45); c.lineTo(sx + sr * .38, sy - sr * .08); c.stroke();
  const rp = (st.sent - .42) / .22; if (rp > 0 && rp < 1) { c.save(); c.globalAlpha = .85 * (1 - rp); c.strokeStyle = P.teal; c.lineWidth = 2.4 * (1 - rp) + .6; c.beginPath(); c.arc(sx, sy, sr + rp * W * .07, 0, 7); c.stroke(); c.restore(); }
}
function screenDraw(c, W, H, st, p) {
  const ln = .9, r = W * .1;
  c.save(); c.beginPath(); c.roundRect(0, 0, W, H, r); c.clip();
  oneScreen(c, W, H, { ...st, screen: st.screen }, p);
  // the next screen wiping down over it
  if (st.next > 0 && st.nextScreen) { c.save(); c.beginPath(); c.rect(0, 0, W, H * st.next); c.clip(); oneScreen(c, W, H, { ...st, screen: st.nextScreen, err: 0 }, p); c.restore(); if (st.next < 1) { c.fillStyle = 'rgba(111,148,143,.55)'; c.fillRect(0, H * st.next - 1.2, W, 2.4); } }
  // the group chat sliding in from the right over the app (comment 79), a soft shadow at its edge
  if (st.chat > 0) { const dx = W * (1 - chatSm(st.chat)); c.save(); c.translate(dx, 0); chatScreen(c, W, H, st, p); c.restore(); if (dx > .5) { c.save(); c.globalAlpha = .16; c.fillStyle = P.ink; c.fillRect(dx - 4, 0, 4, H); c.restore(); } }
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
    if (scr === 'home' || scr === 'selfie') {
      // one screen (comment 78): VibeLens, the portrait, the three filter chips; ui (0 → 1) eases a Generate button and a
      // progress bar onto it, the portrait and the chips moving up to make room. home is this screen with them on. The
      // picture is always the portrait (p.portrait): never a landscape.
      const u = scr === 'home' ? 1 : st.ui, Ly = phoneLayout(u);
      write(c, 'VibeLens', W / 2, H * Ly.title, W * .1, { align: 'center', col: P.ink });
      const fx = W * .2, fy = H * Ly.fy, fw = W * .6, fh = H * Ly.fh;
      c.save(); c.beginPath(); c.roundRect(fx, fy, fw, fh, 5); c.clip();
      const g = c.createLinearGradient(0, fy, 0, fy + fh); g.addColorStop(0, '#f2d3c8'); g.addColorStop(1, '#e9c1b3'); c.fillStyle = g; c.fillRect(fx, fy, fw, fh);
      const img = DS.asset(String(p.portrait || ''));
      if (img) {
        // the portrait in the look picked (fx), the next look wiping down over it between whole numbers
        c.globalAlpha = .2 + .8 * st.photo; const s = Math.max(fw / img.w, fh / img.h), looks = looksOf(img), f0 = Math.floor(st.fx), f1 = Math.min(3, f0 + 1), u2 = st.fx - f0;
        const put = (k) => c.drawImage(looks[k] ?? looks[0], fx + (fw - img.w * s) / 2, fy + (fh - img.h * s) / 2, img.w * s, img.h * s);
        put(f0);
        if (u2 > .001 && f1 !== f0) { c.save(); c.beginPath(); c.rect(fx, fy, fw, fh * u2); c.clip(); put(f1); c.restore(); c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(fx, fy + fh * u2 - 1, fw, 2); }
        c.globalAlpha = 1;
        // the result: the returned picture, in the Cyberpunk look, coming down over it at full strength
        if (st.result > 0) { c.save(); c.beginPath(); c.rect(fx, fy, fw, fh * st.result); c.clip(); put(3); c.restore(); if (st.result < 1) { c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(fx, fy + fh * st.result - 1, fw, 2); } }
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
      if (u > .001) {
        // the progress bar and the Generate button, rising into place as they fade in
        c.save(); c.globalAlpha = u; const dy = (1 - u) * H * .04;
        const pw = W * .64, px0 = (W - pw) / 2, ph = H * .022, py = H * Ly.bar + dy;
        c.strokeStyle = P.line; c.lineWidth = ln; c.fillStyle = P.clay; c.beginPath(); c.roundRect(px0, py, pw, ph, ph / 2); c.fill(); c.stroke();
        if (st.progress > .005) { c.fillStyle = st.progress >= .999 ? P.teal : P.tealSoft; c.beginPath(); c.roundRect(px0, py, Math.max(ph, pw * st.progress), ph, ph / 2); c.fill(); c.stroke(); }
        // the Generate button: it sinks and darkens when tapped, a ring spreading from it (a tap shown on the screen itself)
        const bw = W * .58, bh = H * .085, bx = (W - bw) / 2, by = H * Ly.button + dy, sink = st.press * 1.4;
        c.fillStyle = st.press > .05 ? P.tealDeep : P.teal; c.beginPath(); c.roundRect(bx, by + sink, bw, bh, bh / 2); c.fill(); c.strokeStyle = P.line; c.lineWidth = ln; c.stroke();
        write(c, 'Generate', W / 2, by + sink + bh / 2, W * .075, { align: 'center', col: P.screen });
        if (st.ripple > 0 && st.ripple < 1) { const gx = st.ripple * W * .08; c.globalAlpha = u * .85 * (1 - st.ripple); c.strokeStyle = P.teal; c.lineWidth = 2.4 * (1 - st.ripple) + .6; c.beginPath(); c.roundRect(bx - gx, by - gx, bw + 2 * gx, bh + 2 * gx, bh / 2 + gx); c.stroke(); }
        c.restore();
      }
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
  const scr = named(decal(w - 17, d - 19, (c, W, H, st) => screenDraw(c, W, H, st, p), { y: t - .05, ppu: 7, lit: false, state: { screen: String(p.screen || 'home'), nextScreen: p.next ? String(p.next) : null, next: 0, ui: 0, progress: .62, filter: 0, fx: 0, press: 0, ripple: 0, result: 0, err: 0, photo: 1, chat: 0, sent: 0, replies: 0, ready: '' } }), 'phone-screen');
  body.add(scr); k.screen = scr;
  if (String(p.screen) === 'selfie' || String(p.screen) === 'home') {
    const W = w - 17, H = d - 19, chips = Array.isArray(p.styles) && p.styles.length === 3 ? p.styles : ['Anime', 'Pixel', 'Cyberpunk'];
    // (plain clay chips with ink type; the one picked turns teal: colour only where it means something, art review)
    const cols = ['#e9e4d8', '#e9e4d8', '#e9e4d8'], deep = [P.tealSoft, P.tealSoft, P.tealSoft], u0 = String(p.screen) === 'home' ? 1 : 0, rows = phoneLayout(u0).chips.map((y, i) => [W * [.3, .7, .5][i], H * y]); k.W = W; k.H = H;
    k.chips = chips.map((tx, i) => {
      const px = W * .052, cw = Math.max(W * .34, textW(tx, px) + W * .12), chH = H * .075, [x, y] = rows[i], g = new THREE.Group(); g.name = `phone-filter-${i + 1}`;
      const m = mat(cols[i], { own: true }); g.add(slab(cw, 6, chH, m, { r: chH * .28, b: 2, bb: 1 }));
      const lab = decal(cw - 4, chH - 3, (c, Wd, Hd) => write(c, tx, Wd / 2, Hd / 2, px, { align: 'center', col: P.ink }), { y: 6, ppu: 10 }); g.add(lab);
      g.position.set(x - W / 2, t, y - H / 2); body.add(g); return { g, m, x, hw: cw / 2, base: new THREE.Color(cols[i]), deep: new THREE.Color(deep[i]) };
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
  const st = { screen: String(p.screen || 'home'), nextScreen: p.next ? String(p.next) : null, next: q(clamp01(ch.next ?? 0), 40), ui: q(clamp01(ch.ui ?? 0), 40), progress: q(clamp01(ch.progress ?? .62), 100), filter: Math.round(ch.filter ?? 0),
    fx: q(Math.max(0, Math.min(3, ch.fx ?? 0)), 40), press: q(clamp01(ch.press ?? 0), 20), ripple: q(clamp01(ch.ripple ?? 0), 30), result: q(clamp01(ch.result ?? 0), 40),
    err: q(Math.max(err, p.screen === 'error' ? 1 : 0)), photo: q(clamp01(ch.photo ?? 1)),
    chat: q(clamp01(ch.chat ?? 0), 40), sent: q(clamp01(ch.sent ?? 0), 60), replies: q(Math.max(0, ch.replies ?? 0), 20), ready: DS.ready([p.photo, p.portrait]) };
  redecal(k.screen, st);
  // the filter chips: the one picked sinks and deepens; under the next screen's wipe they are gone
  // the chips move up with the layout as the Generate button and the bar come on (ui)
  // as the group chat slides over them from the right, each sinks into the screen just before its edge arrives and
  // rises just after it has gone (comment 79)
  const ys = phoneLayout(st.screen === 'home' ? 1 : st.ui).chips, xL = (k.W ?? 0) * (1 - chatSm(st.chat));
  if (k.chips) k.chips.forEach((c, i) => { const on = st.filter === i + 1, y = ys[i], cov = st.chat > 0 ? clamp01((c.x + c.hw + k.W * .06 - xL) / (k.W * .06)) : 0; c.m.color.copy(on ? c.deep : c.base); c.g.position.y = (on ? -3 - (st.ui < .5 && st.screen !== 'home' ? st.press * 1.5 : 0) : 0) + (k.t0 ?? 17) - cov * 7.5; c.g.position.z = (y - .5) * k.H; c.g.visible = st.next < y - .02 && cov < .999; });
  const e = Math.max(err, p.screen === 'error' ? 1 : 0);
  k.glow.visible = false; // (no flat halo: the coral screen says it)
  k.lit.visible = false;
  k.pool.visible = false;
}
