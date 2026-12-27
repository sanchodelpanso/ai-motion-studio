// Scene 1, two-taps (ref sheet 2, panel 1): the hero rig on the corner in the rain. Two markers (7103 square and dark,
// 4821 round and teal), a phone for each, one taxi down the street. Both riders tap, 12 ms apart; both phones show the
// same offer (714, 3 MIN); a line runs from each phone to the same rear door and locks on it, one on top of the other;
// last, a seam of light along the curb.
import { kit, fit } from './stage.mjs';

const rad = d => d * Math.PI / 180;
export function build(X) {
  const K = kit(X), { T, key, L } = X, FACE = rad(40);
  const all = [[-485, 0, -40], [-455, 215, -62], [0, 0, 44], [380, 145, -690], [455, 0, -412], [-135, 410, -135], [-64, 232, -340], [330, 0, -30], [590, 0, -600]];
  const end = fit('hero', all, { pad: .06 }), start = [...end]; start[5] = Math.round(end[5] * 1.09);
  K.camera(start, 'Rig 01, the hero three-quarter view (50 mm, 34° down, 40° round), drifting in.');
  key('camera', 'orbit', L, end, 'linear');
  K.studio({ rain: true }); key('studio', 'rain', 0, 1);

  K.put('corner', 'corner', { x: 0, z: 0, sc: .5 }, { src: X.src('corner'), lw: 7 }, 'The corner: a block of the city and its pavement.'); key('corner', 'seam', 0, 0);
  K.put('m7103', 'marker', { x: -394, z: -62, rot: FACE, sc: 1 }, { src: X.src('marker_square'), kind: 'square', text: '7103' }, 'Rider 7103: always square and dark.');
  K.put('m4821', 'marker', { x: -198, z: -62, rot: FACE, sc: 1 }, { src: X.src('marker_round'), kind: 'round', text: '4821' }, 'Rider 4821: always round and teal.');
  K.put('p7103', 'phone', { x: -64, z: -150, rot: FACE, sc: 1.35 }, { src: X.src('phone'), kind: 'square', id: '7103', car: '714', eta: '3 MIN' }, 'Rider 7103\'s phone.');
  K.put('p4821', 'phone', { x: -64, z: -335, rot: FACE, sc: 1.35 }, { src: X.src('phone'), kind: 'round', id: '4821', car: '714', eta: '3 MIN' }, 'Rider 4821\'s phone.');
  K.put('taxi', 'taxi', { x: 285, z: -480, rot: Math.PI, sc: 1.3 }, { src: X.src('taxi'), text: '714' }, 'Car 714, the only one, its roof sign lit.');
  key('taxi', 'lamp', 0, 1); key('taxi', 'lock', 0, 0); key('taxi', 'lock2', 0, 0);
  K.ink('plot', '', [500, -600], { kind: 'spark', w: 150, px: 20, col: 'inkFaint', seed: 2 });
  K.ink('ruler', '', [-300, 62], { kind: 'ticks', w: 170, px: 20, col: 'inkFaint' });

  // two strangers on one corner: the markers and their phones snap into place on the words
  K.land('m7103', T('two') - .05, { lift: 70, dur: .4 }); K.land('m4821', T('strangers') + .05, { lift: 70, dur: .4 });
  K.land('p7103', T('on') - .05, { lift: 60, dur: .4 }); K.land('p4821', T('one') - .02, { lift: 60, dur: .4 });

  // ── both tap, twelve milliseconds apart ──
  const tap = T('ask');
  for (const [id, t] of [['p7103', tap], ['p4821', tap + .32]]) { key(id, 'press', 0, 0); key(id, 'press', t, 0); key(id, 'press', t + .36, 1, 'linear'); key(id, 'card', 0, 0); }   // the tap rings out; the request stands sent
  K.ink('gap', '12 ms', [26, -240], { px: 23, align: 'left' }); K.ramp('gap', 'in', T('twelve'), .5, 0, 1, 'linear');

  // ── the same promise on both, in the same moment ──
  for (const id of ['p7103', 'p4821']) { key(id, 'card', T('light'), 0); key(id, 'card', T('light') + .45, 1, 'linear'); }

  // ── a line from each phone to the car: the same rear door ──
  const tl = T('car'), reach = T('minutes') + .1;
  K.put('l7103', 'route', { x: 0, z: 0 }, { pts: JSON.stringify([[5, -150], [170, -142], [350, -168], [438, -280], [407, -412]]), col: 'ink', lw: 3.4, dash: 15, gap: 11 }, 'Rider 7103\'s ride, reaching for car 714.');
  K.put('l4821', 'route', { x: 0, z: 0 }, { pts: JSON.stringify([[5, -335], [120, -330], [196, -252], [292, -222], [372, -234], [406, -300], [398, -412]]), col: 'teal', lw: 3.4, dash: 15, gap: 11 }, 'Rider 4821\'s ride, reaching for the same car.');
  for (const id of ['l7103', 'l4821']) { key(id, 'draw', 0, 0); key(id, 'draw', tl, 0); key(id, 'draw', reach, 1, 'linear'); key(id, 'march', 0, 0); key(id, 'march', tl, 0); key(id, 'march', L, (L - tl) * 26, 'linear'); }
  // both lock onto the one door, one on top of the other
  key('taxi', 'lock', T('there'), 0); key('taxi', 'lock', T('there') + .35, 1, 'linear');
  key('taxi', 'lock2', T('one', 1), 0); key('taxi', 'lock2', T('one', 1) + .35, 1, 'linear');

  // ── a hair-thin seam of light along the curb ──
  key('corner', 'seam', T('seven-fourteen', 1) - .1, 0); key('corner', 'seam', L - .1, 1, 'linear');
  return 'Scene 1 as the creator\'s reference (sheet 2, panel 1): the corner, two markers, two phones, one taxi; the two lines lock on one door.';
}
