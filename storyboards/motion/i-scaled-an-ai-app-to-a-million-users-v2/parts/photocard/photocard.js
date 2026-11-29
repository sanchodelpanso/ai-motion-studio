// A photo as a card (the flows' "photo", "neon_night.jpg", raw photo tile, the READY portrait): a thin porcelain card, a
// picture inset in its top (p.photo, a board picture; else a drawn landscape: two hills and a sun), p.caption printed
// under the picture. p.stand: standing up facing +z, leaned back p.tilt degrees to face a camera looking down. in (0 → 1)
// it pops up; glow lights it; blocked (0 → 1) turns it coral (refused); noir (0 → 1) the picture takes a neon filter.
// p.rim: the card's colour round the picture (teal: a request carrying the photo, comment 27); badge (0 → 1) a teal check
// badge stamps onto its top-right corner (verified, the creator's layout picture). cyber (0 → 1) the picture's
// Cyberpunk look, the very one the VibeLens phone shows as its result, wiping down over it (the returned picture).
const __cyber = new Map();
function cyberOf(img) {
  // the light mapped from deep violet through magenta to cyan, scan lines: as the phone's Cyberpunk look draws it
  const key = img.img.src || img.img.currentSrc || String(img.w); if (__cyber.has(key)) return __cyber.get(key);
  const W = 240, H = Math.round(240 * img.h / img.w), k = document.createElement('canvas'); k.width = W; k.height = H;
  const c = k.getContext('2d', { willReadFrequently: true }); c.drawImage(img.img, 0, 0, W, H); const d = c.getImageData(0, 0, W, H);
  for (let i = 0; i < d.data.length; i += 4) {
    const v = (.3 * d.data[i] + .59 * d.data[i + 1] + .11 * d.data[i + 2]) / 255, a = [24, 10, 60], m2 = [235, 52, 170], c2 = [70, 240, 255];
    const t = v < .55 ? v / .55 : (v - .55) / .45, A = v < .55 ? a : m2, B = v < .55 ? m2 : c2, sc = Math.floor(i / 4 / W) % 3 === 0 ? .82 : 1;
    for (let j = 0; j < 3; j++) d.data[i + j] = (A[j] + (B[j] - A[j]) * t) * sc;
  }
  c.putImageData(d, 0, 0); if (img.img.complete !== false) __cyber.set(key, k); return k;
}
function build(p) {
  const w = Number(p.w) || 92, d = Number(p.d) || 70, t = Number(p.t) || 5, cap = String(p.caption || ''), o = new THREE.Group(), body = new THREE.Group(); body.name = 'photocard';
  const m = mat(String(p.rim || P.clay), { own: true }); body.add(slab(w, t, d, m, { r: Math.min(w, d) * .1, b: 1.6, bb: 1 }));
  // the badge: a teal coin with a cream tick, on the top-right corner, standing a little proud of the card
  const badge = new THREE.Group(); badge.name = 'photocard-badge'; const br = Math.min(w, d) * .17;
  badge.add(disc(br, 4, mat(P.teal), { b: 1.4, bb: .8, seg: 48 }));
  const tick = decal(br * 1.5, br * 1.5, (c, W, H) => { c.strokeStyle = '#f6f2e8'; c.lineWidth = W * .13; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(W * .26, H * .54); c.lineTo(W * .44, H * .7); c.lineTo(W * .76, H * .32); c.stroke(); }, { y: 4, ppu: 12, lit: false });
  tick.rotation.y = 0; badge.add(tick); badge.position.set(w / 2 - br * .55, t, -d / 2 + br * .55); body.add(badge);
  const bw = Math.min(w, d) * .09, capH = cap ? d * .24 : 0, ph = d - bw * 2 - capH;
  const draw = (c, W, H, st) => {
    const fx = bw, fy = bw, fw = W - bw * 2, fh = ph;
    c.save(); c.beginPath(); c.roundRect(fx, fy, fw, fh, 2.2); c.clip();
    const img = DS.asset(String(p.photo || ''));
    if (img) {
      const s = Math.max(fw / img.w, fh / img.h), put = (im) => c.drawImage(im, fx + (fw - img.w * s) / 2, fy + (fh - img.h * s) / 2, img.w * s, img.h * s);
      put(img.img);
      if (st.cyber > 0) { c.save(); c.beginPath(); c.rect(fx, fy, fw, fh * st.cyber); c.clip(); put(cyberOf(img)); c.restore(); if (st.cyber < 1) { c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(fx, fy + fh * st.cyber - .5, fw, 1); } }
    }
    else {
      c.fillStyle = '#e4e9e3'; c.fillRect(fx, fy, fw, fh);
      c.fillStyle = '#b9ccc6'; c.beginPath(); c.moveTo(fx, fy + fh); c.lineTo(fx + fw * .3, fy + fh * .42); c.lineTo(fx + fw * .52, fy + fh * .76); c.lineTo(fx + fw * .7, fy + fh * .52); c.lineTo(fx + fw, fy + fh); c.closePath(); c.fill();
      c.strokeStyle = P.inkSoft; c.lineWidth = .6; c.stroke();
      c.fillStyle = P.coralSoft; c.beginPath(); c.arc(fx + fw * .76, fy + fh * .28, fh * .12, 0, Math.PI * 2); c.fill(); c.stroke();
    }
    if (st.noir > 0) {
      c.globalCompositeOperation = 'multiply'; c.fillStyle = `rgba(60,40,120,${.6 * st.noir})`; c.fillRect(fx, fy, fw, fh);
      c.globalCompositeOperation = 'screen'; const g = c.createLinearGradient(fx, fy, fx + fw, fy + fh); g.addColorStop(0, `rgba(255,70,170,${.4 * st.noir})`); g.addColorStop(1, `rgba(40,230,235,${.4 * st.noir})`); c.fillStyle = g; c.fillRect(fx, fy, fw, fh); c.globalCompositeOperation = 'source-over';
    }
    c.restore(); c.strokeStyle = 'rgba(60,55,48,.6)'; c.lineWidth = .5; c.beginPath(); c.roundRect(fx, fy, fw, fh, 2.2); c.stroke();
    if (cap) write(c, cap, W / 2, fy + fh + capH / 2 + bw * .2, Math.min(capH * .42, W * .86 / Math.max(1, cap.length) / .8), { align: 'center', col: P.ink, face: 'code' });
  };
  const face = decal(w, d, draw, { y: t, ppu: 9, lit: false, state: { noir: 0, cyber: 0, ready: DS.ready([p.photo]) } }); body.add(face);
  const halo = glow(P.coralGlow, Math.max(w, d) * 2.4, 0); halo.position.y = t; o.add(halo);
  const g = new THREE.Group(); g.add(body);
  if (p.stand) { const a = Math.PI / 2 - (Number(p.tilt) || 0) * Math.PI / 180; body.rotation.x = a; body.position.y = d / 2 * Math.sin(a) + 1; }
  o.add(g); o.userData.k = { body, m, face, halo, badge, base: new THREE.Color(String(p.rim || P.clay)) }; return o;
}
function update(o, p, ch) {
  const k = o.userData.k, inn = clamp01(ch.in ?? 1), gl = clamp01(ch.glow ?? 0), bl = clamp01(ch.blocked ?? 0), noir = Math.round(clamp01(ch.noir ?? 0) * 40) / 40, cyber = Math.round(clamp01(ch.cyber ?? 0) * 40) / 40;
  const s = inn <= 0 ? .001 : Math.min(1.1, (1 - Math.pow(1 - inn, 3)) * (1 + Math.sin(inn * Math.PI) * .1));
  k.body.scale.setScalar(s); k.body.visible = inn > .01;
  redecal(k.face, { noir, cyber, ready: DS.ready([p.photo]) });
  k.m.color.copy(k.base).lerp(new THREE.Color(P.coral), bl * .8);
  k.m.emissive.set(bl > gl ? P.coralGlow : '#fff1d6'); k.m.emissiveIntensity = Math.max(gl * .22, bl * .25);
  k.halo.visible = false; // (no halo: it cut the paper in a hard edge; the coral card says it)
  const bd = clamp01(ch.badge ?? 0), bs = bd <= 0 ? .001 : Math.min(1.15, (1 - Math.pow(1 - bd, 3)) * (1 + Math.sin(bd * Math.PI) * .2));
  k.badge.scale.setScalar(bs); k.badge.visible = bd > .01; k.badge.position.y = k.badge.userData.y0 ??= k.badge.position.y; k.badge.position.y = k.badge.userData.y0 + (1 - Math.min(1, bd * 1.4)) * 14;
}
