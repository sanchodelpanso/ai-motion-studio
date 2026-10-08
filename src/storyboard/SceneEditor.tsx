// Editing the scene in the player: its words, its timed beats and type, its length, by hand or rewritten from a
// note by the engine that planned it. The preview applies the rules the save applies (src/storyboard/edit.ts), so
// what is shown before saving is what is saved; every save is a revision of the plan, and sketches the scene again.
// Narration is edited part by part: rewording a part keeps its id, so the beats that land with it stay with it,
// and deleting a part something lands with is refused until that is anchored elsewhere.
import { tr } from '../i18n/index.ts';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { RewriteOrigin } from './types.ts';
import { planApi, type SceneRewrite } from './api.ts';
import { applySceneEdit, isPlanAccepted, cueLine, parseCueLines, spokenSeconds, type SceneEdit } from './edit.ts';
import { contentHash } from './mock-plan.ts';
import { usd } from './run-state.tsx';
import { PAUSE_REASONS, anchoredTimes, beatsOf, durationOf, isPause, newPartId, pad2, partText, pauseSeconds, timecode, type Cue, type CueAnchor, type NarrationItem, type PauseReason, type StoryboardDoc, type StoryScene } from './types.ts';

/** The scene's plain fields as the form holds them: lists one item to a line, sound cues as "seconds text". */
interface Fields { title: string; duration: string; purpose: string; assumes: string; establishes: string; link: string; keep: string; sfx: string; motion: string; composition: string }
/** A beat or type cue as a row: its time, its words, and the part it lands with. */
interface Row { t: number; text: string; anchor?: CueAnchor }
interface Form { fields: Fields; narration: NarrationItem[]; beats: Row[]; type: Row[] }

const lines = (text: string) => text.split('\n').map(l => l.trim()).filter(Boolean);
const timed = (cues: Cue[] = []) => cues.map(([t, what]): Cue => [t, what]);
const rowsOf = (cues: Cue[] = []): Row[] => cues.map(([t, text, anchor]) => ({ t, text, ...(anchor && { anchor }) }));
const cuesOf = (rows: Row[]): Cue[] => rows.map(r => r.anchor ? [r.t, r.text, r.anchor] : [r.t, r.text]);
const clip = (text: string, n = 44) => text.length > n ? `${text.slice(0, n - 1)}…` : text;

function formOf(s: StoryScene | Required<SceneEdit>): Form {
  const scene = 'id' in s;
  return {
    fields: {
      title: s.title, duration: String(scene ? durationOf(s) : s.duration),
      purpose: s.purpose ?? '', assumes: (s.assumes ?? []).join('\n'), establishes: (s.establishes ?? []).join('\n'), link: s.link ?? '',
      keep: (s.keep ?? []).join('\n'), sfx: (s.sfx ?? []).map(cueLine).join('\n'), motion: s.motion.join('\n'), composition: s.composition,
    },
    narration: s.narration,
    beats: rowsOf(scene ? beatsOf(s) : s.beats),
    type: rowsOf(s.type),
  };
}
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** The form as an edit: only what differs from the scene, and what could not be read. */
function editOf(f: Form, s: StoryScene): { edit: SceneEdit; bad: string[] } {
  const bad: string[] = [], edit: SceneEdit = {}, x = f.fields;
  const duration = Number(x.duration);
  if (!x.duration.trim() || !Number.isFinite(duration)) bad.push('The length is a number of seconds.');
  if (f.narration.some(n => !isPause(n) && !n.say.trim())) bad.push('A narration row is empty: write its sentence or remove it.');
  if (x.title !== s.title) edit.title = x.title;
  if (Number.isFinite(duration) && duration !== durationOf(s)) edit.duration = duration;
  if (!same(f.narration, s.narration)) edit.narration = f.narration;
  if (!same(cuesOf(f.beats), beatsOf(s))) edit.beats = cuesOf(f.beats);
  if (!same(cuesOf(f.type), s.type ?? [])) edit.type = cuesOf(f.type);
  const sfx = parseCueLines(x.sfx);
  if (sfx.bad.length) bad.push(`Sound cues: “${sfx.bad[0]}” is not a time in seconds and its text.`);
  // Sound cues are edited as text, which has no anchors: only a changed one is saved, so the others keep theirs.
  if (!same(sfx.cues, timed(s.sfx))) edit.sfx = sfx.cues;
  if (!same(lines(x.motion), s.motion)) edit.motion = lines(x.motion);
  if (x.composition.trim() !== s.composition) edit.composition = x.composition;
  if (!same(lines(x.keep), s.keep ?? [])) edit.keep = lines(x.keep);
  if (x.purpose.trim() !== (s.purpose ?? '')) edit.purpose = x.purpose;
  if (x.link.trim() !== (s.link ?? '')) edit.link = x.link;
  if (!same(lines(x.assumes), s.assumes ?? [])) edit.assumes = lines(x.assumes);
  if (!same(lines(x.establishes), s.establishes ?? [])) edit.establishes = lines(x.establishes);
  return { edit, bad };
}

/** A form as text, field by field: what a rewrite is compared by, side by side. */
function formText(f: Form): Record<string, string> {
  const part = (id: string) => { const k = f.narration.findIndex(n => n.id === id); return k < 0 ? `${id} (gone)` : `${k + 1}`; };
  const rows = (rs: Row[]) => rs.map(r => `${r.t.toFixed(1)} ${r.text}${r.anchor ? ` → part ${part(r.anchor.part)}${r.anchor.at === 'end' ? ' (end)' : ''}${r.anchor.attend ? ` · ${r.anchor.attend}` : ''}` : ''}`).join('\n');
  return {
    Title: f.fields.title, 'Length (s)': f.fields.duration,
    Narration: f.narration.map((n, k) => `${k + 1}. ${isPause(n) ? `[${n.pause}] ${n.reason ?? ''} ${Math.round(pauseSeconds(n) * 10) / 10} s` : n.say}`).join('\n'),
    Purpose: f.fields.purpose, Assumes: f.fields.assumes, Establishes: f.fields.establishes, 'Link to the next': f.fields.link,
    Beats: rows(f.beats), 'On-screen type': rows(f.type), 'Sound cues': f.fields.sfx, 'Must keep': f.fields.keep,
    Motion: f.fields.motion, Composition: f.fields.composition,
  };
}

/** The narration, one part to a row: sentences in their words, pauses with what happens, why, and how long. */
function NarrationRows({ parts, taken, disabled, onChange }: { parts: NarrationItem[]; taken: Set<string>; disabled: boolean; onChange(parts: NarrationItem[]): void }) {
  const set = (k: number, next: NarrationItem) => onChange(parts.map((n, j) => j === k ? next : n));
  const move = (k: number, by: number) => { const next = [...parts]; const [n] = next.splice(k, 1); next.splice(k + by, 0, n); onChange(next); };
  const add = (pause: boolean) => {
    const id = newPartId([...taken, ...parts.map(n => n.id)]);
    onChange([...parts, pause ? { id, pause: '', reason: 'observe', seconds: 2 } : { id, say: '' }]);
  };
  return <>
    <ol className="parts">
      {parts.map((n, k) => (
        <li key={n.id} className={isPause(n) ? 'pause' : ''}>
          <span className="mono part-n">{k + 1}</span>
          {isPause(n)
            ? <div className="part-pause">
              <input value={n.pause} disabled={disabled} placeholder={tr('What happens while nothing is said')} aria-label={`Pause ${k + 1}: what happens`} onChange={e => set(k, { ...n, pause: e.target.value })} />
              <select value={n.reason ?? ''} disabled={disabled} aria-label={`Pause ${k + 1}: why`} onChange={e => { const { reason: _, ...rest } = n; set(k, e.target.value ? { ...rest, reason: e.target.value as PauseReason } : rest); }}>
                <option value="">{tr('Why?')}</option>
                {PAUSE_REASONS.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
              <input type="number" min={0.3} max={20} step={0.5} disabled={disabled} aria-label={`Pause ${k + 1}: seconds`} value={Math.round(pauseSeconds(n) * 10) / 10}
                onChange={e => { const { weight: _, ...rest } = n; set(k, { ...rest, seconds: Number(e.target.value) }); }} />
              <span className="hint">s</span>
            </div>
            : <textarea rows={2} value={n.say} disabled={disabled} aria-label={`Sentence ${k + 1}`} onChange={e => set(k, { ...n, say: e.target.value })} />}
          <span className="part-tools">
            <button className="quiet" disabled={disabled || !k} onClick={() => move(k, -1)} aria-label={`Move part ${k + 1} up`}>↑</button>
            <button className="quiet" disabled={disabled || k === parts.length - 1} onClick={() => move(k, 1)} aria-label={`Move part ${k + 1} down`}>↓</button>
            <button className="quiet" disabled={disabled} onClick={() => onChange(parts.filter((_, j) => j !== k))} aria-label={`Remove part ${k + 1}`}>✕</button>
          </span>
        </li>
      ))}
    </ol>
    <div className="actions">
      <button className="quiet" disabled={disabled} onClick={() => add(false)}>{tr('+ Sentence')}</button>
      <button className="quiet" disabled={disabled} onClick={() => add(true)}>{tr('+ Pause')}</button>
    </div>
  </>;
}

/** Beats or type cues, one to a row: the part each lands with (its time follows it), or a time of its own. */
function CueRows({ rows, what, parts, entities, timeOf, disabled, onChange }: {
  rows: Row[]; what: string; parts: NarrationItem[]; entities?: StoryboardDoc['entities']; timeOf(rows: Row[]): (k: number, anchor: CueAnchor) => number; disabled: boolean; onChange(rows: Row[]): void;
}) {
  const set = (k: number, next: Row) => onChange(rows.map((r, j) => j === k ? next : r));
  const anchor = (k: number, a: CueAnchor | undefined) => {
    const r = rows[k];
    if (!a) { const { anchor: _, ...rest } = r; set(k, rest); return; }
    set(k, { ...r, anchor: a, t: timeOf(rows)(k, a) });
  };
  return <>
    <ol className="cue-rows">
      {rows.map((r, k) => (
        <li key={k}>
          <select value={r.anchor?.part ?? ''} disabled={disabled} aria-label={`${what} ${k + 1}: lands with`}
            onChange={e => { const { inferred: _, ...was } = r.anchor ?? { part: '' }; anchor(k, e.target.value ? { ...was, part: e.target.value } : undefined); }}>
            <option value="">{tr('At a time')}</option>
            {parts.map((n, j) => <option key={n.id} value={n.id}>{j + 1} · {clip(partText(n) || '(empty)')}</option>)}
          </select>
          {r.anchor
            ? <select value={r.anchor.at ?? 'start'} disabled={disabled} aria-label={`${what} ${k + 1}: as the part starts or ends`}
              onChange={e => { const { inferred: _, at: __, ...was } = r.anchor!; anchor(k, e.target.value === 'end' ? { ...was, at: 'end' } : was); }}>
              <option value="start">{tr('as it starts')}</option><option value="end">{tr('as it ends')}</option>
            </select>
            : <input type="number" min={0} step={0.1} value={r.t} disabled={disabled} aria-label={`${what} ${k + 1}: seconds`} onChange={e => set(k, { ...r, t: Number(e.target.value) })} />}
          <input className="cue-text" value={r.text} disabled={disabled} aria-label={`${what} ${k + 1}`} onChange={e => set(k, { ...r, text: e.target.value })} />
          {r.anchor && !!entities?.length && (
            <select value={r.anchor.attend ?? ''} disabled={disabled} aria-label={`${what} ${k + 1}: where the eye goes`}
              onChange={e => { const { inferred: _, attend: __, ...was } = r.anchor!; anchor(k, e.target.value ? { ...was, attend: e.target.value } : was); }}>
              <option value="">{tr('Eye: —')}</option>
              {entities.map(x => <option key={x.id} value={x.id}>{tr('Eye:')} {x.name}</option>)}
            </select>
          )}
          <span className="mono cue-t">{r.t.toFixed(1)} s</span>
          {r.anchor?.inferred && <button className="quiet badge" disabled={disabled} title={tr('Worked out from its time on a plan from before anchors. Keep this part, or pick another.')} onClick={() => { const { inferred: _, ...was } = r.anchor!; set(k, { ...r, anchor: was }); }}>{tr('inferred ✓')}</button>}
          <button className="quiet" disabled={disabled} onClick={() => onChange(rows.filter((_, j) => j !== k))} aria-label={`Remove ${what.toLowerCase()} ${k + 1}`}>✕</button>
        </li>
      ))}
    </ol>
    <div className="actions"><button className="quiet" disabled={disabled || !parts.length} onClick={() => { const a = { part: parts.at(-1)!.id }, next = [...rows, { t: 0, text: '', anchor: a }]; onChange(next.map((r, j) => j === rows.length ? { ...r, t: timeOf(next)(j, a) } : r)); }}>+ {what}</button></div>
  </>;
}

interface Props {
  doc: StoryboardDoc;
  index: number;
  onRefresh(): void;
}

export default function SceneEditor({ doc, index, onRefresh }: Props) {
  const scene = doc.scenes[index], revision = doc.review?.revision ?? 0;
  const [form, setForm] = useState<Form>(() => formOf(scene));
  const [why, setWhy] = useState('');
  // The rewrite the form holds, when it came from one: saving it keeps its note and says a model wrote it.
  const [fromRewrite, setFromRewrite] = useState<RewriteOrigin | null>(null);
  const [note, setNote] = useState('');
  const [proposal, setProposal] = useState<SceneRewrite | null>(null);
  const [busy, setBusy] = useState<'' | 'saving' | 'rewriting'>('');
  const [error, setError] = useState('');
  const [said, setSaid] = useState('');
  const context = `${doc.id}/${scene.id}/${revision}/${contentHash(scene)}`;
  const currentContext = useRef(context);
  currentContext.current = context;
  const request = useRef(0);
  useEffect(() => () => { request.current++; }, []);
  // A new scene, or the plan changing under the form (a save, a rewrite kept, another tab): start from what is saved.
  useEffect(() => { request.current++; setForm(formOf(scene)); setFromRewrite(null); setError(''); setProposal(null); setNote(''); setSaid(''); setBusy(''); }, [context]);

  const { edit, bad } = useMemo(() => editOf(form, scene), [form, scene]);
  const changed = Object.keys(edit).length > 0;
  const preview = useMemo(() => changed && !bad.length ? applySceneEdit(doc, scene.id, edit) : null, [changed, bad.length, doc, scene.id, edit]);
  const set = (k: keyof Fields) => (e: { target: { value: string } }) => setForm(f => ({ ...f, fields: { ...f.fields, [k]: e.target.value } }));
  const handFixed = !!doc.mockPlan?.scenes[scene.id]?.hand;
  const speak = spokenSeconds(form.narration);
  // Where a cue anchored to a part lands, in the scene as the form has it: its words and its length.
  const draft: StoryScene = { ...scene, narration: form.narration, end: scene.start + (Number(form.fields.duration) || durationOf(scene)) };
  /** The time row `k` of `rows` lands at once anchored to `a`, spaced with the other rows on the same part. */
  const timeIn = (rows: Row[]) => (k: number, a: CueAnchor) => anchoredTimes(draft, cuesOf(rows.map((r, j) => j === k ? { ...r, anchor: a } : r)))[k][0];
  const taken = useMemo(() => new Set(scene.narration.map(n => n.id)), [scene]);

  const save = async (change: SceneEdit, author: 'creator' | 'rewrite', reason: string, origin?: RewriteOrigin) => {
    if (origin && (origin.board !== doc.id || origin.scene !== scene.id || origin.revision !== revision)) {
      setError('This rewrite belongs to an earlier scene or revision. Request a new rewrite.'); return;
    }
    const savingContext = context, token = ++request.current;
    setBusy('saving'); setError(''); setSaid('');
    try {
      const r = await planApi.edit(doc.id, { revision, scene: scene.id, edit: change, author, ...(origin && { rewrite: origin }), ...(reason.trim() && { note: reason.trim() }) });
      onRefresh();
      if (currentContext.current !== savingContext || token !== request.current) return;
      setWhy(''); setProposal(null); setFromRewrite(null);
      setSaid(`Saved as revision ${r.doc.review?.revision ?? revision + 1}; the scene is being sketched again.${r.warnings.length ? ` ${r.warnings.join(' ')}` : ''}`);
    } catch (e) { if (currentContext.current === savingContext && token === request.current) setError((e as Error).message); }
    finally { if (currentContext.current === savingContext && token === request.current) setBusy(''); }
  };
  const rewrite = async () => {
    const rewritingContext = context, token = ++request.current;
    setBusy('rewriting'); setError(''); setSaid(''); setProposal(null);
    try {
      const result = await planApi.rewrite(doc.id, scene.id, note);
      if (currentContext.current !== rewritingContext || token !== request.current) return;
      if (result.board !== doc.id || result.scene !== scene.id || result.revision !== revision) { setError('The plan changed while this rewrite was requested. Reload and request it again.'); return; }
      setProposal(result);
    } catch (e) { if (currentContext.current === rewritingContext && token === request.current) setError((e as Error).message); }
    finally { if (currentContext.current === rewritingContext && token === request.current) setBusy(''); }
  };
  const proposalLines = useMemo(() => {
    if (!proposal) return [];
    const now = formText(formOf(scene)), next = formText(formOf(proposal.edit));
    return Object.keys(now).filter(k => now[k].trim() !== next[k].trim()).map(k => ({ field: k, before: now[k], after: next[k] }));
  }, [proposal, scene]);
  const after = preview?.doc, shift = after ? after.scenes[index].end - scene.end : 0;
  const disabled = !!busy;

  return (
    <aside className="notes scene-edit" aria-label={`Edit scene ${index + 1}`}>
      <div className="n-head"><span className="n-num">{tr('Scene')} {pad2(index + 1)} {tr('· edit')}</span><span>{tr('Revision')} {revision}{doc.review?.accepted ? (isPlanAccepted(doc) ? tr(' · accepted') : tr(' · needs review')) : ''}</span></div>

      <label className="vfield"><span className="field-label">{tr('Title')}</span>
        <input value={form.fields.title} onChange={set('title')} disabled={disabled} /></label>
      <label className="vfield"><span className="field-label">{tr('Length')}<span>{tr('Seconds; the scenes after it move with it')}</span></span>
        <input type="number" min={2} max={120} step={0.5} value={form.fields.duration} onChange={set('duration')} disabled={disabled} /></label>
      <label className="vfield"><span className="field-label">{tr('Purpose')}<span>{tr('What this scene does for the argument')}</span></span>
        <input value={form.fields.purpose} onChange={set('purpose')} disabled={disabled} /></label>
      <div className="vfield"><span className="field-label">{tr('Narration')}<span>{tr('One sentence or pause to a row; rewording keeps what lands with it · ≈')} {Math.round(speak)} {tr('s to say')}</span></span>
        <NarrationRows parts={form.narration} taken={taken} disabled={disabled} onChange={narration => setForm(f => ({ ...f, narration }))} /></div>
      <div className="vfield"><span className="field-label">{tr('Beats')}<span>{tr('What the viewer sees, and the part it lands with: its time follows that part')}</span></span>
        <CueRows rows={form.beats} what="Beat" parts={form.narration} entities={doc.entities} timeOf={timeIn} disabled={disabled} onChange={beats => setForm(f => ({ ...f, beats }))} /></div>
      <div className="vfield"><span className="field-label">{tr('On-screen type')}<span>{tr('The words in their exact case, and the part they land with')}</span></span>
        <CueRows rows={form.type} what="Type cue" parts={form.narration} timeOf={timeIn} disabled={disabled} onChange={type => setForm(f => ({ ...f, type }))} /></div>
      <label className="vfield"><span className="field-label">{tr('Link to the next scene')}<span>{tr('How this one leads into it; for the last, how the video closes')}</span></span>
        <textarea rows={2} value={form.fields.link} onChange={set('link')} disabled={disabled} /></label>
      <label className="vfield"><span className="field-label">{tr('Must keep')}<span>{tr('What any picture of it keeps true, in any look; one to a line')}</span></span>
        <textarea rows={3} value={form.fields.keep} onChange={set('keep')} disabled={disabled}
          placeholder={tr('e.g. Six equal cells in one row, indexes 0 to 5 under them')} /></label>
      <details className="edit-more">
        <summary>{tr('Assumes and establishes, sound cues, motion and composition')}</summary>
        <label className="vfield"><span className="field-label">{tr('Assumes')}<span>{tr('What the viewer must already know; one to a line')}</span></span>
          <textarea rows={2} value={form.fields.assumes} onChange={set('assumes')} disabled={disabled} /></label>
        <label className="vfield"><span className="field-label">{tr('Establishes')}<span>{tr('What the viewer knows after it; one to a line')}</span></span>
          <textarea rows={2} value={form.fields.establishes} onChange={set('establishes')} disabled={disabled} /></label>
        <label className="vfield"><span className="field-label">{tr('Sound cues')}<span>{tr('“seconds sound”')}</span></span>
          <textarea className="code" rows={3} value={form.fields.sfx} onChange={set('sfx')} disabled={disabled} spellCheck={false} /></label>
        <label className="vfield"><span className="field-label">{tr('Motion')}<span>{tr('One note to a line; plans since v5 leave it to the visual direction')}</span></span>
          <textarea rows={3} value={form.fields.motion} onChange={set('motion')} disabled={disabled} /></label>
        <label className="vfield"><span className="field-label">{tr('Composition')}<span>{tr('Plans since v5 leave it to the visual direction')}</span></span>
          <textarea rows={2} value={form.fields.composition} onChange={set('composition')} disabled={disabled} /></label>
      </details>

      {changed && <>
        {bad.map(b => <p key={b} className="error">{b}</p>)}
        {preview?.errors.map(e => <p key={e} className="error">{e}</p>)}
        {preview?.warnings.map(w => <p key={w} className="hint warn-text">{w}</p>)}
        {after && <p className="hint">{tr('The video runs')} {timecode(after.duration)}{shift ? `; every later scene moves ${shift > 0 ? 'later' : 'earlier'} by ${Math.abs(Math.round(shift * 10) / 10)} s` : ''}.{edit.narration || edit.duration !== undefined ? tr(' Anchored beats and type move with their parts.') : ''}</p>}
        {handFixed && <p className="hint warn-text">{tr('This scene\'s mock plan was fixed by hand: saving sketches the scene again and replaces that fix.')}</p>}
        <label className="vfield"><span className="field-label">{tr('Why')}<span>{tr('Optional · kept in the revision log')}</span></span>
          <input value={why} onChange={e => setWhy(e.target.value)} disabled={disabled} placeholder={fromRewrite ? `Rewritten: ${fromRewrite.note}` : tr('e.g. Too basic for this audience; hold on the formula')} /></label>
        <div className="actions">
          <button className="go" disabled={disabled || !!bad.length || !preview?.doc} onClick={() => save(edit, fromRewrite ? 'rewrite' : 'creator', why || fromRewrite?.note || '', fromRewrite ?? undefined)}>{busy === 'saving' ? tr('Saving…') : tr('Save the scene')}</button>
          <button className="quiet" disabled={disabled} onClick={() => { setForm(formOf(scene)); setFromRewrite(null); }}>{tr('Undo changes')}</button>
        </div>
      </>}
      {error && <p className="error" role="alert">{error}</p>}
      {said && !changed && <p className="hint" role="status">{said}</p>}

      <div className="blk rewrite">
        <h3>{tr('Rewrite from a note')}</h3>
        {doc.brief
          ? <>
            <textarea rows={2} value={note} onChange={e => setNote(e.target.value)} disabled={disabled}
              placeholder={tr('What should change, e.g. Too basic: they know what an index is. Spend the time on why no search is needed.')} />
            <div className="actions">
              <button className="quiet" disabled={disabled || !note.trim()} onClick={rewrite}>{busy === 'rewriting' ? tr('Rewriting…') : tr('Rewrite this scene')}</button>
              <span className="hint">{busy === 'rewriting' ? tr('The engine that planned it is rewriting it with the current planning guidance; a minute or two.') : tr('Nothing is saved until you keep it.')}</span>
            </div>
          </>
          : <p className="hint">{tr('This storyboard was not planned from a brief, so it can be edited by hand only.')}</p>}
        {proposal && (
          <div className="proposal">
            <p className="hint">{tr('Requested at revision')} {proposal.revision} {tr('· guidance')} {proposal.guidance.hash}{proposal.guidance.hash !== doc.guidance?.hash ? tr(' (different from the original plan)') : ''}</p>
            {proposalLines.length
              ? proposalLines.map(l => <div key={l.field} className="proposal-field"><div className="field-label">{l.field}</div><div className="proposal-pair"><pre className="before">{l.before || '—'}</pre><pre className="after">{l.after || '—'}</pre></div></div>)
              : <p className="hint">{tr('The rewrite came back the same as the scene.')}</p>}
            <div className="actions">
              <button className="go" disabled={disabled || !proposalLines.length} onClick={() => save(proposal.edit, 'rewrite', proposal.note, proposal)}>{tr('Keep the rewrite')}</button>
              <button className="quiet" disabled={disabled || !proposalLines.length} onClick={() => { setForm(formOf(proposal.edit)); setFromRewrite(proposal); setProposal(null); }}>{tr('Edit it first')}</button>
              <button className="quiet" disabled={disabled} onClick={() => setProposal(null)}>{tr('Discard')}</button>
              {proposal.cost ? <span className="hint">≈ {usd(proposal.cost)} {tr('at API prices')}</span> : null}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
