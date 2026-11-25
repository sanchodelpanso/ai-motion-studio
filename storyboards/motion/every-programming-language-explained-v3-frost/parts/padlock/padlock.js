// The admin flag (chapter 3, scene 14 "the flag that decides whether you are an admin"; comment 555 turned the padlock
// into a flag; comment 1107, the creator's reference picture: "lets make it in this style"): a slide switch set into a
// white plate, as in the picture: a red pill-shaped track sunk into the plate, a glossy red slider knob raised out of it
// over one half and the word on the other half in bold white, OFF while is_admin is 0; the flag's name printed on the
// plate under it. open 0 → 1 the knob slides across (a small overshoot as it lands) and the track reads ON: the flag set;
// red 0 → 1 the name turns the alarm red and blinks slowly (it was set by mistake).
// (The type keeps its name, padlock, and its channels, so the scene's clips drive it as before.)
function __plC(v) { return Math.max(0, Math.min(1, v)); }
const __plW = 64, __plD = 46, __plH = 6, __plDEP = 3.2;
const __plPK = { x: 9, y: 5, w: 46, h: 21, r: 10.5 };        // the track's pocket, in the plate's top print units
const __plK = { PLATE: '#f4f3f1', WALL: '#d9d6d1', TRACK: '#c62f27', KNOB: '#e6402e', WORD: '#ffffff' };
function build(p) {
  const g = new THREE.Group(), U = {};
  const plate = pocketBox(__plW, __plH, __plD, __plK.PLATE, { r: 7, bevel: .6, depth: __plDEP, inset: 0, side: __plK.WALL, floor: __plK.TRACK, pockets: [__plPK] });
  g.add(plate); U.plate = plate;
  // the track's floor: red, the word on the half the knob leaves open (OFF on the right, ON on the left)
  U.track = pocketInk(plate, __plPK, (c, W, H, s) => {
    s = s || {}; const on = s.on || 0;
    c.fillStyle = __plK.TRACK; rr(c, 0, 0, W, H, H / 2); c.fill();
    // a soft inner shade along the far wall, as the picture's recess has
    const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(0,0,0,.22)'); gr.addColorStop(.35, 'rgba(0,0,0,0)'); c.fillStyle = gr; rr(c, 0, 0, W, H, H / 2); c.fill();
    const word = (t, x, a) => { if (a <= .01) return; c.save(); c.globalAlpha = a; txt(c, t, x, H / 2 + .6, H * .44, { font: 'sans', weight: 800, col: __plK.WORD, align: 'center', base: 'middle', track: .02 }); c.restore(); };
    word('OFF', W * .75, 1 - on); word('ON', W * .25, on);
  }, { ppu: 16, state: { on: 0 } });
  // the knob: a glossy red slider over one half of the track, standing proud of the plate
  const km = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(__plK.KNOB), roughness: .32, metalness: 0, clearcoat: .7, clearcoatRoughness: .25 });
  const kw = __plPK.w / 2 - .8, kd = __plPK.h - 1.4, kh = __plDEP + 2.6;
  U.knob = rbox(kw, kh, kd, __plK.KNOB, { r: kd / 2 - .2, bevel: 1.3 }); U.knob.material = km;
  U.knobX = (k) => plate.userData.at(__plPK).x - __plPK.w / 4 + k * __plPK.w / 2;
  U.knob.position.set(U.knobX(0), plate.userData.floorY + .05, plate.userData.at(__plPK).z); g.add(U.knob);
  // the flag's name on the plate under the switch
  U.label = ink(__plW - 10, 13, (c, w, d, s) => { s = s || {}; const red = s.red || 0;
    txt(c, 'is_admin', w / 2, d / 2 + .6, 8.2, { font: 'mono', weight: 600, col: red > .5 ? P.wrong : P.ink, align: 'center', base: 'middle' });
  }, { ppu: 14, lit: false, state: { red: 0 } });
  U.label.position.set(0, __plH + .06, __plD / 2 - 9.5); U.label.material.depthWrite = false; U.label.castShadow = false; g.add(U.label);
  g.traverse(o => { if (o.isMesh && !o.userData.flat) { o.castShadow = true; o.receiveShadow = true; } });
  g.userData = U;
  return g;
}
function update(g, p, ch, x) {
  const U = g.userData, open = __plC(ch.open ?? 0), red = __plC(ch.red ?? 0), on = __plC(ch.on ?? 1), t = Number(x?.t ?? 0);
  g.visible = on > .002; g.scale.setScalar(Math.max(.001, on) * (Number(p.size) || 1)); // (comment 384) size: how many times its first size
  // the slide: eased, with a small overshoot as it lands on ON
  const e = open < .5 ? 2 * open * open : 1 - Math.pow(-2 * open + 2, 2) / 2, over = Math.sin(Math.PI * open) * .06 * (open > .5 ? 1 : 0);
  U.knob.position.x = U.knobX(Math.min(1.04, e + over));
  reink(U.track, { on: Math.round(e * 20) / 20 });
  // red: the name turns the alarm red once set by mistake, blinking slowly by its brightness
  const blink = red > .5 ? (.5 - .5 * Math.cos(t * Math.PI * 2 / 1.4)) : 0;
  reink(U.label, { red: red > .5 ? 1 : 0 });
  U.label.material.color = U.label.material.color || new THREE.Color(1, 1, 1); U.label.material.color.setScalar(1 - Math.round(blink * .25 * 40) / 40);
}
