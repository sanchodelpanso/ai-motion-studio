// A voice-over's noise from the terminal: how noisy each clip is in its pauses, and the noise taken out.
//   npm run voice:noise -- <board>                          every clip, the noisiest first
//   npm run voice:noise -- <board> --clean [noisy|slight]   take it out of the noisy clips (slight: those too); --only id,id for these
//   npm run voice:noise -- <board> --restore                put every cleaned clip back as it came
//   npm run voice:noise -- <folder or file.wav> …           the same for WAVs that are no board's (a lesson's lines)
// A board goes through the studio's API when it is running (STUDIO_API, default http://127.0.0.1:5845), so open pages follow.
import { existsSync } from 'node:fs';
import type { BoardNoise, NoiseVerdict } from '../src/voice/noise.ts';
import { folderNoise, folderRestore, noiseOf, startCleaning, startRestoring } from '../tools/voice-clean.ts';
import { voiceJobStatus } from '../tools/voice.ts';

const args = process.argv.slice(2), at = (f: string) => args.indexOf(f);
const value = (f: string) => { const v = at(f) >= 0 ? args[at(f) + 1] : undefined; return v?.startsWith('--') ? undefined : v; };
const fix = at('--clean') >= 0 ? (value('--clean') === 'slight' ? 'slight' : 'noisy') as NoiseVerdict : undefined;
const restore = at('--restore') >= 0, only = value('--only')?.split(',').filter(Boolean);
const targets = args.filter((a, i) => !a.startsWith('--') && !(['--only', '--clean'].includes(args[i - 1]) && (args[i - 1] === '--only' || a === 'noisy' || a === 'slight')));
const API = (process.env.STUDIO_API || 'http://127.0.0.1:5845').replace(/\/+$/, '');

const db = (v: number | null) => v === null ? '  —  ' : `${v.toFixed(1)} dB`;
function show(clips: { id: string; verdict: string; level: number | null; kind?: string; cleaned?: unknown; pauses: { start: number; end: number }[] }[]) {
  for (const c of clips) if (c.verdict !== 'clean' || c.cleaned) console.log(`  ${c.verdict.padEnd(6)} ${db(c.level).padStart(9)}  ${(c.kind ?? '').padEnd(4)}  ${c.id}${c.pauses[0] ? `  ${c.pauses[0].start.toFixed(2)}–${c.pauses[0].end.toFixed(2)} s` : ''}${c.cleaned ? '  (cleaned)' : ''}`);
  const n = (v: string) => clips.filter(c => c.verdict === v).length;
  console.log(`  ${clips.length} clips: ${n('noisy')} noisy, ${n('slight')} slight, ${n('clean')} clean`);
}

async function boardVia(board: string) {
  const up = await fetch(`${API}/__api`).then(r => r.ok, () => false);
  const call = async <T>(p: string, body?: object): Promise<T> => {
    const r = await fetch(`${API}${p}`, body && { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: API }, body: JSON.stringify(body) });
    const j = await r.json() as T & { error?: string };
    if (!r.ok) throw new Error(j.error ?? `${r.status}`);
    return j;
  };
  const wait = async (running: () => Promise<{ job: unknown; last: { board: string; error?: string } | null }>) => {
    for (;;) { const s = await running(); if (!s.job) { if (s.last?.error) throw new Error(s.last.error); return; } await new Promise(r => setTimeout(r, 400)); }
  };
  if (restore) {
    if (up) { await call('/api/voice/noise/restore', { board, ...(only && { clips: only }) }); await wait(() => call(`/api/voice/status?board=${board}`)); }
    else { await startRestoring(board, only); await wait(async () => voiceJobStatus()); }
  } else if (fix) {
    const which = only ? { clips: only } : { verdict: fix };
    if (up) { await call('/api/voice/noise/clean', { board, ...which }); await wait(() => call(`/api/voice/status?board=${board}`)); }
    else { await startCleaning(board, which); await wait(async () => voiceJobStatus()); }
  }
  show((up ? await call<BoardNoise>(`/api/voice/noise?board=${board}`) : await noiseOf(board)).clips);
}

async function main() {
  if (!targets.length) { console.log('Usage: npm run voice:noise -- <board | folder | file.wav …> [--clean [noisy|slight]] [--only id,id] [--restore]'); return 1; }
  for (const t of targets) {
    console.log(t);
    if (!/\.wav$/i.test(t) && !existsSync(t)) { await boardVia(t); continue; }
    if (restore) { console.log(`  ${(await folderRestore(t)).length} put back as they came`); continue; }
    show((await folderNoise(t, fix)).map(f => ({ id: f.file, ...f.report, cleaned: f.cleaned })));
  }
  return 0;
}
main().then(code => process.exit(code), e => { console.error((e as Error).message); process.exit(1); });
