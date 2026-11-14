// The Motion graph workspace (docs/motion-graph-plan.md): a scene as its graph of nodes, played on its voice before
// any component has code. Graph shows the nodes, what is inside what and what is timed from what; Wireframe plays
// every node as its box, through the camera or from the world with the camera's frame on it; Render draws the nodes
// whose components have code in the look, the rest as boxes, and can draw the selected node alone. Clicking a node
// anywhere shows its description, its channels now and its clips. On the timeline a clip is retimed by hand (MG-12):
// dragged, its moment moves and lands on the word it is dropped on; its end dragged, the moment stretches. The page
// solves at once while dragging, and sends the change as ops when it is dropped; ⌘Z undoes it.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { tr } from '../i18n/index.ts';
import { cameraOf, evaluate, orbitView3d, REFERENCE_VIEW } from '../mg/evaluate.ts';
import { compileComponents, paintFlat, type CompiledComponents } from '../mg/flat.ts';
import { keyOps, moveOps, spokenWords, stretchOps, wordAtOf, type SpokenWord, type Tie } from '../mg/edit.ts';
import { applyOps, refused, type Op } from '../mg/ops.ts';
import { loadMotionPlayback } from '../mg/playback.ts';
import { andSpend } from '../agents/spend.ts';
import { isWord, solveTiming, type Timing } from '../mg/time.ts';
import type { Clip, ComponentDef, Ease, FrameState, Instance, LayerState, LookPatch, MotionDoc, MotionSceneView, MotionView, Orbit3D, ParamSpec, Value, View, View3D } from '../mg/types.ts';
import { SYNC } from './sync.ts';
import { channelOf } from '../mg/validate.ts';
import { hitAt, paintWireframe, paintWorld3d, typeColour, worldView, type Hit } from '../mg/wireframe.ts';
import { Renderer3D, compile3D } from '../mg/render3d.ts';
import { lookPatchSource } from '../mg/source3d.ts';
import { LookKnobs } from './LookKnobs.tsx';
import { motionApi } from './api.ts';
import { onServerEvent } from './dev-server.ts';
import { apiFetch } from '../api-fetch.ts';
import { loadAssetImages } from './asset-images.ts';
import { useScenePlay } from './useScenePlay.ts';
import { frameOf, pad2, type StoryboardDoc } from './types.ts';
import ProducePanel from './ProducePanel.tsx';

type Mode = 'graph' | 'wire' | 'render';

/** Every layer of a frame by id, parts of higher-level components included. */
function layersById(frame: FrameState | null) {
  const out = new Map<string, LayerState>();
  const walk = (l: LayerState) => { out.set(l.id, l); l.children.forEach(walk); };
  frame?.layers.forEach(walk);
  return out;
}
const fmt = (v: unknown) => typeof v === 'number' ? (Number.isInteger(v) ? String(v) : v.toFixed(2)) : JSON.stringify(v);
const startText = (c: Clip) => {
  const s = c.start;
  return isWord(s) ? `on “${s.said}” (${s.part}, word ${s.word})` : 'with' in s ? `with ${s.with}${s.offset ? ` + ${s.offset} s` : ''}` : 'after' in s ? `after ${s.after}${s.gap ? ` + ${s.gap} s` : ''}` : `at ${s.at} s`;
};
/** What retiming needs: the graph as saved and solved, its words, and where a drag's ops go while dragging and when dropped. */
export interface Retime {
  words: SpokenWord[]; seq: MotionSceneView['seq']; timing: Timing; busy: boolean;
  drag(ops: Op[] | null): void; drop(ops: Op[], label: string): void;
}
const EASES: Ease[] = ['linear', 'ein', 'eout', 'eio', 'expo', 'bout'];
const verbText = (c: Clip) => c.verb === 'keys' ? `keys ${c.channel}` : c.verb === 'drive' ? `${c.channel} ${c.from ?? '·'} → ${c.to ?? 1}` : c.verb;

export default function MotionGraph({ doc, index, onPick, onOpenLook }: { doc: StoryboardDoc; index: number; onPick(i: number): void; onOpenLook(): void }) {
  // the stage in the board's frame (1600 × 900, or a vertical, square or 4:5 one)
  const [W, H] = frameOf(doc);
  const [data, setData] = useState<MotionView | null>(null);
  const [error, setError] = useState('');
  const [sceneId, setSceneId] = useState('');
  const [mode, setMode] = useState<Mode>('wire');
  const [eye, setEye] = useState<'camera' | 'world'>('camera');
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [clipSel, setClipSel] = useState<string | null>(null);
  const [alone, setAlone] = useState(false);
  const [compiled, setCompiled] = useState<{ scene: string; made: CompiledComponents | null; r3?: Renderer3D; missing: string[]; error?: string } | null>(null);
  const [agent, setAgent] = useState<{ busy: boolean; fresh: boolean; note: string; error?: boolean }>({ busy: false, fresh: false, note: '' });
  // Retiming: the graph as it is being dragged, solved at once; what was done, to undo and redo, per scene
  const [draft, setDraft] = useState<{ seq: MotionSceneView['seq']; timing: Timing } | null>(null);
  const [history, setHistory] = useState<{ key: string; undo: { ops: Op[]; label: string }[]; redo: { ops: Op[]; label: string }[] }>({ key: '', undo: [], redo: [] });
  const [edit, setEdit] = useState<{ note: string; error?: boolean; busy?: boolean }>({ note: '' });
  // What a node dragged on the stage changes: its place for the whole scene, or a key at the playhead.
  const [stageMode, setStageMode] = useState<'layout' | 'animate'>('layout');
  // A 3D world's stage: dragging moves a node on the ground, or (Camera) turns the view, kept as a camera move when asked.
  const [tool3d, setTool3d] = useState<'move' | 'camera'>('move');
  const [camView, setCamView] = useState<Orbit3D | null>(null);
  // The look's knobs beside the stage, and the turn being tried on it (not kept until it is kept).
  const [lookOpen, setLookOpen] = useState(false);
  // The frame at the playhead rendered in Blender (a 3D take): which engine is drawing it, and the last one drawn
  const [blender, setBlender] = useState<{ busy?: 'cycles' | 'eevee'; shown?: { url: string; engine: string; t: number; seconds: number } }>({});
  const [lookTry, setLookTry] = useState<LookPatch | null>(null);

  const load = useCallback(() => {
    setError('');
    motionApi.view(doc.id).then(setData, e => setError((e as Error).message));
  }, [doc.id]);
  useEffect(load, [load]);

  // The scene: the one picked on the board when it has a graph, else the first with one.
  const sv: MotionSceneView | undefined = data?.scenes.find(s => s.key === sceneId) ?? data?.scenes.find(s => s.index === index) ?? data?.scenes[0];
  useEffect(() => { if (sv && sv.key !== sceneId) { setSceneId(sv.key); setT(0); setSelected(null); setClipSel(null); } }, [sv, sceneId]);
  useEffect(() => { if (sv && history.key !== sv.key) { setHistory({ key: sv.key, undo: [], redo: [] }); setDraft(null); setEdit({ note: '' }); setCamView(null); } }, [sv, history.key]);
  const numbers = doc.voice?.numbers ?? true;
  const words = useMemo(() => sv ? spokenWords(sv.parts, numbers) : [], [sv, numbers]);
  const solveEnv = useMemo(() => sv && sv.parts.some(p => p.words.length) ? { duration: sv.duration, wordAt: wordAtOf(sv.parts, numbers) } : undefined, [sv, numbers]);
  /** The ops applied to the graph as saved and solved at once, for the preview; null when they are refused. */
  const preview = useCallback((ops: Op[]) => {
    if (!sv || !data) return null;
    const r = applyOps(sv.seq, ops, { by: 'hand', defs: data.defs });
    if (refused(r)) return null;
    try { return { seq: r.seq, timing: solveTiming(r.seq, solveEnv) }; } catch { return null; }
  }, [sv, data, solveEnv]);
  /** Ops sent to be kept: the scene comes back solved by the server, and what undoes them goes on the undo list. */
  const commit = useCallback(async (ops: Op[], label: string, to: 'undo' | 'redo' | 'new' = 'new') => {
    if (!sv || !ops.length) { setDraft(null); return; }
    setEdit({ note: `${label}…`, busy: true });
    try {
      const r = await motionApi.ops(doc.id, sv.key, ops);
      setData(d => d && { ...d, scenes: d.scenes.map(x => x.key === r.view.key ? r.view : x) });
      // a take the video plays: the players draw it as it is now
      if (data?.play?.[sv.scene] === sv.key) void loadMotionPlayback(doc.id, { fresh: true });
      setHistory(h => to === 'undo' ? { ...h, undo: h.undo.slice(0, -1), redo: [...h.redo, { ops: r.inverse, label }] }
        : to === 'redo' ? { ...h, redo: h.redo.slice(0, -1), undo: [...h.undo, { ops: r.inverse, label }] }
        : { ...h, undo: [...h.undo, { ops: r.inverse, label }], redo: [] });
      setEdit({ note: to === 'undo' ? `${tr('Undone')}: ${label}` : to === 'redo' ? `${tr('Redone')}: ${label}` : label });
    } catch (e) { setEdit({ note: (e as Error).message, error: true }); }
    setDraft(null);
  }, [sv, doc.id, data?.play]);
  // The take this scene plays in the video, or its drawing again.
  const choosePlay = async (on: boolean) => {
    if (!sv) return;
    setEdit({ note: on ? tr('Playing this take in the video…') : tr('Playing the scene\'s drawing again…'), busy: true });
    try {
      const r = await motionApi.play(doc.id, sv.scene, on ? sv.key : null);
      setData(d => d && { ...d, play: r.play });
      await loadMotionPlayback(doc.id, { fresh: true });
      setEdit({ note: on ? `${sv.key} ${tr('plays scene')} ${sv.index + 1} ${tr('in the video: the Animatic, the Editor, Review and the export draw it from its graph')}` : `${tr('Scene')} ${sv.index + 1} ${tr('plays its drawing again')}` });
    } catch (e) { setEdit({ note: (e as Error).message, error: true }); }
  };
  const undo = useCallback(() => { const u = history.undo.at(-1); if (u && !edit.busy) void commit(u.ops, u.label, 'undo'); }, [history, edit.busy, commit]);
  const redo = useCallback(() => { const u = history.redo.at(-1); if (u && !edit.busy) void commit(u.ops, u.label, 'redo'); }, [history, edit.busy, commit]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'z' || (e.target as Element)?.closest?.('input, textarea, select, [contenteditable]')) return;
      e.preventDefault();
      if (e.shiftKey) redo(); else undo();
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [undo, redo]);
  useEffect(() => {
    if (!blender.shown) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setBlender(b => ({ ...b, shown: undefined })); };
    addEventListener('keydown', esc);
    return () => removeEventListener('keydown', esc);
  }, [blender.shown]);
  /** The frame at the playhead, rendered in Blender by one engine (a whole Blender: seconds to a minute). */
  const renderInBlender = async (engine: 'cycles' | 'eevee') => {
    if (!sv || blender.busy) return;
    setPlaying(false); setBlender(b => ({ ...b, busy: engine }));
    try {
      const r = await motionApi.blenderFrame(doc.id, sv.key, t, engine);
      setBlender({ shown: r });
    } catch (e) {
      setBlender(b => ({ ...b, busy: undefined }));
      setEdit({ note: (e as Error).message, error: true });
    }
  };
  // The sequence agent: the scene written anew as a take beside it, opened when it is saved.
  const writeTake = (scene: string) => {
    setAgent(a => ({ ...a, busy: true, note: tr('The agent is writing the scene as a graph: about two minutes…'), error: false }));
    motionApi.write(doc.id, scene, agent.fresh).then(r => {
      const errs = r.problems.filter(p => p.level === 'error').length;
      setAgent(a => ({ ...a, busy: false, note: `${tr('Saved as')} ${r.key}${andSpend(r.cost, r.spend)}${errs ? ` · ${errs} ${tr('errors left, listed on the right')}` : ''}`, error: errs > 0 }));
      motionApi.view(doc.id).then(v => { setData(v); setSceneId(r.key); setT(0); setSelected(null); });
    }, e => setAgent(a => ({ ...a, busy: false, note: (e as Error).message, error: true })));
  };
  const pickScene = (id: string) => {
    const s = data?.scenes.find(x => x.key === id);
    setSceneId(id); setT(0); setSelected(null); setClipSel(null); setPlaying(false);
    if (s) onPick(s.index);
  };

  const saved: Timing | null = useMemo(() => sv ? { laid: new Map(sv.laid), solved: new Map(sv.solved), dropped: sv.dropped } : null, [sv]);
  const timing = draft?.timing ?? saved, seq = draft?.seq ?? sv?.seq;
  const errors = sv?.problems.filter(p => p.level === 'error') ?? [];
  const frameAt = useCallback((at: number): FrameState | null => {
    if (!seq || !timing || !data || errors.length) return null;
    // (evaluate adds the sequence's own types to the board's)
    try { return evaluate(seq, at, { timing, defs: data.defs }); } catch { return null; }
  }, [seq, timing, data, errors.length]);
  const frame = useMemo(() => frameAt(t), [frameAt, t]);
  // the whole stage as saved: it does not jump about while a clip is dragged
  const world = useMemo<View>(() => {
    if (!sv || !saved || !data || errors.length) return REFERENCE_VIEW;
    const fs: FrameState[] = [];
    for (let at = 0; at <= sv.duration; at += .5) { try { fs.push(evaluate(sv.seq, at, { timing: saved, defs: data.defs })); } catch { /* drawn as it can be */ } }
    return worldView(fs);
  }, [sv, saved, data, errors.length]);
  const layers = useMemo(() => layersById(frame), [frame]);

  // Render: the look's components compiled for the scene, once (again when their code is saved: codeRev).
  const [codeRev, setCodeRev] = useState(0), compiledSource = useRef('');
  const compiledKey = sv ? `${sv.key}#${codeRev}#${lookTry ? JSON.stringify(lookTry) : ''}` : '';
  useEffect(() => {
    if (mode !== 'render' || !sv || compiled?.scene === compiledKey) return;
    let gone = false;
    Promise.all([motionApi.source(doc.id, sv.key), loadAssetImages(doc)]).then(([{ source, missing }]) => {
      if (gone) return;
      compiledSource.current = source;
      // a 3D world is built and drawn by Three.js on a canvas of its own, laid into the stage; a turn of the look being
      // tried runs after the look's code, before any part is built
      if (sv.seq.dim === '3d') {
        const at = source.lastIndexOf('return { components: __components'), tried = lookTry && at >= 0 ? source.slice(0, at) + lookPatchSource(lookTry) + source.slice(at) : source;
        try { const glc = document.createElement('canvas'); glc.width = W; glc.height = H; setCompiled({ scene: compiledKey, made: null, r3: new Renderer3D(glc, compile3D(tried), [W, H]), missing }); }
        catch (e) { setCompiled({ scene: compiledKey, made: null, missing, error: (e as Error).message }); }
        return;
      }
      try { setCompiled({ scene: compiledKey, made: compileComponents(source), missing }); }
      catch (e) { setCompiled({ scene: compiledKey, made: null, missing, error: (e as Error).message }); }
    }, e => !gone && setCompiled({ scene: compiledKey, made: null, missing: [], error: (e as Error).message }));
    return () => { gone = true; };
  }, [mode, sv, compiled?.scene, compiledKey, lookTry, doc]);
  useEffect(() => () => compiled?.r3?.dispose(), [compiled]);
  // The motion graph saved anywhere else (a take written by hand, a part's code, the chat, a run): the graph fetched
  // again, and the Render built again only when the code it was compiled from has changed
  const sceneKey = sv?.key;
  useEffect(() => onServerEvent<{ name: string }>('cs-motion:motion-changed', ({ name }) => {
    if (name !== doc.id) return;
    load();
    if (sceneKey && compiledSource.current) motionApi.source(doc.id, sceneKey).then(({ source }) => { if (source !== compiledSource.current) setCodeRev(n => n + 1); }, () => undefined);
  }), [doc.id, load, sceneKey]);

  // Drawing the stage.
  const canvas = useRef<HTMLCanvasElement>(null), hits = useRef<Hit[]>([]);
  useEffect(() => {
    const c = canvas.current?.getContext('2d');
    if (!c || mode === 'graph' || !sv) return;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H);
    if (!frame) return;
    const only = alone && selected ? new Set([selected]) : null;
    if (sv.seq.dim === '3d') {
      // a 3D world: drawn by its renderer, or seen from above as footprints (to pick by in both)
      if (mode === 'render' && compiled?.r3) {
        // the view being turned (Camera), else the scene's own
        const shown = camView ? { ...frame, ...orbitView3d(camView) } : frame, drawn = only ? { ...shown, layers: shown.layers.filter(l => only.has(l.id)) } : shown;
        compiled.r3.draw(c, drawn);
        // picked by where each node shows, the smallest box last so it wins over what it stands on
        const boxes = compiled.r3.nodes(drawn).sort((a, b) => b.rect[2] * b.rect[3] - a.rect[2] * a.rect[3]);
        hits.current = boxes.map(n => { const [x, y, w, h] = n.rect; return { id: n.id, pts: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]] as [number, number][] }; });
        const on = selected && boxes.find(n => n.id === selected);
        if (on) { c.save(); c.strokeStyle = '#e8603c'; c.lineWidth = 2; c.setLineDash([8, 5]); c.strokeRect(...on.rect); c.restore(); }
      }
      else hits.current = paintWorld3d(c, frame, { selected, only });
      return;
    }
    if (mode === 'render' && compiled?.made) {
      const made = compiled.made;
      made.frame(c, t, sv.duration, k => paintFlat(k, frame, made, {
        only: only ?? undefined, frame: [W, H],
        missing: (k, l) => {
          const [x, y, w, h] = l.box;
          k.save(); k.setLineDash([8, 6]); k.strokeStyle = typeColour(l.type); k.lineWidth = 2; k.strokeRect(x, y, w, h);
          k.fillStyle = typeColour(l.type); k.font = '500 14px "DM Mono", monospace'; k.textBaseline = 'top'; k.fillText(`${l.type}: no code yet`, x + 6, y + 6);
          k.restore();
        },
      }));
      // the selected node's box over the picture, and every node's outline to pick by
      const scratch = document.createElement('canvas').getContext('2d')!;
      scratch.canvas.width = W; scratch.canvas.height = H;
      hits.current = paintWireframe(scratch, frame, { mode: 'camera' });
      if (selected && !alone) paintWireframe(c, frame, { mode: 'camera', selected, only: new Set([selected]), background: false });
    } else {
      hits.current = paintWireframe(c, frame, { mode: mode === 'render' ? 'camera' : eye, world, selected, only });
    }
  }, [mode, eye, frame, world, selected, alone, compiled, sv, t, camView]);
  // A click selects the node under it. Dragged on the stage, a node moves its place for the whole scene (Layout: its
  // `at`), or is keyed where it is put at the playhead (Animate: a key in the keys clip running there, else a short
  // move into it, set by hand). Kept as ops when let go.
  const pressStage = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect(), k = W / r.width;
    // a 3D world's camera turned by hand: drag to turn round its target, Shift-drag to slide it over the ground
    const r3 = mode === 'render' && sv?.seq.dim === '3d' ? compiled?.r3 : undefined;
    if (r3 && frame && tool3d === 'camera' && e.button === 0) {
      const base = camView ?? orbitOf(frame.view3d);
      if (!base) return;
      const x0 = e.clientX, y0 = e.clientY, g0 = r3.groundPoint((x0 - r.left) * k, (y0 - r.top) * k, base[1]);
      const move = (ev: PointerEvent) => {
        const next = [...base] as Orbit3D;
        if (ev.shiftKey && g0) {
          const g = r3.groundPoint((ev.clientX - r.left) * k, (ev.clientY - r.top) * k, base[1]);
          if (g) { next[0] = base[0] - (g[0] - g0[0]); next[2] = base[2] - (g[1] - g0[1]); }
        } else { next[3] = base[3] - (ev.clientX - x0) * .3; next[4] = Math.min(89, Math.max(4, base[4] + (ev.clientY - y0) * .2)); }
        setCamView(next.map(v => Math.round(v * 100) / 100) as Orbit3D);
      };
      const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); };
      addEventListener('pointermove', move); addEventListener('pointerup', up);
      return;
    }
    const hit = hitAt(hits.current, (e.clientX - r.left) * k, (e.clientY - r.top) * k);
    const id = hit && hit.includes('/') && !layers.has(hit) ? hit.split('/')[0] : hit;
    setSelected(id); setClipSel(null);
    const node = id ? sv?.seq.instances.find(n => n.id === id) : undefined;
    // a 3D world's node moved over the ground it stands on (Layout: its place; Animate: a key at the playhead)
    if (r3 && sv && node && node.type !== 'camera' && frame && !errors.length && !edit.busy && e.button === 0 && saved) {
      const ny = node.at.y ?? 0, g0 = r3.groundPoint((e.clientX - r.left) * k, (e.clientY - r.top) * k, ny), at3 = node.at, animate = stageMode === 'animate';
      if (!g0) return;
      const now = layersById(evaluate(sv.seq, t, { timing: saved, defs: data!.defs })).get(node.id)?.at ?? { ...at3, z: at3.z ?? 0 };
      let ops: Op[] | null = null, label = '';
      const move = (ev: PointerEvent) => {
        const g = r3.groundPoint((ev.clientX - r.left) * k, (ev.clientY - r.top) * k, ny);
        if (!g) return;
        const dx = g[0] - g0[0], dz = g[1] - g0[1], r1 = (v: number) => Math.round(v * 10) / 10;
        if (!ops && Math.hypot(dx, dz) < .5) return;
        if (animate) {
          ops = keyOps(sv.seq, saved, node.id, t, { 'at.x': r1(now.x + dx), 'at.z': r1((now.z ?? 0) + dz) });
          if (!ops) { setEdit({ note: tr('No room for a move into the playhead here: a keys clip ends right before it.'), error: true }); return; }
          label = `${node.id}: ${tr('keyed at')} ${r1(now.x + dx)}, ${r1((now.z ?? 0) + dz)} ${tr('at')} ${t.toFixed(2)} s`;
        } else {
          ops = [{ op: 'set', path: `instances.${node.id}.at.x`, value: r1(at3.x + dx) }, { op: 'set', path: `instances.${node.id}.at.z`, value: r1((at3.z ?? 0) + dz) }];
          label = `${node.id}: ${tr('placed at')} ${r1(at3.x + dx)}, ${r1((at3.z ?? 0) + dz)}`;
        }
        setDraft(preview(ops));
        setEdit({ note: animate ? `${tr('Animate')}: ${label}` : `${tr('Layout')}: ${label} ${tr('for the whole scene')}` });
      };
      const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); if (ops) void commit(ops, label); };
      addEventListener('pointermove', move); addEventListener('pointerup', up);
      return;
    }
    if (!node || node.type === 'camera' || !sv || sv.seq.dim === '3d' || errors.length || edit.busy || e.button !== 0 || !frame) return;
    // canvas px to the node's own px: the view's zoom, and the scale of every group it sits in
    let scale = (mode === 'wire' && eye === 'world' ? world : frame.view)[2];
    for (let p = node.parent; p;) { const g = sv.seq.instances.find(n => n.id === p); scale *= g?.at.sc ?? 1; p = g?.parent; }
    const x0 = e.clientX, y0 = e.clientY, at = node.at, animate = stageMode === 'animate';
    const keyed = sv.seq.clips.some(c => c.target === node.id && c.verb === 'keys' && (c.channel === 'at.x' || c.channel === 'at.y'));
    // where it is now, at the playhead, as saved
    const now = layersById(saved ? evaluate(sv.seq, t, { timing: saved, defs: data!.defs }) : null).get(node.id)?.at ?? { ...at, sc: 1, rot: 0, a: 1 };
    let ops: Op[] | null = null, label = '';
    const move = (ev: PointerEvent) => {
      if (!ops && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 4) return;
      const dx = (ev.clientX - x0) * k / scale, dy = (ev.clientY - y0) * k / scale, r1 = (v: number) => Math.round(v * 10) / 10;
      if (animate) {
        ops = keyOps(sv.seq, saved!, node.id, t, { 'at.x': r1(now.x + dx), 'at.y': r1(now.y + dy) });
        if (!ops) { setEdit({ note: tr('No room for a move into the playhead here: a keys clip ends right before it.'), error: true }); return; }
        label = `${node.id}: ${tr('keyed at')} ${r1(now.x + dx)}, ${r1(now.y + dy)} ${tr('at')} ${t.toFixed(2)} s`;
      } else {
        ops = [{ op: 'set', path: `instances.${node.id}.at.x`, value: r1(at.x + dx) }, { op: 'set', path: `instances.${node.id}.at.y`, value: r1(at.y + dy) }];
        label = `${node.id}: ${tr('placed at')} ${r1(at.x + dx)}, ${r1(at.y + dy)}`;
      }
      setDraft(preview(ops));
      setEdit({ note: animate ? `${tr('Animate')}: ${label}` : `${tr('Layout')}: ${label} ${tr('for the whole scene')}${keyed ? ` · ${tr('its keys move it too: drag it in Animate to change them')}` : ''}` });
    };
    const up = () => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up);
      if (ops) void commit(ops, label);
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up);
  };

  // The wheel on a 3D world's stage: scales the selected node (kept when the wheel rests), or zooms the camera being turned.
  const wheelOps = useRef<{ ops: Op[]; label: string; timer: number } | null>(null);
  useEffect(() => {
    const el = canvas.current;
    if (!el || mode !== 'render' || sv?.seq.dim !== '3d') return;
    const wheel = (e: WheelEvent) => {
      const f = Math.exp(-e.deltaY * .0015);
      if (tool3d === 'camera' && frame) {
        e.preventDefault();
        const base = camView ?? orbitOf(frame.view3d);
        if (!base) return;
        const next = [...base] as Orbit3D;
        if (next[7]) next[7] = Math.max(5, next[7] / f); else next[5] = Math.max(5, next[5] / f);
        setCamView(next.map(v => Math.round(v * 100) / 100) as Orbit3D);
        return;
      }
      const node = selected ? sv.seq.instances.find(n => n.id === selected) : undefined;
      if (!node || node.type === 'camera' || errors.length || edit.busy) return;
      e.preventDefault();
      const was = wheelOps.current, sc0 = was ? Number((was.ops[0] as { value: number }).value) : node.at.sc ?? 1;
      const sc = Math.round(Math.min(20, Math.max(.05, sc0 * f)) * 100) / 100, ops: Op[] = [{ op: 'set', path: `instances.${node.id}.at.sc`, value: sc }];
      if (was) clearTimeout(was.timer);
      const label = `${node.id}: ${tr('scale')} ${sc}`;
      setDraft(preview(ops)); setEdit({ note: `${label} ${tr('for the whole scene')}` });
      wheelOps.current = { ops, label, timer: window.setTimeout(() => { const w = wheelOps.current; wheelOps.current = null; if (w) void commit(w.ops, w.label); }, 450) };
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, [mode, sv, tool3d, frame, camView, selected, errors.length, edit.busy, preview, commit]);
  // The view turned by hand kept: a camera move at the playhead, from the scene's view there to this one.
  const keepView = () => {
    if (!sv || !camView || !frame || !saved) return;
    const cam = cameraOf(sv.seq), camId = cam?.id ?? 'camera', orbiting = Array.isArray(cam?.params?.orbit), from = orbiting ? orbitOf(frame.view3d) : frame.view3d;
    if (!from) return;
    let n = 1;
    while (sv.seq.clips.some(c => c.id === `${camId}-view-${n}`)) n++;
    const to: Value = orbiting ? camView : orbitView3d(camView).view3d, at = Math.round(t * 100) / 100;
    const clip = { id: `${camId}-view-${n}`, target: camId, verb: 'keys', channel: orbiting ? 'orbit' : 'view3d', start: { at }, length: .8, by: 'hand', keys: [[0, from as Value], [1, to, 'eio']] } as unknown as Clip;
    void commit([{ op: 'clip', clip } as unknown as Op], `${camId}: ${tr('moves to this view at')} ${at.toFixed(2)} s`).then(() => setCamView(null));
  };

  // Playing, with the scene's voice.
  useScenePlay(doc.id, sv, playing, t, setT, setPlaying);

  if (error) return <div className="mg-empty"><p>{tr('The motion graph could not be read.')}</p><p className="hint">{error}</p><button type="button" className="btn" onClick={load}>{tr('Try again')}</button></div>;
  if (!data) return <div className="mg-empty"><p className="hint">{tr('Reading the motion graph…')}</p></div>;
  if (!sv) return <MotionStart doc={doc} index={index} data={data} agent={agent} onWrite={writeTake} onOpenLook={onOpenLook} onProgress={load} />;

  const camera = cameraOf(sv.seq), camId = camera?.id ?? 'camera';
  const retime: Retime | null = saved && !errors.length ? {
    words, seq: sv.seq, timing: saved, busy: !!edit.busy,
    drag: ops => setDraft(ops ? preview(ops) : null),
    drop: (ops, label) => void commit(ops, label),
  } : null;
  const node = selected ? sv.seq.instances.find(n => n.id === selected) : undefined;
  const nodeLayer = selected ? layers.get(selected) : undefined;
  const own = sv.seq.components ?? {};
  const typeOf = (type: string) => (own[type] ? { ...own[type], type } : data.defs[type]);
  const codeState = (type: string) => type === 'camera' || type === 'group' ? tr('kit') : typeOf(type)?.parts ? tr('made of parts')
    : sv.coded.includes(type) ? (own[type] ? tr('this scene\'s own type, code written') : tr('code written')) : own[type] ? tr('this scene\'s own type, no code yet') : tr('no code yet');

  return <div className="mg">
    <ProducePanel doc={doc} onProgress={load} compact />
    <div className="mg-bar">
      <label className="mg-scene">{tr('Scene')}
        <select value={sv.key} onChange={e => pickScene(e.target.value)}>
          {data.scenes.map(s => <option key={s.key} value={s.key}>{String(s.index + 1).padStart(2, '0')} · {s.title}{s.key !== s.scene ? ` · ${tr('take')} ${s.key.split('@')[1]}` : ''}{data.play?.[s.scene] === s.key ? ` · ▶ ${tr('in the video')}` : ''}</option>)}
        </select>
      </label>
      <label className="mg-check" title={tr('Wherever the video plays (the Animatic, the Editor, Review, the export), this scene is drawn from this take\'s graph instead of its drawing.')}>
        <input type="checkbox" checked={data.play?.[sv.scene] === sv.key} disabled={!!edit.busy || errors.length > 0} onChange={e => void choosePlay(e.target.checked)} /> {tr('Plays in the video')}
      </label>
      <div className="mg-seg" role="group" aria-label={tr('View')}>
        {([['graph', tr('Graph')], ['wire', tr('Wireframe')], ['render', tr('Render')]] as const).map(([m, label]) =>
          <button key={m} type="button" className={`btn ghost${mode === m ? ' on' : ''}`} aria-pressed={mode === m} onClick={() => setMode(m)}>{label}</button>)}
      </div>
      {mode === 'wire' && sv.seq.dim !== '3d' && <div className="mg-seg" role="group" aria-label={tr('Seen')}>
        <button type="button" className={`btn ghost${eye === 'camera' ? ' on' : ''}`} aria-pressed={eye === 'camera'} onClick={() => setEye('camera')}>{tr('Through the camera')}</button>
        <button type="button" className={`btn ghost${eye === 'world' ? ' on' : ''}`} aria-pressed={eye === 'world'} onClick={() => setEye('world')}>{tr('Whole stage')}</button>
      </div>}
      {mode !== 'graph' && <label className="mg-check"><input type="checkbox" checked={alone} disabled={!selected} onChange={e => setAlone(e.target.checked)} /> {tr('Selected node alone')}</label>}
      <span className="mg-meta">{data.look ? `${tr('Look')}: ${data.look}` : ''} · {sv.seq.instances.length} {tr('nodes')} · {sv.seq.clips.length} {tr('clips')}{sv.seq.made ? ` · ${tr('written by')} ${sv.seq.made.model ?? sv.seq.made.by}${andSpend(sv.seq.made.cost, sv.seq.made.spend)}` : ''}</span>
      <button type="button" className="btn ghost" disabled={!history.undo.length || edit.busy} onClick={undo} title={`${tr('Undo')} (⌘Z)${history.undo.length ? `: ${history.undo.at(-1)!.label}` : ''}`}>{tr('Undo')}</button>
      <button type="button" className="btn ghost" disabled={!history.redo.length || edit.busy} onClick={redo} title={`${tr('Redo')} (⇧⌘Z)${history.redo.length ? `: ${history.redo.at(-1)!.label}` : ''}`}>{tr('Redo')}</button>
      {sv.seq.dim === '3d' && <button type="button" className={`btn ghost${lookOpen ? ' on' : ''}`} aria-pressed={lookOpen} onClick={() => { setLookOpen(!lookOpen); if (!lookOpen) setMode('render'); else setLookTry(null); }} title={tr('The 3D look\u2019s knobs and palette, tried on the stage')}>{tr('Look')}</button>}
      {sv.seq.dim === '3d' && <div className="mg-seg" role="group" aria-label={tr('This frame in Blender')}>
        {(['cycles', 'eevee'] as const).map(e => <button key={e} type="button" className={`btn ghost${blender.busy === e ? ' on' : ''}`} aria-busy={blender.busy === e} disabled={!!blender.busy}
          onClick={() => void renderInBlender(e)}
          title={blender.busy === e ? tr('Rendering this frame in Blender…') : `${tr('Render the frame at the playhead in Blender')}, ${e === 'cycles' ? tr('Cycles (path traced, about half a minute)') : tr('EEVEE (fast, about ten seconds)')}`}>{e === 'cycles' ? 'Cycles' : 'EEVEE'}</button>)}
      </div>}
      <button type="button" className="btn ghost" onClick={() => { setCompiled(null); load(); }}>{tr('Reload')}</button>
    </div>
    <div className="mg-bar mg-agent">
      <button type="button" className="btn" disabled={agent.busy} onClick={() => writeTake(sv.scene)}>{agent.busy ? tr('Writing…') : tr('Write a take with the agent')}</button>
      <label className="mg-check"><input type="checkbox" checked={agent.fresh} disabled={agent.busy} onChange={e => setAgent(a => ({ ...a, fresh: e.target.checked }))} /> {tr('Without the board\'s component types')}</label>
      {agent.note && <span className={`mg-note${agent.error ? ' err' : ''}`} role="status">{agent.note}</span>}
      {edit.note && <span className={`mg-note${edit.error ? ' err' : ''}`} role="status">{edit.note}</span>}
    </div>
    {(data.stills ?? []).some(x => x.scene === sv.scene) && <StillsStrip board={doc.id} scene={sv.scene} stills={(data.stills ?? []).filter(x => x.scene === sv.scene)} lookTurn={data.lookTurn ?? null}
      onDone={key => { setCompiled(null); load(); if (key) setSceneId(key); }} />}

    <div className="mg-main">
      <div className="mg-stage">
        {mode === 'graph'
          ? <NodeGraph sv={sv} layers={layers} selected={selected} onSelect={id => { setSelected(id); setClipSel(null); }} />
          : <canvas ref={canvas} width={W} height={H} onPointerDown={pressStage} className={retime ? 'mg-movable' : undefined} aria-label={tr('The scene at the playhead: click a node to select it, drag it to move its place for the whole scene')} />}
        {mode !== 'graph' && retime && <div className="mg-mode">
          <div className="mg-seg" role="group" aria-label={tr('What dragging a node changes')}>
            <button type="button" className={`btn ghost${stageMode === 'layout' ? ' on' : ''}`} aria-pressed={stageMode === 'layout'} onClick={() => setStageMode('layout')}>{tr('Layout')}</button>
            <button type="button" className={`btn ghost${stageMode === 'animate' ? ' on' : ''}`} aria-pressed={stageMode === 'animate'} onClick={() => setStageMode('animate')}>{tr('Animate')}</button>
          </div>
          <span>{stageMode === 'layout' ? tr('A node dragged here moves for the whole scene.') : `${tr('A node dragged here is keyed where you put it, at')} ${t.toFixed(2)} s.`}</span>
          {sv.seq.dim === '3d' && mode === 'render' && <>
            <div className="mg-seg" role="group" aria-label={tr('What dragging on the stage does')}>
              <button type="button" className={`btn ghost${tool3d === 'move' ? ' on' : ''}`} aria-pressed={tool3d === 'move'} onClick={() => setTool3d('move')} title={tr('Drag a node over the ground; the wheel scales the selected node')}>{tr('Move')}</button>
              <button type="button" className={`btn ghost${tool3d === 'camera' ? ' on' : ''}`} aria-pressed={tool3d === 'camera'} onClick={() => setTool3d('camera')} title={tr('Drag to turn the view, Shift-drag to slide it, the wheel to zoom')}>{tr('Camera')}</button>
            </div>
            {camView && <><button type="button" className="btn" disabled={!!edit.busy} onClick={keepView}>{tr('Keep this view at')} {t.toFixed(2)} s</button>
              <button type="button" className="btn ghost" onClick={() => setCamView(null)}>{tr('Reset view')}</button></>}
          </>}
        </div>}
        {mode === 'render' && compiled?.error && <p className="mg-note err">{compiled.error}</p>}
        {mode === 'render' && !!compiled?.missing.length && <p className="mg-note">{tr('No code yet, drawn as boxes')}: {compiled.missing.join(', ')}</p>}
        {!frame && errors.length > 0 && <p className="mg-note err">{tr('The graph has errors, listed on the right; it plays once they are fixed.')}</p>}
      </div>

      <aside className="mg-side" aria-label={tr('Node')}>
        {lookOpen && sv.seq.dim === '3d' && <LookKnobs board={doc.id} sceneKey={sv.key} onTry={setLookTry} onKept={() => { setCompiled(null); load(); }} />}
        {sv.problems.length > 0 && <section className="mg-problems">
          <h3>{tr('Problems')} ({sv.problems.length})</h3>
          <ul>{sv.problems.map((p, i) => <li key={i} className={p.level}><b>{p.where}</b> {p.message}</li>)}</ul>
        </section>}
        {!selected && <section><p className="hint">{tr('Click a node on the stage, in the graph or on the timeline to see what it is.')}</p></section>}
        {selected === camId && <section>
          <h3>{camId} <span className="mg-type">camera</span></h3>
          {camera && <p>{camera.about}</p>}
          {frame?.view3d
            ? <p className="mg-kv"><span>{frame.view3d[7] ? tr('isometric view') : tr('view3d')}</span> [{frame.view3d.map(v => v.toFixed(1)).join(', ')}]</p>
            : <p className="mg-kv"><span>{tr('view')}</span> [{(frame?.view ?? REFERENCE_VIEW).map(v => v.toFixed(v < 10 ? 3 : 1)).join(', ')}]</p>}
          <ClipList clips={sv.seq.clips.filter(c => c.target === camId)} sv={sv} selected={clipSel} onSelect={c => { setClipSel(c.id); setT((sv.solved.find(([id]) => id === c.id)?.[1][0] ?? t) + .001); }} retime={retime} />
        </section>}
        {!selected && sv.seq.made?.notes && <section><p className="mg-kv"><span>{tr('staging')}</span> {sv.seq.made.notes}</p></section>}
        {(node || nodeLayer) && selected !== camId && <NodeDetails board={doc.id} node={node} layer={nodeLayer} id={selected!} sv={sv} data={data} typeOf={typeOf} codeState={codeState}
          clipSel={clipSel} onClip={c => { setClipSel(c.id); setT((sv.solved.find(([id]) => id === c.id)?.[1][0] ?? t) + .001); }} retime={retime} />}
        {node && node.type !== 'camera' && retime && <NodeFields node={node} def={typeOf(node.type)} retime={retime} />}
      </aside>
    </div>

    <Timeline sv={sv} t={t} playing={playing} selected={selected} clipSel={clipSel} camId={camId} retime={retime} shown={draft}
      onSeek={v => { setPlaying(false); setT(v); }} onPlay={() => setPlaying(p => !p)}
      onSelect={(id, clip) => { setSelected(id); setClipSel(clip ?? null); }} />
    {blender.shown && <div className="modal-backdrop" onPointerDown={e => { if (e.target === e.currentTarget) setBlender(b => ({ ...b, shown: undefined })); }}>
      <div className="modal mg-blender-frame" role="dialog" aria-label={tr('The frame rendered in Blender')}>
        <header>
          <h2>{blender.shown.engine === 'cycles' ? 'Cycles' : 'EEVEE'} · {blender.shown.t.toFixed(2)} s</h2>
          <span className="mg-meta">{tr('rendered in')} {blender.shown.seconds} s · <a href={blender.shown.url} target="_blank" rel="noreferrer">{tr('Open full size')}</a></span>
          <button type="button" className="btn ghost" onClick={() => setBlender(b => ({ ...b, shown: undefined }))} title={tr('Close (Esc)')}>{tr('Close')}</button>
        </header>
        <img src={blender.shown.url} alt={tr('The frame at the playhead, rendered in Blender')} />
      </div>
    </div>}
  </div>;
}

function NodeDetails({ board, node, layer, id, sv, typeOf, codeState, clipSel, onClip, retime }: {
  board: string; node?: Instance; layer?: LayerState; id: string; sv: MotionSceneView; data: MotionView; typeOf(type: string): ComponentDef | undefined; codeState(type: string): string; clipSel: string | null; onClip(c: Clip): void; retime: Retime | null;
}) {
  const type = node?.type ?? layer?.type ?? '', def = typeOf(type);
  return <section>
    <h3>{id} <span className="mg-type">{type}</span></h3>
    <p>{node?.about ?? layer?.about}</p>
    {node?.means && <p className="mg-kv"><span>{tr('stands for')}</span> {node.means}</p>}
    <p className="mg-kv"><span>{tr('component')}</span> {def?.about ?? tr('not defined')} · <i>{codeState(type)}</i>{def?.extends ? ` · ${tr('extends')} ${def.extends}` : ''}</p>
    {sv.coded.includes(type) && <CodeHistory board={board} type={type} sceneKey={sv.seq.components?.[type] ? sv.key : undefined} />}
    {layer && <>
      <p className="mg-kv"><span>{tr('place')}</span> x {fmt(layer.at.x)} · y {fmt(layer.at.y)}{layer.at.sc !== 1 ? ` · ×${fmt(layer.at.sc)}` : ''}{layer.at.rot ? ` · ↻ ${fmt(layer.at.rot * 180 / Math.PI)}°` : ''}{layer.at.a !== 1 ? ` · a ${fmt(layer.at.a)}` : ''} · {layer.space}</p>
      {Object.keys(layer.params).length > 0 && <div className="mg-params">{Object.entries(layer.params).map(([k, v]) => <p key={k} className="mg-kv"><span>{k}</span> <code>{fmt(v)}</code></p>)}</div>}
      {Object.keys(layer.ch).length > 0 && <div className="mg-channels">{Object.entries(layer.ch).map(([k, v]) =>
        <div key={k} className="mg-ch" title={def?.channels[k]?.about}><span>{k}</span><i style={{ width: `${Math.max(0, Math.min(1, v)) * 100}%` }} /><b>{fmt(v)}</b></div>)}</div>}
    </>}
    <ClipList clips={sv.seq.clips.filter(c => c.target === id)} sv={sv} selected={clipSel} onSelect={onClip} retime={retime} />
  </section>;
}

/**
 * A node's description and params, edited in place (MG-12): a typo in a label is a param edit, drawn by the component
 * as it is; a description changed is what its code is written from, so the component is written again in Objects.
 */
function NodeFields({ node, def, retime }: { node: Instance; def?: ComponentDef; retime: Retime }) {
  const specs: Record<string, ParamSpec> = { ...Object.fromEntries(Object.keys(node.params ?? {}).map(k => [k, { kind: 'text' as const }])), ...def?.params };
  return <section className="mg-fields">
    <h3>{tr('Edit')}</h3>
    <Field label={tr('description')} value={node.about} long onSet={v => retime.drop([{ op: 'set', path: `instances.${node.id}.about`, value: v }], `${node.id}: ${tr('description')}`)}
      hint={tr('Its component\'s code is written from the descriptions: write it again in Objects to draw a changed one.')} />
    {Object.entries(specs).map(([k, spec]) => {
      const v = node.params?.[k] ?? spec.default, json = spec.kind === 'list' || (v !== undefined && typeof v === 'object');
      return <Field key={k} label={k} value={v === undefined ? '' : json ? JSON.stringify(v) : String(v)} hint={spec.about}
        onSet={text => {
          let value: Value;
          try { value = spec.kind === 'number' ? Number(text) : json ? JSON.parse(text) as Value : text; } catch { return; }
          if (spec.kind === 'number' && !Number.isFinite(value as number)) return;
          retime.drop([{ op: 'set', path: `instances.${node.id}.params.${k}`, value }], `${node.id}: ${k}`);
        }} />;
    })}
  </section>;
}
/** One value edited in place: sent on Enter or when left, once (the blur after an Enter does not send it again). */
function Field({ label, value, long, hint, onSet }: { label: string; value: string; long?: boolean; hint?: string; onSet(v: string): void }) {
  const [v, setV] = useState(value), sent = useRef(value);
  useEffect(() => { setV(value); sent.current = value; }, [value]);
  const set = () => { if (v !== value && v !== sent.current) { sent.current = v; onSet(v); } };
  return <label className="mg-field" title={hint}>
    <span>{label}</span>
    {long ? <textarea value={v} rows={3} onChange={e => setV(e.target.value)} onBlur={set} />
      : <input value={v} onChange={e => setV(e.target.value)} onBlur={set} onKeyDown={e => { if (e.key === 'Enter') set(); if (e.key === 'Escape') setV(value); }} />}
  </label>;
}

function ClipList({ clips, sv, selected, onSelect, retime }: { clips: Clip[]; sv: MotionSceneView; selected: string | null; onSelect(c: Clip): void; retime: Retime | null }) {
  if (!clips.length) return <p className="hint">{tr('No clips: it rests as it is placed.')}</p>;
  const solved = new Map(sv.solved), laid = new Map(sv.laid);
  return <ol className="mg-clips">{clips.map(c => {
    const w = solved.get(c.id), l = laid.get(c.id);
    return <li key={c.id} className={selected === c.id ? 'on' : ''}><button type="button" onClick={() => onSelect(c)}>
      <b>{c.id}</b> <span>{verbText(c)}{c.ease ? `, ${c.ease}` : ''}</span>
      <small>{startText(c)}{c.moment ? ` · ${tr('moment')} ${c.moment}` : ''} · {c.by === 'hand' ? tr('timed by hand') : tr('timed by the model')}</small>
      {w && <small>{w[0].toFixed(2)}–{w[1].toFixed(2)} s{l && (l[0] !== w[0] || l[1] !== w[1]) ? ` (${tr('laid out at')} ${l[0].toFixed(2)}–${l[1].toFixed(2)})` : ''}</small>}
    </button>
    {selected === c.id && retime && w && <ClipTiming clip={c} w={w} retime={retime} />}
    </li>;
  })}</ol>;
}

/** The selected clip's timing in the Inspector: how long it plays (its moment stretching with it) and its ease. */
function ClipTiming({ clip, w, retime }: { clip: Clip; w: [number, number]; retime: Retime }) {
  const [len, setLen] = useState((w[1] - w[0]).toFixed(2));
  useEffect(() => setLen((w[1] - w[0]).toFixed(2)), [w]);
  // (one change at a time: Enter sends it, and the blur that follows must not send it again while it is saved)
  const apply = () => {
    if (retime.busy) return;
    const v = Number(len);
    if (!(v > .04) || Math.abs(v - (w[1] - w[0])) < .005) { setLen((w[1] - w[0]).toFixed(2)); return; }
    retime.drop(stretchOps(retime.seq, retime.timing, retime.words, clip.id, w[0] + v), `${clip.id}: ${tr('plays')} ${v.toFixed(2)} s`);
  };
  return <div className="mg-clip-edit">
    <label>{tr('plays')} <input type="number" min={.05} step={.05} value={len} onChange={e => setLen(e.target.value)} onBlur={apply} onKeyDown={e => { if (e.key === 'Enter') apply(); }} /> s</label>
    <label>{tr('ease')} <select value={clip.ease ?? 'linear'} disabled={retime.busy} onChange={e => retime.drop([{ op: 'set', path: `clips.${clip.id}.ease`, value: e.target.value }], `${clip.id}: ${tr('ease')} ${e.target.value}`)}>
      {EASES.map(x => <option key={x} value={x}>{x}</option>)}
    </select></label>
    {clip.moment && <span className="hint">{tr('Its moment stretches with it.')}</span>}
  </div>;
}

/** The nodes as a graph: what is inside what (solid), and which node's clips are timed from which (dashed). */
function NodeGraph({ sv, layers, selected, onSelect }: { sv: MotionSceneView; layers: Map<string, LayerState>; selected: string | null; onSelect(id: string): void }) {
  const NW = 196, NH = 70, GX = 26, GY = 64;
  const COLS = 5;
  const { boxes, timed, width, height } = useMemo(() => {
    const nodes = sv.seq.instances, kids = (p?: string) => nodes.filter(n => (n.parent ?? undefined) === p && n.type !== 'camera');
    const boxes = new Map<string, { x: number; y: number; n: Instance }>();
    const leaves = (n: Instance): number => { const cs = kids(n.id); return cs.length ? cs.reduce((s, c) => s + leaves(c), 0) : 1; };
    const depth = (n: Instance): number => 1 + Math.max(0, ...kids(n.id).map(depth));
    // Each top-level node with what is inside it, left to right, in rows of COLS columns; the camera on a row of its own.
    let col = 0, top = 20, rowDepth = 0, widest = 1;
    const cam = nodes.find(n => n.type === 'camera');
    if (cam) { boxes.set(cam.id, { x: 0, y: top, n: cam }); top += NH + GY; }
    const place = (n: Instance, x0: number, y: number): number => {
      const cs = kids(n.id);
      if (!cs.length) { boxes.set(n.id, { x: x0, y, n }); return x0; }
      let x = x0;
      const xs = cs.map(c => { const at = place(c, x, y + NH + GY); x += leaves(c) * (NW + GX); return at; });
      const mid = (xs[0] + xs[xs.length - 1]) / 2;
      boxes.set(n.id, { x: mid, y, n });
      return mid;
    };
    for (const n of kids(undefined)) {
      const w = leaves(n);
      if (col && col + w > COLS) { top += rowDepth * (NH + GY); col = 0; rowDepth = 0; }
      place(n, col * (NW + GX), top);
      col += w; widest = Math.max(widest, col); rowDepth = Math.max(rowDepth, depth(n));
    }
    // a node is timed from another when one of its clips starts with or after one of the other's
    const ofClip = new Map(sv.seq.clips.map(c => [c.id, c.target])), seen = new Set<string>(), timed: [string, string, string][] = [];
    for (const c of sv.seq.clips) {
      const s = c.start, ref = 'with' in s ? s.with : 'after' in s ? s.after : null, from = ref && ofClip.get(ref);
      if (from && from !== c.target && !seen.has(`${from}>${c.target}`)) { seen.add(`${from}>${c.target}`); timed.push([from, c.target, 'with' in s ? 'with' : 'after']); }
    }
    return { boxes, timed, width: widest * (NW + GX) + 40, height: top + rowDepth * (NH + GY) };
  }, [sv]);
  const presence = (id: string) => { const l = layers.get(id); return l ? l.at.a * (l.ch.in ?? 1) : 1; };
  return <div className="mg-graph"><p className="mg-graph-legend">{tr('Lines down: what is inside what. Select a node to see which nodes its clips are timed from, and which are timed from it (dashed).')}</p><svg viewBox={`-20 0 ${width} ${height}`} style={{ minWidth: width * .8 }} role="img" aria-label={tr('The scene\'s nodes as a graph')}>
    <defs><marker id="mg-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L8 4 L0 8 z" className="mg-arrowhead" /></marker></defs>
    {[...boxes.values()].filter(b => b.n.parent && boxes.has(b.n.parent)).map(b => {
      const p = boxes.get(b.n.parent!)!;
      return <path key={`p-${b.n.id}`} className="mg-edge" d={`M${p.x + NW / 2} ${p.y + NH} C${p.x + NW / 2} ${p.y + NH + GY / 2}, ${b.x + NW / 2} ${b.y - GY / 2}, ${b.x + NW / 2} ${b.y}`} />;
    })}
    {timed.map(([a, b, how]) => {
      const p = boxes.get(a), q = boxes.get(b);
      if (!p || !q || (selected !== a && selected !== b)) return null;
      const mid = (p.y + q.y) / 2 + NH / 2 - 30;
      return <path key={`t-${a}-${b}`} className="mg-edge timed on" markerEnd="url(#mg-arrow)"
        d={`M${p.x + NW / 2} ${p.y + NH / 2} Q${(p.x + q.x) / 2 + NW / 2} ${mid - 40}, ${q.x + NW / 2} ${q.y + NH / 2}`}><title>{`${b}: ${how} ${a}`}</title></path>;
    })}
    {[...boxes.values()].map(({ x, y, n }) => {
      const on = selected === n.id, a = presence(n.id);
      return <g key={n.id} className={`mg-node${on ? ' on' : ''}`} transform={`translate(${x} ${y})`} tabIndex={0} role="button" aria-pressed={on}
        onClick={() => onSelect(n.id)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(n.id); } }}>
        <rect width={NW} height={NH} rx={8} style={{ stroke: on ? undefined : typeColour(n.type), opacity: .45 + .55 * a }} />
        <text x={10} y={20} className="mg-node-id">{n.id}</text>
        <text x={NW - 10} y={20} className="mg-node-type" textAnchor="end">{n.type}</text>
        <foreignObject x={8} y={28} width={NW - 16} height={NH - 32}><p className="mg-node-about">{n.about}</p></foreignObject>
      </g>;
    })}
  </svg></div>;
}

/**
 * The voice and every node's clips on the scene's clock, with the playhead. A clip dragged moves its moment and snaps
 * to the words (less the sync's lead), the other clips' edges and the playhead; dropped on a word it lands on it, between
 * words it stays tied to the nearest; with ⌥ it goes to free seconds and does not snap. Its end dragged stretches the
 * moment. Esc while dragging puts it back.
 */
export function Timeline({ sv, t, playing, selected, clipSel, camId, retime, shown, onSeek, onPlay, onSelect }: {
  sv: MotionSceneView; t: number; playing: boolean; selected: string | null; clipSel: string | null; camId: string;
  retime: Retime | null; shown: { seq: MotionSceneView['seq']; timing: Timing } | null;
  onSeek(t: number): void; onPlay(): void; onSelect(id: string, clip?: string): void;
}) {
  const LABEL = 150, TW = 1200, ROW = 20, VOICE = 50, D = sv.duration, X = (s: number) => LABEL + (s / D) * (TW - LABEL - 6);
  const PX = D / (TW - LABEL - 6), SNAP = 7 * PX;
  const rows = useMemo(() => {
    const out: { id: string; depth: number }[] = [{ id: camId, depth: 0 }];
    const walk = (p: string | undefined, depth: number) => sv.seq.instances.filter(n => (n.parent ?? undefined) === p && n.type !== 'camera').forEach(n => { out.push({ id: n.id, depth }); walk(n.id, depth + 1); });
    walk(undefined, 0);
    return out;
  }, [sv, camId]);
  const clips = shown?.seq.clips ?? sv.seq.clips;
  const solved = shown?.timing.solved ?? new Map(sv.solved), laid = new Map(sv.laid);
  const top = 26 + VOICE, height = top + rows.length * ROW + 8;
  const svg = useRef<SVGSVGElement>(null);
  const [guide, setGuide] = useState<{ at: number; label: string } | null>(null);
  const secAt = (clientX: number) => { const r = svg.current!.getBoundingClientRect(), x = (clientX - r.left) * TW / r.width; return (x - LABEL) / (TW - LABEL - 6) * D; };
  const seekAt = (clientX: number) => onSeek(Math.max(0, Math.min(D, secAt(clientX))));
  const colour = (c: Clip) => c.target === camId ? 'var(--camera)' : c.verb === 'keys' ? 'var(--proposed)' : c.verb === 'enter' || c.verb === 'exit' ? 'var(--reveal)' : 'var(--motion)';

  // Dragging a clip: its moment moved (by its body) or stretched (by its end), solved at once, sent when dropped.
  const grab = (e: React.PointerEvent, c: Clip, end: boolean) => {
    e.stopPropagation();
    onSelect(c.target, c.id);
    if (!retime || retime.busy || e.button !== 0) return;
    const base = retime.timing.solved.get(c.id);
    if (!base) return;
    const own = new Set((c.moment ? retime.seq.clips.filter(x => x.moment === c.moment) : [c]).map(x => x.id));
    const edges = [...retime.timing.solved].filter(([id]) => !own.has(id)).flatMap(([, w]) => w);
    const x0 = e.clientX;
    let last: { ops: Op[]; label: string } | null = null;
    const move = (ev: PointerEvent) => {
      if (Math.abs(ev.clientX - x0) < 3 && !last) return;
      const free = ev.altKey, want = (end ? base[1] : base[0]) + (secAt(ev.clientX) - secAt(x0));
      // the nearest of the words, the other clips' edges and the playhead, unless ⌥ is held
      const marks: { at: number; word?: SpokenWord; label: string }[] = free ? [] : [
        ...retime.words.map(w => ({ at: end ? w.t : w.t - SYNC.lead, word: w, label: `“${w.said}”` })),
        ...edges.map(at => ({ at, label: tr('a clip\'s edge') })), { at: t, label: tr('the playhead') },
      ];
      const snap = marks.reduce<typeof marks[number] | null>((b, m) => Math.abs(m.at - want) <= SNAP && (!b || Math.abs(m.at - want) < Math.abs(b.at - want)) ? m : b, null);
      const at = Math.max(0, Math.min(D, snap ? snap.at : want));
      let ops: Op[], label: string;
      if (end) {
        ops = stretchOps(retime.seq, retime.timing, retime.words, c.id, Math.max(base[0] + .05, at));
        label = `${c.moment ?? c.id}: ${tr('ends')} ${snap?.word ? `${tr('on')} ${snap.label}` : `${tr('at')} ${at.toFixed(2)} s`}`;
      } else {
        const tie: Tie = free ? 'free' : snap?.word ? { word: snap.word } : 'nearest';
        ops = moveOps(retime.seq, retime.timing, retime.words, c.id, at - base[0], tie);
        label = `${c.moment ?? c.id}: ${free ? `${tr('at')} ${at.toFixed(2)} s, ${tr('free of the voice')}` : snap?.word ? `${tr('on')} ${snap.label}` : `${tr('tied to the nearest word')}, ${at.toFixed(2)} s`}`;
      }
      last = { ops, label };
      retime.drag(ops);
      setGuide({ at, label: snap ? snap.label : free ? `${at.toFixed(2)} s` : '' });
    };
    const done = (keep: boolean) => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('keydown', esc);
      setGuide(null);
      if (keep && last) retime.drop(last.ops, last.label); else retime.drag(null);
    };
    const up = () => done(true);
    const esc = (ev: KeyboardEvent) => { if (ev.key === 'Escape') done(false); };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('keydown', esc);
  };

  return <div className="mg-timeline">
    <div className="mg-transport">
      <button type="button" className="btn" onClick={onPlay}>{playing ? tr('Pause') : tr('Play with voice')}</button>
      <span className="mg-time">{t.toFixed(2)} / {D.toFixed(2)} s</span>
      <input type="range" min={0} max={D} step={0.01} value={t} onChange={e => onSeek(Number(e.target.value))} aria-label={tr('Playhead')} />
      {retime && <span className="hint">{tr('Drag a clip onto a word to move its moment there; drag its end to stretch it; ⌥ for free seconds; Esc puts it back.')}</span>}
    </div>
    <div className="mg-tl-scroll"><svg ref={svg} viewBox={`0 0 ${TW} ${height}`} style={{ minWidth: 900 }}
      onPointerDown={e => { if ((e.target as Element).closest('[data-clip],[data-row]')) return; seekAt(e.clientX); const move = (ev: PointerEvent) => seekAt(ev.clientX); const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); }; addEventListener('pointermove', move); addEventListener('pointerup', up); }}>
      {Array.from({ length: Math.floor(D) + 1 }, (_, s) => <g key={s}>
        <line x1={X(s)} x2={X(s)} y1={18} y2={height} className={s % 5 ? 'mg-tick' : 'mg-tick major'} />
        {s % 5 === 0 && <text x={X(s)} y={12} className="mg-tl-text" textAnchor="middle">{s} s</text>}
      </g>)}
      <text x={6} y={44} className="mg-tl-text voice">{tr('voice')}</text>
      {sv.parts.map(p => <g key={p.id}>
        <rect x={X(p.start)} y={30} width={Math.max(1, X(p.end) - X(p.start))} height={16} rx={3} className={p.pause ? 'mg-part pause' : 'mg-part'}><title>{p.say ?? p.pause}</title></rect>
        {p.words.map((w, i) => <g key={i}><line x1={X(w.start)} x2={X(w.start)} y1={32} y2={44} className="mg-word" /><title>{w.text}</title></g>)}
      </g>)}
      {rows.map((r, i) => {
        const y = top + i * ROW;
        return <g key={r.id}>
          <rect x={0} y={y} width={TW} height={ROW} className={`mg-row${selected === r.id ? ' on' : ''}`} data-row onClick={() => onSelect(r.id)} />
          <text x={6 + r.depth * 12} y={y + 14} className="mg-tl-text row" data-row onClick={() => onSelect(r.id)}>{r.id}</text>
        </g>;
      })}
      {clips.map(c => {
        const i = rows.findIndex(r => r.id === c.target), w = solved.get(c.id), l = laid.get(c.id);
        if (i < 0 || !w) return null;
        const y = top + i * ROW, moved = !shown && l && (l[0] !== w[0] || l[1] !== w[1]), anchor = shown ? null : sv.anchors[c.id];
        const x = X(w[0]), wide = Math.max(3, X(w[1]) - X(w[0]));
        return <g key={c.id}>
          {moved && <rect x={X(l[0])} y={y + 4} width={Math.max(2, X(l[1]) - X(l[0]))} height={ROW - 8} rx={3} className="mg-laid" />}
          {anchor != null && isWord(c.start) && <path className="mg-anchor" d={`M${X(anchor + (c.start.lead ?? SYNC.lead))} 46 V${y + ROW / 2} H${X(w[0])}`}><title>{`“${c.start.said}”`}</title></path>}
          <rect x={x} y={y + 4} width={wide} height={ROW - 8} rx={3} data-clip
            className={`mg-clip${clipSel === c.id ? ' on' : ''}${c.by === 'hand' ? ' hand' : ''}${retime ? ' movable' : ''}`} style={{ fill: colour(c) }} onPointerDown={e => grab(e, c, false)}>
            <title>{`${c.id}: ${verbText(c)} · ${startText(c)} · ${w[0].toFixed(2)}–${w[1].toFixed(2)} s · channel ${c.target === camId ? 'view' : channelOf(c)}${c.by === 'hand' ? ` · ${tr('timed by hand')}` : ''}`}</title>
          </rect>
          {retime && <rect x={x + wide - 4} y={y + 4} width={6} height={ROW - 8} className="mg-clip-end" data-clip onPointerDown={e => grab(e, c, true)}><title>{tr('Drag to stretch its moment')}</title></rect>}
        </g>;
      })}
      {guide && <g className="mg-guide"><line x1={X(guide.at)} x2={X(guide.at)} y1={18} y2={height} />{guide.label && <text x={X(guide.at) + 4} y={26} className="mg-tl-text">{guide.label}</text>}</g>}
      <line x1={X(t)} x2={X(t)} y1={18} y2={height} className="mg-head" />
    </svg></div>
  </div>;
}

/**
 * A scene no take is written for yet: the plan's draft of it (its things, and the words they land on), which plays as
 * placeholders in the player, and the sequence agent's button to write it as a graph in the video's look. The look
 * itself is picked on Look & style.
 */
function MotionStart({ doc, index, data, agent, onWrite, onOpenLook, onProgress }: {
  doc: StoryboardDoc; index: number; data: MotionView; agent: { busy: boolean; note: string; error?: boolean };
  onWrite(scene: string): void; onOpenLook(): void; onProgress(): void;
}) {
  const scene = doc.scenes[index], draft = scene?.draft;
  const kinds = new Map((doc.entities ?? []).map(e => [e.id, e.name]));
  const moments = draft?.clips.length ?? 0;
  return <div className="mg-empty mg-start">
    <h2>{scene ? `SC ${pad2(index + 1)} · ${scene.title}` : tr('No scene')}</h2>
    {draft ? <>
      <p className="hint">{tr('Drafted by the plan: the things on screen and the words they land on. It plays now as placeholders in the player. The sequence agent writes it as a graph in the video\'s look: each thing placed and sized, every moment timed to the voice, and the camera.')}</p>
      <ul className="mg-draft">
        {draft.nodes.map(n => <li key={n.id}><code>{n.id}</code> <b>{kinds.get(n.type) ?? n.type}</b> {n.about}</li>)}
      </ul>
      <p className="hint">{draft.nodes.length} {tr('things')} · {moments} {moments === 1 ? tr('moment') : tr('moments')}{draft.dim === '3d' ? ` · ${tr('a 3D world')}` : ''}</p>
    </> : <p className="hint">{tr('This scene has no draft from the plan.')}</p>}
    <div className="mgc-actions">
      {data.look
        ? <button type="button" className="btn" disabled={!scene || agent.busy} onClick={() => scene && onWrite(scene.id)}>{tr('Write scene {n} as a graph', { n: index + 1 })}</button>
        : <button type="button" className="btn" onClick={onOpenLook}>{tr('Pick the look in Look & style')}</button>}
      {data.look && <span className="hint">{tr('In')} {data.look} · {tr('about two minutes, some 20k tokens')} · <button type="button" className="link" onClick={onOpenLook}>{tr('Change the look')}</button></span>}
    </div>
    {!data.look && <p className="hint">{tr('The graph is written in the video\'s look, so it is picked first.')}</p>}
    {agent.note && <p className={`mg-note${agent.error ? ' err' : ''}`}>{agent.note}</p>}
    {(doc.planRefs?.length || data.look) && <ProducePanel doc={doc} onProgress={onProgress} />}
  </div>;
}

/** A 3D view (eye, target, lens, ortho) as the orbit that puts the camera there: [target x, y, z, yaw°, pitch°, distance, lens°, ortho]. */
function orbitOf(v: View3D | undefined): Orbit3D | null {
  if (!v) return null;
  const [ex, ey, ez, tx, ty, tz, lens, ortho] = v, ox = ex - tx, oy = ey - ty, oz = ez - tz, dist = Math.hypot(ox, oy, oz) || 1;
  const o: Orbit3D = [tx, ty, tz, Math.atan2(ox, oz) * 180 / Math.PI, Math.asin(Math.max(-1, Math.min(1, oy / dist))) * 180 / Math.PI, dist, lens];
  if (ortho) o.push(ortho);
  return o;
}

/**
 * A scene's 3D stills side by side (built by the chat, or by hand), to choose from: a still that tried a turn of the
 * look applies it to the whole video; any still can be written as a take that keeps its staging; several ticked are
 * written as takes side by side, to compare.
 */
function StillsStrip({ board, scene, stills, lookTurn, onDone }: { board: string; scene: string; stills: NonNullable<MotionView['stills']>; lookTurn: string | null; onDone(key?: string): void }) {
  const [chosen, setChosen] = useState<Set<string>>(new Set()), [busy, setBusy] = useState(''), [note, setNote] = useState<{ text: string; error?: boolean } | null>(null);
  const run = async (what: string, work: () => Promise<string | undefined>) => {
    setBusy(what); setNote(null);
    try { const key = await work(); onDone(key); } catch (e) { setNote({ text: (e as Error).message, error: true }); }
    setBusy('');
  };
  const take = (asset: string) => `from-${asset}`.slice(0, 48);
  return <div className="mg-stills" aria-label={tr('The scene\u2019s stills')}>
    <div className="mg-stills-head">
      <b>{tr('Stills')}</b> <span className="hint">{lookTurn ? `${tr('Look turned')}: ${lookTurn}` : tr('The look as it is')}</span>
      {chosen.size > 1 && <button type="button" className="btn" disabled={!!busy} onClick={() => void run('many', async () => {
        setNote({ text: `${tr('Writing')} ${chosen.size} ${tr('takes side by side: a few minutes…')}` });
        const r = await motionApi.writeMany(board, scene, [...chosen]), bad = r.takes.filter(x => x.error);
        if (bad.length) setNote({ text: bad.map(x => `${x.still}: ${x.error}`).join(' · '), error: true });
        setChosen(new Set());
        return r.takes.find(x => x.key)?.key;
      })}>{busy === 'many' ? tr('Writing…') : `${tr('Write')} ${chosen.size} ${tr('takes to compare')}`}</button>}
      {lookTurn && <button type="button" className="btn ghost" disabled={!!busy} onClick={() => void run('back', async () => { await motionApi.applyLook(board, { back: true }); await loadMotionPlayback(board, { fresh: true }); return undefined; })}>{tr('Look: back')}</button>}
      {note && <span className={`mg-note${note.error ? ' err' : ''}`} role="status">{note.text}</span>}
    </div>
    <div className="mg-stills-row">{stills.map(x => <figure key={x.asset} className={chosen.has(x.asset) ? 'on' : undefined}>
      {x.src ? <img src={`/${x.src}`} alt={x.title} loading="lazy" /> : <div className="mg-stills-none">{tr('No picture')}</div>}
      <figcaption>
        <label className="mg-check"><input type="checkbox" checked={chosen.has(x.asset)} disabled={!!busy} onChange={e => setChosen(c => { const n = new Set(c); if (e.target.checked) n.add(x.asset); else n.delete(x.asset); return n; })} /> {x.title}</label>
        <span className="mg-stills-acts">
          {(x.parts.length > 0 || x.oneoffs.length > 0 || x.overlay) && <span className="hint">{[...x.parts.map(t => `${tr('own')} ${t}`), ...x.oneoffs.map(t => `${tr('one-off')} ${t}`), ...(x.overlay ? [tr('canvas layer')] : [])].join(' · ')}</span>}
          {(x.parts.length > 0 || x.oneoffs.length > 0) && <button type="button" className="btn ghost" disabled={!!busy} title={tr('Make this still\u2019s own parts the video\u2019s: reshaped parts replace the video\u2019s, new ones become its parts (old code is kept)')} onClick={() => void run(`parts-${x.asset}`, async () => { await motionApi.applyStillParts(board, x.asset); await loadMotionPlayback(board, { fresh: true }); return undefined; })}>{busy === `parts-${x.asset}` ? tr('Applying…') : tr('Apply its parts')}</button>}
          {x.look && <button type="button" className="btn ghost" disabled={!!busy} title={tr('Draw the whole video in this still\u2019s turn of the look')} onClick={() => void run(`look-${x.asset}`, async () => { await motionApi.applyLook(board, { from: x.asset }); await loadMotionPlayback(board, { fresh: true }); return undefined; })}>{busy === `look-${x.asset}` ? tr('Applying…') : tr('Apply its look')}</button>}
          <button type="button" className="btn ghost" disabled={!!busy} title={tr('Write the scene as a take that keeps this still\u2019s staging (a minute or two)')} onClick={() => void run(`take-${x.asset}`, async () => (await motionApi.writeFromStill(board, scene, x.asset, take(x.asset))).key)}>{busy === `take-${x.asset}` ? tr('Writing…') : tr('Write a take')}</button>
        </span>
      </figcaption>
    </figure>)}</div>
  </div>;
}


/** A type's earlier code, kept by each hand edit (the chat's, or a restore), with a button to put each back. */
function CodeHistory({ board, type, sceneKey }: { board: string; type: string; sceneKey?: string }) {
  const [open, setOpen] = useState(false), [list, setList] = useState<{ at: number; lines: number }[] | null>(null), [note, setNote] = useState(''), [busy, setBusy] = useState(false);
  const q = `type=${encodeURIComponent(type)}${sceneKey ? `&key=${encodeURIComponent(sceneKey)}` : ''}`;
  const read = () => apiFetch(`/api/storyboards/${encodeURIComponent(board)}/motion/history?${q}`).then(r => r.json()).then(r => setList(r.versions ?? []), e => setNote((e as Error).message));
  useEffect(() => { if (open && board) void read(); }, [open, board, q]); // eslint-disable-line react-hooks/exhaustive-deps
  const restore = async (at: number) => {
    setBusy(true); setNote('');
    try {
      const r = await apiFetch(`/api/storyboards/${encodeURIComponent(board)}/motion/history/restore`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type, key: sceneKey, at }) });
      if (!r.ok) throw new Error((await r.json()).error ?? r.statusText);
      await loadMotionPlayback(board, { fresh: true });
      setNote(`${tr('Put back as it was at')} ${new Date(at).toLocaleString()}. ${tr('Reload to see it on the stage.')}`); await read();
    } catch (e) { setNote((e as Error).message); }
    setBusy(false);
  };
  return <details className="mg-history" open={open} onToggle={e => setOpen((e.target as HTMLDetailsElement).open)}>
    <summary>{tr('Code history')}{sceneKey ? ` · ${tr('this scene\u2019s copy')}` : ''}</summary>
    {!list ? <p className="hint">{tr('Reading…')}</p> : !list.length ? <p className="hint">{tr('No earlier versions: its code has not been edited by hand.')}</p>
      : <ul>{list.map(v => <li key={v.at}>{new Date(v.at).toLocaleString()} · {v.lines} {tr('lines')} <button type="button" className="btn ghost" disabled={busy} onClick={() => void restore(v.at)}>{tr('Put back')}</button></li>)}</ul>}
    {note && <p className="mg-note" role="status">{note}</p>}
  </details>;
}
