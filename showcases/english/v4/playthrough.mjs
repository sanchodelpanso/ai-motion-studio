// Plays the airport lesson, version 4, as a learner would (the player alone, lesson-check.html): every step by clicks,
// drags and the microphone (a fake one), with wrong answers along the way, photographing its states.
//   node showcases/english/v4/playthrough.mjs <out-dir> [first step id]
import { chromium } from 'playwright';
const OUT = process.argv[2], FROM = process.argv[3] ?? 'intro';
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--mute-audio', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 810 }, permissions: ['microphone'], acceptDownloads: true });
const page = await ctx.newPage(), errs = [];
// (the learner's speech pretended, as in a recording of the lesson; --silent: a browser with no recogniser)
const SILENT = process.argv.includes('--silent');
if (!SILENT) await page.addInitScript(() => { globalThis.__lessonSpeech = 'demo'; });
page.on('pageerror', e => errs.push(`PAGE ${e.message}`)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); }); page.on('response', r => { if (r.status() >= 400) errs.push(`${r.status()} ${r.url()}`); });
await page.goto('http://127.0.0.1:5173/lesson-check.html?board=check-in-at-the-airport', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__lessonCheck?.ready, null, { timeout: 90000 });
const wait = ms => page.waitForTimeout(ms), P = 'lesson-player';
const shot = async n => { await page.screenshot({ path: `${OUT}/${n}.png` }); console.log('shot', n); };
const at = async name => page.evaluate(a => document.querySelector('lesson-player').stage.anchor('stage', a), name);
const tap = async name => { const p = await at(name); if (!p) throw new Error(`no anchor ${name}`); await page.mouse.click(p[0], p[1]); };
const rest = () => page.waitForFunction(() => { const d = document.querySelector('lesson-player').debug; return d.t === d.target; }, null, { timeout: 15000 });
const cta = () => page.locator(`${P} .ed-cta`), ctaReady = t => page.waitForFunction(t => { const b = document.querySelector('lesson-player').shadowRoot.querySelector('.ed-cta'); return b && !b.hidden && !b.disabled && (!t || b.textContent.includes(t)); }, t, { timeout: 45000 });
const next = async () => { const d = page.locator(`${P} .ed-done:visible`); if (await d.count()) await d.first().click(); else { await ctaReady(); await cta().click(); } await rest(); };
const quiet = () => page.waitForFunction(() => !document.querySelector('lesson-player').voice?.playing, null, { timeout: 30000 });
const btn = (t, sel = 'button') => page.locator(`${P} ${sel}`, { hasText: t }).first();
const state = () => page.evaluate(() => { const p = document.querySelector('lesson-player'); return { step: p.where.step, passed: p.state.passed, facts: p.state.facts, spoken: p.state.spoken }; });
const steps = {
  intro: async () => { await page.evaluate(() => { const p = document.querySelector('lesson-player'); p.reset(); }); await rest(); await wait(900); await shot('01a'); await wait(5000); await shot('01b'); await next(); },
  desk: async () => { await wait(1500); await ctaReady('Speak'); await wait(300); await cta().click(); await wait(2600); await shot('02a-listening'); await page.waitForSelector(`${P} .ed-done:visible`, { timeout: 20000 }); await wait(400); await shot('02b-done'); if (await btn('Your voice').isEnabled()) await btn('Your voice').click(); await wait(400); await page.locator(`${P} .pw`).nth(3).click(); await wait(500); await shot('02c-word'); await tap('suitcase'); await wait(700); await shot('02d-prop'); await next(); },
  listen: async () => { await wait(3000); await quiet(); await tap('row-BA520'); await wait(600); await shot('03a-wrong'); await tap('row-BA502'); await wait(1400); await shot('03b-gate'); await btn('Gate 40', '.ed-opt').click(); await wait(500); await shot('03c-wrong'); await btn('Gate 14', '.ed-opt').click(); await wait(1100); await shot('03d-flip'); await wait(1600); await shot('03e-done'); await next(); },
  polite: async () => {
    await wait(700); await btn('Try blunt').click(); await wait(1900); await shot('04a-blunt'); await quiet(); await wait(300); await shot('04b-blunt-note');
    for (let k = 0; k < 3; k++) {
      const tiles = await page.evaluate(k => document.querySelector('lesson-player').lesson.steps.find(s => s.id === 'polite').ed.sentences[k].tiles, k);
      const tile = t => page.locator(`${P} .ed-pool .ed-tile`).filter({ hasText: new RegExp(`^${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/-/g, '[-\u2011]')}$`) }).first();
      if (k === 2) { for (const t of [...tiles.slice(0, 5), 'does', tiles[6], tiles[7]]) { await tile(t).click(); await wait(50); } await wait(300); await shot('04c-wrong'); for (let i = 0; i < 3; i++) { await page.locator(`${P} .ed-build .ed-tile`).last().click(); await wait(40); } for (const t of tiles.slice(5)) await tile(t).click(); }
      else for (const t of tiles) { await tile(t).click(); await wait(50); }
      await wait(700); if (k !== 1) await shot(`04d-built${k}`);
      await page.waitForSelector(`${P} .ed-mic.cue`, { timeout: 20000 }); await page.locator(`${P} .ed-mic.cue`).first().click(); await page.waitForSelector(`${P} .ed-nextbtn.ed-act`, { timeout: 20000 }); await wait(300); if (k === 0) await shot('04d-said'); await page.locator(`${P} .ed-nextbtn.ed-act`).click(); await wait(400);
    }
    await shot('04e-done'); await next();
  },
  seat: async () => { await wait(1500); await ctaReady('Speak'); await wait(300); await shot('05a'); await cta().click(); await wait(2000); await shot('05b-listening'); await ctaReady('Change'); await wait(300); await shot('05c-upgrade'); await cta().click(); await wait(600); await shot('05d-printing'); await wait(1300); await shot('05e-done'); await next(); },
  bag: async () => {
    await wait(1500); await quiet(); await wait(300); await shot('06a');
    const drag = async (from, to, name) => { await page.mouse.move(...from); await page.mouse.down(); await page.mouse.move(from[0] + 30, from[1] - 60, { steps: 6 }); await page.mouse.move(...to, { steps: 10 }); if (name) await shot(name); await page.mouse.up(); await wait(1000); };
    await ctaReady('Ask'); await shot('06a2-ask'); await cta().click(); await wait(4200); await quiet(); await wait(300);
    const hold = await at('holdall');
    await drag(await at('item-bottle'), [hold[0], hold[1] + 60], '06b-dragging'); await wait(1200); await shot('06c-bottle');
    await quiet(); await btn('lb', '.ed-unit button').click(); await wait(500); await shot('06d-lb'); await btn('kg', '.ed-unit button').click();
    await tap('item-shoes'); await wait(1200); await shot('06e-shoes');
    await tap('item-jacket'); await wait(1600); await shot('06f-jacket'); await wait(2600); await shot('06g-done');
    await next();
  },
  security: async () => { await wait(1500); await quiet(); await wait(300); await shot('07a'); await btn('packed myself.', '.ed-reply').click(); await wait(1200); await shot('07b-say'); await wait(2400); await quiet(); await wait(800); await shot('07c-slip'); await btn('no liquids', '.ed-reply').click(); await wait(3500); await quiet(); await wait(900); await shot('07d-callback'); await quiet(); await ctaReady(); await wait(400); await shot('07e-done'); await next(); },
  ask: async () => { await wait(1500); await quiet(); await wait(400); await btn('Recall').click(); await wait(300); await shot('08a-recall'); await btn('Guided').click(); for (let i = 0; i < 3; i++) { await page.locator(`${P} .ed-askmic:not(:disabled)`).first().click(); await wait(5200); if (i === 1) await shot('08b-gate'); await quiet(); await wait(700); } await shot('08c-done'); await next(); },
  update: async () => { await wait(4500); await shot('09a'); for (const [w, r] of [['Yes: Gate 40', 'No: still'], ['09:50', '10:10'], ['Right', 'Left']]) { await btn(w, '.ed-opt').click(); await wait(400); if (w === '09:50') await shot('09b-wrong'); await btn(r, '.ed-opt').click(); await wait(1900); } await wait(1600); await shot('09c-done'); const bar = await page.locator(`${P} .ed-wavebar`).boundingBox(); await page.mouse.click(bar.x + bar.width * .55, bar.y + bar.height / 2); await wait(900); await shot('09d-scrub'); await next(); },
  done: async () => { await wait(2400); await shot('10a'); await btn('Amy', '.ed-recaps .amy').click(); await wait(700); await btn('Save 5').click(); await wait(300); await shot('10b'); const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 8000 }), cta().click()]); await dl.saveAs(`${OUT}/pass.png`); console.log('download', dl.suggestedFilename()); await page.locator(`${P} .ed-pill.chip`).click(); await wait(400); await shot('10c-sheet'); await page.keyboard.press('Escape'); await page.locator(`${P} .ed-sheet .x`).click({ timeout: 1500 }).catch(() => {}); await page.locator(`${P} .ed-pill.step`).click(); await wait(300); await shot('10d-menu'); await page.keyboard.press('Escape'); await page.locator(`${P} .ed-done:visible`).click(); await wait(900); await shot('10e-end'); await page.locator(`${P} .end .go`).click(); await wait(2200); await shot('10f-again'); },
};
const ids = Object.keys(steps), i0 = ids.indexOf(FROM);
if (i0 > 0) { await page.evaluate(s => document.querySelector('lesson-player').jump(s, {}), FROM); await rest(); await wait(300); }
for (const id of ids.slice(i0)) { try { await steps[id](); } catch (e) { console.log('FAIL', id, e.message.split('\n')[0]); await shot(`fail-${id}`); const n = ids[ids.indexOf(id) + 1]; if (n) { await page.evaluate(s => document.querySelector('lesson-player').jump(s, {}), n); await rest(); } } }
console.log(JSON.stringify(await state()));
console.log([...new Set(errs)].slice(0, 12).join('\n'));
await browser.close();
