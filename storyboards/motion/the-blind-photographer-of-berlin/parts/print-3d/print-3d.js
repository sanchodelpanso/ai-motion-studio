// An old print lying on the desk: kind "photo" is a black-and-white photograph (params.photo, a board picture) toned a
// little warm on a white border; kind "postcard" is a wartime postcard seen from its back (ПОЧТОВАЯ КАРТОЧКА, the
// address lines, a stamp box, a few words in ink), so it reads as a postcard at a glance. in drops it onto the desk
// (falling from a hand's height, turning a little, settling); cross strikes it out with two strokes of red pencil;
// out slides it off toward params.away ([dx, dz] mm).

function stroke(c, x0, y0, x1, y1, k, seed) {
  if (k <= 0) return;
  const rnd = rng(seed);
  c.save(); c.strokeStyle = 'rgba(179,52,43,.9)'; c.lineCap = 'round';
  for (let pass = 0; pass < 3; pass++) {
    c.lineWidth = 1.1 - pass * .25; c.beginPath();
    const n = 30;
    for (let i = 0; i <= n * k; i++) {
      const u = i / n, j = (rnd() - .5) * .5;
      const px = x0 + (x1 - x0) * u + j + pass * .35, py = y0 + (y1 - y0) * u + Math.sin(u * 5 + pass) * .8 + j;
      i ? c.lineTo(px, py) : c.moveTo(px, py);
    }
    c.stroke();
  }
  c.restore();
}

function face(c, w, d, p, img, cross) {
  if (p.kind === 'postcard') {
    c.fillStyle = '#efe5cf'; c.fillRect(0, 0, w, d);
    c.fillStyle = '#4b3f33'; c.font = `700 ${w * .052}px ${FONTS.serif}`; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.fillText('ПОЧТОВАЯ КАРТОЧКА', w / 2, d * .16);
    c.strokeStyle = 'rgba(75,63,51,.7)'; c.lineWidth = .35;
    c.beginPath(); c.moveTo(w * .5, d * .24); c.lineTo(w * .5, d * .92); c.stroke();
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(w * .55, d * (.5 + i * .11)); c.lineTo(w * .94, d * (.5 + i * .11)); c.stroke(); }
    c.setLineDash([1.2, 1]); c.strokeRect(w * .76, d * .24, w * .17, d * .2); c.setLineDash([]);
    c.font = `400 ${w * .03}px ${FONTS.serif}`; c.fillStyle = '#6a5b4a'; c.fillText('Место', w * .845, d * .33); c.fillText('для марки', w * .845, d * .38);
    c.textAlign = 'left'; c.font = `400 ${w * .045}px ${FONTS.hand}`; c.fillStyle = 'rgba(31,47,107,.8)';
    ['Дорогая мама,', 'жив, здоров,', 'скоро напишу', 'подробнее.'].forEach((s, i) => c.fillText(s, w * .06, d * (.34 + i * .13)));
    c.fillText('Москва, ул. Горького', w * .56, d * .48);
  } else {
    const b = Math.min(w, d) * .07;
    c.fillStyle = '#f3ece0'; c.fillRect(0, 0, w, d);
    c.fillStyle = '#3a342c'; c.fillRect(b, b, w - 2 * b, d - 2 * b);
    if (img) {
      c.save(); c.beginPath(); c.rect(b, b, w - 2 * b, d - 2 * b); c.clip();
      const k = Math.max((w - 2 * b) / img.width, (d - 2 * b) / img.height), iw = img.width * k, ih = img.height * k;
      c.filter = 'grayscale(1) sepia(.3) contrast(1.06) brightness(.98)';
      c.drawImage(img, w / 2 - iw / 2, d / 2 - ih / 2, iw, ih); c.restore();
    }
    // age: a warm wash and a soft dark edge inside the border
    const g = c.createRadialGradient(w / 2, d / 2, Math.min(w, d) * .25, w / 2, d / 2, Math.hypot(w, d) * .55);
    g.addColorStop(0, 'rgba(120,80,40,0)'); g.addColorStop(1, 'rgba(70,45,20,.35)'); c.fillStyle = g; c.fillRect(b, b, w - 2 * b, d - 2 * b);
  }
  stroke(c, w * .1, d * .12, w * .9, d * .88, Math.min(1, cross * 2), 11);
  stroke(c, w * .88, d * .1, w * .12, d * .9, Math.max(0, cross * 2 - 1), 23);
}

function build(p) {
  const w = p.w || 110, d = w * (p.ratio || (p.kind === 'postcard' ? .66 : .72));
  const o = new THREE.Group(), st = { img: null, cross: 0 };
  const s = sheet(w, d, (c, W, D) => face(c, W, D, p, st.img, 0), { ppm: 7, t: .35, curl: p.curl ?? 1.5, paper: '#ffffff', edge: '#e6dcc6', rough: p.kind === 'postcard' ? 1 : .75 });
  o.add(named(s, 'print'));
  o.userData.s = s; o.userData.st = st; o.userData.drawn = '';
  if (p.photo) photoImage(p.photo, img => { st.img = img; o.userData.drawn = ''; });
  return o;
}

function update(o, p, ch) {
  const st = o.userData.st, inP = Math.max(0, Math.min(1, ch.in ?? 1)), out = Math.max(0, Math.min(1, ch.out ?? 0));
  st.cross = Math.max(0, Math.min(1, ch.cross ?? 0));
  if (!st.img && p.photo) st.img = photoImage(p.photo);
  const key = `${st.cross.toFixed(3)}|${!!st.img}`;
  if (key !== o.userData.drawn) { sheetRedraw(o.userData.s, (c, W, D) => face(c, W, D, p, st.img, st.cross)); o.userData.drawn = key; }
  // the drop: from 70 mm up, turning 12° as it falls, a small settle as it lands; the slide away along the desk
  const e = ease(inP), aw = p.away || [260, 40], so = eio(out);
  const s = o.userData.s;
  s.position.set(aw[0] * so, 70 * (1 - e) * (1 - e) + .2, aw[1] * so);
  s.rotation.y = (1 - e) * .21 + so * .15;
  s.rotation.x = (1 - e) * .12;
  fadeTo(s, Math.min(1, inP * 3) * (1 - Math.max(0, out - .7) / .3));
}
