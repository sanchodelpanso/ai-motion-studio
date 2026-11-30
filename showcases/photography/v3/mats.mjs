// The toys' materials as the stage draws them (roughness, metal, maps, glow), read from the live lesson page:
//   node showcases/photography/v3/mats.mjs [name pattern]
import { chromium } from 'playwright';
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1720, height: 1050 } });
await page.goto('http://127.0.0.1:5173/storyboard.html?board=demystifying-aperture&tab=lesson', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => !!document.querySelector('lesson-player')?.where, null, { timeout: 90000 });
await new Promise(r => setTimeout(r, 7000));
const out = await page.evaluate((pat) => {
  const st = document.querySelector('lesson-player').stage, rows = [], re = new RegExp(pat);
  for (const n of st.renderer.shown()) n.obj.traverse(o => {
    if (!o.isMesh) return; const nm = o.name || o.parent?.name || '';
    if (!re.test(nm) && !re.test(o.parent?.name || '')) return;
    const m = o.material; rows.push({ name: nm, parent: o.parent?.name, type: m.type, rough: m.roughness, metal: m.metalness, rmap: !!m.roughnessMap, mmap: !!m.metalnessMap, same: m.roughnessMap === m.metalnessMap, rsize: m.roughnessMap?.image?.width, map: m.map?.image?.width, em: m.emissive?.getHexString?.(), emI: m.emissiveIntensity, emMap: m.emissiveMap?.image?.width, env: m.envMapIntensity, lm: m.lightMapIntensity, tris: (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3 });
  });
  return rows;
}, process.argv[2] ?? '^(car|engine|tender|coach)');
for (const r of out) console.log(JSON.stringify(r));
await browser.close();
