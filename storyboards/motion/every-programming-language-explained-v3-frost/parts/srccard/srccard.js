// The code card (2026-11-16 rebuild: "the language is on screen"): one part for every language. A white card lying on the
// paper with a tab at its top edge holding the language's real logo and name; up to six lines of real code in large
// mono; the line that runs now has a thin outline and the like's dot at its margin; values appear beside lines; a line can be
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
const __scK = { CARD: '#eceef1', SIDE: '#d3d8de', TAB: '#f5f6f8', /* (frosted, reviewers 2026-11-26: the card body read grey-lavender) whiter, as the creator's cards */ /* (frosted try) cool white */ RULE: P.batterySide, INK: P.ink, SOFT: P.inkSoft, ORA: P.signal, RED: P.wrong, GRN: P.right, WARM: '#ffe2cc', BADBG: '#fde9e7', OKBG: '#e7f5ec', LINE: '#d2d5da' };
const __scV = new THREE.Vector3(), __scY = new THREE.Vector3(0, 1, 0), __scS = new THREE.Vector3();
function __scC(v) { return Math.max(0, Math.min(1, v)); }
function __scE(k) { const t = __scC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function __scPx(cam, pos) { if (cam.isOrthographicCamera) return 900 * cam.zoom / (cam.top - cam.bottom); const z = -__scV.copy(pos).applyMatrix4(cam.matrixWorldInverse).z; return 900 / (2 * Math.max(1e-3, z) * Math.tan(cam.fov * Math.PI / 360)); }
const __scTone = (t) => t === 'ok' ? __scK.GRN : t === 'bad' ? __scK.RED : t === 'signal' ? __scK.ORA : __scK.INK;
// (comment 495) the alarm face: always the full alarm red, its slow blink a pulse between that red and a deeper one (never fading to pink)
function __scAlarm(b) { const A = [0xe0, 0x34, 0x3f], B = [0xa3, 0x1c, 0x26], k = __scC(b); return `rgb(${A.map((v, i) => Math.round(B[i] + (v - B[i]) * k)).join(',')})`; }
function __scLayout(p) {
  const pages = (Array.isArray(p.pages) && p.pages.length ? p.pages : [Array.isArray(p.lines) ? p.lines : ['likes = likes + 1;']]).map(a => a.map(String).slice(0, 8));
  // (style review 2026-11-23: code read on a phone) every card's type 1.2× what its take asks; the card grows to fit
  const S = (Number(p.size) || 17) * 1.2, cw = S * .6, LP = Math.round(S * 1.78), PAD = Math.round(S * 1.1), TAB = Math.round(S * 1.9);
  const maxCh = Math.max(...pages.flat().map(l => l.length), 8), notes = Array.isArray(p.notes) ? p.notes : [];
  const noteW = notes.length ? Math.max(...notes.map(n => String(n[2]).length)) * cw + S * 1.4 : 0;
  const msgs = Array.isArray(p.msgs) ? p.msgs : [], msgW = msgs.length ? Math.max(...msgs.flatMap(m => String(m[0]).split('\n').map(t => t.length))) * S * .46 + PAD * 2 : 0, msgN = msgs.length ? Math.max(...msgs.map(m => String(m[0]).split('\n').length)) : 0;
  // (comment 1071, the creator: "make card narrower so it does not overflow") a note needs room after its own line only, not
  // after the longest line of every page: the Rust card was 933 wide for a note beside a lone "}"
  const noteFit = notes.map(n => { const ln = ((pages[n[0]] || [])[n[1]]) || ''; return PAD + ln.length * cw + S * 1.2 + String(n[2]).length * cw + PAD; }); void noteW;
  const W = Math.max(Number(p.w) || 0, PAD * 2 + maxCh * cw + S, msgW, ...noteFit), rows = Math.max(...pages.map(a => a.length));
  const codeH = rows * LP + PAD, MSG = msgs.length ? Math.round(S * (msgN > 1 ? 1.3 + 1.05 * msgN : 2.4)) : 0, H = TAB + codeH + MSG + PAD * .6;
  return { pages, S, cw, LP, PAD, TAB, W: Math.ceil(W), H: Math.ceil(H), MSG, notes, msgs, rowY: (i) => TAB + PAD * .55 + i * LP + LP / 2 };
}
function __scDraw(L, p) {
  return (c, W, H, s) => {
    s = s || {}; const { S, cw, LP, PAD, TAB, MSG } = L;
    // the tab: logo and name on the card's top band
    c.fillStyle = __scK.TAB; c.fillRect(0, 0, W, TAB); c.fillStyle = __scK.LINE; c.fillRect(0, TAB - 1, W, 1.2);
    let tx = PAD * .8; if (p.logo) { const lw = TAB * .64 * (Number(p.lw) || 1); logo(c, String(p.logo), tx, TAB * .18, lw, TAB * .64); tx += lw + S * .45; } // lw: a wide logo's width in heights (comment 545)
    if (p.lang) txt(c, String(p.lang).toUpperCase(), tx, TAB / 2 + 1, S * 1.02, { font: 'cond', weight: 800, col: __scK.INK, base: 'middle', track: .12 });
    const pg = s.page || 0, k = Math.floor(pg), f = pg - k;
    const drawPage = (pi, a) => {
      const lines = L.pages[pi]; if (!lines || a <= .01) return;
      c.save(); c.globalAlpha = a;
      // the running line's warm band
      if (s.run >= 0 && s.runA > .01) { const r0 = Math.floor(s.run), rf = __scE(s.run - r0), ri = Math.round(s.run), ry = L.rowY(r0) + (rf > .001 ? L.LP * rf : 0); if (r0 < lines.length) { /* (comment 615) the outline slides from line to line with the dot, eased, never a jump */ c.save(); c.globalAlpha = a * s.runA; // (comment 524) the running line is the coral dot and one thin outline round the line, never a fill (one style on every card)
        // (frosted, the creator's cards picture) the running line's outline is an orange line that glows, still never a fill; paused it is grey
        if ((s.pause || 0) > .5) { c.strokeStyle = '#b4b9c0'; c.lineWidth = 1.2; c.beginPath(); c.roundRect(PAD * .78, ry - LP * .44, W - PAD * 1.26, LP * .88, 5); c.stroke(); }
        else glowBand(c, PAD * .78, ry - LP * .44, W - PAD * 1.26, LP * .88, 5, { fill: 0, line: 1.3, blur: LP * .2 });
        // (2026-11-16) paused: two bars at the line's right end, the band gone grey
        if ((s.pause || 0) > .01) { c.globalAlpha = a * s.pause; c.fillStyle = __scK.INK; const bx = W - PAD - S * .9, by = ry; c.fillRect(bx, by - S * .42, S * .22, S * .84); c.fillRect(bx + S * .4, by - S * .42, S * .22, S * .84); }
        c.restore(); } }
      // (scene 15, comment 703) blocks: groups of whole lines outlined by the same thin warm-grey rule as the running line (no band, no fill):
      // blocks [[page, first line, last line], …], shown in order by s.blocks (a fraction fades the next one in), all eased off by s.blocksa
      (p.blocks || []).forEach(([bp, l0, l1], j) => { if (bp !== pi) return; const bq = __scC((s.blocks || 0) - j) * __scC(s.blocksa ?? 1); if (bq <= .01) return;
        c.save(); c.globalAlpha = a * bq; glowBand(c, PAD * .78, L.rowY(l0) - LP * .44, W - PAD * 1.26, (l1 - l0) * LP + LP * .88, 5, { fill: 0, line: 1.4, blur: LP * .2 }); c.restore(); });
      // (comment 394) an alarm line: its own face red, blinking slowly (al: the band's strength), its text white
      const alarmed = new Set();
      if ((s.al || 0) > .01) (p.alarms || []).forEach(([a_pg, li]) => { if (a_pg !== pi) return; alarmed.add(li); c.save(); c.globalAlpha = a * s.al; c.fillStyle = __scAlarm(s.bl ?? 1); c.beginPath(); c.roundRect(PAD * .45, L.rowY(li) - LP * .46, W - PAD * .9, LP * .92, 4); c.fill(); c.restore(); });
      const typed = s.type ?? 99;
      // (review, scene 12) retype: [[page, line, col, len, oldText], …]: while edit goes 0 → 1 the new words are an edit on screen: the
      // old words are deleted from their end, the new ones typed in, a caret at the place (never a swap); a line the two pages share is drawn once, never blended
      const showLine = (pj, i) => { const ln0 = (L.pages[pj] || [])[i]; if (ln0 == null) return null; const rt = (p.retype || []).find(r => r[0] === pj && r[1] === i); const e = __scC(s.edit ?? 1);
        if (!rt || e >= 1) return { t: ln0, caret: -1 }; const [, , col, len, old] = rt, nw = ln0.slice(col, col + len), od = String(old);
        const span = e < .5 ? od.slice(0, Math.round(od.length * (1 - e * 2))) : nw.slice(0, Math.round(nw.length * (e * 2 - 1)));
        return { t: ln0.slice(0, col) + span + ln0.slice(col + len), caret: e > 0 ? col + span.length : -1 }; };
      lines.forEach((ln0, i) => {
        const sl = showLine(pi, i), ln = sl.t, other = f > 0 ? showLine(pi === k ? k + 1 : k, i) : null, same = !!other && other.t === ln && sl.caret < 0;
        if (same && pi === k + 1) return;
        const n = Math.max(0, Math.min(ln.length, Math.round(__scC(typed - i) * ln.length))); if (n <= 0) return;
        // (comment 537) a piece lifting off (its slip carries it away) is blanked on the card, so it never prints twice
        let shown = ln.slice(0, n); if ((s.lifting || 0) > 0) (p.lifts || []).forEach(([lp, li, col, len]) => { if (lp === pi && li === i) shown = shown.slice(0, col) + ' '.repeat(Math.max(0, Math.min(len, shown.length - col))) + shown.slice(col + len); });
        const y = L.rowY(i) + 1;
        // (style review 2026-11-23) while a line runs, the other lines step back: ink fades with distance from the running line, eased as the dot glides
        const rd = s.run >= 0 && (s.runA || 0) > .01 ? __scC(Math.abs(i - s.run)) : 0, fadeK = 1 - .5 * rd * (s.runA || 0) * (alarmed.has(i) ? 0 : 1);
        if (same) { c.save(); c.globalAlpha = fadeK; } else if (fadeK < .999) { c.save(); c.globalAlpha *= fadeK; }
        txt(c, shown, PAD, y, S, { font: 'mono', weight: alarmed.has(i) && s.al > .35 ? 600 : rd < .5 && (s.runA || 0) > .5 ? 600 : 500, col: alarmed.has(i) && s.al > .35 ? '#ffffff' : __scK.INK, base: 'middle' });
        if (same || fadeK < .999) c.restore();
        if (sl.caret >= 0 && sl.caret < 99) { c.fillStyle = __scK.INK; c.fillRect(PAD + sl.caret * cw + 1, y - S * .55, 1.6, S * 1.1); }
        if (typed - i > 0 && typed - i < 1) { c.fillStyle = __scK.INK; c.fillRect(PAD + n * cw + 1, y - S * .55, 1.6, S * 1.1); }
      });
      // spans: outlined, underlined or recoloured words
      (p.spans || []).forEach((sp, j) => { const [sp_pg, li, col, len, kind] = sp; if (sp_pg !== pi || j >= (s.spans || 0)) return; if ((s.lifting || 0) > 0 && (p.lifts || []).some(([lp, ll]) => lp === pi && ll === li)) return; const x = PAD + col * cw, y = L.rowY(li), w = len * cw;
        c.save(); if (kind === 'hi') { const ln = lines[li] || ''; c.font = `500 ${S}px ${TYPE.mono}`; try { c.letterSpacing = '0px'; } catch (e) { } const xm = PAD + c.measureText(ln.slice(0, col)).width, wm = c.measureText(ln.slice(col, col + len)).width; c.strokeStyle = __scK.INK; c.lineWidth = 1.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(xm + 1, y + S * .62); c.lineTo(xm + wm - 1, y + S * .62); c.stroke(); } // (comment 505) a thin ink rule under the word: a box round it in mono type always met the brackets beside it
        else if (kind === 'sig') { } // (comment 538) no coral text: the running line is marked by its dot and outline alone, its text stays ink
        else { c.fillStyle = kind === 'ok' ? __scK.GRN : __scK.RED; c.fillRect(x, y + S * .62, w, 2.4); }
        c.restore(); });
      // struck lines, drawn left to right
      (p.strikes || []).forEach((st, j) => { const [st_pg, li] = st; if (st_pg !== pi) return; const q = __scC((s.struck || 0) - j); if (q <= .01) return; const ln = lines[li] || '', lead = ln.length - ln.trimStart().length, x0 = PAD + lead * cw - 4, w = (ln.length - lead) * cw + 8;
        c.save(); c.strokeStyle = __scK.RED; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x0, L.rowY(li) + 1); c.lineTo(x0 + w * q, L.rowY(li) + 1); c.stroke(); c.restore(); });
      // notes beside their lines
      L.notes.forEach((nt, j) => { const [n_pg, li, text, tone] = nt; if (n_pg !== pi) return; const q = __scC((s.note || 0) - j); if (q <= .01) return;
        const ln = lines[li] || '', x = Math.max(PAD + ln.length * cw + S * 1.2, W - PAD - String(text).length * cw), t2 = nt[4] != null ? String(nt[4]) : null, sw = t2 != null ? __scC(s.swap || 0) : 0;
        const ncol = alarmed.has(li) && s.al > .35 ? '#ffffff' : __scTone(tone);
        // (review, scene 11) swap 0 → 1: the value is read again and the note is rewritten as a tape: the old value slides out below, the new one in from above, inside its own row
        if (sw > .001) { const sd = __scE(sw), ry = L.rowY(li) + 1, hh = L.LP * .95; c.save(); c.globalAlpha = a * q; c.beginPath(); c.rect(x - 3, L.rowY(li) - L.LP * .46, W - x - PAD * .4, L.LP * .92); c.clip();
          txt(c, String(text), x, ry + sd * hh, S, { font: 'mono', weight: 700, col: ncol, base: 'middle' }); txt(c, t2, x, ry - (1 - sd) * hh, S, { font: 'mono', weight: 700, col: ncol, base: 'middle' }); c.restore(); return; }
        c.save(); c.globalAlpha = a * q; txt(c, String(text), x + (1 - q) * 12, L.rowY(li) + 1, S, { font: 'mono', weight: 700, col: ncol, base: 'middle' }); c.restore(); });
      c.restore();
    };
    drawPage(k, 1 - f); if (f > 0) drawPage(k + 1, f);
    // the message strip, with its word underlined on the card while it shows
    if (MSG && s.msg >= 0) {
      const mi = Math.floor(s.msg), mf = s.msg - mi;
      const one = (j, a) => { const m = L.msgs[j]; if (!m || a <= .01) return; const [text, tone, li, col, len] = m, y0 = H - MSG - PAD * .3;
        // (tone: ok green, signal orange (a runtime's note, not an error), else red)
        const sig = tone === 'signal';
        c.save(); c.globalAlpha = a; c.fillStyle = tone === 'ok' ? __scK.OKBG : sig ? '#eff2f7' : __scK.BADBG; c.beginPath(); c.roundRect(PAD * .45, y0, W - PAD * .9, MSG - PAD * .2, 5); c.fill();
        c.fillStyle = tone === 'ok' ? __scK.GRN : sig ? __scK.ORA : __scK.RED; c.fillRect(PAD * .45, y0, 4, MSG - PAD * .2);
        { const tl = String(text).split('\n'), lh = S * 1.05, mid = y0 + (MSG - PAD * .2) / 2 + 1; tl.forEach((t, k) => txt(c, t, PAD, mid + (k - (tl.length - 1) / 2) * lh, S * .74, { font: 'mono', weight: 600, col: tone === 'ok' ? '#17703f' : sig ? __scK.INK : '#a5232c', base: 'middle' })); } // a runtime's note: ink type, its coral bar only (comment 548)
        if (li != null && col != null) { const x = PAD + col * cw, y = L.rowY(li); c.fillStyle = tone === 'ok' ? __scK.GRN : __scK.RED; c.fillRect(x, y + S * .62, (len || 1) * cw, 2.6);
          if (tone !== 'ok') { c.beginPath(); c.moveTo(x + (len || 1) * cw / 2, y + S * .78); c.lineTo(x + (len || 1) * cw / 2 - 5, y + S * 1.12); c.lineTo(x + (len || 1) * cw / 2 + 5, y + S * 1.12); c.fill(); } }
        c.restore(); };
      one(mi, 1 - mf); if (mf > 0) one(mi + 1, mf);
    }
    if ((s.dim || 0) > .01) { c.save(); c.globalAlpha = s.dim * .62; c.fillStyle = P.paperHi; c.fillRect(0, 0, W, H); c.restore(); }
  };
}
function __scRod(col) { const m = new THREE.Mesh(__shared('scRod', () => new THREE.CylinderGeometry(.5, .5, 1, 8).translate(0, .5, 0)), new THREE.MeshBasicMaterial({ color: col, depthTest: false, depthWrite: false, transparent: true })); m.renderOrder = 42; m.visible = false; return m; }
function build(p) {
  const g = new THREE.Group(), L = __scLayout(p), U = { L };
  const body = new THREE.Group(); g.add(body); U.body = body;
  // (2026-11-16, comment 513) the tags' paper: warm off-white, slightly rounded corners and a thin dark rule, so the card is one
  // family with the stack cards and tags and keeps a satin tone under the key (pure white with square corners blew out)
  const R = Math.round(L.S * .5), inner = __scDraw(L, p);
  // (comment 561) gone 0 → 1: compiled away, the code fades and the card thins to a dashed outline of itself
  const framed = (c, W, H, s) => { const gn = (s && s.gone) || 0;
    if (gn < .999) { c.save(); c.globalAlpha = 1 - gn; rr(c, 0, 0, W, H, R); c.clip(); inner(c, W, H, s); c.restore(); }
    /* (creator, comment 956) a card lying on the paper with its shadow has no outline (only floating tags keep one): the rule shows only as the dashed ghost of a card compiled away */ if (gn < .001) return; const lw = Math.max(.6, L.S * .07); c.save(); c.globalAlpha = Math.min(1, gn * 2) * (1 - .45 * gn); if (gn > .5) c.setLineDash([7, 6]); c.lineWidth = lw; c.strokeStyle = __scK.RULE; rr(c, lw / 2, lw / 2, W - lw, H - lw, R - lw / 2); c.stroke(); c.restore(); };
  const cd = card(L.W, L.H, framed, { t: 1.4, col: __scK.CARD, side: __scK.SIDE, r: R, ppu: 8, state: {} }); body.add(cd); U.print = cd.userData.print; U.slab = cd.children[0];
  // (creator, 2026-11-19 "fix those back not rounded corners") printNoDepth: the print's see-through corners write no depth, so
  // the shadow drawn after them is not cut into a pale square behind each rounded corner
  if (p.printNoDepth) U.print.material.depthWrite = false;
  // (creator, comment 965: "paper too emissive, shades not visible on white surface") the print is lit by the key and the sky to over 1×, so the
  // card's face clipped to pure white (255) and no shadow or light gradient could show on it: held under 1× it keeps the card's own satin tone
  U.print.material.color.setScalar(.8);
  // the like's dot at the running line's margin
  U.dot = likeDot(Math.max(2.4, L.S * .18)); U.dot.visible = false; body.add(U.dot);
  // leaders from a word to the thing it names
  U.leads = (Array.isArray(p.leads) ? p.leads : []).map(ld => { const m = __scRod(P.batterySide), ring = new THREE.Mesh(__shared('scRing', () => new THREE.RingGeometry(.6, 1, 24)), new THREE.MeshBasicMaterial({ color: P.batterySide, depthTest: false, depthWrite: false, transparent: true })); ring.renderOrder = 43; ring.visible = false; g.add(m, ring);
    // (review, scene 11) a thin cream halo under the leader and its ring, so the line reads over a dark board as it does on the paper
    const hm = __scRod(P.card); hm.renderOrder = 41; const hr = new THREE.Mesh(__shared('scHalo2', () => new THREE.RingGeometry(.35, 1, 24)), new THREE.MeshBasicMaterial({ color: P.card, depthTest: false, depthWrite: false, transparent: true })); hr.renderOrder = 42; hr.visible = false; g.add(hm, hr);
    // (from the end of the line's text, so a leader never crosses the code)
    const ln = (L.pages[ld[0]] || [])[ld[1]] || '';
    return { m, ring, hm, hr, page: ld[0], a: new THREE.Vector3(-L.W / 2 + L.PAD + ln.length * L.cw + 6, 2, -L.H / 2 + L.rowY(ld[1])), b: new THREE.Vector3(Number(ld[3]), Number(ld[4]), Number(ld[5])), k: 0 }; });
  const sync = (cam) => { const pu = __scPx(cam, g.getWorldPosition(__scV)) * (g.getWorldScale(__scS).x || 1);
    U.leads.forEach(l => { const a = l.a.clone().add(U.body.position), L2 = a.distanceTo(l.b) * Math.max(l.k, 1e-4); l.m.position.copy(a); l.m.scale.set(1.3 / pu, Math.max(1e-4, L2), 1.3 / pu); if (L2 > 1e-6) l.m.quaternion.setFromUnitVectors(__scY, __scS.copy(l.b).sub(a).normalize()); l.m.updateMatrixWorld(); l.hm.position.copy(a); l.hm.scale.set(3.4 / pu, Math.max(1e-4, L2), 3.4 / pu); l.hm.quaternion.copy(l.m.quaternion); l.hm.updateMatrixWorld();
      l.ring.position.copy(l.b); l.ring.quaternion.copy(cam.quaternion); l.ring.scale.setScalar(4.4 / pu); l.ring.updateMatrixWorld(); l.hr.position.copy(l.b); l.hr.quaternion.copy(cam.quaternion); l.hr.scale.setScalar(6.2 / pu); l.hr.updateMatrixWorld(); }); };
  cd.traverse(m => { if (m.isMesh) { m.onBeforeRender = (r, sc, cam) => sync(cam); m.castShadow = !(m.material && m.material.map); m.receiveShadow = true; } });   /* (creator 1013–1016) the printed text casts no shadow: its glyphs shadowed the card under them in stripes when the shot was wide */
  // (2026-11-16, comment 419) pieces of a line that lift off the card and leave (lifts: [[page, line, col, len], …])
  U.lifts = (Array.isArray(p.lifts) ? p.lifts : []).map(([pg, li, col, len]) => { const t = String(((L.pages[pg] || [])[li] || '')).slice(col, col + len), w = len * L.cw + 8, d = L.LP * .78;
    const o = new THREE.Group(); const tile = rbox(w, 2, d, __scK.CARD, { r: 2, side: __scK.SIDE }); tile.castShadow = false; o.add(tile);
    const pr = ink(w, d, (c, W, H) => txt(c, t, 4, H / 2 + 1, L.S, { font: 'mono', weight: 500, col: __scK.INK, base: 'middle' }), { ppu: 8, state: 1 }); pr.position.y = 2.05; pr.material.depthWrite = false; o.add(pr);
    o.userData.home = [-L.W / 2 + L.PAD + col * L.cw - 4 + w / 2, -L.H / 2 + L.rowY(li)]; o.visible = false; body.add(o);
    o.traverse(m => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = false; m.userData.flat = true; } }); return o; }); // (comment 537) a lifted line casts no shadow
  g.userData = U;
  return g;
}
function update(g, p, ch, x) {
  const U = g.userData, L = U.L, from = (Array.isArray(p.from) ? p.from : [-700, 0]).map(Number);
  const on = __scE(ch.on ?? 1); g.visible = on > .002; U.body.position.set(from[0] * (1 - on), 0, from[1] * (1 - on));
  // (creator 1077) grow: the card opens out of a point at its middle (where the script cube lands) instead of sliding in
  if (p.grow) U.body.scale.setScalar(Math.max(.001, on));
  const runa = __scC(ch.runa ?? 1), run = ch.run ?? -1, runA = runa * __scC(run + 1), q = (v, n) => Math.round(v * n) / n;
  // the dot: at the running line's margin, gliding between lines when run is between two
  U.dot.visible = runA > .02 && on > .02; U.dot.scale.setScalar(Math.max(.001, runA)); if (U.dot.visible) { const r0 = Math.max(0, run), y0 = L.rowY(Math.floor(r0)), y1 = L.rowY(Math.ceil(r0)), f = __scE(r0 - Math.floor(r0)); U.dot.position.set(-L.W / 2 + L.PAD * .5, 1.5, -L.H / 2 + y0 + (y1 - y0) * f); } /* (review, scene 11) a child of the body: it rides with the card as it slides in or out */
  { const k = __scC(ch.lift ?? 0); U.lifts.forEach((o, j) => { const kk = __scC(k * 1.15 - j * .15); o.visible = kk > .002 && kk < .999 && on > .99; if (!o.visible) return; const up = __scE(__scC(kk / .3)), away = __scE(__scC((kk - .2) / .8)); o.position.set(o.userData.home[0] + 1400 * away, 2 + 5 * up, o.userData.home[1]); o.rotation.set(0, 0, 0); }); }
  const leadsN = Math.max(0, ch.leads ?? 0), page = Math.round(Math.max(0, ch.page ?? 0));
  U.leads.forEach((l, j) => { l.k = __scE(__scC(leadsN - j)); const show = on > .99 && l.k > .002 && l.page === page; l.m.visible = show; l.hm.visible = show; l.ring.visible = show && l.k > .97; l.hr.visible = l.ring.visible; });
  { const gn = __scC(ch.gone ?? 0);
    if (gn > 0 && !U.slabOwn) { U.slabOwn = true; U.slab.traverse(m => { if (m.isMesh) m.material = (Array.isArray(m.material) ? m.material.map(x => x.clone()) : m.material.clone()); }); U.print.material.transparent = true; }
    if (U.slabOwn) { const a = q(1 - gn, 24); U.slab.traverse(m => { if (m.isMesh) (Array.isArray(m.material) ? m.material : [m.material]).forEach(x => { x.transparent = true; x.opacity = a; x.depthWrite = a > .98; }); m.castShadow = a > .5; }); U.slab.visible = a > .01; }
    U.gone = q(gn, 24); }
  reink(U.print, { gone: U.gone, lifting: (ch.lift ?? 0) > .001 ? 1 : 0, page: q(Math.max(0, ch.page ?? 0), 24), type: q(ch.type ?? 99, 60), edit: q(__scC(ch.edit ?? 1), 60), run: run < 0 ? (run > -1 ? 0 : -1) : q(run, 24), note: q(Math.max(0, ch.note ?? 0), 20), swap: q(__scC(ch.swap ?? 0), 24), struck: q(Math.max(0, ch.struck ?? 0), 30), spans: Math.floor(Math.max(0, ch.spans ?? 0) + 1e-6), msg: (ch.msg ?? -1) < 0 ? -1 : q(ch.msg, 20), dim: q(__scC(ch.dim ?? 0), 20), pause: q(__scC(ch.pause ?? 0), 20), runA: q(runA, 20), blocks: q(Math.max(0, ch.blocks ?? 0), 24), blocksa: q(__scC(ch.blocksa ?? 1), 24), al: q(__scC(ch.alarm ?? 0), 20), bl: q(.5 + .5 * Math.cos(Number(x?.t ?? 0) * Math.PI * 2 / 1.6), 12) });
}
