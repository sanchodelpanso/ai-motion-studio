// A picture card like those the reference video's cards fly about with: a rounded card with a picture traced from the
// video (cards whose trace held only the picture get the card drawn behind it), or a bird drawn here. It pops in as
// `in` comes in; flights are keys on its place and turn.
const _PC = { music: ['card-music', null], car: ['card-car', '#9ad8bd'], dog: ['card-dog', '#f8e8a6'], cat: ['lib-cat', null], libdog: ['lib-dog', null], libcar: ['lib-car', null], bird: [null, '#bfe2f6'] };
function _pcBird(c, h) {
  c.save(); c.fillStyle = '#4a7fc1'; c.strokeStyle = '#2e5a92'; c.lineWidth = h * .015;
  c.beginPath(); c.ellipse(0, h * .05, h * .17, h * .1, -.2, 0, Math.PI * 2); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(-h * .02, 0); c.quadraticCurveTo(-h * .2, -h * .3, -h * .3, -h * .18); c.quadraticCurveTo(-h * .16, -h * .08, -h * .02, h * .02); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(h * .03, 0); c.quadraticCurveTo(h * .14, -h * .32, h * .3, -h * .26); c.quadraticCurveTo(h * .16, -h * .1, h * .05, h * .03); c.fill(); c.stroke();
  c.fillStyle = '#f2b13d'; c.beginPath(); c.moveTo(h * .16, h * .02); c.lineTo(h * .25, h * .05); c.lineTo(h * .16, h * .09); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(h * .11, h * .02, h * .022, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#222'; c.beginPath(); c.arc(h * .115, h * .02, h * .011, 0, Math.PI * 2); c.fill();
  c.restore();
}
function draw(c, p, ch, x) {
  const k = clamp(ch.in ?? 1, 0, 1);
  if (k <= 0) return;
  const h = p.h ?? 140, [name, back] = _PC[p.kind] || _PC.bird;
  c.save(); c.scale(bout(k), bout(k)); c.globalAlpha *= clamp(k * 3, 0, 1);
  if (back) {
    c.fillStyle = 'rgba(60,40,30,.18)'; rr(c, -h * .4 + 4, -h * .5 + 6, h * .8, h, h * .08); c.fill();
    c.fillStyle = back; rr(c, -h * .4, -h * .5, h * .8, h, h * .08); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = h * .035; rr(c, -h * .37, -h * .47, h * .74, h * .94, h * .07); c.stroke();
  }
  if (name) vec(c, name, 0, 0, back ? h * .62 : h);
  else _pcBird(c, h);
  c.restore();
}
