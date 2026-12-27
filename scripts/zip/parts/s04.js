// SC 04 · the-note (bench). Steel tweezers come in from the right, pinch the second to_be and carry it off; they bring
// back a blank hand-cut slip and lay it in the gap; the note is written as it is said, "← 13" (an amber arc runs back
// over thirteen tiles, a dot on each it passes) and "|— 5 —|" (the same mark lights under the five letters it copies);
// the slip captions them, back and copy; big strips of tape; the note costs two letters: it shrinks into two dashed tile
// places, a tag under it saying back 13 · copy 5; the byte ruler loses its last three marks (−3), 18 → 15; the row closes up.
const ZP_LINE = 'to_be_or_not_to_be';
function draw(c, p, ch, x) {
  const grab = clamp(ch.grab || 0), bring = clamp(ch.bring || 0), rel = clamp(ch.release || 0), dist = clamp(ch.dist || 0), arc = clamp(ch.arc || 0), len = clamp(ch.len || 0);
  const span = clamp(ch.span || 0), tape = clamp(ch.tape || 0), clean = clamp(ch.clean || 0), two = clamp(ch.two || 0), rc = clamp(ch.recentre || 0), ru = clamp(ch.ruler || 0);
  c.save(); c.translate(-W / 2, -H / 2);
  const T = ZP_TWO, P = (i) => zpTwoP(i), hw = T.w / 2, hh = T.h / 2, Y2 = P(13)[1];
  // the grab: in (0–.35), pinch (.35–.45), lift (.45–.55), carry off to the right (.55–1)
  const gin = eio(clamp(grab / .35)), pinch = clamp((grab - .35) / .1), up = eio(clamp((grab - .45) / .1)), away = ein(clamp((grab - .55) / .45));
  if (clean < 1) zpHighlight(c, P(0)[0] - hw - 8, P(4)[0] + hw + 6, P(0)[1] - 4, T.h + 26, { seed: 3, rot: -.012, fit: true, a: 1 - eio(clean) });
  if (up < 1) zpHighlight(c, P(13)[0] - hw - 6, P(17)[0] + hw + 8, Y2 - 4, T.h + 26, { seed: 8, rot: .01, fit: true, a: 1 - up });
  for (let i = 0; i < 13; i++) zpTwoTile(c, i, ZP_LINE[i], 1, 800, T.cy, { rot: zpN(i, 4) * .012 });
  // the two places the note really takes
  const shrink = eio(clamp((two - .45) / .55));
  if (two > 0) { const fade = 1 - .7 * clamp((two - .9) * 10); zpTileGhost(c, P(13)[0], Y2, { a: clamp(two * 3) * fade, w: T.w, h: T.h }); zpTileGhost(c, P(14)[0], Y2, { a: clamp(two * 3 - .5) * fade, w: T.w, h: T.h }); }
  // the three places saved, left open at the end of the row (dashed, −3)
  zpTwoSaved(c, eio(ru));
  // the slip: brought in by the tweezers, written, taped; then shrunk into two letters' room (still readable there)
  const G = P(14)[0] + 30, S2 = (P(13)[0] + P(14)[0]) / 2 + 14, sc = lerp(1.25, .8, shrink);
  const sx = lerp(G, S2, shrink) + 1000 * (1 - eout(bring)), sy = Y2 - 22 * Math.sin(Math.PI * clamp(two / .9));
  if (bring > 0) zpNote(c, sx, sy, 13, 5, { sc, a: clamp(bring * 4), lift: 6 + 30 * (1 - eout(bring)) + 26 * Math.sin(Math.PI * clamp(two / .9)), kd: dist, kl: len, tape, caps: 1 });
  // the count back over thirteen tiles, a dot on each as it passes; the dimension line under the five letters it copies
  if (arc > 0) zpTwoBack(c, arc, 1, 800, T.cy, sx - 195 * sc + 20, { dots: 1, lw: 4.2, dotA: 1 - .5 * clean });
  if (span > 0 && clean < 1) zpSpan(c, P(0)[0] - hw + 4, P(4)[0] + hw - 4, P(0)[1] + hh + 22, { k: span, gap: 48, label: '5', a: 1 - eio(clean) });
  // the second to_be, pinched and carried away
  if (away < 1) for (let i = 13; i < 18; i++) zpTwoTile(c, i, ZP_LINE[i], 1, 800, T.cy, { dx: 1000 * away, dy: -18 * up, rot: zpN(i, 4) * .012, lift: 4 + 34 * up });
  if (grab > 0 && away < 1) zpTweezers(c, P(15)[0] + 620 * (1 - gin) + 1000 * away, Y2 + 4, -.06, { open: lerp(34, 5, pinch), lift: 8 + 36 * up, a: clamp(grab * 8) });
  // back with the slip, laid down, let go, gone down to the right
  if (bring > 0 && rel < 1) { const wd = ein(clamp((rel - .25) / .75)); zpTweezers(c, sx + 180 * sc + 560 * wd, sy + 40 * sc + 300 * wd, .42, { open: lerp(5, 30, clamp(rel * 4)), lift: 10 + 30 * (1 - eout(bring)) + 20 * wd, a: 1 }); }
  // the byte ruler: its last three marks go (dashed, −3), its reading ticks 18 → 15
  const cells = lerp(18, 15, ru);
  zpRuler(c, Math.round(cells) + ' bytes', { cells, of: 18, minus: 1 - clamp(rc * 1.5) });
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
