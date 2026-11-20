// Scene 5, the-brain, in launch@desk (2026-11-20: the creator's comment 36 and picture 05-api-server-frameworks; plan
// docs/ai-app-million-users/plans/04-08-launch-v3.md, review renders/ai-app/reviews/launch-v3/merged.md).
//  · "First, a Backend Framework": the camera holds the blueprint view while the drawings become clay: the server's
//    three slabs grow up out of the cube's square one after another, then Postgres's three discs, then the cup; each
//    sketch goes as its clay rises, the dashes close into one pencil line, the hand names become printed ones, the
//    numbers move beside the names. "Backend framework" by hand with an arrow to the stack; the camera turns to the
//    front onto it (the picture: the stack centre right, Postgres cut at the right edge); API SERVER underlined, a
//    curved arrow up to the stack.
//  · "something like FastAPI in Python, Node with Express, Go, or Spring Boot": four paper cards drop in a column at
//    its left on their words.
//  · "Think of this as the brain of your app": the cards slide off; the stack glows; "the brain of your app".
//  · "When a phone taps Generate, it sends an HTTP request to your backend code": back to hold phone and server; the
//    Generate pill fills (a tap on the UI); a teal bead carrying the photo rolls to the server on a dotted teal line
//    drawn behind it; "HTTP request"; the photo waits on the server's top.
//  · "which decides what to do next: validate the photo, call an AI image model, and send the result back": the
//    server's slots light top to bottom (deciding); the checklist written on its words behind the phone; a tick on the
//    photo; an AI model, charcoal clay, smaller, back off the row behind the request ("an outside service"), the photo there and back noir; the bead
//    carries it home and the phone's photo turns noir. What the beat used fades as the camera leaves for Postgres.
import { ROW, RZ, SQ, LZ, NAME, NUMX, C, BLUEPRINT, kit } from './row.mjs';
import { clayParams, GLB } from './desk.mjs';
import { TOOLS, LOGO } from './kit.mjs';

export function build(X) {
  const { T, node, key, S1, S0 } = X, A = 'the-brain', L = S1(A), t = (w, n = 0) => T(A, w, n);
  const { cam, out, ink, note, name, bow, hop } = kit(X);
  const FRONT = C(470, 60, 84, 38, 1180), PAIR = C(158, 20, -30, 44, 1560), PAIR_AI = C(150, 30, -90, 44, 1500);
  // ── the camera: the blueprint view held while the clay rises (a slow drift), then onto the server; back to hold the
  // phone and the server for the request; a small drift toward the AI model and back ──
  // (frames) drifting back and up as the clay rises, so the stack never grows out of the frame
  const b2 = C(822, 88, 100, 44, 1720, 22);
  cam(8.4, BLUEPRINT); cam(9.9, b2, 'eio'); cam(11.2, FRONT, 'eio'); cam(17.9, C(472, 60, 84, 38, 1160));
  cam(19.0, PAIR, 'eio'); cam(26.5, PAIR); cam(27.4, PAIR_AI, 'eio'); cam(28.3, PAIR_AI); cam(29.1, PAIR, 'eio');

  // ── beat 1: the clay rises out of the blueprints, in a ripple ──
  const P = { api: ['ai-server-stack', 9.0, .85], pg: ['ai-pg-stack', 9.28, .8], s3: ['ai-cup', 9.55, .45] };
  for (const [k, [model, t0, dur]] of Object.entries(P)) {
    node({ id: k, type: 'clay', about: k === 'api' ? 'The API server: three sand clay slabs stacked like rack units, two dark slots on each front.' : k === 'pg' ? 'PostgreSQL: a terracotta clay cylinder made of three discs.' : 'Object storage: a concrete clay cup.', at: { x: ROW[k], y: 0, z: RZ }, params: clayParams(model) });
    key(k, 'rise', 0, 0); key(k, 'rise', t0, 0); key(k, 'rise', t0 + dur, 1, 'linear');
    // its sketch goes as its clay comes up; its square's dashes close into one line
    for (const n of X.I.filter(x => x.id.startsWith(`sq-${k}-sketch-`))) out(n.id, 'draw', t0 + .08, t0 + .45);
    key(`sq-${k}`, 'solid', t0, 0); key(`sq-${k}`, 'solid', t0 + dur, 1, 'eio');
  }
  out('n-need', 'typed', 9.0, 9.3); out('n-need', 'under', 9.0, 9.25);
  // the hand names become the printed ones; the numbers move beside them (each lit again on its ordinal)
  const NX = NUMX;
  ['api', 'pg', 's3'].forEach((k, i) => {
    const x = ROW[k], t0 = 9.85 + i * .1;
    out(`hand-${k}`, 'typed', t0, t0 + .25);
    name(`nm-${k}`, `${NAME[k]}: the piece's name, printed under its square.`, NAME[k], x, t0 + .15);
    const nid = `num-${i + 1}`, nx0 = x + 46, nz0 = RZ - SQ / 2 - 42;
    for (const id of [nid, `${nid}-ring`]) { key(id, 'at.x', 0, nx0); key(id, 'at.z', 0, nz0); key(id, 'at.x', 9.95 + i * .08, nx0); key(id, 'at.z', 9.95 + i * .08, nz0); key(id, 'at.x', 10.45 + i * .08, NX[k], 'eio'); key(id, 'at.z', 10.45 + i * .08, LZ - 2, 'eio'); key(id, 'at.sc', 0, 1); key(id, 'at.sc', 9.95, 1); key(id, 'at.sc', 10.45 + i * .08, .8, 'eio'); }
  });
  // "First": the first number lit again (a little swell)
  const lit = (i, t0) => { const id = `num-${i}`; for (const n of [id, `${id}-ring`]) { key(n, 'at.sc', t0, .8); key(n, 'at.sc', t0 + .18, 1.15, 'eout'); key(n, 'at.sc', t0 + .5, .8, 'eio'); } };
  lit(1, 10.55);
  // "Backend framework", by hand, an arrow down to the stack
  note('n-backend', 'Backend framework, by hand, over the cards\' place.', 'Backend framework', 190, -112, 10.0, { px: 30, w: 320, dur: .6 });
  ink('a-backend', 'A curved arrow from the note to the server.', bow([300, -104], [338, -6], -.3), 10.55, .35, { w: 2.5 });
  // API SERVER underlined, a curved arrow up to the stack (the picture)
  ink('u-api', 'API SERVER underlined.', [[366, LZ + 17], [440, LZ + 19], [514, LZ + 17]], 10.6, .3, { w: 2.2, head: 0 });
  ink('a-api', 'A curved arrow from the name up to the stack.', bow([526, LZ + 4], [552, 152], .35), 10.75, .3, { w: 2.3 });

  // ── beat 2: the four frameworks, cards dropped in a column at the server's left on their words ──
  const tool = (k) => TOOLS.find(q => q.key === k);
  const CARDS = [
    ['fastapi', 'fastapi', 238, -42, -.04, [{ text: 'FastAPI', face: 'strong', px: 18, x: .6, y: .4 }, { text: 'Python', px: 10, x: .6, y: .75, col: '#7a736b' }], [.19, .5, .62]],
    ['express', 'node', 242, 28, .03, [{ text: 'Express', face: 'strong', px: 18, x: .6, y: .4 }, { text: 'Node.js', px: 10, x: .6, y: .75, col: '#7a736b' }], [.19, .5, .56]],
    ['go', 'go', 234, 98, -.025, [], [.5, .5, .86]],
    ['springboot', 'spring', 240, 168, .035, [{ text: 'Spring Boot', face: 'strong', px: 16, x: .62, y: .5 }], [.18, .5, .6]],
  ];
  CARDS.forEach(([k, word, x, z, r, lines, logoAt], i) => {
    const id = `fw-${k}`, t0 = t(word), tl = +(16.05 + i * .07).toFixed(2);
    node({ id, type: 'card', about: `${tool(k).name}'s card: one framework the backend could be written in.`, at: { x, y: 90, z, rot: r + .16, a: 0 }, params: { w: 156, d: 60, lines, logo: LOGO(tool(k)), logoAt } });
    key(id, 'at.a', 0, 0); key(id, 'at.a', t0 - .01, 0); key(id, 'at.a', t0, 1);
    key(id, 'at.y', 0, 90); key(id, 'at.y', t0, 90); key(id, 'at.y', t0 + .26, 0, 'ein'); key(id, 'at.y', t0 + .33, 1.5, 'eout'); key(id, 'at.y', t0 + .4, 0, 'ein');
    key(id, 'at.rot', 0, r + .16); key(id, 'at.rot', t0, r + .16); key(id, 'at.rot', t0 + .3, r - .01, 'eout'); key(id, 'at.rot', t0 + .45, r, 'eio');
    // "Python" typed on its word, the rest at once
    if (k === 'fastapi') { key(id, 'typed', 0, 0); key(id, 'typed', t0, 7 / 13); key(id, 'typed', t('python') - .02, 7 / 13); key(id, 'typed', t('python') + .3, 1); }
    // the cards slide off to the left together (a ripple) once the frameworks have been said
    key(id, 'at.x', 0, x); key(id, 'at.x', tl, x); key(id, 'at.x', tl + .42, x - 620, 'ein'); key(id, 'at.a', tl + .43, 1); key(id, 'at.a', tl + .44, 0);
  });
  out('n-backend', 'typed', 16.0, 16.3); out('a-backend', 'draw', 16.0, 16.25);

  // ── beat 3: the brain ──
  const tBrain = t('brain'), tDec = t('decides');
  key('api', 'glow', 0, 0); key('api', 'glow', tBrain - .05, 0); key('api', 'glow', tBrain + .45, .9, 'eout'); key('api', 'glow', 17.9, .3, 'eio');
  note('n-brain', 'the brain of your app, by hand.', 'the brain of your app', 182, -112, 17.0, { px: 30, w: 330, dur: .7 });
  ink('a-brain', 'A curved arrow from the note to the server.', bow([306, -104], [338, -4], -.3), 17.55, .35, { w: 2.5 });
  out('n-brain', 'typed', 18.35, 18.6); out('a-brain', 'draw', 18.35, 18.55); out('u-api', 'draw', 18.35, 18.6); out('a-api', 'draw', 18.35, 18.6);

  // ── beat 4: the phone taps Generate; the request rolls to the server ──
  const tTap = t('taps'), tSend = t('sends'), tReq = t('request');
  key('phone', 'chat', 18.3, 1); key('phone', 'chat', 18.6, 0, 'eio');
  key('phone', 'gen', 0, 0); key('phone', 'gen', t('phone') - .05, 0); key('phone', 'gen', t('phone') + .1, .02); key('phone', 'gen', tTap, .02); key('phone', 'gen', tTap + .3, 1, 'eout');
  key('phone', 'tap', 0, 0); key('phone', 'tap', tTap + .3, 0); key('phone', 'tap', tTap + .7, 1);
  node({ id: 'req', type: 'bead', about: 'A teal bead carrying the photo: the request.', at: { x: -26, y: 0, z: 22, sc: .001, a: 0 }, params: { r: 13 } });
  node({ id: 'photo', type: 'pcard', about: 'The photo, riding on the request to the server and on to the AI model.', at: { x: -26, y: 30, z: 22, rot: 0, sc: .001, a: 0 }, params: { photo: 'vibelens-selfie', w: 92 } });
  const ride = (pts) => { for (const [tt, x, z, yb, yc, e] of pts) { for (const id of ['req', 'photo']) { key(id, 'at.x', tt, x, e); key(id, 'at.z', tt, z, e); } key('req', 'at.y', tt, yb, e); key('photo', 'at.y', tt, yc, e); } };
  for (const id of ['req', 'photo']) { key(id, 'at.a', 0, 0); key(id, 'at.a', tSend - .01, 0); key(id, 'at.a', tSend, 1); key(id, 'at.sc', 0, .001); key(id, 'at.sc', tSend, .001); key(id, 'at.sc', tSend + .18, 1, 'eout'); }
  ride([[0, -26, 22, 0, 30], [tSend + .1, -26, 22, 0, 30], [21.9, 316, 32, 0, 30, 'eio']]);
  ink('req-line', 'A dotted teal line: the request from the phone to the server.', [[-26, 24], [146, 12], [318, 32]], tSend + .1, 21.9 - tSend - .1, { col: '#5fa3b8', dash: [2.6, 6.5], w: 3.6 });
  note('n-http', 'HTTP request, by hand, over the line.', 'HTTP request', 146, -50, tReq - .25, { px: 34, w: 300, dur: .5 });
  // the photo hops onto the server's top and waits; the bead goes in
  ride([[22.0, 330, 34, 0, 60, 'eout'], [22.25, 418, 42, 0, 176, 'eio']]);
  key('req', 'at.sc', 21.9, 1); key('req', 'at.sc', 22.05, .001, 'ein');
  out('n-http', 'typed', 24.0, 24.3);

  // ── beat 5: deciding; validate, call the AI model, send the result back ──
  key('api', 'leds', 0, 0); key('api', 'leds', 22.15, 0); key('api', 'leds', 23.25, 1, 'linear'); key('api', 'leds', 23.45, 1.25);
  key('api', 'glow', tDec - .05, .3); key('api', 'glow', tDec + .4, 1, 'eout'); key('api', 'glow', 24.4, .3, 'eio');
  node({ id: 'steps', type: 'checks', about: 'A checklist written by hand on its words and ticked when done: validate photo, call AI model, send back.', at: { x: -150, y: 0, z: -300 }, params: { lines: ['validate photo', 'call AI model', 'send back'], px: 24, w: 270, d: 122, stand: 0 } });
  const tVal = t('validate'), tCall = t('call'), tBack = t('send');
  key('steps', 'n', 0, 0); key('steps', 'n', tVal - .08, 0); key('steps', 'n', tVal + .45, 1); key('steps', 'n', tCall - .08, 1); key('steps', 'n', tCall + .4, 2); key('steps', 'n', tBack - .05, 2); key('steps', 'n', tBack + .4, 3);
  key('steps', 't', 0, 0); key('steps', 't', 25.95, 0); key('steps', 't', 26.15, 1); key('steps', 't', 28.05, 1); key('steps', 't', 28.25, 2); key('steps', 't', 29.25, 2); key('steps', 't', 29.45, 3);
  // validated: a sage tick lands beside the photo on the server
  node({ id: 'ok-photo', type: 'mark', about: 'A sage tick beside the photo: validated.', at: { x: 470, y: 174.5, z: 18 }, params: { kind: 'tick', size: 30 } });
  key('ok-photo', 'k', 0, 0); key('ok-photo', 'k', 25.6, 0); key('ok-photo', 'k', 25.85, 1, 'eout');
  // the AI model: charcoal clay with a chip, smaller, back off the row; its name by hand
  node({ id: 'ai', type: 'clay', about: 'The AI image model: a small charcoal clay block with a chip, an outside service.', at: { x: 214, y: 0, z: -330 }, params: clayParams('ai-gpu', 108) });
  key('ai', 'rise', 0, 0); key('ai', 'rise', tCall, 0); key('ai', 'rise', tCall + .42, 1, 'linear');
  note('n-ai', 'AI image model (an outside service), by hand, in front of it.', 'AI image model (outside)', 214, -236, tCall + .25, { px: 24, w: 300, dur: .7 });
  ink('to-ai', 'A dashed line from the server back to the AI model.', [[352, -30], [292, -150], [238, -268]], tCall + .05, .35, { dash: [9, 7], w: 2.3 });
  // the photo to the model and back in noir colours
  key('photo', 'at.y', 27.15, 176); key('photo', 'at.x', 27.15, 418); key('photo', 'at.z', 27.15, 42);
  key('photo', 'at.x', 27.8, 214, 'eio'); key('photo', 'at.z', 27.8, -330, 'eio'); key('photo', 'at.y', 27.48, 236, 'eout'); key('photo', 'at.y', 27.8, 112, 'ein');
  key('ai', 'busy', 0, 0); key('ai', 'busy', 27.8, 0); key('ai', 'busy', 27.95, 1); key('ai', 'busy', 28.05, .4); key('ai', 'busy', 28.12, 1); key('ai', 'busy', 28.3, 0);
  key('photo', 'noir', 0, 0); key('photo', 'noir', 27.94, 0); key('photo', 'noir', 27.95, 1);
  key('photo', 'at.x', 28.0, 214); key('photo', 'at.z', 28.0, -330); key('photo', 'at.y', 28.0, 112);
  key('photo', 'at.x', 28.45, 418, 'eio'); key('photo', 'at.z', 28.45, 42, 'eio'); key('photo', 'at.y', 28.2, 222, 'eout'); key('photo', 'at.y', 28.45, 176, 'ein');
  // "send the result back": the bead comes out, the photo onto it, home along the line; the phone's photo turns noir
  key('req', 'at.x', 28.3, 322); key('req', 'at.z', 28.3, 32); key('req', 'at.sc', 28.3, .001); key('req', 'at.sc', 28.45, 1, 'eout');
  key('photo', 'at.x', 28.5, 418); key('photo', 'at.z', 28.5, 42); key('photo', 'at.y', 28.5, 176);
  key('photo', 'at.x', 28.66, 322, 'eio'); key('photo', 'at.z', 28.66, 32, 'eio'); key('photo', 'at.y', 28.58, 196, 'eout'); key('photo', 'at.y', 28.66, 30, 'ein');
  key('req', 'at.x', 28.66, 322); key('req', 'at.z', 28.66, 32);
  ride([[29.15, -26, 22, 0, 30, 'eio']]);
  for (const id of ['req', 'photo']) { key(id, 'at.sc', 29.1, 1); key(id, 'at.sc', 29.25, .001, 'ein'); key(id, 'at.a', 29.26, 1); key(id, 'at.a', 29.27, 0); }
  key('phone', 'gen', 28.9, 1); key('phone', 'gen', 29.15, 0, 'eio');
  key('phone', 'noir', 29.1, 0); key('phone', 'noir', 29.35, 1, 'eout');
  // what the beat used fades as the camera leaves for Postgres (scene 6)
  const f0 = S0('long-memory') + .02, f1 = f0 + .45;
  out('steps', 'n', f0, f1, 3); out('steps', 't', f0, f1, 3); out('ok-photo', 'k', f0, f1); out('n-ai', 'typed', f0, f1); out('to-ai', 'draw', f0, f1); out('req-line', 'draw', f0, f1);
  key('ai', 'rise', f0, 1); key('ai', 'rise', f1, 0, 'eio');
  key('api', 'leds', f0, 1.25); key('api', 'leds', f1, 0); key('api', 'glow', f0, .3); key('api', 'glow', f1, 0, 'eio');
  return 'Scene 5 (scripts/ai-app/the-brain.mjs, comment 36, picture 05): the clay rises out of the blueprints (stack, discs, cup) under a held camera; Backend framework; four framework cards; the brain; Generate and the request on a dotted teal line; the slots light (deciding); validate / call AI model / send back written on their words; the outside AI model; the photo home in noir.';
}
