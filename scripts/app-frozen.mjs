// Starts the desktop app from a frozen copy of the code (npm run app:frozen), so the checkout can be edited while it
// runs: pages do not hot-reload and the API process does not restart mid-run. The checkout stays the data folder
// (CS_MOTION_DATA), as the packaged app's Documents folder is, so storyboards, scenes and renders are the same ones.
// Running it again copies the current code over the frozen one.
//
// The copy is kept in the user's cache folder, outside the checkout, where the dev servers watching it do not see it.
// node_modules is copied once, and again only when package-lock.json changes.
import { cpSync, constants, existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FROZEN = process.env.CS_MOTION_FROZEN_DIR
  ?? path.join(os.homedir(), process.platform === 'darwin' ? 'Library/Caches' : '.cache', 'cs-motion-app-frozen');

/** The code, as scripts/stage-app.mjs ships it, plus every page and the Electron main process (npm run app:main). */
const CODE = ['tools', 'src', 'mcp', 'scripts', 'public', 'library/skills', 'vite.config.ts', 'tsconfig.json', 'package.json',
  'electron/app', 'electron/build', ...readdirSync(ROOT).filter(f => f.endsWith('.html'))];

const skip = src => /[\\/](\.history|\.DS_Store|__pycache__|\.venv)([\\/]|$)/.test(src);
// Copy-on-write clones on APFS, so the copies take no space; a plain copy elsewhere.
const copy = (from, to, filter = s => !skip(s)) =>
  cpSync(from, to, { recursive: true, verbatimSymlinks: true, mode: constants.COPYFILE_FICLONE, filter });

for (const p of CODE) {
  rmSync(path.join(FROZEN, p), { recursive: true, force: true });
  if (existsSync(path.join(ROOT, p))) copy(path.join(ROOT, p), path.join(FROZEN, p));
}

const lock = dir => { try { return readFileSync(path.join(dir, 'node_modules', '.package-lock.json'), 'utf8'); } catch { return undefined; } };
if (lock(ROOT) !== lock(FROZEN)) {
  console.log(`Copying node_modules to ${FROZEN}…`);
  rmSync(path.join(FROZEN, 'node_modules'), { recursive: true, force: true });
  mkdirSync(FROZEN, { recursive: true });
  // Electron itself runs from the checkout, and each dev server keeps a Vite cache of its own.
  // The lock goes last, so a copy cut short is made again next time.
  const unused = /[\\/]node_modules[\\/](electron[\\/]dist|\.vite|\.package-lock\.json)([\\/]|$)/;
  copy(path.join(ROOT, 'node_modules'), path.join(FROZEN, 'node_modules'), s => !unused.test(s));
  copy(path.join(ROOT, 'node_modules', '.package-lock.json'), path.join(FROZEN, 'node_modules', '.package-lock.json'));
}
console.log(`Running the studio from ${FROZEN}, with ${ROOT} as its data folder.`);

// As in electron/run.mjs: editors built on Electron set ELECTRON_RUN_AS_NODE in their terminals.
const electron = createRequire(import.meta.url)('electron');
const env = { ...process.env, CS_MOTION_DATA: ROOT };
delete env.ELECTRON_RUN_AS_NODE;
const child = spawn(electron, [path.join(FROZEN, 'electron', 'app'), ...process.argv.slice(2)], { stdio: 'inherit', env });
child.on('exit', code => process.exit(code ?? 0));
