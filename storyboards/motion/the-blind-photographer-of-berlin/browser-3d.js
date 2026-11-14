// A browser window of 2016 printed on a card and lying on the desk, taped down at two corners: a Moscow online auction
// in Russian, its feed of lots (a samovar, a FED camera, military postcards, medals…). scroll runs the feed (in rows);
// pick lights the lot of wartime negatives and dims the rest; mark rings its count, "≈ 500 шт.", in red pencil.
// params.lot is the negatives' thumbnail (a board picture, drawn as a negative); params.w the card's width in mm.
const ROW = 27, HEAD = 26, TOP = 15;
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

function icon(c, kind, x, y, w, h, img) {
  c.save(); c.fillStyle = '#ecebe6'; c.fillRect(x, y, w, h);
  c.strokeStyle = '#6b665e'; c.fillStyle = '#8a847a'; c.lineWidth = .5;
  const cx = x + w / 2, cy = y + h / 2;
  if (kind === 'negatives') {
    // a strip of negative: dark base, sprocket holes, three frames of the photo turned to a negative
    c.fillStyle = '#2b2219'; c.fillRect(x, y + h * .14, w, h * .72);
    c.fillStyle = '#d9d1c2';
    for (let i = 0; i < 9; i++) { c.fillRect(x + 1 + i * (w - 2) / 9, y + h * .17, 1.1, 1.3); c.fillRect(x + 1 + i * (w - 2) / 9, y + h * .78, 1.1, 1.3); }
    for (let i = 0; i < 3; i++) {
      const fx = x + 1.2 + i * (w - 2.4) / 3, fw = (w - 2.4) / 3 - .8, fy = y + h * .27, fh = h * .46;
      if (img) { c.save(); c.filter = 'grayscale(1) invert(1) sepia(.5) contrast(1.15)'; c.drawImage(img, img.width * (.08 + i * .3), 0, img.width * .3, img.height, fx, fy, fw, fh); c.restore(); }
      else { c.fillStyle = '#a99a80'; c.fillRect(fx, fy, fw, fh); }
    }
  } else if (kind === 'samovar') { c.beginPath(); c.ellipse(cx, cy + 1, w * .22, h * .3, 0, 0, Math.PI * 2); c.fill(); c.fillRect(cx - 1, y + 2, 2, 4); c.fillRect(cx - w * .3, cy + h * .25, w * .6, 1.4); }
  else if (kind === 'camera') { c.fillRect(cx - w * .32, cy - h * .2, w * .64, h * .42); c.fillStyle = '#3f3b35'; c.beginPath(); c.arc(cx, cy + 1, h * .17, 0, Math.PI * 2); c.fill(); }
  else if (kind === 'cards') { for (let i = 0; i < 3; i++) { c.fillStyle = ['#c9b99a', '#b5a586', '#dccdb0'][i]; c.save(); c.translate(cx, cy); c.rotate((i - 1) * .18); c.fillRect(-w * .26, -h * .3, w * .52, h * .6); c.strokeRect(-w * .26, -h * .3, w * .52, h * .6); c.restore(); } }
  else if (kind === 'medal') { c.fillStyle = '#b08a4f'; c.beginPath(); c.arc(cx, cy + 2, h * .22, 0, Math.PI * 2); c.fill(); c.fillStyle = '#7a3b30'; c.fillRect(cx - 2.5, y + 1.5, 5, h * .28); }
  else if (kind === 'badge') { c.fillStyle = '#9c3a2e'; c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? h * .14 : h * .32, a = -Math.PI / 2 + i * Math.PI / 5; c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } c.fill(); }
  else if (kind === 'record') { c.fillStyle = '#26231f'; c.beginPath(); c.arc(cx, cy, h * .36, 0, Math.PI * 2); c.fill(); c.fillStyle = '#a3473a'; c.beginPath(); c.arc(cx, cy, h * .1, 0, Math.PI * 2); c.fill(); }
  else if (kind === 'binocular') { c.fillStyle = '#3f3b35'; c.fillRect(cx - w * .3, cy - h * .2, w * .25, h * .45); c.fillRect(cx + w * .05, cy - h * .2, w * .25, h * .45); }
  else if (kind === 'helmet') { c.fillStyle = '#5b5a44'; c.beginPath(); c.ellipse(cx, cy + 2, w * .32, h * .3, 0, Math.PI, 0); c.fill(); c.fillRect(cx - w * .36, cy + 1.5, w * .72, 1.4); }
  else if (kind === 'watch') { c.fillStyle = '#b5b0a5'; c.beginPath(); c.arc(cx, cy + 1, h * .3, 0, Math.PI * 2); c.fill(); c.fillStyle = '#f4f1ea'; c.beginPath(); c.arc(cx, cy + 1, h * .23, 0, Math.PI * 2); c.fill(); }
  c.restore();
}

function pencilRing(c, cx, cy, rx, ry, k, seed) {
  if (k <= 0) return;
  const rnd = rng(seed), end = -Math.PI * .7 + Math.PI * 2.25 * k;
  c.save(); c.strokeStyle = 'rgba(179,52,43,.88)'; c.lineCap = 'round';
  for (let pass = 0; pass < 3; pass++) {
    c.lineWidth = .55 - pass * .12; c.beginPath();
    for (let a = -Math.PI * .7; a <= end; a += .05) {
      const wob = 1 + Math.sin(a * 3 + pass) * .04 + (rnd() - .5) * .015, grow = 1 + (a + Math.PI * .7) * .025;
      const px = cx + Math.cos(a) * rx * wob * grow + pass * .25, py = cy + Math.sin(a) * ry * wob * grow - pass * .2;
      a <= -Math.PI * .7 + .001 ? c.moveTo(px, py) : c.lineTo(px, py);
    }
    c.stroke();
  }
  c.restore();
}

function page(c, w, d, st) {
  const ui = FONTS.ui;
  c.fillStyle = '#fbfaf6'; c.fillRect(0, 0, w, d);
  // the window: tab strip and address bar
  c.fillStyle = '#dedcd6'; c.fillRect(0, 0, w, 8);
  [['#e4685d', 4], ['#e6b84d', 8], ['#7fbf5a', 12]].forEach(([col, x]) => { c.fillStyle = col; c.beginPath(); c.arc(x, 4, 1.3, 0, Math.PI * 2); c.fill(); });
  c.fillStyle = '#f7f6f2'; c.beginPath(); c.moveTo(19, 8); c.lineTo(21, 2.2); c.lineTo(78, 2.2); c.lineTo(80, 8); c.fill();
  c.font = `500 2.6px ${ui}`; c.fillStyle = '#3a3833'; c.textBaseline = 'middle'; c.fillText('Аукцион · Антиквариат — Москва', 24, 5.2);
  c.fillStyle = '#f7f6f2'; c.fillRect(0, 8, w, TOP - 8);
  c.fillStyle = '#9b978e'; c.font = `600 3.4px ${ui}`; c.fillText('‹  ›  ↻', 4, 11.6);
  c.fillStyle = '#ffffff'; c.strokeStyle = '#cfccc4'; c.lineWidth = .3; c.beginPath(); c.roundRect(24, 9.3, w - 60, 4.6, 2.3); c.fill(); c.stroke();
  c.fillStyle = '#3d8a46'; c.font = `500 2.5px ${ui}`; c.fillText('🔒 https://', 26.5, 11.65);
  c.fillStyle = '#4a4740'; c.fillText('/moskva/antikvariat/foto-i-negativy?sort=new', 39, 11.65);
  c.strokeStyle = '#d6d3cb'; c.beginPath(); c.moveTo(0, TOP); c.lineTo(w, TOP); c.stroke();
  // the site's header
  c.fillStyle = '#23364f'; c.fillRect(0, TOP, w, HEAD - TOP);
  c.fillStyle = '#ffffff'; c.font = `800 5px ${ui}`; c.fillText('АУКЦИОН', 7, TOP + 5.6);
  c.font = `400 2.6px ${ui}`; c.fillStyle = '#c7d2e2'; c.fillText('Москва · антиквариат и коллекции', 37, TOP + 5.8);
  c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(w - 96, TOP + 2.6, 70, 5.8, 1); c.fill();
  c.fillStyle = '#55524b'; c.font = `400 2.7px ${ui}`; c.fillText('фото, негативы, война', w - 93, TOP + 5.6);
  c.fillStyle = '#e8a53a'; c.beginPath(); c.roundRect(w - 24, TOP + 2.6, 18, 5.8, 1); c.fill();
  c.fillStyle = '#23364f'; c.font = `700 2.7px ${ui}`; c.fillText('Найти', w - 20.5, TOP + 5.6);
  // the categories down the left
  c.fillStyle = '#f1efe9'; c.fillRect(0, HEAD, 54, d - HEAD);
  c.fillStyle = '#23364f'; c.font = `700 3px ${ui}`; c.fillText('Категории', 6, HEAD + 6);
  ['Антиквариат', 'Фото и негативы', 'Военная история', 'Открытки', 'Нумизматика', 'Фалеристика', 'Техника СССР', 'Книги'].forEach((s, i) => {
    c.font = `${i === 1 ? 700 : 400} 2.6px ${ui}`; c.fillStyle = i === 1 ? '#1f5fbf' : '#4a4740'; c.fillText(s, 6, HEAD + 12 + i * 5.2);
  });
  // the feed, run by scroll
  const fx = 60, fw = w - fx - 6, f0 = HEAD + 3;
  c.save(); c.beginPath(); c.rect(fx - 2, f0, fw + 4, d - f0); c.clip();
  const off = st.scroll * ROW;
  LOTS.forEach(([title, meta, price, kind], i) => {
    const y = f0 + 2 + i * ROW - off;
    if (y < f0 - ROW || y > d) return;
    const hit = i === TARGET, dim = hit ? 0 : st.pick * .55;
    c.save(); c.globalAlpha = 1 - dim;
    c.fillStyle = hit && st.pick > 0 ? `rgba(255,236,196,${.85 * st.pick})` : '#ffffff';
    c.strokeStyle = hit && st.pick > 0 ? `rgba(214,140,40,${st.pick})` : '#e3e0d8'; c.lineWidth = hit ? .3 + st.pick * .7 : .3;
    c.beginPath(); c.roundRect(fx, y, fw, ROW - 3, 1.4); c.fill(); c.stroke();
    icon(c, kind, fx + 2.5, y + 2.5, 30, ROW - 8, hit ? st.img : null);
    c.fillStyle = '#1f5fbf'; c.font = `${hit ? 700 : 600} 3.5px ${ui}`; c.textBaseline = 'alphabetic'; c.fillText(title, fx + 37, y + 8.5);
    c.fillStyle = '#7a766d'; c.font = `400 2.6px ${ui}`; c.fillText(meta, fx + 37, y + 14);
    c.fillStyle = '#23201c'; c.font = `800 4.4px ${ui}`; c.textAlign = 'right'; c.fillText(price, fx + fw - 4, y + 9.5); c.textAlign = 'left';
    c.fillStyle = '#e8a53a'; c.beginPath(); c.roundRect(fx + fw - 26, y + ROW - 11, 22, 5, 1); c.fill();
    c.fillStyle = '#23364f'; c.font = `700 2.5px ${ui}`; c.textAlign = 'center'; c.fillText('Сделать ставку', fx + fw - 15, y + ROW - 7.6); c.textAlign = 'left';
    if (hit) {
      // its count, ringed in red pencil
      c.font = `700 3.5px ${ui}`; const tw = c.measureText('Негативы 1941–1945, оригиналы, ').width, qw = c.measureText('≈ 500 шт.').width;
      pencilRing(c, fx + 37 + tw + qw / 2, y + 7.4, qw * .68, 3.6, st.mark, 31);
    }
    c.restore();
  });
  c.restore();
  // a thin scrollbar that moves with the feed
  c.fillStyle = '#d7d4cc'; c.fillRect(w - 3, f0, 1.2, d - f0);
  c.fillStyle = '#9e9a91'; c.fillRect(w - 3, f0 + (d - f0 - 26) * Math.min(1, st.scroll / (LOTS.length - 4)), 1.2, 26);
}

function tape(w, d, ry) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), paperMat(P.tape, w, d, { transparent: true }));
  m.material.opacity = .82; m.rotation.x = -Math.PI / 2; m.rotation.z = ry; m.userData.flat = true; m.receiveShadow = true;
  return m;
}

function build(p) {
  const w = p.w ?? 300, d = w * (p.ratio ?? .66);
  const o = new THREE.Group();
  const st = { scroll: 0, pick: 0, mark: 0, img: null };
  const card = sheet(w, d, (c, W, D) => page(c, W, D, st), { ppm: 6, t: .5, curl: 1.2, paper: '#ece3d0', edge: '#e8e0cc', rough: 1 });
  o.add(named(card, 'card'));
  // masking tape over two corners
  const t1 = tape(34, 12, .7); t1.position.set(-w / 2 + 6, .8, -d / 2 + 6); o.add(t1);
  const t2 = tape(34, 12, .7); t2.position.set(w / 2 - 6, .8, d / 2 - 6); o.add(t2);
  o.userData.st = st; o.userData.card = card; o.userData.drawn = '';
  if (p.lot) photoImage(p.lot, img => { st.img = img; o.userData.drawn = ''; });
  return o;
}

function update(o, p, ch) {
  const st = o.userData.st;
  st.scroll = ch.scroll ?? 0; st.pick = Math.max(0, Math.min(1, ch.pick ?? 0)); st.mark = Math.max(0, Math.min(1, ch.mark ?? 0));
  if (!st.img && p.lot) st.img = photoImage(p.lot);
  const key = `${st.scroll.toFixed(3)}|${st.pick.toFixed(3)}|${st.mark.toFixed(3)}|${!!st.img}`;
  if (key !== o.userData.drawn) { sheetRedraw(o.userData.card, (c, W, D) => page(c, W, D, st)); o.userData.drawn = key; }
}
