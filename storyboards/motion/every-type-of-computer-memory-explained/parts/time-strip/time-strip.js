// One moment of a processor's life (the creator's reference): a flat white band lying on the platform (300 × 26 mm, 5
// high, params.tilt raising it toward the viewer) with a coral sliver at its start (working); printed beside it in bold capitals big enough to read across the
// frame, on its near side: WORKING just under the sliver, and under that a long bracket with WAITING along the rest. Channels: work fills the sliver, wait draws the bracket out (0 → 1); the node's opacity draws it in. Parts
// named for the Blender round trip.
const L = 300, D = 30, HH = 5, WORK = 16, INK = '#45423d', PX = 22, LH = 30;

const sheetMat = () => mat(P.card || '#f7f5f0', { rough: .6, env: .5 });

function build(p) {
  // params.tilt (degrees): the band raised toward the viewer about its near edge, like a lectern, so it reads from a low camera
  const o = new THREE.Group(), E = D / 2 + 2 * (LH + 2), tilt = named(new THREE.Group(), 'tilt'); o.add(tilt);
  tilt.position.z = E; tilt.rotation.x = (p.tilt ?? 0) * Math.PI / 180;
  const root = named(new THREE.Group(), 'strip'); root.position.z = -E; tilt.add(root);
  const bar = named(rbox(L, HH, D, mat('#f6f4ef', { rough: .55, env: .6 }), { r: 2.4, seg: 4 }), 'bar'); bar.position.y = HH / 2; root.add(bar);
  // a thin white plate the band and its labels lie on, so the tilted labels sit on something
  const plate = named(rbox(L + 10, 1.4, E + D / 2 + 6, sheetMat(), { r: 1.6, seg: 3 }), 'plate'); plate.position.set(0, -.7, (E - D / 2) / 2); root.add(plate);
  const x0 = -L / 2;
  const work = named(new THREE.Group(), 'working'); work.position.set(x0 - .2, HH / 2, 0); root.add(work);
  const wm = rbox(WORK, HH + .6, D + .6, new THREE.MeshStandardMaterial({ color: P.coral, emissive: P.coral, emissiveIntensity: 1.8, roughness: .35 }), { r: 2.5, seg: 4 });
  wm.position.x = WORK / 2; work.add(wm);
  // a label printed flat on the platform on the band's near side, in row 1 (just under the band) or row 2; lifted .8 off
  // the plate (at .12 it fought the plate for depth and lost at 1600 px wide)
  const label = (name, text, x, w, row) => {
    const g = named(new THREE.Group(), name); g.position.set(x, .8, D / 2 + (LH + 2) * (row - .5) + 1); root.add(g);
    const m = print(w, LH, (c, W, H) => {
      c.strokeStyle = INK; c.fillStyle = INK; c.lineWidth = 1.1; c.lineCap = 'round';
      const tw = textWidth(text, PX, 'bold', 1.2), m = H / 2, say = (u, align) => drawText(c, text, u, m, PX, 'bold', { align, mid: true, track: 1.2 });
      if (w > 150) {   // the bracket: a line each side of the word, a tick at each end
        c.beginPath(); c.moveTo(.6, m - 9); c.lineTo(.6, m + 9); c.moveTo(W - .6, m - 9); c.lineTo(W - .6, m + 9);
        c.moveTo(.6, m); c.lineTo(W / 2 - tw / 2 - 5, m); c.moveTo(W / 2 + tw / 2 + 5, m); c.lineTo(W - .6, m); c.stroke();
        say(W / 2, 'center');
      } else { c.beginPath(); c.moveTo(.6, m - 9); c.lineTo(.6, m + 9); c.stroke(); say(5, 'left'); }
    }, { ppu: 10, y: 0, rough: .8 });
    // drawn after the band and the plate: as the node fades, everything turns see-through and is sorted by distance,
    // and a plate drawn after the labels (they lie a hair above it) tore their letters (2026-11-15)
    m.position.x = w / 2; m.renderOrder = 3; g.add(m); return g;
  };
  const lw = label('label-working', 'WORKING', x0, 140, 1), lt = label('label-waiting', 'WAITING', x0 + WORK + 3, L - WORK - 3, 2);
  o.userData.k = { work, lw, lt };
  return o;
}

function update(o, p, ch) {
  const { work, lw, lt } = o.userData.k, a = Math.max(0, Math.min(1, ch.work ?? 1)), b = Math.max(0, Math.min(1, ch.wait ?? 1));
  work.scale.set(Math.max(.001, a), 1, 1);
  lw.scale.set(1, 1, Math.max(.001, ease(Math.min(1, a * 2))));
  lt.scale.set(Math.max(.001, eio(b)), 1, 1);
}
