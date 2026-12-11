// The character editor: a character's shots (the bean's, for now), each a set, timed prompts, a path and kept ranges,
// made into takes by Kimodo (text to motion) and played on the rig (scripts/bean/rig.js).
//
// The stage is the viewport: the path's keys stand on the ground as markers, dragged left and right; scroll zooms,
// a drag on empty paper pans, a double-click on the ground adds a key at the playhead, elsewhere resets the view.
// The timeline under it holds the prompts, the path keys on the clock and the ranges kept from a take.
import { Sparkles, Square, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent as RMouseEvent, type MutableRefObject, type PointerEvent as RPointerEvent } from 'react';
import { SettingsMenu, TopBar } from '../storyboard/AppChrome.tsx';
import { createBean, type BeanStage } from '../../scripts/bean/rig.js';
import { changedSince, charactersApi, pathOf, type Clip, type KimodoStatus, type PathKey, type Pin, type Shot, type TakeInfo } from './api.ts';
import { LIMB_NAME, ShotTimeline, type Sel } from './ShotTimeline.tsx';

const HOLD = 1;
const r3 = (v: number) => Math.round(v * 1000) / 1000;
const active = (s: KimodoStatus | null) => !!s && (s.server === 'starting' || ['queued', 'loading', 'generating'].includes(s.job?.state ?? ''));

/** The shot as the editor keeps it: a path of its own (an older shot's actor becomes one), keys in time order. */
function normalise(shot: Shot): Shot {
  const { actor: _, ...rest } = shot;
  return { ...rest, path: pathOf(shot), locks: shot.locks ?? [] };
}

/** Keys that stand at the same place one after another are one marker on the stage (the body holds there). */
function groups(keys: PathKey[]) {
  const out: { x: number; idx: number[] }[] = [];
  keys.forEach((k, i) => {
    const last = out.at(-1);
    if (last && Math.abs(last.x - k.x) < 1e-4) last.idx.push(i);
    else out.push({ x: k.x, idx: [i] });
  });
  return out;
}

function takeLabel(k: TakeInfo) {
  const m = k.made;
  const when = m?.at ? new Date(m.at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
  return `${k.id}${when ? ` · ${when}` : ''}${m?.best ? ' · best' : ''}`;
}

export default function CharactersPage() {
  const [shots, setShots] = useState<{ name: string; about: string }[]>([]);
  const [name, setName] = useState<string | null>(() => new URLSearchParams(location.search).get('shot') ?? localStorage.getItem('characters.shot'));
  const [shot, setShot] = useState<Shot | null>(null);
  const [takes, setTakes] = useState<TakeInfo[]>([]);
  const [clip, setClip] = useState<Clip | null>(null);
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [sel, setSel] = useState<Sel>(null);
  const [status, setStatus] = useState<KimodoStatus | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [samples, setSamples] = useState(3);
  const [prompt, setPrompt] = useState<{ i: number; text: string; sec: string } | null>(null);
  const [modal, setModal] = useState<null | { kind: 'new'; name: string; copy: boolean } | { kind: 'delete'; take: string }>(null);
  const [view, setView] = useState<{ cx: number; cy: number; viewH: number } | null>(null);
  const [layoutTick, setLayoutTick] = useState(0);

  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const bean = useRef<BeanStage | null>(null);
  const undo = useRef<Shot[]>([]), redo = useRef<Shot[]>([]);
  const dirty = useRef(false);
  const shotRef = useRef<Shot | null>(null);
  shotRef.current = shot;

  // ---------- loading ----------
  const loadShots = useCallback(() => charactersApi.shots().then(d => { setShots(d.shots); return d.shots; }), []);
  useEffect(() => {
    loadShots().then(list => { if (!list.some(s => s.name === name)) setName(list[0]?.name ?? null); }).catch(e => setErr(String(e.message ?? e)));
    charactersApi.job().then(setStatus).catch(() => undefined);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const save = useCallback(async () => {
    const s = shotRef.current;
    if (!s || !dirty.current) return;
    dirty.current = false;
    try { await charactersApi.save(s); } catch (e) { dirty.current = true; setErr(`Not saved: ${(e as Error).message}`); }
  }, []);

  useEffect(() => {
    if (!name) return;
    localStorage.setItem('characters.shot', name);
    history.replaceState(null, '', `?shot=${name}`);
    let gone = false;
    setErr(null);
    setShot(null);
    charactersApi.shot(name).then(d => {
      if (gone) return;
      // a shot whose take is gone, or none picked (its job finished with no page open):
      // the newest best take plays
      const has = (id?: string) => !!id && d.takes.some(k => k.id === id);
      const pick = has(d.shot.take) ? null : [...d.takes].sort((a, b) => b.mtime - a.mtime).find(k => k.made?.best)?.id ?? [...d.takes].sort((a, b) => b.mtime - a.mtime)[0]?.id;
      if (pick) dirty.current = true;
      setShot(normalise(pick ? { ...d.shot, take: pick } : d.shot));
      setTakes(d.takes);
      setSamples(Number(d.shot.samples ?? 3));
      undo.current = []; redo.current = [];
      setSel(null); setT(0); setPlaying(false); setView(null);
      setClip(null);
    }).catch(e => setErr(String(e.message ?? e)));
    return () => { gone = true; };
  }, [name]);

  // the take that plays
  const takeId = shot?.take ?? null, shotName = shot?.name;
  useEffect(() => {
    if (!shotName || !takeId) { setClip(null); return; }
    let gone = false;
    charactersApi.take(shotName, takeId).then(c => { if (!gone) setClip(c); }).catch(e => { if (!gone) { setClip(null); setErr(String(e.message ?? e)); } });
    return () => { gone = true; };
  }, [shotName, takeId]);

  // ---------- editing ----------
  const snapshot = useCallback(() => {
    if (shotRef.current) undo.current.push(shotRef.current);
    if (undo.current.length > 200) undo.current.shift();
    redo.current = [];
  }, []);
  const edit = useCallback((fn: (s: Shot) => Shot) => {
    setShot(s => {
      if (!s) return s;
      const n = fn(s);
      dirty.current = true;
      return { ...n, path: [...(n.path ?? [])].sort((a, b) => a.t - b.t) };
    });
  }, []);
  // saved a moment after the last change
  useEffect(() => {
    if (!dirty.current) return;
    const id = setTimeout(save, 400);
    return () => clearTimeout(id);
  }, [shot, save]);

  const step = (from: MutableRefObject<Shot[]>, to: MutableRefObject<Shot[]>) => {
    const prev = from.current.pop();
    if (!prev || !shotRef.current) return;
    to.current.push(shotRef.current);
    dirty.current = true;
    setShot(prev);
    setSel(null);
  };

  // ---------- the stage ----------
  useLayoutEffect(() => {
    const b = createBean(canvas.current!, { pixelRatio: Math.min(2, devicePixelRatio || 1) });
    bean.current = b;
    const ro = new ResizeObserver(() => { b.resize(); setLayoutTick(n => n + 1); });
    ro.observe(stage.current!);
    return () => { ro.disconnect(); b.dispose(); bean.current = null; };
  }, []);

  // the set, the framing and the take go to the rig; a shot with no take stands at its first key
  const setKey = shot ? JSON.stringify({ n: shot.name, c: shot.camera, s: shot.set, b: shot.beats, stand: clip ? null : shot.path?.[0]?.x }) : '';
  const [loadedAt, setLoadedAt] = useState(0);
  useEffect(() => {
    const b = bean.current;
    if (!b || !shot) return;
    b.loadShot(shot, clip);
    setLoadedAt(n => n + 1);
  }, [setKey, clip]); // eslint-disable-line react-hooks/exhaustive-deps

  // the stage's view: the shot's frame with a margin, so keys near its edges can be reached
  const fitView = useCallback(() => {
    const b = bean.current, el = stage.current;
    if (!b || !el) return null;
    const f = b.frameRect(), aspect = el.clientWidth / Math.max(1, el.clientHeight);
    const h = Math.max(f.y1 - f.y0, (f.x1 - f.x0) / aspect) * 1.1;
    return { cx: (f.x0 + f.x1) / 2, cy: (f.y0 + f.y1) / 2 - h * 0.02, viewH: h };
  }, []);
  const shownView = view ?? fitView();
  // set before the handles are drawn, which read the camera
  if (bean.current && shownView) bean.current.setView(shownView);

  const takeDur = clip ? clip.frames.length / clip.fps : 0;
  const shotDur = shot ? shot.motion.reduce((a, g) => a + g.sec, 0) : 0;
  const duration = Math.max(takeDur, shotDur) + HOLD;
  const fps = clip?.fps ?? 30;

  // drawn now, not in an effect: the handles over the stage read where the bean's hands and feet are
  const tc = Math.min(t, duration - 1e-3);
  if (bean.current && shot) {
    bean.current.setPins(shot.pins ?? []);
    bean.current.setPath(shot.path ?? []);
    bean.current.renderAt(tc);
  }
  const rigNow = shot ? bean.current?.rig() ?? null : null;
  void loadedAt; void layoutTick;

  // playing: the clock runs and loops
  useEffect(() => {
    if (!playing) return;
    let last = performance.now(), id = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      setT(v => { const n = v + dt; return n >= duration ? n % duration : n; });
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [playing, duration]);

  const xAt = useCallback((time: number) => {
    const b = bean.current, s = shotRef.current;
    if (b && clip) return b.poseOf(time).root.x;
    const keys = s?.path ?? [];
    if (!keys.length) return 0;
    if (time <= keys[0].t) return keys[0].x;
    for (let i = 1; i < keys.length; i++) if (time <= keys[i].t) {
      const a = keys[i - 1], k = keys[i], u = (time - a.t) / Math.max(1e-6, k.t - a.t);
      return a.x + (k.x - a.x) * u;
    }
    return keys.at(-1)!.x;
  }, [clip]);

  // ---------- the stage's handles ----------
  const toPx = (x: number, y: number) => bean.current?.toPx(x, y) ?? [0, 0];
  const keys = shot?.path ?? [];
  const markers = groups(keys);
  const selectedKey = sel?.kind === 'key' ? sel.i : -1;

  const pressStage = (e: RPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || !bean.current) return;
    const el = e.currentTarget, r = el.getBoundingClientRect(), v0 = shownView!;
    const x0 = e.clientX, y0 = e.clientY;
    el.setPointerCapture(e.pointerId);
    const move = (ev: PointerEvent) => {
      const k = v0.viewH / r.height;
      setView({ ...v0, cx: v0.cx - (ev.clientX - x0) * k, cy: v0.cy + (ev.clientY - y0) * k });
    };
    const up = () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
  };
  useEffect(() => {
    const el = stage.current!;
    const onWheel = (e: WheelEvent) => {
      const b = bean.current, v0 = view ?? fitView();
      if (!b || !v0) return;
      e.preventDefault();
      const r = el.getBoundingClientRect(), [px, py] = [e.clientX - r.left, e.clientY - r.top];
      const [wx, wy] = b.fromPx(px, py);
      const k = Math.exp(e.deltaY * (e.deltaMode === 1 ? 16 : 1) * 0.002);
      const viewH = Math.min(12, Math.max(0.4, v0.viewH * k)), s = viewH / v0.viewH;
      setView({ viewH, cx: wx + (v0.cx - wx) * s, cy: wy + (v0.cy - wy) * s });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [view, fitView]);

  const dragMarker = (e: RPointerEvent, idx: number[]) => {
    e.stopPropagation();
    if (e.button !== 0) return;
    setSel({ kind: 'key', i: idx[0] });
    const el = e.currentTarget as HTMLElement, r = stage.current!.getBoundingClientRect();
    el.setPointerCapture(e.pointerId);
    let first = true;
    const move = (ev: PointerEvent) => {
      if (first) { snapshot(); first = false; }
      const x = r3(Math.round(bean.current!.fromPx(ev.clientX - r.left, 0)[0] * 100) / 100);
      edit(s => ({ ...s, path: (s.path ?? []).map((k, j) => idx.includes(j) ? { ...k, x } : k) }));
    };
    const up = () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
  };

  // a hand or foot dragged on the stage: pinned where it is let go, at the playhead (or a pin moved)
  const pinTo = (p: Pin): Pin => ({ ...p, ...bean.current!.pinToClip(p.limb, p.t, p.x, p.y) });
  const dragPin = (e: RPointerEvent, limb: Pin['limb'], at: number | null) => {
    e.stopPropagation();
    if (e.button !== 0 || !shot) return;
    // on the window: the limb's ring goes away once its pin holds it, mid-drag
    const r = stage.current!.getBoundingClientRect();
    let i = at ?? (shot.pins ?? []).findIndex(p => p.limb === limb && t >= p.t - 0.05 && t <= (p.to ?? p.t) + 0.05);
    if (i >= 0) setSel({ kind: 'pin', i });
    const time = r3(Math.round(t * 20) / 20);
    let moved = false;
    const move = (ev: PointerEvent) => {
      const [x0, y0] = bean.current!.fromPx(ev.clientX - r.left, ev.clientY - r.top);
      const x = r3(Math.round(x0 * 200) / 200), y = r3(Math.max(limb[1] === 'F' ? 0.02 : 0, Math.round(y0 * 200) / 200));
      if (!moved) {
        snapshot();
        moved = true;
        if (i < 0) {
          i = (shotRef.current?.pins ?? []).length;
          edit(s => ({ ...s, pins: [...(s.pins ?? []), { limb, t: time, x, y, k: [0, 0, 0], root: [0, 0], x0: 0, s: 0 }] }));
          setSel({ kind: 'pin', i });
          return;
        }
      }
      edit(s => ({ ...s, pins: (s.pins ?? []).map((p, j) => j === i ? { ...p, x, y } : p) }));
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      // where Kimodo's person should put that limb, worked out on the take that plays
      if (moved) edit(s => ({ ...s, pins: (s.pins ?? []).map((p, j) => j === i ? pinTo(p) : p) }));
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  const dblStage = (e: RMouseEvent<HTMLDivElement>) => {
    const b = bean.current;
    if (!b || !shot) return;
    const r = e.currentTarget.getBoundingClientRect();
    const [x, y] = b.fromPx(e.clientX - r.left, e.clientY - r.top);
    if (Math.abs(y) > 0.15) { setView(null); return; }
    // on the ground: a key at the playhead, where the click is
    const time = r3(Math.round(t * 20) / 20);
    snapshot();
    edit(s => ({ ...s, path: [...(s.path ?? []).filter(k => Math.abs(k.t - time) > 1e-3), { t: time, x: r3(Math.round(x * 100) / 100) }] }));
  };

  // ---------- generating ----------
  useEffect(() => {
    if (!active(status)) return;
    const id = setInterval(() => charactersApi.job().then(setStatus).catch(() => undefined), 1000);
    return () => clearInterval(id);
  }, [status]);
  // a job that finished for this shot: its best take plays. A job already done when the page opened is not news.
  const seen = useRef<string | null>(null);
  useEffect(() => {
    if (!status) return;
    const j = status.job;
    if (seen.current === null) { seen.current = j?.state === 'done' ? j.id : ''; return; }
    if (!j || j.state !== 'done' || j.id === seen.current) return;
    seen.current = j.id;
    if (!name || j.shot !== name) return;
    charactersApi.shot(name).then(d => {
      setTakes(d.takes);
      const best = j.takes?.find(k => k.best)?.id;
      if (best) { dirty.current = true; setShot(s => s && { ...s, take: best }); }
    }).catch(e => setErr(String(e.message ?? e)));
  }, [status, name]);

  const generate = async () => {
    if (!shot) return;
    setErr(null);
    try {
      // the pins worked out again on the take that plays now
      const pins = bean.current && shot.pins?.length ? shot.pins.map(pinTo) : shot.pins;
      dirty.current = true;
      shotRef.current = { ...shot, samples, ...(pins ? { pins } : {}) };
      setShot(shotRef.current);
      await save();
      const { job } = await charactersApi.generate(shot.name, samples);
      setStatus(s => ({ server: 'up', installed: true, loaded: s?.loaded, job }));
    } catch (e) { setErr((e as Error).message); }
  };
  const cancel = () => charactersApi.cancel().then(d => setStatus(s => s && { ...s, job: d.job })).catch(e => setErr(String(e.message ?? e)));

  // ---------- keys ----------
  const removeSelected = useCallback(() => {
    if (!sel) return;
    snapshot();
    if (sel.kind === 'seg') edit(s => s.motion.length > 1 ? { ...s, motion: s.motion.filter((_, j) => j !== sel.i) } : s);
    if (sel.kind === 'key') edit(s => ({ ...s, path: (s.path ?? []).filter((_, j) => j !== sel.i) }));
    if (sel.kind === 'lock') edit(s => ({ ...s, locks: (s.locks ?? []).filter((_, j) => j !== sel.i) }));
    if (sel.kind === 'pin') edit(s => ({ ...s, pins: (s.pins ?? []).filter((_, j) => j !== sel.i) }));
    setSel(null);
  }, [sel, snapshot, edit]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (prompt || modal) return;
      const target = e.target as HTMLElement;
      if (target.closest('input, textarea, select') || target.isContentEditable) return;
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) step(redo, undo); else step(undo, redo); return; }
      if (mod) return;
      if (e.key === ' ') { e.preventDefault(); setPlaying(p => !p); }
      else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault(); setPlaying(false);
        const d = (e.key === 'ArrowRight' ? 1 : -1) * (e.shiftKey ? fps : 1);
        setT(v => Math.max(0, Math.min(duration - 1e-3, (Math.round(v * fps) + d) / fps)));
      } else if (e.key === 'Home') setT(0);
      else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); removeSelected(); }
      else if (e.key === 'Escape') setSel(null);
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  });

  // ---------- the head row ----------
  const take = takes.find(k => k.id === takeId);
  const changed = !!shot && changedSince(shot, take);
  const running = active(status);
  const job = status?.job;
  const pill = err ? { cls: 'err', text: err.length > 60 ? `${err.slice(0, 58)}…` : err, tip: err }
    : running && job ? { cls: 'run', text: job.state === 'loading' ? 'Loading Kimodo…' : job.state === 'queued' ? 'Starting…' : `${job.step} · ${Math.round(job.progress * 100)}%`, tip: 'Kimodo is making takes' }
    : status?.server === 'starting' ? { cls: 'run', text: 'Starting Kimodo…', tip: 'The Kimodo server is starting' }
    : job?.state === 'error' && job.shot === name ? { cls: 'err', text: `Failed: ${job.error ?? ''}`.slice(0, 60), tip: job.error ?? '' }
    : !status?.installed && status ? { cls: 'err', text: 'Kimodo not installed', tip: 'Kimodo lives in ~/.local/kimodo' }
    : status?.server === 'up' ? { cls: '', text: status.loaded ? 'Kimodo ready' : 'Kimodo idle', tip: status.loaded ? 'The model is loaded: a take starts at once' : 'The model loads with the first take (about 30 s)' }
    : { cls: '', text: 'Kimodo off', tip: 'Kimodo starts with the first take (about 30 s to load) and stops after 15 idle minutes' };
  const progress = running && job ? job.progress : 0;

  const selectShot = async (v: string) => {
    if (v === '+') { setModal({ kind: 'new', name: '', copy: false }); return; }
    await save();
    setName(v);
  };
  const createShot = async (n: string, copy: boolean) => {
    try {
      await save();
      await charactersApi.create(n, copy ? name ?? undefined : undefined);
      await loadShots();
      setModal(null);
      setName(n);
    } catch (e) { setErr((e as Error).message); }
  };
  const deleteTake = async (id: string) => {
    if (!name) return;
    try {
      await save();
      await charactersApi.deleteTake(name, id);
      const d = await charactersApi.shot(name);
      setTakes(d.takes);
      setShot(s => s && { ...s, take: d.shot.take });
      setModal(null);
    } catch (e) { setErr((e as Error).message); setModal(null); }
  };
  const lockedTakes = useMemo(() => new Set((shot?.locks ?? []).map(l => l.take)), [shot?.locks]);

  // the prompt being written, by its segment on the timeline
  const savePrompt = () => {
    if (!prompt) return;
    const sec = Math.max(0.4, Number(prompt.sec) || 0.4);
    snapshot();
    edit(s => ({ ...s, motion: s.motion.map((g, j) => j === prompt.i ? { text: prompt.text.trim() || g.text, sec: r3(sec) } : g) }));
    setPrompt(null);
  };

  return <div className="sb ch">
    <TopBar section="characters">
      <select className="ch-select" value={name ?? ''} onChange={e => selectShot(e.target.value)} title="Shot">
        {shots.map(s => <option key={s.name} value={s.name}>{s.name}</option>)}
        <option value="+">New shot…</option>
      </select>
      <select className="ch-select" value={takeId ?? ''} disabled={!takes.length} title="The take that plays: every generation keeps all its samples"
        onChange={e => { const id = e.target.value; dirty.current = true; setShot(s => s && { ...s, take: id }); }}>
        {!takes.length && <option value="">No takes yet</option>}
        {!takeId && takes.length > 0 && <option value="">No take</option>}
        {takes.map(k => <option key={k.id} value={k.id}>{takeLabel(k)}</option>)}
      </select>
      <button type="button" className="panel-toggle head-icon" aria-label="Delete this take" disabled={!takeId || lockedTakes.has(takeId)}
        data-tooltip={takeId && lockedTakes.has(takeId) ? 'A kept range reads this take' : 'Delete this take'}
        onClick={() => takeId && setModal({ kind: 'delete', take: takeId })}><Trash2 /></button>
      <div className="spacer" />
      <span className={`ch-pill ${pill.cls}`} title={pill.tip} role="status">
        <i style={{ width: `${progress * 100}%` }} />
        <span>{pill.text}</span>
      </span>
      <select className="ch-select ch-samples" value={samples} disabled={running} onChange={e => setSamples(Number(e.target.value))} title="Takes each generation makes (Kimodo samples)">
        {[1, 2, 3, 4].map(n => <option key={n} value={n}>{n === 1 ? '1 take' : `${n} takes`}</option>)}
      </select>
      {running
        ? <button type="button" className="btn ch-generate" onClick={cancel} title="Stop at the next step"><Square size={13} /> Stop</button>
        : <button type="button" className="btn primary ch-generate" disabled={!shot || status?.installed === false} onClick={generate}
          title={changed ? `The shot changed since take ${takeId}: make new takes from it` : 'Make takes from the prompts, the path and the kept ranges'}>
          <Sparkles size={14} /> Generate{changed && <b className="ch-dot" />}
        </button>}
      <SettingsMenu />
    </TopBar>

    <main className="ch-main">
      <div className="ch-stage" ref={stage} onPointerDown={pressStage} onDoubleClick={dblStage}>
        <canvas ref={canvas} />
        {shot && bean.current && shownView && <svg className="ch-overlay">
          {(() => {
            const f = bean.current!.frameRect(), [ax, ay] = toPx(f.x0, f.y1), [bx, by] = toPx(f.x1, f.y0);
            return <rect className="ch-frame" x={ax} y={ay} width={bx - ax} height={by - ay} />;
          })()}
          {markers.slice(1).map((m, i) => {
            const [ax, ay] = toPx(markers[i].x, 0), [bx] = toPx(m.x, 0);
            const dir = Math.sign(bx - ax), mid = (ax + bx) / 2;
            return <g key={`p${i}`} className="ch-path">
              <line x1={ax} y1={ay + 14} x2={bx} y2={ay + 14} />
              {Math.abs(bx - ax) > 30 && <path d={`M${mid - 5 * dir},${ay + 9} L${mid + 4 * dir},${ay + 14} L${mid - 5 * dir},${ay + 19}`} />}
            </g>;
          })}
          {markers.map((m, gi) => {
            const [x, y] = toPx(m.x, 0), on = m.idx.includes(selectedKey);
            const ts = m.idx.map(i => keys[i].t);
            const label = ts.length > 1 ? `${ts[0].toFixed(1)}–${ts.at(-1)!.toFixed(1)} s` : `${ts[0].toFixed(1)} s`;
            return <g key={gi} className={`ch-marker${on ? ' sel' : ''}${gi === 0 ? ' start' : ''}`} onPointerDown={e => dragMarker(e, m.idx)} onDoubleClick={e => e.stopPropagation()}>
              <title>{`${gi === 0 ? 'Start' : gi === markers.length - 1 ? 'Destination' : 'Waypoint'}: x ${m.x.toFixed(2)} at ${label}. Drag along the ground to move it.`}</title>
              <line x1={x} y1={y} x2={x} y2={y + 14} />
              <circle cx={x} cy={y + 14} r={7} />
              <text x={x} y={y + 36}>{label}</text>
              <rect className="hit" x={x - 14} y={y - 6} width={28} height={50} />
            </g>;
          })}
          {(shot.pins ?? []).map((p, i) => {
            const [x, y] = toPx(p.x, p.y), w = bean.current!.pinWeight(p, tc), end = p.to ?? p.t;
            return <g key={`pin${i}`} className={`ch-pinmark ${p.limb[1] === 'H' ? 'hand' : 'foot'}${sel?.kind === 'pin' && sel.i === i ? ' sel' : ''}`} style={{ opacity: 0.35 + 0.65 * w }}
              onPointerDown={e => dragPin(e, p.limb, i)} onDoubleClick={e => e.stopPropagation()}>
              <title>{`${LIMB_NAME[p.limb]} here at ${p.t.toFixed(2)}${end > p.t ? `–${end.toFixed(2)}` : ''} s. Drag to move it; Delete removes it.`}</title>
              <circle cx={x} cy={y} r={8} />
              <text x={x} y={y - 13}>{`${p.limb} ${p.t.toFixed(1)}`}</text>
            </g>;
          })}
          {!playing && rigNow && (['LH', 'RH', 'LF', 'RF'] as const).filter(l => !(shot.pins ?? []).some(p => p.limb === l && bean.current!.pinWeight(p, tc) > 0.5)).map(l => {
            const [x, y] = toPx(...(l[1] === 'H' ? rigNow.wrists : rigNow.ankles)[l[0] as 'L' | 'R']);
            return <circle key={l} className={`ch-limb ${l[1] === 'H' ? 'hand' : 'foot'}`} cx={x} cy={y} r={7}
              onPointerDown={e => dragPin(e, l, null)} onDoubleClick={e => e.stopPropagation()}>
              <title>{`Drag the ${LIMB_NAME[l]} to pin it there at ${tc.toFixed(2)} s`}</title>
            </circle>;
          })}
        </svg>}
        {!shot && <div className="ch-empty">{err ?? (shots.length ? '' : 'No shots yet')}</div>}
        {prompt && <div className="ch-modal-back" onPointerDown={e => { e.stopPropagation(); if (e.target === e.currentTarget) setPrompt(null); }} onDoubleClick={e => e.stopPropagation()}>
          <form className="ch-modal" onSubmit={e => { e.preventDefault(); savePrompt(); }}>
            <h3>Prompt {prompt.i + 1}</h3>
            <textarea autoFocus rows={3} value={prompt.text} onFocus={e => e.currentTarget.select()} onChange={e => setPrompt({ ...prompt, text: e.target.value })}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); savePrompt(); } if (e.key === 'Escape') setPrompt(null); }} />
            <label>Seconds <input type="number" min={0.4} step={0.1} value={prompt.sec} onChange={e => setPrompt({ ...prompt, sec: e.target.value })}
              onKeyDown={e => { if (e.key === 'Escape') setPrompt(null); }} /></label>
            <div className="ch-modal-actions"><button type="button" className="btn" onClick={() => setPrompt(null)}>Cancel</button><button type="submit" className="btn primary">Save</button></div>
          </form>
        </div>}
        {modal && <div className="ch-modal-back" onPointerDown={e => { e.stopPropagation(); if (e.target === e.currentTarget) setModal(null); }} onDoubleClick={e => e.stopPropagation()}>
          {modal.kind === 'new'
            ? <form className="ch-modal" onSubmit={e => { e.preventDefault(); createShot(modal.name.trim(), modal.copy); }}>
              <h3>New shot</h3>
              <input autoFocus placeholder="name, e.g. wave-hello" value={modal.name} pattern="[a-z0-9][a-z0-9\-]*"
                onChange={e => setModal({ ...modal, name: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') })} onKeyDown={e => { if (e.key === 'Escape') setModal(null); }} />
              <label className="ch-check"><input type="checkbox" checked={modal.copy} disabled={!name} onChange={e => setModal({ ...modal, copy: e.target.checked })} /> Copy {name ?? 'this shot'} (its set, prompts and path, no takes)</label>
              <div className="ch-modal-actions"><button type="button" className="btn" onClick={() => setModal(null)}>Cancel</button><button type="submit" className="btn primary" disabled={!/^[a-z0-9][a-z0-9-]*$/.test(modal.name.trim())}>Create</button></div>
            </form>
            : <div className="ch-modal">
              <h3>Delete take {modal.take}?</h3>
              <p>Its motion files go; the other takes stay.</p>
              <div className="ch-modal-actions"><button type="button" className="btn" onClick={() => setModal(null)}>Cancel</button><button type="button" className="btn primary" onClick={() => deleteTake(modal.take)}>Delete</button></div>
            </div>}
        </div>}
      </div>

      {shot && <ShotTimeline
        duration={duration} fps={fps} t={t} playing={playing}
        onSeek={v => { setPlaying(false); setT(v); }} onTogglePlay={() => setPlaying(p => !p)}
        motion={shot.motion} keys={keys} locks={shot.locks ?? []} pins={shot.pins ?? []} marks={clip ? bean.current?.marks ?? [] : []}
        take={takeId} sel={sel} onSel={setSel} snapshot={snapshot} edit={edit} xAt={xAt}
        onEditPrompt={i => setPrompt({ i, text: shot.motion[i].text, sec: String(shot.motion[i].sec) })}
        onAddPrompt={() => { snapshot(); edit(s => ({ ...s, motion: [...s.motion, { text: 'A person stands still.', sec: 2 }] })); setPrompt({ i: shot.motion.length, text: 'A person stands still.', sec: '2' }); }}
      />}
    </main>
  </div>;
}
