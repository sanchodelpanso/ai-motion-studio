// A paper sheet: a white card 64 × 84 × 0.6 with fibre grain, standing on a kraft kickstand and leaning back about 8°.
// Its header carries the issuer's logo, the issuer, the date and the title in condensed caps above a charcoal rule, with
// grey text lines below. One line is the phrase in charcoal caps. `in` stands the sheet up out of the board with a short
// overshoot. `flag` sweeps an uneven highlighter stroke across the phrase from left to right.
function build(p, x) {
  const W = 64, H = 84, T = .6, M = 5, CW = 54, LEAN = 8 * Math.PI / 180, PHI = 14 * Math.PI / 180;
  const issuer = String(p.issuer || '').toUpperCase(), date = String(p.date || '').toUpperCase();
  const title = String(p.title || '').toUpperCase(), phrase = String(p.highlight || p.phrase || '').toUpperCase();
  let hs = 7; for (const ch of issuer + '|' + title + '|' + phrase) hs = (hs * 31 + ch.charCodeAt(0)) | 0;
  const seed = Math.abs(hs) % 100000 + 1;

  // measuring condensed type (in units, measured at 100 px and scaled), on the look's shared canvas
  const FONT = '"Roboto Condensed", "Archivo Variable", sans-serif';
  let mc = null;
  try { const mt = canvasTex('sheetMeasure', 4, 4, () => {}); mc = mt.image && mt.image.getContext ? mt.image.getContext('2d') : null; } catch (e) { mc = null; }
  const tw = (s, size) => {
    if (mc) { mc.font = `700 100px ${FONT}`; return mc.measureText(s).width * size / 100; }
    let w = 0; for (const ch of s) w += ch === ' ' ? .25 : /[MW]/.test(ch) ? .78 : /[I.,:·\-]/.test(ch) ? .26 : /[0-9]/.test(ch) ? .5 : .56;
    return w * size;
  };
  const fit = (s, size, max) => { const w = tw(s, size); return w > max ? size * max / w : size; };
  const wrap = (s, size, max) => {
    const words = s.split(/\s+/).filter(Boolean), lines = []; let cur = '';
    words.forEach(wd => { const t = cur ? cur + ' ' + wd : wd; if (tw(t, size) > max && cur) { lines.push(cur); cur = wd; } else cur = t; });
    if (cur) lines.push(cur); return lines;
  };

  // the logo asset: resolved by the engine, looked up by key, or loaded from a path
  const look = k => {
    if (!k) return null; if (typeof k !== 'string') return k;
    const tries = [
      () => x && typeof x.asset === 'function' && x.asset(k), () => x && x.assets && x.assets[k],
      () => x && typeof x.pic === 'function' && x.pic(k), () => x && x.pics && x.pics[k],
      () => x && typeof x.img === 'function' && x.img(k), () => x && x.images && x.images[k],
      () => x && typeof x.tex === 'function' && x.tex(k), () => x && x.textures && x.textures[k],
      () => x && typeof x.texture === 'function' && x.texture(k),
    ];
    for (const f of tries) { try { const r = f(); if (r) return r; } catch (e) { } }
    return null;
  };
  let logoAsset = look(p.logo);
  if (typeof logoAsset === 'string' || (!logoAsset && typeof p.logo === 'string' && /[./:]/.test(p.logo))) {
    const url = typeof logoAsset === 'string' ? logoAsset : p.logo;
    try { logoAsset = new THREE.TextureLoader().load(url); logoAsset.colorSpace = THREE.SRGBColorSpace; } catch (e) { logoAsset = null; }
  }
  let logoTex = null, logoAspect = 3.5;
  if (logoAsset) {
    const src = logoAsset.isTexture ? logoAsset.image : logoAsset;
    const sw = src && (src.naturalWidth || src.videoWidth || src.width), sh = src && (src.naturalHeight || src.videoHeight || src.height);
    if (sw && sh) {
      logoAspect = sw / sh;
      const cw = 320, chh = Math.max(8, Math.round(cw / logoAspect));
      // the logo in its own colours, printed as a dot screen
      logoTex = canvasTex(`sheetLogo:${typeof p.logo === 'string' ? p.logo : seed}:${sw}x${sh}`, cw, chh, (c, w, h) => {
        try {
          c.drawImage(src, 0, 0, w, h);
          const d = c.getImageData(0, 0, w, h).data;
          c.clearRect(0, 0, w, h);
          const cols = 90, rows = Math.max(4, Math.round(cols / logoAspect)), cx = w / cols, cy = h / rows;
          for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
            const px = Math.min(w - 1, Math.floor((i + .5) * cx)), py = Math.min(h - 1, Math.floor((j + .5) * cy));
            const o = (py * w + px) * 4, a = d[o + 3] / 255; if (a < .1) continue;
            const lum = (d[o] * .3 + d[o + 1] * .59 + d[o + 2] * .11) / 255; if (lum > .93) continue;
            const v = Math.min(1, a * (1.15 - lum * .75));
            c.fillStyle = `rgb(${d[o]},${d[o + 1]},${d[o + 2]})`;
            c.beginPath(); c.arc((i + .5) * cx, (j + .5) * cy, Math.min(cx, cy) * .66 * Math.sqrt(v), 0, Math.PI * 2); c.fill();
          }
        } catch (e) { c.clearRect(0, 0, w, h); try { c.drawImage(src, 0, 0, w, h); } catch (e2) { } }
      });
    } else if (logoAsset.isTexture) logoTex = logoAsset; // still loading: shown and sized in update once it arrives
  }

  // the layout, in face units from the top left
  let v = logoTex ? 13.6 : 5.6;
  const dSize = date ? fit(date, 2.4, 18) : 0, dW = date ? tw(date, dSize) : 0;
  const iy = v + 1.8, iSize = issuer ? fit(issuer, 3.1, CW - dW - (date ? 3 : 0)) : 0;
  v = iy + 2.6;
  let tSize = 4.4, tLines = title ? wrap(title, tSize, CW) : [];
  if (tLines.length > 2) { tSize = 3.5; tLines = wrap(title, tSize, CW); }
  if (tLines.length > 3) tLines = tLines.slice(0, 3);
  tLines = tLines.map(l => ({ text: l, size: fit(l, tSize, CW) }));
  const tY = tLines.map((l, i) => v + tSize * .62 + i * tSize * 1.08);
  v += tLines.length ? tLines.length * tSize * 1.08 + 1.4 : .6;
  const ruleY = v; v += 4.2;
  const rows = []; for (let y = v; y < H - 4.5; y += 3.2) rows.push(y);
  const pRow = phrase ? Math.min(3, rows.length - 1) : -1, phraseY = pRow >= 0 ? rows[pRow] : 0;
  const ps = phrase ? fit(phrase, 2.8, CW) : 0, pw = phrase ? tw(phrase, ps) : 0;

  const face = printed(`sheet:${seed}:${issuer}|${date}|${title}|${phrase}|${logoTex ? 1 : 0}`, W, H, (c, w, h) => {
    const r = rng(seed);
    for (let i = 0; i < 2200; i++) { c.fillStyle = r() < .5 ? 'rgba(0,0,0,.035)' : 'rgba(255,255,255,.06)'; c.fillRect(r() * w, r() * h, .15 + r() * .35, .07); }
    if (issuer) type(c, issuer, M, iy, iSize, P.ink, { align: 'left' });
    if (date) type(c, date, W - M, iy, dSize, P.muted, { align: 'right', weight: 600 });
    tLines.forEach((l, i) => type(c, l.text, M, tY[i], l.size, P.ink, { align: 'left', weight: 800 }));
    c.fillStyle = P.charcoal; c.fillRect(M, ruleY, CW, .45);
    c.save(); c.globalAlpha = .6; c.fillStyle = P.grey;
    rows.forEach((y, i) => {
      if (i === pRow) return;
      const para = i % 6 === 5; if (i % 6 === 0 && i > 0 && i !== pRow + 1) return;
      const end = M + CW * (para ? .35 + r() * .3 : .9 + r() * .1);
      let xx = M + (i % 6 === 1 ? 2.5 : 0);
      while (xx < end - 1.5) { const wl = Math.min(end - xx, 1.6 + r() * 5.5); c.fillRect(xx, y - .55, wl, 1.1); xx += wl + .9 + r() * .4; }
    });
    c.restore();
  }, 16);

  const g = new THREE.Group(), pivot = new THREE.Group();
  pivot.position.z = 2.7; g.add(pivot);
  const sheetMesh = card(W, H, T, P.card, { face, edge: P.dim }); pivot.add(sheetMesh);
  const fz = T / 2;
  const U = (u, vv) => [u - W / 2, H - vv];

  // logo, printed small at the top left (a unit plane, sized to the image)
  let logo = null;
  if (logoTex) {
    logo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshLambertMaterial({ map: logoTex, transparent: true, depthWrite: false }));
    logo.position.z = fz + .04; pivot.add(logo);
  }

  // highlighter stroke and phrase overprint
  let stroke = null, strokeTex = null;
  if (phrase) {
    const sw = pw + 2.6, sh = 4.3, ppu = 20;
    strokeTex = canvasTex(`sheetStroke:${seed}:${Math.round(sw * 10)}`, sw * ppu, sh * ppu, (c, w, h) => {
      const r = rng(seed + 5), n = 24, top = [], bot = [];
      for (let i = 0; i <= n; i++) { const t = i / n; top.push([t * w, h * (.12 + r() * .08 + Math.sin(t * 5 + 1) * .03)]); bot.push([t * w, h * (.88 - r() * .08 - Math.sin(t * 4) * .03)]); }
      c.fillStyle = P.mark; c.globalAlpha = .93; c.beginPath();
      c.moveTo(h * .35, top[0][1]); top.slice(1, -1).forEach(([px, py]) => c.lineTo(px, py));
      c.lineTo(w - h * .12, top[n][1] + h * .04); c.lineTo(w, bot[n][1] - h * .2); c.lineTo(w - h * .25, bot[n][1]);
      bot.slice(1, -1).reverse().forEach(([px, py]) => c.lineTo(px, py));
      c.lineTo(h * .35, bot[0][1]); c.quadraticCurveTo(0, h * .5, h * .35, top[0][1]); c.fill();
      c.globalAlpha = .35; c.beginPath(); c.ellipse(h * .5, h * .5, h * .42, h * .36, 0, 0, Math.PI * 2); c.fill();
      c.globalAlpha = .1; c.strokeStyle = P.kraft; c.lineWidth = Math.max(1, h * .03);
      for (let i = 0; i < 5; i++) { const yy = h * (.25 + i * .12 + (r() - .5) * .04); c.beginPath(); c.moveTo(h * .4, yy); c.lineTo(w * (.75 + r() * .23), yy + (r() - .5) * h * .05); c.stroke(); }
    }).clone();
    strokeTex.needsUpdate = true;
    const sg = new THREE.PlaneGeometry(sw, sh); sg.translate(sw / 2, 0, 0);
    stroke = new THREE.Mesh(sg, new THREE.MeshLambertMaterial({ map: strokeTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }));
    const [sx, sy] = U(M - 1.3, phraseY); stroke.position.set(sx, sy, fz + .05); stroke.rotation.z = (rng(seed + 9)() - .5) * .03;
    stroke.visible = false; pivot.add(stroke);

    const ow = pw + 1.2, oh = 4, oppu = 24;
    const ptex = canvasTex(`sheetPhrase:${seed}:${phrase}`, ow * oppu, oh * oppu, (c, w, h) => {
      c.scale(oppu, oppu); type(c, phrase, .6, oh / 2 + .1, ps, P.charcoal, { align: 'left', weight: 800 });
    });
    const om = new THREE.Mesh(new THREE.PlaneGeometry(ow, oh), new THREE.MeshLambertMaterial({ map: ptex, transparent: true, depthWrite: false }));
    const [ox, oy] = U(M - .6 + ow / 2, phraseY); om.position.set(ox, oy, fz + .09); pivot.add(om);
  }

  // the kraft kickstand: a hinge tab glued to the back and a leg reaching the board behind
  const HY = 46, hingeZ = -T / 2;
  const yh = HY * Math.cos(-LEAN) - hingeZ * Math.sin(-LEAN), L = yh / Math.cos(PHI) + .4;
  const tab = new THREE.Mesh(new THREE.BoxGeometry(16, 7, .7), [corrugated(), corrugated(), corrugated(), corrugated(), mat(P.kraft), mat(P.kraft)]);
  tab.position.set(0, HY - 2, hingeZ - .35); pivot.add(tab);
  const stand = new THREE.Group(); stand.position.set(0, HY, hingeZ - .7); pivot.add(stand);
  const lg = new THREE.BoxGeometry(13, L, .9); lg.translate(0, -L / 2, -.45);
  const e = corrugated(), f = mat(P.kraft);
  stand.add(new THREE.Mesh(lg, [e, e, e, e, f, f]));
  const foot = new THREE.Mesh(new THREE.BoxGeometry(13.4, .9, 3), [e, e, f, f, e, e]); foot.position.set(0, -L + .45, -1.2); stand.add(foot);

  g.userData = { pivot, stand, stroke, strokeTex, logo, logoAspect, LEAN, open: PHI + LEAN, W, H, M };
  return g;
}

function update(obj, p, ch, x) {
  const u = obj.userData, kin = ch.in ?? 1;
  if (kin <= .001) { u.pivot.visible = false; return; }
  u.pivot.visible = true;
  const e = popEase(kin);
  u.pivot.rotation.x = -Math.PI / 2 + (Math.PI / 2 - u.LEAN) * e;
  u.stand.rotation.x = u.open * ease(kin * 1.3 - .3);
  if (u.logo) {
    const im = u.logo.material.map && u.logo.material.map.image;
    const iw = im && (im.naturalWidth || im.width), ih = im && (im.naturalHeight || im.height);
    u.logo.visible = !!(iw && ih);
    const a = iw && ih ? iw / ih : u.logoAspect;
    let lw = 14, lh = lw / a; if (lh > 7) { lh = 7; lw = lh * a; }
    u.logo.scale.set(lw, lh, 1);
    u.logo.position.x = u.M + lw / 2 - u.W / 2; u.logo.position.y = u.H - (4.2 + lh / 2);
  }
  if (u.stroke) {
    const k = Math.max(0, Math.min(1, ch.flag ?? 0)), s = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    u.stroke.visible = s > .002;
    u.stroke.scale.x = Math.max(.001, s);
    u.strokeTex.repeat.x = Math.max(.001, s);
  }
}
