// A component's poses and moves in its details on the components page (types.ts Pose, Move): each pose a still of the
// drawing its params switch to; each move close on the top of the component (a character's head and shoulders, where
// most of a move shows), still where it is furthest out and playing while the pointer is on it. One clicked plays live
// in the drawer.
import { useEffect, useMemo, useRef, useState } from 'react';
import { tr } from '../i18n/index.ts';
import { placeBox, W, H } from '../mg/bench.ts';
import type { CompiledComponents } from '../mg/flat.ts';
import { moveFrames, peakOf } from '../mg/moves.ts';
import type { Value } from '../mg/types.ts';
import type { CompiledFor, Entry, Use } from './MotionBench.tsx';
import { Preview } from './MotionPreview.tsx';
import './motion-variations.css';

/** What a component can be and do beyond its rest: "3 poses · 12 moves", or '' with neither. */
export function variationsOf(e: Entry): string {
  const p = Object.keys(e.def.poses ?? {}).length, m = Object.keys(e.def.moves ?? {}).length;
  return [p ? `${p} ${p === 1 ? tr('pose') : tr('poses')}` : '', m ? `${m} ${m === 1 ? tr('move') : tr('moves')}` : ''].filter(Boolean).join(' · ');
}

export interface Variation { move?: string; pose?: string }

export function MotionVariations({ entry, compiledFor, playing, onPlay }: {
  entry: Entry; compiledFor: CompiledFor; playing?: Variation; onPlay(v: Variation): void;
}) {
  const use = entry.uses[0];
  const poses = useMemo(() => Object.entries(entry.def.poses ?? {}).map(([name, pose]) =>
    ({ name, pose, use: use && ({ ...use, params: { ...use.params, ...pose.params } } as Use) })), [entry, use]);
  // each move in the pose of the node it would be placed on, a breath at rest before it
  const moves = useMemo(() => Object.entries(entry.def.moves ?? {}).map(([name, move]) => {
    const f = use ? moveFrames(entry.def, name, use.params) : [];
    return { name, move, frames: f.length ? [...Array.from({ length: 9 }, () => f[0]), ...f] : f, still: 9 + peakOf(f) };
  }), [entry, use]);
  if (!use || (!poses.length && !moves.length)) return null;
  const on = (v: Variation) => playing?.move === v.move && playing?.pose === v.pose;
  return <>
    {poses.length > 0 && <>
      <p className="field-label">{tr('Poses')} ({poses.length}) · {tr('click one to play its states in it')}</p>
      <div className="mgv-grid">{poses.map(p => <button type="button" key={p.name} className="mgc-node-tile" title={p.pose.about}
        aria-pressed={on({ pose: p.name })} onClick={() => onPlay({ pose: p.name })}>
        <Preview compiledFor={compiledFor} entry={entry} use={p.use} label={p.name} />
        <span className="mgc-tile-name"><b>{p.name}</b></span>
        <span className="mgc-tile-meta">{p.pose.about}</span>
      </button>)}</div>
    </>}
    {moves.length > 0 && <>
      <p className="field-label">{tr('Moves')} ({moves.length}) · {tr('measured from a video; point at one to see it, click to play it below')}</p>
      <div className="mgv-grid">{moves.map(m => <button type="button" key={m.name} className="mgc-node-tile" title={m.move.about}
        aria-pressed={on({ move: m.name })} onClick={() => onPlay({ move: m.name })}>
        <MoveTile compiledFor={compiledFor} entry={entry} use={use} frames={m.frames} still={m.still} label={m.name} />
        <span className="mgc-tile-name"><b>{m.name}</b><span className="mgv-len">{m.move.length.toFixed(2)} s{m.move.loop ? ` · ${tr('loops')}` : ''}</span></span>
        <span className="mgc-tile-meta">{m.move.about}</span>
      </button>)}</div>
    </>}
  </>;
}

const TW = 480, TH = 270;

/** A move close on the top of the component: still at its furthest frame, playing in a loop while pointed at. */
function MoveTile({ compiledFor, entry, use, frames, still, label }: {
  compiledFor: CompiledFor; entry: Entry; use: Use; frames: { ch: Record<string, number> }[]; still: number; label: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [made, setMade] = useState<CompiledComponents | null>(null);
  const [live, setLive] = useState(false);
  useEffect(() => { let gone = false; compiledFor(use.key).then(m => { if (!gone && !m.made3d) setMade(m.made); }, () => undefined); return () => { gone = true; }; }, [compiledFor, use.key]);
  useEffect(() => {
    const c = canvas.current?.getContext('2d'), draw = made?.components[entry.type];
    if (!c || !made || !draw || !frames.length) return;
    // the top of the component as placeBox puts it in the frame: as wide as it is and a little more, 16:9, from its top
    const [, , bw, bh] = use.box, k = Math.min(2.5, (W * .8) / Math.max(1, bw), (H * .8) / Math.max(1, bh));
    const rw = bw * k * 1.3, rx = W / 2 - rw / 2, ry = H / 2 - (bh * k) / 2 - bh * k * .04, s = TW / rw;
    const paint = (i: number) => {
      const f = frames[Math.min(frames.length - 1, i)];
      c.setTransform(s, 0, 0, s, -rx * s, -ry * s);
      made.frame(c, 30, 60, k2 => { k2.save(); placeBox(k2, use.box); draw(k2, use.params as Record<string, Value>, f.ch, { t: i / 30, box: use.box }); k2.restore(); });
    };
    if (!live) { paint(still); return; }
    let raf = 0;
    const t0 = performance.now();
    const step = () => { paint(Math.floor((performance.now() - t0) / 1000 * 30) % frames.length); raf = requestAnimationFrame(step); };
    step();
    return () => cancelAnimationFrame(raf);
  }, [made, entry.type, use, frames, still, live]);
  return <div className="mgc-preview" onPointerEnter={() => setLive(true)} onPointerLeave={() => setLive(false)}>
    {made ? <canvas ref={canvas} width={TW} height={TH} aria-label={label} /> : <span className="mgc-preview-none">{tr('Drawing…')}</span>}
  </div>;
}
