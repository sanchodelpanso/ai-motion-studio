// Voices the sorting board (VoiceStudio, the board's voice settings) and waits until every scene has its word times.
//   node scripts/sorting/voice.mjs [clip ids…]   (no ids: the whole board)
import { readFileSync } from 'node:fs';
const API = process.env.API ?? 'http://127.0.0.1:5845', ID = 'every-sorting-algorithm-raced', only = process.argv.slice(2);
const call = async (p, body) => { const r = await fetch(API + p, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json' }, ...(body && { body: JSON.stringify(body) }) }); const t = await r.text(); if (!r.ok) throw new Error(`${p}: ${r.status} ${t.slice(0, 400)}`); return JSON.parse(t); };
console.log(JSON.stringify(await call('/api/voice/generate', { board: ID, ...(only.length && { only }) })).slice(0, 300));
const t0 = Date.now();
for (;;) {
  await new Promise(ok => setTimeout(ok, 5000));
  const st = await call(`/api/voice/status?board=${ID}`);
  const job = st.job ?? st.jobs?.[0] ?? st;
  const doc = JSON.parse(readFileSync(new URL(`../../storyboards/${ID}.json`, import.meta.url), 'utf8'));
  const timed = doc.scenes.every(s => s.voiceTiming);
  console.log(`${Math.round((Date.now() - t0) / 1000)} s · ${JSON.stringify(job).slice(0, 160)} · timed ${timed}`);
  if (timed && !/running|queued|speaking|align/i.test(JSON.stringify(job.state ?? job.status ?? ''))) break;
  if (Date.now() - t0 > 15 * 60_000) throw new Error('the voice job took more than 15 minutes');
}
