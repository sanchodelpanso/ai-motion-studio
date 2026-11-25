// The like's whole road (chapter 11, scene 39 "Watch that tap one last time"): one orange dot of light, the same size on
// screen at any distance, running from station to station across the whole desk (stations: [[x, y, z], …] from the
// node; via: {leg: [[x, y, z], …]} the corners between station `leg` and the next), leaving a thin glowing trail so the
// road reads as one line from the display to the rack.
// at 0 → n-1 where the dot is (a station's number, or between two); trail 0 → 1 the trail fades away (and the dot with it).
const __fdK = { LED: P.signal, RING: P.card };
const __fdV = new THREE.Vector3(), __fdY = new THREE.Vector3(0, 1, 0), __fdS = new THREE.Vector3();
function __fdPx(cam, pos) { if (cam.isOrthographicCamera) return 900 * cam.zoom / (cam.top - cam.bottom); const z = -__fdV.copy(pos).applyMatrix4(cam.matrixWorldInverse).z; return 900 / (2 * Math.max(1e-3, z) * Math.tan(cam.fov * Math.PI / 360)); }
function build(p) {
  const g = new THREE.Group(), U = {};
  const st = (Array.isArray(p.stations) ? p.stations : [[0, 0, 0], [100, 0, 0]]).map(q => new THREE.Vector3(...q.map(Number)));
  const via = p.via && typeof p.via === 'object' ? p.via : {};
  U.legs = st.slice(0, -1).map((a, i) => { const pts = [a, ...((via[i] || via[String(i)] || []).map(q => new THREE.Vector3(...q.map(Number)))), st[i + 1]]; const segs = []; let L = 0; for (let j = 1; j < pts.length; j++) { const l = pts[j].distanceTo(pts[j - 1]); segs.push({ a: pts[j - 1], b: pts[j], l }); L += l; } return { segs, L }; });
  // the trail: one rod per segment, over everything, its width set per frame from the camera
  // (comment 547) a travelling pulse: only a short tail behind the dot, nothing left behind, no shadow; the network legs (net): a teal dot flying on an arc, no trail
  const tm = new THREE.MeshBasicMaterial({ color: __fdK.LED, depthTest: false, depthWrite: false, transparent: true, opacity: .85 }); U.tm = tm;
  const tn = new THREE.MeshBasicMaterial({ color: P.net || P.net, depthTest: false, depthWrite: false, transparent: true, opacity: .85 }); U.tn = tn;
  U.net = new Set((Array.isArray(p.net) ? p.net : []).map(Number)); U.TAIL = Number(p.tail) || 150; U.pulse = !!p.pulse;
  U.rods = [];
  U.legs.forEach((leg, li) => leg.segs.forEach(s => { const m = new THREE.Mesh(__shared('fdRod', () => new THREE.CylinderGeometry(.5, .5, 1, 8).translate(0, .5, 0)), U.net.has(li) ? tn : tm); m.castShadow = false; m.userData.flat = true; m.renderOrder = 44; m.visible = false; m.position.copy(s.a); if (s.l > 1e-6) m.quaternion.setFromUnitVectors(__fdY, __fdS.copy(s.b).sub(s.a).normalize()); m.userData.s = s; m.userData.leg = li;
    m.onBeforeRender = (r, sc, cam) => { const mid = __fdV.copy(s.a).lerp(s.b, .5); const pu = __fdPx(cam, g.localToWorld(mid.clone())); const th = 2.6 / pu; m.scale.x = th; m.scale.z = th; m.updateMatrixWorld(); };
    g.add(m); U.rods.push(m); }));
  // the dot: a bright core in a paper-white ring
  const dm = glow(__fdK.LED).clone(); dm.depthTest = false; dm.transparent = true;
  U.dot = new THREE.Mesh(__shared('fdDot', () => new THREE.SphereGeometry(1, 16, 12)), dm); U.dot.renderOrder = 46; U.dot.userData.flat = true; g.add(U.dot);
  U.dot.castShadow = false; U.dm = dm; U.dmN = glow(P.net || P.net).clone(); U.dmN.depthTest = false; U.dmN.transparent = true;
  U.ring = new THREE.Group(); g.add(U.ring); // no white disc under the like (comment 526)
  U.dot.onBeforeRender = (r, sc, cam) => { const pu = __fdPx(cam, U.dot.getWorldPosition(__fdV)); const s = 7.5 / pu; U.dot.scale.setScalar(s); U.dot.updateMatrixWorld(); };
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, n = U.legs.length, at = Math.max(0, Math.min(n, ch.at ?? 0)), trail = Math.max(0, Math.min(1, ch.trail ?? 0)), on = (ch.on ?? 1) > .5;
  const li = Math.min(n - 1, Math.floor(at)), f = at - li;
  // the dot's place on its leg, by length
  let d = U.legs[li].L * f, pos = U.legs[li].segs[0].a.clone();
  for (const s of U.legs[li].segs) { if (d <= s.l) { pos = s.a.clone().lerp(s.b, s.l ? d / s.l : 0); break; } d -= s.l; pos = s.b.clone(); }
  if (U.net.has(li)) pos.y += Math.sin(Math.PI * f) * Math.min(120, U.legs[li].L * .15); // a network leg: the dot flies it on an arc, by air
  U.dot.position.copy(pos); U.ring.position.copy(pos);
  const show = on && trail < .995; U.dot.visible = show; U.ring.visible = show;
  U.dot.material = U.net.has(li) && f > .02 ? U.dmN : U.dm; U.dot.material.opacity = 1 - trail; U.tm.opacity = .85 * (1 - trail); U.tn.opacity = .85 * (1 - trail);
  // the trail: every segment behind the dot, the one it is on up to the dot
  // the tail: the part of the road within TAIL behind the dot, measured along the whole road
  let D = 0; for (let k2 = 0; k2 < li; k2++) D += U.legs[k2].L; D += U.legs[li].L * f;
  let acc = 0; U.legs.forEach((leg, lg) => leg.segs.forEach(q => { q.g0 = acc; acc += q.l; }));
  // (review 2026-11-25) the pulse's tail grows out of the dot as it leaves a hop and draws back into it as it lands, so
  // a dot resting on a hop has no line hanging behind it pointing at nothing
  const dIn = U.legs[li].L * f, tail = U.pulse ? Math.min(U.TAIL, dIn, (U.legs[li].L - dIn) * 1.5) : Infinity;
  U.rods.forEach(m => { const q = m.userData.s, a0 = U.pulse ? Math.max(q.g0, D - tail) : q.g0, a1 = Math.min(q.g0 + q.l, D), len = a1 - a0;
    m.visible = show && len > .5 && !U.net.has(m.userData.leg) && (!U.pulse || (at > .001 && at < n - .001)); if (!m.visible) return; // (creator, 2026-11-23: no teal line anywhere) a network leg draws no trail
    m.position.copy(q.a).lerp(q.b, q.l ? (a0 - q.g0) / q.l : 0); m.scale.y = Math.max(1e-4, len); });
}
