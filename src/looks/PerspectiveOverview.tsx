// Every way of seeing in one small window: its drawing, what it means, and its @reference, to copy or to put in the
// chat. Opened beside the perspective picker, from the chat's composer, and by following a @perspective: reference.
import { Aperture, MessageSquarePlus, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { chatInsert } from '../chat/context.ts';
import { tr } from '../i18n/index.ts';
import { GROUPS, PERSPECTIVE_LIST, perspectiveRef } from './perspectives.ts';
import { Drawing } from './PerspectiveDrawings.tsx';
import { CopyRef } from './RefUI.tsx';
import { useModalFocus } from '../storyboard/LookPicker.tsx';
import './perspectives.css';

export default function PerspectiveOverview({ focus, used, usedTitle = 'Applications of this version seen this way', onClose }: {
  /** A perspective's id to show first and mark. */
  focus?: string;
  /** How many of what is around (a version's applications, a video's scenes) are seen each way, by id. */
  used?: Record<string, number>;
  /** What the counts in `used` are of. */
  usedTitle?: string;
  onClose(): void;
}) {
  const box = useRef<HTMLDivElement>(null);
  useModalFocus(box);
  useEffect(() => {
    if (focus) box.current?.querySelector(`[data-id="${CSS.escape(focus)}"]`)?.scrollIntoView({ block: 'center' });
  }, [focus]);
  // Escape closes this, not what it was opened over.
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } };
    document.addEventListener('keydown', esc, true);
    return () => document.removeEventListener('keydown', esc, true);
  }, [onClose]);
  const ask = (id: string) => { chatInsert(perspectiveRef(id)); onClose(); };
  return createPortal(
    <div className="pv" onPointerDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="pv-box" role="dialog" aria-modal="true" aria-labelledby="pv-title" tabIndex={-1} ref={box}>
        <header className="pv-head">
          <Aperture aria-hidden="true" />
          <h2 id="pv-title">{tr('Perspectives')}</h2>
          <span className="pv-hint">{tr('{n} ways of seeing, each drawable in 2D canvas code. Point at one in the chat with', { n: PERSPECTIVE_LIST.length })} <code>@perspective:</code></span>
          <button type="button" className="pv-close" onClick={onClose} aria-label={tr('Close')} title={tr('Close')}><X /></button>
        </header>
        <div className="pv-body">
          {GROUPS.map(g => (
            <section key={g.id} aria-labelledby={`pv-${g.id}`}>
              <h3 id={`pv-${g.id}`}>{tr(g.label)}<span>{tr(g.hint)}</span></h3>
              <ul className="pv-grid">
                {PERSPECTIVE_LIST.filter(p => p.group === g.id).map(p => (
                  <li key={p.id} data-id={p.id} className={p.id === focus ? 'focus' : undefined} title={`${tr('In canvas code')}: ${p.canvas}`}>
                    <Drawing id={p.id} />
                    <div className="pv-text">
                      <strong>{p.name}{!!used?.[p.id] && <span className="pv-used" title={tr(usedTitle)}>×{used[p.id]}</span>}</strong>
                      <span className="pv-meaning">{tr(p.meaning)}</span>
                      <span className="pv-actions">
                        <CopyRef value={perspectiveRef(p.id)} label={p.name} />
                        <button type="button" className="pv-ask" onClick={() => ask(p.id)} title={tr('Put this reference in the chat')} aria-label={`${tr('Put this reference in the chat')}: ${p.name}`}><MessageSquarePlus /></button>
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>,
    document.body,
  );
}

// Opened from anywhere on the page (a followed @perspective: reference, the chat's button), shown by the host the
// chat's dock mounts.
const OPEN = 'cs-motion:perspectives-open';
export const openPerspectives = (focus?: string) => window.dispatchEvent(new CustomEvent<string | undefined>(OPEN, { detail: focus }));

export function PerspectivesHost() {
  const [shown, setShown] = useState<{ focus?: string } | null>(null);
  useEffect(() => {
    const open = (e: Event) => setShown({ focus: (e as CustomEvent<string | undefined>).detail });
    window.addEventListener(OPEN, open);
    return () => window.removeEventListener(OPEN, open);
  }, []);
  return shown ? <PerspectiveOverview key={shown.focus ?? ''} focus={shown.focus} onClose={() => setShown(null)} /> : null;
}
