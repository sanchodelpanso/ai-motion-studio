// The Export workspace's video of a lesson board: the whole flow recorded as an MP4 (tools/lesson-video.ts), the lesson
// played through by itself as a learner would, with its voice and sounds. Recorded on this computer in the background
// (it goes on if the page changes); the newest video plays here, the earlier ones are listed to play, save or delete.
import { useCallback, useEffect, useState } from 'react';
import { lang, tr } from '../i18n/index.ts';
import type { StoryboardDoc } from './types.ts';

type Fps = 30 | 60;
type Width = 1280 | 1920 | 2560;
interface Video { name: string; at: number; bytes: number; seconds: number; fps: number; size: [number, number]; title: string; from?: string; steps: number; reached: number; notes: string[] }
interface Job { started: number; phase: string; size: [number, number]; frames: number; seconds: number; step: number; title: string; steps: number; speed: number; settings: { fps: Fps; width: Width; from?: string } }
interface Status { job: Job | null; last: { ok: boolean; error?: string; video?: string; finished: number } | null; videos: Video[] }

const api = (board: string, rest = '') => `/api/storyboards/${encodeURIComponent(board)}/lesson/video${rest}`;
const size = (n: number) => n >= 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`;
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const when = (at: number) => new Date(at).toLocaleString(lang, { dateStyle: 'medium', timeStyle: 'short' });

export default function LessonVideo({ doc }: { doc: StoryboardDoc }) {
  const [status, setStatus] = useState<Status | null>(null);
  const [fps, setFps] = useState<Fps>(30);
  const [width, setWidth] = useState<Width>(1920);
  const [from, setFrom] = useState('');
  const [shown, setShown] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [asking, setAsking] = useState(false);
  const load = useCallback(async () => {
    try {
      const res = await fetch(api(doc.id)), body = await res.json() as Status & { error?: string };
      if (!res.ok) throw new Error(body.error ?? res.statusText);
      setStatus(body);
    } catch (e) { setError((e as Error).message); }
  }, [doc.id]);
  useEffect(() => { void load(); }, [load]);
  // followed while it records: every 1.5 s, and once more as it ends (the new video listed)
  const running = !!status?.job;
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => void load(), 1500);
    return () => clearInterval(t);
  }, [running, load]);

  const post = async (rest: string, body?: unknown) => {
    setError(''); setAsking(true);
    try {
      const res = await fetch(api(doc.id, rest), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body ?? {}) });
      const b = await res.json() as { error?: string };
      if (!res.ok) throw new Error(b.error ?? res.statusText);
      await load();
    } catch (e) { setError((e as Error).message); } finally { setAsking(false); }
  };
  const remove = async (v: Video) => {
    if (!confirm(tr('Delete the video recorded {when}?', { when: when(v.at) }))) return;
    try {
      const res = await fetch(api(doc.id, `/${v.name}`), { method: 'DELETE' });
      if (!res.ok) throw new Error((await res.json() as { error?: string }).error ?? res.statusText);
      if (shown === v.name) setShown(null);
      await load();
    } catch (e) { setError((e as Error).message); }
  };

  if (!status) return <p className="hint">{error || tr('Loading…')}</p>;
  const job = status.job, videos = status.videos, video = videos.find(v => v.name === shown) ?? videos[0];
  const steps = doc.scenes;
  const busy = running || asking;
  const line = job
    ? `${job.phase === 'Playing the lesson' ? tr('Step {n} of {of}: {title}', { n: job.step + 1, of: job.steps, title: job.title || '…' }) : tr(job.phase)} · ${tr('{time} recorded', { time: clock(job.seconds) })}${job.speed ? ` · ${tr('{n} frames a second', { n: job.speed })}` : ''}`
    : status.last && !status.last.ok ? (status.last.error === 'Stopped.' ? tr('The last recording was stopped.') : `${tr('The last recording did not finish')}: ${status.last.error}`) : '';

  return <>
    <div className="export-grid">
      <div className="vfield">
        <span className="field-label">{tr('Size')}<span>{job ? `${job.size[0]} × ${job.size[1]}` : tr('its width; the height follows the card')}</span></span>
        <div className="seg-btns" role="radiogroup" aria-label={tr('Size')}>
          {([1280, 1920, 2560] as const).map(w => <button key={w} role="radio" aria-checked={width === w} disabled={busy} onClick={() => setWidth(w)}>{w === 1280 ? '720p' : w === 1920 ? '1080p' : '1440p'}</button>)}
        </div>
      </div>
      <div className="vfield">
        <span className="field-label">{tr('Frame rate')}</span>
        <div className="seg-btns" role="radiogroup" aria-label={tr('Frame rate')}>
          {([30, 60] as const).map(f => <button key={f} role="radio" aria-checked={fps === f} disabled={busy} onClick={() => setFps(f)}>{f} fps</button>)}
        </div>
      </div>
      <label className="vfield">
        <span className="field-label">{tr('From')}<span>{tr('the steps before it counted as done')}</span></span>
        <select value={from} disabled={busy} onChange={e => setFrom(e.target.value)}>
          <option value="">{tr('The first step')}</option>
          {steps.map((s, i) => <option key={s.id} value={s.id}>{`${i + 1}. ${s.title}`}</option>)}
        </select>
      </label>
    </div>

    <div className="export-mode">
      <h3>{tr('Video')}</h3>
      <div className="lesson-export-actions">
        {running
          ? <button type="button" className="quiet" onClick={() => void post('/cancel')}>{tr('Stop')}</button>
          : <button type="button" className="go" disabled={asking} onClick={() => void post('', { fps, width, ...(from && { from }) })}>{videos.length ? tr('Record again') : tr('Record')}</button>}
        <span className={`hint lesson-video-line${!job && status.last && !status.last.ok && status.last.error !== 'Stopped.' ? ' warn' : ''}`} role="status">{line}</span>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {video && <div className="lesson-video">
        <div className="lesson-export-actions">
          <span className="hint">{tr('Recorded {when} · {time} · {w} × {h} · {fps} fps · {size}', { when: when(video.at), time: clock(video.seconds), w: video.size[0], h: video.size[1], fps: video.fps, size: size(video.bytes) })}{video.from ? ` · ${tr('from “{step}”', { step: doc.scenes.find(s => s.id === video.from)?.title ?? video.from })}` : ''}</span>
          <a className="quiet btn" href={api(doc.id, `/${video.name}?download`)} download>{tr('Download .mp4')}</a>
          <button type="button" className="quiet danger" onClick={() => void remove(video)}>{tr('Delete')}</button>
        </div>
        {video.notes.map((n, i) => <p key={i} className="hint warn">{n}</p>)}
        <video key={video.name} src={api(doc.id, `/${video.name}`)} controls preload="metadata" style={{ aspectRatio: `${video.size[0]} / ${video.size[1]}` }} />
      </div>}
      {videos.length > 1 && <table className="lesson-export-files">
        <thead><tr><th>{tr('Recorded')}</th><th>{tr('Length')}</th><th>{tr('Size')}</th><th /></tr></thead>
        <tbody>{videos.map(v => <tr key={v.name} aria-current={v === video}>
          <td><button type="button" className="link" onClick={() => setShown(v.name)}>{when(v.at)}</button></td>
          <td>{clock(v.seconds)}</td><td>{`${v.size[0]} × ${v.size[1]} · ${size(v.bytes)}`}</td>
          <td><button type="button" className="link" onClick={() => void remove(v)}>{tr('Delete')}</button></td>
        </tr>)}</tbody>
      </table>}
    </div>
  </>;
}
