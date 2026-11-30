// Publishing a Short to YouTube from the studio, in three steps on a rail, each saying what it needs and what it did:
//   1. Details & SEO: the title, description and tags. The model drafts them from what is said in the Short; TubeBuddy
//      scores the tags (search volume against competition, weighted for the channel), the best that fit YouTube's
//      500-character tag field are picked, and a checklist says how the title, tags and description stand.
//   2. Video & privacy: which export goes up (an out-of-date one is marked), or a new one rendered here; who sees it.
//   3. Publish: the upload as a timeline (sending the file with its speed and time left, YouTube's processing, the
//      Short linked to its new video), then what YouTube did with it, privacy included. The upload is a job in the API
//      process (tools/shorts-publish.ts): the dialog can close and the Short shows its progress.
// The draft is kept with the Short as it is written (its `publish`), so it is there the next time.
import { useEffect, useMemo, useRef, useState } from 'react';
import { lang, tr } from '../i18n/index.ts';
import type { SoundStatus } from '../sound/api.ts';
import type { VideoFile, VoiceStatus } from '../voice/api.ts';
import { shortsApi, tagExplorerApi, youtubeApi, type YoutubeConnection } from './api.ts';
import { EngineNote, type EngineChoice } from './engine.tsx';
import type { ExportProgress } from './export-video.ts';
import { QUALITIES, RATES, SIZES, useShortRender } from './short-export.ts';
import { playedCut } from './shorts-loop.ts';
import { shortDuration, type Privacy, type PublishTag, type ShortPlan, type ShortPublish, type ShortsState, type UploadJob, type UploadStep } from './shorts.ts';
import { TAG_SCORE_INTERVAL_MS, TUBEBUDDY_CHANNEL_KEY, TUBEBUDDY_TOKEN_KEY, tagsWithinLimit } from './tag-explorer.ts';
import type { StoryboardDoc } from './types.ts';
import type { YoutubeVideo } from './upload.ts';
import { TubeBuddyConnect, readTubeBuddy } from './tubebuddy-auth.tsx';

type Step = 'details' | 'video' | 'publish';
const STEPS: { id: Step; label: string }[] = [{ id: 'details', label: tr('Details & SEO') }, { id: 'video', label: tr('Video & privacy') }, { id: 'publish', label: tr('Publish') }];
const TAG_FIELD = 500;
/** How YouTube counts its tag field: the tags with a comma and space between. */
const tagChars = (tags: string[]) => tags.reduce((n, t, i) => n + t.length + (i ? 2 : 0), 0);
const stored = (s: Storage, k: string) => { try { return s.getItem(k) ?? ''; } catch { return ''; } };
const keep = (s: Storage, k: string, v: string) => { try { v ? s.setItem(k, v) : s.removeItem(k); } catch { /* this device only */ } };
const mb = (n: number) => `${(n / 1e6).toFixed(1)} MB`;
const clock = (sec: number) => { const s = Math.max(0, Math.round(sec)); return s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `${s} s`; };
const PRIVACY: { id: Privacy; label: string; hint: string }[] = [
  { id: 'public', label: tr('Public'), hint: tr('Everyone can find and watch it') },
  { id: 'unlisted', label: tr('Unlisted'), hint: tr('Anyone with the link') },
  { id: 'private', label: tr('Private'), hint: tr('Only you') },
];

/** The draft a Short starts from: its title, its hook and a link to the full video. */
function draftOf(plan: ShortPlan, video?: YoutubeVideo): ShortPublish {
  return plan.publish ?? {
    title: plan.title.slice(0, 100),
    description: [plan.hook, video && `${tr('From the full video')} “${video.title}”: https://youtu.be/${video.id}`].filter(Boolean).join('\n\n'),
    tags: [], privacy: 'public', updated: 0,
  };
}

/** The title has the tag in it: all of its longer words, or most of them. */
const titleHas = (title: string, tag: string) => {
  const t = title.toLowerCase(), words = tag.toLowerCase().split(/\s+/).filter(w => w.length > 3);
  return t.includes(tag.toLowerCase()) || (words.length > 0 && words.filter(w => t.includes(w)).length / words.length >= 0.67);
};

interface Props {
  n: number; plan: ShortPlan; doc: StoryboardDoc; board: StoryboardDoc | null; voice: VoiceStatus | null; sound: SoundStatus | null;
  /** This Short's exports, newest first. */
  files: VideoFile[]; onFiles(): void;
  /** The long video it is cut from, on YouTube. */
  video?: YoutubeVideo;
  choice: EngineChoice;
  upload: { job: UploadJob | null; last: UploadJob | null };
  /** An upload was started: follow it. */
  onUploading(): void;
  onState(state: ShortsState): void;
  onClose(): void;
}

export default function PublishDialog({ n, plan, doc, board, voice, sound, files, onFiles, video, choice, upload, onUploading, onState, onClose }: Props) {
  const job = upload.job?.short === plan.id ? upload.job : null, last = !job && upload.last?.short === plan.id ? upload.last : null;
  const other = upload.job && upload.job.short !== plan.id ? upload.job : null;
  const [step, setStep] = useState<Step>(job || last ? 'publish' : 'details');
  const [draft, setDraft] = useState<ShortPublish>(() => draftOf(plan, video));
  const [error, setError] = useState('');
  const edit = (patch: Partial<ShortPublish>) => setDraft(d => ({ ...d, ...patch }));

  // The draft is saved with the Short a moment after each change.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const t = setTimeout(() => shortsApi.edit(doc.id, plan.id, { publish: draft }).then(onState, e => setError((e as Error).message)), 700);
    return () => clearTimeout(t);
  }, [draft]);

  // Escape closes, unless a render in this window would be lost.
  const rendering = useRef(false);
  // (a render goes on in the app's jobs window when the dialog closes)
  const close = () => onClose();
  useEffect(() => { const esc = (e: KeyboardEvent) => e.key === 'Escape' && close(); window.addEventListener('keydown', esc); return () => window.removeEventListener('keydown', esc); }, []);

  const chosen = draft.tags.filter(t => t.on).map(t => t.tag);
  const file = files.find(f => f.name === draft.file) ?? null;
  const canVideo = !!draft.title.trim(), canPublish = canVideo && !!file;
  const done: Record<Step, boolean> = { details: canVideo && chosen.length > 0, video: !!file, publish: !!last?.ok };
  const go = (s: Step) => { if (s === 'video' && !canVideo) return; if (s === 'publish' && !canPublish && !job && !last) return; setStep(s); };

  return <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && close()}>
    <div className="modal publish-dialog" role="dialog" aria-modal="true" aria-labelledby="publish-h">
      <header>
        <div>
          <h2 id="publish-h">{tr('Publish to YouTube')}</h2>
          <p className="hint">{tr('Short {n}', { n })} · {plan.title} · {shortDuration(playedCut(plan).segments).toFixed(1)} s{plan.youtube ? ` · ${tr('linked to “{t}”: a new upload is a new video', { t: plan.youtube.video.title })}` : ''}</p>
        </div>
        <button className="quiet" onClick={close}>{job ? tr('Close: the upload carries on') : tr('Close')} ×</button>
      </header>

      <div className="pub-layout">
        <ol className="pub-rail" aria-label={tr('Steps')}>{STEPS.map((s, i) => {
          const state = step === s.id ? 'current' : (s.id === 'publish' && job) ? 'busy' : done[s.id] ? 'done' : 'todo';
          const sub = s.id === 'details' ? (chosen.length ? tr('{n} tags · {c}/500', { n: chosen.length, c: tagChars(chosen) }) : tr('title, description, tags'))
            : s.id === 'video' ? (file ? `${mb(file.bytes)} · ${draft.privacy}` : tr('an export, and who sees it'))
            : job ? tr('uploading…') : last ? (last.ok ? tr('on YouTube') : tr('failed')) : tr('send it');
          return <li key={s.id}><button type="button" className={`pub-step ${state}`} onClick={() => go(s.id)} aria-current={step === s.id ? 'step' : undefined}>
            <span className="pub-num">{state === 'done' ? '✓' : state === 'busy' ? <span className="run-spinner" /> : i + 1}</span>
            <span className="pub-step-text"><strong>{s.label}</strong><span className="hint">{sub}</span></span>
          </button></li>;
        })}</ol>

        <div className="pub-main">
          {step === 'details' && <Details doc={doc} plan={plan} draft={draft} edit={edit} setDraft={setDraft} choice={choice} onError={setError} />}
          {step === 'video' && <VideoStep plan={plan} doc={doc} board={board} voice={voice} sound={sound} files={files} onFiles={onFiles} draft={draft} edit={edit} rendering={rendering} />}
          {step === 'publish' && <PublishStep plan={plan} doc={doc} draft={draft} file={file} chosen={chosen} job={job} last={last} other={other} onUploading={onUploading} onError={setError} onBack={() => setStep('details')} />}
          {error && <p className="error" role="alert">{error}</p>}
        </div>
      </div>

      <footer className="pub-foot">
        <button className="quiet" onClick={() => setStep(step === 'publish' ? 'video' : 'details')} disabled={step === 'details' || !!job}>← {tr('Back')}</button>
        <span className="hint">{step === 'details' ? (canVideo ? tr('Next: pick the video and who sees it.') : tr('Give it a title first.'))
          : step === 'video' ? (file ? tr('Next: check it over and upload.') : tr('Pick an export, or render one here.'))
          : job ? tr('You can close this: the upload carries on, and the Short shows its progress.') : ''}</span>
        {step !== 'publish' && <button className="go" onClick={() => go(step === 'details' ? 'video' : 'publish')} disabled={step === 'details' ? !canVideo : !canPublish}>{tr('Next')} →</button>}
      </footer>
    </div>
  </div>;
}

/** Step 1: the title, description and tags, the model's draft of them, TubeBuddy's scores, and the SEO checklist. */
function Details({ doc, plan, draft, edit, setDraft, choice, onError }: {
  doc: StoryboardDoc; plan: ShortPlan; draft: ShortPublish; edit(p: Partial<ShortPublish>): void; setDraft(f: (d: ShortPublish) => ShortPublish): void; choice: EngineChoice; onError(e: string): void;
}) {
  const [writing, setWriting] = useState(false), [wrote, setWrote] = useState('');
  const [channelId, setChannelId] = useState(() => readTubeBuddy().channelId);
  const [token, setToken] = useState(() => readTubeBuddy().token);
  const [scoring, setScoring] = useState<{ done: number; of: number; tag: string } | null>(null);
  const [newTag, setNewTag] = useState('');
  const stop = useRef<AbortController | null>(null);
  useEffect(() => keep(localStorage, TUBEBUDDY_CHANNEL_KEY, channelId.trim()), [channelId]);
  useEffect(() => keep(sessionStorage, TUBEBUDDY_TOKEN_KEY, token.trim()), [token]);
  useEffect(() => () => stop.current?.abort(), []);

  const chosen = draft.tags.filter(t => t.on).map(t => t.tag), used = tagChars(chosen);
  const ranked = useMemo(() => draft.tags.map((t, i) => ({ t, i })).sort((a, b) => (b.t.weighted ?? -1) - (a.t.weighted ?? -1) || a.i - b.i).map(x => x.t), [draft.tags]);
  const scored = draft.tags.filter(t => t.weighted != null).length, unscored = draft.tags.filter(t => t.weighted == null && !t.error);
  const best = ranked.find(t => t.weighted != null);
  const hashtags = (draft.description.match(/(^|\s)#[\p{L}\p{N}_]+/gu) ?? []).length;
  /** Picks the best-scored tags that fit the 500-character field (unscored ones after, in order). */
  const pickBest = (tags: PublishTag[]) => {
    const order = [...tags].sort((a, b) => (b.weighted ?? -1) - (a.weighted ?? -1));
    const fit = new Set(tagsWithinLimit(order.filter(t => !t.error).map(t => t.tag), TAG_FIELD));
    return tags.map(t => ({ ...t, on: fit.has(t.tag) }));
  };

  /** The model's draft into the dialog; the tags it added, for scoring next. */
  const write = async (): Promise<string[]> => {
    setWriting(true); setWrote(''); onError('');
    try {
      const r = await shortsApi.writePublish(doc.id, plan.id, { engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }) });
      setDraft(d => {
        const have = new Set(d.tags.map(t => t.tag.toLowerCase()));
        const tags = pickBest([...d.tags, ...r.tags.filter(t => !have.has(t.toLowerCase())).map(tag => ({ tag, on: true }))]);
        const untouched = !d.updated || d.title === plan.title;
        return { ...d, titles: r.titles, title: untouched ? r.titles[0] : d.title, description: `${r.description}${r.hashtags.length ? `\n\n${r.hashtags.join(' ')}` : ''}`, tags };
      });
      setWrote(tr('Drafted by {engine} {model} in {s} s{cost}.', { engine: r.engine, model: r.model, s: Math.round(r.seconds), cost: r.cost ? ` · $${r.cost.toFixed(2)}` : '' }));
      return r.tags;
    } catch (e) { onError((e as Error).message); return []; }
    finally { setWriting(false); }
  };

  const score = async (only?: string[]) => {
    if (!channelId.trim() || !token.trim()) return onError(tr('Sign in to TubeBuddy to score the tags.'));
    onError('');
    const queue = only ?? unscored.map(t => t.tag), controller = new AbortController();
    stop.current = controller;
    for (let i = 0; i < queue.length && !controller.signal.aborted; i++) {
      setScoring({ done: i, of: queue.length, tag: queue[i] });
      try {
        const s = await tagExplorerApi.score(doc.id, { tag: queue[i], channelId: channelId.trim(), channelToken: token.trim(), region: 'us', language: 'en' }, controller.signal);
        setDraft(d => ({ ...d, tags: d.tags.map(t => t.tag === queue[i] ? { tag: t.tag, on: t.on, weighted: s.WeightedScore, rating: s.WeightedScoreRating ?? s.ScoreDescription, volume: s.SearchVolume, competition: s.Competition } : t) }));
      } catch (e) {
        if (controller.signal.aborted) break;
        const message = (e as Error).message;
        if (/rejected the channel/i.test(message)) { onError(message); break; }
        setDraft(d => ({ ...d, tags: d.tags.map(t => t.tag === queue[i] ? { ...t, error: message } : t) }));
      }
    }
    setScoring(null);
    stop.current = null;
    if (!controller.signal.aborted) setDraft(d => ({ ...d, tags: pickBest(d.tags), title: bestTitle(d) }));
  };

  /** Of the model's titles, the one carrying the most of the tags' weighted score; the title as it is if it was edited by hand. */
  const bestTitle = (d: ShortPublish) => {
    if (!d.titles?.length || !d.titles.includes(d.title)) return d.title;
    const worth = (title: string) => d.tags.reduce((n, t) => n + (t.weighted != null && titleHas(title, t.tag) ? t.weighted : 0), 0);
    return [...d.titles].sort((a, b) => worth(b) - worth(a))[0];
  };

  // A Short opened with no draft is filled in by itself: the model drafts, TubeBuddy scores its tags, the best that fit
  // are picked and the title that carries them is chosen. Each stage shows as it goes; anything can be changed after.
  const [auto, setAuto] = useState(false);
  useEffect(() => {
    if (draft.tags.length || !choice.ready || auto) return;
    setAuto(true);
    (async () => {
      const tags = await write();
      if (tags.length && channelId.trim() && token.trim()) await score(tags);
    })();
  }, [choice.ready]);

  const addTag = () => {
    const tag = newTag.replace(/[<>,#]/g, ' ').replace(/\s+/g, ' ').trim();
    if (tag.length < 2 || tag.length > 70 || draft.tags.some(t => t.tag.toLowerCase() === tag.toLowerCase())) return;
    edit({ tags: [...draft.tags, { tag, on: used + tag.length + 2 <= TAG_FIELD }] });
    setNewTag('');
  };

  const checks: { state: 'ok' | 'warn' | 'todo'; text: string }[] = [
    draft.title.length && draft.title.length <= 70 ? { state: 'ok', text: tr('The title shows whole on phones ({n}/70)', { n: draft.title.length }) } : { state: 'warn', text: draft.title.length ? tr('The title runs {n} characters: phones cut it after about 70', { n: draft.title.length }) : tr('Give it a title') },
    !best ? { state: 'todo', text: tr('Score the tags to check the title against the best one') } : titleHas(draft.title, best.tag) ? { state: 'ok', text: tr('The title uses your best tag, “{t}”', { t: best.tag }) } : { state: 'warn', text: tr('The title doesn\'t use your best tag, “{t}” ({s})', { t: best.tag, s: Math.round(best.weighted ?? 0) }) },
    used >= 300 ? { state: 'ok', text: tr('The tags fill {n} of 500 characters', { n: used }) } : { state: 'warn', text: chosen.length ? tr('The tags fill only {n} of 500 characters: add more', { n: used }) : tr('No tags yet: draft them with the model') },
    /youtu\.be\/|youtube\.com\/watch/.test(draft.description) ? { state: 'ok', text: tr('The description links the full video') } : { state: 'warn', text: tr('The description doesn\'t link the full video') },
    hashtags >= 1 && hashtags <= 3 ? { state: 'ok', text: tr('{n} hashtags: YouTube shows them above the title', { n: hashtags }) } : { state: 'warn', text: hashtags ? tr('{n} hashtags: YouTube shows only the first 3', { n: hashtags }) : tr('No hashtags in the description') },
  ];

  return <div className="pub-cols">
    <div className="pub-col">
      <div className="pub-write">
        <button className="go" onClick={async () => { const t = await write(); if (t.length && channelId.trim() && token.trim()) await score(t); }} disabled={writing || !!scoring || !choice.ready}>{writing ? <><span className="run-spinner" /> {tr('Drafting…')}</> : draft.tags.length ? tr('Draft again with the model') : tr('Draft with the model')}</button>
        <span className="hint">{writing ? tr('Step 1 of 2: the model reads what is said in the Short…') : scoring && auto ? tr('Step 2 of 2: TubeBuddy scores the tags, then the best are picked') : wrote || tr('titles, description, tags and hashtags from what is said in it')}</span>
      </div>
      <EngineNote choice={choice} />
      <label className="pub-field">
        <span className="field-label">{tr('Title')}<span className={draft.title.length > 70 ? 'warn' : ''}>{draft.title.length}/100</span></span>
        <input value={draft.title} maxLength={100} onChange={e => edit({ title: e.target.value })} />
      </label>
      {!!draft.titles?.length && <div className="pub-titles">{draft.titles.map(t => <button key={t} type="button" className={`pub-title-choice${t === draft.title ? ' on' : ''}`} onClick={() => edit({ title: t })}>{t}</button>)}</div>}
      <label className="pub-field">
        <span className="field-label">{tr('Description')}<span>{draft.description.length}/5000</span></span>
        <textarea rows={7} value={draft.description} maxLength={5000} onChange={e => edit({ description: e.target.value })} />
        <span className="hint">{tr('Its first line shows under the Short. Hashtags at the end; the first three show above the title.')}</span>
      </label>
      <section className="pub-checks" aria-labelledby="pub-checks-h">
        <h4 id="pub-checks-h">{tr('SEO check')}</h4>
        <ul>{checks.map((c, i) => <li key={i} className={c.state}><span aria-hidden="true">{c.state === 'ok' ? '✓' : c.state === 'warn' ? '!' : '○'}</span>{c.text}</li>)}</ul>
      </section>
    </div>

    <section className="pub-col pub-tags" aria-labelledby="pub-tags-h">
      <div className="pub-tags-head">
        <h4 id="pub-tags-h">{tr('Tags')}<span className="hint">{tr('scored by TubeBuddy')}</span></h4>
        <span className={`pub-count${used > TAG_FIELD ? ' over' : ''}`}>{used}/500</span>
      </div>
      <div className="pub-meter" aria-hidden="true"><i style={{ width: `${Math.min(100, used / TAG_FIELD * 100)}%` }} /></div>
      <TubeBuddyConnect onChange={c => { setChannelId(c.channelId); setToken(c.token); }} />
      <div className="pub-tag-actions">
        {scoring
          ? <button className="quiet" onClick={() => stop.current?.abort()}>{tr('Stop scoring')}</button>
          : <button className="quiet" onClick={() => score()} disabled={!unscored.length}>{unscored.length ? tr('Score {n} with TubeBuddy · ~{t}', { n: unscored.length, t: clock(unscored.length * TAG_SCORE_INTERVAL_MS / 1000) }) : scored ? tr('All scored') : tr('Score with TubeBuddy')}</button>}
        <button className="quiet" onClick={() => edit({ tags: pickBest(draft.tags) })} disabled={!draft.tags.length || !!scoring} data-tooltip={tr('The best-scored tags that fit the 500 characters')}>{tr('Pick the best that fit')}</button>
      </div>
      {scoring && <div className="pub-progress" role="status">
        <span>{tr('Scoring {n} of {of}: “{t}”', { n: scoring.done + 1, of: scoring.of, t: scoring.tag })} · {tr('about {t} left', { t: clock((scoring.of - scoring.done) * TAG_SCORE_INTERVAL_MS / 1000) })}</span>
        <span className="run-bar static"><b style={{ width: `${scoring.done / scoring.of * 100}%` }} /><i /></span>
      </div>}
      {draft.tags.length
        ? <ol className="pub-tag-list">{ranked.map(t => <li key={t.tag} className={t.on ? 'on' : ''}>
          <label><input type="checkbox" checked={t.on} onChange={e => edit({ tags: draft.tags.map(x => x.tag === t.tag ? { ...x, on: e.target.checked } : x) })} /><span className="pub-tag-text">{t.tag}</span></label>
          {t.weighted != null
            ? <span className={`pub-score ${t.weighted >= 60 ? 'good' : t.weighted >= 35 ? 'fair' : 'poor'}`} title={tr('Search volume {v} · competition {c}', { v: t.volume ?? '—', c: t.competition ?? '—' })}>
              <span className="pub-score-bar"><i style={{ width: `${Math.max(4, Math.min(100, t.weighted))}%` }} /></span>{Math.round(t.weighted)}<span className="hint">{t.rating ?? ''}</span></span>
            : t.error ? <span className="pub-score failed" title={t.error}>{tr('not scored')}</span>
            : <span className="pub-score todo">{scoring?.tag === t.tag ? <><span className="run-spinner" /> {tr('scoring')}</> : '—'}</span>}
          <button type="button" className="quiet" onClick={() => edit({ tags: draft.tags.filter(x => x.tag !== t.tag) })} aria-label={tr('Remove “{t}”', { t: t.tag })}>×</button>
        </li>)}</ol>
        : <p className="hint pub-empty">{tr('No tags yet. Draft them with the model, or add your own below.')}</p>}
      <form className="pub-add" onSubmit={e => { e.preventDefault(); addTag(); }}>
        <input value={newTag} onChange={e => setNewTag(e.target.value)} placeholder={tr('Add a tag')} maxLength={70} />
        <button className="quiet" type="submit" disabled={newTag.trim().length < 2}>{tr('Add')}</button>
      </form>
    </section>
  </div>;
}

/** Step 2: which export goes up (or a new one rendered here), and who sees it. */
function VideoStep({ plan, doc, board, voice, sound, files, onFiles, draft, edit, rendering }: {
  plan: ShortPlan; doc: StoryboardDoc; board: StoryboardDoc | null; voice: VoiceStatus | null; sound: SoundStatus | null; files: VideoFile[]; onFiles(): void;
  draft: ShortPublish; edit(p: Partial<ShortPublish>): void; rendering: { current: boolean };
}) {
  const { settings, setSettings, size, render, cancel, going } = useShortRender(plan, doc, board, voice, sound);
  const [waiting, setProgress] = useState<ExportProgress | null>(null), [renderError, setRenderError] = useState('');
  const progress = waiting ?? going;
  const abort = useRef<AbortController | null>(null);
  useEffect(() => () => abort.current?.abort(), []);
  // The newest export is picked when none is.
  useEffect(() => { if (!draft.file && files[0]) edit({ file: files[0].name }); }, [files.length]);
  const changed = plan.edited ?? plan.passes?.at(-1)?.at ?? plan.created;

  const renderNow = async () => {
    setRenderError(''); rendering.current = true;
    const c = new AbortController(); abort.current = c;
    setProgress({ frame: 0, frames: 1, fps: 0, phase: 'rendering' });
    try { const f = await render(setProgress, c.signal); onFiles(); edit({ file: f.name }); }
    catch (e) { if ((e as Error).name !== 'AbortError') setRenderError((e as Error).message); }
    finally { setProgress(null); rendering.current = false; abort.current = null; }
  };

  return <div className="pub-video">
    <section aria-labelledby="pub-file-h">
      <h4 id="pub-file-h">{tr('The video')}<span className="hint">{tr('one of this Short\'s exports')}</span></h4>
      <ul className="pub-files">{files.map((f, i) => {
        const old = f.created < changed;
        return <li key={f.name}><label className={`pub-file${draft.file === f.name ? ' on' : ''}`}>
          <input type="radio" name="pub-file" checked={draft.file === f.name} onChange={() => edit({ file: f.name })} disabled={!!progress} />
          <span className="pub-file-main"><strong>{new Date(f.created).toLocaleString(lang, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</strong>
            <span className="hint">{mb(f.bytes)}{f.subtitles ? ` · ${tr('with subtitles')}` : ''} · {f.name.replace(/\.mp4$/, '').slice(-28)}</span></span>
          {i === 0 && <span className="pick-chip suggested">{tr('Newest')}</span>}
          {old && <span className="pick-chip warn" title={tr('The cut or camera changed after this was made')}>{tr('Before the last edit')}</span>}
        </label></li>;
      })}
        <li className="pub-render">
          <div className="pub-render-head"><strong>{tr('Render a new one')}</strong><span className="hint">{size.width} × {size.height} · {settings.fps} {tr('fps')}</span></div>
          <div className="pub-render-opts">
            <div className="seg-btns" role="radiogroup" aria-label={tr('Size')}>{SIZES.map(s => <button key={s.id} role="radio" aria-checked={settings.size === s.id} disabled={!!progress} onClick={() => setSettings(v => ({ ...v, size: s.id }))}>{s.id}</button>)}</div>
            <div className="seg-btns" role="radiogroup" aria-label={tr('Frame rate')}>{RATES.map(r => <button key={r} role="radio" aria-checked={settings.fps === r} disabled={!!progress} onClick={() => setSettings(v => ({ ...v, fps: r }))}>{r}</button>)}</div>
            <div className="seg-btns" role="radiogroup" aria-label={tr('Quality')}>{QUALITIES.map(q => <button key={q.id} role="radio" aria-checked={settings.quality === q.id} disabled={!!progress} onClick={() => setSettings(v => ({ ...v, quality: q.id }))}>{q.label}</button>)}</div>
            {progress ? <button className="quiet" onClick={cancel}>{tr('Stop')}</button> : <button className="go" onClick={renderNow}>{tr('Render')}</button>}
          </div>
          {progress && <div className="pub-progress" role="status">
            <span>{progress.phase === 'muxing' ? tr('Adding the sound and writing the MP4…') : tr('Rendering frame {n} of {of}', { n: progress.frame, of: progress.frames })}</span>
            <span className="run-bar static"><b style={{ width: `${progress.frame / Math.max(1, progress.frames) * 100}%` }} /><i /></span>
          </div>}
          {renderError && <p className="error">{renderError}</p>}
        </li>
      </ul>
    </section>

    <section aria-labelledby="pub-privacy-h">
      <h4 id="pub-privacy-h">{tr('Who sees it')}</h4>
      <div className="pub-privacy" role="radiogroup" aria-label={tr('Privacy')}>{PRIVACY.map(p => <label key={p.id} className={`pub-privacy-choice${draft.privacy === p.id ? ' on' : ''}`}>
        <input type="radio" name="pub-privacy" checked={draft.privacy === p.id} onChange={() => edit({ privacy: p.id })} />
        <strong>{p.label}</strong><span className="hint">{p.hint}</span>
      </label>)}</div>
      <p className="pub-note">{tr('YouTube keeps uploads from a Google project it has not verified Private until the project passes Google\'s audit. Pick what you want: after the upload the app says what YouTube set, and links straight to it in Studio.')}</p>
      <p className="hint">{tr('Made for kids: no · Category: Education · YouTube makes it a Short by itself (vertical, under 3 minutes).')}</p>
    </section>
  </div>;
}

/** Step 3: everything that goes up, the upload button, then the upload as a timeline and what YouTube did with it. */
function PublishStep({ plan, doc, draft, file, chosen, job, last, other, onUploading, onError, onBack }: {
  plan: ShortPlan; doc: StoryboardDoc; draft: ShortPublish; file: VideoFile | null; chosen: string[];
  job: UploadJob | null; last: UploadJob | null; other: UploadJob | null; onUploading(): void; onError(e: string): void; onBack(): void;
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
    if (!file) return;
    setStarting(true); onError('');
    try { await shortsApi.upload(doc.id, plan.id, { file: file.name, title: draft.title.trim(), description: draft.description, tags: chosen, privacy: draft.privacy }); onUploading(); }
    catch (e) { onError((e as Error).message); }
    finally { setStarting(false); }
  };
  const shown = job ?? last;

  return <div className="pub-publish">
    {!shown && <>
      <section className="pub-summary" aria-label={tr('What goes up')}>
        <dl>
          <div><dt>{tr('Title')}</dt><dd>{draft.title}</dd></div>
          <div><dt>{tr('Description')}</dt><dd className="pub-desc">{draft.description || <span className="hint">{tr('none')}</span>}</dd></div>
          <div><dt>{tr('Tags')}</dt><dd>{chosen.length ? `${chosen.length} · ${chosen.slice(0, 6).join(', ')}${chosen.length > 6 ? '…' : ''}` : <span className="hint">{tr('none')}</span>}</dd></div>
          <div><dt>{tr('Video')}</dt><dd>{file ? `${mb(file.bytes)} · ${new Date(file.created).toLocaleString(lang, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}` : '—'}</dd></div>
          <div><dt>{tr('Who sees it')}</dt><dd>{PRIVACY.find(p => p.id === draft.privacy)?.label}</dd></div>
        </dl>
        <button type="button" className="quiet" onClick={onBack}>{tr('Change')}</button>
      </section>
      {conn && !conn.canUpload && <div className="pub-callout">
        <strong>{tr('YouTube needs your permission to upload, once.')}</strong>
        <span>{tr('The app was allowed to read your channel, not to upload to it. Allow it in the browser, then come back.')}</span>
        <button className="go" onClick={allow} disabled={asking}>{asking ? <><span className="run-spinner" /> {tr('Waiting for Google…')}</> : tr('Allow uploads')}</button>
      </div>}
      {other && <p className="pub-note">{tr('“{t}” is uploading: one upload at a time.', { t: other.title })}</p>}
      <button className="go pub-upload" onClick={start} disabled={!file || !conn?.canUpload || starting || !!other}>
        {starting ? <><span className="run-spinner" /> {tr('Starting…')}</> : tr('Upload to YouTube as {p}', { p: PRIVACY.find(p => p.id === draft.privacy)?.label ?? draft.privacy })}
      </button>
    </>}
    {shown && <UploadTimeline job={shown} live={!!job} onAgain={() => { onError(''); start(); }} />}
  </div>;
}

/** The upload as it goes: each step with its state, what it is doing and how long it took; then the outcome. */
export function UploadTimeline({ job, live, onAgain }: { job: UploadJob; live: boolean; onAgain?(): void }) {
  const [, tick] = useState(0);
  useEffect(() => { if (!live) return; const t = setInterval(() => tick(n => n + 1), 1000); return () => clearInterval(t); }, [live]);
  // The sending speed, from the bytes in at the last few polls.
  const samples = useRef<{ t: number; sent: number }[]>([]);
  useEffect(() => { samples.current = [...samples.current, { t: Date.now(), sent: job.sent }].slice(-6); }, [job.sent]);
  const s = samples.current, rate = s.length > 1 ? (s[s.length - 1].sent - s[0].sent) / Math.max(0.5, (s[s.length - 1].t - s[0].t) / 1000) : 0;
  const LABEL: Record<UploadStep['id'], string> = { upload: tr('Send the video to YouTube'), process: tr('YouTube processes it'), thumbnail: tr('Set the thumbnail'), link: job.short ? tr('Link it to this Short') : tr('Link it to this board') };
  const kept = job.ok && job.privacy && job.privacy !== job.requested;
  return <div className="pub-timeline">
    <ol>{job.steps.map(st => {
      const took = st.started ? ((st.ended ?? Date.now()) - st.started) / 1000 : 0;
      return <li key={st.id} className={st.state}>
        <span className="pub-dot" aria-hidden="true">{st.state === 'done' ? '✓' : st.state === 'failed' ? '✕' : st.state === 'active' ? <span className="run-spinner" /> : ''}</span>
        <div className="pub-tl-main">
          <strong>{LABEL[st.id]}</strong>
          <span className="hint">{st.detail ?? (st.state === 'pending' ? tr('waiting') : '')}{st.id === 'upload' && st.state === 'active' && rate > 0 ? ` · ${mb(rate)}/s · ${tr('about {t} left', { t: clock((job.bytes - job.sent) / rate) })}` : ''}</span>
          {st.id === 'upload' && st.state === 'active' && <span className="run-bar static"><b style={{ width: `${job.sent / Math.max(1, job.bytes) * 100}%` }} /><i /></span>}
        </div>
        <span className="hint mono">{took ? clock(took) : ''}</span>
      </li>;
    })}</ol>
    {job.ok && job.videoId && <div className={`pub-result${kept ? ' kept' : ''}`}>
      <strong>{kept ? tr('On YouTube, but YouTube kept it {p}', { p: job.privacy ?? '' }) : tr('On YouTube as {p}', { p: job.privacy ?? job.requested })}</strong>
      {kept && <span>{tr('Uploads from a Google project YouTube has not verified stay private until the project passes Google\'s audit. Make it {p} in Studio: one click.', { p: job.requested })}</span>}
      <span className="pub-result-links">
        <a className="go" href={`https://studio.youtube.com/video/${job.videoId}/edit`} target="_blank" rel="noreferrer">{kept ? tr('Make it {p} in Studio', { p: job.requested }) : tr('Open in Studio')} ↗</a>
        <a className="quiet" href={job.short ? `https://www.youtube.com/shorts/${job.videoId}` : `https://www.youtube.com/watch?v=${job.videoId}`} target="_blank" rel="noreferrer">{tr('Watch on YouTube')} ↗</a>
      </span>
    </div>}
    {job.ok === false && <div className="pub-result failed">
      <strong>{tr('The upload did not go through')}</strong>
      <span>{job.error}</span>
      {onAgain && <span className="pub-result-links"><button className="go" onClick={onAgain}>{tr('Try again')}</button></span>}
    </div>}
  </div>;
}
