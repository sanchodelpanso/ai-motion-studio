// Episode 2's own stuff on the series' desk (scripts/sff3d/desk3d.js), in the collage style the series plays: cut pieces of
// construction paper, warm stone strips that stand anywhere, a wooden rule with any marks, tiles by the thousand, a strip
// of gel, dimension lines. Data: the Nasdaq's months, the S&P's years. Everything here starts with e2 / E2.
const E2 = {
  ink: '#1C1A18', soft: '#4A443B', cobalt: '#2450A6', crimson: '#B4233A', cream: '#F8F5EC',   // soft: episode 1's inkSoft
  blue: '#2450A6', red: '#AC243C',                                     // cut paper: the average and the two blocks; the loss
  pale: '#9DB3DA', paleEdge: '#7FA0E8', palePaper: '#D5DFEA', pinkPaper: '#F7F1E2',   // a gain; the index cards (all of them episode 1's own colours: no new shades, the creator 2026-12-02)
  stone: ['#C4AE92', '#BBA486', '#CDB99E'],                               // episode 1's own strips (KX.kraft): warm stone
  grid: 'rgba(92,84,66,.26)', gridHard: 'rgba(80,72,56,.5)',
};
const e2Out = (v) => 1 - Math.pow(1 - clamp(v), 3);
const e2IO = (v) => { v = clamp(v); return v < .5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2; };
const e2Back = (v) => { v = clamp(v); const s = 1.3; return 1 + (s + 1) * Math.pow(v - 1, 3) + s * Math.pow(v - 1, 2); };
/** Seg: how far v has come between a and b, 0…1. */
const e2Seg = (v, a, b) => clamp((v - a) / (b - a));
// two signs the hand lacks
Object.assign(_HANDX, { '÷': [470, [[[70, 250], [400, 250]], [[232, 428], [238, 432]], [[232, 72], [238, 76]]]], '²': [400, [[[150, 600], [220, 670], [305, 630], [285, 540], [160, 410]], [[160, 410], [345, 416]]]], '½': [520, [[[60, 520], [130, 600]], [[130, 600], [130, 330]], [[60, 120], [430, 560]], [[300, 190], [390, 240], [400, 150], [290, 10]], [[290, 10], [430, 14]]]], '¢': [430, [[[350, 340], [250, 400], [130, 330], [110, 180], [200, 80], [350, 130]], [[225, 480], [225, 0]]]] });

// ── type ──
/** e2T(c, text, x, y, {size, w, col, align, a, font 'sans' | 'serif', track, it, rise}): a line of type, centred on y. */
function e2T(c, text, x, y, o = {}) {
  const { size = 40, w = 500, col = E2.ink, align = 'center', a = 1, font = 'sans', track = 0, it = false, rise = 0, rot = 0 } = o; if (a <= 0) return;
  c.save(); c.globalAlpha *= clamp(a); c.translate(x, y + rise * (1 - clamp(a))); if (rot) c.rotate(rot); c.font = (it ? 'italic ' : '') + (font === 'serif' ? SERIF(size, w) : SANS(size, w)); c.fillStyle = col; c.textAlign = align; c.textBaseline = 'middle';
  try { c.letterSpacing = track + 'px'; } catch (e) {} c.fillText(String(text), 0, 0); try { c.letterSpacing = '0px'; } catch (e) {} c.restore();
}
function e2W(c, text, size, w = 500, font = 'sans', track = 0) { c.save(); c.font = font === 'serif' ? SERIF(size, w) : SANS(size, w); try { c.letterSpacing = track + 'px'; } catch (e) {} const r = c.measureText(String(text)).width; try { c.letterSpacing = '0px'; } catch (e) {} c.restore(); return r; }
/** e2Run(c, [[text, {col, w, size…}]…], x, y, o): pieces of one line set after each other, centred (or from x) as a whole; o.k 0…n shows them one by one. */
function e2Run(c, list, x, y, o = {}) {
  const { size = 40, w = 500, gap = 0, align = 'center', k = list.length, a = 1, font = 'sans' } = o; if (a <= 0) return;
  const ws = list.map(([t, q]) => e2W(c, t, q?.size ?? size, q?.w ?? w, q?.font ?? font)), tot = ws.reduce((n, v) => n + v, 0) + gap * (list.length - 1); let xx = align === 'center' ? x - tot / 2 : align === 'right' ? x - tot : x;
  list.forEach(([t, q], i) => { const kk = clamp(k - i); if (kk > 0) e2T(c, t, xx, y, { size, w, font, ...q, align: 'left', a: a * kk, rise: 10 }); xx += ws[i] + gap; });
  return tot;
}
/** A heading in the collage's heavy serif. */
function e2Head(c, text, a, o = {}) { kxHead(c, text, o.y ?? 92, a, o.sub, { size: o.size ?? 78, x: o.x, col: o.col }); }

// ── paper ──
/** A sheet's fibres over what is painted (a neutral picture, multiplied). */
function e2Fibre(g, x, y, w, h, a = .8, k = 1.4, sc = .85) { kxStuff(g, 'cl-kraft', x, y, w, h, a, k, sc); }
/** Its worn edges: lit towards the sun (upper right), dark away from it. */
function e2Edge(g, w, h, k = 1, lw = 2) {
  g.save(); g.lineWidth = lw; g.lineCap = 'butt';
  g.strokeStyle = 'rgba(255,250,236,' + (.42 * k) + ')'; g.beginPath(); g.moveTo(-w / 2, -h / 2 + lw / 2); g.lineTo(w / 2 - lw / 2, -h / 2 + lw / 2); g.lineTo(w / 2 - lw / 2, h / 2); g.stroke();
  g.strokeStyle = 'rgba(30,22,10,' + (.34 * k) + ')'; g.beginPath(); g.moveTo(-w / 2 + lw / 2, -h / 2); g.lineTo(-w / 2 + lw / 2, h / 2 - lw / 2); g.lineTo(w / 2, h / 2 - lw / 2); g.stroke(); g.restore();
}
/** A cut piece of construction paper, its middle at x, y: fibres, worn edges, its soft shadow; draw(g) prints on it. */
function e2Paper(c, x, y, w, h, o = {}, draw) {
  const { col = E2.blue, rot = 0, lift = 8, a = 1, r = 2, fibre = .9, edge = 0, sk = .55, path } = o; if (a <= 0 || w < 1.5 || h < 1.5) return;
  kxCut(c, x, y, w, h, { rot, lift, a, sk, outline: path, cover: o.cover }, (g) => {
    g.save(); g.beginPath(); if (path) path(g, w, h); else g.roundRect(-w / 2, -h / 2, w, h, r); g.clip();
    g.fillStyle = col; g.fillRect(-w / 2, -h / 2, w, h); if (fibre > 0) e2Fibre(g, -w / 2, -h / 2, w, h, fibre);
    if (draw) { g.save(); draw(g, w, h); g.restore(); }
    if (edge > 0 && !path) e2Edge(g, w, h, edge);
    // (paper is never quite flat: the series' gentle curl in its light, episode 1, comment 69)
    if (o.bend !== 0 && w > 60 && h > 40) { g.save(); g.globalCompositeOperation = 'source-atop'; const gx = g.createLinearGradient(-w / 2, 0, w / 2, 0); gx.addColorStop(0, 'rgba(70,52,30,.12)'); gx.addColorStop(.24, 'rgba(70,52,30,.03)'); gx.addColorStop(.58, 'rgba(255,252,244,.11)'); gx.addColorStop(.86, 'rgba(255,252,244,0)'); gx.addColorStop(1, 'rgba(70,52,30,.1)'); g.fillStyle = gx; g.fillRect(-w / 2, -h / 2, w, h); g.restore(); }
    g.restore();
  });
}
/** A slip of cream paper with a line or two of type on it (the ledgers' slips). */
function e2Slip(c, x, y, w, h, o = {}, draw) { sheet(c, x, y, w, h, { lift: 9, rot: 0, ...o, kx: { col: E2.cream, ...(o.kx || {}) } }, draw); }
/** Ruled squares on a sheet: the cell in px, every nth line harder. */
function e2Grid(g, x, y, w, h, cell, o = {}) {
  const { col = E2.grid, hard = 0, lw = 1.2, a = 1, hardCol = E2.gridHard } = o; g.save(); g.globalAlpha *= a;
  for (const pass of hard ? [0, 1] : [0]) { g.strokeStyle = pass ? hardCol : col; g.lineWidth = pass ? lw * 1.35 : lw; g.beginPath(); for (let i = 0; i * cell <= w + .5; i++) if (!pass || i % hard === 0) { g.moveTo(x + i * cell, y); g.lineTo(x + i * cell, y + h); } for (let i = 0; i * cell <= h + .5; i++) if (!pass || i % hard === 0) { g.moveTo(x, y + i * cell); g.lineTo(x + w, y + i * cell); } g.stroke(); }
  g.restore();
}
/** A dimension line with its arrowheads and its figure in the gap. */
function e2Dim(c, x0, y0, x1, y1, text, o = {}) {
  const { k = 1, col = E2.ink, lw = 2.6, size = 38, w = 500, off = 0, head = 13, gap = 14 } = o; if (k <= 0) return;
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, mx = (x0 + x1) / 2, my = (y0 + y1) / 2, vert = Math.abs(dy) > Math.abs(dx), tw = text ? (vert ? size * .9 : e2W(c, text, size, w)) / 2 + gap : 0, e = e2Out(k), reach = Math.max(0, L / 2 * e);
  c.save(); c.strokeStyle = c.fillStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round'; c.globalAlpha *= clamp(k * 3);
  if (reach > tw) { c.beginPath(); c.moveTo(mx - ux * tw, my - uy * tw); c.lineTo(mx - ux * reach, my - uy * reach); c.moveTo(mx + ux * tw, my + uy * tw); c.lineTo(mx + ux * reach, my + uy * reach); c.stroke(); }
  for (const s of [-1, 1]) { const hx = mx + s * ux * reach, hy = my + s * uy * reach, bx = hx - s * ux * head, by = hy - s * uy * head; c.beginPath(); c.moveTo(bx - uy * head * .42, by + ux * head * .42); c.lineTo(hx, hy); c.lineTo(bx + uy * head * .42, by - ux * head * .42); c.stroke(); }
  c.restore(); if (text) e2T(c, text, mx + (vert ? off : 0), my + (vert ? 0 : off), { size, w, col, a: clamp(k * 2 - .4) });
}
/** An arrow in ink between two points, its shaft as straight as a rule (or bowed), drawn on as far as k. */
function e2Arrow(c, x0, y0, x1, y1, k = 1, o = {}) { handArrow(c, x0, y0, x1, y1, k, { col: E2.ink, lw: 4.5, bend: 0, head: 22, ...o }); }
/** A dashed line drawn on as far as k. */
function e2Dash(c, pts, o = {}) {
  const { k = 1, col = E2.ink, lw = 2.6, dash = [12, 9], a = 1 } = o; if (k <= 0 || a <= 0) return; c.save(); c.globalAlpha *= a; c.setLineDash(dash); inkLine(c, pts, { col, lw, k }); c.setLineDash([]); c.restore();
}

// ── warm stone strips ──
/** Strips of card lying anywhere: list [{x, w, y0 (top), y1 (foot), col, fade}] in page px: episode 1's louvred strips, each with its soft shadow; next: true when a strip's right neighbour touches it. */
function e2Strips(c, list, o = {}) {
  const { a = 1, thick = 9, gap = 8 } = o; if (a <= 0) return; if (!pdMine(c)) { list.forEach(b => { c.fillStyle = b.col; c.fillRect(b.x, b.y0, b.w, b.y1 - b.y0); }); return; }
  const S = PD.cur, al = clamp(a) * c.globalAlpha, bars = [];
  list.forEach((b) => { if (Math.abs(b.y1 - b.y0) < .5 || b.w < .5) return; const A = pdAt(c, b.x, b.y1), B = pdAt(c, b.x + b.w, b.y0), f = clamp(b.fade || 0); bars.push({ x0: Math.min(A.x, B.x), x1: Math.max(A.x, B.x), z0: Math.min(A.z, B.z), z1: Math.max(A.z, B.z), col: mixc(b.col || E2.stone[0], '#E9DCC2', f * .72), t: 1 - .86 * f, right: null }); });
  if (!bars.length) return;
  bars.sort((p, q) => p.x0 - q.x0).forEach((b, i) => { const n = bars[i + 1]; if (n && n.x0 - b.x1 < gap && Math.abs(n.z1 - b.z1) < 2) b.right = n; });
  for (const b of bars) {
    const w = b.x1 - b.x0, h = b.z1 - b.z0; if (h < 2) continue;
    const L = Math.min(13, w * .3, h * .5) * b.t, sh = pdPool('shadow', pdShadowMesh), u = sh.material.uniforms, pad = L * 3 + 10, hh = Math.max(1, h - L * 1.5) / 2, dz = (b.z0 + L * .5 + hh) - (b.z0 + b.z1) / 2;
    u.half_.value.set(w / 2, hh); u.rad.value = 1; u.quad.value.set(w + pad * 2, h + pad * 2); u.op.value = al * b.t; u.hole.value = 0; u.s1.value.set(-L * .95, dz, Math.max(1.5, L), .56); u.s2.value.set(-1.8, dz, 1.8, .36);
    sh.position.set((b.x0 + b.x1) / 2, S.top + .1, (b.z0 + b.z1) / 2); sh.rotation.y = 0; sh.scale.set(w + pad * 2, 1, h + pad * 2); S.seq.push(sh);
  }
  for (let i = 0; i < bars.length; i += 60) {
    const m = pdPool('bars', pdBarsMesh); pdBarsSet(m, bars.slice(i, i + 60), thick); m.material.userData.kraftK.value = PD.style === 'collage' && !o.plain ? (pdImg('cl-kraft', PD.kraft) ? 1 : .55) : 0;
    m.material.transparent = al < 1; m.material.opacity = al; m.material.depthWrite = al > .5; m.position.y = S.top; S.seq.push(m);
  }
  S.top += thick + 3.2;
}
const e2Stone = (i) => E2.stone[Math.floor(hash(i, 71) * 3)];
/** A warm stone strip lying on its side (a length of money): a cut piece of the same paper. */
function e2Bar(c, x, y, w, h, o = {}, draw) { e2Paper(c, x + w / 2, y + h / 2, w, h, { col: '#BBA486', lift: 7, ...o }, draw); }

// ── the wooden rule, with any marks ──
function e2WoodFace(k, w, h) {
  const it = _asset('cl-wood'); k.fillStyle = KX.wood; k.fillRect(0, 0, w, h);
  if (it && it.img) { const ih = Math.min(it.h, it.w * h / w), n = Math.max(1, Math.round(w / 1500)); for (let i = 0; i < n; i++) { k.save(); k.translate(i * w / n + (i % 2 ? w / n : 0), 0); if (i % 2) k.scale(-1, 1); k.drawImage(it.img, 0, (it.h - ih) / 2, it.w, ih, 0, 0, w / n + 1, h); k.restore(); } }
  const gr = k.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(245,232,207,.36)'); gr.addColorStop(.1, 'rgba(255,236,200,.04)'); gr.addColorStop(1, 'rgba(90,50,14,.18)'); k.fillStyle = gr; k.fillRect(0, 0, w, h);
  k.save(); k.globalCompositeOperation = 'multiply'; k.fillStyle = 'rgb(234,222,236)'; k.fillRect(0, 0, w, h); k.restore();
  // its thin edge, planed down to the scale: lighter, with a line of shade where the plane ends
  k.fillStyle = 'rgba(255,244,220,.16)'; k.fillRect(0, 0, w, Math.min(20, h * .13)); k.fillStyle = 'rgba(58,52,43,.2)'; k.fillRect(0, Math.min(20, h * .13), w, 1.4);
  k.fillStyle = 'rgba(255,246,224,.6)'; k.fillRect(0, 0, w, 1.6); k.fillStyle = 'rgba(58,52,43,.34)'; k.fillRect(0, h - 2, w, 2); k.fillStyle = 'rgba(245,232,207,.3)'; k.fillRect(w - 2, 0, 2, h); k.fillStyle = 'rgba(58,52,43,.3)'; k.fillRect(0, 0, 2, h);
}
/**
 * e2Rule(c, x, y, w, h, {key, paint(k, w, h), a, T}): a rule of wood lying on the desk, its top edge at y; paint marks it
 * (in the rule's own px from its upper left corner); repainted when key changes.
 */
function e2Rule(c, x, y, w, h, o = {}) {
  const { a = 1, T = 11, key = '', paint } = o; if (a <= 0 || !pdMine(c)) return; const S = PD.cur, at = pdAt(c, x + w / 2, y + h / 2), al = clamp(a) * at.a;
  const g = pdPool('rule2', () => {
    const cv = _cv(8, 8), top = pdLit(new THREE.MeshStandardMaterial({ map: pdCanvasTex(cv), roughness: .82, metalness: 0, envMap: PD.env, envMapIntensity: .06 })), side = pdLit(new THREE.MeshStandardMaterial({ color: pdHex('#9A6E3E'), roughness: .9, metalness: 0 }));
    const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), [side, side, top, side, side, side]); m.geometry.translate(0, .5, 0); m.castShadow = true; m.receiveShadow = true; m.userData.cv = cv; m.userData.top = top; return m;
  });
  const full = [w, h, key, !!_asset('cl-wood')?.img].join('|'), cv = g.userData.cv;
  if (g.userData.key !== full) {
    g.userData.key = full; const q = Math.min(2.2, 4096 / w), cw = Math.round(w * q), chh = Math.round(h * q); if (cv.width !== cw || cv.height !== chh) { cv.width = cw; cv.height = chh; g.userData.top.map.dispose(); g.userData.top.map = pdCanvasTex(cv); }
    const k = cv.getContext('2d'); k.setTransform(q, 0, 0, q, 0, 0); k.globalAlpha = 1; e2WoodFace(k, w, h); if (paint) paint(k, w, h); g.userData.top.map.needsUpdate = true; g.userData.top.needsUpdate = true;
  }
  // a soft shade beyond its own hard one
  const sh = pdPool('shadow', pdShadowMesh); pdShadowSet(sh, at.x, at.z, w * at.s, h * at.s, at.rot, { lift: 15, r: 2, a: al * .8, y: S.top + .1 }); S.seq.push(sh);
  g.position.set(at.x, S.top, at.z); g.rotation.y = -at.rot; g.scale.set(w * at.s, T, h * at.s); pdAlpha(g, al); S.seq.push(g);
  S.top += T;
}
/** A tick cut into the wood, and a figure. */
function e2Tick(k, x, len, lw = 2.2, col = 'rgba(38,22,8,.86)') { k.strokeStyle = col; k.lineWidth = lw; k.lineCap = 'butt'; k.beginPath(); k.moveTo(x, 0); k.lineTo(x, len); k.stroke(); }
function e2Fig(k, text, x, y, size, o = {}) { k.save(); k.globalAlpha *= o.a ?? 1; k.font = SANS(size, o.w ?? 600); k.textAlign = o.align ?? 'center'; k.textBaseline = 'middle'; k.fillStyle = 'rgba(245,232,207,.4)'; k.fillText(text, x + 1, y + 1.4); k.fillStyle = o.col ?? 'rgba(34,20,6,.93)'; k.fillText(text, x, y); k.restore(); }

// ── tiles by the thousand ──
/** Small squares of coloured paper, episode 1's (comment 80: "small paper squares instead of plastic like cubes"): list
 * [{x, y, s | sx, sy, h, col, lift, turn, id}] (page px; h as before, laid down as a card's thickness), up to 1,200 of them.
 * `id` keeps a square's own tone, grain and hair-off-square turn while it moves. Ink on them: pdAbove. */
function e2Tiles(c, list, o = {}) {
  if (!pdMine(c) || !list.length) return; const S = PD.cur, al = clamp(o.a ?? 1) * c.globalAlpha; if (al <= 0) return;
  const im = pdPool('tiles1k-paper' + (o.pool || ''), () => { const geo = new THREE.BoxGeometry(1, 1, 1); geo.translate(0, .5, 0); geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(1200), 1)); const m = new THREE.InstancedMesh(geo, pdTileMat(true), 1200); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.setColorAt(0, new THREE.Color('#fff')); return m; });
  const sd = im.geometry.attributes.aSeed; let n = 0, top = 0;
  for (let i = 0; i < list.length && n < 1200; i++) {
    const t = list[i], id = t.id ?? i, at = pdAt(c, t.x, t.y), h = (t.h ?? 6) * .4, yaw = (hash(id, 31) - .5) * .05, tone = .955 + .07 * hash(id, 47);
    __pdM4.compose(__pdP.set(at.x, S.top + (t.lift || 0) * at.s, at.z), __pdQ.setFromEuler(__pdE.set(t.turn || 0, yaw, 0)), __pdS.set((t.sx ?? t.s) * at.s, h * at.s, (t.sy ?? t.s) * at.s));
    im.setMatrixAt(n, __pdM4); im.setColorAt(n, __pdC.set(t.col).multiplyScalar(tone)); sd.array[n] = id % 997; top = Math.max(top, h); n++;
  }
  im.count = n; im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; sd.needsUpdate = true;
  im.material.transparent = al < 1; im.material.opacity = al; im.material.depthWrite = al > .5; im.castShadow = al > .4; S.seq.push(im);
  S.top += Math.max(top + .4, (o.top ?? 6.4) * .45);
}

// ── a strip of coloured gel: what is under it shows through ──
function e2Gel(c, x, y, w, h, o = {}) {
  const { col = E2.cobalt, a = 1, k = .34 } = o; if (a <= 0 || w < 1) return; const z = _zoom(c);
  c.save(); c.globalAlpha *= clamp(a);
  c.save(); c.filter = 'blur(' + (5 * z).toFixed(1) + 'px)'; c.globalAlpha *= .3; c.fillStyle = 'rgb(52,42,28)'; c.fillRect(x - 4, y + 6, w, h); c.restore();
  c.globalAlpha *= k; c.fillStyle = col; c.fillRect(x, y, w, h); c.globalAlpha /= k;
  c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(x, y, w, 1.6); c.fillStyle = 'rgba(22,51,124,.35)'; c.fillRect(x, y + h - 1.6, w, 1.6); c.restore();
}
/** A counted figure on its way from v0 to v1. */
const e2Count = (v0, v1, k) => v0 + (v1 - v0) * clamp(k);

// ── the desk's own paper: finer than the series' grain, without its drawn fibres ──
function pdWorld(style) {
  const it = _asset('cl-white'), ready = !!(it && it.img); if ((PD.worldStyle === style && PD.deskReady === ready) || !PD.deskMesh) return; PD.worldStyle = style; PD.deskReady = ready;
  const key = style + (ready ? '+' : ''); if (!PD.deskTex[key]) { const pc = _cv(1600, 900), g = pc.getContext('2d'); g.fillStyle = style ? (ready ? '#F7F1E2' : KX.lit) : DESK.lit; g.fillRect(0, 0, 1600, 900); if (ready) kxStuff(g, 'cl-white', 0, 0, 1600, 900, .62, .8, 1.15); const t = new THREE.CanvasTexture(pc); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.repeat.set(12, 12); t.anisotropy = 8; t.userData.shared = true; PD.deskTex[key] = t; }
  PD.deskMesh.material.map = PD.deskTex[key]; PD.deskMesh.material.needsUpdate = true; PD.scene.background = pdHex(style ? KX.lit : DESK.lit);
}

// ── data ──
// the Nasdaq Composite's month-end closes, December 1998 to December 2003 (docs/statistics-for-finance/ep2/data)
const E2_NQ = [2192.69, 2505.89, 2288.03, 2461.40, 2542.85, 2470.52, 2686.12, 2638.52, 2739.35, 2746.16, 2966.43, 3336.16, 4069.31, 3940.35, 4696.69, 4572.83, 3860.66, 3400.91, 3966.11, 3766.99, 4206.35, 3672.82, 3369.63, 2597.93, 2470.52, 2772.73, 2151.83, 1840.26, 2116.24, 2110.49, 2161.24, 2027.13, 1805.43, 1498.80, 1690.20, 1930.58, 1950.40, 1934.03, 1731.49, 1845.35, 1688.23, 1615.73, 1463.21, 1328.26, 1314.85, 1172.06, 1329.75, 1478.78, 1335.51, 1320.91, 1337.52, 1341.17, 1464.31, 1595.91, 1622.80, 1735.02, 1810.45, 1786.94, 1932.21, 1960.26, 2003.37].map(v => v / 2192.69 * 100);
const E2_NQY = [100, 185.59, 112.67, 88.95, 60.91, 91.37], E2_NQR = [85.6, -39.3, -21.1, -31.5, 50.0];
// the S&P 500's yearly returns with dividends, 1928 to 2025, per cent (Damodaran)
const E2_SP = [43.81, -8.3, -25.12, -43.84, -8.64, 49.98, -1.19, 46.74, 31.94, -35.34, 29.28, -1.1, -10.67, -12.77, 19.17, 25.06, 19.03, 35.82, -8.43, 5.2, 5.7, 18.3, 30.81, 23.68, 18.15, -1.21, 52.56, 32.6, 7.44, -10.46, 43.72, 12.06, 0.34, 26.64, -8.81, 22.61, 16.42, 12.4, -9.97, 23.8, 10.81, -8.24, 3.56, 14.22, 18.76, -14.31, -25.9, 37.0, 23.83, -6.98, 6.51, 18.52, 31.74, -4.7, 20.42, 22.34, 6.15, 31.24, 18.49, 5.81, 16.54, 31.48, -3.06, 30.23, 7.49, 9.97, 1.33, 37.2, 22.68, 33.1, 28.34, 20.89, -9.03, -11.85, -21.97, 28.36, 10.74, 4.83, 15.61, 5.48, -36.55, 25.94, 14.82, 2.1, 15.89, 32.15, 13.52, 1.38, 11.77, 21.61, -4.23, 31.21, 18.02, 28.47, -18.04, 26.06, 24.88, 17.78];
// the hook's fund, and the two under it (episode 1's sheets)
const E2_FUND = [['Volatility (annualized)', '15.8%'], ['Average return', '9.4%'], ['Compound return', '8.2%'], ['Beta to the market', '0.92'], ['Sharpe ratio', '0.54'], ['Worst drop', '−34.2%'], ['Value at risk · 1 day', '−2.3%']];
const E2_INDEX = ['17.2%', '10.3%', '8.8%', '1.00', '0.51', '−50.9%', '−2.6%'], E2_RETIRE = ['9.8%', '6.1%', '5.6%', '0.55', '0.47', '−21.0%', '−1.4%'];
// every way ten flips can fall: seq[i] the flips of player i as bits (1 heads), in an order that mixes the room
const E2_ROOM = (() => { const n = 1024, ord = Array.from({ length: n }, (_, i) => i).sort((p, q) => hash(p, 331) - hash(q, 331)); return { ord, heads: (s, f) => { let h = 0; for (let i = 0; i < f; i++) h += (s >> i) & 1; return h; }, money: (h, f) => Math.pow(1.5, h) * Math.pow(.6, f - h) }; })();
/** A curly brace standing on its end at x, from y0 to y1, its point to the right (or the left). */
function e2Brace(c, x, y0, y1, o = {}) { const { left = false, ...q } = o; c.save(); c.translate(x, (y0 + y1) / 2); c.rotate(left ? Math.PI / 2 : -Math.PI / 2); brace(c, -(y1 - y0) / 2, (y1 - y0) / 2, 0, { down: true, ...q }); c.restore(); }
/** A strike through a line of type, in the marker. */
function e2Strike(c, x0, y0, x1, y1, k, o = {}) { if (k <= 0) return; marker(c, [[x0, y0], [x0 + (x1 - x0) * clamp(k), y0 + (y1 - y0) * clamp(k)]], { col: E2.crimson, lw: 8, seed: 7, ...o }); }
/** Two quick strokes under something. */
function e2Under(c, x0, x1, y, k, o = {}) { const { col = E2.cobalt, lw = 6, gap = 13 } = o; if (k <= 0) return; marker(c, [[x0, y + 2], [x0 + (x1 - x0) * clamp(k * 2), y - 2]], { col, lw, seed: 3 }); if (k > .5) marker(c, [[x0 + 8, y + gap + 1], [x0 + 8 + (x1 - x0 - 12) * clamp(k * 2 - 1), y + gap - 2]], { col, lw, seed: 5 }); }
/** A tick. */
function e2Check(c, x, y, s, k, o = {}) { if (k <= 0) return; marker(c, [[x - s * .5, y], [x - s * .12, y + s * .38], [x + s * .62, y - s * .5]], { col: E2.cobalt, lw: s * .17, k: clamp(k), seed: 11, ...o }); }
/** An arrow cut out of construction paper from (x0, y0) to (x1, y1): hw half its head's width. */
function e2PArrow(c, x0, y0, x1, y1, o = {}) {
  const { hw = 34, shaft = .5, ...q } = o, L = Math.hypot(x1 - x0, y1 - y0); if (L < 4) return;
  e2Paper(c, (x0 + x1) / 2, (y0 + y1) / 2, L, hw * 2, { rot: Math.atan2(y1 - y0, x1 - x0), lift: 9, ...q, path: (g, w, h) => { const hd = Math.min(hw * 1.5, L * .6), s = hw * shaft; g.moveTo(-w / 2, -s); g.lineTo(w / 2 - hd, -s); g.lineTo(w / 2 - hd, -h / 2); g.lineTo(w / 2, 0); g.lineTo(w / 2 - hd, h / 2); g.lineTo(w / 2 - hd, s); g.lineTo(-w / 2, s); g.closePath(); } }, q.draw);
}
/** The money as a sheet of warm stone paper ruled in hundredths (u px a dollar's side), its lower left corner at the piece's own. */
function e2Money(c, x0, yb, w, h, u, o = {}, draw) {
  const { col = '#D6C6A6', path, ...q } = o;
  e2Paper(c, x0 + w / 2, yb - h / 2, w, h, { col, lift: 9, fibre: .8, ...q, path }, (g) => { g.save(); g.translate(-w / 2, h / 2); g.scale(1, -1); if (u >= 240) e2Grid(g, 0, 0, w + u * .01, h + u * .01, u / 100, { col: 'rgba(74,68,59,.17)', lw: .8 }); e2Grid(g, 0, 0, w + 1, h + 1, u / 10, { col: 'rgba(74,68,59,.42)', lw: 1.3 }); g.restore(); if (draw) draw(g, w, h); });
}
/** A token of cut paper with H (blue) or T (red) on it. */
function e2Token(d, x, y, r, h, k, o = {}) { if (k <= 0) return; const col = h ? E2.blue : E2.red; e2Paper(d, x, y, r * 2, r * 2, { col: '#F8F5EC', lift: 6 + (o.lift || 0), a: clamp(k * 3), edge: 0, fibre: .4, path: (g) => g.arc(0, 0, r - .5, 0, Math.PI * 2) }, (g) => { g.strokeStyle = col; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, r - 4, 0, Math.PI * 2); g.stroke(); e2T(g, h ? 'H' : 'T', 0, 2, { size: r * 1.1, w: 700, col }); }); }

// a piece laid down covers the ink under it on every layer, not only on the one it is drawn from
function kxCut(c, x, y, w, h, o, paint) {
  const { rot = 0, lift = 10, a = 1, up = 0, sk = .5 } = o, S = PD.cur, at = pdAt(c, x, y), turn = at.rot + rot, al = clamp(a) * at.a, W_ = w * at.s, H_ = h * at.s; if (al <= 0) return;
  // (what was inked under it is covered, on every layer of ink laid before it: by its own outline when it has one)
  if (o.cover !== 0) for (const L of S.layers) { if (!L.used) continue; const g0 = L.c; g0.save(); if (g0 !== c) g0.setTransform(c.getTransform()); g0.translate(x, y); g0.rotate(rot); g0.globalCompositeOperation = 'destination-out'; g0.globalAlpha = clamp(a); if (o.outline) { g0.beginPath(); o.outline(g0, w, h); g0.fill(); } else g0.fillRect(-w * .48, -h * .48, w * .96, h * .96); g0.restore(); }
  const q = Math.min(S.ppu * at.s, 3000 / Math.max(w, h)), cw = Math.max(2, Math.round(w * q)), chh = Math.max(2, Math.round(h * q));
  const ob = pdPool('cut', () => { const cv = _cv(8, 8), m = pdFlat(cv); m.userData.cv = cv; return m; }), cv = ob.userData.cv; if (cv.width !== cw || cv.height !== chh) { cv.width = cw; cv.height = chh; ob.material.map.dispose(); ob.material.map = pdCanvasTex(cv); }
  const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none'; g.clearRect(0, 0, cw, chh); g.setTransform(cw / w, 0, 0, chh / h, cw / 2, chh / 2); paint(g, q, cv); ob.material.map.needsUpdate = true; ob.material.opacity = al;
  // its shade: the same outline, dark and blurred, thrown down-left as far as it is lifted
  const pad = .14, sw = Math.max(16, Math.round(cw * .3 * (1 + pad * 2))), shh = Math.max(16, Math.round(chh * .3 * (1 + pad * 2)));
  const sd = pdPool('cutshade', () => { const c2 = _cv(8, 8), m = new THREE.Mesh(__pdFlatGeo, new THREE.MeshBasicMaterial({ map: pdCanvasTex(c2), transparent: true, depthWrite: false })); m.userData.cv = c2; m.userData.flat = true; m.castShadow = m.receiveShadow = false; return m; }), c2 = sd.userData.cv; if (c2.width !== sw || c2.height !== shh) { c2.width = sw; c2.height = shh; sd.material.map.dispose(); sd.material.map = pdCanvasTex(c2); }
  const s2 = c2.getContext('2d'); s2.setTransform(1, 0, 0, 1, 0, 0); s2.globalCompositeOperation = 'source-over'; s2.filter = 'none'; s2.clearRect(0, 0, sw, shh); s2.filter = 'blur(' + Math.max(1, lift * .5 * .3 * q).toFixed(1) + 'px)'; s2.drawImage(cv, sw * pad / (1 + 2 * pad), shh * pad / (1 + 2 * pad), sw / (1 + 2 * pad), shh / (1 + 2 * pad)); s2.filter = 'none'; s2.globalCompositeOperation = 'source-in'; s2.fillStyle = 'rgb(52,42,28)'; s2.fillRect(0, 0, sw, shh); sd.material.map.needsUpdate = true; sd.material.opacity = al * sk / (1 + lift / 90);
  sd.position.set(at.x - lift * .8 * at.s, S.top + .1, at.z + lift * .95 * at.s); sd.rotation.y = -turn; sd.scale.set(W_ * (1 + pad * 2), 1, H_ * (1 + pad * 2)); S.seq.push(sd);
  ob.position.set(at.x, S.top + .15 + up, at.z); ob.rotation.y = -turn; ob.scale.set(W_, 1, H_); S.seq.push(ob);
}
