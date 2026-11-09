// The Graph lane of the Editor's timeline (docs/motion-graph-plan.md, MG-12): when the scene at the playhead is drawn
// from its motion graph (a take chosen to play), its clips where they play in the cut, packed into as few rows as they
// fit: each node's in runs (its clips close together) that share rows where they do not overlap, each clip named by its
// node inside it; hovering one outlines its node's others, clicking one picks its node (highlighted in the picture).
// The camera's clips are not here: the Camera view shows and comments on them.
// A clip dragged moves its moment, snapping to the voice's words (less the sync's lead), the other clips' edges and the
// playhead (⌥: free seconds, Shift: no snapping); its end dragged stretches the moment. While dragging, the scene is
// drawn from the graph solved at once; let go, the change is kept as ops (src/mg/ops.ts), a step of the Editor's own
// history: ⌘Z undoes it as it does the cut's edits (useCut).
import { useMemo, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { tr } from '../i18n/index.ts';
import { moveOps, momentOf, spokenWords, stretchOps, type SpokenWord, type Tie } from '../mg/edit.ts';
import { applyOps, refused, type Op } from '../mg/ops.ts';
import { loadMotionPlayback, type MotionScene } from '../mg/playback.ts';
import type { Timing } from '../mg/time.ts';
import type { Clip, Sequence } from '../mg/types.ts';
import { typeColour } from '../mg/wireframe.ts';
import { motionApi } from '../storyboard/api.ts';
import type { GraphStep } from './useCut.ts';
import { SYNC } from '../storyboard/sync.ts';

export const GRAPH_ROW = 16, GRAPH_HEAD = 16;
/** Clips of one node further apart than this (seconds) start a new run, which may share a row with other nodes'. */
const RUN_GAP = 3;
/** Shorter than this (seconds), a clip only sets a state (a part's first state as the shot starts): a tick on a row of its own. */
export const INSTANT = 0.05;
/** The row each clip sits on, and how many rows there are: the camera's first, then runs packed greedily. */
export interface GraphLayout { row: Map<string, number>; count: number }
const layouts = new WeakMap<object, GraphLayout>();
export function graphLayout(seq: Sequence, solved: ReadonlyMap<string, readonly [number, number]>): GraphLayout {
  const had = layouts.get(solved);
  if (had) return had;
  const camera = new Set(seq.instances.filter(n => n.type === 'camera').map(n => n.id));
  const row = new Map<string, number>(), ok = (c: Clip) => { const w = solved.get(c.id); return !!w && Number.isFinite(w[0]) && Number.isFinite(w[1]); };
  const timed = seq.clips.filter(ok);
  const instant = (c: Clip) => { const w = solved.get(c.id)!; return w[1] - w[0] < INSTANT; };
  const sets = timed.filter(c => !camera.has(c.target) && instant(c));
  for (const c of sets) row.set(c.id, 0);
  const first = sets.length ? 1 : 0;
  // each node's clips in runs, by start
  const byNode = new Map<string, Clip[]>();
  for (const c of timed) if (!camera.has(c.target) && !instant(c)) byNode.set(c.target, [...byNode.get(c.target) ?? [], c]);
  const runs: { clips: Clip[]; from: number; to: number }[] = [];
  for (const clips of byNode.values()) {
    clips.sort((a, b) => solved.get(a.id)![0] - solved.get(b.id)![0]);
    let run: { clips: Clip[]; from: number; to: number } | null = null;
    for (const c of clips) {
      const [a, b] = solved.get(c.id)!;
      if (run && a - run.to <= RUN_GAP) { run.clips.push(c); run.to = Math.max(run.to, b); }
      else { run = { clips: [c], from: a, to: b }; runs.push(run); }
    }
  }
  // the runs packed: each on the first row it fits after, longest first among those starting together
  runs.sort((x, y) => x.from - y.from || (y.to - y.from) - (x.to - x.from));
  const ends: number[] = [];
  for (const r of runs) {
    let k = ends.findIndex(e => e + .1 <= r.from);
    if (k < 0) { k = ends.length; ends.push(r.to); } else ends[k] = r.to;
    for (const c of r.clips) row.set(c.id, first + k);
  }
  const out = { row, count: first + ends.length };
  layouts.set(solved, out);
  return out;
}
export const graphHeight = (graph: MotionScene | undefined) => graph ? GRAPH_HEAD + Math.max(1, graphLayout(graph.played.seq, graph.timing.solved).count) * GRAPH_ROW : 0;

const verbText = (c: Clip) => c.verb === 'keys' ? `keys ${c.channel}` : c.verb === 'drive' ? `${c.channel} ${c.from ?? '·'} → ${c.to ?? 1}` : c.verb;

export function GraphLanes({ board, graph, start, zoom, top, readOnly, snap, time, onSeek, onStep, picked, onPick }: {
  board: string; graph: MotionScene; start: number; zoom: number; top: number; readOnly: boolean; snap: boolean; time(): number; onSeek(t: number): void;
  /** The node picked (highlighted in the picture), and picking one by a click on its clip (seconds of the cut: its start). */
  picked?: string | null; onPick?(node: string, at: number): void;
  /** A change kept: the step that undoes it, for the Editor's history. */
  onStep?(step: GraphStep): void;
}) {
  const [draft, setDraft] = useState<{ seq: Sequence; timing: Timing } | null>(null);
  const [guide, setGuide] = useState<{ at: number; label: string } | null>(null);
  const [state, setState] = useState<{ busy?: boolean; note?: string; error?: boolean }>({});
  const p = graph.played, seq = draft?.seq ?? p.seq, solved = (draft?.timing ?? graph.timing).solved;
  // laid out from the timing as it is kept, so the rows stay put while a clip is dragged
  const layout = useMemo(() => graphLayout(p.seq, graph.timing.solved), [p.seq, graph.timing.solved]);
  const [kin, setKin] = useState<string | null>(null);
  const words = spokenWords(p.parts, p.numbers);

  // Kept: the scene comes back solved by the server, the players draw it as it is now, and ⌘Z can undo it.
  const keep = async (ops: Op[], label: string) => {
    setState({ busy: true, note: `${label}…` });
    try {
      const r = await motionApi.ops(board, p.key, ops);
      onStep?.({ graph: true, key: p.key, ops: r.inverse, label });
      await loadMotionPlayback(board, { fresh: true });
      setState({ note: `${label} · ${tr('⌘Z undoes it')}` });
    } catch (e) { graph.preview(null); setState({ note: (e as Error).message, error: true }); }
    setDraft(null); onSeek(time());
  };

  const drag = (e: ReactPointerEvent, c: Clip, end: boolean) => {
    e.stopPropagation();
    if (e.button !== 0) return;
    const base = graph.timing.solved.get(c.id);
    if (!base) return;
    // a click (no drag) picks the clip's node, the playhead on the clip
    const pick = () => onPick?.(c.target, start + base[0] + Math.min(.05, (base[1] - base[0]) / 2));
    if (readOnly || state.busy) { pick(); return; }
    const own = new Set(momentOf(p.seq, c.id).map(x => x.id));
    const edges = [...graph.timing.solved].filter(([id]) => !own.has(id)).flatMap(([, w]) => w).filter(Number.isFinite);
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
      if (ok && last) void keep(last.ops, last.label);
      else { graph.preview(null); setDraft(null); if (ok) pick(); else onSeek(time()); }
    };
    const up = () => done(true);
    const esc = (ev: KeyboardEvent) => { if (ev.key === 'Escape') done(false); };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('keydown', esc);
  };

  const x = (t: number) => (start + t) * zoom;
  return <div className="editor-row graph-lane" style={{ top, height: GRAPH_HEAD + Math.max(1, layout.count) * GRAPH_ROW }}>
    <div className="graph-head" style={{ left: x(0) }} onPointerDown={e => e.stopPropagation()}>
      <span className="editor-label">{tr('Drawn from its graph')} · {p.key}</span>
      {state.note && <span className={`graph-note${state.error ? ' err' : ''}`} role="status">{state.note}</span>}
    </div>
    {seq.clips.map(c => {
      const r = layout.row.get(c.id), w = solved.get(c.id);
      // a clip the timing could not place (its window comes back null over JSON) has nowhere to show
      if (r === undefined || !w || !Number.isFinite(w[0]) || !Number.isFinite(w[1])) return null;
      const node = p.seq.instances.find(n => n.id === c.target), left = x(w[0]), width = Math.max(3, (w[1] - w[0]) * zoom);
      const tick = w[1] - w[0] < INSTANT && node?.type !== 'camera';
      return <div key={c.id} className={`graph-clip${tick ? ' instant' : ''}${c.by === 'hand' ? ' hand' : ''}${readOnly ? '' : ' movable'}${kin === c.target ? ' kin' : ''}${picked === c.target ? ' picked' : ''}`} style={{ left, width, top: GRAPH_HEAD + r * GRAPH_ROW + 1, height: GRAPH_ROW - 2, background: node ? typeColour(node.type) : undefined }}
        onPointerEnter={() => setKin(c.target)} onPointerLeave={() => setKin(k => (k === c.target ? null : k))}
        title={`${c.target} · ${c.id}: ${verbText(c)} · ${w[0].toFixed(2)}–${w[1].toFixed(2)} s${c.moment ? ` · ${tr('moment')} ${c.moment}` : ''}${c.by === 'hand' ? ` · ${tr('timed by hand')}` : ''}${readOnly ? '' : `\n${tr('Drag to move its moment onto a word; drag its end to stretch it (⌥ free seconds, Shift no snapping, Esc puts it back).')}`}`}
        onPointerDown={e => drag(e, c, false)}>
        {width >= 22 && !tick && <span className="graph-clip-name">{c.target}</span>}
        {!readOnly && <i className="graph-clip-end" onPointerDown={e => drag(e, c, true)} />}
      </div>;
    })}
    {guide && <div className="graph-guide" style={{ left: x(guide.at) }}>{guide.label && <span>{guide.label}</span>}</div>}
  </div>;
}
