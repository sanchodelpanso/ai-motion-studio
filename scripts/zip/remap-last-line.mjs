// Two takes carried onto a re-voiced last line: times before the line stay, times inside it follow its words, the rest shifts.
import { readFileSync, writeFileSync } from 'node:fs';
const ROOT = '/Users/osalivonenko/Desktop/ai-motion-studio', BK = `${ROOT}/renders/backups/zip-before-voice-fix-2026-12-07`, dry = process.argv.includes('--dry');
const words = (dir, boardFile, sceneId, part) => {
  const doc = JSON.parse(readFileSync(boardFile, 'utf8')), sc = doc.scenes.find(s => s.id === sceneId), man = JSON.parse(readFileSync(`${dir}/manifest.json`, 'utf8'));
  const c = man.clips.find(c => c.id === `${sceneId}__${part}`), a = JSON.parse(readFileSync(`${dir}/clip-${c.id}.align.json`, 'utf8')), out = [];
  let t0 = null; a.characters.forEach((ch, i) => { if (/\s/.test(ch)) { t0 = null; return; } if (t0 === null) { t0 = a.starts[i]; out.push(c.start - sc.start + t0); } });
  const last = c.start - sc.start + a.ends[a.ends.length - 1];
  return { L: +(sc.end - sc.start).toFixed(3), starts: out, last };
};
for (const [scene, part] of [['hamlet', 'p0604'], ['layers', 'p1406']]) {
  const o = words(`${BK}/voice`, `${BK}/board.json`, scene, part), n = words(`${ROOT}/renders/voice/how-zip-works`, `${ROOT}/storyboards/how-zip-works.json`, scene, part);
  if (o.starts.length !== n.starts.length) throw new Error(`${scene}: ${o.starts.length} words before, ${n.starts.length} now`);
  const xs = [0, ...o.starts, o.last, o.L], ys = [0, ...n.starts, n.last, n.L];
  const map = (t) => { for (let i = 1; i < xs.length; i++) if (t <= xs[i] + 1e-9) { const d = xs[i] - xs[i - 1]; return d <= 0 ? ys[i] : ys[i - 1] + (ys[i] - ys[i - 1]) * (t - xs[i - 1]) / d; } return ys.at(-1); };
  const dir = `${ROOT}/storyboards/motion/how-zip-works/takes/${scene}@zip`, take = JSON.parse(readFileSync(`${dir}/take.json`, 'utf8'));
  const lines = readFileSync(`${dir}/clips.jsonl`, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
  let moved = 0, worst = 0;
  for (const c of lines) {
    if (c.verb !== 'keys' || c.start?.at !== 0 || Math.abs(c.length - o.L) > .002) throw new Error(`${scene}: clip ${c.id} is not a whole-take keys clip (length ${c.length}, start ${JSON.stringify(c.start)})`);
    c.keys = c.keys.map(([f, v, e]) => { const t = f * o.L, t2 = map(t); if (Math.abs(t2 - t) > .01) { moved++; worst = Math.max(worst, Math.abs(t2 - t)); } const f2 = Math.min(1, +(t2 / n.L).toFixed(6)); return e ? [f2, v, e] : [f2, v]; });
    c.length = n.L;
  }
  if (take.focus) take.focus = take.focus.map(f => ({ ...f, at: f.at.map(t => +map(t).toFixed(3)) }));
  console.log(`${scene}: ${o.L} → ${n.L} s (take said ${take.length}); ${lines.length} clips, ${moved} keys moved, the furthest ${worst.toFixed(2)} s`);
  take.length = n.L;
  if (!dry) { writeFileSync(`${dir}/clips.jsonl`, lines.map(l => JSON.stringify(l)).join('\n') + '\n'); writeFileSync(`${dir}/take.json`, JSON.stringify(take, null, 1) + '\n'); }
}
