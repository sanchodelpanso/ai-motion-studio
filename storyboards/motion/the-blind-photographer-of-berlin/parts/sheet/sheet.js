// A piece of paper lying on the desk, generated on this Mac and cut out along its own edge (tools/imagegen.ts): a file
// card, a sticky note, a kraft tag, an envelope, a typed page, a photo print's card. params.img (asset), params.w (mm),
// params.ratio (its height over its width), params.lift (mm above the desk: what lies on what), params.light (how much
// of the light it takes back: under 1 keeps a pale picture from blowing out), params.sat (its paper's colour: under 1
// mutes a bright generated map toward the references' quiet colour).
// A real photograph set into it: params.photo (asset), params.pbox [u0, v0, u1, v1] (where on the card, 0–1),
// params.crop [u0, v0, u1, v1] (the part of the photo), params.tone sepia | bw | color | neg (a film negative) | halftone;
// params.pfill: a colour for the photo's place when there is no photo (an empty frame).
// Everything readable is typed or written on it here, never generated: params.fields [{at: [u, v] (left end and
// baseline, 0–1), text, px (capital height, mm), font (marker | hand | plexcyr | the theme's), face, col, align, rot°,
// reveal type | wipe, ch (the channel that writes it: type, type2, type3), fit (the most of the sheet's width it may
// take: a longer line is set smaller)}], each channel writing its fields in order.
// params.stamp [text, sub, u, v, rotation°, px, colour, font]: a rubber stamp landing on channel stamp (font plexcyr for Russian). params.mark
// [[u0, v0, u1, v1], …]: yellow highlighter drawn on channel mark. params.lines [{pts: [[u, v], …], col, w (mm), head,
// ch: a1–a4}]: marker lines drawn on it (a ring, an underline, an arrow), moving with it. params.clip [u, v, rotation°]:
// a steel paper clip over its edge. params.pin [u, v]: a red push pin. params.under [[u, v], …] and params.underCol: an outline filled under the picture,
// what its see-through gaps show (a box's dark inside). params.ink 1: nothing but ink (a stamp or words with no paper: no shadow). params.away [dx, dz] (mm): where out slides it; params.from [dx, dz]: in slides it
// in from there along the desk instead of dropping it (a big sheet arriving under others).
// params.path [[dx, dz], …]: a glide along the desk on channel u (a pin moving along a route).
// Channels: in (dropped onto the desk, turning as it settles), out (slid away), type…, stamp, mark, a1–a4, u.
const TONED = new Map();
// a photo in a tone, once per picture and tone: drawn small enough to be cheap, as the print shows it
function toned(a, tone) {
  const key = `${a.img.src || a.img.currentSrc || ''}|${tone}`;
  if (TONED.has(key)) return TONED.get(key);
  const iw = a.img.naturalWidth || a.img.width, ih = a.img.naturalHeight || a.img.height, k = Math.min(1, 1400 / Math.max(iw, ih));
  const w = Math.max(2, Math.round(iw * k)), h = Math.max(2, Math.round(ih * k)), cv = new OffscreenCanvas(w, h), c = cv.getContext('2d', { willReadFrequently: true });
  c.drawImage(a.img, 0, 0, w, h);
  if (tone !== 'color') {
    let d; try { d = c.getImageData(0, 0, w, h); } catch { TONED.set(key, cv); return cv; }
    const p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      let l = (.299 * p[i] + .587 * p[i + 1] + .114 * p[i + 2]) / 255;
      l = Math.min(1, Math.max(0, (l - .5) * 1.12 + .5));
      if (tone === 'neg') { const n = 1 - l; p[i] = 38 + n * 205; p[i + 1] = 24 + n * 170; p[i + 2] = 14 + n * 118; }
      else if (tone === 'bw') { p[i] = p[i + 1] = p[i + 2] = 18 + l * 222; }
      else { p[i] = 30 + l * 214; p[i + 1] = 24 + l * 204; p[i + 2] = 18 + l * 178; }
    }
    c.putImageData(d, 0, 0);
  }
  TONED.set(key, cv); return cv;
}
function halftone(c, img, x, y, w, h, cell) {
  const cw = Math.max(8, Math.round(w / cell)), chh = Math.max(8, Math.round(h / cell));
  const sc = new OffscreenCanvas(cw, chh), sx = sc.getContext('2d', { willReadFrequently: true });
  sx.fillStyle = '#ffffff'; sx.fillRect(0, 0, cw, chh); sx.drawImage(img, 0, 0, cw, chh);
  let px; try { px = sx.getImageData(0, 0, cw, chh).data; } catch { c.drawImage(img, x, y, w, h); return; }
  c.fillStyle = '#ece6da'; c.fillRect(x, y, w, h); c.fillStyle = '#1d1a17';
  const dx = w / cw, dy = h / chh;
  for (let j = 0; j < chh; j++) for (let i = 0; i < cw; i++) {
    const q = (j * cw + i) * 4, l = (.299 * px[q] + .587 * px[q + 1] + .114 * px[q + 2]) / 255, r = Math.sqrt(1 - Math.min(1, l * 1.04)) * .66 * Math.min(dx, dy);
    if (r > .04) { c.beginPath(); c.arc(x + (i + .5) * dx, y + (j + .5) * dy, r, 0, 6.283); c.fill(); }
  }
}
// a rubber stamp: a double frame and its words in ink, worn (seeded specks where the ink did not take)
function stamp(c, st, W, D, k) {
  const [t1, t2, u, v, deg, px0, col, font] = st, px = Number(px0) || 18, face = 'strong', fo = font ? { face, font } : { face };
  const w1 = DS.textWidth(String(t1 || ''), px, fo), w2 = t2 ? DS.textWidth(String(t2), px, fo) : 0;
  const bw = Math.max(w1, w2) + px * 1.3, bh = (t2 ? px * 2 + px * .55 : px) + px * 1.1;
  const sc = 1 + (1 - k) * .3, al = Math.min(1, k * 1.6) * .86, kk = 6, cv = new OffscreenCanvas(Math.ceil(bw * kk), Math.ceil(bh * kk));
  const s = cv.getContext('2d'); s.scale(kk, kk); s.fillStyle = s.strokeStyle = col || '#b3302a'; s.lineJoin = 'round';
  s.lineWidth = px * .13; DS.rr(s, px * .12, px * .12, bw - px * .24, bh - px * .24, px * .22); s.stroke();
  s.lineWidth = px * .05; DS.rr(s, px * .3, px * .3, bw - px * .6, bh - px * .6, px * .14); s.stroke();
  DS.text(s, String(t1 || ''), bw / 2, px * .55 + px, px, { ...fo, align: 'center' });
  if (t2) DS.text(s, String(t2), bw / 2, px * .55 + px * 2.55, px, { ...fo, align: 'center' });
  s.setTransform(1, 0, 0, 1, 0, 0); s.globalCompositeOperation = 'destination-out';
  const r = DS.rng(DS.seed(String(t1) + t2) * 1000);
  for (let i = 0; i < 900; i++) { s.globalAlpha = .35 + r() * .65; s.beginPath(); s.arc(r() * cv.width, r() * cv.height, (.4 + r() * r() * 3.2) * kk * .25, 0, 6.283); s.fill(); }
  c.save(); c.globalAlpha = al; c.translate(u * W, v * D); c.rotate((Number(deg) || 0) * Math.PI / 180); c.scale(sc, sc);
  c.drawImage(cv, -bw / 2, -bh / 2, bw, bh); c.restore();
}
// a marker line through points (mm), a little unsteady, drawn to k (0–1), an open head at its end when asked
function markerLine(c, P, col, w, head, k, seed) {
  if (k <= 0 || P.length < 2) return;
  const pts = [], r = DS.rng(seed);
  for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c2 = P[i + 1], d = P[Math.min(P.length - 1, i + 2)];
    for (let s = 0; s < 16; s++) { const t = s / 16, t2 = t * t, t3 = t2 * t; pts.push([.5 * (2 * b[0] + (c2[0] - a[0]) * t + (2 * a[0] - 5 * b[0] + 4 * c2[0] - d[0]) * t2 + (3 * b[0] - a[0] - 3 * c2[0] + d[0]) * t3), .5 * (2 * b[1] + (c2[1] - a[1]) * t + (2 * a[1] - 5 * b[1] + 4 * c2[1] - d[1]) * t2 + (3 * b[1] - a[1] - 3 * c2[1] + d[1]) * t3)]); } }
  pts.push(P[P.length - 1]);
  const ph = r() * 6, n = Math.max(2, Math.round(pts.length * Math.min(1, k)));
  c.save(); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.globalAlpha = .92; c.beginPath();
  for (let i = 0; i < n; i++) { const q = pts[i], e = Math.sin(Math.PI * i / (pts.length - 1)); const x = q[0] + Math.sin(i * .21 + ph) * w * .2 * e, y = q[1] + Math.cos(i * .17 + ph) * w * .2 * e; i ? c.lineTo(x, y) : c.moveTo(x, y); }
  c.stroke();
  if (head && k >= .97) { const e = pts[pts.length - 1], b = pts[Math.max(0, pts.length - 6)], an = Math.atan2(e[1] - b[1], e[0] - b[0]), hd = w * 4;
    c.beginPath(); c.moveTo(e[0] - Math.cos(an - .55) * hd, e[1] - Math.sin(an - .55) * hd); c.lineTo(e[0], e[1]); c.lineTo(e[0] - Math.cos(an + .5) * hd, e[1] - Math.sin(an + .5) * hd); c.stroke(); }
  c.restore();
}
// a steel paper clip lying along x, its loops across z, about len mm long
function paperClip(len) {
  const L = len, pts = [], arc = (cx, cz, r, a0, a1) => { for (let i = 0; i <= 10; i++) { const a = a0 + (a1 - a0) * i / 10; pts.push(new THREE.Vector3(cx + Math.cos(a) * r, 0, cz + Math.sin(a) * r)); } };
  pts.push(new THREE.Vector3(L * .38, 0, 0)); arc(L - 4, 4, 4, -Math.PI / 2, Math.PI / 2);
  arc(3.2, 4.8, 3.2, Math.PI / 2, Math.PI * 1.5); arc(L - 8, 3.8, 2.2, -Math.PI / 2, Math.PI / 2);
  pts.push(new THREE.Vector3(L * .32, 0, 6));
  const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), 240, .75, 10, false), new THREE.MeshStandardMaterial({ color: '#b9bcc1', metalness: .9, roughness: .3 }));
  m.castShadow = true; m.position.set(-L / 2, 0, -4); const g = new THREE.Group(); g.add(m); return g;
}
const CH = ['type', 'type2', 'type3'];
// a list param given as it should be (its default is an empty list)
const given = (v, n) => Array.isArray(v) && v.length === n ? v.map(Number) : null;
function build(p) {
  const id = String(p.img || ''), w = Number(p.w) || 300, d = w * (Number(p.ratio) || .75), lift = Number(p.lift) || .6;
  const fields = Array.isArray(p.fields) ? p.fields : [], st = Array.isArray(p.stamp) && p.stamp.length ? p.stamp : null;
  const marks = Array.isArray(p.mark) ? p.mark : [], lines = Array.isArray(p.lines) ? p.lines : [];
  const total = Object.fromEntries(CH.map(c => [c, fields.filter(f => (f.ch || 'type') === c).reduce((s, f) => s + String(f.text || '').length, 0)]));
  const o = new THREE.Group(), body = new THREE.Group(); o.add(body);
  const print = DS.print(w, d, (c, W, D, s) => {
    // what shows through a cut-out's gaps (a box's dark inside), filled under its picture within an outline
    const ub = Array.isArray(p.under) && p.under.length > 2 ? p.under : null;
    if (ub) { c.fillStyle = p.underCol || '#3a2c20'; c.beginPath(); ub.forEach(([u, v], i) => i ? c.lineTo(u * W, v * D) : c.moveTo(u * W, v * D)); c.closePath(); c.fill(); }
    const a = DS.asset(id);
    if (a) { if (p.sat !== undefined && Number(p.sat) !== 1) c.filter = `saturate(${Number(p.sat)})`; c.drawImage(a.img, 0, 0, W, D); c.filter = 'none'; }
    const ph = p.photo && DS.asset(String(p.photo));
    if (!ph && given(p.pbox, 4) && p.pfill) { const [b0, b1, b2, b3] = given(p.pbox, 4); c.fillStyle = p.pfill; c.fillRect(b0 * W, b1 * D, (b2 - b0) * W, (b3 - b1) * D); }
    if (ph) {
      const [b0, b1, b2, b3] = given(p.pbox, 4) || [.08, .08, .92, .92], [c0, c1, c2, c3] = given(p.crop, 4) || [0, 0, 1, 1];
      const x = b0 * W, y = b1 * D, bw = (b2 - b0) * W, bh = (b3 - b1) * D;
      if (p.tone === 'halftone') halftone(c, ph.img, x, y, bw, bh, w / 200);
      else { const t = toned(ph, p.tone || 'sepia'), tw = t.width, th = t.height; c.drawImage(t, c0 * tw, c1 * th, (c2 - c0) * tw, (c3 - c1) * th, x, y, bw, bh); }
      // the print's surface: a faint sheen falling off to its edges, and a thin dark line where it meets its card
      const g = c.createLinearGradient(x, y, x + bw, y + bh); g.addColorStop(0, 'rgba(255,250,240,.06)'); g.addColorStop(1, 'rgba(40,30,20,.08)');
      c.fillStyle = g; c.fillRect(x, y, bw, bh); c.strokeStyle = 'rgba(40,32,24,.35)'; c.lineWidth = .3; c.strokeRect(x, y, bw, bh);
    }
    for (const [i, m] of marks.entries()) { const k = s?.m ?? 0; if (k <= 0) break; const [u0, v0, u1, v1] = m, x0 = u0 * W, x1 = x0 + (u1 - u0) * W * DS.clamp01(k * marks.length - i); c.fillStyle = 'rgba(240,222,60,.5)'; c.fillRect(x0, v0 * D, Math.max(0, x1 - x0), (v1 - v0) * D); }
    const left = Object.fromEntries(CH.map(ch => [ch, s?.[ch] ?? 0]));
    for (const f of fields) {
      const ch = f.ch || 'type'; if (left[ch] <= 0) continue;
      const str = String(f.text || ''), at = f.at || [0, 0], o2 = { font: f.font, face: f.face || 'label', col: f.col || '#161616', align: f.align, track: f.track ?? 0 };
      let px = Number(f.px) || 10;
      if (f.fit) { const tw = DS.textWidth(str, px, o2); if (tw > f.fit * W) px *= f.fit * W / tw; }
      c.save(); c.translate(at[0] * W, at[1] * D); if (f.rot) c.rotate(f.rot * Math.PI / 180);
      if (f.reveal === 'wipe') { const tw = DS.textWidth(str, px, o2), k = Math.min(1, left[ch] / Math.max(1, str.length)), x0 = f.align === 'center' ? -tw / 2 : f.align === 'right' ? -tw : 0;
        c.beginPath(); c.rect(x0 - px, -px * 1.6, (tw + px * 2) * k, px * 2.6); c.clip(); DS.text(c, str, 0, 0, px, o2); }
      else DS.text(c, str.slice(0, left[ch]), 0, 0, px, o2);
      c.restore(); left[ch] -= str.length;
    }
    for (const [i, l] of lines.entries()) markerLine(c, (l.pts || []).map(q => [q[0] * W, q[1] * D]), l.col || '#c8322b', Number(l.w) || 1.6, l.head, s?.[l.ch || 'a1'] ?? 0, DS.seed(id + i) * 1000);
    if (st && s?.st > 0) stamp(c, st, W, D, s.st);
  }, { ppu: Math.min(6, 1800 / Math.max(w, d)), depthWrite: true, rough: .9, state: null });
  // a single plane facing up: under PCF three draws a mesh's back faces into the shadow map, so it casts only if both sides do
  print.material.shadowSide = THREE.DoubleSide;
  // an opaque cut-out (its edge by alpha to coverage): seen through a lens's glass, which shows only what is opaque
  print.material.transparent = false; print.material.alphaToCoverage = true;
  print.castShadow = !p.ink; print.material.alphaTest = .5; print.material.color.setScalar(Number(p.light) || .9);
  print.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: print.material.map, alphaTest: .5 });
  body.add(DS.named(print, 'sheet'));
  if (given(p.clip, 3)) {
    const [u, v, deg] = given(p.clip, 3), cl = paperClip(Math.min(54, Math.max(36, w * .22)));
    cl.position.set(u * w - w / 2, .9, v * d - d / 2); cl.rotation.y = Math.PI / 2 + (Number(deg) || 0) * Math.PI / 180; body.add(DS.named(cl, 'clip'));
  }
  if (given(p.pin, 2)) {
    // a red push pin: a domed head on a short collar
    const [u, v] = given(p.pin, 2), pin = new THREE.Group(), red = new THREE.MeshStandardMaterial({ color: '#b5302a', roughness: .35, metalness: .05 });
    const headM = new THREE.Mesh(new THREE.SphereGeometry(7, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), red); headM.position.y = 7; headM.castShadow = true;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 5.5, 7, 20), red); collar.position.y = 3.5; collar.castShadow = true;
    pin.add(collar, headM); pin.position.set(u * w - w / 2, 0, v * d - d / 2); body.add(DS.named(pin, 'pin'));
  }
  const ids = [id, p.photo].filter(Boolean).map(String);
  o.userData.k = { body, print, ids, total, lift, st, path: Array.isArray(p.path) && p.path.length > 1 ? p.path : null, from: given(p.from, 2), lineCh: [...new Set(lines.map(l => l.ch || 'a1'))], marks: marks.length, away: given(p.away, 2) || [0, -900], seed: DS.seed(id) };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, e = DS.ease.out(DS.clamp01(ch.in ?? 1)), out = DS.ease.inOut(DS.clamp01(ch.out ?? 0));
  k.body.visible = e > .002 && out < .999;
  const f = k.from;
  let gx = 0, gz = 0;
  if (k.path) { const u = DS.clamp01(ch.u ?? 0) * (k.path.length - 1), i = Math.min(k.path.length - 2, Math.floor(u)), g = u - i, a = k.path[i], b = k.path[i + 1]; gx = a[0] + (b[0] - a[0]) * g; gz = a[1] + (b[1] - a[1]) * g; }
  k.body.position.set((f ? f[0] * (1 - e) : 0) + k.away[0] * out + gx, k.lift + (f ? 0 : (1 - e) * 80) + out * 6, (f ? f[1] * (1 - e) : 0) + k.away[1] * out + gz);
  k.body.rotation.y = (f ? (1 - e) * .05 : (1 - e) * (.14 * (k.seed > .5 ? 1 : -1))) + out * .12 * (k.seed > .5 ? -1 : 1);
  const q = v => Math.round(DS.clamp01(v ?? 0) * 40) / 40, s = { r: DS.ready(k.ids) };
  for (const c of CH) if (k.total[c]) s[c] = Math.round(k.total[c] * DS.clamp01(ch[c] ?? 1));
  if (k.st) s.st = Math.round(DS.clamp01(ch.stamp ?? 1) * 10) / 10;
  if (k.marks) s.m = q(ch.mark ?? 1);
  for (const c of k.lineCh) s[c] = q(ch[c] ?? 1);
  DS.reprint(k.print, s);
}


