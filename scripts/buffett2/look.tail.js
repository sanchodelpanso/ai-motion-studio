// What the 5-minute recut adds to the Buffett look (scripts/buffett/look.tail.js): full-screen B-roll, cuts and flashes.

// ── the collage look (2026-12-04) ──
// The creator's reference sheets (docs/buffett2/refs/style-1…4), after "infographics style is extremely poor, like it's
// made in PowerPoint in 5 minutes". Sampled from them: cream paper #ECE6D4 with a dot grid, grain and specks; warm black
// #24221E for ink, tape and dark grounds; deep green #305F42 for money; acid yellow #F2EF19 for the marker, highlighter
// blocks and coins (strong colour on 2–8% of a frame). Things are halftone photo stickers with a white die-cut edge
// (scripts/buffett2/halftone.py, assets cg-*); words are heavy condensed caps, cream on a strip of black tape or black on
// a yellow brush block. The palette and the bf* helpers redefined here carry it into every scene.
Object.assign(BF, {
  cream: '#ECE6D4', navy: '#24221E', navySoft: '#3A362E', amber: '#F2EF19', green: '#305F42', ink: '#24221E',
  card: '#F6F2E8', label: '#F6F2E8', chalk: '#ECE6D4', aged: '#EBE2CB', tape: '#D8CDB2', gold: '#F2EF19', goldDeep: '#7A7016',
});
const CG = { paper: '#ECE6D4', ink: '#24221E', tapeInk: '#F3EFE3', yellow: '#F2EF19', olive: '#8C861A', green: '#305F42', greenDeep: '#22442F', greenPale: '#E4E6D2', sticker: '#F7F4EC', grey: '#6E6A60' };
const CG_CAPS = (size, w = 800) => w + ' ' + size.toFixed(1) + 'px "Archivo Variable", "Roboto Condensed", sans-serif';
/** The heavy condensed caps (Archivo at its narrowest width): set the stretch after the font, which resets it. */
function cgFont(c, size, w = 800) { c.font = CG_CAPS(size, w); try { c.fontStretch = 'extra-condensed'; } catch (e) {} }
function cgW(c, text, size, track = 0) { c.save(); cgFont(c, size); try { c.letterSpacing = track + 'px'; } catch (e) {} const r = c.measureText(String(text)).width; try { c.letterSpacing = '0px'; } catch (e) {} c.restore(); return r; }
/** Caps centred on the caps' own middle at x, y. */
function cgCaps(c, text, x, y, o = {}) {
  const { size = 48, col = CG.ink, align = 'center', a = 1, track = 0, rot = 0 } = o; if (a <= 0) return;
  c.save(); c.globalAlpha *= clamp(a); c.translate(x, y); if (rot) c.rotate(rot); cgFont(c, size); c.fillStyle = col; c.textAlign = align; c.textBaseline = 'alphabetic';
  try { c.letterSpacing = track + 'px'; } catch (e) {} c.fillText(String(text), 0, size * .355); try { c.letterSpacing = '0px'; } catch (e) {} c.restore();
}
// every caps word in the video in the heavy condensed face
function bfT(c, text, x, y, o = {}) {
  const { size = 40, col = BF.navy, align = 'center', a = 1, font = 'caps', w = 500, it = false, track = 0, rot = 0 } = o; if (a <= 0) return;
  c.save(); c.globalAlpha *= clamp(a); c.translate(x, y); if (rot) c.rotate(rot);
  if (font === 'caps') cgFont(c, size * 1.08); else c.font = font === 'serif' ? BF_SERIF(size, w, it) : font === 'mono' ? BF_MONO(size, w) : SANS(size, w);
  c.fillStyle = col; c.textAlign = align; c.textBaseline = 'middle'; try { c.letterSpacing = (font === 'caps' ? track * .5 : track) + 'px'; } catch (e) {}
  c.fillText(String(text), 0, 0); try { c.letterSpacing = '0px'; } catch (e) {} c.restore();
}
function bfW(c, text, size, font = 'caps', w = 500, track = 0) {
  c.save(); if (font === 'caps') cgFont(c, size * 1.08); else c.font = font === 'serif' ? BF_SERIF(size, w) : font === 'mono' ? BF_MONO(size, w) : SANS(size, w);
  try { c.letterSpacing = (font === 'caps' ? track * .5 : track) + 'px'; } catch (e) {} const r = c.measureText(String(text)).width; try { c.letterSpacing = '0px'; } catch (e) {} c.restore(); return r;
}

// ── the ground: cream paper (the generated sheet's folds and fibre, grain, specks toward the edges, the dot grid) ──
let __cgPaper = null, __cgPaperReady = null, __cgDark = null;
/** A grain of ±amp levels over a canvas (a fixed sequence, the same every frame). */
function cgGrain(g, W, H, amp, seed = 1234567) {
  const id = g.getImageData(0, 0, W, H), d = id.data; let s = seed;
  for (let i = 0; i < d.length; i += 4) { s = (s * 1103515245 + 12345) & 0x7fffffff; const n = (((s >> 8) & 255) / 255 - .5) * amp; d[i] += n; d[i + 1] += n; d[i + 2] += n * .9; }
  g.putImageData(id, 0, 0);
}
/** Specks of ink, thick toward the edges and corners (the references' spray), at scale q. */
function cgSpecks(g, W, H, n, col, q = 2) {
  for (let i = 0; i < n; i++) {
    const ex = hash(i, 301), ey = hash(i, 302), side = hash(i, 303), e = Math.pow(hash(i, 306), 2.6) * .32;
    const x = side < .25 ? e * W : side < .5 ? (1 - e) * W : ex * W, y = side < .25 || side < .5 ? ey * H : side < .75 ? e * H : (1 - e) * H;
    const r = (.45 + 1.6 * Math.pow(hash(i, 304), 4)) * q; g.globalAlpha = .18 + .5 * hash(i, 305); g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = 1;
}
/** The page's paper at 2× (3200 × 1800): what the desk is printed with and what a full-frame paper sheet shows. */
function cgPaperCanvas() {
  const it = _asset('cg-paper'), ready = !!(it && it.img); if (__cgPaper && __cgPaperReady === ready) return __cgPaper;
  const W = 3200, H = 1800, pc = _cv(W, H), g = pc.getContext('2d');
  g.fillStyle = CG.paper; g.fillRect(0, 0, W, H);
  // the generated sheet is levelled to mid grey (scripts/buffett2/halftone.py's paper map): only its folds and fibre show
  if (ready) { g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = .55; g.drawImage(it.img, 0, 0, W, H); g.restore(); }
  const vg = g.createRadialGradient(W / 2, H / 2, H * .45, W / 2, H / 2, W * .62); vg.addColorStop(0, 'rgba(120,100,64,0)'); vg.addColorStop(1, 'rgba(120,100,64,.16)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
  cgGrain(g, W, H, 10);
  cgSpecks(g, W, H, 2200, '#2E281E');
  g.fillStyle = 'rgba(72,62,44,.32)'; for (let y = 24; y < H; y += 48) for (let x = 24; x < W; x += 48) { g.beginPath(); g.arc(x, y, 2.7, 0, Math.PI * 2); g.fill(); }   // (48 px a dot at 1:1, the references' grid)
  __cgPaper = pc; __cgPaperReady = ready; return pc;
}
/** The dark ground (the references' black sheets): warm black, grain, a light dot grid, at 2×. */
function cgDarkCanvas() {
  if (__cgDark) return __cgDark; const W = 4480, H = 2360, pc = _cv(W, H), g = pc.getContext('2d');
  g.fillStyle = '#272622'; g.fillRect(0, 0, W, H); cgGrain(g, W, H, 7, 7654321); cgSpecks(g, W, H, 1150, '#8F887A');
  g.fillStyle = 'rgba(236,230,212,.12)'; for (let y = 48; y < H; y += 96) for (let x = 48; x < W; x += 96) { g.beginPath(); g.arc(x, y, 4.6, 0, Math.PI * 2); g.fill(); }   // (drawn at 2:1: 48 px a dot on the page)
  __cgDark = pc; return pc;
}
/** The page's paper drawn into a sheet's canvas: the page rectangle x, y, w, h (page pixels) laid on the sheet centred. */
function cgPaperInto(g, x, y, w, h) { const pc = cgPaperCanvas(); g.drawImage(pc, x, y, w, h, -w / 2, -h / 2, w, h); }   // (1:1, as the desk shows it)
function pdWorld(style) {
  const it = _asset('cg-paper'), ready = !!(it && it.img); if ((PD.worldStyle === style && PD.deskReady === ready) || !PD.deskMesh) return; PD.worldStyle = style; PD.deskReady = ready;
  const key = 'cg' + (ready ? '+' : '');
  if (!PD.deskTex[key]) { const t = new THREE.CanvasTexture(cgPaperCanvas()); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.repeat.set(12, 12); t.anisotropy = 8; t.userData.shared = true; PD.deskTex[key] = t; }
  PD.deskMesh.material.map = PD.deskTex[key]; PD.deskMesh.material.needsUpdate = true; PD.scene.background = pdHex(CG.paper);
}
/** A dark panel slid over the page (k 0 → 1 in from the right, 1 → 2 out to the left): the references' black sheet. */
/** A sheet of colour col; the full-frame dark ones (BF.navy) are the flat dark ground with its dot grid, no sheen. */
function bfSheet(c, x, y, w, h, col, o = {}, draw) {
  if (col === BF.navy && w >= 1500) { x += 70; w += 140; }   // (a little wider to the right only: a camera push right never finds its edge; the left edge, which slides, unchanged)
  if (col === BF.navy && w >= 500) { sheet(c, x, y, w, h, { lift: 5, ...o, kx: { col: '#272622', bend: 0, ...(o.kx || {}) } }, (g) => { const pc = cgDarkCanvas(); g.drawImage(pc, 0, 0, Math.min(4480, w * 2), Math.min(2360, h * 2), -w / 2, -h / 2, w, h); if (draw) draw(g); }); return; }   // (the canvas is 2:1; a smaller panel takes its corner, the dots the same size)
  sheet(c, x, y, w, h, { lift: 8, ...o, kx: { col, ...(o.kx || {}) } }, draw);
}
function bfNavy(c, k) {
  if (k <= 0 || k >= 2) return; const x = k <= 1 ? 800 + 1900 * (1 - bfIO(k)) : 800 - 1900 * bfIO(k - 1);
  sheet(c, x + 20, 450, 2240, 1180, { lift: 5, kx: { col: '#272622', bend: 0 } }, (g) => { const pc = cgDarkCanvas(); g.drawImage(pc, 0, 0, 4480, 2360, -1120, -590, 2240, 1180); });   // (wide on both sides: a camera close on the left never finds its edge)
}

// paper lies flat in this video (the creator, 2026-12-05: "could we remove this bend on paper on all scenes"): every
// collage sheet without its curl (kxSheet is the library's; wrapped here, once per evaluation of the look)
kxSheet = ((f) => (c, x, y, w, h, o = {}, draw) => f(c, x, y, w, h, { ...o, kx: o.kx === null ? null : { bend: 0, ...(o.kx || {}) } }, draw))(kxSheet);
// ── tape and marker ──
/** A strip of tape w × h: a little uneven along its sides, torn at the ends. */
function cgTapePath(g, w, h, seed) {
  g.beginPath(); g.moveTo(-w / 2, -h / 2);
  for (let i = 1; i <= 10; i++) g.lineTo(-w / 2 + w * i / 10, -h / 2 + (hash(seed, i + 10) - .5) * 2.4);
  for (let i = 0; i <= 7; i++) g.lineTo(w / 2 + (i % 2 ? -1 : 1) * (1.5 + hash(seed, i + 30) * 5), -h / 2 + h * i / 7);
  for (let i = 10; i >= 0; i--) g.lineTo(-w / 2 + w * i / 10, h / 2 + (hash(seed, i + 50) - .5) * 2.4);
  for (let i = 7; i >= 0; i--) g.lineTo(-w / 2 + (i % 2 ? 1 : -1) * (1.5 + hash(seed, i + 70) * 5), -h / 2 + h * i / 7);
  g.closePath();
}
/**
 * Cream caps on a strip of black tape (the references' OMAHA, NEBRASKA), laid as k goes 0 → 1: it runs out from the
 * left, the words after. o.col / o.ink turn it (CG.green for money). Returns its width.
 */
function cgTape(c, text, x, y, k = 1, o = {}) {
  const { size = 48, rot = -.012, col = CG.ink, ink = CG.tapeInk, sc = 1, lift = 4, seed = 3, a = 1, track = .4 } = o; if (k <= 0 || a <= 0) return 0;
  const tw = cgW(c, text, size, track), w = tw + size * .6, h = size * 1.22, run = bfOut(clamp(k * 1.7)), ta = clamp(k * 2.2 - .9);
  c.save(); c.translate(x, y); c.scale(sc, sc);
  kxCut(c, 0, 0, w + 14, h + 8, { rot, lift: lift * (.4 + .6 * run), a: a * clamp(k * 5), sk: .55, cover: 0 }, (g) => {
    g.save(); g.beginPath(); g.rect(-w / 2 - 8, -h / 2 - 6, (w + 16) * run, h + 12); g.clip();
    cgTapePath(g, w, h, seed); g.fillStyle = col; g.fill(); g.clip();
    g.fillStyle = '#FFFFFF'; for (let i = 0; i < 5; i++) { g.globalAlpha = .035 + .04 * hash(seed, i + 3); g.fillRect(-w / 2, -h / 2 + h * (.12 + .18 * i) + hash(seed, i) * 4, w, 1.5 + hash(seed, i + 9) * 2.5); }
    g.restore();
    cgCaps(g, text, 0, 0, { size, col: ink, a: ta, track });
  });
  c.restore(); return w * sc;
}
/** A scrap of paper w × h, its torn sides (o.torn: any of 'lrtb') ragged, with only a hair of white fibre along each
 *  tear (the creator, 2026-12-05: "really small white torn down part, almost invisible"); paint(g) prints on it. */
function cgScrap(c, x, y, w, h, o = {}, paint) {
  const { torn = 'lr', col = BF.aged, lift = 8, rot = 0, a = 1, seed = 5, band = 2.2, stuff = 'cl-white', stuffA = .6 } = o; if (a <= 0) return;
  const edge = (g, inset) => {
    const pts = [], side = (x0, y0, x1, y1, nx, ny, t) => { const L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(2, Math.round(L / 6)); for (let i = 0; i < n; i++) { const u = i / n, id = pts.length, j = t ? (hash(seed, id) - .5) * 4 + Math.sin(u * 7 + seed) * 1.4 - inset * (.3 + .9 * hash(seed + 7, id)) : 0; pts.push([x0 + (x1 - x0) * u + nx * j, y0 + (y1 - y0) * u + ny * j]); } };
    side(-w / 2, -h / 2, w / 2, -h / 2, 0, -1, torn.includes('t')); side(w / 2, -h / 2, w / 2, h / 2, 1, 0, torn.includes('r'));
    side(w / 2, h / 2, -w / 2, h / 2, 0, 1, torn.includes('b')); side(-w / 2, h / 2, -w / 2, -h / 2, -1, 0, torn.includes('l'));
    g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath();
  };
  kxCut(c, x, y, w + 14, h + 14, { lift, rot, a, sk: .5, cover: 0 }, (g) => {
    edge(g, 0); g.fillStyle = '#FBF9F2'; g.fill();
    g.save(); edge(g, band); g.fillStyle = col; g.fill(); g.clip(); kxStuff(g, stuff, -w / 2, -h / 2, w, h, stuffA, .9); if (paint) { g.save(); paint(g); g.restore(); } g.restore();
  });
}
/** A block of highlighter w × h: long sides nearly straight, ragged brush ends. */
function cgBrushPath(g, w, h, seed) {
  g.beginPath(); g.moveTo(-w / 2, -h / 2 + 2);
  for (let i = 1; i <= 12; i++) g.lineTo(-w / 2 + w * i / 12, -h / 2 + (hash(seed, i) - .5) * 5);
  for (let i = 0; i <= 9; i++) { const u = i / 9; g.lineTo(w / 2 + (hash(seed, i + 20) - .35) * h * .14 + Math.sin(u * Math.PI) * h * .06, -h / 2 + h * u); }
  for (let i = 12; i >= 0; i--) g.lineTo(-w / 2 + w * i / 12, h / 2 + (hash(seed, i + 40) - .5) * 5);
  for (let i = 9; i >= 0; i--) { const u = i / 9; g.lineTo(-w / 2 - (hash(seed, i + 60) - .35) * h * .14 - Math.sin(u * Math.PI) * h * .05, -h / 2 + h * u); }
  g.closePath();
}
/**
 * Black caps on a yellow highlighter block (the references' BILLIONS UPFRONT): the brush wipes on left to right, then
 * the words. lines: strings, or [text, size]. Returns its width.
 */
function cgHi(c, lines, x, y, k = 1, o = {}) {
  const { size = 52, rot = -.02, sc = 1, lift = 2, seed = 5, a = 1, col = CG.yellow, ink = CG.ink, track = .4 } = o; if (k <= 0 || a <= 0) return 0;
  const L0 = Array.isArray(lines) ? lines : [lines], texts = L0.map(t => Array.isArray(t) ? t[0] : t), sizes = L0.map(t => Array.isArray(t) ? t[1] : size);
  const tw = Math.max(...texts.map((t, i) => cgW(c, t, sizes[i], track))), lh = sizes.map(s => s * 1.04), th = lh.reduce((s, v) => s + v, 0);
  const w = tw + size * .72, h = th + size * .4, wipe = bfOut(clamp(k * 1.6)), ta = clamp(k * 2.4 - 1.1);
  c.save(); c.translate(x, y); c.scale(sc, sc);
  kxCut(c, 0, 0, w + size * .5, h + 16, { rot, lift, a: a * clamp(k * 6), sk: .35, cover: 0 }, (g) => {
    g.save(); g.beginPath(); g.rect(-w / 2 - size * .25, -h / 2 - 8, (w + size * .5) * wipe, h + 16); g.clip();
    cgBrushPath(g, w, h, seed); g.fillStyle = col; g.fill(); g.clip();
    for (let i = 0; i < 16; i++) { g.globalAlpha = .05 + .08 * hash(seed, i + 80); g.fillStyle = hash(seed, i + 81) > .55 ? '#FFFFFF' : '#8C861A'; g.fillRect(-w / 2 - 20, -h / 2 + h * hash(seed, i + 82), w + 40, 1 + 2.5 * hash(seed, i + 83)); }
    g.restore();
    let yy = -th / 2; texts.forEach((t, i) => { yy += lh[i] / 2; cgCaps(g, t, 0, yy, { size: sizes[i], col: ink, a: ta, track }); yy += lh[i] / 2; });
  });
  c.restore(); return w * sc;
}
/** A loose loop of yellow marker round x, y (a darker trace under it: yellow alone vanishes on cream); over things. */
function cgRing(c, x, y, rx, ry, k = 1, o = {}) {
  const { lw = 11, seed = 2, rot = -.08, a = 1, above = true } = o; if (k <= 0 || a <= 0) return; const g = above ? pdAbove(c, .9) : c;
  markerLoop(g, x + 1.5, y + 2.5, rx, ry, k, { col: CG.olive, lw: lw * .7, a: a * .4, seed, rot });
  markerLoop(g, x, y, rx, ry, k, { col: CG.yellow, lw, a, seed, rot });
}
/** A stroke of yellow marker along pts (an underline, a swipe), over things. */
function cgUnder(c, pts, k = 1, o = {}) {
  const { lw = 16, seed = 4, a = 1, above = true } = o; if (k <= 0 || a <= 0) return; const g = above ? pdAbove(c, .9) : c;
  marker(g, pts.map(p => [p[0] + 1.5, p[1] + 2.5]), { col: CG.olive, lw: lw * .8, a: a * .3, k, seed }); marker(g, pts, { col: CG.yellow, lw, a, k, seed });
}
/** A hand-drawn black arrow from x0, y0 to x1, y1 (the references' pen arrows), drawn on as k; over things. */
function cgArrow(c, x0, y0, x1, y1, k = 1, o = {}) {
  const { lw = 7, bend = .2, head = 26, a = 1, col = CG.ink, above = true } = o; if (k <= 0 || a <= 0) return; const g = above ? pdAbove(c, .9) : c;
  handArrow(g, x0, y0, x1, y1, k, { col, lw, bend, head, a });
}

// ── charts on ledger paper (the references' BRK.B panel, style-1) ──
/** The chart paper painted into a sheet's canvas (in the sheet's coordinates): a wide grey-brown ledger grid inside the
 *  plot frame x0…x1, y0…y1, a dark frame (no crease: the creator, "remove this bend on paper on all scenes"), specks toward the sheet's
 *  corners (o.sheet: [left, top, right, bottom]). o.dark: the same grid on the dark ground. */
function cgLedger(g, x0, y0, x1, y1, o = {}) {
  const { cols = 6, rows = 5, crease = (x0 + x1) / 2, dark = false, a = 1, frame = true } = o, S = o.sheet || [x0 - 160, y0 - 160, x1 + 160, y1 + 160];
  g.save(); g.globalAlpha *= a;
  g.strokeStyle = dark ? 'rgba(236,230,212,.14)' : 'rgba(92,80,58,.27)'; g.lineWidth = 1.7;
  for (let i = 1; i < cols; i++) { const gx = x0 + (x1 - x0) * i / cols; g.beginPath(); g.moveTo(gx, y0); g.lineTo(gx, y1); g.stroke(); }
  for (let j = 1; j < rows; j++) { const gy = y0 + (y1 - y0) * j / rows; g.beginPath(); g.moveTo(x0, gy); g.lineTo(x1, gy); g.stroke(); }
  if (frame) { g.strokeStyle = dark ? 'rgba(236,230,212,.34)' : 'rgba(40,36,28,.74)'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0, y1); g.lineTo(x1, y1); g.stroke(); }
  if (!dark) {
    if (crease !== null && o.creaseOn) { const gr = g.createLinearGradient(crease - 70, 0, crease + 70, 0); gr.addColorStop(0, 'rgba(60,48,30,0)'); gr.addColorStop(.47, 'rgba(60,48,30,.09)'); gr.addColorStop(.5, 'rgba(60,48,30,.17)'); gr.addColorStop(.53, 'rgba(255,252,240,.26)'); gr.addColorStop(1, 'rgba(255,252,240,0)'); g.fillStyle = gr; g.fillRect(crease - 70, S[1], 140, S[3] - S[1]); }
    g.fillStyle = 'rgba(48,40,26,.55)';
    for (let i = 0; i < 240; i++) { const cx = i % 2 ? S[2] : S[0], cy = (i >> 1) % 2 ? S[3] : S[1], r = Math.pow(hash(i, 71), 2.2) * 300, an = hash(i, 72) * Math.PI / 2, px = cx + (cx === S[0] ? 1 : -1) * Math.cos(an) * r, py = cy + (cy === S[1] ? 1 : -1) * Math.sin(an) * r; g.beginPath(); g.arc(px, py, .6 + 1.6 * hash(i, 73), 0, Math.PI * 2); g.fill(); }
  }
  g.restore();
}
/** A chart line on the paper: one thick flat line with a white die-cut edge and a little shadow, drawn on to k (0…1
 *  along its points). Returns the point it has reached. */
function cgPlot(g, pts, k = 1, o = {}) {
  const { col = CG.green, lw = 12, edge = 8, a = 1, shadow = true } = o; if (k <= 0 || pts.length < 2) return null;
  const n = (pts.length - 1) * clamp(k), m = Math.floor(n), f = n - m, P = pts.slice(0, m + 1);
  if (m < pts.length - 1 && f > 0) { const A = pts[m], B = pts[m + 1]; P.push([A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f]); }
  if (P.length < 2) return P[0];
  const path = () => { g.beginPath(); P.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); };
  g.save(); g.globalAlpha *= a; g.lineJoin = 'round'; g.lineCap = 'round';
  if (shadow) { g.save(); g.translate(2.5, 3.5); path(); g.strokeStyle = 'rgba(40,32,20,.2)'; g.lineWidth = lw + edge * 2; g.stroke(); g.restore(); }
  if (edge > 0) { path(); g.strokeStyle = CG.sticker; g.lineWidth = lw + edge * 2; g.stroke(); }
  path(); g.strokeStyle = col; g.lineWidth = lw; g.stroke();
  g.restore(); return P[P.length - 1];
}
/** A dot on a chart line, with its white edge. */
function cgDot(g, x, y, r, o = {}) { const { col = CG.green, a = 1 } = o; if (a <= 0) return; g.save(); g.globalAlpha *= a; g.fillStyle = CG.sticker; g.beginPath(); g.arc(x, y, r + 6, 0, Math.PI * 2); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.restore(); }
/** A value on a yellow brush block, a pen leader from its near edge to the point px, py. */
function cgCallout(c, lines, x, y, px, py, k = 1, o = {}) {
  const w = cgHi(c, lines, x, y, k, o) || 0; if (px === undefined || px === null || k <= .3) return w;
  const L0 = Array.isArray(lines) ? lines : [lines], hh = L0.reduce((s, t) => s + (Array.isArray(t) ? t[1] : (o.size || 52)) * 1.04, 0) / 2 + 10;
  const sx = Math.abs(px - x) > w / 2 ? x + Math.sign(px - x) * (w / 2 + 6) : x, sy = sx === x ? y + Math.sign(py - y) * (hh + 6) : y + Math.sign(py - y) * hh * .5;
  cgArrow(c, sx, sy, px, py, clamp(k * 1.7 - .55), { lw: o.lw ?? 5.5, bend: o.bend ?? .3, head: 20, a: o.a ?? 1 });
  return w;
}

/** The snowball, in the paper world's warm greys (the first look's was cool blue-grey). */
function bfSnowball(c, x, y, r, o = {}) {
  const { a = 1, spin = 0, lift = 10, stuck = [], stuckK = 1 } = o; if (a <= 0 || r < 2) return;
  kxCut(c, x, y, r * 2 + 12, r * 2 + 12, { lift, a, sk: .5 }, (g) => {
    g.beginPath(); g.arc(0, 0, r + 5, 0, Math.PI * 2); g.fillStyle = CG.sticker; g.fill();
    g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fillStyle = '#F4F0E4'; g.fill();
    g.save(); g.clip(); const gr = g.createRadialGradient(-r * .35, -r * .4, r * .1, 0, 0, r * 1.05); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(120,104,78,.42)'); g.fillStyle = gr; g.fillRect(-r, -r, r * 2, r * 2);
    g.rotate(spin); g.fillStyle = 'rgba(112,98,74,.42)'; for (let i = 0; i < 26; i++) { const an = hash(i, 61) * Math.PI * 2, rr = r * Math.sqrt(hash(i, 62)) * .92; g.beginPath(); g.arc(Math.cos(an) * rr, Math.sin(an) * rr, Math.max(1.2, r * .03), 0, Math.PI * 2); g.fill(); }
    g.restore();
  });
  stuck.forEach((id, i) => { const an = spin + i * 2.1 - .8, k = clamp(stuckK * stuck.length - i); if (k > 0) bfLogo(c, id, x + Math.cos(an) * r * .48, y + Math.sin(an) * r * .48, r * .62, r * .34, k, { rot: an * .2 }); });
}

/** The float as a little drum (for the machine's part discs): green, a cream mouth, three gold coins on it. */
function cgDrumIcon(g, r) { const w = r * .9, h = r * 1.0, ry = w * .16; g.fillStyle = CG.sticker; g.beginPath(); g.roundRect(-w / 2 - 6, -h / 2 - ry - 6, w + 12, h + ry * 2 + 12, ry + 4); g.fill(); g.fillStyle = CG.green; g.beginPath(); g.moveTo(-w / 2, -h / 2); g.lineTo(-w / 2, h / 2); g.ellipse(0, h / 2, w / 2, ry, 0, Math.PI, 0, true); g.lineTo(w / 2, -h / 2); g.closePath(); g.fill(); g.fillStyle = '#F1ECD9'; g.beginPath(); g.ellipse(0, -h / 2, w / 2, ry, 0, 0, Math.PI * 2); g.fill(); for (const [dx, dy] of [[-.16, .02], [.12, -.04], [0, -.12]]) { g.fillStyle = '#F4DC44'; g.beginPath(); g.ellipse(dx * w, -h / 2 + dy * w, w * .13, w * .06, 0, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#6B5514'; g.lineWidth = 1.5; g.stroke(); } }
/** Time as a paper snowball (for the part discs), warm grey. */
function cgBallIcon(g, r) { const rr = r * .5; g.beginPath(); g.arc(0, 0, rr, 0, Math.PI * 2); g.fillStyle = '#F4F0E4'; g.fill(); const gr = g.createRadialGradient(-rr * .35, -rr * .4, rr * .1, 0, 0, rr * 1.05); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(128,112,86,.5)'); g.fillStyle = gr; g.fill(); g.strokeStyle = 'rgba(40,36,28,.5)'; g.lineWidth = 2.5; g.stroke(); }
/** The machine's parts, counted (the references' numbered discs): a cream round card with a white die-cut edge holding
 *  the part (draw(g, r)), a yellow disc with its number. */
function bfPart(c, n, x, y, k, draw, o = {}) {
  const { r = 74 } = o; if (k <= 0) return; const L = bfLand(k);
  c.save(); c.translate(x, y); c.scale(L.sc, L.sc);
  kxCut(c, 0, 0, r * 2 + 16, r * 2 + 16, { lift: L.lift + 2, a: L.a, sk: .5 }, (g) => { g.beginPath(); g.arc(0, 0, r + 8, 0, Math.PI * 2); g.fillStyle = CG.sticker; g.fill(); g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fillStyle = '#F1EBDA'; g.fill(); e2Fibre(g, -r, -r, r * 2, r * 2, .4); if (draw) { g.save(); g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.clip(); draw(g, r); g.restore(); } });
  const d = Math.max(56, r * .52);
  kxCut(c, -r * .78, -r * .7, d + 12, d + 12, { lift: L.lift + 5, a: L.a, sk: .5 }, (g) => { g.beginPath(); g.arc(0, 0, d / 2 + 5, 0, Math.PI * 2); g.fillStyle = CG.sticker; g.fill(); g.beginPath(); g.arc(0, 0, d / 2, 0, Math.PI * 2); g.fillStyle = CG.yellow; g.fill(); cgCaps(g, String(n), 0, 0, { size: d * .62 }); });
  c.restore();
}

// ── the two ways, as the references' pipes (style-4 bottom left, style-2 bottom left) ──
/** The first k (0…1, by length) of the polyline pts. */
function cgPart(pts, k) {
  const L = pts.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]), 0); let s = L * clamp(k); const out = [pts[0]];
  for (let i = 0; i + 1 < pts.length; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], l = Math.hypot(x1 - x0, y1 - y0); if (s >= l) { out.push(pts[i + 1]); s -= l; continue; } if (s > 0) out.push([x0 + (x1 - x0) * s / l, y0 + (y1 - y0) * s / l]); break; }
  return out;
}
/** A way as a pipe unrolling from its source (k by length); o.ghost: the way not taken, a pale pipe. */
function cgWay(c, pts, k, o = {}) {
  const { r = 22, lift = 8, ghost = 0 } = o; if (k <= 0) return; const P = cgPart(pts, k); if (P.length < 2) return;
  cgPipe(c, P, r, 1, { lift, a: 1 - .62 * clamp(ghost) });
}
/** The numbered choice: a yellow disc with a white die-cut edge, its label in heavy caps beside or under it. */
function bfChoice(c, n, label, x, y, k, o = {}) {
  const { size = 34, col = BF.chalk, r = 31, side = 'r' } = o; if (k <= 0) return; const L = bfLand(k), ink = col === BF.chalk || col === '#F3F0E7' ? '#EDE6D6' : CG.ink;
  c.save(); c.translate(x, y); c.scale(L.sc, L.sc);
  kxCut(c, 0, 0, r * 2 + 14, r * 2 + 14, { lift: L.lift + 3, a: L.a, sk: .5 }, (g) => { g.beginPath(); g.arc(0, 0, r + 6, 0, Math.PI * 2); g.fillStyle = CG.sticker; g.fill(); g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fillStyle = CG.yellow; g.fill(); cgCaps(g, String(n), 0, 0, { size: r * 1.3 }); });
  c.restore();
  const lines = String(label).split('\n'), a = clamp(k * 2.5 - 1), lh = size * 1.06;
  lines.forEach((t, i) => { const yy = (i - (lines.length - 1) / 2) * lh;
    if (side === 'b') cgCaps(c, t, x, y + r + 16 + size * .5 + i * lh, { size, col: ink, a, track: .5 });
    else cgCaps(c, t, x + (side === 'r' ? r + 20 : -r - 20), y + yy, { size, col: ink, a, align: side === 'r' ? 'left' : 'right', track: .5 }); });
}
/** The owner's tray: a cream card with a white die-cut edge, its name, a well the bills land in. */
function cgTray(c, T, k, owner) {
  if (k <= 0) return; const L = bfLand(k);
  sheet(c, T.x, T.y, T.w + 14, T.h + 14, { lift: L.lift, a: L.a, rot: -.008, kx: { col: CG.sticker } }, (g) => {
    g.fillStyle = '#EFE9D8'; g.fillRect(-T.w / 2, -T.h / 2, T.w, T.h); e2Fibre(g, -T.w / 2, -T.h / 2, T.w, T.h, .5);
    cgCaps(g, owner, -T.w / 2 + 22, -T.h / 2 + 30, { size: 32, align: 'left', track: .6 });
    g.fillStyle = '#DCD3BD'; g.fillRect(-T.w / 2 + 20, -T.h / 2 + 58, T.w - 40, T.h - 76);
    g.fillStyle = 'rgba(40,32,20,.18)'; g.fillRect(-T.w / 2 + 20, -T.h / 2 + 58, T.w - 40, 7); g.fillRect(-T.w / 2 + 20, -T.h / 2 + 58, 6, T.h - 76);
  });
}
// The frame's two ways as one pipe that splits (the creator, 2026-12-06: "not clear where money appears from", "fix so its
// pipe that splits"): the money leaves the business's own foot, runs down and along to the fork; way 1 turns up and back
// into the business, way 2 runs on into the owner's tray. One die-cut, so the fork is one piece.
BF_WAYS.src = [720, 392]; BF_WAYS.drop = [720, 640];
function bfWayPts(way) { const W = BF_WAYS; return way === 1 ? [W.src, W.drop, W.fork, W.top, W.end1] : [W.src, W.drop, W.fork, [W.tray.x - 40, W.fork[1]]]; }
/** Where a bill is d px along way 1 or way 2: [x, y, turn, scale] (null before it leaves the business or once it is in). */
function bfWayAt(way, d) {
  const pts = bfWayPts(way), len = __bfWayLen(pts); if (d < 0 || d > len) return null; let s = d;
  const turnOf = (i) => { const a = pts[Math.max(0, Math.min(pts.length - 2, i))], b = pts[Math.max(1, Math.min(pts.length - 1, i + 1))]; return Math.abs(b[0] - a[0]) < Math.abs(b[1] - a[1]) ? -Math.PI / 2 : 0; }, B = 50;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], l = Math.hypot(x1 - x0, y1 - y0), turn = turnOf(i);
    // (a bill turns through each corner, half before it and half after, as the pipe rounds it)
    if (s <= l) { const u = s / l, rot = i && s < B ? turnOf(i - 1) + (turn - turnOf(i - 1)) * (.5 + .5 * s / B) : i + 2 < pts.length && l - s < B ? turn + (turnOf(i + 1) - turn) * (.5 - .5 * (l - s) / B) : turn;
      return [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, rot, clamp(d / 60) * clamp((len - d) / 150)]; }
    s -= l;
  }
  return null;
}
function bfWays(c, o = {}) {
  const { biz = null, bizK = 1, bizDx = 0, track = 1, dash = 1, one = 1, two = 1, tray = 1, owner = 'OWNER · BERKSHIRE', fill = 0, flow1 = 0, flow2 = 0, stop1 = 1e9, stop2 = 1e9, n = 18, gap = 250, bill = 150, earnings = 1, ink = BF.chalk, fade1 = 0 } = o;   // (fade1: way 1's bills go with the business that sent them)
  const W = BF_WAYS, T = W.tray;
  // the pipe: its ends tucked under the business and the tray, drawn before them (the second way pale until money runs along it)
  if (track > 0 || dash > 0) cgRoutes(c, [{ pts: [[W.src[0], W.src[1] - 60], W.drop, W.fork, W.top, [W.end1[0] - 40, W.end1[1]]], k: track, head: false },
    { pts: [[W.fork[0] - 44, W.fork[1]], [T.x - T.w / 2 + 40, W.fork[1]]], k: bfOut(dash), head: false, ghost: 1 - clamp(flow2 / 260) }], { w: 44, col: 'green', R: 36, lift: 8 });
  if (biz && bizK > 0) { const L = bfLand(bizK); c.save(); c.translate(W.biz.x + bizDx, W.biz.y); c.scale(L.sc, L.sc); biz(c, 0, 0, W.biz.w, W.biz.h, L); c.restore(); }
  for (let i = 0; i < n; i++) { if (i * gap > stop1) break; const q = bfWayAt(1, flow1 - i * gap); if (q && q[3] > .03) bfBill(c, q[0], q[1], bill * q[3], { rot: q[2], back: i % 2 === 0, lift: 9, a: 1 - clamp(fade1) }); }
  for (let i = 0; i < n; i++) { if (i * gap > stop2) break; const q = bfWayAt(2, flow2 - i * gap); if (q && q[3] > .03) bfBill(c, q[0], q[1], bill * q[3], { rot: q[2], back: i % 2 === 1, lift: 9 }); }
  bfTag(c, 'EARNINGS', W.src[0] - 128, 540, earnings, { size: 36, col: BF.navy });
  if (tray > 0) {
    cgTray(c, T, tray, owner);
    const nb = Math.round(14 * clamp(fill)); for (let i = 0; i < nb; i++) bfBill(c, T.x - 4 + (hash(i, 41) - .5) * 34, T.y + 40 - i * 1.6 + (hash(i, 43) - .5) * 6, 214, { rot: (hash(i, 47) - .5) * .16, back: i % 3 === 0, lift: 4 + i * .6 });
  }
  bfChoice(c, 1, 'BACK INTO\nTHE BUSINESS', W.top[0], W.top[1], one, { size: 42, r: 34, col: ink });
  bfChoice(c, 2, 'TO THE\nOWNER', W.fork[0] + 108, W.fork[1], two, { size: 36, r: 34, side: 'b', col: ink });
}

// ── paper documents (style-2 bottom right): aged, engraved paper, typewriter text in warm ink ──
function bfDoc(c, x, y, w, h, k, o = {}) {
  const { head = '', sub = '', lines = [], top = 2, bottom = 2, hi = 0, rot = -.012, size = 40, frame = /POLICY/.test(head) } = o; if (k <= 0) return; const L = bfLand(k), INK = '#2B2418';
  c.save(); c.translate(x, y); c.scale(L.sc, L.sc);
  sheet(c, 0, 0, w, h, { lift: L.lift + 4, rot, a: L.a, kx: { col: '#EEE4CB' } }, (g) => {
    // the age: fibre, a warm vignette, foxing
    e2Fibre(g, -w / 2, -h / 2, w, h, .9);
    const vg = g.createRadialGradient(0, 0, Math.min(w, h) * .25, 0, 0, Math.hypot(w, h) * .6); vg.addColorStop(0, 'rgba(150,110,50,0)'); vg.addColorStop(1, 'rgba(150,110,50,.26)'); g.fillStyle = vg; g.fillRect(-w / 2, -h / 2, w, h);
    g.fillStyle = 'rgba(140,96,40,.16)'; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(-w / 2 + w * hash(i, 91), -h / 2 + h * hash(i, 92), 1.5 + 6 * Math.pow(hash(i, 93), 3), 0, Math.PI * 2); g.fill(); }
    // a policy's engraved double rule
    if (frame) { g.strokeStyle = 'rgba(43,36,24,.75)'; g.lineWidth = 3; g.strokeRect(-w / 2 + 16, -h / 2 + 16, w - 32, h - 32); g.lineWidth = 1.2; g.strokeRect(-w / 2 + 24, -h / 2 + 24, w - 48, h - 48);
      g.save(); g.strokeStyle = 'rgba(43,36,24,.28)'; g.lineWidth = 1; for (let i = 0; i < 4; i++) { const cx = (i % 2 ? 1 : -1) * (w / 2 - 24), cy = (i < 2 ? -1 : 1) * (h / 2 - 24); for (let r = 6; r < 22; r += 4) { g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke(); } } g.restore(); }
    const x0 = -w / 2 + 46, tw = w - 92; let yy = -h / 2 + 52;
    bfT(g, head, x0, yy, { size: 22, align: 'left', font: 'mono', w: 600, col: INK, track: 2 }); if (sub) bfT(g, sub, w / 2 - 46, yy, { size: 22, align: 'right', font: 'mono', w: 500, col: '#6A5A40', track: 1.5 });
    yy += 22; g.fillStyle = INK; g.fillRect(x0, yy, tw, 2); g.fillRect(x0, yy + 5, tw, .8); yy += 32;
    const bars = (n, seed) => { g.fillStyle = 'rgba(60,45,25,.15)'; for (let i = 0; i < n; i++) { const ww = tw * (i === n - 1 ? .58 + .2 * hash(i, seed) : 1 - .05 * hash(i, seed)); for (let xx = 0; xx < ww; xx += 14) g.fillRect(x0 + xx, yy - 5, Math.min(10 + 3 * hash(i * 37 + xx, seed), ww - xx), 10); yy += 29; } };
    bars(top, 3); yy += size * .42;
    for (const ln of lines) {
      const wt = ln.w || 500; let s = ln.size || size; const fw = bfW(g, ln.t, s, 'mono', wt); if (fw > tw) s *= tw / fw;
      if (ln.hi && hi > 0) { const lw = bfW(g, ln.t, s, 'mono', wt), a0 = ln.hi[0] * lw, a1 = ln.hi[1] * lw; marker(g, [[x0 + a0 - 6, yy + 1], [x0 + a0 - 6 + (a1 - a0 + 12) * clamp(hi), yy - 1]], { col: CG.yellow, lw: s * 1.05, seed: 13, a: .92 }); }
      bfT(g, ln.t, x0, yy, { size: s, font: 'mono', w: wt, align: 'left', col: INK }); yy += s * 1.4;
    }
    yy += 2; bars(bottom, 8);
  });
  c.restore();
}

// ── logos as die-cut stickers: the logo's own shape cut out with a white edge (no card), lifted ──
const __cgLogoCut = new Map();
function cgLogoCanvas(id, h, e) {
  const it = _asset(id); if (!it || !it.img) return null; const key = id + '|' + h + '|' + e; if (__cgLogoCut.has(key)) return __cgLogoCut.get(key);
  const w = Math.round(h * it.w / it.h), W = w + e * 2 + 8, H = h + e * 2 + 8, cv = _cv(W, H), g = cv.getContext('2d'), sil = _cv(W, H), sg = sil.getContext('2d');
  sg.drawImage(it.img, e + 4, e + 4, w, h); sg.globalCompositeOperation = 'source-in'; sg.fillStyle = '#F7F4EC'; sg.fillRect(0, 0, W, H);
  for (let i = 0; i < 24; i++) { const an = i / 24 * Math.PI * 2; g.drawImage(sil, Math.cos(an) * e, Math.sin(an) * e); } g.drawImage(sil, 0, 0);
  g.drawImage(it.img, e + 4, e + 4, w, h);
  __cgLogoCut.set(key, cv); return cv;
}
/** A logo cut from its own shape, h tall (its picture's height), a white die-cut edge, landing as k. */
function cgLogoCut(c, id, x, y, h, k, o = {}) {
  const { rot = 0, e = 10 } = o; if (k <= 0) return 0; const L = bfLand(k), cv = cgLogoCanvas(id, Math.round(h), e); if (!cv) return 0;
  c.save(); c.translate(x, y); c.scale(L.sc, L.sc);
  kxCut(c, 0, 0, cv.width, cv.height, { rot, lift: L.lift + 4, a: L.a, sk: .6 }, (g) => g.drawImage(cv, -cv.width / 2, -cv.height / 2));
  c.restore(); return cv.width;
}

// ── stickers ──
/** A halftone sticker (assets cg-*: its white die-cut edge is in the picture), h tall, lifted. Returns its width. */
function cgSticker(c, id, x, y, h, o = {}) {
  const { a = 1, lift = 10, rot = 0, flip = false } = o; const it = _asset(id); if (a <= 0 || !it || !it.img) return 0; const w = h * it.w / it.h;
  kxCut(c, x, y, w, h, { rot, lift, a, sk: .7 }, (g) => { if (flip) g.scale(-1, 1); g.drawImage(it.img, -w / 2, -h / 2, w, h); });
  return w;
}
/** A sticker landing (k 0 → 1): it drops from a little above, a touch larger. */
function cgLand(c, id, x, y, h, k, o = {}) { if (k <= 0) return 0; const L = bfLand(k); return cgSticker(c, id, x, y - (L.lift - 8) * .5, h * L.sc, { ...o, lift: (o.lift ?? 10) + L.lift - 8, a: (o.a ?? 1) * L.a }); }
// ── the references' coin, drawn: an ink outline, an inner rim, its milled edge showing as it tilts, olive dots shading
//    the face darker toward the lower left, a white die-cut edge. Sprites are cached by how far the coin is tilted.
const __cgCoinSp = new Map(), CG_COIN_R = 90;
function cgCoinSprite(sq) {
  const key = Math.max(4, Math.min(20, Math.round(sq * 20))); let sp = __cgCoinSp.get(key); if (sp) return sp;
  const R = CG_COIN_R, q = key / 20, ry = R * q, th = R * (.08 + .2 * Math.sqrt(Math.max(0, 1 - q * q))), e = R * .14;
  const W = Math.ceil(2 * (R + e) + 8), H = Math.ceil(2 * (ry + e) + th + 8), cv = _cv(W, H), g = cv.getContext('2d'), cx = W / 2, cy = ry + e + 4;
  const body = (gr) => { g.beginPath(); g.ellipse(cx, cy, R + gr, ry + gr, 0, Math.PI, 0); g.lineTo(cx + R + gr, cy + th); g.ellipse(cx, cy + th, R + gr, ry + gr, 0, 0, Math.PI); g.closePath(); };
  const face = (sc) => { g.beginPath(); g.ellipse(cx, cy, R * sc, ry * sc, 0, 0, Math.PI * 2); };
  body(e); g.fillStyle = CG.sticker; g.fill();                                     // (the die-cut edge)
  body(0); g.fillStyle = '#B4951F'; g.fill();                                      // (the coin's milled edge)
  g.strokeStyle = 'rgba(66,50,12,.7)'; g.lineWidth = R * .022; for (let t = .06; t < Math.PI - .05; t += .085) { const ex = cx + R * Math.cos(t), ey = cy + ry * Math.sin(t); g.beginPath(); g.moveTo(ex, ey + th * .12); g.lineTo(ex, ey + th * .9); g.stroke(); }
  face(1); g.fillStyle = '#F4DC44'; g.fill();   // (the references' coin gold: their faces measure #CFBA3C with the dots)
  // the face's print: a 45° dot screen, heavier toward the lower left and in the band inside the rim
  g.save(); face(1); g.clip(); g.fillStyle = '#6B5514'; const cell = R * .1;   // (a hand stipple: coarse, each dot a little off the grid and its own size)
  for (let yy = -R, iy = 0; yy <= R; yy += cell, iy++) for (let xx = -R * 1.5, ix = 0; xx <= R * 1.5; xx += cell, ix++) {
    const jx = (hash(ix * 37 + iy, 5) - .5) * cell * .7, jy = (hash(ix * 37 + iy, 6) - .5) * cell * .7, px = cx + (xx + jx - yy - jy) * .7071, py = cy + (xx + jx + yy + jy) * .7071 * q; const u = (px - cx) / R, v = (py - cy) / Math.max(1, ry), nr = Math.hypot(u, v); if (nr > 1.02) continue;
    const shade = clamp(.32 + .5 * (-u * .62 + v * .62)), band = nr > .8 && nr < .9 ? .45 : nr >= .9 ? .22 : 0, hi = clamp(1 - Math.hypot(u - .32, v + .38) / .42) * .9;
    const cov = clamp((.05 + .4 * shade + band * .85) * (1 - hi)); if (cov < .03) continue; g.beginPath(); g.arc(px, py, cell * .5 * Math.sqrt(cov) * (.7 + .6 * hash(ix * 37 + iy, 7)), 0, Math.PI * 2); g.fill(); }
  g.restore();
  face(.8); g.strokeStyle = '#6B5514'; g.lineWidth = R * .028; g.stroke();            // (the inner rim)
  g.save(); g.beginPath(); g.ellipse(cx, cy, R * .66, ry * .66, 0, -1.35, -.25); g.strokeStyle = 'rgba(255,253,214,.75)'; g.lineWidth = R * .05; g.lineCap = 'round'; g.stroke(); g.restore();
  g.strokeStyle = '#2B2817'; g.lineWidth = R * .05; g.lineJoin = 'round'; body(0); g.stroke(); face(1); g.stroke();
  sp = { cv, W, H }; __cgCoinSp.set(key, sp); return sp;
}
/** A coin, r in radius. o.tilt: it turning over as it falls (radians), or o.sq: how round it looks (1 face on … .2 edge on). */
function cgCoin(c, x, y, r, o = {}) {
  const { a = 1, lift = 8, rot = 0, tilt = null, sq = null } = o; if (a <= 0) return;
  const q = sq !== null ? sq : tilt === null ? 1 : .2 + .8 * Math.abs(Math.cos(tilt)), sp = cgCoinSprite(q), k = r / CG_COIN_R, w = sp.W * k, h = sp.H * k;
  kxCut(c, x, y, w, h, { rot, lift, a, sk: .6 }, (g) => g.drawImage(sp.cv, -w / 2, -h / 2, w, h));
}
/** A heap of coins (the references' FLOAT POOL pile), its front row's middle at x, y, coins r in radius. n coins are
 *  shown (it grows from the front row up as n rises; a fraction lands the next one). */
function cgHeap(c, x, y, r, n, o = {}) {
  const { lift = 10, a = 1, seed = 3, rows = [1, 2, 3, 4, 5], bound = null, dx = 1.46, dy = .74 } = o; if (n <= 0 || a <= 0) return;
  const bx = (px) => bound ? Math.max(bound[0] + r * 1.05, Math.min(bound[1] - r * 1.05, px)) : px;   // (each coin inside the drum)
  const pts = []; rows.forEach((m, ri) => { for (let j = 0; j < m; j++) { const id = pts.length; pts.push({ x: (j - (m - 1) / 2) * r * dx + (hash(seed, id * 3) - .5) * r * .8 * dx / 1.46, y: (ri - rows.length + 1) * r * dy + (hash(seed, id * 3 + 1) - .5) * r * .45, ri, h: hash(seed, id * 3 + 2), t: hash(seed, id * 3 + 7) }); } });
  const order = pts.map((p, i) => i).sort((A, B) => pts[B].ri - pts[A].ri || pts[A].x - pts[B].x);   // (the front row lands first)
  const when = new Map(order.map((idx, k) => [idx, k]));
  pts.forEach((p, i) => { const k = clamp(n - when.get(i)); if (k <= 0) return; const L = bfLand(k); cgCoin(c, bx(x + p.x), y + p.y - (L.lift - 8) * 1.5, r * L.sc, { sq: .34 + .5 * p.t * p.t, rot: (p.h - .5) * 1.3, lift: lift + L.lift - 8 + (3 - p.ri) * 2, a: a * clamp(k * 6) }); });   // (opaque as it lands: no ghost coin)
}
function bfCoin(c, x, y, r, o = {}) {
  const { a = 1, lift = 6, ghost = false, ink = BF.chalk } = o; if (a <= 0) return;
  if (ghost) { c.save(); c.globalAlpha *= clamp(a); c.setLineDash([6, 5]); c.strokeStyle = ink; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke(); c.setLineDash([]); c.globalAlpha *= .8; bfT(c, '$', x, y + 1, { size: r * 1.1, col: ink }); c.restore(); return; }
  cgCoin(c, x, y, r, { a, lift, rot: o.rot || 0 });
}
/** A banknote w wide: the green halftone sticker of the 1957 dollar's face, or (o.back) its back. */
function bfBill(c, x, y, w, o = {}) {
  const { a = 1, lift = 6, rot = 0, back = false } = o; const it = _asset(back ? 'cg-bill-back' : 'cg-bill-front') || _asset(back ? 'bill-back' : 'bill-front'); if (a <= 0 || !it || !it.img) return;
  const h = w * it.h / it.w; kxCut(c, x, y, w, h, { rot, lift, a, sk: .5 }, (g) => g.drawImage(it.img, -w / 2, -h / 2, w, h));
}
/** The little cut icons become stickers: a car (s tall as the old icon), a driver. */
function bfIcon(c, kind, x, y, s, o = {}) {
  const { a = 1, lift = 5, flip = false } = o; if (a <= 0) return;
  if (kind === 'person') { cgSticker(c, 'cg-man', x, y, s * 1.05, { a, lift, flip }); return; }
  cgSticker(c, 'cg-car', x, y + s * .06, s * .7, { a, lift: lift + 1, flip });
}
/** The safe: the halftone safe sticker w wide, its name on black tape across the door. Returns its height. */
function bfSafe(c, x, y, w, k = 1, o = {}) {
  const { name = 'PREMIUMS', nameK = 1 } = o; if (k <= 0) return 0; const L = bfLand(k), it = _asset('cg-safe'); if (!it || !it.img) return 0;
  const h = w * it.h / it.w;
  c.save(); c.translate(x, y); c.scale(L.sc, L.sc);
  cgSticker(c, 'cg-safe', 0, 0, h, { lift: L.lift + 6, a: L.a });
  if (name) cgTape(c, name, -w * .02, -h * .22, clamp(k * 2 - .8) * nameK, { size: w * .115, lift: L.lift + 9, rot: -.01 });
  c.restore(); return h;
}
// the labels: amber tags become yellow brush blocks; navy plates black tape; green tags green tape; others die-cut stickers
function bfTag(c, text, x, y, k = 1, o = {}) {
  const { size = 48, col = BF.amber, ink = null, rot = -.02, sc = 1 } = o; if (k <= 0) return 0;
  if (col === BF.navy) return cgTape(c, text, x, y, k, { size, rot: rot * .6, sc });
  if (col === BF.green) return cgTape(c, text, x, y, k, { size, rot: rot * .6, sc, col: CG.green });
  if (col === BF.amber || col === BF.gold) return cgHi(c, [text], x, y, k, { size, rot, sc });
  const L = bfLand(k), tw = cgW(c, text, size, .4), w = tw + size * .7, h = size * 1.3;
  c.save(); c.translate(x, y); c.scale(L.sc * sc, L.sc * sc);
  kxCut(c, 0, 0, w + 18, h + 18, { rot, lift: L.lift, a: L.a, sk: .6 }, (g) => {
    g.beginPath(); g.roundRect(-w / 2 - 8, -h / 2 - 8, w + 16, h + 16, 12); g.fillStyle = CG.sticker; g.fill();
    g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 5); g.fillStyle = col; g.fill(); e2Fibre(g, -w / 2, -h / 2, w, h, .4);
    cgCaps(g, text, 0, 0, { size, col: ink && ink !== '#F6F3EC' ? ink : CG.ink, track: .4 });
  });
  c.restore(); return w * sc;
}
function bfPlate(c, text, x, y, k = 1, o = {}) { return cgTape(c, text, x, y, k, { size: o.size || 48, rot: o.rot ?? -.01, sc: o.sc || 1, a: o.a ?? 1 }); }
/** A big figure: the number in heavy caps on a yellow block, its line under it smaller (col other than yellow: tape). */
function bfFigure(c, x, y, k, top, sub, o = {}) {
  const { size = 124, subSize = 36, rot = -.03, col = BF.amber, a = 1 } = o; if (k <= 0 || a <= 0) return;   // (o.a fades it out whole: k going down leaves an empty block)
  // (on tape, its line on a strip of its own under it: a line printed on the page sank under the pans; the creator,
  // 2026-12-06, "on paper not clearly visible")
  if (col !== BF.amber && col !== BF.gold) { const tc = col === BF.card ? CG.ink : col; cgTape(c, top, x, y - (sub ? subSize * .7 : 0), k, { size: size * .8, rot, col: tc, a }); if (sub) cgTape(c, sub, x + 8, y + size * .47, clamp(k * 2 - .8), { size: subSize, rot: -rot * 1.4, col: tc, a, seed: 7 }); return; }
  cgHi(c, sub ? [[top, size * .9], [sub, subSize]] : [[top, size * .9]], x, y, k, { size: size * .9, rot, a });
}
/** The balance (scenes 2 and 15) as the collage's other things: its pieces printed in ink dots with a die-cut edge
 *  (cg-bal-*, scripts/buffett2/stickers.mjs, each on its own canvas padded evenly, so the pieces meet where the photo's did). */
function bfBalance(c, x, y, s, th, o = {}) {
  const { a = 1, lift = 8 } = o, hook = (sd) => [sd * 330 * Math.cos(th) - 16 * Math.sin(th), sd * 330 * Math.sin(th) + 16 * Math.cos(th)], hl = hook(-1), hr = hook(1);
  const piece = (id, px, py, h, l) => { const src = _asset(id), ht = _asset('cg-' + id), ok = ht && ht.img && src && src.img; bfThing(c, ok ? 'cg-' + id : id, px, py, ok ? h * ht.h / src.h : h, { lift: l, a }); };
  if (a > 0) { c.save(); c.translate(x, y); c.scale(s, s);
    piece('bal-stand', 5, 279.5, 883, lift); piece('bal-pan-l', hl[0] + 10, hl[1] + 270, 540, lift - 1); piece('bal-pan-r', hr[0] + .5, hr[1] + 270, 540, lift - 1);
    c.save(); c.rotate(th); piece('bal-beam', -2, -4, 44, lift + 1); c.restore(); c.restore(); }
  return { hl, hr };
}
/** A price on a kraft tag on a string, ringed in yellow marker (style-3's 12.5¢ on the mill; munger's $7.50). */
function cgPriceTag(c, text, x, y, k, o = {}) {
  // (the creator, 2026-12-06, "make it as on ref": style-3's shipping tag: kraft card, the hole end's corners cut off, a
  // reinforced hole with a wire tie through it, the figure in the heavy condensed face, a yellow marker ring round it all)
  const { w = 260, h = 124, size = 72, rot = .06, ring = 1, a = 1, wire = true, to = null } = o; if (k <= 0 || a <= 0) return; const L = bfLand(k);   // (to: the page point the wire is tied to, e.g. the coin it prices)
  const ch = h * .3, hx = -w / 2 + h * .34, sc = L.sc, cr = Math.cos(rot), sr = Math.sin(rot), yy = y - L.lift * .4;
  const P = (px, py) => [x + (px * cr - py * sr) * sc, yy + (px * sr + py * cr) * sc];   // (a point on the tag, on the page)
  // the wire tie: from where it hangs, down into the hole (under the tag); its loop over the front is painted on the tag
  if (wire) { const [ax, ay] = P(hx, 0); c.save(); c.globalAlpha = L.a * a; c.lineCap = 'round';
    const tie = () => { c.beginPath(); c.moveTo(ax, ay); if (to) c.bezierCurveTo(ax - 26, ay - 34, to[0] - 18, to[1] + 30, to[0], to[1]); else c.bezierCurveTo(ax - 40, ay - 30, x - w / 2 - 50, y - 70, x - w / 2 - 92, y - 74); };
    tie(); c.strokeStyle = '#4A4A46'; c.lineWidth = 5; c.stroke(); tie(); c.strokeStyle = '#B9BAB4'; c.lineWidth = 2.2; c.stroke(); c.restore(); }
  c.save(); c.translate(x, yy); c.scale(sc, sc);
  kxCut(c, 0, 0, w + 10, h + 10, { rot, lift: L.lift + 6, a: L.a * a, sk: .6 }, (g) => {
    const tag = () => { g.beginPath(); g.moveTo(-w / 2, -h / 2 + ch); g.lineTo(-w / 2 + ch, -h / 2); g.lineTo(w / 2, -h / 2); g.lineTo(w / 2, h / 2); g.lineTo(-w / 2 + ch, h / 2); g.lineTo(-w / 2, h / 2 - ch); g.closePath(); };
    tag(); const gk = g.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); gk.addColorStop(0, '#D6C29A'); gk.addColorStop(.5, '#DDCBA6'); gk.addColorStop(1, '#CDB78C'); g.fillStyle = gk; g.fill();
    g.save(); tag(); g.clip();
    g.fillStyle = 'rgba(90,64,30,.16)'; for (let i = 0; i < 160; i++) g.fillRect(-w / 2 + w * hash(i, 81), -h / 2 + h * hash(i, 82), 1 + 3 * hash(i, 83), 1);   // (its fibres)
    tag(); g.lineWidth = 5; g.strokeStyle = 'rgba(120,92,50,.32)'; g.stroke();   // (a darker rim, the card's cut edge)
    g.restore();
    // the hole, reinforced: a paler ring of card round it
    g.beginPath(); g.arc(hx, 0, 15, 0, Math.PI * 2); g.fillStyle = '#E8DBBD'; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(110,84,46,.55)'; g.stroke();
    g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(hx, 0, 7.5, 0, Math.PI * 2); g.fill(); g.restore();
    // the wire's loop over the front: out of the hole, round the cut corner
    if (wire) { g.lineCap = 'round'; const loop = () => { g.beginPath(); g.moveTo(hx - 3, -5); g.bezierCurveTo(hx - 14, -26, -w / 2 + 4, -h / 2 + ch - 4, -w / 2 - 6, -h / 2 + ch - 16); };
      loop(); g.strokeStyle = '#4A4A46'; g.lineWidth = 5; g.stroke(); loop(); g.strokeStyle = '#C4C5BF'; g.lineWidth = 2.2; g.stroke(); }
    cgCaps(g, text, hx + 22 + (w / 2 - hx - 22) / 2, 2, { size, col: CG.ink, track: 0 });
  });
  c.restore();
  if (ring > 0) cgRing(c, x + 6, y, w * .62, h * .8, clamp((k - .2) / .55) * ring, { lw: 10, seed: 17, a, rot: -.12 });
}

// ── the float tank, as the references draw the FLOAT POOL ──
/** pts with each corner rounded to radius R (a dense polyline, so it can be cut by length with cgPart). */
function cgRound(pts, R = 40) {
  if (pts.length < 3 || R <= 0) return pts.map(p => [p[0], p[1]]); const out = [[pts[0][0], pts[0][1]]];
  for (let i = 1; i + 1 < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], [cx2, cy2] = pts[i + 1], l1 = Math.hypot(bx - ax, by - ay), l2 = Math.hypot(cx2 - bx, cy2 - by);
    if (l1 < 1 || l2 < 1) continue; const r = Math.min(R, l1 * .5, l2 * .5), u1 = [(bx - ax) / l1, (by - ay) / l1], u2 = [(cx2 - bx) / l2, (cy2 - by) / l2];
    const p0 = [bx - u1[0] * r, by - u1[1] * r], p1 = [bx + u2[0] * r, by + u2[1] * r];
    for (let j = 0; j <= 10; j++) { const t = j / 10, m = 1 - t; out.push([m * m * p0[0] + 2 * m * t * bx + t * t * p1[0], m * m * p0[1] + 2 * m * t * by + t * t * p1[1]]); }
  }
  out.push([pts[pts.length - 1][0], pts[pts.length - 1][1]]); return out;
}
const CG_ROUTE = { green: { band: '#305F42', edge: '#22442F', pin: 'rgba(232,228,200,.62)' }, yellow: { band: '#F2EF19', edge: '#C9C41A', pin: 'rgba(255,252,214,.85)' } };
/**
 * The references' arrows and pipes (style-2's FLOAT fan, style-4's pipes): broad flat bands with a white die-cut edge, a
 * thin pale line inside each side, round corners, a broad head. routes: [{ pts, k (drawn on by length), head (true),
 * ghost (0…1: the way not taken, pale) }], all one die-cut, so where they meet they join (a pipe that splits). o: w (the
 * band), col 'green' | 'yellow', R (corner radius), lift, a, open (px at each route's start with no edge: where it leaves
 * a drum, it joins it), grain.
 */
function cgRoutes(c, routes, o = {}) {
  const { w = 40, col = 'green', R = w * 1.15, lift = 8, a = 1, open = 0, edge = 9, sk = .55 } = o, P = CG_ROUTE[col] || CG_ROUTE.green; if (a <= 0) return;
  const live = routes.map((r) => { const pts = cgRound(r.pts, r.R ?? R), k = clamp(r.k ?? 1); if (k <= 0) return null; const part = cgPart(pts, k); if (part.length < 2) return null; return { ...r, pts: part, full: pts, hs: r.head === false ? 0 : clamp(k / .12) /* (the head leads the band as it grows) */ }; }).filter(Boolean); if (!live.length) return;
  const all = live.flatMap(r => r.full), HW = w * 1.2, x0 = Math.min(...all.map(p => p[0])) - HW - edge * 2, x1 = Math.max(...all.map(p => p[0])) + HW * 2 + edge * 2, y0 = Math.min(...all.map(p => p[1])) - HW - edge * 2, y1 = Math.max(...all.map(p => p[1])) + HW + edge * 2, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  kxCut(c, cx, cy, x1 - x0, y1 - y0, { lift, a, sk, cover: 0 }, (g) => {
    const path = (p, from = 0) => { g.beginPath(); let s = 0, on = false; for (let i = 0; i < p.length; i++) { if (i) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (s < from) continue; if (!on) { g.moveTo(p[i][0] - cx, p[i][1] - cy); on = true; } else g.lineTo(p[i][0] - cx, p[i][1] - cy); } };
    const head = (r, grow, fill, stroke) => { if (r.hs <= 0) return; const p = r.pts, b = p[p.length - 1], q = p[Math.max(0, p.length - 4)], an = Math.atan2(b[1] - q[1], b[0] - q[0]), sc = .35 + .65 * bfOut(r.hs), L = (w * 1.45 + grow) * sc, W = (w * 1.2 + grow) * sc; g.save(); g.translate(b[0] - cx, b[1] - cy); g.rotate(an); g.beginPath(); g.moveTo(L, 0); g.lineTo(-grow * .4, -W); g.lineTo(-grow * .4, W); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.stroke(); } g.restore(); };
    const ga = (r) => 1 - .62 * clamp(r.ghost || 0);
    g.lineJoin = 'round'; g.lineCap = 'butt';
    // the white edge of every band first, so they join; then the bands; then the pale line inside each side
    live.forEach(r => { g.globalAlpha = ga(r); path(r.pts, open); g.lineWidth = w + edge * 2; g.strokeStyle = CG.sticker; g.stroke(); head(r, edge * 1.6, CG.sticker); });
    live.forEach(r => { g.globalAlpha = ga(r); path(r.pts); g.lineWidth = w; g.strokeStyle = P.edge; g.stroke(); path(r.pts); g.lineWidth = w - 3; g.strokeStyle = P.band; g.stroke(); head(r, 0, P.band); });
    live.forEach(r => { g.globalAlpha = ga(r); path(r.pts, open + 4); g.lineWidth = w - 11; g.strokeStyle = P.pin; g.stroke(); path(r.pts, open); g.lineWidth = w - 15; g.strokeStyle = P.band; g.stroke(); g.lineWidth = 2.2; head(r, -7, null, P.pin); head(r, -9.5, P.band); });
    g.globalAlpha = 1;
    // (a print's grain on the colour)
    g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = col === 'yellow' ? 'rgba(120,110,10,.10)' : 'rgba(10,24,14,.13)'; for (let i = 0; i < 1400; i++) g.fillRect(x0 - cx + (x1 - x0) * hash(i, 91), y0 - cy + (y1 - y0) * hash(i, 92), 1.6, 1.6); g.restore();
  });
}
/** One route (see cgRoutes). */
function cgRoute(c, pts, k, o = {}) { cgRoutes(c, [{ pts, k, head: o.head ?? true, ghost: o.ghost }], o); }
/** Where d px along a route's rounded path is: [x, y, its heading] (null past either end). */
function cgAlong(pts, d, R = 46) {
  const p = cgRound(pts, R); if (d < 0) return null; let s = d;
  for (let i = 0; i + 1 < p.length; i++) { const [x0, y0] = p[i], [x1, y1] = p[i + 1], l = Math.hypot(x1 - x0, y1 - y0); if (s <= l) return [x0 + (x1 - x0) * s / Math.max(l, 1e-6), y0 + (y1 - y0) * s / Math.max(l, 1e-6), Math.atan2(y1 - y0, x1 - x0)]; s -= l; }
  return null;
}
const cgLen = (pts, R = 46) => { const p = cgRound(pts, R); return p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0); };
// ── the float tank, as the references draw the FLOAT POOL ──
/** A pipe along pts (page pixels), r thick: the references' band, no head (the drum's drain, the ways). */
function cgPipe(c, pts, r, k = 1, o = {}) {
  const { lift = 10, a = 1, ghost = 0, open = 0 } = o; if (k <= 0 || a <= 0 || pts.length < 2) return;
  cgRoutes(c, [{ pts, k: 1, head: false, ghost }], { w: r * 2, lift, a: a * clamp(k * 4), R: r * 1.6, open });
}
/** A torn scrap of the drum, s across: green paper with its white torn edge (the burst's debris). */
function cgShard(c, x, y, s, rot, o = {}) {
  const { a = 1, lift = 14, seed = 1 } = o; if (a <= 0) return;
  kxCut(c, x, y, s * 1.5, s * 1.5, { rot, lift, a, sk: .55 }, (g) => {
    const n = 7, path = (k) => { g.beginPath(); for (let i = 0; i < n; i++) { const an = Math.PI * 2 * i / n + hash(seed, i) * .5, r = s * .5 * k * (.55 + .45 * hash(seed, i + 9)); g.lineTo(Math.cos(an) * r, Math.sin(an) * r * .8); } g.closePath(); };
    path(1.12); g.fillStyle = CG.sticker; g.fill(); path(.92); g.fillStyle = CG.green; g.fill();
  });
}
/** A band's path in g along p (its rounded points); ext px on past its end, along an (its heading). */
function tkBand(g, p, ext = 0, an = 0) { g.beginPath(); g.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) g.lineTo(p[i][0], p[i][1]); if (ext) { const b = p[p.length - 1]; g.lineTo(b[0] + Math.cos(an) * ext, b[1] + Math.sin(an) * ext); } }
const tkHeading = (p) => { const b = p[p.length - 1], q = p[Math.max(0, p.length - 4)]; return Math.atan2(b[1] - q[1], b[0] - q[0]); };
/** A band's head at its end in g (style-2's broad arrowhead), w the band, grown by grow (its white edge); r.hs its size. */
function tkHead(g, r, w, grow, fill, stroke, lw = 4.5) { if (r.hs <= 0) return; const p = r.pts, b = p[p.length - 1], an = tkHeading(p), sc = .35 + .65 * bfOut(r.hs), L = (w * 1.45 + grow) * sc, W = (w * 1.2 + grow) * sc; g.save(); g.translate(b[0], b[1]); g.rotate(an); g.beginPath(); g.moveTo(L, 0); g.lineTo(-grow * .4, -W); g.lineTo(-grow * .4, W); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.lineWidth = lw; g.lineJoin = 'round'; g.strokeStyle = stroke; g.stroke(); } g.restore(); }
/** The drum's print as a pattern (its stipple, 6 px apart, rows staggered), drawn at 4× and scaled down so it stays crisp. */
let __tkDots = null;
function tkDots(g) { if (!__tkDots) { const cv = _cv(24, 48), d = cv.getContext('2d'); d.fillStyle = 'rgba(14,34,22,.5)'; for (const [px, py] of [[6, 6], [18, 30]]) { d.beginPath(); d.arc(px, py, 2.9, 0, Math.PI * 2); d.fill(); } __tkDots = cv; } const pt = g.createPattern(__tkDots, 'repeat'); pt.setTransform(new DOMMatrix().scale(.25)); return pt; }
function bfTank(c, x, y, w, h, o = {}) {
  const { a = 1, level = .6, tap = 0, drain = 0, inF = 0, outF = 0, plate = '', plate2 = '', plateK = 0, turn = 0, logo = null, logoK = 0, lift = 12, wave = 0, plus = 0, pour = 0, heap = 0, plateX = 0, pourDx = 0, spread = 3, fallH = 470, tear = 0, tearT = 0, ways = null, waysW = 56, waysR = 70 } = o; if (a <= 0) return;
  const ry = Math.min(h * .1, w * .13), top = -h / 2 + ry, bot = h / 2 - ry, lv = clamp(level), wy = bot - (bot - top - ry * .6) * lv;   // (the drum's local coordinates; wy the money's surface)
  const tapX = x - w * .12, tapY = y + top - fallH, cr = Math.max(24, w * .062);
  // the drain under the drum's right foot; the tap above its mouth
  // (the drain: style-2's FLOAT POOL pipe, out of its lower right, along and down; it leaves from inside the drum's edge)
  // (no tap: the creator, 2026-12-05, "i dont like this income tap visuals": money pours into its mouth from above)
  // the drain, one die-cut piece with the drum (style-2's FLOAT POOL): out of the wall just above its foot, along, then
  // down; drum and pipe share one white edge and one green, no seam at the wall (the creator, 2026-12-06: "not what i
  // asked", on the separate band laid over the drum; 2026-12-06 again, "still not fully matching": its sizes measured off
  // the reference against the drum's width: the pipe 3.9% thick, its outer edge 24.5% out from the wall, the leg 10.2%
  // down past it, the pipe's middle 4.9% above the foot; drum and pipe one cut, one shadow, one flat green)
  const dL = bfOut(clamp(drain)), dr = Math.max(9, w * .0195), dyc = bot - w * .049, dx0 = w / 2 - dr * 1.6, ru = clamp(dL / .6), dn = clamp((dL - .6) / .4);
  const dx1 = w / 2 + w * .245 * ru, dyb = dyc + dr + w * .103 * dn, dR = Math.min(dr * 1.7, Math.max(1, dx1 - dx0 - 2)), dRi = Math.min(dr * .6, Math.max(0, dyb - dyc - dr));   // (dRi: the leg's inner corner, softly round as the reference's)
  const drainP = (g) => { g.beginPath(); g.moveTo(dx0, dyc - dr); g.lineTo(dx1 - dR, dyc - dr); g.arcTo(dx1, dyc - dr, dx1, dyc - dr + dR, dR); g.lineTo(dx1, Math.max(dyb, dyc - dr + dR)); g.lineTo(dx1 - 2 * dr, Math.max(dyb, dyc - dr + dR)); g.arcTo(dx1 - 2 * dr, dyc + dr, dx0, dyc + dr, dRi); g.lineTo(dx0, dyc + dr); g.closePath(); };
  const sil = (g) => { g.beginPath(); g.moveTo(-w / 2, top); g.lineTo(-w / 2, bot); g.ellipse(0, bot, w / 2, ry, 0, Math.PI, 0, true); g.lineTo(w / 2, top); g.ellipse(0, top, w / 2, ry, 0, 0, Math.PI, true); g.closePath(); };
  // (o.tear: the bottom blown out, loaded-gun; the drum splits along a jagged tear near its foot: the base drops away
  // and falls, the money gushes out of the open bottom, bills, coins and scraps of the drum flung out; o.tearT seconds
  // since the burst; the creator, 2026-12-05: "refine animation for higher fidelity")
  const tyL = bot - (bot - top) * .12, TP = []; for (let i = 0, n = Math.ceil((w + 26) / 16); i <= n; i++) TP.push([-w / 2 - 13 + (w + 26) * i / n, tyL + (hash(i, 71) - .5) * 22 + (i % 2 ? 7 : -7)]);
  const tearPath = (g, side) => { g.beginPath(); g.moveTo(-w / 2 - 60, TP[0][1]); TP.forEach(p => g.lineTo(p[0], p[1])); g.lineTo(w / 2 + 60, TP[TP.length - 1][1]); if (side) { const yy = side > 0 ? -h / 2 - 80 : h / 2 + 80; g.lineTo(w / 2 + 60, yy); g.lineTo(-w / 2 - 60, yy); g.closePath(); } };
  const paint = (g, side) => {
    if (side) { g.save(); tearPath(g, side); g.clip(); }
    sil(g); g.lineWidth = 26; g.lineJoin = 'round'; g.strokeStyle = CG.sticker; g.stroke();
    sil(g); g.fillStyle = CG.green; g.fill();
    g.save(); sil(g); g.clip();
    // the inside wall above the money: pale cream, a touch darker under the far rim
    const gi = g.createLinearGradient(0, top - ry, 0, wy); gi.addColorStop(0, '#E2DDC6'); gi.addColorStop(.35, '#F1ECD9'); gi.addColorStop(1, '#F3EEDC'); g.fillStyle = gi; g.fillRect(-w / 2, top - ry, w, wy - top + ry + w * .12);   // (down past the scallops' dips)
    // the money: deep green below a scalloped surface (the drum's body is the same green)
    const n = Math.max(4, Math.round(w / 130)), sw = w / n, money = () => { g.beginPath(); g.moveTo(-w / 2, h / 2 + 4); g.lineTo(-w / 2, wy); for (let i = 0; i < n; i++) { const x0 = -w / 2 + i * sw, dy = Math.sin(i * 1.3 + wave * 6) * 3; g.quadraticCurveTo(x0 + sw / 2, wy + sw * .4 + dy, x0 + sw, wy); } g.lineTo(w / 2, h / 2 + 4); g.closePath(); };
    money(); g.fillStyle = CG.green; g.fill(); money(); g.clip();
    // its print: a fine, even stipple over the green (the references' drum is flat green with a grain; no heavier sides,
    // which left a darker band at the drain's mouth)
    let sd = 7 + Math.round(w); const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    g.fillStyle = 'rgba(14,34,22,.5)'; for (let yy = wy + 4; yy < h / 2; yy += 6) for (let xx = -w / 2 + ((yy / 6) % 2) * 3; xx < w / 2; xx += 6) { const r = .55 + .35 * rnd(); g.beginPath(); g.arc(xx + rnd() * 1.5, yy + rnd() * 1.5, r, 0, Math.PI * 2); g.fill(); }
    g.restore();
    // the drum's outline and its mouth
    sil(g); g.lineWidth = 4.5; g.strokeStyle = CG.greenDeep; g.stroke();
    g.beginPath(); g.ellipse(0, top, w / 2, ry, 0, 0, Math.PI); g.lineWidth = 3.5; g.stroke();
    // the torn edge: the paper's white core along the tear, a fine shade inside it
    if (side) { g.restore(); g.save(); tearPath(g, side); g.clip(); g.beginPath(); g.rect(-w / 2 - 14, -h / 2 - 40, w + 28, h + 80); g.clip(); tearPath(g, 0); g.lineJoin = 'miter'; g.lineWidth = 15; g.strokeStyle = CG.sticker; g.stroke(); g.restore(); }
  };
  const GH = 380, tu = bfOut(clamp(tear)), flowY = (tyL - wy) / Math.max(1, (tyL - top) * .55), flow = tear > 0 ? clamp(flowY) : 0;
  if (tear > 0) {
    // the gush: the money pouring out of the open bottom, a green paper tongue down off the page, thinning as it empties
    const gx0 = x, gy0 = y + tyL + GH / 2 - 14, drop = GH * 1.05 * clamp(-flowY * 6), ga = drop < GH ? a * clamp(tear * 5) : 0;   // (once it is empty the stream's tail falls away: it never fades)
    if (ga > 0) kxCut(c, gx0, gy0, w * 1.3, GH, { lift: lift - 2, a: ga, sk: .5 }, (g) => {
      const hw0 = (w / 2 - 12) * (.3 + .7 * Math.max(flow, .15)), path = () => { g.beginPath(); const N = 24; for (let i = 0; i <= N; i++) { const s2 = i / N, yy = -GH / 2 + drop + (GH - drop) * s2, hw = hw0 * (1 - .32 * s2) + Math.sin(s2 * 9 + tearT * 13) * 6 * s2; g.lineTo(-hw, yy); } for (let i = N; i >= 0; i--) { const s2 = i / N, yy = -GH / 2 + drop + (GH - drop) * s2, hw = hw0 * (1 - .32 * s2) + Math.sin(s2 * 8 + tearT * 11 + 2) * 6 * s2; g.lineTo(hw, yy); } if (drop > 0) g.quadraticCurveTo(0, -GH / 2 + drop - hw0 * .7, -hw0, -GH / 2 + drop); g.closePath(); };
      path(); g.lineWidth = 22; g.lineJoin = 'round'; g.strokeStyle = CG.sticker; g.stroke(); path(); g.fillStyle = CG.green; g.fill();
      g.save(); path(); g.clip();
      g.fillStyle = 'rgba(14,34,22,.45)'; for (let yy = -GH / 2; yy < GH / 2; yy += 6) for (let xx = -hw0; xx < hw0; xx += 6) { g.beginPath(); g.arc(xx + ((yy / 6) % 2) * 3, yy, .7, 0, Math.PI * 2); g.fill(); }
      // its rush: pale streaks running down
      g.strokeStyle = 'rgba(236,240,222,.32)'; g.lineCap = 'round'; for (let i = 0; i < 9; i++) { const xx = (hash(i, 61) - .5) * hw0 * 1.6, L2 = 40 + 70 * hash(i, 62), y0 = -GH / 2 + ((tearT * (520 + 200 * hash(i, 63)) + hash(i, 64) * GH) % (GH + L2)) - L2; g.lineWidth = 3 + 3 * hash(i, 65); g.beginPath(); g.moveTo(xx, y0); g.lineTo(xx * .97, y0 + L2); g.stroke(); }
      g.restore();
    });
    // the drum above the tear, then its base dropping away (it turns as it falls, off the page)
    kxCut(c, x, y, w + 34, h + 34, { lift, a, sk: .6 }, (g) => paint(g, 1));
    const pc = (tyL + h / 2 + 17) / 2, Hb = h / 2 + 17 - tyL + 40, t2 = Math.max(0, tearT - .1), ddy = 30 * tu + 1500 * t2 * t2 / 2, ddx = 30 * tu + 60 * t2, rot = .14 * tu + .5 * t2;
    if (y + pc + ddy < 1200) kxCut(c, x + ddx, y + pc + ddy, w + 34, Hb, { lift: lift + 4 + 12 * tu, a, rot, sk: .6 }, (g) => { g.translate(0, -pc); paint(g, -1); });
  } else {
    // the drum and its drain: one die-cut piece, one cut, one shadow (a second cut for the pipe threw its shade back
    // over the drum's wall, a dark seam at the mouth); the cut covers the ink under its outline only, so the ledger's
    // lines run right up to the white edge
    // the ways out of its side (half-the-trick's bands to the targets, o.ways [{ pts (page), k }]): drawn in the drum's
    // own cut, as the drain is, so they leave it as one die-cut piece (the creator, 2026-12-06: "make it same fidelity as
    // pipe going out of tank")
    const WY = (ways || []).map(r => { const full = cgRound(r.pts.map(p => [p[0] - x, p[1] - y]), r.R ?? waysR), kk = clamp(r.k ?? 1); return { full, pts: kk > 0 ? cgPart(full, kk) : [], hs: r.head === false ? 0 : clamp(kk / .12) }; }), wl = WY.filter(r => r.pts.length >= 2);
    const ext = dL > 0; let xL = -w / 2 - 17, xR = ext ? Math.max(w / 2 + 17, w / 2 + w * .245 + 16) : w / 2 + 17, yT = -h / 2 - 17, yB = ext ? Math.max(h / 2 + 17, dyc + dr + w * .103 + 16) : h / 2 + 17;
    if (WY.length) { const all = WY.flatMap(r => r.full), HW = waysW * 1.2 + 34; xR = Math.max(xR, Math.max(...all.map(p => p[0])) + HW * 1.6); yT = Math.min(yT, Math.min(...all.map(p => p[1])) - HW); yB = Math.max(yB, Math.max(...all.map(p => p[1])) + HW); }
    const cx = (xL + xR) / 2, cy = (yT + yB) / 2, yb = Math.max(dyb, dyc - dr + dR);
    kxCut(c, x + cx, y + cy, xR - xL, yB - yT, { lift, a, sk: .6, outline: (g0) => { g0.translate(-cx, -cy); g0.lineWidth = 26; g0.lineJoin = 'round'; sil(g0); g0.fill(); g0.stroke(); if (ext) { drainP(g0); g0.fill(); g0.stroke(); } wl.forEach(r => { tkBand(g0, r.pts); g0.lineWidth = waysW + 26; g0.stroke(); tkHead(g0, r, waysW, 21, '#000'); }); g0.beginPath(); } }, (g) => {
      g.translate(-cx, -cy); paint(g, 0);
      // the pipe: its white edge outside the wall, its green over the wall's own edge at the mouth (open), then the
      // drum's own stipple carried on into it, on the same lattice
      if (ext) {
        g.save(); g.beginPath(); g.rect(w / 2 + 2, -h, w, h * 2); g.clip(); drainP(g); g.lineWidth = 26; g.lineJoin = 'round'; g.strokeStyle = CG.sticker; g.stroke(); g.restore();
        g.save(); g.beginPath(); g.rect(w / 2 - 2.5, -h, w, h * 2); g.clip(); drainP(g); g.fillStyle = CG.green; g.fill(); drainP(g); g.clip();
        let sd2 = 11; const rnd2 = () => (sd2 = (sd2 * 16807) % 2147483647) / 2147483647;
        g.fillStyle = 'rgba(14,34,22,.5)'; for (let yy = wy + 4 + 6 * Math.max(0, Math.ceil((dyc - dr - 6 - wy - 4) / 6)); yy < yb + 4; yy += 6) { const x00 = -w / 2 + ((yy / 6) % 2) * 3; for (let xx = x00 + 6 * Math.ceil((w / 2 - 6 - x00) / 6); xx < dx1 + 4; xx += 6) { g.beginPath(); g.arc(xx + rnd2() * 1.5, yy + rnd2() * 1.5, .55 + .35 * rnd2(), 0, Math.PI * 2); g.fill(); } }
        g.restore();
        g.beginPath(); g.moveTo(w / 2 + 1, dyc - dr); g.lineTo(dx1 - dR, dyc - dr); g.arcTo(dx1, dyc - dr, dx1, dyc - dr + dR, dR); g.lineTo(dx1, yb); g.lineTo(dx1 - 2 * dr, yb); g.arcTo(dx1 - 2 * dr, dyc + dr, w / 2 + 1, dyc + dr, dRi); g.lineTo(w / 2 + 1, dyc + dr);
        g.lineWidth = 4.5; g.lineJoin = 'round'; g.strokeStyle = CG.greenDeep; g.stroke();
      }
      // the ways: the same white edge, dark outline (open at the wall), flat green and print as the drum, and a head
      if (wl.length) {
        const clipR = (x0) => { g.save(); g.beginPath(); g.rect(x0, -h * 3, w * 4, h * 6); g.clip(); };
        g.lineJoin = 'round'; g.lineCap = 'butt';
        clipR(w / 2 + 2); wl.forEach(r => { tkBand(g, r.pts); g.lineWidth = waysW + 26; g.strokeStyle = CG.sticker; g.stroke(); tkHead(g, r, waysW, 21, CG.sticker); }); g.restore();
        clipR(w / 2 + 1); wl.forEach(r => { tkBand(g, r.pts); g.lineWidth = waysW + 4.5; g.strokeStyle = CG.greenDeep; g.stroke(); tkHead(g, r, waysW, 0, CG.green, CG.greenDeep); }); g.restore();
        const pat = tkDots(g);
        clipR(w / 2 - 2.5); wl.forEach(r => { const an = tkHeading(r.pts), e = r.hs > 0 ? 6 : 0; tkBand(g, r.pts, e, an); g.lineWidth = waysW - 4.5; g.strokeStyle = CG.green; g.stroke(); tkBand(g, r.pts, e, an); g.strokeStyle = pat; g.stroke(); tkHead(g, r, waysW, -3, pat); }); g.restore();
      }
    });
  }
  if (tear > 0) {
    // flung out at the burst: bills, coins and torn scraps of the drum, in a fan; then a stream as long as it flows
    const oy = y + tyL, G = 1500;
    for (let i = 0; i < 24; i++) {
      const an = Math.PI * (.06 + .88 * hash(i, 81)), sp = 360 + 560 * hash(i, 82), t = tearT; if (t <= 0) break;
      const vx = Math.cos(an) * sp, vy = Math.sin(an) * sp * .35 - 380 * hash(i, 84), px = x + (hash(i, 83) - .5) * w * .7 + vx * (1 - Math.exp(-2.2 * t)) / 2.2, py = oy + vy * t + G * t * t / 2; if (py > 1080) continue;
      const rr = (hash(i, 85) - .5) * 9 * t + hash(i, 86) * 6;
      if (i % 4 === 0) cgCoin(c, px, py, cr * .9, { sq: .25 + .7 * Math.abs(Math.cos(rr * 1.3)), rot: rr, lift: lift + 18, a });
      else if (i % 4 === 1) cgShard(c, px, py, 26 + 22 * hash(i, 87), rr, { a, lift: lift + 18, seed: i });
      else bfBill(c, px, py, 92 + 30 * hash(i, 88), { rot: rr, back: i % 2 === 0, lift: lift + 18, a });
    }
    for (let j = 0; j < 70; j++) {
      const te = .08 + j * .045, t = tearT - te; if (t <= 0) break; const py = oy + 10 + 120 * t + G * t * t / 2; if (py > 1080) continue;
      if (py < oy + GH * 1.05 * clamp(-flowY * 6) - 20) continue;   // (they ride the stream down; none above its falling tail)
      const px = x + (hash(j, 91) - .5) * (w * .55) * (1 - .25 * t), rr = (hash(j, 93) - .5) * 6 * t + hash(j, 94) * 6;
      if (j % 3 === 0) cgCoin(c, px, py, cr * .85, { sq: .25 + .7 * Math.abs(Math.cos(rr * 1.4)), rot: rr, lift: lift + 10, a });
      else bfBill(c, px, py, 88 + 26 * hash(j, 95), { rot: rr, back: j % 2 === 1, lift: lift + 10, a });
    }
  }
  if (plus > 0) bfT(c, '+', x + w * .3, y + wy - 46, { size: 90, col: CG.green, a: clamp(plus * 2) });
  if (logo && logoK > 0) bfLogo(c, logo, x - w / 2 + 92, y - h / 2 + 70, 200, 96, logoK, { rot: -.03 });
  // premiums fall in as coins: from the tap into its mouth, or (o.pour) a tumbling stream from above the frame, down
  // its front onto the heap at its lower right, which grows as they land (o.heap: the coins already there)
  if (tap > 0) { const fall = y + wy - tapY + 40; const s0 = inF * 380, n0 = Math.floor(s0 / 170); for (let j = 0; j < 12; j++) { const i = n0 - j, d = s0 - i * 170; if (i < 0 || d > fall) break; const u = d / fall; cgCoin(c, tapX + Math.sin(i * 2.1 + u * 3) * (8 + 34 * u), tapY + 10 + d, cr, { rot: i * .9 + u * 2.4, tilt: i * 1.7 + u * 5, lift: lift + 4, a: a * clamp(tap * 3) * clamp(u * 10) * clamp((1 - u) * 7) }); } }
  // the heap lies inside the drum's front (the creator: "coins should not go outside pool, in all video")
  const hr = cr * 1.05, hx = Math.min(x + w * .26, x + w / 2 - 22 - hr * 3.1), hy = y + bot + ry * .3 - hr * .55;   // (style-2's heap: a tall mound in the lower right, against the wall)
  let landed = 0, stream = null;
  if (pour > 0) {
    const P0 = [hx - w * .24 - pourDx, y - h / 2 - 560], C1 = [hx - w * .14 - pourDx * .35, y - h / 2 + 30], P1 = [hx - hr * .1, hy - hr * 3.7], gap = cr * 1.9, len = 700, s0 = inF * 420, n0 = Math.floor(s0 / gap);
    const at = (u) => [(1 - u) * (1 - u) * P0[0] + 2 * u * (1 - u) * C1[0] + u * u * P1[0], (1 - u) * (1 - u) * P0[1] + 2 * u * (1 - u) * C1[1] + u * u * P1[1]];
    landed = Math.max(0, (s0 - len) / gap); stream = [];
    // (a loose tumble, not a column: each coin a little off the line, early or late, turning at its own rate)
    for (let jj = 0; jj < 12; jj++) { const i = n0 - jj, d = s0 - i * gap + (hash(i, 45) - .5) * gap * .55; if (i < 0) break; if (d > len || d < 0) continue; const u = d / len, pt = at(u); stream.push([pt[0] + (hash(i, 43) - .5) * cr * spread * (1 - .5 * u), pt[1] + (hash(i, 49) - .5) * cr * (spread - 3) * .8 * (1 - u), i, u]); }
  }
  if (heap > 0 || landed > 0) cgHeap(c, hx, hy, hr, Math.min(15, heap + landed), { lift: lift + 6, a, rows: [1, 2, 2, 3, 3, 4], dx: 1.12, dy: .66, bound: [x - w / 2 + 22, x + w / 2 - 22] });
  if (stream) stream.forEach(([px, py, i, u]) => cgCoin(c, px, py, cr, { rot: (hash(i, 41) - .5) * 1.6 + u * (hash(i, 46) - .5) * 3, sq: .24 + .62 * Math.abs(Math.cos(hash(i, 42) * 6 + u * (3 + 5 * hash(i, 47)))), lift: lift + 3, a: pour * clamp(u * 40 + .2) }));   // (a close shadow: comment 1)
  // the plate (over the falling coins, a tape on the drum's front): one tape a line (a '\n' splits it, like the references' FLOAT / POOL); it turns over to plate2
  if (plate && plateK > 0) { const tu = clamp(turn), sy = Math.abs(Math.cos(tu * Math.PI)), ln = (tu < .5 ? plate : plate2).split('\n'), sz = tu < .5 ? Math.min(66, w * .09) : Math.min(132, w * .19); c.save(); c.translate(x + plateX, y + h * .1); c.scale(1, Math.max(.04, sy)); ln.forEach((t, i) => cgTape(c, t, 0, (i - (ln.length - 1) / 2) * sz * 1.42, plateK, { size: sz, lift: lift + 4, rot: i % 2 ? .012 : -.018, seed: 31 + i })); c.restore(); }
  // claims leave as bills
  const lenOut = 210; if (drain > .9) { const s1 = outF * 300, n1 = Math.floor(s1 / 130); for (let j = 0; j < 8; j++) { const i = n1 - j, d = s1 - i * 130; if (i < 0 || d > lenOut) break; const u = d / lenOut; bfBill(c, x + dx1 - dr + 50 * u, y + dyb - 20 + lenOut * u, Math.max(64, dr * 7), { rot: 1.45 + u * .5 + (hash(i, 48) - .5) * .3, back: i % 2 === 1, lift: lift + 6, a: clamp(u * 8) * clamp((1 - u) * 4) }); } }
}

// his outline as a die-cut hole in the page (the art director, 2026-12-06: the flat cream shape read as a missing
// picture): a white cut edge, the sheet below a shade darker, the lip's shadow along its upper left
const __cgHole = new Map();
function bfOutline(c, id, x, y, h, a = 1) {
  const it = _asset(id); if (a <= 0 || !it || !it.img) return; const w = h * it.w / it.h, P = 24, key = id + '|' + Math.round(h);
  let cv = __cgHole.get(key);
  if (!cv) {
    const W = Math.round(w) + P * 2, H = Math.round(h) + P * 2, e = 6;
    const sil = _cv(W, H), sg = sil.getContext('2d'); sg.drawImage(it.img, P, P, w, h); sg.globalCompositeOperation = 'source-in'; sg.fillStyle = '#000'; sg.fillRect(0, 0, W, H);
    const rim = _cv(W, H), rg = rim.getContext('2d'); for (let i = 0; i < 20; i++) { const an = i / 20 * Math.PI * 2; rg.drawImage(sil, Math.cos(an) * e, Math.sin(an) * e); } rg.globalCompositeOperation = 'source-in'; rg.fillStyle = '#FBF8F0'; rg.fillRect(0, 0, W, H);
    const inv = _cv(W, H), ig = inv.getContext('2d'); ig.fillStyle = '#000'; ig.fillRect(0, 0, W, H); ig.globalCompositeOperation = 'destination-out'; ig.drawImage(sil, 0, 0);
    const hole = _cv(W, H), hg = hole.getContext('2d'); hg.drawImage(sil, 0, 0); hg.globalCompositeOperation = 'source-in'; hg.fillStyle = '#DCD3BE'; hg.fillRect(0, 0, W, H);
    hg.globalCompositeOperation = 'source-atop'; hg.globalAlpha = .42; hg.filter = 'blur(7px)'; hg.drawImage(inv, 9, 9); hg.filter = 'none'; hg.globalAlpha = 1;
    cv = _cv(W, H); const g = cv.getContext('2d'); g.drawImage(rim, 0, 0); g.drawImage(hole, 0, 0);
    __cgHole.set(key, cv);
  }
  c.save(); c.globalAlpha *= clamp(a / .78); c.drawImage(cv, x - w / 2 - P, y - h / 2 - P); c.restore();
}

// the quarter (and its halves) cut round its rim, a white die-cut edge round the rim and along the saw cut (the art
// director, 2026-12-06: the square photo's dark corner showed above the cut, and the cut had no edge)
function bfQuarter(c, x, y, r, o = {}) {
  const { a = 1, lift = 8, cut = 0, keep = false, rot = 0 } = o; const it = _asset('coin-quarter'); if (a <= 0 || !it || !it.img) return;
  const e = Math.max(4, r * .045), R = r * .99 + e, u = bfOut(cut);
  const face = (g, side) => {
    g.save(); g.beginPath(); if (side < 0) g.rect(-R - 2, -R - 2, R + 2 + e, R * 2 + 4); else if (side > 0) g.rect(-e, -R - 2, R + 2 + e, R * 2 + 4); else g.rect(-R - 2, -R - 2, R * 2 + 4, R * 2 + 4); g.clip();
    g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fillStyle = CG.sticker; g.fill(); g.restore();
    g.save(); g.beginPath(); if (side < 0) g.rect(-r, -r, r, r * 2); else if (side > 0) g.rect(0, -r, r, r * 2); else g.rect(-r, -r, r * 2, r * 2); g.clip();
    g.beginPath(); g.arc(0, 0, r * .99, 0, Math.PI * 2); g.clip(); g.drawImage(it.img, -r, -r, r * 2, r * 2); g.restore();
  };
  const S = R * 2 + 8, half = (side, dx, dy, al, turn) => kxCut(c, x + dx, y + dy, S, S, { rot: rot + turn, lift: lift + (side > 0 ? 10 * u * (1 - u) : 0), a: a * al, sk: .6 }, (g) => face(g, side));
  if (cut <= 0 && !keep) { kxCut(c, x, y, S, S, { rot, lift, a, sk: .6 }, (g) => face(g, 0)); return; }
  half(-1, -r * .07 * u, 0, 1, 0); if (!keep) half(1, r * .5 * u, r * .34 * u, 1 - .55 * u, .16 * u);
}
