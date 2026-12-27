// Scene 20, final-answer (ref sheet 6, panel 4): the corner again in the rain, the block still lifted as scene 3 left
// it. 714 at the curb, its door ringed; the round marker goes down to it and is inside; 714 leaves. 809 comes round
// the corner and pulls up for the square marker. Then the block lowers like a hood: under the closing edge many quick
// lights, and one line of light that stays: the seam along the curb. Then only the wet street.
import { kit, fit } from './stage.mjs';

const rad = d => d * Math.PI / 180;
export function build(X) {
  const K = kit(X), { T, key, L } = X, FACE = rad(40), Q = Math.PI / 2, DEG = 8.8, HOOD = { pivot: [-1200, -1200], axis: [-1, 1] };
  const street = fit('hero', [[-520, 0, 250], [-455, 480, -62], [130, 0, 270], [380, 145, -690], [455, 0, -412], [-135, 640, -135], [-64, 500, -340], [590, 0, -600]], { pad: .05 });
  const edge = fit('low', [[-640, 0, 60], [60, 0, 60], [-64, 480, -340], [-455, 470, -62], [-560, 0, 250], [150, 0, 250], [330, 100, -300]], { pad: .06 });
  K.camera(street, 'Rig 01, the hero 3/4, on the corner; then rig 04, the low angle, at the closing edge.');
  K.studio({ rain: true }); key('studio', 'rain', 0, 1);

  K.put('under', 'under', { x: 0, z: 0 }, { size: 1200 }, 'Under the street: the machine.'); key('under', 'up', 0, 1); key('under', 'in', 0, 1);
  K.put('corner', 'corner', { x: 0, z: 0, sc: .5 }, { src: X.src('corner'), lw: 7 }, 'The corner, still lifted like a hood.'); key('corner', 'seam', 0, 1);
  K.put('m7103', 'marker', { x: -394, z: -62, rot: FACE, sc: 1 }, { src: X.src('marker_square'), kind: 'square', text: '7103' }, 'Rider 7103: square and dark.');
  K.put('m4821', 'marker', { x: -198, z: -62, rot: FACE, sc: 1 }, { src: X.src('marker_round'), kind: 'round', text: '4821' }, 'Rider 4821: round and teal.');
  K.put('p7103', 'phone', { x: -64, z: -150, rot: FACE, sc: 1.35 }, { src: X.src('phone'), kind: 'square', id: '7103', car: '809', eta: '4 MIN' }, 'Rider 7103\'s phone: 809.');
  K.put('p4821', 'phone', { x: -64, z: -335, rot: FACE, sc: 1.35 }, { src: X.src('phone'), kind: 'round', id: '4821', car: '714', eta: '3 MIN' }, 'Rider 4821\'s phone: 714.');
  for (const id of ['p7103', 'p4821']) { key(id, 'press', 0, 1); key(id, 'card', 0, 1); key(id, 'spin', 0, 0); key(id, 'job', 0, 0); }
  K.put('t714', 'taxi', { x: 285, z: -480, rot: Math.PI, sc: 1.3 }, { src: X.src('taxi'), text: '714', tone: .9 }, 'Car 714, one line on its door.'); key('t714', 'lamp', 0, 1); key('t714', 'lock', 0, 1); key('t714', 'lock2', 0, 0);
  K.put('t809', 'taxi', { x: 285, z: -1300, rot: 0, sc: 1.3 }, { src: X.src('taxi'), text: '809', tone: .9 }, 'Car 809, for the other one.'); key('t809', 'lamp', 0, 1); key('t809', 'lock', 0, 0); key('t809', 'lock2', 0, 0);

  // the block is up from the start; it lowers on "backend"
  const ids = ['corner', 'm7103', 'm4821', 'p7103', 'p4821'], close = T('backend') - .15, dur = L - .9 - close;
  K.hinge(ids, close, dur, DEG, 0, { ...HOOD, ease: u => u * u * (3 - 2 * u) });

  // ── rider 4821 gets in ──
  const go = T('gets') - .45, door = [222, 60, -430];
  ['at.x', 'at.y', 'at.z'].forEach((ch, i) => { const v = X.valueAt('m4821', ch, 0); key('m4821', ch, go, v); key('m4821', ch, go + .7, door[i], 'eio'); });
  key('m4821', 'at.sc', 0, 1); key('m4821', 'at.sc', go + .25, 1); key('m4821', 'at.sc', go + .7, .45, 'ein'); key('m4821', 'at.a', 0, 1); key('m4821', 'at.a', go + .5, 1); key('m4821', 'at.a', go + .72, 0, 'linear');
  key('p4821', 'card', go + .7, 1); key('p4821', 'card', go + 1.1, 0, 'linear'); key('p4821', 'press', go + .7, 1); key('p4821', 'press', go + 1.1, 0, 'linear');
  // 714 leaves with its rider
  const off = T('in') + .25;
  key('t714', 'at.z', 0, -480); key('t714', 'at.z', off, -480); key('t714', 'at.z', off + 1.1, -2300, 'ein'); K.leave('t714', off + .85, .25);

  // ── a minute later, 809 pulls up for the other one ──
  { const R = 190, C = [285 - R, -60], t0 = T('later') + .2, stop = T('up') + .6, len = 1240 + Math.PI * R / 2 + 425, at = (t, x, z, rot, e) => { key('t809', 'at.x', t, x, e); key('t809', 'at.z', t, z, e); key('t809', 'at.rot', t, rot, e); };
    const tt = (s) => t0 + (stop - t0) * (1 - Math.pow(1 - s / len, 1.6));          // it slows as it pulls up
    key('t809', 'at.x', 0, 285); key('t809', 'at.z', 0, -1300); key('t809', 'at.rot', 0, 0); at(t0, 285, -1300, 0); at(tt(1240), 285, -60, 0, 'linear');
    for (let i = 1; i <= 6; i++) { const f = rad(i * 15); at(tt(1240 + Math.PI * R / 2 * i / 6), C[0] + R * Math.cos(f), C[1] + R * Math.sin(f), -f, 'linear'); }
    at(stop, C[0] - 425, C[1] + R, -Q, 'linear');
    K.hidden('t809'); key('t809', 'at.a', t0, 0); key('t809', 'at.a', t0 + .2, 1);
    key('t809', 'lock', stop, 0); key('t809', 'lock', stop + .35, 1, 'linear'); }

  // ── and that is a backend: the hood closes ──
  K.go(T('and') - .35, T('backend') + .7, edge);
  // thousands of fast guesses a second: quick lights under the closing edge
  const f0 = T('thousands') - .2, f1 = T('second') + .3; let k = 0;
  key('under', 'in', f0, 1); for (let t = f0 + .09; t < f1; t += .09) key('under', 'in', t, (k++ % 2) ? 1 : .38, 'linear');
  // and one place where the answer is final: the lights go, the seam along the curb stays
  key('under', 'in', f1 + .1, 1); key('under', 'in', T('place') + .4, 0, 'eio'); key('under', 'up', close + dur * .45, 1); key('under', 'up', close + dur * .9, 0, 'linear');
  return 'Scene 20 as the creator\'s reference (sheet 6 panel 4): 714 leaves with the round rider, 809 pulls up for the square one, the block closes like a hood over quick lights; the seam at the curb stays lit.';
}
