import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { formatTimecode, numberWords, parseTimecode, parseVoiceScript, pickClips, speakable, wordsPerMinute } from './script.ts';
import { subtitleCues, toSrt } from './subtitles.ts';

const arrays = readFileSync(new URL('../../narration/arrays-voiceover-tts.txt', import.meta.url), 'utf8');
const timestamped = readFileSync(new URL('../../narration/arrays-narration-timestamped.txt', import.meta.url), 'utf8');

test('timecodes read minutes, seconds and tenths', () => {
  assert.equal(parseTimecode('03:54.0'), 234);
  assert.equal(parseTimecode('04:07.9'), 247.9);
  assert.equal(parseTimecode('8:00'), 480);
  assert.equal(parseTimecode('1:02:03'), 3723);
  assert.throws(() => parseTimecode('4m'), /not a timecode/);
  assert.equal(formatTimecode(247.9), '04:07.9');
});

test('the arrays voice-over parses into 21 clips, split around the hero pauses', () => {
  const script = parseVoiceScript(arrays, 480);
  assert.equal(script.title, 'ARRAYS: EPISODE 1 · VOICEOVER TEXT FOR TTS');
  assert.equal(script.clips.length, 21);
  const [first] = script.clips, a = script.clips.find(c => c.id === '12a')!, b = script.clips.find(c => c.id === '12b')!;
  assert.deepEqual({ id: first.id, title: first.title, start: first.start, slot: first.slot }, { id: '01', title: 'Cold open', start: 0, slot: 16 });
  assert.match(first.text, /^Every photo on your phone .* in line\?$/);
  assert.equal(a.slot, 13.9);
  assert.equal(b.start, 247.9);
  assert.equal(script.clips.at(-1)!.slot, 14);
  assert.match(script.clips.find(c => c.id === '04')!.text, /Address one thousand sixteen\./);
});

test('without a runtime the last clip has no slot; a "Runtime" header line supplies one', () => {
  assert.equal(parseVoiceScript(arrays).clips.at(-1)!.slot, undefined);
  const withHeader = parseVoiceScript(`EP\nRuntime 0:20\n--- CLIP 1 · A · starts at 00:00.0 ---\nHello.\n--- CLIP 2 · B · starts at 00:12.5 ---\nBye.`);
  assert.deepEqual(withHeader.clips.map(c => c.slot), [12.5, 7.5]);
});

test('broken scripts are refused with the reason', () => {
  assert.throws(() => parseVoiceScript('Just text'), /No clips found/);
  assert.throws(() => parseVoiceScript('SCENE 01 · A   00:00.0 – 00:05.0\nno timed lines'), /no timed lines/);
  assert.throws(() => parseVoiceScript('--- CLIP 1 · A · starts at 00:05.0 ---\nx\n--- CLIP 2 · B · starts at 00:02.0 ---\ny'), /not after clip 1/);
  assert.throws(() => parseVoiceScript('--- CLIP 1 · A · starts at 00:00.0 ---\n--- CLIP 2 · B · starts at 00:02.0 ---\ny'), /Clip 1 has no text/);
  assert.throws(() => parseVoiceScript('--- CLIP 1 · A · starts at 00:00.0 ---\nx\n--- CLIP 1 · B · starts at 00:02.0 ---\ny'), /appears twice/);
  assert.throws(() => parseVoiceScript('--- CLIP 1 · A · starts at 00:05.0 ---\nx', 4), /ends before the last clip/);
});

test('clips are picked by id, with or without the leading zero', () => {
  const { clips } = parseVoiceScript(arrays);
  assert.deepEqual(pickClips(clips, ['3', '12B', '16']).map(c => c.id), ['03', '12b', '16']);
  assert.throws(() => pickClips(clips, ['21']), /No clip 21/);
  assert.equal(wordsPerMinute('one two three', 1.5), 120);
});

test('the timestamped script becomes the same clips, split at the hero pauses, with its runtime', () => {
  const clips = parseVoiceScript(arrays).clips, script = parseVoiceScript(timestamped);
  assert.equal(script.format, 'timestamped');
  assert.equal(script.runtime, 480);
  assert.deepEqual(script.clips.map(c => [c.id, c.start]), clips.map(c => [c.id, c.start]));
  const [first] = script.clips, b = script.clips.find(c => c.id === '12b')!;
  assert.equal(first.title, 'Cold open');
  assert.equal(first.text, 'Every photo on your phone is made of tiny dots of color. Zoom in far enough, and each dot is just a number. Millions of numbers, in perfect order. So how does a computer keep all of them in line?');
  assert.equal(b.text, 'Reading any item? Still one instant jump. Reshaping the array? That\'s where the cost lives.');
  assert.equal(script.clips.find(c => c.id === '07')!.slot, 16);
});

test('long numbers are spoken as quantities, the rest are left to the model', () => {
  assert.equal(numberWords(1016), 'one thousand sixteen');
  assert.equal(numberWords(5_000_000), 'five million');
  assert.equal(numberWords(1_234_567), 'one million two hundred thirty-four thousand five hundred sixty-seven');
  assert.equal(speakable('at address 1000, plus 4 times 4. Address 1016. Then 1,024 and 3.14 and 12.'), 'at address one thousand, plus 4 times 4. Address one thousand sixteen. Then one thousand twenty-four and 3.14 and 12.');
  assert.equal(speakable('Address 1016.', { numbers: false }), 'Address 1016.');
  assert.equal(speakable('Claude played Pokémon live.', { numbers: false }), 'Claude played Pokemon live.');
});

test('subtitles split each clip into sentences over its spoken length, clipped to the range', () => {
  const cues = subtitleCues([{ start: 10, seconds: 4, text: 'One two. Three four five six.' }]);
  assert.deepEqual(cues.map(c => c.text), ['One two.', 'Three four five six.']);
  assert.equal(cues[0].start, 10);
  assert.equal(cues[1].end, 14);
  const ranged = subtitleCues([{ start: 10, seconds: 4, text: 'One two. Three four five six.' }], 12, 13);
  assert.deepEqual(ranged.map(c => [c.start, c.end]), [[0, 1]]);
  assert.match(toSrt(cues), /^1\n00:00:10,000 --> 00:00:11,143\nOne two\.\n/);
  const long = subtitleCues([{ start: 0, seconds: 10, text: 'So instead of squeezing whole names onto the shelf, each slot holds a small, identical ticket that says where the name is really kept.' }]);
  assert.ok(long.length > 1 && long.every(c => c.text.length <= 90));
  // With the words where the cut plays them (a pause shortened between the sentences), each line runs from its first
  // word to its last; words that do not match the text one to one are not used.
  const words = [[10, 10.4], [10.5, 10.9], [11.2, 11.5], [11.6, 11.8], [11.9, 12.2], [12.3, 12.9]].map(([start, end]) => ({ start, end }));
  assert.deepEqual(subtitleCues([{ start: 10, seconds: 3, text: 'One two. Three four five six.', words }]).map(c => [c.start, c.end]), [[10, 10.9], [11.2, 12.9]]);
  assert.deepEqual(subtitleCues([{ start: 10, seconds: 3, text: 'One two. Three four five six.', words: words.slice(1) }]).map(c => c.start), [10, 10.857]);
});
