// Picks one of the channel's uploads by its picture: a modal of cards (the upload's frame, its length, whether it is
// free or linked elsewhere on the board, title, date and views), the closest in length to what is being linked first
// and the likeliest marked as the suggested match. Searched by title, filtered by whether it is taken; a link can be
// pasted for a video past the latest 50. Used for the board's long video and for each Short.
import { useEffect, useMemo, useState } from 'react';
import { lang, tr } from '../i18n/index.ts';
import { youtubeApi } from './api.ts';
import { compact, youtubeId, type YoutubeVideo } from './upload.ts';
import { youtubeTime } from './youtube.ts';

/** The channel's uploads, read once per page and again on demand. */
let uploads: Promise<YoutubeVideo[]> | null = null;
const readUploads = (fresh = false) => (uploads = !fresh && uploads || youtubeApi.videos().then(r => r.videos).catch(e => { uploads = null; throw e; }));

/** Shorts run up to three minutes; longer is a long video. */
const SHORT_MAX = 180;
type Filter = 'all' | 'free' | 'taken';

interface Props {
  kind: 'short' | 'long';
  title: string;
  /** Under the title: what is being linked, in a few words. */
  subtitle?: string;
  /** The length of what is being linked: the closest upload comes first. */
  seconds: number;
  /** Uploads published before this are less likely (the Short was cut after). */
  after?: number;
  /** Ids already linked elsewhere on the board, with what to. */
  linked?: Record<string, string>;
  onPick(id: string): void;
  onClose(): void;
}

export default function VideoPicker({ kind, title, subtitle, seconds, after, linked = {}, onPick, onClose }: Props) {
  const [videos, setVideos] = useState<YoutubeVideo[] | null>(null);
  const [error, setError] = useState('');
  const [link, setLink] = useState('');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [all, setAll] = useState(false);
  const load = (fresh = false) => { setError(''); readUploads(fresh).then(setVideos, e => setError((e as Error).message)); };
  useEffect(() => { load(); }, []);
  useEffect(() => { const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', esc); return () => window.removeEventListener('keydown', esc); }, []);

  const shown = useMemo(() => {
    const fits = (v: YoutubeVideo) => all || (kind === 'short' ? v.seconds <= SHORT_MAX : v.seconds > SHORT_MAX);
    const late = (v: YoutubeVideo) => !after || Date.parse(v.publishedAt) >= after - 86_400_000;
    const q = query.trim().toLowerCase(), qid = youtubeId(query);
    return (videos ?? [])
      .filter(v => fits(v) || v.id === qid)
      .filter(v => !q || v.id === qid || v.title.toLowerCase().includes(q))
      .filter(v => filter === 'all' || (filter === 'taken') === !!linked[v.id])
      .sort((a, b) => Number(!!linked[a.id]) - Number(!!linked[b.id]) || Number(late(b)) - Number(late(a)) || Math.abs(a.seconds - seconds) - Math.abs(b.seconds - seconds) || b.publishedAt.localeCompare(a.publishedAt));
  }, [videos, all, kind, seconds, after, query, filter, linked]);
  const free = shown.filter(v => !linked[v.id]);
  const likely = free[0] && Math.abs(free[0].seconds - seconds) <= Math.max(2, seconds * 0.08) ? free[0].id : null;
  const pasted = youtubeId(link);

  return <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && onClose()}>
    <div className="modal video-picker" role="dialog" aria-modal="true" aria-labelledby="video-picker-h">
      <header>
        <div>
          <h2 id="video-picker-h">{title}</h2>
          {subtitle && <p className="hint">{subtitle}</p>}
        </div>
        <span className="row-actions">
          <label className="check"><input type="checkbox" checked={all} onChange={e => setAll(e.target.checked)} /> {kind === 'short' ? tr('Show longer videos too') : tr('Show Shorts too')}</label>
          <button className="quiet" onClick={() => load(true)} data-tooltip={tr('Read the channel\'s uploads again')}>{tr('Reload')} ↻</button>
          <button className="quiet" onClick={onClose}>{tr('Close')} ×</button>
        </span>
      </header>
      <div className="picker-tools">
        <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder={tr('Search uploads by title or URL…')} aria-label={tr('Search the uploads')} autoFocus />
        <select value={filter} onChange={e => setFilter(e.target.value as Filter)} aria-label={tr('Filter')}>
          <option value="all">{tr('All uploads')}</option>
          <option value="free">{tr('Available')}</option>
          <option value="taken">{tr('Linked')}</option>
        </select>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {!videos && !error && <p className="hint">{tr('Reading the channel\'s uploads…')}</p>}
      {videos && !shown.length && <p className="hint">{query || filter !== 'all' ? tr('Nothing matches.') : kind === 'short' ? tr('No Shorts among the channel\'s latest 50 uploads.') : tr('No long videos among the channel\'s latest 50 uploads.')}</p>}
      <ul className="pick-grid">{shown.map(v => {
        const taken = linked[v.id], suggested = v.id === likely, vertical = v.seconds <= SHORT_MAX;
        return <li key={v.id} className={`pick-card${taken ? ' taken' : ''}${suggested ? ' suggested' : ''}`}>
          <span className={`video-thumb${vertical ? ' vertical' : ''}`}>
            {vertical && v.thumbnail && <img className="video-thumb-bg" src={v.thumbnail} alt="" loading="lazy" />}
            {v.thumbnail
              // A Short's own vertical frame where YouTube has one, else its 16:9 thumbnail.
              ? <img src={vertical ? `https://i.ytimg.com/vi/${v.id}/oar2.jpg` : v.thumbnail} alt="" loading="lazy"
                onError={e => { if (e.currentTarget.src !== v.thumbnail) e.currentTarget.src = v.thumbnail!; }}
                // YouTube answers a frame it has not got with a 120 × 90 grey picture rather than an error.
                onLoad={e => { const i = e.currentTarget; if (i.naturalWidth === 120 && i.naturalHeight === 90 && i.src !== v.thumbnail) i.src = v.thumbnail!; }} />
              : <span className="hint">{tr('no picture')}</span>}
            <span className="video-len">{youtubeTime(v.seconds)}</span>
          </span>
          <span className={`pick-chip${taken ? ' taken' : suggested ? ' suggested' : ''}`}>{taken ? (kind === 'short' ? tr('Linked to a Short') : tr('Linked')) : suggested ? tr('Available · suggested match') : tr('Available')}</span>
          <h3 className="video-title">{v.title}</h3>
          {taken && <p className="hint">{tr('Linked to “{what}”', { what: taken })}</p>}
          <p className="hint">{new Date(v.publishedAt).toLocaleDateString(lang, { month: 'short', day: 'numeric', year: 'numeric' })}{v.views !== undefined ? ` · ${tr('{n} views', { n: compact(v.views) })}` : ''} · {v.seconds < 600 ? `${v.seconds} s` : youtubeTime(v.seconds)}{v.privacy && v.privacy !== 'public' ? ` · ${v.privacy}` : ''}</p>
          <span className="pick-actions">
            {taken
              ? <a className="quiet" href={`https://www.youtube.com/${vertical ? 'shorts/' : 'watch?v='}${v.id}`} target="_blank" rel="noreferrer" aria-label={tr('Open on YouTube')}>▶</a>
              : <button type="button" className={suggested ? 'go' : 'quiet'} onClick={() => onPick(v.id)}>+ {suggested ? tr('Link this upload') : tr('Link upload')}</button>}
          </span>
        </li>;
      })}</ul>
      <form className="yt-link picker-paste" onSubmit={e => { e.preventDefault(); if (pasted) onPick(pasted); }}>
        <input value={link} onChange={e => setLink(e.target.value)} placeholder={kind === 'short' ? tr('Not listed? Paste a YouTube Short link here…') : tr('Not listed? Paste its YouTube link here…')} aria-label={tr('The video\'s YouTube link')} />
        <button className="quiet" type="submit" disabled={!pasted}>{tr('Link')}</button>
      </form>
    </div>
  </div>;
}
