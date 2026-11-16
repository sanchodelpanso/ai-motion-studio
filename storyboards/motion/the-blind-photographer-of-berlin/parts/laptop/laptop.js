// A laptop of about 2016 open on the desk, its screen lit with a web page (the creator, 2026-11-16: "make sure website
// is scrolled on laptop not on paper"; it was a page printed on paper): a silver base with a dark keyboard and a glass
// trackpad, a black glass screen in a lid open past upright. No maker's mark. params.mode auction | search, the pages
// the printout drew: auction, a Moscow antiques auction in Russian whose feed scrolls on the screen (channel scroll, in
// rows), the pointer resting beside it; pick moves the pointer onto the lot of wartime negatives, clicks and lights it,
// mark rings its count in red (an editor's ring over the screen). search: a search results page, the query typed on
// channel type, its "did not match" line on channel none, several searches one after another on channel q, a stamp
// across the screen on channel stamp (params.stamp [text, u, v, rotation°, px]).
// params.w (the base's width, mm), params.open (the lid, degrees from the base), params.lot / params.logo (assets),
// params.query / params.queries, params.url, params.from / params.away ([dx, dz] mm).
// Channels: in (slid onto the desk), out (slid away), scroll, pick, mark, type, none, q, stamp.
const LOTS = [
  ['Самовар тульский, жаровой, 1950-е', 'Москва · 2 ставки', '4 500 ₽', 'samovar'],
  ['Фотоаппарат ФЭД-1, 1938 г., с объективом', 'Москва · 5 ставок', '7 200 ₽', 'camera'],
  ['Открытки военные, 12 шт., 1943–1945', 'Москва · 1 ставка', '1 800 ₽', 'cards'],
  ['Медаль «За оборону Москвы», с документом', 'Москва · 3 ставки', '6 300 ₽', 'medal'],
  ['Значки ГТО, набор, 1930-е', 'Москва · нет ставок', '950 ₽', 'badge'],
  ['Пластинки патефонные, 8 шт.', 'Москва · 1 ставка', '1 200 ₽', 'record'],
  ['Бинокль полевой 6×30, 1942', 'Москва · 4 ставки', '3 900 ₽', 'binocular'],
  ['Негативы 1941–1945, оригиналы, ≈ 500 шт.', 'Москва · размещено 14.04.2016', '120 000 ₽', 'negatives'],
  ['Каска СШ-40, раскопанная', 'Москва · 2 ставки', '5 500 ₽', 'helmet'],
  ['Часы карманные «Молния»', 'Москва · 6 ставок', '2 700 ₽', 'watch'],
  ['Фотографии семейные, альбом', 'Москва · нет ставок', '600 ₽', 'cards'],
];
const TARGET = 7;
const F = { font: 'plexcyr' };
function given(v, n) { return Array.isArray(v) && v.length >= n ? v : null; }
function icon(c, kind, x, y, w, h, img) {
  c.save(); c.fillStyle = '#ecebe7'; c.fillRect(x, y, w, h);
  c.fillStyle = '#8d877d'; const cx = x + w / 2, cy = y + h / 2;
  if (kind === 'negatives') {
    c.fillStyle = '#2b2219'; c.fillRect(x, y + h * .14, w, h * .72); c.fillStyle = '#d9d1c2';
    for (let i = 0; i < 9; i++) { c.fillRect(x + 1 + i * (w - 2) / 9, y + h * .17, 1.1, 1.3); c.fillRect(x + 1 + i * (w - 2) / 9, y + h * .78, 1.1, 1.3); }
    for (let i = 0; i < 3; i++) {
      const fx = x + 1.2 + i * (w - 2.4) / 3, fw = (w - 2.4) / 3 - .8, fy = y + h * .27, fh = h * .46;
      if (img) { c.save(); c.filter = 'grayscale(1) invert(1) sepia(.5) contrast(1.15)'; c.drawImage(img, (img.naturalWidth || img.width) * (.08 + i * .3), 0, (img.naturalWidth || img.width) * .3, img.naturalHeight || img.height, fx, fy, fw, fh); c.restore(); }
      else { c.fillStyle = '#a99a80'; c.fillRect(fx, fy, fw, fh); }
    }
  } else if (kind === 'samovar') { c.beginPath(); c.ellipse(cx, cy + 1, w * .22, h * .3, 0, 0, Math.PI * 2); c.fill(); c.fillRect(cx - 1, y + 2, 2, 4); c.fillRect(cx - w * .3, cy + h * .25, w * .6, 1.4); }
  else if (kind === 'camera') { c.fillRect(cx - w * .32, cy - h * .2, w * .64, h * .42); c.fillStyle = '#3f3b35'; c.beginPath(); c.arc(cx, cy + 1, h * .17, 0, Math.PI * 2); c.fill(); }
  else if (kind === 'cards') { for (let i = 0; i < 3; i++) { c.fillStyle = ['#c9b99a', '#b5a586', '#dccdb0'][i]; c.save(); c.translate(cx, cy); c.rotate((i - 1) * .18); c.fillRect(-w * .26, -h * .3, w * .52, h * .6); c.restore(); } }
  else if (kind === 'medal') { c.fillStyle = '#a88a55'; c.beginPath(); c.arc(cx, cy + 2, h * .22, 0, Math.PI * 2); c.fill(); c.fillStyle = '#7a3b30'; c.fillRect(cx - 2.5, y + 1.5, 5, h * .28); }
  else if (kind === 'badge') { c.fillStyle = '#9c3a2e'; c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? h * .14 : h * .32, a = -Math.PI / 2 + i * Math.PI / 5; c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } c.fill(); }
  else if (kind === 'record') { c.fillStyle = '#26231f'; c.beginPath(); c.arc(cx, cy, h * .36, 0, Math.PI * 2); c.fill(); c.fillStyle = '#a3473a'; c.beginPath(); c.arc(cx, cy, h * .1, 0, Math.PI * 2); c.fill(); }
  else if (kind === 'binocular') { c.fillStyle = '#3f3b35'; c.fillRect(cx - w * .3, cy - h * .2, w * .25, h * .45); c.fillRect(cx + w * .05, cy - h * .2, w * .25, h * .45); }
  else if (kind === 'helmet') { c.fillStyle = '#5b5a44'; c.beginPath(); c.ellipse(cx, cy + 2, w * .32, h * .3, 0, Math.PI, 0); c.fill(); c.fillRect(cx - w * .36, cy + 1.5, w * .72, 1.4); }
  else if (kind === 'watch') { c.fillStyle = '#b5b0a5'; c.beginPath(); c.arc(cx, cy + 1, h * .3, 0, Math.PI * 2); c.fill(); c.fillStyle = '#f4f1ea'; c.beginPath(); c.arc(cx, cy + 1, h * .23, 0, Math.PI * 2); c.fill(); }
  c.restore();
}
// a red ring drawn round a point to k, a little unsteady (an editor's mark over the screen)
function ring(c, cx, cy, rx, ry, k, w) {
  if (k <= 0) return;
  c.save(); c.strokeStyle = 'rgba(214,44,36,.95)'; c.lineWidth = w; c.lineCap = 'round'; c.beginPath();
  const a0 = -2.3, a1 = a0 + 6.9 * k;
  for (let a = a0; a <= a1; a += .05) { const g = 1 + (a - a0) * .022, x = cx + Math.cos(a) * rx * g * (1 + .04 * Math.sin(a * 3)), y = cy + Math.sin(a) * ry * g; a === a0 ? c.moveTo(x, y) : c.lineTo(x, y); }
  c.stroke(); c.restore();
}
// a rubber stamp across the screen: a double frame, its word, worn
function stampMark(c, text, x, y, deg, px, k) {
  if (k <= 0) return;
  const face = 'strong', tw = DS.textWidth(text, px, { face }), bw = tw + px * 1.3, bh = px * 2.1, kk = 8;
  const cv = new OffscreenCanvas(Math.ceil(bw * kk), Math.ceil(bh * kk)), s = cv.getContext('2d');
  s.scale(kk, kk); s.fillStyle = s.strokeStyle = '#c8322b'; s.lineJoin = 'round';
  s.lineWidth = px * .13; DS.rr(s, px * .12, px * .12, bw - px * .24, bh - px * .24, px * .22); s.stroke();
  s.lineWidth = px * .05; DS.rr(s, px * .3, px * .3, bw - px * .6, bh - px * .6, px * .14); s.stroke();
  DS.text(s, text, bw / 2, px * .55 + px, px, { face, align: 'center' });
  s.setTransform(1, 0, 0, 1, 0, 0); s.globalCompositeOperation = 'destination-out';
  const r = DS.rng(DS.seed(text) * 1000);
  for (let i = 0; i < 700; i++) { s.globalAlpha = .35 + r() * .65; s.beginPath(); s.arc(r() * cv.width, r() * cv.height, (.4 + r() * r() * 3) * kk * .25, 0, 6.283); s.fill(); }
  const sc = 1 + (1 - k) * .3;
  c.save(); c.globalAlpha = Math.min(1, k * 1.6) * .9; c.translate(x, y); c.rotate(deg * Math.PI / 180); c.scale(sc, sc); c.drawImage(cv, -bw / 2, -bh / 2, bw, bh); c.restore();
}
// the pointer: an arrow, white with a dark edge
function pointer(c, x, y, s) {
  const P = [[0, 0], [0, 15], [3.6, 11.6], [6.2, 17.4], [8.3, 16.5], [5.8, 10.9], [10.8, 10.9]];
  c.save(); c.translate(x, y); c.scale(s, s);
  c.beginPath(); P.forEach(([a, b], i) => i ? c.lineTo(a, b) : c.moveTo(a, b)); c.closePath();
  c.shadowColor = 'rgba(0,0,0,.3)'; c.shadowBlur = 1.2; c.shadowOffsetY = .6; c.fillStyle = '#ffffff'; c.fill();
  c.shadowColor = 'rgba(0,0,0,0)'; c.strokeStyle = '#141414'; c.lineWidth = .9; c.lineJoin = 'round'; c.stroke(); c.restore();
}
// the browser round the page: a tab with its title, the address bar with its address, in page units
function chrome(c, PW, title, url) {
  c.fillStyle = '#dfe1e5'; c.fillRect(0, 0, PW, 9.5);
  ['#ec6a5e', '#f4bf4f', '#61c554'].forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.arc(4.4 + i * 4.1, 4.9, 1.3, 0, 6.283); c.fill(); });
  c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(16.5, 9.6); c.quadraticCurveTo(18.6, 9.4, 19.2, 7); c.lineTo(19.8, 3.4); c.quadraticCurveTo(20.2, 2.1, 21.6, 2.1); c.lineTo(70, 2.1); c.quadraticCurveTo(71.4, 2.1, 71.8, 3.4); c.lineTo(72.4, 7); c.quadraticCurveTo(73, 9.4, 75.1, 9.6); c.closePath(); c.fill();
  let ts = 2.5; const tw = DS.textWidth(title, ts, F); if (tw > 40) ts *= 40 / tw;
  DS.text(c, title, 23.5, 6.9, ts, { ...F, col: '#3c4043' });
  c.strokeStyle = '#5f6368'; c.lineWidth = .35; c.beginPath(); c.moveTo(67, 4.4); c.lineTo(69, 6.4); c.moveTo(69, 4.4); c.lineTo(67, 6.4); c.stroke();
  c.fillStyle = '#ffffff'; c.fillRect(0, 9.5, PW, 9.4);
  c.strokeStyle = '#5f6368'; c.lineWidth = .5; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(5.6, 12.2); c.lineTo(3.6, 14.2); c.lineTo(5.6, 16.2); c.stroke();
  c.strokeStyle = '#b4b7bb'; c.beginPath(); c.moveTo(9, 12.2); c.lineTo(11, 14.2); c.lineTo(9, 16.2); c.stroke();
  c.fillStyle = '#f1f3f4'; DS.rr(c, 15, 10.9, PW - 23, 6.6, 3.3); c.fill();
  c.strokeStyle = '#5f6368'; c.lineWidth = .32; DS.rr(c, 18.2, 13.6, 2.2, 1.9, .3); c.stroke(); c.beginPath(); c.arc(19.3, 13.5, .75, Math.PI, 0); c.stroke();
  DS.text(c, url, 22.4, 15.25, 2.55, { ...F, col: '#202124' });
  c.fillStyle = '#dadce0'; c.fillRect(0, 18.9, PW, .22);
}
function auction(c, PW, PH, s, p) {
  chrome(c, PW, 'Антикварный аукцион — Фото и негативы', String(p.url || 'auction.example/antiques/photo?city=moscow'));
  c.fillStyle = '#ffffff'; c.fillRect(0, 19.1, PW, PH - 19.1);
  DS.text(c, 'АНТИКВАРНЫЙ АУКЦИОН', 7, 28.2, 5.1, { ...F, face: 'strong', col: '#2d2b28' });
  DS.text(c, 'Москва · Фото и негативы', PW - 9, 28.2, 2.9, { ...F, col: '#6a6864', align: 'right' });
  DS.text(c, 'Главная  /  Коллекционирование  /  Фото и негативы', 7, 33.6, 2.2, { ...F, col: '#8a8780' });
  c.fillStyle = '#d9d6cf'; c.fillRect(7, 35.6, PW - 16, .3);
  // the feed: its rows moved by scroll, the lot of negatives lit once it is clicked, its count ringed
  const top = 36.6, bot = PH, row = 17.2, sc = s?.sc ?? 0, pick = DS.clamp01(s?.pk ?? 0), lot = p.lot && DS.asset(String(p.lot));
  c.save(); c.beginPath(); c.rect(0, top, PW - 3.2, bot - top); c.clip();
  LOTS.forEach((L, i) => {
    const y = top + 2.2 + (i - sc) * row; if (y < top - row || y > bot) return;
    const on = i === TARGET;
    c.save(); c.globalAlpha = on ? 1 : 1 - pick * .5;
    if (on && pick > 0) { c.fillStyle = `rgba(255,236,140,${.6 * pick})`; c.fillRect(5.5, y - 1.8, PW - 13, row - 1.6); }
    icon(c, L[3], 7, y, 24, 13.6, on && lot ? lot.img : null);
    DS.text(c, L[0], 35, y + 5.6, 3.35, { ...F, face: on ? 'strong' : 'label', col: '#242321' });
    DS.text(c, L[1], 35, y + 11, 2.3, { ...F, col: '#77746e' });
    DS.text(c, L[2], PW - 11, y + 5.6, 3.35, { ...F, face: 'strong', col: '#242321', align: 'right' });
    c.fillStyle = '#e6e3dc'; c.fillRect(7, y + row - 2.6, PW - 16, .25);
    c.restore();
  });
  c.restore();
  // the scroll bar
  const vis = (bot - top) / row, th = Math.max(8, (bot - 19.1) * Math.min(1, vis / LOTS.length)), ty = 19.1 + (bot - 19.1 - th) * DS.clamp01(sc / Math.max(1, LOTS.length - vis));
  c.fillStyle = '#f1f1f1'; c.fillRect(PW - 3.2, 19.1, 3.2, bot - 19.1); c.fillStyle = '#c1c1c1'; DS.rr(c, PW - 2.6, ty + .6, 2, th - 1.2, 1); c.fill();
  // the count, ringed where the lot stands now
  const y = top + 2.2 + (TARGET - sc) * row, cw = DS.textWidth('≈ 500 шт.', 3.35, { ...F, face: 'strong' }), cx = 35 + DS.textWidth('Негативы 1941–1945, оригиналы, ', 3.35, { ...F, face: 'strong' }) + cw / 2;
  ring(c, cx, y + 4.4, cw * .78, 4.4, DS.clamp01(s?.mk ?? 0), 1.05);
  // the pointer rests beside the feed while it scrolls; on pick it goes to the lot's name and clicks
  const k = DS.ease.inOut(DS.clamp01(pick * 1.8)), rx = PW - 46 + Math.sin(sc * 2.1) * 1.2, ry = 70 + Math.cos(sc * 1.7) * 1.4, tx = 62, ty2 = y + 5;
  const px = rx + (tx - rx) * k, py = ry + (ty2 - ry) * k;
  if (pick > .55) { const q = DS.clamp01((pick - .55) / .45); c.save(); c.globalAlpha = (1 - q) * .55; c.strokeStyle = '#2b6fd6'; c.lineWidth = .6; c.beginPath(); c.arc(px, py, 1.5 + q * 5, 0, 6.283); c.stroke(); c.restore(); }
  pointer(c, px, py, .36);
}
function search(c, PW, PH, s, p) {
  const qs = Array.isArray(p.queries) && p.queries.length ? p.queries.map(String) : [String(p.query || '')], qi = Math.max(0, Math.min(qs.length - 1, s?.qi ?? 0)), Q = qs[qi];
  // the tab and the address still show the last search until the new one is typed and sent
  const shown = (s?.t ?? 1) < 1 && qi > 0 ? qs[qi - 1] : Q;
  chrome(c, PW, `${shown} - Google Search`, 'https://www.google.com/search?q=' + shown.replace(/ /g, '+'));
  c.fillStyle = '#ffffff'; c.fillRect(0, 19.1, PW, PH - 19.1);
  const logo = p.logo && DS.asset(String(p.logo));
  if (logo) { const lw = 25, lh = lw * ((logo.img.naturalHeight || 92) / (logo.img.naturalWidth || 272)); c.drawImage(logo.img, 8, 27.6 - lh / 2, lw, lh); }
  // the search box, the query typed into it, the blue button
  const bx = 40, by = 23.2, bw = 104, bh = 8.8;
  c.fillStyle = '#ffffff'; c.strokeStyle = '#d2d4d7'; c.lineWidth = .3; c.fillRect(bx, by, bw, bh); c.strokeRect(bx, by, bw, bh);
  c.fillStyle = '#4285f4'; c.fillRect(bx + bw, by, 13, bh);
  c.strokeStyle = '#ffffff'; c.lineWidth = .7; c.beginPath(); c.arc(bx + bw + 6, by + 3.9, 1.9, 0, 6.283); c.stroke(); c.beginPath(); c.moveTo(bx + bw + 7.4, by + 5.3); c.lineTo(bx + bw + 8.9, by + 6.8); c.stroke();
  const t = DS.clamp01(s?.t ?? 1), n = Math.round(Q.length * t), tw = DS.text(c, Q.slice(0, n), bx + 3.2, by + 6, 3.3, { ...F, col: '#1d1d1b' });
  if (t < 1 || (s?.none ?? 0) < .5) { c.fillStyle = '#1d1d1b'; c.fillRect(bx + 3.6 + (tw || 0), by + 1.9, .3, 5); }
  ['All', 'Images', 'News', 'Videos', 'Maps', 'More'].forEach((w, i) => DS.text(c, w, 40 + i * 15, 40.6, 2.55, { ...F, col: i ? '#5f6368' : '#1a73e8' }));
  c.fillStyle = '#1a73e8'; c.fillRect(39.4, 42.4, 6, .6); c.fillStyle = '#ebebeb'; c.fillRect(0, 43, PW, .25);
  const k = DS.clamp01(s?.none ?? 0);
  if (k > 0) {
    c.save(); c.globalAlpha = k;
    const a = 'Your search - ', b = ' - did not match any documents.';
    let x = DS.text(c, a, 40, 54, 3.1, { ...F, col: '#222222' }) || DS.textWidth(a, 3.1, F);
    x += DS.text(c, Q, 40 + x, 54, 3.1, { ...F, face: 'strong', col: '#222222' }) || DS.textWidth(Q, 3.1, { ...F, face: 'strong' });
    DS.text(c, b, 40 + x, 54, 3.1, { ...F, col: '#222222' });
    DS.text(c, 'Suggestions:', 40, 62.5, 2.7, { ...F, col: '#222222' });
    ['Make sure that all words are spelled correctly.', 'Try different keywords.', 'Try more general keywords.'].forEach((l, i) => { c.fillStyle = '#444'; c.beginPath(); c.arc(42.4, 67.6 + i * 5.2, .5, 0, 6.283); c.fill(); DS.text(c, l, 45, 68.5 + i * 5.2, 2.6, { ...F, col: '#444444' }); });
    c.restore();
  }
  const st = given(p.stamp, 1);
  if (st) stampMark(c, String(st[0]), PW * (Number(st[1]) || .62), PH * (Number(st[2]) || .66), Number(st[3]) || -8, Number(st[4]) || 15, DS.clamp01(s?.st ?? 0));
  pointer(c, PW * .66, PH * .8, .34);
}
function build(p) {
  const w = Number(p.w) || 304, d = w * .697, bt = w * .046, lt = w * .02, open = (Number(p.open) || 116) * Math.PI / 180;
  const o = new THREE.Group(), body = new THREE.Group(); o.add(body);
  const alu = new THREE.MeshStandardMaterial({ color: '#c3c6ca', metalness: .55, roughness: .36, envMapIntensity: 1.1 });
  const dark = new THREE.MeshStandardMaterial({ color: '#1c1d20', metalness: .1, roughness: .62, envMapIntensity: .6 });
  // the base: a slab with soft edges, its keyboard in a dark well, a glass trackpad, the hinge along the back
  const base = new THREE.Mesh(new ADD.RoundedBoxGeometry(w, bt, d, 3, bt * .32).translate(0, bt / 2, 0), alu); base.castShadow = true; base.receiveShadow = true; body.add(DS.named(base, 'base'));
  const kw = w * .905, kd = d * .5, kz = -d / 2 + d * .07 + kd / 2;
  const well = new THREE.Mesh(new THREE.BoxGeometry(kw + 3, .6, kd + 3), new THREE.MeshStandardMaterial({ color: '#2a2b2f', roughness: .8, metalness: 0 })); well.position.set(0, bt - .25, kz); well.receiveShadow = true; body.add(well);
  // the keys, row by row from the back: widths in keys, each row spread over the keyboard's width
  const ROWS = [[1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5], [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], [1.75, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.75], [2.25, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.25], [1, 1, 1, 1.25, 5, 1.25, 1, 1, 1, 1]];
  const DEEP = [.55, 1, 1, 1, 1, 1], gap = kw * .0085, keys = [];
  const unitD = (kd - gap * 7) / DEEP.reduce((a, b) => a + b, 0);
  let zz = kz - kd / 2 + gap;
  ROWS.forEach((R, ri) => {
    const sum = R.reduce((a, b) => a + b, 0), unitW = (kw - gap * (R.length + 1)) / sum; let xx = -kw / 2 + gap;
    const kdep = DEEP[ri] * unitD;
    R.forEach(u => { keys.push([xx + u * unitW / 2, zz + kdep / 2, u * unitW, kdep]); xx += u * unitW + gap; });
    zz += kdep + gap;
  });
  const keyG = new ADD.RoundedBoxGeometry(1, 1, 1, 2, .14), km = new THREE.InstancedMesh(keyG, dark, keys.length), M = new THREE.Matrix4();
  keys.forEach(([x, z, kw2, kd2], i) => km.setMatrixAt(i, M.compose(new THREE.Vector3(x, bt + .35, z), new THREE.Quaternion(), new THREE.Vector3(kw2, 1.3, kd2))));
  km.castShadow = true; km.receiveShadow = true; body.add(DS.named(km, 'keys'));
  const tw = w * .36, td = d * .3, pad = new THREE.Mesh(new ADD.RoundedBoxGeometry(tw, .5, td, 2, 2.2), new THREE.MeshStandardMaterial({ color: '#b6b9bd', metalness: .5, roughness: .2, envMapIntensity: 1.2 }));
  pad.position.set(0, bt - .1, d / 2 - d * .06 - td / 2); pad.receiveShadow = true; body.add(DS.named(pad, 'trackpad'));
  const hinge = new THREE.Mesh(new THREE.CylinderGeometry(bt * .36, bt * .36, w * .84, 24).rotateZ(Math.PI / 2), dark); hinge.position.set(0, bt * .78, -d / 2 + bt * .3); hinge.castShadow = true; body.add(hinge);
  // the lid, turned on the hinge: laid flat behind it would be 180°; open past upright, its screen faces the front and up
  const lid = new THREE.Group(); lid.position.set(0, bt * .8, -d / 2 + bt * .25); lid.rotation.x = Math.PI - open; body.add(DS.named(lid, 'lid'));
  const plate = new THREE.Mesh(new ADD.RoundedBoxGeometry(w, lt, d, 3, lt * .45).translate(0, lt / 2, -d / 2), alu); plate.castShadow = true; plate.receiveShadow = true; lid.add(plate);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(w - 1.2, d - 1.2).rotateX(-Math.PI / 2).translate(0, lt + .08, -d / 2), new THREE.MeshPhysicalMaterial({ color: '#09090a', roughness: .1, metalness: 0, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: 1.2 }));
  glass.receiveShadow = true; lid.add(DS.named(glass, 'bezel'));
  const cam = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, .3, 16), new THREE.MeshStandardMaterial({ color: '#202226', roughness: .3 })); cam.position.set(0, lt + .2, -d + d * .035); lid.add(cam);
  // the screen: the page drawn in page units, 200 across, whatever the screen's size
  const sw = w * .89, sh = sw * .625, bottom = d * .135;
  const screen = DS.print(sw, sh, (c, W, H, s) => {
    const U = W / 200, PH = H / U; c.save(); c.scale(U, U);
    if (p.mode === 'search') search(c, 200, PH, s, p); else auction(c, 200, PH, s, p);
    c.restore();
    // the panel's own light falls off a little to its edges
    const g = c.createRadialGradient(W / 2, H * .45, H * .2, W / 2, H / 2, W * .62); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.1)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  }, { ppu: Math.min(7, 2000 / sw), lit: false, depthWrite: true, state: null });
  screen.material.transparent = false; screen.material.color.setScalar(Number(p.glow) || 1.05);
  screen.position.set(0, lt + .22, -bottom - sh / 2); lid.add(DS.named(screen, 'screen'));
  // the screen's glass: the room's light lying faintly over the page
  // (added on top of the page, so it only ever lightens it: the glass's reflection, never a grey veil over the page)
  const sheen = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#000000', roughness: .06, metalness: 0, transparent: true, blending: THREE.AdditiveBlending, envMapIntensity: 4, depthWrite: false }));
  sheen.position.set(0, lt + .36, -bottom - sh / 2); lid.add(sheen);
  o.userData.k = { body, screen, ids: [p.lot, p.logo].filter(Boolean).map(String), from: given(p.from, 2), away: given(p.away, 2) || [0, -900] };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, e = DS.ease.out(DS.clamp01(ch.in ?? 1)), out = DS.ease.inOut(DS.clamp01(ch.out ?? 0));
  k.body.visible = e > .002 && out < .999;
  const f = k.from;
  k.body.position.set((f ? f[0] * (1 - e) : 0) + k.away[0] * out, (f ? 0 : (1 - e) * 60) + out * 4, (f ? f[1] * (1 - e) : 0) + k.away[1] * out);
  k.body.rotation.y = (1 - e) * .1 - out * .08;
  const q = v => Math.round(DS.clamp01(v) * 40) / 40;
  DS.reprint(k.screen, { r: DS.ready(k.ids), sc: Math.round((ch.scroll ?? 0) * 60) / 60, pk: q(ch.pick ?? 0), mk: q(ch.mark ?? 0), t: q(ch.type ?? 1), none: q(ch.none ?? 0), qi: Math.floor(ch.q ?? 0), st: Math.round(DS.clamp01(ch.stamp ?? 0) * 10) / 10 });
}
