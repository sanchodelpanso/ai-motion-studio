// Open (scenes 1–3, 0–53.8 s), take open@paper: the roadmap picture (refs/scene-roadmap-wall.png) seen straight on at
// 57°, then the camera swings round into the isometric view onto the experiment picture (refs/scene-the-experiment.png)
// in the same place. Plan docs/ai-app-million-users-v2/plan.md (v2).
import { station, P, iso, kit, P_, PITCH , ENTRY_O } from './stage.mjs';

// the roadmap's tiles: ring r's radius and its i-th keycap (as parts/tiles lays them: inner 150, caps 44, gap 10)
const RING = (r) => 150 + 44 * .7 + r * 54, NCAP = (r) => Math.floor(2 * Math.PI * RING(r) / 54);
const cap = (r, i, turn = .45) => { const a = (i + (r % 2) * .5) / NCAP(r) * Math.PI * 2, tang = ((-a + Math.PI / 2) % (Math.PI / 2) + Math.PI / 2) % (Math.PI / 2); return { x: Math.cos(a) * RING(r), z: Math.sin(a) * RING(r), ry: (tang > Math.PI / 4 ? tang - Math.PI / 2 : tang) * turn, a }; };
// the named tools, left to right round ring 1 as the voice lists them
const NAMED = [['logo-springboot', 'Spring Boot', 'spring'], ['logo-docker', 'Docker', 'docker'], ['logo-kafka', 'Kafka', 'kafka'], ['logo-redis', 'Redis', 'redis'], ['logo-kubernetes', 'Kubernetes', 'kubernetes'], ['logo-qdrant', 'Vector Databases', 'vector'], ['logo-prometheus', 'Prometheus', 'prometheus']];
const RING1 = [15, 12, 9, 6, 4, 1, 25];
/** the roadmap view: straight on from the front (yaw 0), pitch, showing ortho mm of height, aimed at z */
const road = (z, ortho, pitch = 57) => [0, 0, z, 0, pitch, 2200, 20, ortho];

export function build(X) {
  const { T } = X, key = X.key, K = kit(X), { camera, cam, hold, go, put, show, ramp, to, run, grow, gone, label, logo, status, settle } = K;
  const t1 = (w, n) => T('roadmap-wall', w, n), t2 = (w, n) => T('you-dont', w, n), t3 = (w, n) => T('vibelens', w, n);
  const st = station('roadmap');

  // ═════════ scene 1 · the roadmap ═════════
  camera(road(-400, 470));
  put('tiles', 'tiles', 'The backend roadmap: rings of porcelain keycaps, a line icon on each, round an empty middle.', st, { rings: 7, inner: 150, seed: 11 });
  key('tiles', 'in', 0, 0); key('tiles', 'pull', 0, 0); key('tiles', 'fade', 0, 0);
  put('search', 'search', 'The search bar floating over the roadmap: "how to learn backend development".', [0, -330], { query: 'how to learn backend development', px: 22, stand: true, tilt: 57 }, { y: 14 });
  put('login', 'uicard', 'LOGIN PAGE: the one thing you meant to build, a card with a SUBMIT button, in the middle.', [0, 0], { title: 'LOGIN PAGE', button: 'SUBMIT', w: 104, d: 76 });
  key('login', 'in', 0, 0);
  // the query types itself with the voice; the caret blinks before it
  key('search', 'type', 0, 0); key('search', 'caret', 0, 1);
  for (const [t, v] of [[.35, 0], [.7, 1], [1.05, 0], [1.4, 1]]) key('search', 'caret', t, v);
  ramp('search', 'type', t1('how'), t1('development') + .6 - t1('how'), 0, 1, 'linear');
  hold(0, t1('seen'), road(-400, 470), .95);
  // "a chart that looks like this": the rings land from the outside in while the camera pulls back to the whole field
  ramp('tiles', 'in', t1('seen'), 2.2, 0, 1, 'linear');
  go(t1('seen'), t1('seen') + 2.2, road(-40, 820));
  hold(t1('seen') + 2.2, t1('sinking'), road(-40, 820), .97);
  // "Fifty logos": a pill beside the bar
  label('fifty', '50 TOOLS', [0, -240], t1('fifty'), { px: 34, face: 'strong', along: 'stand', about: '"50 TOOLS", standing under the search bar.' });
  { const f = X.I.find(n => n.id === 'fifty'); f.params.tilt = 57; f.at.rot = 0; f.at.y = 10; }
  // the seven named tools: each real logo on a keycap of ring 1 as it is said
  NAMED.forEach(([asset, name, word], k) => { const c = cap(1, RING1[k]); logo(`logo-${k}`, asset, name, [c.x, c.z], t1(word) - .05, null, { rot: c.ry, size: 62 }); X.I.find(n => n.id === `logo-${k}`).at.y = 13.2; key(`logo-${k}`, 'glow', 0, 0); key(`logo-${k}`, 'glow', t1(word), 0); key(`logo-${k}`, 'glow', t1(word) + .3, 1, 'eout'); key(`logo-${k}`, 'glow', t1(word) + 1.4, .25, 'eio'); });
  // "a sinking feeling": the camera sinks closer and lower over the field; the rings settle a little (calm, no alarm)
  go(t1('sinking'), t1('before'), road(-10, 690, 50));
  ramp('tiles', 'fade', t1('sinking'), 2.5, 0, .18);
  hold(t1('before'), t1('login'), road(-10, 690, 50), .985);
  // "a login page": LOGIN PAGE pops up in the middle and lines run in to it from the inner rings
  key('login', 'in', t1('login') - .05, 0); key('login', 'in', t1('login') + .35, 1, 'eout');
  ramp('tiles', 'pull', t1('login') + .1, X.S1('roadmap-wall') - t1('login'), 0, 1);
  hold(t1('login'), t2('here') - .2, X.valueAt('camera', 'orbit', t1('login')), .985);

  // ═════════ scene 2 · you don't ═════════
  // "You don't.": the lines snap back out; the button presses (it works without them)
  key('tiles', 'pull', t2('don\'t'), 1); key('tiles', 'pull', t2('don\'t') + .3, 0, 'ein');
  key('login', 'press', 0, 0); key('login', 'press', t2('don\'t') + .1, 0); key('login', 'press', t2('don\'t') + .3, 1, 'eout'); key('login', 'press', t2('don\'t') + 1.1, 1); key('login', 'press', t2('don\'t') + 1.4, 0);
  // the secret: a slow drift in toward the middle and the seven logos; the rest of the field settles lower
  go(t2('here') - .2, t2('every'), road(10, 560, 52), 'eio');
  ramp('tiles', 'fade', t2('none'), 3, .18, .5);
  K.unlabel('fifty', t2('here') - .3, .4); gone('search', t2('here') - .3);
  // "every single one of them is a scar from a specific outage": a coral alert by each logo, one after another
  NAMED.forEach((_, k) => { const c = cap(1, RING1[k]), out = 30; put(`scar-${k}`, 'status', 'A small coral alert marker: this tool is a scar from an outage.', [c.x + Math.cos(c.a) * out, c.z + Math.sin(c.a) * out], { kind: 'alert' }, { y: 13.2 }); key(`scar-${k}`, 'in', 0, 0); key(`scar-${k}`, 'in', t2('scar') + k * .27, 0); key(`scar-${k}`, 'in', t2('scar') + k * .27 + .3, 1, 'eout'); });
  hold(t2('every'), X.S1('you-dont') + .2, road(10, 560, 52), .97);

  // ═════════ scene 3 · the experiment, isometric ═════════
  const s3 = X.S0('vibelens'), V3 = iso(st, 10, 0, 660);
  // "So instead of memorizing": the field sinks away; the camera swings round into the isometric view
  ramp('tiles', 'fade', t3('instead'), .6, .5, 1);
  NAMED.forEach((_, k) => { key(`logo-${k}`, 'in', t3('instead'), 1); key(`logo-${k}`, 'in', t3('instead') + .3, 0, 'ein'); key(`scar-${k}`, 'in', t3('instead'), 1); key(`scar-${k}`, 'in', t3('instead') + .3, 0, 'ein'); });
  key('login', 'in', t3('instead'), 1); key('login', 'in', t3('instead') + .3, 0, 'ein');
  go(t3('instead'), t3('instead') + 2.2, V3);
  hold(t3('instead') + 2.2, t3('launch') - .1, V3, .965);
  // "a list of definitions": the DEFINITIONS card drops in; "we" a coral stroke strikes it out
  put('defs', 'paper', 'A paper card DEFINITIONS, then struck out in coral.', P(st, -330, 20), { text: 'DEFINITIONS', px: 21 }, { rot: Math.PI / 2, sc: 1.3 });
  ramp('defs', 'in', t3('memorizing'), .35, 0, 1, 'eout'); key('defs', 'strike', 0, 0); ramp('defs', 'strike', t3('definitions'), .5, 0, 1); key('defs', 'in', t3('build') - .1, 1); key('defs', 'in', t3('build') + .3, 0, 'ein');
  // "an AI photo filter app called VibeLens": the phone rises on its kickstand, the selfie, its filters light in turn
  put('phone', 'phone', 'The VibeLens phone standing on its kickstand: the selfie and three filter buttons.', P(st, -270, 140), { screen: 'selfie', stand: true }, { rot: 1.2, sc: 1.15 });
  grow('phone', t3('build')); key('phone', 'photo', 0, 0); ramp('phone', 'photo', t3('ai'), .5, 0, 1);
  key('phone', 'filter', 0, 0); for (const [w, f] of [['photo', 1], ['filter', 2], ['app', 3]]) { key('phone', 'filter', t3(w) - .01, f - 1); key('phone', 'filter', t3(w), f); }
  key('phone', 'filter', t3('vibelens') + .4, 3); key('phone', 'filter', t3('vibelens') + .41, 0);
  // "from ten users": two little groups by the phone, "10"
  for (const [id, u, v, seed] of [['ten-a', -150, -70, 3], ['ten-b', -160, 105, 8]]) { put(id, 'crowd', 'Five little people: the first users.', P(st, u, v), { kind: 'people', n: 5, rx: 30, rz: 30, seed, scale: 1.15 }); key(id, 'count', 0, 0); ramp(id, 'count', t3('ten') - .1, .45, 0, 1, 'eout'); }
  label('ten', '10', P(st, -150, 178), t3('ten'), { px: 17 });
  // "to one million": the paths run out to the right, beads riding them; the crowd fills from its middle; the tag
  const crowdAt = P(st, 300, -10);
  put('crowd', 'crowd', 'A million users: an oval crowd of little ink figures.', crowdAt, { kind: 'people', n: 950, rx: 236, rz: 236, seed: 5, scale: 1.1 });
  key('crowd', 'count', 0, 0); ramp('crowd', 'count', t3('million'), 1.5, 0, 1, 'eout');
  label('million', '1M', P(st, 430, 150), t3('million') + .3, { px: 17 });
  const paths = [[[-205, -165], [-70, -150], [55, -95]], [[-195, -70], [-55, -55], [62, -40]], [[-175, 30], [-45, 35], [62, 25]], [[-150, 112], [-25, 100], [78, 75]], [[-390, 300], [-60, 235], [150, 140]]];
  paths.forEach((pts, k) => {
    const id = `flow-${k}`; put(id, 'path', 'A dashed path from the app out to the crowd, a request riding it.', st, { points: pts.map(([u, v]) => { const [x, z] = P(st, u, v); return [+(x - st[0]).toFixed(1), +(z - st[1]).toFixed(1)]; }), color: k % 2 ? P_.inkSoft : P_.teal, beads: 1, bead: P_.teal, beadR: 7 });
    key(id, 'draw', 0, 0); ramp(id, 'draw', t3('to', 1) + k * .12, .7, 0, 1, 'eout');
    key(id, 'beads', 0, 0); key(id, 'beads', t3('one') + .5, 0); key(id, 'beads', t3('one') + .51, 1);
    key(id, 'flow', 0, k * .2); run(id, 'flow', t3('one') + .5, t3('about'), .55);
  });
  status('hud-users', '10 → 1,000,000 USERS', t3('million'), t3('launch') + .2, { color: P_.teal, ink: '#f7f3ea' });
  run('crowd', 'walk', t3('million'), X.L, .5);
  // "about to die": the screen goes coral, the beads stop; "unlock the exact backend tool": it clears, a teal OK
  ramp('phone', 'error', t3('about'), .35, 0, 1); key('phone', 'error', t3('unlock') - .05, 1); key('phone', 'error', t3('unlock') + .35, 0, 'eio');
  put('saved', 'status', 'A teal OK marker beside the phone: saved.', P(st, -380, 170), { kind: 'ok' });
  key('saved', 'in', 0, 0); ramp('saved', 'in', t3('unlock') + .2, .35, 0, 1, 'eout');
  paths.forEach((_, k) => run(`flow-${k}`, 'flow', t3('unlock') + .3, X.L, .55));
  // "Let's launch": on to the launch station
  go(t3('launch') - .1, X.L, iso(station('launch'), 0, 0, ENTRY_O));
  settle();
  return 'Open: the roadmap straight on, then the experiment picture isometric (plan v2).';
}
