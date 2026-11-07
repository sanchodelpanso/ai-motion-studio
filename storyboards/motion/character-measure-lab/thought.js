// A thought or speech bubble traced from the reference video (vectors bubble-*): it pops up out of its tail as `in`
// comes in (an overshoot), and drifts gently while it is up.
const _TH = { maya: 'bubble-maya', bot: 'bubble-bot', check: 'bubble-check', bulb: 'bubble-bulb', teamup: 'bubble-teamup' };
function draw(c, p, ch, x) {
  const k = clamp(ch.in ?? 1, 0, 1);
  if (k <= 0) return;
  const h = p.h ?? 200, s = bout(k), t = (x.t ?? 0) * (p.idle ?? 1), dy = Math.sin(t * 1.7 + (p.phase ?? 0)) * h * .02;
  c.save(); c.translate(0, dy + h * .45); c.scale(s, s); c.translate(0, -h * .45);
  c.globalAlpha *= clamp(k * 2.5, 0, 1);
  // (the bottom edge of a traced bubble may hold a scrap of the head under it)
  c.beginPath(); c.rect(-h * 4, -h, h * 8, h * 1.47); c.clip();
  vec(c, _TH[p.kind] || _TH.maya, 0, 0, h);
  c.restore();
}
