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
await page.waitForFunction(() => !!document.querySelector('lesson-player')?.where, null, { timeout: 40000 });
await page.evaluate(() => localStorage.clear());
const wait = ms => new Promise(r => setTimeout(r, ms));
const P = 'lesson-player';
const rest = () => page.waitForFunction(() => { const d = document.querySelector('lesson-player').debug; return d.t === d.target; }, null, { timeout: 15000 });
const jump = async (step) => { await page.evaluate(s => document.querySelector('lesson-player').jump(s, {}), step); await rest(); await wait(600); };
const shot = async name => { if (!name.startsWith(ONLY)) return; await (await page.$(P)).screenshot({ path: `${OUT}/${name}.png` }); console.log('shot', name); };
const clickAnchor = async (anchor) => {
  const at = await page.evaluate((a) => { const p = document.querySelector('lesson-player'), xy = p.stage.anchor('stage', a), r = p.ui.canvas.getBoundingClientRect(), [W, H] = p.lesson.stage.frame; return xy && [r.left + xy[0] / W * r.width, r.top + xy[1] / H * r.height]; }, anchor);
  if (!at) throw new Error(`no anchor ${anchor}`);
  await page.mouse.click(at[0], at[1]);
};
const state = () => page.evaluate(() => { const p = document.querySelector('lesson-player'); return { where: p.where.step, passed: p.state.passed, facts: p.state.facts, score: p.state.score, best: p.state.best }; });
const btn = (text) => page.locator(`${P} button`, { hasText: text }).first();

// 1 intro
await jump('intro'); await wait(900); await shot('01-intro');
// 2 the hunt
await jump('words'); await wait(1200); await shot('02a-words');
await clickAnchor('suitcase'); await wait(800); await shot('02b-words-wrong');
for (const a of ['passport', 'boardingPass', 'suitcase']) { await clickAnchor(a); await wait(500); }
await shot('02c-words-found');
for (const a of ['carryOn', 'scale', 'board']) { await clickAnchor(a); await wait(900); }
await wait(700); await shot('02d-words-done');
// 3 the sound game: a wrong tap, then the right chip each round
await jump('sounds'); await wait(1400); await shot('03a-sounds');
for (let r = 0; r < 6; r++) {
  const right = await page.evaluate(() => { const g = document.querySelector('lesson-player').ui.games, rd = g.step.rounds[g.at]; return Array.isArray(rd.answer) ? rd.answer[g.pick] : rd.answer; });
  const chips = page.locator(`${P} .chip2`);
  if (r === 0) { await chips.nth(right === 0 ? 1 : 0).click(); await wait(500); await shot('03b-sounds-wrong'); }
  await chips.nth(right).click(); await wait(700);
  if (r === 2) await shot('03c-sounds-right');
  await wait(1300);
}
await wait(800); await shot('03d-sounds-done');
// 4 build polite sentences: the first one wrong once
await jump('polite'); await wait(900); await shot('04a-polite');
for (let k = 0; k < 3; k++) {
  const tiles = await page.evaluate(() => { const g = document.querySelector('lesson-player').ui.games; return g.step.build[g.at].tiles; });
  if (k === 0) { await page.locator(`${P} .pool .tile`, { hasText: /^give$/ }).click(); await page.locator(`${P} .pool .tile`, { hasText: /^me$/ }).click(); await wait(300); await shot('04b-polite-partial'); for (const t of ['give', 'me']) await page.locator(`${P} .line2 .tile`, { hasText: new RegExp(`^${t}$`) }).click(); }
  for (const t of tiles) { await page.locator(`${P} .pool .tile`, { hasText: new RegExp(`^${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) }).first().click(); await wait(120); }
  await wait(900); if (k === 0) await shot('04c-polite-built');
  await wait(3200);
}
await shot('04d-polite-done');
// 5 the conversation: the curt answer first, then polite, then a window seat
await jump('talk'); await wait(2600); await shot('05a-talk-agent');
const pickOpt = async (label) => { const o = page.locator(`${P} .turn .opt`, { hasText: new RegExp(`^${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) }); await o.waitFor({ timeout: 15000 }); await o.click(); };
await page.locator(`${P} .turn .opt`).first().waitFor({ timeout: 15000 }); await shot('05b-talk-choose');
await pickOpt('Lisbon.'); await wait(1500); await shot('05c-talk-curt');
for (let i = 0; i < 10; i++) { if (await page.locator(`${P} .turn .opt`).count()) break; const n = btn('Next'); if (await n.isEnabled().catch(() => false)) await n.click(); await wait(1500); }
await shot('05d-talk-cool-reply');
await pickOpt('Here you are.'); await wait(1400);
for (let i = 0; i < 10; i++) { if (await page.locator(`${P} .turn .opt`).count()) break; const n = btn('Next'); if (await n.isEnabled().catch(() => false)) await n.click(); await wait(1500); }
await pickOpt('Window seat'); await wait(1500);
for (let i = 0; i < 10; i++) { const s = await state(); if (s.passed.includes('talk')) break; const n = btn('Next'); if (await n.isEnabled().catch(() => false)) await n.click(); await wait(1500); }
await wait(2400); await shot('05e-talk-done');
// 6 the bag
await jump('bag'); await wait(3800); await shot('06a-bag');
await page.locator(`${P} .pack .item`).nth(1).click(); await wait(300); await shot('06b-bag-flying'); await wait(900);
await page.locator(`${P} .pack .item`).nth(0).click(); await wait(1800); await shot('06c-bag-done');
// 7 the security question: wrong, right, the pass printed
await jump('packed'); await wait(2400); await shot('07a-packed');
await page.locator(`${P} .answer`).nth(2).click(); await wait(600); await shot('07b-packed-wrong');
await page.locator(`${P} .answer`).nth(0).click(); await wait(2400);
for (let i = 0; i < 40; i++) { if (await page.locator(`${P} .fx-pass`).count()) break; await wait(150); }
await wait(500); await shot('07c-packed-print'); await wait(2500); await shot('07d-packed-ticket');
// 8 ask Amy, live: two lines
await jump('ask'); await wait(2600); await shot('08a-ask');
await page.locator(`${P} .say-form input`).fill('Hello, what time the boarding start?'); await page.locator(`${P} .say-form .primary`).click();
await wait(700); await shot('08b-ask-typing');
await page.waitForFunction(() => !document.querySelector('lesson-player').ui.host.querySelector('.say .typing'), null, { timeout: 30000 }); await wait(1500); await shot('08c-ask-reply');
await page.locator(`${P} .say-form input`).fill('Thank you! And how do I get to gate B23?'); await page.locator(`${P} .say-form .primary`).click();
await page.waitForFunction(() => !document.querySelector('lesson-player').ui.host.querySelector('.say .typing'), null, { timeout: 30000 }); await wait(2500); await shot('08d-ask-done');
console.log('after ask:', JSON.stringify(await state()));
// 9 the gate
await jump('gate'); await wait(4200); await shot('09a-gate');
await page.locator(`${P} .answer`, { hasText: 'B23' }).click(); await wait(600); await shot('09b-gate-wrong');
await page.locator(`${P} .answer`, { hasText: 'B32' }).click(); await wait(1500); await shot('09c-gate-pass');
// 10 the end
await jump('done'); await wait(1600); await shot('10a-done'); await wait(1800); await shot('10b-done');
console.log('end:', JSON.stringify(await state()));
console.log('errors:', errs.length ? errs.join('\n') : 'none');
await browser.close();
