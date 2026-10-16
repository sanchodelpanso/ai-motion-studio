// A still drawn through the Antigravity CLI (`agy -p`, in its sandbox): its agent hands the prompt to its image
// subagent, whose generate_image tool draws with Gemini's image model on the Google account agy is signed in with,
// so no API key is needed. The picture is saved in agy's own folder under a name given here, found there, and copied out.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { copyFile, readdir, stat } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const BRAIN = path.join(os.homedir(), '.gemini', 'antigravity-cli', 'brain');
const bin = () => process.env.AGY_PATH ?? (existsSync(path.join(os.homedir(), '.local', 'bin', 'agy')) ? path.join(os.homedir(), '.local', 'bin', 'agy') : 'agy');
/** A frame's turn: agy plans, calls its subagent, which draws. */
const TIMEOUT_S = 300;

export const agyAvailable = () => process.env.AGY_PATH ? existsSync(process.env.AGY_PATH) : existsSync(path.join(os.homedir(), '.local', 'bin', 'agy'));

/** The newest picture named `name_<time>` in any of agy's conversations since `since`. */
async function findSaved(name: string, since: number): Promise<string | undefined> {
  const found: { file: string; at: number }[] = [];
  for (const dir of await readdir(BRAIN).catch(() => [] as string[])) {
    const full = path.join(BRAIN, dir);
    const s = await stat(full).catch(() => undefined);
    if (!s?.isDirectory() || s.mtimeMs < since - 1000) continue;
    for (const f of await readdir(full).catch(() => [] as string[])) {
      if (f.startsWith(`${name}_`) && /\.(png|jpe?g|webp)$/i.test(f)) found.push({ file: path.join(full, f), at: (await stat(path.join(full, f))).mtimeMs });
    }
  }
  return found.sort((a, b) => b.at - a.at)[0]?.file;
}

/** Draw one frame into `out`, or say why not. */
export function agyDraw(o: { prompt: string; refs: string[]; out: string; signal?: AbortSignal }): Promise<{ ok: boolean; error?: string; seconds?: number }> {
  const started = Date.now(), name = `still_${started.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const ask = [
    'Generate exactly one image with your image generation tool, then stop. Do not write or change any files yourself.',
    `Call it with ImageName "${name}" and AspectRatio "16:9", and pass the prompt below VERBATIM as its Prompt: do not rewrite, shorten or add to it.`,
    o.refs.length ? `Pass these files straight to the tool as its reference images (for their drawing style only), as they are: ${o.refs.join(', ')}. Do not open, list, copy or inspect them, and run no commands.` : '',
    'Reply with only the word DONE when the image is saved.',
    '',
    'PROMPT:',
    o.prompt,
  ].filter(s => s !== '').join('\n');
  const dirs = [...new Set(o.refs.map(r => path.dirname(r)))].flatMap(d => ['--add-dir', d]);
  return new Promise(resolve => {
    const child = spawn(bin(), ['-p', ask, '--sandbox', '--print-timeout', `${TIMEOUT_S}s`, ...dirs], { cwd: os.tmpdir(), stdio: ['ignore', 'pipe', 'pipe'] });
    let said = '';
    child.stdout.on('data', (b: Buffer) => { said = (said + b.toString()).slice(-4000); });
    child.stderr.on('data', (b: Buffer) => { said = (said + b.toString()).slice(-4000); });
    const abort = () => child.kill('SIGTERM');
    o.signal?.addEventListener('abort', abort, { once: true });
    child.on('error', e => resolve({ ok: false, error: `Antigravity CLI: ${e.message}` }));
    child.on('close', async code => {
      o.signal?.removeEventListener('abort', abort);
      if (o.signal?.aborted) return resolve({ ok: false, error: 'Stopped.' });
      const saved = await findSaved(name, started);
      if (!saved) return resolve({ ok: false, error: `Antigravity drew no picture (exit ${code}): ${said.trim().split('\n').slice(-3).join(' ').slice(0, 400)}` });
      await copyFile(saved, o.out);
      resolve({ ok: true, seconds: (Date.now() - started) / 1000 });
    });
  });
}
