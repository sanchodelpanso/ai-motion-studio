// A word written large in marker on the desk (the references' "1914", "MOSCOW" beside the card), revealed left to
// right on channel draw, with params.under hand-drawn underlines (0, 1 or 2) after it. params.text, params.px (capital
// height, mm), params.col, params.face, params.font (marker by default: a felt-tip's capitals).
function build(p) {
  const s = String(p.text || ''), px = Number(p.px) || 30, face = p.face || 'strong', font = p.font || 'marker', under = Math.max(0, Math.min(2, Number(p.under) || 0));
  const tw = DS.textWidth(s, px, { face, font }), W = tw + px * .6, D = px * (1.5 + under * .32);
  const print = DS.print(W, D, (c, cw, cd, state) => {
    const q = state?.q ?? 1;
    c.save(); c.beginPath(); c.rect(0, 0, cw * Math.min(1, q * 1.15), cd); c.clip();
    DS.text(c, s, px * .3, px * 1.15, px, { face, font, col: p.col || 'ink' });
    c.restore();
    c.strokeStyle = DS.color(p.col || 'ink'); c.lineWidth = px * .085; c.lineCap = 'round';
    for (let i = 0; i < under; i++) {
      const t = DS.clamp01((q - .78 - i * .1) / .12); if (t <= 0) continue;
      const y = px * (1.42 + i * .3), x0 = px * (.25 + i * .5), x1 = x0 + (tw * (.95 - i * .2)) * t;
      c.beginPath(); c.moveTo(x0, y + px * .03); c.quadraticCurveTo((x0 + x1) / 2, y - px * .06, x1, y + px * .02); c.stroke();
    }
  }, { ppu: 10, state: { q: 0 } });
  print.position.y = .5;
  const o = new THREE.Group(); o.add(DS.named(print, 'word')); o.userData.k = { print }; return o;
}
function update(o, p, ch) {
  DS.reprint(o.userData.k.print, { q: Math.round(DS.clamp01(ch.draw ?? 1) * 24) / 24 });
}



