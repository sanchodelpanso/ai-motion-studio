// A recording's tone and stress laid onto the voice's own reading of the same words (tools/voice/prosody.py): the
// pronunciation is the voice engine's, the pitch and loudness the creator's. The Python (Parselmouth, numpy, scipy) lives
// in its own small environment, made the first time it is needed.
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { besideData } from './local-runtime.ts';
import { ROOT } from './paths.ts';
import { decodeWav, encodeWav, type Pcm } from './wav.ts';
import { fail } from './http.ts';

const RUNNER = path.join(ROOT, 'tools', 'voice', 'prosody.py');
const envDir = () => path.resolve(process.env.VOICE_PROSODY_DIR || besideData('prosody-venv'));
const pythonIn = () => path.join(envDir(), process.platform === 'win32' ? 'Scripts' : 'bin', process.platform === 'win32' ? 'python.exe' : 'python');
/** Bumped when the transfer changes: results kept before it are made again. */
export const PROSODY_VERSION = 1;

const run = (cmd: string, args: string[], signal?: AbortSignal) => new Promise<string>((resolve, reject) => {
  execFile(cmd, args, { maxBuffer: 20_000_000, signal, windowsHide: true }, (err, stdout, stderr) => err ? reject(Object.assign(err, { stderr })) : resolve(stdout));
});

let making: Promise<string> | null = null;
/** The environment's Python, made (a few packages, a minute online) when there is none yet. */
export function prosodyPython(signal?: AbortSignal): Promise<string> {
  if (existsSync(pythonIn())) return Promise.resolve(pythonIn());
  making ??= (async () => {
    try {
      await run(process.platform === 'win32' ? 'python' : 'python3', ['-m', 'venv', envDir()]);
      await run(pythonIn(), ['-m', 'pip', 'install', '--quiet', 'praat-parselmouth', 'numpy', 'scipy']);
      return pythonIn();
    } catch (e) {
      throw fail(503, `The tone-and-stress environment could not be set up (it needs python3 and an internet connection once): ${((e as { stderr?: string }).stderr || (e as Error).message).toString().trim().split('\n').slice(-2).join(' ')}`);
    } finally { making = null; }
  })();
  return making;
}

/** `spoken` (the sentence read right, in the voice) with the pitch and loudness of `recording` (a WAV file's bytes); its timing is the voice's. */
export async function transferProsody(spoken: Pcm, recording: Buffer, signal?: AbortSignal): Promise<Pcm> {
  const python = await prosodyPython(signal), dir = await mkdtemp(path.join(os.tmpdir(), 'prosody-'));
  try {
    await writeFile(path.join(dir, 'spoken.wav'), encodeWav(spoken));
    await writeFile(path.join(dir, 'recording.wav'), recording);
    try { await run(python, [RUNNER, path.join(dir, 'spoken.wav'), path.join(dir, 'recording.wav'), path.join(dir, 'out.wav'), '--timing', '0'], signal); }
    catch (e) {
      if (signal?.aborted) throw Object.assign(new Error('Stopped.'), { name: 'AbortError' });
      throw fail(500, `Laying the recording's tone and stress on the voice failed: ${((e as { stderr?: string }).stderr || (e as Error).message).toString().trim().split('\n').slice(-3).join(' ')}`);
    }
    return decodeWav(await readFile(path.join(dir, 'out.wav')));
  } finally { await rm(dir, { recursive: true, force: true }); }
}
