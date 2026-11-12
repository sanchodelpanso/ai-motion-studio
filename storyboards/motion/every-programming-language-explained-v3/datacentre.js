// The data centre, far away: one server rack standing on the paper, after the creator's picture (comment 152). A black
// cabinet without outlines, its tones stepping under the one soft light: the front (toward the phone, -x) a column of
// server units, each with a lighter top edge and a short row of small status lights at its right end; a vented base;
// two banks of louvres low on its side (+z). The like's dotted road arrives at its front.
// lit 0 -> 1: one unit's lights wake orange (where the like is); the others stay a dim warm grey (orange is the like's).
// w, d: the footprint takes give it (kept so they still place it); the rack stands in its middle.
const RW = 40, RD = 40, RH = 96;
function build(p) {
  const g = new THREE.Group();
  g.add(rbox(RW, RH, RD, '#2b2d31', { r: 1.2, side: '#1c1d20' }));
  const fx = -RW / 2;
  // the door's rim: a thin lighter frame round the front
  for (const [y, h] of [[RH - 5, 1.2], [4, 1.2]]) { const b = box(.8, h, RD - 4, '#3a3d42'); b.position.set(fx - .2, y, 0); g.add(b); }
  for (const z of [-RD / 2 + 2.6, RD / 2 - 2.6]) { const b = box(.8, RH - 9, 1.2, '#3a3d42'); b.position.set(fx - .2, 5, z); g.add(b); }
  // the server units
  const top = RH - 7, bot = 21, n = 7, uh = (top - bot) / n;
  const idle = mat('#8c8474'), on = glow(P.signal), hot = [];
  for (let i = 0; i < n; i++) {
    const y = bot + i * uh;
    const u = box(1.4, uh - 1.3, RD - 9, '#222428'); u.position.set(fx - .5, y + .65, 0); g.add(u);
    const e = box(1.6, .45, RD - 9, '#41444a'); e.position.set(fx - .6, y + uh - 1.1, 0); g.add(e);
    const hd = box(1.8, .5, 7, '#4a4d53'); hd.position.set(fx - .7, y + uh * .42, -RD / 2 + 9); g.add(hd);
    for (let k = 0; k < 5; k++) {
      const l = box(.6, 1, 1, '#8c8474'); l.material = idle; l.position.set(fx - 1.4, y + uh * .38, RD / 2 - 14 + k * 1.9); g.add(l);
      if (i === 4) hot.push(l);
    }
  }
  // the vented base
  const base = box(1.2, 13, RD - 9, '#18191c'); base.position.set(fx - .4, 6.5, 0); g.add(base);
  for (let k = 0; k < 5; k++) { const s = box(1.4, .6, RD - 11, '#303237'); s.position.set(fx - .5, 8 + k * 2.2, 0); g.add(s); }
  // louvres low on the side
  for (const cx of [-9, 7]) for (let k = 0; k < 7; k++) { const s = box(10, .55, .6, '#121315'); s.position.set(cx, 6 + k * 1.7, RD / 2 + .05); g.add(s); }
  // a short soft contact shadow on the paper (the finish: never a big cast block)
  const pad = ink(RW + 26, RD + 26, (c, w, d) => {
    const gr = c.createRadialGradient(w * .56, d * .56, 2, w * .56, d * .56, w * .5);
    gr.addColorStop(0, 'rgba(60,50,35,.32)'); gr.addColorStop(.55, 'rgba(60,50,35,.16)'); gr.addColorStop(1, 'rgba(60,50,35,0)');
    c.fillStyle = gr; c.fillRect(0, 0, w, d);
  }, { ppu: 6 });
  pad.position.set(3, .03, 3); g.add(pad);
  g.userData = { hot, idle, on, lit: false, pad };
  return g;
}
function update(g, p, ch) {
  const u = g.userData, lit = (ch.lit ?? 0) > .5;
  if (!u.flat) { u.flat = true; g.traverse(o => { if (o.isMesh) { o.castShadow = false; if (o !== u.pad) o.receiveShadow = false; } }); }
  if (u.lit !== lit) { u.lit = lit; for (const m of u.hot) m.material = lit ? u.on : u.idle; }
}
