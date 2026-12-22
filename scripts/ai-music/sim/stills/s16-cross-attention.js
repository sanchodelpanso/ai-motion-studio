// about: S16 in the Sim look: the prompt's nine words in a column; on a drum hit (left) thick lines run from the slot being written to EIGHTIES SYNTHPOP, on the melody (right) to SEA SHANTY; the lines are cross-attention.
function build(p) {
  const g = new THREE.Group(), sh = simSheet(1600, 900, __draw, { at: [0, 0], order: 20, state: null });
  g.add(sh); g.userData.sh = sh;
  return g;
}
function update(o) { simRedraw(o.userData.sh, { v: 1 }); }
function __draw(c, s) {
  const words = ['AN', 'EIGHTIES', 'SYNTHPOP', 'SEA', 'SHANTY', 'ABOUT', 'LOSING', 'THE', 'WI-FI'];
  const drum = [.04, .9, .95, .08, .1, .03, .07, .02, .14], tune = [.03, .1, .08, .92, .96, .05, .1, .02, .07];
  const wy = (i) => 190 + i * 62, tagW = (w) => simTextWidth(c, w, 21, 700) + 26;
  // the slots being written, each at the end of its row of chips
  const side = (sx, dir, col, wts, name) => {
    for (let k = 0; k < 5; k++) simChip(c, sx - dir * (64 + k * 36), 450, col, { w: 26 });
    simChip(c, sx, 450, col, { w: 40, h: 40, ring: true });
    simText(c, name, sx - dir * 100, 520, { size: 22, weight: 800, align: 'center', track: .6 });
    words.forEach((w, i) => {
      const ex = 800 - dir * (tagW(w) / 2 + 4), ey = wy(i), v = wts[i];
      c.save(); c.globalAlpha = v > .5 ? .9 : .45; c.strokeStyle = v > .5 ? SIM_COLS[col][0] : P.slotMark; c.lineWidth = 1.2 + v * 11; c.lineCap = 'round';
      c.beginPath(); c.moveTo(sx + dir * 28, 450); c.bezierCurveTo(sx + dir * 170, 450, ex - dir * 170, ey, ex, ey); c.stroke(); c.restore();
    });
  };
  simLabel(c, 'DRUM HIT', 290, 380, { align: 'center', size: 26 });
  simLabel(c, 'MELODY', 1310, 380, { align: 'center', size: 26 });
  side(360, 1, 'blue', drum, '');
  side(1240, -1, 'green', tune, '');
  // the nine words, over the lines
  words.forEach((w, i) => simTag(c, w, 800, wy(i), { size: 21, weight: 700 }));
  simTag(c, 'CROSS-ATTENTION', 800, 790 - 30, { size: 20, weight: 700, kind: 'orange' });
}
