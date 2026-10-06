import { useId, useState, type ReactNode, type SetStateAction } from 'react';

const keyFor = (board: string, key: string) => `cs-motion.storyboard.ui.v1.${board}.${key}`;
export function readUI<T>(board: string, key: string, fallback: T, valid?: (value: T) => boolean): T {
  try {
    const value = JSON.parse(localStorage.getItem(keyFor(board, key)) ?? 'null');
    return value !== null && typeof value === typeof fallback && (!valid || valid(value)) ? value : fallback;
  } catch { return fallback; }
}
export function writeUI(board: string, key: string, value: unknown) {
  try { localStorage.setItem(keyFor(board, key), JSON.stringify(value)); } catch { /* Storage may be disabled or full. */ }
}
/** Read through on a key change, so drafts never leak between scenes or boards. */
export function useUIState<T>(board: string, key: string, fallback: T, valid?: (value: T) => boolean) {
  const storageKey = keyFor(board, key);
  const [entry, setEntry] = useState(() => ({ key: storageKey, value: readUI(board, key, fallback, valid) }));
  const value = entry.key === storageKey ? entry.value : readUI(board, key, fallback, valid);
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
export function Help({ label, children }: { label: string; children: ReactNode }) {
  const id = useId();
  const [pinned, setPinned] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  return <span className={`ui-help${pinned ? ' pinned' : ''}${dismissed ? ' dismissed' : ''}`}>
    <button type="button" aria-label={`About ${label}`} aria-describedby={id} aria-expanded={pinned}
      onMouseEnter={() => setDismissed(false)} onFocus={() => setDismissed(false)}
      onClick={() => { setPinned(!pinned); setDismissed(pinned); }} onBlur={() => setPinned(false)}
      onKeyDown={e => { if (e.key === 'Escape') { setPinned(false); setDismissed(true); } }}>?</button>
    <span id={id} role="tooltip">{children}</span>
  </span>;
}
