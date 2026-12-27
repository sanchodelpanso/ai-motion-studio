// The stopwatch (PS-07 tier 2, reading and measuring): a chunky toy stopwatch modelled in Blender
// (blender/models/pencil-stopwatch, PS-15's test model) and given the pencil finish by DS.model. Stands on its rim on
// the ground line, about 120 across, its face to +z.
//   in 0…1    drops in and lands with a squash       run       the hand's turns (1 = once round)
//   hot 0…1   the body washed in the lane's colour   press 0…1 the button pressed (0 → 1 → 0 in a press)
//   read 0…1  the readout under it shows   secs  the time it reads (params.fmt: 's2' → `0.02 s`, 'mmss' → `8:00`;
//   params.hero 1: the hand and the readout in the lane's colour)
// The whole watch faces the camera (its face square to the view, in a flat or an isometric shot alike): a card beside
// it faces the camera too, so nothing in a shot stands at an angle of its own.
const SW_URL = '/scenes/models/pencil-stopwatch-64a68cb4.glb';
const __sw = (v) => Math.max(0, Math.min(1, v));
function build(p, x) {
  const g = new THREE.Group(), facing = new THREE.Group(), rig = new THREE.Group(); facing.userData.face = 'camera'; g.add(facing); facing.add(rig);
  const model = DS.model(SW_URL, { seed: 13 });
  rig.add(model);
  DS.smudge(facing, { spread: 1.1 });
  const fs = p.size || 44, hero = p.hero === 1, rw = fs * 4.6, rh = fs * 1.7;
  const read = DS.printFront(rw + 14, rh + 14, (c, w, h, st) => {
    if (!st) return;
    c.save(); c.translate(w / 2 - 3, h / 2 - 3);
    c.fillStyle = KIT2D.tx('hatch', { col: DS.color('line'), gap: 3, lw: 1.2, angle: -0.5 }); c.globalAlpha *= 0.5; KIT2D.rr(c, -rw / 2 + 4, -rh / 2 + 6, rw, rh, 12); c.fill(); c.globalAlpha /= 0.5;
    c.fillStyle = DS.color('cream'); KIT2D.rr(c, -rw / 2, -rh / 2, rw, rh, 12); c.fill(); c.strokeStyle = DS.color('line'); c.lineWidth = 2.2; c.stroke();
    DS.textEm(c, st.text, 0, 1, fs, { face: 'numeral', align: 'center', base: 'middle', col: hero ? 'hero' : 'ink' });
    c.restore();
  }, { ppu: 3, state: null });
  read.position.y = -rh * 0.75; facing.add(read);
  g.userData.sw = { rig, model, read, hero };
  return g;
}
function update(o, p, ch, x) {
  const S = o.userData.sw, k = __sw(ch.in ?? 1);
  const drop = Math.pow(1 - Math.min(1, k * 1.4), 2) * 260, land = k > 0.7 ? DS.squash((k - 0.7) / 0.3, 0.12) : [1, 1];
  S.rig.visible = k > 0.01; S.rig.position.y = drop; S.rig.scale.set(land[0], land[1], land[0]);
  const hand = S.model.userData.part('hand'); if (hand) hand.rotation.z = -Math.PI * 2 * (ch.run ?? 0);
  const btn = S.model.userData.part('button'); if (btn) { if (btn.userData.y0 === undefined) btn.userData.y0 = btn.position.y; btn.position.y = btn.userData.y0 - 5 * Math.sin(Math.PI * __sw(ch.press ?? 0)); }
  const body = S.model.userData.part('body'); if (body) DS.wash(body, __sw(ch.hot ?? 0));
  if (hand && S.hero) DS.wash(hand, 1);
  const ra = __sw(ch.read ?? 0), secs = Math.max(0, +(ch.secs ?? 0));
  S.read.visible = ra > 0.01; S.read.material.opacity = ra;
  const text = p.fmt === 'mmss' ? `${Math.floor(secs / 60)}:${String(Math.floor(secs % 60)).padStart(2, '0')}` : `${secs.toFixed(2)} s`;
  DS.reprint(S.read, { text });
}
