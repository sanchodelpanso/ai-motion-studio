// The data centre, far away: a small stack of three light server units, one on another, after the creator's picture
// (comment 158, scenes/refs/image-1794519219191.png). Each unit is a rounded warm-grey box with softened edges and no
// outline: its front (+z, the face the desk's camera sees, at yaw 35°) a slightly darker bezel with a long dark drive
// slot, fine vent slits, two rack ears, a power button and a short row of status LEDs; its side (+x) a bank of vent
// slits; toward the phone (-x) a rear panel with a fan grille and two ports. A slim dark gap parts the units. The whole
// stack hovers 4 mm above the paper with its own close soft shadow, as everything on this desk does.
// blink: a clock in seconds (a take drives it linearly): every LED blinks on its own fixed rhythm from it, the power
// LEDs steady, activity LEDs flickering, one amber per unit slow; the same picture for the same value, no randomness.
// lit over 0.5: the like has arrived: the middle unit answers, its LEDs and the light strip in its slot in the accent.
// w, d: kept so older takes still place it (the stack is 44 × 44 × about 56 whatever they say).
const UW = 44, UD = 44, UH = 16.6, GAP = 1.3, HOVER = 4, N = 3;
const BODY = '#ebe6dc', BODY_SIDE = '#f4efe6', BEZEL = '#e2dbce', SLOT = '#3a3732', DARK = '#2a2824', EAR = '#d3ccbf', LED_OFF = '#4f5149';
// the walls and the front's light parts lit a little from within, so the blue ground's bounce does not turn them grey
// (the picture's units are cream on every face); one material per colour, this part's own
const __dcWarm = {};
function warm(col, k) { const key = col + k; return __dcWarm[key] || (__dcWarm[key] = new THREE.MeshStandardMaterial({ color: new THREE.Color(col), emissive: new THREE.Color(col), emissiveIntensity: k, flatShading: true, roughness: TUNE.roughness, metalness: TUNE.metalness })); }
function build(p) {
  const g = new THREE.Group(), stack = new THREE.Group(); stack.position.y = HOVER; g.add(stack);
  const F = UD / 2, R = UW / 2;                          // the front face's z, the side face's x
  const ledG = __shared('dcLed', () => new THREE.CylinderGeometry(.62, .62, .5, 14).rotateX(Math.PI / 2));
  const btnG = __shared('dcBtn', () => new THREE.CylinderGeometry(1.15, 1.15, .45, 20).rotateX(Math.PI / 2));
  const btnInG = __shared('dcBtnIn', () => new THREE.CylinderGeometry(.62, .62, .55, 16).rotateX(Math.PI / 2));
  const fanG = __shared('dcFan', () => new THREE.CylinderGeometry(5.2, 5.2, .5, 28).rotateZ(Math.PI / 2));
  const fanHubG = __shared('dcFanHub', () => new THREE.CylinderGeometry(1.6, 1.6, .7, 16).rotateZ(Math.PI / 2));
  const ledOff = mat(LED_OFF), leds = [], strips = [];
  // a thin plate on the front face: x across, y up, standing proud of the face by t
  const front = (x, y, w, h, col, t = .5, lift = 0) => { const m = box(w, h, t, col); if (lift) m.material = warm(col, lift); m.position.set(x, y, F + t / 2 - .05); return m; };
  const side = (z, y, d, h, col, t = .5) => { const m = box(t, h, d, col); m.position.set(R + t / 2 - .05, y, z); return m; };
  const rear = (z, y, d, h, col, t = .5) => { const m = box(t, h, d, col); m.position.set(-R - t / 2 + .05, y, z); return m; };
  for (let i = 0; i < N; i++) {
    const u = new THREE.Group(); u.position.y = i * (UH + GAP); stack.add(u);
    const body = rbox(UW, UH, UD, BODY, { r: 2.4, bevel: 1.1, side: BODY_SIDE }); body.material = [warm(BODY, .06), warm(BODY_SIDE, .3)]; u.add(body);
    // the front: a slightly darker bezel inside the rounded edge, two rack ears
    u.add(front(0, 2.1, UW - 7, UH - 4.2, BEZEL, .35, .26));
    for (const x of [-R + 1.6, R - 1.6]) { u.add(front(x, 2.6, 1.3, UH - 5.2, EAR, 1.1, .2)); u.add(front(x, UH / 2 - .5, 1.5, 1, '#a9a294', 1.5)); }
    // the drive slot: a long dark recess with a hairline lighter lip, a light strip inside it (the like's answer)
    u.add(front(-4.5, UH / 2 + .2, 26, 3.4, SLOT, .55));
    u.add(front(-4.5, UH / 2 + 3.62, 26, .22, '#f1ede5', .6));
    const strip = front(-4.5, UH / 2 + 1.55, 22, .55, DARK, .62); u.add(strip); strips.push({ m: strip, i });
    // fine vent slits under the slot
    for (let k = 0; k < 11; k++) u.add(front(-16.5 + k * 2.4, 3.2, .9, 2.6, '#8f887b', .42, .1));
    // the right of the front: a power button and a row of four status LEDs (power, two activity, one amber)
    const btn = new THREE.Mesh(btnG, mat('#b9b2a4')); btn.position.set(15.6, UH / 2 + 1.6, F + .2); u.add(btn);
    const btnIn = new THREE.Mesh(btnInG, mat('#8e887c')); btnIn.position.set(15.6, UH / 2 + 1.6, F + .25); u.add(btnIn);
    u.add(front(12.6, 3.0, 8.8, 2.4, '#d4cdbf', .45, .22));
    [['power', '#8dffb8'], ['act', '#7df0ff'], ['act', '#8dffb8'], ['amber', '#ffc35a']].forEach(([kind, col], k) => {
      const m = new THREE.Mesh(ledG, ledOff); m.position.set(9.6 + k * 2, 4.2, F + .5); u.add(m);
      leds.push({ m, i, k, kind, on: glow(col) });
    });
    // the side: a bank of vent slits near the front
    for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++) { const v = side(F - 6 - k * 2.3, 3.4 + r * 2.6, 1.1, 1.3, '#968f82', .3); v.material = warm('#968f82', .12); u.add(v); }
    // toward the phone: the rear panel, a fan behind a grille, two ports
    u.add(rear(0, 1.8, UD - 6, UH - 3.6, '#ddd6c9', .35));
    const fan = new THREE.Mesh(fanG, mat('#3a3833')); fan.position.set(-R - .2, UH / 2, -9); u.add(fan);
    const hub = new THREE.Mesh(fanHubG, mat('#6b675f')); hub.position.set(-R - .3, UH / 2, -9); u.add(hub);
    for (let k = 0; k < 5; k++) u.add(rear(-9, UH / 2 - 4.4 + k * 2.2, 11, .35, '#b5ae9f', .7));
    for (const [z, w] of [[5, 5], [12, 3.2]]) { u.add(rear(z, UH / 2 - 1, w, 2.4, DARK, .55)); u.add(rear(z, UH / 2 - .6, w - 1.2, 1.2, '#7c776d', .62)); }
    // the slim dark gap under the next unit
    if (i < N - 1) { const gap = box(UW - 5, GAP + .1, UD - 5, '#6f695e'); gap.position.y = UH - .05; u.add(gap); }
  }
  // close soft shadows: the stack casts, its units shade each other; the LEDs and strips cast nothing
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  for (const l of leds) l.m.castShadow = false;
  for (const s of strips) s.m.castShadow = false;
  g.userData = { leds, strips, ledOff, stripOff: mat(DARK), stripOn: glow(P.signal), hot: glow(P.signal) };
  return g;
}
// a fixed number in [0, 1) for each LED and salt (no randomness: the same LED always has the same rhythm)
function __dcHash(a, b) { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }
function update(g, p, ch) {
  const u = g.userData, t = Number.isFinite(ch.blink) ? ch.blink : 0, lit = (ch.lit ?? 0) > .5;
  for (const l of u.leds) {
    let on;
    if (lit && l.i === 1) on = true;
    else if (l.kind === 'power') on = true;
    else if (l.kind === 'amber') { const per = 1.6 + __dcHash(l.i, 3) * 1.4; on = ((t / per + __dcHash(l.i, 5)) % 1) < .5; }
    else {
      // activity: bursts of quick flicker, then rests, each LED its own pace
      const per = .11 + __dcHash(l.i, l.k) * .16, burst = 1.2 + __dcHash(l.i + 9, l.k) * 1.6, ph = __dcHash(l.k, l.i + 4);
      const inBurst = ((t / burst + ph) % 1) < .62;
      on = inBurst && ((t / per + ph * 3.7) % 1) < .55;
    }
    const want = !on ? u.ledOff : lit && l.i === 1 ? u.hot : l.on;
    if (l.m.material !== want) l.m.material = want;
  }
  for (const s of u.strips) { const want = lit && s.i === 1 ? u.stripOn : u.stripOff; if (s.m.material !== want) s.m.material = want; }
}
