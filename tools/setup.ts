// What this computer has of the tools the studio runs, and installers for what it lacks, so a freshly installed app
// (on Windows above all, where nothing local ships) can be set up from its own window: Settings › This computer.
//
//   needed:   ffmpeg (export, mixdown, audio), a browser to render frames in, Claude Code (the agents)
//   optional: Kokoro (the local voice), Stable Audio 3 (local music and sound effects), Git for Windows (Claude
//             Code's shell on Windows, which the studio does not use: only if Claude Code refuses to start without it)
//
// Kokoro runs on MLX on Apple Silicon and on PyTorch elsewhere (tools/voice.ts); Stable Audio 3 on MLX or on LiteRT
// (tools/sound.ts). Both install with uv, which the app ships (scripts/stage-app.mjs) or downloads (local-runtime.ts).
import { chmodSync, copyFileSync, existsSync, readFileSync } from 'node:fs';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { hold } from './busy.ts';
import { OWN_BROWSERS, renderBrowser } from './browser-path.ts';
import { resolveCliBin } from './cli-binaries.ts';
import { download, ensureUv, exe, extract, isWin, onlyEntry, onPath, packaged, step, TOOLS_HOME, venvPython, type Log } from './local-runtime.ts';
import { RENDERS_DIR, ROOT } from './paths.ts';
import { pythonJob } from './voice-python.ts';
import { SOUND_RUNTIME, STABLE_AUDIO_COMMIT, STABLE_AUDIO_DIR, STABLE_AUDIO_HOME, STABLE_AUDIO_MARK, soundProblems, stableAudioEnv, stableAudioPython } from './sound.ts';
import { TORCH_KOKORO, VOICE_MODEL, voiceBackend, voiceDir, voiceProblems, voicePython } from './voice.ts';

export type SetupId = 'ffmpeg' | 'renderer' | 'claude' | 'git' | 'kokoro' | 'stable-audio';

export interface SetupJob {
  running: boolean;
  started: number;
  finished?: number;
  error?: string;
  /** What it printed, the last lines kept. */
  lines: string[];
}

export interface SetupItem {
  id: SetupId;
  name: string;
  /** What the studio does with it, in a few words. */
  purpose: string;
  group: 'needed' | 'optional';
  state: 'ready' | 'missing' | 'unavailable';
  /** Which one was found, or what is missing. */
  detail: string;
  /** About how much an install downloads. */
  size?: string;
  /** An installer runs from here: Install while missing, Repair (run again over it) once there. */
  canInstall: boolean;
  /** Where to get it by hand when it cannot be installed from here. */
  link?: string;
  job?: SetupJob;
}

export interface SetupStatus {
  items: SetupItem[];
  /** The desktop app, opened for the first time since this version: the setup page offers itself. */
  firstRun: boolean;
  platform: string;
}

// ---------------------------------------------------------------------------------------------------------------
// Where the tools are

const OWN_FFMPEG = path.join(TOOLS_HOME, 'ffmpeg');

/** The app's own ffmpeg and uv go first on PATH, for this process and every one it starts. */
function addToolPaths() {
  for (const dir of [OWN_FFMPEG, path.join(TOOLS_HOME, 'uv')]) {
    const parts = (process.env.PATH ?? '').split(path.delimiter);
    if (existsSync(dir) && !parts.includes(dir)) process.env.PATH = `${dir}${path.delimiter}${process.env.PATH ?? ''}`;
  }
}
addToolPaths();

function findFfmpeg(): string | null {
  if (process.env.FFMPEG_PATH && existsSync(process.env.FFMPEG_PATH)) return process.env.FFMPEG_PATH;
  const own = path.join(OWN_FFMPEG, exe('ffmpeg'));
  return existsSync(own) ? own : onPath('ffmpeg');
}

function findClaude(): string | null {
  const bin = resolveCliBin('claude');
  return path.isAbsolute(bin) ? (existsSync(bin) ? bin : null) : onPath(bin);
}

/** Git for Windows' bash, which Claude Code runs its commands in on Windows. */
function findGitBash(): string | null {
  if (process.env.CLAUDE_CODE_GIT_BASH_PATH && existsSync(process.env.CLAUDE_CODE_GIT_BASH_PATH)) return process.env.CLAUDE_CODE_GIT_BASH_PATH;
  const bases = [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Programs')].filter(Boolean) as string[];
  for (const b of bases) { const bash = path.join(b, 'Git', 'bin', 'bash.exe'); if (existsSync(bash)) return bash; }
  const git = onPath('git');
  // …\Git\cmd\git.exe → …\Git\bin\bash.exe
  const bash = git && path.join(path.dirname(path.dirname(git)), 'bin', 'bash.exe');
  return bash && existsSync(bash) ? bash : null;
}

const shortPath = (p: string) => p.startsWith(os.homedir()) ? `~${p.slice(os.homedir().length)}` : p;

// ---------------------------------------------------------------------------------------------------------------
// Jobs

const jobs = new Map<SetupId, SetupJob & { abort: AbortController }>();
const MAX_LINES = 300;

function startJob(id: SetupId, work: (log: Log, signal: AbortSignal) => Promise<void>) {
  const running = jobs.get(id);
  if (running?.running) return;
  const job: SetupJob & { abort: AbortController } = { running: true, started: Date.now(), lines: [], abort: new AbortController() };
  jobs.set(id, job);
  const log: Log = line => { job.lines.push(line); if (job.lines.length > MAX_LINES) job.lines.splice(0, job.lines.length - MAX_LINES); };
  void hold(work(log, job.abort.signal).then(
    () => { log('Done.'); },
    (e: Error) => { job.error = e.name === 'AbortError' ? 'Stopped.' : e.message; log(job.error); },
  ).finally(() => { job.running = false; job.finished = Date.now(); addToolPaths(); }));
}

export function cancelSetup(id: SetupId) {
  jobs.get(id)?.abort.abort();
}

const jobOf = (id: SetupId): SetupJob | undefined => {
  const j = jobs.get(id);
  return j && { running: j.running, started: j.started, finished: j.finished, error: j.error, lines: j.lines.slice(-80) };
};

// ---------------------------------------------------------------------------------------------------------------
// Installers

async function installFfmpeg(log: Log, signal: AbortSignal) {
  const work = path.join(TOOLS_HOME, 'downloads', 'ffmpeg');
  await rm(work, { recursive: true, force: true });
  await mkdir(OWN_FFMPEG, { recursive: true });
  if (isWin) {
    // A static build with libx264 and AAC, as the Mac app ships (scripts/stage-app.mjs).
    const zip = path.join(work, 'ffmpeg.zip');
    await download('https://github.com/BtbN/FFmpeg-Builds/releases/download/latest/ffmpeg-master-latest-win64-gpl.zip', zip, log, signal);
    await extract(zip, path.join(work, 'x'));
    const bin = path.join(onlyEntry(path.join(work, 'x')), 'bin');
    for (const tool of ['ffmpeg.exe', 'ffprobe.exe']) copyFileSync(path.join(bin, tool), path.join(OWN_FFMPEG, tool));
  } else if (process.platform === 'darwin') {
    for (const tool of ['ffmpeg', 'ffprobe']) {
      const zip = path.join(work, `${tool}.zip`);
      await download(`https://ffmpeg.martin-riedl.de/redirect/latest/macos/${process.arch === 'x64' ? 'amd64' : process.arch}/release/${tool}.zip`, zip, log, signal);
      await extract(zip, work);
      copyFileSync(path.join(work, tool), path.join(OWN_FFMPEG, tool));
      chmodSync(path.join(OWN_FFMPEG, tool), 0o755);
    }
  } else {
    throw new Error('Install ffmpeg with your package manager (for example: sudo apt install ffmpeg).');
  }
  await rm(work, { recursive: true, force: true });
  await step(path.join(OWN_FFMPEG, exe('ffmpeg')), ['-hide_banner', '-version'], { log, signal });
}

async function installRenderer(log: Log, signal: AbortSignal) {
  // Playwright's own CLI, run on this process's Node (Electron's, as Node, in the app).
  await step(process.execPath, [path.join(ROOT, 'node_modules', 'playwright', 'cli.js'), 'install', 'chromium-headless-shell'],
    { log, signal, env: { PLAYWRIGHT_BROWSERS_PATH: OWN_BROWSERS } });
}

async function installClaude(log: Log, signal: AbortSignal) {
  // Anthropic's own installer: the native build in ~/.local/bin, which the studio looks in (tools/cli-binaries.ts).
  if (isWin) await step('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', 'irm https://claude.ai/install.ps1 | iex'], { log, signal });
  else await step('bash', ['-c', 'curl -fsSL https://claude.ai/install.sh | bash'], { log, signal });
  if (!findClaude()) throw new Error('The installer finished, but claude was not found in ~/.local/bin.');
  log('Sign in under Settings › AI providers › Claude.');
}

async function installGit(log: Log, signal: AbortSignal) {
  if (!onPath('winget')) throw new Error('winget is not available. Install Git for Windows from https://git-scm.com/download/win.');
  await step('winget', ['install', '--id', 'Git.Git', '-e', '--source', 'winget', '--silent', '--accept-package-agreements', '--accept-source-agreements'], { log, signal });
  if (!findGitBash()) throw new Error('Git was installed, but its bash.exe was not found. Restart the app, or install Git for Windows by hand.');
}

/** A Python environment made by uv, on uv's own Python (never a system one: the Microsoft Store's is a stub). */
async function venv(uv: string, dir: string, version: string, log: Log, signal: AbortSignal) {
  await step(uv, ['venv', '--seed', '--allow-existing', '--python', version, dir], { log, signal, env: { UV_PYTHON_PREFERENCE: 'only-managed' } });
  return venvPython(dir);
}

/**
 * Weights from Hugging Face into `home`, at a pinned commit. refs/main is written too: the runners ask for the main
 * branch and, offline, find it only by that ref.
 */
async function hfDownload(py: string, home: string, repo: string, rev: string, patterns: string[], log: Log, signal: AbortSignal) {
  const code = `from huggingface_hub import snapshot_download as d; print(d(${JSON.stringify(repo)}, revision=${JSON.stringify(rev)}, allow_patterns=${JSON.stringify(patterns)}))`;
  await step(py, ['-c', code], { log, signal, env: { HF_HOME: home, HF_HUB_DISABLE_PROGRESS_BARS: '1' } });
  const refs = path.join(home, 'hub', `models--${repo.replace('/', '--')}`, 'refs');
  await mkdir(refs, { recursive: true });
  await writeFile(path.join(refs, 'main'), rev);
}

const KOKORO_VOICES = (ext: string) => [`voices/af_*.${ext}`, `voices/am_*.${ext}`, `voices/bf_*.${ext}`, `voices/bm_*.${ext}`];

async function installKokoro(log: Log, signal: AbortSignal) {
  const uv = await ensureUv(log, signal), dir = voiceDir(), hf = path.join(dir, 'hf');
  const py = await venv(uv, path.join(dir, '.venv'), '3.12', log, signal);
  if (voiceBackend() === 'mlx') {
    // The set the Mac app ships, frozen and without torch (tools/voice/requirements-app.txt).
    await step(uv, ['pip', 'install', '--python', py, '--no-deps', '-r', path.join(ROOT, 'tools', 'voice', 'requirements-app.txt')], { log, signal });
    await hfDownload(py, hf, VOICE_MODEL, 'a71e4d38b236d968966a2002c4c895dbd12b1c3c', ['config.json', 'kokoro-v1_0.safetensors', ...KOKORO_VOICES('safetensors')], log, signal);
    await hfDownload(py, hf, 'prince-canuma/Kokoro-82M', 'e02c9eada7ce7416798af36b190a8a2dd2ecd566', KOKORO_VOICES('safetensors'), log, signal);
  } else {
    // hexgrad's own package on PyTorch's CPU build: small, and fast enough for an 82M model on any processor.
    await step(uv, ['pip', 'install', '--python', py, '--torch-backend', 'cpu', 'kokoro==0.9.4', 'misaki[en]==0.9.4', 'soundfile',
      'en_core_web_sm @ https://github.com/explosion/spacy-models/releases/download/en_core_web_sm-3.8.0/en_core_web_sm-3.8.0-py3-none-any.whl'], { log, signal });
    await hfDownload(py, hf, TORCH_KOKORO.repo, TORCH_KOKORO.rev, ['config.json', 'kokoro-v1_0.pth', ...KOKORO_VOICES('pt')], log, signal);
  }
  log('Checking that Kokoro speaks…');
  const out = path.join(TOOLS_HOME, 'kokoro-check.wav');
  await mkdir(TOOLS_HOME, { recursive: true });
  await pythonJob(voicePython(), path.join(ROOT, 'tools', 'voice', 'kokoro.py'),
    { model: VOICE_MODEL, backend: voiceBackend(), voice: 'af_heart', speed: 1, lang: 'a', clips: [{ id: 'check', text: 'The voice is ready.', out }] },
    { signal, setup: 'Settings › This computer', onEvent: () => undefined, env: { HF_HOME: hf, HF_HUB_OFFLINE: '1' } });
  if (!existsSync(out)) throw new Error('Kokoro was installed but did not speak.');
  await rm(out, { force: true });
  await writeFile(KOKORO_MARK(), new Date().toISOString());
}

/** Marks what the setup page installed: only that is offered for Repair, never an environment made by hand. */
const KOKORO_MARK = () => path.join(voiceDir(), '.studio-installed');


async function installStableAudio(log: Log, signal: AbortSignal) {
  const uv = await ensureUv(log, signal);
  // Downloaded here before at another commit (a git checkout made by hand has no mark, and is left as it is).
  const mark = STABLE_AUDIO_MARK();
  const stale = !process.env.STABLE_AUDIO_DIR && existsSync(mark) && readFileSync(mark, 'utf8').trim() !== STABLE_AUDIO_COMMIT;
  if (!existsSync(path.join(STABLE_AUDIO_DIR, 'requirements.txt')) || stale) {
    if (process.env.STABLE_AUDIO_DIR) throw new Error(`STABLE_AUDIO_DIR names ${STABLE_AUDIO_DIR}, which holds no Stable Audio 3 runtime.`);
    // The repository at a known commit, as a zip: no git needed.
    const work = path.join(TOOLS_HOME, 'downloads', 'stable-audio-3'), zip = path.join(work, 'repo.zip');
    await rm(work, { recursive: true, force: true });
    await download(`https://github.com/Stability-AI/stable-audio-3/archive/${STABLE_AUDIO_COMMIT}.zip`, zip, log, signal);
    await extract(zip, path.join(work, 'x'));
    await rm(STABLE_AUDIO_HOME, { recursive: true, force: true });
    await mkdir(path.dirname(STABLE_AUDIO_HOME), { recursive: true });
    await rename(onlyEntry(path.join(work, 'x')), STABLE_AUDIO_HOME);
    await writeFile(mark, STABLE_AUDIO_COMMIT);
    await rm(work, { recursive: true, force: true });
  }
  const py = await venv(uv, path.join(STABLE_AUDIO_DIR, '.venv'), '3.11', log, signal);
  await step(uv, ['pip', 'install', '--python', py, '-r', path.join(STABLE_AUDIO_DIR, 'requirements.txt')], { log, signal });
  // The runtime's own downloader, told what to fetch so it asks nothing.
  await step(py, [path.join(STABLE_AUDIO_DIR, 'scripts', 'install.py'), '--download', SOUND_RUNTIME === 'mlx' ? 'medium,sm-sfx' : 'sm-music,sm-sfx'],
    { log, signal, cwd: STABLE_AUDIO_DIR, env: { INSTALL_SKIP_PIP: '1', PYTHONIOENCODING: 'utf-8', ...stableAudioEnv() } });
  if (!existsSync(stableAudioPython())) throw new Error('Stable Audio 3 was installed, but its Python is missing.');
}

const INSTALL: Record<SetupId, (log: Log, signal: AbortSignal) => Promise<void>> = {
  ffmpeg: installFfmpeg, renderer: installRenderer, claude: installClaude, git: installGit, kokoro: installKokoro, 'stable-audio': installStableAudio,
};

export function installSetup(id: SetupId) {
  const item = setupItems().find(i => i.id === id);
  if (!item) throw Object.assign(new Error('Nothing to install by that name.'), { status: 404 });
  if (!item.canInstall) throw Object.assign(new Error(`${item.name} cannot be installed from here. ${item.detail}`), { status: 400 });
  startJob(id, INSTALL[id]);
}

// ---------------------------------------------------------------------------------------------------------------
// What is here

export function setupItems(): SetupItem[] {
  const items: SetupItem[] = [];
  const linux = process.platform === 'linux';

  const ffmpeg = findFfmpeg();
  items.push({
    id: 'ffmpeg', name: 'ffmpeg', purpose: 'Exports video, mixes the soundtrack, reads audio', group: 'needed',
    state: ffmpeg ? 'ready' : 'missing', detail: ffmpeg ? shortPath(ffmpeg) : 'Not found', size: isWin ? '≈ 200 MB' : '≈ 80 MB',
    canInstall: !ffmpeg && !linux, link: 'https://ffmpeg.org/download.html',
  });

  const browser = renderBrowser();
  items.push({
    id: 'renderer', name: 'Browser for rendering', purpose: 'Draws frames for stills, checks and exports', group: 'needed',
    state: browser ? 'ready' : 'missing', detail: browser ? browser.name : 'No Chrome, Edge or headless Chromium found', size: '≈ 120 MB',
    canInstall: !browser,
  });

  const claude = findClaude();
  items.push({
    id: 'claude', name: 'Claude Code', purpose: 'The agents that plan, draw and review scenes', group: 'needed',
    state: claude ? 'ready' : 'missing', detail: claude ? `${shortPath(claude)} · sign in under AI providers` : 'Not installed', size: '≈ 200 MB',
    canInstall: !claude, link: 'https://docs.claude.com/en/docs/claude-code/setup',
  });

  if (isWin) {
    const bash = findGitBash();
    items.push({
      // The studio gives Claude no shell (--tools ''), so Git Bash matters only if Claude Code still asks for it to start.
      id: 'git', name: 'Git for Windows', purpose: 'Only if Claude Code says it needs Git Bash to start', group: 'optional',
      state: bash ? 'ready' : 'missing', detail: bash ? shortPath(bash) : 'Not installed', size: '≈ 350 MB',
      canInstall: !bash, link: 'https://git-scm.com/download/win',
    });
  }

  const voice = voiceProblems('kokoro'), torch = voiceBackend() === 'torch';
  items.push({
    id: 'kokoro', name: 'Kokoro voice', purpose: 'Speaks the voice-over on this computer, free', group: 'optional',
    state: voice.length ? 'missing' : 'ready',
    detail: voice.length ? voice[0].message : `${torch ? 'PyTorch, on the CPU' : 'MLX, on Apple Silicon'} · ${process.env.VOICE_TTS_PYTHON ? 'shipped with the app' : shortPath(voiceDir())}`,
    size: torch ? '≈ 1.2 GB' : '≈ 600 MB',
    // The app's shipped Kokoro lives inside it: nothing to install over. One installed here can be run again to repair it.
    canInstall: !process.env.VOICE_TTS_PYTHON && (!!voice.length || existsSync(KOKORO_MARK())),
  });

  const sound = soundProblems();
  items.push({
    id: 'stable-audio', name: 'Stable Audio 3', purpose: 'Makes music and sound effects on this computer', group: 'optional',
    state: sound.length ? 'missing' : 'ready',
    detail: sound.length ? (SOUND_RUNTIME === 'mlx' ? 'Not installed · runs on Apple Silicon (MLX)' : 'Not installed · runs on the CPU (LiteRT)')
      : `${SOUND_RUNTIME === 'mlx' ? 'MLX: Medium music, Small SFX' : 'LiteRT on the CPU: Small music (up to 2 min), Small SFX'} · ${shortPath(STABLE_AUDIO_DIR)}`,
    size: SOUND_RUNTIME === 'mlx' ? '≈ 5 GB' : '≈ 4.5 GB',
    canInstall: (!isWin || process.arch === 'x64') && (!!sound.length || existsSync(STABLE_AUDIO_MARK())),
    ...(isWin && process.arch !== 'x64' && { detail: 'Stable Audio 3 runs on 64-bit Intel or AMD Windows only.', state: 'unavailable' as const }),
  });

  return items.map(i => {
    const job = jobOf(i.id);
    // A running install keeps its row's button; a finished one shows what it said until the state changes.
    return job ? { ...i, job, canInstall: i.canInstall || job.running } : i;
  });
}

// ---------------------------------------------------------------------------------------------------------------
// First run

const SEEN = path.join(RENDERS_DIR, 'setup-seen.json');
const VERSION = (() => { try { return (JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8')) as { version?: string }).version ?? '0'; } catch { return '0'; } })();

async function seen(): Promise<boolean> {
  try { return (JSON.parse(await readFile(SEEN, 'utf8')) as { version?: string }).version === VERSION; } catch { return false; }
}

export async function markSetupSeen() {
  await mkdir(RENDERS_DIR, { recursive: true });
  await writeFile(SEEN, JSON.stringify({ version: VERSION, at: new Date().toISOString() }));
}

export async function setupStatus(): Promise<SetupStatus> {
  const items = setupItems();
  // The page offers itself once per version of the app, while anything is still missing.
  const firstRun = packaged() && !await seen() && items.some(i => i.state === 'missing');
  return { items, firstRun, platform: `${process.platform}-${process.arch}` };
}
