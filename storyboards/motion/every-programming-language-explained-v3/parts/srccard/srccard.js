// The code card (2026-11-16 rebuild: "the language is on screen"): one part for every language. A white card lying on the
// paper with a tab at its top edge holding the language's real logo and name; up to six lines of real code in large
// mono; the line that runs now has a warm band and the like's dot at its margin; values appear beside lines; a line can be
// struck in red; spans can be marked (outlined, underlined red or green, recoloured); under the code a strip for the
// compiler's or the runtime's message (red, then green); thin leaders from a word on the card to the thing it names.
// Pages are versions of the code that crossfade (page), so a corrected line is the same card.
// params: logo, lang (the tab's name), pages [[line, …], …], size (type height, 17), w (least width), notes [[page, line,
// text, tone], …] (tone: '' ink, ok, bad, signal), strikes [[page, line], …], spans [[page, line, col, len, kind], …] (kind:
// hi outline, bad / ok underline, sig orange text), msgs [[text, tone, line?, col?, len?], …] (a message, its word on the
// card underlined while it shows), leads [[page, line, col, x, y, z], …] (from that word to x, y, z from the node), from
// [dx, dz] (where it slides in from, [-700, 0]).
// channels: on 0 → 1 slides in (1 → 0 out the same way); page; type (lines typed, a fraction types the next one; 99 all);
// run (the running line, -1 none; a fraction moves the dot between lines); note (notes shown, in order); struck (strikes
// drawn, in order, a fraction drawing the next); spans (spans shown, in order); msg (the message shown, -1 none; a fraction
// crossfades); leads (leaders drawn, in order); dim 0 → 1 the card greys back (it is not the one being read).
const __scK = { CARD: '#ffffff', SIDE: '#dcd4c4', TAB: '#f4efe4', INK: '#26282c', SOFT: '#6b6f74', ORA: '#ff6a3d', RED: '#e0343f', GRN: '#2fa266', WARM: '#ffe2cc', BADBG: '#fde9e7', OKBG: '#e7f5ec', LINE: '#d8d2c6' };
const __scV = new THREE.Vector3(), __scY = new THREE.Vector3(0, 1, 0), __scS = new THREE.Vector3();
function __scC(v) { return Math.max(0, Math.min(1, v)); }
function __scE(k) { const t = __scC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function __scPx(cam, pos) { if (cam.isOrthographicCamera) return 900 * cam.zoom / (cam.top - cam.bottom); const z = -__scV.copy(pos).applyMatrix4(cam.matrixWorldInverse).z; return 900 / (2 * Math.max(1e-3, z) * Math.tan(cam.fov * Math.PI / 360)); }
const __scTone = (t) => t === 'ok' ? __scK.GRN : t === 'bad' ? __scK.RED : t === 'signal' ? __scK.ORA : __scK.INK;
function __scLayout(p) {
  const pages = (Array.isArray(p.pages) && p.pages.length ? p.pages : [Array.isArray(p.lines) ? p.lines : ['likes = likes + 1;']]).map(a => a.map(String).slice(0, 8));
  const S = Number(p.size) || 17, cw = S * .6, LP = Math.round(S * 1.78), PAD = Math.round(S * 1.1), TAB = Math.round(S * 1.9);
  const maxCh = Math.max(...pages.flat().map(l => l.length), 8), notes = Array.isArray(p.notes) ? p.notes : [];
  const noteW = notes.length ? Math.max(...notes.map(n => String(n[2]).length)) * cw + S * 1.4 : 0;
  const msgs = Array.isArray(p.msgs) ? p.msgs : [], msgW = msgs.length ? Math.max(...msgs.map(m => String(m[0]).length)) * S * .46 + PAD * 2 : 0;
  const W = Math.max(Number(p.w) || 0, PAD * 2 + maxCh * cw + noteW + S, msgW), rows = Math.max(...pages.map(a => a.length));
  const codeH = rows * LP + PAD, MSG = msgs.length ? Math.round(S * 2.4) : 0, H = TAB + codeH + MSG + PAD * .6;
  return { pages, S, cw, LP, PAD, TAB, W: Math.ceil(W), H: Math.ceil(H), MSG, notes, msgs, rowY: (i) => TAB + PAD * .55 + i * LP + LP / 2 };
}
function __scDraw(L, p) {
  return (c, W, H, s) => {
    s = s || {}; const { S, cw, LP, PAD, TAB, MSG } = L;
    // the tab: logo and name on the card's top band
    c.fillStyle = __scK.TAB; c.fillRect(0, 0, W, TAB); c.fillStyle = __scK.LINE; c.fillRect(0, TAB - 1, W, 1.2);
    let tx = PAD * .8; if (p.logo) { logo(c, String(p.logo), tx, TAB * .18, TAB * .64, TAB * .64); tx += TAB * .64 + S * .45; }
    if (p.lang) txt(c, String(p.lang).toUpperCase(), tx, TAB / 2 + 1, S * .78, { font: 'cond', weight: 800, col: __scK.INK, base: 'middle', track: .12 });
    const pg = s.page || 0, k = Math.floor(pg), f = pg - k;
    const drawPage = (pi, a) => {
      const lines = L.pages[pi]; if (!lines || a <= .01) return;
      c.save(); c.globalAlpha = a;
      // the running line's warm band
      if (s.run >= 0 && s.runA > .01) { const ri = Math.round(s.run); if (ri < lines.length) { c.save(); c.globalAlpha = a * s.runA; c.fillStyle = (s.pause || 0) > .5 ? '#e4e1da' : __scK.WARM; c.fillRect(PAD * .45, L.rowY(ri) - LP * .46, W - PAD * .9, LP * .92);
        // (2026-11-16) paused: two bars at the line's right end, the band gone grey
        if ((s.pause || 0) > .01) { c.globalAlpha = a * s.pause; c.fillStyle = __scK.INK; const bx = W - PAD - S * .9, by = L.rowY(ri); c.fillRect(bx, by - S * .42, S * .22, S * .84); c.fillRect(bx + S * .4, by - S * .42, S * .22, S * .84); }
        c.restore(); } }
      const typed = s.type ?? 99;
      lines.forEach((ln, i) => {
        const n = Math.max(0, Math.min(ln.length, Math.round(__scC(typed - i) * ln.length))); if (n <= 0) return;
        const y = L.rowY(i) + 1, shown = ln.slice(0, n);
        txt(c, shown, PAD, y, S, { font: 'mono', weight: 500, col: __scK.INK, base: 'middle' });
        if (typed - i > 0 && typed - i < 1) { c.fillStyle = __scK.INK; c.fillRect(PAD + n * cw + 1, y - S * .55, 1.6, S * 1.1); }
      });
      // spans: outlined, underlined or recoloured words
      (p.spans || []).forEach((sp, j) => { const [sp_pg, li, col, len, kind] = sp; if (sp_pg !== pi || j >= (s.spans || 0)) return; const x = PAD + col * cw, y = L.rowY(li), w = len * cw;
        c.save(); if (kind === 'hi') { c.strokeStyle = __scK.INK; c.lineWidth = 1.4; c.beginPath(); c.roundRect(x - 3, y - S * .72, w + 6, S * 1.44, 4); c.stroke(); }
        else if (kind === 'sig') { c.fillStyle = __scK.CARD; c.fillRect(x - .5, y - S * .6, w + 1, S * 1.2); txt(c, (lines[li] || '').slice(col, col + len), x, y + 1, S, { font: 'mono', weight: 700, col: __scK.ORA, base: 'middle' }); }
        else { c.fillStyle = kind === 'ok' ? __scK.GRN : __scK.RED; c.fillRect(x, y + S * .62, w, 2.4); }
        c.restore(); });
      // struck lines, drawn left to right
      (p.strikes || []).forEach((st, j) => { const [st_pg, li] = st; if (st_pg !== pi) return; const q = __scC((s.struck || 0) - j); if (q <= .01) return; const ln = lines[li] || '', lead = ln.length - ln.trimStart().length, x0 = PAD + lead * cw - 4, w = (ln.length - lead) * cw + 8;
        c.save(); c.strokeStyle = __scK.RED; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x0, L.rowY(li) + 1); c.lineTo(x0 + w * q, L.rowY(li) + 1); c.stroke(); c.restore(); });
      // notes beside their lines
      L.notes.forEach((nt, j) => { const [n_pg, li, text, tone] = nt; if (n_pg !== pi) return; const q = __scC((s.note || 0) - j); if (q <= .01) return;
        const ln = lines[li] || '', x = Math.max(PAD + ln.length * cw + S * 1.2, W - PAD - String(text).length * cw);
        c.save(); c.globalAlpha = a * q; txt(c, String(text), x + (1 - q) * 12, L.rowY(li) + 1, S, { font: 'mono', weight: 700, col: __scTone(tone), base: 'middle' }); c.restore(); });
      c.restore();
    };
    drawPage(k, 1 - f); if (f > 0) drawPage(k + 1, f);
    // the message strip, with its word underlined on the card while it shows
    if (MSG && s.msg >= 0) {
      const mi = Math.floor(s.msg), mf = s.msg - mi;
      const one = (j, a) => { const m = L.msgs[j]; if (!m || a <= .01) return; const [text, tone, li, col, len] = m, y0 = H - MSG - PAD * .3;
        // (tone: ok green, signal orange (a runtime's note, not an error), else red)
        const sig = tone === 'signal';
        c.save(); c.globalAlpha = a; c.fillStyle = tone === 'ok' ? __scK.OKBG : sig ? '#fff1e6' : __scK.BADBG; c.beginPath(); c.roundRect(PAD * .45, y0, W - PAD * .9, MSG - PAD * .2, 5); c.fill();
        c.fillStyle = tone === 'ok' ? __scK.GRN : sig ? __scK.ORA : __scK.RED; c.fillRect(PAD * .45, y0, 4, MSG - PAD * .2);
        txt(c, String(text), PAD, y0 + (MSG - PAD * .2) / 2 + 1, S * .74, { font: 'mono', weight: 600, col: tone === 'ok' ? '#17703f' : sig ? '#c2410c' : '#a5232c', base: 'middle' });
        if (li != null && col != null) { const x = PAD + col * cw, y = L.rowY(li); c.fillStyle = tone === 'ok' ? __scK.GRN : __scK.RED; c.fillRect(x, y + S * .62, (len || 1) * cw, 2.6);
          if (tone !== 'ok') { c.beginPath(); c.moveTo(x + (len || 1) * cw / 2, y + S * .78); c.lineTo(x + (len || 1) * cw / 2 - 5, y + S * 1.12); c.lineTo(x + (len || 1) * cw / 2 + 5, y + S * 1.12); c.fill(); } }
        c.restore(); };
      one(mi, 1 - mf); if (mf > 0) one(mi + 1, mf);
    }
    if ((s.dim || 0) > .01) { c.save(); c.globalAlpha = s.dim * .62; c.fillStyle = '#f2efe8'; c.fillRect(0, 0, W, H); c.restore(); }
  };
}
function __scRod(col) { const m = new THREE.Mesh(__shared('scRod', () => new THREE.CylinderGeometry(.5, .5, 1, 8).translate(0, .5, 0)), new THREE.MeshBasicMaterial({ color: col, depthTest: false, depthWrite: false, transparent: true })); m.renderOrder = 42; m.visible = false; return m; }
function build(p) {
  const g = new THREE.Group(), L = __scLayout(p), U = { L };
  const body = new THREE.Group(); g.add(body); U.body = body;
  const cd = card(L.W, L.H, __scDraw(L, p), { t: 1.4, col: __scK.CARD, side: __scK.SIDE, r: 3, ppu: 8, state: {} }); body.add(cd); U.print = cd.userData.print;
  // the like's dot at the running line's margin
  U.dot = likeDot(Math.max(2.4, L.S * .18)); U.dot.visible = false; body.add(U.dot);
  // leaders from a word to the thing it names
  U.leads = (Array.isArray(p.leads) ? p.leads : []).map(ld => { const m = __scRod('#34363a'), ring = new THREE.Mesh(__shared('scRing', () => new THREE.RingGeometry(.6, 1, 24)), new THREE.MeshBasicMaterial({ color: '#34363a', depthTest: false, depthWrite: false, transparent: true })); ring.renderOrder = 43; ring.visible = false; g.add(m, ring);
    // (from the end of the line's text, so a leader never crosses the code)
    const ln = (L.pages[ld[0]] || [])[ld[1]] || '';
    return { m, ring, page: ld[0], a: new THREE.Vector3(-L.W / 2 + L.PAD + ln.length * L.cw + 6, 2, -L.H / 2 + L.rowY(ld[1])), b: new THREE.Vector3(Number(ld[3]), Number(ld[4]), Number(ld[5])), k: 0 }; });
  const sync = (cam) => { const pu = __scPx(cam, g.getWorldPosition(__scV)) * (g.getWorldScale(__scS).x || 1);
    U.leads.forEach(l => { const a = l.a.clone().add(U.body.position), L2 = a.distanceTo(l.b) * Math.max(l.k, 1e-4); l.m.position.copy(a); l.m.scale.set(1.3 / pu, Math.max(1e-4, L2), 1.3 / pu); if (L2 > 1e-6) l.m.quaternion.setFromUnitVectors(__scY, __scS.copy(l.b).sub(a).normalize()); l.m.updateMatrixWorld();
      l.ring.position.copy(l.b); l.ring.quaternion.copy(cam.quaternion); l.ring.scale.setScalar(4.4 / pu); l.ring.updateMatrixWorld(); }); };
  cd.traverse(m => { if (m.isMesh) { m.onBeforeRender = (r, sc, cam) => sync(cam); m.castShadow = true; m.receiveShadow = true; } });
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, L = U.L, from = (Array.isArray(p.from) ? p.from : [-700, 0]).map(Number);
  const on = __scE(ch.on ?? 1); g.visible = on > .002; U.body.position.set(from[0] * (1 - on), 0, from[1] * (1 - on));
  const run = ch.run ?? -1, runA = run >= 0 ? 1 : 0, q = (v, n) => Math.round(v * n) / n;
  // the dot: at the running line's margin, gliding between lines when run is between two
  U.dot.visible = run >= -.001 && on > .99; if (U.dot.visible) { const r0 = Math.max(0, run), y0 = L.rowY(Math.floor(r0)), y1 = L.rowY(Math.ceil(r0)), f = __scE(r0 - Math.floor(r0)); U.dot.position.set(-L.W / 2 + L.PAD * .5, 1.5, -L.H / 2 + y0 + (y1 - y0) * f); }
  const leadsN = Math.max(0, ch.leads ?? 0), page = Math.round(Math.max(0, ch.page ?? 0));
  U.leads.forEach((l, j) => { l.k = __scE(__scC(leadsN - j)); const show = on > .99 && l.k > .002 && l.page === page; l.m.visible = show; l.ring.visible = show && l.k > .97; });
  reink(U.print, { page: q(Math.max(0, ch.page ?? 0), 24), type: q(ch.type ?? 99, 60), run: Math.round(run), runA, note: q(Math.max(0, ch.note ?? 0), 20), struck: q(Math.max(0, ch.struck ?? 0), 30), spans: Math.floor(Math.max(0, ch.spans ?? 0) + 1e-6), msg: (ch.msg ?? -1) < 0 ? -1 : q(ch.msg, 20), dim: q(__scC(ch.dim ?? 0), 20), pause: q(__scC(ch.pause ?? 0), 20) });
}
