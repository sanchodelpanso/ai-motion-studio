// stage/timeline.json: every spoken word with its time on the video's clock, which the stage keys its events to
// (T(scene, word, nth)). From the real voice when renders/voice/month-of-content has clips and alignments, else an
// estimate at the studio's median pace (4.05 syllables a second), so the stage can be built before the voice exists.
//     node showcases/videos/month-of-content/stage/make-timeline.mjs [--estimate]
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const ROOT = path.resolve(HERE, '../../../..');
const narration = JSON.parse(readFileSync(path.join(HERE, 'narration.json'), 'utf8'));
const VOICE = path.join(ROOT, 'renders/voice', narration.board);
const SPS = 4.05, GAP = 0.45, TAIL = 0.9;
const r3 = v => Math.round(v * 1000) / 1000;

function syllables(word) {
  const w = word.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (/^\d+$/.test(w)) return { '3': 1, '10': 1, '1': 1, '11': 3, '4': 1, '24': 4, '30': 2, '40': 2, '2': 1, '12': 1, '28': 3 }[w] ?? w.length;
  let k = (w.match(/[aeiouy]+/g) ?? []).length;
  if (w.endsWith('e') && k > 1 && !/(le|ee)$/.test(w)) k--;
  return Math.max(1, k);
}

function estimate() {
  let t = 0;
  const scenes = narration.scenes.map(s => {
    const start = t, words = [];
    s.parts.forEach((p, j) => {
      if (j) t += GAP;
      for (const w of p.say.split(/\s+/).filter(Boolean)) {
        const d = syllables(w) / SPS + (/[.,:;!?]$/.test(w) ? 0.18 : 0);
        words.push([w, r3(t), r3(t + d - (/[.,:;!?]$/.test(w) ? 0.18 : 0))]);
        t += d;
      }
    });
    t += TAIL;
    return { id: s.id, start: r3(start), end: r3(t), words };
  });
  return { source: 'estimate', duration: r3(t), scenes };
}

function fromVoice() {
  const man = JSON.parse(readFileSync(path.join(VOICE, 'manifest.json'), 'utf8'));
  const board = JSON.parse(readFileSync(path.join(ROOT, 'storyboards', `${narration.board}.json`), 'utf8'));
  const byId = new Map(man.clips.map(c => [c.id, c]));
  const scenes = narration.scenes.map(s => {
    const bs = board.scenes.find(b => b.id === s.id);
    const words = [];
    for (const p of s.parts) {
      const clip = byId.get(`${s.id}__${p.id}`);
      if (!clip) throw new Error(`no clip for ${s.id}__${p.id}`);
      const al = JSON.parse(readFileSync(path.join(VOICE, clip.file.replace(/\.wav$/, '.align.json')), 'utf8'));
      const chars = al.characters.join('');
      let i = 0;
      for (const m of chars.matchAll(/\S+/g)) {
        const a = m.index, b = m.index + m[0].length - 1;
        words.push([m[0], r3(clip.start + al.starts[a]), r3(clip.start + al.ends[b])]);
        i++;
      }
    }
    return { id: s.id, start: r3(bs.start), end: r3(bs.end), words };
  });
  return { source: 'voice', voice: man.clips[0]?.voice, duration: r3(Math.max(...scenes.map(s => s.end))), scenes };
}

const useVoice = !process.argv.includes('--estimate') && existsSync(path.join(VOICE, 'manifest.json'));
const tl = useVoice ? fromVoice() : estimate();
writeFileSync(path.join(HERE, 'timeline.json'), JSON.stringify(tl) + '\n');
console.log(`timeline.json from ${tl.source}: ${tl.scenes.length} scenes, ${tl.duration} s`);
for (const s of tl.scenes) console.log(`  ${s.id.padEnd(13)} ${s.start.toFixed(2).padStart(7)} → ${s.end.toFixed(2).padStart(7)}  ${s.words.length} words`);
