// A pile of contracts lying on the board or the desk (chapter 4: the biggest buyers signing years ahead): small white
// sheets, a heading line, grey lines of terms and a signature, each a little off the one under it. params.max (how many
// it can hold), params.w, params.d. params.title, params.sub (review 2: what the sheets are, printed large enough to
// read in the frame, CONTRACT / 2026–2029, in place of the heading bar and most of the terms). Channel n (how many are
// on it; the next one drops on between whole values).
function build(p) {
  const N = Number(p.max) || 14, W = Number(p.w) || 120, D = Number(p.d) || 150, r = DS.rng(N * 11 + 5), sheets = [];
  const o = new THREE.Group(), title = String(p.title ?? '').toUpperCase(), sub = String(p.sub ?? '');
  for (let i = 0; i < N; i++) {
    const s = VOX.piece(W, D, (c, w, h) => {
      c.fillStyle = '#f6f2ea'; c.fillRect(0, 0, w, h); VOX.grain(c, w, h, 70 + i, .04);
      if (title) {
        const fit = (t, px) => Math.min(px, px * w * .84 / Math.max(1, DS.textWidth(t, px, { face: 'numeral' })));
        const t1 = fit(title, h * .3); DS.text(c, title, w / 2, h * .13 + t1 * .76, t1, { face: 'numeral', col: '#2a2622', align: 'center' });
        if (sub) { const t2 = fit(sub, h * .28); DS.text(c, sub, w / 2, h * .47 + t2 * .76, t2, { face: 'numeral', col: '#2a2622', align: 'center' }); }
        c.fillStyle = 'rgba(60,54,48,.35)'; c.fillRect(w * .1, h * .76, w * .8, h * .022);
        c.strokeStyle = '#2a2622'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(w * .5, h * .93); c.bezierCurveTo(w * .62, h * .83, w * .7, h * .99, w * .88, h * .87); c.stroke();
      } else {
        c.fillStyle = '#2a2622'; c.fillRect(w * .12, h * .1, w * .5, h * .045);
        c.fillStyle = 'rgba(60,54,48,.35)'; for (let j = 0; j < 7; j++) c.fillRect(w * .12, h * (.22 + j * .07), w * (.55 + ((j * 37 + i * 13) % 30) / 100), h * .02);
        c.strokeStyle = '#2a2622'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(w * .14, h * .86); c.bezierCurveTo(w * .3, h * .76, w * .38, h * .94, w * .55, h * .82); c.stroke();
      }
    }, { color: '#f6f2ea', ppu: 4, lift: .9 + i * .45, t: .4 });
    s.position.set((r() - .5) * W * .12, 0, (r() - .5) * D * .1); s.rotation.y = (r() - .5) * .16;
    const mats = []; let body = null;
    s.traverse(m => { if (!m.isMesh) return; if (m.name === 'paper') { m.castShadow = true; m.material = m.material.clone(); body = m; } mats.push(m.material); });
    o.add(s); sheets.push({ s, x: s.position.x, z: s.position.z, mats, body });
  }
  o.userData.k = { sheets };
  return o;
}
function update(o, p, ch) {
  const n = Math.max(0, Number(ch.n) || 0);
  // (review 2: a sheet with a printed heading is set down from just above the pile at nearly its size, fading in as it
  // lands, so its words stay readable, it never passes over what stands above the pile and it does not pop in)
  const titled = !!String(p.title ?? '');
  // (review 3) the next sheet arrives: it drops in from above the pile, growing from small, and settles on it (it used
  // to slide in whole from 260 units to the left, over whatever stood there)
  o.userData.k.sheets.forEach((q, i) => {
    const f = Math.max(0, Math.min(1, n - i)), e = 1 - (1 - f) * (1 - f);
    q.s.visible = f > 0; q.s.position.x = q.x; q.s.position.z = q.z - (1 - e) * (titled ? 10 : 46); q.s.scale.setScalar(titled ? .94 + .06 * e : .3 + .7 * e);
    if (titled) { const fading = f > 0 && f < 1; for (const m of q.mats) { m.transparent = fading; m.opacity = fading ? e : 1; } q.body.castShadow = f > .6; }
  });
}
