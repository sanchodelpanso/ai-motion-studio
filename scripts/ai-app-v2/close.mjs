// Close (scenes 46–47, 1042.3–1083.0 s), take close@paper. Scene 46 (station whole): "Zoom all the way out": the whole
// architecture rises in a quick ripple as the camera pulls back, so it is all on the screen when the voice asks to look;
// each tool then lights and is named on its word; the tracks link them in one pass at the end (plan v2, merge item 1).
// Scene 47 (station back): the camera swings back to the roadmap's straight-on view; the keycap rings land round a wide
// empty middle, the old question is typed and goes, the two better ones stand in the middle.
import { station, P, iso, fit, box, ends, kit, P_, PITCH , ENTRY_O } from './stage.mjs';

export function build(X) {
  const { T } = X, key = X.key, K = kit(X), { camera, hold, go, put, show, ramp, to, run, drop, grow, gone, label, unlabel, send, bead, logo, status, settle } = K;
  const t46 = (w, n) => T('whole-picture', w, n), t47 = (w, n) => T('back-to-one', w, n);
  const END = X.L;
  const at = (name) => { const st = station(name), W = (u, v) => P(st, u, v); return { st, W, R: (pts) => pts.map(([u, v]) => { const [x, z] = W(u, v); return [+(x - st[0]).toFixed(1), +(z - st[1]).toFixed(1)]; }) }; };
  const track = (id, about, s, pts, o = {}) => { put(id, 'track', about, s.st, { points: s.R(pts), color: o.col ?? P_.teal, w: o.w ?? 22 }); key(id, 'draw', 0, 0); return id; };

  // ═════════ scene 46 · the whole picture (station whole) ═════════
  const A = at('whole'), Y = 60;
  // the pieces: [id, type, params, u, v, on the tray?, scale, rot]
  const PIECES = [
    ['users', 'crowd', { kind: 'people', n: 260, rx: 150, rz: 150, seed: 141, scale: 1.4 }, -1180, -60, 0, 1, 0],
    ['phone', 'phone', { screen: 'selfie', stand: true }, -1120, 230, 0, 1, 1.0],
    ['gate', 'gate', { variant: 'security' }, -880, 60, 0, 1, 0],
    ['lb', 'balancer', { size: 130 }, -650, 80, 0, 1, Math.PI / 4],
    ['cloud', 'cloud', { text: 'CLOUD', w: 980, d: 980 }, 40, 40, 0, 1, 0],
    ['api0', 'block', { w: 80, h: 80, d: 80, front: '1', right: '1', face: 'strong' }, -430, -10, 1, 1, 0],
    ['api1', 'block', { w: 80, h: 80, d: 80, front: '2', right: '2', face: 'strong' }, -330, 30, 1, 1, 0],
    ['api2', 'block', { w: 80, h: 80, d: 80, front: '3', right: '3', face: 'strong' }, -430, 80, 1, 1, 0],
    ['api3', 'block', { w: 80, h: 80, d: 80, front: '4', right: '4', face: 'strong' }, -330, 120, 1, 1, 0],
    ['dock0', 'container', { L: 120 }, -220, 200, 1, .5, Math.PI / 2],
    ['dock1', 'container', { L: 120 }, -120, 245, 1, .5, Math.PI / 2],
    ['redis', 'redis', {}, -170, -170, 1, .9, 0],
    ['pg', 'postgres', { r: 60, small: false }, 30, -230, 1, 1, 0],
    ['bucket', 'bucket', {}, 210, -200, 1, .8, Math.PI / 4],
    ['queue', 'queue', { n: 9 }, -110, 40, 1, 1, 0],
    ['gpu', 'gpu', { n: 3 }, 100, 80, 1, .85, 0],
    ['embed', 'embed', { size: 110 }, 280, 150, 1, 1, 0],
    ['vdb', 'vectordb', { h: 120, r: 50 }, 420, 60, 1, 1, Math.PI / 4],
    ['k8s', 'k8s', { size: 120 }, 440, -170, 1, 1, 0],
    ['cdn', 'cdn', { r: 70 }, 760, -260, 0, 1, 0],
    ['pipe', 'pipeline', { stages: ['Test', 'Build', 'Deploy'] }, 820, 230, 0, 1.2, 0],
    ['met', 'panel', { kind: 'metrics', title: 'METRICS' }, 980, -120, 0, 1, Math.PI / 4],
    ['log', 'panel', { kind: 'logs', title: 'LOGS' }, 1080, 20, 0, 1, Math.PI / 4],
    ['trc', 'panel', { kind: 'traces', title: 'TRACES' }, 1250, 60, 0, 1, Math.PI / 4],
  ];
  const where = Object.fromEntries(PIECES.map(([id, , , u, v]) => [id, A.W(u, v)]));
  const VA = fit(A.st, [...box(A.W(-1180, -60), 150, 150, 30), ...box(A.W(-1120, 230), 85, 45, 300, 1), ...box(A.W(40, 40), 490, 490, 60), ...box(A.W(1250, 60), 120, 90, 60), ...box(A.W(760, -260), 70, 70, 100), ...box(A.W(820, 230), 60, 200, 150), A.W(-1180, 330), A.W(1150, 330)], { pad: .04, top: .08 }).orbit;
  camera(iso(A.st, 0, 0, ENTRY_O));
  // "Zoom all the way out": the camera pulls back as everything rises, from the middle out
  go(.1, t46('look') + .3, VA); hold(t46('look') + .3, t47('next') - .1, VA, .96);
  const order = [...PIECES].sort((a, b) => Math.hypot(a[3], a[4]) - Math.hypot(b[3], b[4]));
  order.forEach(([id, type, params, u, v, onTray, sc, rot], i) => {
    const t = .15 + i * .1;
    put(id, type, `${id}: one piece of the whole backend.`, A.W(u, v), params, { a: 0, y: onTray ? Y : 0, sc, rot });
    if (type === 'crowd') { key(id, 'count', 0, 0); show(id, t); ramp(id, 'count', t, .8, 0, 1, 'eout'); run(id, 'walk', t, END, .5); }
    else if (type === 'postgres') { show(id, t); key(id, 'rise', 0, 0); ramp(id, 'rise', t, .5, 0, 1, 'linear'); }
    else if (type === 'vectordb') { show(id, t); key(id, 'rise', 0, 0); ramp(id, 'rise', t, .5, 0, 1, 'linear'); }
    else if (type === 'queue') { show(id, t); key(id, 'count', 0, 0); ramp(id, 'count', t, .5, 0, 9, 'linear'); }
    else if (type === 'gpu') { show(id, t); key(id, 'count', 0, 0); ramp(id, 'count', t, .5, 0, 3, 'linear'); }
    else if (type === 'cloud') { key(id, 'fill', 0, 0); grow(id, t, { sc }); }
    else if (type === 'pipeline') { key(id, 'run', 0, 0); grow(id, t, { sc }); }
    else if (type === 'panel') { key(id, 'draw', 0, 0); grow(id, t, { sc }); }
    else if (type === 'embed') { key(id, 'in', 0, 1); key(id, 'out', 0, 1); grow(id, t, { sc }); }
    else grow(id, t, { sc });
  });
  key('redis', 'note', 0, 1); key('bucket', 'paper', 0, 0);
  put('book', 'paper', 'A TEXTBOOK card: struck through, nothing memorized.', A.W(-700, -330), { text: 'TEXTBOOK', px: 34 }, { rot: Math.PI / 4 }); key('book', 'in', 0, 0); key('book', 'strike', 0, 0); show('book', t46('without') - .1);
  ramp('book', 'in', t46('without') - .1, .4, 0, 1, 'eout'); ramp('book', 'strike', t46('chapter') - .1, .35, 0, 1, 'eout'); K.gone('book', t46('ecosystem') + .2);
  put('eco', 'halo', 'A teal light running out across the whole system: you built all of it.', A.W(40, 40), { size: 1600 }, { a: 0, sc: .2 });
  key('eco', 'in', 0, 0); show('eco', t46('built') - .05); key('eco', 'in', t46('built') - .05, 0); key('eco', 'in', t46('built') + .3, 1, 'eout'); key('eco', 'in', t46('ecosystem') + .5, 0, 'ein');
  key('eco', 'at.sc', t46('built') - .05, .2); key('eco', 'at.sc', t46('ecosystem') + .5, 1.3, 'eout'); K.hide('eco', t46('ecosystem') + .51);
  // each tool named and lit on its word (short names, as large as the frame allows)
  const PX = 44, name = (id, text, [u, v], w, n = 0, y = 200) => label(`n-${id}`, text, A.W(u, v), t46(w, n), { px: PX, face: 'strong', color: P_.ink, along: 'stand', y });
  const lit = (id, ch, w, v = 1, n = 0) => ramp(id, ch, t46(w, n) - .05, .35, 0, v);
  ['api0', 'api1', 'api2', 'api3'].forEach((id, k) => ramp(id, 'glow', t46('frameworks') + k * .06, .3, 0, .8)); name('api', 'Frameworks', [-500, -60], 'frameworks', 0, 200);
  lit('pg', 'glow', 'relational', .8); name('pg', 'SQL', [30, -230], 'relational', 0, 300);
  ramp('bucket', 'paper', t46('object'), .5, 0, 1, 'eout'); name('s3', 'Storage', [330, -150], 'object', 0, 150);
  lit('gate', 'pass', 'auth'); key('gate', 'pill', 0, 0); key('gate', 'pill', t46('rate') - .01, 0); key('gate', 'pill', t46('rate'), 3); name('gate', 'Auth', [-880, 60], 'auth', 0, 370);
  ramp('queue', 'lit', t46('message'), .2, 0, 5); name('q', 'Queues', [-60, 110], 'message', 0, 270);
  lit('redis', 'hit', 'redis', .8); name('redis', 'Redis', [-170, -170], 'redis', 0, 220);
  lit('cdn', 'glow', 'cdns'); name('cdn', 'CDN', [770, -300], 'cdns', 0, 170);
  lit('embed', 'glow', 'embeddings'); lit('vdb', 'glow', 'vector', .8); name('vec', 'Vectors', [420, 85], 'embeddings', 0, 235);
  lit('lb', 'glow', 'reverse', .8); name('lb', 'Proxy', [-650, 80], 'reverse', 0, 200);
  ['dock0', 'dock1'].forEach((id, k) => ramp(id, 'glow', t46('docker') + k * .08, .3, 0, 1)); K.name('n-dock', 'Docker', 'dock1', t46('docker'), { px: 40, side: '+z', y: Y, about: '"Docker", lying on the tray in front of its containers.' });
  lit('k8s', 'glow', 'kubernetes'); run('k8s', 'spin', t46('kubernetes'), END, .3); name('k8s', 'Kubernetes', [530, -170], 'kubernetes', 0, 240);
  lit('cloud', 'glow', 'cloud'); name('cloud', 'Cloud', [40, 560], 'cloud', 0, 0);
  ramp('pipe', 'run', t46('c-i'), 1.0, 0, 3, 'linear'); ramp('pipe', 'sign', t46('c-i'), .3, 0, 1); name('pipe', 'CI/CD', [820, 230], 'c-i', 0, 200);
  ['met', 'log', 'trc'].forEach((id, k) => ramp(id, 'draw', t46('observability') + k * .1, .6, 0, 1)); name('obs', 'Observability', [1050, -230], 'observability', 0, 170);
  // the tracks, in one pass at the end
  // [points, on the tray]
  const LINKS = [[[[-1020, -10], [-930, 40]], 0], [[[-820, 70], [-720, 80]], 0], [[[-570, 70], [-480, 40]], 1], [[[-290, 60], [-180, 50]], 1], [[[-40, 50], [40, 70]], 1], [[[170, 100], [220, 130]], 1], [[[340, 120], [380, 80]], 1], [[[-330, -40], [-230, -130]], 1], [[[-280, -20], [-20, -180]], 1], [[[-260, 0], [160, -170]], 1]];
  LINKS.forEach(([pts, on], k) => { track(`lk${k}`, 'A teal floor track: how a request moves through it all.', A, pts, { w: 18 }); if (on) X.I.find(q => q.id === `lk${k}`).at.y = Y + 1; ramp(`lk${k}`, 'draw', t46('observability') + .1 + k * .06, .45, 0, 1, 'eout'); });
  status('hud-done', '10 → 1,000,000 USERS', t46('observability') + .2, t47('next') - .2, { color: P_.teal, ink: '#f7f3ea' });

  ['api', 'pg', 's3', 'gate', 'q', 'redis', 'cdn', 'vec', 'lb', 'dock', 'k8s', 'cloud', 'pipe', 'obs'].forEach((n, k) => unlabel(`n-${n}`, t47('now') + .1 + k * .1, .3));

  // ═════════ scene 47 · do you have that problem yet? (station back) ═════════
  const B = at('back'), road = (z, ortho, pitch = 57) => [B.st[0], 0, B.st[1] + z, 0, pitch, 2200, 20, ortho];
  // the camera swings round from the isometric picture onto the roadmap's straight-on view, as scene 3 did the other way
  go(t47('next') - .1, t47('next') + .9, road(-40, 980)); hold(t47('next') + .9, END, road(-40, 980), .94);
  // "The next time you open a backend roadmap": the keycap rings land round a wide empty middle
  put('tiles', 'tiles', 'The backend roadmap again: rings of porcelain keycaps round a wide empty middle.', B.st, { rings: 5, inner: 380, seed: 17 });
  key('tiles', 'in', 0, 0); key('tiles', 'pull', 0, 0); key('tiles', 'fade', 0, 0); ramp('tiles', 'in', t47('next') + .35, 1.5, 0, 1, 'linear');
  // "stop asking: How do I learn all fifty of these?": the old question typed in the search bar, then it goes
  put('search', 'search', 'The search bar: "how do I learn all fifty of these?"', [B.st[0], B.st[1] - 250], { query: 'how do I learn all 50 of these?', px: 24, stand: true, tilt: 57 }, { a: 0, y: 14 });
  key('search', 'type', 0, 0); key('search', 'caret', 0, 0); grow('search', t47('stop') - .2); ramp('search', 'type', t47('how'), t47('these') - t47('how') + .4, 0, 1, 'linear');
  gone('search', t47('start') - .1, { dur: .35 });
  // "two much better questions": the two questions stand in the middle, typed on their words
  const Q = (id, text, z, t) => { put(id, 'pill', `The question "${text}", a large teal pill.`, [B.st[0], B.st[1] + z], { text, px: 26, face: 'label', stand: true, tilt: 57, color: P_.teal, ink: '#f7f3ea' }, { rot: 0 }); show(id, t); key(id, 'in', 0, 0); key(id, 'in', t, 0); key(id, 'in', t + .45, 1, 'eout'); };
  Q('q1', 'What problem breaks without this tool?', -60, t47('what'));
  Q('q2', 'Do I actually have that problem yet?', 90, t47('do', 1));
  settle();
  return 'Close: the whole picture lit name by name; the roadmap again, two better questions (plan v2).';
}
