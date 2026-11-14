// A kraft luggage tag lying on the desk: cut corners at its eyelet end, a reinforced ring round the hole, a loop of
// string, and its text: a name in ink handwriting (params.text) with a small typed line under it (params.sub). in drops
// it (falling and turning a little, then settling), like a hand setting it down.

function face(c, w, d, p) {
  const cut = d * .32;
  c.clearRect(0, 0, w, d);
  c.fillStyle = '#c29b6c';
  c.beginPath(); c.moveTo(cut, 0); c.lineTo(w, 0); c.lineTo(w, d); c.lineTo(cut, d); c.lineTo(0, d - cut); c.lineTo(0, cut); c.closePath(); c.fill();
  // the kraft's mottle and a darker worn edge
  const r = rng(5);
  for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(${r() < .5 ? '90,60,30' : '230,200,160'},${.04 + r() * .05})`; c.fillRect(r() * w, r() * d, .4 + r() * 1.6, .3 + r() * .8); }
  c.strokeStyle = 'rgba(80,52,26,.45)'; c.lineWidth = .8; c.stroke();
  // the eyelet's paper ring
  c.fillStyle = '#d9bf95'; c.beginPath(); c.arc(d * .42, d / 2, d * .17, 0, Math.PI * 2); c.fill();
  c.strokeStyle = 'rgba(80,52,26,.5)'; c.lineWidth = .4; c.stroke();
  c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(d * .42, d / 2, d * .075, 0, Math.PI * 2); c.fill(); c.globalCompositeOperation = 'source-over';
  // its words
  const x0 = d * .78, tw = w - x0 - 3;
  c.fillStyle = 'rgba(28,24,20,.92)'; c.textBaseline = 'middle'; c.textAlign = 'center';
  let px = d * .3; c.font = `400 ${px}px ${FONTS.hand}`;
  while (c.measureText(p.text || '').width > tw && px > 2) { px -= .3; c.font = `400 ${px}px ${FONTS.hand}`; }
  c.fillText(p.text || '', x0 + tw / 2, p.sub ? d * .42 : d * .52);
  if (p.sub) { c.font = `400 ${d * .11}px ${FONTS.typewriter}`; c.fillStyle = 'rgba(40,32,24,.8)'; c.fillText(p.sub, x0 + tw / 2, d * .74); }
}

function build(p) {
  const w = p.w ?? 92, d = w * .46;
  const o = new THREE.Group();
  const s = sheet(w, d, (c, W, D) => face(c, W, D, p), { ppm: 9, t: .45, curl: .8, cut: true, paper: '#ffffff', rough: .95 });
  o.add(named(s, 'tag'));
  // the string: a loop through the eyelet, trailing off across the desk
  const ex = -w / 2 + d * .42, pts = [[ex, .9, 0], [ex - 6, 1.6, -3], [ex - 16, .8, -5], [ex - 34, .7, 2], [ex - 58, .7, 10], [ex - 80, .7, 6]].map(v => new THREE.Vector3(...v));
  const str = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, .55, 6), mat('#e9e2d2', { rough: .95 }));
  s.add(named(str, 'string'));
  o.userData.s = s;
  return o;
}

function update(o, p, ch) {
  const inP = Math.max(0, Math.min(1, ch.in ?? 1)), e = ease(inP), s = o.userData.s;
  s.position.y = 60 * (1 - e) * (1 - e);
  s.rotation.y = (1 - e) * -.3; s.rotation.z = (1 - e) * .1;
  fadeTo(s, Math.min(1, inP * 3));
}
