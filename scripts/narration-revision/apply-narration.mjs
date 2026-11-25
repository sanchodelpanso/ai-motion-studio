// The narration of the board changed scene by scene, through the app's own edit route (one revision each).
import { readFileSync } from 'node:fs';
const API = 'http://127.0.0.1:5845', board = 'every-programming-language-explained-v3', file = process.argv[2];
const call = async (p, body) => { const r = await fetch(API + p, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json' }, ...(body && { body: JSON.stringify(body) }) }); const t = await r.text(); if (!r.ok) throw new Error(`${p}: ${r.status} ${t.slice(0, 500)}`); return JSON.parse(t); };
const edits = JSON.parse(readFileSync(file, 'utf8'));
let doc = await call(`/api/storyboards/${board}`), done = 0, skipped = 0;
for (const e of edits) {
  const scene = doc.scenes.find(s => s.id === e.scene);
  if (JSON.stringify(scene.narration) === JSON.stringify(e.narration)) { skipped++; continue; }
  const out = await call(`/api/storyboards/${board}/edit`, { revision: doc.review.revision, scene: e.scene, edit: { narration: e.narration, ...(e.beats && { beats: e.beats }), ...(e.type && { type: e.type }) }, note: e.note });
  doc = out.doc; done++;
  console.log(`SC ${String(e.n).padStart(2, '0')} ${e.scene.padEnd(22)} revision ${doc.review.revision}${out.warnings?.length ? '  warning: ' + out.warnings[0].slice(0, 90) : ''}`);
}
console.log(`${done} scenes edited, ${skipped} already as asked; the board is at revision ${doc.review.revision}`);
