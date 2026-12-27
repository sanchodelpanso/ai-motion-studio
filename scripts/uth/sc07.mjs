// Scene 7, the-code (ref sheet 3, panel 3): the box behind the gate. Both riders' requests go in; its four lamps light
// in turn (reads, checks, asks, answers); the frameworks it could be written in are listed beside it; the arrow out
// stays lit and a line runs from it to the outline of a car it has yet to find. Only the box, the list and the outline.
import { kit, fit } from './stage.mjs';

export function build(X) {
  const K = kit(X), { T, key, L } = X, S = 1.5, H = 150 * S;
  const box = [[-H, 0, -H], [H, 0, -H], [-H, 0, H], [H, 0, H], [-H, 2 * H, -H], [H, 2 * H, H]];
  const close = fit('hero', [...box, [-780, 0, 10], [-780, 0, 370], [-330, 0, 370]], { pad: .08 });
  const solo = fit('hero', [...box, [-420, 0, 60]], { pad: .11 });                  // the box alone, while its lamps light
  const wide = fit('hero', [...box, [440, 0, -380], [940, 0, -170], [700, 0, -150], [690, 190, -270], [940, 0, -380]], { pad: .07 });
  K.camera(close, 'Rig 01, the hero 3/4 (50 mm): the box, its four lamps facing the viewer.');
  K.studio();

  K.put('code', 'server', { x: 0, z: 0, sc: S }, { src: X.src('cube'), name: 'API_SERVER', sub: '/ RIDE CODE' }, 'The code that knows what a ride is.');
  for (let i = 0; i < 4; i++) key('code', `lamp${i}`, 0, 0);

  // both riders get through: their requests run into the box
  K.put('way', 'route', { x: 0, z: 0 }, { pts: JSON.stringify([[-640, 60], [-H - 6, 60]]), col: 'inkFaint', lw: 2.4, dash: 12, gap: 11, head: false }, 'The way in from the gate.');
  key('way', 'march', 0, 0); key('way', 'march', L, L * 150, 'linear');
  for (const [id, name, t0] of [['round', 'token_round', T('both') + .05], ['square', 'token_square', T('riders') + .25]]) {
    K.prop(id, name, { x: -640, z: 60, sc: 1.6 }, { about: id === 'round' ? 'Rider 4821\'s request.' : 'Rider 7103\'s request.' });
    K.hidden(id); key(id, 'at.a', t0, 0); key(id, 'at.a', t0 + .15, 1); key(id, 'at.x', 0, -640); key(id, 'at.x', t0, -640); key(id, 'at.x', t0 + 1.25, -H - 30, 'linear');
    key(id, 'at.a', t0 + 1.12, 1); key(id, 'at.a', t0 + 1.3, 0);
  }
  K.leave('way', T('reads') - .3, .4);
  K.go(T('reads') - .7, T('reads') + .4, solo); K.go(T('spring') - .8, T('spring') + .3, close);

  // reads, checks, asks, answers
  const lamp = (i, t, hold) => { key('code', `lamp${i}`, t - .05, 0); key('code', `lamp${i}`, t + .2, 1, 'eout'); if (hold) { key('code', `lamp${i}`, hold, 1); key('code', `lamp${i}`, hold + .35, 0, 'eio'); } };
  lamp(0, T('reads'), T('checks') - .1); lamp(1, T('checks'), T('asks') - .1); lamp(2, T('asks'), T('answers') - .1); lamp(3, T('answers'), T('it', 2) - .2);

  // asks: a line out toward another system, withdrawn; answers: both requests come back out the way they went in
  K.put('probe', 'route', { x: 0, z: 0 }, { pts: JSON.stringify([[H + 8, -40], [H + 120, -82], [H + 240, -124]]), col: 'teal', lw: 3.6, dash: 16, gap: 12, head: false }, 'A question to another system.');
  key('probe', 'draw', 0, 0); key('probe', 'draw', T('asks') - .05, 0); key('probe', 'draw', T('systems') + .2, 1, 'linear'); key('probe', 'march', 0, 0); key('probe', 'march', L, L * 150, 'linear'); K.leave('probe', T('answers') - .25, .3);
  [['round', T('answers') + .05], ['square', T('answers') + .32]].forEach(([id, t]) => { key(id, 'at.a', t, 0); key(id, 'at.a', t + .15, 1); key(id, 'at.x', t, -H - 30); key(id, 'at.x', t + 1.0, -480, 'linear'); key(id, 'at.a', t + .8, 1); key(id, 'at.a', t + 1.0, 0); });
  // what it can be written in: a list on the sheet beside it; the lamps do not change
  [['spring', 'Spring Boot', T('spring')], ['fast', 'FastAPI', T('fastapi')], ['net', 'ASP.NET', T('a-s-p')], ['go', 'Go', T('go')]].forEach(([id, text, t], i) => {
    K.ink(id, text, [-760, 40 + i * 100], { px: 44, align: 'left' }); K.ramp(id, 'in', t - .08, .4, 0, 1, 'linear');
    K.leave(id, T('tonight') - .5 + i * .05, .35);
  });

  // tonight it is missing one thing: which free cars are near this corner
  K.cam(T('tonight') - .45, close); K.go(T('tonight') - .45, T('missing', 1) + .5, wide);
  lamp(2, T('missing', 1) - .1);
  K.put('ask', 'route', { x: 0, z: 0 }, { pts: JSON.stringify([[H + 8, -40], [330, -95], [450, -158]]), col: 'teal', lw: 3.6, dash: 16, gap: 12, glow: 1.5 }, 'What it asks other systems.');
  key('ask', 'draw', 0, 0); key('ask', 'draw', T('one') - .2, 0); key('ask', 'draw', T('which', 1) + .1, 1, 'linear'); key('ask', 'march', 0, 0); key('ask', 'march', L, L * 150, 'linear');
  K.put('car', 'ghost', { x: 690, z: -270, rot: -1.9, sc: 1.7 }, { src: X.src('taxi') }, 'A free car near this corner: not found yet.');
  key('car', 'in', 0, 0); key('car', 'in', T('which', 1) + .2, 0); key('car', 'in', T('which', 1) + .7, 1, 'linear');   // drawn quickly: no half-built tangle
  return 'Scene 7 as the creator\'s reference (sheet 3 panel 3): the box, its lamps, the list of what it could be written in, the outline of a car.';
}
