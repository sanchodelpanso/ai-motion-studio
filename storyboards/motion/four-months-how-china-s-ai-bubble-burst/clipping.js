// ---------- clipping: a torn clipping of real reporting or a real filing, quoted as it ran ----------
// style "news": the outlet's masthead (its logo asset, else its name), the date, a crimson kicker, the headline as it
// ran, columns of grey body lines. "bill": a bill's header (Congress, chamber, date, A BILL, its title). "blog": a
// charcoal band with the outlet's name over the date and title. "table": a title, a subtitle and ruled rows of
// label | value from a results table. "lit" lays a yellow highlighter under the words of "hl"; "circle" rings row
// "circle" of a table (or the headline) in crimson marker.

const CL_SERIF = '"Times New Roman", Times, Georgia, serif';

// words laid into lines no wider than maxW in the current font
function clWrap(c, text, maxW) {
  const out = [];
  String(text).split('\n').forEach(par => {
    let line = '';
    par.split(/\s+/).filter(Boolean).forEach(wd => {
      const t = line ? `${line} ${wd}` : wd;
      if (line && c.measureText(t).width > maxW) { out.push(line); line = wd; } else line = t;
    });
    out.push(line);
  });
  return out;
}

// grey body lines in columns from y0 down to y1
function clBody(c, L, R, y0, y1, cols, seed) {
  const cg = 14, cw = (R - L - cg * (cols - 1)) / cols;
  c.save(); c.globalAlpha *= .45; c.fillStyle = P.muted;
  for (let k = 0; k < cols; k++) for (let r = 0; y0 + r * 10 + 4 < y1; r++) c.fillRect(L + k * (cw + cg), y0 + r * 10, hash(seed + k, r) < .14 ? cw * .55 : cw, 4);
  c.restore();
}

// a highlighter under the words of hl wherever they fall in the laid lines
function clSweep(c, lines, hl, L, ys, size, p, seed, align, W) {
  if (!hl || p <= 0) return;
  const want = String(hl).toLowerCase().split(/\s+/).filter(Boolean);
  lines.forEach((ln, li) => {
    const words = ln.split(' '), lw = c.measureText(ln).width, x0 = align === 'center' ? -lw / 2 : L;
    let i = 0;
    while (i < words.length) {
      let n = 0;
      while (n < want.length && i + n < words.length && words[i + n].toLowerCase().replace(/[^\w€$%.,-]/g, '').startsWith(want[n].replace(/[^\w€$%.,-]/g, ''))) n++;
      if (n && (n === want.length || i + n === words.length)) {
        const pre = words.slice(0, i).join(' ') + (i ? ' ' : ''), seg = words.slice(i, i + n).join(' ');
        const sx = x0 + c.measureText(pre).width, sw = c.measureText(seg).width;
        markerSweep(c, sx + sw / 2, ys[li] + size * .04, sw + size * .3, size * .86, p, { seed: seed + li });
        i += n;
      } else i++;
    }
  });
}

function draw(c, p, ch, x) {
  const vin = clamp(ch.in ?? 0, 0, 1);
  if (vin <= 0) return;
  const [bx, by, bw, bh] = x.box || [-230, -160, 460, 320];
  const w = bw, h = bh, cx = bx + bw / 2, cy = by + bh / 2;
  const style = p.style || 'news', seed = Math.floor(p.seed ?? 6);
  const lit = clamp(ch.lit ?? 0), ring = clamp(ch.circle ?? 0);
  const fr = Math.floor(stop12(x.t ?? 0) * 12 + 1e-6);

  // ---- appear: 4 stepped slam frames, one overshoot frame, 2 shake frames ----
  let dx = 0, dy = 0, sc = 1, a = 1;
  if (vin < 1) {
    const f = Math.min(6, Math.floor(vin * 7 + 1e-6));
    if (f < 4) { const k = (f + 1) / 4; dy = -44 * (1 - k); sc = lerp(1.1, 1, k); a = Math.min(1, .4 + k); }
    else if (f === 4) { sc = 1.05; dy = 3; }
    else { dx = f === 5 ? -5 : 4; dy = f === 5 ? 2 : -1; }
  } else if (fr % 4 === 0) { dx = .5; dy = -.4; }

  c.save();
  c.globalAlpha *= a;
  c.translate(cx + dx, cy + dy); c.scale(sc, sc);
  c.rotate((p.tilt ?? (hash(seed, 2) - .5) * 4) * Math.PI / 180);

  // the paper: shadow, newsprint face, a faint yellowing
  const shape = () => tornRectPath(c, w, h, seed, 6, 11);
  pieceShadow(c, 0, 0, 0, 1, shape);
  shape(); c.fillStyle = P.card; c.fill();
  c.save(); c.globalAlpha *= .1; c.fillStyle = P.kraft; c.fill(); c.restore();

  const pad = Math.max(18, w * .055), L = -w / 2 + pad, R = w / 2 - pad, T = -h / 2 + pad * .9, B = h / 2 - pad * .7;
  c.textBaseline = 'middle';
  let y = T;

  if (style === 'bill') {
    c.fillStyle = P.ink; c.textAlign = 'left';
    c.font = `700 ${Math.round(w * .036)}px ${CL_SERIF}`;
    (p.session || '').split('\n').forEach((ln, i) => c.fillText(ln.toUpperCase(), L, y + 8 + i * w * .045));
    y += w * .13;
    c.textAlign = 'center';
    c.font = `${Math.round(w * .036)}px ${CL_SERIF}`; c.fillText((p.outlet || 'IN THE SENATE OF THE UNITED STATES').toUpperCase(), 0, y); y += w * .06;
    c.font = `italic ${Math.round(w * .034)}px ${CL_SERIF}`; c.fillText(p.date || '', 0, y); y += w * .045;
    c.fillRect(L + w * .2, y, R - L - w * .4, 1.2); y += w * .065;
    c.font = `700 ${Math.round(w * .06)}px ${CL_SERIF}`; c.fillText(p.kicker || 'A BILL', 0, y); y += w * .075;
    const size = Math.round(w * (p.size || .05));
    c.font = `italic ${size}px ${CL_SERIF}`;
    const lines = clWrap(c, p.headline || '', R - L - w * .04), ys = lines.map((_, i) => y + i * size * 1.2);
    clSweep(c, lines, p.hl, L, ys, size, lit, seed, 'center');
    c.fillStyle = P.ink; lines.forEach((ln, i) => c.fillText(ln, 0, ys[i]));
    y = ys[ys.length - 1] + size * 1.1;
    clBody(c, L, R, y, B, 1, seed + 9);
  } else if (style === 'table') {
    c.textAlign = 'left'; c.fillStyle = P.ink;
    const tsz = Math.round(w * (p.size || .052));
    c.font = FD(tsz, 700);
    const lines = clWrap(c, (p.headline || '').toUpperCase(), R - L);
    lines.forEach((ln, i) => c.fillText(ln, L, y + tsz * .6 + i * tsz * 1.05));
    y += tsz * .6 + lines.length * tsz * 1.05;
    if (p.date) { c.font = FM(Math.round(w * .04)); c.fillStyle = P.muted; c.fillText(p.date, L, y + w * .01); y += w * .065; }
    c.fillStyle = P.ink; c.fillRect(L, y, R - L, 3); y += w * .02;
    const rows = Array.isArray(p.rows) ? p.rows : [], rsz = Math.round(w * .05), rh = Math.max(rsz * 1.9, Math.min((B - y) / Math.max(1, rows.length), rsz * 2.6));
    rows.forEach((row, i) => {
      const [lab, val] = Array.isArray(row) ? row : String(row).split('|');
      const ry = y + rh * (i + .5);
      c.font = FM(rsz); c.fillStyle = P.ink; c.textAlign = 'left'; c.fillText(String(lab ?? '').trim(), L, ry);
      c.font = FD(Math.round(rsz * 1.15), 700); c.textAlign = 'right'; c.fillText(String(val ?? '').trim(), R, ry);
      c.fillStyle = P.dim; c.fillRect(L, y + rh * (i + 1) - 1, R - L, 1.5);
      if (ring > 0 && i === Math.floor(p.circle ?? -1)) {
        c.font = FD(Math.round(rsz * 1.15), 700);
        const vw = c.measureText(String(val ?? '').trim()).width;
        focus(c, R - vw / 2, ry, vw + 6, rh * .55, ring, { col: P.fail, lw: 5, seed: seed + 31 });
      }
    });
    y += rh * rows.length + 8;
    if (B - y > 20) clBody(c, L, R, y, B, 2, seed + 9);
  } else {
    // masthead: the band of a blog, else the outlet's logo or name, with the date at the right
    const mh = Math.max(30, w * .075);
    if (style === 'blog') {
      c.fillStyle = P.ink; c.fillRect(L - pad * .4, y - 4, R - L + pad * .8, mh + 8);
      c.fillStyle = P.ind; c.font = FD(Math.round(mh * .62), 700); c.textAlign = 'left'; c.fillText((p.outlet || '').toUpperCase(), L, y + mh / 2);
      c.font = FM(Math.round(mh * .4)); c.textAlign = 'right'; c.fillText(p.date || '', R, y + mh / 2);
      y += mh + 18;
    } else {
      const logo = p.logo && (globalThis.__ASSETS || {})[p.logo];
      if (logo && logo.img) pic(c, p.logo, L + mh * 2.1, y + mh / 2, mh * 4.2, mh, { fit: 'contain' });
      else { c.fillStyle = P.ink; c.font = FD(Math.round(mh * .8), 700); c.textAlign = 'left'; c.fillText((p.outlet || '').toUpperCase(), L, y + mh / 2); }
      c.fillStyle = P.ink; c.font = FM(Math.round(mh * .4)); c.textAlign = 'right'; c.fillText((p.date || '').toUpperCase(), R, y + mh / 2);
      y += mh + 8;
      c.fillRect(L, y, R - L, 3); c.fillRect(L, y + 6, R - L, 1.2);
      y += 18;
    }
    if (p.kicker) { c.fillStyle = P.fail; c.font = FD(Math.round(w * .034), 700); c.textAlign = 'left'; c.fillText(String(p.kicker).toUpperCase(), L, y + w * .02); y += w * .055; }
    const size = Math.round(w * (p.size || .068));
    c.font = FD(size, 700); c.textAlign = 'left';
    const lines = clWrap(c, p.headline || '', R - L), lh = size * 1.06, ys = lines.map((_, i) => y + lh * (i + .5));
    clSweep(c, lines, p.hl, L, ys, size, lit, seed, 'left');
    c.fillStyle = P.ink; lines.forEach((ln, i) => c.fillText(ln, L, ys[i]));
    if (ring > 0) {
      const lw = Math.max(...lines.map(ln => c.measureText(ln).width));
      focus(c, L + lw / 2, y + lh * lines.length / 2, lw, lh * lines.length, ring, { col: P.fail, lw: 5, seed: seed + 31 });
    }
    y += lh * lines.length + 10;
    if (p.deck) {
      const ds = Math.round(w * .036);
      c.font = `italic ${ds}px ${CL_SERIF}`; c.fillStyle = P.muted;
      const dl = clWrap(c, p.deck, R - L);
      dl.forEach((ln, i) => c.fillText(ln, L, y + ds * 1.2 * (i + .5)));
      y += ds * 1.2 * dl.length + 8;
    }
    clBody(c, L, R, y, B, Math.max(2, Math.round((R - L) / 170)), seed + 9);
  }
  c.restore();
}
