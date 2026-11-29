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
// _nearShade(c, x, y, r, a): the small shade right under a thing, for parts laid out before the kit: its long baked
// shadow would cross the axis labels and neighbours those parts set close by.
function _nearShade(c, x, y, r, a) { c.save(); c.globalAlpha *= a; const g = c.createRadialGradient(x + r * .34, y + r * .78, r * .1, x + r * .34, y + r * .78, r * 1.05); g.addColorStop(0, 'rgba(52,44,34,.34)'); g.addColorStop(1, 'rgba(52,44,34,0)'); c.fillStyle = g; c.beginPath(); c.ellipse(x + r * .34, y + r * .78, r * 1.05, r * .5, 0, 0, Math.PI * 2); c.fill(); c.restore(); }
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
