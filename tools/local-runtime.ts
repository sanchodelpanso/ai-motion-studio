// What the in-app installers (tools/setup.ts) share: where installed tools live, uv, downloads, archives, and steps
// run with their output kept. Nothing here needs bash, so the same code installs on Windows and on a Mac.
import { spawn, spawnSync } from 'node:child_process';
import { createWriteStream, existsSync, readdirSync } from 'node:fs';
import { mkdir, rename, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { DATA_ROOT, ROOT } from './paths.ts';

/**
 * Where an installed tool lives: beside the checkout (voice-tts/, stable-audio-3/, as the setup scripts put them), or
 * the desktop app's tools folder (CS_MOTION_TOOLS_DIR: %LOCALAPPDATA% on Windows, Application Support on a Mac), never
 * its data folder in Documents, which OneDrive or iCloud may sync: gigabytes of Python and weights do not belong there.
 */
export const besideData = (name: string) => process.env.CS_MOTION_TOOLS_DIR ? path.join(process.env.CS_MOTION_TOOLS_DIR, name)
  : DATA_ROOT === ROOT ? path.resolve(ROOT, '..', name) : path.join(DATA_ROOT, name);
/** Tools the app downloads for itself (uv, ffmpeg, a headless Chromium) when it did not ship them. */
export const TOOLS_HOME = besideData('studio-tools');
/** The desktop app (its work in a data folder of its own), not a checkout run with npm run dev. */
export const packaged = () => DATA_ROOT !== ROOT;

export const isWin = process.platform === 'win32';
export const exe = (name: string) => isWin ? `${name}.exe` : name;
/** A virtual environment's Python. */
export const venvPython = (venv: string) => isWin ? path.join(venv, 'Scripts', 'python.exe') : path.join(venv, 'bin', 'python');

/** uv's version the app downloads when it finds none (scripts/stage-app.mjs ships the same one). */
export const UV_VERSION = '0.11.26';
const UV_TARGET: Record<string, string> = {
  'win32-x64': 'x86_64-pc-windows-msvc', 'win32-arm64': 'aarch64-pc-windows-msvc',
  'darwin-arm64': 'aarch64-apple-darwin', 'darwin-x64': 'x86_64-apple-darwin',
  'linux-x64': 'x86_64-unknown-linux-gnu', 'linux-arm64': 'aarch64-unknown-linux-gnu',
};

/** A program on PATH, by name, or null. */
export function onPath(name: string): string | null {
  const dirs = (process.env.PATH ?? '').split(path.delimiter).filter(Boolean);
  const names = isWin ? [`${name}.exe`, `${name}.cmd`, name] : [name];
  for (const d of dirs) for (const n of names) { const p = path.join(d, n); if (existsSync(p)) return p; }
  return null;
}

/** uv: UV_BIN, the app's own (on PATH from its resources), one installed for the user, or the one downloaded here. */
export function findUv(): string | null {
  const candidates = [process.env.UV_BIN, path.join(TOOLS_HOME, 'uv', exe('uv')), path.join(os.homedir(), '.local', 'bin', exe('uv')),
    ...(process.platform === 'darwin' ? ['/opt/homebrew/bin/uv', '/usr/local/bin/uv'] : [])].filter(Boolean) as string[];
  return candidates.find(c => existsSync(c)) ?? onPath('uv');
}

/** Lines a step prints, for the setup page's log. */
export type Log = (line: string) => void;

/** uv, downloaded into TOOLS_HOME when none is found. */
export async function ensureUv(log: Log, signal?: AbortSignal): Promise<string> {
  const found = findUv();
  if (found) return found;
  const target = UV_TARGET[`${process.platform}-${process.arch}`];
  if (!target) throw new Error(`uv has no build for ${process.platform} ${process.arch}.`);
  const zip = isWin, archive = path.join(TOOLS_HOME, 'downloads', `uv-${target}.${zip ? 'zip' : 'tar.gz'}`);
  await download(`https://github.com/astral-sh/uv/releases/download/${UV_VERSION}/uv-${target}.${zip ? 'zip' : 'tar.gz'}`, archive, log, signal);
  const out = path.join(TOOLS_HOME, 'uv'), unpacked = path.join(TOOLS_HOME, 'downloads', `uv-${target}`);
  await rm(unpacked, { recursive: true, force: true });
  await extract(archive, unpacked);
  // The Windows zip holds uv.exe at its top; the tarballs a folder named after the target.
  const from = existsSync(path.join(unpacked, exe('uv'))) ? unpacked : path.join(unpacked, `uv-${target}`);
  await rm(out, { recursive: true, force: true });
  await rename(from, out);
  await rm(archive, { force: true });
  return path.join(out, exe('uv'));
}

const mb = (n: number) => `${(n / 1e6).toFixed(n < 1e7 ? 1 : 0)} MB`;

/** A file from the internet, written whole or not at all, its progress logged about every 5%. */
export async function download(url: string, file: string, log: Log, signal?: AbortSignal) {
  await mkdir(path.dirname(file), { recursive: true });
  log(`Downloading ${url}`);
  const res = await fetch(url, { signal, redirect: 'follow' });
  if (!res.ok || !res.body) throw new Error(`Download failed (${res.status}): ${url}`);
  const total = Number(res.headers.get('content-length')) || 0, tmp = `${file}.part`;
  let got = 0, shown = 0;
  const counted = Readable.fromWeb(res.body as import('node:stream/web').ReadableStream).on('data', (chunk: Buffer) => {
    got += chunk.length;
    if (total && got / total - shown >= 0.05) { shown = got / total; log(`  ${Math.round(shown * 100)}% of ${mb(total)}`); }
  });
  await pipeline(counted, createWriteStream(tmp), { signal });
  await rename(tmp, file);
}

/**
 * A .zip or .tar.gz unpacked into `dir` by the system's tar: bsdtar, which reads both, on macOS and on Windows 10 and
 * later. On Windows it is named in full: Git's GNU tar earlier on PATH reads no zip and takes "C:" for a host.
 */
export async function extract(archive: string, dir: string) {
  await mkdir(dir, { recursive: true });
  const tar = isWin ? path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'tar.exe') : 'tar';
  const r = spawnSync(tar, ['-xf', archive, '-C', dir], { encoding: 'utf8', windowsHide: true });
  if (r.status !== 0) throw new Error(`Could not unpack ${path.basename(archive)}: ${(r.stderr || r.error?.message || '').trim().slice(0, 400)}`);
}

/** The only entry of a folder an archive unpacked into (GitHub's zips hold one folder named after the commit). */
export const onlyEntry = (dir: string) => {
  const entries = readdirSync(dir).filter(e => !e.startsWith('.'));
  if (entries.length !== 1) throw new Error(`Expected one folder in ${dir}, found ${entries.length}.`);
  return path.join(dir, entries[0]);
};

/** A command run to its end, every line it prints logged; it rejects with its last lines when it fails. */
export function step(cmd: string, args: string[], { cwd, env, signal, log }: { cwd?: string; env?: NodeJS.ProcessEnv; signal?: AbortSignal; log: Log }) {
  return new Promise<void>((resolve, reject) => {
    log(`$ ${path.basename(cmd)} ${args.map(a => /\s/.test(a) ? `"${a}"` : a).join(' ')}`);
    const child = spawn(cmd, args, { cwd, env: { ...process.env, PYTHONUNBUFFERED: '1', ...env }, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
    const tail: string[] = [];
    const say = (raw: string) => {
      // eslint-disable-next-line no-control-regex
      const line = raw.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '').trimEnd();
      if (!line.trim()) return;
      log(line);
      tail.push(line);
      if (tail.length > 8) tail.shift();
    };
    // Output comes in chunks that cut lines anywhere: each stream keeps its unfinished line until the rest arrives.
    const lines = () => {
      let rest = '';
      return {
        take: (chunk: Buffer) => { const parts = (rest + chunk.toString('utf8')).split(/\r?\n|\r/); rest = parts.pop() ?? ''; parts.forEach(say); },
        end: () => { if (rest) say(rest); rest = ''; },
      };
    };
    const out = lines(), err = lines();
    child.stdout.on('data', out.take);
    child.stderr.on('data', err.take);
    const onAbort = () => { child.kill(); };
    signal?.addEventListener('abort', onAbort, { once: true });
    child.on('error', e => { signal?.removeEventListener('abort', onAbort); reject((e as NodeJS.ErrnoException).code === 'ENOENT' ? new Error(`${cmd} was not found.`) : e); });
    child.on('close', code => {
      out.end(); err.end();
      signal?.removeEventListener('abort', onAbort);
      if (signal?.aborted) return reject(Object.assign(new Error('Stopped.'), { name: 'AbortError' }));
      if (code === 0) resolve();
      else reject(new Error(`${path.basename(cmd)} stopped (exit ${code}): ${tail.slice(-3).join(' · ').slice(0, 500)}`));
    });
  });
}
