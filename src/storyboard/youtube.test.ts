import assert from 'node:assert/strict';
import test from 'node:test';
import { chapterProblems, cleanHashtag, fullDescription, normalizeYoutube, youtubeChapters, youtubeTime } from './youtube.ts';

const doc = {
  chapters: [{ id: 'a', name: 'A', title: 'The day' }, { id: 'empty', name: 'E', title: 'No scenes' }, { id: 'b', name: 'B', title: 'The engine' }, { id: 'c', name: 'C', title: 'The end' }],
  scenes: [{ chapter: 'a', start: 0.4 }, { chapter: 'a', start: 33 }, { chapter: 'b', start: 65.9 }, { chapter: 'c', start: 3725 }],
} as unknown as Parameters<typeof youtubeChapters>[0];

test('timestamps read as YouTube reads them', () => {
  assert.equal(youtubeTime(0), '0:00');
  assert.equal(youtubeTime(65.9), '1:05');
  assert.equal(youtubeTime(3725), '1:02:05');
});

test('chapters start where their first scene does, the first at 0:00, chapters without scenes left out', () => {
  assert.deepEqual(youtubeChapters(doc), [{ id: 'a', start: 0, title: 'The day' }, { id: 'b', start: 65.9, title: 'The engine' }, { id: 'c', start: 3725, title: 'The end' }]);
  // Titles are given per board chapter, so the empty one's slot is skipped with it.
  assert.deepEqual(youtubeChapters(doc, ['Day one', 'unused', '', 'Close']).map(c => c.title), ['Day one', 'The engine', 'Close']);
});

test('chapters YouTube would not show are said why', () => {
  assert.deepEqual(chapterProblems(youtubeChapters(doc), 3730), ['"The end" runs 5 s; YouTube needs 10 s or more.']);
  assert.equal(chapterProblems(youtubeChapters(doc).slice(0, 2), 100).length, 1);
});

test('hashtags are one word with one #', () => {
  assert.equal(cleanHashtag('#Large Language Models'), '#LargeLanguageModels');
  assert.equal(cleanHashtag('##AI'), '#AI');
  assert.equal(cleanHashtag('DeepSeek-R1'), '#DeepSeekR1');
  assert.equal(cleanHashtag('#'), '');
});

test('a reply becomes metadata: chapter titles only when there is one per chapter', () => {
  const r = normalizeYoutube({ titles: ['"How did one free model erase 600 billion?"', 'x', 'How did one free model erase 600 billion?'], description: 'Line one\r\n\n\n\nLine two', chapters: ['0:00 - The day', 'Engine'], hashtags: ['AI', '#ai', 'deep seek'] }, 2);
  assert.deepEqual(r.titles, ['How did one free model erase 600 billion?']);
  assert.equal(r.description, 'Line one\n\nLine two');
  assert.deepEqual(r.chapters, ['The day', 'Engine']);
  assert.deepEqual(r.hashtags, ['#AI', '#DeepSeek']);
  assert.deepEqual(normalizeYoutube({ chapters: ['One'] }, 2).chapters, []);
});

test('the full description is the text, the chapters, then the hashtags', () => {
  assert.equal(fullDescription('Hook.', youtubeChapters(doc).slice(0, 2), ['#AI', '#LLM']), 'Hook.\n\n0:00 The day\n1:05 The engine\n\n#AI #LLM');
  assert.equal(fullDescription('Hook.', [], []), 'Hook.');
});
