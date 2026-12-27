// A scene's revisions (tools/motion/revisions.ts): what it has drawn before, to switch to. One is kept by itself
// whenever the board's files settle after a change, and past commits are in from the start; the creator may name any.
// Switching keeps what was drawn, so it can be switched back to. The list itself is RevisionList (the Lesson tab's
// panel); RevisionPicker is it in a menu among a video player's controls.
import { ChevronUp, Pencil } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { tr } from '../i18n/index.ts';
import { loadMotionPlayback } from '../mg/playback.ts';
import { onServerEvent } from './dev-server.ts';
import './revisions.css';

interface Entry { id: string; at: number; label: string; name?: string; current: boolean }
interface List { id: string; title: string; about: string; entries: Entry[] }

async function call<T>(board: string, query: string, body?: object): Promise<T> {
  const res = await fetch(`/api/storyboards/${encodeURIComponent(board)}/revisions${query}`, body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const out = await res.json().catch(() => ({})) as T & { error?: string };
  if (!res.ok) throw new Error(out.error ?? res.statusText);
  return out;
}
const when = (at: number) => new Date(at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

export function RevisionList({ board, scene }: { board: string; scene: string }) {
  const [lists, setLists] = useState<List[] | null>(null);
  const [busy, setBusy] = useState(''), [error, setError] = useState('');
  /** The name being typed: for what is drawn now (a list's id) or for one revision. */
  const [naming, setNaming] = useState<{ list: string; id?: string; name: string } | null>(null);
  const asked = useRef(0);
  const load = useCallback(() => {
    const n = ++asked.current;
    return call<{ lists: List[] }>(board, `?scene=${encodeURIComponent(scene)}`).then(r => { if (n === asked.current) setLists(r.lists); }, e => { if (n === asked.current) { setError((e as Error).message); setLists([]); } });
  }, [board, scene]);
  useEffect(() => { setLists(null); setError(''); setNaming(null); void load(); }, [load]);
  useEffect(() => onServerEvent<{ name: string }>('cs-motion:motion-changed', ({ name }) => { if (name === board) void load(); }), [board, load]);

  const act = async (key: string, body: object, after?: () => Promise<unknown>) => {
    setBusy(key); setError('');
    try { await call(board, '', body); await after?.(); setNaming(null); await load(); } catch (e) { setError((e as Error).message); } finally { setBusy(''); }
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!naming) return;
    if (naming.id) void act(naming.id, { list: naming.list, action: 'name', id: naming.id, name: naming.name });
    else if (naming.name.trim()) void act(naming.list, { list: naming.list, action: 'save', name: naming.name });
  };
  const field = <form className="rev-name" onSubmit={submit}>
    <input autoFocus maxLength={60} value={naming?.name ?? ''} placeholder={tr('Name this revision')} aria-label={tr('Name this revision')}
      onChange={e => setNaming(n => n && { ...n, name: e.target.value })} onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); setNaming(null); } }} />
    <button type="submit" className="go" disabled={!!busy || (!naming?.id && !naming?.name.trim())}>{tr('Save')}</button>
  </form>;

  if (!lists) return <p className="hint" role="status">{tr('Reading revisions… The first time takes longer: past commits are read in.')}</p>;
  return <div className="revisions">
    {error && <p className="error" role="alert">{error}</p>}
    {lists.map(list => <section key={list.id}>
      <div className="rev-head"><h4 title={list.about}>{list.title}</h4>
        <button type="button" className="quiet" disabled={!!busy || !list.entries.length} title={tr('Name what is drawn now, to find it again')}
          onClick={() => setNaming({ list: list.id, name: '' })}>{tr('Save revision')}</button></div>
      <p className="hint">{list.about}</p>
      {naming?.list === list.id && !naming.id && field}
      {!list.entries.length ? <p className="hint">{tr('None yet.')}</p> : <ol>{list.entries.map(e => <li key={e.id} className={e.current ? 'current' : undefined}>
        {naming?.id === e.id ? field : <>
          <button type="button" className="rev-pick" disabled={!!busy || e.current} aria-current={e.current}
            title={e.current ? tr('Drawn now') : tr('Switch to this revision')}
            onClick={() => {
              if (list.id === 'drawing' && !confirm(tr('This changes the drawing of every step of the lesson. What is drawn now is kept, so you can switch back.'))) return;
              void act(e.id, { list: list.id, action: 'switch', id: e.id }, () => loadMotionPlayback(board, { fresh: true }));
            }}>
            <b>{e.name ?? when(e.at)}{e.current && <em>{tr('now')}</em>}</b>
            <span>{busy === e.id ? tr('Switching…') : `${e.name ? `${when(e.at)} · ` : ''}${e.label}`}</span>
          </button>
          <button type="button" className="rev-rename" disabled={!!busy} aria-label={tr('Name this revision')} title={tr('Name this revision (empty takes the name off)')}
            onClick={() => setNaming({ list: list.id, id: e.id, name: e.name ?? '' })}><Pencil /></button>
        </>}
      </li>)}</ol>}
    </section>)}
  </div>;
}

export function RevisionPicker({ board, scene }: { board: string; scene: string }) {
  const [open, setOpen] = useState(false);
  const at = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!at.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc); };
  }, [open]);
  return <div className="take-pick rev-pick-at" ref={at}>
    <button type="button" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(o => !o)} title={tr('What this scene drew before: switch to any of it')}>
      {tr('Revisions')} <ChevronUp className="glyph" aria-hidden="true" />
    </button>
    {open && <div className="take-pick-menu rev-menu" role="dialog" aria-label={tr('Revisions')}><RevisionList board={board} scene={scene} /></div>}
  </div>;
}
