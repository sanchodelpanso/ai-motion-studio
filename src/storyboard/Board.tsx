import { DevMonitor } from './DevMonitor.tsx';
import { Aperture, BookOpen, Columns2, Camera as CameraIcon, Lightbulb, ListTree, Maximize, MessageSquare, Minimize, PanelRight, Pause, Play as PlayIcon, Redo2, Scissors, SearchCheck, SkipBack, SkipForward, SquareDashed, Timer, Undo2, Users, X, MessageSquareOff, History } from 'lucide-react';
import { openPerspectives } from '../looks/PerspectiveOverview.tsx';
import { tr } from '../i18n/index.ts';
import { BlenderMenu, useBlenderFrame, type BlenderEngine } from './BlenderFrame.tsx';
import { takeClock, visualTime } from './voice-timing.ts';
import { narrationJob, voiceApi } from '../voice/api.ts';
import { engineOf } from '../voice/engines.ts';
import { speakable } from '../voice/script.ts';
import { approveCharacters } from './ElevenVoice.tsx';
import { dubSpokenWhole, dubbedBoard, sameMoment } from './dub.ts';
import { DubPanel, LanguageBar } from './DubPanel.tsx';
import { VoiceMenu } from './VoiceVariants.tsx';
import AnimaticReview, { type ReviewSummary } from './AnimaticReview.tsx';
import { Disclosure, readUI, writeUI, useUIState } from './ui-state.tsx';
import { planProblems } from './edit.ts';
import { RegeneratePanel } from './RegeneratePanel.tsx';
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, memo, type ReactNode } from 'react';
import { onChatGoto, openAsset, providePageContext } from '../chat/context.ts';
import { useSoundStatus, type SoundKind } from '../sound/state.ts';
import { Cell, Chips, Section } from './Sections.tsx';
import { HelpButton, PanelToggle, SceneStrip, SidePanel, ViewToolbar, WorkspaceRail, WorkspaceTitle, EmptyState, WORKSPACES, rememberWorkspace, shownWorkspaces, type Workspace } from './Navigation.tsx';
import { show3d } from './features.ts';
import StillsPanel, { stillAt, stillsSceneStatuses } from './StillsPanel.tsx';
import { boardApi, chapterDraftApi, planApi, stillsApi } from './api.ts';
import { ENGINE_LABEL, useEngine } from './engine.tsx';
import TitleEditor from './TitleEditor.tsx';
import { Look2DTries, lookSceneStatuses, useLook2D } from './Look2D.tsx';
import ReviewerComments, { CommentTabs, reviewerComments, type CommentStatus, type CommentTab } from './ReviewerComments.tsx';
import { AnimaticScene, AnimaticTechnical, BUILD_ICON, BuildPanel, ChapterBuild, LookChip, LookPanel, NoVideoLook, SceneBuildPanel, SceneComments, scenesLeft, VisualLanguagePanel } from './Animatic2D.tsx';
import ExportPanel from './ExportPanel.tsx';
import LessonExport from './LessonExport.tsx';
import ThumbnailPanel from './ThumbnailPanel.tsx';
import YouTubePanel from './YouTubePanel.tsx';
import ShortsPanel from './ShortsPanel.tsx';
import MotionGraph from './MotionGraph.tsx';
import { LessonView } from './LessonView.tsx';
import MotionComponents, { OBJECTS_VIEWS, isObjectsView, type ObjectsView } from './MotionComponents.tsx';
import { ChapterDraftDialog, ChapterTakeSwitch } from './ChapterDraft.tsx';
import { ReviewLoopButton } from './ReviewLoop.tsx';
import { TakePicker } from './TakePicker.tsx';
import { RevisionPicker } from './Revisions.tsx';
import { chapterTakes, drawnTakes, type ChapterDraft, type ChapterPlay } from './chapter-draft.ts';
import FinalReview from './FinalReview.tsx';
import OverviewPanel from './OverviewPanel.tsx';
import LookTestPanel from './LookTestPanel.tsx';
import PlanPanel from './PlanPanel.tsx';
import GraphPlan from './GraphPlan.tsx';
import NarrationHistory from './NarrationHistory.tsx';
import SelectedScenePlan from './SelectedScenePlan.tsx';
import MotionLook from './MotionLook.tsx';
import RefStrip from './RefStrip.tsx';
import SequencePanel from './SequencePanel.tsx';
import ShotPanel from './ShotPanel.tsx';
import VoicePanel from './VoicePanel.tsx';
import SoundPanel from './SoundPanel.tsx';
import { ObjectsPanel } from './ObjectsPanel.tsx';
import AssetsPanel from './AssetsPanel.tsx';
import { useAssetImages } from './asset-images.ts';
import { dubSceneStatuses, shotSceneStatuses, slowedBy, soundSceneStatuses, voiceSceneStatuses } from './scene-status.ts';
import { EditorTimeline } from '../editor/EditorTimeline.tsx';
import { CutSummary, SelectionInspector } from '../editor/Inspector.tsx';
import { ProposalPanel } from '../editor/AssistPanel.tsx';
import { editPoints, frameTimecode, nextEditPoint, stepFrames } from '../editor/timeline-math.ts';
import { useAnalysis } from '../editor/useAnalysis.ts';
import { loadMotionPlayback, paintFocus, paintGraph, paintOverlap, playedMotionScene, setLookTrial, useMotionPlayback } from '../mg/playback.ts';
import { greyFrame } from '../mg/focus-view.ts';
import { LIGHT_GROUPS, LookKnobs } from './LookKnobs.tsx';
import { DEFAULT_ORBIT, keyLight, lightNoteText, nodeMark, orbitFrom, panBy, paintCameraView, tryLight, type CameraNav, type CameraViewMode } from '../mg/camera-view.ts';
import { CameraComments } from './CameraComments.tsx';
import { LightComment } from './LightComment.tsx';
import { ProjectExport } from './ProjectExport.tsx';
import { useVoiceStatus } from './voice-state.ts';
import { ProgramPlayer } from '../editor/ProgramPlayer.ts';
import { useCut } from '../editor/useCut.ts';
import { SKETCH_FONTS, drawGuides, drawSketch, drawnInLook, type FrameNode } from './sketches/index.ts';
import { changedSinceDrawn } from './staleness.ts';
import { SceneCommentsButton, noteArea, noteState, noteWords, sceneNotes, typing, type SceneClock } from './ScenePlayer.tsx';
import NotePictures, { MAX_NOTE_PICTURES, imagesIn } from './NotePictures.tsx';
import { areaPicture, onSplitMessage, paneSide, splitSend, type SplitMessage } from './SplitView.tsx';
import { api as devApi } from './dev-server.ts';
import { activeTake, chapterStart, durationOf, fpsOf, frameOf, framesWords, noteFrameList, noteFrames, type EditNote, isPause, pad2, pauseSeconds, sceneAt, shotName, takeFrameUrl, takeUrl, timecode, timecodeTenths, wordCount, type NarrationItem, type ChapterTheme, type StoryboardDoc, type StoryboardPatch, hasOwnLook, noteImages, openNotes, sceneLookOf } from './types.ts';

const NO_DRAFTS: ChapterDraft[] = [];
/** A dub's cut is never edited, so it never hands back a voice-over. */
const NO_VOICE = () => undefined;

/** The 3D features, on unless turned off in Settings (which reloads the page). */
const ON_3D = show3d();
/**
 * What the frame shows: each scene as it plays in the video (the take it plays, whatever made it: drawn in a look, from
 * its motion graph or rendered in Blender), what the voice is on in it (the Focus view), what does not fit in it (the
 * Overlap view), its motion graph as boxes, or its stills.
 */
type View = 'render' | 'focus' | 'overlap' | 'graph' | 'camera' | 'stills';
/** The views that show a scene's motion graph: a video made before videos were graphs has none of them. */
const GRAPH_VIEWS: View[] = ['focus', 'overlap', 'graph', 'camera'];
/** What the 2D animatic's frame shows, on this computer: the render unless the graph or the stills were chosen. */
const VIEW_KEY = 'cs-motion.storyboard.animatic-view';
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
const VOICE_VIEWS = [
  { id: 'voice', label: tr('Voice') },
  { id: 'studio', label: tr('Recording studio') },
] as const;
type VoiceView = typeof VOICE_VIEWS[number]['id'];
const YOUTUBE_VIEWS = [
  { id: 'channel', label: tr('On YouTube') },
  { id: 'details', label: tr('Title, description & tags') },
] as const;
type YoutubeView = typeof YOUTUBE_VIEWS[number]['id'];
const ALL_LOOK_VIEWS = [
  { id: '2d', label: tr('In 2D') },
  { id: '3d', label: tr('In 3D') },
] as const;
type LookView = typeof ALL_LOOK_VIEWS[number]['id'];
const LOOK_VIEWS = ALL_LOOK_VIEWS.filter(v => ON_3D || v.id !== '3d');
/** Icons for the side panels the workspaces open from their toolbars. */
/** The cut's timeline, under the 2D animatic's player: View plays and scrubs it, Edit changes the cut. */
type EditorMode = 'view' | 'edit';
const EDITOR_MODES: { id: EditorMode; label: string; title: string }[] = [
  { id: 'view', label: tr('View only'), title: tr('Watch and scrub the video: nothing on the timeline can be changed') },
  { id: 'edit', label: tr('Edit'), title: tr('Change the cut: drag sentences, pauses, music and effects on the timeline, and set levels in the Inspector') },
];
const INSPECTOR_ICON = <PanelRight />;
const TIMING_ICON = <Timer />;
const TRACKS_KEY = 'cs-motion.storyboard.tracks';
/** The audio tracks the preview can play, each on or off. */
type AudioTrack = 'voice' | SoundKind;
const AUDIO_TRACKS: { id: AudioTrack; label: string }[] = [{ id: 'voice', label: tr('Voice-over') }, { id: 'music', label: tr('Music') }, { id: 'effects', label: tr('Effects') }];
const VIEWS: { id: View; label: string; title: string }[] = [
  { id: 'render', label: tr('Render'), title: tr('Each scene as it plays in the video: the take it plays, drawn in its look, from its motion graph or rendered in Blender') },
  { id: 'focus', label: tr('Focus'), title: tr('Each scene with its colour taken out and only what the voice is on filled in, each subject in a colour of its own: is the subject the biggest thing in the middle? The dashed box is the centre zone, the ring the subject’s middle (coral when it is outside the zone). Hatched amber in a dotted outline: something the voice has left behind that still shows, with the seconds it has stood unused') },
  { id: 'overlap', label: tr('Overlap'), title: tr('Each scene with a margin of the world round the frame (the white line), its colour taken out, and only what does not fit marked. Pink, cross-hatched: the part of a thing another thing hides. Orange: the part of a thing past the frame’s edge. A thing coming in, going out or travelling is not marked, nor is anything against the edge while the camera travels') },
  { id: 'graph', label: tr('Graph'), title: tr('Each scene’s motion graph, every node as its box where it plays: through the camera, or a 3D world seen from above') },
  { id: 'stills', label: tr('Stills'), title: tr('The stills the chat drew, one per beat; the scene as it plays where it has none') },
];
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
/** A hidden workspace's panel kept mounted (its state kept) but not rendered again while hidden: the board renders every
 *  second as the video plays, and a heavy panel out of sight cost a dropped frame each time. Shown, it renders as it is. */
const Frozen = memo(({ children }: { frozen: boolean; children: ReactNode }) => <>{children}</>, (_, next) => next.frozen);

/** Which audio tracks the preview plays: a dropdown of checkboxes, one to a track. */
function TrackMenu({ tracks, on, onChange, languages, language, onLanguage }: { tracks: { id: AudioTrack; label: string; has: boolean; why: string }[]; on: AudioTrack[]; onChange(next: AudioTrack[]): void;
  /** The voice-over's languages, its own first (id ''), when it has dubs: the one chosen plays, the picture on its timing. */
  languages: { id: string; label: string }[]; language: string; onLanguage(id: string): void }) {
  const playing = tracks.filter(t => t.has && on.includes(t.id)), spoken = languages.find(l => l.id === language);
  // Each player has its menu: radios named alike would be one group across both.
  const group = useId();
  /** Another language rebuilds most of the page: after the click is done with, and with no selection left in the menu. */
  const switchLanguage = (id: string) => { window.getSelection()?.removeAllRanges(); setTimeout(() => onLanguage(id)); };
  return <details className="dropdown track-menu">
    <summary title={tr('Audio tracks to play with the preview')}>{tr('Audio')}: {playing.length ? playing.map(t => t.id === 'voice' && language && spoken ? `${t.label} (${spoken.label})` : t.label).join(', ') : tr('off')}</summary>
    {/* Pressing on the items starts no text selection (the click still goes through): a selection left in the menu
        while a language change rebuilt the page crashed it in Chromium. */}
    <div className="track-menu-list" onMouseDown={e => e.preventDefault()}>
      {languages.length > 1 && <div className="track-menu-group" role="radiogroup" aria-label={tr('Voice-over language')}>
        {languages.map(l => <label key={l.id}><input type="radio" name={group} checked={l.id === language} onChange={() => switchLanguage(l.id)} /><span>{l.label}</span>{!l.id && <small>{tr('original')}</small>}</label>)}
      </div>}
      <div className="track-menu-group" role="group" aria-label={tr('Audio tracks to play')}>
        {tracks.map(t => <label key={t.id} className={t.has ? '' : 'off'} title={t.why}>
          <input type="checkbox" checked={t.has && on.includes(t.id)} disabled={!t.has} onChange={e => onChange(e.target.checked ? [...on, t.id] : on.filter(x => x !== t.id))} />
          <span>{t.label}</span>{!t.has && <small>{t.why}</small>}
        </label>)}
      </div>
    </div>
  </details>;
}
/** The speeds the video plays at (J and L shuttle from there). */
const RATES = [0.5, 0.75, 1, 1.25, 1.5, 2];
/** How fast the video plays: a dropdown of speeds, as the audio tracks are chosen. */
function SpeedMenu({ rate, onChange }: { rate: number; onChange(rate: number): void }) {
  const group = useId();
  return <details className="dropdown track-menu speed-menu">
    <summary title={tr('Playback speed (< and > step it)')} aria-label={`${tr('Playback speed')}: ${rate}×`}>{rate}×</summary>
    <div className="track-menu-list" onMouseDown={e => e.preventDefault()}>
      <div className="track-menu-group" role="radiogroup" aria-label={tr('Playback speed')}>
        {RATES.map(r => <label key={r}><input type="radio" name={group} checked={r === rate}
          onChange={e => { onChange(r); e.currentTarget.closest('details')?.removeAttribute('open'); }} /><span>{r === 1 ? tr('Normal') : `${r}×`}</span></label>)}
      </div>
    </div>
  </details>;
}
/** View or Edit, at the head of the cut's timeline: a pair of radio buttons, ← and → move between them. */
function ModeSwitch({ value, onChange }: { value: EditorMode; onChange(mode: EditorMode): void }) {
  return <span className="editor-mode" role="radiogroup" aria-label={tr('Timeline mode')}>
    {EDITOR_MODES.map((m, k) => <button key={m.id} type="button" role="radio" aria-checked={value === m.id} tabIndex={value === m.id ? 0 : -1} title={m.title}
      onClick={() => onChange(m.id)} onKeyDown={e => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        const next = EDITOR_MODES[(k + 1) % EDITOR_MODES.length];
        onChange(next.id);
        (e.currentTarget.parentElement?.children[EDITOR_MODES.indexOf(next)] as HTMLElement | undefined)?.focus();
      }}>{m.label}</button>)}
  </span>;
}
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** A chapter's theme under its marker: its colours, then what its scenes show their own way. The chat sets it. */
const ChapterThemeLine = ({ theme }: { theme: ChapterTheme }) => (
  <p className="chap-theme">
    <span className="visually-hidden">{tr('Chapter theme')}: </span>
    {theme.colours.map(c => <i key={c.hex} className="chap-swatch" style={{ background: c.hex }} title={`${c.hex} · ${c.means}`} aria-hidden="true" />)}
    {theme.brief}
  </p>
);

const Play = ({ playing }: { playing: boolean }) => playing ? <Pause className="filled" /> : <PlayIcon className="filled" />;

interface Props {
  doc: StoryboardDoc;
  onPatch(patch: StoryboardPatch): Promise<void>;
  onRefresh(): void;
  /** The board as the server saved it, after an edit made elsewhere than a patch (the Editor's). */
  onReplace(doc: StoryboardDoc): void;
  /** The voice runs the server reports for this board and whether each has ended; a change reads the voice-over again (voice-state.ts). */
  voiceRuns?: string;
}

/** The fewest pictures a second the player draws while it plays or the playhead is dragged. */
const PICTURES = 30;

/** An HTML stage's page (doc.stage): its size in CSS px, and what it puts on its window. */
const STAGE_W = 1920;
type StageWindow = Window & { __stage?: { ready?: Promise<unknown>; seek(t: number): void } };

export default function Board({ doc, onPatch, onRefresh, onReplace, voiceRuns }: Props) {
  // The HTML stage's take that plays (doc.stage): the first, until another is picked in the frame.
  const [stageTake, setStageTake] = useUIState<string>(doc.id, 'stage-take', doc.stage?.takes[0]?.id ?? '');
  const stagePlayed = doc.stage?.takes.find(k => k.id === stageTake) ?? doc.stage?.takes[0];
  const stageLive = useRef({ scenes: [] as string[], src: '' });
  stageLive.current = { scenes: doc.stage?.scenes ?? [], src: stagePlayed?.src ?? '' };
  const [workspace, setWorkspace] = useUIState<Workspace>(doc.id, 'workspace', doc.kind === 'lesson' ? 'lesson' : 'overview', v => shownWorkspaces(doc).some(w => w.id === v));
  /** The title being edited, in About this storyboard. */
  const [renaming, setRenaming] = useState(false);
  /** Export project, opened from About this storyboard. */
  const [exporting, setExporting] = useState(false);
  // The address says the tab too, so a reload, Back or a copied link opens the board where it was.
  useEffect(() => {
    const url = new URL(location.href);
    if (url.searchParams.get('tab') === workspace) return;
    url.searchParams.set('tab', workspace);
    history.replaceState(history.state, '', url);
  }, [workspace]);
  /**
   * The cut's timeline under the 2D animatic's player, opened from its head; it plays the video (View) or changes its
   * cut (Edit). Both are remembered on this computer.
   */
  const [timelineOpen, setTimelineOpen] = useUIState('', 'animatic.timeline', false, v => typeof v === 'boolean');
  const [editorMode, setEditorMode] = useUIState<EditorMode>('', 'editor.mode', 'view', v => EDITOR_MODES.some(m => m.id === v));
  /**
   * The 2D animatic in full screen: its player, and the timeline under it while it is shown there (T, or the scissors
   * among the player's controls), whether or not it is open on the page.
   */
  const [full, setFull] = useState(false);
  const [timelineFull, setTimelineFull] = useUIState('', 'animatic.timeline-full', false, v => typeof v === 'boolean');
  const timelineShown = workspace === 'animatic' && (full ? timelineFull : timelineOpen);
  // The language the video plays in: its own, or a dub (src/storyboard/dub.ts), the same on every player of the board.
  const [dubId, setDubId] = useUIState<string>(doc.id, 'dub', '', v => typeof v === 'string');
  const dub = doc.dubs?.find(d => d.id === dubId) ?? null;
  // A dub plays as spoken: its cut is the board's, edited in the board's own language.
  const editing = timelineShown && editorMode === 'edit' && !dub;
  const [planView, setPlanView] = useUIState<PlanView>(doc.id, 'plan-view', 'overview', v => PLAN_VIEWS.some(view => view.id === v));
  const [sequenceView, setSequenceView] = useUIState<SequenceView>(doc.id, 'sequence-view', 'scene', v => SEQUENCE_VIEWS.some(view => view.id === v));
  const [lookView, setLookView] = useUIState<LookView>(doc.id, 'look-view', '2d', v => LOOK_VIEWS.some(view => view.id === v));
  /** The Objects workspace's view: the component studio, the catalog of stills, or the nodes by scene. */
  const [objectsView, setObjectsView] = useUIState<ObjectsView>(doc.id, 'objects.view', 'studio', isObjectsView);
  /** The cut's Inspector, on the right while editing. */
  const [inspectorOpen, setInspectorOpen] = useState(false);
  /** A beat let go on the cut's timeline somewhere else, waiting to be confirmed. */
  /** The chapter being drawn freestyle, from the icon on its name in the 2D animatic's scene strip. */
  const [freestyle, setFreestyle] = useState<string | null>(null);
  /** Voice-over's side panel: the selected scene's per-sentence speed and pauses. */
  const [timingOpen, setTimingOpen] = useState(false);
  const [voiceView, setVoiceView] = useUIState<VoiceView>(doc.id, 'voice-view', 'voice', v => VOICE_VIEWS.some(view => view.id === v));
  const [youtubeView, setYoutubeView] = useUIState<YoutubeView>(doc.id, 'youtube-view', 'channel', v => YOUTUBE_VIEWS.some(view => view.id === v));
  /** The Recording studio, in place of the voice-over's view; a language's narration has none. */
  const studioView = !dub && voiceView === 'studio';
  const [detailsOpen, setDetailsOpen] = useState(false);
  /** What Specialist review shows: the selected scene's suggestions, as the scene strip picks it, unless another is chosen. */
  /** The Regenerate panel: what asks for the plan to be regenerated, and whether it is being. */
  const [regenerateOpen, setRegenerateOpen] = useState(false);
  const [regenerate, setRegenerate] = useState({ waiting: 0, running: false });
  /** The 2D animatic's side panel open, one at a time: its look, building it whole or the scene, or Codex's review. */
  const [animaticPanel, setAnimaticPanel] = useState<'' | 'language' | 'look' | 'build' | 'scene' | 'comments' | 'video-comments' | 'review'>('');
  /** A moment to show in the 2D scene player, asked from its comments (k makes the same moment asked again new). */
  const [playerSeek, setPlayerSeek] = useState<{ at: number; k: number } | null>(null);
  /** A beat clicked on the timeline, to open beside the player (n makes the same beat asked again new). */
  /** Which of the scene's comments its panel shows: the creator's for the agent, or the reviewers'. */
  const [commentTab, setCommentTab] = useState<CommentTab>('agent');
  /** Which of the creator's comments it lists by how they stand: the open ones, unless asked for the closed or rejected. */
  const [commentStatus, setCommentStatus] = useState<CommentStatus>('open');
  const toggleAnimaticPanel = (panel: 'language' | 'look' | 'build' | 'scene' | 'comments' | 'video-comments' | 'review') => {
    // The panels over the right of the page take turns with the Inspector.
    setInspectorOpen(false);
    setAnimaticPanel(open => open === panel ? '' : panel);
  };
  const [visualReview, setVisualReview] = useState<ReviewSummary>({ running: false, issues: 0, scenes: {} });
  const workspaceTop = useRef<HTMLDivElement>(null);
  /**
   * A try handed to the 2D animatic to produce the video in: chosen there (in the Look panel when the video has a look
   * already), and the animatic opened. The video's own look just opens.
   */
  const useForVideo = (look: string) => {
    if (look !== doc.look2d) {
      writeUI(doc.id, 'produce-source', `try:${look}`);
      if (doc.look2d) setAnimaticPanel('look');
    }
    openWorkspace('animatic');
  };
  useEffect(() => rememberWorkspace(workspace), [workspace]);
  const openWorkspace = (next: Workspace) => {
    setWorkspace(next);
    if (next !== 'animatic') setPlaying(false);
    const top = workspaceTop.current?.getBoundingClientRect().top ?? 0;
    if (top < 112) workspaceTop.current?.scrollIntoView({ block: 'start' });
  };
  const T = useRef(readUI(doc.id, 'playhead', doc.start ?? 0, v => Number.isFinite(v) && v >= 0 && v < doc.duration));
  const [index, setIndex] = useState(() => sceneAt(doc, T.current));
  /**
   * The 2D animatic fills the window below where it starts, whatever sits above it, so the player gets every pixel of
   * height there is: measured when it shows, when the window resizes and when what is above it changes size. With the
   * cut's timeline open, the player gives it room down to a frame still worth watching (about 240 px high), and the page
   * scrolls past that.
   */
  const animaticFit = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = animaticFit.current;
    if (!el || workspace !== 'animatic') return;
    // Narrow windows stack the player and its panels and scroll (the stylesheet's height: auto): left alone there.
    const fit = () => {
      if (window.innerWidth <= 1000) { el.style.height = ''; return; }
      const top = el.getBoundingClientRect().top + window.scrollY, timeline = el.querySelector<HTMLElement>(':scope > .cut-panel');
      el.style.height = `${Math.max(timeline ? timeline.offsetHeight + 380 : 560, window.innerHeight - top - 16)}px`;
    };
    fit();
    const above = new ResizeObserver(fit);
    for (let n: Element | null = el; n && n !== document.body; n = n.parentElement) if (n.previousElementSibling) above.observe(n.previousElementSibling);
    const timeline = el.querySelector(':scope > .cut-panel');
    if (timeline) above.observe(timeline);
    window.addEventListener('resize', fit);
    return () => { above.disconnect(); window.removeEventListener('resize', fit); };
  }, [workspace, doc.id, timelineShown]);
  // The timeline opened by its button is scrolled into view, the player above it; one remembered open is left where the page starts.
  const revealTimeline = useRef(false);
  useEffect(() => {
    if (!timelineOpen || !revealTimeline.current) return;
    revealTimeline.current = false;
    document.getElementById('animatic-timeline')?.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'nearest' });
  }, [timelineOpen]);
  const [second, setSecond] = useState(0);
  /** The playhead to a tenth of a second: what the comments' areas on the video follow. */
  const [tenth, setTenth] = useState(0);
  /** Whether open comments show on the video, as the canvas scene player has it (the same setting). */
  const [notesOnVideo, setNotesOnVideo] = useUIState('', 'player.comments', true, v => typeof v === 'boolean');
  const [playing, setPlaying] = useState(false);
  // It plays at normal speed, straight on, until J, K and L shuttle it (backwards too, silently).
  const loop: boolean = false, guides: boolean = false;
  const [speed, setSpeed] = useState(1);
  /** The speed chosen for playing (the menu among the controls, < and >), which J, K and L shuttle from. */
  const [rate, setRate] = useUIState('', 'player.rate', 1, v => RATES.includes(v));
  const [view, setView] = useState<View>(() => {
    let kept = '';
    try { kept = localStorage.getItem(VIEW_KEY) ?? ''; } catch { /* the default */ }
    // kept before the frame showed takes: the sketch was the stills, and 2D, 3D and Compare are the render now
    return kept === 'focus' || kept === 'overlap' || kept === 'graph' || kept === 'camera' || kept === 'stills' ? kept : kept === 'sketch' ? 'stills' : 'render';
  });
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
  const voice = useVoiceStatus(doc.id, voiceRuns);
  const dubAudio = dub ? voice.status?.dubs?.[dub.id] ?? null : null;
  const dubbed = useMemo(() => dub ? dubbedBoard(doc, dub, dubAudio) : null, [doc, dub, dubAudio]);
  /** The board as it plays: itself, or retimed for its dub's voice. The playhead's time is on its timing. */
  const play = dubbed?.doc ?? doc;
  /** Another language chosen: the playhead stays at the same moment of the video. */
  const chooseDub = (id: string) => {
    const next = doc.dubs?.find(d => d.id === id), to = next ? dubbedBoard(doc, next, voice.status?.dubs?.[next.id] ?? null) : null;
    T.current = clamp(sameMoment(T.current, dubbed, to), 0, (to?.doc ?? doc).duration - 0.001);
    setDubId(next ? next.id : '');
    audio.current?.jump();
    // its audio as it is now: a dub made, or made again, since this page last asked has no audio here yet (the page asks once, when it opens)
    if (next) void voice.refresh();
  };
  /** V in the player steps the voice-over through the board's own and its variants (Shift+V back), at the same moment, to compare them. */
  const [voiceFlash, setVoiceFlash] = useState(0);
  const stepVoice = useRef<(by: number) => void>(() => undefined);
  stepVoice.current = by => {
    const ids = ['', ...(doc.dubs ?? []).map(d => d.id)];
    if (ids.length < 2) return;
    chooseDub(ids[(Math.max(0, ids.indexOf(dubId)) + by + ids.length) % ids.length]);
    setVoiceFlash(n => n + 1);
  };
  // A dub that is chosen (kept from before, or made since this page asked) without its audio in the status held here: asked once more.
  const askedDub = useRef('');
  useEffect(() => {
    if (dub && voice.status && !voice.status.dubs?.[dub.id] && askedDub.current !== dub.id) { askedDub.current = dub.id; void voice.refresh(); }
  }, [dub, voice]);
  /** A moment of the board's own timing, on the timing it plays now. */
  const onPlay = (t: number) => dubbed ? sameMoment(t, null, dubbed) : t;
  /** A patch from what plays the dub: the notes it adds are at moments of the dub, saved at the board's. */
  const patchFromPlay = useCallback((patch: StoryboardPatch) => {
    if (!dubbed || !patch.notes?.add) return onPatch(patch);
    const board = (t: number) => Math.round(sameMoment(t, dubbed, null) * 100) / 100;
    return onPatch({ ...patch, notes: { ...patch.notes, add: patch.notes.add.map(n => ({ ...n, start: board(n.start), end: board(n.end) })) } });
  }, [dubbed, onPatch]);
  const sound = useSoundStatus(doc.id);
  // The Stills workspace: the stills the chat drew in the look, one per beat (the sketch mock is gone, MG-20).
  const sketchStatuses = useMemo(() => stillsSceneStatuses(doc), [doc]);
  const look2d = useLook2D(doc.id, doc.looks2d);
  const lookStatuses = useMemo(() => lookSceneStatuses(doc, look2d), [doc, look2d.job]);
  // A chapter drawn freestyle plays its take in the 2D animatic: in its scenes not drawn in their look yet (Auto), or
  // as the creator switched it on the chapter's name. The takes are kept beside the storyboard, which does not change.
  const [drafts, setDrafts] = useState<{ board: string; list: ChapterDraft[]; drawing: boolean }>({ board: doc.id, list: [], drawing: false });
  const loadDrafts = useCallback(() => {
    chapterDraftApi.status(doc.id).then(st => setDrafts({ board: doc.id, list: st.drafts, drawing: !!st.job }), () => undefined);
  }, [doc.id]);
  // Read on opening the 2D animatic and when the drafts dialog closes, and every few seconds while a chapter is drawn.
  useEffect(() => { if (workspace === 'animatic' && !freestyle) loadDrafts(); }, [workspace, freestyle, loadDrafts]);
  useEffect(() => {
    if (!drafts.drawing || workspace !== 'animatic') return;
    const timer = setInterval(loadDrafts, 4000);
    return () => clearInterval(timer);
  }, [drafts.drawing, workspace, loadDrafts]);
  const draftList = drafts.board === doc.id ? drafts.list : NO_DRAFTS;
  const [chapterPlays, setChapterPlays] = useUIState<Record<string, ChapterPlay>>(doc.id, 'chapter-takes', {}, v => !!v && !Array.isArray(v));
  const drafted = useMemo(() => chapterTakes(doc, draftList, chapterPlays), [doc, draftList, chapterPlays]);
  // Takes are timed to the board's chapters: under a dub, the board with its takes is retimed as the board is.
  const playedTakes = useMemo(() => dub && drafted.doc !== doc ? { ...drafted, doc: dubbedBoard(drafted.doc, dub, dubAudio).doc } : dubbed ? { ...drafted, doc: play } : drafted, [drafted, doc, dub, dubAudio, dubbed, play]);
  const playChapter = (chapter: string, play: ChapterPlay) => setChapterPlays(p => ({ ...p, [chapter]: play }));
  // The strip says which scenes play a take, over what their look says of them.
  const animaticStatuses = useMemo(() => !Object.keys(drafted.byScene).length ? lookStatuses : doc.scenes.map((x, i) => {
    const t = drafted.byScene[x.id];
    return t ? { label: tr('Chapter draft'), detail: `plays its stretch of the chapter's draft “${t.take.title}”${t.drawn.includes(x.id) ? ', over its drawing' : ''}`, tone: 'take' } : lookStatuses?.[i];
  }), [doc, lookStatuses, drafted]);
  const [selectArea, setSelectArea] = useState(false);
  /** The frame objects list beside the frame: opened and closed by its own button only (play and the area comment leave it as it is). */
  const [objectsOpen, setObjectsOpen] = useState(false);
  const [marquee, setMarquee] = useState<{ x0: number, y0: number, x1: number, y1: number } | null>(null);
  /** The frames picked on the timeline to comment on (its C mode), until the comment is sent or let go. */
  const [commentFrames, setCommentFrames] = useState<number[] | null>(null);
  /** A comment's area being redrawn on the picture (Edit area on its card): the box as it stands, in frame fractions. */
  const [areaEdit, setAreaEdit] = useState<{ id: string; box: { x0: number; y0: number; x1: number; y1: number }; was?: { x0: number; y0: number; x1: number; y1: number } } | null>(null);
  const [showAreaDialog, setShowAreaDialog] = useState(false);
  const [areaText, setAreaText] = useState('');
  // A picture with the area comment (a reference to match, a sketch of the change), uploaded as it is attached.
  const [areaImages, setAreaImages] = useState<string[]>([]);
  const [areaImageBusy, setAreaImageBusy] = useState(false);
  const [areaImageError, setAreaImageError] = useState('');
  /** A comment open for editing from its label on the video: its words (the area stays as it was) and its picture. */
  const [editingNote, setEditingNote] = useState<{ id: string; n: number; words: string; images: string[] } | null>(null);
  const [frameObjects, setFrameObjects] = useState<FrameNode[]>([]);
  const [hoverObject, setHoverObject] = useState<FrameNode | null>(null);
  // The 2D in the look it is produced in, drawn over the mock: what the Look view plays.
  const produced = doc.looks2d?.find(l => l.id === doc.look2d);
  const lookDoc = useMemo(() => produced ? drawnInLook(play, produced, { video: true }) : null, [play, produced]);
  // One player for the whole cut: voice, music and effects, as the Program lays them out.
  const audio = useRef<ProgramPlayer | null>(null);
  audio.current ??= new ProgramPlayer();
  const frame = useRef<HTMLDivElement>(null);
  /** A drag in the Camera view's path pane: moving the view (pan) or, with ⌘/Ctrl, turning it round the world (turn);
   *  where it started, and the orbit and how a drag moved the view then. */
  const orbitDrag = useRef<{ mode: 'pan' | 'turn' | 'around'; x: number; y: number; yaw: number; pitch: number; pan: [number, number, number]; nav: CameraNav | null } | null>(null);
  /** How the path pane looks (its buttons): round the world, behind the camera, or straight onto a plane. */
  const [camMode, setCamMode] = useState<CameraViewMode>('orbit');
  /** The Camera view's left pane: the camera's path over the scene, seen from outside (what it sees is the frame). */
  const outsideCanvas = useRef<HTMLCanvasElement>(null);
  const sketchCanvas = useRef<HTMLCanvasElement>(null);
  const takeVideo = useRef<HTMLVideoElement>(null);
  /** The board's HTML stage (doc.stage) over the frame, and the take whose page has loaded and is ready to seek. */
  const stageFrame = useRef<HTMLIFrameElement>(null);
  const stageReady = useRef('');
  /** Why the stage's page did not start (shown on the frame, so a broken stage is never just missing). */
  const [stageError, setStageError] = useState('');
  const guideCanvas = useRef<HTMLCanvasElement>(null);
  const editorPlayhead = useRef<HTMLDivElement>(null);
  const editorClock = useRef<HTMLSpanElement>(null);
  const editorFollow = useRef<((t: number, playing: boolean) => void) | null>(null);
  /** The player's scrubber over the scene at the playhead, while the timeline is closed: moved by the loop each frame. */
  const scrub = useRef<HTMLInputElement | null>(null);
  const editorMeter = useRef<HTMLElement>(null);
  const meterLevel = useRef(0);

  // A shot rendered in Blender plays as video.
  const takes = useMemo(() => doc.scenes.map(s => activeTake(s.shot)), [doc]);
  const names = useMemo(() => doc.scenes.map((_, i) => shotName(doc, i)), [doc]);
  // The scenes drawn from their motion graphs (a take chosen to play), by scene id.
  const graphs = useMotionPlayback(doc.id);
  const takeScenes = useMemo(() => new Set(graphs.keys()), [graphs]);
  /** A video made as a motion graph (every new one is), or with scenes drawn from one: the Graph view has something to show. */
  // Every video is a motion graph now: only one already drawn in a canvas look (made before graphs) plays the old way.
  const graphBased = doc.plan === 'graph' || graphs.size > 0 || (doc.kind !== 'lesson' && !doc.looks2d?.length);
  /** The light knobs over the player (a 3D look's every light, tried on the video as it plays; kept or let go). */
  const [lightOpen, setLightOpen] = useState(false), [lookTab, setLookTab] = useState<'light' | 'palette'>('light');
  const has3d = useMemo(() => [...graphs.values()].some(g => g.played.seq.dim === '3d'), [graphs]);
  // closed (or another board), what was tried and not kept goes: the video plays its look as kept

  useEffect(() => { if (!lightOpen) return; const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setLightOpen(false); }; window.addEventListener('keydown', esc); return () => window.removeEventListener('keydown', esc); }, [lightOpen]);
  /** Scenes whose Blender take is chosen to play, or not, from the scene's take rail or the frame (by scene id). */
  const [blenderPlays, setBlenderPlays] = useUIState<Record<string, boolean>>(doc.id, 'blender-takes', {}, v => !!v && typeof v === 'object' && !Array.isArray(v));
  // A scene's Blender take is one of its takes: it plays where chosen, and where nothing else draws the scene (its look,
  // a chapter draft or its motion graph) unless chosen not to.
  const blender = useMemo(() => doc.scenes.map((x, i) => ON_3D && !!takes[i]
    && (blenderPlays[x.id] ?? !(sceneLookOf(doc, x.id)?.scenes[x.id] || drafted.byScene[x.id] || graphs.has(x.id)))), [doc, takes, blenderPlays, drafted, graphs]);
  const playBlender = (i: number, on: boolean) => setBlenderPlays(p => ({ ...p, [doc.scenes[i].id]: on }));
  const shotStatuses = useMemo(() => shotSceneStatuses(doc), [doc]);
  const voiceStatuses = useMemo(() => voiceSceneStatuses(doc, voice.status?.manifest, narrationJob(voice.status?.job)), [doc, voice.status]);
  const dubStatuses = useMemo(() => dubbed && dubSceneStatuses(dubbed, voice.status?.job?.kind === 'dub' && voice.status.job.dub === dub?.id), [dubbed, voice.status?.job, dub?.id]);
  const soundStatuses = useMemo(() => soundSceneStatuses(doc, sound.status?.manifest), [doc, sound.status?.manifest]);
  // What the audio holds (waveform, pauses, words, loudness), worked out on the server once the 2D animatic is opened.
  const { analysis, error: analysisError } = useAnalysis(doc.id, `${voice.status?.manifest?.built}|${sound.status?.manifest?.built}|${(doc.edit?.music ?? []).map(m => m.asset).join(',')}`, workspace === 'animatic');
  // The cut as it plays, resolved from the board, its audio and the creator's edits. While a handle or a control is
  // being dragged, its edit is heard and drawn at once (the draft); letting go saves it, and the saved board takes over.
  // A dub plays its own audio; the board's analysis (pauses, words) is of the board's voice.
  const cut = useCut({ doc: play, voice: dubbed ? dubbed.voice : voice.status?.manifest ?? null, sound: sound.status?.manifest ?? null, analysis: dubbed ? null : analysis, onReplace, onVoice: dubbed ? NO_VOICE : voice.setManifest });
  const program = cut.program;
  // Sentences dragged shorter in the Editor, or commented on there: each a comment on its narration line that the agent
  // rewrites by, all of them at once from the toolbar, their words only (tools/shorten.ts).
  const shortenAsks = (doc.review?.findings ?? []).filter(f => f.shorten && !f.resolved);
  const sentenceAsks = new Set((doc.review?.findings ?? []).filter(f => (f.shorten || f.reword) && !f.resolved && f.scenes?.length === 1)
    .map(f => `${f.scenes![0]}__${(f.shorten ?? f.reword)!.part}`)).size;
  /** A comment on one sentence, for the agent to reword it by; or one taken back. */
  const commentSentence = async (clip: string, change: { text: string } | { remove: string }) => {
    const k = clip.lastIndexOf('__'), scene = clip.slice(0, k), part = clip.slice(k + 2), s = doc.scenes.find(x => x.id === scene), item = s?.narration.findIndex(n => n.id === part) ?? -1;
    const n = s?.narration[item];
    if (!s || !n || !('say' in n)) throw new Error(tr('This sentence is not in the plan any more.'));
    setShortening({ busy: false });
    onReplace(await planApi.findings(doc.id, 'remove' in change ? { remove: change.remove }
      : { add: { kind: 'note', text: change.text, scenes: [scene], anchor: { section: 'narration', item, quote: n.say }, reword: { part } } }));
  };
  /** × on a waiting sentence's badge: its shorten ask let go and its comments taken back; it is not rewritten. */
  const cancelAsks = async (clip: string) => {
    const k = clip.lastIndexOf('__'), scene = clip.slice(0, k), part = clip.slice(k + 2);
    const mine = (doc.review?.findings ?? []).filter(f => !f.resolved && f.scenes?.length === 1 && f.scenes[0] === scene && (f.shorten ?? f.reword)?.part === part);
    setShortening({ busy: false });
    try {
      for (const f of mine) onReplace(await planApi.findings(doc.id, f.shorten ? { resolve: { id: f.id, why: tr('Let go in the Editor.') } } : { remove: f.id }));
    } catch (e) { setShortening({ busy: false, error: (e as Error).message }); }
  };
  // C on a sentence of the timeline: the Inspector opened on it, its comment box focused.
  const [commentFocus, setCommentFocus] = useState(0);
  const [shortening, setShortening] = useState<{ busy: boolean; said?: string; error?: string }>({ busy: false });
  // Rewrite runs on the engine chosen in the top bar, as every run does.
  const engine = useEngine({ tools: false });
  const askShorter = async (clip: string, seconds: number | null) => {
    const [scene, part] = clip.split('__'), s = doc.scenes.find(x => x.id === scene), item = s?.narration.findIndex(n => n.id === part) ?? -1;
    const n = s?.narration[item], length = program.clips.find(c => c.clip === clip)?.length ?? 0;
    if (!s || !n || !('say' in n)) return;
    const open = shortenAsks.find(f => f.scenes?.[0] === scene && f.shorten!.part === part);
    if (seconds === null && !open) return;
    const text = seconds === null ? '' : `${tr('Shorten this sentence to run about')} ${seconds.toFixed(1)} s (${tr('it runs')} ${length.toFixed(1)} s ${tr('now')}).`;
    try {
      setShortening({ busy: false });
      onReplace(await planApi.findings(doc.id, seconds === null ? { resolve: { id: open!.id, why: tr('Let go in the Editor.') } }
        : open ? { retarget: { id: open.id, seconds, text } }
        : { add: { kind: 'note', text, scenes: [scene], anchor: { section: 'narration', item, quote: n.say }, shorten: { part, seconds } } }));
    } catch (e) { setShortening({ busy: false, error: (e as Error).message }); }
  };
  const runShorten = async () => {
    setShortening({ busy: true });
    try {
      const r = await planApi.shorten(doc.id, { engine: engine.engine, model: engine.model, ...(engine.effort && { effort: engine.effort }) });
      onReplace(r.doc);
      // The sentences were spoken again on the server: the page's voice-over is the one from before them until read again.
      if (r.voiced) void voice.refresh();
      const timed = r.lines.filter(l => l.asked !== null), fits = timed.filter(l => l.after !== null && l.after <= l.asked! * 1.1).length;
      const did = `${tr('Rewrote')} ${r.lines.length} ${r.lines.length === 1 ? tr('sentence') : tr('sentences')}${r.removed.length ? ` · ${tr('took out')} ${r.removed.length}` : ''}`;
      setShortening({ busy: false, said: r.voiced
        ? `${did}${timed.length ? ` · ${fits}/${timed.length} ${tr('fit their time')}` : ''}${r.lost.length ? ` · ${r.lost.length} ${tr('synced words gone')}` : ''}`
        : `${did}: ${tr('speak them again in the Voice tab')}${r.speakError ? ` (${r.speakError})` : ''}` });
    } catch (e) { setShortening({ busy: false, error: (e as Error).message }); }
  };
  // A voice-over clip deleted in the Editor: its sentence taken out of the plan (undone from the plan's history, not
  // ⌘Z, so it asks first) and the voice laid out again without it (tools/remove-sentences.ts).
  const [removing, setRemoving] = useState<{ busy: boolean; said?: string; error?: string }>({ busy: false });
  const removeSentence = async (clip: string) => {
    const k = clip.lastIndexOf('__'), scene = doc.scenes.find(s => s.id === clip.slice(0, k)), part = scene?.narration.find(n => n.id === clip.slice(k + 2));
    if (!scene || !part || isPause(part) || removing.busy) return;
    if (!window.confirm(`${tr('Take this sentence out of the narration?')}\n\n“${part.say}”\n\n${tr('It goes from the plan as a new revision (put it back from the plan\'s history, not with ⌘Z), and the voice-over is laid out again without it.')}`)) return;
    setRemoving({ busy: true });
    selectInCut(null);
    try {
      const r = await planApi.removeSentences(doc.id, [clip]);
      onReplace(r.doc);
      void voice.refresh();
      setRemoving({ busy: false, said: `${tr('Took out')} ${r.removed} ${r.removed === 1 ? tr('sentence') : tr('sentences')}${r.lost.length ? ` · ${r.lost.length} ${tr('synced words gone')}` : ''}` });
    } catch (e) { setRemoving({ busy: false, error: (e as Error).message }); }
  };
  // The Inspector's sentence box: its words saved into the plan as an edit (when they changed), then only this sentence
  // spoken again in the board's voice; the rest of the voice-over keeps its audio and the scene is laid out again.
  // `revoicing` follows it from the click until the voice job has ended, so the Inspector can say where it is.
  const [revoicing, setRevoicing] = useState<{ clip: string; text: string; error?: string } | null>(null);
  const revoiceSeen = useRef(false);
  const revoiceSentence = async (clip: string, text: string) => {
    const k = clip.lastIndexOf('__'), scene = doc.scenes.find(s => s.id === clip.slice(0, k)), part = clip.slice(k + 2), item = scene?.narration.find(n => n.id === part);
    const words = text.trim();
    try {
      if (!scene || !item || isPause(item)) throw new Error(tr('This sentence is not in the plan any more.'));
      if (!words) throw new Error(tr('A sentence needs words.'));
      const settings = doc.voice, engine = settings ? engineOf(settings) : 'kokoro', changed = words !== item.say;
      const chars = speakable(words, { numbers: settings?.numbers ?? true }).length;
      if (engine === 'elevenlabs' && !await approveCharacters(chars)) return;
      revoiceSeen.current = false;
      setRevoicing({ clip, text: words });
      if (changed) {
        const saved = await planApi.edit(doc.id, { scene: scene.id, revision: doc.review?.revision ?? 0, edit: { narration: scene.narration.map(n => n.id === part ? { ...n, say: words } : n) }, note: 'Edited a sentence in the Inspector.' });
        onReplace(saved.doc);
      }
      await voiceApi.generate(doc.id, [clip], { ...(engine === 'elevenlabs' && { budget: chars }), ...(!changed && { newTake: [clip] }) });
      revoiceSeen.current = true;
      void voice.refresh();
    } catch (e) { setRevoicing(r => ({ clip, text: r?.text ?? words, error: (e as Error).message })); }
  };
  /** A sentence performed into the microphone: the voice reads it right with the recording's tone and stress, in place of the spoken one. */
  const performSentence = async (clip: string, wav: ArrayBuffer, seed: number) => {
    const k = clip.lastIndexOf('__'), item = doc.scenes.find(s => s.id === clip.slice(0, k))?.narration.find(n => n.id === clip.slice(k + 2));
    if (!item || isPause(item) || !('say' in item)) throw new Error(tr('This sentence is not in the plan any more.'));
    revoiceSeen.current = false;
    setRevoicing({ clip, text: item.say });
    try { await voiceApi.perform(doc.id, clip, wav, seed); revoiceSeen.current = true; void voice.refresh(); }
    catch (e) { setRevoicing(null); throw e; }
  };
  // The job seen running and then gone: the sentence is spoken (or the job failed, which the Inspector shows).
  useEffect(() => {
    if (!revoicing || revoicing.error || !voice.status) return;
    if (voice.status.job && narrationJob(voice.status.job)) { revoiceSeen.current = true; return; }
    if (!revoiceSeen.current) return;
    const err = voice.status.last?.error;
    setRevoicing(err ? { ...revoicing, error: err } : null);
  }, [voice.status, revoicing]);
  /** What the voice job is doing, in a few words, while a sentence is being revoiced. */
  const revoiceStatus = (() => {
    const j = voice.status?.job;
    if (!revoicing || revoicing.error) return '';
    if (!j || !narrationJob(j)) return tr('Saving the words…');
    return j.phase ? j.phase : j.done.length < j.total ? `${tr('Speaking')} ${j.done.length + 1} ${tr('of')} ${j.total}…` : tr('Laying the scene out on the new voice…');
  })();
  /** The Focus, Graph and Camera views, on a video with a motion graph; else the render. */
  const shownView: View = GRAPH_VIEWS.includes(view) && !graphBased ? 'render' : view;
  /** The Camera view's stretch picked for a comment, in seconds of the scene at the playhead. */
  const [cameraRange, setCameraRange] = useState<[number, number] | null>(null);
  /** Commenting on the camera (C in the Camera view): a click on its timeline picks a move, a drag a piece of the scene. */
  const [cameraCommenting, setCameraCommenting] = useState(false);
  useEffect(() => { if (!cameraCommenting) setCameraRange(null); }, [cameraCommenting]);
  // the Camera view's key light: its sun dragged in the path pane (a trial in the player's world only), then sent to the
  // agent as a comment from the box that opens over the pane
  const [lightSay, setLightSay] = useState<{ dir: [number, number, number]; look: [number, number, number] } | null>(null);
  const lightDrag = useRef<{ nav: CameraNav; front: boolean; x: number; y: number; moved: boolean } | null>(null);
  const lightTried = useRef<ReturnType<typeof playedMotionScene> | null>(null);
  useEffect(() => { if (shownView !== 'camera') setCameraCommenting(false); }, [shownView]);
  /** The view the Camera button goes back to. */
  const beforeCamera = useRef<View>('render');
  const toggleCamera = () => { if (view === 'camera') setView(beforeCamera.current); else { beforeCamera.current = view; setView('camera'); } };
  // A board planned as a graph, or with takes chosen to play (a board built from takes, with no plan field), with no 2D
  // look of its own plays in the board's frame: its drafts and takes (MG-20).
  const graphFrame = graphBased && !produced;
  // The render of a video in a look plays in the 2D animatic's scene player, with the scene's take rail, beats and
  // comments, but for a scene playing its Blender take; the board's frame shows every other scene and view.
  const scenePlayer = shownView === 'render' && !graphFrame && !blender[index];
  const frameShown = workspace === 'animatic' && !scenePlayer;
  /**
   * The Inspector, opened only from its button: beside the 2D scene player, as tall as the video, in turn with the
   * scene's Comments and Build (so opening it shifts nothing); over the page's right for the board's frame.
   */
  const dockInspector = scenePlayer;
  const toggleInspector = () => {
    if (!inspectorOpen) setAnimaticPanel(p => dockInspector || p === 'scene' || p === 'comments' ? '' : p);
    setInspectorOpen(open => !open);
  };
  // Selecting something on the timeline shows it in the Inspector, when that is open; it opens nothing.
  const selectInCut = cut.select;
  /** Viewing lets go of what was selected and closes the Inspector: nothing can be changed. */
  const setMode = (mode: EditorMode) => { setEditorMode(mode); if (mode === 'view') { cut.select(null); setInspectorOpen(false); } };
  // ⌘Z and ⇧⌘Z (Ctrl on other systems) undo and redo the cut's edits, while the timeline edits.
  useEffect(() => {
    if (!editing) return;
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey || e.key.toLowerCase() !== 'z' && e.key.toLowerCase() !== 'y') return;
      if (e.target instanceof HTMLElement && (e.target.closest('input[type="text"], input[type="number"], textarea, select') || e.target.isContentEditable)) return;
      e.preventDefault();
      if (e.shiftKey || e.key.toLowerCase() === 'y') cut.redo(); else cut.undo();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [editing, cut.undo, cut.redo]);

  // The loop reads the latest of everything through this, so it never has to restart.
  // The board's own frame shows what the scene player does not; the scene player plays on this same clock.
  const live = useRef({ doc: play, lookDoc, takes, blender, names, playing, loop, speed, rate, guides, view: shownView, voiceOn, soundOn, selectArea, objectsOpen, frameShown, cameraRange, orbit: { ...DEFAULT_ORBIT }, nav: null as CameraNav | null, areasShown: false, outsideSkip: false, hoverNode: null as string | null, treeKey: '', dirty: true });
  // Inspect: the object hovered in its list, outlined in a 3D scene by the box round what shows of it (drawn each frame)
  const hoverScene = doc.scenes[index]?.id ?? '', hover3d = selectArea && !!hoverObject && graphs.get(hoverScene)?.shown().seq.dim === '3d';
  live.current.hoverNode = hover3d ? hoverObject!.label : null;
  live.current.areasShown = notesOnVideo && !selectArea && !areaEdit && shownView !== 'overlap' && openNotes(doc).some(n => !!noteArea(n.text));
  live.current = { ...live.current, doc: play, lookDoc, takes, blender, names, playing, loop, speed, rate, guides, view: shownView, voiceOn, soundOn, selectArea, objectsOpen, frameShown, cameraRange };
  /** What is drawn on this clock elsewhere (the 2D animatic's scene player), told the time at every frame. */
  const frameListeners = useRef(new Set<(t: number) => void>());
  // Frames are drawn on demand: a change marks the frame dirty and wakes the loop, which keeps running only
  // while the storyboard plays. A paused page costs nothing.
  const wake = useRef<() => void>(() => undefined);
  // The video's assets, loaded for pic(): a frame drawn before one arrived is drawn again once it has.
  const assetGeneration = useAssetImages(doc);
  useEffect(() => { live.current.dirty = true; wake.current(); }, [assetGeneration]);
  const invalidate = useCallback(() => { live.current.dirty = true; wake.current(); }, []);
  // the light knobs closed (or another board): what was tried and not kept goes, and the frame is drawn again in the
  // look as kept
  useEffect(() => { if (!lightOpen && animaticPanel !== 'look') { setLookTrial(doc.id, null); invalidate(); } }, [lightOpen, animaticPanel, doc.id, invalidate]);
  useEffect(() => () => setLookTrial(doc.id, null), [doc.id]);
  useEffect(() => { invalidate(); }, [hoverObject, invalidate]);
  // the stretch picked in the Camera view shows on its path at once
  useEffect(() => { invalidate(); }, [cameraRange, invalidate]);
  // a light tried goes back to the look's when the scene or the view changes
  useEffect(() => () => { tryLight(lightTried.current, null); lightTried.current = null; setLightSay(null); invalidate(); }, [doc.id, hoverScene, shownView, invalidate]);
  useEffect(invalidate, [play, lookDoc, takes, blender, guides, shownView, frameShown, playing, voiceOn, soundOn, invalidate]);
  useEffect(() => { try { localStorage.setItem(VIEW_KEY, view); } catch { /* a convenience */ } }, [view]);
  // The Overlap view draws the frame smaller, inside a margin: comments' areas are in the frame's own percent, so they
  // are not shown over it, and an area is dragged on the render
  useEffect(() => { if (selectArea && view === 'overlap') setView('render'); }, [selectArea, view]);
  useEffect(() => { try { localStorage.setItem(TRACKS_KEY, JSON.stringify(tracksOn)); } catch { /* a convenience */ } }, [tracksOn]);

  // The voice-over plays along with the storyboard once it has been spoken; a new take replaces it.
  const manifest = voice.status?.manifest;
  const voiceBuild = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (manifest?.built && voiceBuild.current !== manifest.built) { voiceBuild.current = manifest.built; onRefresh(); }
  }, [manifest?.built, onRefresh]);
  useEffect(() => { audio.current!.load(doc.id, program, T.current); invalidate(); }, [doc.id, program, invalidate]);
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
    let raf = 0, last = 0, drawnAt = -1e9, disposed = false;
    wake.current = () => { if (!raf && !disposed) raf = requestAnimationFrame(tick); };
    const fit = () => {
      if (disposed || !frame.current) return;
      const r = frame.current.getBoundingClientRect();
      if (!r.width) return;
      const [fw, fh] = frameOf(live.current.doc), dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.round(r.width * dpr), h = Math.round(w * fh / fw);
      for (const canvas of [sketchCanvas.current!, guideCanvas.current!]) if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; drawnAt = -1e9; }   // (sized, it is blank: drawn at once)
      if (stageFrame.current) stageFrame.current.style.transform = `scale(${r.width / STAGE_W})`;
      // the Camera view's path pane, beside the frame: any shape, as big as it is shown
      const out = outsideCanvas.current, or = out?.parentElement?.getBoundingClientRect();
      if (out && or && or.width) { const ow = Math.round(or.width * dpr), oh = Math.round(or.height * dpr); if (out.width !== ow || out.height !== oh) { out.width = ow; out.height = oh; } }
      live.current.dirty = true;
      wake.current();
    };
    const ro = new ResizeObserver(fit);
    ro.observe(frame.current!);
    if (outsideCanvas.current?.parentElement) ro.observe(outsideCanvas.current.parentElement);
    const tick = (now: number) => {
      raf = 0;
      const L = live.current, d = L.doc;
      // Time only runs between frames of one playback, never across an idle gap.
      const dt = L.playing && last ? Math.min(0.1, (now - last) / 1000) : 0, speed = L.speed * L.rate;
      last = L.playing ? now : 0;
      if (!L.dirty && !L.playing) return;
      if (L.playing) {
        const s = d.scenes[sceneAt(d, T.current)];
        // While the sound plays, the picture follows its clock, so a slow frame never pulls the two apart.
        const heard = audio.current!.clock();
        T.current = heard === null ? T.current + dt * speed : Math.max(T.current, heard);
        if (L.loop) { if (T.current >= s.end) T.current = s.start + ((T.current - s.end) % durationOf(s)); }
        else if (T.current >= d.duration) { T.current = d.duration - 0.001; setPlaying(false); }
        else if (T.current <= 0 && L.speed < 0) { T.current = 0; setPlaying(false); setSpeed(1); }
        L.dirty = true;
      }
      audio.current!.sync(T.current, L.playing, speed);
      // The picture is drawn as often as the video has frames (PICTURES a second at least), not as often as the display
      // refreshes: a 120 Hz screen drew a 24 fps video's 3D, its shadows and its passes five times a frame, playing and
      // under a dragged playhead alike. The playhead itself moves at the display's rate.
      const every = 1000 / Math.max(PICTURES, fpsOf(d)) - 2;
      if (now - drawnAt < every) {
        if (editorPlayhead.current) editorPlayhead.current.style.left = `${T.current / d.duration * 100}%`;
        wake.current();
        return;
      }
      drawnAt = now;
      const i = sceneAt(d, T.current), s = d.scenes[i], local = T.current - s.start, f = local / durationOf(s);
      // The render plays a scene's Blender take where that is the take it plays; the rest is drawn.
      const view = L.view, take = L.frameShown && view === 'render' && L.blender[i] ? L.takes[i] : null;
      const video = takeVideo.current!;
      if (take) {
        // The video keeps its own clock while it plays and is pulled back when it drifts; paused, it seeks. A take
        // rendered before the scene was retimed plays through the scene's clock: at its rate, and held where it holds.
        const src = takeUrl(L.names[i], take, 'preview.mp4');
        if (video.dataset.src !== src) { video.dataset.src = src; video.src = src; }
        const code = takeClock(take), end = (take.frames - 0.5) / take.fps, timeOf = (t: number) => Math.min(visualTime(s, code, t).seconds, end);
        const at = timeOf(local), rate = (timeOf(local + 0.1) - at) / 0.1;
        video.playbackRate = Math.min(4, Math.max(0.25, Math.abs(speed) * (rate || 1)));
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
      {
        // Inspect lists what the paused frame drew; the list changes only when the frame does.
        const inspecting = (L.selectArea || L.objectsOpen) && !L.playing, tree: FrameNode[] | undefined = inspecting ? [] : undefined;
        // A scene's transition in shows the scene before it, when that one is drawn here too.
        const joined = i > 0 && !(view === 'render' && L.blender[i - 1]);
        // The HTML stage draws the scenes it has (doc.stage): told the time, over the frame, which is not drawn under it.
        const stageEl = stageFrame.current, sl = stageLive.current;
        const staged = !!stageEl && L.frameShown && view === 'render' && !take && sl.scenes.includes(s.id) && stageReady.current === sl.src;
        if (stageEl) {
          stageEl.style.visibility = staged ? 'visible' : 'hidden';
          if (staged) try { (stageEl.contentWindow as StageWindow | null)?.__stage?.seek(T.current); } catch { /* a stage that throws keeps its last frame */ }
        }
        if (L.frameShown && !take && !staged) {
          // the Focus view: the scene greyed, what the voice is on filled in, what it left behind hatched; the Overlap
          // view: what hides what, and what the frame cuts. A scene that plays no graph has no nodes to mark, and shows
          // as its picture greyed
          if (view === 'focus' || view === 'overlap') {
            if (!(view === 'focus' ? paintFocus : paintOverlap)(sketch, d.id, s.id, local)) { drawSketch(sketch, L.lookDoc ?? d, i, f, false, undefined, joined); const fr = frameOf(d), k = sketch.canvas.width / fr[0]; sketch.setTransform(k, 0, 0, k, 0, 0); greyFrame(sketch, fr); }
          } else if (view !== 'graph') drawSketch(sketch, L.lookDoc ?? d, i, f, false, tree, joined);
          // the Graph view: the scene's nodes as boxes, or an empty frame where it plays no graph
          else if (!paintGraph(sketch, d.id, s.id, local)) { sketch.setTransform(1, 0, 0, 1, 0, 0); sketch.fillStyle = '#0b0c0e'; sketch.fillRect(0, 0, sketch.canvas.width, sketch.canvas.height); }
        }
        // the Camera view: what the camera sees in the frame (drawn above), and beside it the camera seen from outside,
        // its path and the stretch picked for a comment
        // while it plays, every second frame: the camera's own picture keeps the full rate
        const out = outsideCanvas.current;
        L.outsideSkip = L.playing && !L.outsideSkip;
        if (L.frameShown && view === 'camera' && out?.width && !L.outsideSkip) {
          const oc = out.getContext('2d')!;
          L.nav = paintCameraView(oc, playedMotionScene(d.id, s.id), local, { range: L.cameraRange, orbit: L.orbit, dpr: Math.min(2, window.devicePixelRatio || 1) });
          if (!L.nav) { oc.setTransform(1, 0, 0, 1, 0, 0); oc.fillStyle = '#0b0c0e'; oc.fillRect(0, 0, out.width, out.height); }
        }
        // a 3D scene played from its graph: its nodes where its renderer drew them, so an area names them
        if (tree && !tree.length) { const ms = playedMotionScene(d.id, s.id); for (const n of ms?.nodes?.() ?? []) { const [fw, fh] = frameOf(d); tree.push({ type: n.type, label: n.id, bounds: [n.rect[0] / fw, n.rect[1] / fh, n.rect[2] / fw, n.rect[3] / fh] }); } }
        const treeKey = inspecting ? `${i}:${f}:${view}:${L.lookDoc === null}` : '';
        if (tree && treeKey !== L.treeKey) setFrameObjects(tree);
        L.treeKey = treeKey;

        if (L.guides) drawGuides(overlay, s);
        else { overlay.setTransform(1, 0, 0, 1, 0, 0); overlay.clearRect(0, 0, overlay.canvas.width, overlay.canvas.height); }
        // Inspect: the object hovered in its list, outlined by its box as the camera sees it, with its name
        const hoverMs = L.hoverNode && L.frameShown ? playedMotionScene(d.id, s.id) : null;
        const mark = hoverMs && L.hoverNode ? nodeMark(hoverMs, L.hoverNode, local) : null;
        if (mark && L.hoverNode) {
          const [FW] = hoverMs!.played.frame ?? [1600, 900], k = overlay.canvas.width / FW;
          overlay.save(); overlay.setTransform(k, 0, 0, k, 0, 0); overlay.lineJoin = 'round'; overlay.lineCap = 'round';
          const trace = () => { overlay.beginPath(); if ('edges' in mark) for (const [a, b] of mark.edges) { overlay.moveTo(a[0], a[1]); overlay.lineTo(b[0], b[1]); } else overlay.roundRect(mark.rect[0] - 4, mark.rect[1] - 4, mark.rect[2] + 8, mark.rect[3] + 8, 4); };
          trace(); overlay.lineWidth = 4; overlay.strokeStyle = 'rgba(11,12,14,.6)'; overlay.stroke();
          trace(); overlay.lineWidth = 2; overlay.strokeStyle = '#34d2e8'; overlay.stroke();
          overlay.font = '600 15px "DM Mono", ui-monospace, monospace'; overlay.textBaseline = 'bottom';
          const tw = overlay.measureText(L.hoverNode).width, [lx, ly] = mark.at;
          overlay.fillStyle = '#34d2e8'; overlay.fillRect(lx, ly - 21, tw + 12, 20);
          overlay.fillStyle = '#0b0c0e'; overlay.fillText(L.hoverNode, lx + 6, ly - 3);
          overlay.restore();
        }
        if (editorPlayhead.current) editorPlayhead.current.style.left = `${T.current / d.duration * 100}%`;
        if (editorClock.current) editorClock.current.textContent = `${frameTimecode(T.current, true, fpsOf(d))}${speed !== 1 ? ` · ${speed < 0 ? '−' : ''}${Math.abs(speed)}×` : ''}`;
        editorFollow.current?.(T.current, L.playing);
        for (const draw of frameListeners.current) draw(T.current);
        // The level meter: the loudest of the last moment, falling back slowly; red past −1 dBFS.
        if (editorMeter.current) {
          const p = Math.max(L.playing ? audio.current!.peak() : 0, meterLevel.current * 0.85), db = p > 0 ? 20 * Math.log10(p) : -Infinity;
          meterLevel.current = p;
          editorMeter.current.style.setProperty('--level', `${Math.max(0, Math.min(1, (db + 48) / 48)) * 100}%`);
          editorMeter.current.classList.toggle('hot', db > -1);
          editorMeter.current.title = Number.isFinite(db) ? `${db.toFixed(1)} dBFS` : tr('Silent');
          editorMeter.current.setAttribute('aria-valuenow', String(Number.isFinite(db) ? Math.max(-48, Math.round(db)) : -48));
        }
        if (scrub.current) { const sc = d.scenes[i]; scrub.current.max = String(Math.max(0.01, sc.end - sc.start)); scrub.current.value = String(Math.max(0, T.current - sc.start)); }
        // the tenth only while comments' areas show on the video: it renders the whole board ten times a second
        setIndex(i); setSecond(Math.floor(T.current)); if (L.areasShown) setTenth(Math.round(T.current * 10) / 10);
        L.dirty = false;
      }
      if (L.playing) wake.current();
    };
    fit();
    wake.current();
    return () => { disposed = true; cancelAnimationFrame(raf); ro.disconnect(); };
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
      if (workspace !== 'animatic' || e.metaKey || e.ctrlKey || e.altKey) return;
      // Space plays and pauses wherever the focus is, but where text is typed; the other keys only from the player.
      if (e.key === ' ') { if (!typing(e.target)) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) togglePlay(); } return; }
      // V steps the voice-over through the variants wherever the focus is, as Space does: after a click on Play or a scene it is on that button
      if ((e.key === 'v' || e.key === 'V') && !typing(e.target)) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) stepVoice.current(e.shiftKey ? -1 : 1); return; }
      // C comments on the camera in the Camera view (a move whole, or a piece of the scene, picked on its timeline); Esc stops
      if (live.current.view === 'camera' && live.current.frameShown && !typing(e.target)) {
        if ((e.key === 'c' || e.key === 'C') && !e.shiftKey) { e.preventDefault(); e.stopPropagation(); setCameraCommenting(v => !v); return; }
        if (e.key === 'Escape') setCameraCommenting(false);
      }
      if (e.target !== document.body && !(e.target instanceof HTMLElement && (e.target.classList.contains('player') || e.target.closest('.editor-timeline')))) return;
      if (editing && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
        // Editing steps by frames, or by seconds with Shift; viewing steps from scene to scene.
        e.preventDefault();
        const by = e.key === 'ArrowRight' ? 1 : -1;
        seek(e.shiftKey ? T.current + by : stepFrames(T.current, by, fpsOf(live.current.doc)));
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        // ↑ and ↓ go to the cuts between scenes and the markers.
        e.preventDefault();
        seek(nextEditPoint(editPoints(live.current.doc), T.current, e.key === 'ArrowDown' ? 1 : -1));
      } else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); seek(e.key === 'Home' ? 0 : live.current.doc.duration); }
      else if (e.key === 'j' || e.key === 'k' || e.key === 'l') { e.preventDefault(); shuttle(e.key); }
      else if (e.key === 'ArrowRight') step(1);
      else if (e.key === 'ArrowLeft') step(-1);
      else if (e.key === 'f' || e.key === 'F') toggleFull();
      else if (e.key === '<' || e.key === '>') { const k = RATES.indexOf(live.current.rate) + (e.key === '>' ? 1 : -1); if (RATES[k]) setRate(RATES[k]); }
      else if ((e.key === 't' || e.key === 'T') && document.fullscreenElement === animaticFit.current) setTimelineFull(!timelineFullRef.current);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [workspace, editing, step, togglePlay, shuttle]);

  // Fullscreen takes the 2D animatic: the player (the 2D look's scene player, or the board's own frame) with its
  // controls, so it can still be played and scrubbed, and the timeline under it while it is shown there.
  const timelineFullRef = useRef(timelineFull);
  timelineFullRef.current = timelineFull;
  const toggleFull = () => {
    if (document.fullscreenElement) { document.exitFullscreen().catch(() => undefined); return; }
    const el = animaticFit.current;
    el?.requestFullscreen().then(() => el.querySelector<HTMLElement>(live.current.frameShown ? '.board-player .player' : '.scene-player')?.focus({ preventScroll: true }), () => undefined);
  };
  useEffect(() => {
    const change = () => setFull(document.fullscreenElement === animaticFit.current);
    document.addEventListener('fullscreenchange', change);
    return () => document.removeEventListener('fullscreenchange', change);
  }, []);


  // The 2D as the video draws it (the mock before there is a look): what a hand retime on the timeline is made on.
  const motionDoc = useMemo(() => produced ? drawnInLook(cut.doc, produced, { video: true }) : cut.doc.animatic ? cut.doc : null, [cut.doc, produced]);
  // A board planned as a graph plays its drafts: fetched again whenever the plan changes, so an edit plays at once.
  const draftsKey = doc.plan === 'graph' ? `${doc.review?.revision ?? 0}|${doc.duration}|${doc.scenes.length}` : '';
  useEffect(() => { if (draftsKey) void loadMotionPlayback(doc.id, { fresh: true }); }, [doc.id, draftsKey]);

  // Canvas text does not wait for the storyboard's faces: draw again once they have loaded.
  useEffect(() => {
    Promise.all(SKETCH_FONTS.map(f => document.fonts.load(f))).catch(() => undefined).then(() => invalidate());
  }, [doc]);

  // The 2D look's scene player plays on this clock: its picture follows it, and the cut is heard as it plays here.
  const onFrame = useCallback((draw: (t: number) => void) => { frameListeners.current.add(draw); return () => { frameListeners.current.delete(draw); }; }, []);
  const pauseClock = useCallback(() => setPlaying(false), []);
  const sceneClock = useMemo<SceneClock>(() => ({ playing, toggle: togglePlay, pause: pauseClock, seek, time: currentTime, onFrame }), [playing, togglePlay, pauseClock, seek, currentTime, onFrame]);
  /** The audio tracks the player plays, among either player's controls. */
  const trackMenu = <TrackMenu tracks={AUDIO_TRACKS.map(t => {
    const has = t.id === 'voice' ? !!program.voice.length : t.id === 'music' ? !!program.music.length : !!program.effects.length;
    return { ...t, has, why: has ? '' : t.id === 'voice' ? tr('Generate it in Voice-over') : tr('Add it in Sound') };
  })} on={tracksOn} onChange={next => { audio.current!.unlock(); setTracksOn(next); }}
    languages={[{ id: '', label: doc.brief?.language ?? tr('English') }, ...(doc.dubs ?? []).map(d => ({ id: d.id, label: d.language }))]} language={dub?.id ?? ''} onLanguage={chooseDub} />;
  const inspectorBody = <>
    {cut.proposal && <ProposalPanel proposal={cut.proposal} on={cut.proposalOn} onTick={cut.tick} onAccept={cut.accept} onReject={cut.reject} />}
    {cut.selected
      ? <SelectionInspector board={doc.id} doc={cut.doc} program={program} voice={cut.voice} sound={sound.status} selected={cut.selected} onEdit={cut.editCut} onSelect={selectInCut} error={cut.error}
        onRemoveSentence={editing && !removing.busy ? clip => void removeSentence(clip) : undefined}
        onComment={editing && !shortening.busy ? commentSentence : undefined} commentFocus={commentFocus}
        onRevoice={editing && !dubbed && (!voice.running || !!revoicing) && doc.voice && engineOf(doc.voice) !== 'mic' ? revoiceSentence : undefined}
        onPerform={editing && !dubbed && (!voice.running || !!revoicing) && doc.voice && engineOf(doc.voice) === 'voicestudio' ? performSentence : undefined}
        revoicing={revoicing && { ...revoicing, status: revoiceStatus }} onRevoiceDone={() => setRevoicing(null)} />
      : <CutSummary board={doc.id} doc={cut.doc} saved={doc.edit} voice={cut.voice} sound={sound.status} program={program} analysis={analysis} analysisError={analysisError} time={currentTime}
        onEdit={cut.editCut} onSelect={selectInCut} onSound={sound.refresh} onPropose={cut.propose} error={cut.error} />}
  </>;
  /** The board's controls among either player's: the speed, the audio tracks and, in full screen, the timeline. */
  const playerTools = <>
    <SpeedMenu rate={rate} onChange={setRate} />
    {trackMenu}
    {full && <button type="button" className="icon" aria-pressed={timelineFull} onClick={() => setTimelineFull(!timelineFull)} aria-label={tr('Timeline')}
      title={timelineFull ? tr('Hide the timeline (T)') : tr('Show the timeline under the video (T)')}><Scissors /></button>}
  </>;

  /** A chapter's tools, on its name in the scene strip. */
  const chapterBuildTools = (chapter: string) => <>{drafted.byChapter[chapter] && <ChapterTakeSwitch doc={doc} take={drafted.byChapter[chapter]} takes={drawnTakes(draftList, chapter)}
    onPlay={play => playChapter(chapter, play)} onOpen={() => setFreestyle(chapter)} />}<ChapterBuild doc={doc} chapter={chapter} run={look2d} /><ReviewLoopButton doc={doc} scope="chapter" chapter={chapter} scene={doc.scenes[index]?.chapter === chapter ? doc.scenes[index].id : undefined} /></>;
  /** A moment watched: the 2D animatic opened on it, its player in view. */
  const seekTo = (t: number) => {
    openWorkspace('animatic');
    seek(onPlay(t));
    if (workspace !== 'animatic' || (workspaceTop.current?.getBoundingClientRect().top ?? 0) < 0) workspaceTop.current?.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
  };
  const goTo = (i: number) => seekTo(doc.scenes[i].start);
  /** A scene's Blender render watched: the 2D animatic's render on it, the scene playing its Blender take. */
  const watch3d = (i: number) => { if (takes[i]) playBlender(i, true); setView('render'); goTo(i); };
  /** Make a scene the selected one without leaving the workspace: what a workspace acts on, not what the player shows. */
  const pick = (i: number) => seek(play.scenes[i].start);
  // The chat is told where the creator is as a message is sent, and goes to a scene or moment a reference in it names
  // (here, or from another page through ?scene=, ?t= and ?note=).
  const where = useRef({ index, seekTo, pick, openWorkspace });
  where.current = { index, seekTo, pick, openWorkspace };
  useEffect(() => providePageContext(() => ({ page: 'storyboard', board: doc.id, scene: live.current.doc.scenes[where.current.index]?.id, time: Math.round(T.current * 10) / 10, workspace })), [doc.id, workspace]);
  useEffect(() => {
    const go = (g: { scene?: string; time?: number; asset?: string; note?: number }) => {
      if (g.asset) {
        where.current.openWorkspace('assets');
        // Once the Assets tab has drawn its cards.
        setTimeout(() => { document.getElementById(`asset-${g.asset}`)?.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'center' }); openAsset(g.asset!); }, 150);
        return;
      }
      const note = g.note ? live.current.doc.sequence?.notes?.find(n => n.n === g.note) : undefined;
      const i = g.scene ? live.current.doc.scenes.findIndex(x => x.id === g.scene) : -1, t = g.time ?? note?.start ?? (i >= 0 ? live.current.doc.scenes[i].start : undefined);
      if (t === undefined) return;
      try { where.current.seekTo(t); } catch { if (i >= 0) where.current.pick(i); }
    };
    const url = new URL(location.href), scene = url.searchParams.get('scene') ?? undefined, t = url.searchParams.has('t') ? Number(url.searchParams.get('t')) : undefined, asset = url.searchParams.get('asset') ?? undefined;
    const note = Number(url.searchParams.get('note')) || undefined;
    if (scene || asset || note || (t !== undefined && Number.isFinite(t))) {
      url.searchParams.delete('scene'); url.searchParams.delete('t'); url.searchParams.delete('asset'); url.searchParams.delete('note');
      history.replaceState(history.state, '', url);
      requestAnimationFrame(() => go({ scene, asset, note, ...(t !== undefined && Number.isFinite(t) && { time: t }) }));
    }
    return onChatGoto(g => { if (g.board === doc.id) go(g); });
  }, [doc.id]);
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
  /** The frames the comment picked in the comments panel is about: highlighted on the timeline. */
  const selectedFrames = useMemo(() => {
    const n = (doc.sequence?.notes ?? []).find(x => x.id === selectedNote);
    if (!n) return null;
    const list = noteFrameList(n.text);
    if (list) return list;
    const { first, last } = noteFrames(n, fpsOf(doc));
    return Array.from({ length: Math.min(last - first + 1, 24 * 60) }, (_, k) => first + k);
  }, [doc, selectedNote]);
  /** A comment picked in the comments panel: its frames show on the timeline and the player goes to its first. */
  const selectNote = (n: EditNote) => { setSelectedNote(n.id); setPlaying(false); const fps = fpsOf(doc); seek(onPlay((noteFrameList(n.text)?.[0] ?? noteFrames(n, fps).first) / fps)); };
  /** Edit area on a comment's card: its area (the whole frame when it has none) shown on the picture, to be dragged anew. */
  const editNoteArea = (n: EditNote) => {
    closeInspect();
    const a = noteArea(n.text) ?? [0, 0, 1, 1];
    setAreaEdit({ id: n.id, box: { x0: a[0], y0: a[1], x1: a[0] + a[2], y1: a[1] + a[3] } });
    invalidate();
  };
  const saveNoteArea = async () => {
    const n = areaEdit && (doc.sequence?.notes ?? []).find(x => x.id === areaEdit.id);
    if (!n || !areaEdit) return;
    const [x, y, w, h] = marqueeBounds(areaEdit.box).map(v => Math.round(v * 100)), area = `[Area: x ${x}–${x + w}%, y ${y}–${y + h}% of the frame`;
    const was = /\[Area: x \d+–\d+%, y \d+–\d+% of the frame/;
    // the objects the old area covered no longer stand: left out
    const text = was.test(n.text) ? n.text.replace(was, area).replace(/; covers [^;\]]*/, '') : `${n.text.trim()}\n${area}]`;
    await onPatch({ notes: { change: { [n.id]: { text } } } });
    setAreaEdit(null);
  };
  const cancelArea = () => { setCommentFrames(null); setShowAreaDialog(false); setMarquee(null); setAreaText(''); setAreaImages([]); setAreaImageBusy(false); setAreaImageError(''); };
  const saveEditedNote = async () => {
    if (!editingNote || areaImageBusy) return;
    const was = (doc.sequence?.notes ?? []).find(n => n.id === editingNote.id);
    if (!was) { setEditingNote(null); return; }
    const area = (/\n?\[Area:[^\]]*\]\s*$/.exec(was.text)?.[0] ?? '').replace(/^(?!\n)/, '\n').replace(/^\n$/, '');
    await onPatch({ notes: { change: { [editingNote.id]: { text: `${editingNote.words.trim() || tr('See the attached image.')}${area}`, images: editingNote.images } } } });
    setEditingNote(null); setAreaImageError('');
  };
  const uploadPictures = async (files: File[], room: number): Promise<string[]> => {
    const good = files.filter(f => f.type.startsWith('image/')).slice(0, Math.max(0, room)), paths: string[] = [];
    if (!good.length) { if (files.length) setAreaImageError(tr('Use a PNG, JPEG, WebP or GIF image.')); return []; }
    setAreaImageBusy(true); setAreaImageError('');
    try {
      for (const file of good) {
        const ext = file.name && file.name.includes('.') ? '' : `.${file.type.split('/')[1] || 'png'}`;
        paths.push((await devApi.uploadReference(ext ? new File([file], `${file.name || 'image'}${ext}`, { type: file.type }) : file)).path);
      }
    } catch (e) { setAreaImageError((e as Error).message || tr('Failed to upload image.')); }
    finally { setAreaImageBusy(false); }
    return paths;
  };
  const attachAreaImages = async (files: File[]) => { const got = await uploadPictures(files, MAX_NOTE_PICTURES - areaImages.length); if (got.length) setAreaImages(list => [...list, ...got].slice(0, MAX_NOTE_PICTURES)); };
  const attachEditImages = async (files: File[]) => { const got = await uploadPictures(files, MAX_NOTE_PICTURES - (editingNote?.images.length ?? 0)); if (got.length) setEditingNote(x => x && { ...x, images: [...x.images, ...got].slice(0, MAX_NOTE_PICTURES) }); };
  // Pictures pasted while selecting: with no area drawn yet, the comment is about most of the frame.
  const pasteAreaImage = async (e: React.ClipboardEvent) => {
    const files = imagesIn(e.clipboardData?.items);
    if (!files.length) return;
    e.preventDefault();
    if (!showAreaDialog) { setMarquee(m => m && Math.abs(m.x1 - m.x0) > .02 ? m : { x0: .1, y0: .1, x1: .9, y1: .9 }); setShowAreaDialog(true); }
    await attachAreaImages(files);
  };
  const closeInspect = () => { cancelArea(); setSelectArea(false); setHoverObject(null); };
  /**
   * The frames an area note is about: the range marked on the timeline (I and O) when the playhead is in it, else the
   * frame at the playhead; first and last frame, both included (O marks to the end of its frame, so the frame it is pressed on is in).
   */
  const areaFrames = (): { fps: number; first: number; last: number; list?: number[] } => {
    const fps = fpsOf(doc), t = T.current, frame = (v: number) => Math.max(0, Math.floor(v * fps + 1e-6));
    // picked on the timeline (C): those, in a row or apart
    if (commentFrames?.length) return { fps, first: commentFrames[0], last: commentFrames[commentFrames.length - 1], list: commentFrames };
    const r = readUI<[number, number] | null>(doc.id, 'editor.range', null, v => v === null || (Array.isArray(v) && v.length === 2));
    if (r && t >= r[0] - 1 / fps && t <= r[1] + 1 / fps) { const first = frame(r[0]); return { fps, first, last: Math.max(first, Math.ceil(r[1] * fps - 1e-6) - 1) }; }
    return { fps, first: frame(t), last: frame(t) };
  };
  const addAreaNote = async () => {
    const area = marquee ?? (commentFrames ? { x0: 0, y0: 0, x1: 1, y1: 1 } : null);
    if (!area || (!areaText.trim() && !areaImages.length) || areaImageBusy) return;
    const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, r3 = (v: number) => Math.round(v * 1000) / 1000;
    const { fps, first, last, list } = areaFrames(), video = (v: number) => dubbed ? sameMoment(v, dubbed, null) : v;
    const [x, y, w, h] = marqueeBounds(area).map(v => Math.round(v * 100));
    const parts = shownObjects.map(o => o.label ? `${o.type} "${o.label}"` : o.type).slice(0, 12);
    const take = playedMotionScene(doc.id, doc.scenes[index]?.id ?? '')?.motion;
    const frames = framesWords(list ?? Array.from({ length: last - first + 1 }, (_, j) => first + j));
    const text = `${areaText.trim() || tr('See the attached image.')}\n[Area: x ${x}–${x + w}%, y ${y}–${y + h}% of the frame; ${frames} at ${fps} fps${parts.length ? `; covers ${parts.join(', ')}` : ''}${take ? `; take ${take}` : ''}]`;
    // frame-exact: from the first frame's start to the last frame's end
    const start = r3(video(first / fps)), end = r3(Math.min(doc.duration, Math.max(video((last + 1) / fps), start + 0.001)));
    await onPatch({ notes: { add: [{ id, start, end, text, ...(areaImages.length && { images: areaImages }), at: Date.now() }] } });
    cancelArea(); setSelectedNote(id);
  };

  /**
   * Split view (SplitView.tsx): a comment on this side refers to an area of the video on the other. refAsked: this
   * side's comment waits for it; refPick: the other side's comment asked, and the next area dragged here goes to it.
   */
  const [refAsked, setRefAsked] = useState(false), [refPick, setRefPick] = useState(false);
  const askRef = () => { setRefAsked(true); splitSend({ kind: 'pick' }); };
  const endPick = (sent: boolean) => { setRefPick(false); closeInspect(); if (!sent) splitSend({ kind: 'ref-cancel' }); };
  /** The area dragged here, sent to the other side's comment: the frame with it outlined and up close, and where it is. */
  const sendRef = async (m: NonNullable<typeof marquee>) => {
    const box = marqueeBounds(m), c = sketchCanvas.current!, v = takeVideo.current, img = frame.current?.querySelector<HTMLImageElement>('img.still');
    const source: CanvasImageSource = show3d && v?.videoWidth ? v : img?.naturalWidth ? img : c;
    try {
      const blob = await areaPicture(source, c.width, c.height, box);
      const { path } = await devApi.uploadReference(new File([blob], `${doc.id}-${s.id}-area.png`, { type: 'image/png' }));
      const ps = play.scenes[index], fps = fpsOf(doc), [x, y, w, h] = box.map(v => Math.round(v * 100));
      const parts = shownObjects.map(o => o.label ? `${o.type} "${o.label}"` : o.type).slice(0, 8);
      const text = `[Reference: @board:${doc.id}/${s.id} "${doc.title}", ${tr('SC')} ${pad2(index + 1)} ${s.short} at ${frameTimecode(T.current, true, fps)} (${(T.current - (ps?.start ?? 0)).toFixed(1)} s into the scene), area x ${x}–${x + w}%, y ${y}–${y + h}% of the frame${parts.length ? `; covers ${parts.join(', ')}` : ''}; picture attached]`;
      splitSend({ kind: 'ref', image: path, text });
      endPick(true);
    } catch (e) { setAreaImageError((e as Error).message); endPick(false); }
  };
  const onSplit = useRef<(m: SplitMessage) => void>(() => {});
  onSplit.current = m => {
    if (m.kind === 'pick') { setPlaying(false); cancelArea(); setSelectArea(true); setRefPick(true); invalidate(); }
    if (m.kind === 'pick-cancel' && refPick) { setRefPick(false); closeInspect(); }
    if (m.kind === 'ref-cancel') setRefAsked(false);
    if (m.kind === 'ref' && refAsked) {
      setRefAsked(false);
      setAreaImages(list => [...list, m.image].slice(0, MAX_NOTE_PICTURES));
      setAreaText(t => `${t.trim()}${t.trim() ? '\n' : ''}${m.text}`);
      window.focus(); setTimeout(() => frame.current?.querySelector<HTMLTextAreaElement>('.inspect-dialog textarea')?.focus());
    }
  };
  useEffect(() => onSplitMessage(m => onSplit.current(m)), []);
  // picking stops when the area tool is put away here, or on Esc
  useEffect(() => { if (refPick && !selectArea) { setRefPick(false); splitSend({ kind: 'ref-cancel' }); } }, [selectArea]);
  useEffect(() => {
    if (!refPick) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') endPick(false); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [refPick]);

  /** Whether a pointer is on the Camera view's sun (the key light), as it was last drawn. */
  const onLight = (e: { clientX: number; clientY: number; currentTarget: Element }) => {
    const at = live.current.nav?.light?.at;
    if (!at) return false;
    const r = e.currentTarget.getBoundingClientRect();
    return Math.hypot(e.clientX - r.left - at[0], e.clientY - r.top - at[1]) <= 14;
  };
  const resetLight = () => { tryLight(lightTried.current, null); lightTried.current = null; setLightSay(null); invalidate(); };
  /** The light tried, sent to the agent: a comment over the whole scene with its direction and the look's. */
  const sendLightNote = async (words: string) => {
    const ms = lightTried.current, k = keyLight(ms), ps = play.scenes[index], sid = doc.scenes[index]?.id;
    if (!ms || !k || !ps || !sid) throw new Error(tr('The light tried has gone (the scene changed): drag the sun again.'));
    const at = (t: number) => Math.round((dubbed ? sameMoment(t, dubbed, null) : t) * 100) / 100, a = at(ps.start);
    const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    const text = lightNoteText(words || tr('Put the look’s key light here.'), { scene: sid, dir: k.dir, look: k.look, take: ms.motion });
    await onPatch({ notes: { add: [{ id, start: a, end: Math.max(a + .1, at(ps.end)), text, at: Date.now() }] } });
    setSelectedNote(id);
  };

  const s = doc.scenes[index];
  // The stills show the scene's still for the beat at the playhead; a beat without one plays as the scene does.
  const still = shownView === 'stills' ? stillAt(doc, s, (dubbed ? sameMoment(T.current, dubbed, null) : T.current) - s.start) : undefined;
  const take = takes[index], show3d = frameShown && shownView === 'render' && blender[index];
  // What the frame says it shows, and what it says is missing there.
  const inLook = !!sceneLookOf(doc, s.id)?.scenes[s.id], hasGraph = graphs.has(s.id);
  const frameSource = shownView === 'stills' ? still ? tr(' · STILL') : '' : shownView === 'graph' ? tr(' · GRAPH') : shownView === 'camera' ? tr(' · CAMERA')
    : shownView === 'focus' ? hasGraph && !graphs.get(s.id)?.shown().seq.focus?.length ? tr(' · FOCUS, GUESSED') : tr(' · FOCUS') : shownView === 'overlap' ? tr(' · OVERLAP')
    : show3d ? ` · BLENDER ${take!.quality.toUpperCase()}` : hasGraph ? tr(' · MOTION GRAPH') : inLook ? ' · 2D' : '';
  const stageHere = shownView === 'render' && !show3d && !!doc.stage?.scenes.includes(s.id);
  const frameMissing = stageHere ? '' : shownView === 'stills' ? still ? '' : tr('No still at this moment') : shownView === 'focus' || shownView === 'overlap' ? hasGraph ? '' : tr('No motion graph for this scene: nothing to mark') : shownView === 'graph' || shownView === 'camera' ? hasGraph ? '' : tr('No motion graph for this scene')
    : !show3d && !hasGraph && !inLook ? tr('Not rendered yet') : '';
  /** A scene playing its Blender take that has another (its drawing, a chapter draft or its graph), to go back to. */
  const otherTake = show3d && (inLook || !!drafted.byScene[s.id] || hasGraph);
  const builtCount = takes.filter(Boolean).length;
  // Progress in what the video is made in: its 2D look once one is chosen, 3D once a shot is built, else the sketch.
  const readyOf = (list?: { tone: string }[]) => list?.filter(x => x.tone === 'ready').length ?? 0;
  const progress: { label: string; done: number; open: Workspace }[] = [
    ...(lookStatuses ? [{ label: tr('2D'), done: readyOf(lookStatuses), open: 'animatic' as const }] : []),
    ...(builtCount && ON_3D ? [{ label: tr('3D'), done: builtCount, open: 'sequence' as const }] : []),
  ];
  // (a lesson has no stills: its Lesson workspace is where it stands)
  if (!progress.length && doc.kind !== 'lesson') progress.push({ label: tr('Stills'), done: readyOf(sketchStatuses), open: 'sketch' });
  // Producing a plan with open problems is allowed, but said: the explanation may still change.
  const problems = doc.brief ? planProblems(doc) : [];
  const planWarning = !!problems.length && <p className="hint warn-text plan-warning">{tr('The plan has')} {problems.length} {tr(problems.length === 1 ? 'open problem' : 'open problems')}{tr(': what is produced now may have to follow later fixes. See the Plan tab.')}</p>;
  const openPlan = () => { setPlanView('overview'); openWorkspace('plan'); };
  // The whole video's open comments, in the top row: its icon opens them all, every scene's (a scene's own open from
  // its player). Your own comments and reviewers' comments are counted apart, one badge each.
  const reviewersOpen = reviewerComments(doc).filter(f => !f.resolved).length, commentsOpen = openNotes(doc).filter(n => noteState(n) === 'open').length;
  const commentsTitle = `${tr('Comments on the whole video')} · ${tr('your open ones')}: ${commentsOpen}${reviewersOpen ? ` · ${tr('from reviewers')}: ${reviewersOpen}` : ''}`;
  // The scene's open comments, on its comments button among the board frame's controls.
  const sceneAgentOpen = sceneNotes(doc, index).filter(n => noteState(n) === 'open').length, sceneReviewersOpen = s ? reviewerComments(doc, s.id).filter(f => !f.resolved).length : 0;
  // The paused frame rendered in Blender, when the scene at the playhead plays a 3D take: its take, and where on the
  // take's clock the playhead is (a scene of a span starts partway into its take)
  const blenderFrame = useBlenderFrame();
  const take3d = (() => { const ms = s ? playedMotionScene(doc.id, s.id) : null; return ms && ms.shown().seq.dim === '3d' ? ms : null; })();
  const renderFrame = (engine: BlenderEngine) => {
    if (!take3d || !s) return;
    setPlaying(false);
    const at = dubbed ? sameMoment(T.current, dubbed, null) : T.current;
    void blenderFrame.render(doc.id, take3d.motion, Math.max(0, at - s.start) + (take3d.played.span?.offset ?? 0), engine);
  };
  /** A comment's moment shown in whichever player shows the scene, paused there. */
  const showMoment = (t: number) => {
    if (scenePlayer) setPlayerSeek(p => ({ at: onPlay(t), k: (p?.k ?? 0) + 1 }));
    else { setPlaying(false); seek(onPlay(t)); }
  };
  return (
    <div className="wrap board-workspace">
      <header className="board-context">
        <WorkspaceTitle value={workspace} onChange={openWorkspace} doc={doc} />
        <div className="board-summary" aria-label={tr('Storyboard summary')}><span title={doc.brief ? tr('Actual runtime, then the length asked for in the brief') : undefined}>{timecode(doc.duration)} {tr('runtime')}{doc.brief && <span className="board-target"> / {doc.brief.minutes} {tr('min requested')}</span>}</span>{doc.brief && <span>{doc.brief.language ?? tr('English')}</span>}{!progress.length && <span>{doc.scenes.length} {tr('scenes')}</span>}{doc.brief && <button type="button" className={`ready${problems.length ? '' : ' done'}`} onClick={openPlan}
          title={problems.length ? problems.join('\n') : tr('No open problems in the plan')}>{problems.length ? `${tr('Plan')} · ${problems.length} ${tr('open')}` : tr('Plan ready')}</button>}{progress.map(p => <button key={p.label} type="button" className={`ready${p.done === doc.scenes.length ? ' done' : ''}`} onClick={() => openWorkspace(p.open)}
          title={`${p.done} of ${doc.scenes.length} scenes ready in ${p.label}`}>{p.label} {p.done}/{doc.scenes.length}</button>)}</div>
        {/* The 2D animatic's panels, as icons in this row: one row for where the video stands and what to open. */}
        {workspace === 'animatic' && <div className="board-context-actions view-toolbar-actions">
        <span className="views head-views" role="radiogroup" aria-label={tr('Frame shows')}>
          {VIEWS.map(v => {
            // a video made before videos were motion graphs has no graph to show
            const off = GRAPH_VIEWS.includes(v.id) && !graphBased;
            return <button key={v.id} type="button" role="radio" aria-checked={shownView === v.id} disabled={off} title={off ? tr('This video has no motion graph: it was made before videos were planned as graphs') : v.title} onClick={() => setView(v.id)}>{v.label}</button>;
          })}
        </span>
        <PanelToggle iconOnly panel="animatic-timeline" open={timelineOpen} onToggle={() => { revealTimeline.current = !timelineOpen; setTimelineOpen(!timelineOpen); }} label={tr('Timeline')} icon={<Scissors />} />
        <VoiceMenu doc={doc} dub={dub} flash={voiceFlash} onChoose={chooseDub} />
        <button type="button" className="panel-toggle head-icon" aria-pressed={shownView === 'camera'} disabled={!graphBased} onClick={toggleCamera}
          aria-label={tr('Camera')} data-tooltip={graphBased ? tr('Camera: the scene’s camera from outside, its path and moves, beside what it sees; its moves on a timeline to comment on (C)') : tr('This video has no motion graph: it was made before videos were planned as graphs')}>
          <CameraIcon />
        </button>
        <BlenderMenu busy={blenderFrame.busy} onRender={renderFrame} disabledWhy={take3d ? undefined : tr('The scene at the playhead plays no 3D take: only a 3D take renders in Blender')} />
        <span className="head-sep" aria-hidden="true" />
        {!!doc.looks2d?.find(l => l.id === doc.look2d)?.direction && <PanelToggle iconOnly panel="visual-language-panel" open={animaticPanel === 'language'} onToggle={() => toggleAnimaticPanel('language')} label={tr('Visual language')}
          icon={<BookOpen />} />}
        <LookChip iconOnly doc={doc} graph={graphFrame} open={animaticPanel === 'look'} onToggle={() => toggleAnimaticPanel('look')} />
        {!!doc.look2d && <PanelToggle iconOnly panel="build-panel" open={animaticPanel === 'build'} onToggle={() => toggleAnimaticPanel('build')} label={tr('Build')}
          icon={BUILD_ICON} busy={!!look2d.job} busyTitle={tr('Building…')} count={scenesLeft(doc).length + scenesLeft(doc, { own: true }).length} countTitle={tr('Scenes left to draw')} />}
        {!!doc.look2d && <PanelToggle iconOnly panel="codex-review-panel" open={animaticPanel === 'review'} onToggle={() => toggleAnimaticPanel('review')} label={tr('Review')}
          icon={<SearchCheck />}
          busy={visualReview.running} busyTitle={tr('Reviewing…')} count={visualReview.issues} countTitle={tr('Issues in the latest reviews')} />}
        <button type="button" className="panel-toggle head-icon" aria-expanded={animaticPanel === 'video-comments'} aria-controls="video-comments-panel" onClick={() => toggleAnimaticPanel('video-comments')}
          aria-label={commentsTitle} data-tooltip={commentsTitle}>
          <MessageSquare />
          {!!commentsOpen && <span className="panel-toggle-count" title={tr('Your open comments')}>{commentsOpen}</span>}
          {!!reviewersOpen && <span className="panel-toggle-count reviewers" title={tr('Open comments from reviewers')}>{reviewersOpen}</span>}
        </button>
          <ReviewLoopButton doc={doc} scope="video" chapter={doc.scenes[index]?.chapter} scene={doc.scenes[index]?.id} className="panel-toggle head-icon" />
          {!graphFrame && <button type="button" className="panel-toggle head-icon" onClick={() => openPerspectives()} aria-label={tr('Perspectives')} data-tooltip={tr('Perspectives: every way a scene can be seen. Re-stage a scene in one from Build scene.')}><Aperture /></button>}
          <HelpButton label={tr('About the 2D animatic workspace')} help={tr('2D animatic plays the whole video, scene after scene, with its voice, music and effects as the cut has them: the scene navigator, the scene at the playhead in its look with its visual direction around the player, and its beats under it. Render plays each scene’s take, whatever made it (its look, its motion graph or Blender: pick it on the scene’s take rail); Graph shows a motion graph video’s scenes as their nodes’ boxes; Stills shows the stills the chat drew. The comments icon up here opens the whole video’s comments; the one under the player, the scene’s. Timeline opens the cut under the player: View only plays and scrubs it, Edit changes it (drag sentences, pauses, music and effects; ⌘Z undoes), and the Inspector shows the levels and what is selected. On the right: Visual language holds the continuity rules and how things are depicted; the look chip shows the look\'s library reference and changes the look; Build draws the scenes left and connects the cuts; Review has an art director and an educator check drawn scenes: how they look, and how clearly they explain.')} />
        </div>}
      </header>
      {blenderFrame.view}
        <div id="storyboard-details" popover="auto" role="dialog" className="storyboard-details" aria-labelledby="brief-h" onToggle={e => setDetailsOpen(e.newState === 'open')}>
          <div className="side-panel-head"><h2 id="brief-h">{tr('About this storyboard')}</h2><button type="button" className="quiet" aria-label={tr('Close storyboard details')} popoverTarget="storyboard-details" popoverTargetAction="hide"><X className="glyph" /></button></div>
          <div className="side-panel-body">
            {renaming ? <TitleEditor value={doc.title} onSave={async title => onReplace(await boardApi.patch(doc.id, { title }))} onDone={() => setRenaming(false)} />
              : <div className="board-title-row"><h3>{doc.title}</h3><span className="board-title-actions">
                <button type="button" className="quiet" onClick={() => setRenaming(true)}>{tr('Rename…')}</button>
                <button type="button" className="quiet" title={tr('Save this storyboard and what was made for it as one file, to open on another computer')}
                  onClick={() => { document.getElementById('storyboard-details')?.hidePopover(); setExporting(true); }}>{tr('Export project…')}</button>
              </span></div>}
            {doc.kicker && <p className="kicker">{doc.kicker}</p>}
            {doc.lede && <p className="lede">{doc.lede}</p>}
            <div className="meta"><span title={doc.brief ? tr('Actual runtime, then the length asked for in the brief') : undefined}>{timecode(doc.duration)} {tr('runtime')}{doc.brief && <span className="board-target"> / {doc.brief.minutes} {tr('min requested')}</span>}</span>{doc.brief && <span>{doc.brief.language ?? tr('English')}</span>}<span>{doc.scenes.length} {tr('scenes')}</span><span>{doc.chapters.length} {tr('chapters')}</span><span>~{Math.round(wordCount(doc) / 10) * 10} {tr('words of VO')}</span><span>{tr('16:9 frame')}</span></div>
            {!!doc.legend.length && <ul className="legend" aria-label={tr('Color language')}>{doc.legend.map(l => <li key={l.label}><i className={l.ghost ? 'gh' : undefined} style={{ '--sw': l.color } as CSSProperties} />{l.label}</li>)}</ul>}
          </div>
        </div>
        <ProjectExport board={doc.id} open={exporting} onClose={() => setExporting(false)} />
      <WorkspaceRail value={workspace} onChange={openWorkspace} boardTitle={doc.title} detailsOpen={detailsOpen} doc={doc} />
      <div className="workspace-layout" ref={workspaceTop}>
        <main className={`workspace-content${editing && inspectorOpen && !dockInspector ? ' editor-docked' : ''}`}>

      {doc.kind === 'lesson' && <div id="workspace-panel-lesson" role="tabpanel" aria-labelledby="workspace-tab-lesson" hidden={workspace !== 'lesson'}>
        {workspace === 'lesson' && <LessonView doc={doc} index={index} onPick={pick} onPatch={onPatch} />}
      </div>}

      <div id="workspace-panel-plan" role="tabpanel" aria-labelledby="workspace-tab-plan" hidden={workspace !== 'plan'}>
      <ViewToolbar<PlanView> tabs={{ id: 'plan-view', label: tr('Plan views'), items: PLAN_VIEWS, value: planView, onChange: setPlanView }} helpLabel={tr('About the Plan workspace')}
        help={tr('Storyboard overview is the plan: its look and approach, and every scene with its narration and the draft of its graph. Regenerate the plan makes changes across the storyboard. Selected scene contains the scene navigator, narration, visuals, and scene comments.')}>
        {doc.brief && <PanelToggle panel="regenerate-panel" open={regenerateOpen} onToggle={() => setRegenerateOpen(open => !open)} label={tr('Regenerate')}
          icon={BUILD_ICON} busy={regenerate.running} busyTitle={tr('Regenerating…')} count={regenerate.waiting} countTitle={tr('Versions playing or a regenerated plan waiting')} />}
      </ViewToolbar>
      <div className="plan-layout">
      <div className="plan-main">
      <div id="plan-view-panel-overview" role="tabpanel" aria-labelledby="plan-view-tab-overview" hidden={planView !== 'overview'}>
        {workspace === 'plan' && (doc.plan === 'graph' ? <GraphPlan doc={doc} onRefresh={onRefresh} onSeek={openPlanScene} /> : <PlanPanel doc={doc} onRefresh={onRefresh} onSeek={openPlanScene} />)}
      </div>
      <div id="plan-view-panel-scene" role="tabpanel" aria-labelledby="plan-view-tab-scene" hidden={planView !== 'scene'}>
        {workspace === 'plan' && <SceneStrip doc={doc} index={index} onSelect={pick} />}
        <SelectedScenePlan doc={doc} index={index} active={workspace === 'plan' && planView === 'scene'} voice={voice.status} voiceError={voice.error} onVoiceRefresh={voice.refresh} onRefresh={onRefresh} onSeek={seekTo} onCue={seek} />
      </div>
      </div>
      </div>
      {workspace === 'plan' && doc.brief && <SidePanel id="regenerate-panel" kicker={tr('Plan')} title={tr('Regenerate the plan')} open={regenerateOpen} onClose={() => setRegenerateOpen(false)} closeLabel={tr('Close Regenerate')}>
        <RegeneratePanel doc={doc} onRefresh={onRefresh} onStatus={(waiting, running) => setRegenerate({ waiting, running })} />
      </SidePanel>}
      </div>

      <div id="workspace-panel-sketch" role="tabpanel" aria-labelledby="workspace-tab-sketch" hidden={workspace !== 'sketch'}>
      <ViewToolbar helpLabel={tr('About the Stills workspace')}
        help={tr('The stills the chat drew for each scene, one per beat: the cheap way to settle how a scene looks before its graph and code are written.')} />
      {workspace === 'sketch' && <SceneStrip doc={doc} index={index} onSelect={pick} statuses={sketchStatuses} />}
        <Disclosure board={doc.id} name="sketch-sequence" title={tr('Whole sequence')} defaultOpen className="animatic-scope sequence-scope">
          <div role="region" aria-label={tr('Whole sequence')}>
          <StillsPanel scope="sequence" doc={doc} index={index} />
          </div>
        </Disclosure>
        <Disclosure board={doc.id} name="sketch-scene" title={`${tr('Selected scene')} · ${pad2(index + 1)} ${s.title}`} defaultOpen className="animatic-scope selected-scope">
          <div role="region" aria-label={tr('Selected scene')}>
          <StillsPanel scope="scene" doc={doc} index={index} />
          </div>
        </Disclosure>
      </div>

      <div id="workspace-panel-animatic" role="tabpanel" aria-labelledby="workspace-tab-animatic" hidden={workspace !== 'animatic'}>
      {/* The video's one player and clock: the scene in its 2D look, or the board's frame for the sketch, 3D and Compare,
          with the cut's timeline under it once opened. */}
      <div className="animatic-fit" ref={animaticFit} data-full-root>
        {workspace === 'animatic' && <>
        {!produced && !graphFrame && <NoVideoLook onOpen={() => setAnimaticPanel('look')} />}
        {!timelineShown && <SceneStrip doc={play} index={index} onSelect={pick} statuses={animaticStatuses}
          chapterAction={{ label: tr('Draw the chapter freestyle'), onClick: setFreestyle }}
          chapterTools={chapterBuildTools}
          marks={doc.scenes.map((x, i) => [hasOwnLook(doc, x.id) ? `${tr('In its own look')}: ${sceneLookOf(doc, x.id)!.name}` : '', dubbed && slowedBy(dubbed.scenes[i]) ? `${dub!.language}: ${slowedBy(dubbed.scenes[i])}` : ''].filter(Boolean).join(' · ') || undefined)} />}
        {freestyle && <ChapterDraftDialog doc={doc} chapter={freestyle} look={sceneLookOf(doc, doc.scenes.find(x => x.chapter === freestyle)?.id ?? s.id)} onClose={() => setFreestyle(null)} />}
        {scenePlayer && <AnimaticScene doc={play} index={index} run={look2d} clock={sceneClock}
          blender={ON_3D && take ? { src: takeFrameUrl(names[index], take, 1), quality: take.quality, onPlay: () => playBlender(index, true) } : undefined} sound={playerTools} underTimeline={timelineShown} onPatch={patchFromPlay} seekTo={playerSeek}
          commenting={animaticPanel === 'comments'} onComments={(open, tab, status) => { if (tab) setCommentTab(tab); if (status) setCommentStatus(status); if (open) { setInspectorOpen(false); setAnimaticPanel('comments'); } else toggleAnimaticPanel('comments'); }}
          inspecting={editing && inspectorOpen && dockInspector}
          review={visualReview.scenes[s.id]} onOpenReview={() => setAnimaticPanel('review')} building={animaticPanel === 'scene'} onBuild={() => toggleAnimaticPanel('scene')} onReplace={onReplace}
          takes={playedTakes} onTake={playChapter} onDeleteDraft={async id => { await chapterDraftApi.remove(doc.id, id); loadDrafts(); }}
          onCloseDock={() => { setInspectorOpen(false); setAnimaticPanel(p => p === 'comments' || p === 'scene' ? '' : p); }} dock={<>
          {editing && dockInspector && <SidePanel id="editor-inspector" kicker={tr('Timeline')} title={tr('Inspector')} docked open={inspectorOpen} onClose={() => setInspectorOpen(false)} closeLabel={tr('Close the Inspector')}>{inspectorBody}</SidePanel>}
          <SidePanel id="scene-comments-panel" kicker={`${tr('2D animatic')} · ${s.title}`} title={`${tr('Comments')} · ${tr('Scene')} ${pad2(index + 1)}`} docked open={animaticPanel === 'comments'} onClose={() => setAnimaticPanel('')} closeLabel={tr('Close comments')}>
            <CommentTabs tab={commentTab} onTab={setCommentTab} agentCount={sceneNotes(doc, index).filter(n => noteState(n) === 'open').length} reviewerCount={reviewerComments(doc, s.id).filter(f => !f.resolved).length}
              agent={<SceneComments doc={doc} index={index} run={look2d} status={commentStatus} onStatus={setCommentStatus} selected={selectedNote} onSelect={n => setSelectedNote(n.id)} onPatch={onPatch} onReplace={onReplace} onSeek={n => setPlayerSeek(p => ({ at: onPlay(n.start), k: (p?.k ?? 0) + 1 }))} />}
              reviewers={<ReviewerComments doc={doc} index={index} onPatch={onPatch} onSeek={at => setPlayerSeek(p => ({ at: onPlay(at), k: (p?.k ?? 0) + 1 }))} />} />
          </SidePanel>
          <SidePanel id="scene-build-panel" kicker={`${tr('2D animatic')} · ${s.title}`} title={`${tr('Build scene')} ${pad2(index + 1)}`} docked open={animaticPanel === 'scene'} onClose={() => setAnimaticPanel('')} closeLabel={tr('Close Build')}>
            <SceneBuildPanel doc={doc} index={index} run={look2d} onRefresh={onRefresh} />
          </SidePanel>
          </>} />}
        </>}
        {frameShown && <SidePanel id="scene-comments-panel" kicker={`${tr('2D animatic')} · ${s.title}`} title={`${tr('Comments')} · ${tr('Scene')} ${pad2(index + 1)}`} open={animaticPanel === 'comments'} onClose={() => setAnimaticPanel('')} closeLabel={tr('Close comments')}>
          <CommentTabs tab={commentTab} onTab={setCommentTab} agentCount={sceneNotes(doc, index).filter(n => noteState(n) === 'open').length} reviewerCount={reviewerComments(doc, s.id).filter(f => !f.resolved).length}
            agent={<SceneComments doc={doc} index={index} run={look2d} status={commentStatus} onStatus={setCommentStatus} selected={selectedNote} onSelect={selectNote} onEditArea={editNoteArea} areaEditing={areaEdit?.id ?? null} onPatch={onPatch} onReplace={onReplace} onSeek={n => { setPlaying(false); seek(onPlay(n.start)); }} />}
            reviewers={<ReviewerComments doc={doc} index={index} onPatch={onPatch} onSeek={at => { setPlaying(false); seek(onPlay(at)); }} />} />
        </SidePanel>}
        <div className="review-workspace board-player" hidden={!frameShown}>
        <section className="stage">
          <div className="player" tabIndex={0} role="region" aria-label={tr('Scene preview')} onPaste={selectArea ? e => void pasteAreaImage(e) : undefined} onClick={e => { if (e.target instanceof HTMLCanvasElement) e.currentTarget.focus({ preventScroll: true }); }}>
            <div className={`frame-fit${shownView === 'camera' ? ' camera-split' : ''}${objectsOpen ? ' inspecting' : ''}`}>
              {/* the Camera view's left pane: the camera's path seen from outside; drag moves it, ⌘-drag turns it, scroll zooms, double-click resets */}
              <div className="camera-outside" hidden={shownView !== 'camera'}
                onWheel={e => { const o = live.current.orbit; o.zoom = Math.max(.1, Math.min(20, o.zoom * Math.exp(-e.deltaY * .0015))); invalidate(); }}
                onDoubleClick={e => { if (onLight(e)) { resetLight(); return; } live.current.orbit = { ...DEFAULT_ORBIT, view: camMode }; invalidate(); }}
                onPointerDown={e => {
                  if (e.button !== 0) return;
                  e.preventDefault();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  // on the sun a drag moves the key light, in any view
                  const nav = live.current.nav;
                  if (nav?.light && onLight(e)) { lightDrag.current = { nav, front: nav.light.front, x: e.clientX, y: e.clientY, moved: false }; return; }
                  // behind the camera any drag turns round it; a ⌘-drag on a straight-on view turns it into the orbit
                  let o = live.current.orbit;
                  const turn = e.metaKey || e.ctrlKey;
                  if (turn && o.view !== 'orbit' && o.view !== 'follow') { o = live.current.orbit = orbitFrom(o); setCamMode('orbit'); }
                  const mode = o.view === 'follow' ? 'around' : turn ? 'turn' : 'pan';
                  orbitDrag.current = { mode, x: e.clientX, y: e.clientY, yaw: mode === 'around' ? o.fyaw ?? 0 : o.yaw, pitch: mode === 'around' ? o.fpitch ?? 14 : o.pitch, pan: o.pan, nav: live.current.nav };
                }}
                onPointerMove={e => {
                  const ld = lightDrag.current;
                  if (ld) {
                    if (!e.currentTarget.hasPointerCapture(e.pointerId) || (!ld.moved && Math.hypot(e.clientX - ld.x, e.clientY - ld.y) < 3)) return;
                    ld.moved = true;
                    const r = e.currentTarget.getBoundingClientRect(), dir = ld.nav.light?.from(e.clientX - r.left, e.clientY - r.top, ld.front);
                    if (dir) { const ms = playedMotionScene(live.current.doc.id, hoverScene); tryLight(ms, dir); lightTried.current = ms; invalidate(); }
                    return;
                  }
                  const od = orbitDrag.current;
                  if (!od) { e.currentTarget.classList.toggle('over-light', onLight(e)); return; }
                  if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
                  const o = live.current.orbit, dx = e.clientX - od.x, dy = e.clientY - od.y;
                  if (od.mode === 'around') { o.fyaw = od.yaw - dx * .4; o.fpitch = Math.max(-80, Math.min(80, od.pitch + dy * .3)); }
                  else if (od.mode === 'turn') { o.yaw = od.yaw - dx * .4; o.pitch = Math.max(2, Math.min(89, od.pitch + dy * .3)); }
                  else if (od.nav) { const dpr = Math.min(2, window.devicePixelRatio || 1); o.pan = panBy(od.pan, od.nav, dx * dpr, dy * dpr); }
                  invalidate();
                }}
                onPointerUp={e => {
                  const ld = lightDrag.current;
                  lightDrag.current = null; orbitDrag.current = null;
                  if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
                  // a light moved: the box to send it to the agent opens over the pane
                  if (ld?.moved) { const k = keyLight(lightTried.current); if (k?.trial) setLightSay({ dir: k.dir, look: k.look }); }
                }}
                onPointerLeave={e => e.currentTarget.classList.remove('over-light')}>
                <canvas ref={outsideCanvas} aria-label={tr('The scene’s camera seen from outside, with its path and its key light (drag the sun to try the light from elsewhere)')} />
                {lightSay && <LightComment key={hoverScene} dir={lightSay.dir} look={lightSay.look} onSend={sendLightNote} onReset={resetLight} onClose={() => setLightSay(null)} />}
                {/* how the pane looks: round the world, from behind the camera, or straight onto a plane (3D scenes) */}
                <div className="camera-views" role="radiogroup" aria-label={tr('Camera view')} onPointerDown={e => e.stopPropagation()} onDoubleClick={e => e.stopPropagation()}>
                  {([['orbit', tr('Free'), tr('Round the world: drag moves, ⌘ + drag turns')], ['follow', tr('Behind'), tr('Behind the camera, third person: drag turns round it, scroll moves closer')],
                    ['xy', 'XY', tr('Straight onto the XY plane (from the front)')], ['xz', 'XZ', tr('Straight onto the XZ plane (from above)')], ['yz', 'YZ', tr('Straight onto the YZ plane (from the side)')]] as [CameraViewMode, string, string][]).map(([m, label, title]) => {
                    const flat = !!s && graphs.get(s.id)?.shown().seq.dim !== '3d';
                    return <button key={m} type="button" role="radio" aria-checked={camMode === m} disabled={flat && m !== 'orbit'} aria-label={title}
                      onClick={() => { live.current.orbit = { ...DEFAULT_ORBIT, view: m }; setCamMode(m); invalidate(); }}>{label}</button>;
                  })}
                </div>
              </div>
              <div ref={frame} className={`frame${show3d ? ' show-3d' : ''}`} data-inspect={selectArea || !!areaEdit || undefined}
              onPointerDown={e => {
                if (areaEdit && !(e.target as HTMLElement).closest('.area-edit-bar')) {
                  // a comment's area redrawn: a new box from here (a click alone keeps the one there was)
                  e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId);
                  const r = e.currentTarget.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
                  setAreaEdit(a => a && { ...a, was: a.box, box: { x0: x, y0: y, x1: x, y1: y } });
                  return;
                }
                if (!selectArea) return;
                e.preventDefault();
                e.currentTarget.setPointerCapture(e.pointerId);
                const rect = e.currentTarget.getBoundingClientRect();
                const x = (e.clientX - rect.left) / rect.width, y = (e.clientY - rect.top) / rect.height;
                setMarquee({ x0: x, y0: y, x1: x, y1: y });
                setShowAreaDialog(false); setHoverObject(null);
              }}
              onPointerMove={e => {
                if (areaEdit && e.currentTarget.hasPointerCapture(e.pointerId)) {
                  const r = e.currentTarget.getBoundingClientRect(), clip = (v: number) => Math.max(0, Math.min(1, v));
                  setAreaEdit(a => a && { ...a, box: { ...a.box, x1: clip((e.clientX - r.left) / r.width), y1: clip((e.clientY - r.top) / r.height) } });
                  return;
                }
                if (!selectArea || !e.currentTarget.hasPointerCapture(e.pointerId) || !marquee) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const x = (e.clientX - rect.left) / rect.width, y = (e.clientY - rect.top) / rect.height;
                setMarquee({ ...marquee, x1: Math.max(0, Math.min(1, x)), y1: Math.max(0, Math.min(1, y)) });
              }}
              onPointerUp={e => {
                if (areaEdit && e.currentTarget.hasPointerCapture(e.pointerId)) {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                  setAreaEdit(a => a && (Math.abs(a.box.x1 - a.box.x0) > 0.02 && Math.abs(a.box.y1 - a.box.y0) > 0.02 ? { id: a.id, box: a.box } : { id: a.id, box: a.was ?? a.box }));
                  return;
                }
                if (!selectArea || !e.currentTarget.hasPointerCapture(e.pointerId) || !marquee) return;
                e.currentTarget.releasePointerCapture(e.pointerId);
                if (Math.abs(marquee.x1 - marquee.x0) > 0.02 && Math.abs(marquee.y1 - marquee.y0) > 0.02) {
                   if (refPick) void sendRef(marquee); else setShowAreaDialog(true);
                } else {
                   setMarquee(null);
                }
              }}
            >
              <canvas ref={sketchCanvas} className="sketch" aria-label={tr('Animatic preview of the current scene')} />
              <video ref={takeVideo} className="take" muted playsInline preload="auto" aria-label={tr('Blender render of the current scene')} onSeeked={invalidate} onLoadedData={invalidate} />
              {!!stagePlayed && <iframe ref={stageFrame} className="stage" src={stagePlayed.src} title={tr('The HTML stage of this video')} tabIndex={-1}
                onLoad={e => {
                  const el = e.currentTarget, src = stagePlayed.src, w = el.contentWindow as StageWindow | null, r = frame.current?.getBoundingClientRect();
                  stageReady.current = '';
                  setStageError('');
                  if (r?.width) el.style.transform = `scale(${r.width / STAGE_W})`;
                  // A page may put its stage on its window after it loads (once its data is fetched): looked for until it does.
                  let tries = 0;
                  const look = () => {
                    if (!w || el.getAttribute('src') !== src) return;
                    if (!w.__stage) { if (++tries < 300) window.setTimeout(look, 100); else setStageError(tr('its page never set window.__stage (a script error stops it: open the page on its own to see it)')); return; }
                    void Promise.resolve(w.__stage.ready).then(() => { if (el.getAttribute('src') === src) { stageReady.current = src; invalidate(); } },
                      (e: unknown) => { if (el.getAttribute('src') === src) setStageError(e instanceof Error ? e.message : String(e)); });
                  };
                  look();
                }} />}
              {still && <img className="still" src={stillsApi.url(doc.id, still.file)} alt={`${tr('Still of scene')} ${pad2(index + 1)}`} />}
              <canvas ref={guideCanvas} className="guides" aria-hidden="true" />
              <div className="frame-tag">{tr('SC')} {pad2(index + 1)} · {s.short.toUpperCase()}{frameSource}</div>
              {/* a graph video's scene with no take yet: the tag is the way to stage it (same place, so nothing moves) */}
              {frameMissing && (graphFrame && shownView === 'render' && !hasGraph && !show3d
                ? <button type="button" className="frame-tag right frame-tag-go" onClick={() => openWorkspace('motion')} data-tooltip={tr('This scene has no take yet: it plays as its plan. Stage it in the Motion graph.')}>{tr('No take yet · Stage it')}</button>
                : <div className="frame-tag right">{frameMissing}</div>)}
              {stageHere && stageError && <div className="frame-tag right stage-error" role="alert" data-tooltip={stagePlayed?.src}>{`${tr('Stage did not start')}: ${stageError}`}</div>}
              {stageHere && (doc.stage?.takes.length ?? 0) > 1 && <button type="button" className="frame-take-switch low" onClick={() => {
                const ts = doc.stage!.takes, k = ts.findIndex(x => x.id === stagePlayed?.id);
                setStageTake(ts[(k + 1) % ts.length].id);
              }} data-tooltip={tr('Which build of the HTML stage plays: click for the next one')}>{`${tr('Stage take')}: ${stagePlayed?.label ?? ''}`}</button>}
              {otherTake && <button type="button" className="frame-take-switch" onClick={() => playBlender(index, false)} title={tr('Play the scene’s other take in the render instead of its Blender take')}>
                {hasGraph ? tr('Play its motion graph') : tr('Play its drawing')}</button>}

              {selectArea && !marquee && <div className={`frame-tag sides${refPick ? ' ref-pick' : ''}`}>{refPick ? tr('Drag over the area to refer to in the comment on the other side (Esc cancels)') : commentFrames ? `${tr('Drag over the part of the picture that is wrong in')} ${framesWords(commentFrames)}` : tr('Drag over the frame to select an area')}</div>}
              {notesOnVideo && !selectArea && !areaEdit && shownView !== 'overlap' && openNotes(doc).flatMap(n => { const a = noteArea(n.text), at = onPlay(n.start), end = onPlay(n.end); return a && tenth >= at - .3 && tenth <= end + .3 ? [{ n, a }] : []; })
                .map(({ n, a }) => <div key={n.id} className={`note-area ${noteState(n)}`} style={boxStyle(a)}>
                  {/* its label takes the mouse (the box does not): a double click opens the comment to edit */}
                  <span style={{ pointerEvents: 'auto', cursor: 'pointer' }} title={`${noteWords(n.text)}\n${tr('Double-click to edit')}`}
                    onPointerDown={e => e.stopPropagation()} onClick={e => e.stopPropagation()}
                    onDoubleClick={e => { e.stopPropagation(); setPlaying(false); setEditingNote({ id: n.id, n: n.n ?? 0, words: noteWords(n.text), images: noteImages(n) }); }}>{tr('Note')} {n.n}</span>
                </div>)}
              {editingNote && (
                <div className="inspect-dialog" role="dialog" aria-label={`${tr('Edit comment')} ${editingNote.n}`} onPointerDown={e => e.stopPropagation()} onClick={e => e.stopPropagation()}
                  onPaste={e => { const files = imagesIn(e.clipboardData?.items); if (!files.length) return; e.preventDefault(); e.stopPropagation(); void attachEditImages(files); }}
                  onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); void attachEditImages(imagesIn(e.dataTransfer.files)); }}>
                  <h3>{tr('Edit comment')} {editingNote.n}</h3>
                  <p className="hint">{tr('Its area and moment stay as they are.')}</p>
                  <textarea autoFocus value={editingNote.words} onChange={e => setEditingNote({ ...editingNote, words: e.target.value })} onKeyDown={e => {
                    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); void saveEditedNote(); }
                    if (e.key === 'Escape') setEditingNote(null);
                  }} />
                  <NotePictures images={editingNote.images} busy={areaImageBusy} error={areaImageError} onAdd={files => void attachEditImages(files)}
                    onRemove={i => setEditingNote({ ...editingNote, images: editingNote.images.filter((_, k) => k !== i) })} />
                  <div className="inspect-actions">
                    <button className="quiet" onClick={() => setEditingNote(null)}>{tr('Cancel')}</button>
                    <button className="go" disabled={(!editingNote.words.trim() && !editingNote.images.length) || areaImageBusy} onClick={() => void saveEditedNote()}>{tr('Save')}</button>
                  </div>
                </div>
              )}
                  {selectArea && (showAreaDialog || commentFrames) && <div className="inspect-dialog" role="dialog" aria-label={commentFrames ? tr('Comment on frames') : tr('Comment on area')} onPointerDown={e => e.stopPropagation()} onClick={e => e.stopPropagation()}
                  onPaste={e => { e.stopPropagation(); void pasteAreaImage(e); }} onDragOver={e => e.preventDefault()}
                  onDrop={e => { e.preventDefault(); void attachAreaImages(imagesIn(e.dataTransfer.files)); }}>
                  <h3>{commentFrames ? tr('Comment on frames') : tr('Comment on area')}</h3>
                  <p className="hint">{(() => {
                    const f = areaFrames(), tc = (n: number) => frameTimecode(n / f.fps, true, f.fps);
                    if (f.list && f.list.length > 1 && f.last - f.first !== f.list.length - 1)
                      return `${tr('Saved as an edit note on the frames picked')} ${f.list.join(', ')} (${f.list.length} ${tr('frames')}, ${tc(f.first)}–${tc(f.last)}), ${tr('with the area and the objects in it.')}`;
                    return f.first === f.last
                      ? `${tr('Saved as an edit note on frame')} ${f.first} (${tc(f.first)}), ${tr('with the area and the objects in it. Mark frames with I and O on the timeline to comment on a range.')}`
                      : `${f.list ? tr('Saved as an edit note on the frames picked') : tr('Saved as an edit note on the frames marked')} ${f.first}–${f.last} (${tc(f.first)}–${tc(f.last)}, ${f.last - f.first + 1} ${tr('frames')}), ${tr('with the area and the objects in it.')}`;
                  })()}</p>
                  <textarea autoFocus placeholder={commentFrames ? tr('What is wrong in these frames? Drag over the picture to mark where (the whole frame when not marked).') : tr('e.g. make the box red')} value={areaText} onChange={e => setAreaText(e.target.value)} onKeyDown={e => {
                    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); addAreaNote(); }
                    if (e.key === 'Escape') cancelArea();
                  }} />
                  <NotePictures images={areaImages} busy={areaImageBusy} error={areaImageError} onAdd={files => void attachAreaImages(files)} onRemove={i => setAreaImages(list => list.filter((_, k) => k !== i))} />
                  <div className="inspect-actions">
                    <button className="quiet" onClick={() => { if (refAsked) { setRefAsked(false); splitSend({ kind: 'pick-cancel' }); } cancelArea(); }}>{tr('Cancel')}</button>
                    {paneSide() && <button className="quiet" disabled={refAsked || areaImageBusy || areaImages.length >= MAX_NOTE_PICTURES} onClick={askRef}
                      title={refAsked ? tr('Drag over an area of the video on the other side') : tr('Refer to the other side: drag over an area of the video there, and its picture and where it is (scene, moment, area) are added to this comment')}>
                      <Columns2 className="glyph" /> {refAsked ? tr('Waiting…') : tr('Other side')}</button>}
                    <button className="go" disabled={(!areaText.trim() && !areaImages.length) || areaImageBusy} onClick={() => { if (refAsked) { setRefAsked(false); splitSend({ kind: 'pick-cancel' }); } void addAreaNote(); }}>{tr('Send note')}</button>
                  </div>
                  </div>}
              {selectArea && marquee && <div className="inspect-marquee" style={boxStyle(marqueeBounds(marquee))} />}
              {areaEdit && <div className="inspect-marquee" style={boxStyle(marqueeBounds(areaEdit.box))} />}
              {areaEdit && <div className="area-edit-bar" role="group" aria-label={tr('Edit the comment\'s area')} onPointerDown={e => e.stopPropagation()}>
                <span>{tr('Note')} {(doc.sequence?.notes ?? []).find(x => x.id === areaEdit.id)?.n} · {tr('drag over the picture to redraw its area')}</span>
                <button type="button" className="quiet" onClick={() => setAreaEdit(null)}>{tr('Cancel')}</button>
                <button type="button" className="go" onClick={() => void saveNoteArea()}>{tr('Save area')}</button>
              </div>}
              {selectArea && hoverObject && !hover3d && <div className="inspect-hover" style={boxStyle(hoverObject.bounds)} />}
            </div>
              {objectsOpen && (
                <aside className="inspect-list" aria-label={tr('Comment on the frame')} onPointerDown={e => e.stopPropagation()}
                  onPaste={e => { e.stopPropagation(); void pasteAreaImage(e); }} onDragOver={e => e.preventDefault()}
                  onDrop={e => { e.preventDefault(); void attachAreaImages(imagesIn(e.dataTransfer.files)); }}>
                  <div className="inspect-head">
                    <h3>{marquee ? tr('Objects in area') : tr('Frame objects')}</h3>
                    <button className="quiet" onClick={() => setObjectsOpen(false)}>{tr('Close')}</button>
                  </div>
                  {shownObjects.length === 0 ? <p className="hint">{frameObjects.length ? tr('Nothing in this area.') : tr('No objects found. Only generated 2D scenes report them.')}</p> : shownObjects.map((obj, k) => (
                    <div key={k} className={`inspect-item${hoverObject === obj ? ' on' : ''}`} onMouseEnter={() => setHoverObject(obj)} onMouseLeave={() => setHoverObject(null)}>
                      <span className="inspect-type">{obj.type}</span> {obj.label}
                    </div>
                  ))}
                </aside>
              )}
            </div>
            {shownView === 'camera' && s && <CameraComments ms={graphs.get(s.id) ?? null} scene={s.id} start={play.scenes[index]?.start ?? 0} onFrame={onFrame} time={currentTime} range={cameraRange} onRange={setCameraRange}
              commenting={cameraCommenting} onCommenting={setCameraCommenting}
              onSeek={t => { setPlaying(false); seek((play.scenes[index]?.start ?? 0) + t); }}
              onSend={async (text, [a, b]) => {
                const start = play.scenes[index]?.start ?? 0, at = (t: number) => Math.round((dubbed ? sameMoment(start + t, dubbed, null) : start + t) * 100) / 100;
                const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
                await onPatch({ notes: { add: [{ id, start: at(a), end: Math.max(at(a) + .1, at(b)), text, at: Date.now() }] } });
                setSelectedNote(id);
              }} />}
            {lightOpen && <div className="light-pop" role="dialog" aria-label={tr('Look')} onPointerDown={e => e.stopPropagation()} onKeyDown={e => e.stopPropagation()}>
              <div className="light-pop-head">
                <span className="light-tabs">{(['light', 'palette'] as const).map(t => <button key={t} type="button" className={lookTab === t ? 'on' : ''} onClick={() => setLookTab(t)}>{tr(t === 'light' ? 'Light' : 'Palette')}</button>)}</span>
                <button type="button" className="icon" aria-label={tr('Close')} title={tr('Close (Esc): what was not kept goes')} onClick={() => setLightOpen(false)}><X /></button></div>
              <LookKnobs board={doc.id} groups={LIGHT_GROUPS} compact only={lookTab} onTry={patch => { setLookTrial(doc.id, patch); invalidate(); }} onKept={invalidate} />
            </div>}
            <div className="controls">
              <button className="icon" disabled={index === 0 && second === 0} title={tr('Previous scene (←)')} aria-label={tr('Previous scene')} onClick={() => step(-1)}><SkipBack className="filled" /></button>
              <button className="primary" aria-label={playing ? tr('Pause') : tr('Play')} onClick={togglePlay}><Play playing={playing} /></button>
              <button className="icon" disabled={index === doc.scenes.length - 1} title={tr('Next scene (→)')} aria-label={tr('Next scene')} onClick={() => step(1)}><SkipForward className="filled" /></button>
              <span className="tc">{timecode(second)} / {timecode(play.duration)}</span>
              {/* with the timeline closed, the scene at the playhead scrubs here, as a scene in a 2D look does in its own player */}
              {!timelineShown && play.scenes[index] ? <div className="scene-scrub">
                <input ref={el => { scrub.current = el; const sc = play.scenes[index]; if (el && sc) { el.max = String(Math.max(0.01, sc.end - sc.start)); el.value = String(Math.max(0, T.current - sc.start)); } }} type="range" min={0} step={0.01} defaultValue={0} aria-label={tr('Time in this scene')}
                  onChange={e => {
                    // Scrubbing stays in this scene: its far end is the next scene's start, which would take the playhead
                    // (and the rest of the drag) into the next scene. Only playing goes on from one scene into the next.
                    setPlaying(false);
                    const sc = play.scenes[index];
                    seek(sc.start + Math.min(Math.max(0, sc.end - sc.start - 0.01), Number(e.target.value)));
                  }} />
              </div> : <span className="spacer" />}
              {/* the take the scene plays, picked here as in the Motion graph: a shot in every scene it spans */}
              {graphBased && s && <TakePicker doc={doc} scene={s.id} playing={graphs.get(s.id)?.played.key} />}
              {/* what this scene drew before, to switch back to */}
              {graphBased && s && <RevisionPicker board={doc.id} scene={s.id} />}
              {playerTools}
              <span className="ctrl-sep" aria-hidden="true" />
              <button className="icon" aria-pressed={lightOpen} disabled={!has3d} onClick={() => setLightOpen(!lightOpen)} aria-label={tr('Look')}
                title={has3d ? tr('Look: the lights and the palette of the 3D look, tried on the video as it plays, then kept for the whole video (Esc closes)') : tr('Look: for videos with 3D scenes')}>
                <Lightbulb />
              </button>
              <span className="ctrl-sep" aria-hidden="true" />
              <SceneCommentsButton index={index} open={animaticPanel === 'comments'} count={sceneAgentOpen + sceneReviewersOpen} onToggle={() => toggleAnimaticPanel('comments')}
                countTitle={[`${sceneAgentOpen} ${tr('for the agent')}`, sceneReviewersOpen ? `${sceneReviewersOpen} ${tr('from reviewers')}` : ''].filter(Boolean).join(' · ')} />
              <button className="icon" aria-pressed={notesOnVideo} onClick={() => setNotesOnVideo(!notesOnVideo)} aria-label={notesOnVideo ? tr('Hide comment markers on the frame') : tr('Show comment markers on the frame')}
                title={notesOnVideo ? tr('Hide comments from the video (settled ones are only ever in the panel)') : tr('Show open comments on the video: areas at their moment, comments on the whole scene as icons')}>
                {notesOnVideo ? <MessageSquare /> : <MessageSquareOff />}
              </button>
              {/* the area comment, as a scene drawn in canvas code has it: drag a box over the frame, say what to change */}
              <button className="icon" aria-pressed={selectArea} onClick={() => { if (selectArea) closeInspect(); else { setSelectArea(true); setPlaying(false); } invalidate(); }}
                title={tr('Select an area of the frame and comment on it: saved as an edit note on this frame, or on the frames marked with I and O on the timeline, with the area and what is in it')} aria-label={tr('Comment on an area')}>
                <SquareDashed />
              </button>
              <span className="ctrl-sep" aria-hidden="true" />
              <button className="icon" aria-pressed={objectsOpen} onClick={() => { setObjectsOpen(o => !o); invalidate(); }}
                title={objectsOpen ? tr('Hide the frame objects') : tr('Show the frame objects')} aria-label={tr('Frame objects')}>
                <ListTree />
              </button>
              <button className="icon" aria-pressed={full} title={full ? tr('Exit full screen (F)') : tr('Full screen (F)')} aria-label={full ? tr('Exit full screen') : tr('Full screen')} onClick={toggleFull}>
                {full ? <Minimize /> : <Maximize />}
              </button>
            </div>

          </div>

        </section>
        </div>
        {timelineShown && <section id="animatic-timeline" className="cut-panel" aria-label={tr('Timeline')}>
      <EditorTimeline doc={cut.doc} picture={lookDoc ?? play} onPicturesDrawn={invalidate} focusFrames={selectedFrames}
        onCommentFrames={frames => { setCommentFrames(frames); seek(frames[0] / fpsOf(play)); setPlaying(false); setMarquee(null); setShowAreaDialog(false); setSelectArea(true); invalidate(); }} drawnCode={id => motionDoc?.animatic?.scenes[id] ?? ''} program={program} analysis={analysis} index={index} onSeek={seek} playhead={editorPlayhead} clock={editorClock} meter={editorMeter} follow={editorFollow} time={currentTime}
        readOnly={!editing} selected={editing ? cut.selected : null} onSelect={selectInCut} onEdit={cut.editCut} onCancelEdit={cut.cancelDraft}
        onShorten={editing && !shortening.busy ? (clip, seconds) => void askShorter(clip, seconds) : undefined}
        onRemoveSentence={editing && !removing.busy ? clip => void removeSentence(clip) : undefined}
        onCommentSentence={editing && !shortening.busy ? clip => {
          selectInCut({ kind: 'clip', clip });
          if (!inspectorOpen) toggleInspector();
          setCommentFocus(n => n + 1);
        } : undefined}
        onCancelAsks={editing && !shortening.busy ? clip => void cancelAsks(clip) : undefined} rewriting={shortening.busy}
        statuses={animaticStatuses}
        lead={dub && dubbed ? <>
          <span className="dub-badge" title={tr('The cut as the dub plays it. Edit the cut in the original language; the dub follows it.')}>{dub.language} · {tr('view only')}</span>
          <span className="hint">{timecodeTenths(program.duration)} · {timecodeTenths(doc.duration)} {tr('in')} {doc.brief?.language ?? tr('English')}{(() => { const n = dubbed.scenes.filter(x => slowedBy(x)).length; return n ? ` · ${n} ${n === 1 ? tr('scene slows down') : tr('scenes slow down')} ${tr('for the voice')}` : ''; })()}</span>
        </> : <>
          <ModeSwitch value={editorMode} onChange={setMode} />
          <span className="hint" title={program.edited ? tr('The cut has edits') : tr('The cut as laid out, before any edit')}>{timecodeTenths(program.duration)}{program.edited ? ` · ${tr('edited')}` : ''}{analysis?.pending ? ` · ${tr('analysing the audio')} ${analysis.total - analysis.pending}/${analysis.total}` : ''}</span>
          {(sentenceAsks > 0 || shortening.busy) && <button type="button" className="go" disabled={shortening.busy} onClick={() => void runShorten()}
            title={`${tr('The agent reads the whole narration with every sentence you dragged shorter or commented on, and changes the sentences near them as asked: rewords, merges or takes them out. Pictures and pauses stay; a cue on a sentence taken out moves to the next. It goes into the plan as one revision (undo it from the plan\'s history) and is spoken again.')} ${tr('On')} ${ENGINE_LABEL[engine.engine]} · ${engine.model}${engine.effort ? ` · ${engine.effort}` : ''}.`}>
            {shortening.busy ? tr('Rewriting…') : `${tr('Rewrite')} ${sentenceAsks} ${sentenceAsks === 1 ? tr('sentence') : tr('sentences')}`}</button>}
          {shortening.said && !shortening.busy && <span className="hint" role="status">{shortening.said}</span>}
          {shortening.error && <span className="error" role="alert">{shortening.error}</span>}
          {removing.busy && <span className="hint" role="status">{tr('Taking the sentence out…')}</span>}
          {removing.said && !removing.busy && <span className="hint" role="status">{removing.said}</span>}
          {removing.error && <span className="error" role="alert">{removing.error}</span>}
        </>}
        trail={editing && <>
          <span className="editor-history" role="group" aria-label={tr('History')}>
            <button type="button" className="quiet" onClick={cut.undo} disabled={!cut.canUndo} title={tr('Undo (⌘Z)')} aria-label={tr('Undo')}><Undo2 className="glyph" /></button>
            <button type="button" className="quiet" onClick={cut.redo} disabled={!cut.canRedo} title={tr('Redo (⇧⌘Z)')} aria-label={tr('Redo')}><Redo2 className="glyph" /></button>
          </span>
          {cut.saving && <span className="hint" role="status">{tr('Saving…')}</span>}
          <PanelToggle iconOnly panel="editor-inspector" open={inspectorOpen} onToggle={toggleInspector} label={tr('Inspector')} icon={INSPECTOR_ICON} />
        </>} />
        </section>}
      </div>
      {workspace === 'animatic' && !!doc.look2d && <SidePanel id="visual-language-panel" kicker={tr('2D animatic')} title={tr('Visual language')} open={animaticPanel === 'language'} onClose={() => setAnimaticPanel('')} closeLabel={tr('Close')}>
        <VisualLanguagePanel doc={doc} index={index} run={look2d} onReplace={onReplace} />
      </SidePanel>}
      {workspace === 'animatic' && <SidePanel id="look-panel" kicker={tr('2D animatic')} title={tr('Look')} open={animaticPanel === 'look'} onClose={() => setAnimaticPanel('')} closeLabel={tr('Close the look panel')}>
        {graphFrame ? <><MotionLook doc={doc} onChanged={onRefresh} />{has3d && <div className="look-world"><div className="field-label">{tr('The 3D look’s palette')}</div>
            <LookKnobs board={doc.id} compact only="palette" onTry={patch => { setLookTrial(doc.id, patch); invalidate(); }} onKept={invalidate} /></div>}</>
        : <LookPanel doc={doc} run={look2d} onChoose={() => { setAnimaticPanel(''); openWorkspace('look'); }}
          world={has3d ? <div className="look-world"><div className="field-label">{tr('The 3D look’s palette')}</div>
            <LookKnobs board={doc.id} compact only="palette" onTry={patch => { setLookTrial(doc.id, patch); invalidate(); }} onKept={invalidate} /></div> : undefined} />}
      </SidePanel>}
      {workspace === 'animatic' && <SidePanel id="video-comments-panel" kicker={tr('2D animatic')} title={`${tr('Comments')} · ${tr('Whole video')}`} open={animaticPanel === 'video-comments'} onClose={() => setAnimaticPanel('')} closeLabel={tr('Close comments')}>
        <CommentTabs agentCount={commentsOpen} reviewerCount={reviewersOpen}
          agent={<SceneComments doc={doc} index={index} whole run={look2d} selected={selectedNote} onSelect={n => setSelectedNote(n.id)} onPatch={onPatch} onReplace={onReplace} onSeek={n => showMoment(n.start)} />}
          reviewers={<ReviewerComments doc={doc} index={index} whole onPatch={onPatch} onSeek={showMoment} />} />
      </SidePanel>}
      {workspace === 'animatic' && !!doc.look2d && <SidePanel id="build-panel" kicker={tr('2D animatic')} title={tr('Build')} open={animaticPanel === 'build'} onClose={() => setAnimaticPanel('')} closeLabel={tr('Close Build')}>
        <BuildPanel doc={doc} run={look2d} onRefresh={onRefresh} />
      </SidePanel>}
      {workspace === 'animatic' && !!doc.look2d && <SidePanel id="codex-review-panel" kicker={tr('2D animatic')} title={tr('Specialist review')} open={animaticPanel === 'review'} onClose={() => setAnimaticPanel('')} closeLabel={tr('Close the review')}>
        <AnimaticReview doc={doc} index={index} onSeek={t => { setView('render'); seekTo(t); }} onOpenScene={openAnimaticScene} onStatus={setVisualReview} />
      </SidePanel>}
      {editing && !dockInspector && <SidePanel id="editor-inspector" kicker={tr('Timeline')} title={tr('Inspector')} open={inspectorOpen} onClose={() => setInspectorOpen(false)} closeLabel={tr('Close the Inspector')}>{inspectorBody}</SidePanel>}
      </div>

      {ON_3D && <div id="workspace-panel-sequence" role="tabpanel" aria-labelledby="workspace-tab-sequence" hidden={workspace !== 'sequence'}>
      <ViewToolbar<SequenceView> tabs={{ id: 'sequence-view', label: tr('3D sequence views'), items: SEQUENCE_VIEWS, value: sequenceView, onChange: setSequenceView }}
        helpLabel={tr('About the 3D sequence workspace')}
        help={tr('Selected scene builds one scene as a 3D shot in Blender, and renders it. Whole video in Blender puts every scene in one .blend, on one timeline: one world, shared materials, cameras that cut or travel from shot to shot.')} />
      {planWarning}
      <div id="sequence-view-panel-scene" role="tabpanel" aria-labelledby="sequence-view-tab-scene" hidden={sequenceView !== 'scene'}>
        {workspace === 'sequence' && <SceneStrip doc={doc} index={index} onSelect={pick} statuses={shotStatuses} />}
        <ShotPanel doc={doc} index={index} onPatch={onPatch} onRefresh={onRefresh} onSeek={watch3d} />
      </div>
      <div id="sequence-view-panel-blender" role="tabpanel" aria-labelledby="sequence-view-tab-blender" hidden={sequenceView !== 'blender'}>
        <Frozen frozen={workspace !== 'sequence' || sequenceView !== 'blender'}><SequencePanel doc={doc} index={index} onPatch={onPatch} onRefresh={onRefresh} onSeek={watch3d} onSeekTime={t => { setView('render'); seekTo(t); }} selectedNote={selectedNote} onSelectNote={setSelectedNote} /></Frozen>
      </div>
      </div>}

      <div id="workspace-panel-voice" role="tabpanel" aria-labelledby="workspace-tab-voice" hidden={workspace !== 'voice'}>
      <ViewToolbar<VoiceView> {...(!dub && { tabs: { id: 'voice-view', label: tr('Voice-over views'), items: VOICE_VIEWS, value: voiceView, onChange: setVoiceView } })} helpLabel={tr('About the Voice-over workspace')}
        help={tr('Generate narration locally with Kokoro, Qwen3-TTS, Silero or XTTS-v2. Preview a voice before recording your sections.') + ' ' + tr('Or record it yourself: the Recording studio view reads it section by section, line by line or a section at a time, keeping every take, with the scene playing beside the script. Your takes can be placed in another voice (speech to speech), and the lines you have not recorded spoken in your cloned voice, from the Voice view.') + ' ' + tr('Scene timing, on the right, sets the selected scene\'s speed and pauses sentence by sentence.') + ' ' + tr('Language adds the narration in another language, spoken over the same pictures: each sentence starts with its own pictures, and where one runs longer the picture slows down to wait for it. The 2D animatic and Export play the language chosen.')}>
        {!studioView && <PanelToggle panel="voice-timing-panel" open={timingOpen} onToggle={() => setTimingOpen(open => !open)} label={tr('Scene timing')} icon={TIMING_ICON} />}
      </ViewToolbar>
      {!studioView && <>
        {workspace === 'voice' && <SceneStrip doc={play} index={index} onSelect={pick} statuses={dubStatuses ?? voiceStatuses} />}
        <LanguageBar doc={doc} dub={dub} busy={narrationJob(voice.status?.job) || voice.status?.job?.kind === 'dub'} onChoose={chooseDub} onPatch={onPatch} />
      </>}
      {dub && dubbed
        ? <DubPanel doc={doc} dub={dub} dubbed={dubbed} status={voice.status} onPatch={onPatch} onRefresh={voice.refresh} onSeek={seekTo} onRemoved={() => chooseDub('')} active={workspace === 'voice'} selectedIndex={index} />
        : <div id={`voice-view-panel-${voiceView}`} role="tabpanel" aria-labelledby={`voice-view-tab-${voiceView}`}>
          <Frozen frozen={workspace !== 'voice'}><VoicePanel selectedIndex={index} active={workspace === 'voice'} onBoardRefresh={onRefresh} doc={doc} status={voice.status} statusError={voice.error} onPatch={onPatch} onRefresh={voice.refresh} onSeek={seekTo}
            studio={studioView && workspace === 'voice'} onStudio={open => setVoiceView(open ? 'studio' : 'voice')} /></Frozen>
        </div>}
      {workspace === 'voice' && !studioView && <SidePanel id="voice-timing-panel" kicker={`${tr('Voice-over')} · ${s.title}`} title={`${tr('Scene timing')} · ${tr('Scene')} ${pad2(index + 1)}`} open={timingOpen} onClose={() => setTimingOpen(false)} closeLabel={tr('Close scene timing')}>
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
      {workspace === 'sound' && <SceneStrip doc={doc} index={index} onSelect={pick} statuses={soundStatuses} />}
      <SoundPanel doc={doc} index={index} status={sound.status} statusError={sound.error} onRefresh={sound.refresh} onSeek={seekTo} />
      </div>

      <div id="workspace-panel-thumbnails" role="tabpanel" aria-labelledby="workspace-tab-thumbnails" hidden={workspace !== 'thumbnails'}>
      <ViewToolbar helpLabel={tr('About the Thumbnails workspace')}
        help={tr('Describe the thumbnail and pick an art direction: a model draws it as a still 1600 × 900 frame in that look\'s style. Each run adds versions; nothing is replaced.')} />
      {workspace === 'thumbnails' && <ThumbnailPanel doc={doc} onRefresh={onRefresh} onOpenLook={() => { setLookView('2d'); openWorkspace('look'); }} />}
      </div>

      <div id="workspace-panel-motion" role="tabpanel" aria-labelledby="workspace-tab-motion" hidden={workspace !== 'motion'}>
      <ViewToolbar helpLabel={tr('About the Motion graph workspace')}
        help={tr('A scene as its graph: nodes, each described in words, and the clips that move them on the voice. Graph shows the nodes; Wireframe plays them as boxes before any code exists; Render draws the nodes whose components have code in the look.')} />
      {workspace === 'motion' && <MotionGraph doc={doc} index={index} onPick={pick} onOpenLook={() => openWorkspace('look')} />}
      </div>

      <div id="workspace-panel-tags" role="tabpanel" aria-labelledby="workspace-tab-tags" hidden={workspace !== 'tags'}>
      <ViewToolbar<YoutubeView> tabs={{ id: 'youtube-view', label: tr('YouTube views'), items: YOUTUBE_VIEWS, value: youtubeView, onChange: setYoutubeView }} helpLabel={tr('About the YouTube workspace')}
        help={youtubeView === 'channel'
          ? tr('The board on YouTube: connect the channel once, link the board to its video, and say how the upload was cut from the board (chapters cut, footage added) so its retention and chapter times land on what the board shows there. Its numbers, its retention and its Shorts\' numbers are read from YouTube on Refresh.')
          : tr('What the video goes up with: the model proposes titles, writes the description, words the chapters (at their times on YouTube, after the upload\'s edits) and picks hashtags, all from the whole video. Below, tag ideas ranked with your channel’s TubeBuddy score.')} />
      {workspace === 'tags' && <YouTubePanel key={doc.id} doc={doc} view={youtubeView} />}
      </div>

      <div id="workspace-panel-overview" role="tabpanel" aria-labelledby="workspace-tab-overview" hidden={workspace !== 'overview'}>
      {workspace === 'overview' && <OverviewPanel doc={doc} voice={voice.status?.manifest ?? null} sound={sound.status?.manifest ?? null} takes={graphFrame ? takeScenes : undefined} onOpen={openWorkspace} />}
      </div>

      <div id="workspace-panel-shorts" role="tabpanel" aria-labelledby="workspace-tab-shorts" hidden={workspace !== 'shorts'}>
      <ViewToolbar helpLabel={tr('About the Shorts workspace')}
        help={tr('Vertical Shorts cut from this board for the video as it went up to YouTube. The video\'s retention is read from YouTube (link it on the YouTube tab), placed on the board through the upload\'s edits, and read again before each suggestion along with how the Shorts already on YouTube do; the model picks the moments the audience held or went back to and writes a camera for each from the board\'s drawing. Each Short plays here as it will export: the board drawn as it is, a 9:16 window moving over it, the picture blurred above and below where the camera pulls back past the frame\'s height. Comment at a moment to have it framed again; export it at the size you need; once it is uploaded, pick its upload to read how it does.')} />
      {workspace === 'shorts' && <ShortsPanel key={doc.id} doc={doc} program={program} voice={voice.status} sound={sound.status} onOpenYoutube={() => openWorkspace('tags')} />}
      </div>

      <div id="workspace-panel-final" role="tabpanel" aria-labelledby="workspace-tab-final" hidden={workspace !== 'final'}>
      {workspace === 'final' && <FinalReview doc={doc} manifest={voice.status?.manifest ?? null} look2d={look2d} takes={graphFrame ? takeScenes : undefined} voiceBusy={narrationJob(voice.status?.job)}
        onPatch={onPatch} onRefresh={onRefresh} onVoiceRefresh={voice.refresh} onOpen={(w, i) => { if (i !== undefined) pick(i); openWorkspace(w); }} onWatch={t => { setView(produced || graphBased ? 'render' : 'stills'); audio.current!.unlock(); setVoiceOn(true); seekTo(t); setPlaying(true); }} />}
      </div>

      <div id="workspace-panel-export" role="tabpanel" aria-labelledby="workspace-tab-export" hidden={workspace !== 'export'}>
      {doc.kind === 'lesson' ? <>
        <ViewToolbar helpLabel={tr('About the Export workspace')}
          help={tr('The lesson as a standalone artifact, built from what the Lesson tab plays: a website folder for any static host, or a JavaScript library for your own site or app. A lesson with live conversations needs a backend for them: the export can carry a small Node server that runs Claude with the characters\' prompts, or post to an address of yours. Open tries the export here as it runs on its own; Download gives the folder as a zip.')} />
        {workspace === 'export' && <LessonExport key={doc.id} doc={doc} />}
      </> : <>
      <ViewToolbar helpLabel={tr('About the Export workspace')}
        help={ON_3D ? tr('Rendered frame by frame on this computer\'s GPU, then saved as an MP4. Pick 2D or 3D below: each has its own export, progress and history.') : tr('Rendered frame by frame on this computer\'s GPU, then saved as an MP4.')} />
      <ExportPanel doc={play} index={index} voice={dubbed ? voice.status && { ...voice.status, manifest: dubbed.voice } : voice.status} sound={sound.status}
        dub={dub && dubbed ? { id: dub.id, language: dub.language, spoken: dubSpokenWhole(dubbed.doc, dub, dubbed.voice) } : undefined} languages={[{ id: '', label: doc.brief?.language ?? tr('English') }, ...(doc.dubs ?? []).map(d => ({ id: d.id, label: d.language }))]} onLanguage={chooseDub} />
      </>}
      </div>

      <div id="workspace-panel-objects" role="tabpanel" aria-labelledby="workspace-tab-objects" hidden={workspace !== 'objects'}>
      <ViewToolbar<ObjectsView> tabs={{ id: 'objects-view', label: tr('Objects views'), items: OBJECTS_VIEWS, value: objectsView, onChange: setObjectsView }} helpLabel={tr('About the Objects workspace')}
        help={tr('The motion graph\'s components. Studio: the list of what is built and what is still to build on the left; the component live in the middle, on its own or in its scene, with a rig (sliders for its channels, fields for its params), its poses and moves, and pins to point at something; on the right the Agent (asks for a change with the picture, the rig and the pins sent along, and takes each change back), its Specs and its Perf. Catalog: every type as a still, to pick one. Scene context: each scene played with its nodes on a timeline; anything drawn live there opens at the bottom, and can be timed.')} />
        {workspace === 'objects' && <MotionComponents doc={doc} index={index} onPick={pick} onOpenMotion={() => openWorkspace('motion')} />}
        {workspace === 'objects' && objectsView === 'grid' && <ObjectsPanel doc={doc} onRefresh={onRefresh} />}
      </div>

      <div id="workspace-panel-assets" role="tabpanel" aria-labelledby="workspace-tab-assets" hidden={workspace !== 'assets'}>
      <ViewToolbar helpLabel={tr('About the Assets workspace')}
        help={tr('The real-world pictures the video shows and its look does not draw: company logos, photos of real people and places, screenshots. A model proposes them from the script, you accept the ones the video needs, and a model finds each picture among free sources and keeps it in the project. Logos end as SVGs or transparent PNGs; the 2D drawings show them with pic().')} />
        {workspace === 'assets' && <AssetsPanel doc={doc} onRefresh={onRefresh} onDoc={onReplace} onScene={i => { pick(i); openWorkspace('animatic'); }} />}
      </div>

      <div id="workspace-panel-look" role="tabpanel" aria-labelledby="workspace-tab-look" hidden={workspace !== 'look'}>
      <ViewToolbar<LookView> {...(LOOK_VIEWS.length > 1 && !graphFrame && { tabs: { id: 'look-view', label: tr('Look views'), items: LOOK_VIEWS, value: lookView, onChange: setLookView } })}
        helpLabel={tr('About the Look & style workspace')}
        // In 2D, the help is how trying looks goes; elsewhere, what the workspace is for.
        help={graphFrame ? tr('The look the video\'s motion graphs are drawn in: a 3D world (real 3D, a camera that can move round things) or a 2D look. Pick it before the first scene is written as a graph; once a take is written in it, it stays, and the chat turns it (its palette, its light) for the whole video or one scene.')
          : lookView === '2d' ? tr('Three steps. 1: pick a look and a few scenes. 2: Try it: those scenes are drawn in the look, so you can judge it on this video. 3: when you like a try, produce the whole video in it. Tries are kept side by side below; nothing here changes the plan or the sketch mock, and the mock is not used: each look stages the scenes itself, from the plan.')
          : ON_3D ? tr('The look the video is produced in, in 2D or 3D. Choose or write one, try it in 2D on this video\'s scenes or in 3D as stills, then produce it: the 2D in the 2D animatic tab, the 3D under the player or in the 3D sequence tab. The mock stays as it is: it is the blocking of both.')
          : tr('The look the video is produced in. Choose or write one, try it in 2D on this video\'s scenes, then produce it in the 2D animatic tab. The mock stays as it is: it is the blocking.')} />
      {planWarning}
      <section id="look-view-panel-2d" role="tabpanel" aria-labelledby="look-view-tab-2d" hidden={!graphFrame && lookView !== '2d'}>
        {graphFrame && workspace === 'look' && <MotionLook doc={doc} onChanged={onRefresh} />}
        {!graphFrame && <Look2DTries doc={doc} index={index} run={look2d} onRefresh={onRefresh} onSeek={goTo} onUseForVideo={useForVideo} />}
      </section>
      {ON_3D && !graphFrame && <section id="look-view-panel-3d" role="tabpanel" aria-labelledby="look-view-tab-3d" hidden={lookView !== '3d'}>
        <LookTestPanel doc={doc} artDirection={notes} playhead={() => T.current} onPatch={onPatch} onRefresh={onRefresh} onSeekTime={seekTo}
          onUseLook={look => { setNotes(look.notes); return onPatch({ look }); }} onNotes={setNotes} />
      </section>}
      </div>

      <div id="workspace-panel-production" role="tabpanel" aria-labelledby="workspace-tab-production" hidden={workspace !== 'production'}>
      <ViewToolbar helpLabel={tr('About the Production notes workspace')}
        help={tr('What the plan says about making the video: its chapters, the shots that matter most, the rules every scene keeps, and what is still open.')} />
      <div className="new-main sections production-notes">
        <Section n={1} title="Chapter markers" count={doc.chapters.length}>
          <ul className="chaps">{doc.chapters.map(h => <li key={h.id}><button type="button" className="tcode" title={tr('Go to this moment')} onClick={() => seekTo(chapterStart(doc, h.id))}>{timecode(chapterStart(doc, h.id))}</button><div><span>{h.title}</span>{doc.themes?.[h.id] && <ChapterThemeLine theme={doc.themes[h.id]} />}</div></li>)}</ul>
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
      </div>
      </div>

      <div id="workspace-panel-history" role="tabpanel" aria-labelledby="workspace-tab-history" hidden={workspace !== 'history'}>
      <section aria-labelledby="history-h" className="technical-details">
        <ViewToolbar helpLabel={tr('About the History workspace')} lead={<span id="history-h">{tr('Narration history')}</span>}
          help={tr('Every version of each scene\'s narration, from the revision log: pick two to compare line by line and word by word, and put a line of an older version back. A line put back is kept as a new revision, so nothing is lost; its voice is spoken again from Voice-over.')} />
        {workspace === 'history' && doc.brief && <NarrationHistory doc={doc} onReplace={onReplace} />}
        {!doc.brief && <EmptyState icon={<History />} title={tr('No narration history yet')}>{tr('History is kept from the plan’s revision log; this board was made without a plan, so there are no earlier versions to compare.')}</EmptyState>}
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

