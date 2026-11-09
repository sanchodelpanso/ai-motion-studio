// The YouTube tab's head: the board linked to its video on YouTube. The channel is connected once (Google sign-in,
// tools/youtube-api.ts); then the video is picked from the channel's uploads or pasted as a link. Under it, how the
// upload was cut from the board (upload.ts: stretches of the board in order, footage only on YouTube), checked against
// YouTube's own length, so retention and chapter times land on what the board shows there; then the video's numbers
// and its retention, read from YouTube's APIs on demand. The Shorts tab reads the same link, edits and retention.
import { useEffect, useMemo, useRef, useState } from 'react';
import { lang, tr } from '../i18n/index.ts';
import { shortsApi, youtubeApi, type ShortsView, type YoutubeConnection } from './api.ts';
import RetentionChart from './RetentionChart.tsx';
import { clockOf, mainCurve, retentionRows } from './shorts.ts';
import type { StoryboardDoc } from './types.ts';
import {
  compact, cutSpan, cutsOf, isBoardPiece, lengthProblem, piecesOf, placed, uploadLength, type UploadPiece, type YoutubeStats, type YoutubeVideo,
} from './upload.ts';
import { youtubeChapters, youtubeTime } from './youtube.ts';

interface Props { doc: StoryboardDoc; view: ShortsView | null; onView(view: ShortsView): void }

const hours = (minutes: number) => minutes >= 600 ? `${compact(minutes / 60)} h` : minutes >= 60 ? `${(minutes / 60).toFixed(1)} h` : `${Math.round(minutes)} min`;
const dateOf = (iso: string) => new Date(iso).toLocaleDateString(lang, { year: 'numeric', month: 'short', day: 'numeric' });
const seconds1 = (v: number) => Math.round(v * 10) / 10;

export default function YouTubeUpload({ doc, view, onView }: Props) {
  const [conn, setConn] = useState<YoutubeConnection | null>(null);
  const [uploads, setUploads] = useState<YoutubeVideo[] | null>(null);
  const [link, setLink] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [setupOpen, setSetupOpen] = useState(false);
  const waiting = useRef(0);

  const readStatus = () => youtubeApi.status().then(c => { setConn(c); return c; }).catch(e => { setError((e as Error).message); return null; });
  useEffect(() => {
    readStatus();
    const back = () => { readStatus(); };
    window.addEventListener('focus', back);
    return () => window.removeEventListener('focus', back);
  }, []);
  useEffect(() => { if (conn?.connected && !uploads) youtubeApi.videos().then(r => setUploads(r.videos), e => setError((e as Error).message)); }, [conn?.connected]);

  const run = async (what: string, call: () => Promise<unknown>) => {
    setBusy(what); setError('');
    try {
      const r = await call();
      if (r && typeof r === 'object' && 'setup' in r && view) onView({ ...view, ...(r as ShortsView), status: view.status });
      const errors = (r as { errors?: string[] } | null)?.errors;
      if (errors?.length) setError(errors.join(' '));
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(null); }
  };

  const connect = () => run('connect', async () => {
    const { url } = await youtubeApi.connect();
    window.open(url, '_blank', 'noopener');
    // The sign-in ends in the browser: its status is read until it is in, for three minutes.
    const started = Date.now(), id = ++waiting.current;
    const poll = async () => {
      if (id !== waiting.current || Date.now() - started > 180_000) return;
      const c = await readStatus();
      if (!c?.connected) setTimeout(poll, 2500);
    };
    setTimeout(poll, 2500);
  });

  if (!view) return null;
  const { setup, shorts } = view;
  const pieces = piecesOf(setup, doc.duration), length = uploadLength(pieces), video = setup.video, stats = setup.stats;
  const main = mainCurve(setup.curves);
  const savePieces = (next: UploadPiece[] | null) => run('pieces', () => shortsApi.setup(doc.id, { pieces: next }));

  return <>
    <section className="tag-card yt-upload" aria-labelledby="yt-upload-h">
      <div className="yt-head">
        <h2 id="yt-upload-h">{tr('On YouTube')}</h2>
        <span className="hint">{video ? tr('the board\'s video, its edits and its numbers') : tr('link the board to its video to read its numbers and retention')}</span>
        <Connection conn={conn} busy={busy} onConnect={connect} onSetup={() => setSetupOpen(true)}
          onDisconnect={() => run('disconnect', async () => { setConn(await youtubeApi.disconnect()); setUploads(null); })} />
      </div>

      {video
        ? <LinkedVideo video={video} stats={stats} busy={busy} connected={!!conn?.connected}
          onRefresh={() => run('refresh', () => shortsApi.refreshYoutube(doc.id))}
          onUnlink={() => { if (confirm(tr('Unlink “{title}” from this board? Its numbers are forgotten; the retention stays until replaced.', { title: video.title }))) run('unlink', () => shortsApi.setup(doc.id, { video: null })); }} />
        : <form className="yt-link" onSubmit={e => { e.preventDefault(); if (link.trim()) run('link', () => shortsApi.setup(doc.id, { video: link.trim() })).then(() => setLink('')); }}>
          {uploads?.length
            ? <select value="" disabled={!!busy} aria-label={tr('The channel\'s uploads')} onChange={e => e.target.value && run('link', () => shortsApi.setup(doc.id, { video: e.target.value }))}>
              <option value="">{tr('Pick from the channel\'s uploads…')}</option>
              {uploads.filter(u => u.seconds > 180).map(u => <option key={u.id} value={u.id}>{u.title} · {youtubeTime(u.seconds)} · {dateOf(u.publishedAt)}</option>)}
            </select>
            : null}
          <input value={link} onChange={e => setLink(e.target.value)} placeholder={tr('or paste its link: youtube.com/watch?v=…')} aria-label={tr('The video\'s YouTube link')} disabled={!conn?.connected || !!busy} />
          <button className="go" type="submit" disabled={!conn?.connected || !link.trim() || !!busy}>{busy === 'link' ? tr('Linking…') : tr('Link')}</button>
        </form>}

      <Edits doc={doc} pieces={pieces} custom={!!setup.pieces?.length} youtubeSeconds={video?.seconds} busy={!!busy || !!view.status.job} onSave={savePieces} />
      {error && <p className="error" role="alert">{error}</p>}
    </section>

    {setupOpen && <ClientSetup conn={conn} onClose={() => setSetupOpen(false)} onSaved={c => { setConn(c); setSetupOpen(false); }} />}

    {main && length > 0 && <RetentionChart rows={retentionRows(setup.curves, pieces)} length={length}
      joins={placed(pieces).slice(1).map(p => p.start)}
      heading={setup.curvesFrom === 'api' && stats?.through ? tr('Audience retention · through {d}', { d: stats.through }) : tr('Audience retention')} />}
    {shorts.some(p => p.youtube) && <ShortsOnYoutube view={view} />}
  </>;
}

function Connection({ conn, busy, onConnect, onSetup, onDisconnect }: { conn: YoutubeConnection | null; busy: string | null; onConnect(): void; onSetup(): void; onDisconnect(): void }) {
  if (!conn) return null;
  if (!conn.client.set) return <button className="go" onClick={onSetup}>{tr('Set up YouTube access')}</button>;
  if (!conn.connected) return <span className="yt-conn">
    <button className="quiet" onClick={onSetup} data-tooltip={tr('The Google OAuth client the sign-in goes through')}>{tr('Client {id}', { id: conn.client.id ?? '' })}</button>
    <button className="go" onClick={onConnect} disabled={!!busy}>{busy === 'connect' ? tr('Waiting for Google…') : tr('Connect YouTube')}</button>
  </span>;
  return <span className="yt-conn">
    {conn.channel?.thumbnail && <img src={conn.channel.thumbnail} alt="" width={22} height={22} />}
    <span>{conn.channel?.title ?? tr('Connected')}</span>
    <button className="quiet" onClick={onDisconnect} disabled={!!busy}>{tr('Disconnect')}</button>
  </span>;
}

function LinkedVideo({ video, stats, busy, connected, onRefresh, onUnlink }: { video: YoutubeVideo; stats?: YoutubeStats; busy: string | null; connected: boolean; onRefresh(): void; onUnlink(): void }) {
  return <div className="yt-video">
    {video.thumbnail && <a href={`https://www.youtube.com/watch?v=${video.id}`} target="_blank" rel="noreferrer"><img src={video.thumbnail} alt="" /></a>}
    <div className="yt-video-main">
      <div className="yt-video-head">
        <a className="yt-video-title" href={`https://www.youtube.com/watch?v=${video.id}`} target="_blank" rel="noreferrer">{video.title}</a>
        <span className="hint">{youtubeTime(video.seconds)} · {dateOf(video.publishedAt)}{video.privacy && video.privacy !== 'public' ? ` · ${video.privacy}` : ''}</span>
        <span className="row-actions">
          <a className="quiet" href={`https://studio.youtube.com/video/${video.id}/analytics`} target="_blank" rel="noreferrer">{tr('Studio')}</a>
          <button className="quiet" onClick={onRefresh} disabled={!!busy || !connected}>{busy === 'refresh' ? tr('Reading…') : tr('Refresh')}</button>
          <button className="quiet" onClick={onUnlink} disabled={!!busy}>{tr('Unlink')}</button>
        </span>
      </div>
      {stats && <Numbers stats={stats} />}
      {stats && <p className="hint">{tr('Views, likes and comments: live.')} {stats.through
        ? tr('The rest: YouTube Analytics through {d} (it runs 2–3 days behind).', { d: stats.through })
        : tr('YouTube Analytics has nothing for it yet (it runs 2–3 days behind).')} {tr('Read {when}.', { when: new Date(stats.fetched).toLocaleString(lang) })}</p>}
      {stats?.note && <p className="hint">{stats.note}</p>}
    </div>
  </div>;
}

/** The video's numbers as tiles: the live counts, then the Analytics ones. */
export function Numbers({ stats, compactView }: { stats: YoutubeStats; compactView?: boolean }) {
  const t = stats.totals;
  const tiles: [string, string, string?][] = [
    [tr('Views'), compact(stats.live.views)],
    ...(t ? [
      [tr('Watch time'), hours(t.minutes)],
      [tr('Average view'), clockOf(t.averageSeconds), `${t.averagePercent.toFixed(0)}%`],
    ] as [string, string, string?][] : []),
    [tr('Likes'), compact(stats.live.likes)],
    [tr('Comments'), compact(stats.live.comments)],
    ...(t ? [
      [tr('Shares'), compact(t.shares)],
      [tr('Subscribers'), `+${compact(t.subscribersGained)}`, t.subscribersLost ? `−${compact(t.subscribersLost)}` : undefined],
      ...(t.impressions !== undefined ? [[tr('Impressions'), compact(t.impressions), t.ctr !== undefined ? `${(t.ctr * 100).toFixed(1)}% ${tr('CTR')}` : undefined]] : []),
    ] as [string, string, string?][] : []),
  ];
  return <dl className={`yt-numbers${compactView ? ' compact' : ''}`}>{tiles.map(([k, v, sub]) => <div key={k}><dt>{k}</dt><dd>{v}{sub && <span>{sub}</span>}</dd></div>)}</dl>;
}

/** How the upload was cut from the board: its pieces in order, on both clocks, and the quick cuts. */
function Edits({ doc, pieces, custom, youtubeSeconds, busy, onSave }: { doc: StoryboardDoc; pieces: UploadPiece[]; custom: boolean; youtubeSeconds?: number; busy: boolean; onSave(p: UploadPiece[] | null): void }) {
  const [cutFrom, setCutFrom] = useState(''), [cutTo, setCutTo] = useState('');
  const chapters = useMemo(() => youtubeChapters(doc).map((c, i, all) => ({ ...c, start: i ? c.start : 0, end: all[i + 1]?.start ?? doc.duration })), [doc]);
  const length = uploadLength(pieces), problem = lengthProblem(pieces, youtubeSeconds), cuts = cutsOf(pieces, doc.duration);
  const chapterAt = (t: number) => chapters.findLast(c => c.start <= t + 0.01);
  const change = (i: number, patch: Partial<UploadPiece>) => onSave(pieces.map((p, k) => k === i ? { ...p, ...patch } as UploadPiece : p));
  const num = (v: string) => { const n = Number(v); return Number.isFinite(n) ? n : NaN; };
  const cutLabel = (c: { from: number; to: number }) => {
    const whole = chapters.find(ch => Math.abs(ch.start - c.from) < 0.5 && Math.abs(ch.end - c.to) < 0.5);
    return `${clockOf(c.from)}–${clockOf(c.to)}${whole ? ` (${whole.title})` : ''}`;
  };

  return <div className="yt-edits">
    <div className="yt-head">
      <h3>{tr('As uploaded')}</h3>
      <span className={problem ? 'error' : 'hint'}>{problem ? problem : youtubeSeconds
        ? tr('{ours} with these edits · YouTube {theirs}: they match', { ours: youtubeTime(length), theirs: youtubeTime(youtubeSeconds) })
        : tr('{ours} with these edits', { ours: youtubeTime(length) })}</span>
      <button className="quiet" disabled={busy || !custom} onClick={() => onSave([{ from: 0, to: doc.duration }])} data-tooltip={tr('The whole board, nothing cut')}>{tr('Whole board')}</button>
    </div>
    <ol className="yt-pieces">{placed(pieces).map(({ piece, start, end }, i) => <li key={`${i}:${JSON.stringify(piece)}`}>
      <span className="yt-time mono">{youtubeTime(start)}–{youtubeTime(end)}</span>
      {isBoardPiece(piece)
        ? <>
          <span className="hint">{tr('board')}</span>
          <input type="number" step={0.1} min={0} defaultValue={seconds1(piece.from)} disabled={busy} aria-label={tr('Piece {n} starts at (board seconds)', { n: i + 1 })}
            onBlur={e => { const v = num(e.target.value); if (v >= 0 && Math.abs(v - piece.from) > 0.001) change(i, { from: v }); }} />
          <span>–</span>
          <input type="number" step={0.1} min={0} defaultValue={seconds1(piece.to)} disabled={busy} aria-label={tr('Piece {n} ends at (board seconds)', { n: i + 1 })}
            onBlur={e => { const v = num(e.target.value); if (v > 0 && Math.abs(v - piece.to) > 0.001) change(i, { to: v }); }} />
          <span className="hint yt-piece-what">{[chapterAt(piece.from + 0.5), chapterAt(piece.to - 0.5)].filter((c, k, all) => c && all.indexOf(c) === k).map(c => c!.title).join(' → ')}</span>
        </>
        : <>
          <span className="hint">{tr('only on YouTube')}</span>
          <input type="number" step={0.1} min={0.1} defaultValue={seconds1(piece.extra)} disabled={busy} aria-label={tr('Piece {n}: seconds of footage only on YouTube', { n: i + 1 })}
            onBlur={e => { const v = num(e.target.value); if (v > 0 && Math.abs(v - piece.extra) > 0.001) change(i, { extra: v }); }} />
          <span className="hint">s</span>
          <input className="yt-piece-label" defaultValue={piece.label ?? ''} maxLength={60} disabled={busy} placeholder={tr('intro, sponsor, end screen…')} aria-label={tr('What piece {n} is', { n: i + 1 })}
            onBlur={e => { if (e.target.value.trim() !== (piece.label ?? '')) change(i, { label: e.target.value.trim() || undefined }); }} />
        </>}
      <span className="row-actions">
        <button type="button" className="quiet" disabled={busy || i === 0} onClick={() => { const next = [...pieces]; [next[i - 1], next[i]] = [next[i], next[i - 1]]; onSave(next); }} aria-label={tr('Move piece {n} earlier', { n: i + 1 })}>↑</button>
        <button type="button" className="quiet" disabled={busy || pieces.filter(isBoardPiece).length < 2 && isBoardPiece(piece)} onClick={() => onSave(pieces.filter((_, k) => k !== i))} aria-label={tr('Remove piece {n}', { n: i + 1 })}>×</button>
      </span>
    </li>)}</ol>
    <div className="yt-edit-tools">
      <select value="" disabled={busy} aria-label={tr('Cut a chapter from the upload')} onChange={e => { const c = chapters.find(x => x.id === e.target.value); if (c) onSave(cutSpan(pieces, c.start, c.end)); }}>
        <option value="">{tr('Cut a chapter…')}</option>
        {chapters.map(c => <option key={c.id} value={c.id}>{clockOf(c.start)} {c.title}</option>)}
      </select>
      <form className="yt-cut" onSubmit={e => { e.preventDefault(); const a = num(cutFrom), b = num(cutTo); if (a >= 0 && b > a) { onSave(cutSpan(pieces, a, b)); setCutFrom(''); setCutTo(''); } }}>
        <input type="number" step={0.1} min={0} value={cutFrom} onChange={e => setCutFrom(e.target.value)} placeholder={tr('from s')} aria-label={tr('Cut from (board seconds)')} disabled={busy} />
        <span>–</span>
        <input type="number" step={0.1} min={0} value={cutTo} onChange={e => setCutTo(e.target.value)} placeholder={tr('to s')} aria-label={tr('Cut to (board seconds)')} disabled={busy} />
        <button className="quiet" type="submit" disabled={busy || !(num(cutTo) > num(cutFrom))}>{tr('Cut')}</button>
      </form>
      <button type="button" className="quiet" disabled={busy} onClick={() => onSave([...pieces, { extra: 20, label: tr('end screen') }])} data-tooltip={tr('Footage the board has no picture for: an intro made elsewhere, a sponsor read, an end screen. Move it into place with ↑.')}>{tr('Add footage only on YouTube')}</button>
    </div>
    {cuts.length > 0 && <p className="hint">{tr('Cut from the board')}: {cuts.map(cutLabel).join(', ')}</p>}
  </div>;
}

/** The Shorts linked to their uploads, side by side: how each does. */
function ShortsOnYoutube({ view }: { view: ShortsView }) {
  const linked = view.shorts.filter(p => p.youtube);
  return <section className="tag-card yt-section" aria-labelledby="yt-shorts-h">
    <div className="yt-head"><h2 id="yt-shorts-h">{tr('Shorts on YouTube')}</h2><span className="hint">{tr('linked on the Shorts tab; Refresh above reads them again too')}</span></div>
    <ol className="yt-short-list">{linked.map(p => <li key={p.id}>
      <a href={`https://www.youtube.com/shorts/${p.youtube!.video.id}`} target="_blank" rel="noreferrer">{p.youtube!.video.title || p.title}</a>
      {p.youtube!.stats ? <Numbers stats={p.youtube!.stats} compactView /> : <span className="hint">{tr('no numbers yet')}</span>}
    </li>)}</ol>
  </section>;
}

/** The OAuth client the sign-in goes through: made once in the creator's own Google Cloud project. */
function ClientSetup({ conn, onClose, onSaved }: { conn: YoutubeConnection | null; onClose(): void; onSaved(c: YoutubeConnection): void }) {
  const [json, setJson] = useState(''), [error, setError] = useState(''), [saving, setSaving] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => { const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', esc); return () => window.removeEventListener('keydown', esc); }, []);
  const save = async (text: string) => {
    setSaving(true); setError('');
    try { onSaved(await youtubeApi.setClient({ json: text })); } catch (e) { setError((e as Error).message); } finally { setSaving(false); }
  };
  return <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && onClose()}>
    <div className="modal yt-client" role="dialog" aria-modal="true" aria-labelledby="yt-client-h">
      <h2 id="yt-client-h">{tr('YouTube access')}</h2>
      <ol className="yt-steps">
        <li>{tr('In console.cloud.google.com, make a project (or pick one).')}</li>
        <li>{tr('APIs & Services → Library: turn on the YouTube Data API v3 and the YouTube Analytics API.')}</li>
        <li>{tr('OAuth consent screen: External; add your Google account as a test user. Publish it (In production) so the sign-in does not end after 7 days; Google does not need to verify an app only you use.')}</li>
        <li>{tr('Credentials → Create credentials → OAuth client ID → Desktop app. Download its JSON and drop it here.')}</li>
      </ol>
      <textarea rows={5} value={json} onChange={e => setJson(e.target.value)} placeholder={'{"installed":{"client_id":"….apps.googleusercontent.com","client_secret":"GOCSPX-…"}}'} aria-label={tr('The OAuth client\'s JSON')}
        onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); e.dataTransfer.files[0]?.text().then(t => { setJson(t); save(t); }); }} />
      <p className="hint">{tr('Kept on this computer beside the other API keys, never in the project. Google sends the sign-in back to {url}.', { url: conn?.redirect ?? '127.0.0.1' })}</p>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="actions">
        <button className="go" onClick={() => save(json)} disabled={saving || !json.trim()}>{tr('Save')}</button>
        <button className="quiet" onClick={() => file.current?.click()} disabled={saving}>{tr('Choose the JSON file')}</button>
        {conn?.client.set && <button className="quiet" onClick={() => youtubeApi.forgetClient().then(onSaved, e => setError((e as Error).message))}>{tr('Forget the client')}</button>}
        <button className="quiet" onClick={onClose}>{tr('Close')}</button>
      </div>
      <input ref={file} type="file" accept=".json,application/json" hidden onChange={e => { e.target.files?.[0]?.text().then(t => { setJson(t); save(t); }); e.target.value = ''; }} />
    </div>
  </div>;
}
