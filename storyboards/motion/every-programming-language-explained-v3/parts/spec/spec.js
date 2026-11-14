// A thing, not numbers: a like's loose neighbours scattered over the paper (title, channel, likes, views), tangled by
// thin lines, that snap together into one spec card in the infographic manner, headed VIDEO: its fields and one action,
// like(); under it one line in large type, video.like();, with the C++ logo. loose 0 → 4: the pieces appear one by
// one (likes first, alone), each tangled to likes; tight over 0.5: the tangle tightens, red;
// snap 0 → 1: they gather into the card; hot over 0.5: like() in orange (it is what runs now).
function build(p) {
  const W = 150, D = 122, g = new THREE.Group();
  const fields = [['likes', '41'], ['title', '"Every Prog…"'], ['channel', '"VisuPlain"'], ['views', '3,412']];
  const loose = [[40, 60], [6, 36], [62, 14], [12, 96]], spec = (i) => [14, 34 + [2, 0, 1, 3][i] * 12];
  const draw = (c, cw, cd, s) => {
    const k = eio(s.snap), lerp = (a, b) => a + (b - a) * k;
    if (k > .02) { c.globalAlpha = k; c.fillStyle = P.card; rr(c, 4, 4, cw - 8, 92, 3); c.fill(); c.strokeStyle = P.ink; c.lineWidth = .9; rr(c, 4.5, 4.5, cw - 9, 91, 3); c.stroke();
      c.fillStyle = P.ink; c.fillRect(4.5, 4.5, cw - 9, 16); txt(c, 'VIDEO', 12, 16, 10, { font: 'cond', weight: 800, col: P.card, track: .12 });
      c.fillStyle = s.hot ? P.signalSoft : 'transparent'; if (s.hot) c.fillRect(6, 80, cw - 12, 12);
      txt(c, 'like()', 14, 89.6, 8, { font: 'mono', weight: 700, col: s.hot ? P.signal : P.ink }); txt(c, 'ACTION', cw - 12, 89, 5, { font: 'cond', weight: 800, col: P.inkSoft, align: 'right', track: .1 });
      c.fillStyle = '#e3ded2'; c.fillRect(10, 77, cw - 20, .5); c.globalAlpha = 1; }
    // the tangle: a line from each newcomer to likes, tightening (drawn heavier, crossing more) on "not loose numbers"
    const shown = Math.min(4, s.loose);
    if (shown > 1 && k < .9) { c.globalAlpha = 1 - k; c.strokeStyle = s.tight ? P.wrong : P.inkSoft; c.lineWidth = s.tight ? .8 : .5;
      for (let i = 1; i < Math.ceil(shown); i++) { const a = loose[0], b = loose[i], r = rng(i * 7 + (s.tight ? 3 : 0)); c.beginPath(); c.moveTo(a[0] + 20, a[1] - 3); c.bezierCurveTo(r() * cw, r() * 90, r() * cw, r() * 90, b[0] + 30, b[1] + 4); c.stroke(); } c.globalAlpha = 1; }
    fields.forEach(([name, val], i) => {
      const a = Math.max(0, Math.min(1, shown - i)); if (a <= 0) return;
      const [x, y] = [lerp(loose[i][0], spec(i)[0]), lerp(loose[i][1], spec(i)[1])];
      c.globalAlpha = a;
      if (k < .5) { c.fillStyle = '#fbf9f4'; rr(c, x - 3, y - 8, 84, 12, 2); c.fill(); c.strokeStyle = name === 'likes' ? P.signal : P.inkSoft; c.lineWidth = .5; rr(c, x - 3, y - 8, 84, 12, 2); c.stroke(); }
      txt(c, name, x, y, 7.4, { font: 'mono', weight: 600, col: name === 'likes' ? P.signal : P.ink });
      txt(c, val, x + 78 + k * 46, y, name === 'likes' ? 8 : 6.6, { font: 'mono', weight: name === 'likes' ? 700 : 600, col: name === 'likes' ? P.signal : P.ink, align: 'right', max: 44 });
      c.globalAlpha = 1;
    });
    if (k > .5) { c.globalAlpha = (k - .5) * 2; logo(c, 'c-logo', 6, 100, 16, 16); txt(c, 'video.like();', 26, 113, 11, { font: 'mono', weight: 600, col: P.ink }); c.globalAlpha = 1; }
  };
  const m = ink(W, D, draw, { ppu: 16, state: {} }); m.position.y = .05; g.add(m);
  g.userData = { m };
  return g;
}
function update(g, p, ch) { reink(g.userData.m, { tight: (ch.tight ?? 0) > .5, loose: Math.round(Math.max(0, Math.min(4, ch.loose ?? 4)) * 10) / 10, snap: Math.round(Math.max(0, Math.min(1, ch.snap ?? 1)) * 30) / 30, hot: (ch.hot ?? 0) > .5 }); }
