// A clipping lying on the desk (the style frames' "memory made, by year"): off-white printed paper, a little grain, a
// title in small print, and either a chart line inked on (kind 'line') or one bar inked in parts (kind 'bar').
// kind 'line': params.points [[x, y]] 0 → 1 (y up), params.years [[x, label]], params.guess (a falling pencil line from
// the point params.from), params.mark (the last point's label). Channels: line (how much of the inked line is drawn,
// 0 → 1), guess (the pencil line drawn, 0 → 1), rub (the pencil rubbed out, 0 → 1), dot (the last point's dot and
// label, 0 → 1). kind 'bar': params.bars [[share 0 → 1, label]], the rest left empty; channel line draws the parts in
// turn. params.w, params.d (mm), params.title, params.source.
function build(p) {
  const W = Number(p.w) || 420, D = Number(p.d) || 300, kind = p.kind || 'line';
  const pts = (Array.isArray(p.points) ? p.points : [[0, .2], [1, .8]]).map(([x, y]) => [Number(x), Number(y)]);
  const L = W * .1, R = W * .06, T = D * .24, B = D * (.16 + (Number(p.foot) || 0)), // (review) params.foot: more room under the axis, the source on a line of its own below the years
    pw = W - L - R, ph = D - T - B;
  const at = ([x, y]) => [L + x * pw, T + (1 - y) * ph];
  const line = pts.map(at), from = Math.max(0, Math.min(pts.length - 1, Number(p.from ?? pts.length - 2)));
  const guess = Array.isArray(p.guess) ? [line[from], ...p.guess.map(q => at([Number(q[0]), Number(q[1])]))] : null;
  const total = COL.len(line), upto = COL.len(line.slice(0, from + 1)) / Math.max(1, total);
  const draw = (c, w, h, s) => {
    c.fillStyle = COL.clip; c.fillRect(0, 0, w, h); VOX.grain(c, w, h, 31, .05);
    const vg = c.createRadialGradient(w * .3, h * .3, 0, w * .5, h * .5, w * .75); vg.addColorStop(0, 'rgba(255,255,255,0)'); vg.addColorStop(1, 'rgba(120,100,70,.10)'); c.fillStyle = vg; c.fillRect(0, 0, w, h);
    // a logo at the head of a line chart (params.logo), the title after it
    let tx = L; if (p.logo && kind === 'line') { if (p.fig) DS.logo(c, String(p.logo), L * .6, T * .1, W * .4, T * .8, { align: 'left' }); else DS.logo(c, String(p.logo), L, T * .2, W * .24, T * .5, { align: 'left' }); tx = L + W * .27; }
    // (review 1) params.fig: a figure set large in red at the head (a fall a muted viewer can read)
    if (p.fig) DS.text(c, String(p.fig), W - R, T * .78, Math.min(T * .78, W * .16), { face: "numeral", col: COL.red, align: "right" });
    // (review 2) params.titlePx: a title set larger than the default (a small card that must still read on a phone)
    if (p.title) DS.text(c, String(p.title), tx, (Number(p.titleDy) || 0) + (Number(p.titlePx) ? Math.max(T * .55, Number(p.titlePx) * 1.05) : T * .55), Number(p.titlePx) || Math.min(D * .065, 20), { face: kind === 'line' && p.logo ? 'numeral' : 'label', col: '#2a2622' });
    if (kind === 'doc') {
      // a printed page: params.lines (its text, small print), params.mark the line the highlighter runs over (channel
      // line), params.logo a logo at its head, params.big a line set large (a quote)
      const lines = (Array.isArray(p.lines) ? p.lines : []).map(String), px = Number(p.px) || Math.min(D * .05, 13), lead = px * 1.65, big = Number(p.big ?? 0);
      // (review 2) params.mark: one line, or a list of lines the highlighter runs over in turn (channel line 0 → 1 across them)
      const marks = Array.isArray(p.mark) ? p.mark.map(Number) : null, hi = marks ? -1 : Number(p.mark ?? -1);
      if (p.logo) DS.logo(c, String(p.logo), L, T * .25, W * .3, T * .4, { align: 'left' });
      let y = T + px;
      lines.forEach((ln, i) => {
        const sz = big ? px * 1.35 : px, face = big ? 'strong' : 'label', tw = DS.textWidth(ln, sz, { face });
        const mi = marks ? marks.indexOf(i) : -1;
        if (i === hi || mi >= 0 || (big && hi === -2)) { const k = s?.k ?? 0, part = mi >= 0 ? Math.max(0, Math.min(1, k * marks.length - mi)) : big ? Math.max(0, Math.min(1, k * lines.length - i)) : k; if (part > 0) { c.fillStyle = COL.hi; c.fillRect(L - 3, y - sz * 1.1, (Math.min(tw, W - L - R) + 6) * part, sz * 1.45); } }
        // a line of '~' is greyed placeholder text (a document shown for its one real line)
        if (/^~+$/.test(ln)) { c.fillStyle = 'rgba(70,64,58,.28)'; c.fillRect(L, y - sz * .72, (W - L - R) * (.55 + ((i * 41) % 40) / 100), sz * .5); }
        else DS.text(c, ln, L, y, sz, { face, col: i === hi || mi >= 0 || big ? '#1c1815' : '#4a443d' });
        y += big ? sz * 1.7 : lead;
      });
    } else if (kind === 'map') {
      // a rough map of Europe in ink, one dot (params.dot [x, y] shares) drawn by channel dot
      const E = [[.08,.78],[.04,.66],[.1,.6],[.2,.58],[.25,.62],[.23,.5],[.27,.45],[.24,.4],[.3,.37],[.34,.33],[.38,.31],[.42,.3],[.43,.24],[.47,.22],[.48,.28],[.55,.29],[.6,.26],[.66,.25],[.7,.2],[.71,.12],[.76,.06],[.84,.08],[.86,.2],[.9,.3],[.94,.42],[.9,.52],[.84,.56],[.8,.64],[.72,.64],[.68,.72],[.64,.66],[.58,.7],[.56,.8],[.52,.78],[.5,.68],[.46,.64],[.42,.7],[.44,.82],[.4,.86],[.36,.74],[.34,.64],[.3,.66],[.26,.7],[.22,.74],[.18,.84],[.08,.78]];
      const UK = [[.27,.18],[.31,.14],[.33,.22],[.34,.3],[.29,.32],[.26,.27],[.27,.18]], SC = [[.5,.2],[.53,.08],[.6,.02],[.66,.04],[.62,.12],[.58,.2],[.54,.26],[.5,.2]];
      const pts = (q) => q.map(([x, y]) => [L + x * pw, T + y * ph]);
      for (const q of [E, UK, SC]) COL.inkStroke(c, pts(q), { w: 1.6, col: '#2a2420' });
      const dk = s?.d ?? 0, dot = (Array.isArray(p.dot) ? p.dot : [.39, .3]).map(Number);
      if (dk > 0) { c.fillStyle = COL.red; c.beginPath(); c.arc(L + dot[0] * pw, T + dot[1] * ph, 6 * Math.min(1, dk * 1.5), 0, 6.283); c.fill(); }
      // (review 1) params.pin: the name set beside the dot (one pin, one maker); params.foot: a line along the foot
      // with an empty dashed box after it (no other supplier), both coming with the dot
      if (p.pin && dk > .3) { const px = L + dot[0] * pw, py = T + dot[1] * ph; c.globalAlpha = Math.min(1, (dk - .3) / .4); c.strokeStyle = COL.red; c.lineWidth = 1.4; c.beginPath(); c.moveTo(px + 6, py - 4); c.lineTo(px + 22, py - 16); c.stroke(); DS.text(c, String(p.pin), px + 25, py - 13, Math.min(D * .07, 22), { face: 'strong', col: '#1c1815' }); c.globalAlpha = 1; }
      if (p.foot && dk > .55) { const fy = D - B * .42, sz = Math.min(D * .05, 15); c.globalAlpha = Math.min(1, (dk - .55) / .45); DS.text(c, String(p.foot), L, fy, sz, { face: 'label', col: '#4a443d' }); const fx = L + DS.textWidth(String(p.foot), sz, { face: 'label' }) + 10; c.strokeStyle = 'rgba(60,54,48,.6)'; c.lineWidth = 1.2; c.setLineDash([4, 3]); c.strokeRect(fx, fy - sz * 1.05, Math.min(W - R - fx, W * .26), sz * 1.4); c.setLineDash([]); c.globalAlpha = 1; }
    } else if (kind === 'cabinet') {
      // a 1970 computer: a tall cabinet with two tape reels and a panel of lamps, and a slot where the memory sits
      const x0 = W * .3, cw = W * .4, y0 = T * .9, ch = D - y0 - B * .6;
      c.strokeStyle = '#2a2420'; c.lineWidth = 1.6; c.strokeRect(x0, y0, cw, ch);
      for (const cx of [x0 + cw * .3, x0 + cw * .7]) { c.beginPath(); c.arc(cx, y0 + ch * .2, cw * .14, 0, 6.283); c.stroke(); c.beginPath(); c.arc(cx, y0 + ch * .2, cw * .04, 0, 6.283); c.stroke(); }
      for (let i = 0; i < 12; i++) { c.beginPath(); c.arc(x0 + cw * (.15 + (i % 6) * .14), y0 + ch * (.45 + Math.floor(i / 6) * .06), 1.6, 0, 6.283); c.stroke(); }
      c.setLineDash([4, 3]); c.strokeRect(x0 + cw * .12, y0 + ch * .62, cw * .76, ch * .3); c.setLineDash([]);
    } else if (kind === 'bar') {
      const bars = (Array.isArray(p.bars) ? p.bars : []).map(([v, lab]) => [Number(v), String(lab ?? '')]), y0 = T + ph * .35, bh = ph * .3;
      c.strokeStyle = 'rgba(40,34,28,.55)'; c.lineWidth = 1; c.strokeRect(L, y0, pw, bh);
      let x = L; const k = s?.k ?? 0, n = bars.length;
      bars.forEach(([v, lab], i) => {
        const f = DS.clamp01(k * n - i), bw = pw * v;
        if (f > 0) { c.fillStyle = ['#2c2a27', '#4d4944', '#77716a'][i % 3]; c.fillRect(x + 1, y0 + 1, bw * f - 2, bh - 2); }
        if (f > .6) DS.text(c, lab, x + bw / 2, y0 + bh + Math.min(D * .09, 26), Math.min(D * .07, 20), { face: 'numeral', col: '#1f1c19', align: 'center' });
        x += bw;
      });
    } else {
      // axes and years
      c.strokeStyle = 'rgba(40,34,28,.7)'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(L, T - 6); c.lineTo(L, T + ph); c.lineTo(L + pw + 6, T + ph); c.stroke();
      // (review 3: "could we make it more informative chart") params.yticks [[height 0 → 1, label]]: a value at the axis and
      // a rule across at each; params.unit: what the values are, small over the axis; params.xticks 1: a tick at each year
      const yt = Array.isArray(p.yticks) && p.yticks.length ? p.yticks : null, tpx = Number(p.labelPx) || Math.min(D * .05, 14);
      c.strokeStyle = 'rgba(40,34,28,.14)'; c.lineWidth = .7;
      if (yt) for (const [v, lab] of yt) { const y = T + (1 - Number(v)) * ph; c.beginPath(); c.moveTo(L, y); c.lineTo(L + pw, y); c.stroke(); DS.text(c, String(lab), L - 7, y + tpx * .36, tpx, { face: 'numeral', col: '#3a342e', align: 'right' }); }
      else for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(L, T + ph * i / 4); c.lineTo(L + pw, T + ph * i / 4); c.stroke(); }
      if (p.unit) DS.text(c, String(p.unit), L - 2, T - 12, tpx * .92, { face: 'label', col: '#3a342e' });
      if (Number(p.xticks)) { c.strokeStyle = 'rgba(40,34,28,.7)'; c.lineWidth = 1; for (const [x] of (Array.isArray(p.years) ? p.years : [])) { c.beginPath(); c.moveTo(L + Number(x) * pw, T + ph); c.lineTo(L + Number(x) * pw, T + ph + 5); c.stroke(); } }
      for (const [x, lab] of (Array.isArray(p.years) ? p.years : [])) DS.text(c, String(lab), L + Number(x) * pw, T + ph + Math.min(D * .075, 20) + Math.max(0, (Number(p.labelPx) || 0) - 14) * .8, Number(p.labelPx) || Math.min(D * .05, 14), { face: 'label', col: '#3a342e', align: 'center' });
      // the pencil guess, dashed graphite, then rubbed out to a smudge
      const gk = s?.g ?? 0, rub = s?.r ?? 0;
      if (guess && gk > 0 && rub < 1) COL.reveal(c, [guess], gk, (cc, q) => COL.inkStroke(cc, q, { col: 'rgba(58,54,50,.92)', w: 2, dash: [6, 4.5], alpha: 1 - rub * .93 }));
      if (guess && rub > 0) { const xs = guess.map(q => q[0]), ys = guess.map(q => q[1]); COL.smudge(c, [Math.min(...xs) - 8, Math.min(...ys) - 8, Math.max(...xs) - Math.min(...xs) + 16, Math.max(...ys) - Math.min(...ys) + 16], rub, 4); }
      // the ink line (after point params.redFrom it is red); a zero line when params.zero is set
      const lk = s?.k ?? 0, rf = Number(p.redFrom ?? -1);
      if (p.zero !== undefined && p.zero !== '') { const zy = T + (1 - Number(p.zero)) * ph; c.strokeStyle = 'rgba(40,34,28,.55)'; c.lineWidth = 1; c.setLineDash([5, 4]); c.beginPath(); c.moveTo(L, zy); c.lineTo(L + pw, zy); c.stroke(); c.setLineDash([]); DS.text(c, '0', L - 8, zy + 4, 12, { face: 'label', col: '#3a342e', align: 'right' }); }
      if (lk > 0) {
        const head = rf >= 0 ? line.slice(0, rf + 1) : line, tail = rf >= 0 ? line.slice(rf) : null, Lh = COL.len(head), Lt = tail ? COL.len(tail) : 0, done = lk * (Lh + Lt);
        COL.reveal(c, [head], Math.min(1, done / Math.max(1, Lh)), (cc, q) => COL.inkStroke(cc, q, { w: 2.4 }));
        if (tail && done > Lh) COL.reveal(c, [tail], (done - Lh) / Math.max(1, Lt), (cc, q) => COL.inkStroke(cc, q, { w: 3.2, col: COL.red }));
      }
      const xs2 = (Array.isArray(p.crosses) ? p.crosses : []).map(Number), nk = Math.round((s?.d2 ?? 0) * xs2.length * 4) / 4;
      xs2.forEach((ix, i) => { const f = Math.max(0, Math.min(1, nk - i)); if (f <= 0 || !line[ix]) return; const [x, y] = line[ix], r = 9; COL.reveal(c, [[[x - r, y - r], [x + r, y + r]], [[x + r, y - r], [x - r, y + r]]], f, (cc, q) => COL.inkStroke(cc, q, { w: 3, col: COL.red })); });
      // (review: "the sharpest fall ever" must read as bigger than the dips before it) params.notes [[point index, text, dx, dy]]:
      // a small ink label at a point of the line (its size, as "-6%"), shown once the line has been drawn past that point
      for (const nt of (Array.isArray(p.notes) ? p.notes : [])) { const q = line[Number(nt[0])]; if (!q || lk <= 0) continue; const hl = COL.len(line.slice(0, Number(nt[0]) + 1)), tl2 = COL.len(line); if (lk * tl2 < hl) continue; DS.text(c, String(nt[1]), q[0] + (Number(nt[2]) || 0), q[1] + (Number(nt[3]) || 22), tpx, { face: 'numeral', col: '#3a342e', align: 'center' }); }
      const dk = s?.d ?? 0, end = line[line.length - 1];
      if (dk > 0) { c.fillStyle = COL.ink; c.beginPath(); c.arc(end[0], end[1], 4.2 * Math.min(1, dk * 1.6), 0, 6.283); c.fill(); if (p.mark && dk > .4) { const mpx = Number(p.markPx) || Math.min(D * .06, 17), mcol = p.markCol === 'red' ? COL.red : COL.ink;
        // (review 4) params.markBelow: the label set under the last point, right-aligned to it, clear of the line above
        // (review 3) params.markLeft: the label left of the last point and above the line that climbs to it
        if (p.markLeft) DS.text(c, String(p.mark), end[0] - 12, end[1] - 4, mpx, { face: 'numeral', col: mcol, align: 'right' });
        else if (p.markBelow) DS.text(c, String(p.mark), end[0] - 14 - (Number(p.markDx) || 0), end[1] + mpx * 1.4 + (Number(p.markDy) || 0), mpx, { face: 'numeral', col: mcol, align: 'right' });
        else DS.text(c, String(p.mark), end[0], end[1] - 13, mpx, { face: 'numeral', col: mcol, align: 'center' }); } }
    }
    // (review 2) params.edge: a firm paper edge (a card that must stand off the cream desk)
    if (Number(p.edge)) { c.strokeStyle = 'rgba(92,74,52,.55)'; c.lineWidth = 2.4; c.strokeRect(1.2, 1.2, w - 2.4, h - 2.4); c.strokeStyle = 'rgba(92,74,52,.18)'; c.lineWidth = 6; c.strokeRect(5, 5, w - 10, h - 10); }
    // (review 3) the source note at the axis labels' ink and near their size: at 9 mm, pale, it read as noise at video size
    if (p.source) { const spx = Number(p.sourcePx) || Math.min(D * .032, 12.5); DS.text(c, String(p.source), p.sourceLeft ? L : W - R, h - B * .3 + Math.max(0, spx - 12.5) * .5, spx, { face: 'label', col: '#3a342e', align: p.sourceLeft ? 'left' : 'right' }); }
  };
  const piece = VOX.piece(W, D, draw, { color: COL.clip, ppu: 5, lift: Number(p.lift) || 1.4, state: { k: 0, r: DS.ready(String(p.logo || '')) } });
  const o = new THREE.Group(); o.add(DS.named(piece, 'clipping'));
  piece.traverse(m => { if (m.isMesh && m.name === 'paper') m.castShadow = true; });
  o.userData.k = { print: piece.userData.print, upto, end: line[line.length - 1], W, D };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, q = (v) => Math.round(DS.clamp01(v ?? 0) * 120) / 120;
  DS.reprint(k.print, { k: q(ch.line), g: q(ch.guess), r: q(ch.rub), d: q(ch.dot), d2: q(ch.cross), ok: DS.ready(String(p.logo || '')) });
}
