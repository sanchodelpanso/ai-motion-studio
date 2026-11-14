// Lays out what the desktop app ships, for one platform: electron/stage/<os>-<arch>/
//   studio/  the code the studio runs (tools, src, mcp, pages) with node_modules installed for that platform
//   seed/    the look library, copied into the user's data folder on first launch; no storyboards, no renders of them
//   bin/     the agents' CLIs (claude, codex, agy) when staged for this machine, static ffmpeg and ffprobe, and uv,
//            which the setup page installs Kokoro and Stable Audio 3 with (tools/setup.ts)
//   voice/   Kokoro's Python, weights and English voices: MLX on Apple Silicon, PyTorch (CPU) on Windows; the Intel
//            Mac's setup page installs it
//   browsers/ Playwright's headless Chromium, for rendering without Google Chrome (when staging for this machine)
// electron-builder takes them as resources (package.json "build.extraResources").
//
//   node scripts/stage-app.mjs mac arm64 | mac x64 | win x64
import { execFileSync } from 'node:child_process';
import { builtinModules } from 'node:module';
import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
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
const voiceOut = path.join(out, 'voice'), browsersOut = path.join(out, 'browsers');

/**
 * The code and pages: every page at the root, as vite.config.ts builds them (a listed one went missing: sg-render.html,
 * which every sketch and still renders through). Tests come along with their folders; nothing reads them.
 */
const CODE = ['tools', 'src', 'mcp', 'bin', 'public', 'library/skills', 'library/approaches', 'library/looks3d', 'library/sg', 'library/machines',
  'vite.config.ts', 'tsconfig.json', 'package-lock.json',
  ...readdirSync(ROOT).filter(f => f.endsWith('.html'))];
/** The look library and what it shows, with the reference pictures its looks name (scenes/refs/). */
const SEED = ['library/looks', 'library/learning', 'renders/library', 'blender/looks', 'scenes'];
/**
 * Of scenes/, not what belongs to storyboards (none ship): their logos and photos (assets/) and the pictures given as
 * references (refs/), except those the shipped looks name. Nor the 3D meshes: the app is 2D only (electron/main.ts).
 */
const lookRefs = new Set(readdirSync(path.join(ROOT, 'library', 'looks')).filter(f => f.endsWith('.json'))
  .flatMap(f => readFileSync(path.join(ROOT, 'library', 'looks', f), 'utf8').match(/refs\/[\w.-]+\.(png|jpe?g|webp)/g) ?? []));
const seedOnly = src => {
  const rel = path.relative(path.join(ROOT, 'scenes'), src).split(path.sep).join('/');
  if (/^(assets|models)(\/|$)/.test(rel)) return false;
  return !/^refs\/./.test(rel) || lookRefs.has(rel);
};
/** Needed to run, though only developing lists them as devDependencies. */
const RUNTIME_DEV = ['vite', '@vitejs/plugin-react', 'tsx', '@modelcontextprotocol/client', 'playwright'];

const skip = src => /[\\/](\.history|\.DS_Store|__pycache__|\.venv)([\\/]|$)/.test(src) || /\.blend1$/.test(src);

rmSync(out, { recursive: true, force: true });
mkdirSync(studio, { recursive: true });
mkdirSync(seed, { recursive: true });
mkdirSync(binOut, { recursive: true });

for (const p of CODE) cpSync(path.join(ROOT, p), path.join(studio, p), { recursive: true, filter: s => !skip(s) });
for (const p of SEED) if (existsSync(path.join(ROOT, p))) cpSync(path.join(ROOT, p), path.join(seed, p), { recursive: true, filter: s => !skip(s) && seedOnly(s) });

// Stage bundled CLI binaries (claude, codex, agy) so users do not need to install anything else. They are this machine's
// own, so only for a build of its own platform: Apple Silicon ones in the Intel app do not start, where none leaves the
// app to find what the user installed (tools/cli-binaries.ts).
const BINS = NPM_OS === process.platform && arch === process.arch ? ['claude', 'codex', 'agy'] : [];
if (!BINS.length) console.log(`Not staging claude, codex or agy: this machine's would not run on ${os} ${arch}.`);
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
// electron-builder names the build, and the app versions its look library copy (electron/main.ts seedData), by
// electron/app/package.json: the version npm version bumps here is carried over.
const appPkgFile = path.join(ROOT, 'electron', 'app', 'package.json'), appPkg = JSON.parse(readFileSync(appPkgFile, 'utf8'));
if (appPkg.version !== pkg.version) writeFileSync(appPkgFile, `${JSON.stringify({ ...appPkg, version: pkg.version }, null, 2)}\n`);

// Platform packages (rolldown's, esbuild's) are optional dependencies picked by --os and --cpu.
console.log(`Installing the studio's packages for ${NPM_OS}-${arch}…`);
execFileSync(process.platform === 'win32' ? 'npm.cmd' : 'npm',
  ['install', '--omit=dev', '--no-audit', '--no-fund', `--os=${NPM_OS}`, `--cpu=${arch}`],
  { cwd: studio, stdio: 'inherit', shell: process.platform === 'win32' });
rmSync(path.join(studio, 'package-lock.json'), { force: true });

// A package the code imports but package.json does not list resolves in the checkout when something else brings it
// in (json5 came with electron-builder), and is missing in the app: the API process then does not start.
const listed = dir => readdirSync(dir, { recursive: true, withFileTypes: true })
  .filter(f => f.isFile() && /\.(ts|tsx|mjs|js)$/.test(f.name) && !/\.test\.tsx?$/.test(f.name))
  .map(f => path.join(f.parentPath, f.name));
const unresolved = new Set();
for (const file of ['tools', 'src', 'mcp'].flatMap(d => listed(path.join(studio, d)))) {
  const text = readFileSync(file, 'utf8');
  for (const [, spec] of text.matchAll(/^\s*(?:import|export)(?!\s+type\s)[^'"\n;]*?from\s*['"]([^'"]+)['"]|^\s*import\s*['"]([^'"]+)['"]|(?<![.\w$])import\(\s*['"]([^'"]+)['"]\s*\)/gm).map(m => [m[0], m[1] ?? m[2] ?? m[3]])) {
    if (/^[./]|^node:|^virtual:|^\/@/.test(spec) || builtinModules.includes(spec.split('/')[0])) continue;
    const name = spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0];
    if (!existsSync(path.join(studio, 'node_modules', name))) unresolved.add(`${name} (${path.relative(studio, file)})`);
  }
}
if (unresolved.size) throw new Error(`Imported but not installed; add to package.json dependencies:\n  ${[...unresolved].join('\n  ')}`);

const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { stdio: 'inherit', ...opts });
/** Downloads kept between stagings, beside the stages. */
const CACHE = path.join(ROOT, 'electron', 'stage', '.cache');
mkdirSync(voiceOut, { recursive: true });
mkdirSync(browsersOut, { recursive: true });

// ffmpeg and ffprobe built statically (Homebrew's link to its own libraries): export, mixdown and audio reading need them.
if (os === 'mac') {
  const dir = path.join(CACHE, `ffmpeg-${arch}`);
  for (const tool of ['ffmpeg', 'ffprobe']) {
    if (!existsSync(path.join(dir, tool))) {
      console.log(`Downloading a static ${tool} for ${arch}…`);
      mkdirSync(dir, { recursive: true });
      const zip = path.join(dir, `${tool}.zip`);
      run('curl', ['-fsSL', '-o', zip, `https://ffmpeg.martin-riedl.de/redirect/latest/macos/${arch === 'x64' ? 'amd64' : arch}/release/${tool}.zip`]);
      run('ditto', ['-x', '-k', zip, dir]);
      rmSync(zip);
    }
    cpSync(path.join(dir, tool), path.join(binOut, tool));
    chmodSync(path.join(binOut, tool), 0o755);
  }
  if (arch === process.arch) {
    const encoders = execFileSync(path.join(binOut, 'ffmpeg'), ['-hide_banner', '-encoders'], { encoding: 'utf8' });
    const missing = ['libx264', 'libwebp_anim', 'h264_videotoolbox', 'aac'].filter(e => !encoders.includes(` ${e} `));
    if (missing.length) throw new Error(`The staged ffmpeg has no ${missing.join(', ')}.`);
  }
} else if (os === 'win') {
  // BtbN's static GPL build (libx264, AAC), as tools/setup.ts downloads it when missing. Unpacked with bsdtar, which
  // reads zips on a Mac and on Windows alike.
  if (arch !== 'x64') throw new Error('Windows builds are x64 only (BtbN, LiteRT).');
  const dir = path.join(CACHE, 'ffmpeg-win-x64');
  if (!['ffmpeg.exe', 'ffprobe.exe'].every(t => existsSync(path.join(dir, t)))) {
    console.log('Downloading a static ffmpeg for Windows…');
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    const zip = path.join(dir, 'ffmpeg.zip'), unpacked = path.join(dir, 'x');
    run('curl', ['-fsSL', '-o', zip, 'https://github.com/BtbN/FFmpeg-Builds/releases/download/latest/ffmpeg-master-latest-win64-gpl.zip']);
    mkdirSync(unpacked);
    run('tar', ['-xf', zip, '-C', unpacked]);
    const [top] = readdirSync(unpacked);
    for (const t of ['ffmpeg.exe', 'ffprobe.exe']) cpSync(path.join(unpacked, top, 'bin', t), path.join(dir, t));
    rmSync(unpacked, { recursive: true, force: true });
    rmSync(zip);
  }
  for (const t of ['ffmpeg.exe', 'ffprobe.exe']) cpSync(path.join(dir, t), path.join(binOut, t));
}

// uv, pinned (tools/local-runtime.ts UV_VERSION downloads the same one when it is missing): the setup page makes
// Kokoro's and Stable Audio 3's Python environments with it, on any platform.
{
  const UV_VERSION = readFileSync(path.join(ROOT, 'tools', 'local-runtime.ts'), 'utf8').match(/UV_VERSION = '([\d.]+)'/)[1];
  const target = { 'mac-arm64': 'aarch64-apple-darwin', 'mac-x64': 'x86_64-apple-darwin', 'win-x64': 'x86_64-pc-windows-msvc', 'linux-x64': 'x86_64-unknown-linux-gnu', 'linux-arm64': 'aarch64-unknown-linux-gnu' }[`${os}-${arch}`];
  const zip = os === 'win', uv = zip ? 'uv.exe' : 'uv', dir = path.join(CACHE, `uv-${UV_VERSION}-${target}`);
  if (!existsSync(path.join(dir, uv))) {
    console.log(`Downloading uv ${UV_VERSION} for ${target}…`);
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    const archive = path.join(dir, zip ? 'uv.zip' : 'uv.tar.gz');
    run('curl', ['-fsSL', '-o', archive, `https://github.com/astral-sh/uv/releases/download/${UV_VERSION}/uv-${target}.${zip ? 'zip' : 'tar.gz'}`]);
    run('tar', ['-xf', archive, '-C', dir]);
    // The Windows zip holds uv.exe at its top; the tarballs a folder named after the target.
    if (!zip) cpSync(path.join(dir, `uv-${target}`, 'uv'), path.join(dir, 'uv'));
    rmSync(archive);
  }
  cpSync(path.join(dir, uv), path.join(binOut, uv));
  if (!zip) chmodSync(path.join(binOut, uv), 0o755);
}

// Kokoro, the one local voice the app ships: Apple Silicon only (MLX), small enough for a 16 GB Mac. Qwen3-TTS and
// Silero stay out, and torch with them. A python-build-standalone Python (uv's) runs from wherever the app is put.
if (os === 'mac' && arch === 'arm64') {
  const uv = process.env.UV_BIN || 'uv';
  run(uv, ['python', 'install', '3.12']);
  const found = execFileSync(uv, ['python', 'find', '--managed-python', '3.12'], { encoding: 'utf8' }).trim();
  const python = path.join(voiceOut, 'python'), py = path.join(python, 'bin', 'python3');
  console.log(`Staging Kokoro's Python from ${path.dirname(path.dirname(realpathSync(found)))}…`);
  // Its links are relative (python3 -> python3.12); resolved, they would lead back to uv's copy and install into it.
  cpSync(path.dirname(path.dirname(realpathSync(found))), python, { recursive: true, verbatimSymlinks: true });
  const prefix = execFileSync(py, ['-I', '-c', 'import sys; print(sys.prefix)'], { encoding: 'utf8' }).trim();
  if (realpathSync(prefix) !== realpathSync(python)) throw new Error(`The staged Python runs from ${prefix}, not ${python}.`);
  run(uv, ['pip', 'install', '-q', '--python', py, '--break-system-packages', '--no-deps', '-r', path.join(ROOT, 'tools', 'voice', 'requirements-app.txt')]);

  // Weights and the English voices, laid out as a Hugging Face cache the runner reads offline. Kokoro's own voice
  // pack lists the voices (tools/voice.ts listVoices); mlx-audio speaks with prince-canuma's copies of them.
  const hfCache = path.join(CACHE, 'hf'), hub = path.join(voiceOut, 'hf', 'hub');
  const VOICES = 'voices/[ab][fm]_*.safetensors';
  const REPOS = [
    { repo: 'mlx-community/Kokoro-82M-bf16', rev: 'a71e4d38b236d968966a2002c4c895dbd12b1c3c', include: ['config.json', 'kokoro-v1_0.safetensors', VOICES] },
    { repo: 'prince-canuma/Kokoro-82M', rev: 'e02c9eada7ce7416798af36b190a8a2dd2ecd566', include: [VOICES] },
  ];
  for (const { repo, rev, include } of REPOS) {
    console.log(`Downloading ${repo}…`);
    run(path.join(python, 'bin', 'hf'), ['download', repo, '--revision', rev, ...include.flatMap(i => ['--include', i])],
      { env: { ...process.env, HF_HOME: hfCache }, stdio: ['ignore', 'ignore', 'inherit'] });
    const name = `models--${repo.replace('/', '--')}`;
    // The cache's files are links into blobs/. cpSync's dereference only follows the top folder and re-points the links
    // inside it at this Mac's cache, which works here and nowhere else; cp -L copies the files themselves.
    const snapshot = path.join(hub, name, 'snapshots', rev);
    rmSync(snapshot, { recursive: true, force: true });
    mkdirSync(path.dirname(snapshot), { recursive: true });
    run('cp', ['-RL', path.join(hfCache, 'hub', name, 'snapshots', rev), snapshot]);
    mkdirSync(path.join(hub, name, 'refs'), { recursive: true });
    writeFileSync(path.join(hub, name, 'refs', 'main'), rev);
  }

  const linked = readdirSync(hub, { recursive: true, withFileTypes: true }).filter(e => e.isSymbolicLink());
  if (linked.length) throw new Error(`Links left in the staged voice weights: ${linked.map(e => path.join(e.parentPath, e.name)).join(', ')}`);

  // Installed with the pinned set but never imported speaking English offline (scipy, transformers and their kin), or
  // only used to download (hf-xet, pip). The check below speaks with what is left.
  run(uv, ['pip', 'uninstall', '-q', '--python', py, '--break-system-packages', 'scipy', 'transformers', 'tokenizers', 'safetensors', 'hf-xet', 'pip']);

  console.log('Checking that Kokoro speaks from the staged folder…');
  const wav = path.join(CACHE, 'kokoro-check.wav');
  rmSync(wav, { force: true });
  execFileSync(py, ['-I', path.join(ROOT, 'tools', 'voice', 'kokoro.py')], {
    input: JSON.stringify({ model: REPOS[0].repo, voice: 'af_heart', speed: 1, lang: 'a', clips: [{ id: 'check', text: 'The voice is ready.', out: wav }] }),
    env: { PATH: '/usr/bin:/bin', HOME: process.env.HOME, HF_HOME: path.join(voiceOut, 'hf'), HF_HUB_OFFLINE: '1' }, stdio: ['pipe', 'ignore', 'inherit'],
  });
  if (!existsSync(wav)) throw new Error('Kokoro did not speak from the staged folder.');
}

// Kokoro for Windows, staged from any machine: python-build-standalone's Windows Python, with Kokoro's packages on
// PyTorch's CPU build installed into it by uv for that platform, and Kokoro's own weights and English voices
// (tools/voice.ts TORCH_KOKORO), laid out as a Hugging Face cache read offline. The app finds it in resources/voice
// (electron/main.ts) and speaks with it on the CPU (tools/voice/kokoro.py's torch backend). Windows binaries cannot
// speak here, so the check is of the files.
if (os === 'win' && arch === 'x64') {
  const uv = process.env.UV_BIN || 'uv';
  const PYTHON_URL = 'https://releases.astral.sh/github/python-build-standalone/releases/download/20260623/cpython-3.12.13%2B20260623-x86_64-pc-windows-msvc-install_only_stripped.tar.gz';
  const tarball = path.join(CACHE, 'cpython-3.12.13-20260623-windows-x86_64.tar.gz');
  if (!existsSync(tarball)) {
    console.log('Downloading Python for Windows…');
    run('curl', ['-fsSL', '-o', `${tarball}.part`, PYTHON_URL]);
    renameSync(`${tarball}.part`, tarball);
  }
  run('tar', ['-xf', tarball, '-C', voiceOut]);
  const python = path.join(voiceOut, 'python'), site = path.join(python, 'Lib', 'site-packages');
  console.log("Installing Kokoro's packages for Windows (PyTorch CPU)…");
  run(uv, ['pip', 'install', '-q', '--target', site, '--python-platform', 'x86_64-pc-windows-msvc', '--python-version', '3.12', '--torch-backend', 'cpu',
    'kokoro==0.9.4', 'misaki[en]==0.9.4', 'soundfile',
    'en_core_web_sm @ https://github.com/explosion/spacy-models/releases/download/en_core_web_sm-3.8.0/en_core_web_sm-3.8.0-py3-none-any.whl']);
  // Only for compiling extensions against: C/C++ headers and import libraries (≈ 108 MB).
  for (const dir of [path.join(site, 'torch', 'include'), path.join(python, 'include'), path.join(python, 'libs')]) rmSync(dir, { recursive: true, force: true });
  for (const e of readdirSync(python, { recursive: true, withFileTypes: true })) {
    if ((e.isFile() && e.name.endsWith('.lib')) || (e.isDirectory() && e.name === '__pycache__')) rmSync(path.join(e.parentPath, e.name), { recursive: true, force: true });
  }

  const hfCache = path.join(CACHE, 'hf'), hub = path.join(voiceOut, 'hf', 'hub');
  const repo = 'hexgrad/Kokoro-82M', rev = 'f3ff3571791e39611d31c381e3a41a3af07b4987';
  console.log(`Downloading ${repo}…`);
  run(uv, ['tool', 'run', '--from', 'huggingface_hub', 'hf', 'download', repo, '--revision', rev,
    '--include', 'config.json', '--include', 'kokoro-v1_0.pth', '--include', 'voices/[ab][fm]_*.pt'],
    { env: { ...process.env, HF_HOME: hfCache }, stdio: ['ignore', 'ignore', 'inherit'] });
  const name = `models--${repo.replace('/', '--')}`, snapshot = path.join(hub, name, 'snapshots', rev);
  mkdirSync(path.dirname(snapshot), { recursive: true });
  run('cp', ['-RL', path.join(hfCache, 'hub', name, 'snapshots', rev), snapshot]);
  mkdirSync(path.join(hub, name, 'refs'), { recursive: true });
  writeFileSync(path.join(hub, name, 'refs', 'main'), rev);

  const need = [path.join(python, 'python.exe'), path.join(site, 'kokoro', '__init__.py'), path.join(site, 'torch', 'lib', 'torch_cpu.dll'),
    path.join(site, 'espeakng_loader', 'espeak-ng.dll'), path.join(site, 'en_core_web_sm'), path.join(snapshot, 'kokoro-v1_0.pth'), path.join(snapshot, 'voices', 'af_heart.pt')];
  const missing = need.filter(f => !existsSync(f));
  if (missing.length) throw new Error(`Kokoro for Windows is missing ${missing.map(f => path.relative(voiceOut, f)).join(', ')}.`);
  const linked = readdirSync(voiceOut, { recursive: true, withFileTypes: true }).filter(e => e.isSymbolicLink());
  if (linked.length) throw new Error(`Links left in the staged Windows voice: ${linked.slice(0, 5).map(e => e.name).join(', ')}`);
}

// Playwright's headless Chromium (only the host's own can be fetched): rendering falls back to it without Chrome.
if (NPM_OS === process.platform && arch === process.arch) {
  console.log('Installing headless Chromium for rendering…');
  run(process.execPath, [path.join(studio, 'node_modules', 'playwright', 'cli.js'), 'install', 'chromium-headless-shell'],
    { env: { ...process.env, PLAYWRIGHT_BROWSERS_PATH: browsersOut } });
}

console.log(`Staged ${path.relative(ROOT, out)}`);
