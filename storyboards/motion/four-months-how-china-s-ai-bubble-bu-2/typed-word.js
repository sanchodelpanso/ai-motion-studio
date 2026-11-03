// typed-word: heavy condensed newsprint caps cut from white paper, typed one letter per step,
// each slamming on with a one-frame overshoot; repeat stamps larger tilted copies outward.

function twLayout(c, str, fs) {
  c.font = FD(fs, 900);
  const total = c.measureText(str).width;
  const out = [];
  let acc = 0;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i], w = c.measureText(ch).width;
    out.push({ ch, cx: -total / 2 + acc + w / 2, w });
    acc += w;
  }
  return { letters: out, total };
}

// one cut-paper letter: hard shadow, lighter cut edge, white face with faint fibre
function twLetter(c, L, fs, cap, o) {
  if (L.ch === ' ') return;
  const sc = o.sc ?? 1, lift = o.lift ?? 0, rot = o.rot ?? 0, sh = (o.sh ?? SH), ws = o.ws ?? 1;
  c.save();
  c.translate(L.cx, -lift);
  c.rotate(rot);
  c.scale(sc, sc);
  c.font = FD(fs, 900);
  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  c.lineJoin = 'round';
  const by = cap / 2, so = sh / sc;
  // hard charcoal shadow, no blur
  c.fillStyle = P.shadow; c.strokeStyle = P.shadow; c.lineWidth = (3 / sc + 2) * ws;
  c.strokeText(L.ch, so, by + so);
  c.fillText(L.ch, so, by + so);
  // thin lighter cut edge
  c.strokeStyle = P.card; c.lineWidth = (3 / sc + 2) * ws;
  c.strokeText(L.ch, 0, by);
  // the white paper face
  c.fillStyle = P.bg;
  c.fillText(L.ch, 0, by);
  // faint fibre in the paper (only on the unscaled word, so grain never blows up into blotches)
  if (o.grain !== false && typeof texture === 'function') {
    c.save();
    c.globalAlpha *= .35;
    c.fillStyle = texture('grain', { col: P.dim, size: 3, density: .14 });
    c.fillText(L.ch, 0, by);
    c.restore();
  }
  c.restore();
}

// a whole word; per-letter state from fn(i) -> null (not yet typed) or {sc, lift}
function twWord(c, lay, fs, cap, seed, state, shScale, grain) {
  const k = shScale ?? 1;
  lay.letters.forEach((L, i) => {
    const st = state(i);
    if (!st) return;
    const rot = (hash(seed + i * 3, 7) - .5) * 2.6 * Math.PI / 180;
    twLetter(c, L, fs, cap, { sc: st.sc, lift: st.lift, rot, sh: SH * k + (st.lift || 0) * .6, ws: k, grain });
  });
}

function draw(c, p, ch, x) {
  const inP = clamp(ch.in ?? 1), rep = clamp(ch.repeat ?? 0);
  if (inP <= 0) return;
  const str = String(p.text ?? 'AI');
  if (!str.length) return;
  const cap = p.size ?? 150;
  const fs = cap / 0.711; // Roboto Condensed cap height ≈ 0.711 em

  c.save();
  const lay = twLayout(c, str, fs);
  const n = str.length;

  // typing: letters so far, the current one slamming on (stepped, one-frame overshoot)
  const k = inP * n + 1e-6, done = Math.floor(k), frac = k - done;
  const typeState = i => {
    if (i < done) return { sc: 1, lift: 0 };
    if (i === done && frac > .02 && i < n) {
      if (frac < .34) return { sc: 1.18, lift: 14 };  // dropping in from above
      if (frac < .67) return { sc: .95, lift: -2 };   // one-frame overshoot squash
      return { sc: 1, lift: 0 };
    }
    return null;
  };

  // repeat: copies stamped outward, larger and tilted each time, layered under the original
  if (rep > 0) {
    const N = 9, kr = rep * N + 1e-6, cnt = Math.floor(kr), fr = kr - cnt;
    const copies = [];
    for (let i = 1; i <= N; i++) {
      let extra = 1;
      if (i > cnt) {
        if (i === cnt + 1 && fr > .02) extra = fr < .34 ? 1.12 : fr < .67 ? .97 : 1;
        else continue;
      }
      copies.push({ i, extra });
    }
    // largest first so smaller copies lie over them, paper over paper
    copies.sort((a, b) => b.i - a.i);
    copies.forEach(({ i, extra }) => {
      const s = Math.pow(1.32, i) * extra;
      const dir = i % 2 ? 1 : -1;
      const tilt = dir * (1 + hash(i, 11) * 5) * Math.PI / 180;
      const dx = (hash(i, 1) - .3) * 70 * i, dy = (hash(i, 2) - .5) * 55 * i;
      c.save();
      c.translate(dx, dy);
      c.rotate(tilt);
      c.scale(s, s);
      twWord(c, lay, fs, cap, 40 + i * 17, () => ({ sc: 1, lift: 0 }), 1 / s, false);
      c.restore();
    });
  }

  // the typed word itself, on top
  twWord(c, lay, fs, cap, 5, typeState, 1, true);

  c.restore();
}
