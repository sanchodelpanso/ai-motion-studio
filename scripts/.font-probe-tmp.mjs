import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
const page = await browser.newPage();
page.on('console', m => console.log('console:', m.text().slice(0, 200)));
await page.goto(process.argv[2] + '/mg-render.html');
await page.waitForTimeout(2500);
const r = await page.evaluate(async () => {
  const faces = []; document.fonts.forEach(f => { if (/archivo/i.test(f.family)) faces.push([f.family, f.stretch, f.status]); });
  const c = document.createElement('canvas'); c.width = 900; c.height = 200; const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, 900, 200); x.fillStyle = '#222';
  x.font = '800 90px "Archivo Extra Condensed", "Archivo Variable", sans-serif'; x.fillText('1 SECOND NS', 10, 90);
  x.font = '500 50px "Archivo Semi Condensed", "Archivo Variable", sans-serif'; x.fillText('really 0.3 ns', 10, 170);
  return { faces, check: document.fonts.check('800 20px "Archivo Extra Condensed"'), url: c.toDataURL() };
});
console.log(JSON.stringify(r.faces), r.check);
writeFileSync(process.argv[3], Buffer.from(r.url.split(',')[1], 'base64'));
await browser.close();
