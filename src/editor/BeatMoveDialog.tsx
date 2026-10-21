// Asked when a beat is let go on the Editor's timeline: where it lands now and where it would, and a note on why.
// Moving a beat changes the plan, not the cut: it is saved as the plan's next revision, the note its reason. The
// drawing has to follow it, so the move is also left as a timeline note at the beat's new moment, and "Move and update
// scene" fixes that note in the 2D look at once: the scene revised from its code as drawn, the rest of it kept.
import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { tr } from '../i18n/index.ts';
import { planApi } from '../storyboard/api.ts';
import { beatsWith, landingWords, type BeatMove } from '../storyboard/edit.ts';
import { useEngine } from '../storyboard/engine.tsx';
import type { useLook2D } from '../storyboard/Look2D.tsx';
import { beatsOf, durationOf, MAX_NOTE_CHARS, pad2, type StoryboardDoc, type StoryboardPatch } from '../storyboard/types.ts';

export function BeatMoveDialog({ doc, move, run, onClose, onSaved, onPatch }: {
  /** The board as saved: the plan the move is made on. */
  doc: StoryboardDoc; move: BeatMove;
  /** The board's 2D look runs: updating the scene starts one. */
  run: ReturnType<typeof useLook2D>;
  onClose(): void;
  onSaved(doc: StoryboardDoc): void;
  onPatch(patch: StoryboardPatch): Promise<void>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const choice = useEngine({ tools: false });
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  /** Moved already, and the update after it failed: only closing is left. */
  const [moved, setMoved] = useState(false);
  useEffect(() => { dialog.current?.showModal(); }, []);
  const index = doc.scenes.findIndex(s => s.id === move.scene), scene = doc.scenes[index];
  const beat = scene && beatsOf(scene)[move.k];
  if (!scene || !beat) return null;
  const beats = beatsWith(scene, move.k, move.spot.anchor), to = beats[move.k];
  const from = landingWords(scene, beat[2]?.inferred ? undefined : beat[2], beat[0]), where = landingWords(scene, move.spot.anchor);
  const look = doc.looks2d?.find(l => l.id === doc.look2d);
  const cannotUpdate = !look ? tr('No 2D look is chosen for this video.')
    : !look.scenes[scene.id] ? tr('This scene is not drawn in the 2D look yet: Build draws it with the beat where it is now.')
    : run.jobs.length ? tr('A 2D run is going: wait for it to end.')
    : !choice.ready ? tr('No engine is ready: pick one in the 2D animatic.') : '';

  const save = async (update: boolean) => {
    setSaving(true); setError('');
    const why = note.trim();
    try {
      const said = why || `Moved beat ${pad2(move.k + 1)} from ${from} to land ${where}.`;
      const result = await planApi.edit(doc.id, { revision: doc.review?.revision ?? 0, scene: scene.id, edit: { beats }, author: 'creator', note: said.slice(0, MAX_NOTE_CHARS) });
      onSaved(result.doc);
    } catch (e) { setError((e as Error).message); setSaving(false); return; }
    setMoved(true);
    try {
      // The note lies at the beat's new moment, inside the scene, so fixing it revises this scene and no cut.
      const d = durationOf(scene), start = Math.floor((scene.start + Math.min(to[0], Math.max(0, d - 1))) * 100) / 100;
      const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
      const text = `Beat ${pad2(move.k + 1)} (“${beat[1]}”) moved: it now lands ${where}, ${to[0].toFixed(1)} s into the scene (it was ${from}, at ${beat[0].toFixed(1)} s). Retime the drawing so what the beat shows happens there, and keep everything else as it is drawn.${why ? `\n${why}` : ''}`;
      await onPatch({ notes: { add: [{ id, start, end: Math.min(Math.floor(scene.end * 100) / 100, start + 1), text: text.slice(0, MAX_NOTE_CHARS), at: Date.now() }] } });
      if (update && look) await run.start({ look: look.id, notes: [id], scenes: [scene.id], engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }) });
      dialog.current?.close();
    } catch (e) {
      setError(`${tr('The beat moved, but the scene was not updated:')} ${(e as Error).message}`);
      setSaving(false);
    }
  };
  return <dialog ref={dialog} className="sb-modal beat-move" aria-labelledby="beat-move-h" onClose={onClose} onClick={e => { if (e.target === e.currentTarget && !saving) dialog.current?.close(); }}>
    <div className="sb-modal-head">
      <div><p className="scene-block-label">{tr('Move beat')} {pad2(move.k + 1)} · SC {pad2(index + 1)} {scene.title}</p><h2 id="beat-move-h">{beat[1]}</h2></div>
      <button type="button" className="comments-close" aria-label={tr('Close')} title={tr('Close')} disabled={saving} onClick={() => dialog.current?.close()}><X className="glyph" /></button>
    </div>
    <dl className="beat-move-what">
      <dt>{tr('Now')}</dt><dd>{from} · {beat[0].toFixed(1)} s {tr('into the scene')}</dd>
      <dt>{tr('Moves to')}</dt><dd>{where} · {to[0].toFixed(1)} s {tr('into the scene')}</dd>
    </dl>
    <label>
      <span className="field-label">{tr('Note')} <span>{tr('Optional: why it moves, kept in the plan’s history and sent with the update')}</span></span>
      <textarea value={note} maxLength={MAX_NOTE_CHARS} autoFocus disabled={saving || moved} onChange={e => setNote(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !moved) void save(!cannotUpdate); }}
        placeholder={tr('For example: Paris should join the sentence while the narration says it, not after.')} />
    </label>
    <p className="scene-subtle">{tr('Saved as the plan’s next revision, and left as a note on the timeline at the beat’s new moment. Move and update scene fixes that note in the 2D look now, revising the scene as drawn; Move only leaves it open to fix later.')}</p>
    {cannotUpdate && !moved && <p className="scene-subtle">{cannotUpdate}</p>}
    {error && <p className="error">{error}</p>}
    <div className="beat-move-actions">
      {moved ? <button type="button" className="go" onClick={() => dialog.current?.close()}>{tr('Close')}</button> : <>
        <button type="button" className="quiet" disabled={saving} onClick={() => dialog.current?.close()}>{tr('Cancel')}</button>
        <button type="button" className="quiet" disabled={saving} onClick={() => void save(false)}>{tr('Move only')}</button>
        <button type="button" className="go" disabled={saving || !!cannotUpdate} title={cannotUpdate || undefined} onClick={() => void save(true)}>{saving ? tr('Saving…') : tr('Move and update scene')}</button>
      </>}
    </div>
  </dialog>;
}
