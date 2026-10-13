import { DevMonitor } from './DevMonitor.tsx';
import { tr } from '../i18n/index.ts';
import { shotClock, takeClock, visualTime, voiceTrackMatches } from './voice-timing.ts';
import AnimaticReview, { type ReviewSummary } from './AnimaticReview.tsx';
import { Disclosure, readUI, writeUI, useUIState } from './ui-state.tsx';
import { planProblems } from './edit.ts';
import { RegeneratePanel } from './Specialists.tsx';
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { compile, sample, type Compiled, type SceneDoc } from '../engine/index.ts';
import { SceneRenderer } from '../render/SceneRenderer.ts';
import { trackVersion, voiceUrl } from '../voice/api.ts';
import { useSoundStatus, type SoundKind } from '../sound/state.ts';
import { Cell, Chips, Section } from './Sections.tsx';
import { PanelToggle, SceneStrip, SidePanel, ViewToolbar, WorkspaceRail, WORKSPACES, type Workspace } from './Navigation.tsx';
import AnimaticPanel, { sketchSceneStatuses, useSketch } from './AnimaticPanel.tsx';
import { Look2DTries, lookSceneStatuses, useLook2D } from './Look2D.tsx';
import { AnimaticScene, AnimaticTechnical, BUILD_ICON, BuildPanel, ChooseLook, LookChip, LookPanel, SceneBuildPanel, SceneComments, scenesLeft, VisualLanguagePanel } from './Animatic2D.tsx';
import ExportPanel from './ExportPanel.tsx';
import ThumbnailPanel from './ThumbnailPanel.tsx';
import TagExplorer from './TagExplorer.tsx';
import FinalReview from './FinalReview.tsx';
import LookTestPanel from './LookTestPanel.tsx';
import LibraryLooks from './LibraryLooks.tsx';
import PlanPanel from './PlanPanel.tsx';
import SelectedScenePlan from './SelectedScenePlan.tsx';
import Specialists from './Specialists.tsx';
import RefStrip from './RefStrip.tsx';
import SequencePanel from './SequencePanel.tsx';
import ShotPanel from './ShotPanel.tsx';
import VoicePanel from './VoicePanel.tsx';
import SoundPanel from './SoundPanel.tsx';
import { ObjectsPanel } from './ObjectsPanel.tsx';
import AssetsPanel from './AssetsPanel.tsx';
import { useAssetImages } from './asset-images.ts';
import { shotSceneStatuses, soundSceneStatuses, voiceSceneStatuses } from './scene-status.ts';
import { EditorTimeline } from '../editor/EditorTimeline.tsx';
import { CutSummary, SelectionInspector } from '../editor/Inspector.tsx';
import { ProposalPanel } from '../editor/AssistPanel.tsx';
import { editPoints, frameTimecode, nextEditPoint, stepFrames } from '../editor/timeline-math.ts';
import { useAnalysis } from '../editor/useAnalysis.ts';
import { useVoiceStatus } from './voice-state.ts';
import { ProgramPlayer } from '../editor/ProgramPlayer.ts';
import { useCut } from '../editor/useCut.ts';
import { SKETCH_FONTS, drawGuides, drawSketch, drawnInLook, type FrameNode } from './sketches/index.ts';
import { changedSinceDrawn } from './staleness.ts';
import { activeTake, chapterEnd, chapterStart, durationOf, isPause, pad2, pauseSeconds, sceneAt, shotName, takeUrl, timecode, timecodeTenths, wordCount, type NarrationItem, type StoryboardDoc, type StoryboardPatch } from './types.ts';

/** What the frame shows: the 2D animatic, the 3D shot, or both split by a wipe. */
type View = 'sketch' | 'look' | '3d' | 'compare';
const VIEW_KEY = 'cs-motion.storyboard.view';
const PLAN_VIEWS = [
  { id: 'overview', label: tr('Storyboard overview') },
  { id: 'scene', label: tr('Selected scene') },
] as const;
type PlanView = typeof PLAN_VIEWS[number]['id'];
const SEQUENCE_VIEWS = [
  { id: 'scene', label: tr('Selected scene') },
  { id: 'blender', label: tr('Whole video in Blender') },
] as const;
type SequenceView = typeof SEQUENCE_VIEWS[number]['id'];
const LOOK_VIEWS = [
  { id: 'direction', label: tr('Art direction') },
  { id: '2d', label: tr('In 2D') },
  { id: '3d', label: tr('In 3D') },
] as const;
type LookView = typeof LOOK_VIEWS[number]['id'];
/** Icons for the side panels the workspaces open from their toolbars. */
/** The workspaces that show the shared player: Review, and the Editor under which the cut's timeline sits. */
const PLAYER_WORKSPACES = new Set<Workspace>(['review', 'editor']);
const INSPECTOR_ICON = <><rect x="3" y="3.5" width="14" height="13" rx="2" /><path d="M12 3.5v13M14.2 7h.01M14.2 10h.01" /></>;
const TIMING_ICON = <><circle cx="10" cy="11" r="6.25" /><path d="M10 7.5V11l2.4 1.6M8 2.5h4" /></>;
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
  /** The board as the server saved it, after an edit made elsewhere than a patch (the Editor's). */
  onReplace(doc: StoryboardDoc): void;
}

export default function Board({ doc, shots, onPatch, onRefresh, onReplace }: Props) {
  const [workspace, setWorkspace] = useUIState<Workspace>(doc.id, 'workspace', 'review', v => WORKSPACES.some(w => w.id === v));
  const [planView, setPlanView] = useUIState<PlanView>(doc.id, 'plan-view', 'overview', v => PLAN_VIEWS.some(view => view.id === v));
  const [sequenceView, setSequenceView] = useUIState<SequenceView>(doc.id, 'sequence-view', 'scene', v => SEQUENCE_VIEWS.some(view => view.id === v));
  const [lookView, setLookView] = useUIState<LookView>(doc.id, 'look-view', 'direction', v => LOOK_VIEWS.some(view => view.id === v));
  /** The Editor's Inspector, on the right. */
  const [inspectorOpen, setInspectorOpen] = useState(false);
  /** Voice-over's side panel: the selected scene's per-sentence speed and pauses. */
  const [timingOpen, setTimingOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [specialistsOpen, setSpecialistsOpen] = useState(false);
  const [specialists, setSpecialists] = useState({ running: 0, waiting: 0 });
  /** The Regenerate panel: what asks for the plan to be regenerated, and whether it is being. */
  const [regenerateOpen, setRegenerateOpen] = useState(false);
  const [regenerate, setRegenerate] = useState({ waiting: 0, running: false });
  /** The 2D animatic's side panel open, one at a time: its look, building it whole or the scene, or Codex's review. */
  const [animaticPanel, setAnimaticPanel] = useState<'' | 'language' | 'look' | 'build' | 'scene' | 'comments' | 'review'>('');
  /** A moment to show in the 2D scene player, asked from its comments (k makes the same moment asked again new). */
  const [playerSeek, setPlayerSeek] = useState<{ at: number; k: number } | null>(null);
  const toggleAnimaticPanel = (panel: 'language' | 'look' | 'build' | 'scene' | 'comments' | 'review') => setAnimaticPanel(open => open === panel ? '' : panel);
  const [visualReview, setVisualReview] = useState<ReviewSummary>({ running: false, issues: 0, scenes: {} });
  const workspaceTop = useRef<HTMLDivElement>(null);
  const openWorkspace = (next: Workspace) => {
    setWorkspace(next);
    if (!PLAYER_WORKSPACES.has(next)) setPlaying(false);
    const top = workspaceTop.current?.getBoundingClientRect().top ?? 0;
    if (top < 112) workspaceTop.current?.scrollIntoView({ block: 'start' });
  };
  const T = useRef(readUI(doc.id, 'playhead', doc.start ?? 0, v => Number.isFinite(v) && v >= 0 && v < doc.duration));
  const [index, setIndex] = useState(() => sceneAt(doc, T.current));
  const [second, setSecond] = useState(0);
  const [playing, setPlaying] = useState(false);
  // Review plays at normal speed, straight on; the Editor shuttles with J, K and L (backwards too, silently).
  const loop: boolean = false, guides: boolean = false;
  const [speed, setSpeed] = useState(1);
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
  // One player for the whole cut: voice, music and effects, as the Program lays them out.
  const audio = useRef<ProgramPlayer | null>(null);
  audio.current ??= new ProgramPlayer();
  const frame = useRef<HTMLDivElement>(null);
  const sketchCanvas = useRef<HTMLCanvasElement>(null);
  const glCanvas = useRef<HTMLCanvasElement>(null);
  const takeVideo = useRef<HTMLVideoElement>(null);
  const guideCanvas = useRef<HTMLCanvasElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const playhead = useRef<HTMLDivElement>(null);
  const editorPlayhead = useRef<HTMLDivElement>(null);
  const editorClock = useRef<HTMLSpanElement>(null);
  const editorFollow = useRef<((t: number, playing: boolean) => void) | null>(null);
  const editorMeter = useRef<HTMLElement>(null);
  const meterLevel = useRef(0);

  const compiled = useMemo(() => doc.scenes.map((_, i) => {
    const scene = shots[shotName(doc, i)];
    try { return scene ? compile(scene) : null; } catch { return null; }
  }), [doc, shots]);
  // A shot rendered in Blender plays as video, in place of its CS Motion scene unless the shot says otherwise.
  const takes = useMemo(() => doc.scenes.map(s => activeTake(s.shot)), [doc]);
  const names = useMemo(() => doc.scenes.map((_, i) => shotName(doc, i)), [doc]);
  const shotStatuses = useMemo(() => shotSceneStatuses(doc, compiled.map((c, i) => !!c || !!takes[i])), [doc, compiled, takes]);
  const voiceStatuses = useMemo(() => voiceSceneStatuses(doc, voice.status?.manifest, !!voice.status?.job && voice.status.job.kind !== 'preview'), [doc, voice.status]);
  const soundStatuses = useMemo(() => soundSceneStatuses(doc, sound.status?.manifest), [doc, sound.status?.manifest]);
  // What the audio holds (waveform, pauses, words, loudness), worked out on the server once the Editor is opened.
  const { analysis, error: analysisError } = useAnalysis(doc.id, `${voice.status?.manifest?.built}|${sound.status?.manifest?.built}|${(doc.edit?.music ?? []).map(m => m.asset).join(',')}`, workspace === 'editor');
  // The cut as it plays, resolved from the board, its audio and the creator's edits. While a handle or a control is
  // being dragged, its edit is heard and drawn at once (the draft); letting go saves it, and the saved board takes over.
  const cut = useCut({ doc, voice: voice.status?.manifest ?? null, sound: sound.status?.manifest ?? null, analysis, onReplace, onVoice: voice.setManifest });
  const program = cut.program;
  // Selecting something on the timeline shows it in the Inspector.
  const selectInCut = useCallback((selection: Parameters<typeof cut.select>[0]) => { cut.select(selection); if (selection) setInspectorOpen(true); }, [cut.select]);
  // ⌘Z and ⇧⌘Z (Ctrl on other systems) undo and redo the Editor's edits.
  useEffect(() => {
    if (workspace !== 'editor') return;
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey || e.key.toLowerCase() !== 'z' && e.key.toLowerCase() !== 'y') return;
      if (e.target instanceof HTMLElement && (e.target.closest('input[type="text"], input[type="number"], textarea, select') || e.target.isContentEditable)) return;
      e.preventDefault();
      if (e.shiftKey || e.key.toLowerCase() === 'y') cut.redo(); else cut.undo();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [workspace, cut.undo, cut.redo]);
  const cued = doc.scenes.filter(x => x.sfx?.length).length;
  const soundSummary = cued ? `${soundStatuses.filter(x => x.tone === 'ready').length} ${tr('of')} ${cued} ${tr('scenes with cues ready')}` : tr('No sound cues planned');

  // The loop reads the latest of everything through this, so it never has to restart.
  const live = useRef({ doc, lookDoc, compiled, takes, names, playing, loop, speed, guides, view, voiceOn, soundOn, selectArea, treeKey: '', dirty: true });
  live.current = { ...live.current, doc, lookDoc, compiled, takes, names, playing, loop, speed, guides, view, voiceOn, soundOn, selectArea };
  // Frames are drawn on demand: a change marks the frame dirty and wakes the loop, which keeps running only
  // while the storyboard plays. A paused page costs nothing, 3D shot and finish included.
  const wake = useRef<() => void>(() => undefined);
  // The video's assets, loaded for pic(): a frame drawn before one arrived is drawn again once it has.
  const assetGeneration = useAssetImages(doc);
  useEffect(() => { live.current.dirty = true; wake.current(); }, [assetGeneration]);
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
  // The 2D animatic's scene player still plays the voice-over as one track.
  const trackUrl = manifest?.track && voiceTrackMatches(doc, manifest, { settings: false }) ? voiceUrl(doc.id, manifest.track, trackVersion(manifest)) : null;
  useEffect(() => { audio.current!.load(doc.id, program); invalidate(); }, [doc.id, program, invalidate]);
  useEffect(() => { audio.current!.setOn({ voice: voiceOn, music: soundOn.has('music'), effects: soundOn.has('effects') }); }, [voiceOn, soundOn]);
  useEffect(() => () => audio.current?.dispose(), []);
  useEffect(() => { if (!notesFocused) setNotes(doc.look?.notes ?? ''); }, [doc.look?.notes, notesFocused]);

  useEffect(() => {
    const save = () => writeUI(doc.id, 'playhead', T.current);
    window.addEventListener('pagehide', save);
    const timer = window.setInterval(save, 1000);
    return () => { save(); clearInterval(timer); window.removeEventListener('pagehide', save); };
  }, [doc.id]);

  const seek = useCallback((t: number) => { T.current = clamp(t, 0, live.current.doc.duration - 0.001); audio.current!.jump(); invalidate(); }, [invalidate]);
  const currentTime = useCallback(() => T.current, []);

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
        // While the sound plays, the picture follows its clock, so a slow frame never pulls the two apart.
        const heard = audio.current!.clock();
        T.current = heard === null ? T.current + dt * L.speed : Math.max(T.current, heard);
        if (L.loop) { if (T.current >= s.end) T.current = s.start + ((T.current - s.end) % durationOf(s)); }
        else if (T.current >= d.duration) { T.current = d.duration - 0.001; setPlaying(false); }
        else if (T.current <= 0 && L.speed < 0) { T.current = 0; setPlaying(false); setSpeed(1); }
        L.dirty = true;
      }
      audio.current!.sync(T.current, L.playing, L.speed);
      const i = sceneAt(d, T.current), s = d.scenes[i], local = T.current - s.start, f = local / durationOf(s), c = L.compiled[i];
      // The Look view without a look chosen is the mock; 3D and Compare show what is built in 3D.
      const view = L.view === 'look' && !L.lookDoc ? 'sketch' : L.view, wants3d = view === '3d' || view === 'compare';
      const take = wants3d ? L.takes[i] : null;
      const show3d = wants3d && !!c && !take;
      const video = takeVideo.current!;
      if (take) {
        // The video keeps its own clock while it plays and is pulled back when it drifts; paused, it seeks. A take
        // rendered before the scene was retimed plays through the scene's clock: at its rate, and held where it holds.
        const src = takeUrl(L.names[i], take, 'preview.mp4');
        if (video.dataset.src !== src) { video.dataset.src = src; video.src = src; }
        const code = takeClock(take), end = (take.frames - 0.5) / take.fps, timeOf = (t: number) => Math.min(visualTime(s, code, t).seconds, end);
        const at = timeOf(local), rate = (timeOf(local + 0.1) - at) / 0.1;
        video.playbackRate = Math.min(4, Math.max(0.25, Math.abs(L.speed) * (rate || 1)));
        // Held by its clock, or played backwards (a video cannot be): it is moved frame by frame instead.
        if (L.playing && (rate < 0.05 || L.speed < 0)) { if (!video.paused) video.pause(); if (Math.abs(video.currentTime - at) > 0.5 / take.fps) video.currentTime = at; }
        else if (L.playing) {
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
        // A 3D shot built before the scene was retimed plays through the scene's clock.
        renderer.apply(sample(c, Math.min(visualTime(s, shotClock(s), local).seconds, c.duration)), { sceneCamera: true });
        renderer.render();
        // Model files load in the background: draw again when they have arrived.
        if (fresh) renderer.whenLoaded().then(() => { live.current.dirty = true; wake.current(); });
      }
      {
        // Inspect lists what the paused frame drew; the list changes only when the frame does.
        const inspecting = L.selectArea && !L.playing, tree: FrameNode[] | undefined = inspecting ? [] : undefined;
        // A scene's transition in shows the scene before it, when that one is in 2D here too.
        const joined = i > 0 && (!wants3d || view === 'compare' || (!L.takes[i - 1] && !L.compiled[i - 1]));
        if ((!show3d && !take) || view === 'compare') drawSketch(sketch, (view === 'look' || view === 'compare') && L.lookDoc ? L.lookDoc : d, i, f, false, tree, joined);
        const treeKey = inspecting ? `${i}:${f}:${view}:${L.lookDoc === null}` : '';
        if (tree && treeKey !== L.treeKey) setFrameObjects(tree);
        L.treeKey = treeKey;

        if (L.guides) drawGuides(overlay, s);
        else { overlay.setTransform(1, 0, 0, 1, 0, 0); overlay.clearRect(0, 0, overlay.canvas.width, overlay.canvas.height); }
        playhead.current!.style.left = `${T.current / d.duration * 100}%`;
        if (editorPlayhead.current) editorPlayhead.current.style.left = `${T.current / d.duration * 100}%`;
        if (editorClock.current) editorClock.current.textContent = `${frameTimecode(T.current, true)}${L.speed !== 1 ? ` · ${L.speed < 0 ? '−' : ''}${Math.abs(L.speed)}×` : ''}`;
        editorFollow.current?.(T.current, L.playing);
        // The level meter: the loudest of the last moment, falling back slowly; red past −1 dBFS.
        if (editorMeter.current) {
          const p = Math.max(L.playing ? audio.current!.peak() : 0, meterLevel.current * 0.85), db = p > 0 ? 20 * Math.log10(p) : -Infinity;
          meterLevel.current = p;
          editorMeter.current.style.setProperty('--level', `${Math.max(0, Math.min(1, (db + 48) / 48)) * 100}%`);
          editorMeter.current.classList.toggle('hot', db > -1);
          editorMeter.current.title = Number.isFinite(db) ? `${db.toFixed(1)} dBFS` : tr('Silent');
          editorMeter.current.setAttribute('aria-valuenow', String(Number.isFinite(db) ? Math.max(-48, Math.round(db)) : -48));
        }
        setIndex(i); setSecond(Math.floor(T.current));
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
    audio.current!.unlock();
    if (!live.current.playing && T.current >= live.current.doc.duration - 0.01) seek(0);
    setSpeed(1);
    setPlaying(p => !p);
  }, [seek]);
  /** J, K and L, as in Final Cut: L plays (again: twice as fast, up to 4×), J plays backwards the same way, K stops. */
  const shuttle = useCallback((key: 'j' | 'k' | 'l') => {
    audio.current!.unlock();
    const { playing, speed } = live.current;
    if (key === 'k') { setPlaying(false); setSpeed(1); return; }
    const dir = key === 'l' ? 1 : -1;
    setSpeed(playing && Math.sign(speed) === dir ? dir * Math.min(4, Math.abs(speed) * 2) : dir);
    setPlaying(true);
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!PLAYER_WORKSPACES.has(workspace) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target !== document.body && !(e.target instanceof HTMLElement && (e.target.classList.contains('player') || e.target.closest('.editor-timeline')))) return;
      if (e.key === ' ') { e.preventDefault(); togglePlay(); }
      else if (workspace === 'editor' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
        // The Editor steps by frames, or by seconds with Shift; ↑ and ↓ go to the cuts between scenes.
        e.preventDefault();
        const by = e.key === 'ArrowRight' ? 1 : -1;
        seek(e.shiftKey ? T.current + by : stepFrames(T.current, by));
      } else if (workspace === 'editor' && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
        e.preventDefault();
        seek(nextEditPoint(editPoints(live.current.doc), T.current, e.key === 'ArrowDown' ? 1 : -1));
      } else if (workspace === 'editor' && (e.key === 'Home' || e.key === 'End')) { e.preventDefault(); seek(e.key === 'Home' ? 0 : live.current.doc.duration); }
      else if (workspace === 'editor' && (e.key === 'j' || e.key === 'k' || e.key === 'l')) { e.preventDefault(); shuttle(e.key); }
      else if (e.key === 'ArrowRight') step(1);
      else if (e.key === 'ArrowLeft') step(-1);
      else if (e.key === 'f' || e.key === 'F') toggleFull();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [workspace, step, togglePlay, shuttle]);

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
    if (!PLAYER_WORKSPACES.has(workspace)) return;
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
    if (workspace !== 'review' || r.top < 112 || r.bottom > innerHeight) workspaceTop.current?.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
  };
  const goTo = (i: number) => seekTo(doc.scenes[i].start);
  /** Make a scene the selected one without leaving the workspace: what a workspace acts on, not what the player shows. */
  const pick = (i: number) => seek(doc.scenes[i].start);
  const openAnimaticScene = (i: number) => {
    if (!doc.scenes[i]) return;
    pick(i);
    workspaceTop.current?.scrollIntoView({ block: 'start' });
  };
  const openPlanScene = (i: number) => {
    if (!doc.scenes[i]) return;
    pick(i);
    setPlanView('scene');
    workspaceTop.current?.scrollIntoView({ block: 'start' });
    document.getElementById('plan-view-tab-scene')?.focus({ preventScroll: true });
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

  const s = doc.scenes[index], cat = doc.categories[s.category], chapterIndex = doc.chapters.findIndex(c => c.id === s.chapter);
  const shownView: View = view === 'look' && !lookDoc ? 'sketch' : view, wants3d = shownView === '3d' || shownView === 'compare', inLook = !!produced?.scenes[s.id];
  const c = compiled[index], take = takes[index], showTake = wants3d && !!take, show3d = wants3d && (!!c || !!take), dur = durationOf(s);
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
  // Producing a plan with open problems is allowed, but said: the explanation may still change.
  const problems = doc.brief ? planProblems(doc) : [];
  const planWarning = !!problems.length && <p className="hint warn-text plan-warning">{tr('The plan has')} {problems.length} {tr(problems.length === 1 ? 'open problem' : 'open problems')}{tr(': what is produced now may have to follow later fixes. See the Plan tab.')}</p>;
  const openPlan = () => { setPlanView('overview'); openWorkspace('plan'); };
  const mj = sketch.job, ml = sketch.last, sketched = doc.mockPlan?.scenes[s.id];
  const outdated = !!doc.animatic?.compiled && !!sketched && changedSinceDrawn(s, sketched.hash, doc.animatic.scenes[s.id]);
  const mockTag = mj?.drawing.includes(s.id) ? 'BEING SKETCHED NOW'
    : doc.animatic?.scenes[s.id] ? outdated ? 'SKETCH OUT OF DATE · THE SCENE CHANGED' : ''
    : mj ? `SKETCHING · ${mj.done.length} OF ${mj.scenes.length}`
    : ml && !ml.ok ? 'THE SKETCH FAILED · SEE 2D ANIMATIC'
    : doc.sketch ? '' : 'NOT SKETCHED YET · SEE 2D ANIMATIC';

  return (
    <div className="wrap board-workspace">
      <header className="board-context">
        <h1>{WORKSPACES.find(w => w.id === workspace)?.label}</h1>
        <div className="board-summary" aria-label={tr('Storyboard summary')}><span title={doc.brief ? tr('Actual runtime, then the length asked for in the brief') : undefined}>{timecode(doc.duration)} {tr('runtime')}{doc.brief && <span className="board-target"> / {doc.brief.minutes} {tr('min requested')}</span>}</span>{doc.brief && <span>{doc.brief.language ?? tr('English')}</span>}<span>{doc.scenes.length} {tr('scenes')}</span>{doc.brief && <button type="button" className={`ready${problems.length ? '' : ' done'}`} onClick={openPlan}
          title={problems.length ? problems.join('\n') : tr('No open problems in the plan')}>{problems.length ? `${tr('Plan')} · ${problems.length} ${tr('open')}` : tr('Plan ready')}</button>}{progress.map(p => <button key={p.label} type="button" className={`ready${p.done === doc.scenes.length ? ' done' : ''}`} onClick={() => openWorkspace(p.open)}
          title={`${p.done} of ${doc.scenes.length} scenes ready in ${p.label}`}>{p.label} {p.done}/{doc.scenes.length}</button>)}</div>
      </header>
        <div id="storyboard-details" popover="auto" role="dialog" className="storyboard-details" aria-labelledby="brief-h" onToggle={e => setDetailsOpen(e.newState === 'open')}>
          <div className="side-panel-head"><h2 id="brief-h">{tr('About this storyboard')}</h2><button type="button" className="quiet" aria-label={tr('Close storyboard details')} popoverTarget="storyboard-details" popoverTargetAction="hide">✕</button></div>
          <div className="side-panel-body">
            <h3>{doc.title}</h3>
            {doc.kicker && <p className="kicker">{doc.kicker}</p>}
            {doc.lede && <p className="lede">{doc.lede}</p>}
            <div className="meta"><span title={doc.brief ? tr('Actual runtime, then the length asked for in the brief') : undefined}>{timecode(doc.duration)} {tr('runtime')}{doc.brief && <span className="board-target"> / {doc.brief.minutes} {tr('min requested')}</span>}</span>{doc.brief && <span>{doc.brief.language ?? tr('English')}</span>}<span>{doc.scenes.length} {tr('scenes')}</span><span>{doc.chapters.length} {tr('chapters')}</span><span>~{Math.round(wordCount(doc) / 10) * 10} {tr('words of VO')}</span><span>{tr('16:9 frame')}</span></div>
            {!!doc.legend.length && <ul className="legend" aria-label={tr('Color language')}>{doc.legend.map(l => <li key={l.label}><i className={l.ghost ? 'gh' : undefined} style={{ '--sw': l.color } as CSSProperties} />{l.label}</li>)}</ul>}
          </div>
        </div>
      <WorkspaceRail value={workspace} onChange={openWorkspace} boardTitle={doc.title} detailsOpen={detailsOpen} />
      <div className="workspace-layout" ref={workspaceTop}>
        <main className={`workspace-content${workspace === 'editor' && inspectorOpen ? ' editor-docked' : ''}`}>
        {workspace === 'review' && <SceneStrip doc={doc} index={index} onSelect={goTo} statuses={lookStatuses ?? sketchStatuses} />}
        {workspace === 'editor' && <ViewToolbar helpLabel={tr('About the Editor workspace')}
          help={tr('The cut as it plays: every scene, voice clip, music cue and sound effect at its place on the timeline, under the same player as Review. Click or drag on the timeline to move the playhead. The Inspector, on the right, shows the levels and what is selected.')}
          lead={<span className="hint">{program.edited ? tr('Edited cut') : tr('Unedited cut')} · {timecodeTenths(program.duration)}{analysis?.pending ? ` · ${tr('analysing the audio')} ${analysis.total - analysis.pending}/${analysis.total}` : ''}</span>}>
          <span className="editor-history" role="group" aria-label={tr('History')}>
            <button type="button" className="quiet" onClick={cut.undo} disabled={!cut.canUndo} title={tr('Undo (⌘Z)')} aria-label={tr('Undo')}>↶</button>
            <button type="button" className="quiet" onClick={cut.redo} disabled={!cut.canRedo} title={tr('Redo (⇧⌘Z)')} aria-label={tr('Redo')}>↷</button>
          </span>
          {cut.saving && <span className="hint" role="status">{tr('Saving…')}</span>}
          <PanelToggle panel="editor-inspector" open={inspectorOpen} onToggle={() => setInspectorOpen(open => !open)} label={tr('Inspector')} icon={INSPECTOR_ICON} />
        </ViewToolbar>}
        {/* Review and the Editor share one player: one renderer, one clock. Each adds its own timeline under it. */}
        <div id={workspace === 'editor' ? 'workspace-panel-editor' : 'workspace-panel-review'} role="tabpanel" aria-labelledby={`workspace-tab-${workspace === 'editor' ? 'editor' : 'review'}`}
          hidden={!PLAYER_WORKSPACES.has(workspace)} className={`review-workspace${workspace === 'editor' ? ' editor-workspace' : ''}`} ref={stage}>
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
              const has = t.id === 'voice' ? !!program.voice.length : t.id === 'music' ? !!program.music.length : !!program.effects.length;
              return { ...t, has, why: has ? '' : t.id === 'voice' ? tr('Generate it in Voice-over') : tr('Add it in Sound') };
            })} on={tracksOn} onChange={next => { audio.current!.unlock(); setTracksOn(next); }} />
            <button className="icon" aria-pressed={full} title={full ? tr('Exit full screen (F)') : tr('Full screen (F)')} aria-label={full ? tr('Exit full screen') : tr('Full screen')} onClick={toggleFull}>
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6">{full
                ? <path d="M6 2v4H2M10 2v4h4M6 14v-4H2M10 14v-4h4" />
                : <path d="M2 6V2h4M14 6V2h-4M2 10v4h4M14 10v4h-4" />}</svg>
            </button>
          </div>

        </div>

      </section>
      {workspace === 'editor' && <EditorTimeline doc={cut.doc} program={program} analysis={analysis} index={index} onSeek={seek} playhead={editorPlayhead} clock={editorClock} meter={editorMeter} follow={editorFollow} time={currentTime}
        selected={cut.selected} onSelect={selectInCut} onEdit={cut.editCut} onCancelEdit={cut.cancelDraft} />}
      <section className="review-timeline" aria-label={tr('Timeline')} hidden={workspace === 'editor'}>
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

      {workspace === 'editor' && <SidePanel id="editor-inspector" kicker={tr('Editor')} title={tr('Inspector')} open={inspectorOpen} onClose={() => setInspectorOpen(false)} closeLabel={tr('Close the Inspector')}>
        {cut.proposal && <ProposalPanel proposal={cut.proposal} on={cut.proposalOn} onTick={cut.tick} onAccept={cut.accept} onReject={cut.reject} />}
        {cut.selected
          ? <SelectionInspector board={doc.id} doc={cut.doc} program={program} voice={cut.voice} sound={sound.status} selected={cut.selected} onEdit={cut.editCut} onSelect={selectInCut} error={cut.error} />
          : <CutSummary board={doc.id} doc={cut.doc} saved={doc.edit} voice={cut.voice} sound={sound.status} program={program} analysis={analysis} analysisError={analysisError} time={currentTime}
            onEdit={cut.editCut} onSelect={selectInCut} onSound={sound.refresh} onPropose={cut.propose} error={cut.error} />}
      </SidePanel>}

      <div id="workspace-panel-plan" role="tabpanel" aria-labelledby="workspace-tab-plan" hidden={workspace !== 'plan'}>
      <ViewToolbar<PlanView> tabs={{ id: 'plan-view', label: tr('Plan views'), items: PLAN_VIEWS, value: planView, onChange: setPlanView }} helpLabel={tr('About the Plan workspace')}
        help={tr('Storyboard overview contains the brief and its explanation. Specialist review, on the right, runs the reviewers and Regenerate the plan for changes across the storyboard. Selected scene contains the scene navigator, narration, visuals, and scene comments.')}>
        {doc.brief && <PanelToggle panel="specialists-panel" open={specialistsOpen} onToggle={() => { setRegenerateOpen(false); setSpecialistsOpen(open => !open); }} label={tr('Specialist review')}
          icon={<><circle cx="7" cy="7" r="2.6" /><path d="M2.5 16c.4-2.6 2.2-4.2 4.5-4.2s4.1 1.6 4.5 4.2" /><circle cx="14" cy="6" r="2.1" /><path d="M12.6 10.6c.5-.2.9-.3 1.4-.3 1.9 0 3.3 1.3 3.6 3.4" /></>}
          busy={!!specialists.running} busyTitle={tr('Reviewing…')} count={specialists.waiting} countTitle={tr('Waiting for you')} />}
        {doc.brief && <PanelToggle panel="regenerate-panel" open={regenerateOpen} onToggle={() => { setSpecialistsOpen(false); setRegenerateOpen(open => !open); }} label={tr('Regenerate')}
          icon={BUILD_ICON} busy={regenerate.running} busyTitle={tr('Regenerating…')} count={regenerate.waiting} countTitle={tr('Accepted notes, versions playing or a regenerated plan waiting')} />}
      </ViewToolbar>
      <div id="plan-view-panel-overview" role="tabpanel" aria-labelledby="plan-view-tab-overview" hidden={planView !== 'overview'}>
        {workspace === 'plan' && <PlanPanel doc={doc} onRefresh={onRefresh} onSeek={openPlanScene} />}
      </div>
      <div id="plan-view-panel-scene" role="tabpanel" aria-labelledby="plan-view-tab-scene" hidden={planView !== 'scene'}>
        {workspace === 'plan' && <SceneStrip doc={doc} index={index} onSelect={pick} />}
        <SelectedScenePlan doc={doc} index={index} active={workspace === 'plan' && planView === 'scene'} voice={voice.status} voiceError={voice.error} onVoiceRefresh={voice.refresh} onRefresh={onRefresh} onSeek={seekTo} onCue={seek} />
      </div>
      {/* Kept mounted in the Plan workspace so running reviews keep being followed while the panel is closed. */}
      {workspace === 'plan' && doc.brief && <SidePanel id="specialists-panel" kicker={tr('Plan')} title={tr('Specialist review')} open={specialistsOpen} onClose={() => setSpecialistsOpen(false)} closeLabel={tr('Close specialist review')}>
        <Specialists doc={doc} onRefresh={onRefresh} onSeek={openPlanScene} onStatus={setSpecialists} />
      </SidePanel>}
      {workspace === 'plan' && doc.brief && <SidePanel id="regenerate-panel" kicker={tr('Plan')} title={tr('Regenerate the plan')} open={regenerateOpen} onClose={() => setRegenerateOpen(false)} closeLabel={tr('Close Regenerate')}>
        <RegeneratePanel doc={doc} onRefresh={onRefresh} onStatus={(waiting, running) => setRegenerate({ waiting, running })} />
      </SidePanel>}
      </div>

      <div id="workspace-panel-sketch" role="tabpanel" aria-labelledby="workspace-tab-sketch" hidden={workspace !== 'sketch'}>
      <ViewToolbar helpLabel={tr('About the Sketch workspace')}
        help={tr('Review layout and timing in a simple 2D draft. Produce the styled version in 2D animatic.')} />
      {workspace === 'sketch' && <SceneStrip doc={doc} index={index} onSelect={pick} statuses={sketchStatuses} />}
        <Disclosure board={doc.id} name="sketch-sequence" title={tr('Whole sequence')} defaultOpen className="animatic-scope sequence-scope">
          <div role="region" aria-label={tr('Whole sequence')}>
          <AnimaticPanel scope="sequence" doc={doc} index={index} run={sketch} onRefresh={onRefresh} onWatch={() => { setView('sketch'); goTo(index); }} />
          </div>
        </Disclosure>
        <Disclosure board={doc.id} name="sketch-scene" title={`${tr('Selected scene')} · ${pad2(index + 1)} ${s.title}`} defaultOpen className="animatic-scope selected-scope">
          <div role="region" aria-label={tr('Selected scene')}>
          <AnimaticPanel scope="scene" doc={doc} index={index} run={sketch} onRefresh={onRefresh} onWatch={() => { setView('sketch'); goTo(index); }} />
          </div>
        </Disclosure>
      </div>

      <div id="workspace-panel-animatic" role="tabpanel" aria-labelledby="workspace-tab-animatic" hidden={workspace !== 'animatic'}>
      <ViewToolbar helpLabel={tr('About the 2D animatic workspace')}
        help={tr('2D animatic shows one scene at a time: the scene navigator, the scene in its look with its visual direction around the player, and its beats under it. On the right: Visual language holds the continuity rules and how things are depicted; the look chip shows the look\'s library reference and changes the look; Build draws the scenes left and connects the cuts; Codex review checks drawn scenes against their narration.')}>
        {!!doc.looks2d?.find(l => l.id === doc.look2d)?.direction && <PanelToggle panel="visual-language-panel" open={animaticPanel === 'language'} onToggle={() => toggleAnimaticPanel('language')} label={tr('Visual language')}
          icon={<><path d="M3 4.5h5.5a2 2 0 0 1 2 2V16a1.6 1.6 0 0 0-1.6-1.6H3ZM17 4.5h-5a2 2 0 0 0-2 2V16a1.6 1.6 0 0 1 1.6-1.6H17Z" /></>} />}
        <LookChip doc={doc} open={animaticPanel === 'look'} onToggle={() => toggleAnimaticPanel('look')} />
        {!!doc.look2d && <PanelToggle panel="build-panel" open={animaticPanel === 'build'} onToggle={() => toggleAnimaticPanel('build')} label={tr('Build')}
          icon={BUILD_ICON} busy={!!look2d.job} busyTitle={tr('Building…')} count={scenesLeft(doc).length} countTitle={tr('Scenes left to draw')} />}
        {!!doc.look2d && <PanelToggle panel="codex-review-panel" open={animaticPanel === 'review'} onToggle={() => toggleAnimaticPanel('review')} label={tr('Codex review')}
          icon={<><circle cx="8.5" cy="8.5" r="5.25" /><path d="m12.4 12.4 4.6 4.6M6.4 8.6l1.5 1.5 2.9-3" /></>}
          busy={visualReview.running} busyTitle={tr('Reviewing…')} count={visualReview.issues} countTitle={tr('Issues in the latest reviews')} />}
      </ViewToolbar>
      {workspace === 'animatic' && (doc.looks2d?.some(l => l.id === doc.look2d) ? <div className="animatic-fit">
        <SceneStrip doc={doc} index={index} onSelect={pick} statuses={lookStatuses} />
        <AnimaticScene doc={doc} index={index} run={look2d} voiceSrc={trackUrl} onPatch={onPatch} seekTo={playerSeek}
          commenting={animaticPanel === 'comments'} onComments={open => open ? setAnimaticPanel('comments') : toggleAnimaticPanel('comments')}
          review={visualReview.scenes[s.id]} onOpenReview={() => setAnimaticPanel('review')} building={animaticPanel === 'scene'} onBuild={() => toggleAnimaticPanel('scene')} />
      </div> : <ChooseLook doc={doc} run={look2d} onChoose={() => openWorkspace('look')} />)}
      {workspace === 'animatic' && !!doc.look2d && <SidePanel id="visual-language-panel" kicker={tr('2D animatic')} title={tr('Visual language')} open={animaticPanel === 'language'} onClose={() => setAnimaticPanel('')} closeLabel={tr('Close')}>
        <VisualLanguagePanel doc={doc} index={index} />
      </SidePanel>}
      {workspace === 'animatic' && !!doc.look2d && <SidePanel id="look-panel" kicker={tr('2D animatic')} title={tr('Look')} open={animaticPanel === 'look'} onClose={() => setAnimaticPanel('')} closeLabel={tr('Close the look panel')}>
        <LookPanel doc={doc} run={look2d} onChoose={() => { setAnimaticPanel(''); openWorkspace('look'); }} />
      </SidePanel>}
      {workspace === 'animatic' && !!doc.look2d && <SidePanel id="build-panel" kicker={tr('2D animatic')} title={tr('Build')} open={animaticPanel === 'build'} onClose={() => setAnimaticPanel('')} closeLabel={tr('Close Build')}>
        <BuildPanel doc={doc} run={look2d} />
      </SidePanel>}
      {workspace === 'animatic' && !!doc.look2d && <SidePanel id="scene-comments-panel" kicker={`${tr('2D animatic')} · ${s.title}`} title={`${tr('Comments')} · ${tr('Scene')} ${pad2(index + 1)}`} open={animaticPanel === 'comments'} onClose={() => setAnimaticPanel('')} closeLabel={tr('Close comments')}>
        <SceneComments doc={doc} index={index} run={look2d} onPatch={onPatch} onSeek={n => setPlayerSeek(p => ({ at: n.start, k: (p?.k ?? 0) + 1 }))} />
      </SidePanel>}
      {workspace === 'animatic' && !!doc.look2d && <SidePanel id="scene-build-panel" kicker={`${tr('2D animatic')} · ${s.title}`} title={`${tr('Build scene')} ${pad2(index + 1)}`} open={animaticPanel === 'scene'} onClose={() => setAnimaticPanel('')} closeLabel={tr('Close Build')}>
        <SceneBuildPanel doc={doc} index={index} run={look2d} onRefresh={onRefresh} />
      </SidePanel>}
      {workspace === 'animatic' && !!doc.look2d && <SidePanel id="codex-review-panel" kicker={tr('2D animatic')} title={tr('Codex review')} open={animaticPanel === 'review'} onClose={() => setAnimaticPanel('')} closeLabel={tr('Close Codex review')}>
        <AnimaticReview doc={doc} index={index} onSeek={t => { setView('look'); seekTo(t); }} onOpenScene={openAnimaticScene} onStatus={setVisualReview} />
      </SidePanel>}
      </div>

      <div id="workspace-panel-sequence" role="tabpanel" aria-labelledby="workspace-tab-sequence" hidden={workspace !== 'sequence'}>
      <ViewToolbar<SequenceView> tabs={{ id: 'sequence-view', label: tr('3D sequence views'), items: SEQUENCE_VIEWS, value: sequenceView, onChange: setSequenceView }}
        helpLabel={tr('About the 3D sequence workspace')}
        help={tr('Selected scene builds one scene as a 3D shot, as a CS Motion scene or in Blender, and renders it. Whole video in Blender puts every scene in one .blend, on one timeline: one world, shared materials, cameras that cut or travel from shot to shot.')} />
      {planWarning}
      <div id="sequence-view-panel-scene" role="tabpanel" aria-labelledby="sequence-view-tab-scene" hidden={sequenceView !== 'scene'}>
        {workspace === 'sequence' && <SceneStrip doc={doc} index={index} onSelect={pick} statuses={shotStatuses} />}
        <ShotPanel doc={doc} index={index} compiled={c} onPatch={onPatch} onRefresh={onRefresh} onSeek={goTo} />
      </div>
      <div id="sequence-view-panel-blender" role="tabpanel" aria-labelledby="sequence-view-tab-blender" hidden={sequenceView !== 'blender'}>
        <SequencePanel doc={doc} index={index} onPatch={onPatch} onRefresh={onRefresh} onSeek={goTo} onSeekTime={seekTo} selectedNote={selectedNote} onSelectNote={setSelectedNote} />
      </div>
      </div>

      <div id="workspace-panel-voice" role="tabpanel" aria-labelledby="workspace-tab-voice" hidden={workspace !== 'voice'}>
      <ViewToolbar helpLabel={tr('About the Voice-over workspace')}
        help={tr('Generate narration locally with Kokoro, Qwen3-TTS, or Silero. Preview a voice before recording your sections.') + ' ' + tr('Scene timing, on the right, sets the selected scene\'s speed and pauses sentence by sentence.')}>
        <PanelToggle panel="voice-timing-panel" open={timingOpen} onToggle={() => setTimingOpen(open => !open)} label={tr('Scene timing')} icon={TIMING_ICON} />
      </ViewToolbar>
      {workspace === 'voice' && <SceneStrip doc={doc} index={index} onSelect={pick} statuses={voiceStatuses} />}
      <VoicePanel selectedIndex={index} active={workspace === 'voice'} onBoardRefresh={onRefresh} doc={doc} status={voice.status} statusError={voice.error} onPatch={onPatch} onRefresh={voice.refresh} onSeek={seekTo} />
      {workspace === 'voice' && <SidePanel id="voice-timing-panel" kicker={`${tr('Voice-over')} · ${s.title}`} title={`${tr('Scene timing')} · ${tr('Scene')} ${pad2(index + 1)}`} open={timingOpen} onClose={() => setTimingOpen(false)} closeLabel={tr('Close scene timing')}>
            <div className="voice-timing" role="group" aria-label={tr('Voice timing')}>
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
            </div>
      </SidePanel>}
      </div>

      <div id="workspace-panel-sound" role="tabpanel" aria-labelledby="workspace-tab-sound" hidden={workspace !== 'sound'}>
      <ViewToolbar helpLabel={tr('About the Sound workspace')}
        help={tr('Add an instrumental background score and generate or upload the timed effects planned in each scene. Both preview with the storyboard and can be mixed into exported video.')} />
      {workspace === 'sound' && <SceneStrip doc={doc} index={index} onSelect={pick} statuses={soundStatuses} summary={soundSummary} />}
      <SoundPanel doc={doc} index={index} status={sound.status} statusError={sound.error} onRefresh={sound.refresh} onSeek={seekTo} />
      </div>

      <div id="workspace-panel-thumbnails" role="tabpanel" aria-labelledby="workspace-tab-thumbnails" hidden={workspace !== 'thumbnails'}>
      <ViewToolbar helpLabel={tr('About the Thumbnails workspace')}
        help={tr('Describe the thumbnail and pick an art direction: a model draws it as a still 1600 × 900 frame in that look\'s style. Each run adds versions; nothing is replaced.')} />
      {workspace === 'thumbnails' && <ThumbnailPanel doc={doc} onRefresh={onRefresh} onOpenLook={() => { setLookView('2d'); openWorkspace('look'); }} />}
      </div>

      <div id="workspace-panel-tags" role="tabpanel" aria-labelledby="workspace-tab-tags" hidden={workspace !== 'tags'}>
      <ViewToolbar helpLabel={tr('About the Tag Explorer workspace')}
        help={tr('Generate search phrases from the whole video, then rank each one with your channel’s TubeBuddy score.')} />
      {workspace === 'tags' && <TagExplorer doc={doc} />}
      </div>

      <div id="workspace-panel-final" role="tabpanel" aria-labelledby="workspace-tab-final" hidden={workspace !== 'final'}>
      {workspace === 'final' && <FinalReview doc={doc} manifest={voice.status?.manifest ?? null} look2d={look2d} voiceBusy={!!voice.status?.job && voice.status.job.kind !== 'preview'}
        onPatch={onPatch} onRefresh={onRefresh} onVoiceRefresh={voice.refresh} onOpen={(w, i) => { if (i !== undefined) pick(i); openWorkspace(w); }} onWatch={t => { if (lookDoc) setView('look'); audio.current!.unlock(); setVoiceOn(true); seekTo(t); setPlaying(true); }} />}
      </div>

      <div id="workspace-panel-export" role="tabpanel" aria-labelledby="workspace-tab-export" hidden={workspace !== 'export'}>
      <ViewToolbar helpLabel={tr('About the Export workspace')}
        help={tr('Rendered frame by frame on this computer\'s GPU, then saved as an MP4. Pick 2D or 3D below: each has its own export, progress and history.')} />
      <ExportPanel doc={doc} compiled={compiled} index={index} voice={voice.status} sound={sound.status} />
      </div>

      <div id="workspace-panel-objects" role="tabpanel" aria-labelledby="workspace-tab-objects" hidden={workspace !== 'objects'}>
      <ViewToolbar helpLabel={tr('About the Objects workspace')}
        help={tr('Objects are what a scene graph look draws with: the look\'s ready-made objects, plus objects made once for the things this video talks about. The same object is reused in every scene.')} />
        {workspace === 'objects' && <ObjectsPanel doc={doc} onRefresh={onRefresh} onOpenLook={() => { setLookView('2d'); openWorkspace('look'); }} />}
      </div>

      <div id="workspace-panel-assets" role="tabpanel" aria-labelledby="workspace-tab-assets" hidden={workspace !== 'assets'}>
      <ViewToolbar helpLabel={tr('About the Assets workspace')}
        help={tr('The real-world pictures the video shows and its look does not draw: company logos, photos of real people and places, screenshots. A model proposes them from the script, you accept the ones the video needs, and a model finds each picture among free sources and keeps it in the project. Logos end as SVGs or transparent PNGs; the 2D drawings show them with pic().')} />
        {workspace === 'assets' && <AssetsPanel doc={doc} onRefresh={onRefresh} onDoc={onReplace} onScene={i => { pick(i); openWorkspace('review'); }} />}
      </div>

      <div id="workspace-panel-look" role="tabpanel" aria-labelledby="workspace-tab-look" hidden={workspace !== 'look'}>
      <ViewToolbar<LookView> tabs={{ id: 'look-view', label: tr('Look views'), items: LOOK_VIEWS, value: lookView, onChange: setLookView }}
        helpLabel={tr('About the Look & style workspace')}
        help={tr('The look the video is produced in, in 2D or 3D. Choose or write one, try it in 2D on this video\'s scenes or in 3D as stills, then produce it: the 2D in the 2D animatic tab, the 3D under the player or in the 3D sequence tab. The mock stays as it is: it is the blocking of both.')} />
      {planWarning}
      <section id="look-view-panel-direction" role="tabpanel" aria-labelledby="look-view-tab-direction" hidden={lookView !== 'direction'}>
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
        <div className="look-next">
          <button type="button" className="quiet" onClick={() => setLookView('2d')}>{tr('Try it in 2D')} →</button>
          <button type="button" className="quiet" onClick={() => setLookView('3d')}>{tr('Test it in 3D')} →</button>
        </div>
      </section>
      <section id="look-view-panel-2d" role="tabpanel" aria-labelledby="look-view-tab-2d" hidden={lookView !== '2d'}>
        <Look2DTries doc={doc} index={index} run={look2d} onRefresh={onRefresh} onSeek={goTo} onUsed={setNotes} />
      </section>
      <section id="look-view-panel-3d" role="tabpanel" aria-labelledby="look-view-tab-3d" hidden={lookView !== '3d'}>
        <LookTestPanel doc={doc} artDirection={notes} playhead={() => T.current} onPatch={onPatch} onRefresh={onRefresh} onSeekTime={seekTo}
          onUseLook={look => { setNotes(look.notes); return onPatch({ look }); }} onNotes={setNotes} />
      </section>
      </div>

      <div id="workspace-panel-production" role="tabpanel" aria-labelledby="workspace-tab-production" hidden={workspace !== 'production'}>
      <ViewToolbar helpLabel={tr('About the Production notes workspace')}
        help={tr('What the plan says about making the video: its chapters, the shots that matter most, the rules every scene keeps, what is still open, and the renderer features the built shots asked for.')} />
      <div className="new-main sections production-notes">
        <Section n={1} title="Chapter markers" count={doc.chapters.length}>
          <ul className="chaps">{doc.chapters.map(h => <li key={h.id}><button type="button" className="tcode" title={tr('Go to this moment')} onClick={() => seekTo(chapterStart(doc, h.id))}>{timecode(chapterStart(doc, h.id))}</button><span>{h.title}</span></li>)}</ul>
        </Section>
        <Section n={2} title="Shots and continuity">
          <div className="points-grid">
            <Cell label="Hero shots, in priority order" empty="None named">{!!doc.production?.heroShots?.length && <ol className="prod-list">{doc.production.heroShots.map(h => <li key={h.title}><b>{h.title}</b> {h.text}</li>)}</ol>}</Cell>
            <Cell label="Continuity rules" empty="None named">{!!doc.production?.continuity?.length && <Chips items={doc.production.continuity} label="Continuity rules" />}</Cell>
          </div>
        </Section>
        <Section n={3} title="Open questions" count={doc.production?.openQuestions?.length ?? 0}>
          {doc.production?.openQuestions?.length ? <Chips items={doc.production.openQuestions} label="Open questions" /> : <p className="brief-empty">{tr('Nothing open')}</p>}
        </Section>
        <Section n={4} title="Renderer backlog" count={backlog.length} tip="Features the shots need and the renderer lacks collect here as shots are built: each run lists what its look asked for and the scene format could not express.">
          {backlog.length
            ? <ul className="chips backlog-list">{backlog.map(({ i, gap }) => <li key={`${i}:${gap}`} className="chip"><button type="button" className="link" onClick={() => goTo(i)}>{tr('SC')} {pad2(i + 1)}</button> <span className="chip-text">{gap}</span></li>)}</ul>
            : <p className="brief-empty">{tr('No gaps yet: they collect here as shots are built.')}</p>}
        </Section>
      </div>
      </div>

      <div id="workspace-panel-history" role="tabpanel" aria-labelledby="workspace-tab-history" hidden={workspace !== 'history'}>
      <section aria-labelledby="history-h" className="technical-details">
        <ViewToolbar helpLabel={tr('About the History workspace')} help={tr('This workspace will show the storyboard\'s history visually and let you roll it back.')}>
          <span className="badge" id="history-h">{tr('Planned')}</span>
        </ViewToolbar>
        <div className="technical-plan">
          <div className="technical-plan-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 3" /></svg>
          </div>
          <div>
            <h3>{tr('Every change to the storyboard, and a way back')}</h3>
            <p>{tr('This workspace will show the storyboard\'s history visually and let you roll it back.')}</p>
            <ul>
              <li>{tr('A timeline of every revision: who or what made it (plan, edit, comment, regenerate, specialist, timing) and when')}</li>
              <li>{tr('What each revision changed, scene by scene, shown as before and after')}</li>
              <li>{tr('Roll back the whole storyboard to any revision')}</li>
              <li>{tr('Roll back part of it: one scene, or one part of a scene such as its narration or visuals')}</li>
              <li>{tr('A rollback is kept as a new revision, so nothing in the history is lost')}</li>
            </ul>
            <p className="hint">{tr('This is a planning placeholder. The revision log is still kept for every change; it will be shown here.')}</p>
          </div>
        </div>
      </section>
      </div>

      <div id="workspace-panel-technical" role="tabpanel" aria-labelledby="workspace-tab-technical" hidden={workspace !== 'technical'}>
      <ViewToolbar helpLabel={tr('About the Technical details workspace')}
        help={tr('How the 2D animatic was made, and every job and model call run for this storyboard, live: their input, thinking, output and tool events.')} />
      <section aria-label={tr('Technical details')} className="technical-details">
        {!!doc.look2d && <div className="new-main sections"><AnimaticTechnical n={1} doc={doc} /></div>}
        {workspace === 'technical' && <DevMonitor board={doc.id} />}
      </section>
      </div>
        </main>
      </div>
    </div>
  );
}
