// lab-node-3d: an AI lab as a white paper tag (34 × 20) standing in a small kraft foot. The face carries the lab's
// real logo (the video's picture) in charcoal halftone over its name in typewriter caps. A loop of jute string hangs
// through a punched, kraft-reinforced hole at the top-left. "in" drops it onto the board from 40 with a 6% overshoot.

const TAG_W = 34, TAG_H = 20, TAG_T = .6, BASE_T = .6, HOLE = { x: 2.8, y: 2.8, r: .9 };

function __labHash(s) { let h = 7; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) | 0; return Math.abs(h) || 1; }

// the video's picture for this logo, if the engine offers it, and ready to draw
function __labLogoImage(p, x) {
  if (!x || !p.logo) return null;
  let a = null;
  try {
    a = (typeof x.pic === 'function' && x.pic(p.logo)) || (x.assets && x.assets[p.logo]) ||
        (typeof x.asset === 'function' && x.asset(p.logo)) || (x.images && x.images[p.logo]) ||
        (x.pics && x.pics[p.logo]) || null;
  } catch (e) { a = null; }
  if (a && a.isTexture) a = a.image;
  if (a && a.image && !a.width && !a.naturalWidth) a = a.image;
  if (!a || typeof a !== 'object') return null;
  if (a.complete === false) return null;
  const wd = a.naturalWidth || a.width || 0;
  return wd > 0 ? a : null;
}

// the mark drawn ink on paper into an S × S square at the current origin (the picture, or a faithful fallback)
function __labMark(mc, S, p, img) {
  mc.fillStyle = P.card; mc.fillRect(0, 0, S, S);
  if (img) {
    const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, k = Math.min(S * .94 / iw, S * .94 / ih);
    mc.drawImage(img, (S - iw * k) / 2, (S - ih * k) / 2, iw * k, ih * k);
    return;
  }
  const id = `${p.logo || ''} ${p.text || ''}`.toLowerCase();
  mc.fillStyle = P.ink; mc.strokeStyle = P.ink;
  const poly = (pts) => { mc.beginPath(); pts.forEach(([u, v], i) => (i ? mc.lineTo(u * S, v * S) : mc.moveTo(u * S, v * S))); mc.closePath(); mc.fill(); };
  if (id.includes('openai')) {
    // the blossom: six interlocking rounded links turned about the centre
    mc.save(); mc.translate(S / 2, S / 2); mc.lineWidth = S * .075; mc.lineJoin = 'round';
    for (let i = 0; i < 6; i++) {
      mc.save(); mc.rotate(i * Math.PI / 3);
      const w = S * .2, h = S * .44, x0 = S * .015, y0 = -S * .41, r = w / 2;
      mc.beginPath();
      mc.moveTo(x0 + r, y0); mc.lineTo(x0 + w - r, y0); mc.arc(x0 + w - r, y0 + r, r, -Math.PI / 2, 0);
      mc.lineTo(x0 + w, y0 + h - r); mc.arc(x0 + w - r, y0 + h - r, r, 0, Math.PI / 2);
      mc.lineTo(x0 + r, y0 + h); mc.arc(x0 + r, y0 + h - r, r, Math.PI / 2, Math.PI);
      mc.lineTo(x0, y0 + r); mc.arc(x0 + r, y0 + r, r, Math.PI, Math.PI * 1.5);
      mc.stroke(); mc.restore();
    }
    mc.restore();
  } else if (id.includes('anthropic')) {
    // the A\ mark: a solid A with its counter and open legs, and the slash beside it
    poly([[.06, .82], [.30, .18], [.42, .18], [.66, .82]]);
    mc.fillStyle = P.card;
    poly([[.36, .38], [.29, .57], [.43, .57]]);
    poly([[.18, .83], [.24, .67], [.48, .67], [.54, .83]]);
    mc.fillStyle = P.ink;
    poly([[.50, .18], [.62, .18], [.86, .82], [.74, .82]]);
  } else if (id.includes('deepseek')) {
    mc.beginPath(); mc.ellipse(S * .46, S * .55, S * .34, S * .22, -.12, 0, Math.PI * 2); mc.fill();
    poly([[.72, .46], [.94, .22], [.90, .40], [.98, .50], [.78, .56]]);
    mc.fillStyle = P.card; mc.beginPath(); mc.arc(S * .3, S * .5, S * .035, 0, Math.PI * 2); mc.fill();
    mc.beginPath(); mc.ellipse(S * .44, S * .66, S * .2, S * .06, -.1, 0, Math.PI); mc.fill();
  } else if (id.includes('qwen')) {
    mc.save(); mc.translate(S / 2, S / 2); mc.lineWidth = S * .1; mc.lineJoin = 'round';
    for (let i = 0; i < 3; i++) { mc.save(); mc.rotate(i * Math.PI * 2 / 3); mc.beginPath(); mc.moveTo(-S * .1, -S * .38); mc.lineTo(S * .26, -S * .17); mc.lineTo(S * .26, S * .12); mc.stroke(); mc.restore(); }
    mc.restore();
  } else {
    mc.lineWidth = S * .07; mc.beginPath(); mc.arc(S / 2, S / 2, S * .38, 0, Math.PI * 2); mc.stroke();
    mc.font = `700 ${S * .44}px "Roboto Condensed", sans-serif`; mc.textAlign = 'center'; mc.textBaseline = 'middle';
    mc.fillText(String(p.text || '?').trim().charAt(0).toUpperCase(), S / 2, S * .53);
  }
}

// sample the mark drawn at (lx, ly, L) on the face's own canvas: darkness per pixel, or null
function __labSample(c, w, lx, ly, L, p, img) {
  const k = c.canvas.width / w, px = Math.max(0, Math.floor(lx * k)), py = Math.max(0, Math.floor(ly * k)), n = Math.max(2, Math.floor(L * k));
  const draw = (im) => { c.save(); c.translate(lx, ly); __labMark(c, L, p, im); c.restore(); };
  let data = null;
  try { draw(img); data = c.getImageData(px, py, n, n).data; }
  catch (e) { try { draw(null); data = c.getImageData(px, py, n, n).data; } catch (e2) { data = null; } }
  if (!data) return null;
  const dark = new Float32Array(n * n); let mean = 0;
  for (let i = 0; i < n * n; i++) { const d = 1 - (data[i * 4] * .299 + data[i * 4 + 1] * .587 + data[i * 4 + 2] * .114) / 255; dark[i] = d; mean += d; }
  return { dark, n, inv: mean / (n * n) > .6 };
}

// the printed face: the mark in halftone, a pencil rule, the name in typewriter caps; the hole punched through
function __labFace(c, w, h, p, img) {
  c.fillStyle = P.card; c.fillRect(0, 0, w, h);
  const L = 11.4, lx = w / 2 - L / 2, ly = 1.3, cell = .36;
  const smp = __labSample(c, w, lx, ly, L, p, img);
  c.fillStyle = P.card; c.fillRect(lx - .5, ly - .5, L + 1, L + 1);
  if (smp) {
    const { dark, n, inv } = smp;
    halftone(c, lx, ly, L, L, (u, v) => {
      const sx = Math.min(n - 1, Math.max(0, Math.floor((u + cell / L / 2) * n))), sy = Math.min(n - 1, Math.max(0, Math.floor((v + cell / L / 2) * n)));
      const d = inv ? 1 - dark[sy * n + sx] : dark[sy * n + sx];
      return Math.pow(Math.max(0, d), .8) * 1.12;
    }, cell);
  }
  // a pencil rule between mark and name
  c.strokeStyle = P.pencil; c.globalAlpha = .55; c.lineWidth = .1;
  c.beginPath(); c.moveTo(5, 13.9); c.lineTo(w - 5, 13.9); c.stroke(); c.globalAlpha = 1;
  // the name, struck key by key
  const name = String(p.text || '').toUpperCase(), chars = [...name], r = rng(__labHash(name) + 5);
  let size = 3.3; const advK = .66, maxW = w - 6;
  if (chars.length * size * advK > maxW) size = maxW / (chars.length * advK);
  const adv = size * advK, x0 = w / 2 - (chars.length - 1) * adv / 2;
  c.save(); c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = `700 ${size}px "Courier Prime", "Courier New", "DM Mono", monospace`;
  chars.forEach((ch, i) => {
    c.globalAlpha = .82 + r() * .18; c.fillStyle = P.ink;
    c.fillText(ch, x0 + i * adv + (r() - .5) * .08, 16.8 + (r() - .5) * .14);
  });
  c.restore();
  // the punched hole
  c.save(); c.globalCompositeOperation = 'destination-out';
  c.beginPath(); c.arc(HOLE.x, HOLE.y, HOLE.r, 0, Math.PI * 2); c.fill(); c.restore();
}

function build(p, x) {
  const g = new THREE.Group(), body = new THREE.Group(), seed = __labHash(`${p.text}|${p.logo}`);
  g.add(body);

  // the kraft foot: a base strip and two cheeks with the slot between them
  const foot = new THREE.Group();
  foot.add(kraft(36, BASE_T, 6));
  foot.add(at(kraft(36, 2.0, 2.6), 0, BASE_T, 1.72));
  foot.add(at(kraft(36, 2.0, 2.6), 0, BASE_T, -1.72));
  body.add(foot);

  // the tag: white card with a real punched hole, standing in the slot
  const tag = new THREE.Group(); tag.position.y = BASE_T;
  const hx = -TAG_W / 2 + HOLE.x, hy = TAG_H - HOLE.y;
  const shape = new THREE.Shape([new THREE.Vector2(-TAG_W / 2, 0), new THREE.Vector2(TAG_W / 2, 0), new THREE.Vector2(TAG_W / 2, TAG_H), new THREE.Vector2(-TAG_W / 2, TAG_H)]);
  const hole = new THREE.Path(); hole.absarc(hx, hy, HOLE.r, 0, Math.PI * 2, true); shape.holes.push(hole);
  const tg = new THREE.ExtrudeGeometry(shape, { depth: TAG_T, bevelEnabled: false, curveSegments: 16 });
  tg.translate(0, 0, -TAG_T / 2);
  const uv = tg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 40, uv.getY(i) / 40);
  tag.add(new THREE.Mesh(tg, [mat(P.card), mat(P.dim)]));

  // the printed face
  const key = `lab-tag:${p.text || ''}:${p.logo || ''}`, img = __labLogoImage(p, x);
  const tex = printed(key, TAG_W, TAG_H, (c, w, h) => __labFace(c, w, h, p, img), 24);
  const fg = new THREE.PlaneGeometry(TAG_W, TAG_H); fg.translate(0, TAG_H / 2, TAG_T / 2 + .02);
  const face = new THREE.Mesh(fg, new THREE.MeshLambertMaterial({ map: tex, transparent: true, alphaTest: .5 }));
  tag.add(face);

  // the kraft reinforcement ring round the hole, front and back
  const ringG = new THREE.RingGeometry(HOLE.r, HOLE.r + .55, 24);
  const rf = new THREE.Mesh(ringG, mat(P.kraft)); rf.position.set(hx, hy, TAG_T / 2 + .05); tag.add(rf);
  const rb = new THREE.Mesh(ringG, mat(P.kraft)); rb.position.set(hx, hy, -TAG_T / 2 - .05); rb.rotation.y = Math.PI; tag.add(rb);

  // a short loop of jute string through the hole
  const loop = new THREE.Group(); loop.position.set(hx, hy, 0);
  const s = yarn([[0, .25, -.8], [0, .5, 0], [0, .25, .8], [-.9, -2.6, 1.2], [-.7, -5.6, .7], [.5, -5.9, -.2], [.8, -2.6, -1.0], [0, .25, -.8]], .16, P.kraftDeep, .15);
  loop.add(s); tag.add(loop);

  hand(tag, seed, .6);
  body.add(tag);

  g.userData = { body, tag, loop, tex, key, seed, real: !!img };
  return g;
}

function update(g, p, ch, x) {
  const u = g.userData;

  // the real picture may arrive after the build: print it once it does
  if (!u.real) {
    const img = __labLogoImage(p, x);
    if (img && u.tex && u.tex.image && u.tex.image.getContext) {
      const cv = u.tex.image, c = cv.getContext('2d'), k = cv.width / TAG_W;
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.scale(k, k);
      __labFace(c, TAG_W, TAG_H, p, img); c.setTransform(1, 0, 0, 1, 0, 0);
      u.tex.needsUpdate = true; u.real = true;
    }
  }

  // in: dropped onto the board from 40 with a 6% overshoot (the tag gives a little in its foot, then stands)
  const k = Math.max(0, Math.min(1, ch.in ?? 1)), s = 1.25, q = k - 1;
  const e = k <= 0 ? 0 : 1 + (s + 1) * q * q * q + s * q * q;
  u.body.visible = k > .001;
  u.body.position.y = Math.max(0, 1 - e) * 40;
  const over = Math.max(0, e - 1);
  u.tag.scale.set(1 + over * .4, 1 - over, 1);

  // the string swings a little, more while it falls
  const t = (x && x.t) || 0, ph = (u.seed % 100) * .1;
  u.loop.rotation.z = Math.sin(t * 1.3 + ph) * .06 + (1 - Math.min(1, e)) * .35;
  u.loop.rotation.x = Math.sin(t * .9 + ph * 1.7) * .08;
}
