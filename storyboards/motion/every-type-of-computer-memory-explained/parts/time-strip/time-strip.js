// One moment of a processor's life (the creator's reference): a long white bar lying on the paper (300 × 12 mm, a pill
// 7 high) with a coral sliver at its start (working); printed on the paper under it, WORK under the sliver and a long
// bracket with WAIT along the rest. Channels: work fills the sliver, wait draws the bracket out (0 → 1); the node's
// opacity draws it in. Parts named for the Blender round trip.
const L = 300, D = 12, HH = 7, WORK = 15, INK = '#45423d';

function build(p) {
  const o = new THREE.Group(), root = named(new THREE.Group(), 'strip'); o.add(root);
  root.add(named(rbox(L, HH, D, mat('#f6f4ef', { rough: .55, env: .6 }), { r: 3.4, seg: 5 }), 'bar'));
  const x0 = -L / 2;
  const work = named(new THREE.Group(), 'working'); work.position.set(x0 - .2, -.2, 0); root.add(work);
  const wm = rbox(WORK, HH + .4, D + .4, new THREE.MeshStandardMaterial({ color: P.coral, emissive: P.coral, emissiveIntensity: 1.8, roughness: .35 }), { r: 3.5, seg: 5 });
  wm.position.x = WORK / 2; work.add(wm);
  const label = (name, text, x, w) => {
    const g = named(new THREE.Group(), name); g.position.set(x, .12, D / 2 + 9); root.add(g);
    const m = print(w, 12, (c, W, H) => {
      c.strokeStyle = INK; c.fillStyle = INK; c.lineWidth = .35; c.lineCap = 'round';
      const tw = textWidth(text, 6, 'bold', 1.2), say = (u, align) => drawText(c, text, u, 6, 6, 'bold', { align, mid: true, track: 1.2 });
      if (w > 60) {   // the bracket: a line each side of the word, a tick at each end
        c.beginPath(); c.moveTo(.5, 3); c.lineTo(.5, 9); c.moveTo(W - .5, 3); c.lineTo(W - .5, 9);
        c.moveTo(.5, 6); c.lineTo(W / 2 - tw / 2 - 3, 6); c.moveTo(W / 2 + tw / 2 + 3, 6); c.lineTo(W - .5, 6); c.stroke();
        say(W / 2, 'center');
      } else { c.beginPath(); c.moveTo(.5, 3); c.lineTo(.5, 9); c.stroke(); say(3, 'left'); }
    }, { ppu: 16, y: 0, rough: .8 });
    m.position.x = w / 2; g.add(m); return g;
  };
  const lw = label('label-working', 'WORK', x0, 40), lt = label('label-waiting', 'WAIT', x0 + WORK + 4, L - WORK - 4);
  o.userData.k = { work, lw, lt };
  return o;
}

function update(o, p, ch) {
  const { work, lw, lt } = o.userData.k, a = Math.max(0, Math.min(1, ch.work ?? 1)), b = Math.max(0, Math.min(1, ch.wait ?? 1));
  work.scale.set(Math.max(.001, a), 1, 1);
  lw.scale.set(1, 1, Math.max(.001, ease(Math.min(1, a * 2))));
  lt.scale.set(Math.max(.001, eio(b)), 1, 1);
}
