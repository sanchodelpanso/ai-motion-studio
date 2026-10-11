import { useEffect, useRef, useState } from 'react';
import type { ModelRun, ModelRunSummary } from '../agents/telemetry.ts';
import type { Activity } from './api.ts';
import { Brand, SettingsMenu } from './AppChrome.tsx';
import { DistillPanel, EvalComparePanel } from './DistillPanel.tsx';
import './dev-monitor.css';

type Feed = { runs: ModelRun[]; jobs: Activity[]; history: ModelRunSummary[] };
const seconds = (start: number, end: number) => `${Math.max(0, Math.floor((end - start) / 1000))}s`;
const CHANNELS = ['input', 'thinking', 'output', 'logs'] as const;
type Channel = typeof CHANNELS[number];
const LABELS = { input: 'Input', thinking: 'Thinking', output: 'Output', logs: 'Events & tools' };

export function DevMonitor({ board }: { board?: string }) {
  const [feed, setFeed] = useState<Feed>({ runs: [], jobs: [], history: [] });
  const [connection, setConnection] = useState('Connecting…');
  const [selected, setSelected] = useState('');
  const [historyRuns, setHistoryRuns] = useState<Record<string, ModelRun>>({});
  const [historyError, setHistoryError] = useState('');
  const [channel, setChannel] = useState<Channel>('output');
  const [follow, setFollow] = useState(true);
  const [now, setNow] = useState(Date.now());
  const log = useRef<HTMLPreElement>(null);
  useEffect(() => {
    setFeed({ runs: [], jobs: [], history: [] }); setSelected(''); setHistoryRuns({}); setConnection('Connecting…');
    const source = new EventSource(`/api/dev/events${board ? `?board=${encodeURIComponent(board)}` : ''}`);
    source.onopen = () => setConnection('Live');
    source.onmessage = event => {
      try {
        const next = JSON.parse(event.data) as Feed & { ids: string[] };
        setFeed(previous => {
          const byId = new Map([...previous.runs, ...next.runs].map(r => [r.id, r]));
          return { jobs: next.jobs, history: next.history ?? previous.history, runs: next.ids.flatMap(id => byId.has(id) ? [byId.get(id)!] : []) };
        });
        setConnection('Live');
      }
      catch { setConnection('Invalid event received'); }
    };
    source.onerror = () => setConnection('Reconnecting…');
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => { source.close(); clearInterval(tick); };
  }, [board]);
  const runs = [...feed.runs].sort((a, b) => Number(b.state === 'running') - Number(a.state === 'running') || b.started - a.started);
  const liveIds = new Set(runs.map(r => r.id));
  const history = feed.history.filter(r => !liveIds.has(r.id));
  const selectedKey = selected || (runs[0] ? `live:${runs[0].id}` : history[0] ? `history:${history[0].historyId}` : '');
  const selectedHistory = selectedKey.startsWith('history:') ? selectedKey.slice(8) : '';
  const run = selectedKey.startsWith('live:') ? runs.find(r => r.id === selectedKey.slice(5)) : historyRuns[selectedHistory];
  useEffect(() => {
    if (!selectedHistory || historyRuns[selectedHistory]) return;
    const controller = new AbortController();
    setHistoryError('');
    fetch(`/api/dev/history/${encodeURIComponent(selectedHistory)}`, { signal: controller.signal }).then(async response => {
      if (!response.ok) throw new Error(`History could not be loaded (${response.status}).`);
      const detail = await response.json() as ModelRun;
      setHistoryRuns(all => ({ ...all, [selectedHistory]: detail }));
    }).catch(error => { if ((error as Error).name !== 'AbortError') setHistoryError((error as Error).message); });
    return () => controller.abort();
  }, [selectedHistory, historyRuns]);
  const text = run?.[channel] ?? '';
  useEffect(() => { if (follow && log.current) log.current.scrollTop = log.current.scrollHeight; }, [text, follow, channel, run?.id]);

  return <section className="dev-monitor" aria-label={board ? 'Storyboard jobs and model activity' : 'All jobs and model activity'}>
    <div className="sec-head"><h2 className="sec">{board ? 'Storyboard jobs' : 'All studio jobs'}</h2><span role="status" className={`dev-connection ${connection === 'Live' ? 'live' : ''}`}>● {connection}</span></div>
    <p className="hint">{board ? 'Jobs and model calls for this storyboard.' : 'Jobs and model calls across every storyboard and the look library.'} Completed calls are saved locally and remain available after restarts.</p>
    <div className="dev-jobs">
      {feed.jobs.length ? feed.jobs.map(job => <article key={job.id} className="dev-job">
        <b>{job.title}</b><span className="badge">Running</span>
        <p>{[job.board, job.phase, job.started && seconds(job.started, now)].filter(Boolean).join(' · ')}</p>
        {job.progress && <p>{job.progress.done}{job.progress.of ? ` / ${job.progress.of}` : ''} {job.progress.unit}</p>}
        {!!job.scenes?.length && <p>{job.done?.length ?? 0} / {job.scenes.length} scenes · {job.failed?.length ?? 0} failed</p>}
      </article>) : <p className="hint">No active jobs{board ? ' for this storyboard' : ''}.</p>}
    </div>
    <div className="dev-console">
      <aside className="dev-runs" aria-label="Model calls">
        <h3>Model calls <span className="badge">{runs.filter(r => r.state === 'running').length} running</span></h3>
        {runs.length ? runs.map(item => <button key={item.id} className={`dev-run ${selectedKey === `live:${item.id}` ? 'selected' : ''}`} aria-pressed={selectedKey === `live:${item.id}`} onClick={() => setSelected(`live:${item.id}`)}>
          <strong>{item.model}</strong><span className={`dev-state ${item.state}`}>{item.phase}</span>
          <small>{item.engine} · {seconds(item.started, item.finished ?? now)}{item.board ? ` · ${item.board}` : ''}</small>
          <small className="dev-source">{item.source}</small>
        </button>) : <p className="hint">No model calls running or retained in memory.</p>}
        <h3 className="dev-history-head">History <span className="badge">{history.length}</span></h3>
        {history.length ? history.map(item => <button key={item.historyId} className={`dev-run historical ${selectedKey === `history:${item.historyId}` ? 'selected' : ''}`} aria-pressed={selectedKey === `history:${item.historyId}`} onClick={() => setSelected(`history:${item.historyId}`)}>
          <strong>{item.model}</strong><span className={`dev-state ${item.state}`}>{item.phase}</span>
          <small>{item.engine} · {seconds(item.started, item.finished ?? item.updated)}{item.board ? ` · ${item.board}` : ''}</small>
          <small>{new Date(item.started).toLocaleString()}</small>
          <small className="dev-source">{item.source}</small>
        </button>) : <p className="hint">No saved model calls{board ? ' for this storyboard' : ''}.</p>}
      </aside>
      <div className="dev-detail">
        {run ? <>
          <div className="dev-detail-head"><b>{run.engine} / {run.model}</b><span>{run.historical ? `${new Date(run.started).toLocaleString()} · ` : ''}{run.phase} · {seconds(run.started, run.finished ?? now)}</span></div>
          <div className="dev-toolbar">
            <div role="tablist" aria-label="Model log channels">{CHANNELS.map(c => <button key={c} role="tab" id={`dev-tab-${c}`} aria-controls="dev-log" aria-selected={channel === c} onClick={() => setChannel(c)}>{LABELS[c]}{run[c] ? ' •' : ''}</button>)}</div>
            <label><input type="checkbox" checked={follow} onChange={e => setFollow(e.target.checked)} /> Follow</label>
          </div>
          {run.error && <p className="error" role="alert">{run.error}</p>}
          {channel === 'thinking' && <p className="hint dev-note">Thinking text is shown when the provider exposes it; some providers report only a thinking status.</p>}
          <pre id="dev-log" role="tabpanel" aria-labelledby={`dev-tab-${channel}`} tabIndex={0} ref={log}>{text || (run.state === 'running' ? `Waiting for ${LABELS[channel].toLowerCase()}…` : `No ${LABELS[channel].toLowerCase()} was exposed for this call.`)}</pre>
        </> : <div className="dev-empty"><b>{historyError || (selectedHistory ? 'Loading historical run…' : 'Model activity')}</b><p>{historyError ? 'Select it again to retry.' : 'Select a model call to inspect its input, thinking, output, and tool events.'}</p></div>}
      </div>
    </div>
    <p className="hint">Logs are bounded to the latest 64,000 characters per channel. Images appear as metadata. Up to 100 completed calls are kept on disk; existing CLI agent traces also appear in History.</p>
  </section>;
}

export default function DevPage() {
  return <div className="sb"><header className="topbar"><Brand /><nav className="gen-nav" aria-label="Sections">
    <a href="/storyboard.html">Storyboard</a><a href="/looks.html">Looks</a><a href="/look-lab.html">Look lab</a><a href="/scene2d-studio.html">Scene 2D</a><a href="/dev.html" aria-current="page">Dev</a>
  </nav><div className="spacer" /><SettingsMenu /></header><main className="wrap"><h1>Dev</h1><DevMonitor /><EvalComparePanel /><DistillPanel /></main></div>;
}
