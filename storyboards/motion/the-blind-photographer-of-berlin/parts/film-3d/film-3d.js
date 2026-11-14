// A strip of 35 mm black-and-white negative lying on the desk: 35 mm wide, frames 36 × 24 mm on a 38 mm pitch, the
// sprocket holes cut through (the desk shows in them), its frames the board's photos (params.photos) turned negative,
// a Soviet maker's edge print and frame numbers. out slides it out toward the camera from under what it lies beneath
// (params.slide mm); glow lights its frames from below, amber, as film held to a lamp; in fades it in.
const FW = 35, PITCH = 38;

function face(c, len, wd, p, imgs) {
  c.clearRect(0, 0, len, wd);
  // the base: dense grey-brown, a little clearer at the edges
  c.fillStyle = '#3b2a1c'; c.fillRect(0, 0, len, wd);
  c.fillStyle = 'rgba(160,120,70,.25)'; c.fillRect(0, 0, len, 4.2); c.fillRect(0, wd - 4.2, len, 4.2);
  // sprocket holes, cut through: 8 a frame on each edge
  c.globalCompositeOperation = 'destination-out';
  for (let x = 1.2; x < len - 2; x += 4.75) { c.beginPath(); c.roundRect(x, 1.1, 2, 2.8, .5); c.fill(); c.beginPath(); c.roundRect(x, wd - 3.9, 2, 2.8, .5); c.fill(); }
  c.globalCompositeOperation = 'source-over';
  // the frames: each photo as a negative (dark sky, clear shadows)
  const n = Math.floor((len - 4) / PITCH);
  for (let i = 0; i < n; i++) {
    const fx = 4 + i * PITCH, fy = (wd - 24) / 2, img = imgs[i % Math.max(1, imgs.length)];
    c.fillStyle = '#c9bca4'; c.fillRect(fx, fy, 36, 24);
    if (img) {
      c.save(); c.beginPath(); c.rect(fx, fy, 36, 24); c.clip();
      const k = Math.max(36 / img.width, 24 / img.height), iw = img.width * k, ih = img.height * k;
      c.filter = 'grayscale(1) invert(1) contrast(1.1) sepia(.35) brightness(.92)';
      c.drawImage(img, fx + 18 - iw / 2, fy + 12 - ih / 2, iw, ih); c.restore();
    }
    // the edge print: frame numbers and the maker
    c.fillStyle = 'rgba(232,196,140,.75)'; c.font = `700 1.9px ${FONTS.ui}`; c.textBaseline = 'middle';
    // between the hole rows and the frame: numbers below, the maker above
    c.fillText(String(i + 12), fx + 1, wd - 4.7);
    if (i % 2 === 0) c.fillText('ТАСМА · ФОТОПЛЁНКА', fx + 9, 4.7);
  }
}

function build(p) {
  const frames = p.frames ?? 5, len = 4 + frames * PITCH + 2, wd = FW;
  const o = new THREE.Group(), st = { imgs: [] };
  const s = sheet(len, wd, (c, L, D) => face(c, L, D, p, st.imgs), { ppm: 10, t: .15, curl: p.curl ?? .3, cut: true, emissive: true, paper: '#ffffff', rough: .28 });
  s.userData.top.material.emissive = new THREE.Color(P.amber);
  o.add(named(s, 'film'));
  o.userData.s = s; o.userData.st = st; o.userData.drawn = ''; o.userData.len = len;
  (p.photos || []).forEach((url, i) => photoImage(url, img => { st.imgs[i] = img; o.userData.drawn = ''; }));
  return o;
}

function update(o, p, ch) {
  const st = o.userData.st, s = o.userData.s;
  (p.photos || []).forEach((url, i) => { if (!st.imgs[i]) st.imgs[i] = photoImage(url); });
  const key = st.imgs.filter(Boolean).length;
  if (key !== o.userData.drawn) { sheetRedraw(s, (c, L, D) => face(c, L, D, p, st.imgs)); o.userData.drawn = key; }
  const out = eio(Math.max(0, Math.min(1, ch.out ?? 1))), slide = p.slide ?? 120;
  // it comes out toward the camera (+z), from under the card it lay beneath
  s.position.z = -(1 - out) * slide;
  s.userData.top.material.emissiveIntensity = (ch.glow ?? 0) * 1.6;
  fadeTo(s, Math.max(0, Math.min(1, (ch.in ?? 1) * 3)));
}
