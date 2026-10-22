// Asking before an action, in the studio's own dialog rather than the browser's confirm(), prompt() or alert(): in the
// interface's look and language, with a button that names what it does ("Delete note 25", not "OK"). A native modal
// <dialog>, so focus stays in it, the page behind is inert, Escape cancels and focus goes back where it was.
import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { tr } from '../i18n/index.ts';

interface Question {
  title: string;
  /** What happens, and what it costs or loses; line breaks are kept. */
  body?: string;
  /** The button that goes ahead: a verb and what it acts on. Left out, a notice with only Close. */
  confirm?: string;
  /** It deletes or throws something away: the button says so in red, and focus starts on Cancel. */
  danger?: boolean;
  /** A line to type: its label, the text it starts with, and whether it may be left empty. */
  input?: { label: string; value?: string; placeholder?: string; optional?: boolean };
}

function AskDialog({ q, onDone }: { q: Question; onDone(answer: string | null): void }) {
  const dialog = useRef<HTMLDialogElement>(null), first = useRef<HTMLElement | null>(null), answer = useRef<string | null>(null);
  const start = (el: HTMLElement | null) => { first.current = el; };
  const [value, setValue] = useState(q.input?.value ?? '');
  // showModal() focuses the first control itself, so the one to start on is focused after it.
  useEffect(() => { dialog.current?.showModal(); first.current?.focus(); }, []);
  const finish = (a: string | null) => { answer.current = a; dialog.current?.close(); };
  const empty = !!q.input && !q.input.optional && !value.trim();
  return <dialog ref={dialog} className="sb-modal ask" aria-labelledby="ask-h" aria-describedby={q.body ? 'ask-body' : undefined} onClose={() => onDone(answer.current)}>
    <h2 id="ask-h">{q.title}</h2>
    {q.body && <p id="ask-body" className="ask-body">{q.body}</p>}
    <form onSubmit={e => { e.preventDefault(); if (!empty) finish(q.input ? value : ''); }}>
      {q.input && <label className="vfield"><span className="field-label">{q.input.label}</span>
        <input ref={start} value={value} placeholder={q.input.placeholder} onChange={e => setValue(e.target.value)} /></label>}
      <div className="ask-actions">
        {q.confirm ? <>
          <button type="button" className="quiet" ref={q.danger && !q.input ? start : undefined} onClick={() => finish(null)}>{tr('Cancel')}</button>
          <button type="submit" className={`go${q.danger ? ' danger' : ''}`} ref={!q.danger && !q.input ? start : undefined} disabled={empty}>{q.confirm}</button>
        </> : <button type="submit" className="go" ref={start}>{tr('Close')}</button>}
      </div>
    </form>
  </dialog>;
}

function open(q: Question): Promise<string | null> {
  return new Promise(resolve => {
    // Inside the page's root, where its styles apply.
    const host = document.createElement('div');
    (document.querySelector('.sb') ?? document.body).append(host);
    const root = createRoot(host);
    root.render(<AskDialog q={q} onDone={answer => { resolve(answer); setTimeout(() => { root.unmount(); host.remove(); }); }} />);
  });
}

/** Asks to go ahead with an action: true once its button is pressed, false on Cancel or Escape. */
export const confirmAction = async (q: Omit<Question, 'input'> & { confirm: string }) => (await open(q)) !== null;

/** Asks for a line of text: what was typed, or null on Cancel or Escape. */
export const askText = (q: Question & { confirm: string; input: NonNullable<Question['input']> }) => open(q);

/** Tells something that needs reading before going on, with only Close. */
export const notify = async (q: Pick<Question, 'title' | 'body'>) => { await open(q); };
