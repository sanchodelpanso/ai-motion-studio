// The copy and the note (chapter 3, scene 13 "hand another function a two-megabyte photo …"): two lanes on the paper. The
// copy's: the video's thumbnail as a thick slab of layers that STAYS STANDING (a copy leaves the original whole, comment 694);
// a duplicate of each layer lifts off its top, fading in, and lands on a second slab to its left, a counter climbing toward
// 2,000,000 BYTES, until two equal piles stand. The note's lane (counter 8 BYTES, its line of code) is the lanetag part and
// the 0x5F00 slip the video's own `note` part, nodes beside this one, the slip's dashed line running to the one photo
// (comment 695). Under the copy lane its line of code, on a small code card; the counters in ink (reviews 480–482).
// a 0 → 1 the copy's progress (its counter follows); b 0 → 1 the note's counter reads 8; away 0 → 1 the lanes slide off to the right.
const __cpK = { INK: P.ink, SOFT: P.inkSoft, ORA: P.signal, GRN: P.right, SLIP: P.card };
const __cpN = 14, __cpX0 = -60, __cpX1 = -230;
function __cpC(v) { return Math.max(0, Math.min(1, v)); }
function __cpE(k) { const t = __cpC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function __cpThumb(c, W, H) { const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#a9b9e4'); g.addColorStop(1, '#8fa5dd'); /* (frosted) the photo a periwinkle slab, not navy */ c.fillStyle = g; c.fillRect(0, 0, W, H); c.fillStyle = P.signal; c.beginPath(); c.arc(W * .3, H * .45, H * .16, 0, 7); c.fill(); c.fillStyle = P.memoryInk; c.fillRect(W * .5, H * .3, W * .36, H * .1); c.fillRect(W * .5, H * .5, W * .26, H * .08); }
// (review 482) each lane's line of code on a small code card as every card of the chapter draws it (srccard): warm
// off-white, a thin dark rule, a header band with the C logo and "C", the line in DM Mono
function __cpCode(line) {
  const W = 200, H = 60; // (the header's C a size that reads on a phone: 16)
  const draw = (c, cw, chh) => { c.save(); rr(c, 0, 0, cw, chh, 5); c.clip();
      c.fillStyle = '#dadde2'; c.fillRect(0, 0, cw, 26); c.fillStyle = '#d2d5da'; c.fillRect(0, 25, cw, 1);
      logo(c, 'c-logo-2', 8, 4, 18, 18); txt(c, 'C', 33, 13.5, 16, { font: 'cond', weight: 800, col: __cpK.INK, base: 'middle', track: .12 });
      txt(c, line, 12, 43, 16, { font: 'mono', weight: 500, col: __cpK.INK, base: 'middle' }); c.restore();
    /* (creator, comment 956) no outline on a card lying on the paper */ };
  return card(W, H, draw, { t: 1.2, col: P.paper, side: '#c6c9ce', r: 5, ppu: 8, state: 1 });
}
function build(p) {
  const g = new THREE.Group(), U = {}, R = new THREE.Group(); g.add(R); U.root = R;
  // the one photo stands in the middle of the desk (its pile never moves); its copy builds on its left; the note's lane is on its right
  const layer = (i) => { const m = new THREE.Group(); { const gl = glassBox(120, 2.2, 72, { r: 2, core: .8, bevel: .4 }); gl.userData.glow('#8fa5dd', i % 2 ? .55 : .7); m.add(gl); } /* (frosted) each layer glass lit soft blue */ if (i === __cpN - 1) { const t = ink(116, 68, __cpThumb, { ppu: 6, state: 1 }); t.position.y = 2.3; t.material.depthWrite = false; m.add(t); } return m; };
  U.src = new THREE.Group(); U.src.position.set(__cpX0, 0, 0); R.add(U.src);
  U.layers = [...Array(__cpN)].map((_, i) => { const m = layer(i); m.position.y = i * 2.4; U.src.add(m); return m; });
  // a duplicate of every layer: its own material, so it can fade in as it lifts off the pile's top
  U.dupes = [...Array(__cpN)].map((_, i) => { const m = layer(i); m.traverse(o => { if (o.isMesh && !o.userData.flat) { o.material = o.material.clone(); o.material.transparent = true; } }); m.visible = false; R.add(m); return m; });
  U.cnt = ink(220, 34, (c, W, H, s) => txt(c, (s?.n ?? 0).toLocaleString('en-US') + ' BYTES', W / 2, H / 2 + 1, 19, { font: 'mono', weight: 700, col: __cpK.INK, align: 'center', base: 'middle' }), { ppu: 8, state: { n: 0 } });
  U.cnt.position.set(-150, .05, -94);
  // (creator, 2026-11-19 "not clear that we pass [the photo] so it copies and [the] pointer so it's not") under the line
  // of code, what it does: EVERY BYTE COPIED, from the first byte
  U.say = ink(240, 28, (c, W, H) => txt(c, '→ EVERY BYTE COPIED', W / 2, H / 2 + 1, 17, { font: 'cond', weight: 800, col: __cpK.INK, align: 'center', base: 'middle', track: .1 }), { ppu: 8, lit: false, state: 1 });
  U.say.position.set(-150, .05, 132); U.say.material.depthWrite = false; U.say.castShadow = false; R.add(U.say); U.cnt.material.depthWrite = false; R.add(U.cnt);
  U.codeA = __cpCode('draw(photo);'); U.codeA.position.set(-150, 0, 81); R.add(U.codeA);
  // (the note's lane — its 0 → 8 BYTES counter and draw(&photo); card — is the lanetag part, two nodes beside this one, so the slip stands between them)
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); U.cnt.castShadow = false;
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, on = __cpE(ch.on ?? 1), a = __cpC(ch.a ?? 0);
  g.visible = on > .002; g.scale.setScalar(Math.max(.001, on));
  // away 0 → 1: the lanes slide off the desk to the right, out of the frame (the camera has gone to the lockers), never shrink in view
  const aw = __cpE(ch.away ?? 0); U.root.position.x = aw * 560; U.root.visible = aw < .999;
  // the copy: a duplicate of each layer in turn lifts off the top of the standing pile (fading in), arcs left and lands on the
  // copy's pile, bottom first; the original is never touched, so two equal piles stand when the counter reaches 2,000,000
  const moved = a * __cpN, top = (__cpN - 1) * 2.4 + 2.6;
  U.dupes.forEach((m, i) => { const k = __cpE(__cpC(moved - i)), fade = Math.min(1, k / .2); m.visible = k > .001;
    m.position.set(__cpX0 + (__cpX1 - __cpX0) * k, top * (1 - k) + i * 2.4 * k + 12 * Math.sin(Math.PI * k), 0);
    // (frosted) see-through only while fading in: a glass layer's light inside is drawn only while it is opaque
    m.traverse(o => { if (o.isMesh) { const tr = fade < .999; if (o.material.transparent !== tr) { o.material.transparent = tr; o.material.needsUpdate = true; } o.material.opacity = fade; } }); });
  reink(U.cnt, { n: Math.round(2e6 * a / 1000) * 1000 });
  U.say.visible = a > .01;
}
