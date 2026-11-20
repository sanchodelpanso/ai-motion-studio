// Scene 6, long-memory, in launch@desk (2026-11-20: the creator's comment 36 (Postgres "with 3 layers … paper notes on
// side") and picture 06-long-term-memory; plan docs/ai-app-million-users/plans/04-08-launch-v3.md, review
// renders/ai-app/reviews/launch-v3/merged.md).
//  · "Second, a Relational Database. Let's use PostgreSQL.": the three pieces, Postgres in the middle; its number lit;
//    "Relational database" by hand with an arrow; its discs breathe apart; on "PostgreSQL" it hops and its logo card
//    drops.
//  · "Your backend code has short-term memory; if the server restarts, everything in RAM evaporates.": onto the
//    server: a typed card SHORT-TERM MEMORY beside it; on "restarts" the stack goes dull and a hand arrow circles its
//    corner; "RAM"; on "evaporates" the card's lines rise and fade; the stack comes back on, empty.
//  · "Postgres is your app's long-term memory.": back to the three; a double pencil line from the server's square to
//    Postgres's; a saved line (maya) travels along it into the cylinder and sticks on its bottom disc as the users
//    slip; "Long-term memory" with an arrow.
//  · "It stores structured data in tidy tables: user accounts, which filters exist, and links to every photo someone
//    created.": in on the cylinder; its three discs lift apart (three tables) and settle; typed slips stick on them on
//    their words: users (403 leo added), filters, photos (its address outlined).
import { ROW, RZ, SQ, LZ, C, kit } from './row.mjs';
import { TOOLS, LOGO } from './kit.mjs';

export function build(X) {
  const { T, node, key, S1, S0 } = X, A = 'long-memory', L = S1(A), t = (w, n = 0) => T(A, w, n);
  const { cam, out, ink, note, bow, hop } = kit(X);
  const THREE = C(740, 60, 78, 38, 1560), SERVER = C(345, 95, 40, 42, 960), SLIPS = C(745, 80, 70, 30, 600);
  // ── the camera ──
  cam(S0(A) + .05, C(250, 20, 10, 44, 1270)); cam(31.3, THREE, 'eio'); cam(33.6, C(741, 60, 78, 38, 1540), 'eio');
  cam(34.65, C(741, 60, 78, 38, 1540)); cam(35.6, SERVER, 'eio'); cam(40.6, C(346, 95, 40, 42, 945));
  cam(41.5, THREE, 'eio'); cam(43.4, THREE); cam(44.4, SLIPS, 'eio'); cam(L, C(745, 82, 70, 30, 585));

  // the phone back on its app (the noir result was scene 5's) while it is out of the frame
  key('phone', 'noir', 30.6, 1); key('phone', 'noir', 31.0, 0, 'eio');
  // ── beat 1: "Second, a Relational Database. Let's use PostgreSQL." ──
  const lit = (i, t0) => { const id = `num-${i}`; for (const n of [id, `${id}-ring`]) { key(n, 'at.sc', t0, .8); key(n, 'at.sc', t0 + .18, 1.15, 'eout'); key(n, 'at.sc', t0 + .5, .8, 'eio'); } };
  lit(2, t('second'));
  note('n-rel', 'Relational database, by hand, above Postgres.', 'Relational\ndatabase', 762, -300, t('relational') - .05, { px: 38, w: 300, dur: .75 });
  ink('a-rel', 'A curved arrow from the note down to Postgres.', bow([690, -262], [652, -22], .22), t('database') + .1, .4, { w: 2.6 });
  key('pg', 'spread', 0, 0); key('pg', 'spread', 31.7, 0); key('pg', 'spread', 32.4, 7, 'eio'); key('pg', 'spread', 33.2, 0, 'eio');
  const tPg = t('postgresql');
  hop('pg', tPg - .02, 14);
  const pgT = TOOLS.find(q => q.key === 'postgresql');
  node({ id: 'pg-logo', type: 'card', about: "PostgreSQL's logo card.", at: { x: 590, y: 80, z: -300, rot: -.05, a: 0 }, params: { w: 96, d: 76, logo: LOGO(pgT), logoAt: [.5, .5, .82] } });
  key('pg-logo', 'at.a', 0, 0); key('pg-logo', 'at.a', tPg - .01, 0); key('pg-logo', 'at.a', tPg, 1);
  key('pg-logo', 'at.y', 0, 80); key('pg-logo', 'at.y', tPg, 80); key('pg-logo', 'at.y', tPg + .25, 0, 'ein'); key('pg-logo', 'at.y', tPg + .31, 1.2, 'eout'); key('pg-logo', 'at.y', tPg + .37, 0, 'ein');
  out('n-rel', 'typed', 34.4, 34.7); out('a-rel', 'draw', 34.4, 34.65);
  key('pg-logo', 'at.z', 34.45, -300); key('pg-logo', 'at.z', 34.85, -720, 'ein'); key('pg-logo', 'at.a', 34.86, 1); key('pg-logo', 'at.a', 34.87, 0);

  // ── beat 2: short-term memory, the restart ──
  const tShort = t('short-term'), tRe = t('restarts'), tRam = t('ram'), tEv = t('evaporates');
  node({ id: 'mem', type: 'memcard', about: 'A typed card beside the server: SHORT-TERM MEMORY, what it holds right now.', at: { x: 242, y: 70, z: 72, rot: -.08, a: 0 }, params: { title: 'SHORT-TERM MEMORY', lines: ['maya', 'Cyberpunk', 'photo 40%'], w: 168, d: 112 } });
  key('mem', 'at.a', 0, 0); key('mem', 'at.a', tShort - .01, 0); key('mem', 'at.a', tShort, 1);
  key('mem', 'at.y', 0, 70); key('mem', 'at.y', tShort, 70); key('mem', 'at.y', tShort + .24, 0, 'ein'); key('mem', 'at.y', tShort + .3, 1.2, 'eout'); key('mem', 'at.y', tShort + .36, 0, 'ein');
  key('mem', 'typed', 0, 0); key('mem', 'typed', tShort + .1, 0); key('mem', 'typed', tShort + .3, .25); key('mem', 'typed', 37.3, 1);
  key('api', 'dim', 0, 0); key('api', 'dim', tRe, 0); key('api', 'dim', tRe + .3, 1, 'eout'); key('api', 'dim', 40.45, 1); key('api', 'dim', 40.9, 0, 'eio');
  // a hand arrow circling the stack's front-left corner: a restart
  const arc = Array.from({ length: 13 }, (_, i) => { const a = 2.15 + i / 12 * 3.6; return [338 + Math.cos(a) * 46, 146 + Math.sin(a) * 40]; });
  ink('restart', 'A hand arrow circling the server\'s corner: a restart.', arc, tRe + .05, .45, { w: 2.6 });
  note('n-ram', 'RAM, by hand, an arrow down to the card.', 'RAM', 250, -72, tRam - .05, { px: 40, w: 140, dur: .3 });
  ink('a-ram', 'An arrow from RAM down to the card.', [[250, -42], [254, -20], [250, 4]], tRam + .2, .25, { w: 2.5 });
  key('mem', 'evap', 0, 0); key('mem', 'evap', tEv, 0); key('mem', 'evap', tEv + 1.0, 1);
  out('restart', 'draw', 40.45, 40.75); out('n-ram', 'typed', 40.5, 40.75); out('a-ram', 'draw', 40.5, 40.7);
  key('mem', 'at.a', 40.95, 1); key('mem', 'at.a', 40.96, 0);

  // ── beat 3: long-term memory: the double line, a saved line into the cylinder ──
  const tP = t('postgres'), tLong = t('long-term');
  const pipe = (id, x0, x1, t0) => { ink(`${id}-a`, 'A double pencil line between two squares (one of two).', [[x0, RZ - 22], [(x0 + x1) / 2, RZ - 23], [x1, RZ - 22]], t0, .3, { w: 2.1, head: 0, col: 'rgba(58,53,48,.8)' }); ink(`${id}-b`, 'A double pencil line between two squares (the other).', [[x0, RZ - 2], [(x0 + x1) / 2, RZ - 1], [x1, RZ - 2]], t0 + .04, .3, { w: 2.1, head: 0, col: 'rgba(58,53,48,.8)' }); };
  pipe('pipe-db', ROW.api + SQ / 2 + 2, ROW.pg - SQ / 2 - 2, tP + .05);
  // the arc round the cylinder's foot, as in the picture
  const foot = Array.from({ length: 15 }, (_, i) => { const a = .22 * Math.PI + i / 14 * .56 * Math.PI; return [ROW.pg + Math.cos(a) * 100, RZ + Math.sin(a) * 92]; });
  ink('pipe-db-foot', 'A pencil arc round Postgres\'s foot.', foot, tP + .3, .35, { w: 2.1, head: 0, col: 'rgba(58,53,48,.8)' });
  // a saved line travels along it into the cylinder
  node({ id: 'save-tag', type: 'card', about: 'A small typed tag, maya: what the server saved.', at: { x: 470, y: 0, z: 40, a: 0 }, params: { w: 70, d: 30, lines: [{ text: 'maya', font: 'pen', face: 'code', px: 12, x: .5, y: .52 }] } });
  key('save-tag', 'at.a', 0, 0); key('save-tag', 'at.a', 41.35, 0); key('save-tag', 'at.a', 41.36, 1);
  for (const [tt, x, y, z, e] of [[41.36, 470, 30, 40], [41.75, 600, 30, 42, 'eio'], [42.05, 690, 26, 118, 'eio']]) { key('save-tag', 'at.x', tt, x, e); key('save-tag', 'at.y', tt, y, e); key('save-tag', 'at.z', tt, z, e); }
  key('save-tag', 'at.sc', 0, 1); key('save-tag', 'at.sc', 41.95, 1); key('save-tag', 'at.sc', 42.12, .2, 'ein'); key('save-tag', 'at.a', 42.12, 1); key('save-tag', 'at.a', 42.13, 0);
  // the slips: one disc a table (users bottom, filters middle, photos on top), typed in the worn typewriter
  const slip = (id, about, disc, a, title, lines) => node({ id, type: 'wrap', about, at: { x: ROW.pg, y: 0, z: RZ }, params: { r: 75, a, w: 100, h: 40, y: 5 + disc * 49.4, title, lines, px: 4.4 } });
  slip('slip-users', 'A typed paper slip stuck on the bottom disc: users (maya, leo).', 0, -20, 'users', ['maya · leo']);
  key('slip-users', 'stick', 0, 0); key('slip-users', 'stick', 42.05, 0); key('slip-users', 'stick', 42.35, 1, 'eout');
  key('slip-users', 'typed', 0, 0); key('slip-users', 'typed', 42.1, 0); key('slip-users', 'typed', 42.55, 9 / 15); key('slip-users', 'typed', t('user') - .02, 9 / 15); key('slip-users', 'typed', t('accounts') + .25, 1);
  note('n-long', 'Long-term memory, by hand, above Postgres.', 'Long-term memory', 768, -300, tLong - .05, { px: 38, w: 420, dur: .7 });
  ink('a-long', 'A curved arrow from the note down to Postgres.', bow([836, -268], [840, -24], -.22), tLong + .4, .4, { w: 2.6 });
  out('n-long', 'typed', 43.6, 43.9); out('a-long', 'draw', 43.6, 43.85);

  // ── beat 4: tidy tables: the discs apart, the slips on their words ──
  key('pg', 'spread', 43.9, 0); key('pg', 'spread', 44.55, 11, 'eout'); key('pg', 'spread', 45.25, 0, 'eio');
  slip('slip-filters', 'A typed paper slip on the middle disc: filters (Anime · Pixel).', 1, 16, 'filters', ['Anime · Pixel']);
  slip('slip-photos', 'A typed paper slip on the top disc: photos, the address of each picture.', 2, -4, 'photo_url', ['/p/99.jpg']);
  const tF = t('filters'), tLinks = t('links'), tPhoto = t('photo');
  key('slip-filters', 'stick', 0, 0); key('slip-filters', 'stick', tF - .05, 0); key('slip-filters', 'stick', tF + .25, 1, 'eout');
  key('slip-filters', 'typed', 0, 0); key('slip-filters', 'typed', tF, 0); key('slip-filters', 'typed', tF + .5, 1);
  key('slip-photos', 'stick', 0, 0); key('slip-photos', 'stick', tLinks - .05, 0); key('slip-photos', 'stick', tLinks + .25, 1, 'eout');
  key('slip-photos', 'typed', 0, 0); key('slip-photos', 'typed', tLinks, 0); key('slip-photos', 'typed', tLinks + .55, 1);
  key('slip-photos', 'hi', 0, 0); key('slip-photos', 'hi', tPhoto, 0); key('slip-photos', 'hi', tPhoto + .3, 1, 'eout');
  return 'Scene 6 (scripts/ai-app/long-memory.mjs, comment 36, picture 06): Postgres among the three, Relational database, the discs breathing, its logo; SHORT-TERM MEMORY lost on the restart (RAM evaporates); the double line and a saved line into the cylinder, Long-term memory; the discs apart as three tables, slips on their words (users, filters, photos with its address).';
}
