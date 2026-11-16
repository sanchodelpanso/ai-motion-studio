// A web page printed on a sheet of paper and lying on the desk (the sheet generated, cut out; the page drawn here):
// params.mode auction | search. auction: a 2016 Moscow antiques auction in Russian, its feed of lots; channel scroll
// runs the feed (in rows), pick lights the lot of wartime negatives and dims the rest, mark rings its count, "≈ 500 шт.",
// in red marker. params.lot: that lot's thumbnail (a photo asset, shown as a negative). search: a search page, its logo
// (params.logo, an asset), the query (params.query) typed into its box on channel type, and on channel none its "did not
// match any documents" line; params.queries: several searches, one after another on channel q (0, 1, 2…), each typed
// anew. params.img the paper (asset), params.w (mm), params.ratio, params.lift, params.away [dx, dz].
// Channels: in (dropped onto the desk), out (slid away), scroll, pick, mark, type, none.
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
function icon(c, kind, x, y, w, h, img) {
  c.save(); c.fillStyle = '#e9e8e4'; c.fillRect(x, y, w, h);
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
// a red marker ring round a point, drawn to k
function ring(c, cx, cy, rx, ry, k, w) {
  if (k <= 0) return;
  c.save(); c.strokeStyle = 'rgba(196,48,40,.92)'; c.lineWidth = w; c.lineCap = 'round'; c.beginPath();
  const a0 = -2.3, a1 = a0 + 6.9 * k;
  for (let a = a0; a <= a1; a += .06) { const g = 1 + (a - a0) * .022, x = cx + Math.cos(a) * rx * g * (1 + .04 * Math.sin(a * 3)), y = cy + Math.sin(a) * ry * g; a === a0 ? c.moveTo(x, y) : c.lineTo(x, y); }
  c.stroke(); c.restore();
}
function chrome(c, x, y, w, url) {
  c.fillStyle = '#dedcd8'; c.fillRect(x, y, w, 11);
  ['#d8655a', '#e0b453', '#79b45e'].forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.arc(x + 5 + i * 4.5, y + 5.5, 1.4, 0, 6.283); c.fill(); });
  c.fillStyle = '#f7f6f3'; DS.rr(c, x + 20, y + 2.6, w - 26, 5.8, 2.9); c.fill();
  DS.text(c, url, x + 24, y + 7.2, 2.5, { ...F, col: '#6a6864' });
}
function build(p) {
  const w = Number(p.w) || 300, d = w * (Number(p.ratio) || .72), lift = Number(p.lift) || .8, mode = p.mode || 'auction', query = String(p.query || '');
  const o = new THREE.Group(), body = new THREE.Group(); o.add(body);
  const print = DS.print(w, d, (c, W, D, s) => {
    const paper = DS.asset(String(p.img || ''));
    if (paper) c.drawImage(paper.img, 0, 0, W, D); else { c.fillStyle = '#f2f1ec'; c.fillRect(0, 0, W, D); }
    // the page is laid out 200 units wide, whatever the sheet's size, so it reads at the size a printout is seen
    const u = W / 200, PH = D / u, M = 14, X = M, Y = M * 1.05, IW = 200 - 2 * M;
    c.save(); c.scale(u, u);
    if (mode === 'search') {
      const qs = Array.isArray(p.queries) && p.queries.length ? p.queries.map(String) : [query], Q = qs[Math.max(0, Math.min(qs.length - 1, s?.qi ?? 0))];
      chrome(c, X, Y, IW, 'https://www.google.com/search?q=' + encodeURI(Q.replace(/ /g, '+')));
      const logo = p.logo && DS.asset(String(p.logo));
      const ly = Y + 26;
      if (logo) { const lw = IW * .3, lh = lw * ((logo.img.naturalHeight || 1) / (logo.img.naturalWidth || 3)); c.drawImage(logo.img, X + IW / 2 - lw / 2, ly, lw, lh); }
      const by = ly + IW * .14, bw = IW * .74, bx = X + IW / 2 - bw / 2;
      c.fillStyle = '#ffffff'; c.strokeStyle = '#c9c7c2'; c.lineWidth = .5; DS.rr(c, bx, by, bw, 12, 6); c.fill(); c.stroke();
      const n = Math.round(Q.length * DS.clamp01(s?.t ?? 1));
      const tw = DS.text(c, Q.slice(0, n), bx + 7, by + 8.2, 4.6, { ...F, col: '#1d1d1b' });
      if (n < Q.length || (s?.t ?? 1) < 1) { c.fillStyle = '#1d1d1b'; c.fillRect(bx + 8 + tw, by + 2.6, .5, 7); }
      c.strokeStyle = '#7b7975'; c.lineWidth = .9; c.beginPath(); c.arc(bx + bw - 8, by + 5.6, 2.3, 0, 6.283); c.stroke(); c.beginPath(); c.moveTo(bx + bw - 6.3, by + 7.3); c.lineTo(bx + bw - 4.6, by + 9); c.stroke();
      const k = DS.clamp01(s?.none ?? 0);
      if (k > 0) {
        c.globalAlpha = .93 * k; const ty = by + 26;
        DS.text(c, 'Your search - ' + Q + ' - did not match any documents.', X + IW * .1, ty, 3.3, { ...F, col: '#2a2927' });
        ['Suggestions:', '•  Make sure all words are spelled correctly.', '•  Try different keywords.', '•  Try more general keywords.'].forEach((t, i) => DS.text(c, t, X + IW * .1, ty + 10 + i * 6.4, 2.7, { ...F, col: '#55534f' }));
      }
    } else {
      chrome(c, X, Y, IW, 'https://auction.example/antiques/photo?city=moscow');
      DS.text(c, 'АНТИКВАРНЫЙ АУКЦИОН', X + 2, Y + 21, 5.2, { ...F, face: 'strong', col: '#2d2b28' });
      DS.text(c, 'Москва · Фото и негативы', X + IW - 2, Y + 21, 3, { ...F, col: '#6a6864', align: 'right' });
      c.fillStyle = '#cfccc5'; c.fillRect(X, Y + 25, IW, .4);
      // the feed: rows in their frame, moved by scroll; the lot of negatives lit by pick, its count ringed by mark
      const top = Y + 28, bot = PH - M * .8, row = 20, sc = s?.sc ?? 0, pick = DS.clamp01(s?.pk ?? 0), lot = p.lot && DS.asset(String(p.lot));
      c.save(); c.beginPath(); c.rect(X, top, IW, bot - top); c.clip();
      LOTS.forEach((L, i) => {
        const y = top + 3 + (i - sc) * row; if (y < top - row || y > bot) return;
        const on = i === TARGET;
        c.save(); c.globalAlpha = on ? 1 : 1 - pick * .55;
        if (on && pick > 0) { c.fillStyle = `rgba(250,236,120,${.55 * pick})`; c.fillRect(X, y - 2, IW, row - 2); }
        icon(c, L[3], X + 2, y, 22, 15, on && lot ? lot.img : null);
        DS.text(c, L[0], X + 28, y + 6, 3.4, { ...F, face: on ? 'strong' : 'label', col: '#242321' });
        DS.text(c, L[1], X + 28, y + 11.6, 2.3, { ...F, col: '#77746e' });
        DS.text(c, L[2], X + IW - 2, y + 6, 3.4, { ...F, face: 'strong', col: '#242321', align: 'right' });
        c.fillStyle = '#e3e0d9'; c.fillRect(X, y + row - 3, IW, .3);
        c.restore();
      });
      c.restore();
      // the count, ringed where the lot stands now
      const y = top + 3 + (TARGET - sc) * row, cw = DS.textWidth('≈ 500 шт.', 3.4, { ...F, face: 'strong' }), cx = X + 28 + DS.textWidth('Негативы 1941–1945, оригиналы, ', 3.4, { ...F, face: 'strong' }) + cw / 2;
      c.restore(); c.save(); c.scale(u, u);
      ring(c, cx, y + 4.8, cw * .75, 4.6, DS.clamp01(s?.mk ?? 0), 1.1);
    }
    c.restore();
  }, { ppu: Math.min(7, 2200 / Math.max(w, d)), depthWrite: true, rough: .9, state: null });
  // a single plane facing up: under PCF three draws a mesh's back faces into the shadow map, so it casts only if both sides do
  print.material.shadowSide = THREE.DoubleSide;
  print.material.transparent = false; print.material.alphaToCoverage = true;
  print.castShadow = true; print.material.alphaTest = .5; print.material.color.setScalar(Number(p.light) || .92);
  print.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: print.material.map, alphaTest: .5 });
  body.add(DS.named(print, 'printout'));
  o.userData.k = { body, print, lift, ids: [p.img, p.lot, p.logo].filter(Boolean).map(String), away: Array.isArray(p.away) && p.away.length === 2 ? p.away : [0, -900] };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, e = DS.ease.out(DS.clamp01(ch.in ?? 1)), out = DS.ease.inOut(DS.clamp01(ch.out ?? 0));
  k.body.visible = e > .002 && out < .999;
  k.body.position.set(k.away[0] * out, k.lift + (1 - e) * 80 + out * 6, k.away[1] * out);
  k.body.rotation.y = (1 - e) * .12 - out * .1;
  const q = v => Math.round(DS.clamp01(v) * 40) / 40;
  DS.reprint(k.print, { r: DS.ready(k.ids), sc: Math.round((ch.scroll ?? 0) * 60) / 60, pk: q(ch.pick ?? 0), mk: q(ch.mark ?? 0), t: q(ch.type ?? 1), none: q(ch.none ?? 0), qi: Math.floor(ch.q ?? 0) });
}


