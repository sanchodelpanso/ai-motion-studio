import { tr } from '../i18n/index.ts';
import { X } from 'lucide-react';
import { useRef, useState, type ClipboardEvent, type DragEvent } from 'react';
import { api } from './scenes-api.ts';

/** Pictures an agent can look at; GIFs upload fine for the studio, but a model is never shown one. */
const PICTURE = /^image\/(png|jpeg|webp)$/;

/**
 * Style references: thumbnails of pictures stored under scenes/refs/, which a shot run hands the agent.
 * Pick, drop or paste pictures to add them.
 */
export default function RefStrip({ refs, onChange, label, max = 6 }: { refs: string[]; onChange(refs: string[]): Promise<void>; label: string; max?: number }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const [error, setError] = useState('');

  const add = async (files: File[]) => {
    const pictures = files.filter(f => PICTURE.test(f.type)).slice(0, Math.max(0, max - refs.length));
    if (!pictures.length) { if (files.length) setError('Use PNG, JPEG or WebP pictures.'); return; }
    setBusy(true); setError('');
    try {
      const paths = [];
      for (const file of pictures) paths.push((await api.uploadReference(file)).path);
      await onChange([...refs, ...paths]);
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  };
  const drop = (e: DragEvent) => { e.preventDefault(); setOver(false); add([...e.dataTransfer.files]); };
  const paste = (e: ClipboardEvent) => { const files = [...e.clipboardData.files]; if (files.length) { e.preventDefault(); add(files); } };

  return (
    <div>
      <div className={`refs${over ? ' drop' : ''}`} aria-label={label} onDragOver={e => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={drop} onPaste={paste}>
        {refs.map(ref => (
          <figure className="ref" key={ref} style={{ margin: 0 }}>
            <a href={`/scenes/${ref}`} target="_blank" rel="noreferrer"><img src={`/scenes/${ref}`} alt="" /></a>
            <button type="button" aria-label={`Remove ${ref.replace(/^refs\//, '')}`} onClick={() => onChange(refs.filter(r => r !== ref))}><X className="glyph" /></button>
          </figure>
        ))}
        {refs.length < max && (
          <button type="button" className="ref-add" disabled={busy} onClick={() => input.current?.click()}>{busy ? tr('Adding…') : tr('+ Add pictures')}</button>
        )}
        <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" multiple hidden onChange={e => { add([...e.target.files ?? []]); e.target.value = ''; }} />
      </div>
      {error && <p className="error">{error}</p>}
    </div>
  );
}
