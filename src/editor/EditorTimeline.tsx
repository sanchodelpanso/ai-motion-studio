// The Editor's timeline (docs/editor-implementation-plan.md, ED-08): the cut as the Program resolves it, one lane to a
// track, under the shared player. It zooms from the whole video down to single frames. What is drawn per pixel (the
// ruler, waveforms, pauses and words) is painted on a canvas behind the lanes, for the visible stretch only and only
// when something changes; scenes, cues, clips and notes are elements over it, each with its name for a tooltip.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type MutableRefObject, type PointerEvent as ReactPointerEvent, type Ref } from 'react';
import { tr } from '../i18n/index.ts';
import { beatsOf, pad2, timecodeTenths, type StoryboardDoc } from '../storyboard/types.ts';
import { narrationScript, voiceSource } from '../storyboard/narration.ts';
import { readUI, writeUI } from '../storyboard/ui-state.tsx';
import type { Program } from './program.ts';
import { decodePeaks, innerSilences, levelFor, type AudioAnalysis, type BoardAnalysis, type PeakLevel } from './analysis.ts';
import { clampZoom, columnPeaks, fitZoom, frameTimecode, layoutGaps, maxZoom, rulerStep, scrollFor, sliderFromZoom, zoomFromSlider } from './timeline-math.ts';

/** The lanes, top to bottom, and how tall each is. The ruler is drawn; the others hold items. */
const LANES = [
  { id: 'ruler', label: '', height: 24 },
  { id: 'scenes', label: 'Scenes', height: 30 },
  { id: 'beats', label: 'Cues', height: 20 },
  { id: 'voice', label: 'Voice', height: 78 },
  { id: 'music', label: 'Music', height: 44 },
  { id: 'effects', label: 'Effects', height: 32 },
  { id: 'notes', label: 'Notes', height: 22 },
] as const;
type Lane = typeof LANES[number]['id'];
const GAP = 2;
const TOP = Object.fromEntries(LANES.map((l, i) => [l.id, LANES.slice(0, i).reduce((n, x) => n + x.height + GAP, 0)])) as Record<Lane, number>;
const HEIGHT = LANES.reduce((n, l) => n + l.height + GAP, 0) - GAP;
const NAMES = 92;
/** Words show under the waveform from this zoom (px a second); every gap between words is labelled from WORD_GAPS. */
const WORDS = 60, WORD_GAPS = 400;
/** The voice lane: waveform above, words below. */
const WAVE = 58;

const decoded = new WeakMap<PeakLevel, Int8Array>();
const pairsOf = (level: PeakLevel) => { let p = decoded.get(level); if (!p) { p = decodePeaks(level); decoded.set(level, p); } return p; };
const alpha = (hex: string, a: number) => { const n = parseInt(hex.trim().replace('#', ''), 16); return Number.isFinite(n) ? `rgba(${n >> 16 & 255}, ${n >> 8 & 255}, ${n & 255}, ${a})` : hex; };

interface View { pps: number; t: number }

export function EditorTimeline({ doc, program, analysis, index, onSeek, playhead, clock, follow, time }: {
  doc: StoryboardDoc; program: Program; analysis: BoardAnalysis | null; index: number;
  onSeek(t: number): void;
  /** Moved by the player's loop, as are the clock readout and the scroll that follows the playhead. */
  playhead: Ref<HTMLDivElement>;
  clock: Ref<HTMLSpanElement>;
  follow: MutableRefObject<((t: number, playing: boolean) => void) | null>;
  time(): number;
}) {
  const viewport = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const d = Math.max(program.duration, 0.001);
  const [width, setWidth] = useState(0);
  const [pps, setPps] = useState(0);
  const fit = width ? fitZoom(width, d) : 1;
  const zoom = pps ? clampZoom(pps, width, d) : fit;
  /** Where to scroll once the content is drawn at the zoom the scroll was worked out for. */
  const pendingScroll = useRef<{ scroll: number; zoom: number } | null>(null);
  const live = useRef({ zoom, doc, program, analysis, width });
  live.current = { zoom, doc, program, analysis, width };
  const gaps = useMemo(() => layoutGaps(doc, program), [doc, program]);
  const gapsRef = useRef(gaps);
  gapsRef.current = gaps;

  // ---- drawing, on demand ----
  const frame = useRef(0);
  const draw = useCallback(() => {
    frame.current = 0;
    const vp = viewport.current, cv = canvas.current;
    if (!vp || !cv) return;
    const { zoom, program, analysis, width: w } = live.current;
    if (!w) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(HEIGHT * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(HEIGHT * dpr); cv.style.width = `${w}px`; }
    const ctx = cv.getContext('2d')!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, HEIGHT);
    const css = getComputedStyle(cv), color = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback;
    const C = { panel: color('--panel2', '#1F2328'), faint: color('--faint', '#5E656E'), muted: color('--muted', '#8C939C'), soft: color('--soft', '#C4C9CF'),
      cyan: color('--cyan', '#52D4E4'), amber: color('--amber', '#F2A33C'), ok: color('--ok', '#7cc79d') };
    const t0 = vp.scrollLeft / zoom, t1 = t0 + w / zoom, x = (t: number) => (t - t0) * zoom;

    // Lanes, and the cuts between scenes through all of them.
    for (const l of LANES) if (l.id !== 'ruler') { ctx.fillStyle = alpha(C.panel, 0.55); ctx.fillRect(0, TOP[l.id], w, l.height); }
    ctx.fillStyle = alpha(C.muted, 0.18);
    for (const s of program.scenes) if (s.start > t0 && s.start < t1) ctx.fillRect(Math.round(x(s.start)), TOP.scenes, 1, HEIGHT - TOP.scenes);

    // The ruler: labelled steps, and finer ticks while they are not too dense.
    const { step, minor, frames } = rulerStep(zoom);
    ctx.font = '10.5px "JetBrains Mono", ui-monospace, monospace';
    ctx.textBaseline = 'top';
    if (minor * zoom >= 5) {
      ctx.fillStyle = alpha(C.faint, 0.8);
      for (let k = Math.ceil(t0 / minor); k * minor <= t1; k++) ctx.fillRect(Math.round(x(k * minor)), 17, 1, 6);
    }
    for (let k = Math.ceil(t0 / step - 1e-9); k * step <= t1 + 1e-9; k++) {
      const t = k * step, at = Math.round(x(t));
      ctx.fillStyle = C.muted; ctx.fillRect(at, 11, 1, 12);
      ctx.fillStyle = C.faint; ctx.fillText(frameTimecode(t, frames), at + 3, 2);
    }

    // Voice: each clip's waveform, its pauses shaded with their length, and its words underneath when zoomed in.
    const vy = TOP.voice + 2, wh = WAVE - 4;
    for (const g of gapsRef.current) {
      if (g.end < t0 || g.start > t1) continue;
      ctx.fillStyle = g.kind === 'pause' ? alpha(C.amber, 0.16) : g.kind === 'breath' ? alpha(C.muted, 0.1) : alpha(C.muted, 0.05);
      ctx.fillRect(x(g.start), vy, (g.end - g.start) * zoom, wh);
      if (g.kind === 'pause' || zoom >= WORD_GAPS) label(ctx, `${Math.round((g.end - g.start) * 1000)} ms`, x(g.start), (g.end - g.start) * zoom, vy + wh - 13, g.kind === 'pause' ? C.amber : C.muted);
    }
    for (const v of program.voice) {
      const end = v.start + v.srcOut - v.srcIn;
      if (end < t0 || v.start > t1) continue;
      const a = analysis?.clips[v.clip];
      if (!a) { ctx.fillStyle = alpha(C.cyan, 0.08); ctx.fillRect(x(v.start), vy, (end - v.start) * zoom, wh); continue; }
      for (const s of innerSilences(a)) {
        const from = Math.max(v.start, v.start + s.start - v.srcIn), to = Math.min(end, v.start + s.end - v.srcIn);
        if (to <= from || to < t0 || from > t1) continue;
        ctx.fillStyle = s.kind === 'phrase' ? alpha(C.amber, 0.14) : alpha(C.cyan, 0.09);
        ctx.fillRect(x(from), vy, (to - from) * zoom, wh);
        if (s.kind === 'phrase' || zoom >= WORD_GAPS) label(ctx, `${Math.round((s.end - s.start) * 1000)} ms`, x(from), (to - from) * zoom, vy + wh - 13, s.kind === 'phrase' ? C.amber : C.muted);
      }
      wave(ctx, a, v.start, v.srcIn, end, false, t0, zoom, w, vy, wh, alpha(C.cyan, 0.85));
      if (zoom >= WORDS && a.words) {
        for (const word of a.words) {
          const from = v.start + word.start - v.srcIn, to = v.start + word.end - v.srcIn;
          if (to < t0 || from > t1 || word.end <= v.srcIn || word.start >= v.srcOut) continue;
          ctx.font = `${word.source === 'estimated' ? 'italic ' : ''}10.5px "Archivo Variable", Archivo, sans-serif`;
          label(ctx, word.text, x(from), (to - from) * zoom, TOP.voice + WAVE + 2, word.source === 'estimated' ? C.muted : C.soft);
        }
      }
    }
    // Music and effects: their waveforms, the music repeating where its cue loops.
    for (const m of program.music) {
      if (m.end < t0 || m.start > t1) continue;
      const a = analysis?.music[m.file];
      if (a) wave(ctx, a, m.start, m.srcIn, m.end, m.loop, t0, zoom, w, TOP.music + 3, 38, alpha(C.amber, 0.75));
    }
    for (const e of program.effects) {
      const a = analysis?.effects[e.file], end = e.start + ((e.srcOut ?? a?.duration ?? 0.5) - e.srcIn);
      if (!a || end < t0 || e.start > t1) continue;
      wave(ctx, a, e.start, e.srcIn, end, false, t0, zoom, w, TOP.effects + 3, 26, alpha(C.ok, 0.85));
    }
  }, []);
  const requestDraw = useCallback(() => { if (!frame.current) frame.current = requestAnimationFrame(draw); }, [draw]);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  useEffect(requestDraw, [doc, program, analysis, requestDraw]);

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
    const z = saved.pps ? clampZoom(saved.pps, width, d) : fitZoom(width, d);
    pendingScroll.current = { scroll: saved.t * z, zoom: z };
    setPps(z);
  }, [width]);
  useLayoutEffect(() => {
    // Not before the content has its new width: scrolling a narrower one would stop short and lose the target.
    const pending = pendingScroll.current;
    if (pending && viewport.current && Math.abs(pending.zoom - zoom) < 1e-9) { viewport.current.scrollLeft = pending.scroll; pendingScroll.current = null; }
    requestDraw();
  }, [zoom, width, requestDraw]);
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
    const vp = viewport.current, { zoom, width } = live.current;
    if (!vp || !width) return;
    const z = clampZoom(next, width, d), playheadX = time() * zoom - vp.scrollLeft;
    const x = anchor ?? (playheadX >= 0 && playheadX <= width ? playheadX : width / 2);
    pendingScroll.current = { scroll: scrollFor((vp.scrollLeft + x) / zoom, x, z), zoom: z };
    setPps(z);
    remember();
  }, [d, time, remember]);
  const zoomToSpan = useCallback((start: number, end: number) => {
    const { width } = live.current;
    if (!width) return;
    const z = clampZoom(width * 0.92 / Math.max(end - start, 1 / 30), width, d);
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
      if (e.key === '+' || e.key === '=') zoomTo(zoom * 2);
      else if (e.key === '-' || e.key === '_') zoomTo(zoom / 2);
      else if (e.key === 'z') fitAll();
      else if (e.key === 'Z') { const t = time(), s = program.scenes.find(x => t >= x.start && t < x.end) ?? program.scenes.at(-1); if (s) zoomToSpan(s.start, s.end); }
      else return;
      e.preventDefault();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [zoomTo, zoomToSpan, fitAll, time]);

  // While playing, the view turns the page when the playhead reaches its edge; a seek out of view brings it back.
  useEffect(() => {
    // The first frame only notes where the playhead is: the view the board was left at stays as it was.
    let last: number | null = null;
    follow.current = (t, playing) => {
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
  const timeAt = (e: ReactPointerEvent) => { const vp = viewport.current!; return Math.min(d, Math.max(0, (e.clientX - vp.getBoundingClientRect().left + vp.scrollLeft) / live.current.zoom)); };

  const pct = (t: number) => `${t / d * 100}%`;
  const span = (start: number, end: number): CSSProperties => ({ left: pct(start), width: pct(Math.max(0, end - start)) });
  const unspoken = useMemo(() => voiceSource(doc) === 'narration' ? narrationScript(doc).clips.filter(c => !program.voice.some(v => v.clip === c.id)) : [], [doc, program]);
  const notes = doc.sequence?.notes ?? [];
  const counts: Record<Lane, number | undefined> = { ruler: undefined, scenes: program.scenes.length, beats: doc.scenes.reduce((n, s) => n + beatsOf(s).length + (s.type?.length ?? 0), 0),
    voice: new Set(program.voice.map(v => v.clip)).size, music: program.music.length, effects: program.effects.length, notes: notes.length };

  return <section className="editor-timeline" aria-label={tr('Editor timeline')}>
    <div className="editor-tools">
      <span className="editor-clock" ref={clock} title={tr('Playhead: minutes, seconds and frame')}>0:00:00</span>
      <span className="editor-zoom" role="group" aria-label={tr('Zoom')}>
        <button type="button" className="quiet" aria-label={tr('Zoom out (−)')} title={tr('Zoom out (−)')} onClick={() => zoomTo(zoom / 2)} disabled={zoom <= fit * 1.0001}>−</button>
        <input type="range" min={0} max={1} step={0.001} value={sliderFromZoom(zoom, fit)} aria-label={tr('Timeline zoom')} aria-valuetext={`${Math.round(zoom)} px a second`}
          onChange={e => zoomTo(zoomFromSlider(Number(e.target.value), fit))} />
        <button type="button" className="quiet" aria-label={tr('Zoom in (+)')} title={tr('Zoom in (+)')} onClick={() => zoomTo(zoom * 2)} disabled={zoom >= Math.max(maxZoom(), fit) * 0.9999}>+</button>
      </span>
      <button type="button" className="quiet" onClick={fitAll} title={tr('Fit the whole video (Z)')}>{tr('Fit')}</button>
      <button type="button" className="quiet" onClick={() => { const s = program.scenes[index]; if (s) zoomToSpan(s.start, s.end); }} title={tr('Zoom to the scene at the playhead (⇧Z)')}>{tr('Scene')}</button>
      <span className="hint editor-scale">{zoom >= 600 ? `${tr('1 frame')} = ${Math.round(zoom / 30)} px` : `${tr('1 s')} = ${zoom >= 10 ? Math.round(zoom) : zoom.toFixed(1)} px`}</span>
      <span className="hint editor-keys">{tr('⌘-scroll or pinch to zoom · ← → frames · ↑ ↓ cuts')}</span>
    </div>
    <div className="editor-stage" style={{ '--names': `${NAMES}px` } as CSSProperties}>
      <div className="editor-names" aria-hidden="true">
        {LANES.map(l => <div key={l.id} style={{ height: l.height, marginBottom: GAP }}>{l.label && <>{tr(l.label)}<small>{counts[l.id]}</small></>}</div>)}
      </div>
      <canvas ref={canvas} className="editor-canvas" aria-hidden="true" />
      <div className="editor-viewport" ref={viewport} tabIndex={0} aria-label={tr('Timeline: click or drag to move the playhead')} onScroll={() => { requestDraw(); remember(); }}>
        <div className="editor-content" style={{ width: d * zoom, height: HEIGHT }} data-duration={d}
          onPointerDown={e => { if (e.button !== 0) return; e.currentTarget.setPointerCapture(e.pointerId); onSeek(timeAt(e)); }}
          onPointerMove={e => { if (e.currentTarget.hasPointerCapture(e.pointerId)) onSeek(timeAt(e)); }}>
          <div className="editor-row" style={{ top: TOP.scenes, height: 30 }}>
            {program.scenes.map((s, i) => { const scene = doc.scenes[i]; return <div key={s.scene} className={`editor-item scene${i === index ? ' on' : ''}`} style={{ ...span(s.start, s.end), '--cat': doc.categories[scene.category]?.color } as CSSProperties}
              title={`${pad2(i + 1)} ${scene.title} · ${timecodeTenths(s.start)}–${timecodeTenths(s.end)} · ${(s.end - s.start).toFixed(2)} s (${tr('double-click to zoom to it')})`} onDoubleClick={() => zoomToSpan(s.start, s.end)}>
              <span className="editor-label"><span className="n">{pad2(i + 1)}</span> {scene.short || scene.title}</span>
            </div>; })}
          </div>
          <div className="editor-row" style={{ top: TOP.beats, height: 20 }}>
            {doc.scenes.flatMap(s => [
              ...beatsOf(s).map((c, k) => <i key={`${s.id}-b${k}`} className={`editor-cue beat${c[2] ? ' anchored' : ''}`} style={{ left: pct(s.start + c[0]) }} title={`${timecodeTenths(s.start + c[0])} · ${c[1]}${c[2] ? ` · ${tr('lands with its sentence')}` : ''}`} />),
              ...(s.type ?? []).map((c, k) => <i key={`${s.id}-t${k}`} className="editor-cue type" style={{ left: pct(s.start + c[0]) }} title={`${timecodeTenths(s.start + c[0])} · ${tr('On screen')}: ${c[1]}`} />),
            ])}
          </div>
          <div className="editor-row" style={{ top: TOP.voice, height: 78 }}>
            {program.voice.map(v => <div key={`${v.clip}:${v.srcIn}`} className="editor-item clip" style={span(v.start, v.start + v.srcOut - v.srcIn)}
              title={`${v.clip.split('__').pop()} · ${timecodeTenths(v.start)} · ${(v.srcOut - v.srcIn).toFixed(2)} s`} />)}
            {unspoken.map(c => <div key={c.id} className="editor-item clip unspoken" style={span(c.start, c.start + (c.slot ?? 1))} title={`${tr('Not spoken for this cut yet')}: ${c.text}`} />)}
            {!program.voice.length && !unspoken.length && <span className="editor-lane-empty">{tr('No voice-over that matches the cut yet. Generate it in Voice-over.')}</span>}
          </div>
          <div className="editor-row" style={{ top: TOP.music, height: 44 }}>
            {program.music.length ? program.music.map(m => <div key={m.cue} className="editor-item cue" style={span(m.start, m.end)} title={`${m.file}${m.loop ? ` · ${tr('loops')}` : ''}`}>
              <span className="editor-label">{m.file.split('/').pop()}{m.loop ? ' ↻' : ''}</span></div>)
              : <span className="editor-lane-empty">{tr('No music yet. Add it in Sound.')}</span>}
          </div>
          <div className="editor-row" style={{ top: TOP.effects, height: 32 }}>
            {program.effects.length ? program.effects.map(e => <i key={e.id} className="editor-cue effect" style={{ left: pct(e.start) }} title={`${e.id} · ${timecodeTenths(e.start)}`} />)
              : <span className="editor-lane-empty">{tr('No sound effects made yet.')}</span>}
          </div>
          <div className="editor-row" style={{ top: TOP.notes, height: 22 }}>
            {notes.map(n => <div key={n.id} className={`editor-item note${n.done ? ' done' : ''}`} style={span(n.start, Math.max(n.end, n.start + 0.05))} title={`${tr('Note')} ${n.n}: ${n.text}`}>
              <span className="editor-label">{tr('Note')} {n.n}</span></div>)}
          </div>
          <div className="editor-playhead" ref={playhead} aria-hidden="true" />
        </div>
      </div>
    </div>
  </section>;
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
