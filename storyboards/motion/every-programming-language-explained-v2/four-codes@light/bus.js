// An 8-bit data bus on the board: lanes copper traces along a path [[x, z], …], leaving its start gap0 apart (a
// module's header, on plated pads) and closing in to gap apart as real boards do it, every line parallel: each lane
// jogs in at 45 degrees in turn, the innermost first, from taper units along; rounded where it bends, a fine bright
// line along each trace's crown; ending on a row of processor pins (pins no: the processor has its own).
// The bits run down the lanes as small, quick points of light, one for every 1 (a 0 is no light at all): bytes, one
// character a lane, cycled, speed units a second, bitLen apart. Over the last wave units before the pins each 1 rises
// into a bright bar amp tall, glowing a little on the board, and shrinks away into its pin; the processor's grey leg
// it lands on flashes orange as it arrives. Time is told from the pins: every bus given the same ref delivers the same
// bit to its pins at the same moment, however long its path. front and tail (0 → 1 along the path) are where the
// stream has reached and where it has left: driven over the path's length at speed, the first bits after the start
// make the front and the last before the end its tail, each lane's own, so neither is ever a straight line. go carries
// one byte (packet) as a wavefront instead (0 the start, 1 the pins; outside, none): its ones lit.
function glowTexture(key, hot) {
  return surface(16, 16, key, (c, w, d) => {
    const gr = c.createRadialGradient(w / 2, d / 2, 0, w / 2, d / 2, w / 2);
    if (hot) { gr.addColorStop(0, 'rgba(255,246,228,1)'); gr.addColorStop(.18, 'rgba(255,214,150,.95)'); gr.addColorStop(.42, 'rgba(255,150,60,.32)'); gr.addColorStop(1, 'rgba(255,110,30,0)'); }
    else { gr.addColorStop(0, 'rgba(255,190,110,.7)'); gr.addColorStop(.35, 'rgba(255,150,60,.26)'); gr.addColorStop(1, 'rgba(255,120,30,0)'); }
    c.fillStyle = gr; c.fillRect(0, 0, w, d);
  }, 8).material.map;
}
function flatTexture(key, bar) {
  return surface(64, 64, key, (c, w, d) => {
    c.clearRect(0, 0, w, d);
    const gr = c.createRadialGradient(w / 2, d / 2, w * .3, w / 2, d / 2, w * .5);
    gr.addColorStop(0, 'rgba(255,170,60,.35)'); gr.addColorStop(1, 'rgba(255,170,60,0)');
    c.fillStyle = gr; c.fillRect(0, 0, w, d);
    c.beginPath();
    if (bar && c.roundRect) c.roundRect(w * .14, d * .14, w * .72, d * .72, w * .14); else c.arc(w / 2, d / 2, w * .34, 0, Math.PI * 2);
    c.fillStyle = '#ffb23e'; c.fill(); c.lineWidth = w * .09; c.strokeStyle = '#3a3026'; c.stroke();
  }, 8).material.map;
}
const flatMat = map => new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, toneMapped: false });
const additive = map => new THREE.MeshBasicMaterial({ map, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false });
function smoothGeo(g, crease) {
  const geo = g.index ? g.toNonIndexed() : g, pos = geo.attributes.position, n = pos.count, cosC = Math.cos(crease), fn = new Float32Array(n * 3), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < n; i += 3) { a.fromBufferAttribute(pos, i); b.fromBufferAttribute(pos, i + 1); c.fromBufferAttribute(pos, i + 2); b.sub(a); c.sub(a); b.cross(c).normalize(); for (let k = 0; k < 3; k++) fn.set([b.x, b.y, b.z], (i + k) * 3); }
  const key = i => `${Math.round(pos.getX(i) * 400)},${Math.round(pos.getY(i) * 400)},${Math.round(pos.getZ(i) * 400)}`, at = new Map();
  for (let i = 0; i < n; i++) { const k = key(i); if (!at.has(k)) at.set(k, []); at.get(k).push(i); }
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { let x = 0, y = 0, z = 0; for (const j of at.get(key(i))) { if (fn[i * 3] * fn[j * 3] + fn[i * 3 + 1] * fn[j * 3 + 1] + fn[i * 3 + 2] * fn[j * 3 + 2] >= cosC) { x += fn[j * 3]; y += fn[j * 3 + 1]; z += fn[j * 3 + 2]; } } const l = Math.hypot(x, y, z) || 1; out.set([x / l, y / l, z / l], i * 3); }
  geo.setAttribute('normal', new THREE.BufferAttribute(out, 3)); return geo;
}
// A path made octilinear: its runs grouped by direction rounded to 45 degrees, each group one straight line, corners
// where neighbouring lines meet, so a curve becomes straight run, 45-degree jog, straight run.
function octi(P) {
  if (P.length < 3) return P;
  const E = Math.PI / 4, raw = [];
  for (let i = 1; i < P.length; i++) {
    const dx = P[i][0] - P[i - 1][0], dz = P[i][1] - P[i - 1][1], len = Math.hypot(dx, dz);
    if (len < 1e-6) continue;
    raw.push({ q: ((Math.round(Math.atan2(dz, dx) / E) % 8) + 8) % 8, a: P[i - 1], b: P[i], len });
  }
  const merge = L => { const o = []; for (const r of L) { const t = o[o.length - 1]; if (t && t.q === r.q) { t.b = r.b; t.len += r.len; } else o.push({ ...r }); } return o; };
  let G = merge(raw);
  for (let pass = 0; pass < 4; pass++) {
    const tot = G.reduce((a, r) => a + r.len, 0), tol = Math.min(1.5, tot * .04);
    const keep = G.filter((r, i) => i === 0 || i === G.length - 1 || r.len >= tol);
    if (keep.length === G.length) break;
    G = merge(keep);
  }
  if (G.length < 2) return [P[0], P[P.length - 1]];
  const line = (r, i) => { const pt = i === 0 ? P[0] : i === G.length - 1 ? P[P.length - 1] : [(r.a[0] + r.b[0]) / 2, (r.a[1] + r.b[1]) / 2]; return [pt, [Math.cos(r.q * E), Math.sin(r.q * E)]]; };
  const out = [P[0]];
  for (let i = 0; i < G.length - 1; i++) {
    const [p1, d1] = line(G[i], i), [p2, d2] = line(G[i + 1], i + 1), det = d1[0] * d2[1] - d1[1] * d2[0];
    if (Math.abs(det) < 1e-6) { out.push(G[i].b); continue; }
    const t = ((p2[0] - p1[0]) * d2[1] - (p2[1] - p1[1]) * d2[0]) / det, X = [p1[0] + d1[0] * t, p1[1] + d1[1] * t];
    out.push(Math.hypot(X[0] - G[i].b[0], X[1] - G[i].b[1]) > Math.max(6, G[i].len + G[i + 1].len) ? G[i].b : X);
  }
  out.push(P[P.length - 1]);
  return out;
}
function build(p) {
  const g = new THREE.Group(), lanes = Math.max(1, Math.round(Number(p.lanes) || 8)), gap = Number(p.gap) || 1.6, y = .3;
  const gap0 = Number(p.gap0) || gap, taper = Number(p.taper) || 0;
  const pts = octi((p.pts || [[0, 0], [60, 0]]).map(q => [Number(q[0]), Number(q[1])]));
  const lane = k => {
    const at = (i, o) => {
      const v = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
      let mx = -dz / l, mz = dx / l;
      if (i > 0 && i < pts.length - 1) {
        const d0 = [v[0] - a[0], v[1] - a[1]], d1 = [b[0] - v[0], b[1] - v[1]], l0 = Math.hypot(...d0) || 1, l1 = Math.hypot(...d1) || 1;
        const n0 = [-d0[1] / l0, d0[0] / l0], n1 = [-d1[1] / l1, d1[0] / l1], nx = n0[0] + n1[0], nz = n0[1] + n1[1], nl = Math.hypot(nx, nz) || 1, cos = (nx * n0[0] + nz * n0[1]) / nl;
        mx = nx / nl / Math.max(.4, cos); mz = nz / nl / Math.max(.4, cos);
      }
      return [v[0] + mx * o, v[1] + mz * o];
    };
    const o1 = k * gap, o0 = k * gap0, q = pts.map((_, i) => at(i, o1));
    if (taper > 0 && Math.abs(o0 - o1) > 1e-6) {
      const [ax, az] = pts[0], [bx, bz] = pts[1], L0 = Math.hypot(bx - ax, bz - az) || 1, ux = (bx - ax) / L0, uz = (bz - az) / L0, nx = -uz, nz = ux;
      const d = Math.abs(o0 - o1), s0 = Math.min(L0 - d - .5, taper + (Math.abs(k) - .5) * 1.4);
      q.splice(0, 1, [ax + nx * o0, az + nz * o0], [ax + ux * s0 + nx * o0, az + uz * s0 + nz * o0], [ax + ux * (s0 + d) + nx * o1, az + uz * (s0 + d) + nz * o1]);
    }
    const len = [0]; for (let i = 1; i < q.length; i++) len.push(len[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
    return { q, at: len, L: len[len.length - 1] || 1 };
  };
  const paths = Array.from({ length: lanes }, (_, k) => lane(k - (lanes - 1) / 2));
  // the copper: each lane's runs, a rounded joint at every bend, a fine bright crown along it, a plated pad at its start
  const w = Math.max(.25, gap * .34), unit = new THREE.BoxGeometry(1, 1, 1), disc = new THREE.CylinderGeometry(.5, .5, 1, 20);
  const copper = new THREE.MeshStandardMaterial({ color: new THREE.Color('#7f858d'), metalness: .55, roughness: .4 });
  const crown = new THREE.MeshStandardMaterial({ color: new THREE.Color('#b0b6bd'), metalness: .78, roughness: .26 });
  const padM = new THREE.MeshStandardMaterial({ color: new THREE.Color('#a3a9b1'), metalness: .82, roughness: .3 });
  const runs = [], bends = [], pads = [];
  for (const path of paths) {
    for (let i = 1; i < path.q.length; i++) runs.push([path.q[i - 1], path.q[i]]);
    for (let i = 1; i < path.q.length - 1; i++) bends.push(path.q[i]);
    pads.push(path.q[0]);
  }
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();
  const layIn = (mat, n, fill) => { const im = new THREE.InstancedMesh(unit, mat, Math.max(1, n)); fill(im); im.instanceMatrix.needsUpdate = true; im.userData.flat = true; g.add(im); return im; };
  layIn(copper, runs.length, im => runs.forEach(([[ax, az], [bx, bz]], i) => { q4.setFromAxisAngle(up, -Math.atan2(bz - az, bx - ax)); im.setMatrixAt(i, m4.compose(v3.set((ax + bx) / 2, y - .1, (az + bz) / 2), q4, s3.set(Math.hypot(bx - ax, bz - az), .12, w))); }));
  layIn(crown, runs.length, im => runs.forEach(([[ax, az], [bx, bz]], i) => { q4.setFromAxisAngle(up, -Math.atan2(bz - az, bx - ax)); im.setMatrixAt(i, m4.compose(v3.set((ax + bx) / 2, y - .03, (az + bz) / 2), q4, s3.set(Math.hypot(bx - ax, bz - az), .02, w * .26))); }));
  const bendM = new THREE.InstancedMesh(disc, copper, Math.max(1, bends.length));
  bends.forEach(([x, z], i) => bendM.setMatrixAt(i, m4.compose(v3.set(x, y - .1, z), q4.identity(), s3.set(w, .12, w)))); bendM.count = bends.length; bendM.instanceMatrix.needsUpdate = true; bendM.userData.flat = true; g.add(bendM);
  const padI = new THREE.InstancedMesh(disc, padM, pads.length);
  pads.forEach(([x, z], i) => padI.setMatrixAt(i, m4.compose(v3.set(x, y - .08, z), q4.identity(), s3.set(w * 2.6, .14, w * 2.6)))); padI.instanceMatrix.needsUpdate = true; padI.userData.flat = true; g.add(padI);
  if (p.pins !== 'no') for (const path of paths) {
    const n = path.q.length, [ax, az] = path.q[n - 2], [bx, bz] = path.q[n - 1], l = Math.hypot(bx - ax, bz - az) || 1;
    const pin = rbox(w * 1.6, .9, 3.2, '#8e949c', { r: .2 }); pin.position.set(bx + (bx - ax) / l * 1.6, y, bz + (bz - az) / l * 1.6); pin.rotation.y = -Math.atan2(bz - az, bx - ax) + Math.PI / 2; g.add(pin);
  }
  // the light: a point of light for every 1 down the lane, then bright bars over the last stretch, the legs' flash
  const bitLen = Number(p.bitLen) || 2.1, amp = Number(p.amp) || 7, wave = Number(p.wave) || 0, speed = Number(p.speed) || 26;
  const most = Math.max(...paths.map(q => q.L)), per = Math.ceil(most / bitLen + 4);
  const dotM = flatMat(flatTexture('bus-flatdot', false)), plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const dots = new THREE.InstancedMesh(plane, dotM, lanes * per);
  const cubeGeo = smoothGeo(rbox(1, 1, 1, '#000', { r: .14, bevel: .12 }).geometry, .8), waveN = wave > 0 ? Math.ceil(wave / bitLen + 3) * lanes : 1;
  const hi = new THREE.InstancedMesh(plane, flatMat(flatTexture('bus-flatbar', true)), waveN); hi.renderOrder = 4;
  const spill = new THREE.InstancedMesh(plane, additive(glowTexture('bus-glow')), waveN + lanes);
  const legM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffffff'), fog: false, toneMapped: false });
  const legs = new THREE.InstancedMesh(unit, legM, lanes * 3), pulses = new THREE.InstancedMesh(unit, glow(P.signalHot), lanes * 3);
  // (the flash's colour per leg, made at once so the shader has it from the first frame)
  const white = new THREE.Color('#000000'); for (let i = 0; i < lanes * 3; i++) legs.setColorAt(i, white);
  for (const m of [dots, hi, spill, legs, pulses]) { m.count = 0; m.frustumCulled = false; m.userData.flat = true; g.add(m); }
  spill.renderOrder = 2; dots.renderOrder = 3;
  // light take (comment 128): no bright bar or spill before the pins; a 1 arriving only turns its own pin orange
  hi.visible = false; spill.visible = false;
  const bytes = (p.bytes || ['10110010']).map(String);
  g.userData = { solid: true, paths, dots, hi, spill, legs, pulses, bytes, gap, ref: Number(p.ref) || 0, packet: String(p.packet || '10111000'), bitLen, amp, wave, w, y, speed, t0: Number(p.t0) || 0,
    legsOn: p.pins === 'no', hot: new THREE.Color('#ff7a1c'), col: new THREE.Color(), m4: new THREE.Matrix4(), q: new THREE.Quaternion(), up: new THREE.Vector3(0, 1, 0), v: new THREE.Vector3(), s: new THREE.Vector3() };
  return g;
}
// a point (and heading, and the segment it is on) s along a lane
function along(path, s) {
  let i = 1; while (i < path.at.length - 1 && path.at[i] < s) i++;
  const [ax, az] = path.q[i - 1], [bx, bz] = path.q[i], f = (s - path.at[i - 1]) / ((path.at[i] - path.at[i - 1]) || 1);
  return [ax + (bx - ax) * f, az + (bz - az) * f, -Math.atan2(bz - az, bx - ax), i];
}
// the processor's leg a lane ends on: found once in the scene by where the lane ends (the leg's side and number)
function legOf(g, u, path, lane) {
  u.legAt = u.legAt || []; u.legTry = u.legTry || 0;
  if (u.legAt[lane] !== undefined) return u.legAt[lane];
  let root = g; while (root.parent) root = root.parent;
  const n = path.q.length, [ax, az] = path.q[n - 2], [bx, bz] = path.q[n - 1], l = Math.hypot(bx - ax, bz - az) || 1;
  g.updateWorldMatrix(true, false);
  const wp = g.localToWorld(new THREE.Vector3(bx - (bx - ax) / l * 1.2, u.y, bz - (bz - az) / l * 1.2));
  let best = null;
  root.traverse(o => {
    const pl = o.userData && o.userData.pinLegs; if (!pl || best) return;
    o.updateWorldMatrix(true, false); const v = o.worldToLocal(wp.clone());
    [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach((ang, s) => {
      if (best) return;
      const c = Math.cos(ang), sn = Math.sin(ang), X = v.x * c - v.z * sn, Z = v.x * sn + v.z * c;
      if (Math.abs(Z - (pl.S / 2 + 2.2)) > 3.5) return;
      const i = Math.round(X / pl.pitch + (pl.n - 1) / 2);
      if (i >= 0 && i < pl.n && Math.abs(X - (i - (pl.n - 1) / 2) * pl.pitch) < pl.pitch * .5) best = { o, k: s * pl.n + i };
    });
  });
  if (best || ++u.legTry > 6) u.legAt[lane] = best;
  return best;
}
function put(u, m, n, x, y, z, rot, sx, sy, sz) { u.q.setFromAxisAngle(u.up, rot); m.setMatrixAt(n, u.m4.compose(u.v.set(x, y, z), u.q, u.s.set(sx, sy, sz))); }
const smooth = (a, b, v) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
function update(g, p, ch, x) {
  const u = g.userData, t = u.t0 + x.t, front = ch.front ?? 1, tail = ch.tail ?? 0, go = ch.go ?? -1;
  let nd = 0, nh = 0, ns = 0, nl = 0, np = 0;
  const bitAt = (k, lane) => { const b = u.bytes[((k % u.bytes.length) + u.bytes.length) % u.bytes.length]; return b[lane % b.length] === '1'; };
  u.paths.forEach((path, lane) => {
    const L = path.L, s0 = Math.max(0, tail * L), s1 = Math.min(L, front * L), sh = (u.ref || L) - L, waveFrom = u.wave > 0 ? L - u.wave : L + 1;
    if (s1 > s0) {
      // bit k's head is t·speed − k·bitLen − sh along the lane: every 1 between the stream's tail and its front
      let flash = 0;
      const kHi = Math.floor((t * u.speed - sh - s0) / u.bitLen), kLo = Math.ceil((t * u.speed - sh - L - u.speed * .2) / u.bitLen);
      for (let k = kHi; k >= kLo; k--) {
        if (!bitAt(k, lane)) continue;
        const c = t * u.speed - k * u.bitLen - sh;
        if (c > L) { flash = Math.max(flash, 1 - (c - L) / (u.speed * .18)); continue; }
        if (c < s0 || c > s1) continue;
        const [cx, cz, rot] = along(path, c);
        if (c < waveFrom) {
          // a point of light, a little longer than wide (it is moving), fading in off its pad and out into the bars
          const e = smooth(0, 3, c) * (u.wave > 0 ? 1 - smooth(waveFrom - 2, waveFrom + 2, c) : 1 - smooth(L - 2, L, c));
          if (e > .02 && nd < u.dots.instanceMatrix.count) put(u, u.dots, nd++, cx, u.y + .06, cz, rot, .95 * e, 1, .95 * e);
        } else {
          const e = smooth(waveFrom - 1, waveFrom + 3, c) * (1 - smooth(L - 2.4, L, c)), side = u.w * 1.15;
          if (e > .02 && nh < u.hi.instanceMatrix.count) {
            put(u, u.hi, nh++, cx, u.y + .12, cz, rot, Math.max(1.2, side * 2.6) * e, 1, Math.max(.8, side * 1.3) * e);
          }
          if (c > L - 2.4) flash = Math.max(flash, smooth(L - 2.4, L, c));
        }
      }
      // the processor's leg under this lane's end lights orange as its 1 arrives (the gull wing: its upper run, its
      // drop, its foot, the path ending just past the foot's tip)
      if (u.legsOn && flash > .05) {
        // light take (comment 128): no block over the pin; the processor's own leg under the lane turns orange
        const hit = legOf(g, u, path, lane);
        if (hit) {
          const pl = hit.o.userData.pinLegs, f = Math.min(1, flash);
          pl.req[hit.k] = Math.max(pl.req[hit.k], f); pl.shown[hit.k] = f;
          u.col.set('#5d626a').lerp(u.hot, Math.min(1, f * 1.3));
          for (let j = 0; j < 3; j++) hit.o.setColorAt(hit.k * 3 + j, u.col);
          hit.o.instanceColor.needsUpdate = true;
        }
      }
    }
    if (go >= 0 && go <= 1 && u.packet[lane % u.packet.length] === '1') {
      const s = go * L, [px, pz, rot] = along(path, Math.max(.5, Math.min(L - .5, s)));
      if (np < u.pulses.instanceMatrix.count) put(u, u.pulses, np++, px, u.y + .3, pz, rot, u.bitLen * 1.1, .45, u.w * 1.5);
    }
  });
  u.dots.count = nd; u.hi.count = nh; u.spill.count = ns; u.legs.count = nl; u.pulses.count = np;
  for (const m of [u.dots, u.hi, u.spill, u.legs, u.pulses]) m.instanceMatrix.needsUpdate = true;
  if (u.legs.instanceColor) u.legs.instanceColor.needsUpdate = true;
}
