// Editing the scene in the player: its words, its timed beats and type, its length, by hand or rewritten from a
// note by the engine that planned it. The preview applies the rules the save applies (src/storyboard/edit.ts), so
// what is shown before saving is what is saved; every save is a revision of the plan, and sketches the scene again.
import { useEffect, useMemo, useRef, useState } from 'react';
import type { RewriteOrigin } from './types.ts';
import { planApi, type SceneRewrite } from './api.ts';
import { applySceneEdit, isPlanAccepted, cueLine, parseCueLines, spokenSeconds, type SceneEdit } from './edit.ts';
import { contentHash } from './mock-plan.ts';
import { narrationText, parseNarrationText } from './narration.ts';
import { usd } from './run-state.tsx';
import { beatsOf, durationOf, pad2, timecode, type Cue, type StoryboardDoc, type StoryScene } from './types.ts';

/** The scene as the form holds it: lists one item to a line, cues as "seconds text". */
interface Fields { title: string; duration: string; narration: string; beats: string; type: string; sfx: string; motion: string; composition: string; keep: string }

const cueText = (cues: Cue[] = []) => cues.map(cueLine).join('\n');
const fieldsOf = (s: StoryScene | Required<SceneEdit>): Fields => 'id' in s
  ? { title: s.title, duration: String(durationOf(s)), narration: narrationText(s.narration), beats: cueText(beatsOf(s)), type: cueText(s.type), sfx: cueText(s.sfx), motion: s.motion.join('\n'), composition: s.composition, keep: (s.keep ?? []).join('\n') }
  : { title: s.title, duration: String(s.duration), narration: narrationText(s.narration), beats: cueText(s.beats), type: cueText(s.type), sfx: cueText(s.sfx), motion: s.motion.join('\n'), composition: s.composition, keep: s.keep.join('\n') };
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** The form as an edit: only what differs from the scene, and the lines that could not be read. */
function editOf(f: Fields, s: StoryScene): { edit: SceneEdit; bad: string[] } {
  const bad: string[] = [], edit: SceneEdit = {};
  const cues = (text: string, what: string) => { const p = parseCueLines(text); if (p.bad.length) bad.push(`${what}: “${p.bad[0]}” is not a time in seconds and its text.`); return p.cues; };
  const beats = cues(f.beats, 'Beats'), type = cues(f.type, 'On-screen type'), sfx = cues(f.sfx, 'Sound cues');
  const duration = Number(f.duration);
  if (!f.duration.trim() || !Number.isFinite(duration)) bad.push('The length is a number of seconds.');
  if (f.title !== s.title) edit.title = f.title;
  if (Number.isFinite(duration) && duration !== durationOf(s)) edit.duration = duration;
  const narration = parseNarrationText(f.narration, s.narration);
  if (!same(narration, s.narration)) edit.narration = narration;
  if (!same(beats, beatsOf(s))) edit.beats = beats;
  if (!same(type, s.type ?? [])) edit.type = type;
  if (!same(sfx, s.sfx ?? [])) edit.sfx = sfx;
  const motion = f.motion.split('\n').map(l => l.trim()).filter(Boolean);
  if (!same(motion, s.motion)) edit.motion = motion;
  if (f.composition.trim() !== s.composition) edit.composition = f.composition;
  const keep = f.keep.split('\n').map(l => l.trim()).filter(Boolean);
  if (!same(keep, s.keep ?? [])) edit.keep = keep;
  return { edit, bad };
}

/** What a rewrite changes, field by field, as text to read side by side. */
function proposalLines(p: SceneRewrite, s: StoryScene): { field: string; before: string; after: string }[] {
  const now = fieldsOf(s), next = fieldsOf(p.edit), label: Record<keyof Fields, string> = {
    title: 'Title', duration: 'Length (s)', narration: 'Narration', beats: 'Beats', type: 'On-screen type', sfx: 'Sound cues', motion: 'Motion', composition: 'Composition', keep: 'Must keep',
  };
  return (Object.keys(label) as (keyof Fields)[]).filter(k => now[k].trim() !== next[k].trim()).map(k => ({ field: label[k], before: now[k], after: next[k] }));
}

interface Props {
  doc: StoryboardDoc;
  index: number;
  onRefresh(): void;
}

export default function SceneEditor({ doc, index, onRefresh }: Props) {
  const scene = doc.scenes[index], revision = doc.review?.revision ?? 0;
  const [fields, setFields] = useState<Fields>(() => fieldsOf(scene));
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
  useEffect(() => { request.current++; setFields(fieldsOf(scene)); setFromRewrite(null); setError(''); setProposal(null); setNote(''); setSaid(''); setBusy(''); }, [context]);

  const { edit, bad } = useMemo(() => editOf(fields, scene), [fields, scene]);
  const changed = Object.keys(edit).length > 0;
  const preview = useMemo(() => changed && !bad.length ? applySceneEdit(doc, scene.id, edit) : null, [changed, bad.length, doc, scene.id, edit]);
  const set = (k: keyof Fields) => (e: { target: { value: string } }) => setFields(f => ({ ...f, [k]: e.target.value }));
  const handFixed = !!doc.mockPlan?.scenes[scene.id]?.hand;
  const speak = spokenSeconds(parseNarrationText(fields.narration, scene.narration));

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
  const lines = proposal ? proposalLines(proposal, scene) : [];
  const after = preview?.doc, shift = after ? after.scenes[index].end - scene.end : 0;

  return (
    <aside className="notes scene-edit" aria-label={`Edit scene ${index + 1}`}>
      <div className="n-head"><span className="n-num">Scene {pad2(index + 1)} · edit</span><span>Revision {revision}{doc.review?.accepted ? (isPlanAccepted(doc) ? ' · accepted' : ' · needs review') : ''}</span></div>

      <label className="vfield"><span className="field-label">Title</span>
        <input value={fields.title} onChange={set('title')} disabled={!!busy} /></label>
      <label className="vfield"><span className="field-label">Length<span>Seconds; the scenes after it move with it</span></span>
        <input type="number" min={2} max={120} step={0.5} value={fields.duration} onChange={set('duration')} disabled={!!busy} /></label>
      <label className="vfield"><span className="field-label">Narration<span>A blank line between paragraphs; [a pause] on its own · ≈ {Math.round(speak)} s to say</span></span>
        <textarea rows={6} value={fields.narration} onChange={set('narration')} disabled={!!busy} /></label>
      <label className="vfield"><span className="field-label">Beats<span>“seconds what happens”, one to a line</span></span>
        <textarea className="code" rows={6} value={fields.beats} onChange={set('beats')} disabled={!!busy} spellCheck={false} /></label>
      <label className="vfield"><span className="field-label">On-screen type<span>“seconds words”, in their exact case</span></span>
        <textarea className="code" rows={3} value={fields.type} onChange={set('type')} disabled={!!busy} spellCheck={false} /></label>
      <label className="vfield"><span className="field-label">Must keep<span>What any picture of it keeps true, in any look; one to a line</span></span>
        <textarea rows={3} value={fields.keep} onChange={set('keep')} disabled={!!busy}
          placeholder="e.g. Six equal cells in one row, indexes 0 to 5 under them" /></label>
      <details className="edit-more">
        <summary>Sound cues, motion and composition</summary>
        <label className="vfield"><span className="field-label">Sound cues<span>“seconds sound”</span></span>
          <textarea className="code" rows={3} value={fields.sfx} onChange={set('sfx')} disabled={!!busy} spellCheck={false} /></label>
        <label className="vfield"><span className="field-label">Motion<span>One note to a line</span></span>
          <textarea rows={3} value={fields.motion} onChange={set('motion')} disabled={!!busy} /></label>
        <label className="vfield"><span className="field-label">Composition</span>
          <textarea rows={2} value={fields.composition} onChange={set('composition')} disabled={!!busy} /></label>
      </details>

      {changed && <>
        {bad.map(b => <p key={b} className="error">{b}</p>)}
        {preview?.errors.map(e => <p key={e} className="error">{e}</p>)}
        {preview?.warnings.map(w => <p key={w} className="hint warn-text">{w}</p>)}
        {after && <p className="hint">The video runs {timecode(after.duration)}{shift ? `; every later scene moves ${shift > 0 ? 'later' : 'earlier'} by ${Math.abs(Math.round(shift * 10) / 10)} s` : ''}.</p>}
        {handFixed && <p className="hint warn-text">This scene's mock plan was fixed by hand: saving sketches the scene again and replaces that fix.</p>}
        <label className="vfield"><span className="field-label">Why<span>Optional · kept in the revision log</span></span>
          <input value={why} onChange={e => setWhy(e.target.value)} disabled={!!busy} placeholder={fromRewrite ? `Rewritten: ${fromRewrite.note}` : 'e.g. Too basic for this audience; hold on the formula'} /></label>
        <div className="actions">
          <button className="go" disabled={!!busy || !!bad.length || !preview?.doc} onClick={() => save(edit, fromRewrite ? 'rewrite' : 'creator', why || fromRewrite?.note || '', fromRewrite ?? undefined)}>{busy === 'saving' ? 'Saving…' : 'Save the scene'}</button>
          <button className="quiet" disabled={!!busy} onClick={() => { setFields(fieldsOf(scene)); setFromRewrite(null); }}>Undo changes</button>
        </div>
      </>}
      {error && <p className="error" role="alert">{error}</p>}
      {said && !changed && <p className="hint" role="status">{said}</p>}

      <div className="blk rewrite">
        <h3>Rewrite from a note</h3>
        {doc.brief
          ? <>
            <textarea rows={2} value={note} onChange={e => setNote(e.target.value)} disabled={!!busy}
              placeholder="What should change, e.g. Too basic: they know what an index is. Spend the time on why no search is needed." />
            <div className="actions">
              <button className="quiet" disabled={!!busy || !note.trim()} onClick={rewrite}>{busy === 'rewriting' ? 'Rewriting…' : 'Rewrite this scene'}</button>
              <span className="hint">{busy === 'rewriting' ? 'The engine that planned it is rewriting it with the current planning guidance; a minute or two.' : 'Nothing is saved until you keep it.'}</span>
            </div>
          </>
          : <p className="hint">This storyboard was not planned from a brief, so it can be edited by hand only.</p>}
        {proposal && (
          <div className="proposal">
            <p className="hint">Requested at revision {proposal.revision} · guidance {proposal.guidance.hash}{proposal.guidance.hash !== doc.guidance?.hash ? " (different from the original plan)" : ""}</p>
            {lines.length
              ? lines.map(l => <div key={l.field} className="proposal-field"><div className="field-label">{l.field}</div><div className="proposal-pair"><pre className="before">{l.before || '—'}</pre><pre className="after">{l.after || '—'}</pre></div></div>)
              : <p className="hint">The rewrite came back the same as the scene.</p>}
            <div className="actions">
              <button className="go" disabled={!!busy || !lines.length} onClick={() => save(proposal.edit, 'rewrite', proposal.note, proposal)}>Keep the rewrite</button>
              <button className="quiet" disabled={!!busy || !lines.length} onClick={() => { setFields(fieldsOf(proposal.edit)); setFromRewrite(proposal); setProposal(null); }}>Edit it first</button>
              <button className="quiet" disabled={!!busy} onClick={() => setProposal(null)}>Discard</button>
              {proposal.cost ? <span className="hint">≈ {usd(proposal.cost)} at API prices</span> : null}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
