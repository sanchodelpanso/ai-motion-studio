// A desk calendar card of two months (APRIL 1945, MAY 1945 by default), typed in code on a generated paper: each
// month's name, the weekdays, the dates in their week rows. Days are crossed out in red in order on channel upto (how
// many days, counted from params.start [month index, day]); params.rings [[month index, day], …] are ringed in red one
// after another on channel ring. params.months [[name, days, first weekday 0 = Monday], …], params.img (the paper),
// params.w (mm), params.ratio, params.lift, params.from / params.away ([dx, dz] mm).
// params.path [[dx, dz], …]: a glide along the desk on channel u (the calendar following the story from station to station).
// Channels: in (dropped onto the desk), out (slid away), upto, ring, u.
const DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
function cells(months) {
  // every date's place: month m, day d → [col, row] in its month's grid
  const out = [];
  months.forEach(([, n, first], m) => { for (let d = 1; d <= n; d++) { const i = first + d - 1; out.push({ m, d, col: i % 7, row: Math.floor(i / 7) }); } });
  return out;
}
function build(p) {
  const months = Array.isArray(p.months) && p.months.length ? p.months : [['APRIL 1945', 30, 6], ['MAY 1945', 31, 1]];
  const w = Number(p.w) || 420, d = w * (Number(p.ratio) || .5), all = cells(months);
  const start = Array.isArray(p.start) && p.start.length === 2 ? p.start.map(Number) : [0, 1];
  const s0 = all.findIndex(c => c.m === start[0] && c.d === start[1]);
  const rings = Array.isArray(p.rings) ? p.rings.map(r => all.find(c => c.m === Number(r[0]) && c.d === Number(r[1]))).filter(Boolean) : [];
  const o = new THREE.Group(), body = new THREE.Group(); o.add(body);
  const print = DS.print(w, d, (c, W, D, s) => {
    const a = p.img && DS.asset(String(p.img));
    if (a) c.drawImage(a.img, 0, 0, W, D); else { c.fillStyle = '#efece6'; c.fillRect(0, 0, W, D); }
    const mw = W / months.length, pad = W * .035, cw = (mw - pad * 2) / 7, top = D * .3, rh = (D - top - D * .07) / 6;
    months.forEach(([name], m) => {
      const x0 = m * mw + pad;
      DS.text(c, String(name), x0, D * .14, D * .075, { font: 'plexcyr', face: 'strong', col: '#1f1d1b' });
      DAYS.forEach((t, i) => DS.text(c, t, x0 + (i + .5) * cw, D * .235, D * .042, { font: 'plexcyr', face: 'label', col: i > 4 ? '#a33a30' : '#55514b', align: 'center' }));
      c.fillStyle = 'rgba(40,36,30,.35)'; c.fillRect(x0, D * .255, mw - pad * 2, .5);
    });
    const crossed = s?.upto ?? 0, ringK = s?.ring ?? 0;
    all.forEach((q, i) => {
      const x = q.m * mw + pad + (q.col + .5) * cw, y = top + (q.row + .62) * rh;
      DS.text(c, String(q.d), x, y, rh * .42, { font: 'plexcyr', face: 'label', col: q.col > 4 ? '#a33a30' : '#2a2724', align: 'center' });
      const k = DS.clamp01(crossed - (i - s0));
      if (s0 >= 0 && i >= s0 && k > 0) {
        // a quick red cross over the date, drawn stroke by stroke
        const r = rh * .32; c.save(); c.strokeStyle = 'rgba(190,40,34,.9)'; c.lineWidth = rh * .07; c.lineCap = 'round'; c.beginPath();
        const k1 = Math.min(1, k * 2), k2 = Math.max(0, k * 2 - 1);
        c.moveTo(x - r, y - r * 1.25); c.lineTo(x - r + 2 * r * k1, y - r * 1.25 + 2 * r * k1);
        if (k2 > 0) { c.moveTo(x + r, y - r * 1.25); c.lineTo(x + r - 2 * r * k2, y - r * 1.25 + 2 * r * k2); }
        c.stroke(); c.restore();
      }
    });
    rings.forEach((q, i) => {
      const k = DS.clamp01(ringK - i); if (k <= 0) return;
      const x = q.m * mw + pad + (q.col + .5) * cw, y = top + (q.row + .45) * rh, rx = cw * .5, ry = rh * .48;
      c.save(); c.strokeStyle = 'rgba(200,38,30,.95)'; c.lineWidth = rh * .075; c.lineCap = 'round'; c.beginPath();
      for (let t = 0; t <= k * 1.08; t += .02) { const an = -2.2 + t * 6.6, g = 1 + t * .08, px = x + Math.cos(an) * rx * g, py = y + Math.sin(an) * ry * g; t ? c.lineTo(px, py) : c.moveTo(px, py); }
      c.stroke(); c.restore();
    });
  }, { ppu: Math.min(6, 1800 / w), depthWrite: true, rough: .9, state: null });
  print.material.shadowSide = THREE.DoubleSide; print.castShadow = true; print.receiveShadow = true;
  print.material.color.setScalar(Number(p.light) || .92);
  body.add(DS.named(print, 'calendar'));
  o.userData.k = { body, print, path: Array.isArray(p.path) && p.path.length > 1 ? p.path : null, lift: Number(p.lift) || 6, ids: p.img ? [String(p.img)] : [], seed: DS.seed(String(p.img) + w), from: Array.isArray(p.from) && p.from.length === 2 ? p.from : null, away: Array.isArray(p.away) && p.away.length === 2 ? p.away : [0, -900] };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, e = DS.ease.out(DS.clamp01(ch.in ?? 1)), out = DS.ease.inOut(DS.clamp01(ch.out ?? 0)), f = k.from;
  k.body.visible = e > .002 && out < .999;
  let gx = 0, gz = 0;
  if (k.path) { const u = DS.clamp01(ch.u ?? 0) * (k.path.length - 1), i = Math.min(k.path.length - 2, Math.floor(u)), g = u - i, a = k.path[i], b = k.path[i + 1]; gx = a[0] + (b[0] - a[0]) * g; gz = a[1] + (b[1] - a[1]) * g; }
  k.body.position.set((f ? f[0] * (1 - e) : 0) + k.away[0] * out + gx, k.lift + (f ? 0 : (1 - e) * 80) + out * 6, (f ? f[1] * (1 - e) : 0) + k.away[1] * out + gz);
  k.body.rotation.y = (f ? 0 : (1 - e) * .12) + out * .1;
  DS.reprint(k.print, { r: DS.ready(k.ids), upto: Math.round((Number(ch.upto) || 0) * 10) / 10, ring: Math.round((Number(ch.ring) || 0) * 20) / 20 });
}
