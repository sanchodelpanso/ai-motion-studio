// Scene 18, who-tapped-first (ref sheet 6, panel 2): the flat rig, both paths side by side. Car 714 is the round
// rider's; yet the square one tapped first: 17:59:30.000 against 17:59:30.012. The square message leaves first, winds
// its way to a crowded mast, creeps through it, waits its way through a busy server; the round one runs straight past
// and stands at the row first. The clock times are struck out; what stays is the order at the row. Then, below, the two
// stores: Redis, many thin lines to many cars; Postgres, one thick line to one car.
import { kit, fit } from './stage.mjs';

export function build(X) {
  const K = kit(X), { T, key, L } = X, V = { yaw: 0, pitch: 60 }, Q = Math.PI / 2;
  const ZS = -430, ZR = 430, RX = -1420, X0 = -1270, SP = 450, ROW = 1180, ZB = 1850, RD = [-900, ZB], PG = [560, ZB], CX = -180;
  const first = fit('top', [[-2010, 0, 0], [X0, 0, ZS], [RX, 0, ZS - 150], [RX, 0, ZR + 270]], { ...V, pad: .07 });
  const all = fit('top', [[RX - 215, 0, 0], [ROW + 330, 0, 0], [-520, 560, ZS - 95], [RX, 0, ZR + 270]], { ...V, pad: .035 });
  const row = fit('top', [[330, 0, 0], [ROW + 300, 0, 0], [380, 0, -290], [380, 0, 290]], { ...V, pad: .06 });
  const stores = fit('top', [[RD[0] - 290, 0, ZB], [1480, 0, ZB], [CX, 0, ZB - 590], [CX, 0, ZB + 590], [PG[0], 300, ZB - 280], [PG[0], 0, ZB + 400]], { ...V, pad: .05 });
  K.camera(first, 'Rig 03, the flat one (135 mm), tilted to 60° so the mast and the plates stand: the two riders; both paths whole; the row; the two stores.');
  K.studio();

  // ── so who got the car? rider 4821. and the other one tapped first ──
  const rider = (id, model, text, col, z, about) => K.put(id, 'slate', { x: RX, z, sc: 3.4 }, { src: X.src(model), w: 66, d: 30, y: 18.3, text, px: 13, col }, about);
  rider('sq', 'token_square', '7103', '#F1EFE8', ZS, 'Rider 7103: square, dark.'); rider('rd', 'token_round', '4821', '#F4F2EC', ZR, 'Rider 4821: round, teal.');
  K.put('car0', 'taxi', { x: -1830, z: 0, rot: Q, sc: 1.25 }, { src: X.src('taxi'), text: '714', tone: .9 }, 'Car 714.'); key('car0', 'lamp', 0, 1); key('car0', 'lock2', 0, 0);
  key('car0', 'lock', 0, 0); key('car0', 'lock', T('rider') - .1, 0); key('car0', 'lock', T('rider') + .3, 1, 'eout');
  K.put('got', 'route', { x: 0, z: 0 }, { pts: JSON.stringify([[-1830, 120], [-1830, 200], [-1830, 280], [-1830, 360], [-1810, 410], [-1760, ZR], [-1680, ZR], [RX - 150, ZR]]), col: 'teal', lw: 8, dash: 0 }, 'It is the round rider\'s.');
  key('got', 'draw', 0, 0); key('got', 'draw', T('rider') - .1, 0); key('got', 'draw', T('four') + .2, 1, 'linear'); key('got', 'march', 0, 0);
  K.leave('car0', T('and') - .15, .3); K.leave('got', T('and') - .15, .3);
  const clock = (id, text, z, t) => { K.ink(id, text, [RX, z + 215], { px: 42, col: 'inkSoft' }); key(id, 'in', 0, 0); key(id, 'in', t, 0); key(id, 'in', t + .5, 1, 'linear'); key(id, 'strike', 0, 0); };
  clock('ts', '17:59:30.000', ZS, T('tapped') - .2); clock('tr', '17:59:30.012', ZR, T('twelve') - .05);

  // ── the two messages: constant speed where the way is free ──
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const run = (slip, route, legs, t0) => {              // legs [x, z, speed to get there]; [null, null, seconds] waits
    const pts = legs.filter(l => l[0] != null).map(l => [l[0], l[1]]); let total = 0; for (let i = 1; i < pts.length; i++) total += dist(pts[i], pts[i - 1]);
    let t = t0, s = 0, at = pts[0];
    for (const [ch, i] of [['at.x', 0], ['at.z', 1]]) { key(slip, ch, 0, at[i]); key(slip, ch, t, at[i]); }
    K.hidden(slip); key(slip, 'at.a', t - .2, 0); key(slip, 'at.a', t, 1); key(route, 'draw', 0, 0); key(route, 'draw', t, 0); key(route, 'march', 0, 0);
    for (const [x, z, v] of legs.slice(1)) {
      if (x == null) { t += v; key(slip, 'at.x', t, at[0]); key(slip, 'at.z', t, at[1]); key(route, 'draw', t, s / total); continue; }
      const d = dist([x, z], at); t += d / v; s += d; at = [x, z];
      key(slip, 'at.x', t, x, 'linear'); key(slip, 'at.z', t, z, 'linear'); key(route, 'draw', t, s / total, 'linear');
    }
    return { t, pts };
  };
  // the route is a spline through its points: more points along a leg keep it straight, its corners tight
  const dense = (pts, step = 45) => pts.flatMap((p, i) => { if (!i) return [p]; const a = pts[i - 1], n = Math.max(1, Math.round(dist(a, p) / step)); return Array.from({ length: n }, (_, k) => [Math.round(a[0] + (p[0] - a[0]) * (k + 1) / n), Math.round(a[1] + (p[1] - a[1]) * (k + 1) / n)]); });
  const way = (id, slip, model, col, legs, t0, about) => {
    K.put(id, 'route', { x: 0, z: 0 }, { pts: JSON.stringify(dense(legs.filter(l => l[0] != null).map(l => [l[0], l[1]]))), col, lw: 8, dash: 0, head: false }, about);
    K.prop(slip, model, { x: legs[0][0], z: legs[0][1], sc: 1.5 }, { about: 'Its message.' });
    return run(slip, id, legs, t0);
  };
  const tS = T('tapped') + .1, tR = T('earlier') - .3, wait = T('waited') - .15, off = T('and', 1) - .45;
  const legsS = [[X0, ZS], [-1200, ZS, SP], [-1200, ZS - 140, SP], [-1090, ZS - 140, SP], [-1090, ZS + 140, SP], [-980, ZS + 140, SP], [-980, ZS, SP], [-930, ZS, SP]];
  const tMast = tS + 900 / SP;
  legsS.push([-470, ZS, 460 / (wait - .55 - tMast)], [-220, ZS, SP], [40, ZS, 260 / (off - wait)], [380, ZS, SP], [600, 0, SP], [650, 0, SP]);
  const s = way('ps', 'ms', 'token_square', 'ink', legsS, tS, 'The square rider\'s message: a crowded mast, a busy server.');
  const r = way('pr', 'mr', 'token_round', 'teal', [[X0, ZR], [380, ZR, SP], [600, 0, SP], [800, 0, SP]], tR, 'The round rider\'s message: straight through.');

  // through a crowded mast, a busy server
  const tPull = T('but') - .5;
  K.go(tPull, T('crowded') - .1, all, 'eio');           // the mast is in the frame when it is named
  K.prop('mast', 'mast', { x: -520, z: ZS - 95, sc: 2 }, { skin: '{"ceramic":"slate","ceramic_deep":"steel"}', about: 'A crowded mast.' }); K.land('mast', tPull + .1, { lift: 120, dur: .36 });
  K.put('busy', 'swarm', { x: -470, z: ZS }, { n: 420, len: 470, wide: 330, size: 1.25, seed: 5 }, 'Everyone else on that mast.');
  key('busy', 'in', 0, 0); key('busy', 'in', tPull + .15, 0); key('busy', 'in', tPull + 1.0, 1, 'linear'); key('busy', 'flow', 0, 0); key('busy', 'flow', L, L * 16, 'linear');
  K.prop('srv', 'plates', { x: -90, z: ZS, sc: 2.3 }, { skin: '{"glass":"window"}', shadow: 'no', about: 'A busy server: one wait after another.' }); K.land('srv', T('crowded') - .2, { lift: 120, dur: .36 });

  // ── the row: who reached it first ──
  K.put('rowp', 'slate', { x: ROW, z: 0, sc: 1.5 }, { src: X.src('bar'), skin: '{"ceramic":"stone"}', w: 380, d: 76, y: 14.3, text: '714 · taken', px: 30, col: 'ink' }, 'The row.');
  K.land('rowp', tPull + .6, { lift: 90, dur: .36 }); key('rowp', 'in', 0, 3 / 11); key('rowp', 'in', T('row') - .1, 3 / 11); key('rowp', 'in', T('row') + .45, 1, 'linear');
  // a backend cannot know who asked first
  for (const [id, d] of [['ts', 0], ['tr', .22]]) { key(id, 'strike', T('cannot') - .1 + d, 0); key(id, 'strike', T('cannot') + .25 + d, 1, 'linear'); K.leave(id, T('first', 1) + .15, .35); }
  const tRow = T('it') - .45;
  K.go(tRow, tRow + 1.15, row);
  // the row is where everyone takes turns
  const hop = (id, t, x) => { key(id, 'at.x', t, X.valueAt(id, 'at.x', t)); key(id, 'at.x', t + .4, x, 'eio'); key(id, 'at.y', 0, 0); key(id, 'at.y', t, 0); key(id, 'at.y', t + .2, 44, 'eout'); key(id, 'at.y', t + .4, 0, 'ein'); };
  key('mr', 'at.z', T('everyone') - .1, 0); key('mr', 'at.z', T('everyone') + .5, 330, 'ein'); K.leave('mr', T('everyone') + .15, .35);
  hop('ms', T('take') - .1, 800);

  // ── Redis finds. Postgres decides ──
  const tSt = T('redis') - .7;
  K.go(tSt, tSt + 1.15, stores);
  K.put('redis', 'slate', { x: RD[0], z: RD[1], sc: 1.5 }, { src: X.src('rslab'), text: '', lamp: 'tealGlow', lampK: .3 }, 'Redis: light and quick.'); key('redis', 'lit', 0, 1);
  K.ink('nr', 'REDIS', [RD[0], ZB + 305], { px: 54, face: 'strong', col: 'inkSoft' }); key('nr', 'in', 0, 0); key('nr', 'in', T('redis') - .05, 0); key('nr', 'in', T('redis') + .3, 1, 'linear');
  K.put('pg', 'slate', { x: PG[0], z: PG[1], sc: 1.1 }, { src: X.src('pgblock'), w: 560, d: 380, y: 270.3, text: '714 · taken', px: 50, col: 'teal' }, 'Postgres: heavy.');
  key('pg', 'in', 0, 0); key('pg', 'in', T('one', 2) - .1, 0); key('pg', 'in', T('place') + .3, 1, 'linear');
  K.ink('np', 'POSTGRES', [PG[0], ZB + 350], { px: 54, face: 'strong', col: 'inkSoft' }); key('np', 'in', 0, 0); key('np', 'in', T('postgres') - .05, 0); key('np', 'in', T('postgres') + .4, 1, 'linear');
  const curve = (a, b, n = 14) => Array.from({ length: n + 1 }, (_, k) => { const u = k / n, e = u * u * (3 - 2 * u); return [Math.round(a[0] + (b[0] - a[0]) * u), Math.round(a[1] + (b[1] - a[1]) * e)]; });
  const N = 7, cz = (i) => ZB + (i - 3) * 175, line = (id, pts, t, col = 'inkSoft', lw = 3) => { K.put(id, 'route', { x: 0, z: 0 }, { pts: JSON.stringify(pts), col, lw, dash: 0, head: false }, 'A guess.'); key(id, 'draw', 0, 0); key(id, 'draw', t, 0); key(id, 'draw', t + .35, 1, 'linear'); key(id, 'march', 0, 0); };
  for (let i = 0; i < N; i++) {
    const t = T('finds') - .15 + i * .05;
    line('f' + i, curve([RD[0] + 295, ZB], [CX - 125, cz(i)]), t);
    K.put('k' + i, 'taxi', { x: CX, z: cz(i), rot: Q, sc: .8 }, { src: X.src('taxi'), text: '', tone: .9 }, 'A car it found.'); key('k' + i, 'lamp', 0, 0); key('k' + i, 'lock', 0, 0); key('k' + i, 'lock2', 0, 0);
    K.hidden('k' + i); key('k' + i, 'at.a', t + .25, 0); key('k' + i, 'at.a', t + .45, 1);
    line('g' + i, curve([CX + 125, cz(i)], [PG[0] - 385, ZB]), T('postgres') - .15 + i * .04);
  }
  K.put('thick', 'route', { x: 0, z: 0 }, { pts: JSON.stringify([[PG[0] + 392, ZB], [1170, ZB]]), col: 'teal', lw: 18, dash: 0 }, 'One answer.');
  key('thick', 'draw', 0, 0); key('thick', 'draw', T('decides') - .1, 0); key('thick', 'draw', T('decides') + .35, 1, 'linear'); key('thick', 'march', 0, 0);
  K.put('car', 'taxi', { x: 1335, z: ZB, rot: Q, sc: .95 }, { src: X.src('taxi'), text: '714', tone: .9 }, 'Car 714.'); key('car', 'lamp', 0, 1); key('car', 'lock', 0, 1); key('car', 'lock2', 0, 0);
  K.land('car', T('decides') + .3, { lift: 70, dur: .34 });
  // the fast answer is allowed to be wrong
  line('bad', curve([RD[0] + 295, ZB], [CX - 125, cz(1)]), T('wrong') - .45, 'crimson', 7);
  key('k1', 'at.a', T('wrong') - .1, 1); key('k1', 'at.a', T('wrong') + .25, .3, 'linear');
  return 'Scene 18 as the creator\'s reference (sheet 6 panel 2): the two paths with their clock times, the mast and the server, the order at the row; then Redis, many thin lines, and Postgres, one thick line to car 714.';
}
