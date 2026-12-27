// SC 04 · the-note (bench). Steel tweezers come in from the right, pinch the second to_be and carry it off; a hand-cut
// slip drops into the gap; the note is written as it is said: ← 13 (an amber arc runs back over thirteen tiles, a dot
// on each it passes), then 5 with a bracket under it (an amber bracket lights under the five letters it copies); two
// strips of tape; the slip is two tiles wide (two dashed places show under it); the row closes up; the ruler 18 → 15.
const ZP_LINE = 'to_be_or_not_to_be';
function draw(c, p, ch, x) {
  const grab = clamp(ch.grab || 0), note = clamp(ch.note || 0), dist = clamp(ch.dist || 0), arc = clamp(ch.arc || 0), len = clamp(ch.len || 0);
  const span = clamp(ch.span || 0), tape = clamp(ch.tape || 0), two = clamp(ch.two || 0), rc = clamp(ch.recentre || 0), ru = clamp(ch.ruler || 0);
  c.save(); c.translate(-W / 2, -H / 2);
  const n = 18, dx = 112.5 * eio(rc), X = (i) => zpRowX(i, n) + dx, Y = ZP_ROW.y;
  // the grab: in (0–.35), pinch (.35–.45), lift (.45–.55), carry off to the right (.55–1)
  const gin = eio(clamp(grab / .35)), pinch = clamp((grab - .35) / .1), up = eio(clamp((grab - .45) / .1)), away = ein(clamp((grab - .55) / .45));
  zpHighlight(c, X(0) - 26, X(4) + 26, Y, 116, { seed: 3, rot: -.05, a: 1 });
  if (up < 1) zpHighlight(c, X(13) - 26, X(17) + 26, Y, 116, { seed: 8, rot: -.04, a: 1 - up });
  for (let i = 0; i < 13; i++) zpTile(c, X(i), Y, ZP_LINE[i], { rot: zpN(i, 4) * .018 });
  // the place the note takes: two tiles' worth
  if (two > 0) { zpTileGhost(c, X(13), Y, { a: clamp(two * 2) }); zpTileGhost(c, X(14), Y, { a: clamp(two * 2 - .4) }); }
  // the slip
  if (note > 0) {
    const e = eout(note), sx = (X(13) + X(14)) / 2, sy = Y - 26 * (1 - e) - 112 * eio(two);
    zpNote(c, sx, sy, 13, 5, { a: clamp(note * 3), lift: 6 + 30 * (1 - e) + 24 * eio(two), kd: dist, kl: len, tape });
  }
  // the arc back over thirteen tiles, a dot on each as it passes; the bracket under the five letters it copies
  if (arc > 0) {
    const x1 = (X(13) + X(14)) / 2 - 46, x0 = X(0), yA = Y - 60;
    zpArc(c, x1, x0, yA, 205, { k: arc, a: 1 });
    for (let i = 12; i >= 0; i--) { const at = (x1 - X(i)) / (x1 - x0); if (arc >= at) zpDot(c, X(i), Y - 62, { a: clamp((arc - at) * 12) * (1 - .55 * span) }); }
  }
  if (span > 0) zpSpan(c, X(0) - 33, X(4) + 33, Y + 74, { k: span, gap: 44, label: '5' });
  // the second to_be, pinched and carried away
  if (away < 1) {
    const gx = 700 * away;
    for (let i = 13; i < 18; i++) zpTile(c, X(i) + gx, Y - 18 * up, ZP_LINE[i], { rot: zpN(i, 4) * .018, lift: 4 + 34 * up });
  }
  if (grab > 0 && away < 1) zpTweezers(c, X(15) + 620 * (1 - gin) + 700 * away, Y + 4, -.06, { open: lerp(34, 5, pinch), lift: 8 + 36 * up, a: clamp(grab * 8) });
  zpRuler(c, '18 bytes', { label2: '15 bytes', mix: ru });
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
