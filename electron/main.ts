// Explanation Motion Studio: the studio as a desktop app. It is a window around the same dev server `npm run dev`
// starts, so the pages, the dev server's own API, the API process and its runs, and the agents, Blender and ffmpeg they start all
// work as they do in a browser.
//
// Packaged, the code (and its node_modules) is inside the app, read-only, and runs on Electron's own Node. The work
// (storyboards, scenes, renders, Blender shots and the look library) is in a data folder of its own, by default
// Documents/Explanation Motion Studio, which the shipped look library is copied into on first launch. Run from the
// checkout (npm run app), the checkout is both, as with npm run dev, and a dev server already running for it is used.
//
// Built to electron/app/main.cjs (npm run app:main); packaged with electron-builder (npm run dist:mac, dist:win).
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { appendFileSync, cpSync, createWriteStream, existsSync, mkdirSync, readdirSync, readFileSync, watch, writeFileSync, type FSWatcher } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { app, BrowserWindow, dialog, Menu, Notification, shell, type MenuItemConstructorOptions } from 'electron';

/** What the dev server says it is (/api/health, tools/vite-studio.ts). */
const APP_ID = 'cs-motion-studio';
/**
 * The port tools look for a studio on first (5173, npm run dev's); with a data folder of its own the app keeps off
 * it, and off the checkout's API process. Another is taken when it is busy. CS_MOTION_APP_PORT changes it.
 */
const CHECKOUT_PORTS = { studio: 5173 }, DATA_PORTS = { studio: 5273, api: 5289 };
const FIRST_PAGE = '/storyboard.html';
const DATA_FOLDER_NAME = 'Explanation Motion Studio';
const SETTINGS = () => path.join(app.getPath('userData'), 'settings.json');

interface Settings {
  /** The data folder chosen in the app, when not the default. */
  data?: string;
  /** The app version whose look library was last copied into the data folder. */
  seeded?: string;
}

/** Where the code runs from, and where the work is kept when that is not the code's own folder. */
interface Paths { code: string; data?: string }

let server: ChildProcess | undefined;
let studioUrl: string | undefined;
let paths: Paths | undefined;
let quitting = false;
/**
 * The hidden jobs window (jobs.html, src/jobs/runner.ts): it runs the long jobs pages queue (a video export, key-frame
 * sheets, a Short's MP4) apart from the windows the creator uses, so a job goes on when they open another storyboard
 * or reload. Opened once the studio is up; opened again if it crashes.
 */
let jobsWin: BrowserWindow | null = null;
/** The creator's windows: every window but the hidden jobs window. */
const shownWindows = () => BrowserWindow.getAllWindows().filter(w => w !== jobsWin);
function openJobsWindow() {
  if (!studioUrl || quitting || jobsWin) return;
  const win = jobsWin = new BrowserWindow({ show: false, width: 1280, height: 800, title: 'AI Motion Studio jobs',
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: false } });
  win.webContents.on('render-process-gone', (_e, d) => {
    bootLog(`jobs window gone: ${d.reason} (exit ${d.exitCode}); opened again`);
    if (jobsWin === win) jobsWin = null;
    if (!win.isDestroyed()) win.destroy();
    setTimeout(openJobsWindow, 2000);
  });
  win.on('closed', () => { if (jobsWin === win) jobsWin = null; });
  void win.loadURL(`${studioUrl}/jobs.html`);
}

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * How the app started, step by step, in its own folder (%APPDATA%\Explanation Motion Studio\startup.log on Windows,
 * ~/Library/Application Support/… on the Mac): written before the data folder is known, so a launch that ends
 * before any window shows still says how far it got.
 */
function bootLog(msg: string) {
  try {
    const file = path.join(app.getPath('userData'), 'startup.log');
    mkdirSync(path.dirname(file), { recursive: true });
    appendFileSync(file, `${new Date().toISOString()} ${msg}\n`);
  } catch { /* nowhere to write: nothing else to do */ }
}
// The terminal the app was started from can go before the app does: what it prints then has nowhere to go, which is no
// reason for an error (an unheard EPIPE on stdout or stderr came up as a dialog).
for (const out of [process.stdout, process.stderr]) out.on('error', (e: NodeJS.ErrnoException) => {
  if (e.code !== 'EPIPE' && e.code !== 'EIO') bootLog(`printing failed: ${e.stack ?? e}`);
});
process.on('uncaughtException', e => {
  bootLog(`uncaught: ${e.stack ?? e}`);
  try { dialog.showErrorBox('The studio hit an error', String(e.stack ?? e)); } catch { /* before ready */ }
});
process.on('unhandledRejection', e => bootLog(`unhandled rejection: ${(e as Error)?.stack ?? e}`));

function readSettings(): Settings {
  try { return JSON.parse(readFileSync(SETTINGS(), 'utf8')) as Settings; } catch { return {}; }
}

function writeSettings(s: Settings) {
  mkdirSync(path.dirname(SETTINGS()), { recursive: true });
  writeFileSync(SETTINGS(), JSON.stringify(s, null, 2));
}

const defaultDataFolder = () => path.join(app.getPath('documents'), DATA_FOLDER_NAME);

function studioPaths(): Paths {
  if (app.isPackaged) return { code: path.join(process.resourcesPath, 'studio'), data: readSettings().data || defaultDataFolder() };
  // CS_MOTION_DATA tries the packaged layout from the checkout.
  return { code: path.resolve(__dirname, '..', '..'), ...(process.env.CS_MOTION_DATA && { data: path.resolve(process.env.CS_MOTION_DATA) }) };
}

/**
 * The shipped look library, copied into the data folder once per app version. Files already there are kept, so
 * looks changed or made in the app are never overwritten, and a newer app only adds what it brings.
 */
function seedData(data: string) {
  const seed = app.isPackaged ? path.join(process.resourcesPath, 'seed') : process.env.CS_MOTION_SEED;
  mkdirSync(path.join(data, 'storyboards'), { recursive: true });
  const settings = readSettings(), stamp = `${app.getVersion()}:${data}`;
  if (!seed || !existsSync(seed) || settings.seeded === stamp) return;
  cpSync(seed, data, { recursive: true, force: false, errorOnExist: false });
  writeSettings({ ...readSettings(), seeded: stamp });
}

/**
 * An app opened from the Finder gets launchd's PATH (/usr/bin:/bin:…), without Homebrew, nvm or ~/.local/bin: node,
 * claude, codex, ffmpeg and blender would all be missing. The login shell's PATH is the one the terminal has.
 */
function takeShellPath() {
  if (process.platform === 'win32') return;
  const shellBin = process.env.SHELL || (process.platform === 'darwin' ? '/bin/zsh' : '/bin/sh');
  const out = spawnSync(shellBin, ['-ilc', 'printf "__PATH__%s__PATH__" "$PATH"'], { encoding: 'utf8', timeout: 8000 });
  const found = /__PATH__(.*)__PATH__/.exec(out.stdout ?? '')?.[1];
  if (found) process.env.PATH = found;
}

/** Prepend bundled CLI binary directories so the app runs out-of-the-box without user installs. */
function configureBundledBinaries() {
  const candidates: string[] = [];
  if (app.isPackaged) {
    candidates.push(
      path.join(process.resourcesPath, 'bin'),
      path.join(process.resourcesPath, 'studio', 'node_modules', '.bin')
    );
  } else {
    candidates.push(
      path.resolve(__dirname, '..', 'bin'),
      path.resolve(__dirname, '..', 'node_modules', '.bin')
    );
  }
  const existing = candidates.filter(p => existsSync(p));
  if (existing.length > 0) {
    process.env.PATH = `${existing.join(path.delimiter)}${path.delimiter}${process.env.PATH || ''}`;
  }
  if (!app.isPackaged) return;
  // The packaged app is 2D only for now: the 3D features need Blender installed and are not ready (src/storyboard/features.ts).
  process.env.VITE_CS_MOTION_NO_3D = '1';
  // Kokoro is the one local voice the app speaks with (the others need more memory than it is built for). The Apple
  // Silicon and Windows apps ship it (scripts/stage-app.mjs); the Intel Mac's installs it from Settings › This computer.
  process.env.VOICE_TTS_ENGINES = 'kokoro';
  const voice = path.join(process.resourcesPath, 'voice');
  const python = process.platform === 'win32' ? path.join(voice, 'python', 'python.exe') : path.join(voice, 'python', 'bin', 'python3');
  if (existsSync(python)) {
    Object.assign(process.env, { VOICE_TTS_PYTHON: python, VOICE_TTS_HF_HOME: path.join(voice, 'hf'), CS_MOTION_PYTHON: python });
  }
  // Playwright's headless Chromium, for rendering where Google Chrome is not installed. A Windows app staged on a Mac
  // has an empty folder here, and renders in Edge (tools/browser-path.ts).
  const browsers = path.join(process.resourcesPath, 'browsers');
  if (existsSync(browsers) && readdirSync(browsers).length) process.env.PLAYWRIGHT_BROWSERS_PATH = browsers;
  // What the setup page installs (tools/setup.ts): out of the data folder in Documents, which OneDrive or iCloud may
  // sync. Its ffmpeg and uv go on PATH for everything the app starts.
  const tools = process.platform === 'win32' && process.env.LOCALAPPDATA
    ? path.join(process.env.LOCALAPPDATA, DATA_FOLDER_NAME, 'tools') : path.join(app.getPath('userData'), 'tools');
  process.env.CS_MOTION_TOOLS_DIR = tools;
  const own = [path.join(tools, 'studio-tools', 'ffmpeg'), path.join(tools, 'studio-tools', 'uv')].filter(d => existsSync(d));
  if (own.length) process.env.PATH = `${own.join(path.delimiter)}${path.delimiter}${process.env.PATH || ''}`;
}

/**
 * The Node to run the dev server with. Packaged, Electron's own, so nothing needs installing; from the checkout, the
 * one on PATH (what npm run dev uses), else Electron's. Everything the dev server starts with process.execPath (the
 * API process, the MCP servers) inherits ELECTRON_RUN_AS_NODE and so runs as Node too.
 */
function nodeRuntime(): { bin: string; env: NodeJS.ProcessEnv } {
  const electron = { bin: process.execPath, env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' } };
  if (app.isPackaged) return electron;
  const probe = spawnSync('node', ['--version'], { encoding: 'utf8', timeout: 5000, windowsHide: true });
  return probe.status === 0 ? { bin: 'node', env: process.env } : electron;
}

interface Health { app?: string; root?: string; data?: string }

async function health(url: string): Promise<Health | null> {
  try {
    const res = await fetch(`${url}/api/health`, { signal: AbortSignal.timeout(800) });
    return res.ok ? await res.json() as Health : null;
  } catch { return null; }
}

const sameDir = (a: string, b: string) => {
  const norm = (p: string) => path.resolve(p).replace(/[\\/]+$/, '');
  return process.platform === 'linux' ? norm(a) === norm(b) : norm(a).toLowerCase() === norm(b).toLowerCase();
};

function portFree(port: number): Promise<boolean> {
  return new Promise(resolve => {
    const probe = net.createServer().once('error', () => resolve(false)).once('listening', () => probe.close(() => resolve(true)));
    probe.listen(port, '127.0.0.1');
  });
}

function anyPort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const probe = net.createServer().once('error', reject).listen(0, '127.0.0.1', () => {
      const { port } = probe.address() as net.AddressInfo;
      probe.close(() => resolve(port));
    });
  });
}

/** A studio for these folders: a dev server already running for them, or one started here. */
async function startStudio(p: Paths): Promise<string> {
  const work = p.data ?? p.code;
  const preferred = Number(process.env.CS_MOTION_APP_PORT) || (p.data ? DATA_PORTS : CHECKOUT_PORTS).studio;
  const running = `http://127.0.0.1:${preferred}`, info = await health(running);
  if (info?.app === APP_ID && info.root && sameDir(info.root, p.code) && sameDir(info.data ?? info.root, work)) return running;

  const port = await portFree(preferred) ? preferred : await anyPort();
  const url = `http://127.0.0.1:${port}`;
  const { bin, env } = nodeRuntime();
  const logFile = path.join(work, 'renders', 'electron-dev-server.log');
  mkdirSync(path.dirname(logFile), { recursive: true });
  const log = createWriteStream(logFile, { flags: 'w' });
  const args = [path.join(p.code, 'node_modules', 'vite', 'bin', 'vite.js'), '--host', '127.0.0.1', '--port', String(port), '--strictPort',
    // The bundled config is written beside vite.config.ts by default: the packaged code is read-only.
    ...(app.isPackaged ? ['--configLoader', 'runner'] : [])];
  const child = spawn(bin, args, {
    cwd: p.code, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true,
    env: {
      ...env, FORCE_COLOR: '0',
      // Where the MCP renderer finds this studio.
      CS_MOTION_URL: url,
      CS_MOTION_AUTH_DIR: path.join(app.getPath('userData'), 'auth'),
      ...(p.data && { CS_MOTION_DATA: p.data, CS_MOTION_CACHE_DIR: path.join(app.getPath('userData'), 'cache'), CS_MOTION_API_PORT: String(DATA_PORTS.api) }),
    },
  });
  server = child;
  let tail = '';
  const keep = (chunk: Buffer) => { log.write(chunk); tail = (tail + chunk.toString()).slice(-4000); if (!app.isPackaged) process.stdout.write(chunk); };
  child.stdout?.on('data', keep);
  child.stderr?.on('data', keep);
  child.on('exit', code => {
    log.end();
    if (server === child) server = undefined;
    if (!quitting && studioUrl) dialog.showErrorBox('The studio stopped', `The dev server exited (code ${code}). See ${logFile}.\n\n${tail.slice(-1500)}`);
  });

  for (const until = Date.now() + 120_000; Date.now() < until;) {
    if (child.exitCode !== null || child.signalCode) throw new Error(`The dev server did not start (exit ${child.exitCode ?? child.signalCode}).\n\n${tail.slice(-1500)}`);
    const up = await health(url);
    if (up?.app === APP_ID) return url;
    await sleep(250);
  }
  throw new Error(`The dev server did not answer within two minutes. See ${logFile}.`);
}

function stopStudio() {
  const child = server;
  server = undefined;
  if (!child || child.exitCode !== null) return;
  if (process.platform === 'win32' && child.pid) spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true });
  else child.kill('SIGTERM');
}

/** An ended job as the API process writes it down (Activity in src/storyboard/api.ts). */
interface EndedJob { id: string; kind: string; board?: string; title: string; finished?: number; ok?: boolean; error?: string; summary?: string; seconds?: number }

let jobWatch: FSWatcher | undefined;

const took = (s?: number) => s === undefined ? '' : s < 90 ? ` in ${Math.round(s)}s` : ` in ${Math.round(s / 60)} min`;

/**
 * A system notification as each job ends. The API process writes every ended job to renders/job-history.json
 * (tools/job-history.ts), so the app follows that file rather than the API process, which restarts on code changes.
 * Jobs already there when the app starts are not announced.
 */
function notifyEndedJobs(work: string) {
  const dir = path.join(work, 'renders'), file = path.join(dir, 'job-history.json');
  const key = (j: EndedJob) => `${j.kind}:${j.id}:${j.finished}`;
  const read = (): EndedJob[] => { try { const all = JSON.parse(readFileSync(file, 'utf8')) as unknown; return Array.isArray(all) ? all as EndedJob[] : []; } catch { return []; } };
  const seen = new Set(read().map(key)), since = Date.now();
  let timer: NodeJS.Timeout | undefined;
  const check = () => {
    for (const j of read().reverse()) {
      if (seen.has(key(j))) continue;
      seen.add(key(j));
      if (!j.finished || j.finished < since || !Notification.isSupported()) continue;
      const n = new Notification({
        title: `${j.ok ? 'Done' : 'Failed'}: ${j.title}`,
        subtitle: j.board,
        body: (j.ok ? j.summary ?? 'It finished' : j.error ?? 'It did not finish.').slice(0, 240) + (j.ok ? took(j.seconds) : ''),
      });
      n.on('click', () => {
        const win = shownWindows()[0] ?? openWindow();
        if (win.isMinimized()) win.restore();
        win.show();
        win.focus();
        app.focus({ steal: true });
      });
      n.show();
    }
  };
  mkdirSync(dir, { recursive: true });
  // The file is replaced by a rename, so the folder is watched.
  jobWatch = watch(dir, (_, name) => {
    if (name !== 'job-history.json') return;
    clearTimeout(timer);
    timer = setTimeout(check, 300);
  });
}

const LOADING = `data:text/html;charset=utf-8,${encodeURIComponent(`<!doctype html><html><head><meta charset="utf-8"><title>AI Motion Studio</title>
<style>html,body{height:100%;margin:0}body{display:grid;place-items:center;background:#252b29;color:#f3a86f;font:15px system-ui,sans-serif}
@media (prefers-color-scheme: light){body{background:#f6f3ee;color:#4d3a2a}}</style></head><body>Starting the studio…</body></html>`)}`;

function openWindow() {
  const win = new BrowserWindow({
    width: 1600, height: 1000, minWidth: 900, minHeight: 600, title: 'AI Motion Studio', backgroundColor: '#252b29', show: false,
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false },
  });
  win.once('ready-to-show', () => win.show());
  // the hidden jobs window would keep the app open on Windows and Linux: the last of the creator's windows quits it
  win.on('closed', () => { if (process.platform !== 'darwin' && !quitting && !shownWindows().length) app.quit(); });
  // ready-to-show never comes where the GPU process fails (some virtual machines, old graphics drivers): the window
  // would stay hidden, holding the single-instance lock, and every later launch would quit at once without a word.
  setTimeout(() => { if (!win.isDestroyed() && !win.isVisible()) { bootLog('ready-to-show did not come in 4 s: shown anyway'); win.show(); } }, 4000);
  // A page that dies (out of memory, a fatal error) takes its DevTools with it: why it ended, and what it said last,
  // go to renders/app-renderer.log, and it is offered again.
  const said: string[] = [];
  win.webContents.on('console-message', (event: Electron.Event & { level?: string | number; message?: string }, level?: number, message?: string) => {
    said.push(`${new Date().toISOString().slice(11, 23)} [${event.level ?? level}] ${String(event.message ?? message).slice(0, 2000)}`);
    if (said.length > 200) said.shift();
  });
  win.webContents.on('render-process-gone', (_event, details) => {
    const file = path.join(paths?.data ?? paths?.code ?? app.getPath('userData'), 'renders', 'app-renderer.log');
    try {
      mkdirSync(path.dirname(file), { recursive: true });
      appendFileSync(file, `\n=== ${new Date().toISOString()} the page stopped: ${details.reason} (exit ${details.exitCode}) at ${win.webContents.getURL()}\n${said.join('\n')}\n`);
    } catch { /* the dialog still says why */ }
    if (quitting || win.isDestroyed()) return;
    const choice = dialog.showMessageBoxSync(win, { type: 'error', buttons: ['Reload', 'Close'], defaultId: 0, message: 'The page stopped',
      detail: `Reason: ${details.reason} (exit ${details.exitCode}). What it said last is in ${file}.` });
    if (choice === 0) win.webContents.reload();
  });
  // Pages of the studio open in windows of their own; anything else goes to the browser.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (studioUrl && url.startsWith(studioUrl)) return { action: 'allow' };
    if (/^https:\/\/www\.tubebuddy\.com\/oauth\/AuthRedirectLogin/i.test(url)) { tubebuddySignIn(win, url); return { action: 'deny' }; }
    if (/^https?:|^mailto:/.test(url)) void shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (event, url) => {
    if (studioUrl && !url.startsWith(studioUrl) && /^https?:/.test(url)) { event.preventDefault(); void shell.openExternal(url); }
  });
  void win.loadURL(studioUrl ? `${studioUrl}${FIRST_PAGE}` : LOADING);
  return win;
}

/**
 * TubeBuddy's sign-in, run in a window of the app's own (its own session, a plain Chrome user agent so Google lets the
 * sign-in through). TubeBuddy ends it on tubebuddy.com/redirect?t=<channel token>&c=<channel id>, the address its
 * extension reads the token from; the window watches for that address, closes, and hands the two to the page that
 * asked as a `tubebuddy-token` event. Nothing of the browser's own data is read.
 */
function tubebuddySignIn(opener: BrowserWindow, url: string) {
  const auth = new BrowserWindow({
    width: 520, height: 720, parent: opener, title: 'Sign in to TubeBuddy', backgroundColor: '#ffffff',
    webPreferences: { partition: 'persist:tubebuddy', contextIsolation: true, sandbox: true, nodeIntegration: false },
  });
  const userAgent = auth.webContents.getUserAgent().replace(/\s(Electron|ai-motion-studio|AI Motion Studio)\/\S+/gi, '');
  let done = false, authorised = false;
  // The way through, for when no token turns up: each address's host, path and parameter names (never their values).
  const trail = path.join(paths?.data ?? paths?.code ?? app.getPath('userData'), 'renders', 'tubebuddy-signin.log');
  const note = (kind: string, target: string) => {
    try { const u = new URL(target); appendFileSync(trail, `${new Date().toISOString()} ${kind} ${u.host}${u.pathname} ?${[...u.searchParams.keys()].join(',')}${u.hash ? ' #' : ''}\n`); } catch { /* not an address */ }
  };
  /** t and c as TubeBuddy hands them over: in the query of tubebuddy.com/redirect, or (as its extension also reads) in
   * studio.youtube.com's address before the #, as studio.youtube.com/?t=…&c=… or studio.youtube.com/t=…&c=…#…. */
  const handed = (u: URL): { token: string | null; channel: string | null } => {
    if (u.hostname === 'www.tubebuddy.com' && u.pathname.toLowerCase().startsWith('/redirect')) return { token: u.searchParams.get('t'), channel: u.searchParams.get('c') };
    if (u.hostname === 'studio.youtube.com') {
      if (u.searchParams.get('t')) return { token: u.searchParams.get('t'), channel: u.searchParams.get('c') };
      const q = new URLSearchParams(u.pathname.replace(/^\//, ''));
      return { token: q.get('t'), channel: q.get('c') };
    }
    return { token: null, channel: null };
  };
  const look = (event: { preventDefault(): void } | null, target: string, kind = 'navigate') => {
    if (done) return;
    let u: URL;
    try { u = new URL(target); } catch { return; }
    note(kind, target);
    const { token, channel } = handed(u);
    if (!token || token === 'remove' || !channel) {
      // AuthRedirectLogin only signs in to TubeBuddy's site and lands on Studio with no token: the channel token comes
      // from its channel authorisation (/oauth/AuthRedirect, the extension's "re-authorise" link), run next, once.
      if (u.hostname === 'studio.youtube.com' && kind === 'did-navigate' && !authorised) {
        authorised = true;
        const start = new URL(url);
        void auth.loadURL(`https://www.tubebuddy.com/oauth/AuthRedirect?channelid=${encodeURIComponent(start.searchParams.get('channelid') ?? '')}&redirectUrl=${encodeURIComponent('https://studio.youtube.com/')}&timeZoneOffset=${start.searchParams.get('timeZoneOffset') ?? '0'}`, { userAgent });
      }
      return;
    }
    done = true;
    event?.preventDefault();
    const detail = JSON.stringify({ token, channel });
    if (!opener.isDestroyed()) void opener.webContents.executeJavaScript(`window.dispatchEvent(new CustomEvent('tubebuddy-token', { detail: ${detail} }))`);
    auth.close();
  };
  auth.webContents.on('will-redirect', (e, target) => look(e, target, 'redirect'));
  auth.webContents.on('will-navigate', (e, target) => look(e, target, 'will-navigate'));
  auth.webContents.on('did-navigate', (_e, target) => look(null, target, 'did-navigate'));
  auth.webContents.on('did-navigate-in-page', (_e, target) => look(null, target, 'in-page'));
  auth.webContents.setWindowOpenHandler(({ url: inner }) => { void auth.loadURL(inner, { userAgent }); return { action: 'deny' }; });
  auth.on('closed', () => {
    if (!done && !opener.isDestroyed()) void opener.webContents.executeJavaScript(`window.dispatchEvent(new CustomEvent('tubebuddy-token', { detail: null }))`);
  });
  void auth.loadURL(url, { userAgent });
}

/** Packaged: move to another data folder (an existing one, or an empty one the look library is copied into). */
async function chooseDataFolder() {
  const picked = await dialog.showOpenDialog({
    title: 'Choose the data folder',
    message: 'Storyboards, renders, Blender shots and the look library are kept in this folder.',
    properties: ['openDirectory', 'createDirectory'],
    defaultPath: paths?.data ?? defaultDataFolder(),
  });
  if (picked.canceled || !picked.filePaths[0]) return;
  writeSettings({ ...readSettings(), data: picked.filePaths[0] });
  quitting = true;
  stopStudio();
  app.relaunch();
  app.exit(0);
}

function buildMenu() {
  const mac = process.platform === 'darwin';
  const template: MenuItemConstructorOptions[] = [
    ...(mac ? [{ role: 'appMenu' as const }] : []),
    {
      label: 'File',
      submenu: [
        { label: 'New Window', accelerator: 'CmdOrCtrl+N', click: () => openWindow() },
        { label: 'Open in Browser', click: () => { if (studioUrl) void shell.openExternal(`${studioUrl}${FIRST_PAGE}`); } },
        { type: 'separator' },
        { label: 'Show Data Folder', click: () => { if (paths) void shell.openPath(paths.data ?? paths.code); } },
        ...(app.isPackaged ? [{ label: 'Choose Data Folder…', click: () => void chooseDataFolder() }] : []),
        { type: 'separator' },
        mac ? { role: 'close' } : { role: 'quit' },
      ],
    },
    { role: 'editMenu' },
    { role: 'viewMenu' },
    { role: 'windowMenu' },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

async function start() {
  takeShellPath();
  configureBundledBinaries();
  buildMenu();
  // Packaged, the icon is the bundle's; run from the checkout, Electron's own would show.
  if (!app.isPackaged) app.dock?.setIcon(path.resolve(__dirname, '..', 'build', 'icon.png'));
  paths = studioPaths();
  bootLog(`code ${paths.code}, data ${paths.data ?? '(the checkout)'}`);
  const win = openWindow();
  try {
    if (paths.data) seedData(paths.data);
    bootLog('starting the studio server');
    studioUrl = await startStudio(paths);
    bootLog(`studio up at ${studioUrl}`);
    openJobsWindow();
    notifyEndedJobs(paths.data ?? paths.code);
    await win.loadURL(`${studioUrl}${FIRST_PAGE}`);
    bootLog('first page loaded');
  } catch (e) {
    bootLog(`did not start: ${(e as Error).stack ?? e}`);
    dialog.showErrorBox('The studio did not start', (e as Error).message);
    quitting = true;
    stopStudio();
    app.quit();
  }
}

bootLog(`launch ${app.getVersion()} on ${process.platform} ${process.arch} (${process.getSystemVersion()}), from ${process.execPath}`);
if (!app.requestSingleInstanceLock()) {
  bootLog('another copy of the app is already running: handed over to it');
  app.quit();
} else {
  // macOS can send these while the app is still starting (opened from the Finder, its Dock icon clicked), before a
  // window may be made; start() opens the first one then.
  app.on('second-instance', () => {
    if (!app.isReady()) return;
    const win = shownWindows()[0];
    if (win) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); } else openWindow();
  });
  app.on('child-process-gone', (_e, d) => bootLog(`${d.type} process gone: ${d.reason} (exit ${d.exitCode})`));
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
  app.on('activate', () => { if (app.isReady() && !shownWindows().length) openWindow(); });
  app.on('before-quit', () => { quitting = true; jobWatch?.close(); stopStudio(); });
  void app.whenReady().then(start);
}
