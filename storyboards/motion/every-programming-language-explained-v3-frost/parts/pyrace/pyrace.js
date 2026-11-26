// Python's paradox (chapter 9, scene 34): two lanes on the paper counting to a million, C's and Python's (their logos at
// the start), each a dark track with a bar filling it and the count at its end: C's bar is across at once, Python's
// creeps; under them a big numeral, 50× SLOWER. Beside them a podium: three steps, Python's logo on the top one,
// JavaScript and Java below, #1 MOST POPULAR in front.
// run 0 → 1 the race (C done within its first tenth, Python at 2% by the end); num 0 → 1 the numeral; podium 0 → 1 the
// steps rise one after another, the logos and the line come in.
const __prK = { TRACK: '#d3d7dd', TRACKS: '#c3c8cf', /* (frosted) light tracks */ C: P.right, PY: P.wrong, INK: P.ink, SOFT: P.inkSoft, RED: P.wrong, STEP: P.paper, STEPS: '#c6c9ce' };
const __prL = 420;
function __prC(v) { return Math.max(0, Math.min(1, v)); }
function __prWn(v, a, b) { return __prC((v - a) / (b - a)); }
function __prE(k) { const t = __prC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

// fade 0 → 1: the whole part fades away together (its own materials, cloned once); applied after everything else
function __prFade(g, U, k) {
  if (k <= .0005 && !U.fd) { g.visible = g.visible !== false; return; }
  if (!U.fd) { U.fd = true; const one = (m) => { const c = m.clone(); c.transparent = true; c.userData = { ...(c.userData || {}), op0: m.opacity ?? 1 }; return c; }; g.traverse(o => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material); }); }
  // (each material's base: what update set this frame, or its own opacity if update left it; never the fade's own last value)
  g.traverse(o => { if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m.userData.op0 == null) { m.transparent = true; m.userData.op0 = 1; } const base = m.userData.fx != null && Math.abs(m.opacity - m.userData.fx) < 1e-6 ? m.userData.op0 : m.opacity; if (m.userData.fx == null || base !== m.userData.op0) m.userData.op0 = base; m.opacity = base * (1 - k); m.userData.fx = m.opacity; }); });
  if (k > .998) g.visible = false;
}
function build(p) {
  const g = new THREE.Group(), U = {};
  U.lanes = [['c-logo-2', 'C', __prK.C, -36], ['python-logo', 'PYTHON', __prK.PY, 36]].map(([lg, name, col, z]) => {
    const o = new THREE.Group(); o.position.z = z; g.add(o);
    // (frosted, the creator's comment 1107: "make light like behind muted glass material") each lane is a tube of frosted glass on a
    // light base, its bar a light inside it (unlit, opaque: the glass blurs it to a glow)
    o.add(rbox(__prL, 2.4, 34, __prK.TRACK, { r: 4, side: __prK.TRACKS }));
    const tube = rbox(__prL, 13, 34, '#ffffff', { r: 5, bevel: 1.4 }); tube.material = frostGlass({ trans: .9, rough: .24, thick: 5 }); tube.position.y = 2.2; o.add(tube);
    const bar = rbox(1, 6.5, 21, col, { r: 1.5 }); bar.material = new THREE.MeshBasicMaterial({ color: new THREE.Color(col), fog: false }); bar.castShadow = false; bar.position.set(-__prL / 2 + 6, 5, 0); o.add(bar);
    // (comment 818) Python's bar has its own materials: it turns from the alarm red to the green of right as np hands the loop to C
    if (name === 'PYTHON') bar.material = (Array.isArray(bar.material) ? bar.material : [bar.material]).map(m => m.clone()), bar.material.length === 1 && (bar.material = bar.material[0]);
    const pr = ink(170, 40, (c, W, H, s) => txt(c, (s?.n ?? 0).toLocaleString('en-US'), 4, H / 2 + 1, 17, { font: 'mono', weight: 700, col: __prK.INK, base: 'middle' }), { ppu: 8, state: { n: 0 } });
    pr.position.set(__prL / 2 + 92, .05, 0); pr.material.depthWrite = false; o.add(pr);
    const lp = ink(150, 40, (c, W, H) => { logo(c, lg, 4, 5, 30, 30); txt(c, name, 42, H / 2 + 1, 15, { font: 'cond', weight: 800, col: __prK.INK, base: 'middle', track: .1 }); }, { ppu: 8, state: 1 });
    lp.position.set(-__prL / 2 - 82, .05, 0); lp.material.depthWrite = false; o.add(lp);
    return { o, bar, pr };
  });
  U.num = ink(320, 70, (c, W, H) => txt(c, '50× SLOWER', W / 2, H / 2 + 2, 46, { font: 'cond', weight: 800, col: __prK.RED, align: 'center', base: 'middle', track: .04 }), { ppu: 6, state: 1 });
  // (comment 433) what the race counts and its one clock: ADDITIONS IN t MS under the lanes, the timer running while
  // both bars fill and stopping for both at once
  U.clk = ink(360, 34, (c, W, H, s) => { const t = (s?.t ?? 0).toFixed(2), a = 'ADDITIONS IN ', b = ' MS';
    const wa = txt(c, a, 0, -999, 17, { font: 'cond', weight: 800, col: 'rgba(0,0,0,0)', track: .08 }), wt = txt(c, t, 0, -999, 17, { font: 'mono', weight: 700, col: 'rgba(0,0,0,0)' }), wb = txt(c, b, 0, -999, 17, { font: 'cond', weight: 800, col: 'rgba(0,0,0,0)', track: .08 });
    let x = (W - wa - wt - wb) / 2; x += txt(c, a, x, H / 2 + 1, 17, { font: 'cond', weight: 800, col: __prK.INK, base: 'middle', track: .08 });
    x += txt(c, t, x, H / 2 + 1, 17, { font: 'mono', weight: 700, col: __prK.INK, base: 'middle' }); txt(c, b, x, H / 2 + 1, 17, { font: 'cond', weight: 800, col: __prK.INK, base: 'middle', track: .08 }); }, { ppu: 8, state: { t: 0 } });
  U.clk.position.set(0, .05, 76); U.clk.material.depthWrite = false; U.clk.material.transparent = true; g.add(U.clk);
  U.num.position.set(0, .05, 140); U.num.material.depthWrite = false; U.num.material.transparent = true; g.add(U.num);
  // the podium, right of the lanes
  const px = __prL / 2 + 290;
  U.steps = [[0, 74, 'python-logo'], [-64, 50, 'javascript-logo'], [64, 34, 'java-logo']].map(([dx, h, lg]) => {
    const o = new THREE.Group(); o.position.set(px + dx, 0, 0); g.add(o);
    // (frosted, the creator's comment 1108: "cubes should be glowing from inside through muted like glass") each step frosted glass lit in its language's colour
    { const gb = glassBox(62, h, 56, { r: 3, core: .62, tint: .24 }); gb.userData.glow(({ 'python-logo': '#4f93d0', 'javascript-logo': '#f2c230', 'java-logo': '#e9733a' })[lg], .85); o.add(gb); }
    const t = ink(44, 44, (c, W, H) => logo(c, lg, 2, 2, W - 4, H - 4), { ppu: 10, state: 1 }); t.position.y = h + .2; t.material.depthWrite = false; o.add(t);
    return { o, h };
  });
  U.pod = ink(220, 40, (c, W, H) => txt(c, '#1 MOST POPULAR', W / 2, H / 2 + 1, 19, { font: 'cond', weight: 800, col: __prK.INK, align: 'center', base: 'middle', track: .08 }), { ppu: 8, state: 1 });
  U.pod.position.set(px, .05, 66); U.pod.material.depthWrite = false; U.pod.material.transparent = true; g.add(U.pod);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); [U.num, U.pod, U.clk].forEach(m => { m.castShadow = false; });
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, C = __prC, W = __prWn, E = __prE;
  const on = C(ch.on ?? 1), run = C(ch.run ?? 0), num = C(ch.num ?? 0), pod = C(ch.pod ?? 0);
  g.visible = on > .002; const ok = E(on); U.lanes.forEach(L => { L.o.scale.set(1, Math.max(.001, ok), 1); });
  // (2026-11-16) np 0 → 1: one line hands the loop to C: Python's bar runs on to the finish, level with C's
  const npk = E(C(ch.np ?? 0)), fill = [run, .02 * run + (1 - .02 * run) * npk];
  // (comment 433) the shared clock: 0 → 1 ms while both bars fill on it, stopped for both at once
  U.clk.material.opacity = ok; reink(U.clk, { t: run });
  U.num.visible = false; // (comment 533) no headline repeating the voice: the bars show it
  { const pb = U.lanes[1].bar, cc = new THREE.Color(__prK.PY).lerp(new THREE.Color(__prK.C), Math.round(npk * 24) / 24); (Array.isArray(pb.material) ? pb.material : [pb.material]).forEach(m => m.color.copy(cc)); }
  U.lanes.forEach((L, i) => { const f = fill[i], w = Math.max(.001, (__prL - 12) * f); L.bar.scale.x = w; L.bar.position.x = -__prL / 2 + 6 + w / 2; L.bar.visible = f > .0005;
    reink(L.pr, { n: Math.round(1e6 * f / (i ? 1 : 1)) }); });
  U.steps.forEach((S, i) => { const k = E(W(pod, i * .2, i * .2 + .5)); S.o.visible = k > .002; S.o.scale.set(1, Math.max(.001, k), 1); });
  U.pod.material.opacity = W(pod, .6, 1);
  __prFade(g, g.userData, Math.max(0, Math.min(1, ch.fade ?? 0)));
}
