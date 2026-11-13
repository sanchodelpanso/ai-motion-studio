// Over the Camera view's path pane, once its key light has been dragged somewhere new: where it shines from now and
// where the look has it, a line for why, and the comment that asks the agent to write it into the look. The light
// tried plays in the player only (src/mg/camera-view.ts) until the agent does. Enter sends, Esc closes the box and
// keeps the light tried; Reset puts the look's light back.
import { useEffect, useRef, useState } from 'react';
import { lightAngles } from '../mg/camera-view.ts';
import { tr } from '../i18n/index.ts';

type Vec = [number, number, number];
const angles = (d: Vec) => { const g = lightAngles(d); return `${g.round}° ${tr('round')} · ${g.up}° ${tr('up')}`; };

export function LightComment({ dir, look, onSend, onReset, onClose }: {
  /** Where the light shines from now, and where the look has it (scene → light, unit). */
  dir: Vec; look: Vec;
  /** Saves the comment (the words, maybe empty). */
  onSend(words: string): Promise<void>;
  onReset(): void; onClose(): void;
}) {
  const [words, setWords] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { requestAnimationFrame(() => input.current?.focus({ preventScroll: true })); }, []);
  const send = async () => {
    if (busy) return;
    setBusy(true); setError('');
    try { await onSend(words.trim()); setWords(''); onClose(); }
    catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  return <div className="camera-say light-say" role="dialog" aria-label={tr('Comment on the light')}
    onPointerDown={e => e.stopPropagation()} onDoubleClick={e => e.stopPropagation()} onWheel={e => e.stopPropagation()}>
    <p className="camera-covers"><b>{tr('Light')}</b> {angles(dir)} <span title={tr('Where the look has its light')}>({tr('look')}: {angles(look)})</span></p>
    <input ref={input} value={words} placeholder={tr('Optional: why, e.g. so the phone’s shadow falls to the left')} aria-label={tr('Comment on the light')}
      onChange={e => setWords(e.target.value)}
      onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); void send(); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onClose(); } }} />
    {error && <p className="error">{error}</p>}
    <div className="camera-say-actions">
      <button type="button" className="quiet" onClick={onReset} title={tr('Put the look’s light back (or double-click the sun)')}>{tr('Reset')}</button>
      <button type="button" className="quiet" onClick={onClose} title={tr('Close, keeping the light where it is (Esc)')}>{tr('Close')}</button>
      <button type="button" className="go" disabled={busy} onClick={() => void send()} title={tr('Ask the agent to put the look’s light here (Enter)')}>{busy ? tr('Saving…') : tr('Comment to agent')}</button>
    </div>
  </div>;
}
