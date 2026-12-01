// Lesson boards on GitHub Pages: each board exported as a website with live conversations off (a static host has no
// backend; the conversations play from their tasks' written answers), one folder per lesson, and a page at the root
// that lists them with a picture of each. --push makes that folder the only commit of the repository's gh-pages branch.
//   npm run lesson-pages -- [board …] [--push] [--remote origin] [--branch gh-pages] [--title "…"] [--no-posters]
// Built in renders/lesson-pages/site; open it with --serve (http://localhost:4173) to try it as Pages will serve it.
// The branch is the deploy, not history: each push replaces it (force).
import { execFileSync } from 'node:child_process';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer, type Server } from 'node:http';
import path from 'node:path';
import { LESSON_FILE, type LessonFile } from '../src/lesson/build.ts';
import { cardSize } from '../src/lesson/size.ts';
import { exportLesson, exportSettings } from '../tools/lesson-export.ts';
import { projectDir } from '../tools/motion/store.ts';
import { RENDERS_DIR, ROOT } from '../tools/paths.ts';
import { buildLesson } from '../tools/storyboard-api/lesson.ts';
import { readStoryboard } from '../tools/storyboard-store.ts';

const DEFAULT_BOARDS = ['check-in-at-the-airport', 'demystifying-aperture', 'varden-freight', 'fieldhouse-homes'];
/** What a visitor reads about each lesson on the list (a board's own kicker when it has none here). */
const BLURBS: Record<string, string> = {
  'check-in-at-the-airport': 'English for travel: check in for a flight, ask for a window seat, follow the gate announcements and ask the way to your gate.',
  'demystifying-aperture': 'Photography: turn a lens from f/1.4 to f/16 and see what the opening does to light, background blur and depth of field.',
  'varden-freight': 'A freight company\'s East Coast network as an interactive atlas: its hubs, fleet, offices and customers, on a map you can explore.',
  'fieldhouse-homes': 'Modular homes as an interactive blueprint: pick a home, take it apart, test the truck\'s way to your plot, set it by crane and load a neighbour\'s setup.',
};

const args = process.argv.slice(2), flag = (n: string) => args.includes(`--${n}`);
const opt = (n: string, d: string) => { const i = args.indexOf(`--${n}`); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const valued = new Set(['--remote', '--branch', '--title']);
const boards = args.filter((a, i) => !a.startsWith('--') && !valued.has(args[i - 1] ?? ''));
const BOARDS = boards.length ? boards : DEFAULT_BOARDS;
const OUT = path.join(RENDERS_DIR, 'lesson-pages', 'site');
const TITLE = opt('title', 'Interactive lessons');
const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

const TYPES: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.hdr': 'application/octet-stream' };
/** The site served as Pages serves it: under the repository's name, so nothing may count on being at the root. */
function serve(port: number, base = '/pages/'): Promise<Server> {
  const server = createServer((req, res) => {
    const url = new URL(req.url ?? '/', 'http://x');
    if (!url.pathname.startsWith(base)) { res.writeHead(404); res.end(); return; }
    let file = path.join(OUT, decodeURIComponent(url.pathname.slice(base.length)));
    if (!file.startsWith(OUT)) { res.writeHead(404); res.end(); return; }
    if (existsSync(file) && statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!existsSync(file)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
    createReadStream(file).pipe(res);
  });
  return new Promise(ok => server.listen(port, () => ok(server)));
}

interface Built { id: string; title: string; kicker: string; blurb: string; steps: number; size: [number, number]; poster: boolean; notes: string[] }

async function exportOne(id: string): Promise<Built> {
  const doc = await readStoryboard(id), built = await buildLesson(doc);
  if (!built.lesson) throw new Error(`${id}: ${built.problems[0] ?? 'the lesson does not play'}`);
  const file = JSON.parse(await readFile(path.join(projectDir(id), LESSON_FILE), 'utf8')) as LessonFile;
  const settings = exportSettings({ format: 'site', fit: 'window', urlState: true, talk: { ...exportSettings(file.export).talk, live: false } });
  const dir = path.join(OUT, id);
  const summary = await exportLesson({ doc, file, lesson: built.lesson, source: built.source, problems: built.problems, settings, dir });
  await rm(path.join(dir, 'export.json'), { force: true });
  // a lesson's folder has its own README for whoever downloads it; on the site it is just a file nobody opens
  await rm(path.join(dir, 'README.md'), { force: true });
  return { id, title: doc.title, kicker: doc.kicker ?? '', blurb: BLURBS[id] ?? doc.kicker ?? '', steps: built.lesson.steps.length, size: cardSize(built.lesson), poster: false, notes: summary.notes };
}

/** A picture of each lesson as it opens (headless Chrome with its GPU, as the lesson plays in a browser). */
async function posters(list: Built[]) {
  const { chromium } = await import('playwright');
  const server = await serve(4174);
  const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  const browser = await chromium.launch({ ...(existsSync(chrome) && { executablePath: chrome }), args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
  try {
    for (const b of list) {
      const [W, H] = b.size, page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
      page.on('pageerror', e => console.warn(`  ${b.id}: ${e.message}`));
      // (the picture is of the lesson, not of the card that says this browser cannot check speech)
      await page.addInitScript(() => { (globalThis as { __lessonSpeech?: string }).__lessonSpeech = 'demo'; });
      await page.goto(`http://localhost:4174/pages/${b.id}/`);
      await page.waitForFunction(() => !!(document.querySelector('lesson-player') as { where?: unknown } | null)?.where, null, { timeout: 30_000 }).catch(() => {});
      await page.waitForTimeout(5000);
      await page.locator('lesson-player').screenshot({ path: path.join(OUT, b.id, 'poster.jpg'), type: 'jpeg', quality: 82 });
      b.poster = true;
      await page.close();
    }
  } finally { await browser.close(); server.close(); }
}

function indexHtml(list: Built[]) {
  const cards = list.map(b => `
    <a class="card" href="./${b.id}/">
      <span class="pic">${b.poster ? `<img src="./${b.id}/poster.jpg" alt="" loading="lazy" width="${b.size[0]}" height="${b.size[1]}">` : ''}</span>
      <span class="kicker">${esc(b.kicker)}</span>
      <span class="title">${esc(b.title)}</span>
      <span class="blurb">${esc(b.blurb)}</span>
      <span class="meta">${b.steps} steps · opens in your browser</span>
    </a>`).join('');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(TITLE)}</title>
<link rel="icon" href="data:,">
<style>
  @font-face { font-family: Inter; src: url('./${list[0].id}/assets/fonts/inter-latin-wght-normal.woff2') format('woff2'); font-weight: 100 900; font-display: swap; }
  :root { color-scheme: dark; --bg: #0E1116; --card: #161B22; --line: #262D36; --ink: #E8ECF1; --muted: #9AA4B1; --accent: #7FB2FF; }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--bg); color: var(--ink); font: 400 16px/1.5 Inter, system-ui, sans-serif; }
  main { max-width: 1240px; margin: 0 auto; padding: 64px 32px 80px; }
  h1 { margin: 0 0 8px; font-size: clamp(28px, 4vw, 40px); font-weight: 650; letter-spacing: -.02em; }
  .lead { margin: 0 0 40px; color: var(--muted); max-width: 60ch; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 24px; }
  .card { display: flex; flex-direction: column; gap: 6px; padding: 12px 12px 20px; border-radius: 16px; background: var(--card); border: 1px solid var(--line); color: inherit; text-decoration: none; transition: border-color 150ms, transform 150ms; }
  .card:hover { border-color: #3A4452; transform: translateY(-2px); }
  .pic { display: block; width: 100%; aspect-ratio: 16 / 10; border-radius: 10px; overflow: hidden; background: #0B0E12; margin-bottom: 10px; }
  .pic img { display: block; width: 100%; height: 100%; object-fit: cover; }
  .kicker { padding: 0 6px; color: var(--accent); font-size: 13px; font-weight: 550; letter-spacing: .02em; }
  .title { padding: 0 6px; font-size: 20px; font-weight: 620; letter-spacing: -.01em; }
  .blurb { padding: 0 6px; color: var(--muted); font-size: 15px; }
  .meta { padding: 4px 6px 0; color: #6F7986; font-size: 13px; }
</style>
</head>
<body>
<main>
  <h1>${esc(TITLE)}</h1>
  <p class="lead">Each one is a lesson you learn by doing: pick it, then follow the steps. Your place is kept in this browser.</p>
  <div class="grid">${cards}
  </div>
</main>
</body>
</html>
`;
}

function push(remote: string, branch: string) {
  const url = execFileSync('git', ['remote', 'get-url', remote], { cwd: ROOT, encoding: 'utf8' }).trim();
  const git = (...a: string[]) => execFileSync('git', a, { cwd: OUT, stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8' });
  git('init', '-q', '-b', branch);
  git('add', '-A');
  const author = execFileSync('git', ['config', 'user.name'], { cwd: ROOT, encoding: 'utf8' }).trim();
  const email = execFileSync('git', ['config', 'user.email'], { cwd: ROOT, encoding: 'utf8' }).trim();
  git('-c', `user.name=${author}`, '-c', `user.email=${email}`, 'commit', '-q', '-m', `Lessons on Pages: ${BOARDS.join(', ')}`);
  console.log(`Pushing to ${remote} ${branch}…`);
  execFileSync('git', ['push', '--force', url, `HEAD:refs/heads/${branch}`], { cwd: OUT, stdio: 'inherit' });
}

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });
const list: Built[] = [];
for (const id of BOARDS) {
  process.stdout.write(`Exporting ${id}… `);
  const b = await exportOne(id);
  list.push(b);
  console.log(`${b.steps} steps, ${b.size.join(' × ')}`);
  for (const n of b.notes) console.log(`  note: ${n}`);
}
if (!flag('no-posters')) {
  try { await posters(list); } catch (e) { console.warn(`No posters: ${(e as Error).message}`); }
}
await writeFile(path.join(OUT, 'index.html'), indexHtml(list));
// Pages runs Jekyll on a branch unless told not to: it would drop folders that start with "_"
await writeFile(path.join(OUT, '.nojekyll'), '');
const size = execFileSync('du', ['-sh', OUT], { encoding: 'utf8' }).split('\t')[0];
console.log(`Built ${list.length} lessons in ${path.relative(ROOT, OUT)} (${size})`);

if (flag('push')) push(opt('remote', 'origin'), opt('branch', 'gh-pages'));
if (flag('serve')) {
  await serve(4173);
  console.log('Serving as Pages would: http://localhost:4173/pages/ (Ctrl+C stops)');
}
else process.exit(0);
