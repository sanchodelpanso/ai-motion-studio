// Scene 8, stop-here, the end of launch@desk (2026-11-20: the creator's picture 08-launch-trio-to-crisis, panels THE
// LAUNCH TRIO, FOR 90% OF PROJECTS, THE REDDIT SPIKE; plan docs/ai-app-million-users/plans/04-08-launch-v3.md, review
// renders/ai-app/reviews/launch-v3/merged.md).
//  · "Look at how clean this is. One server, one database, one storage bucket.": back to the whole row; the pencil
//    lines, slips and numbers clear (the cylinder bare, as in the picture); faint pencil ghosts of the pieces at the
//    back; on each word its arrow arrives and its piece hops: a dotted teal line phone → server, a dashed arrow server
//    → Postgres, an arc of teal dots server → cup.
//  · "And I want to be brutally honest with you: for ninety percent of side projects and early startups, you can stop
//    right here.": the camera eases down to make room under the names; a big sage check, a 90% card and an OF
//    PROJECTS strip, "Startups / Side projects" with an arrow; USERS grows to 500.
//  · "Until Monday morning, when your link hits Reddit.": the cluster and the ghosts go; "Monday morning!", then the
//    Reddit card drops on "your link" (12k ▲ counting); "Link hits Reddit" with an arrow to the server; on "hits" red
//    beads pour from the phone into the server and the arrows between the pieces turn red. Scene 9 (CRISIS BEGINS)
//    starts from this frame.
import { ROW, RZ, SQ, C, TRIO, NINETY, PHONE_AWAY, kit } from './row.mjs';

export function build(X) {
  const { T, node, key, S1, S0 } = X, A = 'stop-here', L = S1(A), t = (w, n = 0) => T(A, w, n), t0 = S0(A);
  const { cam, out, ink, note, bow, hop } = kit(X);
  // ── the camera: the trio; down to make room for the 90% (a reason to move); back up for Reddit ──
  cam(t0 + .05, C(870, 79, 22, 32, 845)); cam(75.0, TRIO, 'eio'); cam(78.6, C(524, 40, -70, 38, 2270));
  cam(79.8, NINETY, 'eio'); cam(84.7, NINETY); cam(85.9, TRIO, 'eio'); cam(L, C(520, 40, -70, 38, 2260));

  // the phone and its name back to their place for the trio, before the pull-back brings them into the frame
  for (const id of ['phone', 'lbl-phone']) { key(id, 'at.x', t0 + .02, PHONE_AWAY); key(id, 'at.x', t0 + .5, ROW.phone, 'eio'); }
  // ── beat 1: clean ──
  const c0 = t0 + .1, c1 = c0 + .5;
  for (const id of ['pipe-db-a', 'pipe-db-b', 'pipe-db-foot', 'pipe-s3-a', 'pipe-s3-b', 'pipe-s3-foot', 'num-1-ring', 'num-2-ring', 'num-3-ring']) out(id, 'draw', c0, c1);
  for (const id of ['num-1', 'num-2', 'num-3']) out(id, 'typed', c0, c1);
  for (const id of ['slip-users', 'slip-filters', 'slip-photos']) out(id, 'stick', c0, c1);
  // the ghosts: faint pencil copies of the three at the back (the picture), joined by lines
  const G = 'rgba(122,114,106,.42)', gz = -500, gx = [120, 450, 780];
  const ghost = [];
  { const x = gx[0]; for (let k = 0; k < 3; k++) { const y0 = gz + 40 - k * 34; ghost.push([[x - 85, y0], [x + 85, y0], [x + 85, y0 - 30], [x - 85, y0 - 30], [x - 85, y0]]); ghost.push([[x + 85, y0 - 30], [x + 110, y0 - 52], [x + 110, y0 - 22], [x + 85, y0]]); } }
  { const x = gx[1], E = (cz, a0, a1) => Array.from({ length: 15 }, (_, i) => { const a = a0 + (a1 - a0) * i / 14; return [x + Math.cos(a) * 62, cz + Math.sin(a) * 18]; }); ghost.push(E(gz - 52, 0, 2 * Math.PI), E(gz + 48, 0, Math.PI), [[x - 62, gz - 52], [x - 62, gz + 48]], [[x + 62, gz - 52], [x + 62, gz + 48]]); }
  { const x = gx[2], E = (cz, rx, a0, a1) => Array.from({ length: 15 }, (_, i) => { const a = a0 + (a1 - a0) * i / 14; return [x + Math.cos(a) * rx, cz + Math.sin(a) * rx * .3]; }); ghost.push(E(gz - 45, 64, 0, 2 * Math.PI), E(gz + 45, 48, 0, Math.PI), [[x - 64, gz - 45], [x - 48, gz + 45]], [[x + 64, gz - 45], [x + 48, gz + 45]]); }
  ghost.push([[gx[0] + 112, gz - 8], [gx[1] - 64, gz - 8]], [[gx[1] + 64, gz - 8], [gx[2] - 66, gz - 8]]);
  ghost.forEach((pts, i) => { const id = `ghost-${i}`; ink(id, 'A faint pencil ghost of the pieces at the back of the paper (the plan behind them).', pts, 74.4 + i * .03, .5, { col: G, w: 2, head: 0 }); out(id, 'draw', 84.6, 85.0); });
  // one arrow a word, each piece hopping as its arrow arrives
  const tSrv = t('server'), tDb = t('database'), tBk = t('bucket');
  ink('trio-req', 'A dotted teal line from the phone to the server: its requests.', [[104, 24], [212, 14], [318, 32]], tSrv - .45, .45, { col: '#5fa3b8', dash: [2.6, 6.5], w: 3.6 });
  hop('api', tSrv, 16);
  ink('trio-db', 'A dashed ink arrow from the server to Postgres.', [[554, 70], [592, 62], [628, 72]], tDb - .42, .42, { dash: [8, 6], w: 2.4 });
  hop('pg', tDb + .02, 14);
  ink('trio-s3', 'An arc of teal dots from the server over Postgres to the cup.', [[512, -52], [620, -196], [740, -238], [860, -196], [966, -52]], tBk - .55, .55, { col: '#5fa3b8', dash: [2.6, 9], w: 4.2, ease: 'linear' });
  hop('s3', tBk + .04, 14);
  // the arrows step back for the 90% (they come back red for the spike)
  for (const id of ['trio-req', 'trio-db', 'trio-s3']) out(id, 'draw', 78.6, 79.0);

  // ── beat 2: for 90% of projects ──
  const tNinety = t('ninety'), tPct = t('percent'), tProj = t('projects'), tSide = t('side');
  ink('check', 'A big sage check drawn in marker.', [[-96, -4], [-62, 34], [-30, 70], [36, -36], [104, -128]], tNinety - .05, .4, { x: 1268, z: 70, col: '#8fb07f', w: 16, head: 0, ease: 'eout', plain: 1 });
  const drop = (id, about, params, x, z, r, tt) => {
    node({ id, type: 'card', about, at: { x, y: 90, z, rot: r + .12, a: 0 }, params });
    key(id, 'at.a', 0, 0); key(id, 'at.a', tt - .01, 0); key(id, 'at.a', tt, 1);
    key(id, 'at.y', 0, 90); key(id, 'at.y', tt, 90); key(id, 'at.y', tt + .26, 0, 'ein'); key(id, 'at.y', tt + .32, 1.2, 'eout'); key(id, 'at.y', tt + .38, 0, 'ein');
    key(id, 'at.rot', 0, r + .12); key(id, 'at.rot', tt, r + .12); key(id, 'at.rot', tt + .3, r, 'eout');
  };
  drop('c90', 'A paper card: 90%, in big hand.', { w: 210, d: 120, lines: [{ text: '90%', font: 'pen', px: 64, x: .5, y: .52 }] }, 1448, 18, .04, tPct + .02);
  drop('cproj', 'A paper strip: OF PROJECTS, printed.', { w: 262, d: 56, lines: [{ text: 'OF PROJECTS', font: 'inter', px: 26, x: .5, y: .54 }] }, 1458, 116, -.03, tProj - .1);
  note('n-start', 'Startups / Side projects, by hand.', 'Startups /\nSide projects', 1470, 270, tSide - .1, { px: 40, w: 340, dur: .9 });
  ink('a-start', 'A curved arrow from the note up to the strip.', bow([1350, 262], [1340, 160], -.35), t('startups') + .2, .35, { w: 2.6 });
  key('hud', 'users', 79.0, 10); key('hud', 'users', 83.2, 500, 'eio');
  // they go as the voice turns to Monday (slide down off the paper, one after another)
  const g0 = 84.6;
  out('check', 'draw', g0, g0 + .35); out('n-start', 'typed', g0 + .1, g0 + .4); out('a-start', 'draw', g0 + .1, g0 + .35);
  [['c90', 1448], ['cproj', 1458]].forEach(([id, x], i) => { key(id, 'at.x', g0 + .1 + i * .15, x); key(id, 'at.x', g0 + .55 + i * .15, x + 800, 'ein'); key(id, 'at.a', g0 + .56 + i * .15, 1); key(id, 'at.a', g0 + .57 + i * .15, 0); });

  // ── beat 3: Monday morning, Reddit ──
  const tMon = t('monday'), tLink = t('link'), tHits = t('hits'), tYour = t('your');
  node({ id: 'n-monday', type: 'note', about: 'Monday morning! Link hits Reddit, by hand, an arrow down to the server.', at: { x: 450, y: 0, z: -330 }, params: { text: 'Monday morning!\nLink hits Reddit', font: 'pen', px: 42, w: 460, stand: 0 } });
  key('n-monday', 'typed', 0, 0); key('n-monday', 'typed', tMon - .1, 0); key('n-monday', 'typed', tMon + .75, 15 / 31); key('n-monday', 'typed', tLink - .1, 15 / 31); key('n-monday', 'typed', t('reddit') + .2, 1);
  ink('a-monday', 'A curved arrow from the note down to the server.', bow([398, -278], [336, -44], .25), tHits - .05, .35, { w: 2.6 });
  node({ id: 'reddit', type: 'card', about: 'A Reddit card: the logo and its upvotes, counting.', at: { x: 40, y: 100, z: -390, rot: -.16, a: 0 }, params: { w: 300, d: 128, logo: 'logo-reddit', logoAt: [.2, .5, .72], lines: [{ text: '{n}', font: 'inter', face: 'strong', px: 50, x: .57, y: .52 }], tri: '#ff5a1f' } });
  key('reddit', 'at.a', 0, 0); key('reddit', 'at.a', tYour - .01, 0); key('reddit', 'at.a', tYour, 1);
  key('reddit', 'at.y', 0, 100); key('reddit', 'at.y', tYour, 100); key('reddit', 'at.y', tYour + .28, 0, 'ein'); key('reddit', 'at.y', tYour + .34, 1.4, 'eout'); key('reddit', 'at.y', tYour + .4, 0, 'ein');
  key('reddit', 'at.rot', 0, -.16); key('reddit', 'at.rot', tYour, -.16); key('reddit', 'at.rot', tYour + .32, -.04, 'eout');
  key('reddit', 'n', 0, 0); key('reddit', 'n', tYour + .35, 0); key('reddit', 'n', L, 12000, 'ein');
  // on "hits": red beads pour out of the phone into the server, a dashed arrow above and below them
  const r = (() => { let s = 977; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })();
  for (let i = 0; i < 46; i++) {
    const id = `spike-${i}`, ts = +(tHits + i * .016).toFixed(3), dur = .5 + r() * .12, za = 20 + (r() - .5) * 70, zb = 40 + (r() - .5) * 190, mid = (za + zb) / 2 + (r() - .5) * 30;
    node({ id, type: 'bead', about: 'A red bead: one request from the flood.', at: { x: 104, y: 0, z: za, a: 0, sc: .001 }, params: { r: 8.5, color: '#c7432e' } });
    key(id, 'at.a', 0, 0); key(id, 'at.a', ts - .01, 0); key(id, 'at.a', ts, 1);
    key(id, 'at.sc', 0, .001); key(id, 'at.sc', ts, .001); key(id, 'at.sc', ts + .1, 1, 'eout');
    key(id, 'at.x', 0, 104); key(id, 'at.x', ts, 104); key(id, 'at.x', ts + dur, 300 + r() * 22, 'eout');
    key(id, 'at.z', 0, za); key(id, 'at.z', ts, za); key(id, 'at.z', ts + dur * .5, mid); key(id, 'at.z', ts + dur, zb, 'eout');
  }
  ink('cone-top', 'A dashed arrow over the flood.', [[106, -52], [212, -104], [318, -84]], tHits + .05, .35, { dash: [8, 6], w: 2.4 });
  ink('cone-bot', 'A dashed arrow under the flood.', [[106, 102], [212, 158], [318, 150]], tHits + .1, .35, { dash: [8, 6], w: 2.4 });
  ink('red-db', 'A red dashed arrow from the server to Postgres.', [[554, 70], [592, 62], [628, 72]], tHits + .15, .3, { dash: [8, 6], w: 2.6, col: '#c7432e' });
  ink('red-s3', 'A red dashed arc from the server over Postgres to the cup.', [[512, -52], [620, -196], [740, -238], [860, -196], [966, -52]], tHits + .25, .45, { dash: [10, 7], w: 3, col: '#c7432e' });
  return 'Scene 8 (scripts/ai-app/stop-here.mjs, picture 08): the trio clean, ghosts at the back, one arrow a word with a hop on arrival; the 90% check, card and strip under the names with Startups / Side projects, USERS to 500; Monday morning!, the Reddit card on "your link" counting to 12k, Link hits Reddit, the red flood on "hits", the arrows red.';
}
