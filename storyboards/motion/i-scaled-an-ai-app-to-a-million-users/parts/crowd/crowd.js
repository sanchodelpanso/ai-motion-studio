// A crowd drawn by hand on the paper (the creator's scene 3 pictures: "From 10 users…" a handful of small figures,
// "…to one million" a sea of them): tiny pen figures (a head, a body, arms and legs, each a little different) packed
// in a soft oval round the node, lying on the paper. params.max (how many at most), params.r (mm, the oval's half
// width; its depth .72 of it), params.size (mm, a figure's height), params.seed. Channel n (0 → 1): how many show,
// filling outward from the middle, each popping in with a small overshoot.
function build(p) {
  const N = Math.max(1, Number(p.max) || 600), R = Number(p.r) || 300, RZ = R * .72, S = Number(p.size) || 11, rnd = DS.rng(Number(p.seed) || 9);
  const W = 2 * R + 4 * S, D = 2 * RZ + 4 * S, gold = 2.39996;
  // a sunflower spiral, so figures fill evenly at any count, jittered so it never reads as a pattern
  const F = Array.from({ length: N }, (_, i) => { const f = Math.sqrt((i + .5) / N), a = i * gold; return { x: Math.cos(a) * f * R + (rnd() - .5) * S * .9, z: Math.sin(a) * f * RZ + (rnd() - .5) * S * .9, k: .82 + rnd() * .36, lean: (rnd() - .5) * .25, arms: rnd(), legs: rnd(), ink: .78 + rnd() * .2 }; });
  const draw = (c, w, h, s) => {
    c.clearRect(0, 0, w, h); const n = Math.min(N, (s?.n ?? 0) * N); if (n <= 0) return;
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (let i = 0; i < Math.ceil(n); i++) {
      const f = F[i], pop = Math.min(1, n - i), sc = f.k * S * (pop < 1 ? .4 + .6 * pop : 1), x = w / 2 + f.x, y = h / 2 + f.z;
      c.save(); c.translate(x, y); c.rotate(f.lean); c.strokeStyle = c.fillStyle = `rgba(42,38,34,${f.ink * Math.min(1, pop * 2)})`; c.lineWidth = Math.max(.5, sc * .085);
      const hr = sc * .13, top = -sc * .5;
      c.beginPath(); c.arc(0, top + hr, hr, 0, 6.283); c.fill();                                     // the head
      c.beginPath(); c.moveTo(0, top + hr * 2.1); c.lineTo(0, top + sc * .62); c.stroke();          // the body
      const ay = top + sc * .34, aw = sc * .2, up = f.arms < .15 ? -sc * .18 : f.arms > .85 ? sc * .08 : 0;   // a few wave
      c.beginPath(); c.moveTo(-aw, ay + up); c.lineTo(0, top + sc * .3); c.lineTo(aw, ay + (f.arms < .15 ? sc * .05 : up)); c.stroke();
      const ly = top + sc * .62, lw = sc * (.12 + f.legs * .06);
      c.beginPath(); c.moveTo(-lw, top + sc); c.lineTo(0, ly); c.lineTo(lw, top + sc); c.stroke();
      c.restore();
    }
  };
  const print = DS.print(W, D, draw, { ppu: 5, lit: true, rough: .95, y: .6, state: { n: -1 } });
  const o = new THREE.Group(); o.add(DS.named(print, 'crowd')); o.userData.k = { print };
  return o;
}
function update(o, p, ch) { DS.reprint(o.userData.k.print, { n: Math.round(DS.clamp01(ch.n ?? 0) * 2000) / 2000 }); }
