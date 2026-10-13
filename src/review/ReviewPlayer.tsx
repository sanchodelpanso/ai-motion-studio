// The review page's player: the whole video as the 2D draws it (in its look, when it has one), with its voice-over,
// music and effects as the cut lays them out, and a timeline of its chapters and scenes to scrub. It only plays.
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { ProgramPlayer } from '../editor/ProgramPlayer.ts';
import { resolveProgram } from '../editor/program.ts';
import { tr } from '../i18n/index.ts';
import { useAssetImages } from '../storyboard/asset-images.ts';
import type { ShareView } from '../storyboard/share.ts';
import { drawSketch, drawnInLook, SKETCH_FONTS } from '../storyboard/sketches/index.ts';
import { chapterEnd, chapterStart, durationOf, pad2, sceneAt, timecode } from '../storyboard/types.ts';

const Icon = ({ d }: { d: string }) => <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d={d} fill="currentColor" /></svg>;

export default function ReviewPlayer({ view, counts, seekTo, pauseWhen, onScene }: {
  view: ShareView;
  /** How many comments each scene has, by index: shown on the timeline. */
  counts: number[];
  /** A moment to go to, asked from the script (k makes the same moment asked again new). */
  seekTo: { t: number; k: number } | null;
  /** Pauses whenever this becomes true: while a comment is being written. */
  pauseWhen: boolean;
  onScene(index: number): void;
}) {
  const { doc } = view;
  const produced = doc.looks2d?.find(l => l.id === doc.look2d);
  const lookDoc = useMemo(() => produced ? drawnInLook(doc, produced) : null, [doc, produced]);
  const [inLook, setInLook] = useState(true);
  const shown = inLook && lookDoc ? lookDoc : doc;
  const program = useMemo(() => resolveProgram(doc, { voice: view.voice, sound: view.sound }), [doc, view.voice, view.sound]);
  const audio = useRef<ProgramPlayer | null>(null);
  audio.current ??= new ProgramPlayer();
  const frame = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), track = useRef<HTMLDivElement>(null), head = useRef<HTMLDivElement>(null);
  const T = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [index, setIndex] = useState(0);
  const [second, setSecond] = useState(0);
  const [sound, setSound] = useState(true);
  const live = useRef({ shown, playing, dirty: true });
  live.current = { ...live.current, shown, playing };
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
  useEffect(() => { if (pauseWhen) setPlaying(false); }, [pauseWhen]);
  useEffect(() => onScene(index), [index]);

  // Frames are drawn on demand, and every frame while it plays; the picture follows the sound's clock.
  useEffect(() => {
    let raf = 0, last = 0, disposed = false;
    const fit = () => {
      const c = canvas.current!, dpr = Math.min(2, devicePixelRatio || 1), w = Math.max(320, Math.round(frame.current!.clientWidth * dpr));
      if (c.width !== w) { c.width = w; c.height = Math.round(w * 9 / 16); }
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
      const i = sceneAt(d, T.current), s = d.scenes[i];
      drawSketch(canvas.current!.getContext('2d')!, d, i, (T.current - s.start) / durationOf(s), false, undefined, true);
      head.current!.style.left = `${T.current / d.duration * 100}%`;
      setIndex(i); setSecond(Math.floor(T.current));
      L.dirty = false;
      if (L.playing) wake.current();
    };
    wake.current = () => { if (!raf && !disposed) raf = requestAnimationFrame(tick); };
    fit();
    return () => { disposed = true; cancelAnimationFrame(raf); ro.disconnect(); };
  }, [invalidate]);

  const toggle = useCallback(() => {
    audio.current!.unlock();
    if (!live.current.playing && T.current >= live.current.shown.duration - 0.05) seek(0);
    setPlaying(p => !p);
  }, [seek]);
  const step = useCallback((by: number) => {
    const d = live.current.shown, i = sceneAt(d, T.current);
    seek(by > 0 ? d.scenes[Math.min(d.scenes.length - 1, i + 1)].start : T.current - d.scenes[i].start > 1.5 ? d.scenes[i].start : d.scenes[Math.max(0, i - 1)].start);
  }, [seek]);
  // Space plays; the arrows go from scene to scene. Not while typing a comment.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target instanceof HTMLElement && e.target.closest('input, textarea, select, button, [contenteditable]'))) return;
      if (e.key === ' ') { e.preventDefault(); toggle(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [toggle, step]);

  const scrub = (e: ReactPointerEvent) => { const r = track.current!.getBoundingClientRect(); seek((e.clientX - r.left) / r.width * shown.duration); };
  const s = shown.scenes[index], heard = !!(program.voice.length || program.music.length || program.effects.length);

  return <section className="review-player" aria-label={tr('Video')}>
    <div ref={frame} className="review-frame" onClick={toggle}>
      <canvas ref={canvas} aria-label={tr('The video, scene {n}: {title}', { n: pad2(index + 1), title: s.title })} />
      <span className="review-tag">{tr('SC')} {pad2(index + 1)} · {s.short || s.title}</span>
    </div>
    <div className="review-controls">
      <button type="button" className="icon" aria-label={tr('Previous scene')} title={tr('Previous scene (←)')} onClick={() => step(-1)}><Icon d="M3 3h2v10H3zM13 3v10L6 8z" /></button>
      <button type="button" className="primary" aria-label={playing ? tr('Pause') : tr('Play')} onClick={toggle}><Icon d={playing ? 'M4 2.5h3v11H4zM9 2.5h3v11H9z' : 'M4 2.5v11L13.5 8z'} /></button>
      <button type="button" className="icon" aria-label={tr('Next scene')} title={tr('Next scene (→)')} onClick={() => step(1)}><Icon d="M11 3h2v10h-2zM3 3v10l7-5z" /></button>
      <span className="tc">{timecode(second)} / {timecode(shown.duration)}</span>
      <span className="spacer" />
      {lookDoc && <span className="review-views" role="radiogroup" aria-label={tr('Frame shows')}>
        <button type="button" role="radio" aria-checked={!inLook} onClick={() => setInLook(false)} title={tr('The plain sketch every look is drawn from')}>{tr('Sketch')}</button>
        <button type="button" role="radio" aria-checked={inLook} onClick={() => setInLook(true)} title={tr('The video in its look')}>2D</button>
      </span>}
      <button type="button" className="quiet" aria-pressed={sound} disabled={!heard} title={heard ? '' : tr('No voice-over or sound yet')} onClick={() => { audio.current!.unlock(); setSound(v => !v); }}>{sound && heard ? tr('Sound on') : tr('Sound off')}</button>
      <button type="button" className="icon" aria-label={tr('Full screen')} onClick={() => frame.current?.requestFullscreen().catch(() => undefined)}>
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M2 6V2h4M14 6V2h-4M2 10v4h4M14 10v4h-4" /></svg>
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
