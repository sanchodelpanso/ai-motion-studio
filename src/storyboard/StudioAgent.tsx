// The component studio's Agent tab (ComponentStudio.tsx): a conversation about one component, held in the studio's chat
// (the same agent as the chat drawer, which edits the board's files, checks what it writes and commits it), with what
// the creator is looking at sent along: the component, the rig as it is held, the pins on the picture and the picture
// itself. The agent changes the component's code directly; the studio redraws it as soon as it is saved, and each
// change it makes can be taken back from here.
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUp, Check, Loader2, MapPin, Paperclip, Plus, Square, Undo2, X } from 'lucide-react';
import { chatApi, type ChatState } from '../chat/api.ts';
import { pageContext } from '../chat/context.ts';
import { Markdown } from '../chat/Markdown.tsx';
import { MAX_IMAGE_BYTES, type ChatEngine, type ChatPart, type ChatQuestion } from '../chat/types.ts';
import { tr } from '../i18n/index.ts';
import { useEngine, type EngineChoice } from './engine.tsx';
import type { Entry, Pin } from './MotionBench.tsx';
import { idOf } from './studio-model.ts';
import { useUIState } from './ui-state.tsx';

/** What rides under the creator's words, so the agent knows where it stands: it is split off again for the thread. */
const MARK = '\n\n— component studio —\n';
const engineFrom = (c: EngineChoice): ChatEngine => ({ engine: c.engine, model: c.model || 'opus', ...(c.effort && { effort: c.effort }) });

interface Picture { key: string; data: string; name: string }
const readData = (blob: Blob) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => no(r.error); r.readAsDataURL(blob); });
/** A picture as it is sent: as it is when small, else at most 2000 px wide or tall, as a JPEG. */
async function asPicture(blob: Blob): Promise<string> {
  const data = await readData(blob);
  if (blob.size <= MAX_IMAGE_BYTES * .7 && /^image\/(png|jpeg|webp|gif)$/.test(blob.type)) return data;
  const img = new Image();
  await new Promise((ok, no) => { img.onload = ok; img.onerror = () => no(new Error('That picture could not be read.')); img.src = data; });
  const k = Math.min(1, 2000 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
  c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
  const g = c.getContext('2d')!;
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', .88);
}

/** The chat, read again while an answer is being written (and when the window is back). */
function useThread(scope: string, id: string) {
  const [state, setState] = useState<ChatState | null>(null), [error, setError] = useState('');
  const load = useCallback(async () => {
    if (!id) return setState(null);
    try { setState(await chatApi.read(scope, id)); setError(''); } catch (e) { setError((e as Error).message); }
  }, [scope, id]);
  useEffect(() => { setState(s => (s?.chat.id === id ? s : null)); void load(); }, [load]);
  const running = !!state?.turn && ['starting', 'working'].includes(state.turn.phase);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => { void load(); }, 900);
    return () => clearInterval(t);
  }, [running, load]);
  useEffect(() => { const f = () => { void load(); }; window.addEventListener('focus', f); return () => window.removeEventListener('focus', f); }, [load]);
  return { state, setState, error, setError, running };
}

function Steps({ parts, open }: { parts: ChatPart[]; open?: boolean }) {
  const tools = parts.filter(p => p.type === 'tool');
  if (!tools.length) return null;
  return <details className="studio-steps" open={open}>
    <summary>{tools.length} {tools.length === 1 ? tr('step') : tr('steps')}{tools.some(t => t.type === 'tool' && t.ok === false) ? ` · ${tr('some failed')}` : ''}</summary>
    <ul>{tools.map((t, i) => t.type === 'tool' && <li key={i} className={t.ok === false ? 'failed' : ''} title={t.summary}>
      {t.ok === undefined ? <Loader2 className="spin" /> : t.ok ? <Check /> : <X />}<span>{t.label}</span></li>)}</ul>
  </details>;
}

/** The choices an answer ends on: one click answers (as the drawer words an answer). */
function Questions({ questions, onAnswer }: { questions: ChatQuestion[]; onAnswer(text: string): void }) {
  return <div className="studio-questions">{questions.map(q => <div key={q.id}>
    <p><b>{q.header ?? q.question}</b>{q.header ? ` · ${q.question}` : ''}</p>
    <div className="studio-chipset">{q.options.map(o => <button type="button" key={o.label} className="studio-chip" title={o.description} onClick={() => onAnswer(`${q.header ?? q.question}: ${o.label}`)}>{o.label}</button>)}</div>
  </div>)}</div>;
}

const QUICK = [
  { label: 'Match specimen', text: 'Match this component to its specimen sheet and the look\'s reference pictures: silhouette, proportions, parts and colours.' },
  { label: 'Fit the look', text: 'Tune this component\'s colours and materials to the look, using the look\'s palette and helpers, and keep it the same as the other parts of the video.' },
  { label: 'Fix what\'s wrong', text: 'Look at the picture: fix whatever looks wrong in it (a part missing, a wrong colour, something clipped or floating, a channel that changes nothing).' },
];

export function StudioAgent({ boardId, entry, look, drawn, context, capture, pins, onClearPins, prefill, onPrefilled, busyWriting }: {
  boardId: string; entry: Entry; look: string | null;
  /** There is a picture of it in the viewport to send: a component with no code yet has none. */
  drawn: boolean;
  /** What the creator is looking at, in words (studioContext). */
  context(): string;
  /** The picture as it is now with the pins on it, or null when it cannot be drawn. */
  capture(pins: Pin[]): string | null;
  pins: Pin[]; onClearPins(): void;
  /** Words put in the box from elsewhere (the brief's "Ask the agent"), taken once. */
  prefill?: string; onPrefilled(): void;
  /** The component job is writing this component: the agent waits. */
  busyWriting: boolean;
}) {
  const id = idOf(entry);
  const [chatId, setChatId] = useUIState(boardId, `studio.chat.${id}`, '');
  const [text, setText] = useUIState(boardId, `studio.draft.${id}`, '');
  const [withPicture, setWithPicture] = useUIState(boardId, 'studio.picture', true);
  const { state, setState, error, setError, running } = useThread(boardId, chatId);
  const choice = useEngine({ tools: true });
  const [attached, setAttached] = useState<Picture[]>([]), [busy, setBusy] = useState(false), [problem, setProblem] = useState('');
  const end = useRef<HTMLDivElement>(null), box = useRef<HTMLTextAreaElement>(null), file = useRef<HTMLInputElement>(null);
  useEffect(() => { if (prefill) { setText(prefill); onPrefilled(); box.current?.focus(); } }, [prefill]);
  // a chat that is gone (deleted from the drawer) starts a new thread
  useEffect(() => { if (error === 'No such chat.') { setError(''); setChatId(''); } }, [error]);
  // follow the thread as it grows
  const grown = (state?.chat.messages.length ?? 0) + (state?.turn?.parts.length ?? 0) + (state?.turn?.text.length ?? 0);
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [grown, running]);

  const engine = state?.chat.engine ?? engineFrom(choice);
  const send = async (words: string) => {
    if (!words.trim() || busy) return;
    setBusy(true); setProblem('');
    try {
      const picture = withPicture && drawn ? capture(pins) : null;
      const page = pageContext() ?? { page: 'storyboard' as const, board: boardId };
      const body = `${words.trim()}${MARK}${context()}\nChange this component's code yourself (the files the board keeps it in), check it, and say what you changed; the studio draws it again as soon as it is saved. Do not start a drawing run.${picture ? '\nThe first picture is the viewport as it is now.' : ''}`;
      const images = [...(picture ? [{ data: picture, name: `${entry.type}-viewport.jpg` }] : []), ...attached.map(a => ({ data: a.data, name: a.name }))];
      const r = await chatApi.send(boardId, { ...(chatId && { chat: chatId }), text: body, context: { ...page, workspace: 'objects' }, engine, ...(images.length && { images }) });
      if (r.chat.id !== chatId) setChatId(r.chat.id);
      setState(s => ({ chat: r.chat, turn: r.turn, live: { approvals: [], changes: [] }, scheduled: s?.scheduled }));
      setText(''); setAttached([]);
    } catch (e) { setProblem((e as Error).message); } finally { setBusy(false); }
  };
  const act = async (work: () => Promise<ChatState['chat']>) => { try { const chat = await work(); setState(s => s && { ...s, chat }); } catch (e) { setProblem((e as Error).message); } };
  const take = async (files: FileList | File[]) => {
    for (const f of Array.from(files)) {
      if (!f.type.startsWith('image/')) continue;
      try { const data = await asPicture(f); setAttached(a => [...a, { key: `${Date.now()}${a.length}`, data, name: f.name || 'picture' }]); } catch (e) { setProblem((e as Error).message); }
    }
  };

  const chat = state?.chat, turn = state?.turn;
  const messages = chat?.messages.filter(m => m.role === 'user' || m.role === 'assistant') ?? [];
  const last = messages.at(-1);
  return <div className="studio-agent">
    <div className="studio-thread">
      {!chat && !running && <p className="studio-none">{drawn ? tr('Ask for a change to {name}: colours, materials, shape, how a channel moves. The picture and the rig go with it.', { name: entry.type }) : tr('Ask the agent to build {name}: how it looks and moves, with pictures of the real thing attached.', { name: entry.type })}</p>}
      {messages.map(m => m.role === 'user'
        ? <div key={m.id} className="studio-msg user">
          {!!m.images?.length && <div className="studio-pics">{m.images.map(p => <a key={p.id} href={`/api/chat/${encodeURIComponent(boardId)}/${chat!.id}/images/${p.file}`} target="_blank" rel="noreferrer"><img src={`/api/chat/${encodeURIComponent(boardId)}/${chat!.id}/images/${p.file}`} alt={p.name ?? ''} loading="lazy" /></a>)}</div>}
          <p>{m.text.split(MARK)[0]}</p>
        </div>
        : <div key={m.id} className="studio-msg agent">
          {m.parts && <Steps parts={m.parts} />}
          {m.text ? <div className="chat-md-wrap"><Markdown text={m.text} here={boardId} /></div> : !m.error && <p className="studio-none">{tr('No answer.')}</p>}
          {m.error && <p className="studio-error">{m.error}</p>}
          {chat!.approvals.filter(a => a.turn === m.turn).map(a => <div key={a.id} className={`studio-approval ${a.status}`}>
            <b>{a.title}</b><span>{a.status === 'waiting' ? tr('needs your OK') : a.status}</span>
            {a.status === 'waiting' && <div className="studio-chipset">
              <button type="button" className="studio-chip on" onClick={() => void act(() => chatApi.approve(boardId, chat!.id, a.id, true))}>{tr('Approve')}</button>
              <button type="button" className="studio-chip" onClick={() => void act(() => chatApi.approve(boardId, chat!.id, a.id, false))}>{tr('Decline')}</button></div>}
          </div>)}
          {chat!.changes.filter(c => c.turn === m.turn).map(c => <div key={c.id} className={`studio-change${c.undone ? ' undone' : ''}`}>
            <span>{c.what}</span>
            {c.undone ? <em>{tr('taken back')}</em> : <button type="button" className="studio-mini" onClick={() => void act(() => chatApi.undo(boardId, chat!.id, c.id))} title={tr('Take this change back')}><Undo2 />{tr('Revert')}</button>}
            {c.error && !c.undone && <small className="studio-error">{c.error}</small>}
          </div>)}
          {m.questions && m === last && !running && <Questions questions={m.questions} onAnswer={t => void send(t)} />}
          <p className="studio-meta">{m.engine ? `${m.engine.engine} ${m.engine.model}` : ''}{m.seconds ? ` · ${m.seconds} s` : ''}</p>
        </div>)}
      {running && turn && <div className="studio-msg agent live">
        <Steps parts={turn.parts} open />
        {turn.text && <div className="chat-md-wrap"><Markdown text={turn.text} here={boardId} /></div>}
        {state!.live.changes.map(c => <div key={c.id} className="studio-change"><span>{c.what}</span></div>)}
        <p className="studio-doing"><Loader2 className="spin" />{turn.doing ?? tr('Working')}…</p>
      </div>}
      {!running && turn?.phase === 'failed' && !chat?.messages.some(m => m.turn === turn.turn) && <p className="studio-error">{turn.error}</p>}
      <div ref={end} />
    </div>

    <div className="studio-composer"
      onDragOver={e => { if (e.dataTransfer.types.includes('Files')) e.preventDefault(); }} onDrop={e => { if (e.dataTransfer.files.length) { e.preventDefault(); void take(e.dataTransfer.files); } }}>
      <div className="studio-context" aria-label={tr('What goes with the message')}>
        <button type="button" className={`studio-chip${withPicture && drawn ? ' on' : ''}`} aria-pressed={withPicture && drawn} disabled={!drawn} onClick={() => setWithPicture(!withPicture)} title={tr('Send the viewport as it is, with the pins drawn on it')}>{tr('Viewport')}</button>
        <button type="button" className="studio-chip" disabled={!pins.length} onClick={onClearPins} title={tr('Take the pins off the picture')}><MapPin />{pins.length} {pins.length === 1 ? tr('pin') : tr('pins')}</button>
        {attached.map(a => <span key={a.key} className="studio-attached"><img src={a.data} alt={a.name} /><button type="button" onClick={() => setAttached(x => x.filter(y => y.key !== a.key))} aria-label={tr('Remove the picture')}><X /></button></span>)}
      </div>
      <div className="studio-quick" role="group" aria-label={tr('Quick requests')}>
        {QUICK.map(q => <button type="button" key={q.label} className="studio-chip" onClick={() => { setText(text.trim() ? `${text.trim()} ${q.text}` : q.text); box.current?.focus(); }} title={q.text}>{tr(q.label)}</button>)}
      </div>
      <textarea ref={box} rows={3} value={text} onChange={e => setText(e.target.value)} disabled={busy || busyWriting}
        placeholder={busyWriting ? tr('The component job is writing it…') : drawn ? tr('Ask for a change to {name}… (paste or drop a picture to attach it)', { name: entry.type }) : tr('Describe {name}… (paste or drop a picture to attach it)', { name: entry.type })}
        onPaste={e => { const f = Array.from(e.clipboardData.files); if (f.length) { e.preventDefault(); void take(f); } }}
        onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey || !e.shiftKey) && !e.nativeEvent.isComposing) { e.preventDefault(); if (choice.ready && !running) void send(text); } }} />
      <div className="studio-composer-row">
        <span className="studio-engine mono" title={tr('The engine is the one chosen in the top bar')}>{engine.engine} · {engine.model}{engine.effort ? ` · ${engine.effort}` : ''}</span>
        <span className="studio-rig-gap" />
        <button type="button" className="studio-icon" onClick={() => file.current?.click()} aria-label={tr('Attach a picture')} data-tooltip={tr('Attach a picture')}><Paperclip /></button>
        <input ref={file} type="file" accept="image/*" multiple hidden onChange={e => { if (e.target.files) void take(e.target.files); e.target.value = ''; }} />
        <button type="button" className="studio-icon" disabled={!chat} onClick={() => { setChatId(''); setState(null); }} aria-label={tr('A new thread')} data-tooltip={tr('A new thread for this component')}><Plus /></button>
        {running
          ? <button type="button" className="studio-send stop" onClick={() => void chatApi.stop(boardId, chat!.id).then(() => undefined, e => setProblem((e as Error).message))} aria-label={tr('Stop')} data-tooltip={tr('Stop')}><Square /></button>
          : <button type="button" className="studio-send" disabled={!text.trim() || busy || busyWriting || !choice.ready} onClick={() => void send(text)} aria-label={tr('Send')} data-tooltip={tr('Send')}>{busy ? <Loader2 className="spin" /> : <ArrowUp />}</button>}
      </div>
      {(problem || error) && <p className="studio-error" role="alert">{problem || error}</p>}
    </div>
  </div>;
}
