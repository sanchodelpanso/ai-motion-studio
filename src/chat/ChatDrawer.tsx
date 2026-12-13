// The studio's chat (docs/chat-plan.md): a drawer on every page, its chats kept per storyboard (or the library on
// pages without one), each with its own model and its history. It answers the way a collaborator would: reading
// what the creator made, changing small things at once (each with Take back), and asking before anything that
// spends or deletes. Several chats stay open at once, as tabs, each answering on its own; the drawer is as wide as it
// was last dragged to. Mounted once per page by the top bar.
import { useCallback, useEffect, useMemo, useRef, useState, type ClipboardEvent, type DragEvent, type FormEvent, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { AlarmClock, Aperture, CalendarClock, Check, ChevronDown, Clock, Crosshair, FileText, History, Loader2, Paperclip, MessageSquare, Plus, Send, Square, Trash2, Undo2, X } from 'lucide-react';
import { CLAUDE_EFFORTS, CLAUDE_MODELS } from '../agents/claude.ts';
import { CODEX_EFFORTS } from '../agents/codex.ts';
import { ENGINE_IDS, type EngineId } from '../agents/engines.ts';
import { GEMINI_MODELS } from '../agents/gemini.ts';
import { nextReset } from '../agents/meters.ts';
import { showDollars, usd } from '../agents/spend.ts';
import { ENGINE_LABEL, useEngine, type EngineChoice } from '../storyboard/engine.tsx';
import { inTime, RunUse, useMeters } from '../storyboard/meters.tsx';
import { PerspectivesHost, openPerspectives } from '../looks/PerspectiveOverview.tsx';
import { SetupHost } from '../storyboard/SetupPanel.tsx';
import { chatApi, type ChatState } from './api.ts';
import { chatInsert, onChatInsert, onChatInsertAsked, onOpenChat, onOpenChatAsked, onPageContext, pageContext } from './context.ts';
import { Markdown, RefChip, copyWithRefs, inline } from './Markdown.tsx';
import { boardRef, findChatRefs, rangeRef } from './refs.ts';
import { LIBRARY_SCOPE, answersText, isAnimatedPicture, MAX_CLIP_BYTES, MAX_FILE_BYTES, MAX_FILES, MAX_IMAGE_BYTES, MAX_MESSAGE, MAX_RETRIES, parseTime, sizeText, timeText, whenText, type ChatApproval, type ChatChange, type ChatEngine, type ChatMessage, type ChatPart, type ChatQuestion, type ChatScheduled, type ChatSummary, type ChatTurn, type ChatLoop, type LoopAgent, type PageContext, SPECIALIST_LABEL } from './types.ts';
import './chat.css';
import { lang } from '../i18n/index.ts';

const KEY = { open: 'cs-motion.chat.open', width: 'cs-motion.chat.width', chat: (scope: string) => `cs-motion.chat.current.${scope}`, tabs: (scope: string) => `cs-motion.chat.tabs.${scope}` };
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
  // Opened from its button, the drawer takes focus at its field; closed, focus goes back to the button.
  const toggle = useRef<HTMLButtonElement>(null), asked = useRef(false);
  useEffect(() => {
    if (!open || !asked.current) return;
    asked.current = false;
    requestAnimationFrame(() => document.querySelector<HTMLElement>('.chat-drawer textarea')?.focus());
  }, [open]);
  const close = () => { setOpen(false); toggle.current?.focus(); };
  const scope = useMemo(pageScope, []);
  // Something put into the chat from the page (an asset's Ask in chat) opens it.
  useEffect(() => onChatInsertAsked(() => setOpen(true)), []);
  // So does a chat opened from the page (a review loop started on a chapter).
  useEffect(() => onOpenChatAsked(() => setOpen(true)), []);
  return <>
    <button type="button" ref={toggle} className={`chat-toggle${open ? ' on' : ''}`} onClick={() => { asked.current = !open; setOpen(!open); }} aria-pressed={open} title="Chat: ask for changes, point at anything with @">
      <MessageSquare /><span>Chat</span>
    </button>
    {open && createPortal(<ChatDrawer scope={scope} onClose={close} />, document.body)}
    <PerspectivesHost />
    <SetupHost />
  </>;
}

// ---------------------------------------------------------------------------------------------------------------

function useChatState(scope: string, id: string) {
  const [state, setState] = useState<ChatState | null>(null), [error, setError] = useState('');
  const load = useCallback(async () => {
    if (!id) return setState(null);
    try { setState(await chatApi.read(scope, id)); setError(''); } catch (e) { setError((e as Error).message); }
  }, [scope, id]);
  // A new chat's first answer is shown as it was sent, not blanked while it is read again under its id.
  useEffect(() => { setState(s => (s?.chat.id === id ? s : null)); void load(); }, [load]);
  const running = !!state?.turn && ['starting', 'working'].includes(state.turn.phase);
  // A chat that runs by itself answers again when a run of its ends, with no message sent from here.
  const auto = !!state?.chat.auto;
  const hasScheduled = !!state?.scheduled?.length;
  useEffect(() => {
    if (!running && !auto && !hasScheduled) return;
    const t = setInterval(() => { void load(); }, running ? 900 : hasScheduled ? 3000 : 4000);
    return () => clearInterval(t);
  }, [running, auto, hasScheduled, load]);
  useEffect(() => { const f = () => { void load(); }; window.addEventListener('focus', f); return () => window.removeEventListener('focus', f); }, [load]);
  return { state, setState, error, setError, load, running };
}

const engineFrom = (c: EngineChoice): ChatEngine => ({ engine: c.engine, model: c.model || 'opus', ...(c.effort && { effort: c.effort }) });

/** The most chats open as tabs: opening one more lets go of the oldest tab not in view. */
const MAX_TABS = 8;
/** How wide the drawer can be dragged: the default, and the least and most. */
const WIDTH = { start: 440, least: 340, most: 1200 };
const widthOf = (w: number) => Math.round(Math.min(Math.max(WIDTH.least, w), Math.min(WIDTH.most, window.innerWidth * 0.8)));
const setWidth = (w: number) => document.documentElement.style.setProperty('--chat-chosen-width', `${w}px`);

/** A tab: the chat it shows ('' for a new one not sent yet), under a key of its own that stays as that chat is made. */
interface Tab { key: string; id: string }
/** How a tab's chat stands, for its dot: answering, waiting for an OK, scheduled tasks, or answered while another tab was in view. */
interface TabStatus { title: string; running: boolean; waiting: number; failed: boolean; scheduled?: number }
let tabKeys = 0;
const tab = (id: string): Tab => ({ key: `tab-${++tabKeys}`, id });

function readTabs(scope: string): { tabs: Tab[]; current: string } {
  let ids: string[] = [];
  try { const v = JSON.parse(store.get(KEY.tabs(scope)) || '[]') as unknown; if (Array.isArray(v)) ids = v.filter((x): x is string => typeof x === 'string'); } catch { /* none kept */ }
  const current = store.get(KEY.chat(scope));
  if (!ids.includes(current)) ids.push(current);
  const tabs = [...new Set(ids)].slice(-MAX_TABS).map(tab);
  return { tabs, current: tabs.find(t => t.id === current)!.key };
}

function ChatDrawer({ scope, onClose }: { scope: string; onClose(): void }) {
  const [{ tabs, current }, setTabs] = useState(() => readTabs(scope));
  useEffect(() => {
    store.set(KEY.tabs(scope), JSON.stringify(tabs.map(t => t.id)));
    store.set(KEY.chat(scope), tabs.find(t => t.key === current)?.id ?? '');
  }, [scope, tabs, current]);
  const [view, setView] = useState<'chat' | 'history'>('chat');
  const [status, setStatus] = useState<Record<string, TabStatus>>({});
  /** Tabs whose answer ended while another was in view, until they are looked at. */
  const [unseen, setUnseen] = useState<string[]>([]);
  const select = (key: string) => { setTabs(t => ({ ...t, current: key })); setUnseen(u => u.filter(k => k !== key)); setView('chat'); };
  /** Open a chat in its tab, or in a new one: a new chat (id '') reuses the new chat's tab when there is one. */
  const open = (id: string) => {
    setView('chat');
    setTabs(({ tabs }) => {
      const there = tabs.find(t => t.id === id);
      if (there) return { tabs, current: there.key };
      const added = tab(id);
      let next = [...tabs, added];
      while (next.length > MAX_TABS) { const drop = next.find(t => t.key !== added.key && !status[t.key]?.running) ?? next[0]; next = next.filter(t => t !== drop); }
      return { tabs: next, current: added.key };
    });
  };
  const opening = useRef(open);
  opening.current = open;
  useEffect(() => onOpenChat(id => opening.current(id)), []);
  const close = (key: string) => setTabs(({ tabs, current }) => {
    const at = tabs.findIndex(t => t.key === key), rest = tabs.filter(t => t.key !== key);
    if (!rest.length) { const fresh = tab(''); return { tabs: [fresh], current: fresh.key }; }
    return { tabs: rest, current: current === key ? rest[Math.min(at, rest.length - 1)].key : current };
  });
  /** A tab's new chat was made by its first message: the tab is that chat's now. */
  const made = (key: string, id: string) => setTabs(t => ({ ...t, tabs: t.tabs.map(x => (x.key === key ? { ...x, id } : x)) }));
  const shown = useRef(current), known = useRef(status);
  shown.current = current;
  const report = useCallback((key: string, s: TabStatus) => {
    const before = known.current[key];
    if (before && before.title === s.title && before.running === s.running && before.waiting === s.waiting && before.failed === s.failed && before.scheduled === s.scheduled) return;
    if (before?.running && !s.running && shown.current !== key) setUnseen(u => (u.includes(key) ? u : [...u, key]));
    known.current = { ...known.current, [key]: s };
    setStatus(known.current);
  }, []);
  // Something put into the chat from the page shows the conversation, where the field is.
  useEffect(() => onChatInsertAsked(() => setView('chat')), []);

  // The drawer's width, dragged from its left edge; a double click puts it back; ← and → from the keyboard.
  const [widthNow, setWidthNow] = useState(() => Number(store.get(KEY.width)) || WIDTH.start);
  useEffect(() => { const w = Number(store.get(KEY.width)); setWidth(w ? widthOf(w) : WIDTH.start); }, []);
  const resize = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const from = e.clientX, start = (e.currentTarget.parentElement as HTMLElement).getBoundingClientRect().width;
    let w = start;
    const move = (m: PointerEvent) => { w = widthOf(start + from - m.clientX); setWidth(w); };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      document.body.classList.remove('chat-resizing');
      store.set(KEY.width, String(w));
      setWidthNow(w);
    };
    document.body.classList.add('chat-resizing');
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };
  const resetWidth = () => { store.set(KEY.width, ''); setWidth(WIDTH.start); setWidthNow(WIDTH.start); };
  const nudge = (e: KeyboardEvent<HTMLDivElement>) => {
    const d = e.key === 'ArrowLeft' ? 40 : e.key === 'ArrowRight' ? -40 : 0;
    if (!d) return;
    e.preventDefault();
    const w = widthOf((e.currentTarget.parentElement as HTMLElement).getBoundingClientRect().width + d);
    setWidth(w); setWidthNow(w); store.set(KEY.width, String(w));
  };

  const dot = (key: string) => {
    const s = status[key];
    return s?.running ? { cls: 'running', title: 'Answering…' } : s?.waiting ? { cls: 'waiting', title: 'Needs your input' }
      : unseen.includes(key) ? { cls: s?.failed ? 'failed' : 'unseen', title: s?.failed ? 'The answer failed' : 'Answered' }
      : s?.scheduled ? { cls: 'scheduled', title: `${s.scheduled} scheduled` } : null;
  };
  const currentId = tabs.find(t => t.key === current)?.id ?? '';

  return <aside className="chat-drawer" aria-label="Chat" onKeyDown={e => { if (e.key === 'Escape' && !e.defaultPrevented) { e.stopPropagation(); onClose(); } }}>
    <div className="chat-resize" role="separator" aria-orientation="vertical" aria-label="Resize the chat" title="Drag to resize · double-click for the usual width · ← → from the keyboard"
      tabIndex={0} aria-valuemin={WIDTH.least} aria-valuemax={WIDTH.most} aria-valuenow={widthNow}
      onPointerDown={resize} onDoubleClick={resetWidth} onKeyDown={nudge} />
    <header className="chat-head">
      <div className="chat-tabs" role="tablist" aria-label="Open chats">
        {tabs.map(t => {
          const d = dot(t.key), title = status[t.key]?.title ?? (t.id ? '…' : 'New chat'), on = t.key === current && view === 'chat';
          return <div key={t.key} className={`chat-tab${on ? ' on' : ''}`}>
            <button type="button" role="tab" aria-selected={on} onClick={() => select(t.key)} title={d ? `${title} · ${d.title}` : title}>
              {d && <span className={`chat-tab-dot ${d.cls}`} aria-label={d.title} />}<span className="chat-tab-name">{title}</span>
            </button>
            <button type="button" className="chat-tab-close" onClick={() => close(t.key)} title="Close this tab (the chat is kept, and goes on answering)" aria-label={`Close ${title}`}><X /></button>
          </div>;
        })}
      </div>
      <button type="button" className="chat-icon" onClick={() => open('')} title="New chat" aria-label="New chat"><Plus /></button>
      <button type="button" className={`chat-icon${view === 'history' ? ' on' : ''}`} onClick={() => setView(v => (v === 'history' ? 'chat' : 'history'))} title="Chats on this storyboard" aria-label="Chats on this storyboard" aria-pressed={view === 'history'}><History /></button>
      <button type="button" className="chat-icon" onClick={onClose} title="Close the chat" aria-label="Close the chat"><X /></button>
    </header>
    {view === 'history' && <HistoryList scope={scope} current={currentId} open={tabs.map(t => t.id)} onOpen={open}
      onRemoved={c => { const t = tabs.find(x => x.id === c); if (t) close(t.key); }} />}
    {tabs.map(t => <ChatPane key={t.key} scope={scope} id={t.id} active={view === 'chat' && t.key === current}
      onMade={id => made(t.key, id)} onGone={() => close(t.key)} onStatus={s => report(t.key, s)} />)}
  </aside>;
}

/** One chat in its tab: its model, the conversation and the field. Kept while another tab is in view, still answering. */
function ChatPane({ scope, id, active, onMade, onGone, onStatus }: {
  scope: string; id: string; active: boolean; onMade(id: string): void; onGone(): void; onStatus(s: TabStatus): void;
}) {
  const { state, setState, error, setError, load, running } = useChatState(scope, id);
  const choice = useEngine({ tools: true });
  // A new chat's model: the app's choice, until it is changed here.
  const [draftEngine, setDraftEngine] = useState<ChatEngine | null>(null), [draftAuto, setDraftAuto] = useState(false);
  const engine = state?.chat.engine ?? draftEngine ?? engineFrom(choice), auto = state ? !!state.chat.auto : draftAuto;
  const setAuto = async (on: boolean) => {
    if (!state) return setDraftAuto(on);
    try { const chat = await chatApi.auto(scope, state.chat.id, on); setState(s => (s ? { ...s, chat } : s)); } catch (err) { setError((err as Error).message); }
  };
  const setEngine = async (e: ChatEngine) => {
    if (!state) return setDraftEngine(e);
    try { const chat = await chatApi.engine(scope, state.chat.id, e); setState(s => (s ? { ...s, chat } : s)); } catch (err) { setError((err as Error).message); }
  };
  // A chat that is gone (deleted elsewhere) closes its tab.
  useEffect(() => { if (error === 'No such chat.') { setError(''); onGone(); } }, [error]);
  const title = state?.chat.title ?? (id ? '…' : 'New chat');
  // waiting on the creator: requests to approve, and questions the last answer ended on
  const last = state?.chat.messages.findLast(m => m.role !== 'note'), asking = !running && last?.role === 'assistant' && !!last.questions?.length;
  const waiting = (state?.chat.approvals.filter(a => a.status === 'waiting').length ?? 0) + (asking ? 1 : 0);
  const failed = state?.turn?.phase === 'failed';
  const scheduledCount = state?.scheduled?.filter(s => !s.sent).length ?? 0;
  useEffect(() => { onStatus({ title, running, waiting, failed, scheduled: scheduledCount }); }, [title, running, waiting, failed, scheduledCount]);

  const send = async (text: string, images: Picture[], files: Attached[]) => {
    const context = pageContext() ?? { page: scope === LIBRARY_SCOPE ? 'other' as const : 'storyboard' as const, ...(scope !== LIBRARY_SCOPE && { board: scope }) };
    const r = await chatApi.send(scope, { ...(state && { chat: state.chat.id }), text, context, engine, ...(!state && draftAuto && { auto: true }), ...(images.length && { images: images.map(({ data, name }) => ({ data, ...(name && { name }) })) }),
      ...(files.length && { files: files.map(({ data, name }) => ({ data, name })) }) });
    setDraftEngine(null); setDraftAuto(false);
    setState(s => ({ chat: r.chat, turn: r.turn, live: { approvals: [], changes: [] }, scheduled: s?.scheduled }));
    if (r.chat.id !== id) onMade(r.chat.id);
  };

  const schedule = async (text: string, images: Picture[], files: Attached[], when: { at?: number; reset?: boolean; auto?: boolean }) => {
    const context = pageContext() ?? { page: scope === LIBRARY_SCOPE ? 'other' as const : 'storyboard' as const, ...(scope !== LIBRARY_SCOPE && { board: scope }) };
    const r = await chatApi.schedule(scope, {
      ...(state && { chat: state.chat.id }), text, context, engine,
      at: when.at, reset: when.reset,
      auto: when.auto !== undefined ? when.auto : (state ? state.chat.auto : draftAuto),
      ...(images.length && { images: images.map(({ data, name }) => ({ data, ...(name && { name }) })) }),
      ...(files.length && { files: files.map(({ data, name }) => ({ data, name })) }),
    });
    setDraftEngine(null); setDraftAuto(false);
    setState(s => s ? { ...s, chat: r.chat, scheduled: r.scheduled } : { chat: r.chat, turn: null, live: { approvals: [], changes: [] }, scheduled: r.scheduled });
    if (r.chat.id !== id) onMade(r.chat.id);
  };

  const unschedule = async (schedId: string) => {
    if (!state) return;
    try {
      const { scheduled } = await chatApi.unschedule(scope, state.chat.id, schedId);
      setState(s => s ? { ...s, scheduled } : s);
    } catch (err) { setError((err as Error).message); }
  };

  const sendNow = async (schedId: string) => {
    if (!state) return;
    try {
      const { scheduled } = await chatApi.reschedule(scope, state.chat.id, schedId, Date.now());
      setState(s => s ? { ...s, scheduled } : s);
      void load();
    } catch (err) { setError((err as Error).message); }
  };

  return <div className="chat-pane" hidden={!active}>
    <ModelPicker value={engine} choice={choice} onChange={setEngine} disabled={running} auto={auto} onAuto={on => void setAuto(on)} />
    <Conversation scope={scope} active={active} state={state} onChanged={chat => setState(s => (s ? { ...s, chat } : s))} onError={setError} onUnschedule={unschedule} onSendNow={sendNow} onAnswer={t => send(t, [], [])} />
    {error && <p className="chat-error" role="alert">{error}</p>}
    <Composer scope={scope} active={active} running={running} ready={!['down', 'off'].includes(choice.picker.connections[engine.engine]?.state ?? '')}
      auto={auto} engine={engine}
      onSend={send} onSchedule={schedule} onStop={() => { if (state) void chatApi.stop(scope, state.chat.id).then(load); }} />
  </div>;
}

// ---------------------------------------------------------------------------------------------------------------

function ModelPicker({ value, choice, onChange, disabled, auto, onAuto }: { value: ChatEngine; choice: EngineChoice; onChange(e: ChatEngine): void; disabled?: boolean; auto: boolean; onAuto(on: boolean): void }) {
  const p = choice.picker;
  const models: { id: string; label: string }[] = value.engine === 'claude' ? CLAUDE_MODELS.map(m => ({ id: m.id, label: m.label }))
    : value.engine === 'codex' ? p.codexModels.map(m => ({ id: m.id, label: m.label }))
    : value.engine === 'gemini' ? GEMINI_MODELS.map(m => ({ id: m.id, label: m.label }))
    : p.ollamaModels.map(m => ({ id: m.name, label: m.name }));
  const efforts: readonly string[] = value.engine === 'claude' ? CLAUDE_EFFORTS : value.engine === 'codex' ? CODEX_EFFORTS : [];
  const pick = (engine: EngineId) => {
    const first = engine === 'claude' ? 'opus' : engine === 'codex' ? p.codexModel : engine === 'gemini' ? p.geminiModel : p.ollamaModel;
    // Choosing Local turns local models on (src/agents/local-models.ts).
    if (engine === 'ollama' && p.connections.ollama.state === 'off') p.turnOnLocal();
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
    <label className={`chat-auto${auto ? ' on' : ''}`} title="Run its requests without asking for your OK (deleting still asks), and carry on by itself when a run it started ends: ask for a whole chapter and it draws, connects and reports back">
      <input type="checkbox" checked={auto} onChange={e => onAuto(e.target.checked)} />Run by itself
    </label>
  </div>;
}

function HistoryList({ scope, current, open, onOpen, onRemoved }: { scope: string; current: string; open: string[]; onOpen(id: string): void; onRemoved(id: string): void }) {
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
    <ul>{list?.map(c => <li key={c.id} className={c.id === current ? 'current' : open.includes(c.id) ? 'open' : ''}>
      <button type="button" className="chat-history-open" onClick={() => onOpen(c.id)}>
        <strong>{c.running && <span className="chat-tab-dot running" aria-label="Answering" />}{c.title}</strong>
        <span>{ago(c.updated)} · {c.messages} messages · {ENGINE_LABEL[c.engine.engine]} {c.engine.model}{c.auto ? ' · runs by itself' : ''}{c.running ? ' · answering' : ''}{c.waiting ? ` · ${c.waiting} to approve` : ''}{c.scheduled ? ` · ${c.scheduled} scheduled` : ''}</span>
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
  return new Date(at).toLocaleDateString(lang, { day: 'numeric', month: 'short' });
}

// ---------------------------------------------------------------------------------------------------------------

function Conversation({ scope, active, state, onChanged, onError, onUnschedule, onSendNow, onAnswer }: {
  scope: string; active: boolean; state: ChatState | null; onChanged(c: ChatState['chat']): void; onError(e: string): void;
  onUnschedule(id: string): void; onSendNow(id: string): void; onAnswer(text: string): Promise<void>;
}) {
  const end = useRef<HTMLDivElement>(null), box = useRef<HTMLDivElement>(null);
  const here = scope === LIBRARY_SCOPE ? undefined : scope;
  const scheduled = state?.scheduled?.filter(s => !s.sent) ?? [];
  const count = (state?.chat.messages.length ?? 0) + (state?.turn?.parts.length ?? 0) + (state?.turn?.text.length ?? 0) + scheduled.length;
  // Follow the conversation as it grows, unless the creator has scrolled up to read.
  useEffect(() => {
    const b = box.current;
    if (b && b.scrollHeight - b.scrollTop - b.clientHeight < 240) end.current?.scrollIntoView({ block: 'end' });
  }, [count]);
  // A tab coming into view shows its latest, as does a chat opened.
  useEffect(() => { if (active) end.current?.scrollIntoView({ block: 'end' }); }, [state?.chat.id, active]);
  if (!state) return <div className="chat-scroll" ref={box}><Welcome scope={scope} /></div>;
  const { chat, turn, live } = state;
  const act = async (work: () => Promise<ChatState['chat']>) => { try { onChanged(await work()); } catch (e) { onError((e as Error).message); } };
  const running = !!turn && ['starting', 'working'].includes(turn.phase);
  return <div className="chat-scroll" ref={box} onCopy={copyWithRefs}>
    {chat.loop && <LoopAim loop={chat.loop} pictures={`/api/chat/${encodeURIComponent(scope)}/${chat.id}/images/`} />}
    {chat.messages.map((m, i) => <Message key={m.id} m={m} here={here}
      asked={m.questions?.length ? { answer: chat.messages.slice(i + 1).find(x => x.role === 'user' && !x.agent && !x.step)?.text, open: !running, onAnswer } : undefined} pictures={`/api/chat/${encodeURIComponent(scope)}/${chat.id}/images/`} files={`/api/chat/${encodeURIComponent(scope)}/${chat.id}/files/`}
      approvals={m.role === 'assistant' ? chat.approvals.filter(a => a.turn === m.turn) : []}
      changes={m.role === 'assistant' ? chat.changes.filter(c => c.turn === m.turn) : []}
      onApprove={(a, ok) => act(() => chatApi.approve(scope, chat.id, a.id, ok))}
      onUndo={c => act(() => chatApi.undo(scope, chat.id, c.id))} />)}
    {running && turn && <Live turn={turn} live={live} here={here} agent={chat.loop ? chat.messages.findLast(m => m.role === 'user')?.agent : undefined} />}
    {chat.loop && <LoopLine loop={chat.loop} />}
    {!running && turn?.phase === 'failed' && !chat.messages.some(m => m.turn === turn.turn) && <p className="chat-error">{turn.error}</p>}
    {!!scheduled.length && <ScheduledQueue scheduled={scheduled} here={here} onUnschedule={onUnschedule} onSendNow={onSendNow} />}
    <div ref={end} />
  </div>;
}

function ScheduledQueue({ scheduled, here, onUnschedule, onSendNow }: {
  scheduled: ChatScheduled[]; here?: string; onUnschedule(id: string): void; onSendNow(id: string): void;
}) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const act = async (id: string, work: () => Promise<void> | void) => {
    setBusyId(id);
    try { await work(); } finally { setBusyId(null); }
  };
  return <div className="chat-sched-queue" aria-label="Scheduled tasks">
    <div className="chat-sched-head">
      <CalendarClock />
      <strong>Scheduled tasks ({scheduled.length})</strong>
      <span className="chat-sched-hint">runs automatically overnight or when due</span>
    </div>
    <div className="chat-sched-list">
      {scheduled.map(s => {
        const isBusy = busyId === s.id;
        const isStopped = !!s.stopped;
        return <div key={s.id} className={`chat-sched-item${isStopped ? ' stopped' : ''}`}>
          <div className="chat-sched-item-head">
            {isStopped ? (
              <span className="chat-sched-badge warning" title={s.stopped?.error}>
                <AlarmClock /> Paused at limit · retrying {whenText(s.at)} (try {s.retry ?? 1}/{MAX_RETRIES})
              </span>
            ) : s.reset ? (
              <span className="chat-sched-badge reset">
                <Clock /> When Claude limits reset ({whenText(s.at)})
              </span>
            ) : (
              <span className="chat-sched-badge">
                <Clock /> {whenText(s.at)}
              </span>
            )}
            <div className="chat-sched-item-actions">
              <button type="button" className="chat-sched-act go" disabled={isBusy} onClick={() => void act(s.id, () => onSendNow(s.id))} title="Run this task right now">
                {isBusy ? <Loader2 className="spin" /> : <Send />} Run now
              </button>
              <button type="button" className="chat-sched-act del" disabled={isBusy} onClick={() => void act(s.id, () => onUnschedule(s.id))} title="Cancel this scheduled task" aria-label="Cancel scheduled task">
                <Trash2 />
              </button>
            </div>
          </div>
          {s.text && <div className="chat-sched-text">{inline(s.text, here)}</div>}
          {isStopped && s.stopped?.error && <div className="chat-sched-stopped-note">Cut off at usage limit: {s.stopped.error}</div>}
        </div>;
      })}
    </div>
  </div>;
}

/** An empty chat: a few requests to start from, each put in the box to edit before sending; how @ works is in the tooltip. */
const STARTERS = [
  'Tighten the narration of this scene',
  'How could we show this idea on screen?',
  'Review this scene and list what to fix',
];
function Welcome({ scope }: { scope: string }) {
  return <div className="chat-welcome">
    <p className="chat-welcome-lead">Ask for a change the way you would ask a person.</p>
    <div className="chat-starters">
      {STARTERS.map(t => <button key={t} type="button" onClick={() => chatInsert(t)}>{t}</button>)}
    </div>
    <p className="chat-welcome-foot" title={`Point at storyboards, scenes, a stretch of the timeline, looks, machines and perspectives with @.${scope !== LIBRARY_SCOPE ? ' The scene you have selected and the playhead go with each message.' : ''} Small changes happen at once and can be taken back; runs that spend or delete wait for your OK.`}>
      <kbd>@</kbd> points at anything · <Aperture className="chat-inline-icon" aria-label="Perspectives" /> ways of seeing</p>
  </div>;
}

function Message({ m, here, pictures, files, approvals, changes, asked, onApprove, onUndo }: {
  m: ChatMessage; here?: string; pictures: string; files: string; approvals: ChatApproval[]; changes: ChatChange[]; onApprove(a: ChatApproval, ok: boolean): void; onUndo(c: ChatChange): void;
  /** Its questions: the creator's message after it that answered them (if any), whether they can answer now, and how. */
  asked?: { answer?: string; open: boolean; onAnswer(text: string): Promise<void> };
}) {
  if (m.role === 'note') return <p className="chat-note">{inline(m.text, here)}</p>;
  // a review loop's task for one of its agents: folded to its first line
  if (m.role === 'user' && m.agent) return <details className="chat-loop-task">
    <summary><span className="chat-agent">Review loop → {agentName(m)}</span> {inline(m.text.split('\n')[0], here)}</summary>
    <Markdown text={m.text.split('\n').slice(1).join('\n')} here={here} />
  </details>;
  // a fix plan's step, put in by the app: folded to its title, like a loop's task
  if (m.role === 'user' && m.step) return <details className="chat-loop-task">
    <summary><span className="chat-agent">Fix plan · step {m.step.n} of {m.step.of}</span> {inline(m.text.split('\n')[0].replace(/^Fix plan, step \d+ of \d+: /, ''), here)}</summary>
    <Markdown text={m.text.split('\n').slice(1).join('\n\n')} here={here} />
  </details>;
  if (m.role === 'user') return <div className="chat-msg chat-user">
    {!!m.images?.length && <div className="chat-pics">{m.images.map(p => <a key={p.id} href={pictures + p.file} target="_blank" rel="noreferrer" title={p.name ?? p.id}>
      <img src={pictures + p.file} alt={p.name ?? 'Pasted picture'} loading="lazy" /></a>)}</div>}
    {!!m.files?.length && <div className="chat-files">{m.files.map(f => <a key={f.id} className="chat-file" href={files + f.file} target="_blank" rel="noreferrer" title={`${f.name} · ${sizeText(f.bytes)}`}>
      <FileText /><span className="chat-file-name">{f.name}</span><span className="chat-file-size">{sizeText(f.bytes)}</span></a>)}</div>}
    {m.text && <div className="chat-bubble">{m.text.split('\n').map((l, i) => <p key={i}>{inline(l, here)}</p>)}</div>}
    {m.context && <ContextLine c={m.context} />}
  </div>;
  const dollars = showDollars();
  return <div className="chat-msg chat-assistant">
    {m.agent && <p className="chat-agent">{agentName(m)}</p>}
    {!!m.parts?.length && <Steps parts={m.parts} here={here} />}
    {m.text ? <Markdown text={m.text} here={here} /> : !m.error && <p className="chat-hint">No answer.</p>}
    {m.error && <p className="chat-error">{m.error}</p>}
    {approvals.map(a => <ApprovalCard key={a.id} a={a} onApprove={ok => onApprove(a, ok)} />)}
    {!!changes.length && <Changes changes={changes} here={here} onUndo={onUndo} />}
    {m.questions && asked && <Questions questions={m.questions} here={here} {...asked} />}
    <p className="chat-meta">{m.engine ? `${ENGINE_LABEL[m.engine.engine]} ${m.engine.model}` : ''}{m.seconds ? ` · ${m.seconds} s` : ''}{m.engine?.engine === 'claude' && m.seconds ? <RunUse from={m.at - m.seconds * 1000} to={m.at} /> : null}{dollars && m.cost ? ` · ≈ ${usd(m.cost)}` : ''}</p>
  </div>;
}

/**
 * The choices an answer ends on, as options to pick, each question with a box for the creator's own words; sent
 * together as their next message. Once answered (a message of theirs follows), folded to what they chose.
 */
function Questions({ questions, here, answer, open, onAnswer }: { questions: ChatQuestion[]; here?: string; answer?: string; open: boolean; onAnswer(text: string): Promise<void> }) {
  const [picked, setPicked] = useState<Record<string, string[]>>({}), [own, setOwn] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const done = answer !== undefined;
  // what they chose, read back from their answer: its line for each question
  const said = (q: ChatQuestion) => done ? answer.split('\n').find(l => l.startsWith(`${q.header ?? q.question}: `))?.slice((q.header ?? q.question).length + 2) : undefined;
  const choices = (q: ChatQuestion) => [...(picked[q.id] ?? []), ...(own[q.id]?.trim() ? [own[q.id].trim()] : [])];
  const all = Object.fromEntries(questions.map(q => [q.id, choices(q)]));
  const count = questions.filter(q => all[q.id].length).length;
  const toggle = (q: ChatQuestion, label: string) => setPicked(p => {
    const now = p[q.id] ?? [];
    return { ...p, [q.id]: now.includes(label) ? now.filter(x => x !== label) : q.multi ? [...now, label] : [label] };
  });
  const send = async () => {
    setBusy(true); setError('');
    try { await onAnswer(answersText(questions, all)); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  return <div className={`chat-questions${done ? ' answered' : ''}`}>
    <p className="chat-questions-head">{done ? 'Answered' : `Needs your input · ${questions.length} question${questions.length === 1 ? '' : 's'}`}</p>
    {questions.map(q => {
      const s = said(q);
      return <fieldset key={q.id} className="chat-question" disabled={done || !open || busy}>
        <legend>{q.header && <span className="chat-question-tag">{inline(q.header, here)}</span>}{inline(q.question, here)}{q.multi && <small> · pick any</small>}</legend>
        <div className="chat-options">{q.options.map(o => {
          const on = done ? !!s && s.split('; ').includes(o.label) : picked[q.id]?.includes(o.label);
          return <button key={o.label} type="button" className={`chat-option${on ? ' on' : ''}`} aria-pressed={!!on} onClick={() => toggle(q, o.label)}>
            <strong>{inline(o.label, here)}</strong>{o.description && <span>{inline(o.description, here)}</span>}
          </button>;
        })}</div>
        {done ? s && !q.options.some(o => s.split('; ').includes(o.label)) && <p className="chat-question-own">{inline(s, here)}</p>
          : <input className="chat-question-input" type="text" placeholder={q.multi ? 'And in your own words…' : 'Or in your own words…'} value={own[q.id] ?? ''}
            onChange={e => { const v = e.target.value; setOwn(o => ({ ...o, [q.id]: v })); if (v && !q.multi) setPicked(p => ({ ...p, [q.id]: [] })); }}
            onKeyDown={e => { if (e.key === 'Enter' && count && !busy) { e.preventDefault(); void send(); } }} />}
      </fieldset>;
    })}
    {!done && <div className="chat-questions-actions">
      <button type="button" className="go" disabled={!open || busy || !count} onClick={() => void send()}>{busy ? 'Sending…' : count < questions.length ? `Send ${count} of ${questions.length} answers` : 'Send answers'}</button>
      {!open && <span className="chat-hint">Waiting for the answer being written</span>}
      {error && <span className="chat-error">{error}</span>}
    </div>}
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
    <div className="chat-approval-head"><strong>{a.title}</strong><span className="chat-status">{a.status === 'waiting' ? 'needs your OK' : a.auto ? `${a.status} · without asking` : a.status}</span></div>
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

/** What a review loop aims for, as the creator gave it: their words and pictures, above its exchange. */
function LoopAim({ loop, pictures }: { loop: ChatLoop; pictures: string }) {
  if (!loop.brief && !loop.refs?.length) return null;
  return <div className="chat-loop-aim">
    <p className="chat-agent">Aim</p>
    {loop.brief && <p>{loop.brief}</p>}
    {!!loop.refs?.length && <div className="chat-pics">{loop.refs.map(p => <a key={p.id} href={pictures + p.file} target="_blank" rel="noreferrer" title={p.name ?? p.id}>
      <img src={pictures + p.file} alt={p.name ?? 'Reference picture'} loading="lazy" /></a>)}</div>}
  </div>;
}

/** The review loop's agents as the chat names them. */
const AGENT_LABEL: Record<LoopAgent, string> = { reviewer: 'Reviewer', fixer: 'Fixer' };
/** A message's agent as the chat names it: a reviewer's task or answer by its specialist. */
const agentName = (m: Pick<ChatMessage, 'agent' | 'specialist'>) => (m.agent === 'reviewer' && m.specialist ? `Reviewer · ${SPECIALIST_LABEL[m.specialist]}` : m.agent ? AGENT_LABEL[m.agent] : '');

/** How a review loop stands: its round and who works now, or how it ended. */
function LoopLine({ loop }: { loop: ChatLoop }) {
  const round = loop.round > loop.max ? 'last check' : `round ${loop.round} of ${loop.max}`;
  const now = `${loop.step === 'fix' ? 'the fixer carries out the comments' : loop.step === 'review' ? 'the reviewers look at the frames' : 'the reviewers check the fixes'}${loop.on ? ` on ${loop.on}` : ''}`;
  const ended = { accepted: 'done: nothing left open', rounds: `out of rounds: what is open is yours`, stopped: 'stopped', failed: `failed${loop.error ? `: ${loop.error}` : ''}` } as const;
  return <p className={`chat-loop-line ${loop.status}`}>Review loop · {loop.status === 'running' ? `${round} · ${now}` : ended[loop.status]}</p>;
}

function Live({ turn, live, here, agent }: { turn: ChatTurn; live: ChatState['live']; here?: string; agent?: LoopAgent }) {
  return <div className="chat-msg chat-assistant chat-live">
    {agent && <p className="chat-agent">{AGENT_LABEL[agent]}</p>}
    <Steps parts={turn.parts} here={here} open />
    {turn.text && <Markdown text={turn.text} here={here} />}
    {live.approvals.map(a => <div key={a.id} className={`chat-approval ${a.auto ? a.status : 'waiting'}`}><div className="chat-approval-head"><strong>{a.title}</strong><span className="chat-status">{a.auto ? (a.status === 'failed' ? 'failed' : 'ran without asking') : 'will need your OK'}</span></div></div>)}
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
/** Any other file waiting in the composer, as it is: a data: URL of at most MAX_FILE_BYTES. */
interface Attached { key: string; data: string; name: string; bytes: number }
const keyOf = () => `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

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

function Composer({ scope, active, running, ready, auto, engine, onSend, onSchedule, onStop }: {
  scope: string; active: boolean; running: boolean; ready: boolean; auto: boolean; engine: ChatEngine;
  onSend(text: string, pictures: Picture[], files: Attached[]): Promise<void>;
  onSchedule(text: string, pictures: Picture[], files: Attached[], when: { at?: number; reset?: boolean; auto?: boolean }): Promise<void>;
  onStop(): void;
}) {
  const [text, setText] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const [pictures, setPictures] = useState<Picture[]>([]), [attached, setAttached] = useState<Attached[]>([]), [dragging, setDragging] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [customTime, setCustomTime] = useState('');
  const [scheduleAuto, setScheduleAuto] = useState(auto);
  useEffect(() => { setScheduleAuto(auto); }, [auto]);

  const meters = useMeters();
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!scheduleOpen) return;
    const t = setInterval(() => setNow(Date.now()), 10_000);
    return () => clearInterval(t);
  }, [scheduleOpen]);
  const resetAt = engine.engine === 'claude' ? nextReset(meters.at(-1), now) : null;

  const nextOvernight = () => {
    const d = new Date();
    d.setHours(4, 0, 0, 0);
    if (d.getTime() <= Date.now() + 1800_000) d.setDate(d.getDate() + 1);
    return d.getTime();
  };

  const addPicture = (data: string, name?: string) => setPictures(ps => [...ps, { key: keyOf(), data, ...(name && { name }) }]);
  const attach = async (f: File, clip = f.type.startsWith('video/')) => {
    const most = clip ? MAX_CLIP_BYTES : MAX_FILE_BYTES;
    if (f.size > most) return setError(`${f.name} is ${sizeText(f.size)}: ${clip ? 'a clip' : 'a file'} is at most ${sizeText(most)}.`);
    const data = await readData(f);
    setAttached(fs => fs.length >= MAX_FILES ? (setError(`At most ${MAX_FILES} files a message.`), fs) : [...fs, { key: keyOf(), data, name: f.name || 'file', bytes: f.size }]);
  };
  // A picture the page can draw goes as a picture the model sees; any other file (a HEIC it cannot draw among them) as
  // a file it reads, and so does an animated one, kept whole: drawn as a picture it would be its first frame alone.
  const addFiles = async (files: File[]) => {
    for (const f of files) {
      try {
        if (!f.type.startsWith('image/') || f.type === 'image/svg+xml') { await attach(f); continue; }
        if (isAnimatedPicture(new Uint8Array(await f.arrayBuffer()))) { await attach(f, true); continue; }
        try { addPicture(await asPicture(f), f.name && !/^image\.\w+$/.test(f.name) ? f.name : undefined); } catch { await attach(f); }
      } catch (e) { setError((e as Error).message); }
    }
  };
  const onPaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const files = [...e.clipboardData.files];
    if (!files.length) return;
    // A file alone is taken as a file; text pasted with it still goes into the field.
    if (!e.clipboardData.getData('text/plain')) e.preventDefault();
    void addFiles(files);
  };
  const onDrop = (e: DragEvent<HTMLFormElement>) => {
    const files = [...e.dataTransfer.files];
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
  // What the page puts in (an asset's Ask in chat) goes at the end of what is written. Only the tab in view listens:
  // a hidden tab taking it would lose it, and what waits (the history in view as it came) is taken once a tab shows.
  useEffect(() => active ? onChatInsert(ref => {
    setText(t => `${t}${t && !/\s$/.test(t) ? ' ' : ''}${ref} `);
    requestAnimationFrame(() => { const el = field.current; if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } });
  }) : undefined, [active]);
  const submit = async (e?: FormEvent) => {
    e?.preventDefault();
    const t = text.trim();
    if ((!t && !pictures.length && !attached.length) || busy || running) return;
    setBusy(true); setError('');
    try { await onSend(t, pictures, attached); setText(''); setPictures([]); setAttached([]); } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  };
  const submitSchedule = async (when: { at?: number; reset?: boolean }) => {
    const t = text.trim();
    if ((!t && !pictures.length && !attached.length) || busy || running) return;
    setBusy(true); setError('');
    try {
      await onSchedule(t, pictures, attached, { ...when, auto: scheduleAuto });
      setText(''); setPictures([]); setAttached([]); setScheduleOpen(false); setCustomTime('');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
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
    {!!attached.length && <div className="chat-files pending">{attached.map(f => <span key={f.key} className="chat-file" title={`${f.name} · ${sizeText(f.bytes)}`}>
      <FileText /><span className="chat-file-name">{f.name}</span><span className="chat-file-size">{sizeText(f.bytes)}</span>
      <button type="button" onClick={() => setAttached(fs => fs.filter(x => x.key !== f.key))} title="Leave this file out" aria-label="Remove file"><X /></button>
    </span>)}</div>}
    <textarea ref={field} data-refs="chat" rows={3} value={text} maxLength={MAX_MESSAGE} onChange={e => setText(e.target.value)} onKeyDown={onKey} onPaste={onPaste}
      placeholder={running ? 'Answering… you can write the next message.' : 'Ask for a change, or how to show something. @ points at a storyboard, scene, look…'} aria-label="Message" />
    <div className="chat-send">
      <button type="button" className="chat-icon" onClick={() => choose.current?.click()} title="Attach a picture or any file (or paste it, or drop it here)"><Paperclip /></button>
      <button type="button" className="chat-icon" onClick={() => openPerspectives()} title="Perspectives: every way of seeing a moment, to put one in the message"><Aperture /></button>
      <input ref={choose} type="file" multiple hidden onChange={e => { void addFiles([...(e.target.files ?? [])]); e.target.value = ''; }} />
      <span className="chat-hint">{written.length ? written.map(r => <RefChip key={r.raw} r={r} here={board} />) : 'Enter sends · paste or drop a picture or file'}</span>
      {running ? (
        <button type="button" className="chat-stop" onClick={onStop}><Square />Stop</button>
      ) : (
        <div className="chat-send-actions">
          <button type="button" className={`chat-sched-trigger${scheduleOpen ? ' on' : ''}`}
            onClick={() => setScheduleOpen(o => !o)}
            title="Schedule message or autonomous goal for later or overnight"
            disabled={(!text.trim() && !pictures.length && !attached.length) || busy}>
            <CalendarClock />
            <span>Schedule</span>
            <ChevronDown className={`chat-sched-arrow${scheduleOpen ? ' open' : ''}`} />
          </button>
          <button type="submit" className="go" disabled={(!text.trim() && !pictures.length && !attached.length) || busy || !ready}>
            {busy ? 'Sending…' : 'Send'}
          </button>
        </div>
      )}
    </div>
    {scheduleOpen && <div className="chat-sched-popover" role="dialog" aria-label="Schedule message">
      <div className="chat-sched-popover-head">
        <div className="chat-sched-popover-title"><CalendarClock /><strong>Schedule message or goal</strong></div>
        <button type="button" className="chat-tab-close" style={{ opacity: 1 }} onClick={() => setScheduleOpen(false)} aria-label="Close scheduler"><X /></button>
      </div>
      {engine.engine === 'claude' && (
        <button type="button" className="chat-sched-option reset-opt" onClick={() => void submitSchedule({ reset: true })}>
          <div className="sched-opt-main"><span className="chat-dot ok" /> <strong>When Claude limit resets</strong></div>
          <span className="sched-opt-sub">{resetAt ? `in ${inTime(resetAt - now)} (${whenText(resetAt)})` : 'as soon as 5h limit window resets'}</span>
        </button>
      )}
      <div className="chat-sched-presets">
        <button type="button" onClick={() => void submitSchedule({ at: Date.now() + 3600_000 })}>In 1 hour</button>
        <button type="button" onClick={() => void submitSchedule({ at: Date.now() + 7200_000 })}>In 2 hours</button>
        <button type="button" onClick={() => void submitSchedule({ at: Date.now() + 14400_000 })}>In 4 hours</button>
        <button type="button" onClick={() => void submitSchedule({ at: nextOvernight() })}>Overnight (4 AM)</button>
      </div>
      <div className="chat-sched-custom">
        <input type="datetime-local" aria-label="Specific time" value={customTime} min={new Date().toISOString().slice(0, 16)} onChange={e => setCustomTime(e.target.value)} />
        <button type="button" disabled={!customTime} onClick={() => { const ms = new Date(customTime).getTime(); if (Number.isFinite(ms)) void submitSchedule({ at: ms }); }}>At time</button>
      </div>
      <label className={`chat-sched-auto-toggle${scheduleAuto ? ' on' : ''}`} title="Allow the chat to run multiple steps, sketches, and tools autonomously overnight without pausing for OKs">
        <input type="checkbox" checked={scheduleAuto} onChange={e => setScheduleAuto(e.target.checked)} />
        <span>Run as autonomous goal (runs by itself without manual OKs)</span>
      </label>
    </div>}
    {error && <p className="chat-error">{error}</p>}
  </form>;
}
