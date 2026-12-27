// Scene 15, both-free (ref sheet 5, panel 3): seen from the front and above, as the panel is. Two workers side by
// side take two rides (round, square) in the same instant. Each asks the one slot, 714 · FREE, and each comes back
// with its own true copy. If each wrote that down both phones would light up: 714 · 3 MIN, twice (shown faint: it has
// not happened). Then the same moment as two strips: READ, a gap of crimson glass 3 ms wide, WRITE still an empty
// outline; the second strip's READ slides in under the gap. RACE CONDITION; last, Flexcoin's slip.
import { kit, fit } from './stage.mjs';

export function build(X) {
  const K = kit(X), { T, key, L } = X, V = { yaw: 0, pitch: 50 }, WX = 360, WZ = -430, TZ = -140, RA = 190, RB = 430, BS = 1.9, SLOT = [0, -1010];
  const two = fit('macro', [[-640, 0, 350], [640, 0, 350], [-520, 276, -520], [520, 276, -520]], { ...V, pad: .1 });
  const top = fit('macro', [[-940, 0, -160], [940, 0, -160], [-940, 420, -300], [940, 420, -300], [-300, 150, -1250], [300, 150, -1250], [-560, 0, 60], [560, 0, 60]], { ...V, pad: .05 });
  const rows = fit('macro', [[-480, 276, -500], [480, 276, -500], [-1200, 0, RA - 90], [1200, 0, RB + 90], [-1200, 0, RB + 90]], { ...V, pad: .07 });
  const end = fit('macro', [[-480, 276, -500], [480, 276, -500], [-1200, 0, RA - 90], [1200, 0, RB + 90], [-1200, 0, 1010], [760, 0, 1040]], { ...V, pad: .05 });
  K.camera(two, 'Rig 02\'s lens, from the front and above as the reference panel is (50° down): the two workers; then the two strips across the middle.');
  K.studio({ blur: .12 });

  // ── two workers take two rides off the line at the same moment ──
  const who = [['a', -WX, 'token_round', 'ink', 'Rider 4821\'s ride (round, teal).'], ['b', WX, 'token_square', '#F1EFE8', 'Rider 7103\'s ride (square, dark).']];
  who.forEach(([k, x, tok, col, about], i) => {
    K.prop('w' + k, 'worker', { x, z: WZ, sc: 2.4 }, { about: 'A worker.' }); K.land('w' + k, T('two') - .15 + i * .12, { lift: 120, dur: .36 });
    K.put('t' + k, 'slate', { x, z: 170, sc: 4.6 }, { src: X.src(tok), w: 66, d: 30, y: 18.3, dz: 13, text: '714 · FREE', px: 7.6, col }, about);
    const t0 = T('take') - .2, same = T('same') - .05;
    key('t' + k, 'at.z', 0, 170); key('t' + k, 'at.z', t0, 170); key('t' + k, 'at.z', t0 + .6, TZ + 90, 'linear');
    // the same instant: both are lifted off
    key('t' + k, 'at.z', same, TZ + 90); key('t' + k, 'at.z', same + .3, TZ, 'expo'); key('t' + k, 'at.y', 0, 0); key('t' + k, 'at.y', same, 0); key('t' + k, 'at.y', same + .12, 40, 'eout'); key('t' + k, 'at.y', same + .3, 0, 'ein');
    key('w' + k, 'at.y', same - .02, 0); key('w' + k, 'at.y', same + .12, 30, 'eout'); key('w' + k, 'at.y', same + .32, 0, 'ein');
    key('t' + k, 'in', 0, 0);
  });

  // ── each asks Redis again for the nearest free car; each gets a true answer ──
  K.put('slab', 'slate', { x: SLOT[0], z: SLOT[1], sc: 1.5 }, { src: X.src('rslab'), w: 300, d: 40, y: 100.3, dz: 118, text: 'REDIS', px: 15, font: 'strong', col: 'inkSoft', lamp: 'tealGlow', lampK: .2 }, 'The one slot both of them ask.');
  K.put('chip', 'slate', { x: SLOT[0], y: 150, z: SLOT[1] - 18, sc: 1.5 }, { src: X.src('chip'), w: 240, d: 84, y: 22.3, text: '714 · FREE', px: 23, col: 'ink', lamp: 'tealGlow', lampK: .7 }, 'What it says: car 714 is free.');
  const ask = T('asks') - .25;
  K.go(T('so') - .5, T('each') + .5, top);
  for (const id of ['slab', 'chip']) { K.land(id, ask, { lift: 110, dur: .36 }); key(id, 'lit', 0, 1); }
  who.forEach(([k, x], i) => {
    const s = Math.sign(x);
    K.put('q' + k, 'route', { x: 0, z: 0 }, { pts: JSON.stringify([[x, WZ - 150], [x * .86, WZ - 300], [s * 330, SLOT[1] + 40]]), col: 'inkSoft', lw: 6, dash: 26, gap: 18 }, 'It asks the slot.');
    key('q' + k, 'draw', 0, 0); key('q' + k, 'draw', T('asks') + i * .1, 0); key('q' + k, 'draw', T('again') + .2, 1, 'linear'); key('q' + k, 'march', 0, 0); key('q' + k, 'march', L, L * 50, 'linear');
    // its own copy comes back
    const t = T('true') - .1 + i * .12;
    K.put('c' + k, 'slate', { x: SLOT[0], y: 150, z: SLOT[1] - 18, sc: 1.5 }, { src: X.src('chip'), w: 240, d: 84, y: 22.3, text: '714 · FREE', px: 23, col: 'ink', lamp: 'tealGlow', lampK: .7 }, 'A copy of what the slot says.');
    K.hidden('c' + k); key('c' + k, 'lit', 0, 1); key('c' + k, 'at.a', t, 0); key('c' + k, 'at.a', t + .1, 1);
    for (const [ch, a, b] of [['at.x', SLOT[0], x], ['at.y', 150, 90], ['at.z', SLOT[1] - 18, TZ], ['at.sc', 1.5, .9]]) { key('c' + k, ch, 0, a); key('c' + k, ch, t, a); key('c' + k, ch, t + .75, b, 'eio'); }
    K.leave('c' + k, t + .7, .2); key('t' + k, 'in', t + .7, 0); key('t' + k, 'in', t + 1.1, 1, 'linear');
  });

  // ── if each now simply wrote that down, both phones would light up (it has not happened: faint) ──
  who.forEach(([k, x], i) => {
    const id = 'p' + k, t = T('both') - .15 + i * .1;
    K.put(id, 'phone', { x: Math.sign(x) * 800, z: -300, sc: 2.5 }, { src: X.src('phone'), kind: i ? 'square' : 'round', id: i ? '7103' : '4821', car: '714', eta: '3 MIN' }, 'What the phone would show.');
    K.hidden(id); key(id, 'at.a', t, 0); key(id, 'at.a', t + .3, .62, 'eout'); key(id, 'press', 0, 1); key(id, 'spin', 0, 0); key(id, 'job', 0, 0); key(id, 'card', 0, 0); key(id, 'card', T('light') - .1, 0); key(id, 'card', T('light') + .35, 1, 'linear');
    K.leave(id, T('nobody') - .15, .4);
  });
  for (const id of ['slab', 'chip', 'qa', 'qb']) K.leave(id, T('nobody') + .2, .4);

  // ── a gap between reading and writing, a few thousandths of a second wide ──
  const t0 = T('there') - .35;
  K.go(t0, t0 + 1.2, rows);
  const plate = (id, x, z, text, about) => K.put(id, 'slate', { x, z, sc: BS }, { src: X.src('bar'), w: 380, d: 76, y: 14.3, text, px: 33, col: 'ink' }, about);
  const ghost = (id, x, z, about) => { K.put(id, 'slate', { x, y: 1, z }, { w: 760, d: 162, frame: 'inkFaint', text: 'WRITE', px: 62, col: 'inkFaint' }, about); key(id, 'in', 0, 1); };
  plate('ra', -800, RA, 'READ', 'The round rider\'s worker reads: 714 is free.'); K.land('ra', T('reading') - .25, { lift: 80, dur: .32 });
  K.prop('ia', 'token_round', { x: -1100, y: 27, z: RA, sc: 1.3 }, { about: 'Whose strip this is.' }); K.land('ia', T('reading') - .2, { lift: 80, dur: .32 });
  ghost('xa', 800, RA, 'It has not written yet.'); K.land('xa', T('writing') - .2, { lift: 0, dur: .3 });
  K.put('gap', 'slate', { x: 0, z: RA, sc: BS }, { src: X.src('bar'), skin: '{"ceramic":"crimson"}', w: 380, d: 76, y: 14.3, text: '3 ms', px: 35, col: '#FFF1EC', emit: 1.25 }, 'The gap between reading and writing.');
  K.land('gap', T('gap') - .15, { lift: 90, dur: .34 }); key('gap', 'in', 0, 0); key('gap', 'in', T('few') - .05, 0); key('gap', 'in', T('thousandths') + .35, 1, 'linear');
  // and a second request has stepped into it
  plate('rb', -800, RB, 'READ', 'The square rider\'s worker reads the same: 714 is free.'); K.prop('ib', 'token_square', { x: -1100, y: 27, z: RB, sc: 1.3 }, { about: 'Whose strip this is.' });
  const s0 = T('second', 1) - .15, s1 = T('stepped') - .05;
  for (const [id, x] of [['rb', -800], ['ib', -1100]]) { K.land(id, s0, { lift: 80, dur: .32 }); key(id, 'at.x', 0, x); key(id, 'at.x', s1, x); key(id, 'at.x', s1 + .7, x + 800, 'expo'); }
  ghost('xb', 800, RB, 'Nor has this one.'); K.land('xb', s1 + .75, { lift: 0, dur: .3 });
  for (const [id, x] of [['g0', -382], ['g1', 382]]) { K.put(id, 'route', { x: 0, z: 0 }, { pts: JSON.stringify([[x, RA + 84], [x, RB + 84]]), col: 'crimson', lw: 3.2, dash: 12, gap: 9, head: false }, 'The gap, carried down.'); key(id, 'draw', 0, 0); key(id, 'draw', s1 + .1, 0); key(id, 'draw', s1 + .6, 1, 'linear'); key(id, 'march', 0, 0); }

  // ── that is a race condition; it is what emptied Flexcoin ──
  const t1 = T('that', 1) - .3;
  K.go(t1, t1 + 1.2, end);
  K.ink('term', 'RACE CONDITION', [-610, 760], { px: 60, face: 'strong', col: 'crimson' }); K.ramp('term', 'in', T('race') - .05, T('condition') + .35 - T('race'), 0, 1, 'linear');
  K.put('slip', 'slate', { x: 400, z: 1500, rot: -.05, sc: 1.9 }, { src: X.src('paper'), w: 304, d: 216, y: 1.9, text: 'FLEXCOIN · 2 MARCH 2014', px: 12.6, kind: 'chart', valign: 'top', align: 'left', pad: 17, seed: 5, skin: '{"screen":"paper"}' }, 'Flexcoin\'s slip, from the start of the video.');
  const f0 = T('it', 1) - .25; K.hidden('slip'); key('slip', 'at.a', f0, 0); key('slip', 'at.a', f0 + .12, 1); key('slip', 'at.z', 0, 1500); key('slip', 'at.z', f0, 1500); key('slip', 'at.z', f0 + .6, 800, 'expo');
  return 'Scene 15 as the creator\'s reference (sheet 5 panel 3): two workers, two true copies of 714 · FREE, READ | 3 ms | WRITE twice, the second READ inside the gap; Flexcoin\'s slip.';
}
