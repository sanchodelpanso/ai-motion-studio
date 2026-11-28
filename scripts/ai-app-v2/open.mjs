// Open (scenes 1–3, 0–53.8 s), take open@paper: the roadmap picture seen straight on at 57° (refs/scene-roadmap-wall.png;
// the creator's close reference scenes/refs/image-1795806129088.png), then the camera swings round into the isometric
// view, the experiment picture: the phone in the middle of the frame. Re-staged 2026-11-27 on the creator's comments
// 1–12 (docs/staging-checks/3-restage.md, E2): caps landing as a ripple, logos printed on them, the named tools' caps
// turning to their brand colours, the opening never resting, the definitions as a list struck through, the phone in the
// middle with its filters changing the picture, one phone handed to the launch (JOIN).
import { station, P, iso, kit, P_, PITCH, FACE, JOIN, RIGHT, DOWN, SIN, S2 } from './stage.mjs';

// the roadmap's tiles (as parts/tiles lays them): rings of caps 66 mm round a middle 170 mm across
const INNER = 300, CAP = 62, GAPC = 16, RINGS = 9, TURN = 1;
const RING = (r) => INNER + CAP * .7 + r * (CAP + GAPC), NCAP = (r) => Math.floor(2 * Math.PI * RING(r) / (CAP + GAPC));
const capAt = (r, i) => { const a = (i + (r % 2) * .5) / NCAP(r) * Math.PI * 2, tang = ((-a + Math.PI / 2) % (Math.PI / 2) + Math.PI / 2) % (Math.PI / 2); return { x: Math.cos(a) * RING(r), z: Math.sin(a) * RING(r), ry: (tang > Math.PI / 4 ? tang - Math.PI / 2 : tang) * TURN, a }; };
// the seven tools the voice names, round ring 2 from the left over the top to the right, each in a cap of its own
const NAMED = [['logo-springboot', 'Spring Boot', 'spring', 13], ['logo-docker', 'Docker', 'docker', 16], ['logo-kafka', 'Kafka', 'kafka', 19], ['logo-redis', 'Redis', 'redis', 22], ['logo-kubernetes', 'Kubernetes', 'kubernetes', 2], ['logo-qdrant', 'Vector Databases', 'vector', 4], ['logo-prometheus', 'Prometheus', 'prometheus', 7]];
/** the named caps on the inner ring, spread evenly round it (the left, over the top, the right, under) */
const NAMED_A = [215, 190, 165, 140, 335, 10, 35], NAMED_I = (k) => Math.round(NAMED_A[k] / 360 * NCAP(0)) % NCAP(0); // (both sides, where every view keeps them in frame)
/** the roadmap view: straight on from the front (yaw 0), pitch, showing ortho mm of height, aimed at z */
const road = (z, ortho, pitch = 57) => [0, 0, z, 0, pitch, 2200, 20, ortho];

export function build(X) {
  const { T } = X, key = X.key, K = kit(X), { foot, camera, hold, go, put, show, ramp, to, run, grow, gone, label, logo, status, settle, pop, nudge, wave, clear, fly, tap, healthy, link, runLink, view } = K;
  const t1 = (w, n) => T('roadmap-wall', w, n), t2 = (w, n) => T('you-dont', w, n), t3 = (w, n) => T('vibelens', w, n);
  const st = station('roadmap'), END = X.L, valueAt0 = (id, ch, t) => X.valueAt(id, ch, t) ?? 1;
  const logos = X.doc.assets.map(a => a.id).filter(id => (id.startsWith('logo-') || id === 'amazon-web-services-logo') && !NAMED.some(n => n[0] === id));

  // ═════════ scene 1 · the roadmap ═════════
  camera(road(-385, 530));
  put('tiles', 'tiles', 'The backend roadmap: rings of porcelain keycaps round an empty middle, a tool\'s logo printed on each, arrows running in to the middle.', st,
    { rings: RINGS, inner: INNER, cap: CAP, gap: GAPC, seed: 11, turn: TURN, logos, holes: NAMED.map((n, k) => [0, NAMED_I(k)]), card: [230, 168], arrows: 46 }, { rel: { role: 'field' } });
  key('tiles', 'in', 0, 0); key('tiles', 'pull', 0, 0); key('tiles', 'fade', 0, 0); key('tiles', 'prints', 0, 1); key('tiles', 'split', 0, 0);
  put('search', 'search', 'The search bar floating over the roadmap: "how to learn backend development".', [0, -330], { query: 'how to learn backend development', px: 22, stand: true, tilt: 57 }, { y: 14 });
  put('login', 'uicard', 'LOGIN PAGE: the one thing you meant to build, a card with a SUBMIT button, in the middle.', [0, 0], { title: 'LOGIN PAGE', button: 'SUBMIT', w: 230, d: 168 }, { rel: { on: 'tiles' } });
  key('login', 'in', 0, 0);
  X.beat(0, ['search'], 'how to learn backend development');
  X.allow('empty|frame', 'the opening shot is the search bar alone on the paper, as the roadmap picture opens on it');
  // the query types itself with the voice; the caret blinks before it
  key('search', 'type', 0, 0); key('search', 'caret', 0, 1);
  for (const [t, v] of [[.35, 0], [.7, 1], [1.05, 0], [1.4, 1]]) key('search', 'caret', t, v);
  ramp('search', 'type', t1('how'), t1('development') + .6 - t1('how'), 0, 1, 'linear');
  hold(0, t1('seen'), road(-385, 530), .96);
  // "a chart that looks like this": the caps land as a ripple, outside in, while the camera pulls back to the field
  X.beat(t1('seen'), ['tiles'], 'a chart that looks like this');
  ramp('tiles', 'in', t1('seen'), 2.1, 0, 1, 'eout');
  go(t1('seen'), t1('seen') + 2.2, road(-40, 760));
  // (the bar lifts up and away as the wall starts to land: it never covers the caps; no "50 TOOLS" text: comment 1)
  // (the reference: the bar stays at the top of the field as the caps land round it, and leaves as the camera goes in)
  { const z0 = K.at0('search').z; key('search', 'at.z', t1('seen'), z0); key('search', 'at.z', t1('seen') + 2.2, z0 + 20, 'eio'); key('search', 'at.y', t1('seen'), 14); key('search', 'at.y', t1('seen') + 2.2, 30, 'eio'); key('search', 'at.sc', t1('seen'), 1); key('search', 'at.sc', t1('seen') + 2.2, .78, 'eio'); }
  gone('search', t1('spring') - .4);
  X.allow('hidden|tiles|search', 'the reference: the search bar floats over the top of the field');
  // "Twenty categories": the field parts into its sectors a moment, and closes again
  ramp('tiles', 'split', t1('twenty'), .35, 0, 1, 'eout'); key('tiles', 'split', t1('categories') + .7, 1); key('tiles', 'split', t1('categories') + 1.05, 0, 'eio');
  hold(t1('seen') + 2.2, t1('spring') - .3, road(-40, 760), .99); go(t1('spring') - .3, t1('docker') + .2, road(-20, 640)); hold(t1('docker') + .2, t1('before'), road(-20, 640), .98); // (a gentle zoom while the tools are named: all seven stay in frame)
  // the seven tools the voice names: each one's cap lifts and turns to its brand colour on its word
  NAMED.forEach(([asset, name, word, i], k) => {
    const c = capAt(0, NAMED_I(k)), id = `logo-${k}`, t = t1(word) - .05;
    logo(id, asset, name, [+(st[0] + c.x).toFixed(1), +(st[1] + c.z).toFixed(1)], t1('seen') + 3.4 + (c.a / (Math.PI * 2)) * .3, null, { lying: true, size: CAP * .8, rot: c.ry, of: 'tiles' });
    key(id, 'brand', 0, 0); key(id, 'brand', t, 0); key(id, 'brand', t + .3, 1, 'eout');
    key(id, 'at.y', 0, 0); key(id, 'at.y', t, 0); key(id, 'at.y', t + .38, 10, 'bout'); key(id, 'at.y', t + 1.1, 10); key(id, 'at.y', t + 1.5, 0, 'eio');
    key(id, 'at.sc', 0, 1); key(id, 'at.sc', t, 1); key(id, 'at.sc', t + .38, 1.28, 'bout'); key(id, 'at.sc', t + 1.1, 1.28); key(id, 'at.sc', t + 1.5, 1, 'eio');
    
    X.beat(t1(word) - .1, [id], name);
  });
  // "and a sinking feeling": the camera sinks closer and lower over the field
  X.beat(t1('sinking'), ['tiles'], 'a sinking feeling');
  // (the whole field sinks a little and settles back: the feeling)
  key('tiles', 'pull', t1('sinking') - .05, 1); key('tiles', 'pull', t1('feeling'), .25, 'ein'); key('tiles', 'pull', t1('memorize') + .3, 1, 'eout'); // (the arrows pull back and run in again on "memorize")
  // (the field dips with it, from the middle out, and comes back up)
  // ("all of them": a ripple runs out through the whole wall)
  key('tiles', 'split', t1('all') - .05, 0); key('tiles', 'split', t1('all') + .3, .55, 'eout'); key('tiles', 'split', t1('them') + .5, 0, 'eio');
  // "memorize all of them": the arrows run in from the inner caps toward the middle
  ramp('tiles', 'pull', t1('seen') + 1.4, 1.6, 0, 1, 'eio');
  // "before you are allowed to build a login page": in close on the middle, the card pops up where the arrows meet (comment 17)
  go(t1('before'), t1('login') - .1, road(10, 520, 54));
  X.beat(t1('login') - .2, ['login'], 'a login page');
  key('login', 'in', t1('login') - .05, 0); key('login', 'in', t1('login') + .4, 1, 'eout');
  hold(t1('login') - .1, t2('roadmaps') + .3, road(10, 520, 54), .975); go(t2('roadmaps') + .3, t2('roadmaps') + 1.1, road(72, 560, 54)); hold(t2('roadmaps') + 1.1, t3('instead'), road(72, 560, 54), .985);

  // ═════════ scene 2 · you don't (comment 4: the opening never rests) ═════════
  // "You don't.": the arrows snap back out; the button presses (it works without them)
  key('tiles', 'pull', t2('don\'t'), 1); key('tiles', 'pull', t2('don\'t') + .3, 0, 'ein');
  key('login', 'press', 0, 0); key('login', 'press', t2('don\'t') + .1, 0); key('login', 'press', t2('don\'t') + .3, 1, 'eout'); key('login', 'press', t2('don\'t') + 1.1, 1); key('login', 'press', t2('don\'t') + 1.4, 0);
  // the silent beat, "the chart clears": every cap but the seven named sinks away, from the middle out
  key('tiles', 'fade', t2('don\'t') + .35, 0); key('tiles', 'fade', t2('don\'t') + 1.5, 1, 'eio');
  const ROW_Z = 140, rowX = (k) => (k - 3) * 132, ROW_O = 368;
  X.beat(t2('don\'t') + .8, NAMED.map((_, k) => `logo-${k}`), 'the chart clears');
  // "Here is the secret nobody tells beginners": the seven caps leave their places one after another and line up before the card
  NAMED.forEach((_, k) => {
    const id = `logo-${k}`, t = t2('here') + .1 + k * .36;
    fly(id, [st[0] + rowX(k), 0, st[1] + ROW_Z], t, .34, { h: 40 }); // (one lands before the next leaves: no two in the air)
    key(id, 'at.rot', 0, X.I.find(n => n.id === id).at.rot); key(id, 'at.rot', t, X.I.find(n => n.id === id).at.rot); key(id, 'at.rot', t + .34, 0, 'eio');
    key(id, 'at.sc', t, 1); key(id, 'at.sc', t + .34, 1.35, 'eio');
    nudge(id, t + .37);
  });
  X.beat(t2('here'), [...NAMED.map((_, k) => `logo-${k}`), 'login'], 'the secret');
  // "none of these tools": a glow runs along the row; "roadmaps": the card goes; "intimidating": in a little closer
  gone('login', t2('here') - .1); // (the card leaves before the caps fly to their row: none crosses it)
  // (with the card gone the row slides up into the middle of the frame: the camera stays)
  // ("intimidating": the row puffs up, one cap after another, and settles)
  NAMED.forEach((_, k) => { const id = `logo-${k}`, t = t2('intimidating') - .1 + k * .07; key(id, 'at.y', t, 0); key(id, 'at.y', t + .2, 14, 'eout'); key(id, 'at.y', t + .55, 0, 'eio'); });
  const ROW2 = 72; NAMED.forEach((_, k) => { const id = `logo-${k}`, t = t2('none') + k * .08; key(id, 'at.z', t, st[1] + ROW_Z); key(id, 'at.z', t + .6, st[1] + ROW2, 'eio'); });
  // "Every single one of them is … from a specific outage": no warning signs (the creator): under each tool, lying flat,
  // the year of the outage it was built after, one after another; on "outage" each cap dips once
  // (the creator: no scars, signs or years) under each tool, the failure it was built for, printed on a small card
  const FAILS = ['config chaos', 'works on mine', 'lost orders', 'slow pages', '3 a.m. crash', 'dumb search', 'blind outage'];
  NAMED.forEach((_, k) => {
    const id = `scar-${k}`, lg = `logo-${k}`;
    K.word(id, FAILS[k], [st[0] + rowX(k), st[1] + ROW2 + CAP * .82], t2('every') + .2 + k * .3, { px: 15, face: 'strong', color: P_.coralDeep, role: 'name', of: lg }); { const tw = t2('every') + .2 + k * .3; key(lg, 'glow', 0, 0); key(lg, 'glow', tw, 0); key(lg, 'glow', tw + .2, .35, 'eout'); key(lg, 'glow', tw + .7, 0, 'eio'); key(lg, 'at.sc', tw, 1.35); key(lg, 'at.sc', tw + .18, 1.45, 'eout'); key(lg, 'at.sc', tw + .5, 1.35, 'eio'); }
    const t = t2('outage') + k * .05; key(lg, 'at.y', t, 0); key(lg, 'at.y', t + .12, -6, 'eout'); key(lg, 'at.y', t + .35, 0, 'eio');
  });
  X.beat(t2('every'), [...NAMED.map((_, k) => `logo-${k}`), ...NAMED.map((_, k) => `scar-${k}`)], 'every one born from a specific outage');

  // ═════════ scene 3 · the experiment, isometric ═════════
  const PH = JOIN.phone.at;
  // "So instead of memorizing": the caps and coins clear in a wave while the camera swings round into the isometric view
  clear([...NAMED.map((_, k) => `logo-${k}`), ...NAMED.map((_, k) => `scar-${k}`)], t3('instead'), { step: .05 }); 
  const V3 = iso(st, 0, 30, 560);
  // "a list of definitions": a sheet of terms lands in the middle, struck through one after another, then crossed out
  // in coral (comment 5); it is swept away as the phone comes
  put('defs', 'paper', 'A sheet of DEFINITIONS: API, Cache, Queue, JWT, CDN, Docker, each followed by a grey line; struck through one by one, then crossed in coral.', [+((JOIN.phone.at[0] + P(st, 0, 20)[0]) / 2 - DOWN[0] * 130 / SIN).toFixed(1), +((JOIN.phone.at[1] + P(st, 0, 20)[1]) / 2 - DOWN[1] * 130 / SIN).toFixed(1)], { text: 'DEFINITIONS', lines: ['API', 'Cache', 'Queue', 'JWT', 'CDN', 'Docker'], px: 20 }, { rot: Math.PI / 2 });
  { const to = P(st, -290, 25), t = t3('build') - .45; key('defs', 'at.x', t, K.at0('defs').x); key('defs', 'at.z', t, K.at0('defs').z); key('defs', 'at.x', t + .55, to[0], 'eio'); key('defs', 'at.z', t + .55, to[1], 'eio'); key('defs', 'at.sc', t, 1); key('defs', 'at.sc', t + .55, .42, 'eio'); }
  key('defs', 'in', 0, 0); key('defs', 'fade', 0, 0); show('defs', t3('list') - .1); ramp('defs', 'in', t3('list') - .1, .45, 0, 1, 'eout');
  key('defs', 'strike', 0, 0); ramp('defs', 'strike', t3('definitions'), 1.1, 0, .8, 'linear');
  X.beat(t3('memorizing') - .1, ['defs'], 'a list of definitions');

  // "an AI photo filter app called VibeLens": the phone grows in the middle of the frame, large (comments 6, 7); each
  // filter is tapped in turn, the picture changing its look, then plain again
  put('phone', 'phone', 'The VibeLens phone standing (no kickstand), its selfie screen: the portrait and three filter chips, Anime · Pixel · Cyberpunk.', PH, JOIN.phone.params, { rot: JOIN.phone.rot, sc: JOIN.phone.sc });
  grow('phone', t3('build') - .15);
  key('phone', 'filter', 0, 0); key('phone', 'fx', 0, 0); key('phone', 'next', 0, 0); key('phone', 'error', 0, 0); key('phone', 'glow', 0, 0);
  const PHONE_V = view(['phone'], { pad: .13, top: .08, least: .5 });
  go(t3('instead'), t3('instead') + 2.0, PHONE_V); hold(t3('instead') + 2.0, t3('to', 1) - .25, PHONE_V, .96);
  // "And watch it go viral": the one pull-back of the scene, to the frame the rest of the opening and the whole launch
  // keep (the experiment picture: the phone at the left, the users at the right); nothing else moves the camera
  go(t3('to', 1) - .25, t3('million') + .8, JOIN.view); hold(t3('million') + .8, END, JOIN.view, 1);
  X.beat(t3('build') - .1, ['phone'], 'an AI photo filter app called VibeLens');
  tap('phone', 1, t3('an')); tap('phone', 2, t3('an') + .7); tap('phone', 3, t3('an') + 1.4);

  // "And watch it go viral, from ten users to one million": the camera eases back so the phone sits left of the middle;
  // ten people step in in front of it; dashed paths run out to the crowd as it fills (no "10" or "1M": comments 8, 9)
  [['ten-a', 150, 70, 3], ['ten-b', 215, -30, 8]].forEach(([id, u, v, seed], k) => {
    put(id, 'crowd', 'Five little people: the first users.', P(st, u, v), { kind: 'people', n: 5, rx: 40, rz: 40, seed, scale: 2.8 }, { rel: { of: 'phone', role: 'payload' } });
    key(id, 'count', 0, 0); ramp(id, 'count', t3('viral') + k * .55, .5, 0, 1, 'eout');
  });
  put('crowd', 'crowd', 'A million users: an oval crowd of little ink figures.', P(st, 620, -30), { kind: 'people', n: 950, rx: 220, rz: 220, seed: 5, scale: 1.1 }, { rel: { bleed: true } });
  key('crowd', 'count', 0, 0); ramp('crowd', 'count', t3('million'), 1.4, 0, 1, 'eout'); run('crowd', 'walk', t3('million'), END, .5);
  const VIRAL_V = view(['phone', 'crowd', 'ten-a', 'ten-b'], { pad: .05, top: .12 });
  // "go viral": a pulse of teal light spreads out from the phone across the paper, the first users stepping in after it
  put('viral', 'halo', 'A pulse of teal light spreading out from the phone: it goes viral.', PH, { size: 520 }, { a: 0, sc: .25, rel: { of: 'phone', on: 'phone' } });
  key('viral', 'in', 0, 0); show('viral', t3('go') - .05); key('viral', 'in', t3('go') - .05, 0); key('viral', 'in', t3('go') + .15, 1, 'eout'); key('viral', 'in', t3('go') + 1.3, 0, 'ein');
  key('viral', 'at.sc', t3('go') - .05, .25); key('viral', 'at.sc', t3('go') + 1.3, 2.3, 'eout'); K.hide('viral', t3('go') + 1.31);
  key('phone', 'glow', t3('go') - .05, 0); key('phone', 'glow', t3('go') + .2, .9, 'eout'); key('phone', 'glow', t3('go') + 1.1, 0, 'eio'); nudge('phone', t3('go'));
  // (wide enough for the ten as they step in, then for the crowd as it fills)
  const TEN_V = view(['phone', 'ten-a', 'ten-b'], { pad: .07, top: .1 });
  X.beat(t3('watch'), ['phone', 'ten-a', 'ten-b', 'crowd'], 'go viral, from ten users to one million');
  // (the creator's reference: five waving dashed paths, teal and ink by turns, each ending in an open arrowhead at the
  // crowd's edge, a ball or two riding each)
  const FLOWS = [0, 1, 2, 3, 4];
  // (lanes laid in the frame's own millimetres: from the phone's side, each at its own height, waving, to the crowd's edge)
  // (screen right and screen down on the paper: RIGHT, and DOWN over SIN)
  const scr = (c, u, v) => [+(c[0] + RIGHT[0] * u + DOWN[0] * v / SIN).toFixed(1), +(c[1] + RIGHT[1] * u + DOWN[1] * v / SIN).toFixed(1)];
  const PHC = foot('phone').c, CRC = P(st, 620, -30), CR = 220, FLOWPTS = {}, PHO = 62, PHV = 0, PHV0 = -20;
  const [dxCR, dyCR] = (() => { const ax = RIGHT[0], az = RIGHT[1], bx = DOWN[0] / SIN, bz = DOWN[1] / SIN, dx = CRC[0] - PHC[0], dz = CRC[1] - PHC[1], D = ax * bz - az * bx; return [(dx * bz - dz * bx) / D, (ax * dz - az * dx) / D]; })();
  FLOWS.forEach((k) => {
    const d = k - 2, w = 16, id = `flow-${k}`, a = [PHO, d * 30], vy = d * 50 + (PHV - 0), ex = -CR * Math.sqrt(Math.max(0, 1 - (vy / (CR * SIN)) ** 2)) - 18;
    const A = scr(PHC, a[0], a[1] + PHV0), B = scr(CRC, ex, vy), mid = (f, o) => { const u = f * 1; return scr(PHC, a[0] + (dxCR + ex - a[0]) * f, (a[1] + PHV0) + (vy + dyCR - a[1] - PHV0) * f + o); };
    const M1 = mid(.33, w), A2 = K.edgePoint(foot('phone'), M1, 4), pts = [A2, M1, mid(.66, -w), B]; void A;
    FLOWPTS[id] = pts; const p0 = pts[0];
    put(id, 'path', 'A dashed path from the phone to the crowd, a light teal ball or two riding it.', p0, { points: pts.map(([x, z]) => [+(x - p0[0]).toFixed(1), +(z - p0[1]).toFixed(1)]), color: k % 2 ? P_.inkSoft : P_.teal, beads: 2, bead: '#7fb1b6', beadR: 9 }, { rel: { role: 'link', from: 'phone', to: 'crowd' } });
    key(id, 'draw', 0, 0); key(id, 'beads', 0, 0); const t = t3('to', 1) + k * .1; ramp(id, 'draw', t, .7, 0, 1, 'eout'); key(id, 'beads', t + .35, 0); key(id, 'beads', t + .36, 1); run(id, 'flow', t, t3('every'), .5);
  });
  status('hud-users', '10 → 1,000,000 USERS', t3('million'), t3('launch') - .25, { color: P_.teal, ink: '#f7f3ea' });
  // "every time the app is about to die": in on the phone, the crowd pressing in from the right (cropped by the frame);
  // the requests thicken and speed up until the screen floods coral
  X.beat(t3('every'), ['phone', ...FLOWS.map(k => `flow-${k}`)], 'every time the app is about to die');
  
  clear(['ten-a', 'ten-b'], t3('every') - .4, { step: .08 });
  FLOWS.forEach((k) => { const id = `flow-${k}`; key(id, 'beads', t3('every'), 1); run(id, 'flow', t3('every'), t3('exact'), 1.5); });
  ramp('phone', 'error', t3('about') + .3, .45, 0, 1);
  // "unlock the exact backend tool built to save it": Redis's tag, large, flies in and lands on the lines between the
  // crowd and the phone (comment 10: no coin, no bar); the requests pass through it, calmer, and the phone's coral fades
  const DOCK = P(st, 250, -30);
  logo('lg-redis', 'logo-redis', 'Redis', [+(DOCK[0] + RIGHT[0] * 700).toFixed(1), +(DOCK[1] + RIGHT[1] * 700).toFixed(1)], t3('unlock') - .1, t3('let\'s') - .3, { size: 120, of: 'phone' });
  fly('lg-redis', DOCK, t3('unlock'), .7, { h: 90 });
  X.beat(t3('unlock'), ['lg-redis', 'phone'], 'unlock the exact backend tool');
  for (const k of FLOWS) X.allow(`hidden|flow-${k}|lg-redis`, 'Redis\'s tag stands on the request lines: the requests pass through it');
  const SAVE_V = view(['lg-redis', 'phone'], { t: t3('exact'), pad: .07, top: .12 });
  key('lg-redis', 'glow', 0, 0); key('lg-redis', 'glow', t3('exact'), 0); key('lg-redis', 'glow', t3('exact') + .3, .9, 'eout');
  key('phone', 'error', t3('exact') + .2, 1); key('phone', 'error', t3('save'), 0, 'eio');
  FLOWS.forEach((k) => { const id = `flow-${k}`; key(id, 'beads', t3('exact'), 1); run(id, 'flow', t3('exact'), t3('let\'s'), .55); });
  // "Let's launch": everything but the phone leaves in a wave, its screen wipes to home, the camera settles on the view the
  // launch starts from (JOIN): the same phone, nothing between
  X.beat(t3('let\'s'), ['phone'], 'let\'s launch');
  clear(['lg-redis'], t3('let\'s') - .3); gone('defs', t3('to', 1) - .5, { dur: .35 });
  // (the paths wind back into the crowd rather than shrink)
  FLOWS.forEach(k => { const id = `flow-${k}`, t = t3('let\'s') - .3 + k * .05; key(id, 'beads', t, valueAt0(id, 'beads', t)); key(id, 'beads', t + .15, 0); key(id, 'draw', t, 1); key(id, 'draw', t + .4, 0, 'ein'); K.hide(id, t + .41); });
  key('crowd', 'count', t3('let\'s') - .2, 1); key('crowd', 'count', t3('let\'s') + .35, 0, 'ein');
  ramp('phone', 'next', t3('let\'s'), .6, 0, 1, 'eio');
  void PITCH; void FACE; void S2; void to; void show; void wave; void label;
  settle();
  return 'Open, re-staged on the creator\'s comments 1–12 (docs/staging-checks/3-restage.md E2): ripple, logos, brand caps, the scars row, the definitions list, the phone in the middle, one phone handed to the launch.';
}
