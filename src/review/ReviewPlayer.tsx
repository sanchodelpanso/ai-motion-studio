// The review page's player: the whole video as the 2D draws it (in its look, when it has one), with its voice-over,
// music and effects as the cut lays them out, subtitles to turn on, and a timeline of its chapters and scenes to scrub.
// It plays, and starts a comment on the scene at the paused moment, or on a part of its picture: the box dragged (or
// the spot clicked). Paused, it shows the parts others marked near that moment.
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { Captions, Crosshair, Maximize, MessageSquarePlus, Pause, Play, SkipBack, SkipForward } from 'lucide-react';
import { ProgramPlayer } from '../editor/ProgramPlayer.ts';
import { resolveProgram } from '../editor/program.ts';
import { tr } from '../i18n/index.ts';
import { useMotionPlayback } from '../mg/playback.ts';
import { useAssetImages } from '../storyboard/asset-images.ts';
import type { ShareView } from '../storyboard/share.ts';
import { drawSketch, drawnInLook, SKETCH_FONTS } from '../storyboard/sketches/index.ts';
import { chapterEnd, chapterStart, durationOf, fpsOf, frameOf, pad2, sceneAt, timecode, type FrameArea } from '../storyboard/types.ts';

/** A part of the picture to comment on: its scene, the seconds into it, and the part of the frame. */
export interface FrameMark { scene: string; at: number; area: FrameArea }
/** A comment's mark, with who wrote it and what, shown on the frame. */
export interface CommentMark extends FrameMark { id: string; title: string }

/** Whether the reviewer turned subtitles on, kept on their device. */
const SUBTITLES_KEY = 'cs-motion.review.subtitles';
const subtitlesOn = () => { try { return localStorage.getItem(SUBTITLES_KEY) === '1'; } catch { return false; } };

/** Paused within this many seconds of a comment's moment, its mark shows. */
const NEAR = 1;
const SPOT = 0.015;
const box = (a: FrameArea): CSSProperties => ({ left: `${a.x * 100}%`, top: `${a.y * 100}%`, width: `${a.w * 100}%`, height: `${a.h * 100}%` });
function Mark({ area, className, title, onClick }: { area: FrameArea; className: string; title?: string; onClick?(): void }) {
  const spot = !area.w && !area.h;
  return <span className={`review-pin ${className}${spot ? ' spot' : ''}`} style={box(area)} title={title}
    onClick={onClick && (e => { e.stopPropagation(); onClick(); })} />;
}

export default function ReviewPlayer({ view, counts, seekTo, pauseWhen, onScene, marking, onMarking, onMark, onSceneComment, marks, draft, focus, onFocus }: {
  view: ShareView;
  /** How many comments each scene has, by index: shown on the timeline. */
  counts: number[];
  /** A moment to go to, asked from the script (k makes the same moment asked again new). */
  seekTo: { t: number; k: number } | null;
  /** Pauses whenever this becomes true: while a comment is being written. */
  pauseWhen: boolean;
  onScene(index: number): void;
  /** Marking a part of the picture: a press on the frame marks instead of playing. */
  marking: boolean;
  onMarking(on: boolean): void;
  onMark(mark: FrameMark): void;
  /** A comment on the scene as a whole, at the moment it is paused at. */
  onSceneComment(at: { scene: string; at: number }): void;
  /** The comments on parts of the picture, the one being written, and the one opened from the script. */
  marks: CommentMark[];
  draft: FrameMark | null;
  focus: string | null;
  onFocus(id: string): void;
}) {
  const { doc } = view;
  const produced = doc.looks2d?.find(l => l.id === doc.look2d);
  const lookDoc = useMemo(() => produced ? drawnInLook(doc, produced, { video: true }) : null, [doc, produced]);
  // scenes drawn from their motion graphs play from them here too
  useMotionPlayback(doc.id);
  const shown = lookDoc ?? doc;
  const program = useMemo(() => resolveProgram(doc, { voice: view.voice, sound: view.sound }), [doc, view.voice, view.sound]);
  const audio = useRef<ProgramPlayer | null>(null);
  audio.current ??= new ProgramPlayer();
  const frame = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), track = useRef<HTMLDivElement>(null), head = useRef<HTMLDivElement>(null);
  const T = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [index, setIndex] = useState(0);
  const [second, setSecond] = useState(0);
  const [sound, setSound] = useState(true);
  /** The playhead while paused (marks near it show), and the box being dragged. */
  const [still, setStill] = useState<number | null>(0);
  const [drag, setDrag] = useState<{ x0: number; y0: number; area: FrameArea } | null>(null);
  const [subtitles, setSubtitles] = useState(subtitlesOn);
  const [cue, setCue] = useState(-1);
  const cues = view.subtitles;
  const showSubtitles = (on: boolean) => { try { localStorage.setItem(SUBTITLES_KEY, on ? '1' : '0'); } catch { /* for this visit */ } setSubtitles(on); };
  const live = useRef({ shown, playing, cues: view.subtitles, dirty: true });
  live.current = { ...live.current, shown, playing, cues: view.subtitles };
  const wake = useRef<() => void>(() => undefined);
  const invalidate = useCallback(() => { live.current.dirty = true; wake.current(); }, []);
  const assets = useAssetImages(doc);
  useEffect(invalidate, [shown, playing, assets, invalidate]);
  useEffect(() => { audio.current!.load(doc.id, program); invalidate(); }, [doc.id, program, invalidate]);
  useEffect(() => { audio.current!.setOn({ voice: sound, music: sound, effects: sound }); }, [sound]);
  useEffect(() => () => audio.current?.dispose(), []);
  // Canvas text does not wait for the faces: draw again once they have loaded.
  useEffect(() => { Promise.all(SKETCH_FONTS.map(f => document.fonts.load(f))).catch(() => undefined).then(invalidate); }, [doc, invalidate]);

  const seek = useCallback((t: number) => { T.current = Math.min(Math.max(0, t), live.current.shown.duration - 0.001); audio.current!.jump(); invalidate(); }, [invalidate]);
  useEffect(() => { if (seekTo) seek(seekTo.t); }, [seekTo?.k]);
  useEffect(() => { if (pauseWhen || marking) setPlaying(false); }, [pauseWhen, marking]);
  useEffect(() => { if (!marking) setDrag(null); }, [marking]);
  useEffect(() => onScene(index), [index]);

  // Frames are drawn on demand, and every frame while it plays; the picture follows the sound's clock.
  useEffect(() => {
    let raf = 0, last = 0, drawnAt = -1e9, disposed = false;
    const fit = () => {
      const c = canvas.current!, dpr = Math.min(2, devicePixelRatio || 1), w = Math.max(320, Math.round(frame.current!.clientWidth * dpr)), [fw, fh] = frameOf(view.doc);
      if (c.width !== w || c.height !== Math.round(w * fh / fw)) { c.width = w; c.height = Math.round(w * fh / fw); drawnAt = -1e9; }
      invalidate();
    };
    const ro = new ResizeObserver(fit);
    ro.observe(frame.current!);
    const tick = (now: number) => {
      raf = 0;
      const L = live.current, d = L.shown;
      const dt = L.playing && last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = L.playing ? now : 0;
      if (!L.dirty && !L.playing) return;
      if (L.playing) {
        const heard = audio.current!.clock();
        T.current = heard === null ? T.current + dt : Math.max(T.current, heard);
        if (T.current >= d.duration) { T.current = d.duration - 0.001; setPlaying(false); }
      }
      audio.current!.sync(T.current, L.playing, 1);
      // the picture as often as the video has frames, whatever the display's rate (as the board's player, Board.tsx)
      if (now - drawnAt < 1000 / Math.max(30, fpsOf(d)) - 2) { head.current!.style.left = `${T.current / d.duration * 100}%`; wake.current(); return; }
      drawnAt = now;
      const i = sceneAt(d, T.current), s = d.scenes[i];
      drawSketch(canvas.current!.getContext('2d')!, d, i, (T.current - s.start) / durationOf(s), false, undefined, true);
      head.current!.style.left = `${T.current / d.duration * 100}%`;
      setIndex(i); setSecond(Math.floor(T.current)); setStill(L.playing ? null : T.current);
      setCue(live.current.cues.findIndex(c => c.start <= T.current && T.current < c.end));
      L.dirty = false;
      if (L.playing) wake.current();
    };
    wake.current = () => { if (!raf && !disposed) raf = requestAnimationFrame(tick); };
    fit();
    return () => { disposed = true; cancelAnimationFrame(raf); ro.disconnect(); };
  }, [invalidate]);

  const toggle = useCallback(() => {
    audio.current!.unlock();
    onMarking(false);
    if (!live.current.playing && T.current >= live.current.shown.duration - 0.05) seek(0);
    setPlaying(p => !p);
  }, [seek, onMarking]);
  const step = useCallback((by: number) => {
    const d = live.current.shown, i = sceneAt(d, T.current);
    seek(by > 0 ? d.scenes[Math.min(d.scenes.length - 1, i + 1)].start : T.current - d.scenes[i].start > 1.5 ? d.scenes[i].start : d.scenes[Math.max(0, i - 1)].start);
  }, [seek]);
  // Space plays; the arrows go from scene to scene. Not while typing a comment.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && marking) { e.preventDefault(); onMarking(false); return; }
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target instanceof HTMLElement && e.target.closest('input, textarea, select, button, [contenteditable]'))) return;
      if (e.key === ' ') { e.preventDefault(); toggle(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [toggle, step, marking, onMarking]);

  // A press marks a spot; a drag marks a box. Either opens a comment on the scene at the paused moment.
  const at = (e: ReactPointerEvent) => {
    const r = canvas.current!.getBoundingClientRect(), u = (n: number) => Math.min(1, Math.max(0, n));
    return { x: u((e.clientX - r.left) / r.width), y: u((e.clientY - r.top) / r.height) };
  };
  const markDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = at(e);
    setDrag({ x0: p.x, y0: p.y, area: { x: p.x, y: p.y, w: 0, h: 0 } });
  };
  const markMove = (e: ReactPointerEvent) => {
    if (!drag) return;
    const p = at(e);
    setDrag({ ...drag, area: { x: Math.min(drag.x0, p.x), y: Math.min(drag.y0, p.y), w: Math.abs(p.x - drag.x0), h: Math.abs(p.y - drag.y0) } });
  };
  const markUp = () => {
    if (!drag) return;
    const r = (n: number) => Math.round(n * 1000) / 1000, a = drag.area;
    const area = a.w < SPOT && a.h < SPOT ? { x: r(drag.x0), y: r(drag.y0), w: 0, h: 0 } : { x: r(a.x), y: r(a.y), w: r(a.w), h: r(a.h) };
    const d = live.current.shown, sc = d.scenes[sceneAt(d, T.current)];
    setDrag(null);
    onMarking(false);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined);
    onMark({ scene: sc.id, at: Math.max(0, T.current - sc.start), area });
  };

  const commentScene = () => {
    const d = live.current.shown, sc = d.scenes[sceneAt(d, T.current)];
    onMarking(false);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined);
    onSceneComment({ scene: sc.id, at: Math.max(0, T.current - sc.start) });
  };

  const scrub = (e: ReactPointerEvent) => { const r = track.current!.getBoundingClientRect(); seek((e.clientX - r.left) / r.width * shown.duration); };
  const s = shown.scenes[index], heard = !!(program.voice.length || program.music.length || program.effects.length);
  const near = (m: FrameMark) => m.scene === s.id && still !== null && Math.abs(s.start + m.at - still) <= NEAR;
  const shownMarks = marks.filter(m => m.id === focus || (!draft && near(m)));

  return <section className="review-player" aria-label={tr('Video')}>
    <div ref={frame} className={`review-frame${marking ? ' marking' : ''}`} onClick={() => { if (!marking) toggle(); }}>
      <canvas ref={canvas} aria-label={tr('The video, scene {n}: {title}', { n: pad2(index + 1), title: s.title })} />
      {subtitles && cue >= 0 && <p className="review-subtitle" aria-live="off">{cues[cue].text}</p>}
      {!playing && <div className="review-pins">
        {shownMarks.map(m => <Mark key={m.id} area={m.area} className={m.id === focus ? 'focus' : ''} title={m.title} onClick={() => onFocus(m.id)} />)}
        {draft?.scene === s.id && <Mark area={draft.area} className="draft" />}
      </div>}
      {marking && <div className="review-pin-layer" onPointerDown={markDown} onPointerMove={markMove} onPointerUp={markUp} onPointerCancel={() => setDrag(null)}>
        {drag && <Mark area={drag.area} className="draft" />}
        {!drag && <span className="review-pin-hint">{tr('Drag over a part of the picture, or click a spot · Esc cancels')}</span>}
      </div>}
    </div>
    <div className="review-controls">
      <button type="button" className="icon" aria-label={tr('Previous scene')} title={tr('Previous scene (←)')} onClick={() => step(-1)}><SkipBack className="filled" /></button>
      <button type="button" className="primary" aria-label={playing ? tr('Pause') : tr('Play')} onClick={toggle}>{playing ? <Pause className="filled" /> : <Play className="filled" />}</button>
      <button type="button" className="icon" aria-label={tr('Next scene')} title={tr('Next scene (→)')} onClick={() => step(1)}><SkipForward className="filled" /></button>
      <span className="tc">{timecode(second)} / {timecode(shown.duration)}</span>
      <span className="spacer" />
      <button type="button" className="quiet review-pin-btn" title={tr('Comment on this scene, at the moment the video is paused at')} onClick={commentScene}>
        <MessageSquarePlus className="glyph" />{tr('Comment on the scene')}
      </button>
      <button type="button" className="quiet review-pin-btn" aria-pressed={marking} title={tr('Mark a part of the picture and comment on it')} onClick={() => { audio.current!.unlock(); onMarking(!marking); }}>
        <Crosshair className="glyph" />{tr('Comment on the picture')}
      </button>
      <button type="button" className="quiet review-pin-btn" aria-pressed={subtitles} disabled={!cues.length} title={cues.length ? tr('Show what is said under the picture') : tr('No narration yet')} onClick={() => showSubtitles(!subtitles)}>
        <Captions className="glyph" />{tr('Subtitles')}
      </button>
      <button type="button" className="quiet" aria-pressed={sound} disabled={!heard} title={heard ? '' : tr('No voice-over or sound yet')} onClick={() => { audio.current!.unlock(); setSound(v => !v); }}>{sound && heard ? tr('Sound on') : tr('Sound off')}</button>
      <button type="button" className="icon" aria-label={tr('Full screen')} onClick={() => frame.current?.requestFullscreen().catch(() => undefined)}>
        <Maximize />
      </button>
    </div>
    <div className="review-timeline-box">
      <div className="review-chapters">{shown.chapters.map(h => {
        const start = chapterStart(shown, h.id), end = chapterEnd(shown, h.id);
        return <button key={h.id} type="button" className={s.chapter === h.id ? 'on' : ''} style={{ width: `${(end - start) / shown.duration * 100}%` }} title={`${timecode(start)} ${h.title}`} onClick={() => seek(start)}>{h.name}</button>;
      })}</div>
      <div className="review-track" ref={track} role="slider" tabIndex={0} aria-label={tr('Timeline position')} aria-valuemin={0} aria-valuemax={shown.duration} aria-valuenow={second}
        aria-valuetext={`${timecode(second)}, ${tr('scene')} ${index + 1}, ${s.title}`}
        onPointerDown={e => { track.current!.setPointerCapture(e.pointerId); scrub(e); }} onPointerMove={e => { if (track.current!.hasPointerCapture(e.pointerId)) scrub(e); }}>
        {shown.scenes.map((x, i) => <div key={x.id} className={`review-seg${i === index ? ' on' : ''}`} style={{ width: `${durationOf(x) / shown.duration * 100}%`, '--cat': shown.categories[x.category]?.color } as CSSProperties}
          title={`${pad2(i + 1)} ${x.title} · ${timecode(x.start)}${counts[i] ? ` · ${tr('{n} comments', { n: counts[i] })}` : ''}`}>
          <span className="n">{pad2(i + 1)}</span>{!!counts[i] && <span className="review-count" aria-label={tr('{n} comments', { n: counts[i] })}>{counts[i]}</span>}
        </div>)}
        <div className="review-head" ref={head} />
      </div>
    </div>
  </section>;
}
