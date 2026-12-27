// stage-60/timeline.json: the words of the 60-second cut (board active-recall-60) on its own clock. Its spoken scenes are
// the long board's, so each one's words are ../stage/timeline.json's, moved to where the scene starts on this board;
// a scene said anew for the cut (the stat) takes its words from its own clip's alignment.
//     node showcases/videos/active-recall/stage-60/make-timeline.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const HERE = path.dirname(new URL(import.meta.url).pathname), ROOT = path.resolve(HERE, '../../../..');
const board = JSON.parse(readFileSync(path.join(ROOT, 'storyboards/active-recall-60.json'), 'utf8'));
const long = JSON.parse(readFileSync(path.join(HERE, '../stage/timeline.json'), 'utf8'));
const r3 = v => Math.round(v * 1000) / 1000;
// a scene said anew for the cut (its line differs from the long board's) takes its words from its own clips
const VOICE = path.join(ROOT, 'renders/voice/active-recall-60'), longBoard = JSON.parse(readFileSync(path.join(ROOT, 'storyboards/active-recall.json'), 'utf8'));
function own(s) {
  const old = longBoard.scenes.find(x => x.id === s.id);
  if (!s.voiceTiming || (old && JSON.stringify(old.narration) === JSON.stringify(s.narration))) return null;
  const words = [];
  for (const part of s.voiceTiming.parts) {
    const f = path.join(VOICE, `clip-${s.id}__${part.id}.align.json`); let al; try { al = JSON.parse(readFileSync(f, 'utf8')); } catch { continue; }
    let cur = null;
    al.characters.forEach((ch, i) => {
      if (/\s/.test(ch)) { if (cur) words.push(cur); cur = null; return; }
      if (!cur) cur = ['', s.start + part.start + al.starts[i], 0];
      cur[0] += ch; cur[2] = s.start + part.start + al.ends[i];
    });
    if (cur) words.push(cur);
  }
  return words.map(([w, a, b]) => [w.replace(/^[^A-Za-z0-9']+|[^A-Za-z0-9']+$/g, ''), r3(a), r3(b)]);
}
const scenes = board.scenes.map(s => {
  const mine = own(s); if (mine) return { id: s.id, start: s.start, end: s.end, words: mine };
  const from = long.scenes.find(x => x.id === s.id), d = from ? s.start - from.start : 0;
  return { id: s.id, start: s.start, end: s.end, words: from ? from.words.map(([w, a, b]) => [w, r3(a + d), r3(b + d)]) : [] };
});
writeFileSync(path.join(HERE, 'timeline.json'), JSON.stringify({ source: 'voice', voice: long.voice, duration: board.duration, scenes }));
console.log(scenes.map(s => `${s.id} ${s.start}–${s.end} (${s.words.length} words)`).join('\n'));
