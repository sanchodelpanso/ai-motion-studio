// Scene 7, the-bucket, in launch@desk (2026-11-20: the creator's comment 36 (object storage a concrete cup) and picture
// 07-not-raw-media; plan docs/ai-app-million-users/plans/04-08-launch-v3.md, review renders/ai-app/reviews/launch-v3/
// merged.md).
//  · "Third, and beginners miss this constantly: Object Storage, like Amazon S3 or Cloudflare R2.": onto the cup, its
//    number lit; "Beginners miss this!" with an arrow; it hops on its name; two logo cards drop beside it on theirs.
//  · "You do not dump giant five-megabyte photos straight into your database.": a heavy cream clay tile (a picture icon,
//    5 MB · JPG) drops with a thud behind the gap between Postgres and the cup. Nothing moves toward the cylinder (the
//    voice denies it).
//  · "Databases are built for fast, searchable rows of text and numbers, not raw media files.": a highlighter runs down
//    the slips on "fast"; "searchable text & numbers!" with an arrow down; "Not raw media files!" under its name with an
//    arrow up (the picture).
//  · "So you drop the actual image file into object storage, and you only save its URL inside Postgres.": the tile
//    winds up, lifts, swings over and drops edge-first into the cup on "into"; a double pencil line from Postgres's
//    square to the cup's; the address /p/99.jpg flies from the cup to the photos slip, whose address it is.
import { ROW, RZ, SQ, C, kit } from './row.mjs';

export function build(X) {
  const { T, node, key, S1, S0 } = X, A = 'the-bucket', L = S1(A), t = (w, n = 0) => T(A, w, n);
  const { cam, out, ink, note, bow, hop } = kit(X);
  const CUP = C(962, 60, 70, 38, 1210), PAIR = C(962, 52, 100, 40, 1250), PUSH = C(938, 55, 100, 40, 1180), URL = C(872, 78, 22, 32, 860);
  // ── the camera ──
  cam(S0(A) + .05, C(745, 80, 70, 30, 670)); cam(52.0, CUP, 'eio'); cam(57.6, C(964, 60, 70, 38, 1195));
  cam(58.6, PAIR, 'eio'); cam(61.6, PAIR); cam(65.5, PUSH, 'eio'); cam(67.6, PUSH); cam(68.4, PAIR, 'eio');
  cam(71.4, PAIR); cam(72.4, URL, 'eio'); cam(L, C(870, 79, 22, 32, 845));

  // ── beat 1: the third piece ──
  const lit = (i, t0) => { const id = `num-${i}`; for (const n of [id, `${id}-ring`]) { key(n, 'at.sc', t0, .8); key(n, 'at.sc', t0 + .18, 1.15, 'eout'); key(n, 'at.sc', t0 + .5, .8, 'eio'); } };
  lit(3, t('third'));
  note('n-miss', 'Beginners miss this!, by hand, above the cup.', 'Beginners miss this!', 1040, -292, t('miss') - .1, { px: 38, w: 460, dur: .7 });
  ink('a-miss', 'A curved arrow from the note down to the cup.', bow([1122, -255], [1138, -6], -.22), t('constantly'), .4, { w: 2.6 });
  hop('s3', t('object') + .1, 14);
  const card = (id, logo, label, x, z, r, t0) => {
    node({ id, type: 'card', about: `${label}'s card: a real object storage service.`, at: { x, y: 80, z, rot: r + .14, a: 0 }, params: { w: 148, d: 84, logo, logoAt: [.5, .38, .58], lines: [{ text: label, face: 'strong', px: 13, x: .5, y: .82 }] } });
    key(id, 'at.a', 0, 0); key(id, 'at.a', t0 - .01, 0); key(id, 'at.a', t0, 1);
    key(id, 'at.y', 0, 80); key(id, 'at.y', t0, 80); key(id, 'at.y', t0 + .26, 0, 'ein'); key(id, 'at.y', t0 + .32, 1.2, 'eout'); key(id, 'at.y', t0 + .38, 0, 'ein');
    key(id, 'at.rot', 0, r + .14); key(id, 'at.rot', t0, r + .14); key(id, 'at.rot', t0 + .3, r, 'eout');
    // off to the right together once named (their beat over)
    key(id, 'at.x', 0, x); key(id, 'at.x', 57.75, x); key(id, 'at.x', 58.2, x + 700, 'ein'); key(id, 'at.a', 58.21, 1); key(id, 'at.a', 58.22, 0);
  };
  card('aws', 'amazon-web-services-logo', 'Amazon S3', 1238, -20, .05, t('amazon'));
  card('r2', 'logo-cloudflare', 'Cloudflare R2', 1244, 102, -.04, t('cloudflare'));
  out('n-miss', 'typed', 57.6, 57.9); out('a-miss', 'draw', 57.6, 57.85);

  // ── beat 2: the photo is big and heavy; it lands away from the database ──
  const TX = 890, TZ = -118, tGiant = t('giant');
  node({ id: 'tile', type: 'block', about: 'A heavy cream clay tile with a picture icon and 5 MB · JPG on its top: one photo.', at: { x: TX, y: 260, z: TZ, rot: .1, a: 0 }, params: { w: 90, h: 24, d: 110, color: '#e9e0cd', icon: 'image', label: '5 MB · JPG', inked: 1 } });
  key('tile', 'at.a', 0, 0); key('tile', 'at.a', tGiant + .15, 0); key('tile', 'at.a', tGiant + .16, 1);
  key('tile', 'at.y', 0, 260); key('tile', 'at.y', tGiant + .16, 260); key('tile', 'at.y', tGiant + .5, 0, 'ein'); key('tile', 'at.y', tGiant + .62, 7, 'eout'); key('tile', 'at.y', tGiant + .74, 0, 'ein');
  key('tile', 'squash', 0, 0); key('tile', 'squash', tGiant + .5, 0); key('tile', 'squash', tGiant + .56, .42, 'eout'); key('tile', 'squash', tGiant + .66, -.12, 'eio'); key('tile', 'squash', tGiant + .78, .05, 'eio'); key('tile', 'squash', tGiant + .9, 0, 'eio');

  // ── beat 3: what a database is for ──
  const tFast = t('fast'), tSearch = t('searchable'), tNot = t('not', 1);
  ['slip-users', 'slip-filters', 'slip-photos'].forEach((id, i) => { key(id, 'flash', 0, 0); key(id, 'flash', tFast - .05 + i * .12, 0); key(id, 'flash', tFast + .3 + i * .12, 1, 'linear'); });
  note('n-search', 'searchable text & numbers!, by hand, above Postgres.', 'searchable text & numbers!', 752, -300, tSearch - .05, { px: 38, w: 560, dur: .9 });
  ink('a-search', 'A curved arrow from the note down to Postgres.', bow([690, -264], [652, -22], .22), tSearch + .7, .4, { w: 2.6 });
  note('n-raw', 'Not raw media files!, by hand, under POSTGRESQL.', 'Not raw media files!', 778, 290, tNot - .05, { px: 34, w: 400, dur: .75 });
  ink('a-raw', 'A curved arrow from the note up round the name to Postgres.', [[866, 280], [892, 246], [880, 206], [842, 166]], tNot + .55, .4, { w: 2.6 });
  for (const id of ['n-search', 'n-raw']) out(id, 'typed', 67.65, 67.95);
  for (const id of ['a-search', 'a-raw']) out(id, 'draw', 67.65, 67.9);

  // ── beat 4: the file into storage, its address into Postgres ──
  const tDrop = t('drop'), tInto = t('into', 1), tObj = t('object', 1), tUrl = t('url');
  // wind up (pressed a little), lift, swing over the cup, turn edge-first, drop in on "into"
  key('tile', 'squash', tDrop - .02, 0); key('tile', 'squash', tDrop + .1, .16, 'eout'); key('tile', 'squash', tDrop + .2, -.1, 'eio'); key('tile', 'squash', tDrop + .36, 0, 'eio');
  key('tile', 'at.y', tDrop + .1, 0); key('tile', 'at.y', tDrop + .55, 165, 'eout'); key('tile', 'at.y', tInto - .25, 160); key('tile', 'at.y', tInto + .02, 78, 'ein'); key('tile', 'at.y', tInto + .12, 84, 'eout'); key('tile', 'at.y', tInto + .22, 78, 'ein');
  key('tile', 'at.x', tDrop + .12, TX); key('tile', 'at.x', tInto - .2, ROW.s3 - 2, 'eio');
  key('tile', 'at.z', tDrop + .12, TZ); key('tile', 'at.z', tInto - .2, RZ + 10, 'eio');
  key('tile', 'at.rx', 0, 0); key('tile', 'at.rx', tDrop + .35, 0); key('tile', 'at.rx', tInto - .3, 1.32, 'eio');
  key('tile', 'at.rot', tDrop + .1, .1); key('tile', 'at.rot', tInto - .2, -.06, 'eio');
  hop('s3', tInto + .02, 5);
  // the double line from Postgres's square to the cup's, and the arc round the cup's foot
  const pipe = (id, x0, x1, t0) => { ink(`${id}-a`, 'A double pencil line between two squares (one of two).', [[x0, RZ - 22], [(x0 + x1) / 2, RZ - 23], [x1, RZ - 22]], t0, .3, { w: 2.1, head: 0, col: 'rgba(58,53,48,.8)' }); ink(`${id}-b`, 'A double pencil line between two squares (the other).', [[x0, RZ - 2], [(x0 + x1) / 2, RZ - 1], [x1, RZ - 2]], t0 + .04, .3, { w: 2.1, head: 0, col: 'rgba(58,53,48,.8)' }); };
  pipe('pipe-s3', ROW.pg + SQ / 2 + 2, ROW.s3 - SQ / 2 - 2, tObj);
  const foot = Array.from({ length: 15 }, (_, i) => { const a = .22 * Math.PI + i / 14 * .56 * Math.PI; return [ROW.s3 + Math.cos(a) * 100, RZ + Math.sin(a) * 92]; });
  ink('pipe-s3-foot', 'A pencil arc round the cup\'s foot.', foot, tObj + .25, .35, { w: 2.1, head: 0, col: 'rgba(58,53,48,.8)' });
  // the address flies from the cup to the photos slip and lands on its own address there
  node({ id: 'url-tag', type: 'card', about: 'A small typed tag, /p/99.jpg: the photo\'s address.', at: { x: ROW.s3, y: 128, z: 42, a: 0 }, params: { w: 84, d: 30, lines: [{ text: '/p/99.jpg', font: 'pen', face: 'code', px: 11, x: .5, y: .54 }] } });
  const tl = 71.6;
  key('url-tag', 'at.a', 0, 0); key('url-tag', 'at.a', tl - .01, 0); key('url-tag', 'at.a', tl, 1);
  for (const [tt, x, y, z, e] of [[tl, ROW.s3, 128, 42], [tUrl, 900, 232, 70, 'eout'], [tUrl + .3, 752, 128, 136, 'ein']]) { key('url-tag', 'at.x', tt, x, e); key('url-tag', 'at.y', tt, y, e); key('url-tag', 'at.z', tt, z, e); }
  key('url-tag', 'at.sc', 0, 1); key('url-tag', 'at.sc', tUrl + .2, 1); key('url-tag', 'at.sc', tUrl + .42, .25, 'ein');
  key('url-tag', 'at.a', tUrl + .45, 1); key('url-tag', 'at.a', tUrl + .46, 0);
  key('slip-photos', 'hi', tUrl + .3, 1); key('slip-photos', 'hi', tUrl + .38, 0); key('slip-photos', 'hi', tUrl + .62, 1, 'eout');
  return 'Scene 7 (scripts/ai-app/the-bucket.mjs, comment 36, picture 07): the cup, Beginners miss this!, Amazon S3 and Cloudflare R2 cards; the 5 MB · JPG tile lands away from the database; the slips read on "fast", searchable text & numbers! / Not raw media files!; the tile edge-first into the cup on "into", the double line to the cup, the address flying to the photos slip.';
}
