// Thumbnails: describe the picture, pick one of the video's 2D looks, and a model draws it as a still frame in that
// look. Every run adds versions beside the old ones; each can be downloaded as a PNG or deleted.
import { lang, tr } from '../i18n/index.ts';
import { andSpend } from '../agents/spend.ts';
import { useEffect, useRef, useState } from 'react';
import { thumbnailApi } from './api.ts';
import { EmptyState } from './Navigation.tsx';
import { chatInsert } from '../chat/context.ts';
import { Image as ImageIcon } from 'lucide-react';
import { useAssetGeneration } from './asset-images.ts';
import { EngineNote, store, useEngine } from './engine.tsx';
import { MAX_THUMBNAIL_COUNT, MAX_THUMBNAIL_PROMPT, drawThumbnail, thumbnailLooks, type ThumbnailStatus } from './thumbnail.ts';
import type { StoryboardDoc, Thumbnail } from './types.ts';

const LOOK_KEY = (board: string) => `cs-motion.storyboard.thumbnail-look.${board}`;
const when = (at: number) => new Date(at).toLocaleString(lang, { dateStyle: 'medium', timeStyle: 'short' });

function ThumbnailCard({ doc, thumb, onPrompt, onDeleted }: { doc: StoryboardDoc; thumb: Thumbnail; onPrompt(p: string): void; onDeleted(): void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [broken, setBroken] = useState(false);
  // The video's pictures (pic()) arrive after the first paint: draw again when they do.
  const assets = useAssetGeneration();
  useEffect(() => {
    // The look's faces may still be loading on first paint: draw again once they are.
    const draw = () => { if (canvas.current) setBroken(!drawThumbnail(canvas.current, thumb.style, thumb.code)); };
    draw();
    document.fonts?.ready.then(draw);
  }, [thumb.style, thumb.code, assets]);
  const download = () => {
    const a = document.createElement('a');
    a.href = canvas.current!.toDataURL('image/png');
    a.download = `${doc.id}-thumbnail-${thumb.id}.png`;
    a.click();
  };
  const remove = async () => {
    if (!confirm('Delete this thumbnail? It cannot be put back.')) return;
    await thumbnailApi.remove(doc.id, thumb.id);
    onDeleted();
  };
  return <figure className="thumbnail-card">
    <canvas ref={canvas} width={1600} height={900} aria-label={`Thumbnail: ${thumb.prompt}`} />
    {broken && <p className="error">{tr('This thumbnail does not draw.')}</p>}
    <figcaption>
      <p className="thumbnail-prompt">{thumb.prompt}</p>
      <p className="hint">{thumb.lookName} · {thumb.engine} {thumb.model} · {when(thumb.at)}{andSpend(thumb.cost)}</p>
      <div className="thumbnail-actions">
        <button disabled={broken} onClick={download}>{tr('Download PNG')}</button>
        <button className="quiet" onClick={() => onPrompt(thumb.prompt)}>{tr('Reuse prompt')}</button>
        <button className="quiet" onClick={remove}>{tr('Delete')}</button>
      </div>
    </figcaption>
  </figure>;
}

export default function ThumbnailPanel({ doc, onRefresh, onOpenLook }: { doc: StoryboardDoc; onRefresh(): void; onOpenLook?(): void }) {
  const choice = useEngine({ tools: false });
  const looks = thumbnailLooks(doc);
  const [look, setLook] = useState(() => store.get(LOOK_KEY(doc.id), doc.look2d ?? ''));
  const chosen = looks.find(l => l.id === look) ?? looks.find(l => l.id === doc.look2d) ?? looks[0];
  useEffect(() => { if (chosen) store.set(LOOK_KEY(doc.id), chosen.id); }, [chosen?.id]);
  const [prompt, setPrompt] = useState('');
  const [count, setCount] = useState(2);
  const [status, setStatus] = useState<ThumbnailStatus>({ job: null, last: null });
  const [error, setError] = useState('');
  const seen = useRef(-1);

  // Follow a run: refresh the storyboard as each thumbnail is saved, and once it ends.
  useEffect(() => {
    let alive = true, timer = 0;
    const poll = async () => {
      try {
        const next = await thumbnailApi.status(doc.id);
        if (!alive) return;
        const mark = (next.job?.done ?? 0) + (next.last?.finished ?? 0);
        if (seen.current >= 0 && mark !== seen.current) onRefresh();
        seen.current = mark;
        setStatus(next);
        timer = window.setTimeout(poll, next.job ? 2000 : 10000);
      } catch { if (alive) timer = window.setTimeout(poll, 5000); }
    };
    poll();
    return () => { alive = false; clearTimeout(timer); };
  }, [doc.id, status.job?.id]);

  const job = status.job, last = status.last;
  const generate = async () => {
    if (!chosen) return;
    setError('');
    try {
      const started = await thumbnailApi.start(doc.id, { look: chosen.id, prompt, count, engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }) });
      setStatus(s => ({ ...s, job: started }));
    } catch (e) { setError((e as Error).message); }
  };
  const thumbs = doc.thumbnails ?? [];

  return <section aria-labelledby="thumbnails-h">
    <h2 className="visually-hidden" id="thumbnails-h">{tr('Thumbnails')}</h2>
    {/* A video drawn from its motion graph has no 2D look to draw in: the chat makes its thumbnails (an image model letters the whole picture). */}
    {!looks.length ? (doc.looks2d?.length || !doc.scenes.length
      ? <div className="workspace-empty"><p>{tr('No 2D look has a style yet. Try a look in')} <strong>{tr('Look & style')}</strong> {tr('first, then draw thumbnails in it.')}</p>
        {onOpenLook && <button type="button" className="go" onClick={onOpenLook}>{tr('Open Look & style')}</button>}</div>
      : <EmptyState icon={<ImageIcon />} title={thumbs.length ? tr('More thumbnails come from the chat') : tr('No thumbnails yet')}
        action={{ label: tr('Ask the chat for thumbnails'), onClick: () => chatInsert(tr('Make three thumbnail options for this video: one bold claim each, headline lettered in the picture.')) }}>
        {tr('The chat writes three ideas from the script and has an image model letter each one, headline included. They appear here to compare.')}
      </EmptyState>) : <div className="thumbnail-form">
      <label className="field"><span className="field-label">{tr('Art direction')}</span>
        <select value={chosen?.id ?? ''} onChange={e => setLook(e.target.value)} disabled={!!job}>
          {looks.map(l => <option key={l.id} value={l.id}>{l.name}{l.id === doc.look2d ? tr(' (produced in)') : ''}</option>)}
        </select>
      </label>
      <label className="field"><span className="field-label">{tr('Prompt')}<span>{prompt.length}/{MAX_THUMBNAIL_PROMPT}</span></span>
        <textarea rows={4} maxLength={MAX_THUMBNAIL_PROMPT} value={prompt} disabled={!!job} onChange={e => setPrompt(e.target.value)}
          placeholder={`e.g. A giant magnifying glass over a row of array boxes, one glowing; big words "O(1) vs O(n)"`} />
      </label>
      <label className="field"><span className="field-label">{tr('Versions')}<span>{tr('each costs a model call')}</span></span>
        <select value={count} disabled={!!job} onChange={e => setCount(Number(e.target.value))}>
          {Array.from({ length: MAX_THUMBNAIL_COUNT }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
        </select>
      </label>
      <EngineNote choice={choice} />
      <div className="thumbnail-actions">
        {job ? <>
          <span role="status">{tr('Drawing')} {job.done}/{job.count}…</span>
          <button className="quiet" onClick={() => thumbnailApi.cancel(doc.id)}>{tr('Stop')}</button>
        </> : <button className="go" disabled={!prompt.trim() || !choice.ready} onClick={generate}>{tr('Generate thumbnail')}{count > 1 ? 's' : ''}</button>}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {!job && last && !last.ok && <p className="error">{tr('The last run failed:')} {last.error}</p>}
    </div>}
    {!!thumbs.length && <div className="thumbnail-grid">
      {thumbs.map(t => <ThumbnailCard key={t.id} doc={doc} thumb={t} onPrompt={setPrompt} onDeleted={onRefresh} />)}
    </div>}
  </section>;
}
