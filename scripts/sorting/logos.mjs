// Copies creator-accepted logo files from the programming-language boards into this board's assets (file and record):
// C++ (every-programming-language-explained), Go, Java, Linux (…-v2). Run once; re-running skips what is there.
import { copyFileSync, existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..'), ID = 'every-sorting-algorithm-raced', API = process.env.API ?? 'http://127.0.0.1:5845';
const FROM = [['every-programming-language-explained', 'logo-cpp'], ['every-programming-language-explained-v2', 'go-logo'], ['every-programming-language-explained-v2', 'java-logo'], ['every-programming-language-explained-v2', 'linux-logo']];
const doc = await (await fetch(`${API}/api/storyboards/${ID}`)).json();
let added = 0;
for (const [board, id] of FROM) {
  if (doc.assets.some(a => a.id === id)) continue;
  const src = JSON.parse(readFileSync(path.join(ROOT, 'storyboards', `${board}.json`), 'utf8')).assets.find(a => a.id === id);
  const to = src.file.src.replace(`scenes/assets/${board}/`, `scenes/assets/${ID}/`);
  if (!existsSync(path.join(ROOT, to))) copyFileSync(path.join(ROOT, src.file.src), path.join(ROOT, to));
  doc.assets.push({ ...src, scenes: [], file: { ...src.file, src: to } }); added++;
}
if (added) { const r = await fetch(`${API}/api/storyboards/${ID}`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(doc) }); console.log('PUT', r.status, (await r.text()).slice(0, 200)); }
console.log(`${added} logos added; assets: ${doc.assets.map(a => a.id).join(', ')}`);
