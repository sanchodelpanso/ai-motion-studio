// Lays out what the desktop app ships, for one platform: electron/stage/<os>-<arch>/
//   studio/  the code the studio runs (tools, src, mcp, pages) with node_modules installed for that platform
//   seed/    the look library, copied into the user's data folder on first launch; no storyboards, no renders of them
// electron-builder takes both as resources (package.json "build.extraResources").
//
//   node scripts/stage-app.mjs mac arm64 | mac x64 | win x64
import { execFileSync } from 'node:child_process';
import { chmodSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [os, arch] = process.argv.slice(2);
const NPM_OS = { mac: 'darwin', win: 'win32', linux: 'linux' }[os];
if (!NPM_OS || !['arm64', 'x64'].includes(arch)) {
  console.error('Usage: node scripts/stage-app.mjs <mac|win|linux> <arm64|x64>');
  process.exit(1);
}

const out = path.join(ROOT, 'electron', 'stage', `${os}-${arch}`);
const studio = path.join(out, 'studio'), seed = path.join(out, 'seed'), binOut = path.join(out, 'bin');

/** The code and pages. Tests come along with their folders; nothing reads them. */
const CODE = ['tools', 'src', 'mcp', 'public', 'library/skills', 'vite.config.ts', 'tsconfig.json', 'package-lock.json',
  'dev.html', 'index.html', 'storyboard.html', 'new-storyboard.html', 'looks.html', 'look-lab.html', 'render.html', 'array-2d.html'];
/** The look library and what it shows, plus the scenes and meshes the 3D tools start from. */
const SEED = ['library/looks', 'library/learning', 'renders/library', 'blender/looks', 'scenes'];
/** Needed to run, though only developing lists them as devDependencies. */
const RUNTIME_DEV = ['vite', '@vitejs/plugin-react', 'tsx', '@modelcontextprotocol/client', 'playwright'];

const skip = src => /[\\/](\.history|\.DS_Store|__pycache__|\.venv)([\\/]|$)/.test(src) || /\.blend1$/.test(src);

rmSync(out, { recursive: true, force: true });
mkdirSync(studio, { recursive: true });
mkdirSync(seed, { recursive: true });
mkdirSync(binOut, { recursive: true });

for (const p of CODE) cpSync(path.join(ROOT, p), path.join(studio, p), { recursive: true, filter: s => !skip(s) });
for (const p of SEED) if (existsSync(path.join(ROOT, p))) cpSync(path.join(ROOT, p), path.join(seed, p), { recursive: true, filter: s => !skip(s) });

// Stage bundled CLI binaries (claude, codex, agy) so users do not need to install anything else
const BINS = ['claude', 'codex', 'agy'];
for (const b of BINS) {
  const local = path.join(ROOT, 'bin', b);
  const localExe = path.join(ROOT, 'bin', `${b}.exe`);
  const homeBin = path.join(process.env.HOME || '', '.local', 'bin', b);
  const brewBin = path.join('/opt/homebrew/bin', b);
  const src = [local, localExe, homeBin, brewBin].find(p => existsSync(p));
  if (src) {
    console.log(`Staging CLI binary ${b} from ${src}…`);
    cpSync(src, path.join(binOut, b), { recursive: true, dereference: true });
    try { chmodSync(path.join(binOut, b), 0o755); } catch { /* ignore */ }
  }
}

const pkg = JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const lock = JSON.parse(readFileSync(path.join(ROOT, 'package-lock.json'), 'utf8'));
const installed = name => lock.packages[`node_modules/${name}`]?.version ?? pkg.devDependencies[name];
const runtime = {
  name: pkg.name, version: pkg.version, private: true, type: pkg.type,
  dependencies: { ...pkg.dependencies, ...Object.fromEntries(RUNTIME_DEV.map(n => [n, installed(n)])) },
};
writeFileSync(path.join(studio, 'package.json'), `${JSON.stringify(runtime, null, 2)}\n`);

// Platform packages (rolldown's, esbuild's) are optional dependencies picked by --os and --cpu.
console.log(`Installing the studio's packages for ${NPM_OS}-${arch}…`);
execFileSync(process.platform === 'win32' ? 'npm.cmd' : 'npm',
  ['install', '--omit=dev', '--no-audit', '--no-fund', `--os=${NPM_OS}`, `--cpu=${arch}`],
  { cwd: studio, stdio: 'inherit', shell: process.platform === 'win32' });
// Playwright's browsers are not shipped: the renderer uses the installed Chrome.
rmSync(path.join(studio, 'package-lock.json'), { force: true });

console.log(`Staged ${path.relative(ROOT, out)}`);
