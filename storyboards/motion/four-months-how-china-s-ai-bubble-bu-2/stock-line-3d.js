// stock-line-3d: one company's share-price line laid on a chart's face as a narrow charcoal paper strip (1.6 wide), 0.5 proud.
// Plot coordinates are the chart's own: x in plot units, height on a log scale (1× at 25, one octave = 40).
// Every stretch after the stub is built relative to its own start and placed at the line's current tip in update,
// so drop / climb / fall / halve / friday all continue from wherever the line ends.
function build(p, x) {
  const g = new THREE.Group();
  const name = String(p.name ?? '').toUpperCase();
  const peak = Number(p.peak) > 0 ? Number(p.peak) : 5;
  const july = Number(p.july) > 0 ? Number(p.july) : 5;
  const H = v => 25 + 40 * Math.log2(Math.max(.05, v));
  const oct = f => 40 * Math.log2(f);

  // seed from the params so every node has its own steady jitter
  let seed = Math.round(peak * 1000 + july * 37);
  for (let i = 0; i < name.length; i++) seed = (seed * 31 + name.charCodeAt(i)) | 0;
  const R = rng(seed);

  // one strip segment: unit length along +x, 1.6 wide, 0.5 thick, back face on z = 0
  const geo = new THREE.BoxGeometry(1, 1.6, .5); geo.translate(.5, 0, .25);
  const inkMats = [mat(P.muted), mat(P.muted), mat(P.muted), mat(P.muted), mat(P.charcoal), mat(P.muted)];
  const failMats = [mat(P.failDeep), mat(P.failDeep), mat(P.failDeep), mat(P.failDeep), mat(P.fail), mat(P.failDeep)];

  const sections = [];
  function mkSec(key, pts, colOf, drawn) {
    const grp = new THREE.Group(); grp.position.z = sections.length * .03; g.add(grp);
    const segs = []; let s = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
      if (len < 1e-4) continue;
      const col = colOf(i);
      const m = new THREE.Mesh(geo, col === P.fail ? failMats : inkMats);
      m.rotation.z = Math.atan2(dy, dx);
      m.position.z = .5 + (segs.length % 2) * .012;
      m.visible = false;
      grp.add(m);
      segs.push({ m, ax: a[0], ay: a[1], ux: dx / len, uy: dy / len, len, s0: s, col });
      s += len;
    }
    const sec = { key, grp, segs, L: s, drawn: null };
    sec.drawn = drawn ? drawn(sec) : (k => s * k * k * (3 - 2 * k));
    sections.push(sec);
    return sec;
  }
  // a stretch from (0,0) by (dx, dy): jagged (alternating) or a jittery random walk, ends pinned
  function path(n, dx, dy, amp, alt, x0, y0) {
    const pts = []; let w = 0;
    for (let i = 0; i <= n; i++) {
      const t = i / n, env = (i === 0 || i === n) ? 0 : Math.min(1, t * 5, (1 - t) * 5);
      let j;
      if (alt) j = (i % 2 ? 1 : -1) * amp * (.4 + R() * .8);
      else { w = w * .55 + (R() - .5) * amp * 1.4; j = w; }
      const jx = (i && i < n) ? (R() - .5) * dx / n * .45 : 0;
      pts.push([(x0 || 0) + dx * t + jx, (y0 || 0) + dy * t + j * env]);
    }
    return pts;
  }

  // the listing stub: flat at 1× from −135 to −125 (fixed place)
  const stub = mkSec('stub', [[0, 0], [10, 0]], () => P.charcoal, sec => () => sec.L);
  stub.grp.position.set(-135, H(1), 0);

  // launch: near-vertical spike to the peak by −120, then a jittery plateau to the July level at 40
  const dh = H(peak) - H(1), dj = H(july) - H(peak);
  const spikeCol = peak >= 1 ? P.charcoal : P.fail;
  const plateauFalls = july < peak * .92;
  const plateauCol = plateauFalls ? P.fail : P.charcoal;
  const spike = [[0, 0], [2.6, dh * .64 + (R() - .5) * 2], [5, dh]];
  const plateau = path(40, 160, dj, plateauFalls ? 3.4 : 2.2, plateauFalls, 5, dh);
  const launchPts = spike.concat(plateau.slice(1));
  mkSec('launch', launchPts, i => (i < 2 ? spikeCol : plateauCol), sec => {
    const spikeL = sec.segs.filter((s, i) => i < 2).reduce((a, s) => a + s.len, 0), rest = sec.L - spikeL;
    return k => k < .4 ? spikeL * (1 - Math.pow(1 - k / .4, 4)) : spikeL + rest * Math.min(1, (k - .4) / .6);
  });

  // halve: from July (40) down one octave to x 80, jagged, crimson
  mkSec('halve', path(11, 40, -40, 3.4, true), () => P.fail);
  // drop: a set fall from the current end, crimson
  mkSec('drop', path(7, 25, oct(.8), 3, true), () => P.fail);
  // climb: a set rise from the current end, charcoal
  mkSec('climb', path(7, 25, oct(1.25), 2.4, true), () => P.charcoal);
  // fall: a long slide down from the current end, crimson
  mkSec('fall', path(16, 60, oct(.75), 2.4, true), () => P.fail);
  // friday: one day's sharp move at the end
  mkSec('friday', [[0, 0], [4.5, oct(.88)]], () => P.fail);

  // the hand-drawn ring round the end value, one in each colour
  const ringPts = [], a0 = R() * Math.PI * 2, ph = R() * 6;
  for (let i = 0; i <= 56; i++) {
    const t = i / 56, a = a0 + t * Math.PI * 2 * 1.12, rr = 1 + .06 * Math.sin(3 * a + ph) + .07 * t;
    ringPts.push(new THREE.Vector3(Math.cos(a) * 4.8 * rr, Math.sin(a) * 3.9 * rr, 1.15));
  }
  const ringCurve = new THREE.CatmullRomCurve3(ringPts);
  const mkRing = col => {
    const rg = new THREE.TubeGeometry(ringCurve, 110, .32, 5, false);
    const m = new THREE.Mesh(rg, flat(col)); m.userData.count = rg.index ? rg.index.count : rg.attributes.position.count;
    m.visible = false; g.add(m); return m;
  };
  const ringInk = mkRing(P.charcoal), ringFail = mkRing(P.fail);

  // the name in small condensed newsprint caps on a cut paper chip
  const nameG = new THREE.Group(); nameG.visible = false; g.add(nameG);
  if (name) {
    const fs = 4.2, ch = 5.6, cw = name.length * fs * .56 + 2.4;
    const face = printed(`stockname:${name}:${Math.round(cw * 10)}`, cw, ch, (c, w, h) => {
      c.save(); c.fillStyle = P.ink; c.textAlign = 'left'; c.textBaseline = 'middle';
      c.font = `700 ${fs}px "Roboto Condensed", "Archivo Variable", sans-serif`;
      c.fillText(name, 1.2, h * .55, w - 2.2); c.restore();
    }, 24);
    const chip = card(cw, ch, .3, P.card, { face, torn: .15, seed: seed & 255 });
    chip.position.set(cw / 2, -ch / 2, .65);
    chip.rotation.z = (R() - .5) * .04;
    nameG.add(chip);
  }
  const nameOff = Math.max(-7, Math.min(7, (Math.log2(peak) - 2.6) * 12));

  g.userData = { sections, ringInk, ringFail, nameG, hasName: !!name, nameOff, start: [-135, H(1)] };
  return g;
}

function update(obj, p, ch, x) {
  const u = obj.userData, cl = v => Math.max(0, Math.min(1, v));
  const inK = cl(ch.in ?? 1), sIn = inK * inK * (3 - 2 * inK);

  // how much of each stretch its channel has drawn
  const drawn = u.sections.map(s => {
    if (s.key === 'stub') return s.L;
    const k = cl(ch[s.key] ?? 0);
    return k > 0 ? s.drawn(k) : 0;
  });
  const D = drawn.reduce((a, b) => a + b, 0);
  let budget = D * sIn;

  let tx = u.start[0], ty = u.start[1], tipCol = P.charcoal, lastKey = null, lastK = 0, clipped = false;
  u.sections.forEach((s, idx) => {
    const avail = Math.min(drawn[idx], Math.max(0, budget));
    if (avail < drawn[idx]) clipped = true;
    budget -= avail;
    if (s.key !== 'stub') { s.grp.position.x = tx; s.grp.position.y = ty; }
    const ox = s.grp.position.x, oy = s.grp.position.y;
    let tip = null;
    for (const seg of s.segs) {
      const shown = Math.max(0, Math.min(seg.len, avail - seg.s0));
      if (shown <= 1e-4 || avail <= 0) { seg.m.visible = false; continue; }
      const e = .8;
      seg.m.visible = true;
      seg.m.position.x = seg.ax - seg.ux * e;
      seg.m.position.y = seg.ay - seg.uy * e;
      seg.m.scale.x = shown + 2 * e;
      tip = seg;
      tip._shown = shown;
    }
    if (tip) {
      tx = ox + tip.ax + tip.ux * tip._shown; ty = oy + tip.ay + tip.uy * tip._shown; tipCol = tip.col;
      lastKey = s.key; lastK = s.key === 'stub' ? 1 : cl(ch[s.key] ?? 0);
    }
  });

  const any = D * sIn > 1e-3;

  // ring round the end value, in the colour of the stretch that ends there
  let rk = lastKey && lastKey !== 'stub' ? cl((lastK - .85) / .15) : 0;
  if (clipped || inK < 1) rk *= cl((inK - .9) / .1);
  if (!any) rk = 0;
  const re = 1 - Math.pow(1 - rk, 2);
  [u.ringInk, u.ringFail].forEach(m => {
    const on = (m === u.ringFail) === (tipCol === P.fail);
    const n = on ? Math.floor(m.userData.count * re / 6) * 6 : 0;
    m.geometry.setDrawRange(0, n);
    m.visible = n > 0;
    m.position.set(tx, ty, 0);
  });

  // the name travels with the tip; at the stub it sits a little off the line so two stubs' names don't collide
  if (u.hasName && any) {
    const lk = cl((ch.launch ?? 0) / .4);
    u.nameG.position.set(tx + 7, ty + u.nameOff * (1 - lk), 0);
    pop(u.nameG, cl((inK - .3) / .7));
  } else u.nameG.visible = false;
}
