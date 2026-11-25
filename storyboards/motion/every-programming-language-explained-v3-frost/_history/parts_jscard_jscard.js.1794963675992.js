// The JavaScript card (chapter 7, scene 30 "forty-one plus one becomes four hundred and eleven"): a white code card,
// JavaScript's logo at its corner, two lines of code in large mono and under a thin rule the card's answer. Pages of code
// crossfade (page). quote 0 → 1 the quote marks round a text value turn orange (it is text, not a number); result 0 → 1
// the answer (per page: answers [[text, tone], …], tone 'wrong' red, 'right' green); stencil 0 → 1 TypeScript's stencil,
// a pale blue sheet with TypeScript's logo, slides over the card (its labels are the page's : number); caught 0 → 1 the
// text value underlined red, the stencil's complaint beside it; peel 0 → 1 the stencil peels off the way it came.
const __jcK = { CARD: '#ffffff', SIDE: '#dcd4c4', INK: '#26282c', SOFT: '#6b6f74', ORA: '#ff6a3d', RED: '#e0343f', GRN: '#2fa266', TS: '#3178c6' };
const __jcW = 400, __jcD = 190, __jcL0 = 48, __jcLP = 34, __jcLX = 22, __jcLS = 19;
function __jcC(v) { return Math.max(0, Math.min(1, v)); }
function __jcE(k) { const t = __jcC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function __jcDraw(c, W, H, s) {
  s = s || {}; const pages = s.pages || [], answers = s.answers || [], pg = s.page || 0, k = Math.floor(pg), f = pg - k;
  logo(c, 'javascript-logo', W - 42, 10, 28, 28);
  const cw = txt(c, 'MMMMMMMMMM', 0, -999, __jcLS, { font: 'mono', weight: 500, col: 'rgba(0,0,0,0)' }) / 10;
  const page = (lines, ans, a) => { if (!lines || a <= .01) return; c.save(); c.globalAlpha = a;
    lines.forEach((ln, i) => { const y = __jcL0 + i * __jcLP;
      txt(c, ln.replace(/"/g, ' '), __jcLX, y + 1, __jcLS, { font: 'mono', weight: 500, col: __jcK.INK, base: 'middle' });
      for (let q = 0; q < ln.length; q++) if (ln[q] === '"') txt(c, '"', __jcLX + q * cw, y + 1, __jcLS, { font: 'mono', weight: 700, col: (s.quote || 0) > .5 ? __jcK.ORA : __jcK.INK, base: 'middle' });
      // caught: the text value underlined red, the complaint under the line
      const qa = ln.indexOf('"'), qb = ln.lastIndexOf('"');
      if ((s.caught || 0) > .01 && qa >= 0 && qb > qa) { c.save(); c.globalAlpha = a * s.caught; c.fillStyle = __jcK.RED; c.fillRect(__jcLX + qa * cw, y + 13, (qb - qa + 1) * cw, 2.6); txt(c, "text is not a number", __jcLX + qa * cw, y + 26, 12, { font: 'mono', weight: 600, col: __jcK.RED, base: 'middle' }); c.restore(); }
    });
    if (ans && (s.result || 0) > .01) { const y = H - 30; c.save(); c.globalAlpha = a * s.result; c.fillStyle = 'rgba(38,40,44,.2)'; c.fillRect(__jcLX, y - 22, W - __jcLX * 2, 1.4);
      txt(c, '→ ' + ans[0], __jcLX, y, 24, { font: 'mono', weight: 700, col: ans[1] === 'wrong' ? __jcK.RED : ans[1] === 'right' ? __jcK.GRN : __jcK.INK, base: 'middle' }); c.restore(); }
    c.restore(); };
  page(pages[k], answers[k], 1 - f); if (f > 0) page(pages[k + 1], answers[k + 1], f);
}
function __jcSheet(c, W, H) {
  c.fillStyle = 'rgba(49,120,198,.13)'; rr(c, 0, 0, W, H, 6); c.fill(); c.strokeStyle = 'rgba(49,120,198,.85)'; c.lineWidth = 2.4; rr(c, 1.2, 1.2, W - 2.4, H - 2.4, 6); c.stroke();
  logo(c, 'typescript-logo', 10, H - 36, 26, 26); txt(c, 'TYPESCRIPT', 42, H - 23, 12, { font: 'cond', weight: 800, col: __jcK.TS, base: 'middle', track: .14 });
}
function build(p) {
  const g = new THREE.Group(), U = {};
  U.pages = (Array.isArray(p.pages) && p.pages.length ? p.pages : [['let likes = "41";', 'likes = likes + 1;']]).map(a => a.map(String));
  U.answers = (Array.isArray(p.answers) ? p.answers : []).map(a => Array.isArray(a) ? a.map(String) : null);
  const body = new THREE.Group(); g.add(body); U.body = body;
  const cd = card(__jcW, __jcD, __jcDraw, { t: 1.4, col: __jcK.CARD, side: __jcK.SIDE, r: 3, ppu: 8, state: {} }); body.add(cd); U.print = cd.userData.print;
  U.sheet = ink(__jcW + 10, __jcD + 10, __jcSheet, { ppu: 6, lit: false, state: 1 }); U.sheet.position.y = 2.2; U.sheet.material.depthWrite = false; U.sheet.material.transparent = true; body.add(U.sheet);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); U.sheet.castShadow = false;
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, C = __jcC, E = __jcE;
  const on = E(ch.on ?? 1); g.visible = on > .002; U.body.position.x = -640 * (1 - on);
  const st = E(ch.stencil ?? 0), pe = E(ch.peel ?? 0), sx = -(__jcW + 60) * (1 - st) - (__jcW + 60) * pe;
  U.sheet.visible = st > .002 && pe < .998; U.sheet.position.x = sx; U.sheet.material.opacity = Math.min(1, st * 3) * (1 - pe);
  reink(U.print, { pages: U.pages, answers: U.answers, page: Math.round(Math.max(0, ch.page ?? 0) * 24) / 24, quote: Math.round(C(ch.quote ?? 0) * 2) / 2, result: Math.round(C(ch.result ?? 0) * 20) / 20, caught: Math.round(C(ch.caught ?? 0) * 20) / 20 });
}
