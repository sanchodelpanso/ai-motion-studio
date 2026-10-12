// The cut on the page (docs/editor-implementation-plan.md, ED-08): the Program it plays, the edit being dragged (heard
// and drawn at once, laid out here with the server's own layout), the saves one after another, and undo and redo.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { StoryboardDoc, StoryEdit } from '../storyboard/types.ts';
import type { VoiceManifest } from '../voice/api.ts';
import type { SoundManifest } from '../sound/api.ts';
import { innerSilences, type BoardAnalysis } from './analysis.ts';
import { editApi } from './api.ts';
import { layoutCut } from './layout.ts';
import { applyEditOps, type EditOp } from './ops.ts';
import { proposalBase, type Proposal } from './assist.ts';
import { resolveProgram } from './program.ts';

/** What is selected on the timeline: a scene, a voice clip, a pause inside one (by its anchor), or a silence of the layout. */
export type Selection =
  | { kind: 'scene'; scene: string }
  | { kind: 'clip'; clip: string }
  | { kind: 'gap'; clip: string; anchor: string }
  | { kind: 'silence'; scene: string; key: string }
  | { kind: 'music'; cue: string }
  | { kind: 'effect'; id: string }
  | { kind: 'marker'; id: string };

const withEdit = (doc: StoryboardDoc, edit: StoryEdit | undefined): StoryboardDoc => { const { edit: _, ...rest } = doc; return edit ? { ...rest, edit } : rest; };
const HISTORY = 100;

export function useCut({ doc, voice, sound, analysis, onReplace, onVoice }: {
  doc: StoryboardDoc; voice: VoiceManifest | null; sound: SoundManifest | null; analysis: BoardAnalysis | null;
  onReplace(doc: StoryboardDoc): void; onVoice(voice: VoiceManifest | null): void;
}) {
  const [draft, setDraft] = useState<EditOp[] | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(0);
  const [selected, select] = useState<Selection | null>(null);
  // A proposal under review (AI assist): the edits ticked in it are heard and drawn as a draft until it is accepted.
  const [proposal, setProposal] = useState<{ p: Proposal; on: boolean[] } | null>(null);
  const proposed = useMemo(() => proposal ? proposal.p.edits.filter((_, i) => proposal.on[i]).map(e => e.op) : null, [proposal]);
  const shown = draft ?? (proposed?.length ? proposed : null);
  const history = useRef({ undo: [] as (StoryEdit | undefined)[], redo: [] as (StoryEdit | undefined)[] });
  const [, setVersion] = useState(0);
  // The edit layer as the last save left it, before the board passed back down has caught up with it.
  const edit = useRef(doc.edit);
  useEffect(() => { edit.current = doc.edit; }, [doc.edit]);
  const chain = useRef<Promise<unknown>>(Promise.resolve());

  // The pauses of clips the server has not stored with them yet (it does at the first edit that moves the voice),
  // from the analysis: they show on the timeline and can be dragged at once. Without edits to them, they change nothing
  // about how a clip plays.
  const silenced = useMemo(() => voice && analysis ? { ...voice, clips: voice.clips.map(c => c.silences || !analysis.clips[c.id] ? c : { ...c, silences: innerSilences(analysis.clips[c.id]) }) } : voice, [voice, analysis]);
  const cut = useMemo(() => {
    if (!shown) return { doc, voice: silenced, draftError: '' };
    try { return { ...layoutCut(withEdit(doc, applyEditOps(doc.edit, shown)), silenced), draftError: '' }; }
    catch (e) { return { doc, voice: silenced, draftError: (e as Error).message }; }
  }, [doc, shown, silenced]);
  const program = useMemo(() => resolveProgram(cut.doc, { voice: cut.voice, sound }), [cut, sound]);

  /** Saves edits after any still being saved; `as` says which history they go to. */
  const save = useCallback((ops: () => EditOp[] | null, as: 'do' | 'undo' | 'redo') => {
    const step = chain.current.then(async () => {
      const list = ops();
      if (!list) return;
      const before = edit.current;
      setSaving(n => n + 1);
      try {
        const saved = await editApi.apply(doc.id, list);
        edit.current = saved.doc.edit;
        onReplace(saved.doc);
        onVoice(saved.voice);
        const h = history.current;
        // The step undone or redone leaves its list only once it is saved: a failed save can be tried again.
        if (as !== 'do') (as === 'undo' ? h.undo : h.redo).pop();
        (as === 'undo' ? h.redo : h.undo).push(before);
        if (as === 'do') h.redo = [];
        if (h.undo.length > HISTORY) h.undo.shift();
        setError('');
      } catch (e) { setError((e as Error).message); }
      finally { setSaving(n => n - 1); setVersion(v => v + 1); }
    });
    chain.current = step;
    return step;
  }, [doc.id, onReplace, onVoice]);

  /** Applies edits: heard and drawn at once while `preview`; saved when not, and kept on screen until they are. */
  const editCut = useCallback((ops: EditOp[], preview = false) => {
    setDraft(ops);
    if (preview) return;
    save(() => ops, 'do').finally(() => setDraft(d => d === ops ? null : d));
  }, [save]);
  const cancelDraft = useCallback(() => setDraft(null), []);
  const propose = useCallback((p: Proposal | null) => setProposal(p && { p, on: p.edits.map(() => true) }), []);
  const reject = useCallback(() => setProposal(null), []);
  const tick = useCallback((i: number) => setProposal(s => s && { ...s, on: s.on.map((v, k) => k === i ? !v : v) }), []);
  /** Saves the ticked edits as one step (one undo); asks first when the cut changed since they were proposed. */
  const accept = useCallback(() => {
    if (!proposal || !proposed) return;
    if (proposal.p.base !== proposalBase(doc) && !confirm('The cut changed since these edits were proposed. Apply them to it anyway?')) return;
    setProposal(null);
    if (proposed.length) editCut(proposed);
  }, [proposal, proposed, doc, editCut]);
  const undo = useCallback(() => save(() => { const h = history.current; return h.undo.length ? [{ op: 'set', edit: h.undo.at(-1) ?? null }] : null; }, 'undo'), [save]);
  const redo = useCallback(() => save(() => { const h = history.current; return h.redo.length ? [{ op: 'set', edit: h.redo.at(-1) ?? null }] : null; }, 'redo'), [save]);

  return {
    /** The board and its voice as the cut plays now: with the edit being dragged, laid out. */
    doc: cut.doc, voice: cut.voice, program, editCut, cancelDraft, undo, redo,
    canUndo: history.current.undo.length > 0, canRedo: history.current.redo.length > 0,
    saving: saving > 0, error: error || cut.draftError, selected, select,
    proposal: proposal?.p ?? null, proposalOn: proposal?.on ?? [], propose, tick, accept, reject,
  };
}
