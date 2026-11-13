// The negative: a strip of black Agfa Isopan 35 mm film cut from the roll, lying highest on the archive desk.
// Geometry in film millimetres (u px each): 38 mm frame pitch, 35 mm film, 36 x 24 mm image,
// 8 KS perforations a frame (1.98 x 2.79 mm, 4.75 mm pitch), edge print outside the perforations.

function _ngBox(p, x, n) {
  const b = (p && p.box) || (x && x.box);
  if (Array.isArray(b) && b.length >= 4) return { w: b[2], h: b[3] };
  if (p && p.w && p.h) return { w: p.w, h: p.h };
  if (x && x.w && x.h) return { w: x.w, h: x.h };
  return { w: 190 * n, h: 175 };
}

// The strip's own shadow: the highest, softest on the desk.
function _ngLift(c, h) {
  c.shadowColor = P.shadow;
  c.shadowBlur = 22 + h * 4;
  c.shadowOffsetX = 5 + h;
  c.shadowOffsetY = 7 + h * 1.2;
}

function _ngRR(path, x, y, w, h, r) {
  if (path.roundRect) path.roundRect(x, y, w, h, r);
  else path.rect(x, y, w, h);
}

// One piece of film from frame i0 up to frame i1 (exclusive), perforations punched through.
function _ngPath(G, i0, i1) {
  const { u, pitch, H, x0 } = G;
  const xa = x0 + pitch * i0, xb = x0 + pitch * i1;
  const sp = new Path2D();
  sp.rect(xa, -H / 2, xb - xa, H);
  const ph = 1.98 * u, pv = 2.79 * u, pp = 4.75 * u, off = 2.05 * u, r = .5 * u;
  for (let i = i0; i < i1; i++) {
    for (let k = 0; k < 8; k++) {
      const px = x0 + pitch * i + pp * (k + .5) - ph / 2;
      _ngRR(sp, px, -H / 2 + off, ph, pv, r);
      _ngRR(sp, px, H / 2 - off - pv, ph, pv, r);
    }
  }
  return { sp, xa, xb };
}

function _ngPiece(c, G, i0, i1, lift) {
  const { u, pitch, H, x0, frames, first, mark, litE, hiP, ci, crossP } = G;
  if (i1 <= i0) return;
  const { sp, xa, xb } = _ngPath(G, i0, i1);
  const ga = c.globalAlpha;

  // The black film base
  c.save(); _ngLift(c, lift); c.fillStyle = P.film; c.fill(sp, 'evenodd'); c.restore();

  c.save();
  c.clip(sp, 'evenodd');
  // held to the light, the base glows faintly warm
  if (litE > 0) {
    c.globalAlpha = ga * .5 * litE; c.fillStyle = P.sepiaDk;
    c.fillRect(xa, -H / 2, xb - xa, H);
  }
  c.globalAlpha = ga * .13;
  c.fillStyle = texture('grain', { col: P.slip, size: 1.5, density: .2 });
  c.fillRect(xa, -H / 2, xb - xa, H);
  c.globalAlpha = ga * .18;
  c.fillStyle = texture('grain', { col: P.ink, size: 2, density: .3 });
  c.fillRect(xa, -H / 2, xb - xa, H);
  c.restore();

  // Edge print in pale amber, outside the perforations
  c.save();
  c.beginPath(); c.rect(xa, -H / 2, xb - xa, H); c.clip();
  const fs = 1.55 * u;
  c.font = FD(fs, 800); _track(c, u * .14);
  c.textBaseline = 'middle'; c.textAlign = 'center';
  c.fillStyle = P.tape; c.globalAlpha = ga * (.62 + .25 * litE);
  const ty = -H / 2 + 1.02 * u, by = H / 2 - 1.02 * u;
  for (let i = i0; i < i1; i++) {
    const fx = x0 + pitch * (i + .5), nn = first + i;
    if (i % 2 === 0) c.fillText('AGFA ISOPAN F', fx + pitch * .12, ty);
    else c.fillText('< ' + nn + ' ISOPAN', fx - pitch * .18, ty);
    c.fillText(String(nn), fx - pitch * .25, by);
    c.fillText('>' + nn + 'A', fx + pitch * .3, by);
  }
  c.restore();

  // The frames: real photos through pic(), black and white, grained
  for (let i = i0; i < i1; i++) {
    const fx = x0 + pitch * (i + .5);
    const iw = 36 * u, ih = 24 * u, ix = fx - iw / 2, iy = -ih / 2;
    c.save();
    const fp = new Path2D(); _ngRR(fp, ix, iy, iw, ih, .7 * u);
    c.clip(fp);
    c.globalAlpha = ga; c.fillStyle = P.sepiaDk; c.fillRect(ix, iy, iw, ih);
    if (frames[i]) pic(c, frames[i], fx, 0, iw, ih, { fit: 'cover', at: 0 });
    c.globalCompositeOperation = 'saturation';
    c.fillStyle = '#808080'; // neutral, zero saturation: strips colour only
    c.fillRect(ix, iy, iw, ih);
    c.globalCompositeOperation = 'source-over';
    // dense and dark until held to the light
    const dark = .84 * (1 - litE);
    if (dark > 0) { c.globalAlpha = ga * dark; c.fillStyle = P.film; c.fillRect(ix, iy, iw, ih); }
    // the light behind: blacks lifted a touch warm
    if (litE > 0) {
      c.globalCompositeOperation = 'screen';
      c.globalAlpha = ga * .22 * litE; c.fillStyle = P.sepiaDk; c.fillRect(ix, iy, iw, ih);
      c.globalCompositeOperation = 'source-over';
    }
    c.globalAlpha = ga * .22; c.fillStyle = texture('grain', { col: P.ink, size: 1.5, density: .25 }); c.fillRect(ix, iy, iw, ih);
    c.globalAlpha = ga * (.06 + .06 * litE); c.fillStyle = texture('grain', { col: P.slip, size: 1.5, density: .08 }); c.fillRect(ix, iy, iw, ih);
    c.restore();

    // the marked frame's thin red frame line, once lit
    if (i === mark && hiP > 0) {
      c.save();
      c.globalAlpha = ga;
      c.strokeStyle = P.mark; c.lineWidth = Math.max(2, .6 * u); c.lineJoin = 'miter'; c.lineCap = 'butt';
      const m = .75 * u;
      _poly(c, [[ix - m, iy - m], [ix + iw + m, iy - m], [ix + iw + m, iy + ih + m], [ix - m, iy + ih + m], [ix - m, iy - m - c.lineWidth / 2]], hiP);
      c.restore();
    }
    // the censor's red pencil cross
    if (i === ci && crossP > 0) {
      c.save(); c.globalAlpha = ga;
      pencilMark(c, 'cross', fx, 0, iw * .92, ih * .92, crossP, { lw: Math.max(3, .75 * u), seed: i + 2 });
      c.restore();
    }
  }
}

function draw(c, p, ch, x) {
  const inP = clamp(ch && ch.in != null ? ch.in : 1);
  if (inP <= 0) return;
  const lit = clamp(ch && ch.lit != null ? ch.lit : 0);
  const cut = clamp(ch && ch.cut != null ? ch.cut : 0);

  const list = p && Array.isArray(p.frames) && p.frames.length ? p.frames : [null];
  const n = list.length;
  const first = p && p.first != null && isFinite(+p.first) ? Math.round(+p.first) : 14;
  const mark = p && p.mark != null && isFinite(+p.mark) ? Math.round(+p.mark) : -1;

  const box = _ngBox(p, x, n);
  const u = Math.max(.1, Math.min(box.w / (38 * n), box.h / 35));
  const pitch = 38 * u, H = 35 * u, L = pitch * n, x0 = -L / 2;

  // Laid on the desk: fast fade-on, a tiny settle, the shadow shrinking as it lands
  const k = clamp(inP / .75), e = eout(k);
  const a = clamp(inP * 2.4);
  const sc = 1 + .045 * (1 - e);
  const lift = 1 + 2.5 * (1 - e);

  const litE = eio(lit);
  const hiP = eout(clamp((lit - .45) / .5));
  const ci = cut > 0 ? (mark >= 0 && mark < n ? mark : Math.floor((n - 1) / 2)) : -1;
  const crossP = clamp(cut / .5);
  const snip = clamp((cut - .58) / .42);

  const G = { frames: list, n, u, pitch, H, x0, first, mark, litE, hiP, ci, crossP };

  c.save();
  c.scale(sc, sc);
  c.globalAlpha *= a;

  if (snip <= 0 || ci < 0) {
    _ngPiece(c, G, 0, n, lift);
  } else {
    // the strip stays, the gap where the frame was snipped out
    _ngPiece(c, G, 0, ci, lift);
    _ngPiece(c, G, ci + 1, n, lift);
    const fade = 1 - eio(clamp((snip - .35) / .65));
    if (fade > 0) {
      const se = eio(snip), cx = x0 + pitch * (ci + .5);
      c.save();
      c.translate(cx + pitch * .12 * se, -H * 1.05 * se);
      c.rotate(-7 * Math.PI / 180 * se);
      c.translate(-cx, 0);
      c.globalAlpha *= fade;
      _ngPiece(c, G, ci, ci + 1, lift + 3 * se);
      c.restore();
    }
  }

  c.restore();
}
