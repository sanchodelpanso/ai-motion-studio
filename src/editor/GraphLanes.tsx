// The Graph lane of the Editor's timeline (docs/motion-graph-plan.md, MG-12): when the scene at the playhead is drawn
// from its motion graph (a take chosen to play), its nodes, a row each, with their clips where they play in the cut.
// A clip dragged moves its moment, snapping to the voice's words (less the sync's lead), the other clips' edges and the
// playhead (⌥: free seconds, Shift: no snapping); its end dragged stretches the moment. While dragging, the scene is
// drawn from the graph solved at once; let go, the change is kept as ops (src/mg/ops.ts) and can be undone here.
import { useState, type PointerEvent as ReactPointerEvent } from 'react';
import { tr } from '../i18n/index.ts';
import { moveOps, momentOf, spokenWords, stretchOps, type SpokenWord, type Tie } from '../mg/edit.ts';
import { applyOps, refused, type Op } from '../mg/ops.ts';
import { loadMotionPlayback, type MotionScene } from '../mg/playback.ts';
import type { Timing } from '../mg/time.ts';
import type { Clip, Sequence } from '../mg/types.ts';
import { typeColour } from '../mg/wireframe.ts';
import { motionApi } from '../storyboard/api.ts';
import { SYNC } from '../storyboard/sync.ts';

export const GRAPH_ROW = 14, GRAPH_HEAD = 16;
/** The nodes the lane shows, in the graph's order: those with clips, the camera first. */
export function graphRows(seq: Sequence): string[] {
  const timed = new Set(seq.clips.map(c => c.target));
  const ids = seq.instances.filter(n => timed.has(n.id)).sort((a, b) => Number(b.type === 'camera') - Number(a.type === 'camera')).map(n => n.id);
  return ids;
}
export const graphHeight = (seq: Sequence | undefined) => seq ? GRAPH_HEAD + graphRows(seq).length * GRAPH_ROW : 0;

/** What was done in the Graph lane, per board, to undo and redo: the ops that undo each step, with what it was. */
interface Step { key: string; ops: Op[]; label: string }
const histories = new Map<string, { undo: Step[]; redo: Step[] }>();
const historyOf = (board: string) => { let h = histories.get(board); if (!h) { h = { undo: [], redo: [] }; histories.set(board, h); } return h; };

const verbText = (c: Clip) => c.verb === 'keys' ? `keys ${c.channel}` : c.verb === 'drive' ? `${c.channel} ${c.from ?? '·'} → ${c.to ?? 1}` : c.verb;

export function GraphLanes({ board, graph, start, zoom, top, readOnly, snap, time, onSeek }: {
  board: string; graph: MotionScene; start: number; zoom: number; top: number; readOnly: boolean; snap: boolean; time(): number; onSeek(t: number): void;
}) {
  const [draft, setDraft] = useState<{ seq: Sequence; timing: Timing } | null>(null);
  const [guide, setGuide] = useState<{ at: number; label: string } | null>(null);
  const [state, setState] = useState<{ busy?: boolean; note?: string; error?: boolean }>({});
  const [, bump] = useState(0);
  const p = graph.played, seq = draft?.seq ?? p.seq, solved = (draft?.timing ?? graph.timing).solved;
  const rows = graphRows(p.seq), history = historyOf(board);
  const words = spokenWords(p.parts, p.numbers);

  // Kept: the scene comes back solved by the server, and the players draw it as it is now.
  const keep = async (ops: Op[], label: string, to: 'undo' | 'redo' | 'new') => {
    setState({ busy: true, note: `${label}…` });
    try {
      const r = await motionApi.ops(board, p.key, ops), step = { key: p.key, ops: r.inverse, label };
      if (to === 'undo') { history.undo.pop(); history.redo.push(step); } else if (to === 'redo') { history.redo.pop(); history.undo.push(step); } else { history.undo.push(step); history.redo = []; }
      await loadMotionPlayback(board, { fresh: true });
      setState({ note: to === 'undo' ? `${tr('Undone')}: ${label}` : to === 'redo' ? `${tr('Redone')}: ${label}` : label });
    } catch (e) { graph.preview(null); setState({ note: (e as Error).message, error: true }); }
    setDraft(null); bump(n => n + 1); onSeek(time());
  };

  const drag = (e: ReactPointerEvent, c: Clip, end: boolean) => {
    e.stopPropagation();
    if (readOnly || state.busy || e.button !== 0) return;
    const base = graph.timing.solved.get(c.id);
    if (!base) return;
    const own = new Set(momentOf(p.seq, c.id).map(x => x.id));
    const edges = [...graph.timing.solved].filter(([id]) => !own.has(id)).flatMap(([, w]) => w);
    const x0 = e.clientX, head = time() - start;
    let last: { ops: Op[]; label: string } | null = null;
    const move = (ev: PointerEvent) => {
      if (Math.abs(ev.clientX - x0) < 3 && !last) return;
      const free = ev.altKey, want = (end ? base[1] : base[0]) + (ev.clientX - x0) / zoom;
      const marks: { at: number; word?: SpokenWord; label: string }[] = !snap || free || ev.shiftKey ? [] : [
        ...words.map(w => ({ at: end ? w.t : w.t - SYNC.lead, word: w, label: `“${w.said}”` })),
        ...edges.map(at => ({ at, label: tr('a clip\'s edge') })), { at: head, label: tr('the playhead') },
      ];
      const reach = 7 / zoom, snapTo = marks.reduce<typeof marks[number] | null>((b, m) => Math.abs(m.at - want) <= reach && (!b || Math.abs(m.at - want) < Math.abs(b.at - want)) ? m : b, null);
      const at = Math.max(0, Math.min(p.duration, snapTo ? snapTo.at : want));
      let ops: Op[], label: string;
      if (end) {
        ops = stretchOps(p.seq, graph.timing, words, c.id, Math.max(base[0] + .05, at));
        label = `${c.moment ?? c.id}: ${tr('ends')} ${snapTo?.word ? `${tr('on')} ${snapTo.label}` : `${tr('at')} ${at.toFixed(2)} s`}`;
      } else {
        const tie: Tie = free ? 'free' : snapTo?.word ? { word: snapTo.word } : 'nearest';
        ops = moveOps(p.seq, graph.timing, words, c.id, at - base[0], tie);
        label = `${c.moment ?? c.id}: ${free ? `${tr('at')} ${at.toFixed(2)} s, ${tr('free of the voice')}` : snapTo?.word ? `${tr('on')} ${snapTo.label}` : tr('tied to the nearest word')}`;
      }
      const r = applyOps(p.seq, ops, { by: 'hand', defs: p.defs });
      if (refused(r)) return;
      last = { ops, label };
      graph.preview(r.seq);
      setDraft(graph.shown());
      setGuide({ at, label: snapTo?.label ?? '' });
      onSeek(time());
    };
    const done = (ok: boolean) => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('keydown', esc);
      setGuide(null);
      if (ok && last) void keep(last.ops, last.label, 'new');
      else { graph.preview(null); setDraft(null); onSeek(time()); }
    };
    const up = () => done(true);
    const esc = (ev: KeyboardEvent) => { if (ev.key === 'Escape') done(false); };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('keydown', esc);
  };

  const step = (which: 'undo' | 'redo') => {
    const s = history[which].at(-1);
    if (!s || state.busy) return;
    if (s.key !== p.key) { setState({ note: tr('That step was made on another take: open it in the Motion graph workspace.'), error: true }); return; }
    void keep(s.ops, s.label, which);
  };
  const x = (t: number) => (start + t) * zoom;
  return <div className="editor-row graph-lane" style={{ top, height: GRAPH_HEAD + rows.length * GRAPH_ROW }}>
    <div className="graph-head" style={{ left: x(0) }} onPointerDown={e => e.stopPropagation()}>
      <span className="editor-label">{tr('Drawn from its graph')} · {p.key}</span>
      {!readOnly && <>
        <button type="button" className="quiet" disabled={!history.undo.length || state.busy} onClick={() => step('undo')} title={history.undo.length ? `${tr('Undo')}: ${history.undo.at(-1)!.label}` : tr('Undo')}>{tr('Undo')}</button>
        <button type="button" className="quiet" disabled={!history.redo.length || state.busy} onClick={() => step('redo')} title={history.redo.length ? `${tr('Redo')}: ${history.redo.at(-1)!.label}` : tr('Redo')}>{tr('Redo')}</button>
      </>}
      {state.note && <span className={`graph-note${state.error ? ' err' : ''}`} role="status">{state.note}</span>}
    </div>
    {rows.map((id, r) => <span key={id} className="graph-name" style={{ left: x(0) + 2, top: GRAPH_HEAD + r * GRAPH_ROW }}>{id}</span>)}
    {seq.clips.map(c => {
      const r = rows.indexOf(c.target), w = solved.get(c.id);
      if (r < 0 || !w) return null;
      const node = p.seq.instances.find(n => n.id === c.target), left = x(w[0]), width = Math.max(3, (w[1] - w[0]) * zoom);
      return <div key={c.id} className={`graph-clip${c.by === 'hand' ? ' hand' : ''}${readOnly ? '' : ' movable'}`} style={{ left, width, top: GRAPH_HEAD + r * GRAPH_ROW + 2, height: GRAPH_ROW - 4, background: node ? typeColour(node.type) : undefined }}
        title={`${c.target} · ${c.id}: ${verbText(c)} · ${w[0].toFixed(2)}–${w[1].toFixed(2)} s${c.moment ? ` · ${tr('moment')} ${c.moment}` : ''}${c.by === 'hand' ? ` · ${tr('timed by hand')}` : ''}${readOnly ? '' : `\n${tr('Drag to move its moment onto a word; drag its end to stretch it (⌥ free seconds, Shift no snapping, Esc puts it back).')}`}`}
        onPointerDown={e => drag(e, c, false)}>
        {!readOnly && <i className="graph-clip-end" onPointerDown={e => drag(e, c, true)} />}
      </div>;
    })}
    {guide && <div className="graph-guide" style={{ left: x(guide.at) }}>{guide.label && <span>{guide.label}</span>}</div>}
  </div>;
}
