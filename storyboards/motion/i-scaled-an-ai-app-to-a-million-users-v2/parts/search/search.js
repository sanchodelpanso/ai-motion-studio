// The search bar (the roadmap picture): a long porcelain pill lying on the paper, a magnifier at its left and the query
// in quotes typed into it (p.query); p.stand: standing facing +z over the picture (p.tilt back by the camera's pitch to
// face it, as the picture's bar floats over the tiles). type (0 → 1) the query types itself in; caret (0 / 1) the caret.
function build(p) {
  const q = String(p.query ?? 'how to learn backend development'), px = Number(p.px) || 15, w = Number(p.w) || Math.max(260, textW(`"${q}"`, px) + px * 6), d = px * 3.6, t = 12, o = new THREE.Group();
  const body = new THREE.Group(); body.add(slab(w, t, d, mat(P.clay), { r: d / 2 - .1, b: 4, bb: 2 }));
  const face = decal(w - 8, d - 8, (c, W, H, st) => {
    icon(c, 'search', px * .9, H / 2 - px * .85, px * 1.7, { col: P.line, w: 1.8 });
    const n = Math.round(st.type * q.length), shown = n ? `"${q.slice(0, n)}${n === q.length ? '"' : ''}` : '';
    const x = px * 3.4, wd = write(c, shown, x, H / 2, px, { col: P.ink });
    if (st.caret) { c.fillStyle = P.ink; c.fillRect(x + wd + px * .15, H / 2 - px * .7, px * .1, px * 1.4); }
  }, { y: t, ppu: 10, state: { type: 1, caret: 0 } });
  body.add(face);
  if (p.stand) { body.rotation.x = Math.PI / 2; body.position.y = d / 2; const g = new THREE.Group(); g.add(body); if (Number(p.tilt)) g.rotation.x = -Number(p.tilt) * Math.PI / 180; o.add(g); }
  else o.add(body);
  o.userData.k = { face }; return o;
}
function update(o, p, ch) { redecal(o.userData.k.face, { type: Math.round(clamp01(ch.type ?? 1) * 120) / 120, caret: (ch.caret ?? 0) > .5 ? 1 : 0 }); }
