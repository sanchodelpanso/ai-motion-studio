import { tr } from '../i18n/index.ts';
import { voiceTrackMatches } from './voice-timing.ts';
import AnimaticReview from './AnimaticReview.tsx';
import { Disclosure, readUI, writeUI, useUIState } from './ui-state.tsx';
import { isPlanAccepted } from './edit.ts';
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { compile, sample, type Compiled, type SceneDoc } from '../engine/index.ts';
import { SceneRenderer } from '../render/SceneRenderer.ts';
import { voiceUrl } from '../voice/api.ts';
import { SoundPlayer, useSoundStatus, type SoundKind } from '../sound/state.ts';
import { SceneStrip, Tabs, WORKSPACES, type Workspace } from './Navigation.tsx';
import AnimaticPanel, { sketchSceneStatuses, useSketch } from './AnimaticPanel.tsx';
import { Look2DTries, LookProduction, lookSceneStatuses, useLook2D } from './Look2D.tsx';
import ExportPanel from './ExportPanel.tsx';
import ThumbnailPanel from './ThumbnailPanel.tsx';
import TagExplorer from './TagExplorer.tsx';
import FinalReview from './FinalReview.tsx';
import LookTestPanel from './LookTestPanel.tsx';
import LibraryLooks from './LibraryLooks.tsx';
import PlanPanel from './PlanPanel.tsx';
import RefStrip from './RefStrip.tsx';
import SequencePanel from './SequencePanel.tsx';
import ShotPanel from './ShotPanel.tsx';
import VoicePanel from './VoicePanel.tsx';
import SoundPanel from './SoundPanel.tsx';
import { VoicePlayer, useVoiceStatus } from './voice-state.ts';
import { SKETCH_FONTS, drawGuides, drawSketch, drawnInLook, type FrameNode } from './sketches/index.ts';
import { contentHash } from './mock-plan.ts';
import { activeTake, chapterEnd, chapterStart, durationOf, isPause, narrationParts, pad2, pauseSeconds, sceneAt, shotName, takeUrl, timecode, wordCount, type NarrationItem, type StoryboardDoc, type StoryboardPatch } from './types.ts';

/** What the frame shows: the 2D animatic, the 3D shot, or both split by a wipe. */
type View = 'sketch' | 'look' | '3d' | 'compare';
const VIEW_KEY = 'cs-motion.storyboard.view';
/** The workspaces that act on one scene, and so show the scene strip above them. */
const STRIP_WORKSPACES = new Set<Workspace>(['review', 'plan', 'sketch', 'animatic', 'sequence', 'voice', 'sound']);
const TRACKS_KEY = 'cs-motion.storyboard.tracks';
/** The audio tracks the preview can play, each on or off. */
type AudioTrack = 'voice' | SoundKind;
const AUDIO_TRACKS: { id: AudioTrack; label: string }[] = [{ id: 'voice', label: tr('Voice-over') }, { id: 'music', label: tr('Music') }, { id: 'effects', label: tr('Effects') }];
const VIEWS: { id: View; label: string; title: string }[] = [
  { id: 'sketch', label: tr('Sketch'), title: 'The sketch: the mock every look is drawn from' },
  { id: 'look', label: '2D', title: 'The 2D in the look it is produced in; scenes not drawn in it yet play their sketch' },
  { id: '3d', label: '3D', title: 'The built 3D shot, where there is one' },
  { id: 'compare', label: tr('Compare'), title: '2D on the left, 3D on the right: drag the divider' },
];
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Which audio tracks the preview plays: a dropdown of checkboxes, one to a track. */
function TrackMenu({ tracks, on, onChange }: { tracks: { id: AudioTrack; label: string; has: boolean; why: string }[]; on: AudioTrack[]; onChange(next: AudioTrack[]): void }) {
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const away = (e: PointerEvent) => { if (menu.current?.open && !menu.current.contains(e.target as Node)) menu.current.open = false; };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, []);
  const playing = tracks.filter(t => t.has && on.includes(t.id));
  return <details className="track-menu" ref={menu} onKeyDown={e => { if (e.key === 'Escape' && menu.current) menu.current.open = false; }}>
    <summary title={tr('Audio tracks to play with the preview')}>{tr('Audio')}: {playing.length ? playing.map(t => t.label).join(', ') : tr('off')}</summary>
    <div className="track-menu-list" role="group" aria-label={tr('Audio tracks to play')}>
      {tracks.map(t => <label key={t.id} className={t.has ? '' : 'off'} title={t.why}>
        <input type="checkbox" checked={t.has && on.includes(t.id)} disabled={!t.has} onChange={e => onChange(e.target.checked ? [...on, t.id] : on.filter(x => x !== t.id))} />
        <span>{t.label}</span>{!t.has && <small>{t.why}</small>}
      </label>)}
    </div>
  </details>;
}
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const Play = ({ playing }: { playing: boolean }) => <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">{playing ? <path d="M4 2.5h3v11H4zM9 2.5h3v11H9z" fill="currentColor" /> : <path d="M4 2.5v11L13.5 8z" fill="currentColor" />}</svg>;

interface Props {
  doc: StoryboardDoc;
  /** The shots that are built, by scene file name. */
  shots: Record<string, SceneDoc>;
  onPatch(patch: StoryboardPatch): Promise<void>;
  onRefresh(): void;
}

export default function Board({ doc, shots, onPatch, onRefresh }: Props) {
  const [workspace, setWorkspace] = useUIState<Workspace>(doc.id, 'workspace', 'review', v => WORKSPACES.some(w => w.id === v));
  const brief = useRef<HTMLDialogElement>(null);
  const workspaceTop = useRef<HTMLDivElement>(null);
  const openWorkspace = (next: Workspace) => {
    setWorkspace(next);
    if (next !== 'review') setPlaying(false);
    const top = workspaceTop.current?.getBoundingClientRect().top ?? 0;
    if (top < 104) workspaceTop.current?.scrollIntoView({ block: 'start' });
  };
  const T = useRef(readUI(doc.id, 'playhead', doc.start ?? 0, v => Number.isFinite(v) && v >= 0 && v < doc.duration));
  const [index, setIndex] = useState(() => sceneAt(doc, T.current));
  const [part, setPart] = useState(0);
  const [second, setSecond] = useState(0);
  const [playing, setPlaying] = useState(false);
  // Loop, speed and guides go to the editor tab still to come; until then review plays at normal speed, straight on.
  const loop: boolean = false, speed: number = 1, guides: boolean = false;
  const [view, setView] = useState<View>(() => { try { return (localStorage.getItem(VIEW_KEY) as View) || 'sketch'; } catch { return 'sketch'; } });
  const [wipe, setWipe] = useUIState(doc.id, 'wipe', 0.5, v => Number.isFinite(v) && v >= 0.02 && v <= 0.98);
  const [notes, setNotes] = useState(doc.look?.notes ?? '');
  const [notesFocused, setNotesFocused] = useState(false);
  const [tracksOn, setTracksOn] = useState<AudioTrack[]>(() => {
    try { const v = JSON.parse(localStorage.getItem(TRACKS_KEY) ?? 'null'); if (Array.isArray(v)) return v.filter(t => AUDIO_TRACKS.some(a => a.id === t)); } catch { /* the default */ }
    return AUDIO_TRACKS.map(a => a.id);
  });
  const voiceOn = tracksOn.includes('voice');
  const soundOn = useMemo(() => new Set(tracksOn.filter((t): t is SoundKind => t !== 'voice')), [tracksOn]);
  const setVoiceOn = (on: boolean) => setTracksOn(t => on ? [...new Set([...t, 'voice' as const])] : t.filter(x => x !== 'voice'));
  // An edit note being marked: its in point, then its out point once there is one.
  const [selectedNote, setSelectedNote] = useState<string | null>(null);
  const voice = useVoiceStatus(doc.id);
  const sound = useSoundStatus(doc.id);
  const sketch = useSketch(doc.id, doc.review?.revision ?? 0);
  const sketchStatuses = useMemo(() => sketchSceneStatuses(doc, sketch), [doc, sketch.job, sketch.last]);
  const look2d = useLook2D(doc.id, doc.looks2d);
  const lookStatuses = useMemo(() => lookSceneStatuses(doc, look2d), [doc, look2d.job]);
  const [selectArea, setSelectArea] = useState(false);
  const [marquee, setMarquee] = useState<{ x0: number, y0: number, x1: number, y1: number } | null>(null);
  const [showAreaDialog, setShowAreaDialog] = useState(false);
  const [areaText, setAreaText] = useState('');
  const [frameObjects, setFrameObjects] = useState<FrameNode[]>([]);
  const [hoverObject, setHoverObject] = useState<FrameNode | null>(null);
  // The 2D in the look it is produced in, drawn over the mock: what the Look view plays.
  const produced = doc.looks2d?.find(l => l.id === doc.look2d);
  const lookDoc = useMemo(() => produced ? drawnInLook(doc, produced) : null, [doc, produced]);
  const player = useRef<VoicePlayer | null>(null);
  player.current ??= new VoicePlayer();
  const soundPlayer = useRef<SoundPlayer | null>(null);
  soundPlayer.current ??= new SoundPlayer();
  const frame = useRef<HTMLDivElement>(null);
  const sketchCanvas = useRef<HTMLCanvasElement>(null);
  const glCanvas = useRef<HTMLCanvasElement>(null);
  const takeVideo = useRef<HTMLVideoElement>(null);
  const guideCanvas = useRef<HTMLCanvasElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const playhead = useRef<HTMLDivElement>(null);

  const compiled = useMemo(() => doc.scenes.map((_, i) => {
    const scene = shots[shotName(doc, i)];
    try { return scene ? compile(scene) : null; } catch { return null; }
  }), [doc, shots]);
  const parts = useMemo(() => doc.scenes.map(narrationParts), [doc]);
  // A shot rendered in Blender plays as video, in place of its CS Motion scene unless the shot says otherwise.
  const takes = useMemo(() => doc.scenes.map(s => activeTake(s.shot)), [doc]);
  const names = useMemo(() => doc.scenes.map((_, i) => shotName(doc, i)), [doc]);

  // The loop reads the latest of everything through this, so it never has to restart.
  const live = useRef({ doc, lookDoc, compiled, takes, names, parts, playing, loop, speed, guides, view, voiceOn, soundOn, selectArea, treeKey: '', dirty: true });
  live.current = { ...live.current, doc, lookDoc, compiled, takes, names, parts, playing, loop, speed, guides, view, voiceOn, soundOn, selectArea };
  // Frames are drawn on demand: a change marks the frame dirty and wakes the loop, which keeps running only
  // while the storyboard plays. A paused page costs nothing, 3D shot and finish included.
  const wake = useRef<() => void>(() => undefined);
  const invalidate = useCallback(() => { live.current.dirty = true; wake.current(); }, []);
  useEffect(invalidate, [doc, lookDoc, compiled, takes, guides, view, playing, voiceOn, soundOn, invalidate]);
  useEffect(() => { try { localStorage.setItem(VIEW_KEY, view); } catch { /* a convenience */ } }, [view]);
  useEffect(() => { try { localStorage.setItem(TRACKS_KEY, JSON.stringify(tracksOn)); } catch { /* a convenience */ } }, [tracksOn]);

  // The voice-over plays along with the storyboard once it has been spoken; a new take replaces it.
  const manifest = voice.status?.manifest;
  const voiceBuild = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (manifest?.built && voiceBuild.current !== manifest.built) { voiceBuild.current = manifest.built; onRefresh(); }
  }, [manifest?.built, onRefresh]);
  const trackUrl = manifest?.track && voiceTrackMatches(doc, manifest, { settings: false }) ? voiceUrl(doc.id, manifest.track, manifest.built) : null;
  useEffect(() => {
    player.current!.load(voiceOn ? trackUrl : null).then(invalidate, () => undefined);
  }, [trackUrl, voiceOn, invalidate]);
  useEffect(() => () => player.current?.dispose(), []);
  const soundManifest = sound.status?.manifest;
  const soundBuild = soundManifest?.built;
  const [soundHas, setSoundHas] = useState<SoundKind[]>([]);
  useEffect(() => {
    setSoundHas([]);
    soundPlayer.current!.load(doc, soundManifest).then(() => { setSoundHas((['music', 'effects'] as const).filter(k => soundPlayer.current!.has(k))); invalidate(); }, () => setSoundHas([]));
  }, [doc, soundBuild, invalidate]);
  useEffect(() => () => soundPlayer.current?.dispose(), []);
  useEffect(() => { if (!notesFocused) setNotes(doc.look?.notes ?? ''); }, [doc.look?.notes, notesFocused]);

  useEffect(() => {
    const save = () => writeUI(doc.id, 'playhead', T.current);
    window.addEventListener('pagehide', save);
    const timer = window.setInterval(save, 1000);
    return () => { save(); clearInterval(timer); window.removeEventListener('pagehide', save); };
  }, [doc.id]);

  const seek = useCallback((t: number) => { T.current = clamp(t, 0, live.current.doc.duration - 0.001); invalidate(); }, [invalidate]);

  useEffect(() => {
    const sketch = sketchCanvas.current!.getContext('2d')!, overlay = guideCanvas.current!.getContext('2d')!;
    const renderer = new SceneRenderer(glCanvas.current!);
    let loaded: Compiled | null = null, raf = 0, last = 0, disposed = false;
    wake.current = () => { if (!raf && !disposed) raf = requestAnimationFrame(tick); };
    const fit = () => {
      if (disposed || !frame.current) return;
      const r = frame.current.getBoundingClientRect();
      if (!r.width) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.round(r.width * dpr), h = Math.round(w * 9 / 16);
      for (const canvas of [sketchCanvas.current!, guideCanvas.current!]) if (canvas.width !== w) { canvas.width = w; canvas.height = h; }
      renderer.setSize(Math.round(r.width), Math.round(r.width * 9 / 16), dpr);
      live.current.dirty = true;
      wake.current();
    };
    const ro = new ResizeObserver(fit);
    ro.observe(frame.current!);
    const tick = (now: number) => {
      raf = 0;
      const L = live.current, d = L.doc;
      // Time only runs between frames of one playback, never across an idle gap.
      const dt = L.playing && last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = L.playing ? now : 0;
      if (!L.dirty && !L.playing) return;
      if (L.playing) {
        const s = d.scenes[sceneAt(d, T.current)];
        T.current += dt * L.speed;
        if (L.loop) { if (T.current >= s.end) T.current = s.start + ((T.current - s.end) % durationOf(s)); }
        else if (T.current >= d.duration) { T.current = d.duration - 0.001; setPlaying(false); }
        L.dirty = true;
      }
      player.current!.sync(T.current, L.playing && L.voiceOn, L.speed);
      soundPlayer.current!.sync(T.current, L.playing ? L.soundOn : new Set(), L.speed);
      const i = sceneAt(d, T.current), s = d.scenes[i], local = T.current - s.start, f = local / durationOf(s), c = L.compiled[i];
      // The Look view without a look chosen is the mock; 3D and Compare show what is built in 3D.
      const view = L.view === 'look' && !L.lookDoc ? 'sketch' : L.view, wants3d = view === '3d' || view === 'compare';
      const take = wants3d ? L.takes[i] : null;
      const show3d = wants3d && !!c && !take;
      const video = takeVideo.current!;
      if (take) {
        // The video keeps its own clock while it plays and is pulled back when it drifts; paused, it seeks.
        const src = takeUrl(L.names[i], take, 'preview.mp4');
        if (video.dataset.src !== src) { video.dataset.src = src; video.src = src; }
        const at = Math.min(local, (take.frames - 0.5) / take.fps);
        video.playbackRate = L.speed;
        if (L.playing) {
          if (video.paused) video.play().catch(() => undefined);
          if (Math.abs(video.currentTime - at) > 0.2) video.currentTime = at;
        } else {
          if (!video.paused) video.pause();
          if (Math.abs(video.currentTime - at) > 0.5 / take.fps) video.currentTime = at;
        }
      } else if (!video.paused) video.pause();
      if (show3d && c) {
        const fresh = c !== loaded;
        if (fresh) { renderer.load(c); loaded = c; }
        renderer.apply(sample(c, Math.min(local, c.duration)), { sceneCamera: true });
        renderer.render();
        // Model files load in the background: draw again when they have arrived.
        if (fresh) renderer.whenLoaded().then(() => { live.current.dirty = true; wake.current(); });
      }
      {
        // Inspect lists what the paused frame drew; the list changes only when the frame does.
        const inspecting = L.selectArea && !L.playing, tree: FrameNode[] | undefined = inspecting ? [] : undefined;
        if ((!show3d && !take) || view === 'compare') drawSketch(sketch, (view === 'look' || view === 'compare') && L.lookDoc ? L.lookDoc : d, i, f, false, tree);
        const treeKey = inspecting ? `${i}:${f}:${view}:${L.lookDoc === null}` : '';
        if (tree && treeKey !== L.treeKey) setFrameObjects(tree);
        L.treeKey = treeKey;

        if (L.guides) drawGuides(overlay, s);
        else { overlay.setTransform(1, 0, 0, 1, 0, 0); overlay.clearRect(0, 0, overlay.canvas.width, overlay.canvas.height); }
        playhead.current!.style.left = `${T.current / d.duration * 100}%`;
        const k = L.parts[i].findIndex(p => f < p.b);
        setIndex(i); setPart(k < 0 ? L.parts[i].length - 1 : k); setSecond(Math.floor(T.current));
        L.dirty = false;
      }
      if (L.playing) wake.current();
    };
    fit();
    wake.current();
    return () => { disposed = true; cancelAnimationFrame(raf); ro.disconnect(); renderer.dispose(); };
  }, []);

  // Space plays; the arrows step through scenes, as in the storyboard it came from.
  const step = useCallback((delta: number) => {
    const d = live.current.doc, i = sceneAt(d, T.current);
    if (delta > 0) seek(d.scenes[Math.min(d.scenes.length - 1, i + 1)].start);
    else seek(T.current - d.scenes[i].start > 1.5 ? d.scenes[i].start : d.scenes[Math.max(0, i - 1)].start);
  }, [seek]);
  const togglePlay = useCallback(() => {
    player.current!.unlock();
    soundPlayer.current!.unlock();
    if (!live.current.playing && T.current >= live.current.doc.duration - 0.01) seek(0);
    setPlaying(p => !p);
  }, [seek]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (workspace !== 'review' || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target !== document.body && !(e.target instanceof HTMLElement && e.target.classList.contains('player'))) return;
      if (e.key === ' ') { e.preventDefault(); togglePlay(); }
      else if (e.key === 'ArrowRight') step(1);
      else if (e.key === 'ArrowLeft') step(-1);
      else if (e.key === 'f' || e.key === 'F') toggleFull();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [workspace, step, togglePlay]);

  // Fullscreen takes the review: the frame, its controls and the scene timeline, so it can still be played and scrubbed.
  const stage = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(false);
  const toggleFull = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined);
    else stage.current?.requestFullscreen().then(() => stage.current?.querySelector<HTMLElement>('.player')?.focus({ preventScroll: true }), () => undefined);
  };
  useEffect(() => {
    const change = () => setFull(document.fullscreenElement === stage.current);
    document.addEventListener('fullscreenchange', change);
    return () => document.removeEventListener('fullscreenchange', change);
  }, []);

  // Review fits the page: the frame takes the height the rest of the page leaves, at 16:9, so nothing scrolls.
  useEffect(() => {
    if (workspace !== 'review') return;
    const f = frame.current!, panel = f.closest<HTMLElement>('.review-workspace')!, wrap = f.closest<HTMLElement>('.wrap')!;
    const fit = () => {
      if (document.fullscreenElement) return;
      const r = f.getBoundingClientRect(), top = r.top + scrollY, below = panel.getBoundingClientRect().bottom - r.bottom;
      const room = innerHeight - top - below - parseFloat(getComputedStyle(wrap).paddingBottom) - 1;
      const width = Math.round(Math.max(320, Math.min(panel.clientWidth, room * 16 / 9)));
      if (Math.abs(r.width - width) > 1) f.style.width = `${width}px`;
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(document.body);
    addEventListener('resize', fit);
    document.addEventListener('fullscreenchange', fit);
    return () => { observer.disconnect(); removeEventListener('resize', fit); document.removeEventListener('fullscreenchange', fit); };
  }, [workspace]);

  // Canvas text does not wait for the storyboard's faces: draw again once they have loaded.
  useEffect(() => {
    Promise.all(SKETCH_FONTS.map(f => document.fonts.load(f))).catch(() => undefined).then(() => invalidate());
  }, [doc]);

  const scrub = (e: ReactPointerEvent) => { const r = track.current!.getBoundingClientRect(); seek((e.clientX - r.left) / r.width * doc.duration); };
  const dragWipe = (e: ReactPointerEvent) => { const r = frame.current!.getBoundingClientRect(); setWipe(clamp((e.clientX - r.left) / r.width, 0.02, 0.98)); };
  const seekTo = (t: number) => {
    openWorkspace('review');
    seek(t);
    const r = frame.current!.getBoundingClientRect();
    if (workspace !== 'review' || r.top < 108 || r.bottom > innerHeight) workspaceTop.current?.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
  };
  const goTo = (i: number) => seekTo(doc.scenes[i].start);
  /** Make a scene the selected one without leaving the workspace: what a workspace acts on, not what the player shows. */
  const pick = (i: number) => seek(doc.scenes[i].start);

  // Inspect: the marquee is [x0, y0, x1, y1] as fractions of the frame, drawn either way.
  const marqueeBounds = (m: NonNullable<typeof marquee>): FrameNode['bounds'] => [Math.min(m.x0, m.x1), Math.min(m.y0, m.y1), Math.abs(m.x1 - m.x0), Math.abs(m.y1 - m.y0)];
  const boxStyle = ([x, y, w, h]: FrameNode['bounds']): CSSProperties => ({ left: `${x * 100}%`, top: `${y * 100}%`, width: `${w * 100}%`, height: `${h * 100}%` });
  const overlaps = ([ax, ay, aw, ah]: FrameNode['bounds'], [bx, by, bw, bh]: FrameNode['bounds']) => ax < bx + bw && bx < ax + aw && ay < by + bh && by < ay + ah;
  const shownObjects = marquee && !(marquee.x0 === marquee.x1 && marquee.y0 === marquee.y1) ? frameObjects.filter(o => overlaps(o.bounds, marqueeBounds(marquee))) : frameObjects;
  const cancelArea = () => { setShowAreaDialog(false); setMarquee(null); setAreaText(''); };
  const closeInspect = () => { cancelArea(); setSelectArea(false); setHoverObject(null); };
  const addAreaNote = async () => {
    if (!marquee || !areaText.trim()) return;
    const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, r2 = (v: number) => Math.round(v * 100) / 100;
    const [x, y, w, h] = marqueeBounds(marquee).map(v => Math.round(v * 100)), at = T.current;
    const parts = shownObjects.map(o => o.label ? `${o.type} "${o.label}"` : o.type).slice(0, 12);
    const text = `${areaText.trim()}\n[Area: x ${x}–${x + w}%, y ${y}–${y + h}% of the frame${parts.length ? `; covers ${parts.join(', ')}` : ''}]`;
    await onPatch({ notes: { add: [{ id, start: r2(at), end: r2(Math.min(doc.duration, at + 1)), text, at: Date.now() }] } });
    cancelArea(); setSelectedNote(id);
  };

  const s = doc.scenes[index], cat = doc.categories[s.category], chapterIndex = doc.chapters.findIndex(c => c.id === s.chapter);
  const shownView: View = view === 'look' && !lookDoc ? 'sketch' : view, wants3d = shownView === '3d' || shownView === 'compare', inLook = !!produced?.scenes[s.id];
  const c = compiled[index], take = takes[index], showTake = wants3d && !!take, show3d = wants3d && (!!c || !!take), dur = durationOf(s);
  const sceneParts = parts[index];
  const paras: { k: number; text: string; pause: boolean }[][] = [];
  sceneParts.forEach((p, k) => (paras[p.para] ??= []).push({ k, text: p.text, pause: p.pause }));
  const builtCount = compiled.filter((x, i) => x || takes[i]).length;
  // Progress in what the video is made in: its 2D look once one is chosen, 3D once a shot is built, else the sketch.
  const readyOf = (list?: { tone: string }[]) => list?.filter(x => x.tone === 'ready').length ?? 0;
  const progress: { label: string; done: number; open: Workspace }[] = [
    ...(lookStatuses ? [{ label: tr('2D'), done: readyOf(lookStatuses), open: 'animatic' as const }] : []),
    ...(builtCount ? [{ label: tr('3D'), done: builtCount, open: 'sequence' as const }] : []),
  ];
  if (!progress.length) progress.push({ label: tr('Sketch'), done: readyOf(sketchStatuses), open: 'sketch' });
  const backlog = doc.scenes.flatMap((scene, i) => (scene.shot?.gaps ?? []).map(gap => ({ i, gap })));
  const saveNotes = () => { setNotesFocused(false); if (notes !== (doc.look?.notes ?? '')) onPatch({ look: { notes } }); };
  // A scene the sketch has not reached shows as a text card, and one edited since it was sketched shows its old
  // sketch: say which, and where to look.
  // Producing a plan nobody has accepted is allowed, but said: the explanation may still change.
  const unaccepted = !!doc.brief && !isPlanAccepted(doc);
  const planWarning = unaccepted && <p className="hint warn-text plan-warning">{tr('The plan is')} {doc.review?.accepted ? tr('changed since it was accepted') : tr('not accepted yet')}{tr(': what is produced now may have to follow later edits. Review it in the Plan tab.')}</p>;
  const mj = sketch.job, ml = sketch.last, sketched = doc.mockPlan?.scenes[s.id];
  const outdated = !!doc.animatic?.compiled && !!sketched && sketched.hash !== contentHash(s);
  const mockTag = mj?.drawing.includes(s.id) ? 'BEING SKETCHED NOW'
    : doc.animatic?.scenes[s.id] ? outdated ? 'SKETCH OUT OF DATE · THE SCENE CHANGED' : ''
    : mj ? `SKETCHING · ${mj.done.length} OF ${mj.scenes.length}`
    : ml && !ml.ok ? 'THE SKETCH FAILED · SEE 2D ANIMATIC'
    : doc.sketch ? '' : 'NOT SKETCHED YET · SEE 2D ANIMATIC';

  return (
    <div className="wrap board-workspace">
      <header className="top board-heading">
        <div className="board-title-row">
          <h1>{doc.title}</h1>
          <div className="board-summary"><span>{timecode(doc.duration)} {tr('runtime')}</span><span>{doc.scenes.length} {tr('scenes')}</span>{progress.map(p => <button key={p.label} type="button" className={`ready${p.done === doc.scenes.length ? ' done' : ''}`} onClick={() => openWorkspace(p.open)}
            title={`${p.done} of ${doc.scenes.length} scenes ready in ${p.label}`}>{p.label} {p.done}/{doc.scenes.length}</button>)}<button type="button" className="quiet" aria-haspopup="dialog" onClick={() => brief.current!.showModal()}>{tr('About this storyboard')}</button></div>
        </div>
        <dialog ref={brief} className="side-panel" aria-labelledby="brief-h" onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
          <div className="side-panel-head"><h2 id="brief-h">{tr('About this storyboard')}</h2><button className="quiet" aria-label={tr('Close')} onClick={() => brief.current!.close()}>✕</button></div>
          <div className="side-panel-body">
            <h3>{doc.title}</h3>
            {doc.kicker && <p className="kicker">{doc.kicker}</p>}
            {doc.lede && <p className="lede">{doc.lede}</p>}
            <div className="meta"><span>{timecode(doc.duration)} {tr('runtime')}</span><span>{doc.scenes.length} {tr('scenes')}</span><span>{doc.chapters.length} {tr('chapters')}</span><span>~{Math.round(wordCount(doc) / 10) * 10} {tr('words of VO')}</span><span>{tr('16:9 frame')}</span></div>
            {!!doc.legend.length && <ul className="legend" aria-label={tr('Color language')}>{doc.legend.map(l => <li key={l.label}><i className={l.ghost ? 'gh' : undefined} style={{ '--sw': l.color } as CSSProperties} />{l.label}</li>)}</ul>}
          </div>
        </dialog>
      </header>
      <div className="workspace-nav"><Tabs id="workspace" label={tr('Storyboard workspaces')} items={WORKSPACES} value={workspace} onChange={openWorkspace} /></div>
      <div className="workspace-layout" ref={workspaceTop}>
        <main className="workspace-content">
        {STRIP_WORKSPACES.has(workspace) && <SceneStrip doc={doc} index={index} onSelect={workspace === 'review' ? goTo : pick}
          statuses={workspace === 'sketch' ? sketchStatuses : workspace === 'animatic' || workspace === 'review' ? lookStatuses ?? (workspace === 'review' ? sketchStatuses : undefined) : undefined} />}
        <div id="workspace-panel-review" role="tabpanel" aria-labelledby="workspace-tab-review" hidden={workspace !== 'review'} className="review-workspace" ref={stage}>
      <section className="stage">
        <div className="player" tabIndex={0} role="region" aria-label={tr('Scene preview')} onClick={e => { if (e.target instanceof HTMLCanvasElement) e.currentTarget.focus({ preventScroll: true }); }}>
          <div ref={frame} className={`frame${show3d ? ' show-3d' : ''}${showTake ? ' show-take' : ''}${view === 'compare' ? ' compare' : ''}`} style={{ '--wipe': `${wipe * 100}%` } as CSSProperties} data-inspect={selectArea || undefined}
            onPointerDown={e => {
              if (!selectArea) return;
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              const rect = e.currentTarget.getBoundingClientRect();
              const x = (e.clientX - rect.left) / rect.width, y = (e.clientY - rect.top) / rect.height;
              setMarquee({ x0: x, y0: y, x1: x, y1: y });
              setShowAreaDialog(false); setHoverObject(null);
            }}
            onPointerMove={e => {
              if (!selectArea || !e.currentTarget.hasPointerCapture(e.pointerId) || !marquee || showAreaDialog) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const x = (e.clientX - rect.left) / rect.width, y = (e.clientY - rect.top) / rect.height;
              setMarquee({ ...marquee, x1: Math.max(0, Math.min(1, x)), y1: Math.max(0, Math.min(1, y)) });
            }}
            onPointerUp={e => {
              if (!selectArea || !e.currentTarget.hasPointerCapture(e.pointerId) || !marquee) return;
              e.currentTarget.releasePointerCapture(e.pointerId);
              if (Math.abs(marquee.x1 - marquee.x0) > 0.02 && Math.abs(marquee.y1 - marquee.y0) > 0.02) {
                 setShowAreaDialog(true);
              } else {
                 setMarquee(null);
              }
            }}
          >
            <canvas ref={sketchCanvas} className="sketch" aria-label={tr('Animatic preview of the current scene')} />
            <canvas ref={glCanvas} className="gl" aria-label={tr('3D shot of the current scene')} />
            <video ref={takeVideo} className="take" muted playsInline preload="auto" aria-label={tr('Blender render of the current scene')} onSeeked={invalidate} onLoadedData={invalidate} />
            <canvas ref={guideCanvas} className="guides" aria-hidden="true" />
            <div className="wipe" role="slider" tabIndex={0} aria-label={tr('Compare divider')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(wipe * 100)}
              onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); dragWipe(e); }}
              onPointerMove={e => { if (e.currentTarget.hasPointerCapture(e.pointerId)) dragWipe(e); }}
              onKeyDown={e => { if (e.key === 'ArrowLeft') setWipe(w => clamp(w - 0.05, 0.02, 0.98)); else if (e.key === 'ArrowRight') setWipe(w => clamp(w + 0.05, 0.02, 0.98)); }} />
            <div className="frame-tag">{tr('SC')} {pad2(index + 1)} · {s.short.toUpperCase()}{shownView === '3d' && showTake ? ` · BLENDER ${take.quality.toUpperCase()}` : shownView === '3d' && show3d ? ' · 3D' : shownView === 'look' ? (inLook ? ' · 2D' : tr(' · SKETCH')) : shownView === 'sketch' || !show3d ? tr(' · SKETCH') : ''}</div>
            {wants3d && !show3d && <div className="frame-tag right">{tr('No 3D shot yet')}</div>}
            {shownView === 'look' && !inLook && <div className="frame-tag right">{tr('Not drawn in the look yet')}</div>}
            {!show3d && mockTag && <div className={`frame-tag sides${(ml && !ml.ok && !mj) || outdated ? ' warn' : ''}`} role="status">{mockTag}</div>}
            {show3d && !showTake && c && Math.abs(c.duration - dur) > 0.5 && <div className="frame-tag right warn">{tr('3D runs')} {c.duration.toFixed(1)} {tr('s of')} {dur} s</div>}
            {show3d && view === 'compare' && <><div className="frame-tag sides">2D</div><div className="frame-tag sides right">3D</div></>}

            {selectArea && marquee && <div className="inspect-marquee" style={boxStyle(marqueeBounds(marquee))} />}
            {selectArea && hoverObject && <div className="inspect-hover" style={boxStyle(hoverObject.bounds)} />}
            {selectArea && !playing && (
              <div className="inspect-list" onPointerDown={e => e.stopPropagation()}>
                <div className="inspect-head">
                  <h3>{marquee ? tr('Objects in area') : tr('Frame objects')}</h3>
                  <button className="quiet" onClick={closeInspect}>{tr('Close')}</button>
                </div>
                {shownObjects.length === 0 ? <p className="hint">{frameObjects.length ? tr('Nothing in this area.') : tr('No objects found. Only generated 2D scenes report them.')}</p> : shownObjects.map((obj, k) => (
                  <div key={k} className={`inspect-item${hoverObject === obj ? ' on' : ''}`} onMouseEnter={() => setHoverObject(obj)} onMouseLeave={() => setHoverObject(null)}>
                    <span className="inspect-type">{obj.type}</span> {obj.label}
                  </div>
                ))}
              </div>
            )}
            {selectArea && showAreaDialog && marquee && (
              <div className="inspect-dialog" role="dialog" aria-label={tr('Request change to area')} onPointerDown={e => e.stopPropagation()}>
                <h3>{tr('Request change to area')}</h3>
                <p className="hint">{tr('Saved as an edit note at')} {timecode(T.current)}{tr(', with the area and the objects in it.')}</p>
                <textarea autoFocus placeholder={tr('e.g. make the box red')} value={areaText} onChange={e => setAreaText(e.target.value)} onKeyDown={e => {
                  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); addAreaNote(); }
                  if (e.key === 'Escape') cancelArea();
                }} />
                <div className="inspect-actions">
                  <button className="quiet" onClick={cancelArea}>{tr('Cancel')}</button>
                  <button className="go" disabled={!areaText.trim()} onClick={addAreaNote}>{tr('Send note')}</button>
                </div>
              </div>
            )}
          </div>
          <div className="controls">
            <button className="icon" disabled={index === 0 && second === 0} title={tr('Previous scene (←)')} aria-label={tr('Previous scene')} onClick={() => step(-1)}><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3h2v10H3zM13 3v10L6 8z" fill="currentColor" /></svg></button>
            <button className="primary" aria-label={playing ? tr('Pause') : tr('Play')} onClick={togglePlay}><Play playing={playing} /></button>
            <button className="icon" disabled={index === doc.scenes.length - 1} title={tr('Next scene (→)')} aria-label={tr('Next scene')} onClick={() => step(1)}><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M11 3h2v10h-2zM3 3v10l7-5z" fill="currentColor" /></svg></button>
            <span className="tc">{timecode(second)} / {timecode(doc.duration)}</span>
            <span className="spacer" />
            <span className="views" role="radiogroup" aria-label={tr('Frame shows')}>
              {VIEWS.filter(v => v.id !== 'look' || lookDoc).map(v => <button key={v.id} role="radio" aria-checked={shownView === v.id} title={v.title} onClick={() => setView(v.id)}>{v.label}</button>)}
            </span>
            <TrackMenu tracks={AUDIO_TRACKS.map(t => {
              const has = t.id === 'voice' ? !!trackUrl : soundHas.includes(t.id);
              return { ...t, has, why: has ? '' : t.id === 'voice' ? tr('Generate it in Voice-over') : tr('Add it in Sound') };
            })} on={tracksOn} onChange={next => { player.current!.unlock(); soundPlayer.current!.unlock(); setTracksOn(next); }} />
            <button className="icon" aria-pressed={full} title={full ? tr('Exit full screen (F)') : tr('Full screen (F)')} aria-label={full ? tr('Exit full screen') : tr('Full screen')} onClick={toggleFull}>
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6">{full
                ? <path d="M6 2v4H2M10 2v4h4M6 14v-4H2M10 14v-4h4" />
                : <path d="M2 6V2h4M14 6V2h-4M2 10v4h4M14 10v4h-4" />}</svg>
            </button>
          </div>

        </div>

      </section>
      <section className="review-timeline" aria-label={tr('Timeline')}>
        <div className="chapters" aria-label={tr('Chapters')}>
          {doc.chapters.map((h, k) => {
            const start = chapterStart(doc, h.id), end = chapterEnd(doc, h.id);
            return <button key={h.id} type="button" className={k === chapterIndex ? 'on' : ''} style={{ width: `${(end - start) / doc.duration * 100}%` }} title={`${timecode(start)} ${h.title}`} aria-label={`Chapter ${k + 1}: ${h.title}, ${timecode(start)}`} onClick={() => seek(start)}>{h.name}</button>;
          })}
        </div>
        <div className="track" ref={track} role="slider" tabIndex={0} aria-label={tr('Timeline position')} aria-valuemin={0} aria-valuemax={doc.duration} aria-valuenow={second} aria-valuetext={`${timecode(second)}, scene ${index + 1}, ${s.title}`}
          onPointerDown={e => { track.current!.setPointerCapture(e.pointerId); scrub(e); }}
          onPointerMove={e => { if (track.current!.hasPointerCapture(e.pointerId)) scrub(e); }}
          onKeyDown={e => {
            const by = e.shiftKey ? 1 : 5;
            if (e.key === 'ArrowRight') seek(T.current + by); else if (e.key === 'ArrowLeft') seek(T.current - by);
            else if (e.key === 'Home') seek(0); else if (e.key === 'End') seek(doc.duration); else return;
            e.preventDefault();
          }}>
          {doc.scenes.map((x, i) => (
            <div key={x.id} className={`seg${x.hero ? ' hero' : ''}${x.new ? ' new' : ''}${i === index ? ' on' : ''}`} style={{ width: `${durationOf(x) / doc.duration * 100}%`, '--cat': doc.categories[x.category]?.color } as CSSProperties} title={`${pad2(i + 1)} ${x.title} · ${timecode(x.start)}–${timecode(x.end)}`}>
              <span className="n">{pad2(i + 1)}</span><span className="st">{x.short}</span>
              {(compiled[i] || takes[i]) && <span className="b3">3D</span>}
            </div>
          ))}
          <div className="playhead" ref={playhead} />
        </div>
        <div className="ticks">
          {Array.from({ length: Math.floor(doc.duration / 60) + 1 }, (_, k) => <span key={k} style={{ left: `${k * 60 / doc.duration * 100}%` }}>{timecode(k * 60)}</span>)}
        </div>
      </section>

      </div>

      <div id="workspace-panel-plan" role="tabpanel" aria-labelledby="workspace-tab-plan" hidden={workspace !== 'plan'}>
      <Disclosure board={doc.id} name="plan-scene" title={`Selected scene · ${pad2(index + 1)} ${s.title}`} defaultOpen className="selected-scope">
        <aside className="notes" aria-label={tr('Scene notes')} style={{ '--cat': cat?.color } as CSSProperties}>
          <div className="n-head"><span className="n-num">{tr('Scene')} {pad2(index + 1)} · {cat?.label}</span><span>{timecode(s.start)}–{timecode(s.end)} · {dur} s</span></div>
          <h2 className="n-title">{s.title}{s.hero && <span className="badge">{tr('Hero shot')}</span>}{s.new && <span className="badge new">{tr('New')}</span>}</h2>
          {chapterIndex >= 0 && <div className="n-ch">{tr('Chapter')} {chapterIndex + 1}: {doc.chapters[chapterIndex].title}</div>}
          <dl className="cam">
            <div><dt>{tr('Shot')}</dt><dd>{s.camera.shot}</dd></div>
            <div><dt>{tr('Angle')}</dt><dd>{s.camera.angle}</dd></div>
            <div><dt>{tr('Camera move')}</dt><dd>{s.camera.move}</dd></div>
            <div><dt>{tr('Transition in')}</dt><dd>{s.camera.transition}</dd></div>
          </dl>
          <div className="blk narr"><h3>{tr('Narration')}</h3>
            {paras.map((p, i) => <p key={i}>{p.map((x, j) => <span key={x.k}>{j ? ' ' : ''}<span className={`${x.pause ? 'pz' : ''}${x.k === part ? ' now' : ''}`.trim() || undefined}>{x.pause ? `[${x.text}]` : x.text}</span></span>)}</p>)}
          </div>
          <div className="blk"><h3>{tr('Visuals')}</h3><ul>{s.visuals.map(v => <li key={v}>{v}</li>)}</ul></div>
          <div className="blk"><h3>{tr('Motion')}</h3><ul>{s.motion.map(v => <li key={v}>{v}</li>)}</ul></div>
          <div className="blk"><h3>{tr('On-screen text')}</h3><div className="ost">{s.onScreen.map(v => <span key={v}>{v}</span>)}</div></div>
          <div className="blk"><h3>{tr('Composition')}</h3><p className="comp">{s.composition}</p></div>
          {!!s.keep?.length && <div className="blk"><h3>{tr('Must keep, in any look')}</h3><ul>{s.keep.map(k => <li key={k}>{k}</li>)}</ul></div>}
        </aside>
      </Disclosure>
      {workspace === 'plan' && <PlanPanel doc={doc} index={index} onRefresh={onRefresh} onSeek={goTo} />}
      </div>

      <div id="workspace-panel-sketch" role="tabpanel" aria-labelledby="workspace-tab-sketch" hidden={workspace !== 'sketch'}>
        <div className="sec-head"><h2 className="sec">{tr('Sketch')}</h2><p>{tr('Review layout and timing in a simple 2D draft. Produce the styled version in 2D animatic.')}</p></div>
        <Disclosure board={doc.id} name="sketch-sequence" title={tr('Whole sequence')} defaultOpen className="animatic-scope sequence-scope">
          <div role="region" aria-label={tr('Whole sequence')}>
          <AnimaticPanel scope="sequence" doc={doc} index={index} run={sketch} onRefresh={onRefresh} onWatch={() => { setView('sketch'); goTo(index); }} />
          </div>
        </Disclosure>
        <Disclosure board={doc.id} name="sketch-scene" title={`Selected scene · ${pad2(index + 1)} ${s.title}`} defaultOpen className="animatic-scope selected-scope">
          <div role="region" aria-label={tr('Selected scene')}>
          <AnimaticPanel scope="scene" doc={doc} index={index} run={sketch} onRefresh={onRefresh} onWatch={() => { setView('sketch'); goTo(index); }} />
          </div>
        </Disclosure>
      </div>

      <div id="workspace-panel-animatic" role="tabpanel" aria-labelledby="workspace-tab-animatic" hidden={workspace !== 'animatic'}>
      <div className="sec-head"><h2 className="sec">{tr('2D animatic')}</h2><p>{tr('Set the sequence’s visual language, then refine the selected scene.')}</p></div>
      <Disclosure board={doc.id} name="animatic-sequence" title={tr('Whole sequence')} description={`${doc.scenes.length} scenes · Shared visual language, style, and production`} defaultOpen className="animatic-scope sequence-scope">
        <div role="region" aria-label={tr('Whole sequence')}>
          <LookProduction scope="sequence" doc={doc} index={index} run={look2d} onRefresh={onRefresh} onWatch={() => { setView('look'); goTo(index); }} onChoose={() => openWorkspace('look')} />
        </div>
      </Disclosure>
      <Disclosure board={doc.id} name="animatic-scene" title={`Selected scene · ${pad2(index + 1)} ${s.title}`} description={tr('Preview, visual direction, and changes for this scene only. Select a different scene in the strip above.')} defaultOpen className="animatic-scope selected-scope">
        <div role="region" aria-label={tr('Selected scene')}>
          <LookProduction scope="scene" doc={doc} index={index} run={look2d} onRefresh={onRefresh} onWatch={() => { setView('look'); goTo(index); }} onChoose={() => openWorkspace('look')} />
        </div>
      </Disclosure>
      <AnimaticReview doc={doc} index={index} onSeek={t => { setView('look'); seekTo(t); }} />
      </div>

      <div id="workspace-panel-sequence" role="tabpanel" aria-labelledby="workspace-tab-sequence" hidden={workspace !== 'sequence'}>
      {planWarning}
      <Disclosure board={doc.id} name="sequence-scene" title={`Selected scene · ${pad2(index + 1)} ${s.title}`} description={tr('Build this scene in 3D and its renders.')} defaultOpen className="selected-scope">
          <ShotPanel doc={doc} index={index} compiled={c} onPatch={onPatch} onRefresh={onRefresh} onSeek={goTo} />
      </Disclosure>
      <SequencePanel doc={doc} index={index} onPatch={onPatch} onRefresh={onRefresh} onSeek={goTo} onSeekTime={seekTo} selectedNote={selectedNote} onSelectNote={setSelectedNote} />
      </div>

      <div id="workspace-panel-voice" role="tabpanel" aria-labelledby="workspace-tab-voice" hidden={workspace !== 'voice'}>
      <Disclosure board={doc.id} name="voice-scene" title={`Selected scene · ${pad2(index + 1)} ${s.title}`} description={tr('Speed and pauses, sentence by sentence.')} className="selected-scope">
            <aside className="notes" aria-label={tr('Voice timing')}>
              <div className="n-head"><span className="n-num">{tr('Scene')} {pad2(index + 1)} {tr('Voice Timing')}</span></div>
              <h2 className="n-title">{tr('Per-sentence speed & pauses')}</h2>
              <p className="hint">{tr('Adjust speed for each sentence, or insert pauses. Speed is relative to the voice\'s own: above 1 is faster, below 1 slower. The new timing is heard after the next voice run. Pauses are measured in seconds.')}</p>
              <div className="voice-parts">
                {s.narration.map((n, j) => {
                  const put = (change: Partial<NarrationItem>) => { const updated = [...s.narration]; updated[j] = { ...n, ...change } as NarrationItem; onPatch({ narration: { [s.id]: updated } }); };
                  return isPause(n) ? (
                    <div key={n.id} className="voice-part pause">
                      <span className="voice-key">{tr('[Pause]')}</span>
                      <input type="number" min="0.1" step="0.1" value={n.seconds ?? +pauseSeconds(n).toFixed(1)}
                        onChange={e => { const v = Number(e.target.value); if (v >= 0.1) put({ seconds: v }); }} />
                      <span className="hint">s</span>
                    </div>
                  ) : (
                    <div key={n.id} className="voice-part">
                      <div className="voice-say">{n.say}</div>
                      <label className="voice-speed">
                        <span className="voice-key">{tr('Speed')}</span>
                        <input type="range" min="0.5" max="2" step="0.05" value={n.speed ?? 1} onChange={e => put({ speed: Number(e.target.value) === 1 ? undefined : Number(e.target.value) })} />
                        <span>{(n.speed ?? 1).toFixed(2)}×</span>
                      </label>
                    </div>
                  );
                })}
              </div>
            </aside>
      </Disclosure>
      <VoicePanel selectedIndex={index} active={workspace === 'voice'} onBoardRefresh={onRefresh} doc={doc} status={voice.status} statusError={voice.error} onPatch={onPatch} onRefresh={voice.refresh} onSeek={seekTo} />
      </div>
      <div id="workspace-panel-sound" role="tabpanel" aria-labelledby="workspace-tab-sound" hidden={workspace !== 'sound'}>
      <SoundPanel doc={doc} index={index} status={sound.status} statusError={sound.error} onRefresh={sound.refresh} onSeek={seekTo} />
      </div>
      <div id="workspace-panel-thumbnails" role="tabpanel" aria-labelledby="workspace-tab-thumbnails" hidden={workspace !== 'thumbnails'}>
      {workspace === 'thumbnails' && <ThumbnailPanel doc={doc} onRefresh={onRefresh} />}
      </div>

      <div id="workspace-panel-tags" role="tabpanel" aria-labelledby="workspace-tab-tags" hidden={workspace !== 'tags'}>
      {workspace === 'tags' && <TagExplorer doc={doc} />}
      </div>

      <div id="workspace-panel-final" role="tabpanel" aria-labelledby="workspace-tab-final" hidden={workspace !== 'final'}>
      {workspace === 'final' && <FinalReview doc={doc} manifest={voice.status?.manifest ?? null} look2d={look2d} voiceBusy={!!voice.status?.job && voice.status.job.kind !== 'preview'}
        onPatch={onPatch} onRefresh={onRefresh} onVoiceRefresh={voice.refresh} onOpen={(w, i) => { if (i !== undefined) pick(i); openWorkspace(w); }} onWatch={t => { if (lookDoc) setView('look'); player.current!.unlock(); setVoiceOn(true); seekTo(t); setPlaying(true); }} />}
      </div>

      <div id="workspace-panel-export" role="tabpanel" aria-labelledby="workspace-tab-export" hidden={workspace !== 'export'}>
      <ExportPanel doc={doc} compiled={compiled} index={index} voice={voice.status} sound={sound.status} />
      </div>

      <div id="workspace-panel-look" role="tabpanel" aria-labelledby="workspace-tab-look" hidden={workspace !== 'look'}>
      <section aria-labelledby="look-h">
        {planWarning}
        <div className="sec-head"><h2 className="sec" id="look-h">{tr('Look')}</h2><p>{tr('The look the video is produced in, in 2D or 3D. Choose or write one, try it in 2D on this video\'s scenes or in 3D as stills, then produce it: the 2D in the 2D animatic tab, the 3D under the player or in the 3D sequence tab. The mock stays as it is: it is the blocking of both.')}</p></div>
        <LibraryLooks doc={doc} onRefresh={onRefresh} onUsed={setNotes} />
        <div className="look">
          <div>
            <div className="field-label">{tr('Art direction')}{doc.look?.library && <span>{tr('From the library:')} {doc.look.library.name} {doc.look.library.version}</span>}</div>
            <textarea value={notes} onChange={e => setNotes(e.target.value)} onFocus={() => setNotesFocused(true)} onBlur={saveNotes} aria-label={tr('Art direction for every shot')}
              placeholder={tr('The look every shot shares: materials, lighting, lens and camera language, how things move, what to avoid. e.g. Matte, tactile clay-like volumes on a near-black stage; one soft key light; cyan light is the only glow; eased, weighty motion with small overshoot.')} />
          </div>
          <div>
            <div className="field-label">{tr('Look references')}<span>{tr('Up to six pictures')}</span></div>
            <RefStrip label={tr('Look references')} refs={doc.look?.refs ?? []} onChange={refs => onPatch({ look: { refs } })} />
          </div>
        </div>
        <h3 className="look-way">{tr('In 2D')}</h3>
        <Look2DTries doc={doc} index={index} run={look2d} onRefresh={onRefresh} onSeek={goTo} onUsed={setNotes} />
        <h3 className="look-way">{tr('In 3D')}</h3>
        <LookTestPanel doc={doc} artDirection={notes} playhead={() => T.current} onPatch={onPatch} onRefresh={onRefresh} onSeekTime={seekTo}
          onUseLook={look => { setNotes(look.notes); return onPatch({ look }); }} onNotes={setNotes} />
      </section>
      </div>

      <div id="workspace-panel-production" role="tabpanel" aria-labelledby="workspace-tab-production" hidden={workspace !== 'production'}>
      <section aria-labelledby="prod-h">
        <div className="sec-head"><h2 className="sec" id="prod-h">{tr('Production notes')}</h2></div>
        <div className="prod">
          <div>
            <h3>{tr('Chapter markers')}</h3>
            <ul className="chaps">{doc.chapters.map(h => <li key={h.id}><span className="tcode">{timecode(chapterStart(doc, h.id))}</span><span>{h.title}</span></li>)}</ul>
          </div>
          {!!doc.production?.heroShots?.length && <div><h3>{tr('Hero shots, in priority order')}</h3><ol>{doc.production.heroShots.map(h => <li key={h.title}><b>{h.title}</b> {h.text}</li>)}</ol></div>}
          {!!doc.production?.continuity?.length && <div><h3>{tr('Continuity rules')}</h3><ul>{doc.production.continuity.map(v => <li key={v}>{v}</li>)}</ul></div>}
          {!!doc.production?.openQuestions?.length && <div><h3>{tr('Open questions')}</h3><ul>{doc.production.openQuestions.map(v => <li key={v}>{v}</li>)}</ul></div>}
          <div className="backlog">
            <h3>{tr('Renderer backlog')}</h3>
            {backlog.length
              ? <ul>{backlog.map(({ i, gap }) => <li key={`${i}:${gap}`}><button onClick={() => goTo(i)}>{tr('SC')} {pad2(i + 1)}</button>{gap}</li>)}</ul>
              : <p className="hint">{tr('Features the shots need and the renderer lacks collect here as shots are built: each run lists what its look asked for and the scene format could not express.')}</p>}
          </div>
        </div>
      </section>
      </div>
        </main>
      </div>
    </div>
  );
}
