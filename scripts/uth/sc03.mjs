// Scene 3, the-question (ref sheet 2, panel 3): the corner of scene 1 as it was left. The whole block lifts at its near
// corner like the hood of a car (the markers and phones on it lift with it); under it a dark floor, light and machinery,
// nothing named. The two lines let go of the car and run back into the phones; the evening is back before the taps.
// The camera rises: the street is one of thousands, 180,000 riders, 50,000 cars; then one rider, one line, one car and
// a question mark; the camera drops back to the lifted edge.
import { kit, fit } from './stage.mjs';

const rad = d => d * Math.PI / 180;
export function build(X) {
  const K = kit(X), { T, key, L } = X, FACE = rad(40), DEG = 8.8, HOOD = { pivot: [-1200, -1200], axis: [-1, 1] };
  const all = [[-485, 0, -40], [-455, 215, -62], [0, 0, 44], [380, 145, -690], [455, 0, -412], [-135, 410, -135], [-64, 232, -340], [330, 0, -30], [590, 0, -600]];
  const v0 = fit('hero', all, { pad: .06 });
  const low = fit('low', [[-760, 0, 60], [-460, 470, -62], [60, 0, 60], [455, 0, -412], [380, 145, -690], [-64, 470, -340], [-60, 0, -760]], { pad: .05 });
  const city = fit('hero', [[-108, 0, 2564], [2540, 0, 362], [404, 0, 3180], [3052, 0, 978], [544, 0, -4358], [-4384, 0, -262]], { pitch: 56, pad: .03 });
  const ask = fit('hero', [[-2300, 0, 300], [2600, 0, -2420], [185, 0, -3600], [-2300, 0, -1900], [1100, 0, 1100], [-600, 0, 1300]], { pitch: 56, pad: .03 });
  const edge = fit('low', [[-640, 0, 60], [60, 0, 60], [-64, 480, -340], [-455, 470, -62], [455, 0, -412], [380, 145, -690]], { pad: .06 });
  K.camera(v0, 'Rig 01 as scene 1 left it; then rig 04, the low angle, at the lifted edge; a rise over the city; and back.');
  K.studio({ rain: true }); key('studio', 'rain', 0, 1);

  // ── the corner as scene 1 left it ──
  K.put('under', 'under', { x: 0, z: 0 }, { size: 1200 }, 'Under the street: light, and machinery, nothing named yet.'); key('under', 'up', 0, 0); key('under', 'in', 0, 0);
  K.put('corner', 'corner', { x: 0, z: 0, sc: .5 }, { src: X.src('corner'), lw: 7 }, 'The corner: a block of the city and its pavement, hinged at its far corner.'); key('corner', 'seam', 0, 1);
  K.put('m7103', 'marker', { x: -394, z: -62, rot: FACE, sc: 1 }, { src: X.src('marker_square'), kind: 'square', text: '7103' }, 'Rider 7103: always square and dark.');
  K.put('m4821', 'marker', { x: -198, z: -62, rot: FACE, sc: 1 }, { src: X.src('marker_round'), kind: 'round', text: '4821' }, 'Rider 4821: always round and teal.');
  K.put('p7103', 'phone', { x: -64, z: -150, rot: FACE, sc: 1.35 }, { src: X.src('phone'), kind: 'square', id: '7103', car: '714', eta: '3 MIN' }, 'Rider 7103\'s phone.');
  K.put('p4821', 'phone', { x: -64, z: -335, rot: FACE, sc: 1.35 }, { src: X.src('phone'), kind: 'round', id: '4821', car: '714', eta: '3 MIN' }, 'Rider 4821\'s phone.');
  K.put('taxi', 'taxi', { x: 285, z: -480, rot: Math.PI, sc: 1.3 }, { src: X.src('taxi'), text: '714' }, 'Car 714.');
  key('taxi', 'lamp', 0, 1); key('taxi', 'lock', 0, 1); key('taxi', 'lock2', 0, 1);
  K.put('l7103', 'route', { x: 0, z: 0 }, { pts: JSON.stringify([[5, -150], [170, -142], [350, -168], [438, -280], [407, -412]]), col: 'ink', lw: 3.4, dash: 15, gap: 11 }, 'Rider 7103\'s ride.');
  K.put('l4821', 'route', { x: 0, z: 0 }, { pts: JSON.stringify([[5, -335], [120, -330], [196, -252], [292, -222], [372, -234], [406, -300], [398, -412]]), col: 'teal', lw: 3.4, dash: 15, gap: 11 }, 'Rider 4821\'s ride.');
  for (const id of ['p7103', 'p4821']) { key(id, 'press', 0, 1); key(id, 'card', 0, 1); }
  for (const id of ['l7103', 'l4821']) { key(id, 'draw', 0, 1); key(id, 'march', 0, 0); key(id, 'march', L, L * 26, 'linear'); }

  // ── under the street: the block lifts like a hood ──
  const lift = T('under') - .25;
  K.go(.25, lift + .75, low);
  K.hinge(['corner', 'm7103', 'm4821', 'p7103', 'p4821'], lift, .6, 0, DEG, HOOD);
  key('under', 'up', lift + .05, 0); key('under', 'up', lift + .5, 1, 'linear'); key('under', 'in', lift + .1, 0); key('under', 'in', T('street') + .5, .2, 'eout');
  // it is called a backend: the light runs along the inside, piece by piece
  key('under', 'in', T('it') - .1, .2); key('under', 'in', T('backend') + .9, 1, 'linear');

  // ── the evening is back before the taps ──
  for (const ch of ['lock', 'lock2']) { key('taxi', ch, T('wrong') + .2, 1); key('taxi', ch, T('wrong') + .5, 0, 'linear'); }
  for (const id of ['l7103', 'l4821']) { key(id, 'draw', T('strangers') - .25, 1); key(id, 'draw', T('promised') + .2, 0, 'linear'); }
  for (const id of ['p7103', 'p4821']) { key(id, 'card', T('promised') + .1, 1); key(id, 'card', T('promised') + .55, 0, 'linear'); key(id, 'press', T('same') + .1, 1); key(id, 'press', T('same') + .4, 0, 'linear'); }

  // ── the street is one of thousands ──
  const rise = T('tonight') - .25, drop = T('follow') - .25;
  K.go(rise, T('hundred') + 1.0, city);
  K.put('city', 'city', { x: 0, z: 0 }, { src: X.src('block'), cols: 13, rows: 13, front: 1, skip: '1,-1', mark: '-198,-62', my: 250, mr: 150, pick: '185,-2300', cars: 230, riders: 2600, dot: 38 }, 'The city: thousands of corners, cars on the streets, riders on the pavements.');
  key('city', 'in', 0, 0); key('city', 'in', rise + .1, 0); key('city', 'in', T('people') + .2, 1, 'linear'); key('city', 'run', 0, 0); key('city', 'run', L, L * 520, 'linear');
  for (const ch of ['fade', 'mark']) key('city', ch, 0, 0);
  K.ink('riders', '180,000 RIDERS', [1216, 1463], { px: 300, rot: FACE }); K.ramp('riders', 'in', T('hundred') + .15, .9, 0, 1, 'linear');
  K.ink('cars', '50,000 CARS', [1600, 1925], { px: 300, rot: FACE }); K.ramp('cars', 'in', T('fifty') - .1, .8, 0, 1, 'linear');

  // ── one car to exactly one of them? ──
  K.go(T('so') - .3, T('give') + .3, ask);
  K.leave('riders', T('so') - .3, .35); K.leave('cars', T('so') - .2, .35);
  key('city', 'fade', T('so') - .1, 0); key('city', 'fade', T('how') + .6, 1, 'eio'); key('city', 'mark', T('how'), 0); key('city', 'mark', T('how') + .4, 1, 'linear');
  K.put('ask', 'route', { x: 0, z: 0 }, { pts: JSON.stringify([[-198, 40], [-150, 190], [40, 230], [185, 60], [185, -2080]]), col: 'teal', lw: 34, dash: 130, gap: 90, glow: 1.2 }, 'One ride, reaching for one car.');
  key('ask', 'draw', 0, 0); key('ask', 'draw', T('one', 2) - .15, 0); key('ask', 'draw', T('exactly') + .6, 1, 'linear'); key('ask', 'march', 0, 0); key('ask', 'march', L, L * 200, 'linear');
  K.ink('q', '?', [1220, -2420], { px: 640, rot: FACE }); K.ramp('q', 'in', T('them') - .1, .4, 0, 1, 'linear');

  // ── follow one tap all the way down: back to the lifted edge ──
  K.go(drop, T('down') + .5, edge); K.go(T('down') + .6, L, fit('low', [[-640, 0, 60], [60, 0, 60], [-64, 480, -340], [-455, 470, -62], [455, 0, -412], [380, 145, -690]], { pad: .03 }), 'linear');   // a slow push while the voice sums up
  { const b = T('breaks') - .05; for (const [dt, v] of [[0, 1], [.08, .3], [.2, 1], [.3, .45], [.5, 1]]) key('under', 'in', b + dt, v, 'linear'); }                        // something breaks: the lamps dip
  K.leave('q', drop - .1, .3); K.leave('ask', drop, .4);
  key('city', 'mark', drop, 1); key('city', 'mark', drop + .4, 0, 'linear'); key('city', 'in', drop + .5, 1); key('city', 'in', drop + 1.7, 0, 'linear');
  return 'Scene 3 as the creator\'s reference (sheet 2 panel 3): the block lifted like a hood, light and machinery under it, the city, the counters, the question.';
}
