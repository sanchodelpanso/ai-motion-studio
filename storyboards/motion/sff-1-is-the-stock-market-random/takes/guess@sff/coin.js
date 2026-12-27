// The coin: the kit's nickel coin seen from above, H on heads and T on tails, turning over in the air as it is tossed
// (p.rise: how high, 110; lower where its shade would fall on something being read).
function draw(c, p, ch, x) {
  const a = clamp(ch.in || 0); if (a <= 0) return;
  const seq = p.seq || '', fc = j => seq ? (j === 0 ? 'H' : seq[(j - 1) % seq.length]) : (j % 2 === 0 ? 'H' : 'T');
  const f = ch.flips || 0, k = Math.floor(f), ph = f - k, R = 75;
  // from the face it lies on to the face it lands on: half a turn when they differ, a whole one when they are the same
  const A = fc(k), Bf = fc(k + 1), t0 = A === 'H' ? 0 : .5, turn = t0 + ph * (A === Bf ? 1 : .5), lift = Math.sin(Math.PI * ph) * (p.rise || 110) + (1 - eout(a)) * 70;   // it is dropped onto the page, not faded in
  c.save(); c.globalAlpha *= clamp(a * 2.5);
  coin3(c, 0, 0, R, { turn, lift });
  // the trail: each landed face left behind as a chip, then a blank chip for the next; NO MEMORY
  if (seq) {
    const nl = Math.min(seq.length, k), ak = eout(clamp(ch.ask || 0)), cw = 50, gp = 12, tot = seq.length + 1, x0 = -((tot * cw + (tot - 1) * gp) / 2) + cw / 2, cy = 178;
    for (let j = 0; j < tot; j++) {
      const isAsk = j === seq.length, ca = isAsk ? ak : (j < nl ? 1 : 0); if (ca <= 0) continue; const cx = x0 + j * (cw + gp);
      c.save(); c.globalAlpha *= ca;
      if (isAsk) { c.setLineDash([5, 4]); c.strokeStyle = P.stoneDark; c.lineWidth = 1.8; c.strokeRect(cx - cw / 2, cy - cw / 2, cw, cw); c.setLineDash([]); serif(c, '?', cx, cy + 2, { size: 32, col: P.stoneDark, align: 'center', w: 700 }); }
      else { c.fillStyle = P.stoneLight; c.fillRect(cx - cw / 2, cy - cw / 2, cw, cw); serif(c, seq[j], cx, cy + 2, { size: 30, col: P.stoneDark, align: 'center', w: 700 }); }
      c.restore();
    }
    caps(c, 'No memory', 0, cy + 62, { size: 22, col: P.ink, align: 'center', track: 4, w: 700, a: eout(clamp(ch.mem || 0)) });
  }
  // what a flip does to the price, without words: a green arrow up (heads), a red arrow down (tails), each sliding its own way in
  const up = eout(clamp(ch.up || 0)), dn = eout(clamp(ch.down || 0));
  // (the kit's sea-green card arrow turned to a plain green: the creator asked for green and red)
  if (up > 0) { c.save(); c.filter = 'hue-rotate(-38deg) saturate(1.25)'; arrow3(c, 136, 4 + (1 - up) * 24, 'teal', true, 1.05, { a: up }); c.restore(); }
  if (dn > 0) arrow3(c, 214, -4 - (1 - dn) * 24, 'crimson', false, 1.05, { a: dn });
  const rl = clamp(ch.rule || 0);
  if (rl > 0) { slip(c, 0, 150, 300, 64, { a: rl }); num(c, 'H +½    T −½', 0, 151, { size: 26, col: P.ink, align: 'center', a: rl }); }
  c.restore();
}
