// Scene 10, quarters (ref sheet 4, panel 2; the sorted list from sheet 8): the flat top-down rig on the city. Fifty
// thousand cars as points; one cut makes four pieces, the marker's piece is cut again and again, and its digits stack
// up beside it: 2, 21, 213, 2130. The free cars sorted by that number: one square's cars are one short run in the list.
// Then nine squares stay lit, a ruler line to each car inside, the rest of the city steps back; two are left:
// 714 · 1,100 m and 809 · 1,500 m, in 1.2 ms. Everything is flush ink on the sheet.
import { kit, fit } from './stage.mjs';

export function build(X) {
  const K = kit(X), { T, key, L } = X;
  const whole = fit('top', [[-742, 0, 0], [742, 0, 0]], { pad: 0 });
  const piece = fit('top', [[-905, 0, 190], [205, 0, 190], [-350, 0, -118], [-350, 0, 498]], { pad: 0 });
  const nine = fit('top', [[-566, 0, 234], [286, 0, 234], [-140, 0, -2], [-140, 0, 470]], { pad: 0 });
  K.camera(whole, 'Rig 03, flat top-down: the whole city, then the marker\'s piece, then the nine squares.');
  K.studio();
  K.put('map', 'quadmap', { x: 0, z: 0 }, { size: 1500, n: 5200 }, 'The city from straight above: every car a point, the two riders side by side.');
  for (const ch of ['count', 'cut', 'col', 'stack', 'list', 'run', 'sq', 'nine', 'rule', 'dark', 'two', 'lab1', 'lab2', 'ms']) key('map', ch, 0, 0);
  const ramp = (ch, t, dur, a, b, e = 'linear') => { key('map', ch, t, a); key('map', ch, t + dur, b, e); };

  // fifty thousand cars
  key('map', 'dots', 0, .0); ramp('dots', .1, 1.4, 0, 1); ramp('count', T('fifty') - .15, .7, 0, 1);

  // cut the city into four; cut each piece again; keep cutting
  ramp('cut', T('cut') - .12, .75, 0, 1); ramp('cut', T('cut', 1) - .12, 1.2, 1, 2); ramp('cut', T('keep') - .1, 1.5, 2, 4);
  K.go(T('cut', 1) - .35, T('again') + .7, piece);
  // every cut adds a digit: a square's number works like an address
  ramp('col', T('every') - .35, .3, 0, 1); ramp('stack', T('every') - .05, 1.5, 0, 3); ramp('stack', T('address') - .35, .5, 3, 4);
  // cars that share the first digits are in the same square
  ramp('sq', T('share') - .1, .4, 0, 1);
  // sorted by that number: neighbours on the street end up close together in the list
  ramp('list', T('sort') - .1, 1.6, 0, 1); ramp('run', T('close') - .1, .05, 0, 1);

  // one square and the eight round it; the few cars inside; the rest of the city skipped
  const tRead = T('so', 1) - .2;
  ramp('col', tRead, .3, 1, 0); ramp('sq', tRead, .3, 1, 0);
  K.go(tRead, T('reads') + .7, nine);
  ramp('nine', T('one') - .1, .3, 0, .12); ramp('nine', T('eight') - .1, .7, .12, 1);
  ramp('rule', T('measures') - .1, 1.2, 0, 1); ramp('dark', T('skips') - .1, .7, 0, 1, 'eio');
  ramp('ms', T('one', 1) - .1, .5, 0, 1);

  // two are left
  ramp('two', T('nearest', 1) - .2, .5, 0, 1);
  ramp('lab1', T('seven-fourteen') - .05, .35, 0, 3 / 13); ramp('lab1', T('eleven') - .05, .7, 3 / 13, 1);
  ramp('lab2', T('eight-oh-nine') - .05, .35, 0, 3 / 13); ramp('lab2', T('fifteen') - .05, .7, 3 / 13, 1);
  return 'Scene 10 as the creator\'s reference (sheet 4 panel 2): the map cut into quarters, the sorted list, nine lit squares, 714 · 1,100 m and 809 · 1,500 m, 1.2 ms.';
}
