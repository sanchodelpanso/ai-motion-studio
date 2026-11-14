// One moment of a processor's life (the creator's reference): a flat white band lying on the platform (180 × 20 mm, 5
// high, params.tilt raising it toward the viewer) with a coral sliver at its start (working); printed in bold capitals
// big enough to read across the frame, WORKING on the band's own line just before the sliver, and one row below the
// band a long bracket with WAITING along the rest (two rows did not fit between the processor and the platform's edge,
// 2026-11-15). Channels: work fills the sliver, wait draws the bracket out (0 → 1); the node's opacity draws it in.
// Parts named for the Blender round trip.
const L = 180, D = 20, HH = 5, WORK = 14, INK = '#45423d', PX = 22, LH = 28, GAP = 2;

const sheetMat = () => mat(P.card || '#f7f5f0', { rough: .6, env: .5 });

function build(p) {
  const WW = textWidth('WORKING', PX, 'bold', 1.2) + 12, x0 = -L / 2;
  // params.tilt (degrees): the band raised toward the viewer about its near edge, like a lectern, so it reads from a low camera
  const o = new THREE.Group(), E = D / 2 + GAP + LH + 4, tilt = named(new THREE.Group(), 'tilt'); o.add(tilt);
  tilt.position.z = E; tilt.rotation.x = (p.tilt ?? 0) * Math.PI / 180;
  const root = named(new THREE.Group(), 'strip'); root.position.z = -E; tilt.add(root);
  const bar = named(rbox(L, HH, D, mat('#f6f4ef', { rough: .55, env: .6 }), { r: 2.4, seg: 4 }), 'bar'); bar.position.y = HH / 2; root.add(bar);
  // a thin white sheet the band and its labels lie on, from WORKING to the band's end, the band to the bracket's row
  const left = x0 - WW - 6, right = L / 2 + 5, near = -D / 2 - 4;
  const plate = named(rbox(right - left, 1.4, E - near, sheetMat(), { r: 1.6, seg: 3 }), 'plate'); plate.position.set((left + right) / 2, -.7, (E + near) / 2); root.add(plate);
  const work = named(new THREE.Group(), 'working'); work.position.set(x0 - .2, HH / 2, 0); root.add(work);
  const wm = rbox(WORK, HH + .6, D + .6, new THREE.MeshStandardMaterial({ color: P.coral, emissive: P.coral, emissiveIntensity: 1.8, roughness: .35 }), { r: 2.5, seg: 4 });
  wm.position.x = WORK / 2; work.add(wm);
  // a label printed flat at x (its left), z (its middle row line), w wide; lifted .8 off the sheet (at .12 it fought the
  // sheet for depth and lost at 1600 px wide)
  const label = (name, text, x, z, w, draw) => {
    const g = named(new THREE.Group(), name); g.position.set(x, .8, z); root.add(g);
    const m = print(w, LH, (c, W, H) => {
      c.strokeStyle = INK; c.fillStyle = INK; c.lineWidth = 1.1; c.lineCap = 'round';
      draw(c, W, H / 2, textWidth(text, PX, 'bold', 1.2), (u, align) => drawText(c, text, u, H / 2, PX, 'bold', { align, mid: true, track: 1.2 }));
    }, { ppu: 10, y: 0, rough: .8 });
    // drawn after the band and the sheet: as the node fades, everything turns see-through and is sorted by distance,
    // and a sheet drawn after the labels (they lie a hair above it) tore their letters (2026-11-15)
    m.position.x = w / 2; m.renderOrder = 3; g.add(m); return g;
  };
  // WORKING ends just before the sliver, on the band's line
  const lw = label('label-working', 'WORKING', x0 - WW, 0, WW, (c, W, m, tw, say) => say(W - 8, 'right'));
  // the bracket: a line each side of WAITING, a tick at each end, under the band past the sliver
  const lt = label('label-waiting', 'WAITING', x0 + WORK + 3, D / 2 + GAP + LH / 2, L - WORK - 3, (c, W, m, tw, say) => {
    c.beginPath(); c.moveTo(.6, m - 9); c.lineTo(.6, m + 9); c.moveTo(W - .6, m - 9); c.lineTo(W - .6, m + 9);
    c.moveTo(.6, m); c.lineTo(W / 2 - tw / 2 - 5, m); c.moveTo(W / 2 + tw / 2 + 5, m); c.lineTo(W - .6, m); c.stroke();
    say(W / 2, 'center');
  });
  o.userData.k = { work, lw, lt };
  return o;
}

function update(o, p, ch) {
  const { work, lw, lt } = o.userData.k, a = Math.max(0, Math.min(1, ch.work ?? 1)), b = Math.max(0, Math.min(1, ch.wait ?? 1));
  work.scale.set(Math.max(.001, a), 1, 1);
  lw.scale.set(1, 1, Math.max(.001, ease(Math.min(1, a * 2))));
  lt.scale.set(Math.max(.001, eio(b)), 1, 1);
}
