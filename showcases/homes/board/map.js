// ==== 03 MOVE (showcases/homes/PLAN.md): the region round the factory as a paper map printed on the sheet (baked by
// showcases/homes/board/map.py), and over it what the client chooses: a site (four of them), the legal route for a wide
// load in terracotta and the shortest one dashed, with what stops a 14 ft wide, 14 ft 4 in high load on it (a low
// bridge, a weight-limited bridge, a grade, a tunnel) flagged where it is; the convoy (an escort, the load, an escort)
// driving the route, halted at the flag on the shortcut; the route's card (miles, hours, escorts, when it may travel).
// In cm; the drawing lies at LAYOUT.move on the sheet. Everything here faces the camera, as a map printed on the sheet.
// Channels: site (0 → 1 over four sites), route (0 legal, 1 shortest), hl, clock.
// Anchors: factory, site, conflict.
const O = LAYOUT.panels.move;
const MAP = { lat: [38.25, 42.55], lon: [-80.7, -73.45], lat0: 40.4, w: 2800, h: 2181, size: 6500 };
const MK = MAP.w / ((MAP.lon[1] - MAP.lon[0]) * Math.cos(MAP.lat0 * Math.PI / 180)), MS = MAP.size / MAP.w;
// the sites: their routes (lat, lon) from the factory, where the shortcut fails and why, the card's figures
const FACTORY_LL = [40.92, -77.05];
const SITES = [
  { name: 'Lake Harmony, PA', at: [41.05, -75.60],
    legal: [[40.92, -77.05], [40.96, -76.88], [41.01, -76.85], [41.00, -76.45], [41.00, -75.98], [41.06, -75.78], [41.05, -75.60]],
    short: [[40.92, -77.05], [40.96, -76.88], [40.85, -76.45], [40.82, -75.98], [40.87, -75.73], [41.00, -75.65], [41.05, -75.60]],
    stop: 4, why: 'LOW RAIL BRIDGE, JIM THORPE · 12′-8″ CLEAR · LOAD 14′-4″', miles: [118, 97], hours: ['2 H 50', '2 H 20'], note: 'Daylight only' },
  { name: 'Phoenicia, NY', at: [42.08, -74.31],
    legal: [[40.92, -77.05], [40.96, -76.88], [41.01, -76.85], [41.00, -76.45], [41.00, -75.98], [41.24, -75.85], [41.41, -75.66], [41.32, -74.80], [41.45, -74.42], [41.50, -74.03], [41.75, -74.09], [41.93, -74.00], [42.00, -74.15], [42.08, -74.31]],
    short: [[40.92, -77.05], [40.96, -76.88], [41.01, -76.85], [41.00, -76.45], [41.00, -75.98], [41.24, -75.85], [41.41, -75.66], [41.58, -75.26], [41.61, -75.06], [41.80, -74.75], [41.98, -74.55], [42.08, -74.31]],
    stop: 9, why: 'RIVER BRIDGE, NARROWSBURG · 20 T LIMIT · LOAD 38 T', miles: [246, 214], hours: ['5 H 40', '5 H 05'], note: 'Daylight only · NY permit' },
  { name: 'Luray, VA', at: [38.67, -78.46],
    legal: [[40.92, -77.05], [40.80, -76.86], [40.29, -76.88], [40.20, -77.19], [39.94, -77.66], [39.64, -77.72], [39.46, -77.96], [39.19, -78.16], [38.99, -78.36], [38.65, -78.67], [38.67, -78.46]],
    short: [[40.92, -77.05], [40.60, -77.57], [40.25, -77.75], [39.70, -78.18], [39.19, -78.16], [38.92, -78.19], [38.67, -78.46]],
    stop: 3, why: 'SIDELING HILL GRADE · 9% · OVER THE 6% LIMIT', miles: [238, 205], hours: ['5 H 15', '4 H 50'], note: 'Daylight only · VA permit' },
  { name: 'St. Michaels, MD', at: [38.785, -76.22],
    legal: [[40.92, -77.05], [40.80, -76.86], [40.29, -76.88], [39.96, -76.73], [39.72, -76.68], [39.36, -76.64], [39.22, -76.70], [39.00, -76.62], [38.98, -76.49], [38.99, -76.38], [38.95, -76.25], [38.77, -76.08], [38.785, -76.22]],
    short: [[40.92, -77.05], [40.80, -76.86], [40.29, -76.88], [39.96, -76.73], [39.72, -76.68], [39.30, -76.61], [39.255, -76.58], [39.00, -76.55], [38.98, -76.49], [38.99, -76.38], [38.95, -76.25], [38.77, -76.08], [38.785, -76.22]],
    stop: 6, why: 'HARBOR TUNNEL · 13′-6″ CLEAR · NO WIDE LOADS', miles: [206, 196], hours: ['4 H 45', '4 H 25'], note: 'Bay Bridge Mon–Thu, 9 am–2 pm' },
];

function build(p) {
  const root = new THREE.Group(), g = new THREE.Group(), A = {}, S = { last: '', site: -1, route: -1 };
  root.userData.anchors = A; root.userData.state = S; g.position.set(O[0], 0, O[1]); root.add(g); S.g = g; stageOf(g, O[0], O[1]);
  // the map's top left on the paper, and a point of the map (lat, lon) in the world (on the map's plane, toward the camera)
  const tl = onSheet(-MAP.size / 2, -MAP.size * MAP.h / MAP.w / 2); S.tl = [tl[0], 0, tl[1]];
  S.at = (lat, lon, lift = 0) => { const x = (lon - MAP.lon[0]) * Math.cos(MAP.lat0 * Math.PI / 180) * MK * MS, y = (MAP.lat[1] - lat) * MK * MS, q = faceAt(S.tl, x, -y); return [q[0] + TOWARD.x * lift, q[1] + TOWARD.y * lift, q[2] + TOWARD.z * lift]; };
  // the map itself, printed on the sheet (drawn under everything of the drawing, never hidden by the paper)
  const sm = new THREE.SpriteMaterial({ color: '#ffffff', transparent: false, depthTest: false, depthWrite: false, toneMapped: false });
  const map = new THREE.Sprite(sm); map.center.set(0, 1); map.scale.set(MAP.size, MAP.size * MAP.h / MAP.w, 1); map.position.set(...S.tl); map.renderOrder = 1;
  map.userData.noInk = true; map.userData.noAO = true; map.userData.flat = true; g.add(map);
  { const W = MAP.size, H = MAP.size * MAP.h / MAP.w, box = (o) => { const c = [[-o, o], [W + o, o], [W + o, -H - o], [-o, -H - o]].map(([u, v]) => faceAt(S.tl, u, v)); return [c[0], c[1], c[1], c[2], c[2], c[3], c[3], c[0]]; };
    for (const [o, w, op] of [[0, 1.4, .8], [46, .7, .55]]) { const l = solidLines(box(o), { col: P.line, w, opacity: op }); l.material.depthTest = false; l.renderOrder = 2; l.userData.noInk = true; g.add(l); } }
  MODELS.texture(ASSETS + 'map/map.jpg').then(t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; sm.map = t; sm.needsUpdate = true; });
  // the routes (written when the choice changes), the flag, the convoy, the site's ring
  const over = (l, ord) => { l.material.depthTest = false; l.renderOrder = ord; g.add(l); return l; };
  S.legal = over(solidLines([[0, 0, 0], [0, 1, 0]], { col: P.terra, w: 3.2, opacity: .95 }), 4);
  S.short = over(dotted([[0, 0, 0], [0, 1, 0]], { col: P.line, w: 2.4, dash: 40, gap: 30, opacity: .9 }), 4);
  S.dot = (col, r) => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d'); c.fillStyle = col; c.beginPath(); c.arc(32, 32, 24, 0, 7); c.fill(); c.lineWidth = 6; c.strokeStyle = '#f6f4ef'; c.stroke(); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, depthWrite: false, toneMapped: false })); s.scale.set(r, r, 1); s.renderOrder = 6; s.userData.noInk = true; s.userData.flat = true; g.add(s); return s; };
  S.convoy = [S.dot('#3a3530', 52), S.dot(P.terra, 78), S.dot('#3a3530', 52)];
  S.ring = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'); c.lineWidth = 8; c.strokeStyle = P.terra; c.beginPath(); c.arc(64, 64, 52, 0, 7); c.stroke(); c.lineWidth = 3; c.beginPath(); c.arc(64, 64, 34, 0, 7); c.stroke(); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, depthWrite: false, toneMapped: false })); s.scale.set(150, 150, 1); s.renderOrder = 5; s.userData.noInk = true; s.userData.flat = true; g.add(s); return s; })();
  S.flag = null; S.card = null;
  return root;
}

function update(root, p, ch) {
  const S = root.userData.state, A = root.userData.anchors; if (!S) return;
  const g = S.g, si = Math.round(stopOf(ch.site, 4)), ri = Math.round(stopOf(ch.route, 2)), site = SITES[si];
  const W = (q) => [O[0] + q[0], q[1], O[1] + q[2]];
  // ---- a new choice: the routes drawn again, the flag and the card written again
  if (si !== S.site || ri !== S.route) {
    S.site = si; S.route = ri;
    const pts = (list) => { const out = []; const P3 = list.map(([la, lo]) => S.at(la, lo, 20)); for (let i = 1; i < P3.length; i++) out.push(P3[i - 1], P3[i]); return out.flat(); };
    S.legal.geometry.setPositions(pts(site.legal)); S.legal.material.opacity = ri ? .35 : .95;
    S.short.visible = !!ri; if (ri) { S.short.geometry.dispose(); S.short.geometry = new LINES.LineSegmentsGeometry(); S.short.geometry.setPositions(pts(site.short)); S.short.computeLineDistances(); }
    // the path the convoy drives: the legal route, or the shortcut up to its flag
    const path = (ri ? site.short.slice(0, site.stop + 1) : site.legal).map(([la, lo]) => new THREE.Vector3(...S.at(la, lo, 30)));
    S.path = new THREE.CatmullRomCurve3(path, false, 'centripetal', .2); S.pathLen = S.path.getLength();
    const ring = S.at(site.at[0], site.at[1], 40); S.ring.position.set(...ring);
    if (S.flag) g.remove(S.flag); S.flag = null;
    if (ri) {
      const [la, lo] = site.short[site.stop], q = S.at(la, lo, 60);
      S.flag = lettering([{ text: `✕  ${site.why}`, px: 13, weight: 700, col: P.terra, track: .08 }], { scale: 5, base: 'bottom', depthTest: false, order: 9 });
      // a paper plate ruled in terracotta behind the words, as a drawing's warning note
      const cv = S.flag.material.map.image, c = cv.getContext('2d'); c.globalCompositeOperation = 'destination-over'; c.fillStyle = 'rgba(249,247,241,.97)'; c.fillRect(0, 0, cv.width, cv.height); c.globalCompositeOperation = 'source-over'; c.strokeStyle = P.terra; c.lineWidth = 3; c.strokeRect(1.5, 1.5, cv.width - 3, cv.height - 3); S.flag.material.map.needsUpdate = true;
      // (over its point, or under it near the map's top, where the tour's pill and the sheet's edge are)
      S.flag.position.set(q[0], q[1], q[2]); S.flag.center.set(.5, la > 41.3 ? 1.5 : -.35); g.add(S.flag);
      S.conflict = q;
    } else S.conflict = null;
    if (S.card) g.remove(S.card);
    const c0 = S.at(40.88, -80.6, 30);
    S.card = lettering([
      { text: `FACTORY → ${site.name.toUpperCase()}`, px: 15, weight: 700, col: P.terra, track: .16 },
      { text: `${site.miles[ri]} miles · ${site.hours[ri].toLowerCase().replace(' h ', ' h ')} on the road · two escorts`, px: 17, weight: 400, col: P.ink },
      { text: ri ? 'Not allowed: the load does not fit this road' : `${site.note} · route cleared for 14′-4″`, px: 15, weight: ri ? 700 : 400, col: ri ? P.terra : '#4a453f' },
    ], { scale: 5.4, depthTest: false, order: 9 });
    { const cv = S.card.material.map.image, c = cv.getContext('2d'); c.globalCompositeOperation = 'destination-over'; c.fillStyle = 'rgba(246,244,239,.94)'; c.fillRect(0, 0, cv.width, cv.height); c.globalCompositeOperation = 'source-over'; c.strokeStyle = 'rgba(47,43,39,.55)'; c.lineWidth = 2; c.strokeRect(1, 1, cv.width - 2, cv.height - 2); S.card.material.map.needsUpdate = true; }
    S.card.position.set(...c0); g.add(S.card);
  }
  // ---- the convoy on the clock: an escort ahead, the load, an escort behind; on the shortcut it stops at the flag
  const t = unsmooth(ch.clock ?? 0) * 600, cyc = 16, u0 = (t % cyc) / cyc;
  const along = S.route ? Math.min(1, u0 * 1.25) : u0;
  const halted = S.route && u0 * 1.25 >= 1;
  [.03, 0, -.03].forEach((off, i) => { const q = S.path.getPointAt(Math.max(0, Math.min(1, along + off))); S.convoy[i].position.copy(q); S.convoy[i].visible = !(halted && i === 1 && Math.sin(t * 8) < 0); });
  // ---- anchors (world)
  A.factory = W(S.at(...FACTORY_LL, 30)); A.site = W(S.at(...site.at, 30)); A.conflict = S.conflict ? W(S.conflict) : null;
}
