// The YouTube workspace, in two views: On YouTube, the board linked to its video, how the upload was cut from it, and
// its numbers (YouTubeUpload); and what the video goes up with. The model proposes titles, writes the description, words the
// chapters and picks hashtags (tools/youtube-meta.ts); the chapters' times are the board's, moved through the upload's
// edits to where they play on YouTube. The wording is kept on this device per board, like the tags below it
// (TagExplorer), not in the storyboard; the link and the edits are kept with the Shorts (renders/shorts/<board>/).
import { useEffect, useMemo, useState } from 'react';
import { tr } from '../i18n/index.ts';
import { shortsApi, tagExplorerApi, videoPublishApi, type ShortsView } from './api.ts';
import type { UploadJob } from './shorts.ts';
import VideoPublishDialog from './VideoPublishDialog.tsx';
import { chaptersOnYoutube, piecesOf, uploadLength } from './upload.ts';
import YouTubeUpload from './YouTubeUpload.tsx';
import { EngineNote, useEngine } from './engine.tsx';
import TagExplorer from './TagExplorer.tsx';
import type { StoryboardDoc } from './types.ts';
import {
  DESCRIPTION_MAX, HASHTAG_MAX, HASHTAG_SHOWN, TITLE_MAX, TITLE_SHOWN, chapterLines, chapterProblems, cleanHashtag, fullDescription, youtubeChapters, youtubeTime,
} from './youtube.ts';

interface Saved { titles: string[]; title: string; description: string; chapters: Record<string, string>; hashtags: string[]; at?: number }
const EMPTY: Saved = { titles: [], title: '', description: '', chapters: {}, hashtags: [] };
const KEY = (board: string) => `cs-motion.youtube.${board}`;

function read(board: string): Saved {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY(board)) ?? 'null') as Partial<Saved> | null;
    if (!raw || typeof raw !== 'object') return EMPTY;
    const strings = (v: unknown) => Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
    return {
      titles: strings(raw.titles), title: typeof raw.title === 'string' ? raw.title : '', description: typeof raw.description === 'string' ? raw.description : '',
      chapters: raw.chapters && typeof raw.chapters === 'object' ? Object.fromEntries(Object.entries(raw.chapters).filter(([, v]) => typeof v === 'string')) as Record<string, string> : {},
      hashtags: strings(raw.hashtags), ...(typeof raw.at === 'number' && { at: raw.at }),
    };
  } catch { return EMPTY; }
}

/** The board's own YouTube draft (doc.youtube) in place of what this device saved, when the board's is newer. */
function adopt(saved: Saved, draft: StoryboardDoc['youtube']): Saved {
  if (!draft || typeof draft.at !== 'number' || draft.at <= (saved.at ?? 0)) return saved;
  return { titles: draft.titles ?? [], title: draft.title ?? '', description: draft.description ?? '', chapters: draft.chapters ?? {}, hashtags: draft.hashtags ?? [], at: draft.at };
}

/** A count against YouTube's limit, warned past what shows and over the limit. */
function Count({ n, shown, max }: { n: number; shown?: number; max: number }) {
  return <span className={`yt-count${n > max ? ' over' : shown && n > shown ? ' long' : ''}`}>{n}/{max}</span>;
}

/** `view`: the board's video on YouTube and its numbers, or what the video goes up with (title, description, chapters, tags). */
export default function YouTubePanel({ doc, view }: { doc: StoryboardDoc; view: 'channel' | 'details' }) {
  const choice = useEngine({ tools: false });
  const [saved, setSaved] = useState<Saved>(() => adopt(read(doc.id), doc.youtube));
  // a draft written into the board while the tab is open lands too
  useEffect(() => { setSaved(s => adopt(s, doc.youtube)); }, [doc.youtube?.at]); // eslint-disable-line react-hooks/exhaustive-deps
  const [busy, setBusy] = useState<'all' | 'chapters' | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  /** Which part the message and error are about: shown beside it. */
  const [about, setAbout] = useState<'all' | 'chapters'>('all');
  const [hashtagText, setHashtagText] = useState(() => saved.hashtags.join(' '));
  const [upload, setUpload] = useState<ShortsView | null>(null);
  useEffect(() => { shortsApi.get(doc.id).then(setUpload, e => setError((e as Error).message)); }, [doc.id]);
  const pieces = useMemo(() => upload ? piecesOf(upload.setup, doc.duration) : [{ from: 0, to: doc.duration }], [upload?.setup, doc.duration]);
  const uploaded = uploadLength(pieces);

  // Mounted once per board (keyed by its id in Board), so what is saved is always this board's.
  useEffect(() => { try { localStorage.setItem(KEY(doc.id), JSON.stringify(saved)); } catch { /* local convenience */ } }, [doc.id, saved]);
  const edit = (patch: Partial<Saved>) => setSaved(s => ({ ...s, ...patch, at: Date.now() }));

  const chapters = useMemo(() => chaptersOnYoutube(youtubeChapters(doc, doc.chapters.map(c => saved.chapters[c.id] ?? '')), pieces, doc.duration), [doc, saved.chapters, pieces]);
  const problems = useMemo(() => chapterProblems(chapters, uploaded), [chapters, uploaded]);
  const full = fullDescription(saved.description, problems.length ? [] : chapters, saved.hashtags);
  // A video published from here is the whole board: its chapters sit at the board's own times.
  const wholeChapters = useMemo(() => youtubeChapters(doc, doc.chapters.map(c => saved.chapters[c.id] ?? '')), [doc, saved.chapters]);
  const wholeProblems = useMemo(() => chapterProblems(wholeChapters, doc.duration), [wholeChapters, doc.duration]);

  // The long video's upload: read when the tab opens, followed while it goes, the link read again when it ends.
  const [publishing, setPublishing] = useState(false);
  const [sending, setSending] = useState<{ job: UploadJob | null; last: UploadJob | null }>({ job: null, last: null });
  const readSending = () => videoPublishApi.status(doc.id).then(setSending, () => undefined);
  useEffect(() => { readSending(); }, [doc.id]);
  const live = !!sending.job;
  useEffect(() => {
    if (!live) return;
    const t = setInterval(readSending, 1500);
    return () => { clearInterval(t); shortsApi.get(doc.id).then(setUpload, () => undefined); };
  }, [live, doc.id]);
  const pct = sending.job ? Math.round(sending.job.sent / Math.max(1, sending.job.bytes) * 100) : 0;
  const publishButton = <button className="go" onClick={() => setPublishing(true)} data-tooltip={tr('Upload the whole board as a new video, with this title, description, chapters and tags')}>
    {sending.job ? tr('Uploading {p}%…', { p: pct }) : tr('Publish to YouTube…')}</button>;
  const dialog = publishing && <VideoPublishDialog doc={doc} title={saved.title} titles={saved.titles} onTitle={t => edit({ title: t })}
    description={fullDescription(saved.description, wholeProblems.length ? [] : wholeChapters, saved.hashtags)} chapterProblems={wholeProblems} hashtags={saved.hashtags}
    upload={sending} onUploading={readSending} onClose={() => setPublishing(false)} />;

  const generate = async () => {
    setBusy('all'); setAbout('all'); setError(''); setMessage(tr('Writing titles, a description, chapter titles and hashtags from the whole video…'));
    try {
      const r = await tagExplorerApi.youtube(doc.id, { engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }) });
      const titled = r.chapters.length ? Object.fromEntries(doc.chapters.map((c, i) => [c.id, r.chapters[i] ?? '']).filter(([, t]) => t)) : saved.chapters;
      setSaved({ titles: r.titles, title: r.titles[0] ?? saved.title, description: r.description, chapters: titled, hashtags: r.hashtags, at: Date.now() });
      setHashtagText(r.hashtags.join(' '));
      setMessage(tr('Written by {engine} {model} in {s} s.', { engine: r.engine, model: r.model, s: Math.round(r.seconds) }));
    } catch (e) { setError((e as Error).message); setMessage(''); }
    finally { setBusy(null); }
  };

  /** New chapter titles only, different from the ones shown; the title, description and hashtags stay. */
  const regenerateChapters = async () => {
    setBusy('chapters'); setAbout('chapters'); setError(''); setMessage(tr('Writing new chapter titles…'));
    try {
      const r = await tagExplorerApi.youtube(doc.id, { engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }), only: 'chapters', previous: chapters.map(c => c.title) });
      edit({ chapters: Object.fromEntries(doc.chapters.map((c, i) => [c.id, r.chapters[i] ?? '']).filter(([, t]) => t)) });
      setMessage(tr('New chapter titles by {engine} {model} in {s} s.', { engine: r.engine, model: r.model, s: Math.round(r.seconds) }));
    } catch (e) { setError((e as Error).message); setMessage(''); }
    finally { setBusy(null); }
  };

  const copy = async (text: string, what: string) => {
    if (!text.trim()) return;
    try { await navigator.clipboard.writeText(text); setError(''); setMessage(tr('Copied {what}.', { what })); }
    catch { setError(tr('Could not copy to the clipboard.')); }
  };
  const setHashtags = (text: string) => {
    setHashtagText(text);
    edit({ hashtags: text.split(/[\s,]+/).map(cleanHashtag).filter((t, i, all) => t && all.findIndex(o => o.toLowerCase() === t.toLowerCase()) === i).slice(0, HASHTAG_MAX) });
  };

  if (view === 'channel') return <div className="youtube-panel">
    <YouTubeUpload doc={doc} view={upload} onView={setUpload} publish={publishButton} />
    {error && <p className="error" role="alert">{error}</p>}
    {dialog}
  </div>;

  return <div className="youtube-panel">
    <section className="tag-card yt-generate" aria-labelledby="yt-generate-h">
      <div className="field-label" id="yt-generate-h">{tr('Write with the model')}<span>{tr('titles, description, chapter titles and hashtags from the title, chapters, scenes and narration')}</span></div>
      <EngineNote choice={choice} />
      <div className="actions">
        <button className="go" onClick={generate} disabled={!!busy || !choice.ready}>{saved.description ? tr('Write again') : tr('Write the YouTube details')}</button>
        <button className="quiet" onClick={() => copy(full, tr('the full description'))} disabled={!saved.description}>{tr('Copy full description')}</button>
        <Count n={full.length} max={DESCRIPTION_MAX} />
        <span className="yt-publish">{publishButton}</span>
      </div>
      {about === 'all' && message && <p className="hint" role="status">{message}</p>}
      {about === 'all' && error && <p className="error" role="alert">{error}</p>}
    </section>

    <section className="tag-card yt-section" aria-labelledby="yt-title-h">
      <div className="yt-head"><h2 id="yt-title-h">{tr('Title')}</h2><Count n={saved.title.length} shown={TITLE_SHOWN} max={TITLE_MAX} />
        <button className="quiet" onClick={() => copy(saved.title, tr('the title'))} disabled={!saved.title}>{tr('Copy')}</button></div>
      <input className="yt-title" value={saved.title} onChange={e => edit({ title: e.target.value })} placeholder={doc.title} aria-label={tr('Video title')} />
      {saved.titles.length > 0 && <fieldset className="yt-titles"><legend className="hint">{tr('Proposed titles')}</legend>
        {saved.titles.map(t => <label key={t}><input type="radio" name={`yt-title-${doc.id}`} checked={saved.title === t} onChange={() => edit({ title: t })} /><span>{t}</span><Count n={t.length} shown={TITLE_SHOWN} max={TITLE_MAX} /></label>)}
      </fieldset>}
      {saved.title.length > TITLE_SHOWN && <p className="hint">{tr('Past {n} characters the title is cut short in search and on phones.', { n: TITLE_SHOWN })}</p>}
    </section>

    <section className="tag-card yt-section" aria-labelledby="yt-desc-h">
      <div className="yt-head"><h2 id="yt-desc-h">{tr('Description')}</h2><Count n={saved.description.length} max={DESCRIPTION_MAX} />
        <button className="quiet" onClick={() => copy(saved.description, tr('the description'))} disabled={!saved.description}>{tr('Copy')}</button></div>
      <textarea className="yt-description" value={saved.description} onChange={e => edit({ description: e.target.value })} rows={9}
        placeholder={tr('The first two lines show above “more”: the hook and the promise.')} aria-label={tr('Description')} />
      <p className="hint">{tr('The chapters and hashtags below are added after it when you copy the full description.')}</p>
    </section>

    <section className="tag-card yt-section" aria-labelledby="yt-chapters-h">
      <div className="yt-head"><h2 id="yt-chapters-h">{tr('Chapters')}</h2><span className="hint">{tr('times on YouTube: the board\'s, moved through the upload\'s edits in On YouTube')}</span>
        <button className="quiet" onClick={regenerateChapters} disabled={!!busy || !choice.ready || !chapters.length}>{busy === 'chapters' ? tr('Writing…') : tr('Regenerate chapters')}</button>
        <button className="quiet" onClick={() => edit({ chapters: {} })} disabled={!!busy || !Object.keys(saved.chapters).length}>{tr('Board titles')}</button>
        <button className="quiet" onClick={() => copy(chapterLines(chapters), tr('the chapters'))} disabled={!chapters.length}>{tr('Copy')}</button></div>
      <ol className="yt-chapters">
        {chapters.map(c => <li key={c.id}>
          <span className="yt-time">{youtubeTime(c.start)}</span>
          <input value={c.title} onChange={e => edit({ chapters: { ...saved.chapters, [c.id]: e.target.value } })} aria-label={tr('Chapter at {t}', { t: youtubeTime(c.start) })} />
        </li>)}
      </ol>
      {about === 'chapters' && message && <p className="hint" role="status">{message}</p>}
      {about === 'chapters' && error && <p className="error" role="alert">{error}</p>}
      {problems.length > 0 && <ul className="yt-problems" role="alert">{problems.map(p => <li key={p}>{p}</li>)}<li>{tr('Left out of the full description until fixed in the board.')}</li></ul>}
    </section>

    <section className="tag-card yt-section" aria-labelledby="yt-hashtags-h">
      <div className="yt-head"><h2 id="yt-hashtags-h">{tr('Hashtags')}</h2><span className="hint">{tr('at the end of the description; the first {n} show above the title', { n: HASHTAG_SHOWN })}</span>
        <button className="quiet" onClick={() => copy(saved.hashtags.join(' '), tr('the hashtags'))} disabled={!saved.hashtags.length}>{tr('Copy')}</button></div>
      <input value={hashtagText} onChange={e => setHashtags(e.target.value)} placeholder="#AI #LLM" aria-label={tr('Hashtags')} />
      {saved.hashtags.length > 0 && <p className="yt-tags">{saved.hashtags.map((t, i) => <span key={t} className={i < HASHTAG_SHOWN ? 'shown' : ''}>{t}</span>)}</p>}
    </section>

    <section className="yt-section" aria-labelledby="yt-tags-h">
      <h2 id="yt-tags-h" className="yt-head yt-tags-h">{tr('Tags')}<span className="hint">{tr('the hidden tag field, up to 500 characters')}</span></h2>
      <TagExplorer doc={doc} />
    </section>
    {dialog}
  </div>;
}
