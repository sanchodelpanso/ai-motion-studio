// ── The bridge (Statistics for Finance toolkit): the look's first helpers drawn with the kit ──
// Episode 1's parts were written on the look's own 2D ball(), peg() and background(). These take their names, so every
// part that calls them draws the baked ceramic balls, the steel nails and the sunlit page without being rewritten.
// Where a board has not been given the sprites (scripts/sff.mjs sprites <board>) they draw as they always did.

function _ball2d(c, x, y, r, tone, a, shadow) {
  c.save(); c.globalAlpha *= a;
  if (shadow) { c.fillStyle = 'rgba(60,50,36,.2)'; c.beginPath(); c.ellipse(x + r * .3, y + r * .92, r * .95, r * .3, 0, 0, Math.PI * 2); c.fill(); }
  const sp = _ballSprite(tone);
  if (sp) c.drawImage(sp, x - r, y - r, 2 * r, 2 * r);
  else { const [hi, mid, lo] = BALL[tone] || BALL.stone, g = c.createRadialGradient(x - r * .3, y - r * .35, r * .08, x, y, r); g.addColorStop(0, hi); g.addColorStop(.5, mid); g.addColorStop(1, lo); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
  c.restore();
}
// _nearShade(c, x, y, r, a, k = 1): the small shade right under a thing (k its strength), for parts laid out before the kit: its long baked
// shadow would cross the axis labels and neighbours those parts set close by.
function _nearShade(c, x, y, r, a, k = 1) { c.save(); c.globalAlpha *= a; const g = c.createRadialGradient(x + r * .34, y + r * .78, r * .1, x + r * .34, y + r * .78, r * 1.05); g.addColorStop(0, 'rgba(52,44,34,' + Math.min(.6, .34 * k) + ')'); g.addColorStop(1, 'rgba(52,44,34,0)'); c.fillStyle = g; c.beginPath(); c.ellipse(x + r * .34, y + r * .78, r * 1.05, r * .5, 0, 0, Math.PI * 2); c.fill(); c.restore(); }
// ball(c, x, y, r, tone = 'stone', a = 1, shadow = true): a ceramic ball of the kit, centred on x, y (stone, cobalt,
// crimson, ivory, teal). With `shadow` it has a small soft shade right under it (the kit's own ball3 lays the long one).
function ball(c, x, y, r, tone = 'stone', a = 1, shadow = true) {
  if (a <= 0 || r <= .3) return;
  const id = 'ball-' + (SPR['ball-' + tone] ? tone : tone === 'brass' ? 'ivory' : 'stone');
  if (!_asset('sff-' + id)) return _ball2d(c, x, y, r, tone, a, shadow);
  if (shadow) _nearShade(c, x, y, r, a);
  prop(c, id, x, y, { sc: r / 10, a, shadow: false });
}
// peg(c, x, y, r = 4, a = 1): a steel nail of the kit seen from above, its head about r across, with a small shade of
// its own (a field of nails with their long baked shadows turns into a grey hatch).
function peg(c, x, y, r = 4, a = 1) {
  if (a <= 0) return;
  if (!_asset('sff-peg')) return _ball2d(c, x, y, r, 'brass', a, true);
  _nearShade(c, x, y, r * .9, a * .8);
  prop(c, 'peg', x, y, { sc: r / 4.4 * 1.25, a, shadow: false });
}
// background(c, s): the kit's page: sunlit alabaster with its grid, fibres and the room's shade.
function background(c, s) { stage(c, {}); }
function _figure2d(c, x, y, h, o = {}) {
  const { col = '#4A4E57', lean = 0, arm = 0, a = 1, shadow = true, stride = 0, head = 'ivory', up = 0 } = o;
  c.save(); c.globalAlpha *= a;
  if (shadow) { c.fillStyle = 'rgba(60,50,36,.22)'; c.beginPath(); c.ellipse(x + h * .12, y + 1, h * .24, h * .05, 0, 0, Math.PI * 2); c.fill(); }
  c.translate(x, y); c.rotate(lean);
  const lw = h * .1, st = stride * h * .12;
  _caps(c, -h * .05 - st, -lw / 2, -h * .045, -h * .4, lw, col); _caps(c, h * .05 + st, -lw / 2, h * .045, -h * .4, lw, col);
  _caps(c, 0, -h * .45, 0, -h * .68, h * .25, col);
  const sx = arm * h * .1, sy = -h * .64; _caps(c, sx, sy, arm ? arm * h * .36 : -h * .14, arm ? -h * .6 : -h * .44, h * .075, col);
  if (!arm && !up) _caps(c, h * .13, sy, h * .14, -h * .44, h * .075, col);
  if (up) _caps(c, h * .1, sy - h * .02, up * h * .16, -h * 1.1, h * .075, col);
  _ball2d(c, 0, -h * .87, h * .115, head, 1, false);
  c.restore();
}
// figure(c, x, y, h, o = {lean, arm, up, stride, head, a, shadow, tone}): a figurine of the kit standing with its feet at
// x, y, about h tall: stone, or crimson when its head is asked crimson (the herd). A turned figurine has no arms, so the
// old gestures become what it can do: a reach (arm, up) is a hop towards that side, a stride a small bounce, a lean a tilt.
function figure(c, x, y, h, o = {}) {
  const { lean = 0, arm = 0, a = 1, shadow = true, stride = 0, head = 'ivory', up = 0 } = o;
  if (a <= 0) return;
  const tone = o.tone || (head === 'crimson' ? 'crimson' : 'stone'), id = 'figure-' + (SPR['figure-' + tone] ? tone : 'stone');
  if (!_asset('sff-' + id)) return _figure2d(c, x, y, h, o);
  // a turned figurine is about twice as broad as the old slim figure: it stands at two thirds of the height asked,
  // so a row laid out for the old ones still has air between its people
  const sc = h / 50 * .64, hop = h * (.3 * Math.abs(up ? 1 : 0) + .14 * Math.abs(arm) + .05 * Math.abs(stride)), dx = h * .09 * (arm || (up ? Math.sign(up) * .4 : 0));
  if (shadow) _nearShade(c, x + dx * .5, y - h * .09, h * .15, a, 1.5);
  prop(c, id, x + dx, y, { sc, a, lift: hop / sc, rot: lean, shadow: false });
}
