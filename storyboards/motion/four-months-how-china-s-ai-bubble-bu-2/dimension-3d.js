// dimension-3d: a card dimension bracket; a thin vertical strip with ticks at both ends, dotted level lines running
// back to the values it marks, and its figure on a small paper tag beside it. Crimson for the hero's loss, charcoal otherwise.

// rough advance widths of condensed bold caps, in ems (no page measuring)
function dimTextWidth(s, size) {
  let w = 0;
  for (const c of String(s)) {
    if (c === ' ') w += .24;
    else if (/[.,:;'!|]/.test(c)) w += .24;
    else if (/[0-9]/.test(c)) w += .5;
    else if (c === '%') w += .78;
    else if (/[MW]/.test(c)) w += .74;
    else if (/[I]/.test(c)) w += .26;
    else if (/[−\-–—≈+=]/.test(c)) w += .52;
    else w += .56;
  }
  return w * size;
}

function build(p, x) {
  const g = new THREE.Group();
  const fail = (p.color || 'fail') !== 'ink';
  const col = fail ? P.fail : P.ink, deep = fail ? P.failDeep : P.muted;
  const top = Number(p.top) || 0, bottom = Number(p.bottom) || 0, len = Math.max(4, Number(p.length) || 40);
  let lo, hi;
  if (top !== bottom) { lo = Math.min(top, bottom); hi = Math.max(top, bottom); } else { lo = 0; hi = len; }
  const gap = Math.max(2, hi - lo);
  const text = String(p.text || '');
  let seed = 17; for (const c of text) seed = (seed * 31 + c.charCodeAt(0)) | 0;
  const r = rng(seed);

  // the hairline: a thin strip of card hanging down from the top tick, drawn down by scale.y
  const hw = .8, hd = .5, tickW = 12;
  const hairG = new THREE.BoxGeometry(hw, gap, hd); hairG.translate(0, -gap / 2, 0);
  const hair = new THREE.Mesh(hairG, [mat(deep), mat(deep), mat(col), mat(col), mat(col), mat(col)]);
  const hairHold = new THREE.Group(); hairHold.position.set(0, hi, 0); hairHold.add(hair); g.add(hairHold);

  // the ticks: short horizontal strips at both ends
  const tickG = new THREE.BoxGeometry(tickW, hw, hd);
  const tickMats = [mat(deep), mat(deep), mat(col), mat(col), mat(col), mat(col)];
  const tTop = new THREE.Mesh(tickG, tickMats); tTop.position.set(0, hi, 0); g.add(tTop);
  const tBot = new THREE.Mesh(tickG, tickMats); tBot.position.set(0, lo, 0); g.add(tBot);

  // dotted level lines running back left from the ticks to the values
  const lead = Math.max(Number(p.lead) || 0, 18), pitch = 5, dashL = 2.6;
  const N = Math.max(1, Math.floor(lead / pitch));
  const dashG = new THREE.BoxGeometry(dashL, .6, .4);
  const dashM = flat(fail ? P.fail : P.muted);
  const dashes = [[], []];
  [hi, lo].forEach((yy, li) => {
    for (let i = 0; i < N; i++) {
      const d = new THREE.Mesh(dashG, dashM);
      d.position.set(-tickW / 2 - i * pitch - dashL / 2, yy, -.1);
      g.add(d); dashes[li].push(d);
    }
  });

  // the figure tag: main number large, the rest small beneath it
  const toks = text.trim().split(/\s+/).filter(Boolean);
  let main = toks[0] || '', rest = toks.slice(1);
  if (main && !/[0-9]/.test(main) && rest.length) { main = main + ' ' + rest[0]; rest = rest.slice(1); }
  const sub = rest.join(' ').toUpperCase();
  const mainS = 11, subS = 4.2;
  const mw = main ? dimTextWidth(main, mainS) : 0;
  const sw = sub ? dimTextWidth(sub, subS) : 0;
  const holeW = 4;
  const tw = Math.max(16, Math.max(mw, sw) + 7 + holeW), th = sub ? mainS + subS + 7 : mainS + 5;
  const paper = fail ? P.fail : P.card, ink = fail ? P.card : P.ink, subInk = fail ? P.card : P.muted;
  const holeLeft = (p.side || 'left') !== 'left'; // the punched hole on the end that meets the bracket
  const face = printed(`dim3d:${text}:${fail}:${holeLeft}`, tw, th, (c, w, h) => {
    c.fillStyle = paper; c.fillRect(0, 0, w, h);
    const tx = holeLeft ? holeW + (w - holeW) / 2 : (w - holeW) / 2;
    if (sub) {
      type(c, main, tx, 3 + mainS * .52, mainS, ink);
      c.fillStyle = fail ? 'rgba(252,251,247,.55)' : 'rgba(24,24,27,.35)';
      c.fillRect(tx - Math.max(mw, sw) / 2, 3.6 + mainS, Math.max(mw, sw), .35);
      type(c, sub, tx, h - 2.6 - subS * .5, subS, subInk);
    } else type(c, main, tx, h / 2, mainS, ink);
    // punched hole with a reinforcing ring
    const hx = holeLeft ? holeW * .55 : w - holeW * .55;
    c.fillStyle = fail ? P.failDeep : P.dim; c.beginPath(); c.arc(hx, h / 2, 1.5, 0, Math.PI * 2); c.fill();
    c.fillStyle = P.bg; c.beginPath(); c.arc(hx, h / 2, .8, 0, Math.PI * 2); c.fill();
  }, 24);
  const tagMesh = card(tw, th, .7, paper, { face, edge: fail ? P.failDeep : P.dim, torn: .25, seed: seed & 255 });
  tagMesh.position.y = -th / 2;
  const tag = new THREE.Group(); tag.add(tagMesh);
  const off = tickW / 2 + 3 + tw / 2;
  tag.position.set(holeLeft ? off : -off, lo + gap / 2, .8);
  const tilt = (r() - .5) * .06;
  tag.rotation.z = tilt;
  g.add(tag);

  g.userData = { hairHold, tTop, tBot, dashes, tag, tilt, N };
  return g;
}

function update(obj, p, ch, x) {
  const u = obj.userData, k = ch.in ?? 1;
  const seg = (a, b) => Math.max(0, Math.min(1, (k - a) / (b - a)));
  // dotted level lines draw out first
  const n = k <= 0 ? 0 : Math.ceil(ease(seg(0, .35)) * u.N);
  u.dashes.forEach(row => row.forEach((d, i) => { d.visible = i < n; }));
  // top tick, then the hairline draws down with a short overshoot, then the bottom tick
  const kt = seg(.3, .4); u.tTop.visible = kt > 0; u.tTop.scale.x = Math.max(.001, ease(kt));
  const kh = seg(.36, .7), s = kh <= 0 ? 0 : popEase(kh);
  u.hairHold.visible = kh > 0; u.hairHold.scale.y = Math.max(.001, s);
  const kb = seg(.62, .74); u.tBot.visible = kb > 0; u.tBot.scale.x = Math.max(.001, ease(kb));
  // the figure tag pops on
  pop(u.tag, seg(.72, 1));
  const t = (x && x.t) || 0;
  u.tag.rotation.z = u.tilt + Math.sin(t * 1.3) * .008;
}
