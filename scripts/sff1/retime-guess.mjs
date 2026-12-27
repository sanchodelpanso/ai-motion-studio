// SC 01 (guess@sff) is board-owned: restaged by hand on the kit, with its own twocharts / coin / coinodds, so it is never rewritten from
// takes/v3-01-guess.mjs. When its narration is re-spoken, this carries every key of the take as it stood before (a backup folder: board.json,
// voice/, takes/) onto the new voice: each key keeps its distance from the nearest anchor word, and the anchors are paired old word → new word here.
// It writes the backup's clips whole, so it also brings back whatever the take has dropped since that backup (the HEADS / TAILS labels the
// creator's notes removed): use it with a backup made right before the voice change, and run scripts/sff1/guess-notes.mjs after it.
//   node --import tsx scripts/sff1/retime-guess.mjs <backup folder>          dry run: the keys, before → after
//   node --import tsx scripts/sff1/retime-guess.mjs <backup folder> apply    write the take and play it
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { BOARD, ROOT, voiceWords } from './kit.mjs';
import { readGraph, writeGraph } from '../../tools/motion/project-files.ts';

const [backup, mode] = process.argv.slice(2);
if (!backup || !existsSync(path.join(backup, 'board.json'))) { console.log('node --import tsx scripts/sff1/retime-guess.mjs <backup folder> [apply]'); process.exit(1); }
const API = process.env.API ?? 'http://127.0.0.1:5845', KEY = 'guess@sff', SCENE = 'guess';

/** The scene's words as they were spoken in the backup: {part, said, t, e}. */
function wordsBefore() {
  const doc = JSON.parse(readFileSync(path.join(backup, 'board.json'), 'utf8')), scene = doc.scenes.find(s => s.id === SCENE);
  const dir = path.join(backup, 'voice'), man = JSON.parse(readFileSync(path.join(dir, 'manifest.json'), 'utf8')), out = [];
  for (const c of man.clips.filter(c => c.id.startsWith(`${SCENE}__`))) {
    const a = JSON.parse(readFileSync(path.join(dir, `clip-${c.id}.align.json`), 'utf8'));
    let word = '', t0 = null, t1 = 0;
    const flush = () => { const said = word.toLowerCase().replace(/[^a-z0-9'’-]+/g, ''); if (said) out.push({ part: c.id.split('__')[1], said, t: +(c.start - scene.start + t0).toFixed(3), e: +(c.start - scene.start + t1).toFixed(3) }); word = ''; t0 = null; };
    a.characters.forEach((ch, i) => { if (/\s/.test(ch)) { flush(); return; } if (t0 === null) t0 = a.starts[i]; word += ch; t1 = a.ends[i]; });
    flush();
  }
  return { words: out, L: +(scene.end - scene.start).toFixed(3) };
}
const doc = JSON.parse(readFileSync(path.join(ROOT, 'storyboards', `${BOARD}.json`), 'utf8')), scene = doc.scenes.find(s => s.id === SCENE);
const now = { words: voiceWords(scene), L: +(scene.end - scene.start).toFixed(3) }, was = wordsBefore();
const at = (set, word, nth, part, end) => { let seen = 0; const w = set.words.find(x => x.said === word && x.part === part && seen++ === nth); if (!w) throw new Error(`"${word}" is not in ${part}: ${set.words.filter(x => x.part === part).map(x => x.said).join(' ')}`); return end ? w.e : w.t; };

// [what moves there, the word before, the word now]: {w, p, n?, end?}
const PAIRS = [
  ['the coin comes in', { w: 'coin', p: 'p0101' }, { w: 'coin', p: 'p0101' }],
  ['heads', { w: 'heads', p: 'p0101' }, { w: 'heads', p: 'p0101' }],
  ['tails', { w: 'tails', p: 'p0101' }, { w: 'tails', p: 'p0101' }],
  ['the coin leaves', { w: 'which', p: 'p0102' }, { w: 'which', p: 'p0102' }],
  ['the question marks', { w: 'market', p: 'p0102' }, { w: 'real', p: 'p0102' }],
  ['the answer', { w: 'right', p: 'p0102' }, { w: 'right', p: 'p0102' }],
  ['the coin\'s line over the market\'s', { w: 'coin', p: 'p0105' }, { w: 'mimics', p: 'p0105' }],
  ['the overlay leaves; the block glides up', { w: 'test', p: 'p0105' }, { w: 'testable', p: 'p0105' }],
  ['the odds slip', { w: 'predictions', p: 'p0105' }, { w: 'strict', p: 'p0105' }],
  ['its first row', { w: 'how', p: 'p0105' }, { w: 'how', p: 'p0105' }],
  ['its second row', { w: 'size', p: 'p0105' }, { w: 'big', p: 'p0105' }],
  ['its third row', { w: 'day', p: 'p0105' }, { w: 'should', p: 'p0105' }],
  ['the coin side steps back', { w: 'one', p: 'p0106' }, { w: 'one', p: 'p0106' }],
  ['the Monday card', { w: 'monday', p: 'p0106' }, { w: 'test', p: 'p0106' }],   // the card is not left blank: it comes on "test it against"
  ['−22.6% IN ONE DAY', { w: 'lost', p: 'p0106' }, { w: 'single', p: 'p0106' }],
  ['the sting', { w: 'value', p: 'p0106', end: true }, { w: 'value', p: 'p0106', end: true }],
];
const anchors = [{ why: 'the start', a: 0, b: 0 }, ...PAIRS.map(([why, o, n]) => ({ why, a: at(was, o.w, o.n ?? 0, o.p, o.end), b: at(now, n.w, n.n ?? 0, n.p, n.end) })), { why: 'the end', a: was.L, b: now.L }];
const warp = (t) => { let best = anchors[0]; for (const x of anchors) if (Math.abs(t - x.a) < Math.abs(t - best.a)) best = x; return Math.max(0, Math.min(now.L, +(best.b + (t - best.a)).toFixed(3))); };

const DIR = path.join(ROOT, 'storyboards/motion');
// the take as it stood on the old voice: read from the backup's copy of the take folder
const old = (() => { const t = JSON.parse(readFileSync(path.join(backup, 'takes', KEY, 'take.json'), 'utf8')); const clips = readFileSync(path.join(backup, 'takes', KEY, 'clips.jsonl'), 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)); return { ...t, clips }; })();
if (Math.abs(old.length - was.L) > .01) throw new Error(`the backup's take runs ${old.length} s, its scene ${was.L} s`);
const clips = old.clips.map(c => {
  if (c.verb !== 'keys' || c.start?.at !== 0 || Math.abs(c.length - old.length) > .01) throw new Error(`clip ${c.id} is not a whole-take keys clip`);
  let last = 0;
  const keys = c.keys.map(([f, v, e]) => { const t = Math.max(last, warp(f * old.length)); last = t; const g = Math.min(1, +(t / now.L).toFixed(6)); return e ? [g, v, e] : [g, v]; });
  if (mode !== 'apply') console.log(`${c.id.padEnd(22)} ${c.keys.map(k => (k[0] * old.length).toFixed(2)).join(' ')}  →  ${keys.map(k => (k[0] * now.L).toFixed(2)).join(' ')}`);
  return { ...c, keys, length: now.L };
});
const focus = (old.focus ?? []).map(f => ({ ...f, at: [warp(f.at[0]), warp(f.at[1])] })).filter(f => f.at[1] > f.at[0]);
console.log(anchors.map(x => `${x.a.toFixed(2).padStart(6)} → ${x.b.toFixed(2).padStart(6)}  ${x.why}`).join('\n'));
console.log(`${KEY}: ${old.length} s → ${now.L} s, ${clips.length} clips`);
if (mode === 'apply') {
  const motion = readGraph(DIR, BOARD), cur = motion.sequences[KEY];
  motion.sequences[KEY] = { ...cur, length: now.L, clips, ...(focus.length && { focus }), made: { ...cur.made, at: Date.now(), notes: `${String(cur.made?.notes ?? '').replace(/ Re-timed onto .*$/, '')} Re-timed onto the v3.2 narration (scripts/sff1/retime-guess.mjs).` } };
  writeGraph(DIR, BOARD, motion);
  const r = await fetch(`${API}/api/storyboards/${BOARD}/motion/play`, { method: 'POST', headers: { 'content-type': 'application/json', origin: API }, body: JSON.stringify({ scene: SCENE, key: KEY }) });
  console.log('written; plays:', r.status);
}
