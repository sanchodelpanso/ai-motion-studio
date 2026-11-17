// A long strip of paper ruled in years like a tape measure (params.y0 → params.y1, a tick each year, the decades
// numbered), typed in code on a generated paper. A red bar runs along it from params.start to the year on channel t,
// with a red marker at its end; params.marks [[year, text], …] are written under their years as the bar passes them;
// params.count (a text with {n}, as '{n} YEARS') shows the years the bar spans, over its middle.
// params.img (the paper), params.w (mm), params.ratio, params.lift, params.from / params.away ([dx, dz] mm).
// Channels: in (dropped onto the desk), out (slid away), t (a year, fractions allowed).
function build(p) {
  const y0 = Number(p.y0) || 1940, y1 = Number(p.y1) || 2020, start = Number(p.start) || y0, w = Number(p.w) || 1000, d = w * (Number(p.ratio) || .09);
  const marks = Array.isArray(p.marks) ? p.marks : [], count = String(p.count || '');
  const o = new THREE.Group(), body = new THREE.Group(); o.add(body);
  const print = DS.print(w, d, (c, W, D, s) => {
    const a = p.img && DS.asset(String(p.img));
    if (a) { c.filter = 'saturate(.5)'; c.drawImage(a.img, 0, 0, W, D); c.filter = 'none'; } else { c.fillStyle = '#efe9dc'; c.fillRect(0, 0, W, D); }
    const pad = W * .02, X = y => pad + (y - y0) / (y1 - y0) * (W - pad * 2), t = Math.min(y1, Math.max(start, s?.t ?? start));
    // the bar: from the start year to t
    if (t > start) { c.fillStyle = 'rgba(196,44,36,.82)'; c.fillRect(X(start), D * .1, X(t) - X(start), D * .2); }
    // the ruling
    c.strokeStyle = '#2a2622'; c.fillStyle = '#2a2622';
    for (let y = Math.ceil(y0); y <= y1; y++) {
      const dec = y % 10 === 0, five = y % 5 === 0, h = dec ? D * .3 : five ? D * .2 : D * .11;
      c.lineWidth = dec ? D * .018 : D * .01; c.beginPath(); c.moveTo(X(y), D * .34); c.lineTo(X(y), D * .34 + h); c.stroke();
      if (dec) DS.text(c, String(y), X(y), D * .86, D * .19, { font: 'plexcyr', face: 'strong', col: '#2a2622', align: 'center' });
    }
    c.fillRect(pad, D * .335, W - pad * 2, D * .012);
    // the marker at t, and the years it spans
    if (t > start) {
      const x = X(t); c.fillStyle = '#b8291f'; c.beginPath(); c.moveTo(x, D * .34); c.lineTo(x - D * .1, D * .02); c.lineTo(x + D * .1, D * .02); c.closePath(); c.fill();
      const n = Math.floor(t - start + 1e-6);
      if (count && n > 0 && X(t) - X(start) > D * 2.2) DS.text(c, count.replace('{n}', String(n)), (X(start) + X(t)) / 2, D * .265, D * .15, { font: 'marker', col: '#fbf7ef', align: 'center' });
    }
    for (const [yr, text] of marks) {
      if (t < Number(yr) - .01) continue;
      DS.text(c, String(text), X(Number(yr)), D * .66, D * .14, { font: 'hand', face: 'strong', col: '#1f2a52', align: 'center' });
    }
  }, { ppu: Math.min(5, 2400 / w), depthWrite: true, rough: .9, state: null });
  print.material.shadowSide = THREE.DoubleSide; print.castShadow = true; print.receiveShadow = true; print.material.color.setScalar(Number(p.light) || .92);
  body.add(DS.named(print, 'tape'));
  o.userData.k = { body, print, lift: Number(p.lift) || 5, ids: p.img ? [String(p.img)] : [], from: Array.isArray(p.from) && p.from.length === 2 ? p.from : null, away: Array.isArray(p.away) && p.away.length === 2 ? p.away : [0, -900] };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, e = DS.ease.out(DS.clamp01(ch.in ?? 1)), out = DS.ease.inOut(DS.clamp01(ch.out ?? 0)), f = k.from;
  k.body.visible = e > .002 && out < .999;
  k.body.position.set((f ? f[0] * (1 - e) : 0) + k.away[0] * out, k.lift + (f ? 0 : (1 - e) * 80) + out * 6, (f ? f[1] * (1 - e) : 0) + k.away[1] * out);
  DS.reprint(k.print, { r: DS.ready(k.ids), t: Math.round((Number(ch.t) || 0) * 20) / 20 });
}
