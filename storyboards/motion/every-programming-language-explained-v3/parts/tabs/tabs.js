// A family's card with its languages as tabs along its top, real logos (Java, C#, Kotlin, Go), and below them where
// they run: lit draws a tab in orange (its index list as tabs, by place), place shows a row of where-it-runs marks:
// Android (a logo), a bank and a shopping cart (drawn small). n 0 → 4: the tabs appear one by one.
function build(p) {
  const logos = (Array.isArray(p.logos) && p.logos.length ? p.logos : ['java-logo', 'c-logo-3', 'kotlin-logo', 'go-logo']).map(String);
  const W = 170, D = 84, g = new THREE.Group();
  const draw = (c, cw, cd, s) => {
    const tw = (cw - 8) / logos.length;
    logos.forEach((id, i) => {
      if (s.n <= i) return;
      const x = 4 + i * tw, hot = (s.lit || []).includes(i);
      c.fillStyle = hot ? P.signalSoft : P.card; rr(c, x + 1, 0, tw - 2, 30, 3); c.fill();
      c.strokeStyle = hot ? P.signal : P.inkSoft; c.lineWidth = hot ? 1.2 : .6; rr(c, x + 1, 0, tw - 2, 30, 3); c.stroke();
      logo(c, id, x + 6, 4, tw - 12, 22);
    });
    c.fillStyle = P.card; rr(c, 0, 28, cw, cd - 28, 3); c.fill(); c.strokeStyle = P.ink; c.lineWidth = .8; rr(c, .4, 28.4, cw - .8, cd - 28.8, 3); c.stroke();
    txt(c, 'A RUNTIME LOOKS AFTER MEMORY', 8, 41, 6.4, { font: 'cond', weight: 800, col: P.inkSoft, track: .06, max: cw - 16 });
    if (s.place >= 1) logo(c, 'android-logo', 8, 48, 30, 30);
    if (s.place >= 2) { // a bank: a pediment, columns, a base
      const x = 66; c.fillStyle = P.ink; c.beginPath(); c.moveTo(x, 56); c.lineTo(x + 14, 49); c.lineTo(x + 28, 56); c.fill(); for (let i = 0; i < 4; i++) c.fillRect(x + 3 + i * 6.6, 58, 2.6, 13); c.fillRect(x, 72, 28, 3);
      // a shopping cart: a basket, a handle, two wheels
      const y = 52, x2 = 110; c.strokeStyle = P.ink; c.lineWidth = 2; c.beginPath(); c.moveTo(x2, y); c.lineTo(x2 + 6, y); c.lineTo(x2 + 10, y + 16); c.lineTo(x2 + 30, y + 16); c.lineTo(x2 + 34, y + 5); c.lineTo(x2 + 8, y + 5); c.stroke();
      c.fillStyle = P.ink; c.beginPath(); c.arc(x2 + 13, y + 21, 2.4, 0, 7); c.arc(x2 + 28, y + 21, 2.4, 0, 7); c.fill(); }
  };
  const m = ink(W, D, draw, { ppu: 16, state: {} }); m.position.y = .05; g.add(m);
  g.userData = { m };
  return g;
}
function update(g, p, ch) {
  const lit = []; for (const [k, i] of [['lit0', 0], ['lit1', 1], ['lit2', 2], ['lit3', 3]]) if ((ch[k] ?? 0) > .5) lit.push(i);
  reink(g.userData.m, { n: Math.round(ch.n ?? 4), lit, place: Math.round(ch.place ?? 0) });
}
