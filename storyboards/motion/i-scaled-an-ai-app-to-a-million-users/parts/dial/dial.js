// The rate limiter's dial (2026-11-26, the final map picture: a small gauge on the gate's leg): a short clay drum
// standing on its edge, a cream face with ticks, its limit printed (params.label, e.g. "5 / HOUR"), a dark needle.
// params.r (mm), params.max. Channels: v (0 → max: the needle), over (0 → 1: the face flushes red, the limit hit).
function build(p) {
  const R = Number(p.r) || 34, max = Number(p.max) || 5, label = String(p.label || ''), o = new THREE.Group(), tip = new THREE.Group();
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 18, 48), COL.press(DS.mat('#8f8d88').clone(), .4)); drum.rotation.x = Math.PI / 2; drum.castShadow = true; tip.add(DS.named(drum, 'dial-drum'));
  const draw = (c, w, h, s) => {
    c.clearRect(0, 0, w, h); const cx = w / 2, cy = h / 2, r = w / 2 - 1, ov = DS.clamp01(s?.over ?? 0);
    c.fillStyle = '#f1ebdd'; c.beginPath(); c.arc(cx, cy, r, 0, 6.283); c.fill();
    if (ov > 0) { c.fillStyle = `rgba(199,67,46,${.5 * ov})`; c.beginPath(); c.arc(cx, cy, r, 0, 6.283); c.fill(); }
    for (let i = 0; i <= max; i++) { const a = Math.PI * (.85 + 1.3 * i / max); c.strokeStyle = i === max ? '#b23a28' : '#3a3631'; c.lineWidth = i === max ? 2.4 : 1.4; c.beginPath(); c.moveTo(cx + Math.cos(a) * r * .7, cy + Math.sin(a) * r * .7); c.lineTo(cx + Math.cos(a) * r * .9, cy + Math.sin(a) * r * .9); c.stroke(); }
    if (label) DS.text(c, label, cx - DS.textWidth(label, r * .2, { face: 'strong' }) / 2, cy + r * .44, r * .2, { face: 'strong', col: '#3a3631', base: 'middle' });
    const v = Math.max(0, Math.min(max, s?.v ?? 0)), a = Math.PI * (.85 + 1.3 * v / max);
    c.strokeStyle = '#26231f'; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx - Math.cos(a) * r * .12, cy - Math.sin(a) * r * .12); c.lineTo(cx + Math.cos(a) * r * .66, cy + Math.sin(a) * r * .66); c.stroke();
    c.fillStyle = '#26231f'; c.beginPath(); c.arc(cx, cy, r * .09, 0, 6.283); c.fill();
  };
  const face = DS.print(R * 1.8, R * 1.8, draw, { ppu: 9, lit: true, rough: .9, state: { v: 0, over: 0 } });
  face.rotation.x = Math.PI / 2; face.position.set(0, 0, 9.3); tip.add(DS.named(face, 'dial-face'));
  // it leans back a little, toward the camera above
  tip.position.y = R; tip.rotation.x = -.5; o.add(DS.named(tip, 'dial'));
  const sh = COL.softShadow(R * 2, 20, { round: 1, alpha: .55, blur: 5, off: 6 }); o.add(DS.named(sh, 'dial-shadow')); o.userData.k = { face, sh };
  return o;
}
function update(o, p, ch) { COL.keepOnDesk(o.userData.k.sh, o); DS.reprint(o.userData.k.face, { v: Math.round((ch.v ?? 0) * 20) / 20, over: Math.round(DS.clamp01(ch.over ?? 0) * 10) / 10 }); }
