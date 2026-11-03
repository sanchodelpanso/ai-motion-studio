// A link between two map pins: one strand of charcoal yarn (about 0.8 thick), sagging a little a few units above the map.
// "in" draws it on from its start pin to its end pin with yarnShow. Once snapped, it draws the two halves the same way.
// "snap" parts it at its middle with a small paper fleck. The two halves then recoil toward their own pins
// and land slack and curled on the map, leaving a gap of ocean between them.
function build(p, x) {
  const g = new THREE.Group();
  const col = { ink: P.charcoal, calm: P.calm, fail: P.fail }[p.color] || P.charcoal;
  const R = .4, N = 32;
  const raw = (Array.isArray(p.points) && p.points.length >= 2) ? p.points : [[-270, 0], [270, 0]];
  let pts = raw.map(([px, pz]) => [Number(px) || 0, Number(pz) || 0]);
  if (pts.length === 2) pts = [pts[0], [(pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2], pts[1]];
  const n = pts.length;
  const p3 = pts.map(([px, pz], i) => [px, (i === 0 || i === n - 1) ? 2.4 : 5, pz]);

  // the whole strand, drawn on with yarnShow
  const whole = yarn(p3, R, col, 1.8);
  g.add(whole);
  const curve = whole.userData.curve, halfLen = curve.getLength() / 2;

  // a steady seed from the two pins' ids
  let seed = 7;
  for (const c of String(p.from || '') + '>' + String(p.to || '')) seed = (seed * 31 + c.charCodeAt(0)) | 0;

  // the two halves as chains of short yarn pieces, posed in update
  const segGeo = new THREE.CylinderGeometry(R, R, 1, 6), jntGeo = new THREE.SphereGeometry(R, 6, 4);
  const halves = [0, 1].map(h => {
    const seg = new THREE.InstancedMesh(segGeo, flat(col), N), jnt = new THREE.InstancedMesh(jntGeo, flat(col), N + 1);
    seg.frustumCulled = false; jnt.frustumCulled = false; seg.visible = jnt.visible = false;
    g.add(seg); g.add(jnt);
    // its slack, curled pose on the map: from its pin along the route, curling tighter toward the free end
    const r = rng(seed + h * 101), sign = r() < .5 ? 1 : -1;
    const pin0 = curve.getPointAt(h === 0 ? 0 : 1), toward = curve.getPointAt(h === 0 ? .06 : .94);
    let th = Math.atan2(toward.z - pin0.z, toward.x - pin0.x), cx = pin0.x, cz = pin0.z;
    const step = halfLen / N, slack = [new THREE.Vector3(cx, 2.4, cz)];
    for (let i = 1; i <= N; i++) {
      th += sign * (.02 + .5 * Math.pow(i / N, 2.2)) + (r() - .5) * .12;
      cx += Math.cos(th) * step; cz += Math.sin(th) * step;
      slack.push(new THREE.Vector3(cx, 2.4 + .25 * i / N, cz));
    }
    return { seg, jnt, slack, pose: slack.map(() => new THREE.Vector3()) };
  });

  // the tiny paper fleck where it parts
  const fleck = cardFlat(2.6, 1.8, .3, P.card);
  fleck.visible = false;
  g.add(fleck);

  g.userData = {
    whole, curve, halves, fleck, N, mid: curve.getPointAt(.5), fr: rng(seed + 7)(),
    s: { m: new THREE.Matrix4(), q: new THREE.Quaternion(), v: new THREE.Vector3(), d: new THREE.Vector3(), sc: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0) },
  };
  return g;
}

function update(obj, p, ch, x) {
  const u = obj.userData, N = u.N;
  const cl = k => Math.max(0, Math.min(1, k));
  const inK = cl(ch.in ?? 1), s = cl(ch.snap ?? 0);

  if (s <= 0) {
    yarnShow(u.whole, inK);
    u.halves.forEach(h => { h.seg.visible = h.jnt.visible = false; });
    u.fleck.visible = false;
    return;
  }

  u.whole.visible = false;
  const show = inK > 0;
  const k1 = ease(s / .2), k2 = cl((s - .2) / .8);
  const io = e => e < .5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2;
  const S = u.s;
  // where a piece sits along the whole route (0 start pin, 1 end pin), to draw the halves on with "in" as well
  const arcOf = (hi, t) => hi === 0 ? .5 * t : 1 - .5 * t;

  u.halves.forEach((h, hi) => {
    h.seg.visible = h.jnt.visible = show;
    if (!show) return;
    for (let i = 0; i <= N; i++) {
      const t = i / N, a = .5 * t * (1 - .035 * k1);
      u.curve.getPointAt(hi === 0 ? a : 1 - a, h.pose[i]);
      // the free end leads the recoil, the pin end follows last
      const e = io(cl(k2 * 1.6 - (1 - t) * .6));
      h.pose[i].lerp(h.slack[i], e);
      h.pose[i].y += Math.sin(Math.PI * e) * 5 * t;
    }
    for (let i = 0; i < N; i++) {
      const a = h.pose[i], b = h.pose[i + 1];
      const drawn = arcOf(hi, (i + .5) / N) <= inK;
      S.d.subVectors(b, a);
      const len = Math.max(.001, S.d.length());
      S.d.multiplyScalar(1 / len);
      S.q.setFromUnitVectors(S.up, S.d);
      S.v.addVectors(a, b).multiplyScalar(.5);
      if (drawn) S.sc.set(1, len, 1); else S.sc.set(.0001, .0001, .0001);
      S.m.compose(S.v, S.q, S.sc);
      h.seg.setMatrixAt(i, S.m);
    }
    S.q.identity();
    for (let i = 0; i <= N; i++) {
      const drawn = arcOf(hi, i / N) <= inK;
      if (drawn) S.sc.set(1, 1, 1); else S.sc.set(.0001, .0001, .0001);
      S.m.compose(h.pose[i], S.q, S.sc); h.jnt.setMatrixAt(i, S.m);
    }
    h.seg.instanceMatrix.needsUpdate = true;
    h.jnt.instanceMatrix.needsUpdate = true;
  });

  // the fleck: pops out where it parts, flutters down and lies on the map
  const f = u.fleck, m = u.mid, fall = ease((s - .2) / .4);
  f.visible = show && inK >= .5;
  f.scale.setScalar(Math.max(.001, popEase(cl(s / .12))));
  const fy = s < .2 ? 5 + 3 * ease(s / .2) : 8 + (1.7 - 8) * fall;
  f.position.set(m.x + (u.fr - .5) * 8 * fall, fy, m.z + 3 * fall);
  f.rotation.set(Math.sin(s * 14) * .5 * (1 - fall), s * 3 + u.fr * 6, Math.cos(s * 11) * .4 * (1 - fall));
}
