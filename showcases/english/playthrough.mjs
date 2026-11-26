// Plays the airport lesson in the live app (the studio running on :5173) as a learner would: every step by clicks and
// typing, with wrong answers along the way, and renders its states as PNGs (the frames make-sheets.ts composes).
//   node showcases/english/playthrough.mjs <out-dir> [only-prefix]   (SCALE=2 for sharp frames)
// Step 8 talks to the live agent (Claude Haiku), so a run costs about a tenth of a cent.
import { chromium } from 'playwright';
const OUT = process.argv[2], ONLY = process.argv[3] ?? '';
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 950 }, deviceScaleFactor: Number(process.env.SCALE ?? 1) });
const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(`${m.type()}: ${m.text().slice(0, 240)}`); });
await page.goto('http://127.0.0.1:5173/storyboard.html?board=check-in-at-the-airport&tab=lesson', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => !!document.querySelector('lesson-player')?.where, null, { timeout: 60000 });
await page.evaluate(() => localStorage.clear());
const wait = ms => new Promise(r => setTimeout(r, ms));
const P = 'lesson-player';
const rest = () => page.waitForFunction(() => { const d = document.querySelector('lesson-player').debug; return d.t === d.target; }, null, { timeout: 15000 });
const jump = async (step) => { await page.evaluate(s => document.querySelector('lesson-player').jump(s, {}), step); await rest(); await wait(500); };
const shot = async name => { if (!name.startsWith(ONLY)) return; await (await page.$(P)).screenshot({ path: `${OUT}/${name}.png` }); console.log('shot', name); };
const clickAnchor = async (anchor) => {
  const at = await page.evaluate((a) => { const p = document.querySelector('lesson-player'), xy = p.stage.anchor('stage', a), r = p.ui.canvas.getBoundingClientRect(), [W, H] = p.lesson.stage.frame; return xy && [r.left + xy[0] / W * r.width, r.top + xy[1] / H * r.height]; }, anchor);
  if (!at) throw new Error(`no anchor ${anchor}`);
  await page.mouse.click(at[0], at[1]);
};
const state = () => page.evaluate(() => { const p = document.querySelector('lesson-player'); return { where: p.where.step, passed: p.state.passed, facts: p.state.facts, spoken: p.state.spoken }; });
const btn = (text, scope = '') => page.locator(`${P} ${scope} button`, { hasText: text }).first();
// the microphone (a demo): pressed, then its "listening" waited out
const speak = async (scope = '') => { await page.locator(`${P} ${scope} .ed-mic:not(:disabled)`).first().click(); await wait(2600); };
const voiceDone = () => page.waitForFunction(() => !document.querySelector('lesson-player').voice?.playing, null, { timeout: 20000 }).catch(() => {});

// 1 the briefing
await jump('intro'); await wait(900); await shot('01-intro');
await btn('Start check-in').click(); await rest(); await wait(400);
// 2 spot and name: a wrong thing first, then each thing Amy asks for, said or skipped
await wait(1400); await voiceDone(); await shot('02a-desk-ask');
await clickAnchor('suitcase'); await wait(700); await shot('02b-desk-wrong');
await clickAnchor('passport'); await wait(1100); await shot('02c-desk-say');
await speak('.ed-task'); await wait(700);
for (const a of ['boardingPass', 'suitcase', 'carryOn', 'tag']) {
  await voiceDone(); await wait(300); await clickAnchor(a); await wait(900);
  if (a === 'carryOn') await btn('Skip', '.ed-task').click(); else await speak('.ed-task');
  await wait(600);
}
await wait(900); await shot('02d-desk-done');
// 3 the announcement: one wrong answer, then all three
await jump('listen'); await wait(2500); await shot('03a-listen');
await page.locator(`${P} .ed-opt`, { hasText: '10:14' }).click(); await wait(500); await shot('03b-listen-wrong');
for (const t of ['BA502', '10:40', 'Gate 14']) { await page.locator(`${P} .ed-opt`, { hasText: t }).click(); await wait(500); }
await wait(1500); await shot('03c-listen-done');
// 4 polite requests: the first sentence wrong once
await jump('polite'); await wait(900); await shot('04a-polite');
for (let k = 0; k < 3; k++) {
  const tiles = await page.evaluate((k) => document.querySelector('lesson-player').lesson.steps.find(s => s.id === 'polite').ed.sentences[k].tiles, k);
  const tile = t => page.locator(`${P} .ed-pool .ed-tile`, { hasText: new RegExp(`^${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) }).first();
  if (k === 0) { await tile('give').click(); await tile('me').click(); for (const t of tiles.slice(2)) await tile(t).click(); await wait(300); await shot('04b-polite-wrong'); for (const t of ['give', 'me', ...tiles.slice(2)]) await page.locator(`${P} .ed-build .ed-tile`, { hasText: new RegExp(`^${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) }).first().click(); }
  for (const t of tiles) { await tile(t).click(); await wait(90); }
  await wait(700); if (k === 0) await shot('04c-polite-built');
  await voiceDone(); await wait(300); await speak('.ed-task'); await wait(900);
}
await wait(500); await shot('04d-polite-done');
// 5 at the desk: Amy names the seat; the request said; the pass changes
await jump('seat'); await wait(1500); await voiceDone(); await shot('05a-seat');
await speak('.ed-task'); await wait(300); await voiceDone(); await wait(900); await shot('05b-seat-done');
// 6 the bag: asked, the bottle blocked, things moved until it is under
await jump('bag'); await wait(1500); await voiceDone(); await shot('06a-bag');
await speak('.ed-repack'); await voiceDone(); await wait(300); await shot('06b-bag-asked');
await page.locator(`${P} .ed-item`, { hasText: 'Water bottle' }).locator('button').click(); await wait(1200); await shot('06c-bag-blocked');
await voiceDone();
await page.locator(`${P} .ed-item`, { hasText: 'Trainers' }).locator('button').click(); await wait(350); await shot('06d-bag-flying'); await wait(900);
await page.locator(`${P} .ed-item`, { hasText: 'Winter jacket' }).locator('button').click(); await wait(1500); await shot('06e-bag-under');
await voiceDone(); await wait(400); await shot('06f-bag-done');
// 7 the security question: the slip first, then the right answer
await jump('security'); await wait(1500); await voiceDone(); await shot('07a-security');
await page.locator(`${P} .ed-reply`, { hasText: 'Yes, I packed myself.' }).click(); await wait(700); await shot('07b-security-saying');
await wait(1200); await voiceDone(); await wait(400); await shot('07c-security-slip');
await page.locator(`${P} .ed-reply`, { hasText: 'no liquids' }).click(); await wait(1900); await voiceDone(); await wait(600); await shot('07d-security-done');
// 8 ask Amy, live: a slip, then the way to the gate from its keyword
await jump('ask'); await wait(1500); await voiceDone(); await shot('08a-ask');
await page.locator(`${P} .ed-input`).fill('When boarding start?'); await page.locator(`${P} .ed-send`).click();
await wait(500); await shot('08b-ask-filler');
await page.waitForFunction(() => !document.querySelector('lesson-player').ui.host.querySelector('.ed-line .filler'), null, { timeout: 40000 }); await wait(1200); await shot('08c-ask-reply');
await btn('Way to gate', '.ed-bottom').click(); await page.locator(`${P} .ed-input`).pressSequentially('Gate 14?', { delay: 20 }); await wait(200); await shot('08d-ask-keyword');
await page.locator(`${P} .ed-send`).click();
await page.waitForFunction(() => !document.querySelector('lesson-player').ui.host.querySelector('.ed-line .filler'), null, { timeout: 40000 }); await wait(1500); await shot('08e-ask-done');
console.log('after ask:', JSON.stringify(await state()));
// 9 the gate update: heard (the board flips), one wrong, then all
await jump('update'); await wait(7000); await shot('09a-update');
await page.locator(`${P} .ed-opt`, { hasText: 'Yes: Gate 40' }).click(); await wait(500); await shot('09b-update-wrong');
for (const t of ['No: still Gate 14', '10:10', 'Left']) { await page.locator(`${P} .ed-opt`, { hasText: t }).first().click(); await wait(500); }
await wait(1500); await shot('09c-update-done');
// 10 ready to board
await btn('Continue', '.ed-pa').click(); await rest(); await wait(2200); await shot('10a-done');
console.log('end:', JSON.stringify(await state()));
console.log('errors:', errs.length ? errs.join('\n') : 'none');
await browser.close();
