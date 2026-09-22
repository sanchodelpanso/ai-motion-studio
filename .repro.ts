import { chromium } from 'playwright';
import { existsSync } from 'node:fs';
const mac = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser = await chromium.launch({ executablePath: existsSync(mac) ? mac : undefined });
const page = await browser.newPage({ viewport: { width: 1512, height: 1100 } });
const errors: string[] = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message.split('\n')[0]));
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text().slice(0, 200)); });
await page.goto('http://127.0.0.1:5173/?scene=zz-repro');
await page.locator('.timeline .bar').first().waitFor();
await page.locator('.row', { hasText: 'appear fade slots' }).locator('.lane-head').click();
await page.getByText('Advanced JSON', { exact: true }).click();
await page.getByLabel('Step JSON').fill('{ "do": "appear", "target": "missing" }');
await page.getByRole('button', { name: /Apply JSON/ }).click();
await page.getByRole('button', { name: /memory-block\.json/ }).click();
await page.getByRole('button', { name: /zz-repro\.json/ }).click();
await page.locator('.issues').waitFor();
// count renders of the timeline rows over a second
const churn = await page.evaluate(() => new Promise<number>(resolve => {
  let n = 0; const obs = new MutationObserver(list => { n += list.length; });
  obs.observe(document.querySelector('.timeline')!, { childList: true, subtree: true, attributes: true });
  setTimeout(() => { obs.disconnect(); resolve(n); }, 1000);
}));
console.log('timeline DOM mutations in 1s:', churn);
const status = await page.getByRole('status').first().textContent();
console.log('status:', status);
try {
  await page.locator('.row', { hasText: 'appear pop missing' }).locator('.lane-head').click({ timeout: 4000 });
  console.log('click ok');
} catch (e) { console.log('CLICK FAILED:\n' + (e as Error).message.split('\n').slice(0, 25).join('\n')); }
console.log(errors.slice(0, 10).join('\n') || 'no console errors');
await browser.close();
