// Every rewritten scene of a look beside its original at six moments, drawn by the engine as it is now: one sheet per
// scene in renders/sg/<look>-<version>/<app>.check.jpg, and each scene's warnings. For checking after an engine change.
//   npx tsx tools/sg/sheets.ts <library-look> <version> [app…]
import { readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { showcaseDoc, type LibraryLook } from '../../src/looks/library.ts';
import type { Kit, SceneDoc, Theme } from '../../src/sg/types.ts';
import { animaticSource, transitionOf } from '../../src/storyboard/animatic.ts';
import { ROOT } from '../scene-store.ts';
import { closeFrames, renderOriginal, renderRewrite, sheet } from './frames.ts';

const [lookId, version, ...only] = process.argv.slice(2);
if (!lookId || !version) { console.log('Usage: sheets.ts <library-look> <version> [app…]'); process.exit(1); }
const LIB = path.join(ROOT, 'library'), themeId = `${lookId}-${version}`, DIR = path.join(LIB, 'sg', 'looks', themeId);
const look = JSON.parse(await readFile(path.join(LIB, 'looks', `${lookId}.json`), 'utf8')) as LibraryLook, lv = look.versions.find(v => v.id === version)!;
const theme = JSON.parse(await readFile(path.join(DIR, 'theme.json'), 'utf8')) as Theme, kit = JSON.parse(await readFile(path.join(LIB, 'sg', 'kit.json'), 'utf8')) as Kit;
const show = showcaseDoc(look, lv);
for (const f of (await readdir(path.join(DIR, 'scenes'))).filter(f => f.endsWith('.json'))) {
  const doc = JSON.parse(await readFile(path.join(DIR, 'scenes', f), 'utf8')) as SceneDoc, app = doc.id;
  if (only.length && !only.includes(app)) continue;
  const sc = show.scenes.find(s => s.id === app)!, d = sc.end - sc.start, tr = transitionOf(sc);
  const times = [0.12, 0.3, 0.45, 0.6, 0.78, 0.95].map(k => Math.round(d * k * 100) / 100);
  const [o, r] = await Promise.all([renderOriginal(animaticSource(lv.sketch!.style, lv.sketch!.scenes[app], tr).source, d, times), renderRewrite({ ...doc, duration: d, transition: tr }, theme, kit, times)]);
  await writeFile(path.join(ROOT, 'renders', 'sg', themeId, `${f.replace(/\.json$/, '')}.check.jpg`), Buffer.from(await sheet(times.map((t, i) => ({ label: `${t.toFixed(2)} s`, frames: [o[i], r.frames[i]] })), ['original', 'rewrite (engine now)']), 'base64'));
  console.log(`${app}: ${r.warnings.length} warnings, ${r.errors.length} errors${[...r.warnings, ...r.errors].slice(0, 4).map(w => `\n  - ${w}`).join('')}`);
}
await closeFrames();
