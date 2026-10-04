// Planning a new storyboard from a brief: what the video explains, to whom, and what the plan must get right. The
// planning runs in the API process, so it carries on if the dialog is closed or the page reloads; the page
// follows it and opens the storyboard when it is saved. Its mock is sketched as soon as it is saved; the look is
// chosen after, and the video produced in it in 2D or 3D.
import { useCallback, useEffect, useRef, useState } from 'react';
import { boardApi, newBoardApi, type BoardDone, type BoardJob, type StoryboardSummary } from './api.ts';
import { ENGINE_LABEL, EnginePicker, store, useEngine } from './engine.tsx';
import { BOARD_MINUTES } from './generate.ts';
import { pad2, type AudienceProfile, type ExplanationBrief, type HookMode, type ProductionTarget } from './types.ts';

const DRAFT = 'cs-motion.storyboard.brief';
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

/** What the planner is doing, in words. */
export function jobLine(job: BoardJob) {
  const retry = job.attempt > 1 ? `Fixing what was wrong (try ${job.attempt}) · ` : '';
  if (job.phase === 'checking') return `${retry}Checking the timing and the references…`;
  if (job.phase === 'writing') return `${retry}Writing · ${kilo(job.chars)} characters · ${job.scenes} scene${job.scenes === 1 ? '' : 's'} so far`;
  return `${retry}Working out the explanation…`;
}

/** The form as typed: lists one item to a line, a fact's source after " | ". */
interface Draft {
  topic: string; minutes: number; look: string; target: '' | ProductionTarget;
  profile: string; audience: string; knows: string; newTo: string; notes: string;
  buildsOn: string[]; objective: string; misconceptions: string; facts: string; checked: boolean; leaveOut: string;
  hook: HookMode; hookText: string; language: string; question: string; reasoning: string;
}
const EMPTY: Draft = {
  topic: '', minutes: 3, look: '', target: '', profile: '', audience: '', knows: '', newTo: '', notes: '',
  buildsOn: [], objective: '', misconceptions: '', facts: '', checked: true, leaveOut: '', hook: 'auto', hookText: '', language: 'English', question: '', reasoning: '',
};
const lines = (text: string) => text.split('\n').map(l => l.trim()).filter(Boolean);

/** A brief as the form shows it. */
function draftOf(b: ExplanationBrief, keep: Draft): Draft {
  return {
    ...keep, topic: b.topic, minutes: (BOARD_MINUTES as readonly number[]).includes(b.minutes) ? b.minutes : keep.minutes,
    profile: b.audience.profile ?? '', audience: b.audience.name, knows: b.audience.knows.join('\n'), newTo: b.audience.newTo.join('\n'), notes: b.audience.notes ?? '',
    buildsOn: b.buildsOn ?? [], objective: b.objective ?? '', misconceptions: (b.misconceptions ?? []).join('\n'),
    facts: (b.facts ?? []).map(f => f.source ? `${f.statement} | ${f.source}` : f.statement).join('\n'), checked: (b.facts ?? []).every(f => f.status === 'checked'),
    leaveOut: (b.leaveOut ?? []).join('\n'), hook: b.hook?.mode ?? 'auto', hookText: b.hook?.text ?? '', language: b.language ?? 'English',
    question: b.check?.question ?? '', reasoning: b.check?.reasoning ?? '',
  };
}

/** The form as a brief, leaving out what was left empty. */
function briefOf(d: Draft): ExplanationBrief {
  const facts = lines(d.facts).map(l => { const [statement, ...source] = l.split(' | '); return { statement: statement.trim(), ...(source.length && { source: source.join(' | ').trim() }), status: d.checked ? 'checked' as const : 'supplied' as const }; });
  return {
    topic: d.topic.trim(),
    audience: { ...(d.profile && { profile: d.profile }), name: d.audience.trim(), knows: lines(d.knows), newTo: lines(d.newTo), ...(d.notes.trim() && { notes: d.notes.trim() }) },
    ...(d.buildsOn.length && { buildsOn: d.buildsOn }),
    ...(d.objective.trim() && { objective: d.objective.trim() }),
    ...(lines(d.misconceptions).length && { misconceptions: lines(d.misconceptions) }),
    ...(facts.length && { facts }),
    ...(lines(d.leaveOut).length && { leaveOut: lines(d.leaveOut) }),
    hook: { mode: d.hook, ...(d.hook === 'supplied' && { text: d.hookText.trim() }) },
    minutes: d.minutes,
    ...(d.language.trim() && { language: d.language.trim() }),
    ...(d.question.trim() && { check: { question: d.question.trim(), ...(d.reasoning.trim() && { reasoning: d.reasoning.trim() }) } }),
  };
}

const HOOKS: { id: HookMode; label: string }[] = [{ id: 'auto', label: 'If it helps' }, { id: 'supplied', label: 'This one' }, { id: 'none', label: 'None' }];

export default function NewStoryboard({ open, onClose, state }: { open: boolean; onClose(): void; state: BoardJobState }) {
  const dialog = useRef<HTMLDialogElement>(null);
  // A draft from before briefs was a prompt: it becomes the topic.
  const [draft, setDraft] = useState<Draft>(() => {
    const saved = store.get<Partial<Draft>>(DRAFT, {}), old = store.get<{ prompt?: string; minutes?: number; look?: string }>('cs-motion.storyboard.new', {});
    return { ...EMPTY, ...(old.prompt && { topic: old.prompt }), ...(old.minutes && { minutes: old.minutes }), ...(old.look && { look: old.look }), ...saved };
  });
  const [profiles, setProfiles] = useState<AudienceProfile[]>([]);
  const [examples, setExamples] = useState<{ id: string; brief: ExplanationBrief }[]>([]);
  const [boards, setBoards] = useState<StoryboardSummary[]>([]);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');
  const [now, setNow] = useState(Date.now());
  // Writing needs no tools, so any local model will do.
  const choice = useEngine({ tools: false });
  const { job, last } = state;

  useEffect(() => { store.set(DRAFT, draft); }, [draft]);
  useEffect(() => {
    const d = dialog.current!;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
    if (!open) return;
    newBoardApi.profiles().then(list => {
      setProfiles(list);
      // A first brief starts from the default audience.
      setDraft(d => d.audience || !list[0] ? d : { ...d, profile: list[0].id, audience: list[0].name, knows: list[0].knows.join('\n'), newTo: list[0].newTo.join('\n'), notes: list[0].notes ?? '' });
    }).catch(() => undefined);
    newBoardApi.briefs().then(setExamples).catch(() => undefined);
    boardApi.list().then(setBoards).catch(() => undefined);
  }, [open]);
  useEffect(() => {
    if (!job) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [job?.id]);

  const set = (change: Partial<Draft>) => setDraft(d => ({ ...d, ...change }));
  const pickProfile = (id: string) => {
    const p = profiles.find(x => x.id === id);
    if (p) set({ profile: p.id, audience: p.name, knows: p.knows.join('\n'), newTo: p.newTo.join('\n'), notes: p.notes ?? '' });
  };
  const saveProfile = async () => {
    setError(''); setSaved('');
    try {
      const p = await newBoardApi.saveProfile({ name: draft.audience, knows: lines(draft.knows), newTo: lines(draft.newTo), ...(draft.notes.trim() && { notes: draft.notes.trim() }) });
      setProfiles(list => [...list.filter(x => x.id !== p.id), p]);
      set({ profile: p.id });
      setSaved(`Saved as the profile “${p.name}”.`);
    } catch (e) { setError((e as Error).message); }
  };
  const ready = draft.topic.trim().length >= 8 && !!draft.audience.trim() && (draft.hook !== 'supplied' || !!draft.hookText.trim()) && choice.ready && !job;
  const write = async () => {
    setError('');
    try {
      await state.start({
        prompt: draft.topic, minutes: draft.minutes, brief: briefOf(draft), ...(draft.look.trim() && { look: draft.look }), ...(draft.target && { target: draft.target }),
        engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }),
      });
    } catch (e) { setError((e as Error).message); }
  };
  const more = [draft.objective, draft.misconceptions, draft.facts, draft.leaveOut, draft.question].filter(v => v.trim()).length + draft.buildsOn.length + (draft.hook !== 'auto' ? 1 : 0);

  return (
    <dialog ref={dialog} className="new-board" aria-labelledby="new-board-h" onClose={onClose} onCancel={onClose}>
      <form method="dialog" onSubmit={e => { e.preventDefault(); if (ready) write(); }}>
        <div className="sec-head">
          <h2 className="sec" id="new-board-h">New storyboard</h2>
          <button type="button" className="quiet" onClick={onClose} aria-label="Close">Close</button>
        </div>
        <p className="hint">Say what the video explains and to whom. One plan is written from it, with the evidence-based rules in library/learning: narration, scenes timed to it, beats, on-screen words. Then every scene is sketched as a plain mock, cheaply, to review the explanation by; edit it in the Plan and Edit scene tabs, then choose its look and produce it in 2D or 3D.</p>

        {!!examples.length && (
          <label className="vfield">
            <span className="field-label">Start from<span>An example brief fills every field</span></span>
            <select value="" disabled={!!job} onChange={e => { const b = examples.find(x => x.id === e.target.value); if (b) setDraft(d => draftOf(b.brief, d)); }}>
              <option value="">Your own brief</option>
              {examples.map(x => <option key={x.id} value={x.id}>Example: {x.brief.topic.slice(0, 70)}{x.brief.topic.length > 70 ? '…' : ''}</option>)}
            </select>
          </label>
        )}

        <label className="vfield">
          <span className="field-label">What does the video explain?</span>
          <textarea rows={3} value={draft.topic} disabled={!!job} onChange={e => set({ topic: e.target.value })} autoFocus
            placeholder="e.g. How a hash table finds a value in one step, and what a collision costs." />
        </label>

        <fieldset className="brief-audience" disabled={!!job}>
          <legend className="field-label">Who is it for?<span>One audience per video</span></legend>
          <div className="new-board-row">
            <select aria-label="Audience profile" value={draft.profile} onChange={e => pickProfile(e.target.value)}>
              <option value="">No profile</option>
              {profiles.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <input aria-label="Audience name" value={draft.audience} onChange={e => set({ audience: e.target.value, profile: '' })} placeholder="e.g. Backend engineers" />
            <button type="button" className="quiet" onClick={saveProfile} disabled={!draft.audience.trim()}>Save as profile</button>
          </div>
          <div className="brief-pair">
            <label className="vfield"><span className="field-label">They know<span>One to a line</span></span>
              <textarea rows={4} value={draft.knows} onChange={e => set({ knows: e.target.value, profile: '' })} /></label>
            <label className="vfield"><span className="field-label">New to them<span>Introduced before it is relied on</span></span>
              <textarea rows={4} value={draft.newTo} onChange={e => set({ newTo: e.target.value, profile: '' })} /></label>
          </div>
          <label className="vfield"><span className="field-label">About them<span>Optional</span></span>
            <textarea rows={2} value={draft.notes} onChange={e => set({ notes: e.target.value, profile: '' })} /></label>
          {saved && <p className="hint" role="status">{saved}</p>}
        </fieldset>

        <div className="new-board-row">
          <div className="vfield">
            <span className="field-label">Length</span>
            <div className="seg-btns" role="radiogroup" aria-label="Length">
              {BOARD_MINUTES.map(m => <button key={m} type="button" role="radio" aria-checked={draft.minutes === m} disabled={!!job} onClick={() => set({ minutes: m })}>{m} min</button>)}
            </div>
          </div>
          <label className="vfield"><span className="field-label">Language</span>
            <input value={draft.language} disabled={!!job} onChange={e => set({ language: e.target.value })} /></label>
        </div>

        <details className="brief-more">
          <summary>The objective, misconceptions, facts and the rest{more ? ` · ${more} filled in` : ''}</summary>
          <fieldset disabled={!!job}>
            <label className="vfield"><span className="field-label">Objective<span>What the viewer can explain afterwards; left empty, the plan chooses one</span></span>
              <textarea rows={2} value={draft.objective} onChange={e => set({ objective: e.target.value })} /></label>
            <label className="vfield"><span className="field-label">Misconceptions to correct<span>One to a line; each gets a review finding before the plan is accepted</span></span>
              <textarea rows={2} value={draft.misconceptions} onChange={e => set({ misconceptions: e.target.value })} /></label>
            <label className="vfield"><span className="field-label">Facts the plan must agree with<span>One to a line; a source after “ | ”</span></span>
              <textarea rows={3} value={draft.facts} onChange={e => set({ facts: e.target.value })} /></label>
            <label className="check"><input type="checkbox" checked={draft.checked} onChange={e => set({ checked: e.target.checked })} /> I checked these facts (otherwise they are taken as supplied)</label>
            <label className="vfield"><span className="field-label">Leave out<span>One to a line</span></span>
              <textarea rows={2} value={draft.leaveOut} onChange={e => set({ leaveOut: e.target.value })} /></label>
            <div className="vfield">
              <span className="field-label">Hook</span>
              <div className="seg-btns" role="radiogroup" aria-label="Hook">
                {HOOKS.map(h => <button key={h.id} type="button" role="radio" aria-checked={draft.hook === h.id} onClick={() => set({ hook: h.id })}>{h.label}</button>)}
              </div>
              {draft.hook === 'supplied' && <textarea rows={2} aria-label="The hook" value={draft.hookText} onChange={e => set({ hookText: e.target.value })} placeholder="The question or moment to open on" />}
            </div>
            {!!boards.length && (
              <div className="vfield">
                <span className="field-label">Builds on<span>Earlier videos whose objectives the viewer already has</span></span>
                <div className="brief-boards">
                  {boards.map(b => <label key={b.name} className="check"><input type="checkbox" checked={draft.buildsOn.includes(b.name)}
                    onChange={e => set({ buildsOn: e.target.checked ? [...draft.buildsOn, b.name] : draft.buildsOn.filter(x => x !== b.name) })} /> {b.title}</label>)}
                </div>
              </div>
            )}
            <label className="vfield"><span className="field-label">Check question<span>Never shown to the planner; asked of the plan at review</span></span>
              <textarea rows={2} value={draft.question} onChange={e => set({ question: e.target.value })} placeholder="A question the viewer should be able to answer afterwards" /></label>
            {draft.question.trim() && <label className="vfield"><span className="field-label">Its expected reasoning</span>
              <textarea rows={2} value={draft.reasoning} onChange={e => set({ reasoning: e.target.value })} /></label>}
          </fieldset>
        </details>

        <div className="vfield">
          <span className="field-label">Produce in<span>Optional · decides what the visual direction can do; the plan itself is the same either way</span></span>
          <div className="seg-btns" role="radiogroup" aria-label="Produce in">
            {([['', 'Decide later'], ['canvas', 'Canvas 2D'], ['blender', 'Blender 3D']] as const).map(([v, label]) => (
              <button key={v} type="button" role="radio" aria-checked={draft.target === v} disabled={!!job} onClick={() => set({ target: v })}>{label}</button>
            ))}
          </div>
        </div>
        <label className="vfield">
          <span className="field-label">Look<span>Optional · the art direction, kept for Look &amp; style: the plan and its mock stay plain</span></span>
          <textarea rows={2} value={draft.look} disabled={!!job} onChange={e => set({ look: e.target.value })}
            placeholder="e.g. Warm charcoal ground, cream paper shapes with soft shadows, one sage accent; chunky rounded type." />
        </label>

        <EnginePicker choice={choice} disabled={!!job} />

        <div className="actions">
          {job
            ? <button type="button" className="go stop" onClick={state.cancel}>Stop</button>
            : <button type="submit" className="go" disabled={!ready}>Plan the storyboard</button>}
          {job && <span className="hint" role="status">{jobLine(job)} · {ENGINE_LABEL[job.engine]} {job.model} · {took((now - job.started) / 1000)}</span>}
          {!job && <span className="hint">A few minutes for a long video, then the board opens and its scenes are sketched one by one. It keeps going if you close this.</span>}
        </div>
        {error && <p className="error">{error}</p>}
        {!job && last && !last.ok && <p className="error">{last.error}</p>}
      </form>
    </dialog>
  );
}
