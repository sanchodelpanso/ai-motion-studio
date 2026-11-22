// A callout tag: a small paper card with a real logo and one word (a language where the like meets it, a stage of a
// path), standing at its node's place, with a thin leader line from its edge to the point it names (to: [x, y, z] from
// the tag's middle; none when left out), ending in a small dot. on 0 → 1 it switches on (the card and its line drawn in);
// grey 0 → 1 turns its logo and word grey.
const MONO_T = '"JetBrains Mono", Menlo, monospace';
function build(p) {
  const g = new THREE.Group(), w = Number(p.w) || 60, d = Number(p.d) || 24, word = String(p.word || ''), id = String(p.logo || '');
  const draw = (c, cw, cd, s) => {
    const grey = s && s.grey;
    c.fillStyle = P.card; rr(c, 0, 0, cw, cd, 2); c.fill();
    const lw = id ? cd * .82 * (Number(p.lw) || 1) : 0;
    if (id) logo(c, id, cd * .1, cd * .09, lw, cd * .82, grey ? '#b3b1aa' : undefined);
    const wd = s && s.alt && p.word2 ? String(p.word2) : word;
    if (wd) txt(c, wd.toUpperCase(), lw + cd * .26, cd * .5, cd * .46, { font: 'cond', weight: 700, col: grey ? '#b3b1aa' : P.ink, base: 'middle', max: cw - lw - cd * .4 });
  };
  const body = card(w, d, draw, { ppu: 24, state: { grey: false }, t: .6 });
  g.add(body);
  const to = Array.isArray(p.to) && p.to.length === 3 ? p.to.map(Number) : null;
  let lead = null, end = null;
  if (to) {
    const from = [Math.sign(to[0]) * w / 2 * (Math.abs(to[0]) > Math.abs(to[2]) * 1.2 ? 1 : 0), .3, Math.abs(to[0]) > Math.abs(to[2]) * 1.2 ? 0 : Math.sign(to[2]) * d / 2];
    lead = rod(from, to, .22, P.ink); g.add(lead);
    end = new THREE.Mesh(new THREE.SphereGeometry(.9, 12, 8), glow(P.ink)); end.position.set(...to); g.add(end);
  }
  g.userData = { body, print: body.userData.print, lead, end };
  return g;
}
function update(g, p, ch) {
  const k = ease(ch.on ?? 1), u = g.userData;
  // a tag floats beside what it names: no shadow on the paper under it
  if (!u.quiet) { u.quiet = true; g.traverse(o => { if (o.isMesh) o.castShadow = false; }); }
  u.body.scale.setScalar(Math.max(.001, k)); u.body.visible = k > .01;
  if (u.lead) { u.lead.visible = k > .01; u.lead.scale.x = u.lead.scale.z = 1; u.end.visible = k > .95; }
  reink(u.print, { grey: (ch.grey ?? 0) > .5, alt: (ch.alt ?? 0) > .5 });
}
