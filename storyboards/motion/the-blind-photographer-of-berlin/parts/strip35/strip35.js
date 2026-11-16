// A strip of 35 mm black-and-white negative lying on the desk: the amber-brown film base, a row of sprocket holes
// along each edge, frames of real photographs turned negative (params.photos, assets), frame numbers in the edge print.
// params.frames (how many), params.fw (a frame's width, mm; real 35 mm: 36 × 24 in a 35 mm strip, here scaled),
// params.lift, params.away [dx, dz]; params.cut 1: one frame alone, cut from its roll by hand (a slightly uneven edge).
// params.lensR (mm): a round patch, centred on channel lensX (mm from the strip's left end; below 0 none), where the
// frames read as positives: what a magnifying glass passing over it shows (params.lensDy shifts it across the strip, where
// a raised lens seen at an angle shows it).
// Channels: in (slides in along its length from params.from [dx, dz]), out (slid away), lit (held up to light: the
// base turns warm and clear), lensX.
function build(p) {
  const n = Math.max(1, Number(p.frames) || 5), fw = Number(p.fw) || 54, H = fw * 35 / 36, gap = fw * .06, cut = !!p.cut;
  const L = n * (fw + gap) + (cut ? gap : fw * .4), photos = Array.isArray(p.photos) ? p.photos.map(String) : [];
  const o = new THREE.Group(), body = new THREE.Group(); o.add(body);
  const print = DS.print(L, H, (c, W, D, s) => {
    const lit = DS.clamp01(s?.lit ?? 0);
    // the base: dark amber, clearer where light comes through
    c.fillStyle = `rgb(${Math.round(46 + lit * 120)},${Math.round(32 + lit * 84)},${Math.round(20 + lit * 46)})`;
    if (cut) { c.beginPath(); c.moveTo(.6, .3); c.lineTo(W - .4, 0); c.lineTo(W, D - .5); c.lineTo(0, D); c.closePath(); c.fill(); } else c.fillRect(0, 0, W, D);
    // sprocket holes: rounded slots through the base (see-through)
    c.save(); c.globalCompositeOperation = 'destination-out';
    const hp = fw / 8, hw = hp * .55, hh = D * .055;
    for (let x = hp * .5; x < W - hw; x += hp) { DS.rr(c, x, D * .035, hw, hh, hw * .25); c.fill(); DS.rr(c, x, D - D * .035 - hh, hw, hh, hw * .25); c.fill(); }
    c.restore();
    const fh = D * .72, y0 = (D - fh) / 2;
    const frames = (pos) => { for (let i = 0; i < n; i++) {
      const x = (cut ? gap : fw * .2) + i * (fw + gap), a = photos.length ? DS.asset(photos[i % photos.length]) : null;
      if (a) {
        const iw = a.img.naturalWidth || a.img.width, ih = a.img.naturalHeight || a.img.height, r = fw / fh, cw2 = Math.min(iw, ih * r), ch2 = cw2 / r;
        c.save(); c.filter = pos ? 'grayscale(1) contrast(1.12)' : `grayscale(1) invert(1) sepia(${.55 - lit * .3}) contrast(1.1) brightness(${.82 + lit * .08})`;
        c.drawImage(a.img, (iw - cw2) / 2, (ih - ch2) / 2, cw2, ch2, x, y0, fw, fh); c.restore();
      } else { c.fillStyle = '#7a6a54'; c.fillRect(x, y0, fw, fh); }
      c.fillStyle = 'rgba(30,20,12,.5)'; c.fillRect(x, y0, fw, .25); c.fillRect(x, y0 + fh - .25, fw, .25);
      DS.text(c, String(i + 12 + (Number(p.first) || 0)), x + fw * .45, D - D * .015, D * .045, { face: 'numeral', col: `rgba(226,186,120,${.75 - lit * .3})` });
    } };
    frames(false);
    // the patch: the same frames as positives, on a pale ground, inside the lens's circle
    const lx = s?.lx ?? -1, lr = Number(p.lensR) || 0, ly = D / 2 + (Number(p.lensDy) || 0);
    if (lr > 0 && lx >= 0) {
      c.save(); c.beginPath(); c.arc(lx, ly, lr, 0, 6.283); c.clip();
      c.fillStyle = '#e9e4da'; c.fillRect(0, 0, W, D);
      frames(true);
      c.restore();
    }
  }, { ppu: Math.min(9, 3000 / L), depthWrite: true, rough: .35, state: null });
  // a single plane facing up: under PCF three draws a mesh's back faces into the shadow map, so it casts only if both sides do
  print.material.shadowSide = THREE.DoubleSide;
  print.material.transparent = false; print.material.alphaToCoverage = true;
  print.castShadow = true; print.material.alphaTest = .5; print.material.metalness = .05; print.material.color.setScalar(.95);
  print.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: print.material.map, alphaTest: .5 });
  body.add(DS.named(print, 'film'));
  o.userData.k = { body, print, lift: Number(p.lift) || 1, ids: photos, from: Array.isArray(p.from) && p.from.length === 2 ? p.from : [0, 0], away: Array.isArray(p.away) && p.away.length === 2 ? p.away : [0, 900] };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, e = DS.ease.out(DS.clamp01(ch.in ?? 1)), out = DS.ease.inOut(DS.clamp01(ch.out ?? 0));
  k.body.visible = e > .002 && out < .999;
  k.body.position.set(k.from[0] * (1 - e) + k.away[0] * out, k.lift + out * 6, k.from[1] * (1 - e) + k.away[1] * out);
  DS.reprint(k.print, { r: DS.ready(k.ids), lit: Math.round(DS.clamp01(ch.lit ?? 0) * 20) / 20, lx: Math.round(ch.lensX ?? -1) });
}


