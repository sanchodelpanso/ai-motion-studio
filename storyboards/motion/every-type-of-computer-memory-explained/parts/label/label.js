// A label: a small white card standing in the world, a thin dark rule round it, its name in condensed capitals (and a
// second line, smaller, when it has one), turned to face the camera's yaw; a thin ink leader runs from its foot to the
// point it names (params.to, mm from the label's place), ending in a small coral dot. Channel on draws it in: the card
// fades as it unfolds from its middle line (so its cast shadow grows and shrinks with it, never popping), the leader
// drawn out toward what it names.
function build(p) {
  const o = new THREE.Group(), size = p.size || 4.6, text = String(p.text || ''), sub = String(p.sub || '');
  const m = document.createElement('canvas').getContext('2d');
  m.font = `700 ${size * 10}px ${FONT}`; m.fontStretch = 'semi-condensed'; m.letterSpacing = `${size * .9}px`;
  let w = m.measureText(text).width / 10;
  if (sub) { m.font = `600 ${size * 6.5}px ${FONT}`; m.letterSpacing = `${size * .5}px`; w = Math.max(w, m.measureText(sub).width / 10); }
  const W = w + size * 2.2, H = size * (sub ? 2.9 : 2.1);
  const card = named(new THREE.Group(), 'label-card'); card.rotation.y = (p.yaw ?? 38) * Math.PI / 180; o.add(card);
  card.add(named(at(rbox(W, H, .8, P.card, { r: .6, rough: .6 }), 0, 0, -.4), 'label-body'));
  const face = named(printFront(W, H, (x, w2, h2) => {
    x.strokeStyle = 'rgba(34,37,42,.55)'; x.lineWidth = .22; x.beginPath(); x.roundRect(.6, .6, w2 - 1.2, h2 - 1.2, .8); x.stroke();
    x.fillStyle = P.ink; x.font = `700 ${size}px ${FONT}`; x.fontStretch = 'semi-condensed'; x.letterSpacing = `${size * .09}px`; x.textBaseline = 'alphabetic'; x.textAlign = 'center';
    x.fillText(text, w2 / 2, size * 1.45);
    if (sub) { x.fillStyle = p.col === 'blue' ? P.blue : P.coral; x.font = `600 ${size * .65}px ${FONT}`; x.letterSpacing = `${size * .05}px`; x.fillText(sub, w2 / 2, size * 2.35); }
  }, { ppu: 40, rough: .55 }), 'label-face');
  face.position.z = .05; card.add(face);
  const to = Array.isArray(p.to) ? p.to : null;
  if (to) {
    const line = named(new THREE.Group(), 'label-leader'); o.add(line);
    const a = [0, 0, 0], b = [to[0], to[1], to[2]];
    line.add(inkLine(a, b, .3, P.ink));
    const dot = new THREE.Mesh(new THREE.SphereGeometry(.9, 16, 12), mat(P.coral, { rough: .4 })); dot.position.set(...b); line.add(dot);
    o.userData.leader = line;
  }
  // its own materials: fading it must not fade every other label
  o.traverse(m => { if (m.isMesh) m.material = m.material.clone(); });
  o.userData.card = card;
  return o;
}

function update(o, p, ch) {
  const k = ease(ch.on ?? 1);
  fadeTo(o, k);
  if (o.userData.card) o.userData.card.scale.y = Math.max(.001, k);
  if (o.userData.leader) o.userData.leader.scale.setScalar(Math.max(.001, k));
}
