// Scene 6, long-memory, in launch@desk (docs/ai-app-million-users/plans/06-long-memory.md, v2: v1 after review 1,
// renders/ai-app/reviews/06/merged.md). Scene 5's leftovers fade. Plot 2 draws back on "second"; RELATIONAL DATABASE
// written on the words; the terracotta cylinder lands on "PostgreSQL" with its name and logo. The server's memory on a
// standing card (SHORT-TERM MEMORY: maya / CYBERPUNK NOIR / photo 40%); on "restarts" the cube goes dark, RAM is said
// and written, the lines evaporate. On "postgres" the lid ticks; on "long-term" an ink line joins them and the same
// lines ride back from the cylinder: kept. Tables come out of the lid on their words (users, filters, photos with a
// link). Times on the take's clock.
import { W, ROT, AIM, stand, clayParams, KP, DIAG } from './desk.mjs';
import { TOOLS, LOGO } from './kit.mjs';

const deg = d => d * Math.PI / 180;

export function build(X) {
  const { T, node, key, S1 } = X, A = 'long-memory', L = S1(A);
  const cam = (t, o, e) => key('camera', 'orbit', t, o, e);
  const at = (u, v) => ({ x: W(u, v)[0], z: W(u, v)[2] });
  const note = (id, about, u, v, p, rot = ROT) => node({ id, type: 'note', about, at: { ...at(u, v), y: .4, rot }, params: p });
  const typed = (id, t0, t1, out) => { key(id, 'typed', 0, 0); key(id, 'typed', t0, 0); key(id, 'typed', t1, 1); if (out) { key(id, 'typed', out[0], 1); key(id, 'typed', out[1], 0); } };
  // ── the camera ──
  cam(30.6, DIAG()); cam(32.4, AIM(-230, 230, 60, 1750, 38), 'eio'); cam(35.2, AIM(-235, 220, 60, 1720, 38));
  cam(36.1, AIM(-270, -20, 110, 1300, 34), 'eio'); cam(40.2, AIM(-272, -20, 110, 1280, 34)); cam(41.3, DIAG(), 'eio');
  cam(43.3, DIAG()); cam(44.8, AIM(-110, 470, 50, 2600, 40), 'eio'); cam(L, AIM(-110, 470, 50, 2550, 40));

  // ── leftovers from scene 5 fade with the start ──
  key('steps', 'n', 30.0, 3); key('steps', 'n', 30.4, 0); key('steps', 't', 30.0, 3); key('steps', 't', 30.4, 0);
  key('to-ai', 'draw', 30.0, 1); key('to-ai', 'draw', 30.4, 0, 'eio');

  // ── beat 1: plot 2 back on "second"; RELATIONAL DATABASE on the words; the cylinder lands on "PostgreSQL" ──
  key('slot-2', 'draw', T(A, 'second'), 0); key('slot-2', 'draw', T(A, 'second') + .38, 1, 'eio'); key('slot-2', 'draw', 33.5, 1); key('slot-2', 'draw', 33.9, 0, 'eio');
  key('n-slot-2', 'typed', T(A, 'second'), 0); key('n-slot-2', 'typed', T(A, 'second') + .38, 1); key('n-slot-2', 'typed', 33.1, 1); key('n-slot-2', 'typed', 33.4, 0);
  note('rel', 'RELATIONAL, written in ink over the plot: the kind of database.', -800, 330, { text: 'RELATIONAL\nDATABASE', font: 'pen', px: 40 });
  note('db', 'DATABASE, written under RELATIONAL.', -440, 235, { text: 'DATABASE', font: 'pen', px: 40, w: 360, d: 66 });
  typed('rel', T(A, 'relational'), T(A, 'database') + .5, [34.0, 34.4]); key('db', 'at.a', 0, 0);
  const tPg = T(A, 'postgresql');
  node({ id: 'pg', type: 'clay', about: 'PostgreSQL: a terracotta clay cylinder on plot 2, its name cut into its lid.', at: { ...at(0, 520), y: 700, rot: ROT, a: 0 }, params: clayParams('ai-postgres') });
  // (the creator's target frame THREE THINGS) it lands in scene 4, on "three things"; here it lifts on its name
  const tP = +(T('friday-night', 'three') + .5).toFixed(3);
  key('pg', 'at.a', 0, 0); key('pg', 'at.a', tP - .01, 0); key('pg', 'at.a', tP, 1);
  key('pg', 'at.y', 0, 700); key('pg', 'at.y', tP, 700); key('pg', 'at.y', tP + .33, 0, 'ein'); key('pg', 'at.y', tP + .4, 5, 'eout'); key('pg', 'at.y', tP + .47, 0, 'ein');
  key('pg', 'at.y', tPg - .1, 0); key('pg', 'at.y', tPg + .2, 50, 'eout'); key('pg', 'at.y', tPg + .7, 50); key('pg', 'at.y', tPg + 1.1, 0, 'eio');
  note('pg-lbl', 'POSTGRESQL, in printed caps beside the cylinder.', -440, 345, { text: 'POSTGRESQL', font: 'inter', px: 30, w: 420, d: 56 });
  typed('pg-lbl', tPg + .05, tPg + .6); key('pg-lbl', 'at.a', 0, 0); // (style-rules.md) the name is cut into the lid: the floating one stays hidden
  const pgT = TOOLS.find(q => q.key === 'postgresql'), [lx, , lz] = W(-480, 470);
  node({ id: 'pg-logo', type: 'toolcard', about: 'PostgreSQL\'s logo card.', at: { x: lx, y: 50, z: lz, rot: ROT, sc: .001, a: 0 }, params: { logo: LOGO(pgT), name: 'PostgreSQL' } });
  key('pg-logo', 'at.a', 0, 0); key('pg-logo', 'at.a', tPg + .11, 0); key('pg-logo', 'at.a', tPg + .12, 1);
  key('pg-logo', 'at.sc', 0, .001); key('pg-logo', 'at.sc', tPg + .12, .001); key('pg-logo', 'at.sc', tPg + .6, 1.15, 'eout'); key('pg-logo', 'at.sc', 34.4, 1.15); key('pg-logo', 'at.sc', 35.0, .7, 'eio');
  key('pg-logo', 'at.y', 0, 50); key('pg-logo', 'at.y', tPg + .12, 50); key('pg-logo', 'at.y', tPg + .6, 0, 'eout');

  // ── beat 2: the server's memory on a standing card; the restart; RAM; the lines evaporate ──
  const st = stand(ROT, Math.PI / 2), [mx, , mz] = W(230, 190);
  node({ id: 'mem', type: 'memcard', about: 'A small standing card beside the cube: SHORT-TERM MEMORY, what the server holds right now.', at: { x: mx, y: 61, z: mz, ...st, a: 0 }, params: { title: 'SHORT-TERM MEMORY', lines: ['maya', 'CYBERPUNK NOIR', 'photo 40%'], w: 190, d: 120 } }); key('mem', 'at.sc', 0, .82);
  const tShort = T(A, 'short-term');
  key('mem', 'at.a', 0, 0); key('mem', 'at.a', tShort - .01, 0); key('mem', 'at.a', tShort, 1);
  key('mem', 'typed', 0, 0); key('mem', 'typed', tShort, 0); key('mem', 'typed', T(A, 'memory'), .25); key('mem', 'typed', 37.4, 1);
  const tRe = T(A, 'restarts'), tRam = T(A, 'ram'), tEv = T(A, 'evaporates');
  key('cube', 'dim', 0, 0); key('cube', 'dim', tRe, 0); key('cube', 'dim', tRe + .3, 1, 'eout'); key('cube', 'dim', 40.4, 1); key('cube', 'dim', 40.9, 0, 'eio');
  key('cube', 'glow', tRe, .3); key('cube', 'glow', tRe + .3, 0); key('cube', 'glow', 40.4, 0); key('cube', 'glow', 40.9, .3, 'eio');
  key('mem', 'fade', 0, 0); key('mem', 'fade', tRe, 0); key('mem', 'fade', tRe + .45, 1, 'eio');
  note('restart', 'RESTART, written in ink by the cube.', -720, -200, { text: 'RESTART', font: 'pen', px: 40, w: 330, d: 64 }, ROT - .05);
  typed('restart', tRe, tRe + .45, [40.6, 40.85]);
  node({ id: 'restart-arc', type: 'ink', about: 'A circular ink arrow round the cube\'s corner: a restart.', at: { ...at(0, 0), y: 0, rot: ROT }, params: { pts: KP([[-430, -150], [-400, -105], [-350, -100], [-322, -128]]), w: 2.4, y: .3 } });
  key('restart-arc', 'draw', 0, 0); key('restart-arc', 'draw', tRe + .1, 0); key('restart-arc', 'draw', tRe + .5, 1, 'eio'); key('restart-arc', 'draw', 40.6, 1); key('restart-arc', 'draw', 40.85, 0);
  note('ram', 'RAM, written in ink as it is said, an arrow down to the card.', -90, -230, { text: 'RAM', font: 'pen', px: 40, w: 200, d: 64 });
  typed('ram', tRam, tRam + .3, [40.8, 41.05]);
  node({ id: 'ram-arrow', type: 'ink', about: 'An ink arrow from RAM down to the memory card.', at: { ...at(0, 0), y: 0, rot: ROT }, params: { pts: KP([[-80, -195], [-72, -150], [-66, -96]]), w: 2.4, y: .3 } });
  key('ram-arrow', 'draw', 0, 0); key('ram-arrow', 'draw', tRam + .1, 0); key('ram-arrow', 'draw', tRam + .4, 1, 'eio'); key('ram-arrow', 'draw', 40.8, 1); key('ram-arrow', 'draw', 41.05, 0);
  key('mem', 'evap', 0, 0); key('mem', 'evap', tEv, 0); key('mem', 'evap', tEv + 1.1, 1);
  key('mem', 'at.a', 40.69, 1); key('mem', 'at.a', 40.7, 0);

  // ── beat 3: "postgres" the lid ticks; "long-term": an ink line, and the same lines ride back from the cylinder ──
  key('pg', 'lid', 0, 0); key('pg', 'lid', 40.8, 0); key('pg', 'lid', 41.05, .45, 'eout'); key('pg', 'lid', 41.3, 0, 'ein');
  const tLong = T(A, 'long-term');
  node({ id: 'kept-line', type: 'ink', about: 'A solid ink line joining the cube and the cylinder: the server and its long-term memory.', at: { ...at(0, 0), y: 0, rot: ROT }, params: { pts: KP([[-200, 80], [-170, 250], [-130, 360]]), w: 2.4, y: .3 } });
  key('kept-line', 'draw', 0, 0); key('kept-line', 'draw', tLong, 0); key('kept-line', 'draw', tLong + .5, 1, 'eio');
  const [rx0, , rz0] = W(0, 520);
  node({ id: 'mem-2', type: 'memcard', about: 'The same memory, returned from Postgres: maya / CYBERPUNK NOIR / photo 40%.', at: { x: rx0, y: 110, z: rz0, ...st, sc: .3, a: 0 }, params: { lines: ['maya', 'CYBERPUNK NOIR', 'photo 40%'], w: 190, d: 120 } });
  key('mem-2', 'at.a', 0, 0); key('mem-2', 'at.a', tLong - .01, 0); key('mem-2', 'at.a', tLong, 1); key('mem-2', 'at.a', 43.6, 1); key('mem-2', 'at.a', 43.61, 0);
  key('mem-2', 'at.x', 0, rx0); key('mem-2', 'at.x', tLong, rx0); key('mem-2', 'at.x', tLong + .8, mx, 'eio');
  key('mem-2', 'at.z', 0, rz0); key('mem-2', 'at.z', tLong, rz0); key('mem-2', 'at.z', tLong + .8, mz, 'eio');
  key('mem-2', 'at.y', 0, 110); key('mem-2', 'at.y', tLong, 110); key('mem-2', 'at.y', tLong + .8, 61, 'eio');
  key('mem-2', 'at.sc', 0, .2); key('mem-2', 'at.sc', tLong, .2); key('mem-2', 'at.sc', tLong + .8, .82, 'eout'); key('mem-2', 'at.sc', 43.3, .82); key('mem-2', 'at.sc', 43.6, .001, 'ein');
  note('lt-1', 'LONG-TERM, written in ink right of the cylinder.', 470, 560, { text: 'LONG-TERM\nMEMORY', font: 'pen', px: 38 });
  note('lt-2', 'MEMORY, under LONG-TERM.', 190, 478, { text: 'MEMORY', font: 'pen', px: 38, w: 300, d: 60 });
  typed('lt-1', 42.2, 42.85, [45.0, 45.3]); key('lt-2', 'at.a', 0, 0);

  // ── beat 4: the lid lifts on "stores"; tables come out on their words ──
  key('pg', 'lid', 43.56, 0); key('pg', 'lid', 44.0, 1, 'eout'); key('pg', 'lid', 49.2, 1); key('pg', 'lid', 49.6, 0, 'eio');
  const TABLES = [
    ['t-users', -600, -4, 'USERS', ['id', 'name'], [[402, 'maya'], [403, 'leo']], null, 45.18, [[45.9, .5], [46.6, 1]]],
    ['t-filters', -120, 1, 'FILTERS', ['id', 'filter'], [[1, '90S ANIME'], [2, 'RETRO PIXEL'], [3, 'CYBERPUNK NOIR']], [1, 3], 46.75, [[47.3, .4], [47.7, 1]]],
    ['t-photos', 360, 4, 'PHOTOS', ['id', 'user', 'photo_url'], [[99, 402, '/p/99.jpg']], [40, 70, 200], 48.2, [[48.8, 2 / 3], [49.7, 1]]],
  ];
  for (const [id, u, rotd, title, cols, rows, colw, t0, steps] of TABLES) {
    const [x, , z] = W(u, 680), [sx, , sz] = W(0, 520);
    node({ id, type: 'table', about: `A typed table from Postgres: ${title}.`, at: { x: sx, y: 110, z: sz, rot: ROT + deg(rotd), sc: .3, a: 0 }, params: { title, cols, rows, ...(colw && { colw }), w: 300, d: 196, ...(id === 't-photos' && { hicol: 2 }) } });
    key(id, 'at.a', 0, 0); key(id, 'at.a', t0 - .01, 0); key(id, 'at.a', t0, 1);
    key(id, 'at.x', 0, sx); key(id, 'at.x', t0, sx); key(id, 'at.x', t0 + .5, x, 'eio'); key(id, 'at.z', 0, sz); key(id, 'at.z', t0, sz); key(id, 'at.z', t0 + .5, z, 'eio');
    key(id, 'at.y', 0, 110); key(id, 'at.y', t0, 110); key(id, 'at.y', t0 + .25, 160, 'eout'); key(id, 'at.y', t0 + .5, 0, 'ein');
    key(id, 'at.sc', 0, .2); key(id, 'at.sc', t0, .2); key(id, 'at.sc', t0 + .5, .82, 'eout');
    key(id, 'typed', 0, 0); key(id, 'typed', t0 + .4, 0); for (const [t, v] of steps) key(id, 'typed', t, v);
  }
  key('t-photos', 'hi', 0, 0); key('t-photos', 'hi', 49.7, 0); key('t-photos', 'hi', 50.1, 1, 'eio');
  return 'Scene 6 (scripts/ai-app/long-memory.mjs, plan v2): RELATIONAL DATABASE, the POSTGRESQL cylinder, SHORT-TERM MEMORY lost on RESTART (RAM evaporates), the same lines kept and returned from Postgres on "long-term", tables out of the lid on their words (photo_url outlined).';
}
