// The East Coast network as a page for any website (showcases/logistics/PLAN.md, phase 6): a folder that is the whole
// thing, no studio and no server of ours. The lesson and its stage module come from the running studio (its lesson
// routes build them from the board's files); the player is the app's own (src/lesson), bundled; the host page shows it
// with a panel of the events it sends, as an analytics tool would receive them.
//   node --import tsx showcases/logistics/export.ts [board] [api]     → showcases/logistics/dist/
import { build } from 'esbuild';
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const HERE = path.dirname(fileURLToPath(import.meta.url)), DIST = path.join(HERE, 'dist');
const board = process.argv[2] ?? 'east-coast-network', api = process.argv[3] ?? 'http://127.0.0.1:5845';
const get = async (p: string) => { const r = await fetch(`${api}/api/storyboards/${board}/${p}`); if (!r.ok) throw new Error(`${p}: ${r.status} ${await r.text()}`); return r; };

await rm(DIST, { recursive: true, force: true });
await mkdir(DIST, { recursive: true });
const lesson = await (await get('lesson')).json() as Record<string, unknown> & { problems?: string[]; stage: Record<string, unknown> };
if (lesson.problems?.length) throw new Error(`The lesson has problems: ${lesson.problems.join(' ')}`);
let stage = await (await get('lesson/stage.js')).text();
const { problems: _p, ...played } = lesson;
// the board's own assets (a map's terrain): copied beside the page, the stage's absolute paths to them made relative
const ASSETS = `/scenes/assets/${board}/`;
if (stage.includes(ASSETS)) {
  await cp(path.join(HERE, '../../scenes/assets', board), DIST, { recursive: true });
  stage = stage.split(ASSETS).join('./');
}
await writeFile(path.join(DIST, 'stage.js'), stage);
await writeFile(path.join(DIST, 'lesson.json'), JSON.stringify({ ...played, root: './', stage: { ...lesson.stage, module: './stage.js' } }));
const out = await build({
  entryPoints: [path.join(HERE, '../../src/lesson/main.ts')], bundle: true, format: 'esm', target: 'es2022', minify: true,
  outfile: path.join(DIST, 'player.js'), legalComments: 'none', logLevel: 'warning', logOverride: { 'unsupported-dynamic-import': 'silent' },
});
if (out.errors.length) throw new Error('The player did not bundle.');
await mkdir(path.join(DIST, 'assets/fonts'), { recursive: true });
await cp(path.join(HERE, '../../src/lesson/assets/fonts'), path.join(DIST, 'assets/fonts'), { recursive: true });

const title = String(lesson.title ?? 'East Coast network');
await writeFile(path.join(DIST, 'index.html'), `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22%3E%3Crect width=%2216%22 height=%2216%22 rx=%224%22 fill=%22%231446C8%22/%3E%3C/svg%3E">
<title>${title} · an interactive map</title>
<style>
  :root { color-scheme: light; }
  body { margin: 0; font: 15px/1.5 -apple-system, "Segoe UI", system-ui, sans-serif; color: #14286B; background: #EEF0F8; }
  main { max-width: 1240px; margin: 0 auto; padding: 32px 24px 48px; display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: 24px; align-items: start; }
  header { grid-column: 1 / -1; }
  h1 { margin: 0 0 4px; font-size: 24px; letter-spacing: -.01em; }
  header p { margin: 0; color: #4A5A93; max-width: 70ch; }
  aside { background: #fff; border: 1px solid #C9CFEA; border-radius: 14px; padding: 14px 16px; font-size: 13px; max-height: 640px; overflow: auto; }
  aside h2 { margin: 0 0 2px; font-size: 13px; letter-spacing: .06em; text-transform: uppercase; color: #0C3CCC; }
  aside > p { margin: 0 0 10px; color: #4A5A93; }
  ol { margin: 0; padding: 0; list-style: none; display: grid; gap: 6px; }
  li { padding: 6px 8px; border-radius: 8px; background: #F4F5FB; font-variant-numeric: tabular-nums; }
  li b { color: #14286B; } li span { color: #4A5A93; }
  @media (max-width: 900px) { main { grid-template-columns: 1fr; } }
</style>
<script type="module" src="./player.js"></script>
</head>
<body>
<main>
  <header>
    <h1>${title}</h1>
    <p>${board === 'east-coast-network' ? "A sample interactive map for a freight carrier's website: play the year, filter by cargo, look inside a hub, or follow one shipment door to door." : "A sample interactive world for a freight carrier's website: play the year and filter by cargo over the real relief and sea floor of the East Coast, dive into the Charlotte cross-dock, turn a reefer on its turntable, visit the Newark control tower, follow three case studies, or take the one-minute guided tour. Every view has its own link."} The carrier and its numbers are invented; the places are real.</p>
  </header>
  <lesson-player src="./lesson.json" url-state></lesson-player>
  <aside aria-live="polite">
    <h2>What your analytics would record</h2>
    <p>Every click on the map arrives as an event like these.</p>
    <ol id="events"></ol>
  </aside>
</main>
<script>
  const list = document.getElementById('events');
  document.addEventListener('lesson-event', e => {
    const d = e.detail, li = document.createElement('li'), extra = Object.entries(d).filter(([k]) => !['type', 'lesson', 'at'].includes(k)).map(([k, v]) => k + ': ' + (typeof v === 'object' ? JSON.stringify(v) : v)).join(' · ');
    li.innerHTML = '<b></b> <span></span>'; li.firstChild.textContent = d.type; li.lastChild.textContent = extra;
    list.prepend(li);
    while (list.children.length > 60) list.lastChild.remove();
  });
</script>
</body>
</html>
`);
const size = async (f: string) => { const b = await import('node:fs/promises').then(m => m.readFile(path.join(DIST, f))); return `${f.padEnd(14)} ${(b.length / 1024).toFixed(1).padStart(8)} KB  ${(gzipSync(b).length / 1024).toFixed(1).padStart(7)} KB gzip`; };
console.log([await size('player.js'), await size('stage.js'), await size('lesson.json'), await size('index.html')].join('\n'));
