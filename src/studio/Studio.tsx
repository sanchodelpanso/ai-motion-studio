import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CAMERA_ID, ID_PATTERN, compile, round, validateScene, type SceneDoc, type Step, type Vec3 } from '../engine';
import { api, onServerEvent, type SceneSummary } from './api';
import { clock } from './clock';
import { duplicateObject, makeObject, newScene, removeObject, renameObject, upsertKeyframe } from './doc';
import { download, recordWebm, snapshot } from './exporter';
import Inspector, { type Selection } from './Inspector';
import Sidebar from './Sidebar';
import Timeline from './Timeline';
import Viewport, { type GizmoMode, type Mode, type TransformChange, type View, type ViewportApi } from './Viewport';

type SaveState = 'saved' | 'pending' | 'saving' | 'invalid' | 'error';
const LAST_SCENE = 'cs-motion.last-scene';
const GIZMO_PROP = { translate: 'position', rotate: 'rotation', scale: 'scale' } as const;

const isTyping = (el: EventTarget | null) => el instanceof HTMLElement && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName));
const compact = (prop: string, v: unknown) => prop === 'scale' && Array.isArray(v) && v.every(x => x === v[0]) ? v[0] : v;

export default function Studio() {
  const [scenes, setScenes] = useState<SceneSummary[]>([]);
  const [name, setName] = useState<string | null>(null);
  const [doc, setDocState] = useState<SceneDoc | null>(null);
  const docRef = useRef<SceneDoc | null>(null);
  const history = useRef({ past: [] as SceneDoc[], future: [] as SceneDoc[], key: '', at: 0 });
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
  const [showRef, setShowRef] = useState(true);
  const [refOpacity, setRefOpacity] = useState(0.45);
  const [exporting, setExporting] = useState<string | null>(null);
  const [menu, setMenu] = useState<'export' | 'help' | null>(null);
  const viewport = useRef<ViewportApi | null>(null);
  const dragKey = useRef(0);

  const compiled = useMemo(() => doc && compile(doc), [doc]);
  const validation = useMemo(() => doc ? validateScene(doc) : { ok: true, errors: [], warnings: [] }, [doc]);
  const saveRef = useRef(save);
  saveRef.current = save;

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
    setSave('pending');
  }, []);

  const undo = useCallback(() => {
    const h = history.current, cur = docRef.current;
    const prev = h.past.pop();
    if (!prev || !cur) return;
    h.future.push(cur); h.key = '';
    setDoc(prev); setSave('pending');
  }, []);
  const redo = useCallback(() => {
    const h = history.current, cur = docRef.current;
    const next = h.future.pop();
    if (!next || !cur) return;
    h.past.push(cur); h.key = '';
    setDoc(next); setSave('pending');
  }, []);

  const refreshList = useCallback(() => api.list().then(setScenes).catch(e => setNotice(`Could not list scenes: ${e.message}`)), []);

  const flush = useCallback(async () => {
    const d = docRef.current;
    if (name && d && saveRef.current === 'pending' && validateScene(d).ok) { await api.save(name, d).catch(() => undefined); setSave('saved'); }
  }, [name]);

  const open = useCallback(async (next: string, why = '') => {
    await flush();
    try {
      const d = await api.read(next);
      setName(next);
      setDoc(d);
      history.current = { past: [], future: [], key: '', at: 0 };
      setSelection(null); setPlaying(false); setConflict(null);
      clock.set(0);
      setSave(validateScene(d).ok ? 'saved' : 'invalid');
      const url = new URL(location.href);
      url.searchParams.set('scene', next);
      window.history.replaceState(null, '', url);
      try { localStorage.setItem(LAST_SCENE, next); } catch { /* optional */ }
      setNotice(why);
    } catch (e) {
      setNotice(`Could not open ${next}: ${(e as Error).message}`);
    }
  }, [flush]);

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
    if (!validation.ok) { setSave('invalid'); return; }
    const timer = setTimeout(async () => {
      setSave('saving');
      try { await api.save(name, doc); setSave(s => s === 'saving' ? 'saved' : s); refreshList(); }
      catch (e) { setSave('error'); setNotice(`Save failed: ${(e as Error).message}`); }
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
      if (saveRef.current === 'pending' || saveRef.current === 'invalid') { setConflict(disk); return; }
      const cur = docRef.current;
      if (cur) { history.current.past.push(cur); history.current.key = ''; }
      setDoc(disk);
      setSave(validateScene(disk).ok ? 'saved' : 'invalid');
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
      if (t >= compiled.duration) {
        if (loop) t = 0;
        else { clock.set(compiled.duration); setPlaying(false); return; }
      }
      clock.set(t);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed, loop, compiled]);

  const togglePlay = useCallback(() => {
    if (!compiled) return;
    setMode('animate');
    setPlaying(p => {
      if (!p && clock.get() >= compiled.duration - 1e-3) clock.set(0);
      return !p;
    });
  }, [compiled]);

  const seek = useCallback((t: number) => { setPlaying(false); setMode('animate'); clock.set(round(t, 3)); }, []);

  // ---------- edits ----------

  const keyTime = () => round(clock.get(), 2);
  const editsBase = () => mode === 'setup' || keyTime() < 0.01;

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

  const onStepAction = (index: number, action: 'delete' | 'duplicate' | 'up' | 'down') => {
    edit(d => {
      const tl = d.timeline;
      if (action === 'delete') tl.splice(index, 1);
      if (action === 'duplicate') tl.splice(index + 1, 0, structuredClone(tl[index]));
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
    const raw = window.prompt('Name for the new scene file (lowercase, e.g. "stack-push"):');
    if (!raw) return;
    const file = raw.trim().toLowerCase().replace(/\s+/g, '-');
    if (!/^[a-z0-9][a-z0-9_-]{0,63}$/.test(file)) { setNotice('Use lowercase letters, digits, - and _.'); return; }
    if (scenes.some(s => s.name === file)) { setNotice(`${file}.json already exists.`); return; }
    await api.save(file, newScene(raw.trim()));
    await refreshList();
    open(file);
  };

  const exportAs = async (kind: 'png' | 'webm' | 'json') => {
    setMenu(null);
    if (!compiled || !name || !doc) return;
    try {
      if (kind === 'json') return download(new Blob([JSON.stringify(doc, null, 2)], { type: 'application/json' }), `${name}.json`);
      if (kind === 'png') return download(await snapshot(compiled, clock.get(), mode === 'setup'), `${name}-${clock.get().toFixed(2)}s.png`);
      setPlaying(false);
      setExporting('Recording 0%');
      const blob = await recordWebm(compiled, { onProgress: f => setExporting(`Recording ${Math.round(f * 100)}%`) });
      download(blob, `${name}.webm`);
      setNotice(`Saved ${name}.webm (${(blob.size / 1e6).toFixed(1)} MB).`);
    } catch (e) { setNotice(`Export failed: ${(e as Error).message}`); }
    finally { setExporting(null); }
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
      else if (k === 'Escape') { setSelection(null); setMenu(null); }
      else if ((k === 'Delete' || k === 'Backspace') && selection) {
        e.preventDefault();
        if (selection.kind === 'object') onDelete(selection.id); else onStepAction(selection.index, 'delete');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!doc || !compiled || !name) {
    return <div className="studio empty"><div className="empty-card"><Brand /><p>{notice || 'Loading scenes…'}</p>{!scenes.length && <button className="btn primary" onClick={onNew}>Create a scene</button>}</div></div>;
  }

  const ref = doc.meta?.reference && showRef ? { src: `/scenes/${String(doc.meta.reference).replace(/^\.?\//, '')}`, opacity: refOpacity } : null;
  const selectedId = selection?.kind === 'object' ? selection.id : null;
  const saveLabel = { saved: 'Saved', pending: 'Unsaved', saving: 'Saving…', invalid: `${validation.errors.length} error${validation.errors.length === 1 ? '' : 's'} — not saved`, error: 'Save failed' }[save];

  return (
    <div className="studio">
      <header className="topbar">
        <Brand />
        <div className="doc-title"><strong>{doc.title}</strong><span className="mono muted">scenes/{name}.json</span></div>
        <span className={`save-state ${save}`} role="status" onClick={() => save === 'invalid' && setSelection(null)}>{saveLabel}</span>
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
        <div className="menu-anchor">
          <button className="btn" aria-expanded={menu === 'help'} onClick={() => setMenu(m => m === 'help' ? null : 'help')}>Shortcuts</button>
          {menu === 'help' && <Shortcuts onClose={() => setMenu(null)} />}
        </div>
        <div className="menu-anchor">
          <button className="btn primary" aria-expanded={menu === 'export'} disabled={!!exporting} onClick={() => setMenu(m => m === 'export' ? null : 'export')}>{exporting ?? 'Export'}</button>
          {menu === 'export' && (
            <ul className="menu right" role="menu" onMouseLeave={() => setMenu(null)}>
              <li><button role="menuitem" onClick={() => exportAs('webm')}>Video (WebM, 1080p, real time)</button></li>
              <li><button role="menuitem" onClick={() => exportAs('png')}>Current frame (PNG, 1080p)</button></li>
              <li><button role="menuitem" onClick={() => exportAs('json')}>Scene file (JSON)</button></li>
            </ul>
          )}
        </div>
      </header>

      {conflict && (
        <div className="banner" role="alert">
          <span>This scene changed on disk while you had unsaved edits.</span>
          <button className="btn" onClick={() => { const cur = docRef.current; if (cur) history.current.past.push(cur); setDoc(conflict); setConflict(null); setSave('saved'); }}>Load disk version</button>
          <button className="btn" onClick={() => { setConflict(null); setSave('pending'); }}>Keep mine</button>
        </div>
      )}

      <Sidebar scenes={scenes} current={name} doc={doc} compiled={compiled} selection={selection}
        onOpen={n => open(n)} onNew={onNew} onSelect={setSelection} onAdd={onAdd} />

      <main className="stage-area">
        <Viewport compiled={compiled} mode={mode} view={view} gizmo={gizmo} selectedId={selectedId} reference={ref}
          onSelect={id => setSelection(id ? { kind: 'object', id } : null)} onTransform={onTransform} apiRef={viewport} />
        {notice && <div className="toast" role="status">{notice}</div>}
      </main>

      <Inspector doc={doc} compiled={compiled} mode={mode} playing={playing} selection={selection} validation={validation} reference={ref}
        onObjectProp={onObjectProp} onRename={onRename} onParent={onParent} onDelete={onDelete} onDuplicate={onDuplicate}
        onStep={(i, s: Step) => edit(d => { d.timeline[i] = s; }, `step:${i}`)} onStepAction={onStepAction}
        onScene={(recipe, key) => edit(recipe, `scene:${key}`)} onCameraFromView={onCameraFromView}
        onReferenceOpacity={setRefOpacity} onSelect={setSelection} />

      <Timeline compiled={compiled} doc={doc} playing={playing} speed={speed} loop={loop} mode={mode}
        selectedStep={selection?.kind === 'step' ? selection.index : null} selectedId={selectedId}
        onTogglePlay={togglePlay} onSeek={seek} onSpeed={setSpeed} onLoop={setLoop}
        onMode={m => { setPlaying(false); setMode(m); }} onSelectStep={i => setSelection({ kind: 'step', index: i })} onRetime={onRetime} />
    </div>
  );
}

function Brand() {
  return <div className="brand"><span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>CS Motion <span className="brand-light">Studio</span></div>;
}

function Shortcuts({ onClose }: { onClose(): void }) {
  const rows: [string, string][] = [
    ['Space', 'Play / pause'], ['← →', 'Step 0.1s (⇧ 1s)'], ['Home / End', 'Start / end'], ['M', 'Setup ↔ Animate'],
    ['V', 'Scene cam ↔ Free cam'], ['W E R', 'Move / rotate / scale'], ['F', 'Focus selection (free cam)'],
    ['⌘Z / ⇧⌘Z', 'Undo / redo'], ['⌘D', 'Duplicate object'], ['⌫', 'Delete selection'], ['Esc', 'Clear selection'],
  ];
  return <div className="menu right shortcuts" role="dialog" aria-label="Keyboard shortcuts" onMouseLeave={onClose}>
    <dl>{rows.map(([k, v]) => <div key={k}><dt><kbd>{k}</kbd></dt><dd>{v}</dd></div>)}</dl>
  </div>;
}
