// The Review page's player for one scene, in the 2D animatic: play it in its 2D look with the voice-over, scrub it,
// and comment on an area of a frame. A scene not drawn in the look yet plays its plan instead, beat by beat with the
// voice-over, under a button to render it, so the video plays through it. A comment is an edit note at that moment (the notes the
// timeline, Build's "Fix in 2D" and the 3D sequence read), its area and the objects in it written into its text as
// the Review page writes them; the scene's comments show as marks on the scrubber and, at their moment, their areas.
import { tr } from '../i18n/index.ts';
import { Copy, ImagePlus, Maximize, Minimize, Pause, Play, SquareDashed, Volume2, VolumeX, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { drawSketch, drawnInLook, videoInLook, SKETCH_FONTS, type FrameNode } from './sketches/index.ts';
import { beatsOf, durationOf, isPause, visualLine, type EditNote, type Look2D, type StoryScene, type StoryboardDoc, type StoryboardPatch } from './types.ts';
import { Colored } from './Sections.tsx';
import { useUIState } from './ui-state.tsx';
import { api } from './dev-server.ts';
import { stillsApi } from './api.ts';
import { stillAt } from './StillsPanel.tsx';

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

/** How far a comment on a cut reaches either side of it, in seconds. */
const CUT_SIDE = 0.5;

export default function ScenePlayer({ doc, index, look, voiceSrc, onPatch, onCommented, seekTo, onRender, rendering, renderBlocked, beats, selectedBeat, onBeat, rail, aside, onEnd }: {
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
  /** Shown beside the frame only, so the controls and beats below keep the player's full width; hidden in full screen, but kept mounted. */
  rail?: ReactNode;
  /** A panel on the frame's other side, likewise above the controls and beats. */
  aside?: ReactNode;
  /** The scene's beats, a lane under the controls: each from its time to the next one's; clicked, paused on it. */
  beats?: { at: number; label: string }[];
  selectedBeat?: number;
  onBeat?(k: number): void;
  /** At the scene's end while playing: true when the next scene is taken up, which this player goes on playing; false
   *  pauses it on the last frame. Left out, the scene loops. */
  onEnd?(): boolean;
}) {
  const s = doc.scenes[index], d = durationOf(s);
  const canvas = useRef<HTMLCanvasElement>(null), player = useRef<HTMLDivElement>(null), audio = useRef<HTMLAudioElement | null>(null);
  const time = useRef(0);
  const ended = useRef(onEnd);
  ended.current = onEnd;
  const [t, setT] = useState(0);
  // Paused until asked: a scene opened or picked waits on its first frame.
  const [playing, setPlaying] = useState(false);
  const [voiceOn, setVoiceOn] = useUIState(doc.id, 'scene-player-voice', true);
  const [commenting, setCommenting] = useState(false);
  const [marquee, setMarquee] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);
  const [writing, setWriting] = useState(false);
  const [text, setText] = useState('');
  /** The comment is about the cut into the next scene: it spans it, so applying it connects the next scene to this one. */
  const [onCut, setOnCut] = useState(false);
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imageError, setImageError] = useState('');
  /** What copying the selected area did, shown for a moment. */
  const [copied, setCopied] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [objects, setObjects] = useState<FrameNode[]>([]);
  const [fonts, setFonts] = useState(0);
  const [full, setFull] = useState(false);
  // As the video plays it, so the cut in from a scene in another look shows that look.
  const shown = useMemo(() => videoInLook(doc) ?? drawnInLook(doc, look), [doc, look]);
  const drawn = !!look.scenes[s.id];
  // Not drawn yet, a scene with a still the chat drew shows it: the drawing run draws the scene close to it.
  const still = !drawn && (doc.stills?.scenes[s.id]?.writer === 'chat' || look.fromStills) ? stillAt(doc, s, t) : undefined;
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
    setOnCut(false);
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
  useEffect(() => { syncAudio(playing); }, [playing, voiceOn, voiceSrc, syncAudio]);

  // A scene not drawn has no picture: its clock still runs, for its plan and the voice-over.
  const draw = useCallback((sec: number, tree?: FrameNode[]) => {
    const c = canvas.current?.getContext('2d');
    if (c && drawn) drawSketch(c, shown, index, sec / d, false, tree);
  }, [shown, index, d, drawn]);
  useEffect(() => {
    if (!drawn) { const c = canvas.current?.getContext('2d'); c?.clearRect(0, 0, c.canvas.width, c.canvas.height); }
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
      if (time.current >= d) {
        if (ended.current) {
          // On into the next scene, which starts this player again from its beginning; or the video's end.
          if (!ended.current()) { time.current = d - 0.01; draw(time.current); setT(time.current); setPlaying(false); }
          return;
        }
        time.current %= d; syncAudio(true);
      }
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
    const at = s.start + time.current, next = doc.scenes[index + 1];
    // On the cut: half a second either side of it, too little of this scene to redraw it, so the next one is connected.
    const [start, end] = onCut && next ? [Math.max(s.start, s.end - CUT_SIDE), Math.min(next.end, s.end + CUT_SIDE)] : [at, Math.min(s.end, at + 1)];
    await onPatch({ notes: { add: [{ id, start: r2(start), end: r2(end), text: words, ...(attachedImage && { image: attachedImage }), at: Date.now() }] } });
    cancelArea();
    setCommenting(false);
    onCommented?.(id);
  };
  /**
   * The area selected as the chat takes it: the frame with the area outlined, the area up close, and a reference to the
   * scene, its moment and the area (what the frame drew there) with the words written. Null when nothing is selected.
   */
  const areaShot = () => {
    const c = canvas.current;
    if (!area || !c) return null;
    const [x, y, w, h] = area, W = c.width, H = c.height;
    const whole = document.createElement('canvas');
    whole.width = W; whole.height = H;
    const g = whole.getContext('2d')!;
    g.drawImage(c, 0, 0);
    g.strokeStyle = '#00b8d9'; g.lineWidth = Math.max(3, W / 320);
    g.strokeRect(x * W, y * H, w * W, h * H);
    const k = Math.min(2, 1200 / Math.max(w * W, h * H, 1)), crop = document.createElement('canvas');
    crop.width = Math.max(1, Math.round(w * W * k)); crop.height = Math.max(1, Math.round(h * H * k));
    crop.getContext('2d')!.drawImage(c, x * W, y * H, w * W, h * H, 0, 0, crop.width, crop.height);
    const at = time.current.toFixed(1), [px, py, pw, ph] = area.map(v => Math.round(v * 100));
    const parts = covered.map(o => o.label ? `${o.type} "${o.label}"` : o.type).slice(0, 8);
    const name = `${String(index + 1).padStart(2, '0')} ${s.short || s.title} at ${at} s`;
    const ref = `@board:${doc.id}/${s.id} at ${at} s in ${look.name}, the area x ${px}–${px + pw}%, y ${py}–${py + ph}% of the frame${parts.length ? ` (it covers ${parts.join(', ')})` : ''}:${text.trim() ? ` ${text.trim()}` : ''}`;
    return { whole, crop, name, ref };
  };
  /**
   * The area copied, to paste in any chat (another storyboard's): one picture, the outlined frame with the close-up
   * beside it, and the reference as text with it. Pasted into a chat, the picture is attached and the text written.
   */
  const copyArea = async () => {
    const shot = areaShot();
    if (!shot) return;
    const gap = 16, ch = shot.whole.height, cw = Math.round(shot.crop.width * ch / shot.crop.height), both = document.createElement('canvas');
    both.width = shot.whole.width + gap + cw; both.height = ch;
    const g = both.getContext('2d')!;
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, both.width, both.height);
    g.drawImage(shot.whole, 0, 0);
    g.drawImage(shot.crop, shot.whole.width + gap, 0, cw, ch);
    const png = new Promise<Blob>((ok, no) => both.toBlob(b => (b ? ok(b) : no(new Error('The frame could not be copied.'))), 'image/png'));
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': png, 'text/plain': new Blob([shot.ref], { type: 'text/plain' }) })]);
      setCopied(tr('Copied: paste it into any chat'));
    } catch {
      // Without picture copying, the reference alone.
      try { await navigator.clipboard.writeText(shot.ref); setCopied(tr('Copied the reference only: this browser would not copy the picture')); }
      catch (e) { setCopied((e as Error).message); }
    }
    setTimeout(() => setCopied(''), 2500);
  };
  const point = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: clamp((e.clientX - r.left) / r.width), y: clamp((e.clientY - r.top) / r.height) };
  };
  // Space plays and pauses the player in view wherever the focus is, but where text is typed: before a focused button
  // can take it as a click.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== ' ' || e.metaKey || e.ctrlKey || e.altKey) return;
      if (typing(e.target) || !player.current?.checkVisibility()) return;
      e.preventDefault();
      e.stopPropagation();
      if (!e.repeat) setPlaying(p => !p);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);
  const beatAt = beats ? beats.reduce((k, b, i) => b.at <= t + 0.01 ? i : k, -1) : -1;
  // Comments whose moment this is: their areas, marked by how they stand.
  const now = s.start + t;
  const here = notes.flatMap(n => { const a = noteArea(n.text); return a && now >= n.start - 0.3 && now <= n.end + 0.3 ? [{ n, a }] : []; });

  return <div className={`player scene-player${full ? ' full' : ''}`} ref={player} role="region" aria-label={tr('Scene player')}
>
    <div className="frame-row">{rail}<div className="frame-fit"><div className="frame" data-inspect={commenting || undefined} onPaste={commenting ? handlePaste : undefined}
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
      {!drawn && <div className={`frame-render frame-plan${still ? ' frame-still' : ''}`} onClick={e => e.stopPropagation()}>
        {still ? <img src={stillsApi.url(doc.id, still.file)} alt={`${tr('Still of scene')} ${String(index + 1).padStart(2, '0')}`} /> : <PlanCard scene={s} t={t} />}
        <div className="frame-plan-render">
          {rendering ? <p role="status"><span className="scene-spinner" /> {tr('Rendering scene')} {String(index + 1).padStart(2, '0')}…</p> : <>
            <button type="button" className="go" disabled={!!renderBlocked} title={renderBlocked} onClick={onRender}>{tr('Render scene')} {String(index + 1).padStart(2, '0')}</button>
            <p>{renderBlocked ?? `${tr('Draws it in')} ${look.name}${still ? ` ${tr('close to this still')}` : ''} · ${tr('one model call')}`}</p>
          </>}
        </div>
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
        {doc.scenes[index + 1] && <label className="comment-on-cut" title={tr('The comment spans the cut: applying it rewrites how the next scene opens from this one, and redraws neither scene')}>
          <input type="checkbox" checked={onCut} onChange={e => setOnCut(e.target.checked)} /> {tr('About the cut into the next scene')}
        </label>}
        <div className="comment-attach-area">
          {uploadingImage ? (
            <div className="comment-attach-loading"><span className="scene-spinner" /> {tr('Uploading image…')}</div>
          ) : attachedImage ? (
            <div className="comment-attached-preview">
              <a href={noteImageUrl(attachedImage)} target="_blank" rel="noreferrer" title={tr('Open full image')}>
                <img src={noteImageUrl(attachedImage)} alt={tr('Attached reference')} />
              </a>
              <button type="button" className="comment-remove-attach" aria-label={tr('Remove image')} title={tr('Remove image')} onClick={() => setAttachedImage(null)}><X className="glyph" /></button>
            </div>
          ) : (
            <div className="comment-attach-bar">
              <button type="button" className="quiet comment-attach-btn" onClick={() => fileInputRef.current?.click()} title={tr('Attach image from computer (or paste with Cmd+V / Ctrl+V)')}>
                <ImagePlus />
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
          {copied && <span className="hint" role="status">{copied}</span>}
          <button className="quiet" disabled={uploadingImage} onClick={() => void copyArea()} title={tr('Copy this area (the frame with it outlined, the area up close, and its reference) to paste into another storyboard\'s chat')}>
            <Copy className="glyph" /> {tr('Copy')}</button>
          <button className="go" disabled={(!text.trim() && !attachedImage) || uploadingImage} onClick={save}>{tr('Add comment')}</button>
        </div>
      </div>}
    </div></div>{aside}</div>
    <div className="controls">
      <button className="primary" aria-label={playing ? tr('Pause') : tr('Play')} onClick={() => setPlaying(p => !p)}>
        {playing ? <Pause className="filled" /> : <Play className="filled" />}
      </button>
      <span className="tc">{seconds(t)} / {seconds(d)}</span>
      <div className="scene-scrub">
        <input type="range" min={0} max={d} step={0.01} value={t} aria-label={tr('Time in this scene')} onChange={e => { setPlaying(false); seek(Number(e.target.value)); }} />
        {notes.map(n => <button key={n.id} type="button" className={`scrub-note ${noteState(n)}`} style={{ left: `${clamp((n.start - s.start) / d) * 100}%` }}
          title={`${tr('Note')} ${n.n}: ${noteWords(n.text)}`} aria-label={`${tr('Note')} ${n.n}`} onClick={() => { setPlaying(false); seek(n.start - s.start); }} />)}
      </div>
      <button className="icon" aria-pressed={voiceOn && !!voiceSrc} disabled={!voiceSrc} onClick={() => setVoiceOn(!voiceOn)}
        title={voiceSrc ? tr('Voice-over') : tr('No voice-over that matches the narration: generate it in Voice-over')} aria-label={tr('Voice-over')}>
        {voiceOn && voiceSrc ? <Volume2 /> : <VolumeX />}
      </button>
      <button className="icon" aria-pressed={commenting} disabled={!drawn} onClick={() => comment(!commenting)} title={tr('Select an area of the frame and comment on it: its card then copies a reference to paste in the chat')} aria-label={tr('Comment on an area')}>
        <SquareDashed />
      </button>
      <button className="icon" aria-pressed={full} title={full ? tr('Exit full screen') : tr('Full screen')} aria-label={full ? tr('Exit full screen') : tr('Full screen')}
        onClick={() => { if (document.fullscreenElement) void document.exitFullscreen(); else void player.current?.requestFullscreen(); }}>
        {full ? <Minimize /> : <Maximize />}
      </button>
    </div>
    {!!beats?.length && <div className="beat-lane" role="group" aria-label={tr('Beats')}>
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

/**
 * A scene not drawn yet, as the plan has it, in its frame: the beat at this moment and what is said then, then what the
 * scene is for, what viewers see, the words on screen and what any picture of it must keep.
 */
function PlanCard({ scene, t }: { scene: StoryScene; t: number }) {
  const cues = beatsOf(scene), k = cues.reduce((k, [at], i) => at <= t + 0.01 ? i : k, -1), cue = cues[k];
  // What is said now: the part the voice is measured to be in, else the one the beat lands with.
  const part = scene.voiceTiming?.parts.find(p => t >= p.start && t < p.end)?.id ?? cue?.[2]?.part;
  const said = scene.narration.find(n => n.id === part);
  const sees = scene.visuals.map(v => visualLine(v).text).filter(Boolean);
  const list = (items: string[]) => <ul>{items.map((v, i) => <li key={i}><Colored text={v} /></li>)}</ul>;
  return <div className="frame-plan-card">
    <p className="frame-plan-tag">{tr('Not rendered yet')} · {cue ? `${tr('Beat')} ${String(k + 1).padStart(2, '0')} ${tr('of')} ${cues.length}` : tr('The plan')}</p>
    <h3>{cue?.[1] ?? scene.title}</h3>
    {said && <p className="frame-plan-say">{isPause(said) ? <em>{tr('Pause')}: {said.pause}</em> : `“${said.say}”`}</p>}
    <div className="frame-plan-grid">
      {scene.purpose && <section><h4>{tr('What the scene is for')}</h4><p>{scene.purpose}</p></section>}
      {!!sees.length && <section><h4>{tr('What viewers see')}</h4>{list(sees)}</section>}
      {!!scene.onScreen.length && <section><h4>{tr('On-screen text')}</h4>{list(scene.onScreen)}</section>}
      {!!scene.keep?.length && <section><h4>{tr('Must preserve')}</h4>{list(scene.keep)}</section>}
    </div>
  </div>;
}

/** Where a key types rather than commands: a text field, a select or editable text (not a slider or a checkbox). */
export const typing = (target: EventTarget | null) => target instanceof HTMLElement
  && (!!target.closest('textarea, select, input:not([type="range"], [type="checkbox"], [type="radio"], [type="button"], [type="submit"], [type="color"], [type="file"])') || target.isContentEditable);
