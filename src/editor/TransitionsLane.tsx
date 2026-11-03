// The Transitions lane of the Editor's timeline (docs/motion-graph-plan.md, MG-11 and MG-12): each scene's transition in,
// at the cut before it, as long as it runs. A scene drawn from its motion graph has its own: click it to choose another
// kind, drag its end to change how long it runs ("a cut gets a 0.4 s dissolve"); kept as an op on its graph, a step of
// the Editor's history. A scene that plays its drawing shows the one its drawing opens on.
import { useState, type PointerEvent as ReactPointerEvent } from 'react';
import { tr } from '../i18n/index.ts';
import { loadMotionPlayback, type MotionScene } from '../mg/playback.ts';
import { TRANSITIONS, transitionLength, transitionOf, type SceneTransition, type Transition } from '../storyboard/animatic.ts';
import { motionApi } from '../storyboard/api.ts';
import type { StoryboardDoc } from '../storyboard/types.ts';
import type { Program } from './program.ts';
import type { GraphStep } from './useCut.ts';

const asPair = (t: SceneTransition) => typeof t === 'object' ? t : { kind: t, length: transitionLength(t) };
const r2 = (v: number) => Math.round(v * 100) / 100;

export function TransitionsLane({ board, doc, program, graphs, zoom, top, height, readOnly, time, onSeek, onStep }: {
  board: string; doc: StoryboardDoc; program: Program; graphs?: Map<string, MotionScene>; zoom: number; top: number; height: number; readOnly: boolean;
  time(): number; onSeek(t: number): void; onStep?(step: GraphStep): void;
}) {
  const [open, setOpen] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ scene: string; length: number } | null>(null);
  const [note, setNote] = useState<{ text: string; left: number; error?: boolean } | null>(null);

  const keep = async (g: MotionScene, value: Exclude<SceneTransition, string>, label: string, left: number) => {
    setNote({ text: `${label}…`, left });
    try {
      const r = await motionApi.ops(board, g.motion, [{ op: 'set', path: 'transition', value }]);
      onStep?.({ graph: true, key: g.motion, ops: r.inverse, label });
      await loadMotionPlayback(board, { fresh: true });
      setNote({ text: `${label} · ${tr('⌘Z undoes it')}`, left });
      onSeek(time());
    } catch (e) { setNote({ text: (e as Error).message, left, error: true }); }
  };
  const stretch = (e: ReactPointerEvent, scene: string, g: MotionScene, now: Exclude<SceneTransition, string>, left: number) => {
    e.stopPropagation();
    if (readOnly || e.button !== 0) return;
    const x0 = e.clientX;
    let length = now.length;
    const move = (ev: PointerEvent) => { length = r2(Math.min(3, Math.max(.05, now.length + (ev.clientX - x0) / zoom))); setDrag({ scene, length }); };
    const up = () => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up);
      setDrag(null);
      // (a zoom keeps where it dives and how far)
      if (length !== now.length) void keep(g, { ...now, kind: now.kind === 'cut' ? 'dissolve' : now.kind, length }, `${tr('Scene')} ${doc.scenes.findIndex(s => s.id === scene) + 1}: ${now.kind === 'cut' ? 'dissolve' : now.kind} ${length.toFixed(2)} s`, left);
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up);
  };

  // the note sits after the block it is about, as long as that block is now
  const noteLength = (left: number) => {
    const i = program.scenes.findIndex(s => Math.abs(s.start * zoom - left) < .5), sc = program.scenes[i];
    if (!sc || !doc.scenes[i]) return 0;
    return drag?.scene === sc.scene ? drag.length : asPair(graphs?.get(sc.scene)?.played.transition ?? transitionOf(doc.scenes[i])).length;
  };
  return <div className="editor-row transitions-lane" style={{ top, height }}>
    {program.scenes.map((s, i) => {
      const scene = doc.scenes[i], g = graphs?.get(s.scene);
      if (!scene) return null;
      const now = asPair(g?.played.transition ?? transitionOf(scene)), length = drag?.scene === s.scene ? drag.length : now.length;
      if (!g && now.kind === 'cut') return null;
      const width = Math.max(g ? 10 : 4, length * zoom), label = now.kind === 'cut' ? tr('cut') : `${now.kind} ${length.toFixed(2)} s`;
      return <div key={s.scene} className={`transition-item${g ? ' own' : ''}${open === s.scene ? ' on' : ''}`} style={{ left: s.start * zoom, width }}
        title={`${tr('Scene')} ${i + 1} ${tr('opens on')}: ${label}${g ? (readOnly ? '' : `\n${tr('Click to choose another; drag its end to change how long it runs.')}`) : `\n${tr('As its drawing opens. A scene drawn from its graph has a transition of its own to change here.')}`}`}
        // (the press must not go on to focus the timeline: that would close the menu it opens)
        onMouseDown={e => { if (!(e.target as Element).closest('select')) e.preventDefault(); }}
        onPointerDown={e => { e.stopPropagation(); if (g && !readOnly && !(e.target as Element).closest('select, .editor-handle')) setOpen(o => o === s.scene ? null : s.scene); }}>
        {width > 46 && <span className="editor-label">{label}</span>}
        {g && !readOnly && <i className="editor-handle out" onPointerDown={e => stretch(e, s.scene, g, now, s.start * zoom)} />}
        {open === s.scene && g && <select className="transition-pick" autoFocus value={now.kind} aria-label={tr('Transition in')} onPointerDown={e => e.stopPropagation()} onBlur={() => setOpen(null)}
          onChange={e => {
            const kind = e.target.value as Transition;
            setOpen(null);
            void keep(g, { ...(kind === 'zoom' && now.kind === 'zoom' ? now : {}), kind, length: kind === 'cut' ? 0 : now.length > 0 ? now.length : transitionLength(kind) }, `${tr('Scene')} ${i + 1}: ${kind}`, s.start * zoom);
          }}>
          {TRANSITIONS.map(k => <option key={k} value={k}>{k}</option>)}
        </select>}
      </div>;
    })}
    {note && <span className={`transition-note${note.error ? ' err' : ''}`} style={{ left: note.left + Math.max(10, noteLength(note.left) * zoom) + 8 }} role="status">{note.text}</span>}
  </div>;
}
