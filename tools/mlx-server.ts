// The MLX server (mlx-vlm, OpenAI-compatible) that runs local models without Ollama: src/agents/mlx.ts talks to it.
// The API process starts it, detached so it outlives API restarts, only while local models are on (tools/local-models.ts);
// it loads a model only on its first request, and keeps it until it is stopped.
// Its Python lives in a venv of its own: MLX_PYTHON, or ~/.local/mlx/.venv (uv venv + uv pip install mlx-vlm).
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, openSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DATA_ROOT } from './paths.ts';

const url = new URL(process.env.MLX_URL ?? 'http://127.0.0.1:8090');
const port = url.port || '8090';
const python = process.env.MLX_PYTHON ?? path.join(os.homedir(), '.local', 'mlx', '.venv', 'bin', 'python');
export const MLX_LOG = path.join(DATA_ROOT, 'renders', 'mlx-server.log');

// A distill training run (tools/distill/train.sh) needs the whole GPU budget: even an idle server costs it enough to OOM.
const training = () => spawnSync('pgrep', ['-f', 'tools/distill/lora.py']).status === 0;

const up = () => fetch(new URL('/health', url), { signal: AbortSignal.timeout(1000) }).then(r => r.ok, () => false);

/** Start the server unless it is running or MLX is not installed. Says what it did. `wait`: until it answers (up to a minute). */
export async function ensureMlxServer({ wait = false } = {}): Promise<string> {
  if (await up()) return `MLX server already running at ${url.origin}.`;
  if (training()) return 'A distill training run is going: the MLX server is not started.';
  if (!existsSync(python)) return `No MLX Python at ${python}: MLX models are not offered.`;
  const log = openSync(MLX_LOG, 'a');
  const child = spawn(python, ['-m', 'mlx_vlm.server', '--host', url.hostname, '--port', port], { detached: true, stdio: ['ignore', log, log] });
  child.unref();
  if (wait) for (const until = Date.now() + 60_000; Date.now() < until && child.exitCode === null;) {
    if (await up()) return `MLX server ${child.pid} started at ${url.origin}.`;
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  return `MLX server ${child.pid} starting at ${url.origin} (log: ${MLX_LOG}).`;
}

/** Stop the server on this port, whoever started it, and with it the model it holds. Says what it did. */
export function stopMlxServer(): string {
  const pids = (spawnSync('pgrep', ['-f', `mlx_vlm\\.server.*--port ${port}`], { encoding: 'utf8' }).stdout ?? '').split('\n').map(Number).filter(Boolean);
  for (const pid of pids) try { process.kill(pid, 'SIGTERM'); } catch { /* already gone */ }
  return pids.length ? `MLX server ${pids.join(', ')} stopped.` : 'No MLX server was running.';
}

if (import.meta.url === `file://${process.argv[1]}`) ensureMlxServer().then(console.log);
