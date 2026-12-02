// Scene 7's contrast (reference 7c, comment 43's frame): a dark board stands facing the camera, the frame in two. At the
// left the nickel coin lies in the dark, seen across its rim, lit from the front left only (its edge catches the light,
// its face goes into the dark), cut by the hairline; at the right, over a faint grid, Monday's fall as a lit crimson line
// down to a ring.
const _SP = { pitch: 12 * Math.PI / 180, lift: 640, cut: 781 };
// the reference's frame (996 × 446) laid on the page: the grid's columns and rows, the line's points
const _SX = (u) => u / 996 * 1600, _SY = (v) => 46 + v * 1.83;
const _SPL = [[666, 38.7], [673, 44], [678, 50], [683, 52.7], [687, 47], [691, 38.7], [695, 44], [700, 50], [704, 53], [709, 53.3], [714, 50], [719, 42.8], [723, 54], [728.2, 73.6], [731, 100], [733.4, 131], [736, 160], [738.5, 190.6], [742.6, 256], [747.7, 330], [751.8, 385]].map(q => [_SX(q[0]), _SY(q[1])]);
// a smooth path through them, a point a few pixels
const _SPP = (() => { const out = [], P = _SPL; for (let i = 0; i + 1 < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for (let j = 0; j < 8; j++) { const t = j / 8, f = (k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); out.push([f(0), f(1)]); } } out.push(P[P.length - 1]); return out; })();
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const cn = clamp(ch.coin || 0), ln = clamp(ch.line || 0);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  // (the second style: it is printed on a big black sheet lying on the desk at the right, its left side torn)
  if (kxOn()) { const pp = clamp(ch.paper || 0); if (pp <= 0) { c.restore(); return; } c.globalAlpha = 1; sheet(c, 920 + 1300 * Math.pow(1 - pp, 3), 450, 2200, 1300, { lift: 16, kx: { torn: 'l', dark: 1, darkCol: '#0A0E15' } }); c.globalAlpha *= a * clamp(ch.lines === undefined ? 1 : ch.lines); }
  else { c.fillStyle = '#0A0E12'; c.fillRect(-400, -300, 2400, 1500); }
  // the hairline
  { const hg = c.createLinearGradient(0, 0, 0, 900); hg.addColorStop(0, 'rgba(74,80,84,0)'); hg.addColorStop(.24, 'rgba(74,80,84,1)'); hg.addColorStop(.76, 'rgba(74,80,84,1)'); hg.addColorStop(1, 'rgba(74,80,84,0)'); c.fillStyle = hg; c.fillRect(_SP.cut - 1.5, 0, 3, 900); }   // (it fades out at the top and the foot: comment 62)
  // the right half's grid, fading at its ends
  const fadeH = c.createLinearGradient(_SX(530), 0, _SX(975), 0), fadeV = c.createLinearGradient(0, 8, 0, 892);
  for (const [g, col] of [[fadeH, '62,66,70'], [fadeV, '58,62,66']]) { g.addColorStop(0, 'rgba(' + col + ',0)'); g.addColorStop(.09, 'rgba(' + col + ',.8)'); g.addColorStop(.9, 'rgba(' + col + ',.8)'); g.addColorStop(1, 'rgba(' + col + ',0)'); }
  c.lineWidth = 2; c.strokeStyle = fadeH; c.beginPath(); for (const v of [38.7, 88.3, 138, 188, 238, 287.5, 337, 386.5]) { c.moveTo(_SX(530), _SY(v)); c.lineTo(_SX(975), _SY(v)); } c.stroke();
  c.strokeStyle = fadeV; c.beginPath(); for (const u of [580, 637.5, 695, 752.5, 810, 867.5, 925]) { c.moveTo(_SX(u), 8); c.lineTo(_SX(u), 892); } c.stroke();
  // the fall
  if (ln > 0) {
    const n = Math.max(2, Math.round((_SPP.length - 1) * ln) + 1), tr = () => { c.beginPath(); for (let i = 0; i < n; i++) { const q = _SPP[i]; if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); } };
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    const z = _zoom(c); c.strokeStyle = '#C41E30';
    for (const [w, blur, al] of [[26, 34, .5], [16, 16, .55], [11, 7, .75]]) { c.save(); c.filter = 'blur(' + (blur * z).toFixed(1) + 'px)'; c.globalAlpha *= al; c.lineWidth = w; tr(); c.stroke(); c.restore(); }
    c.strokeStyle = '#D35462'; c.lineWidth = 9; tr(); c.stroke(); c.restore();
    c.save(); c.fillStyle = '#D35462'; c.beginPath(); c.arc(_SPP[0][0], _SPP[0][1], 6.5, 0, Math.PI * 2); c.fill(); c.restore();
    if (ln >= 1) { const q = [_SX(752.3), _SY(386.5)]; c.save(); c.strokeStyle = '#E9DEDC'; c.lineWidth = 3; c.beginPath(); c.arc(q[0], q[1], 22.5, 0, Math.PI * 2); c.stroke(); c.restore(); }
  }
  // the left half: the dark table the coin lies on, with the light its rim throws on it
  if (cn > 0) {
    c.save(); c.beginPath(); c.rect(-400, -300, 400 + _SP.cut - 2, 1500); c.clip(); c.globalAlpha *= cn;
    const pool = (px, py, rx, ry, col) => { c.save(); c.translate(px, py); c.rotate(.2); c.scale(1, ry / rx); const g = c.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, col); g.addColorStop(.4, col.replace(/[\d.]+\)$/, m => (parseFloat(m) * .52) + ')')); g.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); c.fillStyle = g; c.fillRect(-rx, -rx, rx * 2, rx * 2); c.restore(); };
    pool(262, 566, 205, 100, 'rgba(116,132,148,.4)'); pool(430, 620, 330, 110, 'rgba(96,110,124,.13)');
    // its scuffs
    for (let i = 0; i < 900; i++) { const px = 60 + hash(i, 11) * 560, py = 490 + hash(i, 12) * 220, d = Math.hypot((px - 270) / 290, (py - 568) / 120); if (d > 1) continue; c.globalAlpha = cn * (1 - d) * .12 * hash(i, 13); c.fillStyle = hash(i, 14) < .5 ? '#AEBCCA' : '#05080B'; c.fillRect(px, py, 3 + 16 * hash(i, 15), 1.6); }
    c.restore();
  }
  c.restore();
}
// the coin's own light: one lamp at the front left, low; nothing else (all in the camera's frame)
const _SP_VS = 'varying vec3 vN, vP, vL; varying vec4 vC; uniform float uR; void main() { vN = normalize(normalMatrix * normal); vec4 q = modelViewMatrix * vec4(position, 1.0); vP = q.xyz; vL = position; gl_Position = projectionMatrix * q; vC = gl_Position; }';
const _SP_FS = `
uniform float uA, uCut, uR; uniform vec3 uC; varying vec3 vN, vP, vL; varying vec4 vC;
float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
void main() {
  if (vC.x / vC.w > uCut) discard;
  vec3 n = normalize(vN), v = -normalize(vP), q = (vP - uC) / uR;
  // the lamp: low, close to the rim at the left front; everything it does dies away to the right
  vec3 top = vec3(0., .956, .292); float up = clamp(dot(n, top), 0., 1.), flat_ = smoothstep(.9, .99, up), gone = smoothstep(.22, -.82, q.x);
  vec3 to = vec3(-.95, .42, .78) - q; float d = length(to); vec3 l = to / d; float dif = max(dot(n, l), 0.), att = 1. / (.25 + d * d * 1.5);
  // brushed metal: fine arcs round the coin's middle
  float r = length(vL.xz), th = atan(vL.z, vL.x), b1 = h1(floor(r * 9.)), br = sin(th * 23. + b1 * 40. + r * 1.7) * (b1 - .5);
  vec3 steel = vec3(.74, .87, 1.0);
  vec3 col = steel * (.006 + dif * att * (.30 + br * .10 * flat_) * mix(.05, 1., gone) * mix(1., pow(smoothstep(.2, -.95, q.x), 1.3), flat_));
  // the wall: full on where it faces the lamp, dark by the middle
  vec3 k = normalize(vec3(-.60, .04, .80)); float w = pow(max(dot(n, k), 0.), 11.); col += steel * w * .56 * (1. - up) * mix(1., .5 + .5 * sin(th * 300.), smoothstep(.9, .97, r / 60.));   // (its milled edge, on the rim only)
  // the worn edge between wall and face, white where the lamp is
  vec3 ke = normalize(vec3(-.50, .62, .62)); float we = pow(max(dot(n, ke), 0.), 10.) * (1. - flat_); float rimw = smoothstep(.93, .99, r / 60.); col += vec3(.90, .96, 1.) * we * mix(.16, .95, rimw) * smoothstep(.22, -.4, q.x) * smoothstep(-1.02, -.72, q.x);
  // the far rim catches a breath of light
  vec3 bk = normalize(vec3(-.35, .55, -.76)); col += steel * pow(max(dot(n, bk), 0.), 5.) * .05 * gone * (1. - flat_);
  gl_FragColor = vec4(col * uA, 1.);   // (it comes up out of the dark: no see-through coin)
  #include <colorspace_fragment>
}`;
function build(p, x) {
  const g = new THREE.Group(), st = pdStage(draw, { unlit: true }); g.add(st); g.userData.st = st;
  // the board stands, facing a camera that looks along the desk (the take's view: pitch 12, lifted 640, clear of the desk)
  const flat = p && p.style === 'collage';
  if (!flat) { st.rotation.x = Math.PI / 2 - _SP.pitch; st.position.y = _SP.lift; }
  // a frame that faces the camera: x right, y up, z towards it
  const F = new THREE.Group(); F.position.y = flat ? 0 : _SP.lift; F.rotation.x = flat ? -Math.PI / 2 : -_SP.pitch; g.add(F);
  const mat = new THREE.ShaderMaterial({ transparent: true, uniforms: { uA: { value: 1 }, uCut: { value: (_SP.cut - 800) / 800 }, uR: { value: 420 }, uC: { value: new THREE.Vector3() } }, vertexShader: _SP_VS, fragmentShader: _SP_FS });
  const coin = new THREE.Group(), holder = MODELS.load(PD_COIN, (m) => { m.traverse(o => { if (o.isMesh) { o.material = mat; o.castShadow = o.receiveShadow = false; o.frustumCulled = false; o.renderOrder = 20000; } }); });
  coin.add(holder); F.add(coin); coin.visible = false; g.userData.coin = coin; g.userData.mat = mat; g.userData.holder = holder;
  return g;
}
function update(o, p, ch, x) {
  pdPlay(o.userData.st, p, ch, x);
  const cn = clamp(ch.coin || 0) * clamp(ch.in === undefined ? 1 : ch.in) * (p && p.style === 'collage' ? clamp(ch.lines === undefined ? 1 : ch.lines) : 1), coin = o.userData.coin, t = (x && x.t) || 0, R = 402, f = 1.285, U = o.userData.mat.uniforms;
  coin.position.set(-108 / f, 74 / f, 470); coin.scale.setScalar(R / 60); coin.rotation.set(17 * Math.PI / 180, 0, 0); o.userData.holder.rotation.y = .35 + t * .012; o.userData.holder.position.y = -3.5;
  coin.visible = cn > .004; U.uA.value = cn; U.uR.value = R;
  // the coin is cut at the hairline's left edge wherever the camera is (the hairline stays whole across it: comment 56)
  const st = o.userData.st, cut = new THREE.Vector3();
  if (coin.visible) coin.traverse(m => { if (m.isMesh) m.onBeforeRender = (rn, sc, cam) => { coin.getWorldPosition(U.uC.value); U.uC.value.applyMatrix4(cam.matrixWorldInverse); st.updateMatrixWorld(); U.uCut.value = st.localToWorld(cut.set(_SP.cut - 2 - 800, 0, 0)).project(cam).x; m.material.uniformsNeedUpdate = true; }; });
}
