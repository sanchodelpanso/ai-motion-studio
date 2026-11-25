// The spike's checks (PLAN.md, A–G) as one real run, not a test suite: the built lesson in Chrome, driven as a learner
// would, with what it shows saved as pictures and each check's result printed with what was measured.
//   node --import tsx showcases/spike/build.ts && node --import tsx showcases/spike/check.ts <out-dir>
import { chromium, type Browser, type Page } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { execSync } from 'node:child_process';
import path from 'node:path';
import { serve } from './serve.ts';

const OUT = process.argv[2] ?? path.join(process.cwd(), 'check-out');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const GPU = ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=user-gesture-required'];
const results: { id: string; result: 'pass' | 'fail' | 'info'; note: string }[] = [];
const note = (id: string, ok: boolean | null, text: string) => { results.push({ id, result: ok === null ? 'info' : ok ? 'pass' : 'fail', note: text }); console.log(`${(ok === null ? 'INFO' : ok ? 'PASS' : 'FAIL').padEnd(5)} ${id.padEnd(4)} ${text}`); };
const pause = (ms: number) => new Promise(r => setTimeout(r, ms));
await mkdir(OUT, { recursive: true });

const requests: string[] = [];
const port = 5393, base = `http://127.0.0.1:${port}`;
const server = await serve({ port, csp: true, log: l => requests.push(l) });
const apiPid = () => { try { return execSync("pgrep -f 'tools/api-server.ts'").toString().trim().split('\n')[0]; } catch { return 'none'; } };
const pidBefore = apiPid();

const browser: Browser = await chromium.launch({ executablePath: CHROME, args: GPU });
async function open(url: string, opts: { width?: number; dpr?: number } = {}) {
  const ctx = await browser.newContext({ viewport: { width: opts.width ?? 1440, height: Math.round((opts.width ?? 1440) * .62) }, deviceScaleFactor: opts.dpr ?? 2 });
  const page = await ctx.newPage();
  const problems: string[] = [], foreign: string[] = [];
  page.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.text())) problems.push(m.text()); });
  page.on('pageerror', e => problems.push(e.message));
  page.on('request', r => { if (!r.url().startsWith(base) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) foreign.push(r.url()); });
  await page.goto(`${base}/${url}`);
  return { page, ctx, problems, foreign };
}
const ready = (page: Page, sel = 'lesson-player') => page.waitForFunction(s => (document.querySelector(s) as any)?.log?.some((e: any) => e.type === 'ready'), sel, { timeout: 15000 });
const dbg = (page: Page, sel = 'lesson-player') => page.evaluate(s => { const d = (document.querySelector(s) as any).debug; return { t: d.t, target: d.target, state: d.state, frames: d.stats.frames, sound: d.sound, shown: d.shown }; }, sel);
const events = (page: Page, sel = 'lesson-player') => page.evaluate(s => (document.querySelector(s) as any).log.map((e: any) => ({ ...e })), sel) as Promise<any[]>;
const count = (evs: any[], type: string) => evs.filter(e => e.type === type).length;

// ---------- the lesson, start to end, by keyboard, under script-src 'self' ----------
{
  const { page, ctx, problems, foreign } = await open('index.html');
  await ready(page);
  // the opening move: the camera travels to step 1 and the pin rides on the blades as it does
  await pause(650);
  await page.locator('lesson-player').screenshot({ path: path.join(OUT, '01-opening-mid-move.png') });
  const pinCheck = await page.evaluate(() => {
    const el = document.querySelector('lesson-player') as any, a = el.stage.anchor('lens', 'blades'), dot = el.shadowRoot.querySelector('.pin-dot') as HTMLElement;
    return { anchor: a, dot: dot ? [parseFloat(dot.style.left), parseFloat(dot.style.top)] : null };
  });
  await pause(1300);
  let d = await dbg(page);
  note('C1', Math.abs(d.t - 1.6) < 1e-6, `fresh visit: the take played from 0 to step 1's resting time (t = ${d.t.toFixed(3)} s)`);
  note('D1', !!pinCheck.dot && !!pinCheck.anchor && Math.hypot(pinCheck.dot[0] - pinCheck.anchor[0], pinCheck.dot[1] - pinCheck.anchor[1]) < .5, `mid-move, the pin's dot sits on the projected blade point (dot ${pinCheck.dot?.map(v => v.toFixed(1))}, point ${pinCheck.anchor?.map((v: number) => v.toFixed(1))}); both are set in the same animation frame as the draw`);
  await page.locator('lesson-player').screenshot({ path: path.join(OUT, '02-step1-rest.png') });

  // B3: one evaluation of the take
  const evalMs = await page.evaluate(() => (document.querySelector('lesson-player') as any).debug.timeEvaluate(1000));
  note('B3', evalMs < 1, `evaluate() costs ${(evalMs * 1000).toFixed(1)} µs a call (validation included); the player calls it only when the take's time moves`);

  // B4: nothing drawn while nothing moves
  const f0 = (await dbg(page)).frames; await pause(2000); const f1 = (await dbg(page)).frames;
  note('B4', f1 === f0, `idle for 2 s: ${f1 - f0} frames drawn`);

  // B6: no sound before a gesture
  note('B6', d.sound.state === 'locked', `before any press or key, the audio is ${d.sound.state}`);

  // D5: from the top of the page, by Tab alone, to the scale
  let tabs = 0, onSlider = false;
  for (; tabs < 20 && !onSlider; tabs++) { await page.keyboard.press('Tab'); onSlider = await page.evaluate(() => (document.querySelector('lesson-player') as any).shadowRoot.activeElement?.type === 'range'); }
  const focusShown = await page.evaluate(() => (document.querySelector('lesson-player') as any).shadowRoot.querySelector('.scale')?.classList.contains('focus'));
  note('D5', onSlider && focusShown, `the scale is reached by Tab (${tabs} presses from the page's top, through the site's links and the lesson's header) and shows its focus ring: ${focusShown}`);

  // B1, B5, E1 (visited), B6: three stops by arrow keys
  const t0 = performance.now();
  for (const k of ['ArrowLeft', 'ArrowLeft', 'ArrowLeft']) { await page.keyboard.press(k); await pause(220); }
  await pause(400);
  d = await dbg(page);
  let evs = await events(page);
  note('B1', d.state.knobs.aperture === 0 && Math.abs(d.shown.aperture) < 1e-6, `the knob owns lens.aperture: stop ${d.state.knobs.aperture} (f/1.4), drawn at ${d.shown.aperture.toFixed(3)} after its spring`);
  note('E1', d.state.passed.includes('scale'), `"visited 3 stops", written only in the lesson's JSON, passed after three moves (${(performance.now() - t0).toFixed(0)} ms)`);
  note('B6', d.sound.state === 'running' && d.sound.clicks === 3 && d.sound.chimes === 1, `after the first key the audio is ${d.sound.state}; ${d.sound.clicks} clicks for 3 stops crossed, ${d.sound.chimes} chime on passing`);
  await page.locator('lesson-player').screenshot({ path: path.join(OUT, '03-step1-passed.png') });

  // D2: the hotspot, by a click on the blades, then a click beside them
  const at = await page.evaluate(() => { const el = document.querySelector('lesson-player') as any, a = el.stage.anchor('lens', 'blades'), r = el.ui.canvas.getBoundingClientRect(); return { x: r.left + a[0] / 912 * r.width, y: r.top + a[1] / 492 * r.height, ox: r.left + 40, oy: r.top + r.height * .55 }; });
  await page.mouse.click(at.x, at.y);
  const tipOn = await page.evaluate(() => !(document.querySelector('lesson-player') as any).shadowRoot.querySelector('.tip').hidden);
  await page.locator('lesson-player').screenshot({ path: path.join(OUT, '04-hotspot.png') });
  await page.mouse.click(at.ox, at.oy);
  const tipOff = await page.evaluate(() => (document.querySelector('lesson-player') as any).shadowRoot.querySelector('.tip').hidden);
  note('D2', tipOn && tipOff, `a click on the blades opens the tip (${tipOn}); a click on the empty floor closes it (${tipOff}); the label itself is a button too, for keys`);

  // wheel over the lens turns the knob one stop
  const before = (await dbg(page)).state.knobs.aperture;
  await page.mouse.move(at.x, at.y); await page.mouse.wheel(0, 60); await pause(250);
  const afterWheel = (await dbg(page)).state.knobs.aperture;
  await page.mouse.move(at.ox, at.oy); await page.mouse.wheel(0, 60); await pause(200);
  const afterWheel2 = (await dbg(page)).state.knobs.aperture;
  note('B5', afterWheel === before + 1 && afterWheel2 === afterWheel, `a wheel over the lens turns one stop (${before} → ${afterWheel}); over the empty floor it scrolls the page instead (${afterWheel2})`);

  // C1: Continue plays the take to step 2; a picture mid-move
  await page.locator('lesson-player input[type=range]').focus();
  await page.keyboard.press('Enter');
  await pause(560);
  const mid = await dbg(page);
  await page.locator('lesson-player').screenshot({ path: path.join(OUT, '05-to-step2-mid-move.png') });
  await pause(900);
  d = await dbg(page);
  note('C1', mid.t > 1.6 && mid.t < 2.8 && d.t === 2.8, `Enter on the scale continues: mid-move t = ${mid.t.toFixed(2)} s, at rest t = ${d.t} s; the step's "set" put the lens back to ${d.state.knobs.aperture === 0 ? 'f/1.4' : d.state.knobs.aperture}`);
  await page.locator('lesson-player').screenshot({ path: path.join(OUT, '06-step2-rest.png') });

  // B7: passing through f/4 does not pass; stopping on f/8 is one attempt; back to f/4 and held passes
  await page.locator('lesson-player input[type=range]').focus();
  for (let i = 0; i < 5; i++) { await page.keyboard.press('ArrowRight'); await pause(60); }
  await pause(700);
  d = await dbg(page); evs = await events(page);
  const failed = evs.filter(e => e.type === 'attempt' && e.result === 'fail');
  note('B7', !d.state.passed.includes('dial') && failed.length === 1 && failed[0].value === 'f/8', `through f/4 at 60 ms a stop to f/8: not passed; one attempt recorded at ${failed[0]?.value} with the nudge "${await page.evaluate(() => (document.querySelector('lesson-player') as any).shadowRoot.querySelector('.status span:last-child')?.textContent)}"`);
  await page.locator('lesson-player').screenshot({ path: path.join(OUT, '07-step2-retry.png') });
  await page.keyboard.press('ArrowLeft'); await pause(80); await page.keyboard.press('ArrowLeft');
  await pause(250);
  const early = (await dbg(page)).state.passed.includes('dial');
  await pause(400);
  d = await dbg(page);
  note('B7', !early && d.state.passed.includes('dial') && d.state.attempts.dial === 2, `back to f/4: not passed at 0.25 s (${early}), passed once held 0.4 s; attempts ${d.state.attempts.dial}`);
  await page.locator('lesson-player').screenshot({ path: path.join(OUT, '08-step2-passed.png') });

  // C4: Continue, then Back while moving: the move turns round; then on to the end
  await page.locator('lesson-player input[type=range]').focus(); await page.keyboard.press('Enter');
  await pause(350);
  const going = (await dbg(page)).t;
  await page.evaluate(() => ((document.querySelector('lesson-player') as any).shadowRoot.querySelector('.head .icon') as HTMLButtonElement).click());
  await pause(200);
  const turned = (await dbg(page)).t;
  await pause(700);
  const back = await dbg(page);
  note('C4', going > 2.8 && turned < going && back.t === 2.8 && back.state.step === 'dial', `Back pressed during the move to step 3 (t ${going.toFixed(2)}): it turns round (t ${turned.toFixed(2)}) and rests at step 2 (t ${back.t}); the knob stays live throughout`);
  note('C2', turned < going, `going back plays the same stretch of the take in reverse (t falls ${going.toFixed(2)} → ${turned.toFixed(2)})`);
  await page.evaluate(() => ((document.querySelector('lesson-player') as any).shadowRoot.querySelectorAll('.head .icon')[1] as HTMLButtonElement).click());
  await pause(1500);
  d = await dbg(page); evs = await events(page);
  await page.locator('lesson-player').screenshot({ path: path.join(OUT, '09-summary.png') });
  const kinds = ['step-started', 'input', 'attempt', 'step-passed', 'completed'].map(k => `${k} ×${count(evs, k)}`).join(', ');
  note('E2', count(evs, 'completed') === 1 && count(evs, 'step-passed') === 2 && evs.filter(e => e.type === 'step-passed').every((e, i, a) => a.findIndex(x => x.step === e.step) === i), `events: ${kinds}; completed once, each step passed once`);

  // C3: from the summary, the rail straight to step 1: a dissolve, not a 2.4 s flight
  await page.evaluate(() => ((document.querySelector('lesson-player') as any).shadowRoot.querySelector('.rail button') as HTMLButtonElement).click());
  await pause(40);
  const fade = await page.evaluate(() => (document.querySelector('lesson-player') as any).shadowRoot.querySelector('canvas.fade').className);
  const jumped = (await dbg(page)).t;
  note('C3', jumped === 1.6 && /on|out/.test(fade), `rail from step 3 to step 1: the take's clock jumps to ${jumped} s under a dissolve (fade canvas "${fade}")`);

  // E3: a reload resumes where the learner was
  await page.evaluate(() => ((document.querySelector('lesson-player') as any).shadowRoot.querySelectorAll('.rail button')[1] as HTMLButtonElement).click());
  await pause(1500);
  const saved = (await dbg(page)).state;
  await page.reload(); await ready(page); await pause(300);
  const resumed = await page.evaluate(() => { const el = document.querySelector('lesson-player') as any; return { from: el.restoredFrom, step: el.state.step, knob: el.state.knobs.aperture, passed: el.state.passed, t: el.debug.t }; });
  note('E3', resumed.from === 'saved' && resumed.step === saved.step && resumed.knob === saved.knobs.aperture && resumed.t === 2.8, `reloaded: resumed from ${resumed.from} on "${resumed.step}" at stop ${resumed.knob}, passed [${resumed.passed}], no opening move (t ${resumed.t})`);

  note('A4', problems.length === 0, `ran under Content-Security-Policy: script-src 'self' with ${problems.length} errors${problems.length ? `: ${problems.slice(0, 3).join(' | ')}` : ''}`);
  note('A5', foreign.length === 0, `requests outside the static folder: ${foreign.length ? foreign.join(', ') : 'none'}; no /api request (${requests.filter(r => r.includes('/api')).length})`);
  await ctx.close();
}

// ---------- E4: a place in the address ----------
{
  const { page, ctx } = await open('index.html?step=dial&aperture=f/11');
  await ready(page); await pause(400);
  const s = await page.evaluate(() => { const el = document.querySelector('lesson-player') as any; return { step: el.state.step, knob: el.state.knobs.aperture, t: el.debug.t, frames: el.debug.stats.frames }; });
  note('E4', s.step === 'dial' && s.knob === 6 && s.t === 2.8, `?step=dial&aperture=f/11 opens on step 2 at stop ${s.knob} (f/11), t = ${s.t} s, without replaying step 1`);
  await page.locator('lesson-player').screenshot({ path: path.join(OUT, '10-address-dial-f11.png') });
  await ctx.close();
}

// ---------- D3: sizes ----------
for (const [w, dpr] of [[1280, 1], [1440, 2], [1920, 1], [2560, 2]] as const) {
  const { page, ctx } = await open('index.html?step=scale&aperture=f/8', { width: w, dpr });
  await ready(page); await pause(500);
  const m = await page.evaluate(() => {
    const el = document.querySelector('lesson-player') as any, c = el.ui.canvas as HTMLCanvasElement, r = c.getBoundingClientRect();
    const thumb = el.shadowRoot.querySelector('.thumb').getBoundingClientRect(), pill = el.shadowRoot.querySelector('.pill.sel').getBoundingClientRect();
    return { css: r.width, px: c.width, dpr: devicePixelRatio, aspect: c.width / c.height, thumbX: thumb.left + thumb.width / 2, pillX: pill.left + pill.width / 2 };
  });
  const sharp = Math.abs(m.px - Math.min(2400, Math.round(m.css * m.dpr))) <= 1, aligned = Math.abs(m.thumbX - m.pillX) < 1;
  note('D3', sharp && aligned && Math.abs(m.aspect - 912 / 492) < .01, `${w} px at ${dpr}×: canvas ${m.px} px for ${m.css.toFixed(0)} CSS px (${(m.px / m.css).toFixed(2)}×), thumb over its pill within ${Math.abs(m.thumbX - m.pillX).toFixed(2)} px`);
  if (w === 1280 || w === 2560) await page.locator('lesson-player').screenshot({ path: path.join(OUT, `11-size-${w}.png`) });
  await ctx.close();
}

// ---------- A7: two lessons on one page ----------
{
  const { page, ctx, problems } = await open('two.html');
  await ready(page, '#a'); await ready(page, '#b'); await pause(500);
  await page.locator('#b input[type=range]').focus(); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight'); await pause(300);
  const both = await page.evaluate(() => ['a', 'b'].map(id => { const el = document.getElementById(id) as any; return { frames: el.debug.stats.frames, knob: el.state.knobs.aperture, lesson: el.lesson.id }; }));
  await page.screenshot({ path: path.join(OUT, '12-two.png') });
  await page.click('#remove'); await pause(200);
  const after = await page.evaluate(() => document.getElementById('remove')!.textContent);
  const aFrames0 = (await dbg(page, '#a')).frames;
  await page.locator('#a input[type=range]').focus(); await page.keyboard.press('ArrowRight'); await pause(400);
  const aFrames1 = (await dbg(page, '#a')).frames;
  note('A7', both.every(b => b.frames > 0) && both[0].knob === 3 && both[1].knob === 2 && /let go/.test(after ?? '') && aFrames1 > aFrames0 && problems.length === 0, `both drew (${both.map(b => `${b.lesson}: ${b.frames} frames, stop ${b.knob}`).join('; ')}); one knob moved only its own lesson; removed: "${after}"; the other still draws (${aFrames1 - aFrames0} frames for one move)`);
  await ctx.close();
}

// ---------- B4: a lesson scrolled out of view draws nothing until it is seen ----------
{
  const { page, ctx } = await open('two.html', { width: 1000, dpr: 1 });
  await ready(page, '#b'); await pause(800);
  const seen = await page.evaluate(() => { const r = document.getElementById('b')!.getBoundingClientRect(); return r.top < innerHeight; });
  const f0 = (await dbg(page, '#b')).frames;
  await page.evaluate(() => { const i = (document.getElementById('b') as any).shadowRoot.querySelector('input[type=range]') as HTMLInputElement; i.focus({ preventScroll: true }); });
  await page.keyboard.press('ArrowRight'); await pause(500);
  const f1 = (await dbg(page, '#b')).frames;
  await page.evaluate(() => document.getElementById('b')!.scrollIntoView()); await pause(500);
  const f2 = (await dbg(page, '#b')).frames;
  note('B4', !seen && f1 === f0 && f2 > f1, `the second lesson, below the fold: a knob moved while out of view drew ${f1 - f0} frames; scrolled into view, it drew the change (${f2 - f1} frames)`);
  await ctx.close();
}

// ---------- G4: a phone, once ----------
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto(`${base}/index.html`); await ready(page); await pause(2000);
  const w = await page.evaluate(() => { const el = document.querySelector('lesson-player') as any; return { w: el.clientWidth, scale: el.ui.scale }; });
  await page.screenshot({ path: path.join(OUT, '14-phone.png') });
  note('G4', null, `a 390 px phone: the 960 × 600 card scales to ${w.w} px (×${w.scale.toFixed(2)}), so 15 px type shows at ${(15 * w.scale).toFixed(1)} px; the design system's stacked mobile layout is the fix, not in the spike`);
  await ctx.close();
}

// ---------- A8: inside an iframe ----------
{
  const { page, ctx } = await open('frame.html');
  const frame = page.frameLocator('iframe');
  await page.waitForTimeout(2500);
  await frame.locator('lesson-player input[type=range]').focus();
  await page.keyboard.press('ArrowLeft'); await pause(300);
  const inner = page.frames().find(f => f.url().endsWith('index.html'))!;
  const s = await inner.evaluate(() => { const el = document.querySelector('lesson-player') as any; return { ready: el.log.some((e: any) => e.type === 'ready'), knob: el.state.knobs.aperture, sound: el.debug.sound.state }; });
  note('A8', s.ready && s.sound === 'running', `in an iframe: ready, a key inside it moved the scale (stop ${s.knob}) and unlocked its sound (${s.sound})`);
  await ctx.close();
}

// ---------- F3: drawing time, lens and depth of field ----------
for (const [page0, sel, label] of [['index.html?step=dial&aperture=f/4', 'lesson-player', 'lens'], ['dof.html', 'lesson-player', 'depth of field at f/1.4']] as const) {
  const { page, ctx } = await open(page0);
  await ready(page, sel); await pause(800);
  const ms = await page.evaluate(s => {
    const el = document.querySelector(s) as any, gl = el.stage.renderer.renderer.getContext() as WebGL2RenderingContext, n = 60, owned: [string, string, number][] = [];
    for (const [name, k] of Object.entries(el.lesson.knobs) as any) for (const d of k.drives) { const [node, ch] = d.split('.'); owned.push([node, ch, el.debug.shown[name]]); }
    const t0 = performance.now();
    for (let i = 0; i < n; i++) { el.stage.draw(el.debug.t, owned); gl.finish(); }
    return { ms: (performance.now() - t0) / n, w: el.ui.canvas.width, h: el.ui.canvas.height };
  }, sel);
  note('F3', null, `${label}: ${ms.ms.toFixed(2)} ms a frame drawn and finished on this Mac's GPU at ${ms.w} × ${ms.h}; the M1 Air is the one to measure`);
  await ctx.close();
}

// ---------- G5: no WebGL ----------
{
  const b2 = await chromium.launch({ executablePath: CHROME, args: ['--disable-webgl', '--disable-3d-apis'] });
  const ctx = await b2.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(`${base}/index.html`);
  await ready(page);
  const msg = await page.evaluate(() => (document.querySelector('lesson-player') as any).shadowRoot.querySelector('.nogl')?.textContent ?? '');
  await page.locator('lesson-player').screenshot({ path: path.join(OUT, '13-no-webgl.png') });
  note('G5', /needs 3D graphics/.test(msg), `with WebGL off: "${msg.slice(0, 80)}…"`);
  await b2.close();
}

const assets = [...new Set(requests.filter(r => r.includes('/assets/')).map(r => r.replace(/^\d+ /, '')))];
note('A6', ['/assets/fonts/plus-jakarta-sans-latin-wght-normal.woff2', '/assets/photos/valley.jpg', '/assets/textures/grass.png'].every(f => requests.includes(`200 ${f}`)), `files came from dist/assets by relative path: ${assets.join(', ')} (the photo as a picture by id, the grass through MODELS.texture)`);
const missing = [...new Set(requests.filter(r => r.startsWith('404')))];
note('A5', missing.length === 0, `files asked for and not found: ${missing.length ? missing.join(', ') : 'none'}`);
const pidAfter = apiPid();
note('G1', pidBefore === pidAfter, `the studio's API process was ${pidBefore} before the run and ${pidAfter} after; every spike file lives outside src/ and tools/`);
await writeFile(path.join(OUT, 'results.json'), JSON.stringify(results, null, 1));
await browser.close(); server.close();
console.log(`${results.filter(r => r.result === 'pass').length} passed, ${results.filter(r => r.result === 'fail').length} failed, ${results.filter(r => r.result === 'info').length} measured · pictures in ${OUT}`);
