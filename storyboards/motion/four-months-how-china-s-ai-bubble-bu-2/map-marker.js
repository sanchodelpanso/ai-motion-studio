// map-marker: a map pin (round head about 4 across, 24 tall) with a small paper name card beside it.
// in: the pin drops into the map, then the card stands up. lit: a colour-paper disc ring is cut round the pin's foot
// and the card face fills in its colour (a paper fill laid on left to right, never squashed) with paper-white type.
function build(p) {
  const g = new THREE.Group();
  const colKey = p.color || 'ink';
  const col = { ink: P.charcoal, calm: P.calm, fail: P.fail }[colKey] || P.charcoal;
  const deep = { ink: P.muted, calm: P.calmDeep, fail: P.failDeep }[colKey] || P.muted;
  const text = String(p.text || '').toUpperCase();
  const side = p.side || 'right';
  let seed = 17;
  for (const chh of text + side + colKey) seed = (seed * 31 + chh.charCodeAt(0)) | 0;
  const r = rng(seed);

  // the pin: a steel needle, a short collar and a round head about 4 across, 24 tall overall
  const pinG = new THREE.Group();
  const needle = new THREE.Mesh(new THREE.CylinderGeometry(.32, .07, 21, 6), flat(P.steel));
  needle.position.y = 10.5; pinG.add(needle);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(.75, .9, 1.4, 10), flat(deep));
  collar.position.y = 20.6; pinG.add(collar);
  const head = new THREE.Mesh(new THREE.SphereGeometry(2, 16, 12), flat(col));
  head.position.y = 22.4; pinG.add(head);
  g.add(pinG);

  // the ring of colour paper cut round the pin's foot (an uneven hand-cut disc with a hole for the needle)
  const outer = [], ro = 6.2;
  for (let i = 0; i < 28; i++) {
    const a = i / 28 * Math.PI * 2, k = ro * (.95 + r() * .07);
    outer.push(new THREE.Vector2(Math.cos(a) * k, Math.sin(a) * k));
  }
  const shape = new THREE.Shape(outer);
  const hole = new THREE.Path(); hole.absarc(0, 0, 1.3, 0, Math.PI * 2, true); shape.holes.push(hole);
  const rg = new THREE.ExtrudeGeometry(shape, { depth: .5, bevelEnabled: false, curveSegments: 16 });
  rg.rotateX(-Math.PI / 2);
  { const pos = rg.attributes.position, uv = rg.attributes.uv; for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / 40 + .5, pos.getZ(i) / 40 + .5); }
  const ring = new THREE.Mesh(rg, [mat(col), mat(deep)]);
  ring.position.y = .05;
  ring.rotation.y = r() * Math.PI;
  g.add(ring);

  // the name card
  let cardG = null;
  const slices = [];
  if (text) {
    const fs = 4.6, h = 8, t = .8;
    const w = Math.max(12, text.length * 2.05 + 5);
    const drawText = (c, cw, chh, ink) => {
      c.save();
      c.font = `700 ${fs}px "Roboto Condensed", "Archivo Variable", sans-serif`;
      const mw = c.measureText(text).width || 1, sx = Math.min(1, (cw - 3.2) / mw);
      c.translate(cw / 2, chh * .54); c.scale(sx, 1);
      c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(text, 0, 0);
      c.restore();
    };
    const plainFace = printed(`mapmarker:${text}:${colKey}:plain:${w}`, w, h, (c, cw, chh) => {
      c.fillStyle = P.card; c.fillRect(0, 0, cw, chh);
      c.fillStyle = col; c.fillRect(0, 0, cw, .7); c.fillRect(0, chh - .7, cw, .7); c.fillRect(0, 0, .7, chh); c.fillRect(cw - .7, 0, .7, chh);
      drawText(c, cw, chh, P.ink);
    }, 24);
    const fw = w - .5, fh = h - .5;
    const litFace = printed(`mapmarker:${text}:${colKey}:lit:${w}`, fw, fh, (c, cw, chh) => {
      c.fillStyle = col; c.fillRect(0, 0, cw, chh);
      drawText(c, cw, chh, P.card);
    }, 24);
    const cm = card(w, h, t, P.card, { face: plainFace, edge: col, torn: .25, seed: seed & 255 });
    cardG = new THREE.Group(); cardG.add(cm);

    // the fill: coloured paper laid on the face in vertical strips from the left, each showing its own part of the print
    const fillMat = new THREE.MeshLambertMaterial({ map: litFace });
    const N = 16, sw = fw / N;
    for (let i = 0; i < N; i++) {
      const sg = new THREE.PlaneGeometry(sw, fh); sg.translate(sw / 2, fh / 2, 0);
      const uv = sg.attributes.uv;
      for (let j = 0; j < uv.count; j++) uv.setX(j, (i + uv.getX(j)) / N);
      const sm = new THREE.Mesh(sg, fillMat);
      sm.position.set(-fw / 2 + i * sw, .25, t / 2 + .06);
      sm.visible = false;
      cardG.add(sm); slices.push(sm);
    }

    const gap = 4.5;
    if (side === 'left') cardG.position.set(-gap - w / 2, 0, 0);
    else if (side === 'above') cardG.position.set(0, 0, -8);
    else if (side === 'below') cardG.position.set(0, 0, 8.5);
    else cardG.position.set(gap + w / 2, 0, 0);
    hand(cardG, seed, 1);
    g.add(cardG);
  }

  g.userData = { pinG, ring, cardG, slices, tilt: (r() - .5) * .5 };
  return g;
}

function update(g, p, ch, x) {
  const u = g.userData;
  const inn = Math.max(0, Math.min(1, ch.in ?? 1));
  const lit = Math.max(0, Math.min(1, ch.lit ?? 0));

  // the pin drops into the map, leaning a little as it falls
  const kp = Math.min(1, inn / .6);
  settle(u.pinG, kp, 36);
  const ep = ease(kp);
  u.pinG.rotation.z = (1 - ep) * u.tilt;
  u.pinG.rotation.x = (1 - ep) * u.tilt * .5;

  // the card stands up out of the board just after
  if (u.cardG) rise(u.cardG, (inn - .35) / .65);

  // lit: the ring is cut round the foot, the card face fills in its colour strip by strip
  pop(u.ring, Math.min(lit, ep));
  const n = u.slices.length, k = ease(lit) * n;
  for (let i = 0; i < n; i++) {
    const s = Math.max(0, Math.min(1, k - i));
    u.slices[i].visible = s > .001;
    u.slices[i].scale.x = Math.max(.001, s);
  }
}
