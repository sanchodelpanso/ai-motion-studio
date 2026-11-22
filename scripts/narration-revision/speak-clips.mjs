// Speak some of a board's sentences (the app's voice job: aligns the words, lays the scenes out again) and read their pace; a take that
// runs faster than --max syllables a second is spoken again (takes vary ±10%), up to --tries times.
//   node scripts/narration-revision/speak-clips.mjs <board> <clip id>… [--max 4.75] [--tries 6]
const API = process.env.API ?? 'http://127.0.0.1:5845';
const args = process.argv.slice(2), flag = (n, d) => { const i = args.indexOf(n); return i >= 0 ? Number(args[i + 1]) : d; };
const MAX = flag('--max', 4.75), TRIES = flag('--tries', 6);
const board = args[0], ids = args.filter(a => a.includes('__'));
if (!board || !ids.length) { console.log('node speak-clips.mjs <board> <scene__part>… [--max 4.75] [--tries 6]'); process.exit(0); }
const call = async (p, body) => { const r = await fetch(API + p, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json' }, ...(body && { body: JSON.stringify(body) }) }); const t = await r.text(); if (!r.ok) throw new Error(`${p}: ${r.status} ${t.slice(0, 400)}`); return JSON.parse(t); };
const syl = w => { w = w.toLowerCase().replace(/[^a-z']/g, ''); if (!w) return 0; let n = (w.match(/[aeiouy]+/g) ?? []).length; if (w.endsWith('e') && !/(le|ee|ye)$/.test(w) && n > 1) n--; if (w.endsWith('es') && n > 1 && !/(ses|zes|ces|ges|xes|ches|shes)$/.test(w)) n--; if (w.endsWith('ed') && n > 1 && !/(ted|ded)$/.test(w)) n--; return Math.max(1, n); };
const run = async body => {
  await call('/api/voice/generate', { board, ...body });
  for (;;) { await new Promise(r => setTimeout(r, 2000)); const st = await call(`/api/voice/status?board=${board}`); if (!st.job) { if (st.last?.error) throw new Error(st.last.error); return st; } }
};
const pace = (st, id) => { const c = st.manifest.clips.find(x => x.id === id); return { seconds: c.seconds, pace: c.text.split(/\s+/).reduce((n, w) => n + syl(w), 0) / c.seconds, text: c.text }; };

let st = await run({ only: ids });
const left = new Set(ids);
for (let attempt = 1; attempt <= TRIES && left.size; attempt++) {
  for (const id of [...left]) {
    const p = pace(st, id);
    console.log(`${attempt}: ${id.padEnd(30)} ${p.seconds.toFixed(2).padStart(6)} s  ${p.pace.toFixed(2)} syll/s${p.pace <= MAX ? '' : '  (fast)'}`);
    if (p.pace <= MAX) left.delete(id);
  }
  if (left.size && attempt < TRIES) st = await run({ newTake: [...left] });
}
if (left.size) console.log(`still fast after ${TRIES} takes (the last stays): ${[...left].join(', ')}`);
console.log('video', (await call(`/api/storyboards/${board}`)).duration);
