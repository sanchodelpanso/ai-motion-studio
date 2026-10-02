// Writing a new storyboard from a prompt. The writing runs in the dev server, so it carries on if the dialog is
// closed or the page reloads; the page follows it and opens the storyboard when it is saved. Every storyboard is
// written as 2D motion graphics, and its 2D animatic is drawn as a plain mock as soon as it is saved; a look is
// chosen after, and the video produced in it in 2D or 3D.
import { useCallback, useEffect, useRef, useState } from 'react';
import { newBoardApi, type BoardDone, type BoardJob } from './api.ts';
import { ENGINE_LABEL, EnginePicker, store, useEngine } from './engine.tsx';
import { BOARD_MINUTES } from './generate.ts';
import { pad2 } from './types.ts';

const DRAFT = 'cs-motion.storyboard.new';
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
const kilo = (n: number) => n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n);
const took = (s: number) => `${Math.floor(s / 60)}:${pad2(Math.floor(s % 60))}`;

/** The storyboard being written in the dev server, followed until it ends; `onSaved` hears the new one's name. */
export function useBoardJob(onSaved: (name: string) => void) {
  const [job, setJob] = useState<BoardJob | null>(null);
  const [last, setLast] = useState<BoardDone | null>(null);
  const following = useRef(false);
  const saved = useRef(onSaved);
  saved.current = onSaved;

  const follow = useCallback(async () => {
    if (following.current) return;
    following.current = true;
    try {
      for (;;) {
        const s = await newBoardApi.status();
        setJob(s.job);
        if (!s.job) {
          setLast(s.last);
          if (s.last?.ok && s.last.name) saved.current(s.last.name);
          return;
        }
        await sleep(1000);
      }
    } catch { /* the dev server went away; the next look picks it up */ }
    finally { following.current = false; }
  }, []);
  // A storyboard being written when the page loads is followed; one that ended before is old news.
  useEffect(() => { newBoardApi.status().then(s => { if (s.job) { setJob(s.job); follow(); } }).catch(() => undefined); }, [follow]);

  const start = async (request: Parameters<typeof newBoardApi.start>[0]) => {
    setLast(null);
    setJob(await newBoardApi.start(request));
    follow();
  };
  const cancel = () => newBoardApi.cancel().catch(() => undefined);
  return { job, last, start, cancel };
}

export type BoardJobState = ReturnType<typeof useBoardJob>;

/** What the writer is doing, in words. */
export function jobLine(job: BoardJob) {
  const retry = job.attempt > 1 ? `Fixing what was wrong (try ${job.attempt}) · ` : '';
  if (job.phase === 'checking') return `${retry}Checking the timing and the references…`;
  if (job.phase === 'writing') return `${retry}Writing · ${kilo(job.chars)} characters · ${job.scenes} scene${job.scenes === 1 ? '' : 's'} so far`;
  return `${retry}Thinking about the arc…`;
}

interface Draft { prompt: string; minutes: number; look: string }
const EMPTY: Draft = { prompt: '', minutes: 3, look: '' };

export default function NewStoryboard({ open, onClose, state }: { open: boolean; onClose(): void; state: BoardJobState }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState<Draft>(() => { const { prompt, minutes, look } = { ...EMPTY, ...store.get<Partial<Draft>>(DRAFT, {}) }; return { prompt, minutes, look }; });
  const [error, setError] = useState('');
  const [now, setNow] = useState(Date.now());
  // Writing needs no tools, so any local model will do.
  const choice = useEngine({ tools: false });
  const { job, last } = state;

  useEffect(() => { store.set(DRAFT, draft); }, [draft]);
  useEffect(() => {
    const d = dialog.current!;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  useEffect(() => {
    if (!job) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [job?.id]);

  const set = (change: Partial<Draft>) => setDraft(d => ({ ...d, ...change }));
  const ready = draft.prompt.trim().length >= 8 && choice.ready && !job;
  const write = async () => {
    setError('');
    try {
      await state.start({ prompt: draft.prompt, minutes: draft.minutes, ...(draft.look.trim() && { look: draft.look }), engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }) });
    } catch (e) { setError((e as Error).message); }
  };

  return (
    <dialog ref={dialog} className="new-board" aria-labelledby="new-board-h" onClose={onClose} onCancel={onClose}>
      <form method="dialog" onSubmit={e => { e.preventDefault(); if (ready) write(); }}>
        <div className="sec-head">
          <h2 className="sec" id="new-board-h">New storyboard</h2>
          <button type="button" className="quiet" onClick={onClose} aria-label="Close">Close</button>
        </div>
        <p className="hint">Describe the video. The whole plan is written for you, as 2D motion graphics: chapters, scenes timed to their narration, beats, sound cues, on-screen type and what each colour means. Then every scene is animated in 2D as a plain mock: what is on screen and how it moves. From there, try looks on its keyframes in Look &amp; style, and produce it in 2D or 3D.</p>

        <label className="vfield">
          <span className="field-label">What is the video about?</span>
          <textarea rows={5} value={draft.prompt} disabled={!!job} onChange={e => set({ prompt: e.target.value })} autoFocus
            placeholder="e.g. How a hash table finds anything in one step: from a coat check to buckets and collisions. For curious beginners who know what an array is." />
        </label>

        <div className="new-board-row">
          <div className="vfield">
            <span className="field-label">Length</span>
            <div className="seg-btns" role="radiogroup" aria-label="Length">
              {BOARD_MINUTES.map(m => <button key={m} type="button" role="radio" aria-checked={draft.minutes === m} disabled={!!job} onClick={() => set({ minutes: m })}>{m} min</button>)}
            </div>
          </div>
        </div>

        <label className="vfield">
          <span className="field-label">Look<span>Optional · the art direction, kept for later: the mock stays plain, and the video is produced in it</span></span>
          <textarea rows={3} value={draft.look} disabled={!!job} onChange={e => set({ look: e.target.value })}
            placeholder="e.g. Warm charcoal ground, cream paper shapes with soft shadows, one sage accent; bouncy, playful easing; chunky rounded type." />
        </label>

        <EnginePicker choice={choice} disabled={!!job} />

        <div className="actions">
          {job
            ? <button type="button" className="go stop" onClick={state.cancel}>Stop</button>
            : <button type="submit" className="go" disabled={!ready}>Write storyboard</button>}
          {job && <span className="hint" role="status">{jobLine(job)} · {ENGINE_LABEL[job.engine]} {job.model} · {took((now - job.started) / 1000)}</span>}
          {!job && <span className="hint">A few minutes for a long video, then the board opens and its scenes animate one by one. It keeps going if you close this.</span>}
        </div>
        {error && <p className="error">{error}</p>}
        {!job && last && !last.ok && <p className="error">{last.error}</p>}
      </form>
    </dialog>
  );
}
