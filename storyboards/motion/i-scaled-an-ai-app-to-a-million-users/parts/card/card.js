// A plain paper card lying on the desk (2026-11-20, the creator's launch pictures: the Reddit card "12k ▲", the
// "90%" card, the "OF PROJECTS" strip): cut card stock (style-rules.md §8), no outline, a close soft shadow, its words
// printed on it. params.w, params.d (mm); params.lines: [{ text, font ('pen' | 'inter' | …), face, px (mm), x, y
// (shares of the card, the line's middle), align ('left' | 'center'), col }]; a text may carry {n}, the channel n
// written short (12k); params.logo (an asset) at params.logoAt [x, y, size] (shares; size a share of the card's depth);
// params.tri: a small triangle after the {n} line (a colour). Channels: typed (0 → 1, the lines written in), n.
function build(p) {
  const W = Number(p.w) || 160, D = Number(p.d) || 70, lines = Array.isArray(p.lines) ? p.lines : [], logo = String(p.logo || ''), T = 1.4, lift = .5;
  const short = (v) => v >= 1e6 ? (v / 1e6).toFixed(v < 1e7 ? 1 : 0).replace(/\.0$/, '') + 'M' : v >= 1e3 ? (v / 1e3).toFixed(v < 1e4 ? 1 : 0).replace(/\.0$/, '') + 'k' : String(Math.round(v));
  const draw = (c, w, h, s) => {
    c.clearRect(0, 0, w, h);
    if (logo && p.logoAt) { const [lx, ly, ls] = p.logoAt, sz = ls * h; DS.logo(c, logo, lx * w - sz / 2, ly * h - sz / 2, sz, sz); }
    const all = lines.reduce((a, l) => a + String(l.text || '').length, 0); let left = Math.round(DS.clamp01(s?.typed ?? 1) * all);
    for (const l of lines) {
      const raw = String(l.text || ''), n = raw.length, t0 = raw.slice(0, Math.max(0, left)); left -= n; if (!t0) continue;
      const t = t0.replace('{n}', short(s?.n ?? 0)).replace('{N}', Math.round(s?.n ?? 0).toLocaleString('en-US')), px = Number(l.px) || h * .3, o = { ...(l.font && { font: String(l.font) }), face: String(l.face || 'label'), col: String(l.col || '#24211e'), base: 'middle' };
      const tw = DS.textWidth(t, px, o), x = (l.align === 'left' ? (l.x ?? .08) * w : (l.x ?? .5) * w - tw / 2), y = (l.y ?? .5) * h;
      // the marker hand drawn a little thick (the hand's felt tip)
      if (l.font === 'pen' && o.face !== 'code') for (let k = 0; k < 6; k++) DS.text(c, t, x + Math.cos(k * 1.05) * px * .018, y + Math.sin(k * 1.05) * px * .018, px, o);
      else DS.text(c, t, x, y, px, o);
      if (p.tri && raw.includes('{n}') && t0.length === n) { const tx = x + tw + px * .32, ts = px * .62; c.fillStyle = String(p.tri); c.beginPath(); c.moveTo(tx, y + ts * .45); c.lineTo(tx + ts, y + ts * .45); c.lineTo(tx + ts / 2, y - ts * .55); c.closePath(); c.fill(); }
    }
  };
  const card = COL.cardStock(W, D, T, String(p.color || P.card)); card.position.y = lift;
  const print = DS.print(W, D, draw, { ppu: 7, lit: true, rough: .93, y: lift + T, state: { ready: DS.ready(logo), typed: 1, n: 0 } });
  const sh = COL.softShadow(W, D, { alpha: .42, blur: Math.max(2.5, Math.min(W, D) * .05), off: Math.max(3, Math.min(W, D) * .06), y: .1 });
  const o = new THREE.Group(); o.add(DS.named(sh, 'card-shadow')); o.add(DS.named(card, 'card')); o.add(DS.named(print, 'card-print'));
  o.userData.k = { print, logo, sh };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k; COL.keepOnDesk(k.sh, o);
  DS.reprint(k.print, { ready: DS.ready(k.logo), typed: Math.round(DS.clamp01(ch.typed ?? 1) * 40) / 40, n: Math.round(ch.n ?? 0) });
}
