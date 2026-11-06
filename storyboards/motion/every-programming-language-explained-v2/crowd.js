// Hundreds of tiny embedded screens over the board (spots [[x, z, name index, wake order 0..1], …]), each a little black
// module with a small panel that is dark until wake passes its order, then, for about half of them (share; the rest
// stay dark), shows a programming language's name (names) as an instrument display in miniature: the name in dots over
// a small warm bar chart or a thin signal. Each screen's traces (traces: [[x0, z0, x1, z1, wake order], …] segments
// lying on the board) are copper on the board all the time; a lit screen's light amber as wake passes them, so the lit
// traces run back into the one processor every screen talks to. wake going back down puts them out again.
const FONT = {" ": "0000000", "!": "4444404", "\"": "aa00000", "#": "aavavaa", "$": "4fke5u4", "%": "op248j3", "&": "cik8lid", "'": "4400000", "(": "2488842", ")": "8422248", "*": "04lel40", "+": "044v440", ",": "0000c48", "-": "000v000", ".": "00000cc", "/": "01248g0", "0": "ehjlphe", "1": "4c4444e", "2": "eh1248v", "3": "v2421he", "4": "26aiv22", "5": "vgu11he", "6": "68guhhe", "7": "v124888", "8": "ehhehhe", "9": "ehhf12c", ":": "0cc0cc0", ";": "0cc0c48", "<": "248g842", "=": "00v0v00", ">": "8421248", "?": "eh12404", "@": "eh1dlle", "A": "ehhvhhh", "B": "uhhuhhu", "C": "ehggghe", "D": "sihhhis", "E": "vgguggv", "F": "vgguggg", "G": "ehgnhhf", "H": "hhhvhhh", "I": "e44444e", "J": "72222ic", "K": "hikokih", "L": "ggggggv", "M": "hrllhhh", "N": "hhpljhh", "O": "ehhhhhe", "P": "uhhuggg", "Q": "ehhhlid", "R": "uhhukih", "S": "fgge11u", "T": "v444444", "U": "hhhhhhe", "V": "hhhhha4", "W": "hhhllla", "X": "hha4ahh", "Y": "hha4444", "Z": "v1248gv", "[": "e88888e", "\\": "0g84210", "]": "e22222e", "^": "4ah0000", "_": "000000v", "`": "8400000", "a": "00e1fhf", "b": "ggmphhu", "c": "00egghe", "d": "11djhhf", "e": "00ehvge", "f": "698s888", "g": "0fhhf1e", "h": "ggmphhh", "i": "40c444e", "j": "20622ic", "k": "ggikoki", "l": "c44444e", "m": "00qllhh", "n": "00mphhh", "o": "00ehhhe", "p": "00uhugg", "q": "00djf11", "r": "00mpggg", "s": "00ege1u", "t": "88s8896", "u": "00hhhjd", "v": "00hhha4", "w": "00hhlla", "x": "00ha4ah", "y": "00hhf1e", "z": "00v248v", "{": "2448442", "|": "4444444", "}": "8442448", "~": "008l200", "\u2014": "000v000", "\u2019": "4400000"};
const PAL = ['#1d2b53', '#7e2553', '#008751', '#ab5236', '#5f574f', '#29adff', '#ff004d', '#ffa300', '#ffec27', '#00e436', '#83769c', '#ff77a8', '#fff1e8', '#c2c3c7'];
function glyph(c, ch, x, y) {
  const g = FONT[ch] || FONT['?'];
  for (let r = 0; r < 7; r++) { const v = parseInt(g[r], 32); for (let k = 0; k < 5; k++) if (v & (16 >> k)) c.fillRect(x + k, y + r, 1, 1); }
}
function build(p) {
  const g = new THREE.Group(), names = (p.names || ['C']).map(String), spots = p.spots || [], traces = p.traces || [];
  const CW = 160, CH = 72, cols = 8, rows = Math.ceil(names.length / cols), PX = Number(p.px) || .08, sw = CW * PX, sh = CH * PX, lift = 1.6;
  const r = rng(Number(p.seed) || 5), WARM = ['#ff4b2b', '#ff7a33', '#ffb03a', '#ffe066'];
  // one atlas of every name's panel: an instrument display in miniature (hairline frame, the name in dots, a chart or a signal)
  const atlas = surface(CW * cols, CH * rows, 'crowd-atlas2-' + names.join(','), (c) => {
    names.forEach((name, i) => {
      const ox = (i % cols) * CW, oy = Math.floor(i / cols) * CH;
      c.fillStyle = '#06080a'; c.fillRect(ox, oy, CW, CH);
      c.strokeStyle = '#2f373e'; c.lineWidth = 1; c.strokeRect(ox + 3.5, oy + 3.5, CW - 7, CH - 7);
      const cell = Math.min(2.6, (CW - 20) / (Math.max(4, name.length) * 6));
      c.fillStyle = '#e9edf0';
      [...name.slice(0, 10)].forEach((ch, k) => { const g = FONT[ch] || FONT['?']; for (let rr = 0; rr < 7; rr++) { const v = parseInt(g[rr], 32); for (let q = 0; q < 5; q++) if (v & (16 >> q)) c.fillRect(ox + 10 + (k * 6 + q) * cell, oy + 10 + rr * cell, cell * .8, cell * .8); } });
      if (i % 2 === 0) {
        // a stacked bar chart in warm tones
        for (let k = 0; k < 24; k++) { let y = oy + CH - 9; const hgt = 6 + 14 * Math.abs(Math.sin(k * .45 + i)); for (let lv = 0; lv < 4; lv++) { const hh = hgt * (.18 + .1 * lv); c.fillStyle = WARM[3 - lv]; c.fillRect(ox + 10 + k * 5.8, y - hh, 4, hh); y -= hh; } }
      } else {
        // a signal: a thin wave in one accent, its baseline ticks
        c.strokeStyle = ['#a8f05a', '#ff9d2e', '#5ad8ff'][i % 3]; c.lineWidth = 1.4; c.beginPath();
        for (let x = 0; x <= CW - 20; x += 2) { const y = oy + CH - 20 + Math.sin(x * .16 + i) * 7 * (i % 4 ? 1 : .3); if (x) c.lineTo(ox + 10 + x, y); else c.moveTo(ox + 10 + x, y); }
        c.stroke(); c.fillStyle = '#2f373e'; for (let x = 10; x < CW - 10; x += 12) c.fillRect(ox + x, oy + CH - 9, 1, 4);
      }
    });
  }, 1);
  const tex = atlas.material.map; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.needsUpdate = true;
  const panelM = new THREE.MeshBasicMaterial({ map: tex, fog: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const unit = new THREE.BoxGeometry(1, 1, 1), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const bodies = new THREE.InstancedMesh(unit, mat(P.part), spots.length), glass = new THREE.InstancedMesh(unit, mat('#0b0d10'), spots.length);
  spots.forEach(([x, z], i) => {
    bodies.setMatrixAt(i, m4.compose(v.set(x, lift / 2, z), q, s.set(sw + 2.4, lift, sh + 3)));
    glass.setMatrixAt(i, m4.compose(v.set(x, lift + .05, z - .4), q, s.set(sw + .6, .1, sh + .6)));
  });
  for (const m of [bodies, glass]) { m.instanceMatrix.needsUpdate = true; m.frustumCulled = false; g.add(m); }
  // each screen's lit panel: its own plane, its uvs on its name's cell of the atlas
  const panels = spots.map(([x, z, ni]) => {
    const i = ni % names.length, u0 = (i % cols) / cols, u1 = u0 + 1 / cols, v1 = 1 - Math.floor(i / cols) / rows, v0 = v1 - 1 / rows;
    const geo = new THREE.PlaneGeometry(sw, sh); const uv = geo.attributes.uv;
    uv.setXY(0, u0, v1); uv.setXY(1, u1, v1); uv.setXY(2, u0, v0); uv.setXY(3, u1, v0); geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, panelM); m.position.set(x, lift + .12, z - .4); m.visible = false; m.userData.flat = true; g.add(m);
    return m;
  });
  // which screens light (about share of them, picked by the seed), and their traces in the order they light; every
  // trace is copper on the board whether its screen is lit or not
  const share = Number(p.share ?? .5), pick = rng((Number(p.seed) || 5) * 31 + 7), lights = spots.map(() => pick() < share);
  const spotOf = (x0, z0) => { let best = 0, bd = 1e9; spots.forEach(([x, z], i) => { const d = (x - x0) ** 2 + (z - z0) ** 2; if (d < bd) { bd = d; best = i; } }); return best; };
  const owner = traces.map(([x0, z0]) => spotOf(x0, z0));
  const copper = new THREE.InstancedMesh(unit, new THREE.MeshStandardMaterial({ color: new THREE.Color('#6c7279'), metalness: .5, roughness: .42 }), Math.max(1, traces.length));
  traces.forEach(([x0, z0, x1, z1], n) => { const len = Math.hypot(x1 - x0, z1 - z0); q.setFromAxisAngle(up, -Math.atan2(z1 - z0, x1 - x0)); copper.setMatrixAt(n, m4.compose(v.set((x0 + x1) / 2, .2, (z0 + z1) / 2), q, s.set(len + .2, .07, .22))); });
  copper.instanceMatrix.needsUpdate = true; copper.frustumCulled = false; copper.userData.flat = true; g.add(copper);
  const order = traces.map((t, i) => [t[4] ?? 0, i]).filter(([, i]) => lights[owner[i]]).sort((a, b) => a[0] - b[0]);
  const lit = new THREE.InstancedMesh(unit, new THREE.MeshBasicMaterial({ color: new THREE.Color('#c47d27'), fog: false }), Math.max(1, order.length));
  order.forEach(([, i], n) => {
    const [x0, z0, x1, z1] = traces[i], len = Math.hypot(x1 - x0, z1 - z0);
    q.setFromAxisAngle(up, -Math.atan2(z1 - z0, x1 - x0));
    lit.setMatrixAt(n, m4.compose(v.set((x0 + x1) / 2, .25, (z0 + z1) / 2), q, s.set(len + .2, .08, .2)));
  });
  lit.instanceMatrix.needsUpdate = true; lit.count = 0; lit.frustumCulled = false; lit.userData.flat = true; g.add(lit);
  g.userData = { panels, lights, wakes: spots.map(sp => sp[3] ?? 0), lit, traceWakes: order.map(o => o[0]) };
  return g;
}
function update(g, p, ch) {
  const u = g.userData, w = ch.wake ?? 0;
  u.panels.forEach((m, i) => { m.visible = u.lights[i] && w >= u.wakes[i]; });
  let n = 0; while (n < u.traceWakes.length && u.traceWakes[n] <= w) n++;
  u.lit.count = n;
}
