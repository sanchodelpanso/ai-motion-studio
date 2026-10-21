// Choosing a look by its preview: the look chosen shown large in a button, and a modal of every look that can be
// chosen, in sections (tried on this storyboard, picked for this video, the whole library). The Look & style tab
// chooses the look to try with it, the 2D animatic the look to produce the video in. Each caller says how a look
// previews: a try plays its drawing on this video, a library look its showcase.
import { tr } from '../i18n/index.ts';
import { Check } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';

/**
 * A modal laid over the whole page, wherever it is opened from: a side panel holds what is fixed in it to its own
 * frame, so the modal goes to the page's root (where its styles apply), not inside the panel.
 */
export const Overlay = ({ children }: { children: ReactNode }) => createPortal(children, document.querySelector('.sb') ?? document.body);

/**
 * A modal's focus: moved into the box when it opens, kept there (everything beside the box's ancestors is inert), and
 * given back to whatever opened it when it closes.
 */
export function useModalFocus(box: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null, behind: HTMLElement[] = [];
    for (let n = box.current; n && n !== document.body; n = n.parentElement)
      for (const s of Array.from(n.parentElement?.children ?? []))
        if (s !== n && s instanceof HTMLElement && !s.inert) { s.inert = true; behind.push(s); }
    box.current?.focus();
    return () => {
      for (const s of behind) s.inert = false;
      if (!opener?.isConnected) return;
      opener.focus();
      // Opened from a menu that has closed since: back to the menu's button.
      if (document.activeElement !== opener) opener.closest('details')?.querySelector<HTMLElement>(':scope > summary')?.focus();
    };
  }, []);
}

export interface LookPickItem {
  value: string;
  name: string;
  /** A line under the name: "tried on 2 scenes", "picked for this video"… */
  meta?: string;
  /** The look's preview, moving while `playing`. */
  preview(playing: boolean): ReactNode;
  /** Why it cannot be chosen now, if it cannot. */
  off?: string;
  /** A word on its frame: "In the video", "Selected · not in the video yet". */
  badge?: string;
}
export interface LookPickSection { title: string; items: LookPickItem[] }

/**
 * The looks chosen, as a button that opens the picker: one plays large, two or more sit two to a row, and past four
 * the rest are counted.
 */
export function LookChoice({ items, label, empty, disabled, playing = true, onOpen }: {
  items: LookPickItem[]; label: string; empty: string; disabled?: boolean; playing?: boolean; onOpen(): void;
}) {
  return <button type="button" className={`look-choice${items.length > 1 ? ' many' : ''}`} disabled={disabled} onClick={onOpen}
    aria-label={`${label}: ${items.map(i => i.name).join(', ') || tr('none')}. ${tr('Click to choose')}`}>
    {!items.length && <span className="look-choice-empty">{empty}</span>}
    {items.slice(0, 4).map((item, k) => <span key={item.value} className="look-choice-tile">
      {item.preview(playing)}
      {item.badge && <span className="look-badge">{item.badge}</span>}
      <span className="look-choice-name">{item.name}</span>
      {k === 3 && items.length > 4 && <span className="look-choice-more">+{items.length - 4}</span>}
    </span>)}
  </button>;
}

/**
 * Every look that can be chosen, in its sections. With one look at a time a click chooses it and closes the modal;
 * with `several`, a click picks or lets go and Done closes it.
 */
export function LookPickerModal({ title, hint, sections, chosen, several = false, chosenLabel, onToggle, onClose }: {
  title: string; hint?: string; sections: LookPickSection[]; chosen: string[]; several?: boolean;
  /** Said on the chosen look's frame beside its ✓: "Selected to produce". */
  chosenLabel?: string;
  onToggle(value: string): void; onClose(): void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState('');
  useModalFocus(box);
  return <Overlay><div className="look-modal" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={box}
    onClick={e => { if (e.target === e.currentTarget) onClose(); }} onKeyDown={e => { if (e.key === 'Escape') onClose(); }}>
    <div className="look-modal-box">
      <div className="look-modal-head">
        <b>{title}</b>
        {(several || hint) && <span className="hint">{several ? `${chosen.length} ${tr('selected')}${hint ? ` · ${hint}` : ''}` : hint}</span>}
        <button type="button" className={several ? 'go' : 'quiet'} onClick={onClose}>{several ? tr('Done') : tr('Close')}</button>
      </div>
      <div className="look-modal-body">
        {sections.filter(s => s.items.length).map(section => <section key={section.title} className="look-modal-section">
          <div className="field-label">{section.title}<span>{section.items.length}</span></div>
          <div className="look-picks look-modal-grid" role={several ? 'group' : 'radiogroup'} aria-label={section.title}>
            {section.items.map(item => {
              const on = chosen.includes(item.value), key = `${section.title}/${item.value}`;
              return <button key={item.value} type="button" role={several ? undefined : 'radio'} className={`look-pick${on ? ' on' : ''}`}
                aria-pressed={several ? on : undefined} aria-checked={several ? undefined : on} aria-disabled={!!item.off}
                title={item.off ?? (several ? `${on ? tr('Let go of') : tr('Pick')} “${item.name}”` : item.name)}
                onClick={() => { if (item.off) return; onToggle(item.value); if (!several) onClose(); }}
                onMouseEnter={() => setHovered(key)} onMouseLeave={() => setHovered('')} onFocus={() => setHovered(key)} onBlur={() => setHovered('')}>
                <span className="look-pick-frame">
                  {item.preview(hovered === key)}
                  {(item.badge || (on && chosenLabel)) && <span className={`look-badge${item.badge ? '' : ' chosen'}`}>{item.badge ?? chosenLabel}</span>}
                  {on && <span className="look-pick-n"><Check className="glyph" /></span>}
                </span>
                <span className="look-pick-name">{item.name}</span>
                <span className="look-pick-meta">{item.meta || ' '}</span>
              </button>;
            })}
          </div>
        </section>)}
      </div>
    </div>
  </div></Overlay>;
}
