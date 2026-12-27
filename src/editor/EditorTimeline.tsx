// The Editor's timeline (docs/editor-implementation-plan.md, ED-08): the cut as the Program resolves it, one lane to a
// track, under the shared player. It zooms from the whole video down to single frames at the board's frame rate
// (StoryboardDoc.fps, 24 unless set on the Plan page), where the Frames lane shows each frame's picture. What is drawn
// per pixel (the ruler, the frames' pictures, waveforms, pauses and words) is painted on a canvas behind the lanes, for
// the visible stretch only and only when something changes; scenes, cues and clips are elements over it, each with its
// name for a tooltip.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type MutableRefObject, type PointerEvent as ReactPointerEvent, type ReactNode, type Ref } from 'react';
import { MessageSquare, MessageSquarePlus, Scissors, Volume2, VolumeX, X, ZoomIn, ZoomOut } from 'lucide-react';
import { tr } from '../i18n/index.ts';
import { fpsOf, frameOf, isPause, openNotes, pad2, timecodeTenths, type MusicCue, type StoryboardDoc } from '../storyboard/types.ts';
import type { SceneStatus } from '../storyboard/Navigation.tsx';
import { narrationClipId, narrationScript, voiceSource } from '../storyboard/narration.ts';
import { readUI, writeUI } from '../storyboard/ui-state.tsx';
import { sectionSpan, wordsOnTimeline, type Program, type VoiceClipPlacement } from './program.ts';
import { decodePeaks, levelFor, type AudioAnalysis, type BoardAnalysis, type PeakLevel } from './analysis.ts';
import { clipParts, layoutSilences, type ClipGap, type LayoutSilence } from './cut.ts';
import { sceneRetime } from '../storyboard/voice-timing.ts';
import type { EditCut } from './Inspector.tsx';
import type { EditOp } from './ops.ts';
import type { Selection } from './useCut.ts';
import { clampZoom, columnPeaks, fitZoom, frameAt, frameTimecode, maxZoom, rulerStep, scrollFor, sliderFromZoom, stripStep, zoomFromSlider } from './timeline-math.ts';
import { FrameStrip } from './frame-strip.ts';
import { onMotionPlayback } from '../mg/playback.ts';
import { onModelLanded } from '../mg/render3d.ts';
import { useAssetGeneration } from '../storyboard/asset-images.ts';

/** The lanes, top to bottom. The ruler is drawn; the others hold items (the scenes outlined by chapter). */
const LANE_NAMES = [['ruler', ''], ['scenes', 'Scenes'], ['frames', 'Frames'], ['voice', 'Voice'], ['music', 'Music'], ['effects', 'Effects']] as const;
type Lane = typeof LANE_NAMES[number][0];
const GAP = 2;
/** How tall a lane with nothing in it is: folded, it only keeps its name. */
const FOLDED = 10;
/** Words show under the waveform from this zoom (px a second); every gap between words is labelled from WORD_GAPS. */
const WORDS = 60, WORD_GAPS = 400;
/** Room under the voice's waveform for its words. */
const WORD_ROW = 14;
const NAMES = 92;
/** The Frames lane: its pictures this tall, inside a lane PICTURE + 2 × PAD high. */
const PICTURE = 44, PAD = 2;
interface Lanes { list: { id: Lane; label: string; height: number; empty: boolean }[]; top: Record<Lane, number>; height: number; wave: number }
/** The lanes' heights: the voice's grows to show its words once they show, and an empty lane folds (the Frames lane on a page with no picture to draw). */
function laneLayout(empty: Partial<Record<Lane, boolean>>, words: boolean): Lanes {
  const heights: Record<Lane, number> = { ruler: 22, scenes: 26, frames: PICTURE + 2 * PAD, voice: words ? 30 + WORD_ROW : 30, music: 24, effects: 22 };
  const list = LANE_NAMES.map(([id, label]) => ({ id, label, empty: !!empty[id], height: empty[id] ? FOLDED : heights[id] }));
  const top = {} as Record<Lane, number>;
  let y = 0;
  for (const l of list) { top[l.id] = y; y += l.height + GAP; }
  const voice = list.find(l => l.id === 'voice')!;
  return { list, top, height: y - GAP, wave: voice.empty ? FOLDED : voice.height - (words ? WORD_ROW : 0) };
}

const decoded = new WeakMap<PeakLevel, Int8Array>();
const pairsOf = (level: PeakLevel) => { let p = decoded.get(level); if (!p) { p = decodePeaks(level); decoded.set(level, p); } return p; };
const alpha = (hex: string, a: number) => { const n = parseInt(hex.trim().replace('#', ''), 16); return Number.isFinite(n) ? `rgba(${n >> 16 & 255}, ${n >> 8 & 255}, ${n & 255}, ${a})` : hex; };

interface View { pps: number; t: number }

const ms3 = (n: number) => Math.round(n * 1000) / 1000;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The silence of the layout just before a sentence: what dragging the sentence along the timeline lengthens or shortens. */
export function silenceBefore(doc: StoryboardDoc, silences: LayoutSilence[], clip: string): { scene: string; key: string; seconds: number } | null {
  const { scene: id, part } = clipParts(clip), scene = doc.scenes.find(s => s.id === id);
  const k = scene?.narration.findIndex(n => n.id === part) ?? -1;
  if (!scene || k < 0) return null;
  const prev = scene.narration[k - 1], key = !prev ? 'lead' : isPause(prev) ? prev.id : `breath:${prev.id}`;
  const s = silences.find(x => x.scene === id && x.key === key);
  return { scene: id, key, seconds: s ? s.end - s.start : 0 };
}

export function EditorTimeline({ doc, picture, onPicturesDrawn, onCommentFrames, focusFrames, program, analysis, index, onSeek, playhead, clock, meter, follow, time, readOnly = false, selected, onSelect, onEdit, onCancelEdit, onShorten, statuses, lead, trail, drawnCode, onRemoveSentence, onCommentSentence, onCancelAsks, rewriting = false }: {
  doc: StoryboardDoc; program: Program; analysis: BoardAnalysis | null; index: number;
  /** The board as the player draws it (in the look it plays in, its pictures and graphs in hand): the Frames lane's pictures. Left out, the lane folds. */
  picture?: StoryboardDoc | null;
  /** The Frames lane has drawn every picture it wanted: the scenes' worlds were last posed for one, so the player draws its frame again. */
  onPicturesDrawn?(): void;
  /**
   * Frames picked to comment on (C, then a drag over them, or ⌘-clicks and Enter), in order: the page has the area of
   * the picture marked and the comment written. Left out, there is no frame-comment mode.
   */
  onCommentFrames?(frames: number[]): void;
  /** The frames of the comment picked in the comments panel: outlined on the Frames lane, scrolled into view when picked. */
  focusFrames?: number[] | null;
  /** The 2D code each scene plays with in the video (its look's drawing): what a hand retime is made on. */
  drawnCode?(scene: string): string;
  /** A sentence taken out of the narration (⇧⌫ on a selected clip; it asks first); left out while it cannot be. */
  onRemoveSentence?(clip: string): void;
  /** A comment to write on a sentence, for the agent to reword it by (C on a selected clip): the Inspector opened on it. */
  onCommentSentence?(clip: string): void;
  /** A sentence's waiting asks let go: its length and its comments (× on its badge); left out while they cannot be. */
  onCancelAsks?(clip: string): void;
  /** The waiting sentences are being rewritten now: their badges say so. */
  rewriting?: boolean;
  /** What each scene is in the 2D, as the scene strip says it: a line under it. */
  statuses?: (SceneStatus | undefined)[];
  /** The page's own controls in the timeline's one row of tools: first (viewing or editing), and last (history, Inspector). */
  lead?: ReactNode; trail?: ReactNode;
  onSeek(t: number): void;
  /** Only to watch: nothing is selected or dragged, and a click anywhere moves the playhead. */
  readOnly?: boolean;
  selected: Selection | null;
  onSelect(selection: Selection | null): void;
  /** Edits from dragging a handle: previewed while it moves, saved when it is let go. */
  onEdit: EditCut;
  onCancelEdit(): void;
  /** A sentence's edge dragged in: the seconds it should run, asked of the agent as a comment (null lets the ask go). */
  onShorten?(clip: string, seconds: number | null): void;
  /** Moved by the player's loop, as are the clock readout and the scroll that follows the playhead. */
  playhead: Ref<HTMLDivElement>;
  clock: Ref<HTMLSpanElement>;
  /** The level meter, set by the player's loop as the cut plays. */
  meter: Ref<HTMLElement>;
  follow: MutableRefObject<((t: number, playing: boolean) => void) | null>;
  time(): number;
}) {
  const viewport = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const d = Math.max(program.duration, 0.001);
  const [width, setWidth] = useState(0);
  const [pps, setPps] = useState(0);
  const fps = fpsOf(doc);
  const fit = width ? fitZoom(width, d) : 1;
  const zoom = pps ? clampZoom(pps, width, d, fps) : fit;
  /** Where to scroll once the content is drawn at the zoom the scroll was worked out for. */
  const pendingScroll = useRef<{ scroll: number; zoom: number } | null>(null);
  const silences = useMemo(() => layoutSilences(doc), [doc]);
  // Sentences dragged shorter, waiting for the agent to rewrite them to fit (tools/shorten.ts): the seconds each should run.
  const asks = useMemo(() => new Map((doc.review?.findings ?? []).filter(f => f.shorten && !f.resolved && f.scenes?.length === 1)
    .map(f => [narrationClipId(f.scenes![0], f.shorten!.part), f.shorten!.seconds] as [string, number])), [doc.review]);
  // Sentences commented on, waiting for the agent to reword them by (tools/shorten.ts): what each comment says.
  const notes = useMemo(() => {
    const by = new Map<string, string[]>();
    for (const f of doc.review?.findings ?? []) if (f.reword && !f.resolved && f.scenes?.length === 1) {
      const id = narrationClipId(f.scenes[0], f.reword.part);
      by.set(id, [...(by.get(id) ?? []), f.text]);
    }
    return by;
  }, [doc.review]);
  const [aim, setAim] = useState<{ clip: string; seconds: number } | null>(null);
  /** Frame-comment mode (C): a drag over the lanes picks a run of frames, ⌘-click one frame at a time; and the frames picked. */
  const [picking, setPicking] = useState(false);
  const [picked, setPickedState] = useState<number[]>([]);
  const pickedNow = useRef<number[]>([]);
  const setPicked = useCallback((next: number[]) => { pickedNow.current = next; setPickedState(next); }, []);
  const pickFrom = useRef<number | null>(null);
  const commentFrames = useRef(onCommentFrames);
  commentFrames.current = onCommentFrames;
  const stopPicking = useCallback(() => { setPicking(false); setPicked([]); pickFrom.current = null; }, [setPicked]);
  const sendPicked = useCallback((frames: number[]) => {
    if (!frames.length) return;
    commentFrames.current?.([...new Set(frames)].sort((a, b) => a - b));
    stopPicking();
  }, [stopPicking]);
  const unspoken = useMemo(() => voiceSource(doc) === 'narration' ? narrationScript(doc).clips.filter(c => !program.voice.some(v => v.clip === c.id)) : [], [doc, program]);
  const words = zoom >= WORDS && !!analysis;
  const lanes = useMemo(() => laneLayout({ frames: picture === undefined, voice: !program.voice.length && !unspoken.length, music: !program.music.length, effects: !program.effects.length && !program.mutedEffects?.length }, words),
    [picture === undefined, !program.voice.length && !unspoken.length, !program.music.length, !program.effects.length && !program.mutedEffects?.length, words]);
  const TOP = lanes.top, HEIGHT = lanes.height;
  /** Whether dragged edges snap to what is near them (N, or the toolbar's Snap). */
  const [snap, setSnap] = useState(() => readUI<boolean>('', 'editor.snap', true, v => typeof v === 'boolean'));
  const toggleSnap = useCallback(() => setSnap(v => { writeUI('', 'editor.snap', !v); return !v; }), []);
  /** A range marked with I and O (X clears it): shown on the ruler, and what ⇧Z zooms to. Kept with the board. */
  const [range, setRangeState] = useState<[number, number] | null>(() => readUI<[number, number] | null>(doc.id, 'editor.range', null, v => v === null || (Array.isArray(v) && v.length === 2)));
  const rangeRef = useRef(range);
  rangeRef.current = range;
  const setRange = useCallback((next: [number, number] | null | ((r: [number, number] | null) => [number, number] | null)) => setRangeState(r => {
    const v = typeof next === 'function' ? next(r) : next;
    writeUI(doc.id, 'editor.range', v);
    return v;
  }), [doc.id]);
  /** The stretch of the timeline near the view, in seconds; worked out again as it scrolls and zooms. */
  const [view, setView] = useState<[number, number]>([0, Infinity]);
  const viewFrame = useRef(0);
  const noteScroll = useCallback(() => {
    if (viewFrame.current) return;
    viewFrame.current = requestAnimationFrame(() => {
      viewFrame.current = 0;
      const vp = viewport.current, { zoom, width } = live.current;
      if (!vp || !width) return;
      const t0 = vp.scrollLeft / zoom, span = width / zoom;
      setView(v => { const next: [number, number] = [t0 - span, t0 + 2 * span]; return Math.abs(v[0] - next[0]) * zoom < width / 4 && Math.abs(v[1] - next[1]) * zoom < width / 4 ? v : next; });
    });
  }, []);
  useEffect(() => () => cancelAnimationFrame(viewFrame.current), []);
  const live = useRef({ zoom, fps, doc, picture, picking, picked, focusFrames, program, analysis, width, silences, selected, readOnly, lanes, onRemoveSentence, onCommentSentence });
  live.current = { zoom, fps, doc, picture, picking, picked, focusFrames, program, analysis, width, silences, selected, readOnly, lanes, onRemoveSentence, onCommentSentence };

  // ---- drawing, on demand ----
  const frame = useRef(0);
  /** The Frames lane's pictures, drawn in idle time; each one drawn asks for the lanes to be painted again. */
  const strip = useRef<FrameStrip | null>(null);
  const draw = useCallback(() => {
    frame.current = 0;
    const vp = viewport.current, cv = canvas.current;
    if (!vp || !cv) return;
    const { zoom, fps, picture, program, analysis, width: w, lanes } = live.current, TOP = lanes.top, HEIGHT = lanes.height, WAVE = lanes.wave;
    if (!w) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(HEIGHT * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(HEIGHT * dpr); cv.style.width = `${w}px`; }
    const ctx = cv.getContext('2d')!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, HEIGHT);
    const css = getComputedStyle(cv), color = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback;
    const C = { panel: color('--panel2', '#1F2328'), faint: color('--faint', '#828A93'), muted: color('--muted', '#8C939C'), soft: color('--soft', '#C4C9CF'),
      cyan: color('--cyan', '#52D4E4'), ok: color('--ok', '#7cc79d') };
    const t0 = vp.scrollLeft / zoom, t1 = t0 + w / zoom, x = (t: number) => (t - t0) * zoom, laneHeight = (id: Lane) => lanes.list.find(l => l.id === id)!.height;

    // Lanes, and the cuts between scenes through all of them.
    for (const l of lanes.list) if (l.id !== 'ruler') { ctx.fillStyle = alpha(C.panel, l.empty ? 0.3 : 0.55); ctx.fillRect(0, TOP[l.id], w, l.height); }

    // Frames: the picture at the start of each run of frames, every frame its own once a frame is wide enough for it.
    // The ones in view are asked for first, then half a screen either side; each run's stretch is outlined faintly.
    if (picture && strip.current) {
      const [FW, FH] = frameOf(picture), pw = Math.max(8, Math.round(PICTURE * FW / FH)), top = TOP.frames + PAD;
      // kept at 1.5× at most: sharp enough at this size, and a third of the memory of 2× for many more pictures cached
      const sharp = Math.min(dpr, 1.5);
      strip.current.set(picture, Math.round(pw * sharp), Math.round(PICTURE * sharp), fps);
      const n = stripStep(zoom, pw + 2 * PAD, fps), last = Math.max(0, Math.ceil(program.duration * fps) - 1), cell = n / fps * zoom;
      const first = (t: number) => Math.min(last, Math.floor(frameAt(Math.max(0, t), fps) / n) * n);
      const shown: number[] = [], around: number[] = [];
      for (let f = first(t0); f <= last && f / fps <= t1; f += n) shown.push(f);
      const reach = (t1 - t0) / 2;
      for (let f = first(t1) + n; f <= last && f / fps <= t1 + reach; f += n) around.push(f);
      for (let f = first(t0) - n; f >= 0 && (f + n) / fps >= t0 - reach; f -= n) around.push(f);
      ctx.fillStyle = alpha(C.muted, 0.12);
      for (const f of shown) {
        const at = x(f / fps), room = Math.min(pw, cell - PAD), image = strip.current.get(f, n);
        if (room <= 0) continue;
        ctx.fillRect(Math.round(at), TOP.frames, 1, PICTURE + 2 * PAD);
        if (image) ctx.drawImage(image, 0, 0, Math.min(image.width, Math.round(room * image.width / pw)), image.height, at + PAD, top, room, PICTURE);
        else ctx.fillRect(at + PAD, top, room, PICTURE);
      }
      strip.current.want([...shown, ...around], shown);
      // the frames picked to comment on, and those of the comment picked in the comments panel: outlined in cyan
      const outlined = live.current.picked.length ? live.current.picked : live.current.focusFrames ?? [];
      if (outlined.length) {
        const cyan = C.cyan, wf = Math.max(2, zoom / fps);
        for (const f of outlined) {
          const a = x(f / fps);
          if (a + wf < 0 || a > w) continue;
          ctx.fillStyle = alpha(cyan, 0.28); ctx.fillRect(a, TOP.frames, wf, PICTURE + 2 * PAD);
          ctx.fillStyle = cyan; ctx.fillRect(a, TOP.frames, wf, 2); ctx.fillRect(a, TOP.frames + PICTURE + 2 * PAD - 2, wf, 2);
        }
      }
      // the frames open comments are about (an area note on frames marked I–O): tinted, with a bar under them
      const warn = color('--warning', '#f2a33c');
      for (const note of openNotes(live.current.doc)) {
        if (note.declined || note.end < t0 || note.start > t1) continue;
        const a = x(note.start), b = Math.max(a + 2, x(note.end));
        ctx.fillStyle = alpha(warn, 0.14); ctx.fillRect(a, TOP.frames, b - a, PICTURE + 2 * PAD);
        ctx.fillStyle = warn; ctx.fillRect(a, TOP.frames + PICTURE + 2 * PAD - 3, b - a, 3);
      }
    }

    ctx.fillStyle = alpha(C.muted, 0.18);
    for (const s of program.scenes) if (s.start > t0 && s.start < t1) ctx.fillRect(Math.round(x(s.start)), TOP.scenes, 1, HEIGHT - TOP.scenes);

    // The ruler: labelled steps, and finer ticks while they are not too dense.
    const { step, minor, frames } = rulerStep(zoom, 72, fps);
    ctx.font = '10.5px "JetBrains Mono", ui-monospace, monospace';
    ctx.textBaseline = 'top';
    if (minor * zoom >= 5) {
      ctx.fillStyle = alpha(C.faint, 0.8);
      for (let k = Math.ceil(t0 / minor); k * minor <= t1; k++) ctx.fillRect(Math.round(x(k * minor)), 16, 1, 6);
    }
    for (let k = Math.ceil(t0 / step - 1e-9); k * step <= t1 + 1e-9; k++) {
      const t = k * step, at = Math.round(x(t));
      ctx.fillStyle = C.muted; ctx.fillRect(at, 10, 1, 12);
      ctx.fillStyle = C.faint; ctx.fillText(frameTimecode(t, frames, fps), at + 3, 2);
    }

    // Voice: the layout's silences and each clip's pauses shaded with their length (as edited: what plays), each
    // piece's waveform, and its words underneath when zoomed in.
    const vy = TOP.voice + 1, wh = WAVE - 2;
    const shade = (from: number, to: number, fill: string, text: string, color: string, show: boolean) => {
      if (to < t0 || from > t1) return;
      ctx.fillStyle = fill;
      ctx.fillRect(x(from), vy, (to - from) * zoom, wh);
      if (show && wh >= 20) label(ctx, text, x(from), (to - from) * zoom, vy + wh - 12, color);
    };
    const length = (seconds: number, natural?: number) => `${Math.round(seconds * 1000)} ms${natural !== undefined && Math.abs(natural - seconds) > 5e-4 ? ` (${Math.round(natural * 1000)})` : ''}`;
    for (const g of live.current.silences) {
      const loud = g.kind === 'pause' || g.edited;
      shade(g.start, g.end, g.kind === 'pause' ? alpha(C.soft, 0.16) : g.kind === 'breath' ? alpha(C.muted, 0.1) : alpha(C.muted, 0.06), length(g.end - g.start), g.edited ? C.cyan : loud ? C.soft : C.muted, loud || zoom >= WORD_GAPS);
    }
    for (const c of program.clips) for (const g of c.gaps) {
      const from = c.start + g.at;
      shade(from, from + g.length, g.kind === 'phrase' ? alpha(C.soft, 0.14) : alpha(C.cyan, 0.09), length(g.length, g.natural), g.edited ? C.cyan : g.kind === 'phrase' ? C.soft : C.muted, g.kind === 'phrase' || g.edited || zoom >= WORD_GAPS);
    }
    for (const v of program.voice) {
      const end = v.start + v.srcOut - v.srcIn;
      if (end < t0 || v.start > t1) continue;
      const a = analysis?.clips[v.clip];
      if (!a) { ctx.fillStyle = alpha(C.cyan, 0.08); ctx.fillRect(x(v.start), vy, (end - v.start) * zoom, wh); continue; }
      wave(ctx, a, v.start, v.srcIn, end, false, t0, zoom, w, vy, wh, alpha(C.cyan, 0.85));
      if (zoom >= WORDS && a.words && lanes.list.find(l => l.id === 'voice')!.height > WAVE) {
        for (const word of a.words) {
          const from = v.start + word.start - v.srcIn, to = v.start + word.end - v.srcIn;
          if (to < t0 || from > t1 || word.end <= v.srcIn || word.start >= v.srcOut) continue;
          ctx.font = `${word.source === 'estimated' ? 'italic ' : ''}10.5px "Archivo Variable", Archivo, sans-serif`;
          label(ctx, word.text, x(from), (to - from) * zoom, TOP.voice + WAVE + 1, word.source === 'estimated' ? C.muted : C.soft);
        }
      }
    }
    // Music and effects: their waveforms, the music repeating where its cue loops.
    for (const m of program.music) {
      if (m.end < t0 || m.start > t1) continue;
      const a = analysis?.music[m.file];
      if (a) wave(ctx, a, m.start, m.srcIn, m.end, m.loop, t0, zoom, w, TOP.music + 2, laneHeight('music') - 4, alpha(C.soft, 0.75));
    }
    // (muted effects dim, so they can be found and switched back on)
    for (const [list, tone] of [[program.mutedEffects ?? [], alpha(C.muted, 0.3)], [program.effects, alpha(C.ok, 0.85)]] as const) for (const e of list) {
      const a = analysis?.effects[e.file], end = e.start + ((e.srcOut ?? a?.duration ?? 0.5) - e.srcIn);
      if (!a || end < t0 || e.start > t1) continue;
      wave(ctx, a, e.start, e.srcIn, end, false, t0, zoom, w, TOP.effects + 2, laneHeight('effects') - 4, tone);
    }
  }, []);
  const requestDraw = useCallback(() => { if (!frame.current) frame.current = requestAnimationFrame(draw); }, [draw]);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  const assets = useAssetGeneration();
  const picturesDrawn = useRef(onPicturesDrawn);
  picturesDrawn.current = onPicturesDrawn;
  // a comment picked: its frames brought into view when they are out of it
  useEffect(() => {
    const vp = viewport.current, f = focusFrames?.[0];
    if (!vp || f === undefined) return;
    const { zoom, fps, width } = live.current, at = f / fps * zoom - vp.scrollLeft, end = ((focusFrames![focusFrames!.length - 1] + 1) / fps) * zoom - vp.scrollLeft;
    if (at < 0 || end > width) vp.scrollLeft = scrollFor(f / fps, width * 0.25, zoom);
  }, [focusFrames]);
  useEffect(requestDraw, [doc, picture, picked, focusFrames, program, analysis, lanes, assets, requestDraw]);
  useEffect(() => {
    const s = new FrameStrip(requestDraw, () => picturesDrawn.current?.());
    strip.current = s;
    // the board's takes, or a model in one of its worlds, arriving after its frames were drawn: drawn again
    const off = [onMotionPlayback(requestDraw), onModelLanded(requestDraw)];
    return () => { off.forEach(f => f()); s.dispose(); strip.current = null; };
  }, [requestDraw]);

  // ---- size, zoom and scroll ----
  useLayoutEffect(() => {
    const vp = viewport.current!;
    const measure = () => setWidth(vp.clientWidth);
    const ro = new ResizeObserver(measure);
    ro.observe(vp);
    measure();
    return () => ro.disconnect();
  }, []);
  // The view a board was left at: its zoom (0 for the whole video) and the time at its left edge.
  useLayoutEffect(() => {
    if (!width || pps) return;
    const saved = readUI<View>(doc.id, 'editor.view', { pps: 0, t: 0 }, v => Number.isFinite(v.pps) && Number.isFinite(v.t));
    const z = saved.pps ? clampZoom(saved.pps, width, d, fps) : fitZoom(width, d);
    pendingScroll.current = { scroll: saved.t * z, zoom: z };
    setPps(z);
  }, [width]);
  useLayoutEffect(() => {
    // Not before the content has its new width: scrolling a narrower one would stop short and lose the target.
    const pending = pendingScroll.current;
    if (pending && viewport.current && Math.abs(pending.zoom - zoom) < 1e-9) { viewport.current.scrollLeft = pending.scroll; pendingScroll.current = null; }
    requestDraw();
    noteScroll();
  }, [zoom, width, requestDraw, noteScroll]);
  const saveTimer = useRef(0);
  const remember = useCallback(() => {
    clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      const vp = viewport.current, { zoom, width } = live.current;
      if (vp && width) writeUI(doc.id, 'editor.view', { pps: Math.abs(zoom - fitZoom(width, d)) < 1e-6 ? 0 : zoom, t: vp.scrollLeft / zoom });
    }, 250);
  }, [doc.id, d]);
  useEffect(() => () => clearTimeout(saveTimer.current), []);

  /** Zoom to `next` px a second, keeping the time at `anchor` (px from the left edge) where it is. */
  const zoomTo = useCallback((next: number, anchor?: number) => {
    const vp = viewport.current, { zoom, width, fps } = live.current;
    if (!vp || !width) return;
    const z = clampZoom(next, width, d, fps), playheadX = time() * zoom - vp.scrollLeft;
    const x = anchor ?? (playheadX >= 0 && playheadX <= width ? playheadX : width / 2);
    pendingScroll.current = { scroll: scrollFor((vp.scrollLeft + x) / zoom, x, z), zoom: z };
    setPps(z);
    remember();
  }, [d, time, remember]);
  const zoomToSpan = useCallback((start: number, end: number) => {
    const { width, fps } = live.current;
    if (!width) return;
    const z = clampZoom(width * 0.92 / Math.max(end - start, 1 / fps), width, d, fps);
    pendingScroll.current = { scroll: scrollFor(start, width * 0.04, z), zoom: z };
    setPps(z);
    remember();
  }, [d, remember]);
  const fitAll = useCallback(() => { const z = fitZoom(live.current.width, d); pendingScroll.current = { scroll: 0, zoom: z }; setPps(z); remember(); }, [d, remember]);

  // ⌘/Ctrl + scroll and pinch zoom around the pointer; a plain scroll moves along the timeline.
  useEffect(() => {
    const vp = viewport.current!;
    const onWheel = (e: WheelEvent) => {
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? vp.clientWidth : 1;
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        zoomTo(live.current.zoom * Math.exp(-e.deltaY * unit * 0.002), e.clientX - vp.getBoundingClientRect().left);
      } else if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        vp.scrollLeft += e.deltaY * unit;
      }
    };
    vp.addEventListener('wheel', onWheel, { passive: false });
    return () => vp.removeEventListener('wheel', onWheel);
  }, [zoomTo]);

  // + and − zoom around the playhead, Z fits the whole video and ⇧Z the scene under the playhead.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target instanceof HTMLElement && (e.target.closest('input, textarea, select') || e.target.isContentEditable))) return;
      const { zoom, program } = live.current;
      // C always picks frames to comment on (⇧C comments on the selected sentence, below)
      if (e.code === 'KeyC' && !e.shiftKey && commentFrames.current) {
        if (live.current.picking) stopPicking(); else setPicking(true);
      }
      else if (e.key === 'Escape' && live.current.picking) stopPicking();
      else if (e.key === 'Enter' && live.current.picking && live.current.picked.length) sendPicked(live.current.picked);
      else if (e.key === '+' || e.key === '=') zoomTo(zoom * 2);
      else if (e.key === '-' || e.key === '_') zoomTo(zoom / 2);
      else if (e.key === 'z') fitAll();
      else if (e.key === 'Z') {
        const t = time(), s = program.scenes.find(x => t >= x.start && t < x.end) ?? program.scenes.at(-1), r = rangeRef.current;
        if (r) zoomToSpan(r[0], r[1]); else if (s) zoomToSpan(s.start, s.end);
      }
      else if (e.key === 'n' && !live.current.readOnly) toggleSnap();
      // (with a sound effect selected, M mutes it instead: below)
      else if (e.key === 'm' && !live.current.readOnly && live.current.selected?.kind !== 'effect') onEdit([{ op: 'marker', marker: { id: `k${Date.now().toString(36)}`, t: ms3(time()) } }]);
      // I and O mark whole frames, both taken in, as an editor's do: I from the start of the frame at the playhead, O to its end
      else if (e.key === 'i' || e.key === 'o') setRange(r => { const fps = live.current.fps, f = frameAt(time(), fps), t = Math.min(d, (e.key === 'o' ? f + 1 : f) / fps), [a, b] = r ?? [0, d]; const next: [number, number] = e.key === 'i' ? [t, Math.max(t, b)] : [Math.min(a, t), t]; return next[1] - next[0] < 1e-3 ? null : next; });
      else if (e.key === 'x') setRange(null);
      else return;
      e.preventDefault();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [zoomTo, zoomToSpan, fitAll, time, toggleSnap, onEdit, d, stopPicking, sendPicked]);

  // While playing, the view turns the page when the playhead reaches its edge; a seek out of view brings it back.
  useEffect(() => {
    // The first frame only notes where the playhead is: the view the board was left at stays as it was.
    let last: number | null = null;
    follow.current = (t, playing) => {
      strip.current?.hold(playing);
      if (last === null || (!playing && t === last)) { last = t; return; }
      last = t;
      const vp = viewport.current, { zoom } = live.current;
      if (!vp) return;
      const at = t * zoom - vp.scrollLeft, w = vp.clientWidth;
      if (at < 0 || at > w - 16) vp.scrollLeft = scrollFor(t, playing ? w * 0.08 : w * 0.3, zoom);
    };
    return () => { follow.current = null; };
  }, [follow]);

  // Click or drag anywhere on the lanes to move the playhead.
  const timeAt = (e: { clientX: number }) => { const vp = viewport.current!; return Math.min(d, Math.max(0, (e.clientX - vp.getBoundingClientRect().left + vp.scrollLeft) / live.current.zoom)); };
  /** Where a click or drag on the lanes puts the playhead: the start of the frame under it, so the player shows that frame. */
  const frameTimeAt = (e: { clientX: number }) => { const { fps } = live.current; return Math.min(d, frameAt(timeAt(e), fps) / fps); };

  // ---- editing by dragging: heard and drawn while it moves, saved when let go, a click alone selects ----
  // The edge being moved snaps to what is near it (unless Shift is held, or snapping is off), with a guide line there.
  const [guide, setGuide] = useState<number | null>(null);
  const snapTargets = () => {
    const { program, analysis, zoom } = live.current, out = [0, d, time()];
    for (const s of program.scenes) out.push(s.start, s.end);
    for (const m of program.music) out.push(m.start, m.end);
    for (const e of program.effects) out.push(e.start);
    if (zoom >= WORDS && analysis) for (const c of program.clips) {
      const words = analysis.clips[c.clip]?.words;
      if (words && near(c.start, c.start + c.length)) for (const w of wordsOnTimeline(program, c.clip, words) ?? []) out.push(w.start);
    }
    return out;
  };
  // What is being dragged stays an element however narrow it gets or wherever it goes, and the drag is followed on the
  // window, so it always ends.
  const [held, setHeld] = useState<Selection | null>(null);
  const drag = (e: ReactPointerEvent, select: Selection, ops: (dt: number, alt: boolean) => EditOp[] | null, edge: number | null = null) => {
    // Only watching, the press goes on to the timeline under it, which moves the playhead.
    if (e.button !== 0 || readOnly) return;
    e.stopPropagation();
    e.preventDefault();
    const el = e.currentTarget as HTMLElement, id = e.pointerId, x0 = e.clientX, zoom = live.current.zoom, targets = snap && edge !== null ? snapTargets() : [];
    el.setPointerCapture(id);
    setHeld(select);
    let moved = false;
    const at = (ev: PointerEvent) => {
      let dt = (ev.clientX - x0) / zoom, to: number | null = null;
      if (edge !== null && targets.length && !ev.shiftKey) {
        const t = edge + dt, best = targets.reduce((b, x) => Math.abs(x - t) < Math.abs(b - t) ? x : b, Infinity);
        if (Math.abs(best - t) * zoom <= 8 && Math.abs(best - edge) > 1e-6) { dt = best - edge; to = best; }
      }
      setGuide(to);
      return ops(dt, ev.altKey);
    };
    const move = (ev: PointerEvent) => { if (ev.pointerId !== id) return; if (Math.abs(ev.clientX - x0) > 3) moved = true; const list = moved && at(ev); if (list) onEdit(list, true); };
    const up = (ev: PointerEvent) => {
      if (ev.pointerId !== id) return;
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
      setHeld(null);
      onSelect(select);
      const list = moved && ev.type === 'pointerup' && at(ev);
      setGuide(null);
      if (list) onEdit(list, false); else onCancelEdit();
    };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  };

  const laidOut = voiceSource(doc) === 'narration';
  /** Dragging a sentence: along the timeline it lengthens or shortens the silence before it, and everything after moves
   *  with it; with Alt (or on a script's voice-over) it slips alone. Its edges trim it. */
  const dragClip = (e: ReactPointerEvent, c: VoiceClipPlacement, what: 'body' | 'in' | 'out') => {
    if (what !== 'body' && onShorten && laidOut && !e.altKey) return dragAim(e, c, what);
    const edit = doc.edit?.clips?.[c.clip] ?? {}, trimIn = edit.trimIn ?? 0, trimOut = edit.trimOut ?? 0, offset = edit.offset ?? 0;
    const before = silenceBefore(doc, silences, c.clip);
    drag(e, { kind: 'clip', clip: c.clip }, (dt, alt) => {
      if (what === 'in') return [{ op: 'clip', clip: c.clip, set: { trimIn: ms3(clamp(trimIn + dt, 0, c.seconds - trimOut - 0.05)) } }];
      if (what === 'out') return [{ op: 'clip', clip: c.clip, set: { trimOut: ms3(clamp(trimOut - dt, 0, c.seconds - trimIn - 0.05)) } }];
      if (alt || !laidOut || !before) return [{ op: 'clip', clip: c.clip, set: { offset: ms3(clamp(offset + dt, -30, 30)) } }];
      return [{ op: 'sceneGap', scene: before.scene, key: before.key, seconds: ms3(clamp(before.seconds + dt, 0, 60)) }];
    }, what === 'body' ? c.start : what === 'out' ? c.start + c.length : null);
  };
  /** Dragging a sentence's edge in sets how long it should run: let go, a comment asks the agent to rewrite it to fit (Alt
   *  trims its audio instead). Dragged back out to its whole length, the ask is let go. */
  const dragAim = (e: ReactPointerEvent, c: VoiceClipPlacement, what: 'in' | 'out') => {
    if (e.button !== 0 || readOnly) return;
    e.stopPropagation();
    e.preventDefault();
    const id = e.pointerId, x0 = e.clientX, zoom = live.current.zoom, from = asks.get(c.clip) ?? c.length;
    (e.currentTarget as HTMLElement).setPointerCapture(id);
    // No shorter than 40% of what it runs: past that a rewrite is a different sentence, not a shorter one.
    const at = (ev: PointerEvent) => clamp(from + (what === 'out' ? 1 : -1) * (ev.clientX - x0) / zoom, Math.max(.5, c.length * .4), c.length);
    const move = (ev: PointerEvent) => { if (ev.pointerId === id) setAim({ clip: c.clip, seconds: at(ev) }); };
    const up = (ev: PointerEvent) => {
      if (ev.pointerId !== id) return;
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
      setAim(null);
      if (ev.type !== 'pointerup' || Math.abs(ev.clientX - x0) <= 3) return;
      const seconds = at(ev);
      onShorten?.(c.clip, seconds >= c.length - .1 ? null : Math.round(seconds * 10) / 10);
    };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  };
  /** Dragging a music cue moves it (free of its section from then on); its ends and its fades are dragged at its edges and corners. */
  const dragMusic = (e: ReactPointerEvent, c: MusicCue, what: 'body' | 'in' | 'out' | 'fadeIn' | 'fadeOut') => {
    const at = c.anchor ? sectionSpan(doc, c.anchor.from, c.anchor.to) : null, start = at?.[0] ?? c.start, end = at?.[1] ?? c.end, length = end - start;
    const { anchor: _, ...free } = c;
    drag(e, { kind: 'music', cue: c.id }, dt => {
      if (what === 'fadeIn') return [{ op: 'music', cue: { ...c, fadeIn: ms3(clamp((c.fadeIn ?? 0) + dt, 0, length / 2)) } }];
      if (what === 'fadeOut') return [{ op: 'music', cue: { ...c, fadeOut: ms3(clamp((c.fadeOut ?? 0) - dt, 0, length / 2)) } }];
      if (what === 'in') return [{ op: 'music', cue: { ...free, start: ms3(clamp(start + dt, 0, end - 0.5)), end } }];
      if (what === 'out') return [{ op: 'music', cue: { ...free, start, end: ms3(clamp(end + dt, start + 0.5, d)) } }];
      const move = clamp(dt, -start, d - end);
      return [{ op: 'music', cue: { ...free, start: ms3(start + move), end: ms3(end + move) } }];
    }, what === 'body' || what === 'in' ? start : what === 'out' ? end : null);
  };
  /** Dragging a pause's end makes it longer or shorter, and what follows moves with it. */
  const dragGap = (e: ReactPointerEvent, c: VoiceClipPlacement, g: ClipGap) =>
    drag(e, { kind: 'gap', clip: c.clip, anchor: g.anchor }, dt => [{ op: 'gap', clip: c.clip, anchor: g.anchor, keep: ms3(clamp(g.length + dt, 0, 30)) }], c.start + g.at + g.length);
  const dragSilence = (e: ReactPointerEvent, g: LayoutSilence) =>
    drag(e, { kind: 'silence', scene: g.scene, key: g.key }, dt => [{ op: 'sceneGap', scene: g.scene, key: g.key, seconds: ms3(clamp(g.end - g.start + dt, 0, 60)) }], g.end);
  const codeOf = (scene: string) => drawnCode?.(scene) || doc.animatic?.scenes[scene] || '';

  // [ and ] shorten and lengthen the selected pause (by 50 ms, 10 ms with Shift); Delete puts it back as it was;
  // Escape lets go of the selection.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target instanceof HTMLElement && (e.target.closest('input, textarea, select') || e.target.isContentEditable))) return;
      const { selected, program, silences, readOnly } = live.current;
      if (!selected || readOnly) return;
      if (e.key === 'Escape') { onSelect(null); return; }
      // , and . nudge what is selected by a frame: a sentence (with what follows), a cue, an effect, a marker, or an end.
      const fps = live.current.fps, frame = e.key === ',' ? -1 / fps : e.key === '.' ? 1 / fps : 0;
      const by = frame ? Math.sign(frame) : e.code === 'BracketLeft' ? -1 : e.code === 'BracketRight' ? 1 : 0, step = frame ? 1 / fps : e.shiftKey ? 0.01 : 0.05;
      const reset = e.key === 'Delete' || e.key === 'Backspace';
      if (reset && e.shiftKey && selected.kind === 'clip' && live.current.onRemoveSentence) { e.preventDefault(); live.current.onRemoveSentence(selected.clip); return; }
      if (e.code === 'KeyC' && e.shiftKey && selected.kind === 'clip' && live.current.onCommentSentence) { e.preventDefault(); live.current.onCommentSentence(selected.clip); return; }
      // M mutes the selected effect (leaves it out of the cut), or switches it back on
      if (e.code === 'KeyM' && !e.shiftKey && selected.kind === 'effect') { e.preventDefault(); onEdit([{ op: 'effect', id: selected.id, set: { mute: live.current.doc.edit?.effects?.[selected.id]?.mute ? null : true } }]); return; }
      if (!by && !reset) return;
      let op: EditOp | null = null;
      const doc = live.current.doc;
      if (frame && selected.kind === 'clip') {
        const c = program.clips.find(x => x.clip === selected.clip), before = silenceBefore(doc, silences, selected.clip), offset = doc.edit?.clips?.[selected.clip]?.offset ?? 0;
        if (c) op = voiceSource(doc) === 'narration' && before ? { op: 'sceneGap', scene: before.scene, key: before.key, seconds: ms3(Math.max(0, before.seconds + frame)) } : { op: 'clip', clip: selected.clip, set: { offset: ms3(offset + frame) } };
        if (op) { e.preventDefault(); onEdit([op]); }
        return;
      }
      if (frame && selected.kind === 'music') {
        const c = musicCue(doc, program, selected.cue), at = c?.anchor ? sectionSpan(doc, c.anchor.from, c.anchor.to) : null;
        if (c) { const { anchor: _, ...free } = c, a = at?.[0] ?? c.start, b = at?.[1] ?? c.end, move = clamp(frame, -a, d - b); e.preventDefault(); onEdit([{ op: 'music', cue: { ...free, start: ms3(a + move), end: ms3(b + move) } }]); }
        return;
      }
      if (frame && selected.kind === 'effect') { e.preventDefault(); onEdit([{ op: 'effect', id: selected.id, set: { offset: ms3((doc.edit?.effects?.[selected.id]?.offset ?? 0) + frame) } }]); return; }
      if (selected.kind === 'marker') {
        const m = doc.edit?.markers?.find(x => x.id === selected.id);
        if (m && frame) { e.preventDefault(); onEdit([{ op: 'marker', marker: { ...m, t: ms3(clamp(m.t + frame, 0, d)) } }]); }
        else if (m && reset) { e.preventDefault(); onEdit([{ op: 'markerRemove', id: m.id }]); onSelect(null); }
        return;
      }
      if (selected.kind === 'gap') {
        const g = program.clips.find(c => c.clip === selected.clip)?.gaps.find(x => x.anchor === selected.anchor);
        if (g) op = { op: 'gap', clip: selected.clip, anchor: selected.anchor, keep: reset ? null : ms3(clamp(g.length + by * step, 0, 30)) };
      } else if (selected.kind === 'silence') {
        const g = silences.find(x => x.scene === selected.scene && x.key === selected.key);
        if (g || reset) op = { op: 'sceneGap', scene: selected.scene, key: selected.key, seconds: reset ? null : ms3(clamp((g ? g.end - g.start : 0) + by * step, 0, 60)) };
      } else if (selected.kind === 'scene') {
        const s = program.scenes.find(x => x.scene === selected.scene);
        if (s && live.current.doc.scenes.find(x => x.id === selected.scene)?.voiceTiming) op = { op: 'scene', scene: selected.scene, set: { duration: reset ? null : ms3(Math.max(0.5, s.end - s.start + by * step)) } };
      } else if (selected.kind === 'music') { if (reset) op = { op: 'musicRemove', id: selected.cue }; }
      else if (selected.kind === 'effect') { if (reset) op = { op: 'effect', id: selected.id, reset: true }; }
      else if (reset) op = { op: 'clip', clip: selected.clip, reset: true };
      if (!op) return;
      e.preventDefault();
      onEdit([op]);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onEdit, onSelect]);

  const pct = (t: number) => `${t / d * 100}%`;
  /** An item's tooltip says how to change it only while editing; watching, items are not buttons. */
  const how = (text: string) => readOnly ? '' : `\n${text}`;
  const pressable = (on: boolean) => readOnly ? {} : { role: 'button', tabIndex: 0, 'aria-pressed': on };
  /** Each chapter's stretch of the cut as it plays, from its first scene's start to its last scene's end. */
  const chapters = useMemo(() => doc.chapters.flatMap(c => {
    const at = program.scenes.filter((_, i) => doc.scenes[i]?.chapter === c.id);
    return at.length ? [{ ...c, n: doc.chapters.indexOf(c) + 1, start: at[0].start, end: at[at.length - 1].end }] : [];
  }), [doc, program]);
  // Only what is near the view is made into elements (a viewport's width either side), and no pause too narrow to
  // grab: a long board at a close zoom stays light. The canvas draws everything.
  const near = (start: number, end: number) => end >= view[0] && start <= view[1];
  const grabbable = (start: number, end: number) => (end - start) * zoom >= 2 && near(start, end);
  const span = (start: number, end: number): CSSProperties => ({ left: pct(start), width: pct(Math.max(0, end - start)) });
  const counts: Record<Lane, number | string | undefined> = { ruler: undefined, scenes: program.scenes.length, frames: undefined,
    voice: new Set(program.voice.map(v => v.clip)).size, music: program.music.length, effects: program.mutedEffects?.length ? `${program.effects.length}/${program.effects.length + program.mutedEffects.length}` : program.effects.length };
  /** Why a folded lane has nothing in it, on its name. */
  const emptyWhy: Partial<Record<Lane, string>> = { voice: tr('No voice-over that matches the cut yet. Generate it in Voice-over.'),
    music: tr('No music yet. Make or upload a track in Sound, then place it from the Inspector.'), effects: tr('No sound effects made yet.') };
  const laneHeight = (id: Lane) => lanes.list.find(l => l.id === id)!.height;
  // The Effects lane's switch: every sound effect out of the cut, or all back in (each one alone: M when selected).
  const allEffects = [...program.effects, ...(program.mutedEffects ?? [])], effectsOff = !program.effects.length && !!allEffects.length;
  const effectsSwitch = <button type="button" className="lane-switch" aria-pressed={effectsOff} disabled={readOnly}
    aria-label={effectsOff ? tr('Switch the sound effects back on') : tr('Mute the sound effects')}
    title={readOnly ? tr('Switch the timeline to Edit to mute sound effects') : effectsOff ? tr('Switch every sound effect back on') : tr('Mute every sound effect: left out of the cut, the preview and exports (one alone: select it and press M)')}
    onClick={() => onEdit(allEffects.map(e => ({ op: 'effect' as const, id: e.id, set: { mute: effectsOff ? null : true } })))}>
    {effectsOff ? <VolumeX /> : <Volume2 />}
  </button>;

  return <section className={`editor-timeline${readOnly ? ' read-only' : ''}`} aria-label={tr('The cut\'s timeline')}>
    <div className="editor-tools">
      {lead}
      <span className="editor-clock" ref={clock} title={tr('Playhead: minutes, seconds and frame')}>0:00:00</span>
      <span className="editor-meter" ref={meter} role="meter" aria-label={tr('Level')} aria-valuemin={-48} aria-valuemax={0}><i /></span>
      <span className="editor-zoom" role="group" aria-label={tr('Zoom')}>
        <button type="button" className="quiet" aria-label={tr('Zoom out (−)')} title={tr('Zoom out (−)')} onClick={() => zoomTo(zoom / 2)} disabled={zoom <= fit * 1.0001}><ZoomOut className="glyph" /></button>
        <input type="range" min={0} max={1} step={0.001} value={sliderFromZoom(zoom, fit, fps)} aria-label={tr('Timeline zoom')} aria-valuetext={`${Math.round(zoom)} px a second`}
          onChange={e => zoomTo(zoomFromSlider(Number(e.target.value), fit, fps))} />
        <button type="button" className="quiet" aria-label={tr('Zoom in (+)')} title={tr('Zoom in (+)')} onClick={() => zoomTo(zoom * 2)} disabled={zoom >= Math.max(maxZoom(fps), fit) * 0.9999}><ZoomIn className="glyph" /></button>
      </span>
      <button type="button" className="quiet" onClick={fitAll} title={tr('Fit the whole video (Z)')}>{tr('Fit')}</button>
      <button type="button" className="quiet" onClick={() => { const s = program.scenes[index]; if (s) zoomToSpan(s.start, s.end); }} title={tr('Zoom to the scene at the playhead (⇧Z)')}>{tr('Scene')}</button>
      {onCommentFrames && <button type="button" className="quiet" aria-pressed={picking} aria-label={tr('Comment on frames (C)')} onClick={() => picking ? stopPicking() : setPicking(true)}
        title={tr('Comment on frames (C): drag over the frames, or ⌘-click each and press Enter; then mark the area on the picture and say what is wrong. Esc leaves.')}><MessageSquarePlus className="glyph" /></button>}
      {!readOnly && <button type="button" className="quiet" aria-pressed={snap} onClick={toggleSnap} title={tr('Snap edges to scenes, words, cues and the playhead while dragging (N; hold Shift to drag freely)')}>{tr('Snap')}</button>}
      <span className="hint editor-scale" title={tr('Frames a second: set on the Plan page, beside the frame')}>{zoom / fps >= 20 ? `${tr('1 frame')} = ${Math.round(zoom / fps)} px` : `${tr('1 s')} = ${zoom >= 10 ? Math.round(zoom) : zoom.toFixed(1)} px`} · {fps} {tr('fps')}</span>
      {readOnly
        ? <span className="hint editor-keys" title={tr('Space play · J K L shuttle · < > speed · ← → the scene before or after · ↑ ↓ cuts and markers · I O range (X clears) · + − Z zoom · F full screen (T shows this timeline there)')}>{tr('⌘-scroll or pinch to zoom · ← → scenes · ↑ ↓ cuts · hover for every key')}</span>
        : <span className="hint editor-keys" title={tr('Space play · J K L shuttle · < > speed · ← → a frame (⇧ a second) · ↑ ↓ cuts and markers · M marker · I O range (X clears) · + − Z zoom · click a still stretch on Motion, drag its edges in and Apply to cut it (Enter applies, Escape lets go) · [ ] shorten or lengthen what is selected · , . nudge it a frame · Delete reset · ⌘Z undo · N snapping')}>{tr('⌘-scroll or pinch to zoom · ← → frames · ↑ ↓ cuts · hover for every key')}</span>}
      {trail}
    </div>
    <div className={`editor-stage${picking ? ' picking' : ''}`} style={{ '--names': `${NAMES}px` } as CSSProperties}>
      {picking && !picked.length && <div className="editor-pick-tag" style={{ top: TOP.frames + laneHeight('frames') + 4, left: NAMES + 4 }} aria-live="polite">
        {tr('Comment on frames: drag over them, or ⌘-click each · Esc')}</div>}
      <div className="editor-names" aria-hidden="true">
        {lanes.list.map(l => <div key={l.id} className={l.empty ? 'folded' : undefined} style={{ height: l.height, marginBottom: GAP }} title={l.empty ? emptyWhy[l.id] : l.id === 'frames' ? tr('The picture at each moment; zoomed all the way in, every frame. Double-click the lane to zoom in to frames.') : undefined}>{l.label && <>{tr(l.label)}{!l.empty && <small>{counts[l.id]}</small>}</>}{l.id === 'effects' && !l.empty && effectsSwitch}</div>)}
      </div>
      <canvas ref={canvas} className="editor-canvas" aria-hidden="true" />
      <div className="editor-viewport" ref={viewport} tabIndex={0} aria-label={tr('Timeline: click or drag to move the playhead')} onScroll={() => { requestDraw(); remember(); noteScroll(); }}>
        <div className="editor-content" style={{ width: d * zoom, height: HEIGHT, '--wave': `${lanes.wave}px` } as CSSProperties} data-duration={d}
          onPointerDownCapture={e => {
            // frame-comment mode: a drag picks a run of frames, ⌘-click adds or drops one; nothing under it is grabbed
            if (!picking || e.button !== 0 || (e.target as HTMLElement).closest('.editor-pick-tag')) return;
            e.stopPropagation(); e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            const f = frameAt(timeAt(e), fps);
            if (e.metaKey || e.ctrlKey) { pickFrom.current = null; const p = pickedNow.current; setPicked(p.includes(f) ? p.filter(x => x !== f) : [...p, f]); }
            else { pickFrom.current = f; setPicked([f]); }
          }}
          onPointerMoveCapture={e => {
            if (!picking || pickFrom.current === null || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
            e.stopPropagation();
            const f = frameAt(timeAt(e), fps), a = Math.min(f, pickFrom.current), b = Math.max(f, pickFrom.current);
            setPicked(Array.from({ length: b - a + 1 }, (_, k) => a + k));
          }}
          onPointerUpCapture={e => {
            // a run dragged (or one frame clicked) goes to the comment at once; ⌘-clicked frames wait for Enter
            if (!picking || pickFrom.current === null) return;
            e.stopPropagation();
            pickFrom.current = null;
            sendPicked(pickedNow.current);
          }}
          onPointerDown={e => { if (e.button !== 0) return; e.currentTarget.setPointerCapture(e.pointerId); onSeek(frameTimeAt(e)); }}
          onPointerMove={e => { if (e.currentTarget.hasPointerCapture(e.pointerId)) onSeek(frameTimeAt(e)); }}
          onDoubleClick={e => {
            // a double-click on the Frames lane zooms in round it until every frame shows
            const y = e.clientY - e.currentTarget.getBoundingClientRect().top;
            if (picture && y >= TOP.frames && y < TOP.frames + laneHeight('frames')) zoomTo(maxZoom(fps), e.clientX - viewport.current!.getBoundingClientRect().left);
          }}>
          {picking && picked.length > 0 && <div className="editor-pick-tag" style={{ top: TOP.frames + laneHeight('frames') + 4, left: pct(Math.min(...picked) / fps) }}
            onPointerDown={e => e.stopPropagation()} aria-live="polite">
            <span>{picked.length} {picked.length === 1 ? tr('frame') : tr('frames')}</span>
            <button type="button" onClick={() => sendPicked(pickedNow.current)} title={tr('Comment on the frames picked (Enter)')}>{tr('Comment')}</button>
            <span className="dim">Esc</span>
          </div>}
          {range && <div className="editor-range" style={span(range[0], range[1])} title={`${tr('Range')} ${timecodeTenths(range[0])}–${timecodeTenths(range[1])} (${(range[1] - range[0]).toFixed(2)} s) · ${tr('X clears it')}`} />}
          {(doc.edit?.markers ?? []).map(m => <i key={m.id} className={`editor-marker${selected?.kind === 'marker' && selected.id === m.id ? ' selected' : ''}`} style={{ left: pct(m.t) }} role={readOnly ? undefined : 'button'} tabIndex={readOnly ? undefined : -1}
            aria-label={`${tr('Marker')} ${m.text ?? ''}`} title={`${m.text || tr('Marker')} · ${timecodeTenths(m.t)}${how(tr('Drag to move it; Delete takes it away.'))}`}
            onPointerDown={e => drag(e, { kind: 'marker', id: m.id }, dt => [{ op: 'marker', marker: { ...m, t: ms3(clamp(m.t + dt, 0, d)) } }], m.t)} />)}
          <div className="editor-row" style={{ top: TOP.scenes, height: laneHeight('scenes') }}>
            {chapters.map(c => <div key={c.id} className={`editor-chapter${doc.scenes[index]?.chapter === c.id ? ' on' : ''}`} style={span(c.start, c.end)} aria-hidden="true" />)}
            {program.scenes.map((s, i) => {
              const scene = doc.scenes[i], on = selected?.kind === 'scene' && selected.scene === s.scene, asked = doc.edit?.scenes?.[s.scene]?.duration;
              // A voiced scene's end can be dragged to give it a length: its voice is condensed or lengthened to fit.
              const voiced = laidOut && !!scene.voiceTiming;
              const st = statuses?.[i], chapter = chapters.find(c => c.id === scene.chapter);
              return <div key={s.scene} className={`editor-item scene${scene.chapter ? ' in-chapter' : ''}${st ? ` tone-${st.tone}` : ''}${i === index ? ' on' : ''}${on ? ' selected' : ''}${asked !== undefined ? ' fitted' : ''}`} style={{ ...span(s.start, s.end), '--cat': doc.categories[scene.category]?.color } as CSSProperties}
                title={`${chapter ? `${tr('Chapter')} ${chapter.n} · ${chapter.name}: ${chapter.title}\n` : ''}${pad2(i + 1)} ${scene.title} · ${timecodeTenths(s.start)}–${timecodeTenths(s.end)} · ${(s.end - s.start).toFixed(2)} s${asked !== undefined ? ` (${tr('length set')})` : ''}${st ? `\n${st.label}` : ''}\n${voiced && !readOnly ? tr('Drag its end to change its length; double-click to zoom to it.') : tr('Double-click to zoom to it.')}`}
                onPointerDown={() => { if (!readOnly) onSelect({ kind: 'scene', scene: s.scene }); }} onDoubleClick={() => zoomToSpan(s.start, s.end)}>
                <span className="editor-label"><span className="n">{pad2(i + 1)}</span> {scene.short || scene.title}{asked !== undefined && <span className="n"> ↔</span>}{sceneRetime(doc, scene, codeOf(s.scene)) && <span className="n" title={tr('An animation in it plays longer, set by hand')}> ⏵ {tr('slower')}</span>}</span>
                {voiced && !readOnly && <i className="editor-handle out" title={tr('Drag to change the scene\'s length')}
                  onPointerDown={e => drag(e, { kind: 'scene', scene: s.scene }, dt => [{ op: 'scene', scene: s.scene, set: { duration: ms3(Math.max(0.5, s.end - s.start + dt)) } }], s.end)} />}
              </div>;
            })}
          </div>
          <div className="editor-row" style={{ top: TOP.voice, height: laneHeight('voice') }}>
            {program.clips.filter(c => near(c.start, c.start + c.length) || [selected, held].some(x => x?.kind === 'clip' && x.clip === c.clip)).map(c => {
              const on = selected?.kind === 'clip' && selected.clip === c.clip, text = sentence(doc, c.clip);
              const said = notes.get(c.clip);
              return <div key={c.clip} className={`editor-item clip${on ? ' selected' : ''}${doc.edit?.clips?.[c.clip] ? ' edited' : ''}${said || asks.has(c.clip) ? ' waiting' : ''}`} style={span(c.start, c.start + c.length)}
                {...pressable(on)} aria-label={`${tr('Sentence')}: ${text}${said ? ` · ${said.length} ${said.length === 1 ? tr('comment') : tr('comments')}` : ''}`}
                title={`${text} · ${timecodeTenths(c.start)} · ${c.length.toFixed(2)} s${asks.has(c.clip) ? ` · ${tr('to be shortened to')} ${asks.get(c.clip)!.toFixed(1)} s` : ''}${said ? said.map(x => `\n💬 ${x}`).join('') : ''}${how(onShorten && laidOut
                  ? `${tr('Drag to move it and what follows (Alt: it alone); drag an edge in to set how long it should run, and the agent rewrites it to fit (Alt: trim its audio).')}${onCommentSentence ? ` ${tr('⇧C when selected: comment on it for the agent to reword it.')}` : ''}`
                  : laidOut ? tr('Drag to move it and what follows (Alt: it alone); drag its edges to trim.') : tr('Drag to move it; drag its edges to trim.'))}`}
                onPointerDown={e => dragClip(e, c, 'body')} onKeyDown={e => { if (e.key === 'Enter' && !readOnly) onSelect({ kind: 'clip', clip: c.clip }); }}>
                {(said || asks.has(c.clip)) && <span className={`editor-wait${rewriting ? ' busy' : ''}`}
                  title={`${rewriting ? tr('Being rewritten now') : tr('Waits for Rewrite')}:${asks.has(c.clip) ? ` ${tr('shorten to')} ${asks.get(c.clip)!.toFixed(1)} s` : ''}${said ? said.map(x => `\n💬 ${x}`).join('') : ''}`}>
                  {asks.has(c.clip) && <Scissors aria-hidden />}{said && <MessageSquare aria-hidden />}
                  {!rewriting && onCancelAsks && !readOnly && <button type="button" aria-label={tr('Cancel what this sentence waits for')} title={tr('Cancel: it is not rewritten')}
                    onPointerDown={e => { e.stopPropagation(); e.preventDefault(); }} onClick={e => { e.stopPropagation(); onCancelAsks(c.clip); }}><X /></button>}
                </span>}
                {(() => {
                  const want = aim?.clip === c.clip ? aim.seconds : asks.get(c.clip);
                  return want !== undefined && want < c.length - .05 && <span className={`editor-shorten${aim?.clip === c.clip ? ' live' : ''}`} style={{ left: `${want / c.length * 100}%` }}>
                    <b>{`→ ${want.toFixed(1)} s`}</b></span>;
                })()}
                {!readOnly && <><i className="editor-handle in" onPointerDown={e => dragClip(e, c, 'in')} title={onShorten && laidOut ? tr('Drag in: how long it should run (Alt: trim its start)') : tr('Trim its start')} />
                  <i className="editor-handle out" onPointerDown={e => dragClip(e, c, 'out')} title={onShorten && laidOut ? tr('Drag in: how long it should run (Alt: trim its end)') : tr('Trim its end')} /></>}
              </div>;
            })}
            {program.clips.flatMap(c => c.gaps.filter(g => grabbable(c.start + g.at, c.start + g.at + g.length) || [selected, held].some(x => x?.kind === 'gap' && x.clip === c.clip && x.anchor === g.anchor)).map(g => {
              const on = selected?.kind === 'gap' && selected.clip === c.clip && selected.anchor === g.anchor;
              return <div key={`${c.clip}|${g.anchor}`} className={`editor-gap ${g.kind}${g.edited ? ' edited' : ''}${on ? ' selected' : ''}`} style={span(c.start + g.at, c.start + g.at + g.length)}
                title={`${g.kind === 'phrase' ? tr('Pause') : tr('Gap between words')} · ${Math.round(g.length * 1000)} ms${g.edited ? ` (${tr('as spoken')} ${Math.round(g.natural * 1000)} ms)` : ''}${how(tr('Drag its end to change it; [ and ] when selected.'))}`}
                onPointerDown={e => dragGap(e, c, g)}>{!readOnly && <i className="editor-handle out" />}</div>;
            }))}
            {silences.filter(g => grabbable(g.start, g.end) || [selected, held].some(x => x?.kind === 'silence' && x.scene === g.scene && x.key === g.key)).map(g => {
              const on = selected?.kind === 'silence' && selected.scene === g.scene && selected.key === g.key;
              return <div key={`${g.scene}|${g.key}`} className={`editor-gap layout ${g.kind}${g.edited ? ' edited' : ''}${on ? ' selected' : ''}`} style={span(g.start, g.end)}
                title={`${tr(SILENCE_NAMES[g.kind])} · ${Math.round((g.end - g.start) * 1000)} ms${how(tr('Drag its end to change it; [ and ] when selected.'))}`}
                onPointerDown={e => dragSilence(e, g)}>{!readOnly && <i className="editor-handle out" />}</div>;
            })}
            {unspoken.map(c => <div key={c.id} className="editor-item clip unspoken" style={span(c.start, c.start + (c.slot ?? 1))} title={`${tr('Not spoken for this cut yet')}: ${c.text}`} />)}
          </div>
          <div className="editor-row" style={{ top: TOP.music, height: laneHeight('music') }}>
            {program.music.length ? program.music.map(m => {
              const on = selected?.kind === 'music' && selected.cue === m.cue, c = musicCue(doc, program, m.cue);
              return <div key={m.cue} className={`editor-item cue${on ? ' selected' : ''}`} style={span(m.start, m.end)} {...pressable(on)}
                aria-label={`${tr('Music')}: ${m.file.split('/').pop()}`} title={`${m.file.split('/').pop()}${m.loop ? ` · ${tr('loops')}` : ''}${c?.anchor ? ` · ${tr('follows its section')}` : ''}${how(tr('Drag to move it; drag its ends to change them and its top corners to fade.'))}`}
                onKeyDown={e => { if (e.key === 'Enter' && !readOnly) onSelect({ kind: 'music', cue: m.cue }); }}
                onPointerDown={e => c && dragMusic(e, c, 'body')}>
                {m.fadeIn > 0 && <i className="editor-fade in" style={{ width: pct(m.fadeIn * d / (m.end - m.start)) }} />}
                {m.fadeOut > 0 && <i className="editor-fade out" style={{ width: pct(m.fadeOut * d / (m.end - m.start)) }} />}
                <span className="editor-label">{m.file.split('/').pop()}{m.loop ? ' ↻' : ''}{c?.anchor ? ' ⚓' : ''}</span>
                {c && !readOnly && <><i className="editor-handle in" title={tr('Its start')} onPointerDown={e => dragMusic(e, c, 'in')} />
                  <i className="editor-handle out" title={tr('Its end')} onPointerDown={e => dragMusic(e, c, 'out')} />
                  <i className="editor-corner in" title={tr('Fade in')} onPointerDown={e => dragMusic(e, c, 'fadeIn')} />
                  <i className="editor-corner out" title={tr('Fade out')} onPointerDown={e => dragMusic(e, c, 'fadeOut')} /></>}
              </div>;
            }) : null}
          </div>
          <div className="editor-row" style={{ top: TOP.effects, height: laneHeight('effects') }}>
            {[...(program.mutedEffects ?? []).map(e => ({ e, muted: true })), ...program.effects.map(e => ({ e, muted: false }))].map(({ e, muted }) => {
              const on = selected?.kind === 'effect' && selected.id === e.id;
              // the whole sound, as its wave is drawn, takes the press (a tick at its start was too narrow to hit)
              const end = e.start + Math.max(0.15, (e.srcOut ?? analysis?.effects[e.file]?.duration ?? 0.5) - e.srcIn);
              return <div key={e.id} className={`editor-item effect${muted ? ' muted' : ''}${on ? ' selected' : ''}`} style={span(e.start, end)} {...pressable(on)} aria-label={`${tr('Sound effect')} ${e.id}${muted ? ` (${tr('muted')})` : ''}`}
                title={`${e.id} · ${timecodeTenths(e.start)}${muted ? ` · ${tr('muted: left out of the cut')}` : ''}${how(muted ? tr('Drag to move it; M when selected switches it back on.') : tr('Drag to move it; M when selected mutes it.'))}`} onKeyDown={k => { if (k.key === 'Enter' && !readOnly) onSelect({ kind: 'effect', id: e.id }); }}
                onPointerDown={ev => { const offset = doc.edit?.effects?.[e.id]?.offset ?? 0; drag(ev, { kind: 'effect', id: e.id }, dt => [{ op: 'effect', id: e.id, set: { offset: ms3(clamp(offset + dt, -30, 30)) } }], e.start); }} />;
            })}
          </div>
          {guide !== null && <div className="editor-guide" style={{ left: pct(guide) }} aria-hidden="true" />}
          <div className="editor-playhead" ref={playhead} aria-hidden="true" />
        </div>
      </div>
    </div>
  </section>;
}

/** A music cue as the edit holds it; on an unedited board, the board's track looping under the whole video. */
export function musicCue(doc: StoryboardDoc, program: Program, id: string): MusicCue | null {
  const cue = doc.edit?.music?.find(c => c.id === id);
  if (cue) return cue;
  const m = !doc.edit?.music && program.music.find(x => x.cue === id);
  return m ? { id, asset: m.file, start: 0, end: program.duration, loop: true } : null;
}

const SILENCE_NAMES: Record<LayoutSilence['kind'], string> = { lead: 'Silence before the first sentence', breath: 'Breath between sentences', pause: 'Written pause', tail: 'Ending of the scene' };
/** The words of a sentence of the voice-over, for its label. */
function sentence(doc: StoryboardDoc, clip: string) {
  const { scene, part } = clipParts(clip), item = doc.scenes.find(s => s.id === scene)?.narration.find(n => n.id === part);
  return item && !isPause(item) ? item.say : part;
}

/** A text label inside [x, x + width], cut to fit and left out when it cannot fit at all. */
function label(ctx: CanvasRenderingContext2D, text: string, x: number, width: number, y: number, color: string) {
  if (!text || width < 14) return;
  const room = width - 4;
  let shown = text;
  if (ctx.measureText(shown).width > room) {
    while (shown.length > 1 && ctx.measureText(`${shown}…`).width > room) shown = shown.slice(0, -1);
    if (shown.length <= 1) return;
    shown = `${shown}…`;
  }
  ctx.fillStyle = color;
  ctx.fillText(shown, x + 2, y);
}

/** The waveform of a file from `srcIn`, played from `start` to `end` on the timeline, wrapping where it loops. */
function wave(ctx: CanvasRenderingContext2D, a: AudioAnalysis, start: number, srcIn: number, end: number, loop: boolean, t0: number, zoom: number, width: number, y: number, h: number, color: string) {
  const level = levelFor(a.peaks, a.rate / zoom);
  if (!level) return;
  const pairs = pairsOf(level), mid = y + h / 2, amp = h / 2 - 1;
  const from = Math.max(0, Math.floor((start - t0) * zoom)), to = Math.min(width, Math.ceil((end - t0) * zoom));
  ctx.fillStyle = color;
  for (let px = from; px < to; px++) {
    let at = srcIn + t0 + px / zoom - start;
    if (loop && a.duration > 0) at %= a.duration;
    const p = columnPeaks(pairs, level.bucket, a.rate, at, at + 1 / zoom);
    if (!p) continue;
    const top = mid - p[1] * amp, bottom = mid - p[0] * amp;
    ctx.fillRect(px, top, 1, Math.max(1, bottom - top));
  }
}
