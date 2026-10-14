// The candidates a model named in a canvas look's scenes (canvas-objects.ts), on the frame: each a box where its code
// draws, found by running the scene (draw-trace.ts). The creator approves one, discards it, or moves or resizes its box,
// which snaps to the drawing call that fits it best; no model is asked. What is approved is what gets extracted.
import { useEffect, useMemo, useRef, useState } from 'react';
import { tr } from '../i18n/index.ts';
import { useAssetImages } from './asset-images.ts';
import { objectsApi } from './api.ts';
import type { Bounds, Candidate, CandidatePatch, ObjectReview as Review } from './canvas-objects.ts';
import { boxOfName, lineSpan, measureCandidates, sampleTimes, snapTo, traceFrame, type Box, type Span } from './draw-trace.ts';
import { SKETCH_FONTS } from './sketches/index.ts';
import { compileThumbnail } from './thumbnail.ts';
import { durationOf, pad2, type Look2D, type StoryboardDoc } from './types.ts';

type Mode = 'move' | 'nw' | 'ne' | 'sw' | 'se';
interface Drag { id: string; mode: Mode; x: number; y: number; from: Box; box: Box }
const MIN = .02;

/** Fonts the frames use, loaded before anything is drawn or measured on them. */
const fontsReady = () => Promise.all(SKETCH_FONTS.map(f => document.fonts.load(f))).catch(() => undefined);

/** The box a drag leaves: moved, or with one corner moved; kept inside the frame. */
function dragged(d: Drag, dx: number, dy: number): Box {
  const [x, y, w, h] = d.from;
  let x0 = x, y0 = y, x1 = x + w, y1 = y + h;
  if (d.mode === 'move') { x0 = Math.min(1 - w, Math.max(0, x + dx)); y0 = Math.min(1 - h, Math.max(0, y + dy)); return [x0, y0, w, h]; }
  if (d.mode === 'nw' || d.mode === 'sw') x0 += dx; else x1 += dx;
  if (d.mode === 'nw' || d.mode === 'ne') y0 += dy; else y1 += dy;
  const lo = (a: number, b: number) => Math.max(0, Math.min(a, b)), hi = (a: number, b: number) => Math.min(1, Math.max(a, b));
  const ax = lo(x0, x1), bx = Math.max(hi(x0, x1), ax + MIN), ay = lo(y0, y1), by = Math.max(hi(y0, y1), ay + MIN);
  return [ax, ay, bx - ax, by - ay];
}

const where = (c: Candidate) => c.at.fn ? `${c.at.fn}()` : `${tr('lines')} ${c.at.lines![0]}–${c.at.lines![1]}`;

export function ObjectReview({ doc, look, review, onReview, locked }: { doc: StoryboardDoc; look: Look2D; review: Review; onReview(r: Review): void; locked: boolean }) {
  const gen = useAssetImages(doc);
  const scenes = review.scenes.filter(id => review.candidates.some(c => c.scene === id) && doc.scenes.some(s => s.id === id));
  const [sceneId, setSceneId] = useState(scenes[0] ?? '');
  const shown = scenes.includes(sceneId) ? sceneId : scenes[0] ?? '';
  const scene = doc.scenes.find(s => s.id === shown), code = look.scenes[shown]?.code ?? '', d = scene ? durationOf(scene) : 1;
  const times = useMemo(() => sampleTimes(d), [d]);
  const [at, setAt] = useState(-1);
  const time = times[at < 0 || at >= times.length ? times.length - 1 : at];
  const [selected, setSelected] = useState('');
  const [drag, setDrag] = useState<Drag | null>(null);
  const [showCalls, setShowCalls] = useState(false);
  const [calls, setCalls] = useState<{ name: string; box: Box }[]>([]);
  const [note, setNote] = useState(''), [error, setError] = useState('');
  const frame = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), measuring = useRef(new Set<string>());
  const stale = (id: string) => look.scenes[id]?.at !== review.sceneAt[id];
  const mine = review.candidates.filter(c => c.scene === shown);
  const chosen = mine.find(c => c.id === selected);

  const save = async (patches: CandidatePatch[]) => {
    setError('');
    try { onReview(await objectsApi.patchReview(doc.id, look.id, patches)); } catch (e) { setError((e as Error).message); }
  };

  // The page measures: each candidate not measured yet is looked for on the scene, at each time.
  useEffect(() => {
    (async () => {
      for (const id of scenes) {
        const todo = review.candidates.filter(c => c.scene === id && !c.bounds && !c.problem);
        if (!todo.length || stale(id) || measuring.current.has(id)) continue;
        measuring.current.add(id);
        try {
          await fontsReady();
          const dur = durationOf(doc.scenes.find(s => s.id === id)!);
          const got = measureCandidates(look.style, look.scenes[id].code, dur, todo.map(c => ({ id: c.id, at: c.at })), sampleTimes(dur));
          onReview(await objectsApi.patchReview(doc.id, look.id, todo.map(c => ({ id: c.id, bounds: got[c.id].bounds as Record<string, Bounds>, ...(got[c.id].problem && { problem: got[c.id].problem }) }))));
        } catch (e) { setError((e as Error).message); }
        finally { measuring.current.delete(id); }
      }
    })();
  }, [review, look.style]);

  // The scene as it looks at that moment, under the boxes.
  useEffect(() => {
    let alive = true;
    fontsReady().then(() => {
      const cv = canvas.current, c = cv?.getContext('2d'), compiled = shown ? compileThumbnail(look.style, code) : null;
      if (!alive || !cv || !c) return;
      cv.width = 1600; cv.height = 900;
      c.clearRect(0, 0, 1600, 900);
      if (!compiled) return;
      try { compiled.frame(c, time, d); } catch (e) { setNote((e as Error).message); }
    });
    return () => { alive = false; };
  }, [look.style, code, shown, time, d, gen]);

  // Every drawing call there is at that moment, as a box to snap to.
  useEffect(() => {
    if (!showCalls && !drag) return;
    fontsReady().then(() => {
      try {
        const { spans } = traceFrame(look.style, code, time, d);
        setCalls([...new Set(spans.map(s => s.name))].map(name => ({ name, box: boxOfName(spans, name)! })));
      } catch { setCalls([]); }
    });
  }, [showCalls, !!drag, look.style, code, time, d]);

  const boxAt = (c: Candidate): Box | undefined => drag?.id === c.id ? drag.box : c.bounds?.[String(time)];
  const select = (c: Candidate) => {
    setSelected(c.id); setNote('');
    if (c.scene !== shown) setSceneId(c.scene);
    const k = Object.keys(c.bounds ?? {});
    if (k.length && !(c.bounds ?? {})[String(time)]) { const t = times.indexOf(Number(k[k.length - 1])); if (t >= 0) setAt(t); }
  };

  const begin = (e: React.PointerEvent, c: Candidate, mode: Mode) => {
    e.stopPropagation(); select(c);
    const box = c.bounds?.[String(time)];
    if (locked || !box || stale(c.scene)) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDrag({ id: c.id, mode, x: e.clientX, y: e.clientY, from: box, box });
  };
  const move = (e: React.PointerEvent) => {
    if (!drag || !frame.current) return;
    const r = frame.current.getBoundingClientRect();
    setDrag({ ...drag, box: dragged(drag, (e.clientX - drag.x) / r.width, (e.clientY - drag.y) / r.height) });
  };
  // Let go: the box snaps to the drawing call that fits it, or goes back.
  const end = () => {
    const dr = drag, c = review.candidates.find(x => x.id === dr?.id);
    setDrag(null);
    if (!dr || !c || dr.box.every((v, i) => Math.abs(v - dr.from[i]) < .004)) return;
    const own = lineSpan(c.id);
    let spans: Span[] = [];
    try { spans = traceFrame(look.style, code, time, d, c.at.lines ? [{ id: own, lines: c.at.lines }] : []).spans; }
    catch { try { spans = traceFrame(look.style, code, time, d).spans; } catch { /* nothing to snap to */ } }
    const hit = snapTo(dr.box, spans.filter(s => !s.name.startsWith('lines:') || s.name === own));
    if (!hit) { setNote(tr('No drawing call fits there: the box went back.')); return; }
    if (hit.name === own || hit.name === c.at.fn) { setNote(tr('It stays {name}.', { name: where(c) })); return; }
    setNote(tr('{name} now draws with {fn}().', { name: c.name, fn: hit.name }));
    save([{ id: c.id, at: { fn: hit.name }, bounds: {} }]);
  };

  const counts = { approved: review.candidates.filter(c => c.status === 'approved').length, proposed: review.candidates.filter(c => c.status === 'proposed').length, discarded: review.candidates.filter(c => c.status === 'discarded').length };
  const set = (c: Candidate, status: Candidate['status']) => save([{ id: c.id, status: c.status === status ? 'proposed' : status }]);
  const rename = (c: Candidate, name: string) => { if (name && name !== c.name) save([{ id: c.id, name }]); };

  if (!scenes.length) return <p className="hint">{tr('No object worth lifting out was found in those scenes.')}</p>;
  return <div className="object-review">
    <div className="object-review-bar">
      <div className="review-tabs" role="tablist" aria-label={tr('Scene')}>
        {scenes.map(id => <button key={id} type="button" role="tab" aria-selected={id === shown} className={id === shown ? 'on' : ''} onClick={() => { setSceneId(id); setSelected(''); setNote(''); }}>
          SC {pad2(doc.scenes.findIndex(s => s.id === id) + 1)} · {review.candidates.filter(c => c.scene === id).length}</button>)}
      </div>
      <div className="review-tabs" role="group" aria-label={tr('Moment in the scene')}>
        {times.map((t, i) => <button key={t} type="button" className={t === time ? 'on' : ''} aria-pressed={t === time} onClick={() => setAt(i)}>{t.toFixed(1)}s</button>)}
      </div>
      <label className="check"><input type="checkbox" checked={showCalls} onChange={e => setShowCalls(e.target.checked)} />{tr('Show drawing calls')}</label>
    </div>

    {stale(shown) && <p className="run-line error">{tr('This scene was drawn again after it was read: its boxes and lines may no longer fit. Name its objects again.')}</p>}
    <div className="review-frame" ref={frame} onPointerMove={move} onPointerUp={end} onPointerCancel={() => setDrag(null)} onPointerDown={() => { setSelected(''); setNote(''); }}>
      <canvas ref={canvas} width={1600} height={900} aria-label={tr('The scene at {t}s', { t: time.toFixed(1) })} />
      {(showCalls || drag) && calls.map(k => <div key={k.name} className="review-call" style={pos(k.box)}><span>{k.name}</span></div>)}
      {mine.map(c => {
        const b = boxAt(c);
        if (!b) return null;
        const on = c.id === selected;
        return <div key={c.id} className={`review-box ${c.status}${on ? ' selected' : ''}`} style={{ ...pos(b), zIndex: on ? 200 : 100 - Math.round(b[2] * b[3] * 100) }} title={`${c.name} · ${where(c)}`}
          onPointerDown={e => begin(e, c, 'move')}>
          <span className="review-tag">{c.name}</span>
          {on && !locked && (['nw', 'ne', 'sw', 'se'] as Mode[]).map(m => <i key={m} className={`handle ${m}`} onPointerDown={e => begin(e, c, m)} />)}
        </div>;
      })}
    </div>
    <p className="hint" aria-live="polite">{note || (chosen ? `${chosen.name}: ${where(chosen)}. ${tr('Drag or resize the box: it snaps to the drawing call that fits it.')}` : tr('Click a box to select it; drag or resize it and it snaps to the drawing call that fits.'))}</p>

    <ul className="review-list">
      {review.candidates.map(c => <li key={c.id} className={`review-row ${c.status}${c.id === selected ? ' selected' : ''}`} onClick={() => select(c)}>
        <span className="review-status">
          <button type="button" className={c.status === 'approved' ? 'go' : 'quiet'} aria-pressed={c.status === 'approved'} disabled={locked} onClick={e => { e.stopPropagation(); set(c, 'approved'); }}>{tr('Approve')}</button>
          <button type="button" className="quiet" aria-pressed={c.status === 'discarded'} disabled={locked} onClick={e => { e.stopPropagation(); set(c, 'discarded'); }}>{c.status === 'discarded' ? tr('Discarded') : tr('Discard')}</button>
        </span>
        <span className="review-what">
          {c.id === selected && !locked && !c.reuse
            ? <input className="mono review-name" defaultValue={c.name} aria-label={tr('Name')} onClick={e => e.stopPropagation()} onBlur={e => rename(c, e.target.value.trim())} onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} />
            : <strong className="mono">{c.name}</strong>}
          <span className="hint">{c.means}</span>
          <span className="hint mono">SC {pad2(doc.scenes.findIndex(s => s.id === c.scene) + 1)} · {where(c)}{c.reuse ? ` · ${tr('is the library object')} ${c.reuse}` : ''}</span>
          {c.problem && <span className="hint warn">{tr('Not on the frame')}: {c.problem}</span>}
          {!c.problem && !c.bounds && <span className="hint">{tr('Measuring where it draws…')}</span>}
        </span>
      </li>)}
    </ul>
    <div className="actions">
      <p className="hint">{counts.approved} {tr('approved')} · {counts.proposed} {tr('not reviewed')} · {counts.discarded} {tr('discarded')}</p>
      <button type="button" className="quiet" disabled={locked} title={tr('Run the scenes again to find where each candidate draws')} onClick={() => save(review.candidates.map(c => ({ id: c.id, bounds: {}, problem: null })))}>{tr('Measure again')}</button>
    </div>
    {error && <p className="error" role="alert">{error}</p>}
  </div>;
}

/** A box as CSS: fractions of the frame as percentages. */
const pos = ([x, y, w, h]: Box) => ({ left: `${x * 100}%`, top: `${y * 100}%`, width: `${w * 100}%`, height: `${h * 100}%` });
