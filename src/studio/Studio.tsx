import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CAMERA_ID, ID_PATTERN, compile, round, validateScene, type SceneDoc, type Step, type Vec3 } from '../engine';
import { api, onServerEvent, type SceneSummary } from './api';
import { clock } from './clock';
import { alignObjects, distributeObjects, duplicateObject, groupObjects, makeObject, removeObject, renameObject, setObjectBaseWorldTransform, upsertKeyframe } from './doc';
import { captionsVtt, download, narrationNotes, recordWebm, snapshot } from './exporter';
import { clearDraft, readDraft, writeDraft } from './drafts';
import Inspector, { selectedObjectIds, type Selection } from './Inspector';
import Sidebar from './Sidebar';
import Timeline from './Timeline';
import Viewport, { type GizmoMode, type Mode, type TransformChange, type View, type ViewportApi } from './Viewport';
import NewSceneDialog from './NewSceneDialog';
import ExportDialog, { type ExportRequest } from './ExportDialog';
import StoryboardDialog from './StoryboardDialog';

type SaveState = 'saved' | 'pending' | 'saving' | 'invalid' | 'error';
type HistoryState = { past: SceneDoc[]; future: SceneDoc[]; key: string; at: number };
type SceneSession = { doc: SceneDoc; history: HistoryState; save: SaveState };
const LAST_SCENE = 'cs-motion.last-scene';
const GIZMO_PROP = { translate: 'position', rotate: 'rotation', scale: 'scale' } as const;

const isTyping = (el: EventTarget | null) => el instanceof HTMLElement && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName));
const compact = (prop: string, v: unknown) => prop === 'scale' && Array.isArray(v) && v.every(x => x === v[0]) ? v[0] : v;
const stepId = () => `step-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

export default function Studio() {
  const [scenes, setScenes] = useState<SceneSummary[]>([]);
  const [name, setName] = useState<string | null>(null);
  const [doc, setDocState] = useState<SceneDoc | null>(null);
  const docRef = useRef<SceneDoc | null>(null);
  const history = useRef<HistoryState>({ past: [], future: [], key: '', at: 0 });
  const sessions = useRef(new Map<string, SceneSession>());
  const revision = useRef(0);
  const [save, setSave] = useState<SaveState>('saved');
  const [notice, setNotice] = useState('');
  const [conflict, setConflict] = useState<SceneDoc | null>(null);
  const [mode, setMode] = useState<Mode>('animate');
  const [view, setView] = useState<View>('scene');
  const [gizmo, setGizmo] = useState<GizmoMode>('translate');
  const [selection, setSelection] = useState<Selection>(null);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [loop, setLoop] = useState(false);
  const [loopRange, setLoopRange] = useState<[number, number] | null>(null);
  const [showRef, setShowRef] = useState(true);
  const [refOpacity, setRefOpacity] = useState(0.45);
  const [guides, setGuides] = useState(false);
  const [leftOpen, setLeftOpen] = useState(() => window.innerWidth >= 900);
  const [rightOpen, setRightOpen] = useState(() => window.innerWidth >= 760);
  const [focusMode, setFocusMode] = useState(false);
  const [sideWidth, setSideWidth] = useState(236);
  const [inspectorWidth, setInspectorWidth] = useState(300);
  const [hiddenIds, setHiddenIds] = useState(() => new Set<string>());
  const [lockedIds, setLockedIds] = useState(() => new Set<string>());
  const [soloId, setSoloId] = useState<string | null>(null);
  const [exporting, setExporting] = useState<string | null>(null);
  const [menu, setMenu] = useState<'help' | null>(null);
  const [creating, setCreating] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [storyboardOpen, setStoryboardOpen] = useState(false);
  const exportAbort = useRef<AbortController | null>(null);
  const importRef = useRef<HTMLInputElement>(null);
  const viewport = useRef<ViewportApi | null>(null);
  const dragKey = useRef(0);
  const openRequest = useRef(0);

  const compiled = useMemo(() => doc && compile(doc), [doc]);
  const validation = useMemo(() => doc ? validateScene(doc) : { ok: true, errors: [], warnings: [] }, [doc]);
  const saveRef = useRef(save);
  saveRef.current = save;
  const setSaveState = (next: SaveState) => { saveRef.current = next; setSave(next); };

  const setDoc = (next: SceneDoc) => { docRef.current = next; setDocState(next); };

  /** Every change goes through here: history (coalesced by key), then autosave. */
  const edit = useCallback((recipe: (d: SceneDoc) => void, key = '') => {
    const prev = docRef.current;
    if (!prev) return;
    const next = structuredClone(prev);
    recipe(next);
    const h = history.current, now = performance.now();
    if (!key || key !== h.key || now - h.at > 1500) { h.past.push(prev); if (h.past.length > 200) h.past.shift(); }
    h.key = key; h.at = now; h.future = [];
    setDoc(next);
    revision.current++;
    setSaveState('pending');
    if (name && !writeDraft(name, next)) setNotice('This browser could not keep a recovery draft. Valid changes will still save to disk.');
  }, [name]);

  const undo = useCallback(() => {
    const h = history.current, cur = docRef.current;
    const prev = h.past.pop();
    if (!prev || !cur) return;
    h.future.push(cur); h.key = '';
    setDoc(prev); revision.current++; setSaveState('pending'); if (name) writeDraft(name, prev);
  }, [name]);
  const redo = useCallback(() => {
    const h = history.current, cur = docRef.current;
    const next = h.future.pop();
    if (!next || !cur) return;
    h.past.push(cur); h.key = '';
    setDoc(next); revision.current++; setSaveState('pending'); if (name) writeDraft(name, next);
  }, [name]);

  const refreshList = useCallback(() => api.list().then(setScenes).catch(e => setNotice(`Could not list scenes: ${e.message}`)), []);

  const stash = useCallback(() => {
    const current = docRef.current;
    if (!name || !current) return;
    if (saveRef.current === 'saved') sessions.current.delete(name);
    else sessions.current.set(name, { doc: current, history: structuredClone(history.current), save: saveRef.current });
  }, [name]);

  const flush = useCallback(async () => {
    const d = docRef.current;
    if (!name || !d || saveRef.current === 'saved' || saveRef.current === 'invalid') return true;
    if (!validateScene(d).ok) { setSaveState('invalid'); return true; }
    const rev = revision.current;
    setSaveState('saving');
    try {
      await api.save(name, d);
      if (revision.current === rev && docRef.current === d) { setSaveState('saved'); clearDraft(name); sessions.current.delete(name); }
      return true;
    } catch (e) {
      setSaveState('error');
      writeDraft(name, d);
      setNotice(`Save failed; your recovery draft is still available: ${(e as Error).message}`);
      return false;
    }
  }, [name]);

  const open = useCallback(async (next: string, why = '') => {
    // Opens can overlap (a quick second click, a slow disk): only the latest request may apply, or a
    // late response would replace the scene the user switched to and later edits would land in it.
    const request = ++openRequest.current;
    const saved = await flush();
    if (request !== openRequest.current) return;
    stash();
    try {
      const session = sessions.current.get(next);
      const stored = session ? null : readDraft(next);
      const d = session?.doc ?? stored ?? await api.read(next);
      if (request !== openRequest.current) return;
      setName(next);
      setDoc(d);
      history.current = session?.history ?? { past: [], future: [], key: '', at: 0 };
      revision.current++;
      setSelection(null); setPlaying(false); setConflict(null);
      setHiddenIds(new Set()); setLockedIds(new Set()); setSoloId(null); setLoopRange(null);
      clock.set(0);
      setSaveState(session?.save ?? (stored ? (validateScene(d).ok ? 'pending' : 'invalid') : (validateScene(d).ok ? 'saved' : 'invalid')));
      const url = new URL(location.href);
      url.searchParams.set('scene', next);
      window.history.replaceState(null, '', url);
      try { localStorage.setItem(LAST_SCENE, next); } catch { /* optional */ }
      setNotice(why || (session || stored ? `Restored your unsaved draft for ${next}.` : !saved ? 'The previous scene still has an unsaved recovery draft.' : ''));
    } catch (e) {
      setNotice(`Could not open ${next}: ${(e as Error).message}`);
    }
  }, [flush, stash]);

  // First load: ?scene=, then the last scene opened, then the first one.
  useEffect(() => {
    api.list().then(list => {
      setScenes(list);
      let last: string | null = null;
      try { last = localStorage.getItem(LAST_SCENE); } catch { /* optional */ }
      const wanted = new URL(location.href).searchParams.get('scene');
      const pick = [wanted, last, list[0]?.name].find(n => n && list.some(s => s.name === n));
      if (pick) open(pick);
    }).catch(e => setNotice(`Studio API unavailable: ${e.message}`));
  }, []);

  // Autosave valid documents shortly after the last edit.
  useEffect(() => {
    if (!doc || !name || save !== 'pending') return;
    if (!validation.ok) { setSaveState('invalid'); return; }
    const rev = revision.current;
    const timer = setTimeout(async () => {
      setSaveState('saving');
      try {
        await api.save(name, doc);
        if (revision.current === rev && docRef.current === doc) { setSaveState('saved'); clearDraft(name); sessions.current.delete(name); }
        refreshList();
      }
      catch (e) { if (docRef.current === doc) setSaveState('error'); writeDraft(name, doc); setNotice(`Save failed; your recovery draft is still available: ${(e as Error).message}`); }
    }, 450);
    return () => clearTimeout(timer);
  }, [doc, name, save, validation.ok]);

  // Live updates from disk (Claude, another tab, an editor) and "open" requests from the MCP server.
  useEffect(() => {
    const offChanged = onServerEvent<{ name: string; removed: boolean }>('cs-motion:scene-changed', async ev => {
      refreshList();
      if (ev.name !== name || ev.removed) return;
      let disk: SceneDoc;
      try { disk = await api.read(ev.name); } catch (e) { setNotice(`${ev.name}.json changed but could not be read: ${(e as Error).message}`); return; }
      if (saveRef.current !== 'saved') { setConflict(disk); return; }
      const cur = docRef.current;
      if (cur) { history.current.past.push(cur); history.current.key = ''; }
      setDoc(disk);
      setSaveState(validateScene(disk).ok ? 'saved' : 'invalid');
      setNotice('Scene updated from disk. Undo (⌘Z) reverts the change.');
    });
    const offList = onServerEvent('cs-motion:scene-list', () => refreshList());
    const offOpen = onServerEvent<{ name: string }>('cs-motion:open', ev => { refreshList().then(() => open(ev.name, `Opened ${ev.name} for you.`)); });
    return () => { offChanged(); offList(); offOpen(); };
  }, [name, open, refreshList]);

  useEffect(() => { if (!notice) return; const t = setTimeout(() => setNotice(''), 6000); return () => clearTimeout(t); }, [notice]);

  // Playback advances the shared clock; the viewport and timeline read it every frame.
  useEffect(() => {
    if (!playing || !compiled) return;
    let last = performance.now(), raf = 0;
    const tick = (now: number) => {
      let t = clock.get() + ((now - last) / 1000) * speed;
      last = now;
      const [start, end] = loopRange ?? [0, compiled.duration];
      if (t >= end) {
        if (loop) t = start + (t - end);
        else { clock.set(end); setPlaying(false); return; }
      }
      clock.set(t);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed, loop, loopRange, compiled]);

  const togglePlay = useCallback(() => {
    if (!compiled) return;
    setMode('animate');
    setPlaying(p => {
      const [start, end] = loopRange ?? [0, compiled.duration];
      if (!p && clock.get() >= end - 1e-3) clock.set(start);
      return !p;
    });
  }, [compiled, loopRange]);

  const seek = useCallback((t: number) => { setPlaying(false); setMode('animate'); clock.set(round(t, 3)); }, []);

  // ---------- edits ----------

  const keyTime = () => round(clock.get(), 2);
  const editsBase = () => mode === 'setup';

  const onObjectProp = (id: string, prop: string, value: unknown) => {
    if (editsBase()) edit(d => { const o = d.objects.find(x => x.id === id); if (o) o[prop] = compact(prop, value); }, `prop:${id}:${prop}`);
    else {
      const t = keyTime();
      clock.set(t);
      edit(d => { upsertKeyframe(d, compile(d), id, { [prop]: compact(prop, value) }, t); }, `key:${id}:${prop}:${t}`);
    }
  };

  const onTransform = (id: string, change: TransformChange, phase: 'start' | 'move' | 'end') => {
    if (phase === 'start') dragKey.current++;
    const prop = GIZMO_PROP[gizmo];
    const value = compact(prop, change[prop]);
    const key = `drag:${dragKey.current}`;
    if (editsBase()) edit(d => { const o = d.objects.find(x => x.id === id); if (o) o[prop] = value; }, key);
    else {
      const t = keyTime();
      if (phase === 'start') clock.set(t);
      edit(d => { upsertKeyframe(d, compile(d), id, { [prop]: value }, t); }, key);
    }
  };

  const onRename = (id: string, next: string) => {
    if (!ID_PATTERN.test(next)) return 'Use letters, digits, _ and -, not starting with a digit.';
    if (next === CAMERA_ID) return '"camera" is reserved.';
    if (docRef.current?.objects.some(o => o.id === next)) return `"${next}" already exists.`;
    edit(d => renameObject(d, id, next));
    setSelection({ kind: 'object', id: next });
    return null;
  };

  const onParent = (id: string, parent: string | null) => {
    const d0 = docRef.current!;
    for (let p: string | undefined = parent ?? undefined; p; p = d0.objects.find(o => o.id === p)?.parent) if (p === id) { setNotice('An object cannot be inside its own child.'); return; }
    edit(d => { const o = d.objects.find(x => x.id === id)!; if (parent) o.parent = parent; else delete o.parent; });
  };

  const onAdd = (type: string) => {
    let id = '';
    edit(d => { const o = makeObject(d, type, compiled?.cameraBase.lookAt.map(v => round(v, 2)) as Vec3); id = o.id; d.objects.push(o); });
    setSelection({ kind: 'object', id });
  };

  const onDelete = (id: string) => { if (compiled) { edit(d => removeObject(d, id, compiled)); setSelection(null); } };
  const onDuplicate = (id: string) => { let copy: string | null = null; edit(d => { copy = duplicateObject(d, id); }); if (copy) setSelection({ kind: 'object', id: copy }); };
  const onDeleteMany = (ids: string[]) => {
    edit(d => { for (const id of ids) if (d.objects.some(o => o.id === id)) removeObject(d, id, compile(d)); });
    setSelection(null);
  };
  const onGroup = (ids: string[]) => {
    let group: string | null = null;
    edit(d => { group = groupObjects(d, compile(d), ids); });
    if (group) setSelection({ kind: 'object', id: group });
  };
  const onAlign = (ids: string[], axis: 0 | 1 | 2) => edit(d => alignObjects(d, compile(d), ids, axis));
  const onDistribute = (ids: string[], axis: 0 | 1 | 2) => edit(d => distributeObjects(d, compile(d), ids, axis));
  const onAddStep = (step: Step) => {
    let index = 0;
    edit(d => { index = d.timeline.length; d.timeline.push({ ...step, id: step.id ?? stepId() }); });
    setSelection({ kind: 'step', index });
  };

  const selectObject = (id: string | null, additive = false) => {
    if (!id) { if (!additive) setSelection(null); return; }
    if (!additive || selection?.kind !== 'object') { setSelection({ kind: 'object', id }); return; }
    const ids = selectedObjectIds(selection);
    const next = ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id];
    setSelection(next.length ? { kind: 'object', id: next.at(-1)!, ids: next } : null);
  };

  const onStepAction = (index: number, action: 'delete' | 'duplicate' | 'up' | 'down') => {
    edit(d => {
      const tl = d.timeline;
      if (action === 'delete') tl.splice(index, 1);
      if (action === 'duplicate') tl.splice(index + 1, 0, { ...structuredClone(tl[index]), id: stepId() });
      if (action === 'up' && index > 0) [tl[index - 1], tl[index]] = [tl[index], tl[index - 1]];
      if (action === 'down' && index < tl.length - 1) [tl[index + 1], tl[index]] = [tl[index], tl[index + 1]];
    });
    setSelection(action === 'delete' ? null : { kind: 'step', index: action === 'up' ? index - 1 : action === 'down' ? index + 1 : action === 'duplicate' ? index + 1 : index });
  };

  const onRetime = (index: number, change: { at?: number; duration?: number }, phase: 'start' | 'move' | 'end') => {
    if (phase === 'start') dragKey.current++;
    edit(d => { Object.assign(d.timeline[index], change); }, `retime:${dragKey.current}`);
  };

  const onCameraFromView = () => {
    if (view !== 'free') { setView('free'); setNotice('Frame the shot in Free view (drag to orbit, right-drag to pan, scroll to zoom), then press "Use free-view camera" again.'); return; }
    const pose = viewport.current?.freeCamera();
    if (!pose) return;
    if (editsBase()) edit(d => { d.camera = pose; });
    else { const t = keyTime(); edit(d => { upsertKeyframe(d, compile(d), CAMERA_ID, pose, t); }); }
    setView('scene');
    setNotice(editsBase() ? 'Starting camera updated.' : `Camera keyframe added at ${keyTime().toFixed(2)}s.`);
  };

  const onNew = async () => {
    setCreating(true);
  };

  const createScene = async (file: string, scene: SceneDoc) => {
    await api.save(file, scene);
    setCreating(false);
    await refreshList();
    await open(file, `Created ${scene.title}.`);
  };

  const importScene = async (file: File) => {
    try {
      const scene = JSON.parse(await file.text()) as SceneDoc;
      const result = validateScene(scene);
      if (!result.ok) throw new Error(result.errors[0]?.message ?? 'Invalid scene file.');
      const base = file.name.replace(/\.json$/i, '').toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-|-$/g, '').slice(0, 54) || 'imported-scene';
      let next = base, n = 2;
      while (scenes.some(item => item.name === next)) next = `${base}-${n++}`;
      await api.save(next, scene); await refreshList(); await open(next, `Imported ${file.name}.`);
    } catch (e) { setNotice(`Import failed: ${(e as Error).message}`); }
    if (importRef.current) importRef.current.value = '';
  };

  const exportAs = async (request: ExportRequest) => {
    if (!compiled || !name || !doc) return;
    try {
      if (request.kind === 'json') { download(new Blob([JSON.stringify(doc, null, 2)], { type: 'application/json' }), `${name}.json`); setExportOpen(false); return; }
      if (request.kind === 'vtt') { download(new Blob([captionsVtt(compiled)], { type: 'text/vtt' }), `${name}.vtt`); setExportOpen(false); return; }
      if (request.kind === 'notes') { download(new Blob([narrationNotes(doc, compiled)], { type: 'text/markdown' }), `${name}-notes.md`); setExportOpen(false); return; }
      if (request.kind === 'png') { download(await snapshot(compiled, clock.get(), mode === 'setup', request.width), `${name}-${clock.get().toFixed(2)}s-${request.width}x${request.height}.png`); setExportOpen(false); return; }
      setPlaying(false);
      setExporting('Recording 0%');
      exportAbort.current = new AbortController();
      const blob = await recordWebm(compiled, { width: request.width, fps: request.fps, from: request.from, to: request.to, audio: request.audio, audioOffset: request.audioOffset, audioVolume: request.audioVolume, signal: exportAbort.current.signal, onProgress: f => setExporting(`Recording ${Math.round(f * 100)}%`) });
      download(blob, `${name}.webm`);
      setNotice(`Saved ${name}.webm (${(blob.size / 1e6).toFixed(1)} MB).`);
      setExportOpen(false);
    } catch (e) { setNotice((e as Error).name === 'AbortError' ? 'Export canceled.' : `Export failed: ${(e as Error).message}`); }
    finally { setExporting(null); exportAbort.current = null; }
  };

  // ---------- keyboard ----------

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === 'z') { if (isTyping(e.target)) return; e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
      if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); return; }
      if (isTyping(e.target) || !compiled) return;
      if (mod && e.key.toLowerCase() === 'd' && selection?.kind === 'object') { e.preventDefault(); onDuplicate(selection.id); return; }
      if (mod) return;
      const k = e.key;
      if (k === ' ') { e.preventDefault(); togglePlay(); }
      else if (k === 'Home') seek(0);
      else if (k === 'End') seek(compiled.duration);
      else if (k === 'ArrowLeft' || k === 'ArrowRight') { e.preventDefault(); seek(Math.max(0, Math.min(compiled.duration, clock.get() + (k === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 1 : 0.1)))); }
      else if (k === 'w' || k === 'W') setGizmo('translate');
      else if (k === 'e' || k === 'E') setGizmo('rotate');
      else if (k === 'r' || k === 'R') setGizmo('scale');
      else if (k === 'm' || k === 'M') { setPlaying(false); setMode(m => m === 'setup' ? 'animate' : 'setup'); }
      else if (k === 'v' || k === 'V') setView(v => v === 'scene' ? 'free' : 'scene');
      else if (k === 'f' || k === 'F') viewport.current?.focusSelected();
      else if (k === 'p' || k === 'P') { setPlaying(false); setFocusMode(value => !value); }
      else if (k === 'Escape') {
        if (focusMode) setFocusMode(false);
        else if (exporting) exportAbort.current?.abort();
        else { setSelection(null); setMenu(null); setExportOpen(false); setCreating(false); setStoryboardOpen(false); }
      }
      else if ((k === 'Delete' || k === 'Backspace') && selection) {
        e.preventDefault();
        if (selection.kind === 'object') onDelete(selection.id); else onStepAction(selection.index, 'delete');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Hooks must run on every render, so this stays above the loading-state return below.
  const editorHidden = useMemo(() => {
    if (!soloId || !compiled) return hiddenIds;
    const visible = new Set<string>([soloId]);
    for (let p = compiled.parents[soloId]; p; p = compiled.parents[p]) visible.add(p);
    let changed = true;
    while (changed) { changed = false; for (const id of compiled.order) if (compiled.parents[id] && visible.has(compiled.parents[id]!) && !visible.has(id)) { visible.add(id); changed = true; } }
    return new Set(compiled.order.filter(id => !visible.has(id) || hiddenIds.has(id)));
  }, [compiled, hiddenIds, soloId]);

  if (!doc || !compiled || !name) {
    return <div className="studio empty"><div className="empty-card"><Brand /><p>{notice || 'Loading scenes…'}</p>{!scenes.length && <button className="btn primary" onClick={onNew}>Create a scene</button>}</div></div>;
  }

  const ref = doc.meta?.reference && showRef ? {
    src: `/scenes/${String(doc.meta.reference).replace(/^\.?\//, '')}`,
    opacity: refOpacity,
    offset: (Array.isArray(doc.meta.referenceOffset) ? doc.meta.referenceOffset : [0, 0]) as [number, number],
    scale: typeof doc.meta.referenceScale === 'number' ? doc.meta.referenceScale : 1,
    blend: String(doc.meta.referenceBlend ?? 'screen') as React.CSSProperties['mixBlendMode'],
  } : null;
  const selectedIds = selectedObjectIds(selection);
  const selectedId = selectedIds.at(-1) ?? null;
  const saveLabel = { saved: 'Saved', pending: 'Unsaved', saving: 'Saving…', invalid: `${validation.errors.length} error${validation.errors.length === 1 ? '' : 's'} — not saved`, error: 'Save failed' }[save];

  return (
    <div className={`studio${leftOpen ? '' : ' side-collapsed'}${rightOpen ? '' : ' inspector-collapsed'}${focusMode ? ' focus-mode' : ''}`} style={{ '--side-width': `${sideWidth}px`, '--inspector-width': `${inspectorWidth}px` } as React.CSSProperties}>
      <header className="topbar">
        <Brand />
        <button className={`icon-btn panel-toggle${leftOpen ? ' on' : ''}`} aria-label="Toggle scenes and objects" onClick={() => setLeftOpen(value => !value)}>☰</button>
        <div className="doc-title"><strong>{doc.title}</strong><span className="mono muted">scenes/{name}.json</span></div>
        <button className={`save-state ${save}`} role="status" title={save === 'error' ? 'Retry saving' : save === 'invalid' ? 'Show scene issues' : undefined} onClick={() => { if (save === 'error') setSaveState('pending'); else if (save === 'invalid') setSelection(null); }}>{saveLabel}</button>
        <div className="tool-group" role="group" aria-label="History">
          <button className="icon-btn" onClick={undo} disabled={!history.current.past.length} aria-label="Undo" title="Undo (⌘Z)"><svg viewBox="0 0 16 16"><path d="M6 3 2 7l4 4M2.5 7H10a4 4 0 0 1 0 8H8" fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
          <button className="icon-btn" onClick={redo} disabled={!history.current.future.length} aria-label="Redo" title="Redo (⇧⌘Z)"><svg viewBox="0 0 16 16"><path d="m10 3 4 4-4 4m3.5-4H6a4 4 0 0 0 0 8h2" fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
        </div>
        <div className="segmented" role="radiogroup" aria-label="Gizmo">
          {(['translate', 'rotate', 'scale'] as const).map((g, i) => <button key={g} role="radio" aria-checked={gizmo === g} className={gizmo === g ? 'on' : ''} onClick={() => setGizmo(g)} title={`${g} (${'WER'[i]})`}>{['Move', 'Rotate', 'Scale'][i]}</button>)}
        </div>
        <div className="segmented" role="radiogroup" aria-label="Camera view">
          <button role="radio" aria-checked={view === 'scene'} className={view === 'scene' ? 'on' : ''} onClick={() => setView('scene')} title="See through the animated scene camera (V)">Scene cam</button>
          <button role="radio" aria-checked={view === 'free'} className={view === 'free' ? 'on' : ''} onClick={() => setView('free')} title="Orbit freely to inspect and frame shots (V)">Free cam</button>
        </div>
        {doc.meta?.reference !== undefined && <button className={`btn ghost${showRef ? ' on' : ''}`} onClick={() => setShowRef(s => !s)}>Reference</button>}
        <div className="spacer" />
        <a className="btn generate-link" href="/storyboard.html">Storyboard</a>
        <a className="btn generate-link" href="/generate.html">Generate</a>
        <button className="btn" onClick={() => setStoryboardOpen(true)} title="Every scene in order, as one sequence">Sequence</button>
        <button className={`btn ghost${focusMode ? ' on' : ''}`} onClick={() => { setPlaying(false); setFocusMode(true); }} title="Clean presentation view (P)">Present</button>
        <button className={`icon-btn panel-toggle${rightOpen ? ' on' : ''}`} aria-label="Toggle inspector" onClick={() => setRightOpen(value => !value)}>◫</button>
        <input ref={importRef} className="visually-hidden" type="file" accept="application/json,.json" aria-label="Import scene JSON" onChange={e => { const file = e.target.files?.[0]; if (file) importScene(file); }} />
        <button className="btn" onClick={() => importRef.current?.click()}>Import</button>
        <div className="menu-anchor">
          <button className="btn" aria-expanded={menu === 'help'} onClick={() => setMenu(m => m === 'help' ? null : 'help')}>Shortcuts</button>
          {menu === 'help' && <Shortcuts onClose={() => setMenu(null)} />}
        </div>
        <button className="btn primary" aria-expanded={exportOpen} onClick={() => setExportOpen(true)}>{exporting ?? 'Export'}</button>
      </header>

      {conflict && (
        <div className="banner" role="alert">
          <span>This scene changed on disk while you had unsaved edits.</span>
          <button className="btn" onClick={() => { const cur = docRef.current; if (cur) history.current.past.push(cur); setDoc(conflict); setConflict(null); setSaveState('saved'); if (name) clearDraft(name); }}>Load disk version</button>
          <button className="btn" onClick={() => { setConflict(null); setSaveState('pending'); }}>Keep mine</button>
        </div>
      )}

      <Sidebar scenes={scenes} current={name} doc={doc} compiled={compiled} selection={selection}
        onOpen={n => open(n)} onNew={onNew} onSelect={setSelection} onSelectObject={selectObject} onAdd={onAdd}
        hiddenIds={hiddenIds} lockedIds={lockedIds} soloId={soloId}
        onToggleHidden={id => setHiddenIds(current => { const next = new Set(current); if (next.has(id)) next.delete(id); else next.add(id); return next; })}
        onToggleLocked={id => setLockedIds(current => { const next = new Set(current); if (next.has(id)) next.delete(id); else next.add(id); return next; })}
        onSolo={id => setSoloId(current => current === id ? null : id)} />
      {leftOpen && !focusMode && <ResizeHandle side="left" onResize={delta => setSideWidth(width => Math.max(180, Math.min(420, width + delta)))} />}

      <main className="stage-area">
        <Viewport compiled={compiled} mode={mode} view={view} gizmo={gizmo} selectedId={selectedId} reference={ref} guides={guides} hiddenIds={editorHidden} lockedIds={lockedIds}
          onSelect={selectObject} onTransform={onTransform} apiRef={viewport} />
        {notice && <div className="toast" role="status">{notice}</div>}
        {focusMode && <button className="focus-exit btn" onClick={() => setFocusMode(false)}>Exit presentation <kbd>Esc</kbd></button>}
      </main>

      <Inspector doc={doc} sceneName={name} compiled={compiled} mode={mode} playing={playing} selection={selection} validation={validation} reference={ref} guides={guides}
        onObjectProp={onObjectProp} onObjectWorldProp={(id, prop, value) => edit(d => setObjectBaseWorldTransform(d, compile(d), id, prop, value), `world:${id}:${prop}`)} onRename={onRename} onParent={onParent} onDelete={onDelete} onDuplicate={onDuplicate}
        onStep={(i, s: Step) => edit(d => { d.timeline[i] = s; }, `step:${i}`)} onAddStep={onAddStep} onStepAction={onStepAction}
        onGroup={onGroup} onAlign={onAlign} onDistribute={onDistribute} onDeleteMany={onDeleteMany}
        onScene={(recipe, key) => edit(recipe, `scene:${key}`)} onCameraFromView={onCameraFromView}
        onReplaceScene={next => edit(d => { for (const key of Object.keys(d)) delete (d as unknown as Record<string, unknown>)[key]; Object.assign(d, next); }, 'scene:template')}
        onCheckpoint={async () => {
          if (!validation.ok) { setNotice('Fix validation errors before creating a checkpoint.'); return; }
          if (await flush()) { await api.checkpoint(name); setNotice('Checkpoint created.'); }
        }}
        onReferenceOpacity={setRefOpacity} onUploadReference={async file => { try { const result = await api.uploadReference(file); edit(d => { d.meta = { ...d.meta, reference: result.path }; }, 'scene:reference'); setShowRef(true); } catch (e) { setNotice(`Reference upload failed: ${(e as Error).message}`); } }} onGuides={setGuides} onSelect={setSelection} />
      {rightOpen && !focusMode && <ResizeHandle side="right" onResize={delta => setInspectorWidth(width => Math.max(240, Math.min(520, width - delta)))} />}

      <Timeline compiled={compiled} doc={doc} playing={playing} speed={speed} loop={loop} mode={mode}
        loopRange={loopRange} selectedStep={selection?.kind === 'step' ? selection.index : null} selectedId={selectedId} selectedIds={selectedIds}
        onTogglePlay={togglePlay} onSeek={seek} onSpeed={setSpeed} onLoop={setLoop} onLoopRange={range => { setLoopRange(range); if (range) { setLoop(true); seek(range[0]); } }}
        onMode={m => { setPlaying(false); setMode(m); }} onSelectStep={i => setSelection({ kind: 'step', index: i })} onRetime={onRetime} />
      {creating && <NewSceneDialog existing={scenes.map(scene => scene.name)} onCancel={() => setCreating(false)} onCreate={createScene} />}
      {exportOpen && <ExportDialog compiled={compiled} loopRange={loopRange} busy={exporting} onClose={() => setExportOpen(false)} onExport={exportAs} onCancel={() => exportAbort.current?.abort()} />}
      {storyboardOpen && <StoryboardDialog scenes={scenes} currentName={name} currentDoc={doc} onClose={() => setStoryboardOpen(false)} onOpen={next => { setStoryboardOpen(false); open(next); }} />}
    </div>
  );
}

function Brand() {
  return <div className="brand"><span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>CS Motion <span className="brand-light">Studio</span></div>;
}

function Shortcuts({ onClose }: { onClose(): void }) {
  const rows: [string, string][] = [
    ['Space', 'Play / pause'], ['← →', 'Step 0.1s (⇧ 1s)'], ['Home / End', 'Start / end'], ['M', 'Setup ↔ Animate'],
    ['V', 'Scene cam ↔ Free cam'], ['W E R', 'Move / rotate / scale'], ['F', 'Focus selection (free cam)'], ['P', 'Presentation view'],
    ['⌘Z / ⇧⌘Z', 'Undo / redo'], ['⌘D', 'Duplicate object'], ['⌫', 'Delete selection'], ['Esc', 'Clear selection'],
  ];
  return <div className="menu right shortcuts" role="dialog" aria-label="Keyboard shortcuts" onMouseLeave={onClose}>
    <dl>{rows.map(([k, v]) => <div key={k}><dt><kbd>{k}</kbd></dt><dd>{v}</dd></div>)}</dl>
  </div>;
}

function ResizeHandle({ side, onResize }: { side: 'left' | 'right'; onResize(delta: number): void }) {
  return <div className={`panel-resize ${side}`} role="separator" aria-orientation="vertical" onPointerDown={e => {
    const element = e.currentTarget, start = e.clientX; element.setPointerCapture(e.pointerId);
    let previous = start;
    const move = (event: PointerEvent) => { onResize(event.clientX - previous); previous = event.clientX; };
    const up = () => { element.removeEventListener('pointermove', move); element.removeEventListener('pointerup', up); };
    element.addEventListener('pointermove', move); element.addEventListener('pointerup', up);
  }} />;
}
