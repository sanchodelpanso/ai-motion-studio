import { useEffect, useId, useState, type ReactNode, type SetStateAction } from 'react';
import { tr } from '../i18n/index.ts';

const keyFor = (board: string, key: string) => `cs-motion.storyboard.ui.v1.${board}.${key}`;
export function readUI<T>(board: string, key: string, fallback: T, valid?: (value: T) => boolean): T {
  try {
    const value = JSON.parse(localStorage.getItem(keyFor(board, key)) ?? 'null');
    return value !== null && typeof value === typeof fallback && (!valid || valid(value)) ? value : fallback;
  } catch { return fallback; }
}
/** Said whenever a value is written, so another part of the page showing it reads it again. */
const WRITTEN = 'cs-motion:ui-written';
export function writeUI(board: string, key: string, value: unknown) {
  try { localStorage.setItem(keyFor(board, key), JSON.stringify(value)); } catch { /* Storage may be disabled or full. */ }
  try { window.dispatchEvent(new CustomEvent(WRITTEN, { detail: keyFor(board, key) })); } catch { /* No window: nothing shows it. */ }
}
/** Read through on a key change, so drafts never leak between scenes or boards. */
export function useUIState<T>(board: string, key: string, fallback: T, valid?: (value: T) => boolean) {
  const storageKey = keyFor(board, key);
  const [entry, setEntry] = useState(() => ({ key: storageKey, value: readUI(board, key, fallback, valid) }));
  const value = entry.key === storageKey ? entry.value : readUI(board, key, fallback, valid);
  // Written elsewhere on the page (another panel choosing for this one): read it again.
  useEffect(() => {
    const written = (e: Event) => { if ((e as CustomEvent<string>).detail === storageKey) setEntry({ key: storageKey, value: readUI(board, key, fallback, valid) }); };
    window.addEventListener(WRITTEN, written);
    return () => window.removeEventListener(WRITTEN, written);
  }, [storageKey]);
  const setValue = (next: SetStateAction<T>) => {
    const resolved = typeof next === 'function' ? (next as (previous: T) => T)(value) : next;
    writeUI(board, key, resolved);
    setEntry({ key: storageKey, value: resolved });
  };
  return [value, setValue] as const;
}

export function Disclosure({ board, name, title, description, defaultOpen = false, children, className = '' }: {
  board: string; name: string; title: ReactNode; description?: string; defaultOpen?: boolean; children: ReactNode; className?: string;
}) {
  const [open, setOpen] = useUIState(board, `section.${name}`, defaultOpen);
  return <details className={`ui-section ${className}`} open={open}>
    <summary onClick={e => { e.preventDefault(); setOpen(!open); }}><span>{title}{description && <small>{description}</small>}</span></summary>
    <div className="ui-section-body">{children}</div>
  </details>;
}

/** Keyboard and touch users can reveal the same help as a pointer user. */
export function Help({ label, children, icon = '?' }: { label: string; children: ReactNode; icon?: ReactNode }) {
  const id = useId();
  const [pinned, setPinned] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  return <span className={`ui-help${pinned ? ' pinned' : ''}${dismissed ? ' dismissed' : ''}`}>
    <button type="button" aria-label={tr('About {label}', { label })} aria-describedby={id} aria-expanded={pinned}
      onMouseEnter={() => setDismissed(false)} onFocus={() => setDismissed(false)}
      onClick={() => { setPinned(!pinned); setDismissed(pinned); }} onBlur={() => setPinned(false)}
      onKeyDown={e => { if (e.key === 'Escape') { setPinned(false); setDismissed(true); } }}>{icon}</button>
    <span id={id} role="tooltip">{children}</span>
  </span>;
}
