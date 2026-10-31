// npm run share [-- --port 5174]: the studio reachable from elsewhere in one command. Starts this project's studio on
// the port (or uses the one already there, if it is this project's), opens a Cloudflare quick tunnel to it, saves the
// tunnel's address as the Share base (POST /api/share/base, as the Share dialog does), and prints the owner link and
// every open invite on the new address. Ctrl+C closes the tunnel and the studio it started.
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA_ROOT = process.env.CS_MOTION_DATA ? path.resolve(process.env.CS_MOTION_DATA) : ROOT;
const SHARES_FILE = path.join(DATA_ROOT, 'renders', 'share', 'shares.json');
const arg = process.argv.indexOf('--port');
const PORT = Number(arg > 0 ? process.argv[arg + 1] : process.env.SHARE_PORT ?? 5174);
const LOCAL = `http://127.0.0.1:${PORT}`;

const children = [];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const shares = () => { try { return JSON.parse(readFileSync(SHARES_FILE, 'utf8')); } catch { return null; } };
const say = text => console.log(`\x1b[36m[share]\x1b[0m ${text}`);

function stop(code = 0) {
  for (const child of children) if (child.exitCode === null) child.kill('SIGTERM');
  process.exit(code);
}
process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));

/** What answers on the port: nothing, this project's studio (it knows our owner key), or something else. */
async function whoIsOn() {
  const key = shares()?.ownerKey;
  try {
    const res = await fetch(`${LOCAL}/owner/${key ?? 'x'.repeat(32)}`, { redirect: 'manual' });
    return key && res.status === 302 ? 'ours' : 'other';
  } catch { return 'free'; }
}

async function studio() {
  const who = await whoIsOn();
  if (who === 'ours') return say(`Using the studio already running on port ${PORT}.`);
  if (who === 'other') {
    console.error(`Port ${PORT} is taken by something that is not this project's studio (another copy of the app?).\nStop it, or pick another port: npm run share -- --port 5180`);
    process.exit(1);
  }
  say(`Starting the studio on port ${PORT}…`);
  const vite = spawn(process.execPath, [path.join(ROOT, 'node_modules/vite/bin/vite.js'), '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'], { cwd: ROOT, stdio: 'inherit' });
  children.push(vite);
  vite.on('exit', code => { say(`The studio stopped (${code}).`); stop(code ?? 1); });
  for (let i = 0; i < 60; i++) { if (await whoIsOn() === 'ours') return; await sleep(500); }
  console.error('The studio did not come up in 30 s.');
  stop(1);
}

/** Opens the quick tunnel and resolves with its https address. */
function tunnel() {
  return new Promise((resolve, reject) => {
    const cf = spawn('npx', ['--yes', 'cloudflared', 'tunnel', '--no-autoupdate', '--url', `http://localhost:${PORT}`], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
    children.push(cf);
    let log = '', found = false;
    const read = chunk => {
      log = (log + chunk).slice(-8000);
      // Ready once it has its address and a connection to Cloudflare's edge.
      const url = /https:\/\/[a-z0-9-]+\.trycloudflare\.com/.exec(log)?.[0];
      if (url && /Registered tunnel connection/.test(log) && !found) { found = true; resolve(url); }
    };
    cf.stdout.on('data', read);
    cf.stderr.on('data', read);
    cf.on('exit', code => {
      if (!found) return reject(new Error(`cloudflared exited (${code}) before giving an address:\n${log.slice(-2000)}`));
      say(`The tunnel closed (${code}).`);
      stop(code ?? 1);
    });
  });
}

await studio();
say('Opening a Cloudflare tunnel…');
const base = await tunnel().catch(error => { console.error(error.message); stop(1); });

const saved = await fetch(`${LOCAL}/api/share/base`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ base }) });
if (!saved.ok) { console.error(`Could not save the address as the Share base: ${saved.status} ${await saved.text()}`); stop(1); }

// Never look the new address up from here: asked before Cloudflare's DNS has the name, the router caches "no such
// site" and this computer cannot open the links for minutes. A few seconds after the edge connection it resolves.
await sleep(5000);

const s = shares();
say(`Tunnel up and saved as the Share base: ${base}`);
if (s?.ownerKey) say(`You (whole studio):  ${base}/owner/${s.ownerKey}`);
for (const i of (s?.invites ?? []).filter(i => !i.revoked)) say(`Invite ${i.label ? `for ${i.label} ` : ''}(${i.board}):  ${base}/invite/${i.token}`);
say('If this computer says the site cannot be reached, its DNS cached the name too early: wait a minute, or flush it with sudo dscacheutil -flushcache; sudo killall -HUP mDNSResponder');
say('Ctrl+C closes the tunnel.');
