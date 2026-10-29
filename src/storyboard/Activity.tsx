// What the API process is doing for this storyboard, in one place: a status in the top bar that opens on the work
// running now and how each kind of work last ended, notes when work starts or ends (work no button on this page
// started too), and a dot in the tab's title while anything runs.
import { lang, tr } from '../i18n/index.ts';
import { Check, Pause, TriangleAlert, X } from 'lucide-react';
import { spendLine } from '../agents/spend.ts';
import { useCallback, useEffect, useRef, useState } from 'react';
import { boardApi, type Activity, type ActivityStatus } from './api.ts';
import { took, usd } from './run-state.tsx';
import { onServerEvent } from './dev-server.ts';
import { pad2, type StoryboardDoc } from './types.ts';
import { RunUse } from './meters.tsx';

type Tone = 'info' | 'ok' | 'warn' | 'error';
interface Note { key: string; at: number; tone: Tone; activity: Activity }

/** How long a note stays; 0 until it is closed. */
const NOTE_MS: Record<Tone, number> = { info: 5000, ok: 9000, warn: 0, error: 0 };
const MAX_NOTES = 4;
/** An ended run that went wrong colours the idle status for this long. */
const FLAG_MS = 30 * 60_000;

// A run waiting to be continued is said until it is closed, like one that ended with problems.
const toneOf = (a: Activity): Tone => !a.finished ? 'info' : !a.ok ? 'error' : a.paused || a.failed?.length ? 'warn' : 'ok';

export interface ActivityState {
  status: ActivityStatus | null;
  notes: Note[];
  dismiss(key: string): void;
  open: boolean;
  setOpen(open: boolean): void;
  /** Ticks each second while anything runs or a note shows, for the times on screen. */
  now: number;
}

/** Follow what runs for `board`: often while something does, now and then while nothing does, not at all when hidden and idle. */
/** board: the storyboard whose work it follows, or a key for another source given by load (the Looks page's runs). */
export function useActivity(board: string | null, load: (board: string) => Promise<ActivityStatus> = boardApi.activity): ActivityState {
  const [status, setStatus] = useState<ActivityStatus | null>(null);
  const [notes, setNotes] = useState<Note[]>([]);
  const [open, setOpen] = useState(false);
  const [now, setNow] = useState(Date.now());
  const seen = useRef<{ running: Set<string>; finished: Set<string> } | null>(null);

  useEffect(() => {
    setStatus(null);
    setNotes([]);
    seen.current = null;
    if (!board) return;
    let alive = true, asking = false, again = false, busy = false, timer: ReturnType<typeof setTimeout> | undefined;
    // What started or ended since the last look; the first look only sets what is already there.
    const announce = (next: ActivityStatus) => {
      const prev = seen.current, at = Date.now();
      seen.current = { running: new Set(next.running.map(a => a.id)), finished: new Set(next.finished.map(a => a.id)) };
      if (!prev) return;
      // Work answered within a request shows where it was asked for: it is listed, not announced.
      const fresh: Note[] = [
        ...next.running.filter(a => a.kind !== 'request' && !prev.running.has(a.id) && !prev.finished.has(a.id)).map(a => ({ key: `start-${a.id}`, at, tone: 'info' as const, activity: a })),
        ...next.finished.filter(a => a.kind !== 'request' && !prev.finished.has(a.id)).map(a => ({ key: `end-${a.id}`, at, tone: toneOf(a), activity: a })),
      ];
      // A run's end takes the place of its start.
      if (fresh.length) setNotes(n => [...n.filter(x => !fresh.some(f => f.activity.id === x.activity.id)), ...fresh].slice(-MAX_NOTES));
    };
    const tick = async () => {
      clearTimeout(timer);
      if (asking) { again = true; return; }
      asking = true;
      try {
        const next = await load(board);
        if (!alive) return;
        busy = next.running.length > 0;
        announce(next);
        setStatus(next);
      } catch { /* The API process is starting or restarting: asked again in a moment. */ }
      finally { asking = false; }
      if (!alive) return;
      if (again) { again = false; return void tick(); }
      const wait = document.hidden ? (busy ? 10_000 : 0) : busy ? 1500 : 4000;
      if (wait) timer = setTimeout(tick, wait);
    };
    const shown = () => { if (!document.hidden) tick(); };
    document.addEventListener('visibilitychange', shown);
    const off = onServerEvent<{ name: string }>('cs-motion:storyboard-changed', ({ name }) => { if (name === board) tick(); });
    tick();
    return () => { alive = false; clearTimeout(timer); document.removeEventListener('visibilitychange', shown); off(); };
  }, [board]);

  const ticking = !!status?.running.length || notes.length > 0;
  useEffect(() => {
    if (!ticking) return;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      setNotes(n => n.some(x => NOTE_MS[x.tone] && t - x.at > NOTE_MS[x.tone]) ? n.filter(x => !NOTE_MS[x.tone] || t - x.at <= NOTE_MS[x.tone]) : n);
    }, 1000);
    return () => clearInterval(id);
  }, [ticking]);

  // The tab says something is running when the page is behind another.
  const runningCount = status?.running.length ?? 0;
  useEffect(() => {
    const base = document.title.replace(/^● /, '');
    document.title = runningCount ? `● ${base}` : base;
    return () => { document.title = document.title.replace(/^● /, ''); };
  }, [runningCount]);

  const dismiss = useCallback((key: string) => setNotes(n => n.filter(x => x.key !== key)), []);
  return { status, notes, dismiss, open, setOpen, now: ticking ? now : Date.now() };
}

const sceneLabel = (doc: StoryboardDoc | null, id: string) => {
  const i = doc ? doc.scenes.findIndex(s => s.id === id) : -1;
  return i < 0 ? id : `SC ${pad2(i + 1)} ${doc!.scenes[i].title}`;
};

const ago = (ms: number) => ms < 45_000 ? 'just now' : ms < 3_600_000 ? `${Math.round(ms / 60_000)} min ago` : `${Math.round(ms / 3_600_000)} h ago`;

/** How far it got: scenes done of all, failures, frames or clips, and the scenes in hand now. */
function progressLine(a: Activity, doc: StoryboardDoc | null): string {
  return [
    a.scenes && a.scenes.length > 1 && a.done && `${a.done.length} of ${a.scenes.length} scenes`,
    a.failed?.length && `${a.failed.length} failed`,
    a.progress && `${a.progress.done.toLocaleString(lang)}${a.progress.of ? ` of ${a.progress.of.toLocaleString(lang)}` : ''} ${a.progress.unit}`,
    // Many in hand at once show as its scene chips.
    !a.finished && a.drawing?.length && (a.drawing.length > 2 ? `${a.drawing.length} in hand` : `now ${a.drawing.map(id => sceneLabel(doc, id)).join(', ')}`),
  ].filter(Boolean).join(' · ');
}

/** Its share done, when that can be told. */
function share(a: Activity): number | null {
  if (a.scenes && a.scenes.length > 1 && a.done) return (a.done.length + (a.failed?.length ?? 0)) / a.scenes.length;
  if (a.progress?.of) return a.progress.done / a.progress.of;
  return null;
}

function Failures({ a, doc, max = 8 }: { a: Activity; doc: StoryboardDoc | null; max?: number }) {
  if (!a.failed?.length) return null;
  return <ul className="activity-failures">
    {a.failed.slice(0, max).map(f => <li key={f.scene}><b>{sceneLabel(doc, f.scene)}</b> {f.error}</li>)}
    {a.failed.length > max && <li className="more">+{a.failed.length - max} {tr('more')}</li>}
  </ul>;
}

// Work that never calls Claude (a video rendered, a voice, stills from an image model) shows no use of its window.
const claudeKind = (a: Activity) => a.kind !== 'render' && a.kind !== 'voice' && a.kind !== 'stills';

/** Stops running work by the route it names; says so until the run is gone from the list, and why not if it fails. */
export function StopButton({ a, className = '' }: { a: Activity; className?: string }) {
  const [stopping, setStopping] = useState(false);
  const [error, setError] = useState('');
  if (!a.stop) return null;
  const stop = () => {
    setStopping(true); setError('');
    boardApi.stop(a).then(r => { if (r.ok === false) { setStopping(false); setError(tr('It had already ended.')); } },
      e => { setStopping(false); setError((e as Error).message); });
  };
  return <>
    <button type="button" className={`btn-sm stop ${className}`} disabled={stopping} onClick={stop} title={`${tr('Stop')}: ${a.title}`}>{stopping ? tr('Stopping…') : tr('Stop')}</button>
    {error && <span className="error stop-error" role="alert">{error}</span>}
  </>;
}

function Running({ a, doc, now }: { a: Activity; doc: StoryboardDoc | null; now: number }) {
  const part = share(a), line = progressLine(a, doc);
  const done = new Set(a.done), drawing = new Set(a.drawing), failed = new Set(a.failed?.map(f => f.scene));
  return <li className="activity-item running">
    <div className="activity-head"><i className="dot" aria-hidden="true" /><b>{a.title}</b><span className="mono">{a.started ? took((now - a.started) / 1000) : ''}</span><StopButton a={a} /></div>
    {(a.phase || line) && <p className="hint">{[a.phase, line].filter(Boolean).join(' · ')}{claudeKind(a) && <RunUse from={a.started} />}</p>}
    {part !== null && <div className="activity-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(part * 100)}><i style={{ width: `${Math.min(100, part * 100)}%` }} /></div>}
    {a.scenes && a.scenes.length > 1 && <ol className="activity-scenes" aria-label={tr('Its scenes')}>
      {a.scenes.map(id => {
        const state = failed.has(id) ? 'failed' : done.has(id) ? 'ok' : drawing.has(id) ? 'running' : 'waiting';
        return <li key={id} className={state} title={`${sceneLabel(doc, id)}: ${state === 'ok' ? 'done' : state === 'running' ? 'in hand now' : state}`}>{sceneLabel(doc, id).slice(0, 5)}</li>;
      })}
    </ol>}
    <Failures a={a} doc={doc} max={4} />
    {a.kind === 'board' && <a className="hint" href="/new-storyboard.html">{tr('Follow it on the new storyboard page')}</a>}
  </li>;
}

function Finished({ a, doc, now }: { a: Activity; doc: StoryboardDoc | null; now: number }) {
  const tone = toneOf(a), line = [a.summary?.replace(/\.$/, ''), a.ok && progressLine(a, doc), a.seconds !== undefined && `took ${took(a.seconds)}`, spendLine(a.cost, a.usage)].filter(Boolean).join(' · ');
  return <li className={`activity-item ${tone}`}>
    <div className="activity-head"><i className="mark" aria-hidden="true">{a.paused ? <Pause className="glyph" /> : tone === 'ok' ? <Check className="glyph" /> : tone === 'warn' ? <TriangleAlert className="glyph" /> : <X className="glyph" />}</i><b>{a.title}</b><span className="mono">{a.finished ? ago(now - a.finished) : ''}</span></div>
    {line && <p className="hint">{line}{claudeKind(a) && <RunUse from={a.started} to={a.finished} />}</p>}
    {a.error && <p className="error">{a.error}</p>}
    <Failures a={a} doc={doc} />
  </li>;
}

/** The status in the top bar, opening on everything running and how each kind of work last ended. */
export function ActivityButton({ state, doc, scope = 'this storyboard' }: { state: ActivityState; doc: StoryboardDoc | null; scope?: string }) {
  const { status, now, open, setOpen } = state;
  const running = status?.running ?? [], finished = status?.finished ?? [], first = running[0], latest = finished[0];
  const flag = !first && latest && toneOf(latest) !== 'ok' && now - latest.finished! < FLAG_MS ? toneOf(latest) : '';
  const part = first && share(first);
  const label = first
    ? `${first.title}${typeof part === 'number' ? ` · ${Math.round(part * 100)}%` : first.started ? ` · ${took((now - first.started) / 1000)}` : ''}${running.length > 1 ? ` +${running.length - 1}` : ''}`
    : flag ? `${latest.title}: ${flag === 'error' ? tr('failed') : latest.paused ? tr('paused') : `${latest.failed!.length} ${tr('failed')}`}` : status ? tr('Nothing running') : tr('Status');
  return <details className="dropdown activity" open={open} onToggle={e => setOpen(e.currentTarget.open)}>
    <summary className={`btn activity-pill${first ? ' busy' : ''}${flag ? ` ${flag}` : ''}`} title={`${tr('What is running for')} ${scope}${tr(', and how the last runs ended')}`}>
      <i className="dot" aria-hidden="true" /><span className="activity-label">{label}</span>
    </summary>
    <div className="activity-menu" tabIndex={-1}>
      <h3>{tr('Running now')}</h3>
      {running.length
        ? <ul className="activity-list">{running.map(a => <Running key={a.id} a={a} doc={doc} now={now} />)}</ul>
        : <p className="hint">{tr('Nothing is running for')} {scope}.</p>}
      {!!finished.length && <>
        <h3>{tr('Last finished')}</h3>
        <ul className="activity-list">{finished.map(a => <Finished key={a.id} a={a} doc={doc} now={now} />)}</ul>
      </>}
      <p className="hint">{tr('Runs carry on in the API process when this page closes or reloads.')}</p>
    </div>
  </details>;
}

/** Notes in the corner when work starts or ends: a run's problems stay until closed. */
export function ActivityNotes({ state, doc }: { state: ActivityState; doc: StoryboardDoc | null }) {
  if (!state.notes.length) return null;
  return <div className="activity-notes" role="status" aria-live="polite">
    {state.notes.map(n => {
      const a = n.activity, start = n.key.startsWith('start-');
      const head = start ? 'Started' : a.paused ? 'Waiting to be continued' : n.tone === 'ok' ? 'Done' : n.tone === 'warn' ? 'Done, with problems' : 'Failed';
      const text = start
        ? [a.scenes && (a.scenes.length > 1 ? `${a.scenes.length} scenes` : sceneLabel(doc, a.scenes[0])), a.phase].filter(Boolean).join(' · ')
        : [a.summary, a.error, !a.paused && a.failed?.length && `${a.failed.length} could not be done: ${a.failed.slice(0, 3).map(f => sceneLabel(doc, f.scene)).join(', ')}${a.failed.length > 3 ? '…' : ''}`].filter(Boolean).join(' ');
      return <div key={n.key} className={`activity-note ${n.tone}`}>
        <div className="activity-note-body">
          <b>{head} · {a.title}</b>
          {text && <p>{text}</p>}
          {!start && n.tone !== 'ok' && !a.paused && <button className="link" onClick={() => {
            state.setOpen(true); state.dismiss(n.key);
            // Focus in it, so a click elsewhere closes it again.
            setTimeout(() => document.querySelector<HTMLElement>('.sb .activity-menu')?.focus(), 0);
          }}>{tr('Show why')}</button>}
        </div>
        <button className="x" aria-label={tr('Close')} onClick={() => state.dismiss(n.key)}><X className="glyph" /></button>
      </div>;
    })}
  </div>;
}
