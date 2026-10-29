// The Motion graph workspace (docs/motion-graph-plan.md): a scene as its graph of nodes, played on its voice before
// any component has code. Graph shows the nodes, what is inside what and what is timed from what; Wireframe plays
// every node as its box, through the camera or from the world with the camera's frame on it; Render draws the nodes
// whose components have code in the look, the rest as boxes, and can draw the selected node alone. Clicking a node
// anywhere shows its description, its channels now and its clips.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { tr } from '../i18n/index.ts';
import { cameraOf, evaluate, REFERENCE_VIEW } from '../mg/evaluate.ts';
import { compileComponents, paintFlat, type CompiledComponents } from '../mg/flat.ts';
import { isWord, type Timing } from '../mg/time.ts';
import type { Clip, ComponentDef, FrameState, Instance, LayerState, MotionSceneView, MotionView, View } from '../mg/types.ts';
import { channelOf } from '../mg/validate.ts';
import { hitAt, paintWireframe, typeColour, worldView, type Hit } from '../mg/wireframe.ts';
import { motionApi } from './api.ts';
import { loadAssetImages } from './asset-images.ts';
import { narrationClipId } from './narration.ts';
import type { StoryboardDoc } from './types.ts';

type Mode = 'graph' | 'wire' | 'render';
const W = 1600, H = 900;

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
const verbText = (c: Clip) => c.verb === 'keys' ? `keys ${c.channel}` : c.verb === 'drive' ? `${c.channel} ${c.from ?? '·'} → ${c.to ?? 1}` : c.verb;

export default function MotionGraph({ doc, index, onPick }: { doc: StoryboardDoc; index: number; onPick(i: number): void }) {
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
  const [compiled, setCompiled] = useState<{ scene: string; made: CompiledComponents | null; missing: string[]; error?: string } | null>(null);
  const [agent, setAgent] = useState<{ busy: boolean; fresh: boolean; note: string; error?: boolean }>({ busy: false, fresh: false, note: '' });

  const load = useCallback(() => {
    setError('');
    motionApi.view(doc.id).then(setData, e => setError((e as Error).message));
  }, [doc.id]);
  useEffect(load, [load]);

  // The scene: the one picked on the board when it has a graph, else the first with one.
  const sv: MotionSceneView | undefined = data?.scenes.find(s => s.key === sceneId) ?? data?.scenes.find(s => s.index === index) ?? data?.scenes[0];
  useEffect(() => { if (sv && sv.key !== sceneId) { setSceneId(sv.key); setT(0); setSelected(null); setClipSel(null); } }, [sv, sceneId]);
  // The sequence agent: the scene written anew as a take beside it, opened when it is saved.
  const writeTake = (scene: string) => {
    setAgent(a => ({ ...a, busy: true, note: tr('The agent is writing the scene as a graph: about two minutes…'), error: false }));
    motionApi.write(doc.id, scene, agent.fresh).then(r => {
      const errs = r.problems.filter(p => p.level === 'error').length;
      setAgent(a => ({ ...a, busy: false, note: `${tr('Saved as')} ${r.key}${r.cost ? ` ($${r.cost.toFixed(2)})` : ''}${errs ? ` · ${errs} ${tr('errors left, listed on the right')}` : ''}`, error: errs > 0 }));
      motionApi.view(doc.id).then(v => { setData(v); setSceneId(r.key); setT(0); setSelected(null); });
    }, e => setAgent(a => ({ ...a, busy: false, note: (e as Error).message, error: true })));
  };
  const pickScene = (id: string) => {
    const s = data?.scenes.find(x => x.key === id);
    setSceneId(id); setT(0); setSelected(null); setClipSel(null); setPlaying(false);
    if (s) onPick(s.index);
  };

  const timing: Timing | null = useMemo(() => sv ? { laid: new Map(sv.laid), solved: new Map(sv.solved), dropped: sv.dropped } : null, [sv]);
  const errors = sv?.problems.filter(p => p.level === 'error') ?? [];
  const frameAt = useCallback((at: number): FrameState | null => {
    if (!sv || !timing || !data || errors.length) return null;
    // (evaluate adds the sequence's own types to the board's)
    try { return evaluate(sv.seq, at, { timing, defs: data.defs }); } catch { return null; }
  }, [sv, timing, data, errors.length]);
  const frame = useMemo(() => frameAt(t), [frameAt, t]);
  const world = useMemo<View>(() => {
    if (!sv) return REFERENCE_VIEW;
    const fs: FrameState[] = [];
    for (let at = 0; at <= sv.duration; at += .5) { const f = frameAt(at); if (f) fs.push(f); }
    return worldView(fs);
  }, [sv, frameAt]);
  const layers = useMemo(() => layersById(frame), [frame]);

  // Render: the look's components compiled for the scene, once.
  useEffect(() => {
    if (mode !== 'render' || !sv || compiled?.scene === sv.key) return;
    let gone = false;
    Promise.all([motionApi.source(doc.id, sv.key), loadAssetImages(doc)]).then(([{ source, missing }]) => {
      if (gone) return;
      try { setCompiled({ scene: sv.key, made: compileComponents(source), missing }); }
      catch (e) { setCompiled({ scene: sv.key, made: null, missing, error: (e as Error).message }); }
    }, e => !gone && setCompiled({ scene: sv.key, made: null, missing: [], error: (e as Error).message }));
    return () => { gone = true; };
  }, [mode, sv, compiled?.scene, doc]);

  // Drawing the stage.
  const canvas = useRef<HTMLCanvasElement>(null), hits = useRef<Hit[]>([]);
  useEffect(() => {
    const c = canvas.current?.getContext('2d');
    if (!c || mode === 'graph' || !sv) return;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H);
    if (!frame) return;
    const only = alone && selected ? new Set([selected]) : null;
    if (mode === 'render' && compiled?.made) {
      const made = compiled.made;
      made.frame(c, t, sv.duration, k => paintFlat(k, frame, made, {
        only: only ?? undefined,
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
  }, [mode, eye, frame, world, selected, alone, compiled, sv, t]);
  const clickStage = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const id = hitAt(hits.current, (e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height);
    setSelected(id && id.includes('/') && !layers.has(id) ? id.split('/')[0] : id); setClipSel(null);
  };

  // Playing, with the scene's voice.
  const voice = useRef<{ audio: HTMLAudioElement[]; timers: number[] }>({ audio: [], timers: [] });
  const stopVoice = () => { voice.current.audio.forEach(a => a.pause()); voice.current.timers.forEach(clearTimeout); voice.current = { audio: [], timers: [] }; };
  useEffect(() => {
    if (!playing || !sv) return;
    const from = t >= sv.duration - .02 ? 0 : t, t0 = performance.now();
    for (const p of sv.parts) {
      if (p.pause || p.end <= from) continue;
      const a = new Audio(`/renders/voice/${encodeURIComponent(doc.id)}/clip-${narrationClipId(sv.scene, p.id)}.wav`);
      voice.current.audio.push(a);
      if (p.start <= from) { a.currentTime = from - p.start; void a.play().catch(() => {}); }
      else voice.current.timers.push(window.setTimeout(() => void a.play().catch(() => {}), (p.start - from) * 1000));
    }
    let raf = 0;
    const step = () => {
      const now = from + (performance.now() - t0) / 1000;
      if (now >= sv.duration) { setT(sv.duration); setPlaying(false); return; }
      setT(now); raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(raf); stopVoice(); };
    // (t is where playing starts, read once)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, sv, doc.id]);

  if (error) return <div className="mg-empty"><p>{tr('The motion graph could not be read.')}</p><p className="hint">{error}</p><button type="button" className="btn" onClick={load}>{tr('Try again')}</button></div>;
  if (!data) return <div className="mg-empty"><p className="hint">{tr('Reading the motion graph…')}</p></div>;
  if (!sv) return <div className="mg-empty"><p>{tr('No scene of this storyboard is a motion graph yet.')}</p><p className="hint">{tr('A scene becomes one when its graph is written to storyboards/motion/{board}.json.', { board: doc.id })}</p></div>;

  const camera = cameraOf(sv.seq), camId = camera?.id ?? 'camera';
  const node = selected ? sv.seq.instances.find(n => n.id === selected) : undefined;
  const nodeLayer = selected ? layers.get(selected) : undefined;
  const own = sv.seq.components ?? {};
  const typeOf = (type: string) => (own[type] ? { ...own[type], type } : data.defs[type]);
  const codeState = (type: string) => type === 'camera' || type === 'group' ? tr('kit') : typeOf(type)?.parts ? tr('made of parts')
    : sv.coded.includes(type) ? (own[type] ? tr('this scene\'s own type, code written') : tr('code written')) : own[type] ? tr('this scene\'s own type, no code yet') : tr('no code yet');

  return <div className="mg">
    <div className="mg-bar">
      <label className="mg-scene">{tr('Scene')}
        <select value={sv.key} onChange={e => pickScene(e.target.value)}>
          {data.scenes.map(s => <option key={s.key} value={s.key}>{String(s.index + 1).padStart(2, '0')} · {s.title}{s.key !== s.scene ? ` · ${tr('take')} ${s.key.split('@')[1]}` : ''}</option>)}
        </select>
      </label>
      <div className="mg-seg" role="group" aria-label={tr('View')}>
        {([['graph', tr('Graph')], ['wire', tr('Wireframe')], ['render', tr('Render')]] as const).map(([m, label]) =>
          <button key={m} type="button" className={`btn ghost${mode === m ? ' on' : ''}`} aria-pressed={mode === m} onClick={() => setMode(m)}>{label}</button>)}
      </div>
      {mode === 'wire' && <div className="mg-seg" role="group" aria-label={tr('Seen')}>
        <button type="button" className={`btn ghost${eye === 'camera' ? ' on' : ''}`} aria-pressed={eye === 'camera'} onClick={() => setEye('camera')}>{tr('Through the camera')}</button>
        <button type="button" className={`btn ghost${eye === 'world' ? ' on' : ''}`} aria-pressed={eye === 'world'} onClick={() => setEye('world')}>{tr('Whole stage')}</button>
      </div>}
      {mode !== 'graph' && <label className="mg-check"><input type="checkbox" checked={alone} disabled={!selected} onChange={e => setAlone(e.target.checked)} /> {tr('Selected node alone')}</label>}
      <span className="mg-meta">{data.look ? `${tr('Look')}: ${data.look}` : ''} · {sv.seq.instances.length} {tr('nodes')} · {sv.seq.clips.length} {tr('clips')}{sv.seq.made ? ` · ${tr('written by')} ${sv.seq.made.model ?? sv.seq.made.by}${sv.seq.made.cost ? `, $${sv.seq.made.cost.toFixed(2)}` : ''}` : ''}</span>
      <button type="button" className="btn ghost" onClick={() => { setCompiled(null); load(); }}>{tr('Reload')}</button>
    </div>
    <div className="mg-bar mg-agent">
      <button type="button" className="btn" disabled={agent.busy} onClick={() => writeTake(sv.scene)}>{agent.busy ? tr('Writing…') : tr('Write a take with the agent')}</button>
      <label className="mg-check"><input type="checkbox" checked={agent.fresh} disabled={agent.busy} onChange={e => setAgent(a => ({ ...a, fresh: e.target.checked }))} /> {tr('Without the board\'s component types')}</label>
      {agent.note && <span className={`mg-note${agent.error ? ' err' : ''}`} role="status">{agent.note}</span>}
    </div>

    <div className="mg-main">
      <div className="mg-stage">
        {mode === 'graph'
          ? <NodeGraph sv={sv} layers={layers} selected={selected} onSelect={id => { setSelected(id); setClipSel(null); }} />
          : <canvas ref={canvas} width={W} height={H} onClick={clickStage} aria-label={tr('The scene at the playhead: click a node to select it')} />}
        {mode === 'render' && compiled?.error && <p className="mg-note err">{compiled.error}</p>}
        {mode === 'render' && !!compiled?.missing.length && <p className="mg-note">{tr('No code yet, drawn as boxes')}: {compiled.missing.join(', ')}</p>}
        {!frame && errors.length > 0 && <p className="mg-note err">{tr('The graph has errors, listed on the right; it plays once they are fixed.')}</p>}
      </div>

      <aside className="mg-side" aria-label={tr('Node')}>
        {sv.problems.length > 0 && <section className="mg-problems">
          <h3>{tr('Problems')} ({sv.problems.length})</h3>
          <ul>{sv.problems.map((p, i) => <li key={i} className={p.level}><b>{p.where}</b> {p.message}</li>)}</ul>
        </section>}
        {!selected && <section><p className="hint">{tr('Click a node on the stage, in the graph or on the timeline to see what it is.')}</p></section>}
        {selected === camId && <section>
          <h3>{camId} <span className="mg-type">camera</span></h3>
          {camera && <p>{camera.about}</p>}
          <p className="mg-kv"><span>{tr('view')}</span> [{(frame?.view ?? REFERENCE_VIEW).map(v => v.toFixed(v < 10 ? 3 : 1)).join(', ')}]</p>
          <ClipList clips={sv.seq.clips.filter(c => c.target === camId)} sv={sv} selected={clipSel} onSelect={c => { setClipSel(c.id); setT((sv.solved.find(([id]) => id === c.id)?.[1][0] ?? t) + .001); }} />
        </section>}
        {!selected && sv.seq.made?.notes && <section><p className="mg-kv"><span>{tr('staging')}</span> {sv.seq.made.notes}</p></section>}
        {(node || nodeLayer) && selected !== camId && <NodeDetails node={node} layer={nodeLayer} id={selected!} sv={sv} data={data} typeOf={typeOf} codeState={codeState}
          clipSel={clipSel} onClip={c => { setClipSel(c.id); setT((sv.solved.find(([id]) => id === c.id)?.[1][0] ?? t) + .001); }} />}
      </aside>
    </div>

    <Timeline sv={sv} t={t} playing={playing} selected={selected} clipSel={clipSel} camId={camId}
      onSeek={v => { setPlaying(false); setT(v); }} onPlay={() => setPlaying(p => !p)}
      onSelect={(id, clip) => { setSelected(id); setClipSel(clip ?? null); }} />
  </div>;
}

function NodeDetails({ node, layer, id, sv, typeOf, codeState, clipSel, onClip }: {
  node?: Instance; layer?: LayerState; id: string; sv: MotionSceneView; data: MotionView; typeOf(type: string): ComponentDef | undefined; codeState(type: string): string; clipSel: string | null; onClip(c: Clip): void;
}) {
  const type = node?.type ?? layer?.type ?? '', def = typeOf(type);
  return <section>
    <h3>{id} <span className="mg-type">{type}</span></h3>
    <p>{node?.about ?? layer?.about}</p>
    {node?.means && <p className="mg-kv"><span>{tr('stands for')}</span> {node.means}</p>}
    <p className="mg-kv"><span>{tr('component')}</span> {def?.about ?? tr('not defined')} · <i>{codeState(type)}</i>{def?.extends ? ` · ${tr('extends')} ${def.extends}` : ''}</p>
    {layer && <>
      <p className="mg-kv"><span>{tr('place')}</span> x {fmt(layer.at.x)} · y {fmt(layer.at.y)}{layer.at.sc !== 1 ? ` · ×${fmt(layer.at.sc)}` : ''}{layer.at.rot ? ` · ↻ ${fmt(layer.at.rot * 180 / Math.PI)}°` : ''}{layer.at.a !== 1 ? ` · a ${fmt(layer.at.a)}` : ''} · {layer.space}</p>
      {Object.keys(layer.params).length > 0 && <div className="mg-params">{Object.entries(layer.params).map(([k, v]) => <p key={k} className="mg-kv"><span>{k}</span> <code>{fmt(v)}</code></p>)}</div>}
      {Object.keys(layer.ch).length > 0 && <div className="mg-channels">{Object.entries(layer.ch).map(([k, v]) =>
        <div key={k} className="mg-ch" title={def?.channels[k]?.about}><span>{k}</span><i style={{ width: `${Math.max(0, Math.min(1, v)) * 100}%` }} /><b>{fmt(v)}</b></div>)}</div>}
    </>}
    <ClipList clips={sv.seq.clips.filter(c => c.target === id)} sv={sv} selected={clipSel} onSelect={onClip} />
  </section>;
}

function ClipList({ clips, sv, selected, onSelect }: { clips: Clip[]; sv: MotionSceneView; selected: string | null; onSelect(c: Clip): void }) {
  if (!clips.length) return <p className="hint">{tr('No clips: it rests as it is placed.')}</p>;
  const solved = new Map(sv.solved), laid = new Map(sv.laid);
  return <ol className="mg-clips">{clips.map(c => {
    const w = solved.get(c.id), l = laid.get(c.id);
    return <li key={c.id} className={selected === c.id ? 'on' : ''}><button type="button" onClick={() => onSelect(c)}>
      <b>{c.id}</b> <span>{verbText(c)}{c.ease ? `, ${c.ease}` : ''}</span>
      <small>{startText(c)}{c.moment ? ` · ${tr('moment')} ${c.moment}` : ''}</small>
      {w && <small>{w[0].toFixed(2)}–{w[1].toFixed(2)} s{l && (l[0] !== w[0] || l[1] !== w[1]) ? ` (${tr('laid out at')} ${l[0].toFixed(2)}–${l[1].toFixed(2)})` : ''}</small>}
    </button></li>;
  })}</ol>;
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

/** The voice and every node's clips on the scene's clock, with the playhead. */
function Timeline({ sv, t, playing, selected, clipSel, camId, onSeek, onPlay, onSelect }: {
  sv: MotionSceneView; t: number; playing: boolean; selected: string | null; clipSel: string | null; camId: string;
  onSeek(t: number): void; onPlay(): void; onSelect(id: string, clip?: string): void;
}) {
  const LABEL = 150, TW = 1200, ROW = 20, VOICE = 50, D = sv.duration, X = (s: number) => LABEL + (s / D) * (TW - LABEL - 6);
  const rows = useMemo(() => {
    const out: { id: string; depth: number }[] = [{ id: camId, depth: 0 }];
    const walk = (p: string | undefined, depth: number) => sv.seq.instances.filter(n => (n.parent ?? undefined) === p && n.type !== 'camera').forEach(n => { out.push({ id: n.id, depth }); walk(n.id, depth + 1); });
    walk(undefined, 0);
    return out;
  }, [sv, camId]);
  const solved = new Map(sv.solved), laid = new Map(sv.laid);
  const top = 26 + VOICE, height = top + rows.length * ROW + 8;
  const svg = useRef<SVGSVGElement>(null);
  const seekAt = (clientX: number) => { const r = svg.current!.getBoundingClientRect(), x = (clientX - r.left) * TW / r.width; onSeek(Math.max(0, Math.min(D, (x - LABEL) / (TW - LABEL - 6) * D))); };
  const colour = (c: Clip) => c.target === camId ? 'var(--camera)' : c.verb === 'keys' ? 'var(--proposed)' : c.verb === 'enter' || c.verb === 'exit' ? 'var(--reveal)' : 'var(--motion)';
  return <div className="mg-timeline">
    <div className="mg-transport">
      <button type="button" className="btn" onClick={onPlay}>{playing ? tr('Pause') : tr('Play with voice')}</button>
      <span className="mg-time">{t.toFixed(2)} / {D.toFixed(2)} s</span>
      <input type="range" min={0} max={D} step={0.01} value={t} onChange={e => onSeek(Number(e.target.value))} aria-label={tr('Playhead')} />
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
      {sv.seq.clips.map(c => {
        const i = rows.findIndex(r => r.id === c.target), w = solved.get(c.id), l = laid.get(c.id);
        if (i < 0 || !w) return null;
        const y = top + i * ROW, moved = l && (l[0] !== w[0] || l[1] !== w[1]), anchor = sv.anchors[c.id];
        return <g key={c.id}>
          {moved && <rect x={X(l[0])} y={y + 4} width={Math.max(2, X(l[1]) - X(l[0]))} height={ROW - 8} rx={3} className="mg-laid" />}
          {anchor != null && isWord(c.start) && <path className="mg-anchor" d={`M${X(anchor + (c.start.lead ?? .15))} 46 V${y + ROW / 2} H${X(w[0])}`}><title>{`“${c.start.said}”`}</title></path>}
          <rect x={X(w[0])} y={y + 4} width={Math.max(3, X(w[1]) - X(w[0]))} height={ROW - 8} rx={3} data-clip
            className={`mg-clip${clipSel === c.id ? ' on' : ''}`} style={{ fill: colour(c) }} onClick={() => onSelect(c.target, c.id)}>
            <title>{`${c.id}: ${verbText(c)} · ${startText(c)} · ${w[0].toFixed(2)}–${w[1].toFixed(2)} s · channel ${c.target === camId ? 'view' : channelOf(c)}`}</title>
          </rect>
        </g>;
      })}
      <line x1={X(t)} x2={X(t)} y1={18} y2={height} className="mg-head" />
    </svg></div>
  </div>;
}
