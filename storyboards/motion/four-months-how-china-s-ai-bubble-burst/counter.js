// ---------- counter: a big counter of separately cut white-card characters ----------

function ctParse(val) {
  let str = String(val ?? '').toUpperCase().trim();
  if (!str) str = '0';
  const m = str.match(/\d[\d,]*(\.\d+)?/);
  if (!m) return { str, hasNum: false };
  const num = m[0];
  const pre = str.slice(0, m.index), suf = str.slice(m.index + num.length);
  const comma = num.indexOf(',') >= 0;
  const dec = (num.split('.')[1] || '').length;
  const N = parseInt(num.replace(/[,.]/g, ''), 10) || 0;
  return { str, hasNum: true, pre, suf, comma, dec, N };
}

function ctFmt(n, dec, comma) {
  let s = String(Math.max(0, Math.round(n)));
  let ip = s, fp = '';
  if (dec > 0) {
    while (s.length < dec + 1) s = '0' + s;
    ip = s.slice(0, s.length - dec); fp = s.slice(s.length - dec);
  }
  if (comma) ip = ip.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return fp ? ip + '.' + fp : ip;
}

// stepped jumps: whole big units first, then the next unit down for the last stretch
function ctSeq(N) {
  const seq = [0];
  if (N <= 0) return seq;
  const u1 = Math.pow(10, Math.floor(Math.log10(N))), u2 = Math.max(1, u1 / 10);
  const cEnd = Math.floor((N - 1) / u1) * u1;
  for (let v = u1; v <= cEnd; v += u1) seq.push(v);
  for (let v = cEnd + u2; v < N; v += u2) seq.push(v);
  seq.push(N);
  return seq;
}

function draw(c, p, ch, x) {
  const vin = clamp(ch.in ?? 0, 0, 1);
  if (vin <= 0) return;
  const cnt = clamp(ch.count ?? 0, 0, 1);
  const info = ctParse(p.value);

  // ---- what it reads now ----
  const TK = .72; // ticks run over 0..TK, then landing shake, then the sweep
  let text, finalText;
  if (info.hasNum) {
    const seq = ctSeq(info.N), L = seq.length;
    const idx = cnt >= TK ? L - 1 : Math.max(0, Math.min(L - 2, Math.floor(cnt / TK * (L - 1) + 1e-6)));
    text = info.pre + ctFmt(seq[idx], info.dec, info.comma) + info.suf;
    finalText = info.pre + ctFmt(info.N, info.dec, info.comma) + info.suf;
  } else {
    text = info.str; finalText = info.str;
  }

  // ---- appear: 4 stepped slam frames, overshoot frame, 2 shake frames ----
  let dx = 0, dy = 0, sc = 1, a = 1;
  if (vin < 1) {
    const f = Math.min(6, Math.floor(vin * 7 + 1e-6));
    if (f < 4) { const k = (f + 1) / 4; dy = -44 * (1 - k); sc = lerp(1.1, 1, k); a = Math.min(1, .4 + k); }
    else if (f === 4) { sc = 1.07; dy = 3; }
    else { dx = f === 5 ? -5 : 4; dy = f === 5 ? 2 : -1; }
  }

  // ---- landing shake on count: 2 frames ----
  let landing = false;
  if (info.hasNum && cnt >= TK && cnt < .8) {
    landing = true;
    const g = Math.floor((cnt - TK) / .04 + 1e-6);
    dx += g === 0 ? -5 : 4; dy += g === 0 ? 2 : -1;
  }

  // ---- idle tremble: one frame in four ----
  let trem = false, fr = 0;
  if (vin >= 1 && !landing) {
    fr = Math.floor(stop12(x.t ?? 0) * 12 + 1e-6);
    trem = fr % 4 === 0;
  }

  c.save();
  c.globalAlpha *= a;
  c.translate(dx, dy);
  c.rotate((p.rot ?? 0) * Math.PI / 180);
  c.scale(sc, sc);

  // ---- size: fit the landed figure into the 640 × 220 box ----
  const S0 = 200;
  c.font = FD(S0, 700);
  const widthAt = (str, S) => {
    let w = 0, n = 0;
    for (const chr of Array.from(str)) {
      if (chr === ' ') { w += S * .2; continue; }
      w += c.measureText(chr).width * (S / S0) + S * .16;
      n++;
    }
    return w + Math.max(0, n - 1) * S * .03;
  };
  const tw0 = widthAt(finalText, S0) || 1;
  const S = Math.min(215, S0 * 590 / tw0);
  c.font = FD(S, 700);

  // ---- lay out the current reading, centred ----
  const chars = Array.from(text), pieces = [];
  let cx = 0, first = true;
  chars.forEach((chr, i) => {
    if (chr === ' ') { cx += S * .2; return; }
    if (!first) cx += S * .03;
    first = false;
    const adv = c.measureText(chr).width, w = adv + S * .16;
    pieces.push({ chr, i, x: cx + w / 2, w });
    cx += w;
  });
  const total = cx, off = -total / 2;
  const h = S * .9, capH = S * .71;

  // ---- each character: its own scissor-cut white card, hard shadow, charcoal glyph ----
  pieces.forEach((pc, k) => {
    const code = pc.chr.codePointAt(0) || 1;
    const seed = (pc.i * 37 + code * 13) % 9973;
    let deg = (hash(code, pc.i * 7 + 3) - .5) * 3.6;
    let ox = 0, oy = (hash(code, pc.i + 11) - .5) * S * .05;
    if (trem) { deg += (hash(fr, k + 5) - .5) * 1.2; ox += (hash(fr, k + 17) - .5) * 1.6; }
    const rot = deg * Math.PI / 180, px = off + pc.x + ox, py = oy;
    const outer = () => tornRectPath(c, pc.w, h, seed, 3.5, 13);
    const inner = () => tornRectPath(c, pc.w - 8, h - 8, seed + 5, 2.5, 15);

    pieceShadow(c, px, py, rot, 1, outer);

    c.save();
    c.translate(px, py); c.rotate(rot);
    // cut edge: the lighter fibre core
    outer(); c.fillStyle = P.card; c.fill();
    // card face with faint fibre
    c.save();
    inner(); c.clip();
    c.fillStyle = P.card; c.fillRect(-pc.w / 2, -h / 2, pc.w, h);
    if (typeof texture === 'function') {
      c.globalAlpha *= .4;
      c.fillStyle = texture('grain', { col: P.dim, size: 3, density: .14 });
      c.fillRect(-pc.w / 2, -h / 2, pc.w, h);
    }
    c.restore();
    // the glyph
    c.font = FD(S, 700);
    c.fillStyle = P.ink; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.fillText(pc.chr, 0, capH / 2);
    c.restore();
  });

  // ---- highlighter sweep under the landed figure, stepped left → right ----
  let q = 0;
  if (info.hasNum) {
    if (cnt >= 1) q = 1;
    else if (cnt >= .8) q = Math.floor((cnt - .8) / .2 * 8 + 1e-6) / 8;
  } else if (cnt > 0) q = Math.floor(cnt * 8 + 1e-6) / 8;
  if (q > 0) markerSweep(c, 0, S * .14, total + S * .22, S * .56, q, { seed: 29, tilt: -0.012 });

  c.restore();
}
