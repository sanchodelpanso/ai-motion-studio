// Every day of the data as one mark: in the order they came (static), then stacked by size into bins.
function _days() {
  if (typeof RET !== 'undefined') return { r: RET, mu: MU, sig: SIG };
  const r = []; for (let i = 0; i < 2528; i++) { const u = hash(31, i) + hash(37, i) + hash(41, i) + hash(43, i) - 2; r.push(u * 1.6 * (hash(47, i) > .97 ? 2.4 : 1)); }
  return { r, mu: .04, sig: .92 };
}
function draw(c, p, ch, x) {
  const a = clamp(chv(ch.in, 1)); if (a <= 0) return;
  const D = _days(), R = D.r, N = R.length, w = p.w || 1200, h = p.h || 520, span = p.span || 5.2, bin = p.bin || .25;
  const sx = w / 2 / span, base = h / 2 - 44, top = -h / 2 + 12, H0 = base - top, mid = (base + top) / 2, sy = H0 / 2 / span;
  const lift = Math.max(1, chv(ch.lift, 1)), u = H0 / (p.full || 350) * lift, bw = bin * sx, bar = bw * TUNE.bar;
  const dr = clamp(chv(ch.draw, 1)), st = clamp(chv(ch.stack, 1)), tail = chv(ch.tail, 0), ex = clamp(chv(ch.excess, 0)), bl = clamp(chv(ch.bell, 0)), col = tone(p.tone || 'slate');
  const curve = (r) => N * bin * npd((r - D.mu) / D.sig) / D.sig * u, colEx = ex > 0 ? mixc(col, P.crimson, ex) : col, lf = clamp((lift - 1) / 3), colBack = mixc(col, wash(p.tone || 'slate'), Math.max(bl > 0 && p.back !== 'no' ? bl * .45 : 0, lf * .92)), colFar = mixc(colBack, col, lf);
  c.save(); c.globalAlpha *= clamp(a * 2);
  // the static's zero line and its years
  // the calendar's labels are gone before the size axis comes in, so the two never print over each other
  const old = clamp(1 - st * 3.5), nu = clamp((st - .3) / .35);
  if (old > 0) { hrule(c, -w / 2, w / 2, mid, { col: alpha(P.ink, old), lw: 1.5, p: eout(a) }); mono(c, '0%', -w / 2 - 14, mid, { size: 22, align: 'right', a: old }); mono(c, '+' + Math.round(span - 1) + '%', -w / 2 - 14, mid - (span - 1) * sy, { size: 22, align: 'right', a: old }); mono(c, '−' + Math.round(span - 1) + '%', -w / 2 - 14, mid + (span - 1) * sy, { size: 22, align: 'right', a: old });
    if (p.from) mono(c, p.from, -w / 2, base + 28, { size: 22, a: old }); if (p.to) mono(c, p.to, w / 2, base + 28, { size: 22, align: 'right', a: old }); }
  c.save(); c.beginPath(); c.rect(-w / 2 - 4, top - 10, w + 8, H0 + 11); c.clip();
  if (bl > 0) { const pts = []; for (let i = 0; i <= 120; i++) { const r = -span + 2 * span * i / 120; pts.push([r * sx, base - curve(r)]); }
    c.save(); c.beginPath(); c.rect(-w / 2, top - 10, w * bl, H0 + 12); c.clip(); c.beginPath(); c.moveTo(pts[0][0], base); for (const q of pts) c.lineTo(q[0], q[1]); c.lineTo(pts[120][0], base); c.closePath(); c.fillStyle = alpha(P.cobalt, TUNE.fill * .5); c.fill(); c.restore(); }
  const cnt = {}, shown = Math.floor(N * dr), CL = [-w / 2 - 4, top - 10, w / 2 + 4, base + 1], B = slabs(c, 7 * st, { clip: CL });
  for (let i = 0; i < N; i++) {
    const r = R[i], b = Math.floor(r / bin), k = cnt[b] = (cnt[b] || 0) + 1; if (i >= shown) continue;
    const q = st >= 1 ? 1 : eio(clamp((st - Math.min(1, Math.abs((b + .5) * bin) / span) * .6) * 2.6)) /* short flights, centre bins first, tails last */, ys = mid - r * sy;
    const tall = lf > 0 && curve((b + .5) * bin) > H0 * .5, X0 = -w / 2 + w * i / (N - 1) - .7, Y0 = Math.min(mid, ys), H1 = u > 5 && !tall ? u - 1.5 : u + .35;
    const mk = tail > 0 && Math.abs(r - D.mu) > tail * D.sig ? P.crimson : ex > 0 && (k - .5) * u > curve((b + .5) * bin) ? colEx : tall ? colBack : lf > 0 ? colFar : colBack;
    if (q >= 1) B.rect(b * bw + (bw - bar) / 2, base - k * u, bar, H1, mk);
    else B.rect(lerp(X0, b * bw + (bw - bar) / 2, q), lerp(Y0, base - k * u, q), lerp(1.4, bar, q), lerp(Math.max(1, Math.abs(ys - mid)), H1, q), mk);
  }
  // what is drawn from here on lies over the marks
  const c0 = c; c = above(c);
  if (bl > 0) { const pts = []; for (let i = 0; i <= 120; i++) { const r = -span + 2 * span * i / 120; pts.push([r * sx, base - curve(r)]); } c.save(); c.beginPath(); c.rect(CL[0], CL[1], CL[2] - CL[0], CL[3] - CL[1]); c.clip(); strokeOn(c, pts, bl, { col: P.cobalt, lw: TUNE.curve }); c.restore(); }
  c0.restore();
  if (nu > 0) { hrule(c, -w / 2, w / 2, base, { col: alpha(P.ink, nu), lw: 2.5 }); pctTicks(c, sx, base, w, nu); }
  const dp = clamp(chv(ch.drops, 0)), ns = Math.round(p.sigmas || 3);
  if (dp > 0) for (let k = -ns; k <= ns; k++) { if (!k) continue; const q = seq(dp, Math.abs(k) - 1, ns, .6), xx = (D.mu + k * D.sig) * sx; vrule(c, xx, base, top + 26, { col: P.ink, lw: 2, dash: [9, 7], p: eout(q) }); mono(c, (k < 0 ? '−' : '+') + Math.abs(k) + 'σ', xx, top + 8, { size: 24, w: 700, align: 'center', a: q }); }
  const mn = clamp(chv(ch.mean, 0));
  if (mn > 0) { vrule(c, 0, base, top, { col: P.ink, lw: 1.5, dash: [5, 5], p: eout(mn) }); vrule(c, D.mu * sx, base, top, { col: P.cobalt, lw: 3, p: eout(mn) }); }
  c0.restore();
}

// ink: its drawing is printed on the page of Ledger's world (scripts/ledger/world3d.js)
function build(p, x) { return ldStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { ldPlay(o, p, ch, x); }
