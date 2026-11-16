// English subtitles for what is written in Russian (scripts/berlin-ch1-take.mjs writes this file).
const SUBS = [
  ['listing', 'printed', 0, 'listing', 'and', 1, 'HISTORY OF THE USSR · school textbook: "The Victory Banner over the Reichstag."'],
  ['listing', 'someone', 0, 'listing', 'no', 0, 'Negatives, 1941–1945, originals, about 500 pieces · 120 000 roubles'],
  ['envelope', 'captioned', 0, 'envelope', 'contact', 0, 'Berlin, May 1945 · Reichstag'],
  ['autobiography', 'typewritten', 0, 'autobiography', 'this', 0, 'AUTOBIOGRAPHY · "I, Valery Faminsky, a photographer by profession..."'],
];
function draw(c, s, d, x) {
  for (const [s0, w0, n0, s1, w1, n1, text] of SUBS) {
    const t0 = x.word(s0, w0, n0) + .15, t1 = x.word(s1, w1, n1) - .2;
    if (!(s > t0 - .3 && s < t1 + .3)) continue;
    const a = Math.min(1, (s - t0 + .3) / .3, (t1 + .3 - s) / .3);
    if (a <= 0) continue;
    const px = 21, tw = DS.textWidth(text, px, { font: 'plexcyr', face: 'label' }), bw = tw + 48, bh = px * 2.3, bx = 800 - bw / 2, by = 900 - 92 - bh;
    c.save(); c.globalAlpha = a * .82; c.fillStyle = '#141414'; DS.rr(c, bx, by, bw, bh, 6); c.fill();
    c.globalAlpha = a; DS.text(c, text, 800, by + bh / 2, px, { font: 'plexcyr', face: 'label', col: '#f4f1ea', align: 'center', base: 'middle' });
    c.restore();
  }
}
