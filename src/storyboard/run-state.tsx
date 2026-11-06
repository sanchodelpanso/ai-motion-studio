// Following an agent run in the API process: one run at a time, on a shot or on the whole video, which keeps
// going when the page closes or the dev server restarts. The page polls for its new events, folds them into a
// log of tool calls, and picks a run back up after a reload.
import { tr } from '../i18n/index.ts';
import { useCallback, useEffect, useRef, useState } from 'react';
import { scriptHeadline, viewedAt, type AgentEvent } from '../agents/agent-events.ts';
import { shotApi, type ShotDone, type ShotJob } from './api.ts';
import { pad2 } from './types.ts';

export interface Line { id: number; name: string; detail: string; state: 'running' | 'ok' | 'failed'; call?: string }

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
export const usd = (n: number) => n < 0.01 ? `$${n.toFixed(4)}` : `$${n.toFixed(2)}`;
const kilo = (n: number) => n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n);
export const took = (s: number) => s >= 90 ? `${Math.floor(s / 60)}m ${pad2(Math.round(s % 60))}s` : `${Math.round(s)}s`;

/** A moment the API process is not answering (it is starting) is waited out, not taken for the run being lost. */
async function statusOf(since: number) {
  for (let k = 0; ; k++) {
    try { return await shotApi.status(since); } catch (e) { if (k >= 10) throw e; await sleep(1000); }
  }
}

/** Fold an agent event into the log: one line per tool call, marked when its result comes back. */
function fold(lines: Line[], e: AgentEvent): Line[] {
  if (e.type === 'tool') {
    const a = e.arguments;
    const detail = Array.isArray(a.changes) ? `${a.changes.length} change${a.changes.length === 1 ? '' : 's'}` : typeof a.name === 'string' ? a.name
      : typeof a.code === 'string' ? scriptHeadline(a.code) : Array.isArray(a.times) || Array.isArray(a.frames) ? viewedAt(a)
        : typeof a.shot === 'number' ? `shot ${pad2(a.shot)}` : typeof a.layout === 'string' ? a.layout : '';
    return [...lines, { id: lines.length, name: e.name, detail, state: 'running', ...(e.id && { call: e.id }) }];
  }
  if (e.type === 'result') {
    // its own call by id, else the oldest of that tool still running (calls side by side answer in the order made)
    const own = e.id ? lines.findIndex(l => l.call === e.id) : -1, i = own >= 0 ? own : lines.findIndex(l => l.name === e.name && l.state === 'running');
    if (i < 0) return lines;
    // A refused call says why in its detail ("- objects[25] (spot).intensity: must be ≤ 400"), not its headline.
    const errors = e.detail.split('\n').filter(l => l.startsWith('- ')).map(l => l.slice(2));
    const why = errors.length ? `${errors[0]}${errors.length > 1 ? ` (+${errors.length - 1} more)` : ''}` : e.summary;
    const next = [...lines];
    next[i] = { ...next[i], state: e.ok ? 'ok' : 'failed', detail: e.ok ? next[i].detail : why.slice(0, 160) };
    return next;
  }
  return lines;
}

export interface ShotRunState {
  /** The run going in the dev server, whichever page or panel started it. */
  job: ShotJob | null;
  /** How the last run ended. */
  last: ShotDone | null;
  lines: Line[];
  /** What the agent last said. */
  said: string;
  error: string;
  setError(message: string): void;
  /** Seconds since the run started, and when it last did something visible (epoch ms). */
  elapsed: number;
  quietSince: number;
  activity: ShotJob['activity'] | null;
  /** Follow a run this page just started. */
  begin(job: ShotJob): void;
}

/** Follow the run in the dev server until it ends; `onRefresh` reloads the storyboard when it has. */
export function useShotRun(onRefresh: () => void): ShotRunState {
  const [job, setJob] = useState<ShotJob | null>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const [said, setSaid] = useState('');
  const [last, setLast] = useState<ShotDone | null>(null);
  const [error, setError] = useState('');
  const [elapsed, setElapsed] = useState(0);
  /** When the agent last did something visible: a model can think or write for minutes between tool calls. */
  const [quietSince, setQuietSince] = useState(0);
  const [activity, setActivity] = useState<ShotJob['activity'] | null>(null);
  const following = useRef<string | null>(null);

  useEffect(() => {
    if (!job) return;
    const started = job.started;
    const id = setInterval(() => setElapsed((Date.now() - started) / 1000), 500);
    return () => clearInterval(id);
  }, [job?.id]);

  const follow = useCallback(async (id: string) => {
    if (following.current === id) return;
    following.current = id;
    let since = 0, folded: Line[] = [];
    setLines([]); setSaid(''); setQuietSince(Date.now());
    try {
      while (following.current === id) {
        const status = await statusOf(since);
        if (status.job?.id === id) {
          for (const e of status.job.events) { folded = fold(folded, e); if (e.type === 'text' && e.text.trim()) setSaid(e.text.trim()); }
          if (status.job.events.length) setQuietSince(Date.now());
          setActivity(status.job.activity ?? null);
          since += status.job.events.length;
          setLines(folded);
        }
        if (status.last?.id === id) {
          setLast(status.last); setJob(null); onRefresh();
          // One run can start the next (a batch of look tests): follow it when it does, a moment later.
          for (let k = 0; k < 4 && following.current === id; k++) {
            await sleep(600);
            const after = await shotApi.status();
            if (after.job && after.job.id !== id && after.last?.id !== after.job.id) { setJob(after.job); follow(after.job.id); break; }
          }
          return;
        }
        // Runs live in the API process, which outlives the dev server: it forgets one only when it is killed or crashes.
        if (status.job?.id !== id) {
          setError('The run was lost: the API process running it stopped (it was killed or crashed). What it saved before that is kept, and building again carries on from there.');
          setJob(null);
          // What it left (a build cut off part way) shows on the page.
          onRefresh();
          return;
        }
        await sleep(1000);
      }
    } catch (e) {
      setError(`Lost track of the run: ${(e as Error).message}`);
      setJob(null);
    } finally {
      if (following.current === id) following.current = null;
    }
  }, [onRefresh]);

  // A run keeps going in the dev server when the page reloads: pick it back up.
  useEffect(() => {
    shotApi.status().then(status => {
      if (status.job && status.last?.id !== status.job.id) { setJob(status.job); follow(status.job.id); }
      else if (status.last) setLast(status.last);
    }).catch(() => undefined);
    return () => { following.current = null; };
  }, [follow]);

  const begin = useCallback((started: ShotJob) => { setJob(started); setLast(null); setError(''); follow(started.id); }, [follow]);
  return { job, last, lines, said, error, setError, elapsed, quietSince, activity, begin };
}

/** What a run is doing: its tool calls, what the model is producing now, and what it last said. */
export function RunLog({ run }: { run: ShotRunState }) {
  const { job, lines, activity, elapsed, quietSince, said } = run;
  if (!job) return null;
  return <>
    {!!lines.length && <ol className="log" aria-label={tr('What the agent is doing')}>{lines.map(l => <li key={l.id} className={l.state}><span className="mono">{l.name}</span>{l.detail && <span className="detail">{l.detail}</span>}</li>)}</ol>}
    {/* Only what it is doing is announced; the counts and the clock beside it change every second. */}
    <p className="hint ticking">{activity
      ? <><span role="status">{activity.phase === 'thinking' ? tr('Thinking') : activity.phase === 'writing' ? `Writing ${activity.tool ?? 'a tool call'}` : tr('Writing its answer')}</span>{activity.chars ? ` · ${kilo(activity.chars)} chars` : ''} ·{took(Math.max(0, elapsed - (activity.since - job.started) / 1000))}</>
      : <><span role="status">{lines.at(-1)?.state === 'running' ? `Waiting on ${lines.at(-1)!.name}` : lines.length ? tr('Working on its next step') : tr('Reading the brief')}</span> · {took(Math.max(0, elapsed - (quietSince - job.started) / 1000))}</>}</p>
    {said && <p className="said">{said.length > 400 ? `${said.slice(0, 400)}…` : said}</p>}
  </>;
}
