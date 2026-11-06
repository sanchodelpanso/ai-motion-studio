// The pictures attached to a comment, as its dialogs show them: each as a small preview (opens full size, can be
// taken off), and a button to attach more from the computer (several at once). Pasting and dropping are the dialog's.
import { useRef } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { tr } from '../i18n/index.ts';
import { noteImageUrl } from './ScenePlayer.tsx';

/** At most this many pictures on one comment (the server keeps the same limit). */
export const MAX_NOTE_PICTURES = 12;

export default function NotePictures({ images, busy, error, onAdd, onRemove }: {
  images: string[]; busy: boolean; error: string;
  onAdd(files: File[]): void; onRemove(index: number): void;
}) {
  const input = useRef<HTMLInputElement>(null), full = images.length >= MAX_NOTE_PICTURES;
  return <div className="comment-attach-area">
    {!!images.length && <div className="comment-attached-list">
      {images.map((src, i) => <div key={`${src}-${i}`} className="comment-attached-preview">
        <a href={noteImageUrl(src)} target="_blank" rel="noreferrer" title={tr('Open full image')}><img src={noteImageUrl(src)} alt={`${tr('Attached reference')} ${i + 1}`} /></a>
        <button type="button" className="comment-remove-attach" aria-label={tr('Remove image')} title={tr('Remove image')} onClick={() => onRemove(i)}><X className="glyph" /></button>
      </div>)}
    </div>}
    {busy ? <div className="comment-attach-loading"><span className="scene-spinner" /> {tr('Uploading image…')}</div>
      : !full && <div className="comment-attach-bar">
        <button type="button" className="quiet comment-attach-btn" onClick={() => input.current?.click()} title={tr('Attach image from computer (or paste with Cmd+V / Ctrl+V)')}><ImagePlus />{images.length ? tr('Attach another') : tr('Attach image')}</button>
        <span className="comment-attach-tip">{tr('or paste (Ctrl/Cmd+V)')}</span>
      </div>}
    <input ref={input} type="file" multiple accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={e => { const files = [...(e.target.files ?? [])]; if (files.length) onAdd(files); e.target.value = ''; }} />
    {error && <p className="error comment-attach-error">{error}</p>}
  </div>;
}

/** The images of a paste or a drop, in order. */
export const imagesIn = (list: DataTransferItemList | FileList | undefined | null): File[] =>
  !list ? [] : [...list].flatMap(x => x instanceof File ? (x.type.startsWith('image/') ? [x] : []) : x.kind === 'file' && x.type.startsWith('image/') ? [x.getAsFile()!].filter(Boolean) : []);
