// dimension: a pencil dimension line with a short tick at each end, faint dashed pencil
// extension lines back to what it measures, and its figure in bold condensed caps on a
// small white paper card beside it. Crimson for a loss. Ticks stamp, the line draws on
// end to end in stepped frames, then the card slams on; count ticks the number up.

function dmSeed(str) {
  let s = 17;
  for (let i = 0; i < str.length; i++) s = (s * 31 + str.charCodeAt(i)) % 9973;
  return s;
}

// a perpendicular to the line u: "neg" picks the one pointing left (or up)
function dmPerp(ux, uy, neg) {
  let nx = -uy, ny = ux;
  const isNeg = Math.abs(nx) > .3 ? nx < 0 : ny < 0;
  if (isNeg !== neg) { nx = -nx; ny = -ny; }
  return [nx, ny];
}

// split the figure: a leading number big, the rest small beneath it
function dmSplit(text) {
  const t = text.trim(), tok = t.split(/\s+/);
  if (tok.length > 1 && /^[−\-+~]?\d/.test(tok[0])) return [tok[0], tok.slice(1).join(' ')];
  return [t, ''];
}

// the number ticking up from 0 in whole stepped jumps; 1 shows the full text
function dmCount(str, cnt) {
  if (cnt >= 1) return str;
  const m = str.match(/(\d[\d,]*\.?\d*|\.\d+)/);
  if (!m) return str;
  const raw = m[1], val = parseFloat(raw.replace(/,/g, ''));
  if (!isFinite(val)) return str;
  const dec = (raw.split('.')[1] || '').length, N = 12;
  const k = Math.floor(cnt * N + 1e-6) / N;
  let shown = (val * k).toFixed(dec);
  if (raw.indexOf(',') >= 0) shown = Number(shown).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  return str.slice(0, m.index) + shown + str.slice(m.index + raw.length);
}

function draw(c, p, ch, x) {
  const inn = clamp(ch.in ?? 1);
  if (inn <= 0) return;
  const cnt = clamp(ch.count ?? 1);
  const text = String(p.text ?? '');
  const fs = Math.max(8, p.figure_size ?? 40);
  const fail = p.color === 'fail';
  const col = fail ? P.fail : P.ink;
  const horiz = p.orient === 'horizontal';
  const length = p.length ?? 300;
  const seed = dmSeed(text + '|' + length);
  const eT = Math.max(0, p.extend_top ?? 0);
  const eB = Math.max(0, p.extend_bottom ?? 0, p.reach ?? 0);
  const bracket = (p.extend_top ?? 0) > 0 || (p.extend_bottom ?? 0) > 0;

  // the node's box, when the scene hands it over
  const bRaw = p.box || (x && (x.box || (x.node && x.node.box)));
  const box = Array.isArray(bRaw) && bRaw.length === 4 ? { x: bRaw[0], y: bRaw[1], w: bRaw[2], h: bRaw[3] } : null;

  // ---- the line's two ends ----
  const fr = Array.isArray(p.from) ? p.from : [0, 0];
  const to = Array.isArray(p.to) ? p.to : [0, 100];
  const custom = !(fr[0] === 0 && fr[1] === 0 && to[0] === 0 && to[1] === 100);
  let A, B;
  if (custom) { A = [fr[0], fr[1]]; B = [to[0], to[1]]; }
  else if (!horiz) {
    if (box) { A = [0, box.y]; B = [0, box.y + box.h]; }
    else if (bracket) { A = [0, -length / 2]; B = [0, length / 2]; }
    else { A = [0, 0]; B = [0, length]; }
  } else {
    if (box) { A = [box.x, 0]; B = [box.x + box.w, 0]; }
    else if (bracket) { A = [-length / 2, 0]; B = [length / 2, 0]; }
    else { A = [0, 0]; B = [length, 0]; }
  }
  const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1;
  const ux = dx / L, uy = dy / L;

  // ---- which side the card sits, which side the extensions run ----
  let figNeg;
  if (box) {
    if (Math.abs(ux) < Math.abs(uy)) figNeg = -box.x > box.x + box.w;
    else figNeg = -box.y > box.y + box.h;
  } else figNeg = p.figure_side === 'left' || p.figure_side === 'top';
  const fig = dmPerp(ux, uy, figNeg);
  const ext = bracket ? dmPerp(ux, uy, true) : dmPerp(ux, uy, p.side !== 'right');

  const big = fs >= 80;
  const lw = big ? 7 : 3.6;
  const tk = big ? 44 : 24;

  c.save();

  // ---- extension lines: faint dashed pencil, running back to what is measured ----
  const eP = Math.floor(clamp((inn - .32) / .3) * 6 + 1e-6) / 6;
  if (eP > 0) {
    const extLine = (P0, len, sd, dash) => {
      const s0 = [P0[0] + ext[0] * 5, P0[1] + ext[1] * 5];
      const s1 = [P0[0] + ext[0] * (5 + len), P0[1] + ext[1] * (5 + len)];
      handLine(c, [s0, s1], eP, { col: P.pencil, lw: big ? 2.6 : 2, seed: sd, wob: .6, a: .75, dash: dash ? [10, 7] : null });
    };
    if (eT > 0 || eB > 0) {
      if (eT > 0) extLine(A, eT, seed + 3, true);
      if (eB > 0) extLine(B, eB, seed + 5, true);
    } else if (ext[0] * fig[0] + ext[1] * fig[1] < 0) {
      extLine(A, 26, seed + 3, false);
      extLine(B, 26, seed + 5, false);
    }
  }

  // ---- ticks, stamped one then the other ----
  const nx = -uy, ny = ux;
  const tick = (P0, stampK, sd) => {
    const s = stampK ? 1.25 : 1, h = tk / 2 * s;
    handLine(c, [[P0[0] - nx * h, P0[1] - ny * h], [P0[0] + nx * h, P0[1] + ny * h]], 1,
      { col, lw: lw * 1.15, seed: sd, wob: .5 });
  };
  tick(A, inn < .06, seed + 11);
  if (inn >= .07) tick(B, inn < .13, seed + 13);

  // ---- the line, drawn on from end to end in stepped frames ----
  const lp = Math.floor(clamp((inn - .12) / .42) * 8 + 1e-6) / 8;
  if (lp > 0) {
    handLine(c, [A, B], lp, { col, lw, seed: seed + 17, wob: big ? 1.4 : .8 });
    handLine(c, [[A[0] + 1.2, A[1] + .8], [B[0] + 1.2, B[1] + .8]], lp,
      { col, lw: lw * .45, seed: seed + 19, wob: 1.1, a: .3 });
  }

  // ---- the figure card, slamming on ----
  const k = (inn - .62) / .38;
  if (text && k >= 0) {
    let sc = 1, oy = 0, a = 1;
    if (k < 1) {
      const f = Math.min(3, Math.floor(k * 4 + 1e-6));
      sc = [1.16, 1.07, .97, 1][f]; oy = [-14, -6, 0, 0][f]; a = [.6, 1, 1, 1][f];
    }
    const [bigT, subT] = dmSplit(text);
    const subSize = Math.max(14, Math.round(fs * .42));
    c.font = FD(fs, 700);
    const bw = c.measureText(bigT).width;
    c.font = FD(subSize, 700);
    const sw = subT ? c.measureText(subT).width : 0;
    const w = Math.max(bw, sw) + fs * .55;
    const h = fs * 1.3 + (subT ? subSize * 1.3 : 0);
    const half = Math.abs(fig[0]) * w / 2 + Math.abs(fig[1]) * h / 2;
    const gap = tk / 2 + (big ? 22 : 14);
    const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2;
    const cx = mx + fig[0] * (gap + half), cy = my + fig[1] * (gap + half);
    const rotDeg = big ? 2 : (bracket ? -2 : (hash(seed, 2) > .5 ? 1 : -1) * (1 + hash(seed, 3) * 1.5));
    const rot = rotDeg * Math.PI / 180;
    const path = () => tornRectPath(c, w, h, seed, big ? 5 : 1.5, big ? 12 : 22);

    c.save();
    c.globalAlpha *= a;
    pieceShadow(c, cx, cy + oy, rot, sc, path);
    c.translate(cx, cy + oy); c.rotate(rot); c.scale(sc, sc);
    path(); c.fillStyle = P.card; c.fill();
    c.save();
    path(); c.clip();
    c.globalAlpha *= .18;
    c.fillStyle = texture('grain', { col: P.dim, size: 2, density: .1 });
    c.fillRect(-w / 2, -h / 2, w, h);
    c.restore();

    const top = -h / 2 + fs * .14;
    const by = subT ? top + fs * .56 : fs * .04;
    c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = FD(fs, 700);
    c.fillText(dmCount(bigT, cnt), 0, by);
    if (subT) {
      c.font = FD(subSize, 700);
      c.fillText(subT, 0, top + fs * 1.1 + subSize * .55);
    }
    const sweepOn = p.sweep ?? /FROM PEAK/i.test(text);
    if (sweepOn) {
      const spr = Math.floor(clamp((inn - .86) / .14) * 4 + 1e-6) / 4;
      markerSweep(c, 0, by + fs * .06, bw + fs * .3, fs * .78, inn >= 1 ? 1 : spr, { seed: seed + 7 });
    }
    c.restore();
  }

  c.restore();
}
