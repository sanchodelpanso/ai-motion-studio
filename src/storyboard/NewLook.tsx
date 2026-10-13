// Making a new look from a storyboard, to try it at once: read from the presentation the video was planned from,
// written from the storyboard's plan, or described in words with pictures. Each lands in the look library. The deck
// and plan runs go on in the dev server if the modal is closed; their look shows in the library when they end.
import { tr } from '../i18n/index.ts';
import { useEffect, useRef, useState } from 'react';
import BoardLook from '../looks/BoardLook.tsx';
import DeckLook from '../looks/DeckLook.tsx';
import { libraryApi, type LibraryLook } from '../looks/library.ts';
import { useEngine } from './engine.tsx';
import RefStrip from './RefStrip.tsx';
import { Overlay } from './LookPicker.tsx';
import type { StoryboardDoc } from './types.ts';

/** A look from words and pictures alone: saved to the library as it is, with nothing run. */
function DescribedLook({ disabled, onMade }: { disabled: boolean; onMade(look: LibraryLook): void }) {
  const [name, setName] = useState('');
  const [notes, setNotes] = useState('');
  const [refs, setRefs] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const create = async () => {
    setBusy(true); setError('');
    try { onMade(await libraryApi.create({ name: name.trim(), notes: notes.trim(), refs })); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  };
  return <div className="new-look-described">
    <input value={name} onChange={e => setName(e.target.value)} placeholder={tr('Name, e.g. Warm Paper Diagrams')} aria-label={tr('Look name')} disabled={disabled || busy} maxLength={80} />
    <textarea rows={3} value={notes} onChange={e => setNotes(e.target.value)} disabled={disabled || busy} aria-label={tr('How the look looks')}
      placeholder={tr('Palette, line, shading, type, how things move, what to avoid. e.g. Two inks on warm paper, thick even outlines, flat colour, labels in a condensed grotesque.')} />
    <RefStrip label={tr('Pictures of the look')} refs={refs} onChange={async next => setRefs(next)} />
    <div className="actions">
      <button type="button" className="go" disabled={disabled || busy || !name.trim() || (!notes.trim() && !refs.length)} onClick={create}>{tr('Create the look')}</button>
      {error && <span className="error">{error}</span>}
    </div>
  </div>;
}

export function NewLookModal({ doc, onMade, onClose }: { doc: StoryboardDoc; onMade(look: LibraryLook): void; onClose(): void }) {
  const choice = useEngine({ tools: false });
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { box.current?.focus(); }, []);
  const then = tr('It is selected to try here.');
  return <Overlay><div className="look-modal" role="dialog" aria-modal="true" aria-label={tr('New look')} tabIndex={-1} ref={box}
    onClick={e => { if (e.target === e.currentTarget) onClose(); }} onKeyDown={e => { if (e.key === 'Escape') onClose(); }}>
    <div className="look-modal-box new-look-box">
      <div className="look-modal-head">
        <b>{tr('New look')}</b>
        <span className="hint">{tr('Saved in the look library, then selected to try on the test card')}</span>
        <button type="button" className="quiet" onClick={onClose}>{tr('Close')}</button>
      </div>
      <div className="look-modal-body">
        <section className="new-look-way">
          <div className="field-label">{tr('From your presentation')}<span>{tr('Its pictures and style, read by a model')}</span></div>
          <DeckLook presentation={doc.brief?.presentation} choice={choice} then={then} onMade={onMade} />
        </section>
        <section className="new-look-way">
          <div className="field-label">{tr('From this storyboard\'s plan')}<span>{tr('Written for what the video explains, in the colours you ask for')}</span></div>
          <BoardLook board={{ id: doc.id, title: doc.title }} choice={choice} then={then} onMade={onMade} />
        </section>
        <section className="new-look-way">
          <div className="field-label">{tr('From a description and pictures')}<span>{tr('Saved as written: no model call')}</span></div>
          <DescribedLook disabled={false} onMade={onMade} />
        </section>
      </div>
    </div>
  </div></Overlay>;
}
