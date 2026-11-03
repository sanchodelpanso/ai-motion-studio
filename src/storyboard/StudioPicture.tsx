// The recording studio's picture: the section's scene as the video plays it, beside the script, so the narrator sees
// what each line is said over. It runs on the studio's clock (a take of the whole section from the scene's start, a
// line or the section played from where its lines are), and rests on the line being read. Under it the scene's
// narration as a timeline: its spoken runs and its pauses, where the voice-over has them, the line being read marked
// and each run filled as long as its take or read is.
import { tr } from '../i18n/index.ts';
import { useEffect, useMemo, useRef, useState } from 'react';
import { drawSketch, videoInLook, SKETCH_FONTS } from './sketches/index.ts';
import { durationOf, narrationParts, type StoryboardDoc } from './types.ts';
import { narrationClipId } from './narration.ts';

/** `seconds`: how long its take in use or generated read runs; 0 with neither. */
export interface PictureLine { id: string; state: string; seconds: number }

interface Props {
  doc: StoryboardDoc;
  scene: number;
  /** The section's lines: their state and how long their audio runs. */
  lines: PictureLine[];
  current: string;
  /** Seconds into the scene now while the studio's clock runs (recording or playing), null while it rests. */
  clock(): number | null;
  onPick(id: string): void;
  disabled: boolean;
}

const clockText = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;

export default function StudioPicture({ doc, scene: index, lines, current, clock, onPick, disabled }: Props) {
  const s = doc.scenes[index], d = durationOf(s);
  const shown = useMemo(() => videoInLook(doc), [doc]);
  const drawn = !!doc.looks2d?.find(l => l.id === doc.look2d)?.scenes[s.id];
  const parts = useMemo(() => narrationParts(s), [s]);
  const canvas = useRef<HTMLCanvasElement>(null), head = useRef<HTMLDivElement>(null), time = useRef<HTMLSpanElement>(null);
  const [fonts, setFonts] = useState(0);
  useEffect(() => { Promise.all(SKETCH_FONTS.map(f => document.fonts.load(f))).catch(() => undefined).then(() => setFonts(1)); }, []);
  const rest = (parts.find(p => narrationClipId(s.id, p.id) === current)?.a ?? 0) * d;

  // Every frame: the moment the clock says, or the line being read while it rests.
  const latest = useRef({ clock, rest });
  latest.current = { clock, rest };
  useEffect(() => {
    let frame = 0, last = -1;
    const draw = () => {
      const t = Math.max(0, Math.min(d - 0.01, latest.current.clock() ?? latest.current.rest));
      if (t !== last) {
        last = t;
        const c = canvas.current?.getContext('2d');
        if (c && shown && drawn) drawSketch(c, shown, index, t / d);
        if (head.current) head.current.style.left = `${t / d * 100}%`;
        if (time.current) time.current.textContent = `${clockText(t)} / ${clockText(d)}`;
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [shown, drawn, index, d, fonts]);

  return <div className="studio-picture">
    <div className="picture-frame">
      <canvas ref={canvas} width={640} height={360} role="img" aria-label={tr('The scene these lines are said over')} />
      {!drawn && <span className="picture-empty">{tr('This scene is not drawn yet')}</span>}
    </div>
    <div className="picture-head mono"><span>{s.title}</span><span ref={time} /></div>
    <div className="narration-timeline" role="list" aria-label={tr('The scene\'s narration: runs and pauses')}>
      {parts.map(p => {
        const id = narrationClipId(s.id, p.id), line = lines.find(l => l.id === id), span = (p.b - p.a) * d;
        const style = { left: `${p.a * 100}%`, width: `${(p.b - p.a) * 100}%` };
        if (p.pause) return <div key={p.id} role="listitem" className="tl-pause" style={style} title={`${tr('Pause')} · ${span.toFixed(1)} s · ${p.text}`}>
          <span>{span.toFixed(1)} s</span>
        </div>;
        const over = !!line?.seconds && line.seconds > span + 0.05;
        return <button key={p.id} role="listitem" type="button" disabled={disabled} className={`tl-run ${line?.state ?? ''}${id === current ? ' at' : ''}${over ? ' over' : ''}`} style={style}
          title={`${p.text} · ${span.toFixed(1)} s${line?.seconds ? ` · ${tr('audio')} ${line.seconds.toFixed(1)} s` : ''}`} onClick={() => onPick(id)}>
          <i className="tl-fill" style={{ width: `${Math.min(100, (line?.seconds ?? 0) / Math.max(0.1, span) * 100)}%` }} />
          <span>{p.text}</span>
        </button>;
      })}
      <div ref={head} className="tl-head" aria-hidden="true" />
    </div>
  </div>;
}
