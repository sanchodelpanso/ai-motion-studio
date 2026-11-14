// A callout tag: ink type lying flat at its node's place, as the references letter their parts: a real logo in its
// colours and one word in condensed capitals, printed with no card under them (no fill, no lift, no shadow), and a
// thin leader line from the type's edge to the point it names (to: [x, y, z] from the tag's middle; none when left
// out), ending in a small dot. on 0 → 1 it switches on (the type printed in, then its line); grey 0 → 1 turns its logo
// and word grey (soft ink).
function build(p) {
  const g = new THREE.Group(), w = Number(p.w) || 60, d = Number(p.d) || 24, word = String(p.word || ''), id = String(p.logo || '');
  const draw = (c, cw, cd, s) => {
    const grey = s && s.grey, col = grey ? P.inkFaint : P.ink;
    const lh = cd * .74, lw = id ? lh * (Number(p.lw) || 1) : 0;
    if (id) logo(c, id, cd * .13, cd * .13, lw, lh, grey ? P.inkFaint : undefined);
    const wd = s && s.alt && p.word2 ? String(p.word2) : word;
    if (wd) txt(c, wd.toUpperCase(), (id ? lw + cd * .3 : cd * .13), cd * .5, cd * .5, { font: 'cond', weight: 800, col, base: 'middle', track: .04, max: cw - lw - cd * .45 });
  };
  const body = ink(w, d, draw, { ppu: 24, state: { grey: false, alt: false } });
  body.position.y = .06; g.add(body);
  const to = Array.isArray(p.to) && p.to.length === 3 ? p.to.map(Number) : null;
  let lead = null, end = null, L = 0;
  if (to) {
    const side = Math.abs(to[0]) > Math.abs(to[2]) * 1.2;
    const from = [side ? Math.sign(to[0]) * w / 2 : 0, .06, side ? 0 : Math.sign(to[2]) * d / 2];
    lead = rod(from, to, .22, P.ink); L = lead.scale.y; g.add(lead);
    end = new THREE.Mesh(new THREE.SphereGeometry(.9, 12, 8), glow(P.ink)); end.position.set(...to); g.add(end);
  }
  g.userData = { body, print: body, lead, end, L };
  return g;
}
function update(g, p, ch) {
  const k = ease(ch.on ?? 1), u = g.userData;
  // print on the page: nothing to cast a shadow
  if (!u.quiet) { u.quiet = true; g.traverse(o => { if (o.isMesh) o.castShadow = false; }); }
  g.visible = k > .01;
  u.body.material.opacity = Math.max(0, Math.min(1, k * 1.6));
  if (u.lead) { const f = Math.max(0, Math.min(1, (k - .35) / .6)); u.lead.visible = f > 0; u.lead.scale.y = Math.max(1e-4, u.L * f); u.end.visible = k > .95; }
  reink(u.print, { grey: (ch.grey ?? 0) > .5, alt: (ch.alt ?? 0) > .5 });
}
