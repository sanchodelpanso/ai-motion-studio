// Varden Freight v2's map, tier 1 (showcases/logistics/PLAN-v2.md, phase 1; the creator's concepts-v2/1-network.png).
// In km, x east, z south (north is -z), y up; the sea at y 0. The terrain is NOAA's real relief and sea floor, baked to
// textures by showcases/logistics/v2/terrain.py: the sea a navy plane; the land a plate PLATE km up, its relief
// exaggerated EX times, cut to the shore by a fine land mask, a pale wall along the shore down to the sea. The carrier's
// routes glow amber, light running along them (clock); trucks drive them; amber pins stand on the hubs. The month is
// the season: the light along the routes runs denser and brighter, and more trucks drive, as the month's volume rises
// (D.season, the year's peak in November); routes dim that do not carry the chosen cargo (cargo). D (routes, hubs, the
// terrain's extent, the season) is written by showcases/logistics/v2/stage.ts. Anchors: each hub (its pin's head).
// The other parts wait for the map's terrain before they load their own models (globalThis.__vfReady), so the map
// comes first on a slow line.
const D = /*D*/{"terrain":{"extent":[-1689.178,1511.37,-1168.86,1224.52],"height":[640,479],"hmax":2000},"hubs":{"savannah":{"at":[-457,542.1],"name":"Savannah","open":0,"port":true},"charleston":{"at":[-350.3,463.1],"name":"Charleston","open":0,"port":true},"atlanta":{"at":[-746.8,367.4],"name":"Atlanta","open":0,"port":false},"charlotte":{"at":[-440.1,200.4],"name":"Charlotte","open":0,"port":false},"norfolk":{"at":[-28.4,14.5],"name":"Norfolk","open":2,"port":true},"richmond":{"at":[-127.1,-53.4],"name":"Richmond","open":4,"port":false},"baltimore":{"at":[-48.9,-250.5],"name":"Baltimore","open":6,"port":true},"harrisburg":{"at":[-75.6,-361.8],"name":"Harrisburg","open":6,"port":false},"newark":{"at":[164.5,-410.8],"name":"Newark","open":4,"port":true},"brooklyn":{"at":[178.7,-409.7],"name":"Brooklyn","open":4,"port":false,"marker":false},"boston":{"at":[440.1,-595.6],"name":"Boston","open":8,"port":true}},"routes":[{"id":"sav-clt","pts":[[-457,542.1],[-464.1,545.5],[-426.7,489.8],[-391.2,434.1],[-391.2,400.8],[-447.2,334],[-440.1,267.2],[-440.1,200.4]],"open":0,"cargo":[true,true,false],"trucks":6},{"id":"chs-clt","pts":[[-350.3,463.1],[-353.8,462],[-369,434.1],[-391.2,400.8],[-447.2,334],[-440.1,267.2],[-440.1,200.4]],"open":0,"cargo":[true,false,false],"trucks":4},{"id":"atl-clt","pts":[[-746.8,367.4],[-666.8,311.7],[-569,239.3],[-497.9,217.1],[-440.1,200.4]],"open":0,"cargo":[true,true,false],"trucks":5},{"id":"sav-atl","pts":[[-457,542.1],[-480.1,534.3],[-577.9,489.8],[-678.3,463.1],[-729,400.8],[-746.8,367.4]],"open":0,"cargo":[true,false,false],"trucks":5},{"id":"orf-ric","pts":[[-28.4,14.5],[-35.6,0],[-66.7,-27.8],[-127.1,-53.4]],"open":2,"cargo":[true,true,false],"trucks":3},{"id":"clt-ric","pts":[[-440.1,200.4],[-391.2,155.8],[-337.8,103.5],[-266.7,100.2],[-213.4,77.9],[-160,33.4],[-124.5,-22.3],[-127.1,-53.4]],"open":2,"cargo":[true,true,false],"trucks":5},{"id":"ric-ewr","pts":[[-127.1,-53.4],[-128.9,-61.2],[-128.9,-144.7],[-106.7,-205.9],[-84.5,-228.2],[-57.8,-256],[-22.2,-283.9],[-7.6,-287.8],[35.6,-300.6],[71.1,-328.4],[111.1,-356.2],[142.2,-389.6],[164.5,-410.8]],"open":4,"cargo":[true,true,false],"trucks":8},{"id":"bal-hbg","pts":[[-48.9,-250.5],[-57.8,-256],[-57.8,-300.6],[-75.6,-361.8]],"open":6,"cargo":[false,false,true],"trucks":3},{"id":"hbg-ewr","pts":[[-75.6,-361.8],[-17.8,-389.6],[44.5,-400.8],[93.3,-403],[164.5,-410.8]],"open":6,"cargo":[true,false,true],"trucks":4},{"id":"ewr-bos","pts":[[164.5,-410.8],[177.8,-428.6],[191.1,-428.6],[208.9,-445.3],[248.9,-467.5],[275.6,-478.7],[346.7,-484.2],[391.2,-500.9],[407.2,-536.6],[422.3,-567.7],[440.1,-595.6]],"open":8,"cargo":[true,true,true],"trucks":6}],"stories":[[[-457,542.1],[-464.1,545.5],[-426.7,489.8],[-391.2,434.1],[-391.2,400.8],[-447.2,334],[-440.1,267.2],[-440.1,200.4],[-391.2,155.8],[-337.8,103.5],[-266.7,100.2],[-213.4,77.9],[-160,33.4],[-124.5,-22.3],[-127.1,-53.4],[-128.9,-61.2],[-128.9,-144.7],[-106.7,-205.9],[-84.5,-228.2],[-57.8,-256],[-22.2,-283.9],[-7.6,-287.8],[35.6,-300.6],[71.1,-328.4],[111.1,-356.2],[142.2,-389.6],[164.5,-410.8],[178.7,-409.7]],[[-746.8,367.4],[-666.8,311.7],[-569,239.3],[-497.9,217.1],[-440.1,200.4],[-391.2,155.8],[-337.8,103.5],[-266.7,100.2],[-213.4,77.9],[-160,33.4],[-124.5,-22.3],[-127.1,-53.4],[-128.9,-61.2],[-128.9,-144.7],[-106.7,-205.9],[-84.5,-228.2],[-57.8,-256],[-22.2,-283.9],[-7.6,-287.8],[35.6,-300.6],[71.1,-328.4],[111.1,-356.2],[142.2,-389.6],[164.5,-410.8],[177.8,-428.6],[191.1,-428.6],[208.9,-445.3],[248.9,-467.5],[275.6,-478.7],[346.7,-484.2],[391.2,-500.9],[407.2,-536.6],[422.3,-567.7],[440.1,-595.6]],[[-28.4,14.5],[-35.6,0],[-66.7,-27.8],[-127.1,-53.4],[-128.9,-61.2],[-128.9,-144.7],[-106.7,-205.9],[-84.5,-228.2],[-57.8,-256],[-48.9,-250.5],[-57.8,-256],[-57.8,-300.6],[-75.6,-361.8]]],"season":[0.81,0.75,0.87,0.92,0.97,1.01,0.99,1.02,1.05,1.15,1.28,1.19]}/*/D*/;
const PLATE = 3, EX = 9, LAP = 140;
// the board's assets (the export rewrites this to its own folder)
const ASSETS = '/scenes/assets/varden-freight/';

// a picture's pixels (a data texture's bytes as drawn: the height grid has no colour profile, so they pass unchanged)
function __pixels(tex) {
  const im = tex.image, c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
  return x.getImageData(0, 0, c.width, c.height).data;
}

// the shore as segments, by marching squares over the land's smooth field (its 127.5 line), each crossing placed where
// the field passes it along its cell's edge (a smooth curve, not steps), in the field's pixel space
function __shore(px, w, h) {
  const seg = [], V = (i, j) => px[(j * w + i) * 4], L = (i, j) => V(i, j) > 127.5 ? 1 : 0;
  const t = (a, b) => { const d = b - a; return Math.abs(d) < 1e-6 ? .5 : Math.max(0, Math.min(1, (127.5 - a) / d)); };
  for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) {
    const a = L(i, j), b = L(i + 1, j), c = L(i + 1, j + 1), d = L(i, j + 1), k = a | b << 1 | c << 2 | d << 3;
    if (k === 0 || k === 15) continue;
    const v00 = V(i, j), v10 = V(i + 1, j), v11 = V(i + 1, j + 1), v01 = V(i, j + 1);
    const T = [i + t(v00, v10), j], R = [i + 1, j + t(v10, v11)], B = [i + t(v01, v11), j + 1], Lf = [i, j + t(v00, v01)];
    const s = { 1: [Lf, T], 2: [T, R], 3: [Lf, R], 4: [R, B], 5: [Lf, T, R, B], 6: [T, B], 7: [Lf, B], 8: [B, Lf], 9: [B, T], 10: [T, R, B, Lf], 11: [B, R], 12: [R, Lf], 13: [R, T], 14: [T, Lf] }[k];
    for (let q = 0; q < s.length; q += 2) seg.push(s[q][0] + .5, s[q][1] + .5, s[q + 1][0] + .5, s[q + 1][1] + .5);
  }
  return seg;
}

function build(p, x) {
  const g = new THREE.Group(), anchors = {};
  g.userData.anchors = anchors;
  if (!D) return g;
  const [x0, x1, z0, z1] = D.terrain.extent, W = x1 - x0, H = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  // the sea: its depths baked; beyond the data, plain deep navy
  const far_ = new THREE.Mesh(new THREE.PlaneGeometry(W * 6, H * 6).rotateX(-Math.PI / 2), baked(null, { color: P.deep }));
  far_.position.set(cx, -.2, cz); g.add(far_);
  const seaTex = MODELS.texture(ASSETS + 'terrain/sea.jpg');
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(W, H).rotateX(-Math.PI / 2), baked(null, { color: P.deep }));
  sea.position.set(cx, 0, cz); sea.userData.noPick = true; g.add(named(sea, 'sea'));
  seaTex.then(t => { sea.material = baked(t); });
  const S = g.userData.state = { routes: [], trucks: [], ready: false };
  let ready_; globalThis.__vfReady = new Promise(r => { ready_ = r; });
  // the land, its shore and what stands on it, once the relief has loaded
  MODELS.track(Promise.all([MODELS.texture(ASSETS + 'terrain/land.jpg'), MODELS.texture(ASSETS + 'terrain/mask.png'), MODELS.texture(ASSETS + 'terrain/height.png')]).then(([tl, tm, th]) => {
    const [nw, nh] = D.terrain.height, hp = __pixels(th), hmax = D.terrain.hmax;
    const hAt = new Float32Array(nw * nh);
    for (let i = 0; i < nw * nh; i++) hAt[i] = hp[i * 4 + 2] > 127 ? ((hp[i * 4] << 8) | hp[i * 4 + 1]) / 65535 * hmax : 0;
    const geo = new THREE.PlaneGeometry(W, H, nw - 1, nh - 1).rotateX(-Math.PI / 2).translate(cx, 0, cz), pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setY(i, PLATE + hAt[i] / 1000 * EX);
    geo.computeBoundingSphere();
    tm.colorSpace = THREE.NoColorSpace; tm.magFilter = THREE.LinearFilter; tm.minFilter = THREE.LinearMipmapLinearFilter;
    const land = named(new THREE.Mesh(geo, baked(tl, { alphaMap: tm, alphaTest: .5 })), 'land');
    g.add(land);
    // the surface's height at a point of the map (km): bilinear over the grid
    const surf = (px_, pz_) => {
      const u = Math.max(0, Math.min(nw - 1.001, (px_ - x0) / W * (nw - 1))), v = Math.max(0, Math.min(nh - 1.001, (pz_ - z0) / H * (nh - 1)));
      const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, A = hAt[j * nw + i], B = hAt[j * nw + i + 1], C = hAt[(j + 1) * nw + i], E = hAt[(j + 1) * nw + i + 1];
      return PLATE + ((A * (1 - fu) + B * fu) * (1 - fv) + (C * (1 - fu) + E * fu) * fv) / 1000 * EX;
    };
    S.surf = surf;
    // the shore's wall: the land's raised edge, slate falling to navy where it meets the sea
    const mp = __pixels(tm), mw = tm.image.width, mh = tm.image.height, sg = __shore(mp, mw, mh);
    const wp = new Float32Array(sg.length / 4 * 18), wc = new Float32Array(sg.length / 4 * 18), top = new THREE.Color('#4A5466'), bot = new THREE.Color('#1C2733');
    let n = 0;
    const put = (X, Y, Z, c) => { wp[n] = X; wp[n + 1] = Y; wp[n + 2] = Z; wc[n] = c.r; wc[n + 1] = c.g; wc[n + 2] = c.b; n += 3; };
    for (let q = 0; q < sg.length; q += 4) {
      const ax = x0 + sg[q] / mw * W, az = z0 + sg[q + 1] / mh * H, bx = x0 + sg[q + 2] / mw * W, bz = z0 + sg[q + 3] / mh * H;
      put(ax, 0, az, bot); put(bx, 0, bz, bot); put(bx, PLATE, bz, top); put(ax, 0, az, bot); put(bx, PLATE, bz, top); put(ax, PLATE, az, top);
    }
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.BufferAttribute(wp, 3)); wg.setAttribute('color', new THREE.BufferAttribute(wc, 3));
    const wm = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false });
    g.add(named(new THREE.Mesh(wg, wm), 'shore'));
    // what marks the network (routes, trucks, markers): gone as the camera comes down to a hub's diorama
    const over = named(new THREE.Group(), 'overlay'); g.add(over);
    tier(over, 'far', 230, 480);
    globalThis.__vfSurf = surf;
    // the routes: glowing tubes a little above the ground, light running along them; trucks on them
    for (const r of D.routes) {
      const pts = r.pts.map(([px_, pz_]) => [px_, surf(px_, pz_) + 1.6, pz_]);
      const m = route(pts, 2.5, { spacing: 170, speed: 80 });
      m.userData.info = r; over.add(m); S.routes.push(m);
      // closer in (the region, a case study), a thinner twin: a 5 km wide tube read as a road there
      const thin = route(pts, .8, { spacing: 120, speed: 80, core: .95 });
      thin.userData.info = r; over.add(thin); S.routes.push(thin);
      tier(m, 'far', 1800, 2600); tier(thin, 'near', 1800, 2600);
      // a truck on the longer routes, a second one each way in the busy months (the concept shows a handful, not a stream)
      const nt = m.userData.route.len > 300 ? 2 : m.userData.route.len > 120 ? 1 : 0;
      for (let k = 0; k < nt; k++) {
        const t = fixed(truck(58), 3420); t.userData.on = { m, at: ((r.id.length * .37) + k * .5) % 1, dir: k ? -1 : 1, busy: k > 0 || m.userData.route.len < 300 };
        over.add(t); S.trucks.push(t);
      }
    }
    // the hubs' markers, each on a soft amber disc the routes run into; the routes that end at each (to dim it with them)
    S.hubs = [];
    for (const [id, h] of Object.entries(D.hubs)) {
      const y = surf(h.at[0], h.at[1]);
      anchors[id] = [h.at[0], y, h.at[1]];   // the marker's tip: its name is set beside its head by the pin's offset
      if (h.marker === false) continue;
      const pn = named(marker(30), 'hub-' + id), hl = halo(17);
      pn.position.set(h.at[0], y, h.at[1]); hl.position.set(h.at[0], y + 1.7, h.at[1]); pn.userData.hub = h; over.add(hl, pn);
      const near = (q) => Math.hypot(q[0] - h.at[0], q[1] - h.at[1]) < 40;
      S.hubs.push({ pn, hl, routes: S.routes.filter(m => near(m.userData.info.pts[0]) || near(m.userData.info.pts[m.userData.info.pts.length - 1])) });
    }
    // the case studies: each path a thicker route, lit as far as its shipment has come; the shipment a truck on a disc
    S.stories = (D.stories || []).map(pts => {
      const m = route(pts.map(([px_, pz_]) => [px_, surf(px_, pz_) + 2.2, pz_]), 1.9, { spacing: 110, speed: 110, core: 1.2 });
      // the way still to go: a quiet amber (not grey), so the whole journey reads from its first stop
      m.userData.route.mat.uniforms.uOff.value = new THREE.Color('#D49A4A');
      m.visible = false; over.add(m); return m;
    });
    S.ship = new THREE.Group();
    const st = truck(64), sh = halo(22); sh.position.y = -.4; S.ship.add(sh, st); S.ship.visible = false; over.add(fixed(S.ship, 3420));
    anchors.ship = [0, 0, 0];
    S.ready = true;
    ready_();
  }));
  return g;
}

function update(g, p, ch, x) {
  const S = g.userData.state;
  if (!S || !S.ready) return;
  const clock = ch.clock ?? 0, month = Math.round((ch.month ?? 1) * 11), cargo = Math.round((ch.cargo ?? 0) * 3), tm = clock * LAP;
  // a lane not open that month or not carrying the cargo: a thin grey at 45%, out of the glow
  // a case study shown: its path lit to where its shipment is, the network's other lanes grey
  const story = Math.round((ch.story ?? 0) * 3), u = Math.max(0, Math.min(1, ch.ship ?? 0));
  const lit_ = (m) => { const r = m.userData.info; return !story && (cargo === 0 || r.cargo[cargo - 1]); };
  // the month's volume against the year's mean: the light along the routes denser and brighter in the busy months
  const vol = (D.season || [])[month] ?? 1;
  (S.stories || []).forEach((m, i) => { const on = story === i + 1; m.visible = on; if (on) { const un = m.userData.route.mat.uniforms; un.uTime.value = tm; un.uCut.value = Math.max(.002, u); } });
  if (S.ship) {
    S.ship.visible = !!story && !!S.stories[story - 1];
    if (S.ship.visible) {
      const c = S.stories[story - 1].userData.route.curve, p = c.getPointAt(Math.min(.9999, u)), tg = c.getTangentAt(Math.min(.9999, Math.max(.0001, u)));
      S.ship.position.set(p.x, p.y - 1.2, p.z); S.ship.children[1].rotation.y = Math.atan2(-tg.z, tg.x);
      const a = g.userData.anchors.ship; a[0] = p.x; a[1] = p.y + 2; a[2] = p.z;
    }
  }
  for (const m of S.routes) {
    const on = lit_(m), u = m.userData.route.mat.uniforms; u.uTime.value = tm; u.uDim.value = on ? 0 : 1;
    m.userData.sp0 ??= u.uSpacing.value; u.uSpacing.value = m.userData.sp0 / Math.pow(vol, 2.2);
    m.userData.b0 ??= u.uBase.value.clone(); u.uBase.value.copy(m.userData.b0).multiplyScalar(.82 + .2 * vol);
    if (on) m.layers.enable(GLOW); else m.layers.disable(GLOW);
  }
  // a hub with no lane lit: its marker slate at 60%, no disc
  for (const hb of S.hubs ?? []) {
    const on = !!story || hb.routes.some(lit_), mt = hb.pn.material, marks = (ch.marks ?? 1) > .5;
    hb.pn.visible = marks;
    mt.color.set(on ? '#FFFFFF' : '#8C96A4'); mt.transparent = true; mt.opacity = on ? 1 : .6; hb.hl.visible = on && marks;
  }
  const v = new THREE.Vector3(), tng = new THREE.Vector3();
  for (const t of S.trucks) {
    const o = t.userData.on, r = o.m.userData.info, on = !story && (cargo === 0 || r.cargo[cargo - 1]) && (!o.busy || vol > .97);
    t.visible = on;
    if (!on) continue;
    // 26 km a second of the round, a whole number of laps a round so the round closes
    const L = o.m.userData.route.len, laps = Math.max(1, Math.round(LAP * 26 / L)), s = ((o.at + o.dir * clock * laps) % 1 + 1) % 1, curve = o.m.userData.route.curve;
    curve.getPointAt(s, v); curve.getTangentAt(s, tng);
    t.position.set(v.x, v.y + .6, v.z);
    t.rotation.y = Math.atan2(-tng.z * o.dir, tng.x * o.dir);
  }
}
