import { useEffect, useRef, useState } from 'react';
import { spendLine } from '../agents/spend.ts';
import type { ModelRun, ModelRunSummary } from '../agents/telemetry.ts';
import type { Activity } from './api.ts';
import { StopButton } from './Activity.tsx';
import { SettingsMenu, TopBar } from './AppChrome.tsx';
import { DistillPanel, EvalComparePanel } from './DistillPanel.tsx';
import './dev-monitor.css';
import { RunUse } from './meters.tsx';
import { lang } from '../i18n/index.ts';

type Feed = { runs: ModelRun[]; jobs: Activity[]; history: ModelRunSummary[]; past: Activity[] };
const NO_FEED: Feed = { runs: [], jobs: [], history: [], past: [] };
const took = (s: number) => s >= 90 ? `${Math.floor(s / 60)}m ${String(Math.round(s % 60)).padStart(2, '0')}s` : `${Math.round(s)}s`;
/** How an ended job ended: waiting to be continued, failed, done with scenes that failed, or done. */
const endOf = (a: Activity) => a.paused ? 'paused' : !a.ok ? 'failed' : a.failed?.length ? 'partial' : 'done';
const END_LABEL = { paused: 'Paused', failed: 'Failed', partial: 'Done, with problems', done: 'Done' };
/** A running job's share done, when it can be told. */
const shareOf = (a: Activity) => a.scenes && a.scenes.length > 1 && a.done ? (a.done.length + (a.failed?.length ?? 0)) / a.scenes.length : a.progress?.of ? a.progress.done / a.progress.of : null;
const seconds = (start: number, end: number) => `${Math.max(0, Math.floor((end - start) / 1000))}s`;
const CHANNELS = ['input', 'thinking', 'output', 'logs'] as const;
type Channel = typeof CHANNELS[number];
const LABELS = { input: 'Input', thinking: 'Thinking', output: 'Output', logs: 'Events & tools' };

export function DevMonitor({ board }: { board?: string }) {
  const [feed, setFeed] = useState<Feed>(NO_FEED);
  const [problems, setProblems] = useState(false);
  const [openJob, setOpenJob] = useState('');
  const consoleRef = useRef<HTMLDivElement>(null);
  const [connection, setConnection] = useState('Connecting…');
  const [selected, setSelected] = useState('');
  const [historyRuns, setHistoryRuns] = useState<Record<string, ModelRun>>({});
  const [historyError, setHistoryError] = useState('');
  const [channel, setChannel] = useState<Channel>('output');
  const [follow, setFollow] = useState(true);
  const [now, setNow] = useState(Date.now());
  const log = useRef<HTMLPreElement>(null);
  useEffect(() => {
    setFeed(NO_FEED); setSelected(''); setHistoryRuns({}); setConnection('Connecting…');
    const source = new EventSource(`/api/dev/events${board ? `?board=${encodeURIComponent(board)}` : ''}`);
    source.onopen = () => setConnection('Live');
    source.onmessage = event => {
      try {
        const next = JSON.parse(event.data) as Feed & { ids: string[] };
        setFeed(previous => {
          const byId = new Map([...previous.runs, ...next.runs].map(r => [r.id, r]));
          return { jobs: next.jobs, history: next.history ?? previous.history, past: next.past ?? previous.past, runs: next.ids.flatMap(id => byId.has(id) ? [byId.get(id)!] : []) };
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
      {feed.jobs.length ? feed.jobs.map(job => {
        // A job's model calls: the ones on its storyboard, or (run outside the API process) the ones that name it.
        const mine = (r: { source: string; board?: string }) => job.calls ? r.source.includes(job.calls) : !!job.board && r.board === job.board;
        const going = runs.filter(r => r.state === 'running' && mine(r)), ended = [...runs.filter(r => r.state !== 'running' && mine(r)).map(r => ({ key: `live:${r.id}`, r })),
          ...history.filter(mine).filter(r => !job.started || r.started >= job.started - 1000).map(r => ({ key: `history:${r.historyId}`, r }))].slice(0, 12);
        const open = openJob === job.id || feed.jobs.length === 1;
        const show = (key: string) => { setSelected(key); consoleRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); };
        return <article key={job.id} className={`dev-job${open ? ' open' : ''}`}>
        <div className="dev-job-top">
          <button type="button" className="dev-job-head" aria-expanded={open} onClick={() => setOpenJob(open ? '' : job.id)}>
            <b>{job.title}</b><span className="badge">Running</span>{!!going.length && <span className="dev-state running">{going.length} model call{going.length === 1 ? '' : 's'} going</span>}
            <span className="dev-job-more">{feed.jobs.length === 1 ? '' : open ? 'Hide details' : 'Details'}</span>
          </button>
          <StopButton a={job} />
        </div>
        <p>{[job.board, job.phase, job.started && seconds(job.started, now), spendLine(job.cost, job.usage)].filter(Boolean).join(' · ')}<RunUse from={job.started} /></p>
        {job.progress && <p>{job.progress.done}{job.progress.of ? ` / ${job.progress.of}` : ''} {job.progress.unit}</p>}
        {!!job.scenes?.length && <p>{job.done?.length ?? 0} / {job.scenes.length} scenes{job.drawing?.length ? ` · ${job.drawing.length} in hand` : ''} · {job.failed?.length ?? 0} failed</p>}
        {shareOf(job) !== null && <div className="dev-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(shareOf(job)! * 100)}><i style={{ width: `${Math.min(100, shareOf(job)! * 100)}%` }} /></div>}
        {open && <div className="dev-job-detail">
          <h4>What it is doing</h4>
          {job.log?.length ? <ol className="dev-job-log">{job.log.map((line, i) => <li key={i}>{line}</li>)}</ol> : <p>It has not reported a step yet.</p>}
          <h4>Its model calls</h4>
          {going.length || ended.length ? <div className="dev-job-calls">
            {going.map(r => <button key={r.id} type="button" className={selectedKey === `live:${r.id}` ? 'selected' : ''} onClick={() => show(`live:${r.id}`)}><span className="dev-state running">{r.phase}</span> {r.model} · {seconds(r.started, now)} · {r.thinking.length.toLocaleString(lang)} chars thought, {r.output.length.toLocaleString(lang)} written{r.engine === 'claude' && <RunUse from={r.started} />}</button>)}
            {ended.map(({ key, r }) => <button key={key} type="button" className={selectedKey === key ? 'selected' : ''} onClick={() => show(key)}><span className={`dev-state ${r.state}`}>{r.state}</span> {r.model} · {seconds(r.started, r.finished ?? r.updated)} · {new Date(r.started).toLocaleTimeString(lang)}{r.engine === 'claude' && <RunUse from={r.started} to={r.finished ?? r.updated} />}</button>)}
          </div> : <p>{job.calls ? 'None seen yet. A call shows here while it runs, with its input, thinking and output below. (A rewrite started before this was added reports only the lines above.)' : 'None going right now.'}</p>}
        </div>}
      </article>; }) : <p className="hint">No active jobs{board ? ' for this storyboard' : ''}.</p>}
    </div>
    <div className="dev-past">
      <div className="dev-past-head"><h3>Finished jobs <span className="badge">{feed.past.length}</span></h3>
        <label><input type="checkbox" checked={problems} onChange={e => setProblems(e.target.checked)} /> Only paused or with problems</label></div>
      {feed.past.length ? <ol aria-label="Finished jobs, newest first">
        {feed.past.filter(a => !problems || endOf(a) !== 'done').map(a => <li key={`${a.kind}:${a.id}:${a.finished}`} className={endOf(a)}>
          <span className={`dev-state ${endOf(a)}`}>{END_LABEL[endOf(a)]}</span>
          <b>{a.title}</b>
          <small>{[a.board, a.finished && new Date(a.finished).toLocaleString(lang), a.seconds !== undefined && `took ${took(a.seconds)}`, spendLine(a.cost, a.usage),
            a.scenes && a.scenes.length > 1 && a.done && `${a.done.length} / ${a.scenes.length} scenes`].filter(Boolean).join(' · ')}<RunUse from={a.started} to={a.finished} /></small>
          {(a.error || a.summary) && <p className={a.error ? 'error' : ''}>{a.error ?? a.summary}</p>}
          {!!a.failed?.length && <p>{a.failed.slice(0, 4).map(f => `${f.scene}: ${f.error}`).join(' · ')}{a.failed.length > 4 ? ` · +${a.failed.length - 4} more` : ''}</p>}
        </li>)}
      </ol> : <p className="hint">No job has finished{board ? ' for this storyboard' : ''} since this history was added. From now on every job that ends is kept here, across restarts.</p>}
    </div>
    <div className="dev-console" ref={consoleRef}>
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
          <small>{new Date(item.started).toLocaleString(lang)}</small>
          <small className="dev-source">{item.source}</small>
        </button>) : <p className="hint">No saved model calls{board ? ' for this storyboard' : ''}.</p>}
      </aside>
      <div className="dev-detail">
        {run ? <>
          <div className="dev-detail-head"><b>{run.engine} / {run.model}</b><span>{run.historical ? `${new Date(run.started).toLocaleString(lang)} · ` : ''}{run.phase} · {seconds(run.started, run.finished ?? now)}</span></div>
          <div className="dev-toolbar">
            <div role="tablist" aria-label="Model log channels">{CHANNELS.map(c => <button key={c} role="tab" id={`dev-tab-${c}`} aria-controls="dev-log" aria-selected={channel === c} onClick={() => setChannel(c)}>{LABELS[c]}{run[c] ? ' •' : ''}</button>)}</div>
            <label><input type="checkbox" checked={follow} onChange={e => setFollow(e.target.checked)} /> Follow</label>
          </div>
          {run.error && <p className="error" role="alert">{run.error}</p>}
          {channel === 'thinking' && <p className="hint dev-note">{run.engine === 'claude'
            ? 'Claude\'s thinking is shown as the summary the CLI gives of it. A call with none either did not think (the effort decides) or ran before the studio asked for it.'
            : 'Thinking text is shown when the provider exposes it; some providers report only a thinking status.'}</p>}
          <pre id="dev-log" role="tabpanel" aria-labelledby={`dev-tab-${channel}`} tabIndex={0} ref={log}>{text || (run.state === 'running' ? `Waiting for ${LABELS[channel].toLowerCase()}…` : `No ${LABELS[channel].toLowerCase()} was exposed for this call.`)}</pre>
        </> : <div className="dev-empty"><b>{historyError || (selectedHistory ? 'Loading historical run…' : 'Model activity')}</b><p>{historyError ? 'Select it again to retry.' : 'Select a model call to inspect its input, thinking, output, and tool events.'}</p></div>}
      </div>
    </div>
    <p className="hint">Logs are bounded to the latest 64,000 characters per channel. Images appear as metadata. Up to 100 completed calls and 300 finished jobs are kept on disk; existing CLI agent traces also appear in History.</p>
  </section>;
}

export default function DevPage() {
  return <div className="sb"><TopBar section="dev"><div className="spacer" /><SettingsMenu /></TopBar><main className="wrap"><h1>Dev</h1><DevMonitor /><EvalComparePanel /><DistillPanel /></main></div>;
}
