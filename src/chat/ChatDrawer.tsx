// The studio's chat (docs/chat-plan.md): a drawer on every page, its chats kept per storyboard (or the library on
// pages without one), each with its own model and its history. It answers the way a collaborator would: reading
// what the creator made, changing small things at once (each with Take back), and asking before anything that
// spends or deletes. Mounted once per page by the top bar.
import { useCallback, useEffect, useMemo, useRef, useState, type ClipboardEvent, type DragEvent, type FormEvent, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Clock, Crosshair, History, ImagePlus, Loader2, MessageSquare, Plus, Square, Trash2, Undo2, X } from 'lucide-react';
import { CLAUDE_EFFORTS, CLAUDE_MODELS } from '../agents/claude.ts';
import { CODEX_EFFORTS } from '../agents/codex.ts';
import { ENGINE_IDS, type EngineId } from '../agents/engines.ts';
import { GEMINI_MODELS } from '../agents/gemini.ts';
import { showDollars, usd } from '../agents/spend.ts';
import { ENGINE_LABEL, useEngine, type EngineChoice } from '../storyboard/engine.tsx';
import { chatApi, type ChatState } from './api.ts';
import { onChatInsert, onChatInsertAsked, onChatPicture, onPageContext, pageContext } from './context.ts';
import { Markdown, RefChip, copyWithRefs, inline } from './Markdown.tsx';
import { boardRef, findChatRefs, rangeRef } from './refs.ts';
import { LIBRARY_SCOPE, MAX_IMAGE_BYTES, MAX_IMAGES, MAX_MESSAGE, parseTime, timeText, type ChatApproval, type ChatChange, type ChatEngine, type ChatMessage, type ChatPart, type ChatSummary, type ChatTurn, type PageContext } from './types.ts';
import './chat.css';

const KEY = { open: 'cs-motion.chat.open', chat: (scope: string) => `cs-motion.chat.current.${scope}` };
const store = {
  get: (k: string) => { try { return localStorage.getItem(k) ?? ''; } catch { return ''; } },
  set: (k: string, v: string) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch { /* a convenience */ } },
};

/** The chats of the storyboard open on this page, or the library's. */
export function pageScope(): string {
  const board = new URLSearchParams(location.search).get('board');
  return location.pathname.endsWith('/storyboard.html') && board ? board : LIBRARY_SCOPE;
}

/** The top bar's button, and the drawer it opens. */
export function ChatDock() {
  const [open, setOpen] = useState(() => store.get(KEY.open) === '1');
  useEffect(() => { store.set(KEY.open, open ? '1' : ''); document.body.classList.toggle('chat-open', open); }, [open]);
  const scope = useMemo(pageScope, []);
  // Something put into the chat from the page (an asset's Ask in chat) opens it.
  useEffect(() => onChatInsertAsked(() => setOpen(true)), []);
  return <>
    <button type="button" className={`chat-toggle${open ? ' on' : ''}`} onClick={() => setOpen(o => !o)} aria-pressed={open} title="Chat: ask for changes, point at anything with @">
      <MessageSquare /><span>Chat</span>
    </button>
    {open && createPortal(<ChatDrawer scope={scope} onClose={() => setOpen(false)} />, document.body)}
  </>;
}

// ---------------------------------------------------------------------------------------------------------------

function useChatState(scope: string, id: string) {
  const [state, setState] = useState<ChatState | null>(null), [error, setError] = useState('');
  const load = useCallback(async () => {
    if (!id) return setState(null);
    try { setState(await chatApi.read(scope, id)); setError(''); } catch (e) { setError((e as Error).message); }
  }, [scope, id]);
  useEffect(() => { setState(null); void load(); }, [load]);
  const running = !!state?.turn && ['starting', 'working'].includes(state.turn.phase);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => { void load(); }, 900);
    return () => clearInterval(t);
  }, [running, load]);
  useEffect(() => { const f = () => { void load(); }; window.addEventListener('focus', f); return () => window.removeEventListener('focus', f); }, [load]);
  return { state, setState, error, setError, load, running };
}

const engineFrom = (c: EngineChoice): ChatEngine => ({ engine: c.engine, model: c.model || 'opus', ...(c.effort && { effort: c.effort }) });

function ChatDrawer({ scope, onClose }: { scope: string; onClose(): void }) {
  const [id, setIdState] = useState(() => store.get(KEY.chat(scope)));
  const setId = (v: string) => { store.set(KEY.chat(scope), v); setIdState(v); };
  const [view, setView] = useState<'chat' | 'history'>('chat');
  const { state, setState, error, setError, load, running } = useChatState(scope, id);
  const choice = useEngine({ tools: true });
  // A new chat's model: the app's choice, until it is changed here.
  const [draftEngine, setDraftEngine] = useState<ChatEngine | null>(null);
  const engine = state?.chat.engine ?? draftEngine ?? engineFrom(choice);
  const setEngine = async (e: ChatEngine) => {
    if (!state) return setDraftEngine(e);
    try { const chat = await chatApi.engine(scope, state.chat.id, e); setState(s => (s ? { ...s, chat } : s)); } catch (err) { setError((err as Error).message); }
  };
  // Something put into the chat from the page shows the conversation, where the field is.
  useEffect(() => onChatInsertAsked(() => setView('chat')), []);
  // A chat that is gone (deleted elsewhere) is forgotten.
  useEffect(() => { if (error === 'No such chat.') { setId(''); setError(''); } }, [error]);

  const send = async (text: string, images: Picture[]) => {
    const context = pageContext() ?? { page: scope === LIBRARY_SCOPE ? 'other' as const : 'storyboard' as const, ...(scope !== LIBRARY_SCOPE && { board: scope }) };
    const r = await chatApi.send(scope, { ...(state && { chat: state.chat.id }), text, context, engine, ...(images.length && { images: images.map(({ data, name }) => ({ data, ...(name && { name }) })) }) });
    setDraftEngine(null);
    if (r.chat.id !== id) setId(r.chat.id);
    setState({ chat: r.chat, turn: r.turn, live: { approvals: [], changes: [] } });
  };

  return <aside className="chat-drawer" aria-label="Chat">
    <header className="chat-head">
      <button type="button" className="chat-title" onClick={() => setView(v => (v === 'history' ? 'chat' : 'history'))} title="Chats on this storyboard">
        <History /><span>{view === 'history' ? 'Chats' : state?.chat.title ?? 'New chat'}</span><ChevronDown />
      </button>
      <button type="button" className="chat-icon" onClick={() => { setId(''); setState(null); setView('chat'); }} title="New chat"><Plus /></button>
      <button type="button" className="chat-icon" onClick={onClose} title="Close the chat"><X /></button>
    </header>
    <ModelPicker value={engine} choice={choice} onChange={setEngine} disabled={running} />
    {view === 'history'
      ? <HistoryList scope={scope} current={id} onOpen={c => { setId(c); setView('chat'); }} onRemoved={c => { if (c === id) { setId(''); setState(null); } }} />
      : <>
        <Conversation scope={scope} state={state} onChanged={chat => setState(s => (s ? { ...s, chat } : s))} onError={setError} />
        {error && <p className="chat-error" role="alert">{error}</p>}
        <Composer scope={scope} running={running} ready={choice.picker.connections[engine.engine]?.state !== 'down'}
          onSend={send} onStop={() => { if (state) void chatApi.stop(scope, state.chat.id).then(load); }} />
      </>}
  </aside>;
}

// ---------------------------------------------------------------------------------------------------------------

function ModelPicker({ value, choice, onChange, disabled }: { value: ChatEngine; choice: EngineChoice; onChange(e: ChatEngine): void; disabled?: boolean }) {
  const p = choice.picker;
  const models: { id: string; label: string }[] = value.engine === 'claude' ? CLAUDE_MODELS.map(m => ({ id: m.id, label: m.label }))
    : value.engine === 'codex' ? p.codexModels.map(m => ({ id: m.id, label: m.label }))
    : value.engine === 'gemini' ? GEMINI_MODELS.map(m => ({ id: m.id, label: m.label }))
    : p.ollamaModels.map(m => ({ id: m.name, label: m.name }));
  const efforts: readonly string[] = value.engine === 'claude' ? CLAUDE_EFFORTS : value.engine === 'codex' ? CODEX_EFFORTS : [];
  const pick = (engine: EngineId) => {
    const first = engine === 'claude' ? 'opus' : engine === 'codex' ? p.codexModel : engine === 'gemini' ? p.geminiModel : p.ollamaModel;
    onChange({ engine, model: first, ...(engine === 'claude' && { effort: 'medium' }), ...(engine === 'codex' && { effort: p.codexEffort }) });
  };
  const state = p.connections[value.engine]?.state;
  return <div className="chat-model" title="Who answers this chat: kept with the chat">
    <span className={`chat-dot ${state ?? 'checking'}`} aria-hidden="true" />
    <select aria-label="Engine" value={value.engine} disabled={disabled} onChange={e => pick(e.target.value as EngineId)}>
      {ENGINE_IDS.map(e => <option key={e} value={e}>{ENGINE_LABEL[e]}</option>)}
    </select>
    <select aria-label="Model" value={value.model} disabled={disabled} onChange={e => onChange({ ...value, model: e.target.value })}>
      {!models.some(m => m.id === value.model) && <option value={value.model}>{value.model}</option>}
      {models.map(m => <option key={m.id} value={m.id}>{m.label}</option>)}
    </select>
    {!!efforts.length && <select aria-label="Effort" value={value.effort ?? 'medium'} disabled={disabled} onChange={e => onChange({ ...value, effort: e.target.value })}>
      {efforts.map(x => <option key={x} value={x}>{x}</option>)}
    </select>}
  </div>;
}

function HistoryList({ scope, current, onOpen, onRemoved }: { scope: string; current: string; onOpen(id: string): void; onRemoved(id: string): void }) {
  const [list, setList] = useState<ChatSummary[] | null>(null), [error, setError] = useState('');
  const load = useCallback(() => chatApi.list(scope).then(setList, e => setError((e as Error).message)), [scope]);
  useEffect(() => { void load(); const t = setInterval(() => { void load(); }, 5000); return () => clearInterval(t); }, [load]);
  const remove = async (c: ChatSummary) => {
    if (!confirm(`Delete the chat "${c.title}"? What it changed stays.`)) return;
    try { await chatApi.remove(scope, c.id); onRemoved(c.id); void load(); } catch (e) { setError((e as Error).message); }
  };
  return <div className="chat-history">
    <p className="chat-hint">{scope === LIBRARY_SCOPE ? 'Chats on the library' : <>Chats on {inline(boardRef(scope))}</>}</p>
    {error && <p className="chat-error">{error}</p>}
    {list && !list.length && <p className="chat-hint">No chats yet: ask something below.</p>}
    <ul>{list?.map(c => <li key={c.id} className={c.id === current ? 'current' : ''}>
      <button type="button" className="chat-history-open" onClick={() => onOpen(c.id)}>
        <strong>{c.title}</strong>
        <span>{ago(c.updated)} · {c.messages} messages · {ENGINE_LABEL[c.engine.engine]} {c.engine.model}{c.running ? ' · answering' : ''}{c.waiting ? ` · ${c.waiting} to approve` : ''}</span>
      </button>
      <button type="button" className="chat-icon" onClick={() => void remove(c)} title="Delete this chat"><Trash2 /></button>
    </li>)}</ul>
  </div>;
}

function ago(at: number): string {
  const s = (Date.now() - at) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86_400) return `${Math.round(s / 3600)} h ago`;
  return new Date(at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

// ---------------------------------------------------------------------------------------------------------------

function Conversation({ scope, state, onChanged, onError }: { scope: string; state: ChatState | null; onChanged(c: ChatState['chat']): void; onError(e: string): void }) {
  const end = useRef<HTMLDivElement>(null), box = useRef<HTMLDivElement>(null);
  const here = scope === LIBRARY_SCOPE ? undefined : scope;
  const count = (state?.chat.messages.length ?? 0) + (state?.turn?.parts.length ?? 0) + (state?.turn?.text.length ?? 0);
  // Follow the conversation as it grows, unless the creator has scrolled up to read.
  useEffect(() => {
    const b = box.current;
    if (b && b.scrollHeight - b.scrollTop - b.clientHeight < 240) end.current?.scrollIntoView({ block: 'end' });
  }, [count]);
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [state?.chat.id]);
  if (!state) return <div className="chat-scroll" ref={box}><Welcome scope={scope} /></div>;
  const { chat, turn, live } = state;
  const act = async (work: () => Promise<ChatState['chat']>) => { try { onChanged(await work()); } catch (e) { onError((e as Error).message); } };
  const running = !!turn && ['starting', 'working'].includes(turn.phase);
  return <div className="chat-scroll" ref={box} onCopy={copyWithRefs}>
    {chat.messages.map(m => <Message key={m.id} m={m} here={here} pictures={`/api/chat/${encodeURIComponent(scope)}/${chat.id}/images/`}
      approvals={m.role === 'assistant' ? chat.approvals.filter(a => a.turn === m.turn) : []}
      changes={m.role === 'assistant' ? chat.changes.filter(c => c.turn === m.turn) : []}
      onApprove={(a, ok) => act(() => chatApi.approve(scope, chat.id, a.id, ok))}
      onUndo={c => act(() => chatApi.undo(scope, chat.id, c.id))} />)}
    {running && turn && <Live turn={turn} live={live} here={here} />}
    {!running && turn?.phase === 'failed' && !chat.messages.some(m => m.turn === turn.turn) && <p className="chat-error">{turn.error}</p>}
    <div ref={end} />
  </div>;
}

function Welcome({ scope }: { scope: string }) {
  return <div className="chat-welcome">
    <p>Ask for a change the way you would ask a person: <em>“tighten the narration of this scene”</em>, <em>“bring the logos from @board:… into this video”</em>, <em>“how could we show attention?”</em> (it draws a sketch and saves it as an asset).</p>
    <p>Point at anything with <kbd>@</kbd>: storyboards, their scenes, a stretch of the timeline, looks and their showcase examples, machines.{scope !== LIBRARY_SCOPE && ' The scene you have selected and the playhead go with each message.'}</p>
    <p>Small changes happen at once and can be taken back here; runs that spend or delete wait for your OK.</p>
  </div>;
}

function Message({ m, here, pictures, approvals, changes, onApprove, onUndo }: {
  m: ChatMessage; here?: string; pictures: string; approvals: ChatApproval[]; changes: ChatChange[]; onApprove(a: ChatApproval, ok: boolean): void; onUndo(c: ChatChange): void;
}) {
  if (m.role === 'note') return <p className="chat-note">{inline(m.text, here)}</p>;
  if (m.role === 'user') return <div className="chat-msg chat-user">
    {!!m.images?.length && <div className="chat-pics">{m.images.map(p => <a key={p.id} href={pictures + p.file} target="_blank" rel="noreferrer" title={p.name ?? p.id}>
      <img src={pictures + p.file} alt={p.name ?? 'Pasted picture'} loading="lazy" /></a>)}</div>}
    {m.text && <div className="chat-bubble">{m.text.split('\n').map((l, i) => <p key={i}>{inline(l, here)}</p>)}</div>}
    {m.context && <ContextLine c={m.context} />}
  </div>;
  const dollars = showDollars();
  return <div className="chat-msg chat-assistant">
    {!!m.parts?.length && <Steps parts={m.parts} here={here} />}
    {m.text ? <Markdown text={m.text} here={here} /> : !m.error && <p className="chat-hint">No answer.</p>}
    {m.error && <p className="chat-error">{m.error}</p>}
    {approvals.map(a => <ApprovalCard key={a.id} a={a} onApprove={ok => onApprove(a, ok)} />)}
    {!!changes.length && <Changes changes={changes} here={here} onUndo={onUndo} />}
    <p className="chat-meta">{m.engine ? `${ENGINE_LABEL[m.engine.engine]} ${m.engine.model}` : ''}{m.seconds ? ` · ${m.seconds} s` : ''}{dollars && m.cost ? ` · ≈ ${usd(m.cost)}` : ''}</p>
  </div>;
}

function ContextLine({ c }: { c: PageContext }) {
  const bits = [c.scene ? `scene ${c.scene}` : '', c.time !== undefined ? timeText(c.time) : '', c.workspace ?? ''].filter(Boolean);
  return bits.length ? <p className="chat-context"><Crosshair />{bits.join(' · ')}</p> : null;
}

/** The tools an answer used and the pictures it drew, in order: the pictures shown, the steps folded. */
function Steps({ parts, here, open }: { parts: ChatPart[]; here?: string; open?: boolean }) {
  const tools = parts.filter(p => p.type === 'tool'), images = parts.filter((p): p is Extract<ChatPart, { type: 'image' }> => p.type === 'image');
  return <>
    {!!tools.length && <details className="chat-steps" open={open}>
      <summary>{tools.length} step{tools.length === 1 ? '' : 's'}{tools.some(t => t.type === 'tool' && t.ok === false) ? ' · some failed' : ''}</summary>
      <ul>{tools.map((t, i) => t.type === 'tool' && <li key={i} className={t.ok === false ? 'failed' : ''} title={t.summary}>
        {t.ok === undefined ? <Loader2 className="spin" /> : t.ok ? <Check /> : <X />}<span>{inline(t.label, here)}</span>
      </li>)}</ul>
    </details>}
    {images.map((p, i) => <figure key={i} className="chat-image">
      <a href={p.src} target="_blank" rel="noreferrer"><img src={p.src} alt={p.caption} loading="lazy" /></a>
      <figcaption>{p.caption}{p.asset && p.board ? <> · asset <code>{p.asset}</code> of {inline(`${boardRef(p.board)}/assets`, here)}</> : ''}</figcaption>
    </figure>)}
  </>;
}

function ApprovalCard({ a, onApprove }: { a: ChatApproval; onApprove(ok: boolean): void }) {
  const [busy, setBusy] = useState(false);
  const go = async (ok: boolean) => { setBusy(true); try { await onApprove(ok); } finally { setBusy(false); } };
  return <div className={`chat-approval ${a.status}`}>
    <div className="chat-approval-head"><strong>{a.title}</strong><span className="chat-status">{a.status === 'waiting' ? 'needs your OK' : a.status}</span></div>
    {a.why && <p>{a.why}</p>}
    <details><summary><code>{a.method} {a.path}</code></summary>{a.body !== undefined && <pre>{JSON.stringify(a.body, null, 1)}</pre>}</details>
    {a.result && <p className="chat-hint">{a.result}</p>}
    {a.status === 'waiting' && <div className="chat-approval-actions">
      <button type="button" className="go" disabled={busy} onClick={() => void go(true)}>{busy ? 'Running…' : 'Approve'}</button>
      <button type="button" disabled={busy} onClick={() => void go(false)}>Decline</button>
    </div>}
  </div>;
}

function Changes({ changes, here, onUndo }: { changes: ChatChange[]; here?: string; onUndo(c: ChatChange): void }) {
  return <div className="chat-changes">
    <p className="chat-changes-head">Changed</p>
    <ul>{changes.map(c => <li key={c.id} className={c.undone ? 'undone' : ''}>
      <span>{inline(c.what, here)}</span>
      {c.undone ? <em>taken back</em> : <button type="button" onClick={() => onUndo(c)} title="Take this change back"><Undo2 />Take back</button>}
      {c.error && !c.undone && <small className="chat-error">{c.error}</small>}
    </li>)}</ul>
  </div>;
}

function Live({ turn, live, here }: { turn: ChatTurn; live: ChatState['live']; here?: string }) {
  return <div className="chat-msg chat-assistant chat-live">
    <Steps parts={turn.parts} here={here} open />
    {turn.text && <Markdown text={turn.text} here={here} />}
    {live.approvals.map(a => <div key={a.id} className="chat-approval waiting"><div className="chat-approval-head"><strong>{a.title}</strong><span className="chat-status">will need your OK</span></div></div>)}
    {!!live.changes.length && <div className="chat-changes"><p className="chat-changes-head">Changed so far</p><ul>{live.changes.map(c => <li key={c.id}><span>{inline(c.what, here)}</span></li>)}</ul></div>}
    <p className="chat-doing"><Loader2 className="spin" />{turn.doing ?? 'Working'}… <Elapsed since={turn.started} /></p>
  </div>;
}

/** How long the answer has been going, ticking: a long one is working, not stuck. */
function Elapsed({ since }: { since: number }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const s = Math.max(0, Math.round((now - since) / 1000));
  return <span className="chat-elapsed">{Math.floor(s / 60)}:{String(s % 60).padStart(2, '0')}</span>;
}

// ---------------------------------------------------------------------------------------------------------------

/** A picture waiting in the composer: a data: URL, at most MAX_IMAGE_BYTES once sent. */
interface Picture { key: string; data: string; name?: string }

const readData = (blob: Blob) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => no(r.error); r.readAsDataURL(blob); });
/** A pasted or dropped picture as it is sent: as it is when small enough, else made at most 2000 px wide or tall, as a JPEG. */
async function asPicture(blob: Blob): Promise<string> {
  const data = await readData(blob);
  if (blob.size <= MAX_IMAGE_BYTES * 0.7 && /^image\/(png|jpeg|webp|gif)$/.test(blob.type)) return data;
  const img = new Image();
  await new Promise((ok, no) => { img.onload = ok; img.onerror = () => no(new Error('That picture could not be read.')); img.src = data; });
  const k = Math.min(1, 2000 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
  c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
  const g = c.getContext('2d')!;
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.88);
}

function Composer({ scope, running, ready, onSend, onStop }: { scope: string; running: boolean; ready: boolean; onSend(text: string, pictures: Picture[]): Promise<void>; onStop(): void }) {
  const [text, setText] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const [pictures, setPictures] = useState<Picture[]>([]), [dragging, setDragging] = useState(false);
  const addPicture = (data: string, name?: string) => setPictures(ps => ps.length >= MAX_IMAGES ? (setError(`At most ${MAX_IMAGES} pictures a message.`), ps)
    : [...ps, { key: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, data, ...(name && { name }) }]);
  const addFiles = async (files: File[]) => {
    for (const f of files.filter(f => f.type.startsWith('image/'))) {
      try { addPicture(await asPicture(f), f.name && !/^image\.\w+$/.test(f.name) ? f.name : undefined); } catch (e) { setError((e as Error).message); }
    }
  };
  const onPaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const files = [...e.clipboardData.files].filter(f => f.type.startsWith('image/'));
    if (!files.length) return;
    // A picture alone is taken as a picture; text pasted with it still goes into the field.
    if (!e.clipboardData.getData('text/plain')) e.preventDefault();
    void addFiles(files);
  };
  const onDrop = (e: DragEvent<HTMLFormElement>) => {
    const files = [...e.dataTransfer.files].filter(f => f.type.startsWith('image/'));
    setDragging(false);
    if (!files.length) return;
    e.preventDefault();
    void addFiles(files);
  };
  const choose = useRef<HTMLInputElement>(null);
  const [where, setWhere] = useState<PageContext | undefined>(pageContext);
  const [range, setRange] = useState<{ from: string; to: string } | null>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const read = () => setWhere(pageContext());
    const t = setInterval(read, 1000);
    const stop = onPageContext(read);
    return () => { clearInterval(t); stop(); };
  }, []);
  const board = where?.board ?? (scope === LIBRARY_SCOPE ? undefined : scope);
  const insert = (ref: string) => {
    const el = field.current, at = el?.selectionStart ?? text.length, before = text.slice(0, at), after = text.slice(at);
    const piece = `${before && !/\s$/.test(before) ? ' ' : ''}${ref}${after.startsWith(' ') ? '' : ' '}`;
    setText(before + piece + after);
    requestAnimationFrame(() => { el?.focus(); const c = before.length + piece.length; el?.setSelectionRange(c, c); });
  };
  // What the page puts in (an asset's Ask in chat) goes at the end of what is written.
  useEffect(() => onChatInsert(ref => {
    setText(t => `${t}${t && !/\s$/.test(t) ? ' ' : ''}${ref} `);
    requestAnimationFrame(() => { const el = field.current; if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } });
  }), []);
  // A picture from the page (a stretch of the player selected), with what it points at for the field.
  useEffect(() => onChatPicture(p => {
    addPicture(p.data, p.name);
    if (p.text) setText(t => `${t}${t && !/\s$/.test(t) ? ' ' : ''}${p.text} `);
    requestAnimationFrame(() => { const el = field.current; if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } });
  }), []);
  const submit = async (e?: FormEvent) => {
    e?.preventDefault();
    const t = text.trim();
    if ((!t && !pictures.length) || busy || running) return;
    setBusy(true); setError('');
    try { await onSend(t, pictures); setText(''); setPictures([]); } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  };
  // The references written so far: one still being typed at the end is left out until it is finished.
  const written = useMemo(() => findChatRefs(/\s$/.test(text) ? text : text.replace(/@\S*$/, '')), [text]);
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void submit(); } };
  const openRange = () => {
    const t = where?.time ?? 0;
    setRange({ from: timeText(Math.max(0, t)), to: timeText(t + 10) });
  };
  const addRange = () => {
    if (!range) return;
    const a = parseTime(range.from), b = parseTime(range.to);
    if (!Number.isFinite(a) || (range.to && !Number.isFinite(b))) return;
    insert(rangeRef(a, Number.isFinite(b) ? b : a, board === scope ? undefined : board, timeText));
    setRange(null);
  };
  return <form className={`chat-composer${dragging ? ' dragging' : ''}`} onSubmit={e => void submit(e)} onDrop={onDrop}
    onDragOver={e => { if ([...e.dataTransfer.items].some(i => i.kind === 'file')) { e.preventDefault(); setDragging(true); } }} onDragLeave={() => setDragging(false)}>
    {board && <div className="chat-where">
      {where?.scene && <button type="button" onClick={() => insert(boardRef(board, where.scene))} title="Point at the selected scene"><Plus />{where.scene}</button>}
      <button type="button" onClick={openRange} title="Point at a stretch of the timeline"><Clock />{where?.time !== undefined ? timeText(where.time) : 'Range'}</button>
      {range && <span className="chat-range">
        <input aria-label="From" value={range.from} onChange={e => setRange({ ...range, from: e.target.value })} />–
        <input aria-label="To" value={range.to} onChange={e => setRange({ ...range, to: e.target.value })} />
        <button type="button" onClick={() => { const t = pageContext()?.time; if (t !== undefined) setRange({ ...range, to: timeText(t) }); }} title="To the playhead">to playhead</button>
        <button type="button" className="go" onClick={addRange}>Add</button>
      </span>}
    </div>}
    {!!pictures.length && <div className="chat-pics pending">{pictures.map(p => <span key={p.key} className="chat-pic" title={p.name}>
      <img src={p.data} alt={p.name ?? 'Picture to send'} />
      <button type="button" onClick={() => setPictures(ps => ps.filter(x => x.key !== p.key))} title="Leave this picture out" aria-label="Remove picture"><X /></button>
    </span>)}</div>}
    <textarea ref={field} data-refs="chat" rows={3} value={text} maxLength={MAX_MESSAGE} onChange={e => setText(e.target.value)} onKeyDown={onKey} onPaste={onPaste}
      placeholder={running ? 'Answering… you can write the next message.' : 'Ask for a change, or how to show something. @ points at a storyboard, scene, look…'} aria-label="Message" />
    <div className="chat-send">
      <button type="button" className="chat-icon" onClick={() => choose.current?.click()} disabled={pictures.length >= MAX_IMAGES} title="Add a picture (or paste one, or drop it here)"><ImagePlus /></button>
      <input ref={choose} type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple hidden onChange={e => { void addFiles([...(e.target.files ?? [])]); e.target.value = ''; }} />
      <span className="chat-hint">{written.length ? written.map(r => <RefChip key={r.raw} r={r} here={board} />) : 'Enter sends · paste or drop a picture'}</span>
      {running
        ? <button type="button" className="chat-stop" onClick={onStop}><Square />Stop</button>
        : <button type="submit" className="go" disabled={(!text.trim() && !pictures.length) || busy || !ready}>{busy ? 'Sending…' : 'Send'}</button>}
    </div>
    {error && <p className="chat-error">{error}</p>}
  </form>;
}
