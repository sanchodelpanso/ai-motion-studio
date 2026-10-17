// A storyboard's title edited in place: Enter or Save keeps it, Escape or Cancel leaves it. In place, not a prompt(),
// as the desktop app has none.
import { useState } from 'react';
import { tr } from '../i18n/index.ts';
import { MAX_BOARD_TITLE } from './types.ts';

export default function TitleEditor({ value, onSave, onDone }: { value: string; onSave(title: string): Promise<unknown>; onDone(): void }) {
  const [title, setTitle] = useState(value);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const save = async () => {
    const next = title.trim();
    if (!next || next === value) return onDone();
    setSaving(true); setError('');
    try { await onSave(next); onDone(); } catch (e) { setError((e as Error).message); setSaving(false); }
  };
  return <form className="title-editor" onSubmit={e => { e.preventDefault(); void save(); }} onClick={e => e.stopPropagation()}>
    <input autoFocus value={title} maxLength={MAX_BOARD_TITLE} disabled={saving} aria-label={tr('Storyboard title')}
      onFocus={e => e.currentTarget.select()} onChange={e => setTitle(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') { e.preventDefault(); onDone(); } }} />
    <div className="actions">
      <button type="submit" className="go" disabled={saving || !title.trim()}>{saving ? tr('Saving…') : tr('Save')}</button>
      <button type="button" className="quiet" disabled={saving} onClick={onDone}>{tr('Cancel')}</button>
    </div>
    {error && <p className="error" role="alert">{error}</p>}
  </form>;
}
