// The character editor: a character's shots (the bean's, for now), each a set, timed prompts, a path and kept ranges,
// made into takes by Kimodo (text to motion) and played on the rig (scripts/bean/rig.js).
//
// A shot of several actors (a restaged scene: Maya, Granibot, Dad as beans) draws them all; the lanes edit the one
// picked in the head row, and its takes are its own. A shot with a voice plays a board scene's narration with the
// clock, its words on the Voice lane.
//
// The stage is the viewport: the path's keys stand on the ground as markers, dragged left and right; scroll zooms,
// a drag on empty paper pans, a double-click on the ground adds a key at the playhead, elsewhere resets the view.
// The timeline under it holds the prompts, the path keys on the clock and the ranges kept from a take.
import { Box, Sparkles, Square, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent as RMouseEvent, type MutableRefObject, type PointerEvent as RPointerEvent } from 'react';
import { SettingsMenu, TopBar } from '../storyboard/AppChrome.tsx';
import { createBean, type BeanActor, type BeanActorStage, type BeanStage, type FreeOrbit, type Vec3 } from '../../scripts/bean/rig.js';
import { changedSince, charactersApi, pathOf, type Clip, type KimodoStatus, type PathKey, type Pin, type Shot, type TakeInfo, type Voice } from './api.ts';
import { LIMB_NAME, limbKind, ShotTimeline, type Sel } from './ShotTimeline.tsx';

const HOLD = 1;
const r3 = (v: number) => Math.round(v * 1000) / 1000;
// where the 3D view looks from: free (as dragged), or straight from the front, the right side or above
type FreeMode = 'free' | 'front' | 'side' | 'top';
const FREE_VIEWS: Record<Exclude<FreeMode, 'free'>, { yaw: number; pitch: number }> = { front: { yaw: 0, pitch: 0.03 }, side: { yaw: Math.PI / 2, pitch: 0.03 }, top: { yaw: 0, pitch: 1.55 } };
const FREE_LABELS: Record<FreeMode, [string, string]> = {
  free: ['Free', 'Round the stage: drag moves, ⌘ + drag turns'], front: ['Front', 'From the front, level'],
  side: ['Side', 'From the right side, level: how far forward or back things are'], top: ['Top', 'From above: where everyone is on the floor'],
};
const active = (s: KimodoStatus | null) => !!s && (s.server === 'starting' || ['queued', 'loading', 'generating'].includes(s.job?.state ?? ''));

/** The shot as the editor keeps it: a path of its own (an older shot's actor becomes one), keys in time order. */
function normalise(shot: Shot): Shot {
  const { actor: _, ...rest } = shot;
  if (shot.actors) return { ...rest, actors: shot.actors.map(a => ({ ...a, path: a.path ?? (a.x != null ? [{ t: 0, x: a.x }] : []), locks: a.locks ?? [] })) };
  return { ...rest, path: pathOf(shot), locks: shot.locks ?? [] };
}

/** The part of a shot the lanes edit: the shot itself, or one actor's part of it, shaped as a shot. */
function partOf(shot: Shot, actor: string | null): Shot {
  const a = shot.actors?.find(v => v.id === actor) ?? shot.actors?.[0];
  return a ? { ...a, name: shot.name, motion: a.motion ?? [] } as Shot : shot;
}
/** The shot with a take picked for an actor (or for the shot, with none). */
function withTake(s: Shot, actor: string | null | undefined, take: string | undefined): Shot {
  return s.actors ? { ...s, actors: s.actors.map(a => a.id === actor ? { ...a, take } : a) } : { ...s, take };
}
const motionSec = (m?: Shot['motion']) => (m ?? []).reduce((a, g) => a + g.sec, 0);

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
  // takes and the clips that play, by actor ('' for a shot of one bean)
  const [allTakes, setAllTakes] = useState<Record<string, TakeInfo[]>>({});
  const [clips, setClips] = useState<Record<string, Clip | null>>({});
  const [actorId, setActorId] = useState<string | null>(null);
  const [voice, setVoice] = useState<Voice | null>(null);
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
  // the 3D view beside the shot's camera: the same 3D stage from anywhere
  const [round, setRound] = useState(() => localStorage.getItem('characters.round') === '1');
  useEffect(() => { localStorage.setItem('characters.round', round ? '1' : '0'); }, [round]);
  const [freeMode, setFreeMode] = useState<FreeMode>('free');
  const freeCanvas = useRef<HTMLCanvasElement>(null);
  const freePane = useRef<HTMLDivElement>(null);
  const orbit = useRef<FreeOrbit | null>(null);
  // the 3D view's handles are drawn again as its camera moves
  const [, setOrbitTick] = useState(0);

  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const bean = useRef<BeanStage | null>(null);
  const undo = useRef<Shot[]>([]), redo = useRef<Shot[]>([]);
  const dirty = useRef(false);
  const shotRef = useRef<Shot | null>(null);
  shotRef.current = shot;
  const actorKey = shot?.actors ? (shot.actors.some(a => a.id === actorId) ? actorId! : shot.actors[0]?.id ?? '') : '';
  const actorRef = useRef(actorKey);
  actorRef.current = actorKey;
  const part = shot ? partOf(shot, actorKey) : null;
  const takes = allTakes[actorKey] ?? [];
  const clip = clips[actorKey] ?? null;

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
      // a shot (or actor) whose take is gone, or none picked (its job finished with no page open):
      // the newest best take plays
      const byActor = d.actors ?? { '': d.takes };
      const pick = (take: string | undefined, list: TakeInfo[]) => {
        if (list.some(k => k.id === take)) return null;
        const newest = [...list].sort((a, b) => b.mtime - a.mtime);
        return newest.find(k => k.made?.best)?.id ?? newest[0]?.id ?? null;
      };
      let s = d.shot;
      for (const id of Object.keys(byActor)) {
        const p = pick(partOf(s, id || null).take, byActor[id]);
        if (p) { s = withTake(s, id || null, p); dirty.current = true; }
      }
      setShot(normalise(s));
      setAllTakes(byActor);
      setActorId(s.actors?.[0]?.id ?? null);
      setSamples(Number(partOf(s, s.actors?.[0]?.id ?? null).samples ?? 3));
      undo.current = []; redo.current = [];
      setSel(null); setT(0); setPlaying(false); setView(null);
      orbit.current = null; setFreeMode('free'); bean.current?.setFree(null);
      setClips({});
    }).catch(e => setErr(String(e.message ?? e)));
    return () => { gone = true; };
  }, [name]);

  // the takes that play: the shot's, or each actor's
  const takeId = part?.take ?? null, shotName = shot?.name;
  const takeKey = JSON.stringify(shot ? shot.actors ? shot.actors.map(a => [a.id, a.take ?? '']) : [['', shot.take ?? '']] : []);
  useEffect(() => {
    if (!shotName) { setClips({}); return; }
    let gone = false;
    const ids = JSON.parse(takeKey) as [string, string][];
    Promise.all(ids.map(([a, id]) => !id ? [a, null] as const : charactersApi.take(shotName, id, a || null).then(
      c => [a, c] as const,
      e => { if (!gone) setErr(String(e.message ?? e)); return [a, null] as const; },
    ))).then(list => { if (!gone) setClips(Object.fromEntries(list)); });
    return () => { gone = true; };
  }, [shotName, takeKey]);

  // the narration it plays with
  const voiceKey = shot?.voice ? `${shot.voice.board}/${shot.voice.scene}` : '';
  useEffect(() => {
    setVoice(null);
    if (!voiceKey) return;
    let gone = false;
    const [board, scene] = voiceKey.split('/');
    charactersApi.voice(board, scene).then(v => { if (!gone) setVoice(v); }).catch(e => { if (!gone) setErr(String(e.message ?? e)); });
    return () => { gone = true; };
  }, [voiceKey]);
  const audio = useRef<HTMLAudioElement | null>(null);
  useEffect(() => {
    if (!voice) return;
    const a = new Audio(voice.url);
    a.preload = 'auto';
    audio.current = a;
    return () => { a.pause(); audio.current = null; };
  }, [voice]);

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
      return n.path ? { ...n, path: [...n.path].sort((a, b) => a.t - b.t) } : n;
    });
  }, []);
  // an edit to one actor's part (a shot of one bean: to the shot), and to the part the lanes show
  const editActor = useCallback((id: string, fn: (s: Shot) => Shot) => edit(s => {
    if (!s.actors) return fn(s);
    return {
      ...s, actors: s.actors.map(a => {
        if (a.id !== id) return a;
        const { name: _, ...n } = fn({ ...a, name: s.name } as Shot);
        return { ...n, path: [...(n.path ?? [])].sort((p, q) => p.t - q.t) } as BeanActor;
      }),
    };
  }), [edit]);
  const editPart = useCallback((fn: (s: Shot) => Shot) => editActor(actorRef.current, fn), [editActor]);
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
    b.attachFree(freeCanvas.current);
    const ro = new ResizeObserver(() => { b.resize(); setLayoutTick(n => n + 1); });
    ro.observe(stage.current!);
    ro.observe(freePane.current!);
    return () => { ro.disconnect(); b.dispose(); bean.current = null; };
  }, []);

  // the set, the framing and the take go to the rig; a shot with no take stands at its first key
  const setKey = shot ? JSON.stringify({
    n: shot.name, c: shot.camera, s: shot.set, b: shot.beats, stand: clip ? null : shot.path?.[0]?.x,
    cast: shot.actors?.map(a => [a.id, a.look, a.scale, a.z, a.face]), p: shot.props, e: shot.events, d: shot.duration,
  }) : '';
  const [loadedAt, setLoadedAt] = useState(0);
  useEffect(() => {
    const b = bean.current;
    if (!b || !shot) return;
    b.loadShot(shot, shot.actors ? clips : clips[''] ?? null);
    setLoadedAt(n => n + 1);
  }, [setKey, clips]); // eslint-disable-line react-hooks/exhaustive-deps
  // the rig's handle on the actor the lanes edit (a shot of one bean: its bean)
  const A: BeanActorStage | null = bean.current ? bean.current.actor(actorKey || 'bean') ?? bean.current.actor(bean.current.actors[0]) : null;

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

  // a shot of several actors runs its own length (its narration's), one bean its take's or its prompts'
  const clipSec = (c: Clip | null | undefined) => c ? c.frames.length / c.fps : 0;
  const duration = shot?.actors
    ? (shot.duration ?? (voice ? voice.to - voice.from : Math.max(1, ...shot.actors.map(a => Math.max(clipSec(clips[a.id]), motionSec(a.motion)))))) + HOLD
    : Math.max(clipSec(clip), motionSec(part?.motion)) + HOLD;
  const fps = clip?.fps ?? 30;

  // drawn now, not in an effect: the handles over the stage read where the bean's hands and feet are
  const tc = Math.min(t, duration - 1e-3);
  if (bean.current && shot) {
    if (shot.actors) for (const a of shot.actors) { const s = bean.current.actor(a.id); s?.setPins(a.pins ?? []); s?.setPath(a.path ?? []); }
    else { bean.current.setPins(shot.pins ?? []); bean.current.setPath(shot.path ?? []); }
    bean.current.renderAt(tc);
  }
  const rigNow = shot ? A?.rig() ?? null : null;
  // the limbs not held by a pin now: their rings can be dragged to pin them
  const freeLimbs = (['HD', 'LH', 'RH', 'LF', 'RF'] as const).filter(l => !(part?.pins ?? []).some(p => p.limb === l && (A?.pinWeight(p, tc) ?? 0) > 0.5));
  void loadedAt; void layoutTick;

  // playing: the clock runs and loops; with a narration, the voice plays and the clock follows it
  const tRef = useRef(t);
  tRef.current = t;
  useEffect(() => {
    if (!playing) return;
    const a = audio.current, v = voice;
    let cur = tRef.current, last = performance.now(), id = 0;
    const sync = () => {
      if (!a || !v) return;
      if (cur < v.to - v.from) { a.currentTime = v.from + cur; void a.play().catch(() => undefined); } else a.pause();
    };
    sync();
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const heard = a && v && !a.paused && a.currentTime < v.to;
      cur = heard ? a.currentTime - v.from : cur + dt;
      if (a && v && !a.paused && a.currentTime >= v.to) a.pause();
      if (cur >= duration) { cur %= duration; sync(); }
      setT(cur);
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(id); a?.pause(); };
  }, [playing, duration, voice]);

  const xAt = useCallback((time: number) => {
    const s = shotRef.current && partOf(shotRef.current, actorRef.current);
    if (A && clip) return A.poseOf(time).root.x * A.K;
    const keys = s?.path ?? [];
    if (!keys.length) return 0;
    if (time <= keys[0].t) return keys[0].x;
    for (let i = 1; i < keys.length; i++) if (time <= keys[i].t) {
      const a = keys[i - 1], k = keys[i], u = (time - a.t) / Math.max(1e-6, k.t - a.t);
      return a.x + (k.x - a.x) * u;
    }
    return keys.at(-1)!.x;
  }, [clip, A]);

  // ---------- the stage's handles ----------
  const toPx = (x: number, y: number) => bean.current?.toPx(x, y) ?? [0, 0];
  const keys = part?.path ?? [];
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

  // the 3D view's camera: a drag moves it, ⌘/Ctrl-drag turns it round what it looks at, the wheel goes closer
  const setOrbit = (o: FreeOrbit | null) => { orbit.current = o; bean.current?.setFree(o); setOrbitTick(n => n + 1); };
  const pressFree = (e: RPointerEvent<HTMLDivElement>) => {
    const b = bean.current;
    if (e.button !== 0 || !b) return;
    e.preventDefault();
    const el = e.currentTarget, x0 = e.clientX, y0 = e.clientY, o0 = orbit.current ?? b.freeRest(), turn = e.metaKey || e.ctrlKey;
    el.setPointerCapture(e.pointerId);
    if (turn) setFreeMode('free');
    const move = (ev: PointerEvent) => {
      const dx = ev.clientX - x0, dy = ev.clientY - y0;
      setOrbit(turn ? { ...o0, yaw: o0.yaw - dx * 0.007, pitch: Math.min(1.55, Math.max(-0.15, o0.pitch + dy * 0.005)) } : b.panFree(o0, dx, dy));
    };
    const up = () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
  };
  useEffect(() => {
    const el = freePane.current!;
    const onWheel = (e: WheelEvent) => {
      const b = bean.current;
      if (!b) return;
      e.preventDefault();
      const o = orbit.current ?? b.freeRest();
      setOrbit({ ...o, dist: Math.min(40, Math.max(0.25, o.dist * Math.exp(e.deltaY * (e.deltaMode === 1 ? 16 : 1) * 0.0015))) });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);
  const lookFrom = (m: FreeMode) => {
    const b = bean.current;
    if (!b) return;
    setFreeMode(m);
    const r = b.freeRest();
    setOrbit(m === 'free' ? null : { ...r, ...FREE_VIEWS[m] });
  };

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
      editPart(s => ({ ...s, path: (s.path ?? []).map((k, j) => idx.includes(j) ? { ...k, x } : k) }));
    };
    const up = () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
  };

  // A pin is a point of the 3D stage (x, y up from the floor, z toward the camera). The shot shows a point at
  // depth z lower by z × tilt when its camera looks down.
  const tilt = bean.current?.tilt ?? 0;
  const pinPt = (p: Pin): Vec3 => A?.pinAt(p) ?? [p.x, p.y, p.z ?? 0];
  const shotPx = ([x, y, z]: Vec3) => toPx(x, y - z * tilt);
  // where a dragged pin goes: in the shot, across it at the pin's depth; in the 3D view, across that view
  // (on the plane through the pin that faces its camera), keeping where on the handle it was picked up
  const inShot = () => {
    const r = stage.current!.getBoundingClientRect();
    return (from: Vec3) => (ev: PointerEvent): Vec3 => {
      const [x, y] = bean.current!.fromPx(ev.clientX - r.left, ev.clientY - r.top);
      return [x, y + from[2] * tilt, from[2]];
    };
  };
  const inFree = (e: RPointerEvent) => {
    const r = freePane.current!.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
    return (from: Vec3) => {
      const b = bean.current!, g = b.freeFrom(px, py, from);
      return (ev: PointerEvent): Vec3 => {
        const c = b.freeFrom(ev.clientX - r.left, ev.clientY - r.top, from);
        return [from[0] + c[0] - g[0], from[1] + c[1] - g[1], from[2] + c[2] - g[2]];
      };
    };
  };
  // a hand, foot or the head dragged in either view: pinned where it is let go, at the playhead (or a pin moved)
  const pinTo = (p: Pin): Pin => ({ ...p, ...A!.pinToClip(p.limb, p.t, p.x, p.y, p.z) });
  const dragPin = (e: RPointerEvent, limb: Pin['limb'], at: number | null, place: (from: Vec3) => (ev: PointerEvent) => Vec3) => {
    e.stopPropagation();
    if (e.button !== 0 || !part || !rigNow) return;
    // on the window: the limb's ring goes away once its pin holds it, mid-drag
    let i = at ?? (part.pins ?? []).findIndex(p => p.limb === limb && t >= p.t - 0.05 && t <= (p.to ?? p.t) + 0.05);
    if (i >= 0) setSel({ kind: 'pin', i });
    const where = place(i >= 0 ? pinPt(part.pins![i]) : rigNow.at[limb]);
    const time = r3(Math.round(t * 20) / 20);
    let moved = false;
    const move = (ev: PointerEvent) => {
      const [x0, y0, z0] = where(ev), q = (v: number) => r3(Math.round(v * 200) / 200);
      const x = q(x0), y = r3(Math.max(limb[1] === 'F' ? 0.02 : 0, q(y0))), z = q(z0);
      if (!moved) {
        snapshot();
        moved = true;
        if (i < 0) {
          i = (shotRef.current ? partOf(shotRef.current, actorRef.current).pins ?? [] : []).length;
          editPart(s => ({ ...s, pins: [...(s.pins ?? []), { limb, t: time, x, y, z, k: [0, 0, 0], root: [0, 0], x0: 0, s: 0 }] }));
          setSel({ kind: 'pin', i });
          return;
        }
      }
      editPart(s => ({ ...s, pins: (s.pins ?? []).map((p, j) => j === i ? { ...p, x, y, z } : p) }));
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      // where Kimodo's person should put that limb, worked out on the take that plays
      if (moved) editPart(s => ({ ...s, pins: (s.pins ?? []).map((p, j) => j === i ? pinTo(p) : p) }));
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
    editPart(s => ({ ...s, path: [...(s.path ?? []).filter(k => Math.abs(k.t - time) > 1e-3), { t: time, x: r3(Math.round(x * 100) / 100) }] }));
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
      setAllTakes(d.actors ?? { '': d.takes });
      const best = j.takes?.find(k => k.best)?.id;
      if (best) { dirty.current = true; setShot(s => s && withTake(s, j.actor, best)); }
    }).catch(e => setErr(String(e.message ?? e)));
  }, [status, name]);

  const generate = async () => {
    if (!shot || !part) return;
    setErr(null);
    try {
      // the pins worked out again on the take that plays now
      const pins = A && part.pins?.length ? part.pins.map(pinTo) : part.pins;
      const mine = (s: Shot) => ({ ...s, samples, ...(pins ? { pins } : {}) });
      dirty.current = true;
      shotRef.current = shot.actors ? { ...shot, actors: shot.actors.map(a => a.id === actorKey ? mine(a as unknown as Shot) as unknown as BeanActor : a) } : mine(shot);
      setShot(shotRef.current);
      await save();
      const { job } = await charactersApi.generate(shot.name, samples, shot.actors ? actorKey : null);
      setStatus(s => ({ server: 'up', installed: true, loaded: s?.loaded, job }));
    } catch (e) { setErr((e as Error).message); }
  };
  const cancel = () => charactersApi.cancel().then(d => setStatus(s => s && { ...s, job: d.job })).catch(e => setErr(String(e.message ?? e)));

  // ---------- keys ----------
  const removeSelected = useCallback(() => {
    if (!sel) return;
    snapshot();
    if (sel.kind === 'seg') editPart(s => s.motion.length > 1 ? { ...s, motion: s.motion.filter((_, j) => j !== sel.i) } : s);
    if (sel.kind === 'key') editPart(s => ({ ...s, path: (s.path ?? []).filter((_, j) => j !== sel.i) }));
    if (sel.kind === 'lock') editPart(s => ({ ...s, locks: (s.locks ?? []).filter((_, j) => j !== sel.i) }));
    if (sel.kind === 'pin') editPart(s => ({ ...s, pins: (s.pins ?? []).filter((_, j) => j !== sel.i) }));
    setSel(null);
  }, [sel, snapshot, editPart]);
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
  const changed = !!part && changedSince(part, take);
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
      await charactersApi.deleteTake(name, id, shot?.actors ? actorKey : null);
      const d = await charactersApi.shot(name);
      setAllTakes(d.actors ?? { '': d.takes });
      setShot(s => s && withTake(s, actorKey || null, partOf(d.shot, actorKey || null).take));
      setModal(null);
    } catch (e) { setErr((e as Error).message); setModal(null); }
  };
  const lockedTakes = useMemo(() => new Set((part?.locks ?? []).map(l => l.take)), [part?.locks]);

  // the prompt being written, by its segment on the timeline
  const savePrompt = () => {
    if (!prompt) return;
    const sec = Math.max(0.4, Number(prompt.sec) || 0.4);
    snapshot();
    editPart(s => ({ ...s, motion: s.motion.map((g, j) => j === prompt.i ? { text: prompt.text.trim() || g.text, sec: r3(sec) } : g) }));
    setPrompt(null);
  };

  return <div className="sb ch">
    <TopBar section="characters">
      <select className="ch-select" value={name ?? ''} onChange={e => selectShot(e.target.value)} title="Shot">
        {shots.map(s => <option key={s.name} value={s.name}>{s.name}</option>)}
        <option value="+">New shot…</option>
      </select>
      <select className="ch-select ch-actor" value={actorKey} disabled={!shot?.actors} title="The actor the timeline edits: its prompts, path, pins and takes"
        onChange={e => { const id = e.target.value; setActorId(id); setSel(null); if (shot) setSamples(Number(partOf(shot, id).samples ?? 3)); }}>
        {shot?.actors ? shot.actors.map(a => <option key={a.id} value={a.id}>{a.id}</option>) : <option value="">bean</option>}
      </select>
      <select className="ch-select" value={takeId ?? ''} disabled={!takes.length} title="The take that plays: every generation keeps all its samples"
        onChange={e => { const id = e.target.value; dirty.current = true; setShot(s => s && withTake(s, actorKey || null, id)); }}>
        {!takes.length && <option value="">No takes yet</option>}
        {!takeId && takes.length > 0 && <option value="">No take</option>}
        {takes.map(k => <option key={k.id} value={k.id}>{takeLabel(k)}</option>)}
      </select>
      <button type="button" className="panel-toggle head-icon" aria-label="Delete this take" disabled={!takeId || lockedTakes.has(takeId)}
        data-tooltip={takeId && lockedTakes.has(takeId) ? 'A kept range reads this take' : 'Delete this take'}
        onClick={() => takeId && setModal({ kind: 'delete', take: takeId })}><Trash2 /></button>
      <div className="spacer" />
      <button type="button" className="panel-toggle head-icon" aria-pressed={round} aria-label="3D view" onClick={() => setRound(r => !r)}
        data-tooltip="3D view: the stage as a 3D scene from anywhere, beside what the shot's camera sees">
        <Box />
      </button>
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
      <div className="ch-views">
      <div className="ch-free" ref={freePane} hidden={!round} onPointerDown={pressFree} onDoubleClick={() => { setFreeMode('free'); setOrbit(null); }}
        title="Drag moves · ⌘-drag turns · scroll goes closer · double-click starts over">
        <canvas ref={freeCanvas} aria-label="The shot's stage as a 3D scene" />
        {round && shot && bean.current && <svg className="ch-overlay">
          {(part?.pins ?? []).map((p, i) => {
            const b = bean.current!, pt = pinPt(p), at = b.freePx(...pt), floor = b.freePx(pt[0], 0, pt[2]);
            if (!at) return null;
            const w = A?.pinWeight(p, tc) ?? 0, end = p.to ?? p.t, on = sel?.kind === 'pin' && sel.i === i;
            return <g key={`pin${i}`} className={`ch-pinmark ${limbKind(p.limb)}${on ? ' sel' : ''}`} style={{ opacity: 0.35 + 0.65 * w }}
              onPointerDown={e => dragPin(e, p.limb, i, inFree(e))} onDoubleClick={e => e.stopPropagation()}>
              <title>{`${LIMB_NAME[p.limb]} here at ${p.t.toFixed(2)}${end > p.t ? `–${end.toFixed(2)}` : ''} s. Drag to move it across this view (Front, Side or Top: along two axes); Delete removes it.`}</title>
              {/* a line down to the floor shows where it is in depth */}
              {floor && <><line className="ch-drop" x1={at[0]} y1={at[1]} x2={floor[0]} y2={floor[1]} /><circle className="ch-floor" cx={floor[0]} cy={floor[1]} r={2.5} /></>}
              <circle cx={at[0]} cy={at[1]} r={8} />
              {(w > 0.01 || on) && <text x={at[0]} y={at[1] - 13}>{`${p.limb} ${p.t.toFixed(1)}`}</text>}
            </g>;
          })}
          {!playing && rigNow && freeLimbs.map(l => {
            const at = bean.current!.freePx(...rigNow.at[l]);
            return at && <circle key={l} className={`ch-limb ${limbKind(l)}`} cx={at[0]} cy={at[1]} r={7}
              onPointerDown={e => dragPin(e, l, null, inFree(e))} onDoubleClick={e => e.stopPropagation()}>
              <title>{`Drag the ${LIMB_NAME[l]} to pin it there at ${tc.toFixed(2)} s`}</title>
            </circle>;
          })}
        </svg>}
        <div className="camera-views" role="radiogroup" aria-label="Look from" onPointerDown={e => e.stopPropagation()} onDoubleClick={e => e.stopPropagation()}>
          {(Object.keys(FREE_LABELS) as FreeMode[]).map(m => <button key={m} type="button" role="radio" aria-checked={freeMode === m}
            aria-label={FREE_LABELS[m][1]} title={FREE_LABELS[m][1]} onClick={() => lookFrom(m)}>{FREE_LABELS[m][0]}</button>)}
        </div>
      </div>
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
          {(part?.pins ?? []).map((p, i) => {
            const [x, y] = shotPx(pinPt(p)), w = A?.pinWeight(p, tc) ?? 0, end = p.to ?? p.t;
            return <g key={`pin${i}`} className={`ch-pinmark ${limbKind(p.limb)}${sel?.kind === 'pin' && sel.i === i ? ' sel' : ''}`} style={{ opacity: 0.35 + 0.65 * w }}
              onPointerDown={e => dragPin(e, p.limb, i, inShot())} onDoubleClick={e => e.stopPropagation()}>
              <title>{`${LIMB_NAME[p.limb]} here at ${p.t.toFixed(2)}${end > p.t ? `–${end.toFixed(2)}` : ''} s. Drag to move it at its depth (the 3D view moves it in depth too); Delete removes it.`}</title>
              <circle cx={x} cy={y} r={8} />
              {/* labelled while it holds or is picked: several pins on one spot (a laugh's) stay readable */}
              {(w > 0.01 || (sel?.kind === 'pin' && sel.i === i)) && <text x={x} y={y - 13}>{`${p.limb} ${p.t.toFixed(1)}`}</text>}
            </g>;
          })}
          {!playing && rigNow && freeLimbs.map(l => {
            const [x, y] = shotPx(rigNow.at[l]);
            return <circle key={l} className={`ch-limb ${limbKind(l)}`} cx={x} cy={y} r={7}
              onPointerDown={e => dragPin(e, l, null, inShot())} onDoubleClick={e => e.stopPropagation()}>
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
      </div>

      {shot && part && <ShotTimeline
        duration={duration} fps={fps} t={t} playing={playing}
        onSeek={v => { setPlaying(false); setT(v); }} onTogglePlay={() => setPlaying(p => !p)}
        motion={part.motion} keys={keys} locks={part.locks ?? []} pins={part.pins ?? []} marks={clip || shot.actors ? bean.current?.marks ?? [] : []}
        words={voice?.words ?? []}
        take={takeId} sel={sel} onSel={setSel} snapshot={snapshot} edit={editPart} xAt={xAt}
        onEditPrompt={i => setPrompt({ i, text: part.motion[i].text, sec: String(part.motion[i].sec) })}
        onAddPrompt={() => { snapshot(); editPart(s => ({ ...s, motion: [...s.motion, { text: 'A person stands still.', sec: 2 }] })); setPrompt({ i: part.motion.length, text: 'A person stands still.', sec: '2' }); }}
      />}
    </main>
  </div>;
}
