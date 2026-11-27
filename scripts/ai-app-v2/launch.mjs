// Launch (scenes 4–8, 53.8–141.6 s), take launch@paper: no picture of its own, drawn as one panel in the flows' grammar
// at station `launch`: the phone standing at the left, the API Server in the middle, PostgreSQL behind at the right,
// object storage (the bucket) in front at the right, teal floor tracks between them. Plan v2 (plan.md + its merge).
import { station, P, iso, fit, box, kit, P_ , ENTRY_O } from './stage.mjs';

export function build(X) {
  const { T } = X, key = X.key, K = kit(X), { camera, cam, hold, go, put, show, ramp, to, run, drop, grow, gone, label, unlabel, send, bead, logo, status, settle } = K;
  const t4 = (w, n) => T('friday-night', w, n), t5 = (w, n) => T('the-brain', w, n), t6 = (w, n) => T('long-memory', w, n), t7 = (w, n) => T('the-bucket', w, n), t8 = (w, n) => T('stop-here', w, n);
  const st = station('launch'), W = (u, v) => P(st, u * .78, v * .78), rel = (pts) => pts.map(([u, v]) => { const [x, z] = W(u, v); return [+(x - st[0]).toFixed(1), +(z - st[1]).toFixed(1)]; });
  const PX = 20, END = X.L;

  camera(iso(st, 0, 0, ENTRY_O));

  // the pieces and where they stand
  const SRV = W(-30, 20), PG = W(345, -95), BKT = W(330, 165), PH = W(-430, 95), AIM = W(150, -235);
  // the views, measured: the whole panel; phone and server close; the whole panel with Reddit's people at the left
  const B = { phone: box(PH, 85, 45, 300, 1.0), server: box(SRV, 120, 75, 92), pg: box(PG, 95, 75, 150), bucket: box(BKT, 75, 75, 160), aim: box(AIM, 30, 80, 165) };
  const LAB = [W(-90, 175), W(30, 215), W(330, 285), W(440, 330), W(600, 20), W(600, -200), W(-235, -205), W(20, -230)];
  const V = fit(st, [...B.phone, ...B.server, ...B.pg, ...B.bucket, ...B.aim, ...LAB], { pad: .05 }).orbit;
  const CLOSE = fit(st, [...B.phone, ...B.server, W(-265, 175), W(-200, 215)], { pad: .07 }).orbit;
  const WIDE = fit(st, [...B.phone, ...B.server, ...B.pg, ...B.bucket, ...LAB, ...box(W(-560, -40), 120, 150, 30), W(-555, 230)], { pad: .05 }).orbit;
  const FRI = fit(st, [...B.phone, ...box(W(-520, -190), 60, 60, 30), W(-470, -95), W(-330, -95)], { pad: .12 }).orbit;
  console.log('  launch views', JSON.stringify({ V, CLOSE, WIDE }));
  put('phone', 'phone', 'The VibeLens phone standing on its kickstand, its home screen: a photo, a teal Generate button.', PH, { screen: 'home', stand: true }, { rot: 1.0 });
  put('server', 'server', 'API Server: a soft porcelain block with a gear on its top.', SRV, {}, { a: 0 });
  put('pg', 'postgres', 'PostgreSQL: three porcelain discs, a teal and a coral ring.', PG, { r: 66 });
  key('pg', 'rise', 0, 0);
  put('bucket', 'bucket', 'Object Storage: a porcelain pail, a sheet standing in it.', BKT, {}, { a: 0, rot: Math.PI / 4 });
  key('bucket', 'paper', 0, 0);
  const tr = (id, about, pts, o = {}) => { put(id, 'track', about, st, { points: rel(pts), color: o.col ?? P_.teal, w: o.w ?? 24 }); key(id, 'draw', 0, 0); return id; };
  tr('t-api', 'A teal floor track from the phone to the API Server.', [[-345, 95], [-175, 95]]);
  tr('t-pg', 'A teal floor track from the API Server to PostgreSQL.', [[110, -25], [250, -88]]);
  tr('t-s3', 'A teal floor track from the API Server to Object Storage.', [[105, 95], [235, 150]]);

  // ═════════ scene 4 · Friday night ═════════
  status('hud-friday', 'FRIDAY · 10 FRIENDS', t4('friday'), t8('ninety'), { color: P_.teal, ink: '#f7f3ea' });
  grow('phone', .15);
  // "share the link in a group chat with ten friends": a dashed path out to ten little people at the back left
  put('friends', 'crowd', 'Ten friends: little ink figures.', W(-520, -190), { kind: 'people', n: 10, rx: 48, rz: 48, seed: 4, scale: 1.25 });
  key('friends', 'count', 0, 0); ramp('friends', 'count', t4('friends') - .3, .5, 0, 1, 'eout');
  put('link', 'path', 'The link sent to the group chat: a dashed path from the phone, a bead riding it.', st, { points: rel([[-400, -150], [-450, -190], [-480, -200]]), color: P_.teal, beads: 2, bead: P_.teal });
  key('link', 'draw', 0, 0); ramp('link', 'draw', t4('share'), .8, 0, 1, 'eout'); key('link', 'beads', 0, 0); key('link', 'beads', t4('link'), 1); run('link', 'flow', t4('link'), t5('first'), .6);
  label('l-friends', '10 friends', W(-470, -95), t4('ten'), { px: PX });
  // "you only need three things": three numbered tags land where the three pieces will stand
  [[SRV, '1'], [PG, '2'], [BKT, '3']].forEach(([at, n], k) => { put(`tag${n}`, 'block', `A numbered tag ${n}: the place of thing ${n}.`, at, { w: 74, h: 12, d: 74, top: n, face: 'strong' }, { a: 0 }); drop(`tag${n}`, t4('three') + k * .2, { h: 120 }); });
  for (const id of ['friends', 'link']) key(id, id === 'friends' ? 'count' : 'draw', t5('first'), 1), key(id, id === 'friends' ? 'count' : 'draw', t5('first') + .35, 0, 'ein');
  unlabel('l-friends', t5('first'));

  // ═════════ scene 5 · the brain ═════════
  // "a Backend Framework": tag 1 goes, the API Server grows in its place, named
  gone('tag1', t5('framework') - .2); grow('server', t5('framework'));
  label('l-api', 'API Server', W(-90, 175), t5('framework') + .3, { px: PX });
  // FastAPI · Node with Express · Go · Spring Boot, in a row in front, each on its word; they sink on "think"
  [['logo-fastapi', 'FastAPI', 'fastapi'], ['logo-node', 'Node with Express', 'node'], ['logo-go', 'Go', 'go'], ['logo-springboot', 'Spring Boot', 'spring']].forEach(([a, n, w], k) => logo(`lg5-${k}`, a, n, W(-235 + k * 85, -205), t5(w) - .05, t5('think'), { size: 60 }));
  // "the brain of your app": its gear turns, it warms
  run('server', 'busy', t5('brain') - .2, t5('when'), .6); ramp('server', 'glow', t5('brain'), .5, 0, .6); key('server', 'glow', t5('when'), .6); key('server', 'glow', t5('when') + .5, 0);
  // "When a phone taps Generate": the screen lights; "it sends an HTTP request": a request tile runs to the server
  ramp('phone', 'glow', t5('taps'), .3, 0, 1); key('phone', 'glow', t5('generate') + .6, 1); key('phone', 'glow', t5('generate') + 1, 0);
  ramp('t-api', 'draw', t5('taps'), .7, 0, 1, 'eout');
  put('req', 'token', 'An HTTP request: a flat teal tile printed "request".', W(-345, 95), { kind: 'request', text: 'request' }, { a: 0, rot: Math.PI / 4 });
  send('req', [W(-345, 95), W(-185, 95)], t5('sends'), 1.1, { keep: true });
  label('l-http', 'HTTP request', W(-265, 175), t5('http'), { px: 20 });
  run('server', 'busy', t5('request') + .2, t6('second'), .5);
  // "decides what to do next": the AI model stands up at the back; "validate the photo": a tick; "call an AI image
  // model": a bead out to it and back; "send the result back": the request returns, the phone's progress fills
  put('aimodel', 'gpu', 'The AI image model: a tall porcelain slab with a chip.', AIM, { n: 1 }, { a: 0 });
  key('aimodel', 'count', 0, 0); show('aimodel', t5('decides')); ramp('aimodel', 'count', t5('decides'), .5, 0, 1, 'eout');
  label('l-ai', 'AI model', W(230, -150), t5('decides') + .4, { px: 21 });
  put('ok-valid', 'status', 'A teal tick: the photo is valid.', W(90, 120), { kind: 'ok' }); key('ok-valid', 'in', 0, 0); ramp('ok-valid', 'in', t5('validate') + .3, .3, 0, 1, 'eout');
  bead('b-ai', P_.teal, SRV); send('b-ai', [W(40, -60), W(130, -170)], t5('call'), .8);
  ramp('aimodel', 'busy', t5('model'), .3, 0, 1); key('aimodel', 'busy', t5('send') - .1, 1); key('aimodel', 'busy', t5('send') + .3, 0);
  bead('b-ai2', P_.teal, SRV); send('b-ai2', [W(130, -170), W(40, -60)], t5('send') - .1, .6);
  send('req', [W(-185, 95), W(-345, 95)], t5('result'), .7, { pop: false });
  key('phone', 'progress', 0, 0); ramp('phone', 'progress', t5('result'), .9, 0, 1, 'eout');

  // ═════════ scene 6 · long-term memory ═════════
  for (const id of ['aimodel']) { key(id, 'count', t6('second'), 1); key(id, 'count', t6('second') + .4, 0, 'ein'); }
  unlabel('l-ai', t6('second')); unlabel('l-http', t6('second')); key('ok-valid', 'in', t6('second'), 1); key('ok-valid', 'in', t6('second') + .3, 0); gone('req', t6('second'));
  // "a Relational Database … PostgreSQL": tag 2 goes, Postgres builds disc by disc, named, its logo
  gone('tag2', t6('relational') - .2); ramp('pg', 'rise', t6('relational'), 1.1, 0, 1, 'linear');
  ramp('t-pg', 'draw', t6('database') + .4, .6, 0, 1, 'eout');
  label('l-pg', 'PostgreSQL', W(500, -15), t6('postgresql'), { px: PX });
  logo('lg6', 'logo-postgresql', 'PostgreSQL', W(470, -180), t6('postgresql') - .05, t6('short-term'), { size: 60 });
  // "short-term memory": RAM by the server; "if the server restarts": its gear whirls; "evaporates": RAM rubs out
  label('l-ram', 'RAM', W(-200, -110), t6('short-term'), { px: PX });
  run('server', 'busy', t6('restarts') - .1, t6('evaporates'), 2.2);
  unlabel('l-ram', t6('evaporates') + .1, .5);
  // "Postgres is your app's long-term memory": it warms; "user accounts, which filters exist, and links to every photo"
  ramp('pg', 'glow', t6('long-term'), .5, 0, .7); key('pg', 'glow', t7('third'), .7); key('pg', 'glow', t7('third') + .5, 0);
  label('r-users', 'users', W(470, -215), t6('user'), { px: 21, align: 'left' });
  label('r-filters', 'filters', W(470, -180), t6('filters'), { px: 21, align: 'left' });
  label('r-urls', 'photo links', W(470, -145), t6('links'), { px: 21, align: 'left' });
  for (const id of ['r-users', 'r-filters', 'r-urls']) unlabel(id, t7('third'));

  // ═════════ scene 7 · the bucket ═════════
  // "Object Storage, like Amazon S-three or Cloudflare R-two": tag 3 goes, the bucket grows, named, two logos
  gone('tag3', t7('object') - .2); grow('bucket', t7('object'));
  label('l-s3', 'Object Storage', W(330, 285), t7('storage'), { px: PX });
  logo('lg7a', 'amazon-web-services-logo', 'Amazon S3', W(500, 140), t7('amazon') - .05, t7('you'), { size: 60, mono: 1 });
  logo('lg7b', 'logo-cloudflare', 'Cloudflare R2', W(520, 230), t7('cloudflare') - .05, t7('you'), { size: 60 });
  ramp('t-s3', 'draw', t7('storage') + .4, .6, 0, 1, 'eout');
  // "You do not dump giant five-megabyte photos straight into your database": a 5 MB photo heads toward Postgres and
  // stops short (it never goes in); "rows of text and numbers": named; a coral no-mark on the card
  put('big', 'photocard', 'A big photo: 5 MB.', W(60, -20), { photo: 'vibelens-home-photo', caption: '5 MB', w: 150, d: 116 }, { a: 0, rot: -.2 });
  key('big', 'in', 0, 0); show('big', t7('giant') - .3); ramp('big', 'in', t7('giant') - .3, .35, 0, 1, 'eout');
  send('big', [W(60, -20), W(175, -55)], t7('photos'), 1.0, { keep: true, pop: false });
  put('no', 'status', 'A small coral cross: not in the database.', W(200, -125), { kind: 'fail' }); key('no', 'in', 0, 0); ramp('no', 'in', t7('database') - .1, .3, 0, 1, 'eout');
  ramp('big', 'blocked', t7('database') - .1, .3, 0, 1);
  label('l-rows', 'text & numbers', W(470, -180), t7('text'), { px: 21, align: 'left' });
  // "So you drop the actual image file into object storage": the card goes to the bucket, its sheet rises
  key('no', 'in', t7('drop') - .2, 1); key('no', 'in', t7('drop'), 0); to('big', 'blocked', t7('drop') - .2, 0, .3);
  send('big', [W(175, -55), W(120, 60), W(260, 150)], t7('drop'), 1.2, { pop: false });
  ramp('bucket', 'paper', t7('file') + .2, .6, 0, 1, 'eout');
  // "you only save its URL inside Postgres": a small teal tile photo_url runs to Postgres
  put('url', 'token', 'A small teal tile "photo_url": only the link goes into Postgres.', BKT, { kind: 'request', text: 'photo_url', w: 80 }, { a: 0, rot: -Math.PI / 4 });
  send('url', [W(290, 120), W(250, 20), W(320, -60)], t7('save'), 1.1);
  ramp('pg', 'glow', t7('postgres') + .1, .3, 0, .6); key('pg', 'glow', t8('look'), .6); key('pg', 'glow', t8('look') + .4, 0);

  // ═════════ scene 8 · you can stop here ═════════
  unlabel('l-rows', t8('look'));
  // "One server, one database, one storage bucket": a teal OK marker by each on its word
  [['ok-srv', SRV, 'server', 93], ['ok-pg', PG, 'database', 147], ['ok-s3', W(215, 225), 'storage', 0]].forEach(([id, at, w, y]) => { put(id, 'status', 'A teal OK marker: this piece works.', at, { kind: 'ok' }, { y }); key(id, 'in', 0, 0); ramp(id, 'in', t8(w) - .05, .3, 0, 1, 'eout'); });
  ramp('server', 'glow', t8('server'), .4, 0, .5); key('server', 'glow', t8('ninety'), .5); key('server', 'glow', t8('ninety') + .5, 0);
  // "for ninety percent of side projects … you can stop right here"
  status('hud-90', '90% OF PROJECTS · DONE', t8('ninety') + .15, END - .3, { color: P_.teal, ink: '#f7f3ea' });
  // "Until Monday morning, when your link hits Reddit": the Reddit logo by the phone, people pour in at the left
  logo('lg8', 'logo-reddit', 'Reddit', W(-555, 230), t8('until') - .05, null, { size: 64 });
  put('reddit-crowd', 'crowd', 'People arriving from Reddit: little ink figures at the left.', W(-560, -40), { kind: 'people', n: 70, rx: 120, rz: 150, seed: 12, scale: 1.25 });
  key('reddit-crowd', 'count', 0, 0); ramp('reddit-crowd', 'count', t8('when'), 1.3, 0, 1, 'linear'); run('reddit-crowd', 'walk', t8('when'), END, .8);
  // the camera, one chain: the panel; close on phone and server for the request; the panel; toward Postgres; toward the
  // bucket; the whole panel; on to the next picture
  const TRIO = fit(st, [...B.server, ...B.pg, ...B.bucket, W(440, 330)], { pad: .08 }).orbit;
  const chain = [[.1, 1.3, FRI], [t4('three') - .5, t4('three') + .7, V], [t5('when') - .3, t5('phone'), CLOSE], [t5('decides') - .3, t5('decides') + .9, V], [t8('look') - .2, t8('look') + 1.2, WIDE], [t8('brutally'), t8('ninety') + 1, TRIO], [t8('until') - .3, t8('until') + .9, WIDE]];
  chain.forEach(([a, b, v], i) => { go(a, b, v); hold(b, i + 1 < chain.length ? chain[i + 1][0] : END - .9, v, i + 1 < chain.length ? .975 : .97); });
  go(END - .9, END, iso(station('nightmares'), 0, 0, ENTRY_O));
  settle();
  return 'Launch: phone, API Server, PostgreSQL and the bucket on numbered places (plan v2).';
}
