// The phone inset: a flat ink drawing of the phone's screen on the paper (upper right of the desk), showing what the
// viewer would see; it draws with the same page function as the phone's display (videoPage), so the two always agree.
// An outline of the phone in ink, the page inside. zoom 0 → 1: the drawing closes in on the like row until the count
// fills it (the count large, as 411 is). count, liked, tone (0 white, 1 red, 2 green), broken (over 0.5 the comment
// shows a broken character), next, other (over 0.5 the like landed on a different video: its title, in red), dead (over 0.5 the phone crashed: a black screen, a red cross).
function build(p) {
  const w = Number(p.w) || 72, d = w * 150 / 72, g = new THREE.Group();
  const draw = (c, cw, cd, s) => {
    c.fillStyle = P.card; rr(c, 0, 0, cw, cd, cw * .14); c.fill();
    c.strokeStyle = P.ink; c.lineWidth = cw * .012; rr(c, cw * .01, cw * .01, cw * .98, cd - cw * .02, cw * .13); c.stroke();
    const sx = cw * .055, sy = cw * .055, sw = cw - 2 * sx, sh = cd - 2 * sy;
    c.save(); c.beginPath(); rr(c, sx, sy, sw, sh, cw * .1); c.clip(); c.translate(sx, sy);
    // closing in on the like row: the row's place on the page (videoPage) brought to the middle and scaled up
    const z = s.zoom, pw = 66, ph = 66 * sh / sw, k = sw / pw, rowY = 84.5, sc = k * (1 + z * 1.05);
    c.translate(z * (sw / 2 - 23 * sc), z * (sh / 2 - rowY * sc)); c.scale(sc, sc);
    videoPage(c, pw, ph, { ...(s.other && { title: 'Ten Cats Who Learned', title2: 'To Use a Toaster', tone: 'wrong' }), count: s.count, liked: s.liked, tone: s.other ? 'wrong' : s.tone, comment: s.broken ? { who: '@mara_k', text: 'Great video!', broken: 2 } : undefined, next: s.next });
    c.restore();
    if (s.dead) { c.fillStyle = '#050505'; rr(c, sx, sy, sw, sh, cw * .1); c.fill(); c.strokeStyle = P.wrong; c.lineWidth = cw * .02; c.beginPath(); c.moveTo(cw * .35, cd * .44); c.lineTo(cw * .65, cd * .56); c.moveTo(cw * .65, cd * .44); c.lineTo(cw * .35, cd * .56); c.stroke(); }
  };
  const m = card(w, d, draw, { ppu: 16, state: {}, flat: false });
  g.add(m); g.userData = { print: m.userData.print };
  return g;
}
function update(g, p, ch) {
  const tone = (ch.tone ?? 0) > 1.5 ? 'right' : (ch.tone ?? 0) > .5 ? 'wrong' : '';
  reink(g.userData.print, { zoom: Math.round(Math.max(0, Math.min(1, ch.zoom ?? 0)) * 20) / 20, count: Math.round(ch.count ?? 41), liked: (ch.liked ?? 1) > .5 ? 1 : 0, tone, other: (ch.other ?? 0) > .5, broken: (ch.broken ?? 0) > .5, dead: (ch.dead ?? 0) > .5, next: Math.round((ch.next ?? 0) * 10) / 10 });
}
