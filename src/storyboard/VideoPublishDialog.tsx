// Publishing the board's long video to YouTube from the studio, in the same three steps as a Short (PublishDialog):
//   1. Details: the title (the YouTube tab's, written back to it), the description with the whole board's chapters and
//      the hashtags after it, and the tags picked from the tab's tag research (the best-scored that fit 500 characters).
//   2. Video & privacy: which whole-board export goes up, who sees it, and a custom thumbnail if there is one.
//   3. Publish: what goes up, then the upload as a timeline (tools/video-publish.ts). It is a job in the API process:
//      the dialog can close and the YouTube tab shows its progress. When it is in, the board is linked to the new video.
import { useEffect, useMemo, useRef, useState } from 'react';
import { lang, tr } from '../i18n/index.ts';
import { videoApi, type VideoFile } from '../voice/api.ts';
import { videoPublishApi, youtubeApi, type VideoUploadRequest, type YoutubeConnection } from './api.ts';
import { UploadTimeline } from './PublishDialog.tsx';
import type { Privacy, UploadJob } from './shorts.ts';
import { tagsWithinLimit, type TagScore } from './tag-explorer.ts';
import type { StoryboardDoc } from './types.ts';
import { DESCRIPTION_MAX, HASHTAG_SHOWN, TITLE_MAX, TITLE_SHOWN, wholeBoardExport } from './youtube.ts';

type Step = 'details' | 'video' | 'publish';
const STEPS: { id: Step; label: string }[] = [{ id: 'details', label: tr('Details') }, { id: 'video', label: tr('Video & privacy') }, { id: 'publish', label: tr('Publish') }];
const TAG_FIELD = 500;
const THUMB_MAX = 2 * 1024 * 1024;
const tagChars = (tags: string[]) => tags.reduce((n, t, i) => n + t.length + (i ? 2 : 0), 0);
const mb = (n: number) => `${(n / 1e6).toFixed(1)} MB`;
const PRIVACY: { id: Privacy; label: string; hint: string }[] = [
  { id: 'public', label: tr('Public'), hint: tr('Everyone can find and watch it') },
  { id: 'unlisted', label: tr('Unlisted'), hint: tr('Anyone with the link') },
  { id: 'private', label: tr('Private'), hint: tr('Only you') },
];

interface Tag { tag: string; on: boolean; weighted?: number }
interface Thumb { type: 'image/jpeg' | 'image/png'; data: string; url: string; name: string; bytes: number }

/** The tag research on the YouTube tab (TagExplorer keeps it on this device), best weighted score first. */
function researchedTags(board: string): Tag[] {
  try {
    const rows = JSON.parse(localStorage.getItem(`cs-motion.tags.${board}`) ?? '[]') as { tag?: unknown; score?: TagScore; error?: string }[];
    const tags = (Array.isArray(rows) ? rows : []).filter(r => typeof r?.tag === 'string' && !r.error)
      .map((r, i) => ({ tag: (r.tag as string).trim(), weighted: r.score?.WeightedScore ?? undefined, i }))
      .filter(t => t.tag.length >= 2 && t.tag.length <= 70)
      .sort((a, b) => (b.weighted ?? -1) - (a.weighted ?? -1) || a.i - b.i);
    const fit = new Set(tagsWithinLimit(tags.map(t => t.tag), TAG_FIELD));
    return tags.map(({ tag, weighted }) => ({ tag, on: fit.has(tag), ...(weighted != null && { weighted }) }));
  } catch { return []; }
}

interface Props {
  doc: StoryboardDoc;
  title: string; titles: string[]; onTitle(title: string): void;
  /** The description as it goes up: the written one, the whole board's chapters, the hashtags. */
  description: string;
  /** Why the chapters are left out of it, if they are. */
  chapterProblems: string[];
  hashtags: string[];
  upload: { job: UploadJob | null; last: UploadJob | null };
  /** An upload was started: follow it. */
  onUploading(): void;
  onClose(): void;
}

export default function VideoPublishDialog({ doc, title, titles, onTitle, description: written, chapterProblems, hashtags, upload, onUploading, onClose }: Props) {
  const { job } = upload, last = job ? null : upload.last;
  const [step, setStep] = useState<Step>(job || last ? 'publish' : 'details');
  const [description, setDescription] = useState(written);
  const [tags, setTags] = useState<Tag[]>(() => researchedTags(doc.id));
  const [newTag, setNewTag] = useState('');
  const [files, setFiles] = useState<VideoFile[] | null>(null);
  const [file, setFile] = useState('');
  const [privacy, setPrivacy] = useState<Privacy>('public');
  const [thumb, setThumb] = useState<Thumb | null>(null);
  const [error, setError] = useState('');
  const shownTitle = title || doc.title;

  useEffect(() => {
    const dubs = (doc.dubs ?? []).map(d => d.id);
    videoApi.list(doc.id).then(all => {
      const whole = all.filter(f => wholeBoardExport(doc.id, f.name, dubs));
      setFiles(whole);
      setFile(f => f || whole[0]?.name || '');
    }, e => setError((e as Error).message));
  }, [doc.id]);
  useEffect(() => { const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', esc); return () => window.removeEventListener('keydown', esc); }, []);

  const chosen = tags.filter(t => t.on).map(t => t.tag), used = tagChars(chosen);
  const picked = files?.find(f => f.name === file) ?? null;
  const canVideo = !!shownTitle.trim() && description.length <= DESCRIPTION_MAX && used <= TAG_FIELD, canPublish = canVideo && !!picked;
  const done: Record<Step, boolean> = { details: canVideo, video: !!picked, publish: !!last?.ok };
  const go = (s: Step) => { if (s === 'video' && !canVideo) return; if (s === 'publish' && !canPublish && !job && !last) return; setStep(s); };

  return <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && onClose()}>
    <div className="modal publish-dialog" role="dialog" aria-modal="true" aria-labelledby="vpub-h">
      <header>
        <div>
          <h2 id="vpub-h">{tr('Publish the video to YouTube')}</h2>
          <p className="hint">{doc.title} · {Math.floor(doc.duration / 60)}:{String(Math.round(doc.duration % 60)).padStart(2, '0')} · {tr('a new video on the channel, linked to this board when it is in')}</p>
        </div>
        <button className="quiet" onClick={onClose}>{job ? tr('Close: the upload carries on') : tr('Close')} ×</button>
      </header>

      <div className="pub-layout">
        <ol className="pub-rail" aria-label={tr('Steps')}>{STEPS.map((s, i) => {
          const state = step === s.id ? 'current' : (s.id === 'publish' && job) ? 'busy' : done[s.id] ? 'done' : 'todo';
          const sub = s.id === 'details' ? tr('{n} tags · {c}/500', { n: chosen.length, c: used })
            : s.id === 'video' ? (picked ? `${mb(picked.bytes)} · ${privacy}${thumb ? ` · ${tr('thumbnail')}` : ''}` : tr('an export, and who sees it'))
            : job ? tr('uploading…') : last ? (last.ok ? tr('on YouTube') : tr('failed')) : tr('send it');
          return <li key={s.id}><button type="button" className={`pub-step ${state}`} onClick={() => go(s.id)} aria-current={step === s.id ? 'step' : undefined}>
            <span className="pub-num">{state === 'done' ? '✓' : state === 'busy' ? <span className="run-spinner" /> : i + 1}</span>
            <span className="pub-step-text"><strong>{s.label}</strong><span className="hint">{sub}</span></span>
          </button></li>;
        })}</ol>

        <div className="pub-main">
          {step === 'details' && <div className="pub-cols">
            <div className="pub-col">
              <label className="pub-field">
                <span className="field-label">{tr('Title')}<span className={shownTitle.length > TITLE_SHOWN ? 'warn' : ''}>{shownTitle.length}/{TITLE_MAX}</span></span>
                <input value={shownTitle} maxLength={TITLE_MAX} onChange={e => onTitle(e.target.value)} />
              </label>
              {titles.length > 0 && <div className="pub-titles">{titles.map(t => <button key={t} type="button" className={`pub-title-choice${t === shownTitle ? ' on' : ''}`} onClick={() => onTitle(t)}>{t}</button>)}</div>}
              <label className="pub-field">
                <span className="field-label">{tr('Description')}<span className={description.length > DESCRIPTION_MAX ? 'warn' : ''}>{description.length}/{DESCRIPTION_MAX}</span></span>
                <textarea rows={14} value={description} onChange={e => setDescription(e.target.value)} />
                <span className="hint">{tr('From Title, description & tags, with the chapters and hashtags after it. Changes here go into this upload only.')}</span>
              </label>
              <section className="pub-checks" aria-labelledby="vpub-checks-h">
                <h4 id="vpub-checks-h">{tr('Check')}</h4>
                <ul>{[
                  shownTitle.length <= TITLE_SHOWN ? { ok: true, text: tr('The title shows whole in search and on phones ({n}/70)', { n: shownTitle.length }) } : { ok: false, text: tr('The title runs {n} characters: it is cut after about 70', { n: shownTitle.length }) },
                  chapterProblems.length ? { ok: false, text: tr('No chapters: {p}', { p: chapterProblems[0] }) } : { ok: true, text: tr('Chapters in the description, from 0:00') },
                  hashtags.length ? { ok: true, text: tr('{n} hashtags: the first {m} show above the title', { n: hashtags.length, m: HASHTAG_SHOWN }) } : { ok: false, text: tr('No hashtags') },
                  used >= 300 ? { ok: true, text: tr('The tags fill {n} of 500 characters', { n: used }) } : { ok: false, text: tags.length ? tr('The tags fill only {n} of 500 characters', { n: used }) : tr('No tags: generate and score them under Tags on Title, description & tags') },
                ].map((c, i) => <li key={i} className={c.ok ? 'ok' : 'warn'}><span aria-hidden="true">{c.ok ? '✓' : '!'}</span>{c.text}</li>)}</ul>
              </section>
            </div>

            <section className="pub-col pub-tags" aria-labelledby="vpub-tags-h">
              <div className="pub-tags-head">
                <h4 id="vpub-tags-h">{tr('Tags')}<span className="hint">{tr('from the tag research, best score first')}</span></h4>
                <span className={`pub-count${used > TAG_FIELD ? ' over' : ''}`}>{used}/500</span>
              </div>
              <div className="pub-meter" aria-hidden="true"><i style={{ width: `${Math.min(100, used / TAG_FIELD * 100)}%` }} /></div>
              {tags.length
                ? <ol className="pub-tag-list">{tags.map(t => <li key={t.tag} className={t.on ? 'on' : ''}>
                  <label><input type="checkbox" checked={t.on} onChange={e => setTags(all => all.map(x => x.tag === t.tag ? { ...x, on: e.target.checked } : x))} /><span className="pub-tag-text">{t.tag}</span></label>
                  {t.weighted != null
                    ? <span className={`pub-score ${t.weighted >= 60 ? 'good' : t.weighted >= 35 ? 'fair' : 'poor'}`}><span className="pub-score-bar"><i style={{ width: `${Math.max(4, Math.min(100, t.weighted))}%` }} /></span>{Math.round(t.weighted)}</span>
                    : <span className="pub-score todo">—</span>}
                  <button type="button" className="quiet" onClick={() => setTags(all => all.filter(x => x.tag !== t.tag))} aria-label={tr('Remove “{t}”', { t: t.tag })}>×</button>
                </li>)}</ol>
                : <p className="hint pub-empty">{tr('No tags yet. Generate and score them under Tags on Title, description & tags, or add your own below.')}</p>}
              <form className="pub-add" onSubmit={e => {
                e.preventDefault();
                const tag = newTag.replace(/[<>,#]/g, ' ').replace(/\s+/g, ' ').trim();
                if (tag.length < 2 || tag.length > 70 || tags.some(t => t.tag.toLowerCase() === tag.toLowerCase())) return;
                setTags(all => [...all, { tag, on: used + tag.length + 2 <= TAG_FIELD }]); setNewTag('');
              }}>
                <input value={newTag} onChange={e => setNewTag(e.target.value)} placeholder={tr('Add a tag')} maxLength={70} />
                <button className="quiet" type="submit" disabled={newTag.trim().length < 2}>{tr('Add')}</button>
              </form>
            </section>
          </div>}

          {step === 'video' && <VideoStep files={files} file={file} onFile={setFile} privacy={privacy} onPrivacy={setPrivacy} thumb={thumb} onThumb={setThumb} onError={setError} />}
          {step === 'publish' && <PublishStep doc={doc} request={picked ? { file: picked.name, title: shownTitle.trim(), description, tags: chosen, privacy, ...(thumb && { thumbnail: { type: thumb.type, data: thumb.data } }) } : null}
            picked={picked} thumb={thumb} job={job} last={last} onUploading={onUploading} onError={setError} onBack={() => setStep('details')} />}
          {error && <p className="error" role="alert">{error}</p>}
        </div>
      </div>

      <footer className="pub-foot">
        <button className="quiet" onClick={() => setStep(step === 'publish' ? 'video' : 'details')} disabled={step === 'details' || !!job}>← {tr('Back')}</button>
        <span className="hint">{step === 'details' ? (canVideo ? tr('Next: pick the export and who sees it.') : used > TAG_FIELD ? tr('The tags run past 500 characters: untick some.') : tr('Give it a title first.'))
          : step === 'video' ? (picked ? tr('Next: check it over and upload.') : tr('Export the whole board on the Export tab first.'))
          : job ? tr('You can close this: the upload carries on, and the YouTube tab shows its progress.') : ''}</span>
        {step !== 'publish' && <button className="go" onClick={() => go(step === 'details' ? 'video' : 'publish')} disabled={step === 'details' ? !canVideo : !canPublish}>{tr('Next')} →</button>}
      </footer>
    </div>
  </div>;
}

/** Step 2: the export that goes up, who sees it, and the thumbnail. */
function VideoStep({ files, file, onFile, privacy, onPrivacy, thumb, onThumb, onError }: {
  files: VideoFile[] | null; file: string; onFile(f: string): void; privacy: Privacy; onPrivacy(p: Privacy): void; thumb: Thumb | null; onThumb(t: Thumb | null): void; onError(e: string): void;
}) {
  const input = useRef<HTMLInputElement>(null);
  // YouTube's API takes only JPG or PNG thumbnails of at most 2 MB. Anything else the browser can open (WebP, AVIF,
  // GIF), or a JPG/PNG over 2 MB, is redrawn here as a JPEG, at most 1920 wide, its quality lowered until it fits.
  const pick = async (f: File | undefined) => {
    if (!f) return;
    try {
      let blob: Blob = f, type = f.type as Thumb['type'];
      if (!((f.type === 'image/jpeg' || f.type === 'image/png') && f.size <= THUMB_MAX)) {
        const bitmap = await createImageBitmap(f).catch(() => { throw new Error(tr('This picture could not be opened: use a JPG, PNG or WebP.')); });
        const scale = Math.min(1, 1920 / bitmap.width), canvas = document.createElement('canvas');
        canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale);
        const ctx = canvas.getContext('2d')!;
        ctx.fillStyle = '#000'; ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        bitmap.close();
        for (const q of [0.92, 0.85, 0.75, 0.6, 0.45]) {
          blob = await new Promise<Blob>((ok, no) => canvas.toBlob(b => b ? ok(b) : no(new Error(tr('The picture could not be converted.'))), 'image/jpeg', q));
          if (blob.size <= THUMB_MAX) break;
        }
        if (blob.size > THUMB_MAX) throw new Error(tr('Even converted, the picture is over 2 MB: use a smaller one.'));
        type = 'image/jpeg';
      }
      const url = await new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => no(r.error); r.readAsDataURL(blob); });
      onError('');
      onThumb({ type, data: url.slice(url.indexOf(',') + 1), url, name: type === f.type ? f.name : `${f.name.replace(/\.\w+$/, '')}.jpg`, bytes: blob.size });
    } catch (e) { onError((e as Error).message); }
  };

  return <div className="pub-video">
    <section aria-labelledby="vpub-file-h">
      <h4 id="vpub-file-h">{tr('The video')}<span className="hint">{tr('an export of the whole board, from the Export tab')}</span></h4>
      {files === null ? <p className="hint">{tr('Reading the exports…')}</p>
        : files.length ? <ul className="pub-files">{files.map((f, i) => <li key={f.name}><label className={`pub-file${file === f.name ? ' on' : ''}`}>
          <input type="radio" name="vpub-file" checked={file === f.name} onChange={() => onFile(f.name)} />
          <span className="pub-file-main"><strong>{new Date(f.created).toLocaleString(lang, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</strong>
            <span className="hint">{mb(f.bytes)}{f.subtitles ? ` · ${tr('with subtitles')}` : ''} · {f.name.replace(/\.mp4$/, '').slice(-28)}</span></span>
          {i === 0 && <span className="pick-chip suggested">{tr('Newest')}</span>}
        </label></li>)}</ul>
        : <p className="pub-note">{tr('No export of the whole board yet. Export it on the Export tab (range: the whole video), then come back.')}</p>}
    </section>

    <section aria-labelledby="vpub-privacy-h">
      <h4 id="vpub-privacy-h">{tr('Who sees it')}</h4>
      <div className="pub-privacy" role="radiogroup" aria-label={tr('Privacy')}>{PRIVACY.map(p => <label key={p.id} className={`pub-privacy-choice${privacy === p.id ? ' on' : ''}`}>
        <input type="radio" name="vpub-privacy" checked={privacy === p.id} onChange={() => onPrivacy(p.id)} />
        <strong>{p.label}</strong><span className="hint">{p.hint}</span>
      </label>)}</div>
      <p className="pub-note">{tr('YouTube keeps uploads from a Google project it has not verified Private until the project passes Google\'s audit. After the upload the app says what YouTube set, and links straight to it in Studio.')}</p>
      <p className="hint">{tr('Made for kids: no · Category: Education.')}</p>
    </section>

    <section aria-labelledby="vpub-thumb-h">
      <h4 id="vpub-thumb-h">{tr('Thumbnail')}<span className="hint">{tr('optional · 1280 × 720 · WebP and others go up as JPEG')}</span></h4>
      <div className="vpub-thumb">
        {thumb ? <img src={thumb.url} alt="" /> : <div className="vpub-thumb-empty">{tr('YouTube picks a frame')}</div>}
        <div className="vpub-thumb-actions">
          <button className="quiet" onClick={() => input.current?.click()}>{thumb ? tr('Change…') : tr('Choose a picture…')}</button>
          <button className="quiet" onClick={() => onThumb(null)} disabled={!thumb}>{tr('Remove')}</button>
          <span className="hint">{thumb ? `${thumb.name} · ${mb(thumb.bytes)}` : tr('Custom thumbnails need a verified channel; if YouTube refuses it, the video still goes up.')}</span>
        </div>
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/gif" hidden onChange={e => { pick(e.target.files?.[0]); e.target.value = ''; }} />
      </div>
    </section>
  </div>;
}

/** Step 3: what goes up, the upload button, then the upload as a timeline. */
function PublishStep({ doc, request, picked, thumb, job, last, onUploading, onError, onBack }: {
  doc: StoryboardDoc; request: VideoUploadRequest | null; picked: VideoFile | null; thumb: Thumb | null;
  job: UploadJob | null; last: UploadJob | null; onUploading(): void; onError(e: string): void; onBack(): void;
}) {
  const [conn, setConn] = useState<YoutubeConnection | null>(null), [asking, setAsking] = useState(false), [starting, setStarting] = useState(false);
  const read = () => youtubeApi.status().then(c => { setConn(c); return c; }, () => null);
  useEffect(() => { read(); const back = () => { read(); }; window.addEventListener('focus', back); return () => window.removeEventListener('focus', back); }, []);
  const allow = async () => {
    setAsking(true);
    try {
      const { url } = await youtubeApi.connect();
      window.open(url, '_blank', 'noopener');
      for (let i = 0; i < 72; i++) { await new Promise(r => setTimeout(r, 2500)); if ((await read())?.canUpload) break; }
    } catch (e) { onError((e as Error).message); }
    finally { setAsking(false); }
  };
  const start = async () => {
    if (!request) return;
    setStarting(true); onError('');
    try { await videoPublishApi.upload(doc.id, request); onUploading(); }
    catch (e) { onError((e as Error).message); }
    finally { setStarting(false); }
  };
  const stop = () => { if (confirm(tr('Stop the upload? Once the file is sent, the video stays on YouTube: delete it in Studio if it is not wanted.'))) videoPublishApi.cancel(doc.id).catch(e => onError((e as Error).message)); };
  const shown = job ?? last;
  const label = PRIVACY.find(p => p.id === request?.privacy)?.label ?? '';
  const summary = useMemo(() => request && [
    [tr('Title'), request.title],
    [tr('Description'), request.description || tr('none')],
    [tr('Tags'), request.tags.length ? `${request.tags.length} · ${request.tags.slice(0, 6).join(', ')}${request.tags.length > 6 ? '…' : ''}` : tr('none')],
    [tr('Video'), picked ? `${mb(picked.bytes)} · ${new Date(picked.created).toLocaleString(lang, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}` : '—'],
    [tr('Thumbnail'), thumb ? thumb.name : tr('YouTube picks a frame')],
    [tr('Who sees it'), label],
  ], [request, picked, thumb]);

  return <div className="pub-publish">
    {!shown && summary && <>
      <section className="pub-summary" aria-label={tr('What goes up')}>
        <dl>{summary.map(([k, v]) => <div key={k}><dt>{k}</dt><dd className={k === tr('Description') ? 'pub-desc' : undefined}>{v}</dd></div>)}</dl>
        <button type="button" className="quiet" onClick={onBack}>{tr('Change')}</button>
      </section>
      {conn && !conn.connected && <p className="pub-note">{tr('Connect YouTube on On YouTube first.')}</p>}
      {conn?.connected && !conn.canUpload && <div className="pub-callout">
        <strong>{tr('YouTube needs your permission to upload, once.')}</strong>
        <span>{tr('The app was allowed to read your channel, not to upload to it. Allow it in the browser, then come back.')}</span>
        <button className="go" onClick={allow} disabled={asking}>{asking ? <><span className="run-spinner" /> {tr('Waiting for Google…')}</> : tr('Allow uploads')}</button>
      </div>}
      <button className="go pub-upload" onClick={start} disabled={!request || !conn?.canUpload || starting}>
        {starting ? <><span className="run-spinner" /> {tr('Starting…')}</> : tr('Upload to YouTube as {p}', { p: label })}
      </button>
    </>}
    {shown && <UploadTimeline job={shown} live={!!job} onAgain={() => { onError(''); start(); }} />}
    {job && <button className="quiet" onClick={stop}>{tr('Stop the upload')}</button>}
  </div>;
}
