// The other three openings of the creator's script (options B, C, D) as dubs of the board, to hear in the animatic's voice
// menu: every sentence of the board is the board's own audio (hard links), except the opening's own, spoken in the board's voice.
//   node opening-dubs.mjs [--clean]      (--clean: take the old voice-direction dubs out of the board first)
import { link, mkdir, readFile, rm, writeFile, copyFile } from 'node:fs/promises';
import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '../..'), API = 'http://127.0.0.1:5845', board = 'every-programming-language-explained-v3';
const call = async (p, body, method = body === undefined ? 'GET' : 'POST') => { const r = await fetch(API + p, { method, headers: { 'content-type': 'application/json' }, ...(body !== undefined && { body: JSON.stringify(body) }) }); const t = await r.text(); if (!r.ok) throw new Error(`${method} ${p}: ${r.status} ${t.slice(0, 400)}`); return t ? JSON.parse(t) : null; };
const options = JSON.parse(await readFile(path.join(import.meta.dirname, 'options.json'), 'utf8'));
const sentences = (k, n) => options[k].filter(s => s.scene === n).map(s => s.text);
// where each option's new sentences sit on the board's own slots (the board is option A); slots the option has no sentence for are
// silent. The pictures are timed to the board's sentences, so an option's sentence goes where the picture it talks about is: C's and
// D's opening sentence on "And yet…" (where the phone stands up and opens), B's long sentence cut by clause over the Swift, C and
// assembly slots (the words are B's, only spoken in four pieces).
const B2 = sentences('B', 2)[1], [bHead, bRest] = B2.split('—');
const bPieces = [bHead + ':', ...bRest.split(/,\s+(?=C and|assembly)/).map((x, i) => i === 0 ? x : x)];
const OPT = {
  B: { id: 'en-openb', label: 'Opening B: Pause for a second…',
    set: { 'the-tap__p0101': sentences('B', 1)[0], 'seven-languages__p0206': sentences('B', 2)[0], 'seven-languages__p0201': bPieces[0], 'seven-languages__p0202': bPieces[1] + ',', 'seven-languages__p0203': bPieces[2] + ',', 'seven-languages__p0204': bPieces[3], 'seven-languages__p0205': sentences('B', 2)[2] },
    drop: ['the-tap__p0102'] },
  C: { id: 'en-openc', label: "Opening C: Let's trace a single moment…",
    set: { 'the-tap__p0101': sentences('C', 1)[0], 'seven-languages__p0201': sentences('C', 2)[0] },
    drop: ['the-tap__p0102', 'seven-languages__p0206'] },
  D: { id: 'en-opend', label: 'Opening D: Consider something small…',
    set: { 'the-tap__p0101': sentences('D', 1)[0], 'seven-languages__p0201': sentences('D', 2)[0] },
    drop: ['the-tap__p0102', 'seven-languages__p0206'] },
};
for (const [k, o] of Object.entries(OPT)) for (const [id, t] of Object.entries(o.set)) if (!t) throw new Error(`option ${k}: no text for ${id}`);

let doc = await call(`/api/storyboards/${board}`);
if (process.argv.includes('--clean')) {
  const old = (doc.dubs ?? []).filter(d => /^en-(warm|wonder)/.test(d.id)).map(d => d.id);
  if (old.length) { await call(`/api/storyboards/${board}`, { dubs: Object.fromEntries(old.map(id => [id, null])) }, 'PATCH'); console.log('taken out of the board (their audio stays on disk):', old.join(', ')); }
  doc = await call(`/api/storyboards/${board}`);
}
const dir = path.join(ROOT, 'renders', 'voice', board), manifest = JSON.parse(await readFile(path.join(dir, 'manifest.json'), 'utf8'));
const lines = {};
for (const s of doc.scenes) for (const n of s.narration) if (n.say) lines[`${s.id}__${n.id}`] = n.say;
const voice = { engine: doc.voice.engine, voice: doc.voice.voice, model: doc.voice.model, speed: doc.voice.speed ?? 1 };

const dubs = {}, todo = {};
for (const [k, o] of Object.entries(OPT)) {
  const own = { ...lines, ...o.set }; for (const id of o.drop) delete own[id];
  const out = path.join(dir, 'dubs', o.id);
  await rm(out, { recursive: true, force: true }); await mkdir(out, { recursive: true });
  const kept = [];
  for (const c of manifest.clips) {
    if (!(c.id in own) || own[c.id] !== lines[c.id]) continue; // dropped, or to be spoken
    for (const f of [c.file, c.file.replace(/\.wav$/, '.align.json')]) await link(path.join(dir, f), path.join(out, f)).catch(() => copyFile(path.join(dir, f), path.join(out, f)).catch(() => {}));
    kept.push(c);
  }
  await writeFile(path.join(out, 'manifest.json'), `${JSON.stringify({ script: `${doc.title} (${o.label})`, model: manifest.model, built: Date.now(), clips: kept }, null, 2)}\n`);
  dubs[o.id] = { language: o.label, voice, lines: own };
  todo[o.id] = Object.keys(o.set);
  if (process.argv.includes('--show')) console.log(JSON.stringify(o.set, null, 1));
  console.log(`${k}: ${o.id}  ${kept.length} sentences are the board's own, ${todo[o.id].length} to speak, ${o.drop.length} silent`);
}
// the lines of a dub already there are kept one by one by a patch: the old ones this option has no sentence for go out explicitly
for (const [k, o] of Object.entries(OPT)) { const was = (doc.dubs ?? []).find(d => d.id === o.id); if (was) for (const id of Object.keys(was.lines)) if (!(id in dubs[o.id].lines)) dubs[o.id].lines[id] = ''; }
await call(`/api/storyboards/${board}`, { dubs }, 'PATCH');
console.log('dubs are in the board');

for (const [k, o] of Object.entries(OPT)) {
  const job = await call('/api/voice/dub/generate', { board, dub: o.id, only: todo[o.id] });
  const jid = job.job?.id ?? job.id;
  let shown = '';
  for (;;) {
    await new Promise(r => setTimeout(r, 2000));
    const st = await call(`/api/voice/status?board=${board}`);
    const j = st.job; const msg = j ? `${j.phase ?? ''} ${j.done?.length ?? ''}/${j.total ?? ''}` : '';
    if (msg !== shown) { shown = msg; console.log(`  ${o.id} ${msg}`); }
    if (!j) { if (st.last?.error) throw new Error(`${o.id}: ${st.last.error}`); break; }
  }
  console.log(`${k} spoken`);
}
const st = await call(`/api/voice/status?board=${board}`);
for (const o of Object.values(OPT)) {
  const m = st.dubs?.[o.id];
  console.log(o.id, (m?.clips ?? []).filter(c => o.set[c.id]).map(c => `${c.id.split('__')[1]} ${c.seconds}s`).join(', '));
}
