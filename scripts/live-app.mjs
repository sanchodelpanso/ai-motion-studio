// Looks at the creator's OPEN app (not a fresh page): what board and view it shows, whether its HTML stage started,
// and a screenshot. Opens the Electron main process's inspector (SIGUSR1), asks the page, and closes the inspector.
//   node scripts/live-app.mjs                → pages, and for a board page: its stage iframe, frame tags, errors
//   node scripts/live-app.mjs --shot <png>   → also a screenshot of the board page
//   node scripts/live-app.mjs --eval "<js>"  → evaluates <js> in the Electron main process (require('electron') works)
import { execSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const pid = execSync('ps -axo pid=,command=').toString().split('\n')
  .map(l => l.trim().match(/^(\d+)\s+(.*)$/)).filter(Boolean)
  .find(([, , c]) => c.includes(`${ROOT}/node_modules/electron/dist/Electron.app/Contents/MacOS/Electron`))?.[1];
if (!pid) { console.log('The app (npm run app) is not running from this checkout.'); process.exit(1); }
process.kill(Number(pid), 'SIGUSR1');
let list;
for (let i = 0; i < 30 && !list; i++) { try { list = await (await fetch('http://127.0.0.1:9229/json/list')).json(); } catch { await new Promise(r => setTimeout(r, 100)); } }
if (!list?.length) { console.log('The inspector did not open on 9229.'); process.exit(1); }
const ws = new WebSocket(list[0].webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r));
let id = 0; const pending = new Map();
ws.addEventListener('message', e => { const m = JSON.parse(e.data); pending.get(m.id)?.(m); pending.delete(m.id); });
const send = (method, params) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const main = async expression => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, includeCommandLineAPI: true, returnByValue: true });
  if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 500));
  return r.result?.result?.value;
};
try {
  if (args[0] === '--eval') console.log(JSON.stringify(await main(args[1]), null, 1));
  else {
    const pages = await main(`require('electron').webContents.getAllWebContents().map(w => ({ id: w.id, url: w.getURL() }))`);
    for (const p of pages) console.log(`page ${p.id}: ${p.url}`);
    const boardPage = pages.find(p => /storyboard\.html/.test(p.url));
    if (boardPage) {
      const state = await main(`require('electron').webContents.fromId(${boardPage.id}).executeJavaScript(${JSON.stringify(`(() => {
        const f = document.querySelector('iframe.stage');
        let stage = 'no stage iframe (the board has no doc.stage, or this view does not draw it)';
        if (f) { try { const s = f.contentWindow.__stage; stage = s ? 'started, duration ' + s.duration + ' s' : 'page loaded but window.__stage is not set'; } catch (e) { stage = 'cannot read: ' + e.message; } }
        return { stageSrc: f && f.getAttribute('src'), stageVisible: f && f.style.visibility, stage,
          tags: [...document.querySelectorAll('.frame-tag')].map(e => e.textContent),
          view: [...document.querySelectorAll('[role=radio][aria-checked=true]')].map(b => b.textContent).slice(0, 2) };
      })()`)})`);
      console.log(JSON.stringify(state, null, 1));
      const shot = args[args.indexOf('--shot') + 1];
      if (args.includes('--shot') && shot) {
        const b64 = await main(`require('electron').webContents.fromId(${boardPage.id}).capturePage().then(i => i.toPNG().toString('base64'))`);
        writeFileSync(shot, Buffer.from(b64, 'base64')); console.log(`screenshot: ${shot}`);
      }
    }
  }
} finally {
  // closing the inspector drops this socket before it answers: sent without waiting
  ws.send(JSON.stringify({ id: ++id, method: 'Runtime.evaluate', params: { expression: `require('inspector').close()`, includeCommandLineAPI: true } }));
  await new Promise(r => setTimeout(r, 300)); ws.close();
}
