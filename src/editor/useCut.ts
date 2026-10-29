// The cut on the page (docs/editor-implementation-plan.md, ED-08): the Program it plays, the edit being dragged (heard
// and drawn at once, laid out here with the server's own layout), the saves one after another, and undo and redo.
// A clip retimed on the Graph lane (a scene drawn from its motion graph) is a step of the same history: ⌘Z undoes
// whichever came last, the cut's edit or the graph's ops.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Op } from '../mg/ops.ts';
import { loadMotionPlayback } from '../mg/playback.ts';
import { motionApi } from '../storyboard/api.ts';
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

/** A step taken on a motion graph from the Graph lane: the ops that undo (or redo) it, on the take it was made on. */
export interface GraphStep { graph: true; key: string; ops: Op[]; label: string }
/** A step of the history: the cut's edit layer before it, or a graph's ops. */
type Step = StoryEdit | undefined | GraphStep;
const isGraph = (s: Step): s is GraphStep => !!s && (s as GraphStep).graph === true;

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
  const history = useRef({ undo: [] as Step[], redo: [] as Step[] });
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

  /** Saves edits now; `as` says which history they go to. */
  const apply = useCallback(async (list: EditOp[], as: 'do' | 'undo' | 'redo') => {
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
  }, [doc.id, onReplace, onVoice]);
  /** Saves edits after any still being saved. */
  const save = useCallback((ops: () => EditOp[] | null, as: 'do' | 'undo' | 'redo') => {
    const step = chain.current.then(() => { const list = ops(); return list ? apply(list, as) : undefined; });
    chain.current = step;
    return step;
  }, [apply]);
  /** A graph's step undone or redone: its ops sent, and the ops that reverse them kept for the other list. */
  const graphStep = useCallback(async (s: GraphStep, as: 'undo' | 'redo') => {
    setSaving(n => n + 1);
    try {
      const r = await motionApi.ops(doc.id, s.key, s.ops), h = history.current;
      (as === 'undo' ? h.undo : h.redo).pop();
      (as === 'undo' ? h.redo : h.undo).push({ ...s, ops: r.inverse });
      await loadMotionPlayback(doc.id, { fresh: true });
      setError('');
    } catch (e) { setError((e as Error).message); }
    finally { setSaving(n => n - 1); setVersion(v => v + 1); }
  }, [doc.id]);
  /** A step taken on a graph from the Graph lane (already kept): the last step of the history, undone with ⌘Z. */
  const pushGraph = useCallback((s: GraphStep) => {
    chain.current = chain.current.then(() => {
      const h = history.current;
      h.undo.push(s); h.redo = [];
      if (h.undo.length > HISTORY) h.undo.shift();
      setVersion(v => v + 1);
    });
  }, []);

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
  /** The last step undone or redone, whichever it is, once the saves before it are done. */
  const back = useCallback((as: 'undo' | 'redo') => {
    const step = chain.current.then(() => {
      const h = history.current, list = as === 'undo' ? h.undo : h.redo;
      if (!list.length) return;
      const last = list.at(-1);
      return isGraph(last) ? graphStep(last, as) : apply([{ op: 'set', edit: last ?? null }], as);
    });
    chain.current = step;
    return step;
  }, [apply, graphStep]);
  const undo = useCallback(() => back('undo'), [back]);
  const redo = useCallback(() => back('redo'), [back]);

  return {
    /** The board and its voice as the cut plays now: with the edit being dragged, laid out. */
    doc: cut.doc, voice: cut.voice, program, editCut, cancelDraft, undo, redo, pushGraph,
    canUndo: history.current.undo.length > 0, canRedo: history.current.redo.length > 0,
    saving: saving > 0, error: error || cut.draftError, selected, select,
    proposal: proposal?.p ?? null, proposalOn: proposal?.on ?? [], propose, tick, accept, reject,
  };
}
