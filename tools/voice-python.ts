// One job for a Python voice runner (tools/voice/*.py): the job written to its stdin as JSON, its events read back as
// one JSON object per line, and the process killed when the job is stopped or the server goes.
import { spawn } from 'node:child_process';

export interface PythonJobOptions<E> {
  signal?: AbortSignal;
  /** The command that installs the environment, for when its Python is missing. */
  setup: string;
  onEvent(event: E): void;
  /** What went wrong, from the last lines the runner printed. */
  explain?(tail: string[]): string;
  /** More of the runner's environment (the voice's own Hugging Face cache). */
  env?: NodeJS.ProcessEnv;
}

export function pythonJob<E>(python: string, script: string, job: object, { signal, setup, onEvent, explain, env }: PythonJobOptions<E>) {
  return new Promise<void>((resolve, reject) => {
    const child = spawn(python, [script], { env: { ...process.env, PYTHONUNBUFFERED: '1', TOKENIZERS_PARALLELISM: 'false', ...(process.env.VOICE_TTS_HF_HOME && { HF_HOME: process.env.VOICE_TTS_HF_HOME, HF_HUB_OFFLINE: '1' }), ...env }, stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true });
    const tail: string[] = [];
    let settled = false, buffer = '';
    const finish = (fn: () => void) => { if (!settled) { settled = true; process.off('exit', kill); signal?.removeEventListener('abort', onAbort); fn(); } };
    // The model holds memory; never leave it running behind a stopped server.
    const kill = () => { child.kill('SIGTERM'); setTimeout(() => child.kill('SIGKILL'), 5000).unref(); };
    const onAbort = () => { kill(); finish(() => reject(Object.assign(new Error('Stopped.'), { name: 'AbortError' }))); };
    if (signal?.aborted) return onAbort();
    signal?.addEventListener('abort', onAbort, { once: true });
    process.once('exit', kill);

    child.stdout.setEncoding('utf8').on('data', (chunk: string) => {
      buffer += chunk;
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';
      for (const line of lines) {
        if (line.startsWith('{')) { try { onEvent(JSON.parse(line) as E); continue; } catch { /* not ours */ } }
        if (line.trim()) tail.push(line.trim());
      }
    });
    child.stderr.setEncoding('utf8').on('data', (chunk: string) => {
      for (const line of chunk.split(/[\r\n]/)) if (line.trim() && !/%\||Warning|warnings\.warn/.test(line)) { tail.push(line.trim()); if (tail.length > 30) tail.shift(); }
    });
    child.stdin.on('error', () => undefined);
    child.on('error', err => finish(() => reject((err as NodeJS.ErrnoException).code === 'ENOENT'
      ? new Error(`Python was not found at ${python}. Run ${setup}.`) : err)));
    child.on('close', code => finish(() => code === 0 ? resolve() : reject(new Error(`Voice engine stopped (exit ${code}): ${explain?.(tail) ?? (tail.slice(-3).join(' · ').slice(0, 600) || 'no output')}`))));
    child.stdin.end(JSON.stringify(job));
  });
}
