// The board: a sheet of black paper torn from a pad (2026-11-19, the creator's reference picture: "I like its texture
// and edges that aren't straight"), lying on the desk; the diagram of ovens, trays and buyers is chalk drawn on it.
// Until 2026-11-19 it was a charcoal card with a cream deckled border and a halftone print.
// The tear: every side wanders (a slow drift plus small bites), the paper's grey core shows as a thin rim, a few fibres
// stick out. The sheet's body is the same outline extruded, so its edge and shadow follow the tear.
// Its top face is at y = 3.4 (chalk parts lie just above it). params.w, params.d (mm).
const BLACK = '#29292b';
function __tear(W, D, M, seed) {
  const r = DS.rng(seed), p = [], step = 2.2;
  const ph = [r() * 6.28, r() * 6.28, r() * 6.28];
  const side = (ax, ay, bx, by, s0) => {
    const L = Math.hypot(bx - ax, by - ay), n = Math.max(2, Math.round(L / step)), nx = -(by - ay) / L, ny = (bx - ax) / L;
    let bite = 0;
    for (let i = 0; i < n; i++) {
      const t = i / n, s = s0 + t * L;
      // inward (+) from the sheet's edge line: a slow drift, a faster wobble, jitter, now and then a bite torn deeper
      if (bite <= 0 && r() < .025) bite = 3 + Math.floor(r() * 5);
      const deep = bite > 0 ? (bite--, 2.2 + r() * 1.6) : 0;
      const j = M + Math.sin(s * .011 + ph[0]) * 2.6 + Math.sin(s * .047 + ph[1]) * 1.2 + (r() - .5) * .55 + deep;
      p.push([ax + (bx - ax) * t + nx * j, ay + (by - ay) * t + ny * j]);
    }
    return s0 + L;
  };
  let s = side(0, 0, W, 0, 0); s = side(W, 0, W, D, s); s = side(W, D, 0, D, s); side(0, D, 0, 0, s);
  return p;
}
function build(p) {
  const W = Number(p.w) || 960, D = Number(p.d) || 660, T = 2.2, LIFT = 1.2, M = 5;
  const o = new THREE.Group(), edge = __tear(W, D, M, 61);
  // the body: the torn outline extruded (print mm → shape: x − W/2, D/2 − y; laid flat, it rises from y = LIFT)
  const sh = new THREE.Shape(edge.map(([x, y]) => new THREE.Vector2(x - W / 2, D / 2 - y)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: T, bevelEnabled: false, curveSegments: 1 }); g.rotateX(-Math.PI / 2);
  const body = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: BLACK, roughness: .97, metalness: 0, envMapIntensity: .6 }));
  body.position.y = LIFT; body.castShadow = true; body.receiveShadow = true; o.add(DS.named(body, 'board-card'));
  const m = DS.print(W, D, (c, w, h) => {
    c.save(); COL.path(c, edge); c.closePath(); c.clip();
    c.fillStyle = BLACK; c.fillRect(0, 0, w, h);
    const r = DS.rng(83);
    // the paper's mottle: big soft clouds a shade lighter and darker
    for (let i = 0; i < 70; i++) {
      const x = r() * w, y = r() * h, rad = 40 + r() * 120, g2 = c.createRadialGradient(x, y, 0, x, y, rad);
      g2.addColorStop(0, r() > .5 ? 'rgba(255,255,255,.022)' : 'rgba(0,0,0,.05)'); g2.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g2; c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    // its tooth: dense pale specks and short fibres, as black pastel paper shows under a lamp
    // (sized for the screen: at 1080p a millimetre is about one pixel, so finer specks average away to flat black)
    for (let i = 0; i < 90000; i++) { const s = .5 + r() * 1.1; c.fillStyle = r() > .45 ? `rgba(255,250,240,${.03 + r() * .05})` : `rgba(0,0,0,${.12 + r() * .16})`; c.fillRect(r() * w, r() * h, s, s * (.6 + r() * .8)); }
    c.lineWidth = .35;
    for (let i = 0; i < 4200; i++) { const x = r() * w, y = r() * h, a = r() * 6.283, l = 1.5 + r() * 4.5; c.strokeStyle = `rgba(255,250,240,${.04 + r() * .06})`; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a + .6) * l * .5, y + Math.sin(a + .6) * l * .5, x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
    // a little light from the lamp's side, the far corner a touch deeper
    const gl = c.createLinearGradient(0, 0, w, h); gl.addColorStop(0, 'rgba(255,255,255,.03)'); gl.addColorStop(1, 'rgba(0,0,0,.08)'); c.fillStyle = gl; c.fillRect(0, 0, w, h);
    c.restore();
    // the tear's rim: the paper's grey core, thin and uneven, and fibres standing off it
    COL.path(c, edge); c.closePath();
    c.strokeStyle = 'rgba(120,116,110,.6)'; c.lineWidth = 1.3; c.stroke();
    c.strokeStyle = 'rgba(176,170,160,.4)'; c.lineWidth = .5; c.stroke();
    for (let i = 0; i < edge.length; i += 2) {
      if (r() > .35) continue;
      const [x, y] = edge[i], [x2, y2] = edge[(i + 1) % edge.length], dx = x2 - x, dy = y2 - y, L = Math.hypot(dx, dy) || 1;
      const nx = dy / L, ny = -dx / L, l = .6 + r() * 1.8;   // outward
      c.strokeStyle = `rgba(120,116,110,${.25 + r() * .3})`; c.lineWidth = .2 + r() * .2;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + nx * l + (r() - .5), y + ny * l + (r() - .5)); c.stroke();
    }
  }, { ppu: 2.4, y: LIFT + T + .02, rough: .97 });
  m.renderOrder = 1; o.add(DS.named(m, 'board'));
  o.userData.k = { body, m };
  return o;
}
// channel wx: the card stretched across (1 as built), for a scene that needs more room left to right
function update(o, p, ch) {
  const k = o.userData.k; if (!k) return;
  const sx = Math.max(.5, Number(ch.wx ?? 1) || 1);
  k.body.scale.x = sx; k.m.scale.x = sx;
}
