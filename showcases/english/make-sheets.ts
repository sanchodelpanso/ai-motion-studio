// Three pictures of the airport lesson for the agency to show clients, built in code from frames of the real lesson
// (the creator's rule: only the airport's photos are generated, the rest is built). Each is one part of the lesson: a
// large frame and two smaller ones, captioned with what the learner does. 1920 × 1080 PNGs into showcases/english/sheets/.
//   node --import tsx showcases/english/make-sheets.ts <frames-dir>   (frames as the play-through renders them)
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const HERE = path.dirname(fileURLToPath(import.meta.url)), FRAMES = process.argv[2], OUT = path.join(HERE, 'sheets');
if (!FRAMES) throw new Error('Give the folder of frames.');
const SHEETS: { file: string; part: string; title: string; frames: [string, string, string][] }[] = [
  { file: '1-learn-the-words.png', part: 'Part 1', title: 'Learn it where it happens', frames: [
    ['02d-desk-done', '02', 'Amy asks for things in context: spot each one at the counter, then say its name'],
    ['03c-listen-done', '03', 'Catch the numbers in a real announcement: BA502, 10:40, gate 14'],
    ['04c-polite-built', '04', 'Turn a blunt request into a polite one, hear it, then say it'],
  ] },
  { file: '2-talk-at-the-desk.png', part: 'Part 2', title: 'Speak your way through check-in', frames: [
    ['05b-seat-done', '05', 'Ask politely, and your boarding pass changes: middle seat 14B becomes window seat 14A'],
    ['06e-bag-under', '06', 'Repack under 23 kg to save £60; the 100 ml rule blocks the water bottle'],
    ['07c-security-slip', '07', 'Say your answer: Amy reacts to what you actually said'],
  ] },
  { file: '3-practise-and-board.png', part: 'Part 3', title: 'A live conversation, then a recap', frames: [
    ['08e-ask-done', '08', 'Ask Amy anything, live (AI): polite phrasing is noticed, and the pass fills in as she answers'],
    ['09c-update-done', '09', 'A gate change by ear: is it your flight?'],
    ['10a-done', '10', 'Cleared to board: your own phrases, and a coaching tip from your own slip'],
  ] },
];
const font = (await readFile(path.join(HERE, '..', '..', 'src', 'lesson', 'assets', 'fonts', 'dm-sans-latin-wght-normal.woff2'))).toString('base64');
const img = async (name: string) => `data:image/png;base64,${(await readFile(path.join(FRAMES, `${name}.png`))).toString('base64')}`;
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
await mkdir(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
for (const s of SHEETS) {
  const [hero, a, b] = await Promise.all(s.frames.map(f => img(f[0])));
  const cap = (f: [string, string, string]) => `<div class="cap"><span class="n">${f[1]}</span><span>${esc(f[2])}</span></div>`;
  await page.setContent(`<!doctype html><html><head><style>
    @font-face { font-family: J; src: url(data:font/woff2;base64,${font}) format('woff2'); font-weight: 100 1000; }
    * { box-sizing: border-box; margin: 0; }
    body { width: 1920px; height: 1080px; font-family: J, sans-serif; color: #16242C; background: radial-gradient(120% 90% at 20% 0%, #FAF8F2 0%, #F2EEE5 60%, #E9E3D6 100%); padding: 52px 80px; overflow: hidden; }
    .head { margin-top: 8px; }
    .kick { font-weight: 600; font-size: 17px; letter-spacing: .12em; text-transform: uppercase; color: #46616A; }
    .t { font-weight: 600; font-size: 44px; letter-spacing: -.01em; }
    .sub { margin-top: 6px; font-weight: 400; font-size: 22px; color: #4A5A63; }
    .grid { display: grid; grid-template-columns: 1120px 560px; gap: 40px; margin-top: 28px; }
    .shot { border-radius: 18px; overflow: hidden; box-shadow: 0 24px 60px rgba(40, 34, 20, .18), 0 0 0 1px rgba(40, 34, 20, .06); background: #F4F1E9; }
    .shot img { display: block; width: 100%; }
    .side { display: grid; gap: 22px; align-content: start; }
    .cap { display: flex; gap: 14px; align-items: flex-start; margin-top: 14px; font-weight: 500; font-size: 20px; line-height: 1.35; }
    .side .cap { font-size: 17px; margin-top: 10px; }
    .n { flex: none; min-width: 40px; height: 30px; padding: 0 8px; border-radius: 15px; background: #7E9AA0; color: #0E222C; font-weight: 600; font-size: 15px; display: grid; place-items: center; font-variant-numeric: tabular-nums; }
  </style></head><body>
    <div class="kick">English for Travel · interactive sample lesson · ${esc(s.part)} of 3</div>
    <div class="head"><div><div class="t">Check-in at the Airport</div><div class="sub">${esc(s.title)}</div></div></div>
    <div class="grid"><div><div class="shot"><img src="${hero}"></div>${cap(s.frames[0])}</div>
      <div class="side"><div><div class="shot"><img src="${a}"></div>${cap(s.frames[1])}</div><div><div class="shot"><img src="${b}"></div>${cap(s.frames[2])}</div></div></div>
  </body></html>`);
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(OUT, s.file) });
  console.log(path.join(OUT, s.file));
}
await browser.close();
