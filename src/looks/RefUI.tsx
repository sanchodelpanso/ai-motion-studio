// The look library's @references on the page: a button that copies one, and completion of one as it is typed in
// any prompt field (textarea or text input) of the page. What a reference points to is added by the API process
// when the prompt is sent (tools/look-refs.ts), so every run reads it whichever field it was typed in.
import { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { createPortal } from 'react-dom';
import { tr } from '../i18n/index.ts';
import { refAtCaret, type RefOption } from './refs.ts';

/** Copies a reference such as @tech/v2/the-gate-picks-experts, to paste into any prompt. */
export function CopyRef({ value, label }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try { await navigator.clipboard.writeText(value); } catch {
      // No clipboard (an insecure context): select it in a prompt instead.
      window.prompt(tr('Copy the reference'), value);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };
  return <button type="button" className={`copy-ref${copied ? ' copied' : ''}`} onClick={copy}
    title={`${tr('Copy')} ${value}: ${tr('paste it into any prompt to point a run at')} ${label ?? tr('this')}`} aria-label={`${tr('Copy reference')} ${value}`}>
    {copied ? <Check /> : <Copy />}
    <span className="mono">{value}</span>
  </button>;
}

type Field = HTMLTextAreaElement | HTMLInputElement;
const isField = (el: EventTarget | null): el is Field =>
  el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && (el.type === 'text' || el.type === 'search' || el.type === ''));

/** What a field completes: the look library's references, or, in the chat's field, everything the chat can point at. */
type Option = Omit<RefOption, 'kind'> & { kind: string };
const options = new Map<string, Promise<Option[]>>();
/** Fetched once a page and again after a while (looks and storyboards are added as the page is open). */
function loadOptions(chat: boolean): Promise<Option[]> {
  const url = chat ? '/api/chat/refs' : '/api/library/refs';
  if (!options.has(url)) {
    options.set(url, fetch(url).then(r => (r.ok ? r.json() as Promise<Option[]> : [])).catch(() => []));
    setTimeout(() => { options.delete(url); }, 60_000);
  }
  return options.get(url)!;
}

const MAX_SHOWN = 8;
/** The order kinds are offered in: what is named most first. */
const KINDS = ['board', 'scene', 'asset', 'look', 'perspective', 'version', 'example', 'assets', 'machine'];

function matches(all: Option[], query: string, chat: boolean): Option[] {
  const q = query.replace(/^@/, '');
  if (!q) return all.filter(o => o.kind === (chat ? 'board' : 'look')).slice(0, MAX_SHOWN);
  const words = q.split(/[\s/:-]+/).filter(Boolean);
  const hay = (o: Option) => `${o.ref} ${o.label}`.toLowerCase();
  const hit = (o: Option) => words.every(w => hay(o).includes(w));
  // Where every word starts a word ("iso" in "isometric", not in "riso").
  const starts = words.map(w => new RegExp(`(?:^|[^a-z0-9])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`));
  // Exact prefixes of the reference first, then words matched from their start, then the rest; each by kind.
  const rank = (o: Option) => (o.ref.startsWith(`@${q}`) ? 0 : starts.every(r => r.test(hay(o))) ? 10 : 20) + Math.max(0, KINDS.indexOf(o.kind));
  return all.filter(hit).sort((a, b) => rank(a) - rank(b)).slice(0, MAX_SHOWN);
}

/** Put text in a field so React sees it: the native setter, then an input event. */
function setFieldValue(el: Field, value: string, caret: number) {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(el, value);
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.setSelectionRange(caret, caret);
}

/**
 * Mounted once per page: typing @ in any prompt field lists the look library's references to complete. Arrow keys
 * move, Enter or Tab takes one, Escape closes.
 */
export function RefAutocomplete() {
  const [state, setState] = useState<{ el: Field; start: number; list: Option[]; at: number; rect: DOMRect } | null>(null);
  const live = useRef(state);
  live.current = state;

  useEffect(() => {
    const update = async (el: Field) => {
      const caret = el.selectionStart ?? el.value.length, found = refAtCaret(el.value, caret);
      if (!found) return setState(null);
      const chat = el.dataset.refs === 'chat', list = matches(await loadOptions(chat), found.query, chat);
      // The field may have changed while the list loaded.
      if (document.activeElement !== el || refAtCaret(el.value, el.selectionStart ?? el.value.length)?.start !== found.start) return;
      setState(list.length ? { el, start: found.start, list, at: 0, rect: el.getBoundingClientRect() } : null);
    };
    const onInput = (e: Event) => { if (isField(e.target)) void update(e.target); };
    const take = (s: NonNullable<typeof state>, o: Option) => {
      const caret = s.el.selectionStart ?? s.el.value.length, before = s.el.value.slice(0, s.start), after = s.el.value.slice(caret);
      const inserted = `${o.ref}${after.startsWith(' ') ? '' : ' '}`;
      setFieldValue(s.el, before + inserted + after, before.length + inserted.length);
      setState(null);
    };
    const onKey = (e: KeyboardEvent) => {
      const s = live.current;
      if (!s || e.target !== s.el) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        setState({ ...s, at: (s.at + (e.key === 'ArrowDown' ? 1 : -1) + s.list.length) % s.list.length });
      } else if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); e.stopPropagation(); take(s, s.list[s.at]); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setState(null); }
    };
    const onBlur = (e: FocusEvent) => { if (live.current && e.target === live.current.el) setTimeout(() => setState(null), 120); };
    const onPick = (e: Event) => { const s = live.current, o = (e as CustomEvent<Option>).detail; if (s) take(s, o); };
    document.addEventListener('input', onInput, true);
    document.addEventListener('keydown', onKey, true);
    document.addEventListener('blur', onBlur, true);
    window.addEventListener('cs-motion:ref-pick', onPick);
    return () => {
      document.removeEventListener('input', onInput, true);
      document.removeEventListener('keydown', onKey, true);
      document.removeEventListener('blur', onBlur, true);
      window.removeEventListener('cs-motion:ref-pick', onPick);
    };
  }, []);

  if (!state) return null;
  const below = state.rect.bottom + 4, room = window.innerHeight - below;
  const style: React.CSSProperties = { left: Math.max(8, Math.min(state.rect.left, window.innerWidth - 420)), ...(room > 240 ? { top: below } : { bottom: window.innerHeight - state.rect.top + 4 }) };
  return createPortal(<ul className="ref-complete" role="listbox" aria-label={tr('References')} style={style}>
    {state.list.map((o, i) => <li key={o.ref} role="option" aria-selected={i === state.at}
      onMouseDown={e => { e.preventDefault(); window.dispatchEvent(new CustomEvent('cs-motion:ref-pick', { detail: o })); }}>
      <span className="mono">{o.ref}</span><span className="hint">{o.label}</span>
    </li>)}
    <li className="ref-complete-hint" aria-hidden="true">{tr('↑↓ · Enter to insert · the run reads what it points to')}</li>
  </ul>, state.el.closest('dialog[open]') ?? document.body); // in a modal dialog, inside it: outside, it would sit behind it, inert
}
