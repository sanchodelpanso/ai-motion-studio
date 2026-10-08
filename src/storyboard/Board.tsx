import { tr } from '../i18n/index.ts';
import { voiceTrackMatches } from './voice-timing.ts';
import AnimaticReview from './AnimaticReview.tsx';
import { Disclosure, readUI, writeUI, useUIState } from './ui-state.tsx';
import { isPlanAccepted } from './edit.ts';
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { compile, sample, type Compiled, type SceneDoc } from '../engine/index.ts';
import { SceneRenderer } from '../render/SceneRenderer.ts';
import { snapshot } from '../render/exporter.ts';
import { voiceUrl } from '../voice/api.ts';
import { SoundPlayer, useSoundStatus } from '../sound/state.ts';
import { SceneNavigator, Tabs, WORKSPACES, type Workspace } from './Navigation.tsx';
import AnimaticPanel, { sketchSceneStatuses, useSketch } from './AnimaticPanel.tsx';
import { Look2DTries, LookProduction, useLook2D } from './Look2D.tsx';
import ExportPanel from './ExportPanel.tsx';
import ThumbnailPanel from './ThumbnailPanel.tsx';
import TagExplorer from './TagExplorer.tsx';
import FinalReview from './FinalReview.tsx';
import LookTestPanel from './LookTestPanel.tsx';
import LibraryLooks from './LibraryLooks.tsx';
import PlanPanel from './PlanPanel.tsx';
import RefStrip from './RefStrip.tsx';
import SceneEditor from './SceneEditor.tsx';
import SequencePanel from './SequencePanel.tsx';
import ShotPanel from './ShotPanel.tsx';
import VoicePanel from './VoicePanel.tsx';
import SoundPanel from './SoundPanel.tsx';
import { VoicePlayer, useVoiceStatus } from './voice-state.ts';
import { SKETCH_FONTS, drawGuides, drawSketch, drawnInLook, type FrameNode } from './sketches/index.ts';
import { noteSpan } from './prompt.ts';
import { contentHash } from './mock-plan.ts';
import { activeTake, chapterEnd, chapterStart, durationOf, isPause, narrationParts, pad2, pauseSeconds, sceneAt, shotName, takeFrame, takeFrameUrl, takeUrl, timecode, timecodeTenths, wordCount, type EditNote, type NarrationItem, type StoryboardDoc, type StoryboardPatch } from './types.ts';

/** What the frame shows: the 2D animatic, the 3D shot, or both split by a wipe. */
type View = 'sketch' | 'look' | '3d' | 'compare';
const VIEW_KEY = 'cs-motion.storyboard.view';
const VOICE_KEY = 'cs-motion.storyboard.voice';
const SOUND_KEY = 'cs-motion.storyboard.sound';
const VIEWS: { id: View; label: string; title: string }[] = [
  { id: 'sketch', label: '2D', title: 'The 2D animatic: the mock' },
  { id: 'look', label: tr('Look'), title: 'The 2D in the look it is produced in; scenes not drawn in it yet play their mock' },
  { id: '3d', label: '3D', title: 'The built 3D shot, where there is one' },
  { id: 'compare', label: tr('Compare'), title: '2D on the left, 3D on the right: drag the divider' },
];
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Rows for note bands, so ranges that overlap sit one above the other (at most three; more overlap). */
function noteRows(notes: EditNote[]): Map<string, number> {
  const ends: number[] = [], rows = new Map<string, number>();
  for (const n of [...notes].sort((a, b) => a.start - b.start)) {
    let row = ends.findIndex(end => end <= n.start);
    if (row < 0) row = ends.length < 3 ? ends.length : ends.indexOf(Math.min(...ends));
    ends[row] = n.end;
    rows.set(n.id, row);
  }
  return rows;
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
  const [inspector, setInspector] = useUIState<'notes' | 'edit' | 'shot' | 'voice'>(doc.id, 'inspector', 'notes', v => ['notes', 'edit', 'shot', 'voice'].includes(v));
  const [briefOpen, setBriefOpen] = useUIState(doc.id, 'section.board-brief', false);
  const [timelineKeyOpen, setTimelineKeyOpen] = useUIState(doc.id, 'section.timeline-key', false);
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
  const [loop, setLoop] = useUIState(doc.id, 'loop', false);
  const [speed, setSpeed] = useUIState(doc.id, 'speed', 1, v => Number.isFinite(v) && v >= 0.25 && v <= 2);
  const [guides, setGuides] = useUIState(doc.id, 'guides', false);
  const [view, setView] = useState<View>(() => { try { return (localStorage.getItem(VIEW_KEY) as View) || 'sketch'; } catch { return 'sketch'; } });
  const [wipe, setWipe] = useUIState(doc.id, 'wipe', 0.5, v => Number.isFinite(v) && v >= 0.02 && v <= 0.98);
  const [shotThumbs, setShotThumbs] = useState<Record<number, string>>({});
  const [notes, setNotes] = useState(doc.look?.notes ?? '');
  const [notesFocused, setNotesFocused] = useState(false);
  const [voiceOn, setVoiceOn] = useState(() => { try { return localStorage.getItem(VOICE_KEY) !== 'off'; } catch { return true; } });
  const [soundOn, setSoundOn] = useState(() => { try { return localStorage.getItem(SOUND_KEY) !== 'off'; } catch { return true; } });
  // An edit note being marked: its in point, then its out point once there is one.
  const [range, setRange] = useState<{ start: number; end: number | null } | null>(null);
  const [noteText, setNoteText] = useState('');
  const [selectedNote, setSelectedNote] = useState<string | null>(null);
  /** The notes whose range the playhead is in, as their ids joined. */
  const [notesHere, setNotesHere] = useState('');
  const lane = useRef<HTMLDivElement>(null);
  const dragFrom = useRef<{ t: number; note: string | null } | null>(null);
  const voice = useVoiceStatus(doc.id);
  const sound = useSoundStatus(doc.id);
  const sketch = useSketch(doc.id, doc.review?.revision ?? 0);
  const sketchStatuses = useMemo(() => sketchSceneStatuses(doc, sketch), [doc, sketch.job, sketch.last]);
  const look2d = useLook2D(doc.id, doc.looks2d);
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
  const thumbs = useRef<(HTMLCanvasElement | null)[]>([]);

  const compiled = useMemo(() => doc.scenes.map((_, i) => {
    const scene = shots[shotName(doc, i)];
    try { return scene ? compile(scene) : null; } catch { return null; }
  }), [doc, shots]);
  const parts = useMemo(() => doc.scenes.map(narrationParts), [doc]);
  // A shot rendered in Blender plays as video, in place of its CS Motion scene unless the shot says otherwise.
  const takes = useMemo(() => doc.scenes.map(s => activeTake(s.shot)), [doc]);
  const names = useMemo(() => doc.scenes.map((_, i) => shotName(doc, i)), [doc]);

  // The loop reads the latest of everything through this, so it never has to restart.
  const live = useRef({ doc, lookDoc, compiled, takes, names, parts, playing, loop, speed, guides, view, voiceOn, soundOn, selectArea, treeKey: '', dirty: true, notesHere: '' });
  live.current = { ...live.current, doc, lookDoc, compiled, takes, names, parts, playing, loop, speed, guides, view, voiceOn, soundOn, selectArea };
  // Frames are drawn on demand: a change marks the frame dirty and wakes the loop, which keeps running only
  // while the storyboard plays. A paused page costs nothing, 3D shot and finish included.
  const wake = useRef<() => void>(() => undefined);
  const invalidate = useCallback(() => { live.current.dirty = true; wake.current(); }, []);
  useEffect(invalidate, [doc, lookDoc, compiled, takes, guides, view, playing, voiceOn, soundOn, invalidate]);
  useEffect(() => { try { localStorage.setItem(VIEW_KEY, view); } catch { /* a convenience */ } }, [view]);
  useEffect(() => { try { localStorage.setItem(VOICE_KEY, voiceOn ? 'on' : 'off'); } catch { /* a convenience */ } }, [voiceOn]);
  useEffect(() => { try { localStorage.setItem(SOUND_KEY, soundOn ? 'on' : 'off'); } catch { /* a convenience */ } }, [soundOn]);

  // The voice-over plays along with the storyboard once it has been spoken; a new take replaces it.
  const manifest = voice.status?.manifest;
  const voiceBuild = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (manifest?.built && voiceBuild.current !== manifest.built) { voiceBuild.current = manifest.built; onRefresh(); }
  }, [manifest?.built, onRefresh]);
  const trackUrl = manifest?.track && voiceTrackMatches(doc, manifest, { settings: false }) ? voiceUrl(doc.id, manifest.track, manifest.built) : null;
  const [trackReady, setTrackReady] = useState(false);
  useEffect(() => {
    setTrackReady(false);
    player.current!.load(voiceOn ? trackUrl : null).then(() => { setTrackReady(player.current!.ready); invalidate(); }, () => setTrackReady(false));
  }, [trackUrl, voiceOn, invalidate]);
  useEffect(() => () => player.current?.dispose(), []);
  const soundManifest = sound.status?.manifest;
  const soundBuild = soundManifest?.built;
  const [soundReady, setSoundReady] = useState(false);
  useEffect(() => {
    setSoundReady(false);
    soundPlayer.current!.load(doc, soundManifest).then(() => { setSoundReady(soundPlayer.current!.ready); invalidate(); }, () => setSoundReady(false));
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
      soundPlayer.current!.sync(T.current, L.playing && L.soundOn, L.speed);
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
        // Only a change of which notes the playhead is in renders the page again, not every frame.
        const here = (d.sequence?.notes ?? []).filter(n => T.current >= n.start && T.current < n.end).map(n => n.id).join(',');
        if (here !== L.notesHere) { L.notesHere = here; setNotesHere(here); }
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
  // I and O mark an edit note's range at the playhead, as in an editing timeline. Out with no in before it
  // starts the range at its scene's start.
  const markIn = useCallback(() => { const t = T.current; setRange(r => ({ start: t, end: r?.end != null && r.end > t + 0.05 ? r.end : null })); }, []);
  const markOut = useCallback(() => {
    const t = T.current, d = live.current.doc, sceneStart = d.scenes[sceneAt(d, t)].start;
    setRange(r => {
      const start = r && r.start < t - 0.05 ? r.start : sceneStart < t - 0.05 ? sceneStart : Math.max(0, t - 1);
      return { start, end: Math.min(d.duration, Math.max(t, start + 0.1)) };
    });
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (workspace !== 'review' || e.metaKey || e.ctrlKey || e.altKey) return;
      // Marking works wherever the focus is (just after scrubbing it is on the timeline), except while typing.
      const typing = e.target instanceof HTMLElement && (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName));
      if (!typing && (e.key === 'i' || e.key === 'I')) return markIn();
      if (!typing && (e.key === 'o' || e.key === 'O')) return markOut();
      if (!typing && e.key === 'Escape') return setRange(null);
      if (e.target !== document.body && !(e.target instanceof HTMLElement && e.target.classList.contains('player'))) return;
      if (e.key === ' ') { e.preventDefault(); togglePlay(); }
      else if (e.key === 'ArrowRight') step(1);
      else if (e.key === 'ArrowLeft') step(-1);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [workspace, step, togglePlay, markIn, markOut]);

  // Card sketches, drawn once the storyboard's faces have loaded (canvas text does not wait for them).
  useEffect(() => {
    const draw = () => doc.scenes.forEach((s, i) => {
      const canvas = thumbs.current[i];
      if (!canvas) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(480 * dpr); canvas.height = Math.round(270 * dpr);
      drawSketch(canvas.getContext('2d')!, doc, i, s.thumb);
    });
    draw();
    Promise.all(SKETCH_FONTS.map(f => document.fonts.load(f))).catch(() => undefined).then(() => { draw(); invalidate(); });
  }, [doc]);

  // Card pictures of the built shots, at the same moment as their sketch, one at a time.
  useEffect(() => {
    let alive = true;
    const urls: string[] = [];
    (async () => {
      const next: Record<number, string> = {};
      for (const [i, c] of compiled.entries()) {
        if (!c || !alive) continue;
        try {
          const url = URL.createObjectURL(await snapshot(c, Math.min(c.duration, doc.scenes[i].thumb * durationOf(doc.scenes[i])), false, 480));
          urls.push(url);
          next[i] = url;
          if (alive) setShotThumbs({ ...next });
        } catch { /* the sketch stays */ }
      }
    })();
    return () => { alive = false; urls.forEach(URL.revokeObjectURL); };
  }, [compiled]);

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

  // Marking a range by dragging along the lane under the timeline, from anywhere on it, a note's band included.
  // A press without a drag picks the note it was on, or moves the playhead there.
  const laneAt = (e: ReactPointerEvent) => { const r = lane.current!.getBoundingClientRect(); return clamp((e.clientX - r.left) / r.width, 0, 1) * doc.duration; };
  const pickNote = (n: EditNote) => { seek(n.start); setSelectedNote(n.id); };
  const laneDown = (e: ReactPointerEvent) => {
    if (e.button !== 0) return;
    lane.current!.setPointerCapture(e.pointerId);
    dragFrom.current = { t: laneAt(e), note: (e.target as HTMLElement).closest<HTMLElement>('.edit-band[data-note]')?.dataset.note ?? null };
  };
  const laneMove = (e: ReactPointerEvent) => {
    if (dragFrom.current === null || !lane.current!.hasPointerCapture(e.pointerId)) return;
    const from = dragFrom.current.t, t = laneAt(e), a = Math.min(from, t), b = Math.max(from, t);
    if (b - a > doc.duration * 0.003) setRange({ start: a, end: b });
  };
  const laneUp = (e: ReactPointerEvent) => {
    if (dragFrom.current === null) return;
    const { t: from, note } = dragFrom.current, t = laneAt(e), picked = note ? editNotes.find(n => n.id === note) : undefined;
    dragFrom.current = null;
    if (Math.abs(t - from) > doc.duration * 0.003) seek(Math.min(from, t));
    else if (picked) pickNote(picked);
    else { setRange(null); seek(from); }
  };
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
  const addNote = async () => {
    if (!range || range.end === null || !noteText.trim()) return;
    const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, r2 = (v: number) => Math.round(v * 100) / 100;
    await onPatch({ notes: { add: [{ id, start: r2(range.start), end: r2(range.end), text: noteText.trim(), at: Date.now() }] } });
    setRange(null); setNoteText(''); setSelectedNote(id);
  };
  const editNotes = doc.sequence?.notes ?? [], rows = noteRows(editNotes), laneRows = Math.max(1, ...[...rows.values()].map(r => r + 1));
  const here = notesHere ? editNotes.filter(n => notesHere.split(',').includes(n.id)) : [];
  const pending = range && range.end !== null ? noteSpan(doc, { start: range.start, end: range.end }) : null;

  const s = doc.scenes[index], cat = doc.categories[s.category], chapterIndex = doc.chapters.findIndex(c => c.id === s.chapter);
  const shownView: View = view === 'look' && !lookDoc ? 'sketch' : view, wants3d = shownView === '3d' || shownView === 'compare', inLook = !!produced?.scenes[s.id];
  const c = compiled[index], take = takes[index], showTake = wants3d && !!take, show3d = wants3d && (!!c || !!take), dur = durationOf(s);
  const sceneParts = parts[index], current = sceneParts[Math.min(part, sceneParts.length - 1)];
  const paras: { k: number; text: string; pause: boolean }[][] = [];
  sceneParts.forEach((p, k) => (paras[p.para] ??= []).push({ k, text: p.text, pause: p.pause }));
  const builtCount = compiled.filter((x, i) => x || takes[i]).length;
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
          <div><div className="kicker">{tr('Storyboard workspace')}</div><h1>{doc.title}</h1></div>
          <div className="board-summary"><span>{timecode(doc.duration)} {tr('runtime')}</span><span>{doc.scenes.length} {tr('scenes')}</span><span className="ready">{builtCount}/{doc.scenes.length} {tr('ready in 3D')}</span></div>
        </div>
        <details className="board-brief" open={briefOpen}><summary onClick={e => { e.preventDefault(); setBriefOpen(!briefOpen); }}>{tr('About this storyboard')}</summary>
          {doc.kicker && <p className="kicker">{doc.kicker}</p>}
          {doc.lede && <p className="lede">{doc.lede}</p>}
          <div className="meta"><span>{doc.chapters.length} {tr('chapters')}</span><span>~{Math.round(wordCount(doc) / 10) * 10} {tr('words of VO')}</span><span>{tr('16:9 frame')}</span></div>
          {!!doc.legend.length && <ul className="legend" aria-label={tr('Color language')}>{doc.legend.map(l => <li key={l.label}><i className={l.ghost ? 'gh' : undefined} style={{ '--sw': l.color } as CSSProperties} />{l.label}</li>)}</ul>}
        </details>
      </header>
      <div className="workspace-nav"><Tabs id="workspace" label={tr('Storyboard workspaces')} items={WORKSPACES} value={workspace} onChange={openWorkspace} /></div>
      <div className="workspace-layout" ref={workspaceTop}>
        <SceneNavigator statuses={workspace === 'sketch' ? sketchStatuses : undefined} doc={doc} index={index} built={compiled.map((c, i) => !!c || !!takes[i])} onSelect={workspace === 'animatic' || workspace === 'sketch' || workspace === 'voice' || workspace === 'sound' ? pick : goTo} />
        <main className="workspace-content">
        <div id="workspace-panel-review" role="tabpanel" aria-labelledby="workspace-tab-review" hidden={workspace !== 'review'} className="review-workspace">
          <div className="review-heading"><div><span className="kicker">{tr('Scene')} {pad2(index + 1)} / {pad2(doc.scenes.length)}</span><h2>{s.title}</h2></div><span className="hint">{timecode(s.start)}–{timecode(s.end)} · {dur}s</span></div>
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
            <div className="frame-tag">{tr('SC')} {pad2(index + 1)} · {s.short.toUpperCase()}{shownView === '3d' && showTake ? ` · BLENDER ${take.quality.toUpperCase()}` : shownView === '3d' && show3d ? ' · 3D' : shownView === 'look' ? (inLook ? tr(' · 2D IN ITS LOOK') : tr(' · 2D MOCK')) : shownView === 'sketch' || !show3d ? ' · 2D' : ''}</div>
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
            <button aria-pressed={voiceOn && !!trackUrl} disabled={!trackUrl} onClick={() => { player.current!.unlock(); setVoiceOn(v => !v); }}
              title={trackUrl ? (trackReady || !voiceOn ? tr('Play the voice-over with the storyboard') : tr('Loading the voice-over…')) : tr('Generate audio in the Voice-over workspace to hear it here')}>{tr('Voice')}</button>
            <button aria-pressed={soundOn && soundReady} disabled={!soundReady} onClick={() => { soundPlayer.current!.unlock(); setSoundOn(v => !v); }}
              title={soundReady ? tr('Play music and effects with the storyboard') : tr('Add audio in the Sound workspace to hear it here')}>{tr('Sound')}</button>
            <div className="playback-tools">
            <button onClick={markIn} title={tr('Start an edit note\'s range at the playhead (I)')} aria-label={tr('Mark in (I)')} aria-pressed={!!range}>{tr('In')}</button>
            <button onClick={markOut} title={tr('End the edit note\'s range at the playhead (O)')} aria-label={tr('Mark out (O)')}>{tr('Out')}</button>
            <button title={tr('Select area to inspect objects or request changes')} aria-pressed={selectArea} onClick={() => { if (selectArea) closeInspect(); else { setSelectArea(true); setPlaying(false); } invalidate(); }}>{tr('Inspect')}</button>
            <button title={tr('Repeat the selected scene instead of advancing to the next one')} aria-pressed={loop} onClick={() => setLoop(l => !l)}>{tr('Loop scene')}</button>
            <button title={tr('Overlay composition guides on the preview')} aria-pressed={guides} onClick={() => setGuides(g => !g)}>{tr('Guides')}</button>
            <label className="playback-speed">
              <span>{tr('Speed')}</span>
              <input type="range" min={0.25} max={2} step={0.05} value={speed}
                aria-label={tr('Playback speed')} aria-valuetext={`${speed}×`}
                onChange={e => setSpeed(Number(e.target.value))} />
              <output>{Number(speed.toFixed(2))}×</output>
            </label>
            <button onClick={() => setSpeed(1)} disabled={speed === 1} title={tr('Reset playback speed to normal')}>{tr('Reset speed')}</button>
            </div>
          </div>
          <div className="vo"><span className="vo-tag">{tr('VO')}</span><p className={current?.pause ? 'pause' : ''}>{current?.text}</p></div>
          {here.map(n => (
            <div key={n.id} className={`vo edit-now${n.done ? ' done' : ''}`}>
              <span className="vo-tag">{tr('NOTE')} {n.n}</span>
              <p>{n.text}{n.done && <span className="hint"> {tr('· addressed')}{n.done.reply ? `: ${n.done.reply}` : ''}</span>}{!n.done && n.declined && <span className="hint"> {tr('· declined:')} {n.declined.reason}</span>}</p>
            </div>
          ))}

        </div>

        <div className="scene-inspector">
          <Tabs<'notes' | 'edit' | 'shot' | 'voice'> id="inspector" label={tr('Selected scene')} items={[{ id: 'notes', label: tr('Scene details') }, { id: 'edit', label: tr('Edit scene') }, { id: 'shot', label: tr('Build & renders') }, { id: 'voice', label: tr('Voice timing') }]} value={inspector} onChange={setInspector} />
          <div id="inspector-panel-edit" role="tabpanel" aria-labelledby="inspector-tab-edit" hidden={inspector !== 'edit'}>
          {inspector === 'edit' && <SceneEditor doc={doc} index={index} onRefresh={onRefresh} />}
          </div>
          <div id="inspector-panel-shot" role="tabpanel" aria-labelledby="inspector-tab-shot" hidden={inspector !== 'shot'}>
          <ShotPanel doc={doc} index={index} compiled={c} onPatch={onPatch} onRefresh={onRefresh} onSeek={goTo} />
          </div>
          <div id="inspector-panel-notes" role="tabpanel" aria-labelledby="inspector-tab-notes" hidden={inspector !== 'notes'}>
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
          </div>
          <div id="inspector-panel-voice" role="tabpanel" aria-labelledby="inspector-tab-voice" hidden={inspector !== 'voice'}>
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
          </div>
        </div>
      </section>
      <section className="review-timeline" aria-labelledby="tl-h">
        <div className="sec-head">
          <h2 className="sec" id="tl-h">{tr('Timeline')}</h2>
          <details className="timeline-key" open={timelineKeyOpen}><summary onClick={e => { e.preventDefault(); setTimelineKeyOpen(!timelineKeyOpen); }}>{tr('Timeline key')}</summary><div className="cats">
            {Object.values(doc.categories).map(k => <span key={k.label} style={{ '--cat': k.color } as CSSProperties}>{k.label}</span>)}
            <span className="hero">{tr('Hero shot')}</span><span className="new">{tr('New in this cut')}</span><span className="built">{tr('Built in 3D')}</span>
          </div></details>
        </div>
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
        {!!manifest?.clips.length && <div className="voice-lane" aria-label={tr('Voice track')}>
          {manifest.clips.map(c => {
            const slot = c.slot ?? c.seconds, over = slot > 0 && c.seconds > slot + 0.1;
            return (
              <button key={c.id} className={`voice-clip${over ? ' warn' : ''}`} style={{ left: `${c.start / doc.duration * 100}%`, width: `${slot / doc.duration * 100}%` }}
                title={`${c.text}\n${c.seconds.toFixed(1)} s spoken in a ${slot.toFixed(1)} s slot${over ? ` — overruns by ${(c.seconds - slot).toFixed(1)} s` : ''}`}
                onClick={() => {
                  const at = doc.scenes.findIndex(sc => sc.narration.some(n => n.id === c.id));
                  goTo(at >= 0 ? at : Math.max(0, doc.scenes.findIndex(sc => sc.end > c.start)));
                  setInspector('voice');
                }}>
                {c.text}
              </button>
            );
          })}
        </div>}
        <div ref={lane} className={`edit-lane${editNotes.length || range ? '' : ' bare'}`} style={{ '--rows': laneRows } as CSSProperties} aria-label={tr('Edit notes on the timeline')}
          onPointerDown={laneDown} onPointerMove={laneMove} onPointerUp={laneUp} onPointerCancel={() => { dragFrom.current = null; }}>
          {editNotes.map(n => (
            <button key={n.id} type="button" data-note={n.id} className={`edit-band${n.done ? ' done' : ''}${selectedNote === n.id ? ' on' : ''}`}
              style={{ left: `${n.start / doc.duration * 100}%`, width: `${(n.end - n.start) / doc.duration * 100}%`, '--row': rows.get(n.id) ?? 0 } as CSSProperties}
              title={`Note ${n.n} · ${timecodeTenths(n.start)}–${timecodeTenths(n.end)}${n.done ? ' · addressed' : ''}\n${n.text}`}
              aria-label={`Edit note ${n.n}, ${timecodeTenths(n.start)} to ${timecodeTenths(n.end)}${n.done ? ', addressed' : ''}: ${n.text}`}
              // The pointer is the lane's; this is for the keyboard (Enter or Space on a focused band).
              onClick={e => { if (e.detail === 0) pickNote(n); }}>
              <span>{n.n}</span>
            </button>
          ))}
          {range && (range.end === null
            ? <div className="edit-in" style={{ left: `${range.start / doc.duration * 100}%` }} aria-hidden="true" />
            : <div className="edit-band pending" style={{ left: `${range.start / doc.duration * 100}%`, width: `${(range.end - range.start) / doc.duration * 100}%`, '--row': 0 } as CSSProperties} aria-hidden="true" />)}
          {!editNotes.length && !range && <span className="edit-hint">{tr('Drag here, or press I and O at the playhead, to mark a range and write an edit note')}</span>}
        </div>
        {range && (range.end === null
          ? <p className="hint edit-wait">{tr('In at')} {timecodeTenths(range.start)}{tr('. Press O (or Out) where the range ends; Esc cancels.')}</p>
          : (
            <div className="edit-composer">
              <div className="field-label">{tr('New edit note')}<span>{timecodeTenths(range.start)}–{timecodeTenths(range.end)} · {pending!.where} {tr('· frames')} {pending!.first}–{pending!.last}</span></div>
              <textarea autoFocus rows={2} value={noteText} onChange={e => setNoteText(e.target.value)} aria-label={tr('What should change in this range')}
                onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); addNote(); } else if (e.key === 'Escape') setRange(null); }}
                placeholder={tr('What should change here? e.g. The push-in is too fast; hold on slot 4 a beat longer before the cut.')} />
              <div className="actions">
                <button className="go" onClick={addNote} disabled={!noteText.trim()}>{tr('Add note')}</button>
                <button className="quiet" onClick={() => setRange(null)}>{tr('Cancel')}</button>
                <span className="hint">{tr('⌘↩ adds it. The next run on the whole video in Blender addresses it.')}</span>
              </div>
            </div>
          ))}
        <div className="ticks">
          {Array.from({ length: Math.floor(doc.duration / 60) + 1 }, (_, k) => <span key={k} style={{ left: `${k * 60 / doc.duration * 100}%` }}>{timecode(k * 60)}</span>)}
        </div>
      </section>

      <p className="keyboard-hint"><kbd>{tr('Space')}</kbd> {tr('play / pause')} <span>·</span> <kbd>←</kbd> <kbd>→</kbd> {tr('scenes')} <span>·</span> <kbd>I</kbd> <kbd>O</kbd> {tr('mark an edit range')} <span>{tr('Click the preview to use shortcuts')}</span></p>
      <AnimaticReview doc={doc} index={index} onSeek={t => { setView('look'); seekTo(t); }} />
      </div>

      <div id="workspace-panel-plan" role="tabpanel" aria-labelledby="workspace-tab-plan" hidden={workspace !== 'plan'}>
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
          <LookProduction scope="sequence" doc={doc} index={index} run={look2d} onRefresh={onRefresh} onSeek={pick} onWatch={() => { setView('look'); goTo(index); }} onChoose={() => openWorkspace('look')} />
        </div>
      </Disclosure>
      <Disclosure board={doc.id} name="animatic-scene" title={`Selected scene · ${pad2(index + 1)} ${s.title}`} description={tr('Preview, visual direction, and changes for this scene only. Select a different scene on the left.')} defaultOpen className="animatic-scope selected-scope">
        <div role="region" aria-label={tr('Selected scene')}>
          <LookProduction scope="scene" doc={doc} index={index} run={look2d} onRefresh={onRefresh} onSeek={pick} onWatch={() => { setView('look'); goTo(index); }} onChoose={() => openWorkspace('look')} />
        </div>
      </Disclosure>
      </div>

      <div id="workspace-panel-sequence" role="tabpanel" aria-labelledby="workspace-tab-sequence" hidden={workspace !== 'sequence'}>
      {planWarning}
      <SequencePanel doc={doc} index={index} onPatch={onPatch} onRefresh={onRefresh} onSeek={goTo} onSeekTime={seekTo} selectedNote={selectedNote} onSelectNote={setSelectedNote} />
      </div>

      <div id="workspace-panel-scenes" role="tabpanel" aria-labelledby="workspace-tab-scenes" hidden={workspace !== 'scenes'}>
      <section aria-labelledby="board-h">
        <div className="sec-head"><h2 className="sec" id="board-h">{tr('All scenes')}</h2><p>{tr('Select a frame to load it in the player.')}</p></div>
        <div className="cards">
          {doc.scenes.map((x, i) => {
            const k = doc.categories[x.category];
            return (
              <button key={x.id} type="button" className={`card${i === index ? ' on' : ''}`} style={{ '--cat': k?.color } as CSSProperties} onClick={() => goTo(i)}
                aria-label={`Scene ${i + 1}: ${x.title}, ${timecode(x.start)} to ${timecode(x.end)}${x.new ? ', new' : ''}${takes[i] ? ', rendered in Blender' : compiled[i] ? ', built in 3D' : ''}`}>
                <div className="thumb">
                  <canvas ref={el => { thumbs.current[i] = el; }} aria-hidden="true" />
                  {takes[i]
                    ? <img src={takeFrameUrl(names[i], takes[i]!, takeFrame(takes[i]!, x.thumb * durationOf(x)))} alt="" loading="lazy" />
                    : shotThumbs[i] && compiled[i] && <img src={shotThumbs[i]} alt="" />}
                  {takes[i] ? <span className="badge solid">{tr('Blender')}</span> : compiled[i] && <span className="badge solid">3D</span>}
                </div>
                <div className="card-meta"><span className="c">{pad2(i + 1)} · {k?.label}</span><span>{timecode(x.start)}–{timecode(x.end)}</span></div>
                <h3>{x.title}{x.hero && <span className="badge">{tr('Hero')}</span>}{x.new && <span className="badge new">{tr('New')}</span>}</h3>
                <p>{x.onScreen.join(' · ')}</p>
                {!!x.shot?.gaps?.length && <p className="gapcount">{x.shot.gaps.length} {tr('renderer gap')}{x.shot.gaps.length === 1 ? '' : 's'}</p>}
              </button>
            );
          })}
        </div>
      </section>
      </div>

      <div id="workspace-panel-voice" role="tabpanel" aria-labelledby="workspace-tab-voice" hidden={workspace !== 'voice'}>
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
