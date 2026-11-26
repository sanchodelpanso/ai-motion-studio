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
  { file: '1-learn-the-words.png', part: 'Part 1', title: 'Learn by playing, in the place it happens', frames: [
    ['02d-words-done', '02', 'Hear a word, find it in the photo: every find scores and keeps its label'],
    ['03c-sounds-right', '03', 'Sound games: the stressed syllable, the silent letter, 14 or 40?'],
    ['04c-polite-built', '04', 'Build the polite request from tiles, then hear it said'],
  ] },
  { file: '2-talk-at-the-desk.png', part: 'Part 2', title: 'Talk to a real agent, with a clock running', frames: [
    ['05d-talk-cool-reply', '05', 'Your answers change the conversation: answer curtly and Amy gets brisk'],
    ['06b-bag-flying', '06', 'Move things to the carry-on until the bag makes 23 kg'],
    ['07c-packed-print', '07', 'Answer right and your boarding pass prints'],
  ] },
  { file: '3-practise-and-board.png', part: 'Part 3', title: 'Ask anything: a live AI conversation', frames: [
    ['08c-ask-reply', '08', 'Type to Amy in your own words: AI answers in character and corrects your English'],
    ['09c-gate-pass', '09', 'Catch a gate change by ear; the board flips to the new gate'],
    ['10b-done', '10', 'Your boarding pass, filled in by what you did: points, streaks, a jet taking off'],
  ] },
];
const font = (await readFile(path.join(HERE, '..', '..', 'src', 'lesson', 'assets', 'fonts', 'plus-jakarta-sans-latin-wght-normal.woff2'))).toString('base64');
const img = async (name: string) => `data:image/png;base64,${(await readFile(path.join(FRAMES, `${name}.png`))).toString('base64')}`;
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
await mkdir(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
for (const s of SHEETS) {
  const [hero, a, b] = await Promise.all(s.frames.map(f => img(f[0])));
  const cap = (f: [string, string, string]) => `<div class="cap"><span class="n">${f[1]}</span><span>${esc(f[2])}</span></div>`;
  await page.setContent(`<!doctype html><html><head><style>
    @font-face { font-family: J; src: url(data:font/woff2;base64,${font}) format('woff2'); font-weight: 200 800; }
    * { box-sizing: border-box; margin: 0; }
    body { width: 1920px; height: 1080px; font-family: J, sans-serif; color: #16213E; background: radial-gradient(120% 90% at 20% 0%, #F6F8FC 0%, #E9EDF5 60%, #DFE5F1 100%); padding: 52px 80px; overflow: hidden; }
    .head { margin-top: 8px; }
    .kick { font-weight: 700; font-size: 18px; letter-spacing: .14em; text-transform: uppercase; color: #3341B0; }
    .t { font-weight: 800; font-size: 44px; letter-spacing: -.01em; }
    .sub { margin-top: 6px; font-weight: 500; font-size: 22px; color: #505C78; }
    .grid { display: grid; grid-template-columns: 1120px 560px; gap: 40px; margin-top: 30px; }
    .shot { border-radius: 22px; overflow: hidden; box-shadow: 0 24px 60px rgba(22, 33, 62, .16), 0 0 0 1px rgba(22, 33, 62, .06); background: #fff; }
    .shot img { display: block; width: 100%; }
    .side { display: grid; gap: 22px; align-content: start; }
    .cap { display: flex; gap: 14px; align-items: flex-start; margin-top: 14px; font-weight: 600; font-size: 20px; line-height: 1.35; }
    .side .cap { font-size: 17px; margin-top: 10px; }
    .n { flex: none; min-width: 40px; height: 30px; padding: 0 8px; border-radius: 9px; background: #3341B0; color: #fff; font-weight: 700; font-size: 15px; display: grid; place-items: center; font-variant-numeric: tabular-nums; }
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
