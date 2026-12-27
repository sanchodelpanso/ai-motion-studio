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
  const n = 18, dx = 1.5 * ZP_ROW.pitch * eio(rc), X = (i) => zpRowX(i, n) + dx, Y = ZP_ROW.y;
  // the grab: in (0–.35), pinch (.35–.45), lift (.45–.55), carry off to the right (.55–1)
  const gin = eio(clamp(grab / .35)), pinch = clamp((grab - .35) / .1), up = eio(clamp((grab - .45) / .1)), away = ein(clamp((grab - .55) / .45));
  if (clean < 1) zpHighlight(c, X(0) - 40, X(4) + 38, Y - 4, 152, { seed: 3, rot: -.03, fit: true, a: 1 - eio(clean) });
  if (up < 1) zpHighlight(c, X(13) - 38, X(17) + 40, Y - 4, 152, { seed: 8, rot: .025, fit: true, a: 1 - up });
  for (let i = 0; i < 13; i++) zpTile(c, X(i), Y, ZP_LINE[i], { rot: zpN(i, 4) * .018 });
  // the two places the note really takes
  const shrink = eio(clamp((two - .45) / .55));
  if (two > 0) { const ga = clamp(two * 3) * (1 - .7 * clamp((two - .9) * 10)); zpTileGhost(c, X(13), Y, { a: ga }); zpTileGhost(c, X(14), Y, { a: clamp(two * 3 - .5) * (1 - .7 * clamp((two - .9) * 10)) }); }
  // the slip: brought in by the tweezers, written, taped; then shrunk into two letters' room
  const G = zpRowX(15, n) + 16, S2 = (zpRowX(13, n) + zpRowX(14, n)) / 2;
  let sx = lerp(G, S2, shrink) + dx + 760 * (1 - eout(bring)), sy = Y - 70 * Math.sin(Math.PI * clamp(two / .9)) * (1 - shrink * .0), sc = lerp(1, .385, shrink);
  if (bring > 0) zpNote(c, sx, sy, 13, 5, { sc, a: clamp(bring * 4), lift: 6 + 30 * (1 - eout(bring)) + 26 * Math.sin(Math.PI * clamp(two / .9)), kd: dist, kl: len, tape, caps: 1 - shrink });
  // at its settled size the slip is small: what it says, on a tag under it
  const ta = clamp((shrink - .5) * 2);
  if (ta > 0) { zpTag(c, S2 + dx, Y + 114, 'back 13 · copy 5', { size: 40, a: ta, rot: -.02 }); zpGlowLine(c, [[S2 + dx, Y + 82], [S2 + dx, Y + 46]], { k: ta, lw: 2.6, head: 9, a: ta, glow: .5 }); }
  // the arc back over thirteen tiles, a dot on each as it passes; the dimension line under the five letters it copies
  if (arc > 0) {
    const x1 = sx - 195 * sc + 8, x0 = X(0), yA = Y - 98;
    zpArc(c, x1, x0, yA, 205, { k: arc });
    for (let i = 12; i >= 0; i--) { const at = (x1 - X(i)) / (x1 - x0); if (arc >= at) zpDot(c, X(i), Y - 104, { a: clamp((arc - at) * 12) * (1 - .6 * clean) }); }
  }
  if (span > 0 && clean < 1) zpSpan(c, X(0) - 36, X(4) + 36, Y + 102, { k: span, gap: 48, label: '5', a: 1 - eio(clean) });
  // the second to_be, pinched and carried away
  if (away < 1) {
    const gx = 760 * away;
    for (let i = 13; i < 18; i++) zpTile(c, X(i) + gx, Y - 18 * up, ZP_LINE[i], { rot: zpN(i, 4) * .018, lift: 4 + 34 * up });
  }
  if (grab > 0 && away < 1) zpTweezers(c, X(15) + 620 * (1 - gin) + 760 * away, Y + 4, -.06, { open: lerp(34, 5, pinch), lift: 8 + 36 * up, a: clamp(grab * 8) });
  // back with the slip, laid down, let go, gone down to the right
  if (bring > 0 && rel < 1) { const wd = ein(clamp((rel - .25) / .75)); zpTweezers(c, sx + 180 * sc + 560 * wd, sy + 40 * sc + 300 * wd, .42, { open: lerp(5, 30, clamp(rel * 4)), lift: 10 + 30 * (1 - eout(bring)) + 20 * wd, a: 1 }); }
  // the byte ruler: the three empty places at the end go (dashed, −3), its reading ticks 18 → 15; it closes up with the row
  const cells = lerp(18, 15, ru);
  zpRuler(c, Math.round(cells) + ' bytes', { cells, of: 18, cx: 800 + dx, w: lerp(18, 15, eio(rc)) * ZP_ROW.pitch + 28, minus: 1 - clamp(rc * 1.5) });
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
