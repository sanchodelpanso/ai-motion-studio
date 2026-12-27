// The quote card (sorting video, scene 1): a cream card always facing the viewer, a quoted record rather than a caption:
// a question typing out in the mono face under a spaced caption (who asked, where, when), a pencilled rule, then a
// quoted answer pencilling in with its own caption; one phrase of the answer can take the hero wash; one pulse (the
// hero loop drawn round the card and gone).
//   params: q (the question), qby (its caption), a (the answer), aby (its caption), hero (a phrase of the answer)
//   in 0…1 the card shows   type 0…1 the question types out   ans 0…1 the answer pencils in
//   wash 0…1 the hero wash behind the phrase   pulse 0…1 the loop draws round (0 → 0.6) and fades (0.6 → 1)
const __qc = (v) => Math.max(0, Math.min(1, v));
const QC = { w: 1400, pad: 90, qs: 50, as: 44, cap: 20 };
function quoteWrap(text, size, face, max) {
  const out = []; let line = '';
  for (const w of String(text).split(' ')) { const t = line ? line + ' ' + w : w; if (line && DS.textEmWidth(t, size, { face }) > max) { out.push(line); line = w; } else line = t; }
  if (line) out.push(line); return out;
}
function quoteLayout(p) {
  const max = QC.w - QC.pad * 2, AS = p.as || QC.as, ql = p.q ? quoteWrap(p.q, QC.qs, 'code', max) : [], al = quoteWrap(`"${p.a || 'Answer.'}"`, AS, 'code', max);
  const qTop = QC.pad + 40, qlh = QC.qs * 1.45, rule = ql.length ? qTop + ql.length * qlh + 22 : -1, aTop = ql.length ? rule + 62 : QC.pad + 20, alh = AS * 1.45, by = aTop + al.length * alh + 14;
  return { ql, al, qTop, qlh, rule, aTop, alh, by, AS, h: by + 40 + QC.pad * 0.7 };
}
function build(p, x) {
  const g = new THREE.Group(), L = quoteLayout(p);
  const total = L.ql.reduce((s, l) => s + l.length, 0);
  const card = DS.printFront(QC.w, L.h, (c, w, h, st) => {
    if (!st) return;
    // a hatched graphite shadow down-right, the cream card, a firm outline
    c.save(); c.translate(w / 2 + 12, h / 2 + 14); c.fillStyle = KIT2D.tx('hatch', { col: DS.color('line'), gap: 5, lw: 2, angle: -0.5 }); c.globalAlpha *= 0.45; KIT2D.wobRR(c, w - 34, h - 34, 22, 72, 1.2); c.fill(); c.restore();
    c.save(); c.translate(w / 2 - 6, h / 2 - 6); c.fillStyle = DS.color('cream'); KIT2D.wobRR(c, w - 30, h - 30, 22, 71, 1.2); c.fill(); c.strokeStyle = DS.color('line'); c.lineWidth = 4.2; c.stroke(); c.restore();
    if (L.ql.length) DS.captionDraw(c, String(p.qby || ''), QC.pad, QC.pad - 6, { size: QC.cap, spacing: 5, align: 'left' });
    // the question, typed to st.n characters, a caret after it while typing
    let left = st.n, cx = QC.pad, cy = L.qTop;
    L.ql.forEach((ln, i) => {
      const y = L.qTop + i * L.qlh, part = ln.slice(0, Math.max(0, left)); left -= ln.length;
      if (part) DS.textEm(c, part, QC.pad, y, QC.qs, { face: 'code', align: 'left', base: 'middle', col: 'ink' });
      if (part.length && part.length <= ln.length) { cx = QC.pad + DS.textEmWidth(part, QC.qs, { face: 'code' }); cy = y; }
    });
    if (st.n > 0 && st.n < total && st.caret) { c.fillStyle = DS.color('ink'); c.fillRect(cx + 4, cy - QC.qs * 0.42, QC.qs * 0.5, QC.qs * 0.84); }
    if (st.ans > 0) {
      c.save(); c.globalAlpha *= Math.min(1, st.ans * 4);
      if (L.rule > 0) KIT2D.pline(c, QC.pad, L.rule, QC.pad + (w - QC.pad * 2) * Math.min(1, st.ans * 1.4), L.rule, 1, { lw: 2.4, seed: 73 });
      // the hero wash behind the phrase, under the answer's type
      if (p.hero && st.wash > 0) L.al.forEach((ln, i) => {
        const k = ln.indexOf(p.hero); if (k < 0) return;
        const x0 = QC.pad + DS.textEmWidth(ln.slice(0, k), L.AS, { face: 'code' }), ww = DS.textEmWidth(p.hero, L.AS, { face: 'code' }) * st.wash + 16, hh = L.AS * 1.25, hero = DS.color('hero');
        c.save(); c.translate(x0 - 8 + ww / 2, L.aTop + i * L.alh); KIT2D.wobRR(c, ww, hh, 8, 19, 0.8); c.globalAlpha *= 0.85 * (0.75 + 0.25 * (st.glow || 0)); c.fillStyle = hero; c.fill(); c.restore();
      });
      L.al.forEach((ln, i) => { const f = Math.max(0, Math.min(1, st.ans * L.al.length - i)); if (f <= 0) return; c.save(); c.beginPath(); c.rect(0, L.aTop + (i - 0.8) * L.alh, QC.pad + (w - QC.pad) * f, L.alh * 1.6); c.clip(); DS.textEm(c, ln, QC.pad, L.aTop + i * L.alh, L.AS, { face: 'code', align: 'left', base: 'middle', col: 'ink' }); c.restore(); });
      DS.captionDraw(c, String(p.aby || ''), QC.pad, L.by + 20, { size: QC.cap, spacing: 5, align: 'left' });
      c.restore();
    }
  }, { ppu: 1.6, state: null, solid: p.solid !== 0 });
  card.userData.face = 'camera'; card.position.y = 0;
  // the pulse: the hero loop round the card as it stands on screen (its own corners: a box round a turned card is
  // far bigger than the card)
  const loop = DS.mark('over', (c, m) => {
    const st = m.state; if (!(st.p > 0.01)) return;
    const P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => m.at([sx * QC.w / 2, sy * L.h / 2, 0])), xs = P.map(q => q[0]), ys = P.map(q => q[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    c.save(); c.globalAlpha *= st.a;
    KIT2D.focus(c, (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0, st.p, { pad: 14, col: DS.color('hero'), seed: 5 });
    c.restore();
  }, { p: 0, a: 1 });
  card.add(loop); g.add(card);
  g.userData.q = { card, loop, total };
  return g;
}
function update(o, p, ch, x) {
  const Q = o.userData.q, a = __qc(ch.in ?? 1), ty = __qc(ch.type ?? 1), n = Math.round(ty * Q.total);
  Q.card.visible = a > 0.01; Q.card.material.opacity = a;
  const pu = __qc(ch.pulse ?? 0);
  DS.reprint(Q.card, { n, caret: ty < 1 && ty > 0, ans: +__qc(ch.ans ?? 1).toFixed(2), wash: +__qc(ch.wash ?? 0).toFixed(2), glow: +(pu > 0 && pu < 1 ? Math.sin(Math.PI * pu) : 0).toFixed(2) });
  DS.set(Q.loop, { p: +(pu <= 0 || pu >= 1 ? 0 : pu < 0.6 ? pu / 0.6 : 1).toFixed(3), a: +(pu < 0.6 ? 1 : 1 - (pu - 0.6) / 0.4).toFixed(3) });
}
