// Scene 17, one-row (ref sheet 6, panel 1): the macro rig on one row of Postgres. The slab with the cars' row; the two
// workers arrive (round teal, square dark); the lock bar SELECT … FOR UPDATE closes with the round one under it; the row
// is read and changed, the ride written, COMMIT stamped; the power is cut and what is written still glows; the lock
// opens, the square worker reads "taken" and leaves with 809; last the rule: the crimson UNIQUE INDEX rail refuses a
// stray write (duplicate key). Only these things stand on the sheet.
import { kit, fit } from './stage.mjs';

export function build(X) {
  const K = kit(X), { T, key, L } = X, YAW = { yaw: -30, pitch: 36 };
  const TOP = 74, slab = [[-384, 0, -175], [384, 0, -175], [-384, 0, 150], [384, 0, 150], [-384, 104, -175], [384, 104, -175]];
  const close = fit('macro', slab, { ...YAW, pad: .1 });
  const wide = fit('macro', [...slab, [-505, 0, -10], [-505, 0, -110], [640, 0, -70], [-600, 0, 292]], { ...YAW, pad: .06 });
  const front = fit('macro', [...slab, [-600, 0, 292], [640, 0, -70], [440, 0, 600], [610, 0, 480]], { ...YAW, pad: .05 });
  K.camera(close, 'Rig 02, the intimate macro (85 mm, from the left), at the reference panel\'s angle (36° down) so the row reads.');
  K.studio({ blur: .34 });

  // ── the slab: one row in a table ──
  K.put('pg', 'pgrow', { x: 0, z: 0 }, { src: X.src('pgrow') }, 'Postgres: the cars\' row and the rides, on a heavy slab.');
  for (const ch of ['row', 'taken', 'ride', 'read', 'read2', 'pick', 'glow']) key('pg', ch, 0, 0);
  key('pg', 'pick', T('seven-fourteen') - .05, 0); key('pg', 'pick', T('seven-fourteen') + .25, 1, 'eout');           // car 714, found in the table
  // the cars' table, then one row of it picked out
  key('pg', 'table', 0, 1); key('pg', 'table', T('one') - .15, 1); key('pg', 'table', T('one') + .3, 0, 'eio');
  K.ink('name', 'POSTGRES', [-352, 196], { px: 22, face: 'strong', align: 'left', col: 'inkSoft' }); K.ramp('name', 'in', T('postgres'), .5); K.leave('name', T('asks') - .5, .3);
  K.ink('ruler', '', [-600, -190], { kind: 'ticks', w: 170, px: 20, col: 'inkFaint' }); K.ramp('ruler', 'in', T('slower'), .8);
  K.ink('plot', '', [-120, 330], { kind: 'spark', w: 190, px: 20, col: 'inkFaint', seed: 4 }); K.ramp('plot', 'in', T('careful'), .9);
  K.ramp('pg', 'row', T('one') + .25, .6, 0, 1, 'linear');

  // ── the two workers arrive; one gets the lock, the other waits ──
  K.cam(T('before') - .5, close); K.go(T('before') - .5, T('before') + 1.1, wide);
  K.prop('round', 'token_round', { x: -900, z: -100 }, { about: 'The worker for rider 4821 (round, teal).' });
  K.prop('square', 'token_square', { x: -900, z: -10 }, { about: 'The worker for rider 7103 (square, dark).' });
  for (const [id, t0, z] of [['round', T('before') + .1, -100], ['square', T('before') + .32, -10]]) {
    K.hidden(id); key(id, 'at.a', t0, 0); key(id, 'at.a', t0 + .2, 1);
    key(id, 'at.x', 0, -900); key(id, 'at.x', t0, -900); key(id, 'at.x', t0 + 1.1, -462, 'eout'); key(id, 'at.z', 0, z);
  }
  // the bar shows, open over the row ("it has to lock it")
  K.put('bar', 'lockbar', { x: 0, y: TOP + 86, z: -130 }, { src: X.src('lockbar') }, 'The lock: SELECT … FOR UPDATE.');
  K.hidden('bar'); key('bar', 'at.a', T('lock') - .1, 0); key('bar', 'at.a', T('lock') + .12, 1); key('bar', 'at.y', 0, TOP + 150); key('bar', 'at.y', T('lock') - .1, TOP + 150); key('bar', 'at.y', T('lock') + .35, TOP + 86, 'expo');
  // the round worker hops onto the slab, under the bar; the bar closes on it
  const hop = (id, t, [x, y, z], dur = .5) => { const y0 = X.valueAt(id, 'at.y', t) ?? 0; K.slide(id, t, [x, z], dur, 'eio'); key(id, 'at.y', 0, 0); key(id, 'at.y', t, y0); key(id, 'at.y', t + dur * .5, Math.max(y0, y) + 60, 'eout'); key(id, 'at.y', t + dur, y, 'ein'); };
  hop('round', T('gets'), [-40, TOP, -88]);
  key('bar', 'at.y', T('lock', 1) + .1, TOP + 86); key('bar', 'at.y', T('lock', 1) + .46, TOP, 'expo');
  // the square one goes for the row and is stopped at its edge: it waits there, level with the row
  K.slide('square', T('other'), [-402, -10], .28, 'expo'); K.slide('square', T('waits') - .1, [-420, -10], .22, 'eout');

  // ── read, change, write, commit ──
  K.ramp('pg', 'read', T('free'), .35, 0, 1, 'eout');
  K.ramp('pg', 'taken', T('marks') + .15, .7, 0, 1, 'linear');
  K.ramp('pg', 'ride', T('writes'), T('rides') - T('writes'), 0, 1, 'linear');
  K.put('commit', 'stamp', { x: 536, z: -64, rot: .1 }, { text: 'COMMIT', px: 29 }, 'The mark that presses both lines into the log.');
  key('commit', 'in', 0, 0); key('commit', 'in', T('commits') + .1, 0); key('commit', 'in', T('commits') + .42, 1, 'linear'); key('commit', 'glow', 0, 0);

  // ── the power is cut: only what is written still shows ──
  const cut = T('power') + .05, back = T('there') + .3;
  for (const [id, ch] of [['studio', 'dark'], ['pg', 'glow'], ['commit', 'glow']]) { key(id, ch, cut, 0); key(id, ch, cut + .25, 1, 'linear'); key(id, ch, back, 1); key(id, ch, back + .45, 0, 'eio'); }

  // ── the lock opens; the second worker reads "taken" and leaves with 809 ──
  const open = T('opens') - .05;                          // the lights are back before it opens
  key('bar', 'at.y', open, TOP); key('bar', 'at.y', open + .4, TOP + 150, 'ein'); K.leave('bar', open + .15, .3);
  hop('round', open + .3, [-40, 0, -300], .55); K.slide('round', open + .9, [460, -300], .9, 'ein'); K.leave('round', open + 1.3, .4);
  hop('square', T('second') - .1, [-40, TOP, -96], .55);
  key('pg', 'read', T('sees'), 1); key('pg', 'read', T('sees') + .3, 0);
  K.ramp('pg', 'read2', T('taken', 1) - .1, .35, 0, 1, 'eout');
  hop('square', T('asks') - .1, [-560, 0, 262], .55);
  K.ink('next', '→ 809', [-514, 266], { px: 28, align: 'left' }); K.ramp('next', 'in', T('eight-oh-nine'), .45);

  // ── the rule of the rides: a stray write is refused ──
  K.cam(T('programmer') - .5, wide); K.go(T('programmer') - .5, T('programmer') + 1.0, front);
  K.put('rule', 'rail', { x: 0, y: 0, z: 192, sc: 1.1 }, { src: X.src('rail') }, 'UNIQUE INDEX ON rides (car) WHERE active.');
  K.land('rule', T('rule') - .1, { lift: 110, dur: .45 }); key('rule', 'glow', 0, 0);
  // a write without the lock: it comes up to the table while the lock is forgotten, and waits
  K.put('stray', 'card', { x: 290, z: 610, sc: 1.75 }, { src: X.src('card'), title: 'INSERT', text: '9043 · 714|active', alt: 'duplicate|key', px: 9.4 }, 'A write without a lock: a second active ride for car 714.');
  const t2 = T('programmer') - .1, push = T('second', 1) - .3, hit = T('refused') - .12;
  K.hidden('stray'); key('stray', 'at.a', t2, 0); key('stray', 'at.a', t2 + .2, 1);
  key('stray', 'at.x', 0, 290); key('stray', 'at.x', hit, 290);
  key('stray', 'at.z', 0, 610); key('stray', 'at.z', t2, 610); key('stray', 'at.z', t2 + .8, 456, 'eout'); key('stray', 'at.z', push, 456); key('stray', 'at.z', hit, 346, 'ein');
  // refused: thrown back and aside, turned, its print now the refusal
  key('stray', 'at.z', hit + .42, 474, 'expo'); key('stray', 'at.x', hit + .42, 430, 'expo'); key('stray', 'at.rot', 0, 0); key('stray', 'at.rot', hit, 0); key('stray', 'at.rot', hit + .42, -.42, 'expo');
  key('stray', 'at.y', 0, 0); key('stray', 'at.y', hit, 0); key('stray', 'at.y', hit + .16, 46, 'eout'); key('stray', 'at.y', hit + .42, 0, 'ein');
  key('stray', 'alt', 0, 0); key('stray', 'alt', hit + .1, 0); key('stray', 'alt', hit + .12, 1);
  key('rule', 'glow', hit - .05, 0); key('rule', 'glow', hit + .08, 1, 'eout'); key('rule', 'glow', hit + .9, .25, 'eio'); key('rule', 'glow', L, .15);
  return 'Scene 17 as the creator\'s reference (sheet 6): macro rig from the left, the row, the lock, the commit, the power cut, the rule.';
}
