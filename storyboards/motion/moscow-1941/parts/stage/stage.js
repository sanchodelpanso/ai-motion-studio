// The room's light for the porcelain map. Channels: light (key and fill) · cool (0 neutral → 1 a cold day) · dark (0 the pale room → 1 the dark room
// of the walnut tray) · ao · season (0 a warm, lower autumn sun → 1 winter's even light) · lens, near (tilt-shift softness). params: bg.
function build() { return new THREE.Group(); }
const __sa = new THREE.Color(), __sb = new THREE.Color();
function update(o, p, ch) {
  const light = ch.light ?? 1, cool = ch.cool ?? 0, dark = ch.dark ?? 0, se = ch.season ?? 1;
  STAGE.key = light * (1.06 - .1 * se) * (1 - .12 * dark); STAGE.rim = 1; STAGE.hemi = light * (.94 + .06 * se) * (1 - .25 * dark); STAGE.exposure = 1; STAGE.keyPitch = 43 + 11 * se; STAGE.keyYaw = -52 + 12 * se;
  STAGE.lens = (ch.lens ?? 1) * .28; STAGE.near = (ch.near ?? 1) * .4; STAGE.ao = ch.ao ?? 1;
  STAGE.keyColor = '#' + __sa.set('#fff5e6').lerp(__sb.set('#fff9f0'), se).lerp(__sb.set('#eaf1fb'), cool).getHexString();
  STAGE.bg = '#' + __sa.set(p.bg ?? '#dcd8cd').lerp(__sb.set('#221a14'), dark).getHexString();
}
