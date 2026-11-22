// An index card pinned up (the creator's chapter 1 sheet: MEMORY MADE, BY YEAR): a white card with pale ruled lines,
// standing against the wall, a red push pin at its top; a title in capitals; a thick black line drawn across it to a
// red dot glowing at its end; the dot's year beside it, with a small curved arrow. params.w, params.h (mm),
// params.title, params.points ([[x, y]] 0 → 1), params.year. Channels: draw (the line, 0 → 1), dot (the dot and its
// year, 0 → 1).
function build(p) {
  const W = Number(p.w) || 320, H = Number(p.h) || 220, T = 1.8, pts = Array.isArray(p.points) && p.points.length > 1 ? p.points : [[0, .2], [1, .9]];
  const title = DS.say(String(p.title || '')), year = String(p.year || '');
  const o = new THREE.Group(), stand = DS.named(new THREE.Group(), 'pincard'); o.add(stand);
  stand.rotation.x = -.07;
  const body = DS.box(W, H, T, '#fbf9f3', { bevel: .3 }); body.position.z = -T / 2 - .05; stand.add(body);
  const face = DS.printFront(W - 1, H - 1, (c, cw, ch, s) => {
    const k = s?.d ?? 1, dk = s?.k ?? 1, m = cw * .07;
    c.strokeStyle = 'rgba(110,132,168,.4)'; c.lineWidth = .55;
    for (let yy = ch * .27; yy < ch - m * .4; yy += ch * .074) { c.beginPath(); c.moveTo(m * .4, yy); c.lineTo(cw - m * .4, yy); c.stroke(); }
    c.strokeStyle = 'rgba(40,36,32,.55)'; c.lineWidth = .9; c.beginPath(); c.moveTo(m * .7, ch * .25); c.lineTo(m * .7, ch - m * .5); c.stroke();
    if (title) { let px = ch * .075; while (px > 2 && DS.textWidth(title, px, { face: 'strong', track: .02 }) > cw - 2 * m) px -= .2; DS.text(c, title, cw / 2, ch * .13, px, { face: 'strong', col: 'ink', align: 'center', base: 'middle', track: .02 }); }
    const X = (v) => m * 1.1 + v * (cw - 2.3 * m), Y = (v) => ch - m * .9 - v * (ch * .6);
    const fine = []; for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < 16; j++) fine.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * j / 16, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * j / 16]);
    fine.push(pts[pts.length - 1]);
    const n = Math.max(2, Math.round(fine.length * k));
    if (k > 0) { c.strokeStyle = '#1c1815'; c.lineWidth = ch * .026; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); fine.slice(0, n).forEach((q, i) => i ? c.lineTo(X(q[0]), Y(q[1])) : c.moveTo(X(q[0]), Y(q[1]))); c.stroke(); }
    if (dk > 0) {
      const e = pts[pts.length - 1], ex = X(e[0]), ey = Y(e[1]), r = ch * .032;
      const g = c.createRadialGradient(ex, ey, 0, ex, ey, r * 3.4); g.addColorStop(0, `rgba(255,72,48,${.6 * dk})`); g.addColorStop(1, 'rgba(255,72,48,0)');
      c.fillStyle = g; c.beginPath(); c.arc(ex, ey, r * 3.4, 0, 6.283); c.fill();
      c.globalAlpha = dk; c.fillStyle = '#e03a28'; c.beginPath(); c.arc(ex, ey, r, 0, 6.283); c.fill();
      if (year) {
        const yx = ex - cw * .27, yy = ey + ch * .03;
        DS.text(c, year, yx, yy, ch * .08, { face: 'numeral', col: 'ink', align: 'center', base: 'middle' });
        c.strokeStyle = '#1c1815'; c.lineWidth = ch * .009; c.lineCap = 'round';
        const ax = ex - r * 2.2, ay = ey - r * .6; c.beginPath(); c.moveTo(yx + cw * .05, yy - ch * .07); c.quadraticCurveTo(yx + cw * .13, yy - ch * .15, ax, ay); c.stroke();
        c.beginPath(); c.moveTo(ax - ch * .03, ay - ch * .012); c.lineTo(ax, ay); c.lineTo(ax - ch * .018, ay + ch * .024); c.stroke();
      }
      c.globalAlpha = 1;
    }
  }, { ppu: Math.min(8, 2600 / W), state: { d: 1, k: 1 } });
  face.position.z = .1; stand.add(face);
  // the push pin
  const pin = DS.mat('#d8412f', { material: 'satin' }), px = W * .2, py = H * .93;
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(H * .028, H * .036, H * .045, 20), pin); cup.rotation.x = Math.PI / 2; cup.position.set(px, py, H * .028); stand.add(cup);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(H * .03, 18, 12), pin); knob.position.set(px, py, H * .055); knob.scale.z = .7; stand.add(knob);
  o.userData.k = { face };
  return o;
}
function update(o, p, ch) { DS.reprint(o.userData.k.face, { d: Math.round(DS.clamp01(ch.draw ?? 1) * 60) / 60, k: Math.round(DS.clamp01(ch.dot ?? 1) * 20) / 20 }); }
