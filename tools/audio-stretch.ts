// A voice clip played slower or faster without changing its pitch. For engines that take a `speed` and do nothing
// with it (VoiceStudio's VoxCPM2): the clip is spoken at its own pace, then stretched here.
// Rubber Band's finer engine when the `rubberband` command is installed (RUBBERBAND_PATH names it), else ffmpeg's
// atempo (always built in, FFMPEG_PATH names ffmpeg); either way the clip comes back at the same rate, mono.
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { decodeWav, encodeWav, type Pcm } from './wav.ts';

/** A command run to its end; it fails with what it said on stderr (and with `missing` when it is not installed). */
function run(command: string, args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let err = '';
    child.stderr.setEncoding('utf8').on('data', (d: string) => { err = (err + d).slice(-400); });
    child.on('error', e => reject(Object.assign(e, { missing: (e as NodeJS.ErrnoException).code === 'ENOENT' })));
    child.on('close', code => code === 0 ? resolve() : reject(new Error(err.trim() || `${command} exit ${code}`)));
  });
}

/** Whether Rubber Band is there: found once, then remembered. */
let rubberband: Promise<boolean> | undefined;
const rubberbandPath = () => process.env.RUBBERBAND_PATH || 'rubberband';
const hasRubberband = () => rubberband ??= run(rubberbandPath(), ['--version']).then(() => true, () => false);

/**
 * `pcm` played at `speed` times its pace: 0.93 is 7% slower (and 7.5% longer), 1.2 is faster. Left as it is within a
 * hair of 1. The speech itself is untouched in pitch; the stretch is even over the whole clip.
 */
export async function stretchPcm(pcm: Pcm, speed: number): Promise<Pcm> {
  if (!(speed > 0) || Math.abs(speed - 1) < 0.004) return pcm;
  const dir = await mkdtemp(path.join(os.tmpdir(), 'stretch-')), from = path.join(dir, 'in.wav'), to = path.join(dir, 'out.wav');
  try {
    await writeFile(from, encodeWav(pcm));
    if (await hasRubberband()) await run(rubberbandPath(), ['-3', '-q', '-t', String(1 / speed), from, to]);
    else await run(process.env.FFMPEG_PATH || 'ffmpeg', ['-v', 'error', '-y', '-i', from, '-af', `atempo=${speed}`, '-ar', String(pcm.rate), '-ac', '1', to]);
    return decodeWav(await readFile(to));
  } finally { await rm(dir, { recursive: true, force: true }); }
}
