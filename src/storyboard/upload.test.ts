import assert from 'node:assert/strict';
import test from 'node:test';
import { parseRetentionCsv, retentionRows } from './shorts.ts';
import {
  boardNear, chaptersOnYoutube, cutSpan, cutsOf, isoSeconds, lengthProblem, normalizePieces, piecesOf, spanOnYoutube, toBoard, toYoutube, uploadLength, youtubeId, type UploadPiece,
} from './upload.ts';

// The board runs 600 s; the upload drops its first chapter (0–47.5), a stretch in the middle (300–320), and ends on a
// 20 s end screen made elsewhere.
const PIECES: UploadPiece[] = [{ from: 47.5, to: 300 }, { from: 320, to: 600 }, { extra: 20, label: 'end screen' }];

test('an older setup is one stretch from its offset', () => {
  assert.deepEqual(piecesOf({ offset: 47.5 }, 600), [{ from: 47.5, to: 600 }]);
  assert.deepEqual(piecesOf({ offset: 10, length: 100 }, 600), [{ from: 10, to: 110 }]);
  assert.deepEqual(piecesOf({ offset: 0, pieces: PIECES }, 600), PIECES);
});

test('the two clocks map through the pieces, cuts and footage only on YouTube', () => {
  assert.equal(uploadLength(PIECES), 252.5 + 280 + 20);
  assert.equal(toYoutube(PIECES, 47.5), 0);
  assert.equal(toYoutube(PIECES, 20), null, 'the first chapter was cut');
  assert.equal(toYoutube(PIECES, 310), null, 'the middle stretch was cut');
  assert.equal(toYoutube(PIECES, 320), 252.5);
  assert.equal(toBoard(PIECES, 252.5), 320);
  assert.equal(toBoard(PIECES, 540), null, 'the end screen has no board');
  assert.equal(boardNear(PIECES, 540), 600, 'where the board left off');
  assert.deepEqual(cutsOf(PIECES, 600), [{ from: 0, to: 47.5 }, { from: 300, to: 320 }]);
  assert.deepEqual(spanOnYoutube(PIECES, 290, 330), [{ start: 242.5, end: 252.5 }, { start: 252.5, end: 262.5 }]);
});

test('cutting a span splits the piece that plays it', () => {
  assert.deepEqual(cutSpan([{ from: 0, to: 600 }], 0, 47.5), [{ from: 47.5, to: 600 }]);
  assert.deepEqual(cutSpan([{ from: 0, to: 600 }], 300, 320), [{ from: 0, to: 300 }, { from: 320, to: 600 }]);
});

test('retention points land on the board after the edits', () => {
  const csv = `Video position (%),Absolute audience retention (%)\n${Array.from({ length: 100 }, (_, i) => `${i},${100 - i / 2}`).join('\n')}\n`;
  const rows = retentionRows(parseRetentionCsv(csv, 'All.csv'), PIECES);
  assert.equal(rows[0].yt, 0);
  assert.equal(rows[0].from, 47.5);
  const across = rows.find(r => r.yt < 252.5 && r.yt + 5.525 > 252.5)!;
  assert.equal(across.to, 300, 'a point across the cut ends where its piece does');
  assert.ok(rows[99].off, 'the last point plays the end screen');
});

test('chapters move to where they play on YouTube; a chapter cut whole is left out', () => {
  const chapters = [{ id: 'a', start: 0, title: 'Intro' }, { id: 'b', start: 47.5, title: 'Two' }, { id: 'c', start: 300, title: 'Three' }, { id: 'd', start: 310, title: 'Four' }];
  const moved = chaptersOnYoutube(chapters, PIECES, 600);
  assert.deepEqual(moved.map(c => [c.id, c.start]), [['b', 0], ['d', 252.5]], 'Intro and Three were cut; Four starts where its kept part plays');
});

test('pieces are checked as sent, and the length is checked against YouTube', () => {
  assert.throws(() => normalizePieces([], 600));
  assert.throws(() => normalizePieces([{ extra: 10 }], 600), /stretch of the board/);
  assert.deepEqual(normalizePieces([{ from: -3, to: 700 }, { extra: 5, label: '  sponsor  ' }], 600), [{ from: 0, to: 600 }, { extra: 5, label: 'sponsor' }]);
  assert.equal(lengthProblem(PIECES, 552), '');
  assert.match(lengthProblem(PIECES, 600), /47\.5 s shorter/);
});

test('video ids from every kind of link', () => {
  for (const s of ['dQw4w9WgXcQ', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3s', 'youtu.be/dQw4w9WgXcQ', 'https://youtube.com/shorts/dQw4w9WgXcQ?feature=share', 'https://studio.youtube.com/video/dQw4w9WgXcQ/analytics/tab-overview'])
    assert.equal(youtubeId(s), 'dQw4w9WgXcQ', s);
  assert.equal(youtubeId('https://example.com/watch?v=dQw4w9WgXcQ'), null);
  assert.equal(isoSeconds('PT1H2M3S'), 3723);
  assert.equal(isoSeconds('PT59S'), 59);
});
