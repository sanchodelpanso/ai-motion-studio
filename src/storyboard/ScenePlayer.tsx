// The Review page's player for one scene, in the 2D animatic: play it in its 2D look with the voice-over, scrub it,
// and comment on an area of a frame. A scene not drawn in the look yet shows only a button to render it. A comment is an edit note at that moment (the notes the
// timeline, Build's "Fix in 2D" and the 3D sequence read), its area and the objects in it written into its text as
// the Review page writes them; the scene's comments show as marks on the scrubber and, at their moment, their areas.
import { tr } from '../i18n/index.ts';
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { drawSketch, drawnInLook, SKETCH_FONTS, type FrameNode } from './sketches/index.ts';
import { durationOf, type EditNote, type Look2D, type StoryboardDoc, type StoryboardPatch } from './types.ts';
import { useUIState } from './ui-state.tsx';
import { api } from './scenes-api.ts';

type Box = [number, number, number, number];
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const seconds = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;

/** Resolves an image path or URL for rendering in <img> */
export function noteImageUrl(src: string): string {
  if (!src) return '';
  if (src.startsWith('http://') || src.startsWith('https://') || src.startsWith('data:') || src.startsWith('/')) {
    return src;
  }
  return `/scenes/${src}`;
}

/** A comment's area, read back from its text: [x, y, w, h] as fractions of the frame. */
export function noteArea(text: string): Box | null {
  const m = /\[Area: x (\d+)–(\d+)%, y (\d+)–(\d+)%/.exec(text);
  return m ? [+m[1] / 100, +m[3] / 100, (+m[2] - +m[1]) / 100, (+m[4] - +m[3]) / 100] : null;
}
/** A comment's words, without the area line the player adds. */
export const noteWords = (text: string) => text.replace(/\n?\[Area:[^\]]*\]\s*$/, '').trim();
/** The edit notes about a scene: those whose time overlaps it, in order. */
export const sceneNotes = (doc: StoryboardDoc, index: number) => {
  const s = doc.scenes[index];
  return (doc.sequence?.notes ?? []).filter(n => n.start < s.end && n.end > s.start).sort((a, b) => a.start - b.start || a.n - b.n);
};
/** Where a note stands: applied (by a run or by hand), not applied by the last run (with why), or open. */
export const noteState = (n: EditNote) => n.done ? 'done' : n.declined ? 'declined' : 'open';

const boxStyle = ([x, y, w, h]: Box): CSSProperties => ({ left: `${x * 100}%`, top: `${y * 100}%`, width: `${w * 100}%`, height: `${h * 100}%` });
const overlaps = ([ax, ay, aw, ah]: Box, [bx, by, bw, bh]: Box) => ax < bx + bw && bx < ax + aw && ay < by + bh && by < ay + ah;

export default function ScenePlayer({ doc, index, look, voiceSrc, onPatch, onCommented, seekTo, onRender, rendering, renderBlocked, beats, selectedBeat, onBeat }: {
  doc: StoryboardDoc; index: number; look: Look2D;
  /** The voice-over track, when it matches the narration: the scene's part of it plays with the scene. */
  voiceSrc: string | null;
  onPatch(patch: StoryboardPatch): unknown;
  /** A comment was added: its id. */
  onCommented?(id: string): void;
  /** A moment (seconds into the video) to pause on, asked from outside; k tells the same moment asked again. */
  seekTo?: { at: number; k: number } | null;
  /** Draw the scene in the look: what the frame offers while it has no drawing yet. */
  onRender(): void;
  /** It is being drawn now. */
  rendering: boolean;
  /** Why it cannot be drawn now (another run, or no engine). */
  renderBlocked?: string;
  /** The scene's beats, a lane under the controls: each from its time to the next one's; clicked, paused on it. */
  beats?: { at: number; label: string }[];
  selectedBeat?: number;
  onBeat?(k: number): void;
}) {
  const s = doc.scenes[index], d = durationOf(s);
  const canvas = useRef<HTMLCanvasElement>(null), player = useRef<HTMLDivElement>(null), audio = useRef<HTMLAudioElement | null>(null);
  const time = useRef(0);
  const [t, setT] = useState(0);
  // Paused until asked: a scene opened or picked waits on its first frame.
  const [playing, setPlaying] = useState(false);
  const [voiceOn, setVoiceOn] = useUIState(doc.id, 'scene-player-voice', true);
  const [commenting, setCommenting] = useState(false);
  const [marquee, setMarquee] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);
  const [writing, setWriting] = useState(false);
  const [text, setText] = useState('');
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imageError, setImageError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [objects, setObjects] = useState<FrameNode[]>([]);
  const [fonts, setFonts] = useState(0);
  const [full, setFull] = useState(false);
  const shown = useMemo(() => drawnInLook(doc, look), [doc, look]);
  const drawn = !!look.scenes[s.id];
  const notes = sceneNotes(doc, index).filter(n => !n.done);

  useEffect(() => { Promise.all(SKETCH_FONTS.map(f => document.fonts.load(f))).catch(() => undefined).then(() => setFonts(1)); }, []);
  useEffect(() => {
    const change = () => setFull(document.fullscreenElement === player.current);
    document.addEventListener('fullscreenchange', change);
    return () => document.removeEventListener('fullscreenchange', change);
  }, []);
  const cancelArea = () => {
    setMarquee(null);
    setWriting(false);
    setText('');
    setAttachedImage(null);
    setUploadingImage(false);
    setImageError('');
  };
  // Another scene starts from its beginning, with nothing selected.
  useEffect(() => { time.current = 0; setT(0); cancelArea(); }, [s.id]);

  // The voice-over: the whole track, kept at the scene's moment while it plays.
  useEffect(() => {
    if (!voiceSrc || !voiceOn) { audio.current?.pause(); audio.current = null; return; }
    const a = new Audio(voiceSrc);
    a.preload = 'auto';
    audio.current = a;
    return () => { a.pause(); if (audio.current === a) audio.current = null; };
  }, [voiceSrc, voiceOn]);
  const syncAudio = useCallback((play: boolean) => {
    const a = audio.current;
    if (!a) return;
    a.currentTime = s.start + time.current;
    if (play) a.play().catch(() => undefined); else a.pause();
  }, [s.start]);
  useEffect(() => { syncAudio(playing && drawn); }, [playing, voiceOn, voiceSrc, syncAudio, drawn]);

  const draw = useCallback((sec: number, tree?: FrameNode[]) => {
    const c = canvas.current?.getContext('2d');
    if (c) drawSketch(c, shown, index, sec / d, false, tree);
  }, [shown, index, d]);
  useEffect(() => {
    if (!drawn) { const c = canvas.current?.getContext('2d'); c?.clearRect(0, 0, c.canvas.width, c.canvas.height); return; }
    if (!playing) {
      // Paused while commenting: what the frame drew, to name what an area covers.
      const tree: FrameNode[] | undefined = commenting ? [] : undefined;
      draw(time.current, tree);
      if (tree) setObjects(tree);
      return;
    }
    let frame = 0, last = performance.now();
    const tick = (now: number) => {
      time.current += (now - last) / 1000;
      last = now;
      if (time.current >= d) { time.current %= d; syncAudio(true); }
      draw(time.current);
      setT(time.current);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, draw, d, commenting, fonts, syncAudio, drawn]);

  // A comment's moment, asked from its card: paused on it, its area drawn.
  useEffect(() => { if (seekTo && seekTo.at < s.end && seekTo.at >= s.start - 0.01) { setPlaying(false); seek(seekTo.at - s.start); } }, [seekTo?.k]);
  const seek = (sec: number) => { time.current = Math.max(0, Math.min(d - 0.01, sec)); setT(time.current); syncAudio(playing); if (!playing) draw(time.current); };
  const comment = (on: boolean) => { setCommenting(on); cancelArea(); if (on) setPlaying(false); };
  const uploadImageFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setImageError(tr('Use a PNG, JPEG, WebP or GIF image.'));
      return;
    }
    setUploadingImage(true);
    setImageError('');
    try {
      const ext = file.name && file.name.includes('.') ? '' : `.${file.type.split('/')[1] || 'png'}`;
      const safeFile = ext ? new File([file], `${file.name || 'image'}${ext}`, { type: file.type }) : file;
      const res = await api.uploadReference(safeFile);
      setAttachedImage(res.path);
    } catch (e) {
      setImageError((e as Error).message || tr('Failed to upload image.'));
    } finally {
      setUploadingImage(false);
    }
  };

  const handlePaste = async (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.type.startsWith('image/')) {
        e.preventDefault();
        const file = item.getAsFile();
        if (file) {
          if (!writing && commenting) {
            setMarquee({ x0: 0.1, y0: 0.1, x1: 0.9, y1: 0.9 });
            setWriting(true);
          }
          await uploadImageFile(file);
        }
        return;
      }
    }
  };

  const area: Box | null = marquee ? [Math.min(marquee.x0, marquee.x1), Math.min(marquee.y0, marquee.y1), Math.abs(marquee.x1 - marquee.x0), Math.abs(marquee.y1 - marquee.y0)] : null;
  const covered = area ? objects.filter(o => overlaps(o.bounds, area)) : [];
  const save = async () => {
    if (!area || (!text.trim() && !attachedImage)) return;
    const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, r2 = (v: number) => Math.round(v * 100) / 100;
    const [x, y, w, h] = area.map(v => Math.round(v * 100));
    const parts = covered.map(o => o.label ? `${o.type} "${o.label}"` : o.type).slice(0, 12);
    const content = text.trim() || tr('See attached image');
    const words = `${content}\n[Area: x ${x}–${x + w}%, y ${y}–${y + h}% of the frame${parts.length ? `; covers ${parts.join(', ')}` : ''}]`;
    const at = s.start + time.current;
    await onPatch({ notes: { add: [{ id, start: r2(at), end: r2(Math.min(s.end, at + 1)), text: words, ...(attachedImage && { image: attachedImage }), at: Date.now() }] } });
    cancelArea();
    setCommenting(false);
    onCommented?.(id);
  };
  const point = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: clamp((e.clientX - r.left) / r.width), y: clamp((e.clientY - r.top) / r.height) };
  };
  const beatAt = beats ? beats.reduce((k, b, i) => b.at <= t + 0.01 ? i : k, -1) : -1;
  // Comments whose moment this is: their areas, marked by how they stand.
  const now = s.start + t;
  const here = notes.flatMap(n => { const a = noteArea(n.text); return a && now >= n.start - 0.3 && now <= n.end + 0.3 ? [{ n, a }] : []; });

  return <div className={`player scene-player${full ? ' full' : ''}`} ref={player} tabIndex={0} role="region" aria-label={tr('Scene player')}
    onKeyDown={e => { if (e.key === ' ' && e.target === e.currentTarget) { e.preventDefault(); setPlaying(p => !p); } }}>
    <div className="frame-fit"><div className="frame" data-inspect={commenting || undefined} onPaste={commenting ? handlePaste : undefined}
      onPointerDown={e => {
        if (!commenting || writing) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        const p = point(e);
        setMarquee({ x0: p.x, y0: p.y, x1: p.x, y1: p.y });
      }}
      onPointerMove={e => {
        if (!commenting || writing || !marquee || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
        const p = point(e);
        setMarquee({ ...marquee, x1: p.x, y1: p.y });
      }}
      onPointerUp={e => {
        if (!commenting || !marquee || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
        e.currentTarget.releasePointerCapture(e.pointerId);
        if (Math.abs(marquee.x1 - marquee.x0) > 0.02 && Math.abs(marquee.y1 - marquee.y0) > 0.02) setWriting(true); else setMarquee(null);
      }}
      onClick={() => { if (!commenting && drawn) setPlaying(p => !p); }}>
      <canvas ref={canvas} width={1280} height={720} className="sketch" aria-label={tr('This scene, playing')} />
      <div className="frame-tag">{`${look.name}${look.library ? ` ${look.library.version}` : ''}`.toUpperCase()}</div>
      {!drawn && <div className="frame-render" onClick={e => e.stopPropagation()}>
        {rendering ? <p role="status"><span className="scene-spinner" /> {tr('Rendering scene')} {String(index + 1).padStart(2, '0')}…</p> : <>
          <button type="button" className="go" disabled={!!renderBlocked} title={renderBlocked} onClick={onRender}>{tr('Render scene')} {String(index + 1).padStart(2, '0')}</button>
          <p>{renderBlocked ?? `${tr('Draws it in')} ${look.name} · ${tr('one model call')}`}</p>
        </>}
      </div>}
      {here.map(({ n, a }) => <div key={n.id} className={`note-area ${noteState(n)}`} style={boxStyle(a)}><span>{tr('Note')} {n.n}</span></div>)}
      {commenting && !marquee && <div className="frame-tag sides">{tr('Drag over the frame to select an area')}</div>}
      {commenting && area && <div className="inspect-marquee" style={boxStyle(area)} />}
      {writing && area && <div className="inspect-dialog" role="dialog" aria-label={tr('Comment on this area')}
        onPointerDown={e => e.stopPropagation()}
        onClick={e => e.stopPropagation()}
        onPaste={handlePaste}
        onDragOver={e => e.preventDefault()}
        onDrop={e => {
          e.preventDefault();
          const file = e.dataTransfer.files?.[0];
          if (file && file.type.startsWith('image/')) void uploadImageFile(file);
        }}>
        <h3>{tr('Comment on this area')}</h3>
        <p className="hint">{tr('At')} {seconds(time.current)} {tr('of this scene')}{covered.length ? ` · ${tr('covers')} ${covered.map(o => o.label || o.type).slice(0, 6).join(', ')}` : ''}</p>
        <textarea autoFocus placeholder={tr('e.g. make the box red')} value={text} onChange={e => setText(e.target.value)} onKeyDown={e => {
          if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void save(); }
          if (e.key === 'Escape') cancelArea();
        }} />
        <div className="comment-attach-area">
          {uploadingImage ? (
            <div className="comment-attach-loading"><span className="scene-spinner" /> {tr('Uploading image…')}</div>
          ) : attachedImage ? (
            <div className="comment-attached-preview">
              <a href={noteImageUrl(attachedImage)} target="_blank" rel="noreferrer" title={tr('Open full image')}>
                <img src={noteImageUrl(attachedImage)} alt={tr('Attached reference')} />
              </a>
              <button type="button" className="comment-remove-attach" aria-label={tr('Remove image')} title={tr('Remove image')} onClick={() => setAttachedImage(null)}>×</button>
            </div>
          ) : (
            <div className="comment-attach-bar">
              <button type="button" className="quiet comment-attach-btn" onClick={() => fileInputRef.current?.click()} title={tr('Attach image from computer (or paste with Cmd+V / Ctrl+V)')}>
                <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M14 12V4a1 1 0 0 0-1-1H3a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1zM3 2h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm4.5 5.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zm5.5 4.5l-3.5-4.5-2.5 3-1.5-1.5L4 12h9z"/></svg>
                {tr('Attach image')}
              </button>
              <span className="comment-attach-tip">{tr('or paste (Ctrl/Cmd+V)')}</span>
            </div>
          )}
          <input ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={e => {
            const f = e.target.files?.[0];
            if (f) void uploadImageFile(f);
            e.target.value = '';
          }} />
          {imageError && <p className="error comment-attach-error">{imageError}</p>}
        </div>
        <div className="inspect-actions">
          <button className="quiet" onClick={cancelArea}>{tr('Cancel')}</button>
          <button className="go" disabled={(!text.trim() && !attachedImage) || uploadingImage} onClick={save}>{tr('Add comment')}</button>
        </div>
      </div>}
    </div></div>
    <div className="controls">
      <button className="primary" disabled={!drawn} aria-label={playing ? tr('Pause') : tr('Play')} onClick={() => setPlaying(p => !p)}>
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" fill="currentColor">{playing ? <path d="M3 2h3v10H3zM8 2h3v10H8z" /> : <path d="M3 1.5v11l9-5.5z" />}</svg>
      </button>
      <span className="tc">{seconds(t)} / {seconds(d)}</span>
      <div className="scene-scrub">
        <input type="range" min={0} max={d} step={0.01} value={t} disabled={!drawn} aria-label={tr('Time in this scene')} onChange={e => { setPlaying(false); seek(Number(e.target.value)); }} />
        {notes.map(n => <button key={n.id} type="button" className={`scrub-note ${noteState(n)}`} style={{ left: `${clamp((n.start - s.start) / d) * 100}%` }}
          title={`${tr('Note')} ${n.n}: ${noteWords(n.text)}`} aria-label={`${tr('Note')} ${n.n}`} onClick={() => { setPlaying(false); seek(n.start - s.start); }} />)}
      </div>
      <button className="icon" aria-pressed={voiceOn && !!voiceSrc} disabled={!voiceSrc} onClick={() => setVoiceOn(!voiceOn)}
        title={voiceSrc ? tr('Voice-over') : tr('No voice-over that matches the narration: generate it in Voice-over')} aria-label={tr('Voice-over')}>
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"><path d="M2 6h2.5L8 3v10L4.5 10H2Z" />{voiceOn && voiceSrc ? <path d="M10.5 5.5a3.5 3.5 0 0 1 0 5M12.5 3.5a6.3 6.3 0 0 1 0 9" /> : <path d="m10.5 6 4 4m0-4-4 4" />}</svg>
      </button>
      <button className="icon" aria-pressed={commenting} disabled={!drawn} onClick={() => comment(!commenting)} title={tr('Comment on an area of the frame')} aria-label={tr('Comment on an area')}>
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2 1.6"><rect x="2" y="2.5" width="12" height="9" rx="1" /></svg>
      </button>
      <button className="icon" aria-pressed={full} title={full ? tr('Exit full screen') : tr('Full screen')} aria-label={full ? tr('Exit full screen') : tr('Full screen')}
        onClick={() => { if (document.fullscreenElement) void document.exitFullscreen(); else void player.current?.requestFullscreen(); }}>
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6">{full ? <path d="M6 2v4H2M10 2v4h4M6 14v-4H2M10 14v-4h4" /> : <path d="M2 6V2h4M14 6V2h-4M2 10v4h4M14 10v4h-4" />}</svg>
      </button>
    </div>
    {!!beats?.length && drawn && <div className="beat-lane" role="group" aria-label={tr('Beats')}>
      {beats.map((b, k) => {
        const end = beats[k + 1]?.at ?? d;
        return <button key={k} type="button" className={`beat${k === beatAt ? ' now' : ''}${k === selectedBeat ? ' on' : ''}`} style={{ flexGrow: Math.max(0.4, end - b.at) }}
          title={`${b.at.toFixed(1)} s · ${b.label}`} onClick={() => { setPlaying(false); seek(b.at + 0.05); onBeat?.(k); }}>
          <span className="beat-n">{String(k + 1).padStart(2, '0')}</span><span className="beat-label">{b.label}</span>
        </button>;
      })}
    </div>}
  </div>;
}
