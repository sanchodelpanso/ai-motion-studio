// sector-block-3d: one sector's run of cells raised on a market-grid's white tiles.
// Crimson for the dangerous sector, kraft with corrugated edges otherwise.
// The grid is 10 × 10 cells, 20 across, set 2 apart (22 pitch, 220 square), centred on the origin.
const SB_GT = 3.2, SB_PITCH = 22, SB_TH = 3;

function sbC(v) { const n = Number(v); return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0; }
function sbEio(k) { const e = sbC(k); return e < .5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2; }
function sbSmooth(k) { const e = sbC(k); return e * e * (3 - 2 * e); }
function sbNum(v, d) { const n = Number(v); return Number.isFinite(n) ? n : d; }

// Cell i in fill order. Left runs: from the left edge, front to back. Right runs: from the right edge, back to front.
function sbCell(i, side) {
  const col = Math.floor(i / 10), r = i % 10;
  if (side === 'left') { const zi = 9 - r; return { x: -99 + col * SB_PITCH, z: -99 + zi * SB_PITCH, col, zi }; }
  return { x: 99 - col * SB_PITCH, z: -99 + r * SB_PITCH, col, zi: r };
}

function build(p, x) {
  p = p || {};
  const g = new THREE.Group();
  const share = Math.max(0, Math.min(100, sbNum(p.share, 10))), start = Math.max(0, Math.min(100, sbNum(p.start, 3)));
  const side = p.side === 'right' ? 'right' : 'left', isFail = p.color === 'fail', label = String(p.label ?? '');
  const dirC = side === 'left' ? 1 : -1;
  const N = Math.max(1, Math.min(100, Math.ceil(Math.max(share, start))));
  const canCrowd = share > start || (isFail && start >= 40);
  let sd = 17; for (const c of label + side) sd = (sd * 31 + c.charCodeAt(0)) | 0;
  const r = rng(sd);

  // Geometry made once per run; a tile is centred on its own origin so it can flip over.
  const geoBody = new THREE.BoxGeometry(20, 2.6, 20); geoBody.translate(0, .2, 0);
  const geoUnder = new THREE.BoxGeometry(20, .4, 20); geoUnder.translate(0, -1.3, 0);
  const geoWhite = new THREE.BoxGeometry(20, 1.2, 20); geoWhite.translate(0, .6, 0);
  const e = corrugated(), kf = mat(P.kraft);
  const mats = {
    fail: [mat(P.failDeep), mat(P.failDeep), mat(P.fail), mat(P.fail), mat(P.failDeep), mat(P.failDeep)],
    kraft: [e, e, kf, kf, e, e],
    grey: [mat(P.landEdge), mat(P.landEdge), mat(P.dim), mat(P.dim), mat(P.landEdge), mat(P.landEdge)],
  };
  const under = mat(P.card);

  const makeTile = () => {
    const t = new THREE.Group();
    const body = new THREE.Mesh(geoBody, isFail ? mats.fail : mats.kraft);
    t.add(body); t.add(new THREE.Mesh(geoUnder, under));
    t.visible = false; g.add(t);
    return { g: t, body };
  };

  const cells = [];
  for (let i = 0; i < N; i++) {
    const c = sbCell(i, side);
    const cell = { ...c, tile: makeTile(), jx: r() - .5, jz: r() - .5, jy: r() - .5, ry: r() - .5, lag: r() * .15, extras: [] };
    if (canCrowd && i > 0) {
      const q = r(), lv = q < .38 ? 2 : q < .8 ? 1 : 0;
      for (let l = 0; l < lv; l++) cell.extras.push({
        tile: makeTile(), jx: r() - .5, jz: r() - .5, jy: r() - .5, rs: r(),
        step: Math.floor(r() * 4), tdx: r() < .5 ? -1 : 1, tdz: (r() - .5) * .8,
      });
    }
    cells.push(cell);
  }

  // White neighbouring cells, shoved up on edge when the run overcrowds.
  const whites = [];
  if (canCrowd) {
    for (let i = 0; i < Math.min(100, N + 10); i++) {
      const c = sbCell(i, side), pv = new THREE.Group();
      const m = new THREE.Mesh(geoWhite, [mat(P.dim), mat(P.dim), mat(P.card), mat(P.card), mat(P.dim), mat(P.dim)]);
      m.position.x = -dirC * 10; pv.add(m);
      pv.position.set(c.x + dirC * 10, SB_GT - 1.2 + .1, c.z); pv.visible = false; g.add(pv);
      whites.push({ pv, tilt: r() < .7, amp: .45 + r() * .6 });
    }
  }

  // The label as letter tiles: paper on crimson, charcoal on kraft.
  const mkWord = (paper, ink) => {
    const wd = word(label, 10, { paper, ink, seed: (sd & 255) + 3 }), root = new THREE.Group(), pivots = [];
    wd.tiles.forEach(t => {
      const pv = new THREE.Group(); pv.position.x = t.position.x; t.position.x = 0;
      pv.add(t); root.add(pv); pivots.push({ pv, t, rr: r() });
    });
    root.visible = false; g.add(root);
    return { root, pivots, width: wd.width };
  };
  let wMain = null, wAlt = null;
  if (label.trim()) { wMain = mkWord(P.kraft, P.charcoal); if (isFail) wAlt = mkWord(P.fail, P.card); }

  g.userData = { cells, whites, wMain, wAlt, N, side, dirC, isFail, canCrowd, share, start, mats };
  return g;
}

function update(obj, p, ch, x) {
  ch = ch || {};
  const u = obj.userData; if (!u || !u.cells) return;
  const N = u.N, side = u.side, dirC = u.dirC, isFail = u.isFail, share = u.share, start = u.start, mats = u.mats;
  const t = (x && x.t) || 0;
  const inn = sbC(sbNum(ch.in, 1)), grow = sbC(ch.grow), frz = sbC(ch.freeze);
  const con = sbC(ch.contract), sh = sbC(ch.shift), sl = sbC(ch.slide);

  const S = Math.min(N, Math.round(start));
  const countG = Math.min(N, start + (share - start) * grow);
  const nInt = Math.max(0, Math.min(N, Math.round(Math.max(start, countG))));

  const inProg = sbC(inn / .75), growGate = sbC((inn - .6) / .4);

  // Freeze: grey, sunk flush, half the cells given back.
  const frzSink = ease(frz / .5), tipE = ease(frz / .35);
  const remF = (nInt - Math.ceil(nInt / 2)) * sbC((frz - .4) / .6);

  // Contract: stacks collapse, then cells and heaped tiles go back in steps toward the start count.
  const collapse = ease(con / .35);
  const target = share > start + .5 ? Math.round(start) : nInt;
  const cx = sbC((con - .35) / .65), cs = cx * 4, cfl = Math.min(3, Math.floor(cs));
  const stepped = cx >= 1 ? 1 : (cfl + ease((cs - cfl) * 2.5)) / 4;
  const rem = remF + Math.max(0, nInt - target) * stepped;

  let crowdRaw = 0;
  if (u.canCrowd) {
    const gc = share > start ? sbSmooth((grow - .7) / .3) : 0;
    const bc = (isFail && start >= 40) ? 1 : 0;
    crowdRaw = Math.max(gc, bc);
  }
  const crowdNow = crowdRaw * (1 - collapse) * (1 - frzSink);

  const baseY = SB_GT + .3 + SB_TH / 2;
  const sinkY = -(SB_TH + .15) * frzSink;
  const frontIdx = side === 'left' ? 0 : Math.max(0, Math.min(9, nInt - 1, N - 1));
  let front = null;

  for (let i = 0; i < N; i++) {
    const c = u.cells[i], tile = c.tile.g;

    let k = i < S ? sbC((inProg * (S + .5) - i) / 1.5) : Math.min(sbC(countG - i), growGate);
    const kBase = k;
    const j = nInt - 1 - i, kRem = i < nInt ? sbC(rem - j) : 1;
    k = k * (1 - kRem);

    const th = (c.zi / 9) * .75;
    const kS = sbC((sh - th) / .25);
    const greyOn = frz > .05 + .35 * (i / N);
    const colour = greyOn ? 'grey' : (isFail && kS < .5 ? 'fail' : 'kraft');

    let dx = c.jx * 2.5 * crowdNow, dz = c.jz * 2.5 * crowdNow, yaw = c.jy * .14 * crowdNow;
    const eS = ease(kS); dx += dirC * 5 * eS; yaw += c.ry * .1 * eS + Math.sin(Math.PI * kS) * .12 * c.ry;
    const kSl = sbC((sl - c.lag) / .85), eSl = sbEio(kSl);
    dx += dirC * SB_PITCH * eSl; yaw += Math.sin(Math.PI * kSl) * .3 * c.ry;
    yaw += Math.sin(t * 6 + i * 1.7) * .012 * crowdNow;

    const fe = ease(k), lift = Math.sin(Math.PI * k) * 8;
    tile.visible = k > .001;
    if (tile.visible) {
      c.tile.body.material = mats[colour];
      tile.position.set(c.x + dx, baseY + sinkY + lift, c.z + dz);
      tile.rotation.set(Math.PI * (1 - fe), yaw, 0);
      tile.scale.setScalar(Math.max(.001, .7 + .3 * popEase(k)));
    }

    c.extras.forEach((e, l) => {
      const et = e.tile.g;
      const sk = sbC(crowdRaw * 2 - e.rs * .8 - l * .3) * (k > .95 ? 1 : 0) * (1 - frzSink);
      const ce = ease(sbC(collapse * 1.4 - e.rs * .4));
      const shrink = sbC(cs - e.step);
      et.visible = sk > .001 && shrink < .999;
      if (!et.visible) return;
      e.tile.body.material = mats[colour];
      const stackY = baseY + sinkY + (SB_TH + .1) * (l + 1) + (1 - ease(sk)) * 14;
      const y = stackY * (1 - ce) + (baseY - .3) * ce;
      et.position.set(
        c.x + dx + e.jx * 4 * (1 - ce) + e.tdx * 14 * ce,
        y - shrink * 2,
        c.z + dz + e.jz * 4 * (1 - ce) + e.tdz * 10 * ce
      );
      et.rotation.set(0, yaw + e.jy * .2 + Math.sin(t * 7 + i + l) * .015 * (1 - ce), e.tdx * .35 * ce);
      et.scale.set(1, Math.max(.001, 1 - shrink), 1);
    });

    if (i === frontIdx) front = { x: c.x + dx, z: c.z + dz, y: baseY + sinkY + (k > .001 ? lift : 0) + SB_TH / 2, k: kBase, kraftNow: colour !== 'fail' };
  }

  // White neighbours shoved up on edge.
  const nbCrowd = crowdNow * (1 - sl) * growGate;
  const nCur = Math.max(S, countG);
  u.whites.forEach((w, i) => {
    const ok = w.tilt && i >= Math.ceil(nCur - .01) && i < nCur + 10;
    const a = ok ? nbCrowd * w.amp : 0;
    w.pv.visible = a > .02;
    if (w.pv.visible) w.pv.rotation.z = -dirC * (a + Math.sin(t * 5 + i) * .01);
  });

  // The label on the front cell.
  const words = [u.wMain, u.wAlt].filter(Boolean);
  const useAlt = !!(isFail && u.wAlt && front && !front.kraftNow);
  const kL = front && front.k > .9 ? sbC((inn - .72) / .28) : 0;
  words.forEach(w => {
    const active = w === (useAlt ? u.wAlt : u.wMain);
    w.root.visible = active && kL > .001 && !!front;
    if (!w.root.visible) return;
    w.root.position.set(
      front.x + (side === 'left' ? -10 + w.width / 2 : 10 - w.width / 2),
      front.y,
      front.z + 10 - 2
    );
    const n = w.pivots.length;
    w.pivots.forEach((q, jj) => {
      rise(q.t, kL * (n + 3) / 3 - jj / 3);
      const tipK = sbC(tipE * 1.3 - q.rr * .3);
      q.pv.rotation.x = -Math.PI / 2 * ease(tipK) * (.94 + q.rr * .06);
      q.pv.rotation.y = (q.rr - .5) * .1 * tipK;
    });
  });
}
