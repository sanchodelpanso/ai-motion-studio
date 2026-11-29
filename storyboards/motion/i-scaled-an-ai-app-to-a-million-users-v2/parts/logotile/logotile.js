// A tool's real logo on a tag (beside the piece the voice names; the creator's comment 14, 2026-11-27: "framework labels
// floating and animated for a short time, then gone; logo boxes in brand colour"): a rounded porcelain cap in the brand's
// colour (p.color), the logo (p.logo, a board asset) printed on its face in one ink (p.ink: cream on a brand colour, ink
// on a pale tile; p.mono 0: the logo's own colours), the tool's name (p.name) on the paper under it (p.label 1).
// p.stand 1: standing, its face to +z leaning back p.tilt degrees to face a camera looking down that much, floating
// p.lift mm above the paper (its shadow says so); else lying flat, a keycap (the roadmap's named tools).
// in (0 → 1) it pops up, overshooting; glow (0 → 1) it lights; float (loops) a standing tag bobs gently; brand (0 → 1)
// it turns from plain porcelain with an ink logo to its brand colour (a roadmap cap named by the voice).
// p.knock 1: the logo's file is a plate with the mark cut out of it (Kubernetes' wheel in its heptagon, Prometheus' flame
// in its disc, Spring Boot's power sign, FastAPI's bolt, Reddit's head): in one light ink on the brand colour the plate
// printed pale and the mark showed through it in the cap's colour, the logo inside out (the creator's comments 70, 71).
// On the brand colour the cap stands for the plate and the cut-out mark itself prints in the light ink; on plain
// porcelain the plate prints in ink with the mark showing through, as the field's caps print such logos.
function tagGlyph(id, img) {
  const cache = shared('logotile|glyphs', () => new Map()); if (cache.has(id)) return cache.get(id);
  const k = 512 / Math.max(img.w, img.h), w = Math.max(1, Math.round(img.w * k)), h = Math.max(1, Math.round(img.h * k));
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d', { willReadFrequently: true }); c.drawImage(img.img, 0, 0, w, h);
  let d; try { d = c.getImageData(0, 0, w, h); } catch (e) { return null; }
  // the see-through round the plate, filled in from the frame's edge; what is see-through and not reached is the mark
  const a = d.data, out = new Uint8Array(w * h), st = [], go = i => { if (!out[i] && a[i * 4 + 3] < 250) { out[i] = 1; st.push(i); } };
  for (let x = 0; x < w; x++) { go(x); go((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { go(y * w); go(y * w + w - 1); }
  while (st.length) { const i = st.pop(), x = i % w; if (x > 0) go(i - 1); if (x < w - 1) go(i + 1); if (i >= w) go(i - w); if (i < w * (h - 1)) go(i + w); }
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let i = 0; i < w * h; i++) {
    const v = out[i] ? 0 : 255 - a[i * 4 + 3]; a[i * 4] = a[i * 4 + 1] = a[i * 4 + 2] = 255; a[i * 4 + 3] = v;
    if (v > 24) { const x = i % w, y = (i / w) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  if (x1 < 0) return null; c.putImageData(d, 0, 0);
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1, gc = document.createElement('canvas'); gc.width = bw; gc.height = bh; gc.getContext('2d').drawImage(cv, x0, y0, bw, bh, 0, 0, bw, bh);
  const g = { cv: gc, w, h, bx: x0, by: y0, bw, bh }; cache.set(id, g); return g;
}
// a picture printed in one ink, w × h px
function tagInked(src, w, h, col) {
  const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w)); cv.height = Math.max(1, Math.round(h)); const c = cv.getContext('2d');
  c.drawImage(src, 0, 0, cv.width, cv.height); c.globalCompositeOperation = 'source-in'; c.fillStyle = col; c.fillRect(0, 0, cv.width, cv.height); return cv;
}
function build(p) {
  const s = Number(p.size) || 44, t = s * (Number(p.stand) ? .3 : .2), o = new THREE.Group(), body = new THREE.Group(); body.name = 'logotile';
  const m = mat(String(p.color || P.clay), { own: true }), ink = String(p.ink || P.line);
  body.add(slab(s, t, s, m, { r: s * .18, b: t * .32, bb: t * .16 }));
  const draw = (c, W, H, st) => {
    const img = DS.asset(String(p.logo || '')); if (!img) return; const k = Math.min(W / img.w, H / img.h), r = [(W - img.w * k) / 2, (H - img.h * k) / 2, img.w * k, img.h * k];
    const g = Number(p.knock) && p.mono !== 0 ? tagGlyph(String(p.logo), img) : null;
    if (g) {
      // a mark cut out of a plate: the plate in the dark ink fades as the cap takes its colour (the cap is the plate then),
      // and the glyph cut from it prints in the light ink, growing from its place in the plate to fill the face
      const b = clamp01(st.br ?? 1), e = b * b * (3 - 2 * b), q = r[2] / g.w, f = Math.min(W / g.bw, H / g.bh);
      const r0 = [r[0] + g.bx * q, r[1] + g.by * q, g.bw * q, g.bh * q], r1 = [(W - g.bw * f) / 2, (H - g.bh * f) / 2, g.bw * f, g.bh * f];
      if (b < 1) { c.globalAlpha = 1 - b; c.drawImage(tagInked(img.img, g.w, g.h, P.line), ...r); }
      if (b > 0) { c.globalAlpha = b; c.drawImage(tagInked(g.cv, g.bw, g.bh, ink), ...r0.map((v, i) => v + (r1[i] - v) * e)); }
      c.globalAlpha = 1; return;
    }
    c.drawImage(img.img, ...r); if (p.mono !== 0) { c.globalCompositeOperation = 'source-in'; c.fillStyle = st.ink ?? ink; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over'; }
  };
  const face = decal(s * .62, s * .62, draw, { y: t, ppu: 14, lit: false, state: { ready: DS.ready([p.logo]), ink, br: 1 } }); body.add(face);
  const halo = glow(P.tealGlow, s * 2.8, 0); halo.position.y = t; body.add(halo);
  const k = { body, m, face, halo, stand: !!Number(p.stand), lift: Number(p.lift ?? 16), name: null, s, t, brand: new THREE.Color(String(p.color || P.clay)), clay: new THREE.Color(P.clay), ink: new THREE.Color(ink), line: new THREE.Color(P.line) };
  if (k.stand) {
    // its face (the cap's top) turned to +z, its middle s/2 + lift above the paper, leaning back to face the camera
    const holder = new THREE.Group(); holder.add(body); body.rotation.x = Math.PI / 2; body.position.z = -t / 2;
    const lean = new THREE.Group(); lean.add(holder); lean.rotation.x = -(Number(p.tilt) || 0) * Math.PI / 180;
    k.holder = holder; o.add(lean);
  } else o.add(body);
  // the name, lying on the paper in front of the tag (its own print: it fades in once the tag is mostly up)
  if (p.label && p.name) {
    const nm = String(p.name), px = s * .2, w = textW(nm, px) + px * 1.4;
    if (k.stand) {
      // standing: the name in the tile's own plane, just under it, small (the creator: same plane, closer, smaller)
      const px2 = s * .16, w2 = textW(nm, px2) + px2 * 1.2, lab = decalFront(w2, px2 * 2, (c, W, H) => write(c, nm, W / 2, H / 2, px2, { align: 'center', col: P.ink }), { lit: false });
      lab.position.set(0, -s / 2 - px2 * 1.3, t / 2 + .3); lab.name = 'logotile-name'; k.holder.add(lab); k.name = lab; k.lift += px2 * 2.8;
    } else {
      const lab = decal(w, px * 2.4, (c, W, H) => write(c, nm, W / 2, H / 2, px, { align: 'center', col: P.ink }), { ppu: 10 });
      lab.position.z = s * .78; lab.name = 'logotile-name'; o.add(lab); k.name = lab;
    }
  }
  o.userData.k = k; return o;
}
function update(o, p, ch) {
  const k = o.userData.k, inn = clamp01(ch.in ?? 1), gl = clamp01(ch.glow ?? 0), fl = ch.float ?? 0;
  const s = inn <= 0 ? .001 : k.stand ? Math.min(1.12, (1 - Math.pow(1 - inn, 3)) * (1 + Math.sin(inn * Math.PI) * .14)) : Math.max(.001, 1 - Math.pow(1 - inn, 3)); // (a cap lying in its place grows into it, never past it)
  if (k.stand) { k.holder.scale.setScalar(s); k.holder.position.y = k.s / 2 + k.lift + Math.sin(fl * Math.PI * 2) * 3; k.holder.visible = inn > .01; }
  else { k.body.scale.setScalar(s); k.body.visible = inn > .01; }
  const br = Math.round(clamp01(ch.brand ?? 1) * 20) / 20;
  k.m.color.copy(k.clay).lerp(k.brand, br);
  redecal(k.face, { ready: DS.ready([p.logo]), ink: `#${k.line.clone().lerp(k.ink, br).getHexString()}`, br });
  k.m.emissive.set('#fff1d6'); k.m.emissiveIntensity = gl * .25; k.halo.visible = false; // (no flat halo: it showed as a hazy square; the cap's own warmth is enough)
  if (k.name) { const a = clamp01((inn - .55) / .4); fadeTo(k.name, Math.max(.001, a)); }
}
