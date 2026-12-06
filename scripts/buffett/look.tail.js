/* Why Berkshire Didn't Crash When Warren Buffett Died: the video's own look on the paper world (look paper-desk, collage
   style), after episode 2's tail (e2T, e2Paper, e2Slip, e2Run…). The creator's five reference sheets
   (docs/buffett/refs): cream dot-grid paper, navy panels, amber for the fact of the moment, green money, halftone
   cut-outs with a white die-cut edge, footage in a taped frame, his own words on aged paper. Everything here starts
   with bf / BF. Plan: docs/buffett/plans/01-04-pilot.md. */
const BF = {
  cream: '#F3F0E7', navy: '#1F2A3C', navySoft: '#2B3850', amber: '#F2A21E', green: '#1F8A5B', red: '#B23A2E',
  aged: '#EAD9B8', tape: '#E3C58F', card: '#FBF9F3', label: '#FCFBF7', gold: '#D9A53A', goldDeep: '#A87A1E',
  chalk: '#EDE6D6', grey: '#8F8C86', ink: '#1F2A3C',
};
const BF_CAPS = (size) => '700 ' + size + 'px "Roboto Condensed", "Archivo Variable", sans-serif';
const BF_SERIF = (size, w = 500, it = false) => (it ? 'italic ' : '') + w + ' ' + size + 'px "Source Serif 4 Variable", "Source Serif 4", Georgia, serif';
const BF_MONO = (size, w = 400) => w + ' ' + size + 'px "DM Mono", "JetBrains Mono", monospace';
const bfOut = (v) => 1 - Math.pow(1 - clamp(v), 3);
const bfIO = (v) => { v = clamp(v); return v < .5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2; };
const bfSeg = (v, a, b) => clamp((v - a) / (b - a));
/** A landing: 0 not there … 1 settled (comes down from a little above, a touch larger). */
const bfLand = (k) => { const u = bfOut(k); return { a: clamp(k * 4), lift: 8 + 26 * (1 - u), sc: 1 + .1 * (1 - u) }; };

// ── the desk: cream paper with a fine dot grid (dots 2.2 px every 25 px, measured from the sheets), evenly lit ──
function pdWorld(style) {
  const it = _asset('cl-white'), ready = !!(it && it.img); if ((PD.worldStyle === style && PD.deskReady === ready) || !PD.deskMesh) return; PD.worldStyle = style; PD.deskReady = ready;
  const key = 'bf' + (ready ? '+' : '');
  if (!PD.deskTex[key]) {
    const pc = _cv(3200, 1800), g = pc.getContext('2d'); g.fillStyle = BF.cream; g.fillRect(0, 0, 3200, 1800);
    if (ready) { g.save(); g.scale(2, 2); kxStuff(g, 'cl-white', 0, 0, 1600, 900, .35, .6, 1.15); g.restore(); }
    g.fillStyle = 'rgba(31,42,60,.2)'; for (let y = 12.5; y < 900; y += 25) for (let x = 12.5; x < 1600; x += 25) { g.beginPath(); g.arc(x * 2, y * 2, 2.2, 0, Math.PI * 2); g.fill(); }
    const t = new THREE.CanvasTexture(pc); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.repeat.set(12, 12); t.anisotropy = 8; t.userData.shared = true; PD.deskTex[key] = t;
  }
  PD.deskMesh.material.map = PD.deskTex[key]; PD.deskMesh.material.needsUpdate = true; PD.scene.background = pdHex(BF.cream);
}

// ── type ──
/** bfT(c, text, x, y, {size, col, align, a, font 'caps' | 'serif' | 'mono' | 'sans', w, it, track}): a line of type centred on y. */
function bfT(c, text, x, y, o = {}) {
  const { size = 40, col = BF.navy, align = 'center', a = 1, font = 'caps', w = 500, it = false, track = 0, rot = 0 } = o; if (a <= 0) return;
  c.save(); c.globalAlpha *= clamp(a); c.translate(x, y); if (rot) c.rotate(rot);
  c.font = font === 'caps' ? BF_CAPS(size) : font === 'serif' ? BF_SERIF(size, w, it) : font === 'mono' ? BF_MONO(size, w) : SANS(size, w);
  c.fillStyle = col; c.textAlign = align; c.textBaseline = 'middle'; try { c.letterSpacing = track + 'px'; } catch (e) {}
  c.fillText(String(text), 0, 0); try { c.letterSpacing = '0px'; } catch (e) {} c.restore();
}
function bfW(c, text, size, font = 'caps', w = 500, track = 0) {
  c.save(); c.font = font === 'caps' ? BF_CAPS(size) : font === 'serif' ? BF_SERIF(size, w) : font === 'mono' ? BF_MONO(size, w) : SANS(size, w);
  try { c.letterSpacing = track + 'px'; } catch (e) {} const r = c.measureText(String(text)).width; try { c.letterSpacing = '0px'; } catch (e) {} c.restore(); return r;
}

// ── paper pieces ──
/** A tag: a cut piece of paper (amber unless col) with heavy caps on it, landing as k goes 0 → 1. Returns its width. */
function bfTag(c, text, x, y, k = 1, o = {}) {
  const { size = 48, col = BF.amber, ink = BF.navy, rot = -.02, padX = .42, padY = .36, sc = 1 } = o; if (k <= 0) return 0;
  const L = bfLand(k), tw = bfW(c, text, size, 'caps', 700, .5), w = tw + size * padX * 2, h = size * (1 + padY * 2);
  c.save(); c.translate(x, y); c.scale(L.sc * sc, L.sc * sc);
  e2Paper(c, 0, 0, w, h, { col, rot, lift: L.lift, a: L.a, fibre: .55, sk: .5 }, (g) => bfT(g, text, 0, size * .04, { size, col: ink, track: .5 }));
  c.restore(); return w * sc;
}
/** A navy plate with white caps (the sheets' name plates). */
function bfPlate(c, text, x, y, k = 1, o = {}) { return bfTag(c, text, x, y, k, { col: BF.navy, ink: '#F6F3EC', rot: 0, padX: .38, padY: .3, ...o }); }
/** A typed name card: white card, heavy navy caps, an optional second line. */
function bfCard(c, text, x, y, k = 1, o = {}) {
  const { size = 90, sub = '', subSize = 30, rot = -.015, minW = 0 } = o; if (k <= 0) return;
  const L = bfLand(k), w = Math.max(minW, bfW(c, text, size, 'caps', 700, 1) + size * .8, sub ? bfW(c, sub, subSize, 'caps', 700, 1.5) + 80 : 0), h = size * 1.45 + (sub ? subSize * 1.7 : 0);
  c.save(); c.translate(x, y); c.scale(L.sc, L.sc);
  sheet(c, 0, 0, w, h, { rot, lift: L.lift, a: L.a, kx: { col: BF.card } }, (g) => {
    bfT(g, text, 0, sub ? -subSize * .8 : size * .04, { size, track: 1 }); if (sub) bfT(g, sub, 0, size * .55, { size: subSize, track: 1.5, col: '#4A5468' });
  });
  c.restore();
}
/** A torn white label with one or two lines of caps (the mill's name). k lands it; k2 shows its second line. */
function bfLabel(c, lines, x, y, k = 1, o = {}) {
  const { size = 56, rot = -.03, k2 = 1 } = o; if (k <= 0) return;
  const L = bfLand(k), shown = lines.filter((_, i) => i === 0 || k2 > 0), sizes = shown.map((_, i) => i ? size * .58 : size);
  const w = Math.max(...shown.map((t, i) => bfW(c, t, sizes[i], 'caps', 700, 1))) + size * 1.1, h = sizes.reduce((s, v) => s + v * 1.25, 0) + size * .55;
  c.save(); c.translate(x, y); c.scale(L.sc, L.sc);
  sheet(c, 0, 0, w, h, { rot, lift: L.lift, a: L.a, kx: { col: BF.label, torn: 'lr' } }, (g) => {
    let yy = -h / 2 + size * .28; shown.forEach((t, i) => { yy += sizes[i] * .625; bfT(g, t, 0, yy, { size: sizes[i], track: 1, a: i ? clamp(k2) : 1, col: i ? '#4A5468' : BF.navy }); yy += sizes[i] * .625; });
  });
  c.restore();
}
/** Tape: a pale tan translucent strip with torn ends, over what it holds (draw it on pdAbove's ink). */
function bfTape(c, x, y, w, h, rot = 0, a = 1) {
  if (a <= 0) return; c.save(); c.globalAlpha *= .72 * clamp(a); c.translate(x, y); c.rotate(rot);
  c.beginPath(); c.moveTo(-w / 2, -h / 2); for (let i = 0; i <= 8; i++) c.lineTo(-w / 2 + (i % 2 ? 4 : 0) + hash(i, 5) * 3, -h / 2 + h * i / 8);
  for (let i = 8; i >= 0; i--) c.lineTo(w / 2 - (i % 2 ? 4 : 0) - hash(i, 9) * 3, -h / 2 + h * i / 8); c.closePath();
  c.fillStyle = BF.tape; c.fill(); c.globalAlpha /= .72 * 1; c.globalAlpha *= .35; c.strokeStyle = 'rgba(120,90,40,.5)'; c.lineWidth = 1; c.stroke(); c.restore();
}
/** A strip of paper (navy pencil hatch etc. live on it): a plain sheet. */
function bfSheet(c, x, y, w, h, col, o = {}, draw) { sheet(c, x, y, w, h, { lift: 8, ...o, kx: { col, ...(o.kx || {}) } }, draw); }

// ── pictures ──
/** A halftone cut-out (assets cut-*), h tall, lying lifted: its white die-cut edge is in the picture. o.grey mixes in the grey version. */
function bfCut(c, id, x, y, h, o = {}) {
  const { a = 1, lift = 10, rot = 0, grey = 0, greyId = null, sc = 1 } = o; const it = _asset(id); if (a <= 0 || !it || !it.img) return 0;
  const w = h * it.w / it.h, gi = greyId && _asset(greyId);
  c.save(); c.translate(x, y); c.scale(sc, sc);
  kxCut(c, 0, 0, w, h, { rot, lift, a, sk: .7 }, (g) => { g.drawImage(it.img, -w / 2, -h / 2, w, h); if (grey > 0 && gi && gi.img) { g.save(); g.globalAlpha = clamp(grey); g.drawImage(gi.img, -w / 2, -h / 2, w, h); g.restore(); } });
  c.restore(); return w;
}
const __bfSil = new Map();
/** Where a cut-out lay: its outline left on the paper, a pale patch with a faint rim. */
function bfOutline(c, id, x, y, h, a = 1) {
  const it = _asset(id); if (a <= 0 || !it || !it.img) return; const w = h * it.w / it.h;
  let s = __bfSil.get(id); if (!s) { const cv = _cv(Math.round(it.w / 2), Math.round(it.h / 2)), g = cv.getContext('2d'); g.drawImage(it.img, 0, 0, cv.width, cv.height); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); s = cv; __bfSil.set(id, s); }
  c.save(); c.globalAlpha *= clamp(a);
  c.globalAlpha *= .5; c.filter = 'blur(1px)'; c.drawImage(s, x - w / 2 - 2, y - h / 2 + 2, w, h); c.filter = 'none';   // (the rim: a little light where the edge pressed)
  c.globalAlpha *= .9; c.drawImage(s, x - w / 2, y - h / 2, w, h); c.restore();
}
/** A frame of a clip asset (a frame sheet) at time t, cropped by crop [l, t, r, b] in source pixels, into the box w × h. */
function bfClipFrame(g, id, t, x, y, w, h, crop = [0, 0, 0, 0]) {
  const it = _asset(id); if (!it || !it.img || !it.clip) { g.fillStyle = '#1C2230'; g.fillRect(x - w / 2, y - h / 2, w, h); return; }
  const f = Math.max(0, Math.min(it.clip.frames - 1, Math.floor(t * it.clip.fps + 1e-6)));
  g.drawImage(it.img, (f % it.clip.cols) * it.w + crop[0], Math.floor(f / it.clip.cols) * it.h + crop[1], it.w - crop[0] - crop[2], it.h - crop[1] - crop[3], x - w / 2, y - h / 2, w, h);
}
const __bfHT = new Map();
/** The same frame as a black-and-white halftone (cached): the footage frozen into print. */
function bfClipHalftone(id, t, crop, W) {
  const key = id + '|' + t.toFixed(2) + '|' + W; if (__bfHT.has(key)) return __bfHT.get(key);
  const it = _asset(id); if (!it || !it.img || !it.clip) return null;
  const sw = it.w - crop[0] - crop[2], sh = it.h - crop[1] - crop[3], H = Math.round(W * sh / sw), cv = _cv(W, H), g = cv.getContext('2d');
  bfClipFrame(g, id, t, W / 2, H / 2, W, H, crop);
  const im = g.getImageData(0, 0, W, H), d = im.data, cell = 7, ang = Math.PI / 4, ca = Math.cos(ang), sa = Math.sin(ang);
  for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < W; xx++) {
    const i = (yy * W + xx) * 4, lum = (d[i] * .299 + d[i + 1] * .587 + d[i + 2] * .114) / 255, dark = clamp((1 - lum - .05) * 1.2);
    const u = (xx * ca + yy * sa) / cell, v = (-xx * sa + yy * ca) / cell, dist = Math.hypot(u - Math.floor(u) - .5, v - Math.floor(v) - .5), r = Math.sqrt(dark / Math.PI), cov = clamp((r - dist) * cell + .5);
    d[i] = 244 - 216 * cov; d[i + 1] = 241 - 213 * cov; d[i + 2] = 234 - 204 * cov;
  }
  g.putImageData(im, 0, 0); __bfHT.set(key, cv); if (__bfHT.size > 8) __bfHT.delete(__bfHT.keys().next().value); return cv;
}
/**
 * The taped footage frame: a cream mat (18 px) with the clip playing inside at clip time t, two tape strips at opposite
 * corners. o.ht 0…1 turns it to a frozen halftone; o.crop trims the source (a broadcaster's mark).
 */
function bfFrame(c, id, t, x, y, w, h, o = {}) {
  const { a = 1, ht = 0, crop = [0, 0, 0, 0], lift = 10, rot = 0 } = o; if (a <= 0) return;
  const m = 18, iw = w - m * 2, ih = h - m * 2;
  sheet(c, x, y, w, h, { lift, rot, a, kx: { col: '#F7F3EA' } }, (g) => {
    g.fillStyle = '#20242C'; g.fillRect(-iw / 2, -ih / 2, iw, ih);
    bfClipFrame(g, id, t, 0, 0, iw, ih, crop);
    if (ht > 0) { const H = bfClipHalftone(id, t, crop, Math.round(iw)); if (H) { g.save(); g.globalAlpha = clamp(ht); g.drawImage(H, -iw / 2, -ih / 2, iw, ih); g.restore(); } }
  });
  const T = pdAbove(c); bfTape(T, x - w / 2 + 26, y - h / 2 + 8, 120, 34, -.62, a); bfTape(T, x + w / 2 - 26, y + h / 2 - 8, 120, 34, -.62, a);
}
/**
 * His words on an aged slip, as he says them. words: [[text, size, key?]…] (key: on the amber swatch); br: a word that
 * starts a new line. n: how many words are out (fractional: the last fades in); sw: the swatch drawn on 0…1.
 */
function bfSlip(c, x, y, w, h, words, n, o = {}) {
  const { a = 1, sw = 0, lift = 9, rot = .012, under = 0, underFrom = -1, pad = 44, lead = 1.18, top = 0 } = o; if (a <= 0) return;
  sheet(c, x, y, w, h, { lift, rot, a, kx: { col: BF.aged } }, (g) => {
    // flow the words into lines
    const lines = []; let line = [], lw = 0; const space = (s) => s * .28;
    words.forEach((wd, i) => { const ww = bfW(g, wd[0], wd[1], 'serif', wd[2] ? 600 : 500); const brk = wd[3] === 'br' || (line.length && lw + space(wd[1]) + ww > w - pad * 2); if (brk) { lines.push(line); line = []; lw = 0; } line.push({ i, t: wd[0], s: wd[1], key: !!wd[2], w: ww, x: lw + (line.length ? space(wd[1]) : 0) }); lw = line.at(-1).x + ww; });
    if (line.length) lines.push(line);
    const hs = lines.map(L => Math.max(...L.map(q => q.s)) * lead), tot = hs.reduce((s, v) => s + v, 0); let yy = -tot / 2 + top;
    lines.forEach((L, li) => {
      const base = yy + hs[li] * .62; yy += hs[li]; const x0 = -w / 2 + pad;
      // the amber swatch behind the key words, swept on left to right
      const keys = L.filter(q => q.key && n - q.i > 0); if (keys.length && sw > 0) {   // (only as far as the words printed)
        const kx0 = x0 + keys[0].x - 10, kx1 = x0 + keys.at(-1).x + keys.at(-1).w + 10, ks = keys[0].s; g.save(); g.globalAlpha = .9; g.fillStyle = BF.amber; const ww = (kx1 - kx0) * clamp(sw); g.beginPath(); g.moveTo(kx0, base - ks * .62); g.lineTo(kx0 + ww, base - ks * .66); g.lineTo(kx0 + ww - 6, base + ks * .2); g.lineTo(kx0 + 4, base + ks * .24); g.closePath(); g.fill(); g.restore(); }
      L.forEach(q => { const k = clamp(n - q.i); if (k <= 0) return; g.save(); g.globalAlpha = k; g.font = BF_SERIF(q.s, q.key ? 600 : 500); g.fillStyle = '#2A2620'; g.textBaseline = 'alphabetic'; g.fillText(q.t, x0 + q.x, base - q.s * .3 * 0 + 0); g.restore(); });
      // a navy stroke under a run of words from word underFrom, drawn on as `under`
      if (under > 0 && underFrom >= 0) { const U = L.filter(q => q.i >= underFrom); if (U.length) { const ux0 = x0 + U[0].x, ux1 = x0 + U.at(-1).x + U.at(-1).w; marker(g, [[ux0, base + 10], [ux0 + (ux1 - ux0) * clamp(under), base + 8]], { col: BF.navy, lw: 5, seed: 4 }); } }
    });
  });
}
/** A gold coin of card lying on the paper (o.ghost: only its pencil outline: money that never was). */
function bfCoin(c, x, y, r, o = {}) {
  const { a = 1, lift = 6, ghost = false, col = BF.gold, ink = BF.chalk } = o; if (a <= 0) return;
  if (ghost) { c.save(); c.globalAlpha *= clamp(a); c.setLineDash([6, 5]); c.strokeStyle = ink; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke(); c.setLineDash([]); c.globalAlpha *= .8; bfT(c, '$', x, y + 1, { size: r * 1.1, col: ink }); c.restore(); return; }
  kxCut(c, x, y, r * 2, r * 2, { lift, a, sk: .6 }, (g) => {
    g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fillStyle = col; g.fill();
    g.beginPath(); g.arc(0, 0, r * .78, 0, Math.PI * 2); g.strokeStyle = BF.goldDeep; g.lineWidth = Math.max(1.5, r * .07); g.stroke();
    g.fillStyle = 'rgba(255,240,200,.35)'; g.beginPath(); g.arc(r * .25, -r * .3, r * .5, 0, Math.PI * 2); g.fill();
    bfT(g, '$', 0, r * .04, { size: r * 1.05, col: BF.goldDeep });
  });
}
/** A pencil mark in navy (lines, arrows, the "?"): hand-drawn, a little uneven. */
function bfPencil(c, pts, o = {}) { marker(c, pts, { col: BF.navy, lw: 5, seed: 2, ...o }); }
/** A rubber stamp in red: an outlined box with caps, grainy, turned. k lands it (from larger, with a thump). */
function bfStamp(c, text, x, y, k = 1, o = {}) {
  const { size = 96, rot = -.13, solid = false } = o; if (k <= 0) return; const u = bfOut(clamp(k * 1.6)), sc = 1 + .35 * (1 - u), a = clamp(k * 3);
  const lines = String(text).split('\n'), n = lines.length, lh = size * 1.02;
  const w = Math.max(...lines.map((t) => bfW(c, t, size, 'caps', 700, 3))) + size * .9, h = size * 1.45 + (n - 1) * lh;
  const ink = solid ? BF.red : null;
  c.save(); c.globalAlpha *= a; c.translate(x, y); c.rotate(rot); c.scale(sc, sc);
  if (solid) { c.save(); c.shadowColor = 'rgba(20,24,32,.35)'; c.shadowBlur = 10; c.shadowOffsetY = 4; c.fillStyle = BF.card; c.fillRect(-w / 2 - size * .1, -h / 2 - size * .1, w + size * .2, h + size * .2); c.restore(); }
  c.strokeStyle = ink || chalkFill(c, BF.red, .95); c.lineWidth = size * .11; c.strokeRect(-w / 2, -h / 2, w, h); c.lineWidth = size * .035; c.strokeRect(-w / 2 + size * .14, -h / 2 + size * .14, w - size * .28, h - size * .28);
  c.font = BF_CAPS(size); c.textAlign = 'center'; c.textBaseline = 'middle'; try { c.letterSpacing = '3px'; } catch (e) {} c.fillStyle = ink || chalkFill(c, BF.red, .95); lines.forEach((t, i) => c.fillText(t, 0, size * .05 + (i - (n - 1) / 2) * lh)); try { c.letterSpacing = '0px'; } catch (e) {}
  c.restore();
}
/** A curl of pencil smoke rising from (x, y), drawn on as k. */
function bfSmoke(c, x, y, k, o = {}) {
  // one puff of smoke: a soft cut-paper cloud born at the lit end (x, y), rising to o.to while it swells to radius o.r,
  // a trail of small wisps left behind it back to the lit end; o.fade 0..1 thins it away. Returns its centre.
  if (k <= 0) return null;
  const { to = [x + 40, y - 170], r = 50, fade = 0 } = o, u = bfOut(k), f = clamp(fade);
  const at = (t) => [x + (to[0] - x) * t + Math.sin(t * Math.PI) * 22, y + (to[1] - y) * t];
  const [px, py] = at(u), rr = r * (.3 + .7 * bfOut(clamp(k * 1.3))) * (1 + .25 * f), a = clamp(k * 4) * (1 - f);
  if (a <= 0) return [px, py];
  c.save();
  for (let i = 1; i <= 3; i++) { const t = u * (1 - i * .24); if (t <= .02) continue; const [wx, wy] = at(t);
    c.globalAlpha = a * (.75 - i * .17); c.fillStyle = '#ADA69A'; c.beginPath(); c.arc(wx, wy, rr * (.34 - i * .07) + 3, 0, Math.PI * 2); c.fill(); }
  c.restore();
  const L = [[-.62, .14, .5], [-.2, -.28, .62], [.32, -.18, .56], [.64, .16, .44], [.04, .22, .6]];
  kxCut(c, px, py, rr * 3, rr * 2.2, { lift: 6 + 10 * (1 - u), a, sk: .5 }, (g) => {
    g.beginPath(); for (const [lx, ly, lr] of L) { g.moveTo(lx * rr + lr * rr, ly * rr); g.arc(lx * rr, ly * rr, lr * rr, 0, Math.PI * 2); }
    g.fillStyle = '#BFB8AC'; g.fill();
    g.save(); g.clip(); g.fillStyle = 'rgba(110,100,88,.28)'; g.fillRect(-rr * 2, rr * .3, rr * 4, rr * 1.2);
    g.fillStyle = 'rgba(255,255,255,.4)'; for (const [lx, ly, lr] of L.slice(0, 3)) { g.beginPath(); g.arc(lx * rr - lr * rr * .2, ly * rr - lr * rr * .3, lr * rr * .5, 0, Math.PI * 2); g.fill(); }
    g.restore();
  });
  return [px, py];
}

// ── the video's recurring things, drawn the same in every scene ──
/** The mill: the halftone cut-out (brick, or grey dots as it dies), w wide, with its torn label (lines shown by labelK, the second by label2). */
function bfMill(c, x, y, w, o = {}) {
  const { grey = 0, labelK = 0, label2 = 0, a = 1, lift = 12 } = o, s = w / 640;
  bfCut(c, 'cut-mill', x, y, w * 1097 / 1412, { grey, greyId: 'cut-mill-grey', lift, a });
  if (labelK > 0 && a > 0) { c.save(); c.translate(x - 330 * s, y - 130 * s); c.scale(s, s); bfLabel(c, ['BERKSHIRE HATHAWAY', 'NEW BEDFORD, MASS.'], 0, 0, labelK * a, { size: 52, k2: label2 }); c.restore(); }
}
/** The navy panel that slides over the whole page (the mill's ground on the sheets): k 0 off to the right … 1 over the page … 2 off to the left. */
function bfNavy(c, k) { if (k <= 0 || k >= 2) return; const x = k <= 1 ? 800 + 1900 * (1 - bfIO(k)) : 800 - 1900 * bfIO(k - 1); bfSheet(c, x, 450, 1800, 1100, BF.navy, { lift: 5 }); }

// ── round 2 (2026-12-04): real pictures as prints and cut pieces, larger on the page (the creator: "higher visual fidelity") ──
/**
 * A real picture as a photographic print: a cream border m wide round the picture (cover-fitted into w × h; o.fy 0…1
 * picks what a taller picture keeps), lying lifted, o.tape tapes two corners. In a rotated or scaled group it follows.
 */
function bfPrint(c, id, x, y, w, h, o = {}) {
  const { a = 1, lift = 10, rot = 0, m = 14, tape = true, fy = .5, fx = .5, tint = 0 } = o; if (a <= 0) return; const it = _asset(id);
  sheet(c, x, y, w, h, { lift, rot, a, kx: { col: '#F7F3EA' } }, (g) => {
    const iw = w - m * 2, ih = h - m * 2; g.fillStyle = '#D8D3C6'; g.fillRect(-iw / 2, -ih / 2, iw, ih);
    if (it && it.img) { const s = Math.max(iw / it.w, ih / it.h), sw = iw / s, sh = ih / s; g.drawImage(it.img, (it.w - sw) * fx, (it.h - sh) * fy, sw, sh, -iw / 2, -ih / 2, iw, ih); }
    if (tint > 0) { g.fillStyle = 'rgba(31,42,60,' + (tint * .5).toFixed(3) + ')'; g.fillRect(-iw / 2, -ih / 2, iw, ih); }
  });
  if (tape) { c.save(); c.translate(x, y); c.rotate(rot); bfTape(c, -w / 2 + 30, -h / 2 + 10, 130, 36, -.6, a); bfTape(c, w / 2 - 30, h / 2 - 10, 130, 36, -.6, a); c.restore(); }
}
/** A picture asset as a cut piece h tall (a generated prop lifted from its ground, or any transparent picture). Returns its width. */
function bfThing(c, id, x, y, h, o = {}) {
  const { a = 1, lift = 9, rot = 0, flip = false } = o; const it = _asset(id); if (a <= 0 || !it || !it.img) return 0; const w = h * it.w / it.h;
  kxCut(c, x, y, w, h, { rot, lift, a, sk: .6 }, (g) => { if (flip) g.scale(-1, 1); g.drawImage(it.img, -w / 2, -h / 2, w, h); });
  return w;
}
/** A real banknote w wide: the 1957 dollar's face, or (o.back) its green back. */
function bfBill(c, x, y, w, o = {}) {
  const { a = 1, lift = 6, rot = 0, back = false } = o; const it = _asset(back ? 'bill-back' : 'bill-front'); if (a <= 0 || !it || !it.img) return;
  const h = w * it.h / it.w; kxCut(c, x, y, w, h, { rot, lift, a, sk: .5 }, (g) => g.drawImage(it.img, -w / 2, -h / 2, w, h));
}
/** The silver quarter, r in radius. o.cut 0…1 saws it down the middle: the halves part, the right one drops and dims (o.keep: only the left half is drawn). */
function bfQuarter(c, x, y, r, o = {}) {
  const { a = 1, lift = 8, cut = 0, keep = false, rot = 0 } = o; const it = _asset('coin-quarter'); if (a <= 0 || !it || !it.img) return;
  const u = bfOut(cut), half = (side, dx, dy, al, turn) => kxCut(c, x + dx, y + dy, r * 2, r * 2, { rot: rot + turn, lift: lift + (side > 0 ? 10 * u * (1 - u) : 0), a: a * al, sk: .6 }, (g) => { g.save(); g.beginPath(); g.rect(side < 0 ? -r : 0, -r, r, r * 2); g.clip(); g.drawImage(it.img, -r, -r, r * 2, r * 2); g.restore(); });
  if (cut <= 0 && !keep) { kxCut(c, x, y, r * 2, r * 2, { rot, lift, a, sk: .6 }, (g) => g.drawImage(it.img, -r, -r, r * 2, r * 2)); return; }
  half(-1, -r * .07 * u, 0, 1, 0); if (!keep) half(1, r * .5 * u, r * .34 * u, 1 - .55 * u, .16 * u);
}
/** A marker swash behind big type: a thick amber stroke w wide drawn on left to right as k (the sheets' date). */
function bfSwash(c, x, y, w, h, k = 1, o = {}) {
  const { col = BF.amber, seed = 3 } = o; if (k <= 0) return;
  for (let i = 0; i < 3; i++) { const yy = y - h * .3 + h * .3 * i, kk = clamp(k * 1.25 - i * .12); if (kk > 0) marker(c, [[x - w / 2 + hash(i, seed) * 14, yy + (hash(i, seed + 1) - .5) * 6], [x + w / 2 - hash(i, seed + 2) * 18, yy + (hash(i, seed + 3) - .5) * 8]], { col, lw: h * .46, k: kk, seed: seed + i }); }
}

// ── round 3 (2026-12-03): told the Vox way (docs/buffett/plan.md, "Told the Vox way"): companies as logo cards, the
// evidence as a printed page with a highlighter on the words read, and the numbered ways a dollar can go ──
/** A company as a white card with its real logo fitted inside (the teaser of the machine's parts; wherever a company is named). */
function bfLogo(c, id, x, y, w, h, k, o = {}) {
  const { rot = 0, pad = .15 } = o; if (k <= 0) return; const L = bfLand(k), it = _asset(id);
  c.save(); c.translate(x, y); c.scale(L.sc, L.sc);
  e2Paper(c, 0, 0, w, h, { col: BF.card, lift: L.lift + 3, a: L.a, rot, fibre: .5 }, (g) => {
    if (!it || !it.img) return; const s = Math.min(w * (1 - pad * 2) / it.w, h * (1 - pad * 2.3) / it.h); g.drawImage(it.img, -it.w * s / 2, -it.h * s / 2, it.w * s, it.h * s);
  });
  c.restore();
}
/** One of the ways a dollar can go: its number in an amber disc, its name in caps beside it (o.side 'r' right, 'l' left,
 *  'b' below; o.col the ink of the name). Drawn as ink: call it after the sheets around it. */
function bfChoice(c, n, label, x, y, k, o = {}) {
  const { size = 34, col = BF.chalk, r = 31, side = 'r' } = o; if (k <= 0) return; const L = bfLand(k);
  c.save(); c.translate(x, y); c.scale(L.sc, L.sc);
  e2Paper(c, 0, 0, r * 2, r * 2, { col: BF.amber, lift: L.lift, a: L.a, fibre: .5, path: (g, w, h) => g.arc(0, 0, w / 2, 0, Math.PI * 2) }, (g) => bfT(g, String(n), 0, 2, { size: r * 1.3 }));
  c.restore();
  const lines = String(label).split('\n'), a = clamp(k * 2.5 - 1), lh = size * 1.14;
  lines.forEach((t, i) => { const yy = (i - (lines.length - 1) / 2) * lh + 1;
    if (side === 'b') bfT(c, t, x, y + r + 12 + size * .5 + i * lh, { size, col, a, track: 1.5 });
    else bfT(c, t, x + (side === 'r' ? r + 18 : -r - 18), y + yy, { size, col, a, align: side === 'r' ? 'left' : 'right', track: 1.5 }); });
}
/** A printed page shown as evidence: a small head (o.head, and o.sub at the right), greeked lines (o.top above,
 *  o.bottom below), and between them the real lines, set in serif: o.lines = [{ t, size, w, hi: [from, to] }], where hi is
 *  the part of the line (0..1 of its width) the highlighter runs over as o.hi goes 0 → 1. */
function bfDoc(c, x, y, w, h, k, o = {}) {
  const { head = '', sub = '', lines = [], top = 2, bottom = 2, hi = 0, rot = -.012, size = 40 } = o; if (k <= 0) return; const L = bfLand(k);
  c.save(); c.translate(x, y); c.scale(L.sc, L.sc);
  sheet(c, 0, 0, w, h, { lift: L.lift + 4, rot, a: L.a, kx: { col: '#FBFAF6' } }, (g) => {
    const x0 = -w / 2 + 46, tw = w - 92; let yy = -h / 2 + 48;
    bfT(g, head, x0, yy, { size: 24, align: 'left', track: 2.5 }); if (sub) bfT(g, sub, w / 2 - 46, yy, { size: 24, align: 'right', track: 2.5, col: '#5C6474' });
    yy += 22; g.fillStyle = BF.navy; g.fillRect(x0, yy, tw, 2.5); yy += 32;
    const bars = (n, seed) => { g.fillStyle = 'rgba(31,42,60,.16)'; for (let i = 0; i < n; i++) { g.fillRect(x0, yy - 6, tw * (i === n - 1 ? .58 + .2 * hash(i, seed) : 1 - .05 * hash(i, seed)), 12); yy += 29; } };
    bars(top, 3); yy += size * .42;
    for (const ln of lines) {
      const s = ln.size || size, wt = ln.w || 500;
      if (ln.hi && hi > 0) { const lw = bfW(g, ln.t, s, 'serif', wt), a0 = ln.hi[0] * lw, a1 = ln.hi[1] * lw; g.save(); g.globalAlpha = .78; g.fillStyle = BF.amber; g.fillRect(x0 + a0 - 8, yy - s * .6, (a1 - a0 + 16) * clamp(hi), s * 1.18); g.restore(); }
      bfT(g, ln.t, x0, yy, { size: s, font: 'serif', w: wt, align: 'left', col: '#1B1A17' }); yy += s * 1.34;
    }
    yy += 2; bars(bottom, 8);
  });
  c.restore();
}

// ── round 4 (2026-12-04): real footage full screen, the Vox way (the creator: "place real footage not embedded but full
// screen like in vox videos"). A shot is paged clip assets <shot>-p<n> cut by scripts/buffett/footage.py: 960 × 540
// frames, 24 a second, 120 to a sheet. While a shot fills the screen the camera sits at [800, 450, 1] (or pushes in). ──
/** The frame of a shot at t seconds (its first before 0, its last past the end), cover-fitted into w × h at x, y (a
 *  still photograph's id works too: the picture itself, for a place with no footage). z > 1
 *  pushes in around fx, fy (0…1 of the picture). Returns false while the shot has not loaded. */
function bfShotFrame(g, shot, t, x, y, w, h, o = {}) {
  const { z = 1, fx = .5, fy = .5 } = o, st = _asset(shot), p0 = _asset(shot + '-p0');
  if (st && st.img && !st.clip) { const s = Math.max(w / st.w, h / st.h) * Math.max(1, z), sw = w / s, sh = h / s; g.drawImage(st.img, (st.w - sw) * fx, (st.h - sh) * fy, sw, sh, x - w / 2, y - h / 2, w, h); return true; }
  if (!p0 || !p0.img || !p0.clip) { g.fillStyle = '#16181D'; g.fillRect(x - w / 2, y - h / 2, w, h); return false; }
  const per = p0.clip.frames; let f = Math.max(0, Math.floor(t * p0.clip.fps + 1e-6)), pg = Math.floor(f / per), it = _asset(shot + '-p' + pg);
  while (pg > 0 && (!it || !it.img || !it.clip)) { pg--; it = _asset(shot + '-p' + pg); f = pg * per + 1e6; }
  const i = Math.min(it.clip.frames - 1, f - pg * per), s = Math.max(w / it.w, h / it.h) * Math.max(1, z), sw = w / s, sh = h / s;
  g.drawImage(it.img, (i % it.clip.cols) * it.w + (it.w - sw) * fx, Math.floor(i / it.clip.cols) * it.h + (it.h - sh) * fy, sw, sh, x - w / 2, y - h / 2, w, h);
  return true;
}
const __bfSHT = new Map();
/** The same frame frozen into a black-and-white halftone print, W × H (cached): dots on a 45° screen, cell px apart. */
function bfShotHalftone(shot, t, W, H, o = {}) {
  const { cell = 7, z = 1, fx = .5, fy = .5 } = o, key = [shot, t.toFixed(2), W, H, cell, z.toFixed(3), fx, fy].join('|');
  if (__bfSHT.has(key)) return __bfSHT.get(key);
  const cv = _cv(W, H), g = cv.getContext('2d'); if (!bfShotFrame(g, shot, t, W / 2, H / 2, W, H, { z, fx, fy })) return null;
  const im = g.getImageData(0, 0, W, H), d = im.data, ca = Math.SQRT1_2, sa = Math.SQRT1_2;
  for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < W; xx++) {
    const i = (yy * W + xx) * 4, lum = Math.pow((d[i] * .299 + d[i + 1] * .587 + d[i + 2] * .114) / 255, .62), dark = clamp((1 - lum - .04) * 1.2);   // (midtones lifted: a dark curtain prints grey, not black)
    const u = (xx * ca + yy * sa) / cell, v = (-xx * sa + yy * ca) / cell, dist = Math.hypot(u - Math.floor(u) - .5, v - Math.floor(v) - .5), cov = clamp((Math.sqrt(dark / Math.PI) - dist) * cell + .5);
    d[i] = 244 - 218 * cov; d[i + 1] = 241 - 215 * cov; d[i + 2] = 234 - 206 * cov;
  }
  g.putImageData(im, 0, 0); __bfSHT.set(key, cv); if (__bfSHT.size > 6) __bfSHT.delete(__bfSHT.keys().next().value); return cv;
}
/**
 * A shot full screen: the picture fills the frame edge to edge (a sheet a little larger than the page, lifted over it).
 *   o.k 0…1     it comes in: fades up while it settles from a touch larger (a dissolve, never a cut)
 *   o.go 0…1    it shrinks to a print on the desk, o.to = [x, y, w, rot] (the picture w wide; a cream border grows round it,
 *               two tapes land): the footage becomes a photograph in the paper world
 *   o.ht 0…1    it freezes into a halftone print (o.htAt: the shot second it freezes on; default t)
 *   o.dx        slides it sideways (out of the frame at ±1800)
 *   o.dim 0…1   darkens it (words over it); o.low 0…1 darkens only the bottom third (a slip of words on it)
 *   o.z, o.fx, o.fy   a slow push inside the picture (1 … 1.08), around where
 *   o.tape      false: no tapes on the print (a die-cut sticker print)
 *   o.src       the source line, small, bottom left ("CNBC · 18 OCTOBER 2010"), while it fills the frame
 */
function bfFootage(c, shot, t, o = {}) {
  const { k = 1, go = 0, to = [480, 380, 790, 0], ht = 0, htAt = null, dx = 0, dim = 0, low = 0, z = 1, fx = .5, fy = .5, src = '', tape = true } = o; if (k <= 0) return;
  const u = bfIO(go), FW = 1720, pw = FW + (to[2] - FW) * u, ph = pw * 9 / 16, m = 16 * u, sc = 1 + .05 * (1 - bfOut(k));
  const x = 800 + (to[0] - 800) * u + dx, y = 450 + (to[1] - 450) * u, rot = (to[3] || 0) * u, W = (pw + m * 2) * sc, H = (ph + m * 2) * sc;
  sheet(c, x, y, W, H, { lift: 30 - 20 * u, rot, a: clamp(k * 1.25), kx: { col: '#F7F3EA', bend: 0 } }, (g) => {
    const iw = pw * sc, ih = ph * sc; g.fillStyle = '#16181D'; g.fillRect(-iw / 2, -ih / 2, iw, ih);
    bfShotFrame(g, shot, t, 0, 0, iw, ih, { z, fx, fy });
    if (ht > 0) { const tt = htAt === null ? t : htAt, Hc = bfShotHalftone(shot, tt, 1600, 900, { z, fx, fy, cell: 7 }); if (Hc) { g.save(); g.globalAlpha = clamp(ht); g.drawImage(Hc, -iw / 2, -ih / 2, iw, ih); g.restore(); } }
    if (dim > 0) { g.fillStyle = 'rgba(12,14,20,' + (dim * .55).toFixed(3) + ')'; g.fillRect(-iw / 2, -ih / 2, iw, ih); }
    if (low > 0) { const gr = g.createLinearGradient(0, ih * .05, 0, ih / 2); gr.addColorStop(0, 'rgba(12,14,20,0)'); gr.addColorStop(1, 'rgba(12,14,20,' + (low * .6).toFixed(3) + ')'); g.fillStyle = gr; g.fillRect(-iw / 2, 0, iw, ih / 2); }
  });
  if (m > 2 && tape) { const T = pdAbove(c), al = clamp(go * 3 - 1.6); T.save(); T.translate(x, y); T.rotate(rot); bfTape(T, -W / 2 + 28, -H / 2 + 9, 120, 34, -.62, al); bfTape(T, W / 2 - 28, H / 2 - 9, 120, 34, -.62, al); T.restore(); }
  if (src && u < .5) { const T = pdAbove(c), al = clamp(k * 2) * (1 - u * 2), sw = bfW(T, src, 22, 'caps', 700, 2); T.save(); T.globalAlpha *= al * .62; T.fillStyle = '#0E1016'; T.fillRect(48 + dx, 834, sw + 32, 38); T.restore(); bfT(T, src, 64 + dx, 853, { size: 22, col: '#F3F0E7', align: 'left', track: 2, a: al }); }   // (on a dark strip: readable on any picture)
}

// ── the video's returning machine parts (round 4): the two ways a dollar can go, the float tank, the snowball ──
/** The frame the video comes back to, laid out as scene 4 has it: the business (a print, at BF_WAYS.biz) over a chute
 *  marked EARNINGS; way 1, a chalk track up into the business; way 2, a dashed branch to the owner's tray. */
const BF_WAYS = { chute: [768, 640], fork: [1010, 640], top: [1010, 236], end1: [945, 236], biz: { x: 720, y: 236, w: 450, h: 300 }, tray: { x: 1382, y: 640, w: 356, h: 176 } };
const __bfWayLen = (pts) => pts.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]), 0);
/** Where a bill is d px along way 1 or way 2: [x, y, turn, scale] (null before the chute or once it is in). */
function bfWayAt(way, d) {
  const W = BF_WAYS, pts = way === 1 ? [W.chute, W.fork, W.top, W.end1] : [W.chute, W.fork, [W.tray.x - 40, W.fork[1]]], len = __bfWayLen(pts);
  if (d < 0 || d > len) return null; let s = d;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], l = Math.hypot(x1 - x0, y1 - y0);
    if (s <= l) { const u = s / l; return [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, way === 1 && i === 1 ? -Math.PI / 2 * clamp(Math.min(s, l - s) / 46) : 0, clamp(d / 60) * clamp((len - d) / 150)]; }
    s -= l;
  }
  return null;
}
/**
 * bfWays(c, o): the two ways, on whatever panel is under it (navy: chalk ink). o.biz(c, x, y, w, h) draws the business
 * at BF_WAYS.biz (o.bizK lands it, o.bizDx slides it); o.track, o.dash draw the ways on; o.one, o.two land their numbered
 * discs; o.tray lands the tray (o.owner its caps), o.fill 0…1 stacks bills in it; o.flow1 / o.flow2: how far the first
 * bill of each stream has run (page px; bills o.gap apart, o.n of them); o.earnings lands the chute's tag.
 */
function bfWays(c, o = {}) {
  const { biz = null, bizK = 1, bizDx = 0, track = 1, dash = 1, one = 1, two = 1, tray = 1, owner = 'OWNER · BERKSHIRE', fill = 0, flow1 = 0, flow2 = 0, stop1 = 1e9, stop2 = 1e9, n = 18, gap = 250, bill = 150, earnings = 1, ink = BF.chalk } = o;
  const W = BF_WAYS, T = W.tray;
  if (track > 0) marker(c, [W.chute, W.fork, W.top, W.end1], { col: ink, lw: 6, k: track, seed: 7 });
  if (dash > 0) { c.save(); c.strokeStyle = ink; c.globalAlpha *= .8; c.lineWidth = 5; c.lineCap = 'round'; c.setLineDash([14, 13]); c.beginPath(); c.moveTo(W.fork[0], W.fork[1]); c.lineTo(W.fork[0] + (T.x - T.w / 2 - 14 - W.fork[0]) * bfOut(dash), W.fork[1]); c.stroke(); c.restore(); }
  if (biz && bizK > 0) { const L = bfLand(bizK); c.save(); c.translate(W.biz.x + bizDx, W.biz.y); c.scale(L.sc, L.sc); biz(c, 0, 0, W.biz.w, W.biz.h, L); c.restore(); }
  e2Paper(c, W.chute[0] - 20, W.chute[1], 70, 66, { col: '#C9B48F', lift: 9, a: clamp(earnings * 3), fibre: .7 });
  for (let i = 0; i < n; i++) { if (i * gap > stop1) break; const q = bfWayAt(1, flow1 - i * gap); if (q && q[3] > .03) bfBill(c, q[0], q[1], bill * q[3], { rot: q[2], back: i % 2 === 0, lift: 7 }); }
  for (let i = 0; i < n; i++) { if (i * gap > stop2) break; const q = bfWayAt(2, flow2 - i * gap); if (q && q[3] > .03) bfBill(c, q[0], q[1], bill * q[3], { rot: q[2], back: i % 2 === 1, lift: 7 }); }
  bfTag(c, 'EARNINGS', W.chute[0] + 32, W.chute[1] + 76, earnings, { size: 36, col: BF.card });
  if (tray > 0) {
    const L = bfLand(tray);
    sheet(c, T.x, T.y, T.w, T.h, { lift: L.lift, a: L.a, rot: -.008, kx: { col: BF.card } }, (g) => {
      bfT(g, owner, -T.w / 2 + 24, -T.h / 2 + 34, { size: 34, align: 'left', track: 1.5 });
      g.fillStyle = '#E4DDCC'; g.fillRect(-T.w / 2 + 22, -T.h / 2 + 64, T.w - 44, T.h - 84);
      g.fillStyle = 'rgba(31,42,60,.16)'; g.fillRect(-T.w / 2 + 22, -T.h / 2 + 64, T.w - 44, 7); g.fillRect(-T.w / 2 + 22, -T.h / 2 + 64, 6, T.h - 84);
    });
    const nb = Math.round(14 * clamp(fill)); for (let i = 0; i < nb; i++) bfBill(c, T.x - 4 + (hash(i, 41) - .5) * 34, T.y + 40 - i * 1.6 + (hash(i, 43) - .5) * 6, 214, { rot: (hash(i, 47) - .5) * .16, back: i % 3 === 0, lift: 4 + i * .6 });
  }
  bfChoice(c, 1, 'BACK INTO\nTHE BUSINESS', W.top[0], W.top[1], one, { size: 42, r: 34, col: ink });
  bfChoice(c, 2, 'TO THE\nOWNER', W.fork[0] + 108, W.fork[1], two, { size: 36, r: 34, side: 'b', col: ink });
}
/**
 * The float tank: a glass tank of green water w × h at x, y, standing on the paper. o.level 0…1 the water; o.tap 0…1 the
 * pipe above (premiums in), o.drain 0…1 the pipe out low on the right (claims out); o.inF / o.outF how far the streams of
 * bills have run (seconds × speed: they loop); o.plate the name on the glass (o.plateK lands it, o.plate2 + o.turn 0…1
 * turns it over to a second name); o.logo a logo asset on a card at the top left (o.logoK).
 */
function bfTank(c, x, y, w, h, o = {}) {
  const { a = 1, level = .6, tap = 0, drain = 0, inF = 0, outF = 0, plate = '', plate2 = '', plateK = 0, turn = 0, logo = null, logoK = 0, lift = 12, wave = 0, plus = 0 } = o; if (a <= 0) return;
  const lv = clamp(level), wy = y + h / 2 - 22 - (h - 44) * lv;
  if (tap > 0) { const L = bfOut(tap); bfSheet(c, x - w * .18, y - h / 2 - 70 * L, 42, 150 * L, BF.navy, { lift: lift + 2, a, kx: { col: BF.navy } }); bfSheet(c, x - w * .18 - 60, y - h / 2 - 130 * L, 160, 40, BF.navy, { lift: lift + 3, a: a * L }); }
  if (drain > 0) { const L = bfOut(drain); bfSheet(c, x + w / 2 + 64 * L, y + h / 2 - 50, 150 * L, 38, BF.navy, { lift: lift + 2, a }); }
  sheet(c, x, y, w, h, { lift, a, r: 10, kx: { col: '#EEF2EF', bend: 0 } }, (g) => {
    g.save(); g.beginPath(); g.rect(-w / 2 + 14, -h / 2 + 14, w - 28, h - 28); g.clip();
    g.fillStyle = '#DCE6E1'; g.fillRect(-w / 2, -h / 2, w, h);
    const ty = wy - y; g.beginPath(); g.moveTo(-w / 2, h / 2); g.lineTo(-w / 2, ty);
    for (let i = 0; i <= 24; i++) { const xx = -w / 2 + w * i / 24; g.lineTo(xx, ty + Math.sin(i * .9 + wave * 6) * 4); }
    g.lineTo(w / 2, h / 2); g.closePath(); const gr = g.createLinearGradient(0, ty, 0, h / 2); gr.addColorStop(0, '#2E9A68'); gr.addColorStop(1, '#1B7049'); g.fillStyle = gr; g.fill();
    g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(-w / 2 + 30, -h / 2 + 24, 18, h - 60); g.fillRect(-w / 2 + 58, -h / 2 + 24, 6, h - 60);
    g.restore();
    g.strokeStyle = BF.navy; g.lineWidth = 9; g.strokeRect(-w / 2 + 10, -h / 2 + 10, w - 20, h - 20);
  });
  if (plus > 0) bfT(c, '+', x + w * .3, wy - 40, { size: 90, col: BF.green, a: clamp(plus * 2) });
  const sp = 300, lenIn = 170, lenOut = 220;
  if (tap > .9) for (let i = 0; i < 6; i++) { const d = ((inF * sp - i * 95) % (lenIn + 95) + lenIn + 95) % (lenIn + 95); if (inF * sp - i * 95 < 0 || d > lenIn) continue; const u = d / lenIn; bfBill(c, x - w * .18, y - h / 2 - 40 + (wy - (y - h / 2) + 20) * u, 92, { rot: .3 + u * .8, back: i % 2 === 0, lift: lift + 4, a: clamp((1 - u) * 5) }); }
  if (drain > .9) for (let i = 0; i < 6; i++) { const d = ((outF * sp - i * 110) % (lenOut + 110) + lenOut + 110) % (lenOut + 110); if (outF * sp - i * 110 < 0 || d > lenOut) continue; const u = d / lenOut; bfBill(c, x + w / 2 + 10 + lenOut * u, y + h / 2 - 50, 92, { rot: 0, back: i % 2 === 1, lift: lift + 4, a: clamp(u * 6) * clamp((1 - u) * 6) }); }
  if (logo && logoK > 0) bfLogo(c, logo, x - w / 2 + 92, y - h / 2 + 50, 200, 96, logoK, { rot: -.03 });
  if (plate && plateK > 0) { const tu = clamp(turn), sy = Math.abs(Math.cos(tu * Math.PI)), txt = tu < .5 ? plate : plate2; c.save(); c.translate(x, y + h * .12); c.scale(1, Math.max(.04, sy)); bfPlate(c, txt, 0, 0, plateK, { size: tu < .5 ? 40 : 64 }); c.restore(); }
}
/** A paper snowball, radius r, turned by spin (radians): white card, a shaded underside, a few grains; o.stuck: logo ids that ride on it. */
function bfSnowball(c, x, y, r, o = {}) {
  const { a = 1, spin = 0, lift = 10, stuck = [], stuckK = 1 } = o; if (a <= 0 || r < 2) return;
  kxCut(c, x, y, r * 2, r * 2, { lift, a, sk: .5 }, (g) => {
    g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fillStyle = '#FBFAF6'; g.fill();
    g.save(); g.clip(); const gr = g.createRadialGradient(-r * .35, -r * .4, r * .1, 0, 0, r * 1.05); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(120,130,150,.42)'); g.fillStyle = gr; g.fillRect(-r, -r, r * 2, r * 2);
    g.rotate(spin); g.fillStyle = 'rgba(150,160,175,.45)'; for (let i = 0; i < 26; i++) { const an = hash(i, 61) * Math.PI * 2, rr = r * Math.sqrt(hash(i, 62)) * .92; g.beginPath(); g.arc(Math.cos(an) * rr, Math.sin(an) * rr, Math.max(1.2, r * .03), 0, Math.PI * 2); g.fill(); }
    g.restore();
  });
  stuck.forEach((id, i) => { const an = spin + i * 2.1 - .8, k = clamp(stuckK * stuck.length - i); if (k > 0) bfLogo(c, id, x + Math.cos(an) * r * .48, y + Math.sin(an) * r * .48, r * .62, r * .34, k, { rot: an * .2 }); });
}
/** A small flat icon cut from navy paper: a car (o.kind 'car'), a person ('person'), a family ('family') or a house ('house'), s tall. */
function bfIcon(c, kind, x, y, s, o = {}) {
  const { a = 1, col = BF.navy, lift = 5 } = o; if (a <= 0) return; const w = kind === 'car' ? s * 2 : kind === 'family' ? s * 1.3 : kind === 'house' ? s * 1.1 : s * .5;
  kxCut(c, x, y, w, s, { lift, a, sk: .5 }, (g) => {
    g.fillStyle = col; g.beginPath();
    if (kind === 'car') { g.roundRect(-s, -s * .05, s * 2, s * .42, s * .12); g.moveTo(-s * .55, -s * .05); g.lineTo(-s * .3, -s * .42); g.lineTo(s * .38, -s * .42); g.lineTo(s * .66, -s * .05); g.closePath(); g.fill();
      g.fillStyle = '#F3F0E7'; g.beginPath(); g.moveTo(-s * .38, -s * .08); g.lineTo(-s * .22, -s * .33); g.lineTo(s * .02, -s * .33); g.lineTo(s * .02, -s * .08); g.closePath(); g.moveTo(s * .1, -s * .08); g.lineTo(s * .1, -s * .33); g.lineTo(s * .33, -s * .33); g.lineTo(s * .5, -s * .08); g.closePath(); g.fill();
      g.fillStyle = col; for (const wx of [-.56, .56]) { g.beginPath(); g.arc(wx * s, s * .38, s * .2, 0, Math.PI * 2); g.fill(); } g.fillStyle = '#8F8C86'; for (const wx of [-.56, .56]) { g.beginPath(); g.arc(wx * s, s * .38, s * .08, 0, Math.PI * 2); g.fill(); } return; }
    const person = (px, sc) => { g.beginPath(); g.arc(px, -s * .36 * sc - s * .14 + s * (1 - sc) * .5, s * .13 * sc, 0, Math.PI * 2); g.fill(); g.beginPath(); g.roundRect(px - s * .16 * sc, -s * .2 * sc + s * (1 - sc) * .5, s * .32 * sc, s * .7 * sc, s * .1 * sc); g.fill(); };
    if (kind === 'person') { person(0, 1); return; }
    if (kind === 'family') { person(-s * .42, 1); person(0, .72); person(s * .38, .9); return; }
    g.moveTo(-s * .55, -s * .02); g.lineTo(0, -s * .5); g.lineTo(s * .55, -s * .02); g.closePath(); g.fill(); g.fillRect(-s * .42, -s * .04, s * .84, s * .54); g.fillStyle = '#F3F0E7'; g.fillRect(-s * .1, s * .16, s * .2, s * .34);
  });
}
/** A navy safe w wide: a door with a dial and a handle, a name under it (PREMIUMS). */
function bfSafe(c, x, y, w, k = 1, o = {}) {
  const { name = 'PREMIUMS', open = 0 } = o; if (k <= 0) return; const L = bfLand(k), h = w * .9;
  c.save(); c.translate(x, y); c.scale(L.sc, L.sc);
  sheet(c, 0, 0, w, h, { lift: L.lift + 4, a: L.a, r: 12, kx: { col: BF.navy } }, (g) => {
    g.strokeStyle = '#F3F0E7'; g.lineWidth = 7; g.strokeRect(-w / 2 + 26, -h / 2 + 26, w - 52, h - 52);
    g.beginPath(); g.arc(-w * .06, 0, w * .16, 0, Math.PI * 2); g.stroke(); g.lineWidth = 5;
    for (let i = 0; i < 6; i++) { const an = i * Math.PI / 3 + open * 2; g.beginPath(); g.moveTo(-w * .06 + Math.cos(an) * w * .05, Math.sin(an) * w * .05); g.lineTo(-w * .06 + Math.cos(an) * w * .15, Math.sin(an) * w * .15); g.stroke(); }
    g.lineWidth = 8; g.beginPath(); g.moveTo(w * .26, -h * .16); g.lineTo(w * .26, h * .16); g.stroke();
  });
  c.restore();
  bfT(c, name, x, y + h / 2 + 52, { size: 64, a: L.a, track: 1.5 });
}
/** A figure on an amber tag: the figure large, a line of caps under it (scene 4's, for every scene). */
function bfFigure(c, x, y, k, top, sub, o = {}) {
  const { w = 320, h = 230, size = 124, subSize = 36, rot = -.03, col = BF.amber } = o; if (k <= 0) return; const L = bfLand(k);
  c.save(); c.translate(x, y); c.scale(L.sc, L.sc);
  e2Paper(c, 0, 0, w, h, { col, rot, lift: L.lift, a: L.a, fibre: .55, sk: .5 }, (g) => { bfT(g, top, 0, sub ? -h * .12 : h * .02, { size, track: 1 }); if (sub) bfT(g, sub, 0, h * .29, { size: subSize, track: 2 }); });
  c.restore();
}
/** The brass balance (scene 2's photograph in parts) at pivot x, y, scale s, the beam tilted by th (>0: right pan down).
 *  Returns the two hooks' places in the balance's own pixels, for what lies in the pans (draw in c.translate(x, y), c.scale(s)). */
function bfBalance(c, x, y, s, th, o = {}) {
  const { a = 1, lift = 8 } = o, hook = (sd) => [sd * 330 * Math.cos(th) - 16 * Math.sin(th), sd * 330 * Math.sin(th) + 16 * Math.cos(th)], hl = hook(-1), hr = hook(1);
  if (a > 0) { c.save(); c.translate(x, y); c.scale(s, s);
    bfThing(c, 'bal-stand', 5, 279.5, 883, { lift, a }); bfThing(c, 'bal-pan-l', hl[0] + 10, hl[1] + 270, 540, { lift: lift - 1, a }); bfThing(c, 'bal-pan-r', hr[0] + .5, hr[1] + 270, 540, { lift: lift - 1, a });
    c.save(); c.rotate(th); bfThing(c, 'bal-beam', -2, -4, 44, { lift: lift + 1, a }); c.restore(); c.restore(); }
  return { hl, hr };
}
/** The machine's parts, counted: an amber disc with its number, a white round card beside it holding the part (draw(c, r)). */
function bfPart(c, n, x, y, k, draw, o = {}) {
  const { r = 74 } = o; if (k <= 0) return; const L = bfLand(k);
  c.save(); c.translate(x, y); c.scale(L.sc, L.sc);
  e2Paper(c, 0, 0, r * 2, r * 2, { col: BF.card, lift: L.lift + 2, a: L.a, fibre: .5, path: (g, w) => g.arc(0, 0, w / 2, 0, Math.PI * 2) }, (g) => { if (draw) draw(g, r); });
  e2Paper(c, -r * .78, -r * .7, 62, 62, { col: BF.amber, lift: L.lift + 4, a: L.a, fibre: .5, path: (g, w) => g.arc(0, 0, w / 2, 0, Math.PI * 2) }, (g) => bfT(g, String(n), 0, 2, { size: 42 }));
  c.restore();
}
