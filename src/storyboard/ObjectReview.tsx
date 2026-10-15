// A canvas look's scenes as a player, for its objects (canvas-objects.ts). The scene plays and is measured in the same
// pass (draw-trace.ts), so every library object it calls is a box that follows it, and a ◆ on the timeline marks where
// each first shows whole. The candidates a model named are boxes too: the creator approves one, discards it, or moves
// or resizes its box, which snaps to the drawing call that fits it best; no model is asked.
import { useEffect, useMemo, useRef, useState } from 'react';
import { tr } from '../i18n/index.ts';
import { useAssetImages } from './asset-images.ts';
import { objectsApi } from './api.ts';
import { objectsIn, type Bounds, type Candidate, type CandidatePatch, type CanvasObject, type ObjectReview as Review } from './canvas-objects.ts';
import { DRAWS_NOTHING, appearances, boxOfName, drawTraced, lineSpan, measureCandidates, partSpan, partsOf, sampleTimes, snapTo, targetsOf, traceFrame, unionBox, type Appearance, type Box, type Span, type Target } from './draw-trace.ts';
import { ObjectReviser, SoloPreview } from './ObjectEdit.tsx';
import { SKETCH_FONTS } from './sketches/index.ts';
import { compileThumbnail } from './thumbnail.ts';
import { durationOf, pad2, type Look2D, type StoryboardDoc } from './types.ts';

type Mode = 'move' | 'nw' | 'ne' | 'sw' | 'se';
interface Drag { id: string; mode: Mode; x: number; y: number; from: Box; box: Box }
const MIN = .02;
/** Free view: how much of the scene beyond each edge of the frame is drawn, as a fraction of the frame. */
const M = .5;
/** The free view: zoom, and where the drawn area's top left is, as fractions of the view. Fit shows the frame filling it. */
interface View { z: number; x: number; y: number }
const FIT: View = { z: 1 + 2 * M, x: -M, y: -M };
const zoomed = (v: View, k: number, fx: number, fy: number): View => {
  const z = Math.min(16, Math.max(1, v.z * k)), r = z / v.z;
  return { z, x: fx - (fx - v.x) * r, y: fy - (fy - v.y) * r };
};

/** Fonts the frames use, loaded before anything is drawn or measured on them. */
const fontsReady = () => Promise.all(SKETCH_FONTS.map(f => document.fonts.load(f))).catch(() => undefined);

/** The box a drag leaves: moved, or with one corner moved; kept inside what is drawn (the frame, and beyond it in free view). */
function dragged(d: Drag, dx: number, dy: number, m: number): Box {
  const [x, y, w, h] = d.from;
  let x0 = x, y0 = y, x1 = x + w, y1 = y + h;
  if (d.mode === 'move') { x0 = Math.min(1 + m - w, Math.max(-m, x + dx)); y0 = Math.min(1 + m - h, Math.max(-m, y + dy)); return [x0, y0, w, h]; }
  if (d.mode === 'nw' || d.mode === 'sw') x0 += dx; else x1 += dx;
  if (d.mode === 'nw' || d.mode === 'ne') y0 += dy; else y1 += dy;
  const lo = (a: number, b: number) => Math.max(-m, Math.min(a, b)), hi = (a: number, b: number) => Math.min(1 + m, Math.max(a, b));
  const ax = lo(x0, x1), bx = Math.max(hi(x0, x1), ax + MIN), ay = lo(y0, y1), by = Math.max(hi(y0, y1), ay + MIN);
  return [ax, ay, bx - ax, by - ay];
}

const where = (c: Pick<Candidate, 'at' | 'also'>) => partsOf({ id: '', ...c }).map(p => p.fn ? `${p.fn}()` : `${tr('lines')} ${p.lines![0]}–${p.lines![1]}`).join(' + ');
const clock = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
/** Where in the scene a library object first shows whole, for the timeline: computed once per scene as drawn. */
const appeared = new Map<string, Record<string, Appearance>>();

export function ObjectReview({ doc, look, review, onReview, locked, library, onReplace, onLibrary }: {
  doc: StoryboardDoc; look: Look2D; review: Review; onReview(r: Review): void; locked: boolean;
  /** The library's objects, for revising one; a revision kept replaces the board, and the library is read again. */
  library: CanvasObject[]; onReplace(doc: StoryboardDoc): void; onLibrary(): void;
}) {
  const gen = useAssetImages(doc);
  // The look's library objects (in its style) and the scenes that call them: they are reviewed on the frame too.
  const board = useMemo(() => objectsIn(look.style), [look.style]);
  const callsIn = (code: string) => board.filter(o => new RegExp(`(^|[^\\w.$])${o.name}\\s*\\(`).test(code));
  const scenes = doc.scenes.map(s => s.id).filter(id => look.scenes[id]?.code.trim()
    && ((review.scenes.includes(id) && review.candidates.some(c => c.scene === id)) || callsIn(look.scenes[id].code).length));
  const [sceneId, setSceneId] = useState(scenes[0] ?? '');
  const shown = scenes.includes(sceneId) ? sceneId : scenes[0] ?? '';
  const scene = doc.scenes.find(s => s.id === shown), code = look.scenes[shown]?.code ?? '', d = scene ? durationOf(scene) : 1;
  /** The library objects this scene calls. */
  const libHere = useMemo(() => callsIn(code), [board, code]);
  // The player: the time in the scene, and whether it plays.
  const [time, setTime] = useState(0), [playing, setPlaying] = useState(false);
  const t = Math.min(time, d);
  const [fontsOk, setFontsOk] = useState(false);
  /** Where each library object (by name) and each candidate (by id) is at this moment, from the frame as drawn. */
  const [libBoxes, setLibBoxes] = useState<Record<string, Box>>({});
  const [candBoxes, setCandBoxes] = useState<Record<string, Box>>({});
  const [apps, setApps] = useState<Record<string, Appearance> | null>(null);
  const [selected, setSelected] = useState('');
  /** The library object being edited: the grid gives way to it. */
  const [editing, setEditing] = useState('');
  /** Others picked with shift or ⌘ beside the one selected, to merge into it. */
  const [picked, setPicked] = useState<string[]>([]);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [showCalls, setShowCalls] = useState(false);
  /** What is taken out of the frame: the scene is drawn with its code muted, to see what is under it. */
  const [hidden, setHidden] = useState<string[]>([]);
  const toggleHidden = (id: string) => setHidden(h => h.includes(id) ? h.filter(x => x !== id) : [...h, id]);
  const [calls, setCalls] = useState<{ name: string; box: Box }[]>([]);
  const [note, setNote] = useState(''), [error, setError] = useState('');
  /** Free view: the scene beyond the frame drawn too, zoomed and moved about, for what a camera carries partly out of it. */
  const [free, setFree] = useState(false);
  const [view, setView] = useState<View>(FIT);
  const pan = useRef<{ x: number; y: number; v: View; moved: boolean } | null>(null), pointers = useRef(new Map<number, { x: number; y: number }>());
  const cam = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), measuring = useRef(new Set<string>());
  const stale = (id: string) => review.candidates.some(c => c.scene === id) && look.scenes[id]?.at !== review.sceneAt[id];
  /** Candidates whose code never paints in the scene: not on the frame, so left out of the list unless asked for. */
  const [showUndrawn, setShowUndrawn] = useState(false);
  const undrawn = review.candidates.filter(c => c.scene === shown && c.problem === DRAWS_NOTHING);
  const mine = review.candidates.filter(c => c.scene === shown && (showUndrawn || c.problem !== DRAWS_NOTHING));
  const chosen = mine.find(c => c.id === selected);

  useEffect(() => { let alive = true; fontsReady().then(() => alive && setFontsOk(true)); return () => { alive = false; }; }, []);
  // Another scene: from its start, nothing selected or hidden.
  useEffect(() => { setTime(0); setPlaying(false); setSelected(''); setEditing(''); setHidden([]); setNote(''); }, [shown]);

  const save = async (patches: CandidatePatch[]) => {
    setError('');
    try { onReview(await objectsApi.patchReview(doc.id, look.id, patches)); } catch (e) { setError((e as Error).message); }
  };

  // The page measures: each candidate not measured yet is looked for on the scene, at a few moments, to tell one that
  // never draws from one that does.
  useEffect(() => {
    (async () => {
      for (const id of scenes) {
        const todo = review.candidates.filter(c => c.scene === id && !c.bounds && !c.problem);
        if (!todo.length || stale(id) || measuring.current.has(id)) continue;
        measuring.current.add(id);
        try {
          await fontsReady();
          const dur = durationOf(doc.scenes.find(s => s.id === id)!);
          const got = measureCandidates(look.style, look.scenes[id].code, dur, todo.map(c => ({ id: c.id, at: c.at, also: c.also })), sampleTimes(dur));
          onReview(await objectsApi.patchReview(doc.id, look.id, todo.map(c => ({ id: c.id, bounds: got[c.id].bounds as Record<string, Bounds>, ...(got[c.id].problem && { problem: got[c.id].problem }) }))));
        } catch (e) { setError((e as Error).message); }
        finally { measuring.current.delete(id); }
      }
    })();
  }, [review, look.style]);

  // Playing: the time runs with the clock, and stops at the scene's end.
  useEffect(() => {
    if (!playing) return;
    let f = 0, last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setTime(x => { const n = Math.min(d, x + dt); if (n >= d) setPlaying(false); return n; });
      f = requestAnimationFrame(tick);
    };
    f = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(f);
  }, [playing, d]);

  // What is measured as the frame is drawn: each library object, and each piece of each candidate's code.
  const marks = useMemo(() => {
    const ts: Target[] = libHere.map(o => ({ id: o.name, fn: o.name }));
    for (const c of mine) for (const x of targetsOf(c)) if (!ts.some(y => y.id === x.id)) ts.push(x);
    return ts;
  }, [libHere, mine.map(c => c.id + JSON.stringify([c.at, c.also])).join()]);
  const hideNames = useMemo(() => new Set([
    ...libHere.filter(o => hidden.includes(`lib:${o.name}`)).map(o => o.name),
    ...mine.filter(c => hidden.includes(c.id)).flatMap(c => targetsOf(c).map(x => x.id)),
  ]), [hidden, marks]);

  // The scene at this moment, drawn and measured in one pass: the boxes follow it as it plays.
  useEffect(() => {
    const cv = canvas.current, c = cv?.getContext('2d');
    if (!fontsOk || !cv || !c || !shown) return;
    // In free view the canvas is the frame and as much again beyond each edge, the frame in its middle.
    const k = free ? 1 + 2 * M : 1;
    if (cv.width !== 1600 * k) { cv.width = 1600 * k; cv.height = 900 * k; }
    c.clearRect(0, 0, cv.width, cv.height);
    c.save();
    if (free) c.translate(1600 * M, 900 * M);
    const view = { area: { x: free ? 1600 * M : 0, y: free ? 900 * M : 0, w: 1600, h: 900 }, hide: hideNames };
    let spans: Span[] | null = null;
    try {
      spans = drawTraced(c, look.style, code, t, d, marks, view)
        // Lines that cannot be marked: functions only.
        ?? drawTraced(c, look.style, code, t, d, marks.filter(m => m.fn), view);
      if (!spans) { compileThumbnail(look.style, code)?.frame(c, t, d); spans = []; }
    } catch (e) { setNote((e as Error).message); spans = []; }
    c.restore();
    if (free) { c.save(); c.setLineDash([16, 10]); c.lineWidth = 4; c.strokeStyle = '#52D4E4'; c.strokeRect(1600 * M, 900 * M, 1600, 900); c.restore(); }
    const lib: Record<string, Box> = {}, cand: Record<string, Box> = {};
    for (const o of libHere) { const b = boxOfName(spans, o.name); if (b) lib[o.name] = b; }
    for (const m of mine) {
      const b = partsOf(m).map((p, i) => boxOfName(spans!, p.fn ?? partSpan(m.id, i))).reduce<Box | null>((u, x) => x ? unionBox(u, x) : u, null);
      if (b) cand[m.id] = b;
    }
    setLibBoxes(lib); setCandBoxes(cand);
  }, [fontsOk, look.style, code, shown, t, d, gen, free, marks, hideNames]);

  // Where each library object first shows whole: frames through the scene, a few at a time so the page stays live.
  useEffect(() => {
    const names = libHere.map(o => o.name), key = `${look.style.length}:${names.join()}:${code}`;
    if (!fontsOk || !names.length) { setApps(null); return; }
    const done = appeared.get(key);
    if (done) { setApps(done); return; }
    setApps(null);
    const run = appearances(look.style, code, d, names);
    let timer = 0, alive = true;
    const slice = () => {
      if (!alive) return;
      for (let k = 0; k < 6; k++) {
        const r = run.next();
        if (r.done) { appeared.set(key, r.value); setApps(r.value); return; }
      }
      timer = window.setTimeout(slice, 0);
    };
    slice();
    return () => { alive = false; clearTimeout(timer); };
  }, [fontsOk, look.style, code, d, libHere]);

  // Free view: the wheel, and a trackpad's pinch (a wheel with ctrl), zoom about the pointer. Not passive, to keep the page still.
  useEffect(() => {
    const el = frame.current;
    if (!el || !free) return;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      setView(v => zoomed(v, Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .002)), (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height));
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, [free]);

  // Every drawing call there is at that moment, as a box to snap to.
  useEffect(() => {
    if ((!showCalls && !drag) || playing) return;
    try {
      const { spans } = traceFrame(look.style, code, t, d);
      setCalls([...new Set(spans.map(s => s.name))].map(name => ({ name, box: boxOfName(spans, name)! })));
    } catch { setCalls([]); }
  }, [showCalls, !!drag, look.style, code, t, d, playing]);

  const seek = (to: number) => { setPlaying(false); setTime(Math.max(0, Math.min(d, to))); };
  /** When a library object first shows whole (or first shows at all). */
  const shows = (name: string) => { const a = apps?.[name]; return a ? a.full ?? a.first : undefined; };
  const pickLib = (name: string, jump = true) => {
    setSelected(`lib:${name}`); setPicked([]); setNote('');
    const at = shows(name);
    if (jump && at !== undefined) seek(at);
  };
  const boxAt = (c: Candidate): Box | undefined => drag?.id === c.id ? drag.box : candBoxes[c.id];
  const select = (c: Candidate, add = false) => {
    if (add && selected && selected !== c.id) { setPicked(p => p.includes(c.id) ? p.filter(x => x !== c.id) : [...p, c.id]); return; }
    setSelected(c.id); setPicked([]); setNote('');
    if (c.scene !== shown) setSceneId(c.scene);
    // Not on the frame now: to a moment it was measured on.
    const k = Object.keys(c.bounds ?? {});
    if (!candBoxes[c.id] && k.length) seek(Number(k[0]));
  };

  const begin = (e: React.PointerEvent, c: Candidate, mode: Mode) => {
    e.stopPropagation();
    if (e.shiftKey || e.metaKey || e.ctrlKey) { select(c, true); return; }
    select(c);
    const box = candBoxes[c.id];
    if (locked || !box || stale(c.scene)) return;
    setPlaying(false);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDrag({ id: c.id, mode, x: e.clientX, y: e.clientY, from: box, box });
  };
  const move = (e: React.PointerEvent) => {
    if (drag && cam.current) {
      // The frame as it is on screen, zoomed or not: a pixel moved is that much of it.
      const r = cam.current.getBoundingClientRect();
      setDrag({ ...drag, box: dragged(drag, (e.clientX - drag.x) / r.width, (e.clientY - drag.y) / r.height, free ? M : 0) });
      return;
    }
    if (!free || !frame.current || !pointers.current.has(e.pointerId)) return;
    const r = frame.current.getBoundingClientRect(), before = [...pointers.current.values()];
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const now = [...pointers.current.values()];
    if (now.length === 2) {
      // Two fingers: pinch about their middle, and move with it.
      const gap = (p: { x: number; y: number }[]) => Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) || 1;
      const mid = (p: { x: number; y: number }[]) => [(p[0].x + p[1].x) / 2, (p[0].y + p[1].y) / 2];
      const [ax, ay] = mid(before), [bx, by] = mid(now);
      setView(v => { const z = zoomed(v, gap(now) / gap(before), (bx - r.left) / r.width, (by - r.top) / r.height); return { ...z, x: z.x + (bx - ax) / r.width, y: z.y + (by - ay) / r.height }; });
      if (pan.current) pan.current.moved = true;
      return;
    }
    const p = pan.current;
    if (!p) return;
    const dx = (e.clientX - p.x) / r.width, dy = (e.clientY - p.y) / r.height;
    if (Math.abs(dx) + Math.abs(dy) > .004) p.moved = true;
    setView({ ...p.v, x: p.v.x + dx, y: p.v.y + dy });
  };
  // On the ground: in free view, a drag moves the view; a click that does not move lets go of the selection.
  const press = (e: React.PointerEvent) => {
    if (!free) { setSelected(''); setNote(''); return; }
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    pan.current = { x: e.clientX, y: e.clientY, v: view, moved: false };
  };
  const release = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    const p = pan.current;
    if (p && !pointers.current.size) { pan.current = null; if (!p.moved) { setSelected(''); setNote(''); } }
    else if (p && pointers.current.size === 1) { const [q] = [...pointers.current.values()]; pan.current = { x: q.x, y: q.y, v: view, moved: true }; }
    end();
  };
  // Let go: the box snaps to the drawing call that fits it, or goes back.
  const end = () => {
    const dr = drag, c = review.candidates.find(x => x.id === dr?.id);
    setDrag(null);
    if (!dr || !c || dr.box.every((v, i) => Math.abs(v - dr.from[i]) < .004)) return;
    const own = lineSpan(c.id);
    let spans: Span[] = [];
    try { spans = traceFrame(look.style, code, t, d, c.at.lines ? [{ id: own, lines: c.at.lines }] : []).spans; }
    catch { try { spans = traceFrame(look.style, code, t, d).spans; } catch { /* nothing to snap to */ } }
    // Not onto a library object: what calls one is done already.
    const hit = snapTo(dr.box, spans.filter(s => (!s.name.startsWith('lines:') || s.name === own) && !board.some(o => o.name === s.name)));
    if (!hit) { setNote(tr('No drawing call fits there: the box went back.')); return; }
    if (hit.name === own || hit.name === c.at.fn) { setNote(tr('It stays {name}.', { name: where(c) })); return; }
    setNote(tr('{name} now draws with {fn}().', { name: c.name, fn: hit.name }));
    save([{ id: c.id, at: { fn: hit.name }, bounds: {} }]);
  };

  const counts = { approved: review.candidates.filter(c => c.status === 'approved').length, proposed: review.candidates.filter(c => c.status === 'proposed').length, discarded: review.candidates.filter(c => c.status === 'discarded').length };
  const merge = async () => {
    const into = review.candidates.find(c => c.id === selected);
    if (!into || !picked.length) return;
    setError('');
    try {
      onReview(await objectsApi.mergeCandidates(doc.id, look.id, into.id, picked));
      setNote(tr('Merged into {name}.', { name: into.name })); setPicked([]);
    } catch (e) { setError((e as Error).message); }
  };
  const set = (c: Candidate, status: Candidate['status']) => save([{ id: c.id, status: c.status === status ? 'proposed' : status }]);

  if (!scenes.length) return <p className="hint">{tr('No object worth lifting out was found in those scenes.')}</p>;
  const chosenLib = selected.startsWith('lib:') ? libHere.find(o => `lib:${o.name}` === selected) : undefined;
  const editingObj = libHere.find(o => o.name === editing);
  return <div className="object-review">
    <div className="object-review-bar">
      <div className="review-tabs" role="tablist" aria-label={tr('Scene')}>
        {scenes.map(id => <button key={id} type="button" role="tab" aria-selected={id === shown} className={id === shown ? 'on' : ''} onClick={() => setSceneId(id)}>
          SC {pad2(doc.scenes.findIndex(s => s.id === id) + 1)} · {review.candidates.filter(c => c.scene === id && c.problem !== DRAWS_NOTHING).length}{callsIn(look.scenes[id].code).length ? ` · ◆${callsIn(look.scenes[id].code).length}` : ''}</button>)}
      </div>
      <span className="review-tabs" role="group" aria-label={tr('View')}>
        <button type="button" className={free ? 'on' : ''} aria-pressed={free} title={tr('Draw beyond the frame too, and zoom and move about: for a thing the camera carries partly out of it')} onClick={() => { setFree(!free); setView(FIT); }}>{tr('Free view')}</button>
        {free && <>
          <button type="button" aria-label={tr('Zoom out')} onClick={() => setView(v => zoomed(v, 1 / 1.4, .5, .5))}>−</button>
          <button type="button" aria-label={tr('Zoom in')} onClick={() => setView(v => zoomed(v, 1.4, .5, .5))}>+</button>
          <button type="button" onClick={() => setView(FIT)}>{tr('Fit frame')}</button>
          <button type="button" onClick={() => setView({ z: 1, x: 0, y: 0 })}>{tr('All')}</button>
        </>}
      </span>
      {!!picked.length && chosen && <button type="button" className="go" disabled={locked} onClick={merge}
        title={tr('In the same scene they become one object drawn by all their code; in another scene the others take its name')}>{tr('Merge {n} into {name}', { n: picked.length + 1, name: chosen.name })}</button>}
      {!!hidden.length && <button type="button" className="quiet" onClick={() => setHidden([])}>{tr('Show all ({n} hidden)', { n: hidden.length })}</button>}
      <label className="check"><input type="checkbox" checked={showCalls} onChange={e => setShowCalls(e.target.checked)} />{tr('Show drawing calls')}</label>
    </div>

    {stale(shown) && <p className="run-line error">{tr('This scene was drawn again after it was read: its boxes and lines may no longer fit. Name its objects again.')}</p>}
    <div className="review-main">
    <div className="review-stage">
    <div className="review-fitbox">
    <div className={`review-frame${free ? ' free' : ''}`} ref={frame} tabIndex={0} onKeyDown={e => { if ((e.key === 'h' || e.key === 'H') && selected) toggleHidden(selected); }}
      onPointerMove={move} onPointerUp={release} onPointerCancel={e => { pointers.current.delete(e.pointerId); pan.current = null; setDrag(null); }} onPointerDown={press}>
      <div className="review-world" style={free ? { transform: `translate(${view.x * 100}%, ${view.y * 100}%) scale(${view.z})`, ['--z' as string]: view.z } : undefined}>
      <canvas ref={canvas} width={1600} height={900} aria-label={tr('The scene at {t}s', { t: t.toFixed(1) })} />
      <div className="review-cam" ref={cam} style={free ? { left: `${M / (1 + 2 * M) * 100}%`, top: `${M / (1 + 2 * M) * 100}%`, width: `${100 / (1 + 2 * M)}%`, height: `${100 / (1 + 2 * M)}%` } : undefined}>
      {(showCalls || drag) && calls.map(k => <div key={k.name} className="review-call" style={pos(k.box)}><span>{k.name}</span></div>)}
      {mine.map(c => {
        const b = boxAt(c);
        if (!b) return null;
        const on = c.id === selected;
        return <div key={c.id} className={`review-box ${c.status}${on ? ' selected' : ''}${picked.includes(c.id) ? ' picked' : ''}${hidden.includes(c.id) ? ' hidden' : ''}`} style={{ ...pos(b), zIndex: on ? 200 : 100 - Math.round(b[2] * b[3] * 100) }} title={`${c.name} · ${where(c)}`}
          onPointerDown={e => begin(e, c, 'move')}>
          <span className="review-tag">{c.name}</span>
          {on && !locked && (['nw', 'ne', 'sw', 'se'] as Mode[]).map(m => <i key={m} className={`handle ${m}`} onPointerDown={e => begin(e, c, m)} />)}
        </div>;
      })}
      {libHere.map(o => {
        const b = libBoxes[o.name], key = `lib:${o.name}`;
        if (!b) return null;
        return <div key={key} className={`review-box lib${selected === key ? ' selected' : ''}${hidden.includes(key) ? ' hidden' : ''}`} style={{ ...pos(b), zIndex: selected === key ? 200 : 100 - Math.round(b[2] * b[3] * 100) }}
          title={`${o.params}: ${o.means}`} onPointerDown={e => { e.stopPropagation(); pickLib(o.name, false); }}>
          <span className="review-tag">◆ {o.name}</span>
        </div>;
      })}
      </div>
      </div>
    </div>
    </div>
    <Timeline d={d} t={t} playing={playing} onPlay={() => { if (t >= d - .01) setTime(0); setPlaying(!playing); }} onSeek={seek}
      marks={libHere.flatMap(o => { const at = shows(o.name); return at === undefined ? [] : [{ name: o.name, at, on: selected === `lib:${o.name}` }]; })}
      onMark={name => pickLib(name)} scanning={!!libHere.length && !apps} />
    <p className="hint review-note" aria-live="polite">{note || (chosenLib ? `◆ ${chosenLib.name}: ${tr('a library object the scene calls. H hides it from the frame.')}` : chosen ? `${chosen.name}: ${where(chosen)}. ${tr('Drag or resize the box: it snaps to the drawing call that fits it. H hides it from the frame; shift-click others to merge them into it.')}` : tr('Click a box to select it; drag or resize it and it snaps to the drawing call that fits.'))}{free ? ` ${tr('Scroll or pinch to zoom; drag empty space to move about.')}` : ''}</p>
    </div>
    <div className="review-side">
    {editingObj ? <ObjectEditor key={editingObj.name} doc={doc} look={look} code={code} d={d} name={editingObj.name} params={editingObj.params} means={editingObj.means}
      appearance={apps?.[editingObj.name]} library={library} onReplace={x => { onReplace(x); onLibrary(); }} onBack={() => setEditing('')} /> : <>
    <ul className="review-list">
      {!!libHere.length && <li className="review-group">{tr('Library objects in this scene')}</li>}
      {!!libHere.length && <li className="lib-grid">{libHere.map(o => { const key = `lib:${o.name}`, at = shows(o.name); return <div key={key} role="button" tabIndex={0}
        className={`lib-card${selected === key ? ' selected' : ''}${hidden.includes(key) ? ' hidden' : ''}`} title={`${o.params}: ${o.means}`}
        onClick={() => pickLib(o.name)} onKeyDown={e => { if (e.key === 'Enter') pickLib(o.name); }}>
        {at === undefined ? <div className="object-solo"><canvas width={16} height={9} /></div> : <SoloPreview style={look.style} code={code} d={d} name={o.name} from={at} to={at} still />}
        <span className="lib-card-name mono">◆ {o.name}</span>
        <span className="lib-card-at mono">{at === undefined ? (apps ? tr('not whole on screen') : '…') : clock(at)}</span>
        <span className="lib-card-tools">
          <button type="button" className="icon" aria-pressed={hidden.includes(key)} title={hidden.includes(key) ? tr('Show it on the frame') : tr('Draw the scene without it, to see what is under it')} aria-label={hidden.includes(key) ? tr('Show') : tr('Hide')}
            onClick={e => { e.stopPropagation(); toggleHidden(key); }}>
            <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M1.5 8s2.4-4.5 6.5-4.5S14.5 8 14.5 8 12.1 12.5 8 12.5 1.5 8 1.5 8Z" /><circle cx="8" cy="8" r="2" />{hidden.includes(key) && <path d="m2.5 13.5 11-11" />}</svg>
          </button>
          <button type="button" className="icon" title={tr('Edit {name}', { name: o.name })} aria-label={tr('Edit {name}', { name: o.name })} onClick={e => { e.stopPropagation(); setPlaying(false); setSelected(key); setEditing(o.name); }}>
            <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"><path d="M10.5 2.5l3 3-8 8H2.5v-3z" /></svg>
          </button>
        </span>
      </div>; })}</li>}
      {!!libHere.length && !!mine.length && <li className="review-group">{tr('Candidates')}</li>}
      {mine.map(c => <li key={c.id} className={`review-row ${c.status}${c.id === selected ? ' selected' : ''}${picked.includes(c.id) ? ' picked' : ''}`} onClick={e => select(c, e.shiftKey || e.metaKey || e.ctrlKey)}>
        <span className="review-status">
          <button type="button" className={c.status === 'approved' ? 'go' : 'quiet'} aria-pressed={c.status === 'approved'} disabled={locked} onClick={e => { e.stopPropagation(); set(c, 'approved'); }}>{tr('Approve')}</button>
          <button type="button" className="quiet" aria-pressed={hidden.includes(c.id)} title={tr('Draw the scene without it, to see what is under it')} onClick={e => { e.stopPropagation(); toggleHidden(c.id); if (c.scene !== shown) setSceneId(c.scene); }}>{hidden.includes(c.id) ? tr('Show') : tr('Hide')}</button>
          <button type="button" className="quiet" aria-pressed={c.status === 'discarded'} disabled={locked} onClick={e => { e.stopPropagation(); set(c, 'discarded'); }}>{c.status === 'discarded' ? tr('Discarded') : tr('Discard')}</button>
        </span>
        <span className="review-what">
          <strong className="mono">{c.name}</strong>
          <span className="hint">{c.means}</span>
          <span className="hint mono">SC {pad2(doc.scenes.findIndex(s => s.id === c.scene) + 1)} · {where(c)}{c.reuse ? ` · ${tr('is the library object')} ${c.reuse}` : ''}</span>
          {c.problem && <span className="hint warn">{tr('Not on the frame')}: {c.problem}</span>}
          {!c.problem && !c.bounds && <span className="hint">{tr('Measuring where it draws…')}</span>}
        </span>
      </li>)}
    </ul>
    </>}
    <div className="review-side-foot">
      {!!undrawn.length && <button type="button" className="link" aria-pressed={showUndrawn} onClick={() => setShowUndrawn(!showUndrawn)}
        title={tr('Named by the model, but their code draws nothing in this scene')}>{showUndrawn ? tr('Hide the {n} never drawn here', { n: undrawn.length }) : tr('{n} never drawn here', { n: undrawn.length })}</button>}
      <p className="hint">{counts.approved} {tr('approved')} · {counts.proposed} {tr('not reviewed')} · {counts.discarded} {tr('discarded')}</p>
      <button type="button" className="quiet" disabled={locked} title={tr('Run the scenes again to find where each candidate draws')} onClick={() => save(review.candidates.map(c => ({ id: c.id, bounds: {}, problem: null })))}>{tr('Measure again')}</button>
      {error && <p className="error" role="alert">{error}</p>}
    </div>
    </div>
    </div>
  </div>;
}

/** A box as CSS: fractions of the frame as percentages. */
const pos = ([x, y, w, h]: Box) => ({ left: `${x * 100}%`, top: `${y * 100}%`, width: `${w * 100}%`, height: `${h * 100}%` });

/** The scene's player: play, the time, a scrubber, and a ◆ where each library object first shows whole, stacked where several do at once. */
function Timeline({ d, t, playing, onPlay, onSeek, marks, onMark, scanning }: { d: number; t: number; playing: boolean; onPlay(): void; onSeek(t: number): void; marks: { name: string; at: number; on: boolean }[]; onMark(name: string): void; scanning: boolean }) {
  // Marks close in time (under a sixtieth of the scene, a quarter second at least) stack, one above another.
  const near = Math.max(.25, d / 60), sorted = [...marks].sort((a, b) => a.at - b.at), rows: number[] = [];
  let start = -Infinity, row = 0;
  for (const m of sorted) { if (m.at - start > near) { start = m.at; row = 0; } else row++; rows.push(row); }
  const tall = Math.max(0, ...rows) + 1;
  return <div className="controls review-controls">
    <button className="primary" aria-label={playing ? tr('Pause') : tr('Play')} onClick={onPlay}>
      <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" fill="currentColor">{playing ? <path d="M3 2h3v10H3zM8 2h3v10H8z" /> : <path d="M3 1.5v11l9-5.5z" />}</svg>
    </button>
    <span className="tc">{clock(t)} / {clock(d)}</span>
    <div className="scene-scrub review-scrub" style={{ paddingTop: marks.length ? tall * 14 : 0 }}>
      <input type="range" min={0} max={d} step={0.01} value={t} aria-label={tr('Time in this scene')} onChange={e => onSeek(Number(e.target.value))} />
      {sorted.map((m, k) => <button key={m.name} type="button" className={`review-mark${m.on ? ' on' : ''}`} style={{ left: `${(m.at / d) * 100}%`, bottom: 24 + rows[k] * 14 }}
        title={`◆ ${m.name} · ${clock(m.at)}`} aria-label={`${m.name} ${tr('first shows whole at')} ${clock(m.at)}`} onClick={() => onMark(m.name)}>◆</button>)}
    </div>
    {scanning && <span className="hint">{tr('Finding where each object shows…')}</span>}
  </div>;
}

/** One library object of the scene, larger: as the scene draws it, animated, and revised from a note. */
function ObjectEditor({ doc, look, code, d, name, params, means, appearance, library, onReplace, onBack }: {
  doc: StoryboardDoc; look: Look2D; code: string; d: number; name: string; params: string; means: string; appearance?: Appearance;
  library: CanvasObject[]; onReplace(doc: StoryboardDoc): void; onBack(): void;
}) {
  const object = library.find(o => o.name === name), onBoard = library.filter(o => look.objects?.includes(o.name));
  const from = appearance?.first ?? 0, to = appearance ? Math.min(appearance.last, from + 4) : d;
  return <div className="object-editor">
    <div className="object-editor-head">
      <button type="button" className="quiet" onClick={onBack}>← {tr('Objects')}</button>
      <strong className="mono">◆ {name}</strong>
    </div>
    <SoloPreview style={look.style} code={code} d={d} name={name} from={from} to={Math.max(from + .5, to)} />
    <p className="hint">{means}</p>
    <p className="hint mono">{params}</p>
    {object ? <ObjectReviser doc={doc} look={look} object={object} onBoard={onBoard} onReplace={onReplace} onClose={onBack} />
      : <p className="hint">{tr('Loading it from the library…')}</p>}
  </div>;
}
