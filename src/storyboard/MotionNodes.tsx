// Objects' nodes by scene, laid out as the 2D animatic is: the scene strip above, the scene drawn from its graph and
// played with its voice, its nodes on a timeline under it (the Motion graph workspace's, to look at), and the selected
// node beside the picture, as the animatic docks its Inspector. A node can be drawn live on its own (the bottom
// drawer), or its component opened.
import { useEffect, useMemo, useRef, useState } from 'react';
import { tr } from '../i18n/index.ts';
import { cameraOf, evaluate } from '../mg/evaluate.ts';
import { paintFlat, type CompiledComponents } from '../mg/flat.ts';
import { Renderer3D, type Compiled3D } from '../mg/render3d.ts';
import type { FrameState, LayerState, MotionView } from '../mg/types.ts';
import { resolveDefs, sequenceDefs } from '../mg/validate.ts';
import { hitAt, paintWireframe, typeColour, type Hit } from '../mg/wireframe.ts';
import { sceneName, timingOf, type CompiledFor, type Target } from './MotionBench.tsx';
import { Timeline } from './MotionGraph.tsx';
import { SceneStrip, SidePanel, type SceneStatus } from './Navigation.tsx';
import { frameOf, type StoryboardDoc } from './types.ts';
import { useScenePlay } from './useScenePlay.ts';

const fmt = (v: unknown) => typeof v === 'number' ? (Number.isInteger(v) ? String(v) : v.toFixed(2)) : JSON.stringify(v);
function layersById(frame: FrameState | null) {
  const out = new Map<string, LayerState>();
  const walk = (l: LayerState) => { out.set(l.id, l); l.children.forEach(walk); };
  frame?.layers.forEach(walk);
  return out;
}

export function MotionNodes({ doc, data, index, onPick, compiledFor, onOpen, onComponent }: {
  doc: StoryboardDoc; data: MotionView; index: number; onPick(i: number): void; compiledFor: CompiledFor;
  onOpen(target: Target): void; onComponent(type: string, own?: string): void;
}) {
  // the stage in the board's frame
  const [W, H] = frameOf(doc);
  const scene = doc.scenes[index];
  const takes = useMemo(() => data.scenes.filter(s => s.scene === scene?.id), [data, scene]);
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const sv = takes.find(s => s.key === chosen[scene?.id ?? '']) ?? takes.find(s => s.key === data.play?.[scene?.id ?? '']) ?? takes.at(-1);
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [alone, setAlone] = useState(false);
  const [made, setMade] = useState<{ key: string; made: CompiledComponents; made3d?: Compiled3D } | null>(null);
  const r3 = useRef<{ c: Compiled3D; r: Renderer3D } | null>(null);
  useEffect(() => () => { r3.current?.r.dispose(); r3.current = null; }, []);
  useEffect(() => { setT(0); setPlaying(false); setSelected(null); }, [sv?.key]);
  useEffect(() => {
    if (!sv || made?.key === sv.key) return;
    let gone = false;
    compiledFor(sv.key).then(m => { if (!gone) setMade({ key: sv.key, made: m.made, made3d: m.made3d }); }, () => {});
    return () => { gone = true; };
  }, [sv, made?.key, compiledFor]);
  useScenePlay(doc.id, sv, playing, t, setT, setPlaying);

  // What each scene is here: its takes, and whether every type it places has code.
  const statuses = useMemo<(SceneStatus | undefined)[]>(() => doc.scenes.map(s => {
    const ts = data.scenes.filter(x => x.scene === s.id);
    if (!ts.length) return undefined;
    const last = ts.find(x => x.key === data.play?.[s.id]) ?? ts.at(-1)!;
    const types = [...new Set(last.seq.instances.map(n => n.type))].filter(ty => ty !== 'camera' && ty !== 'group'), coded = types.filter(ty => last.coded.includes(ty)).length;
    return { label: `${ts.length > 1 ? `${ts.length} ${tr('takes')}` : tr('graph')} · ${coded}/${types.length}`, detail: `${tr('a motion graph')} (${ts.map(x => x.key.split('@')[1] ?? tr('main')).join(', ')}); ${coded} ${tr('of')} ${types.length} ${tr('types have code')}`, tone: coded === types.length ? 'ready' : 'take' };
  }), [doc, data]);

  const timing = useMemo(() => sv ? timingOf(sv) : null, [sv]);
  const errors = sv?.problems.some(p => p.level === 'error');
  const frame = useMemo(() => {
    if (!sv || !timing || errors) return null;
    try { return evaluate(sv.seq, t, { timing, defs: data.defs }); } catch { return null; }
  }, [sv, timing, t, data.defs, errors]);
  const layers = useMemo(() => layersById(frame), [frame]);

  const canvas = useRef<HTMLCanvasElement>(null), hits = useRef<Hit[]>([]);
  useEffect(() => {
    const c = canvas.current?.getContext('2d');
    if (!c) return;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H);
    if (!frame || !sv || made?.key !== sv.key) return;
    if (made.made3d) {
      // a 3D world: its renderer draws on a canvas of its own, laid into the player (nodes are picked on the timeline)
      if (r3.current?.c !== made.made3d) { r3.current?.r.dispose(); const g = document.createElement('canvas'); g.width = W; g.height = H; r3.current = { c: made.made3d, r: new Renderer3D(g, made.made3d, [W, H]) }; }
      r3.current.r.draw(c, alone && selected ? { ...frame, layers: frame.layers.filter(l => l.id === selected) } : frame);
      hits.current = [];
      return;
    }
    const m = made.made, only = alone && selected ? new Set([selected]) : undefined;
    m.frame(c, t, sv.duration, k => paintFlat(k, frame, m, {
      only, frame: [W, H], missing: (k, l) => { const [x, y, w, h] = l.box; k.save(); k.setLineDash([8, 6]); k.strokeStyle = typeColour(l.type); k.lineWidth = 2; k.strokeRect(x, y, w, h); k.restore(); },
    }));
    const scratch = document.createElement('canvas').getContext('2d')!;
    scratch.canvas.width = W; scratch.canvas.height = H;
    hits.current = paintWireframe(scratch, frame, { mode: 'camera' });
    if (selected && !alone) paintWireframe(c, frame, { mode: 'camera', selected, only: new Set([selected]), background: false });
  }, [frame, made, sv, t, selected, alone]);
  const pickOnStage = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const id = hitAt(hits.current, (e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height);
    setSelected(id && id.includes('/') && !layers.has(id) ? id.split('/')[0] : id);
  };

  if (!scene) return null;
  const node = selected && sv ? sv.seq.instances.find(n => n.id === selected) : undefined, layer = selected ? layers.get(selected) : undefined;
  const own = sv?.seq.components ?? {}, def = node && sv ? resolveDefs(sequenceDefs(data.defs, sv.seq))[node.type] : undefined;
  return <div className="mgn">
    <SceneStrip doc={doc} index={index} onSelect={onPick} statuses={statuses} />
    {!sv ? <div className="workspace-empty"><h2>{tr('No motion graph for this scene yet')}</h2><p>{tr('Its graph is written by the sequence agent in the Motion graph workspace (or npm run mg:chapter for a whole chapter); its nodes show here then.')}</p></div> : <>
      <div className="mg-bar">
        {takes.length > 1 && <label className="mg-scene">{tr('Take')}
          <select value={sv.key} onChange={e => setChosen(c => ({ ...c, [scene.id]: e.target.value }))}>{takes.map(s => <option key={s.key} value={s.key}>{sceneName(s)}{data.play?.[s.scene] === s.key ? ` · ▶ ${tr('in the video')}` : ''}</option>)}</select>
        </label>}
        <span className="mg-meta">{sceneName(sv)} · {sv.seq.instances.filter(n => n.type !== 'camera').length} {tr('nodes')} · {sv.duration.toFixed(1)} s</span>
        <label className="mg-check"><input type="checkbox" checked={alone} disabled={!selected} onChange={e => setAlone(e.target.checked)} /> {tr('Selected node alone')}</label>
        <button type="button" className="btn ghost" onClick={() => onOpen({ kind: 'nodes', key: sv.key, ids: [] })}>{tr('The whole scene, live')}</button>
      </div>
      {errors && <p className="mg-note err">{tr('The graph has errors: open it in the Motion graph workspace.')}</p>}
      <div className="frame-row mgn-row">
        <div className="mgn-stage"><canvas ref={canvas} width={W} height={H} onClick={pickOnStage} aria-label={tr('The scene at the playhead: click a node to select it')} /></div>
        <SidePanel id="mgn-node" kicker={tr('Node')} title={node ? node.id : tr('Node')} docked open onClose={() => setSelected(null)} closeLabel={tr('Clear the selection')}>
          {!node ? <p className="hint">{tr('Click a node on the picture or on the timeline to see what it is.')}</p> : <div className="mgn-node">
            <p><i className="mg-type" style={{ color: typeColour(node.type) }}>{node.type}</i>{own[node.type] ? ` · ${tr('this take\'s own type')}` : ''}</p>
            <p>{node.about}</p>
            {node.means && <p className="mg-kv"><span>{tr('stands for')}</span> {node.means}</p>}
            <div className="mgc-actions">
              <button type="button" className="btn" onClick={() => onOpen({ kind: 'nodes', key: sv.key, ids: [node.id] })}>{tr('Render it live')}</button>
              {node.type !== 'group' && <button type="button" className="btn ghost" onClick={() => onComponent(node.type, own[node.type] ? sv.key : undefined)}>{tr('Its component')}</button>}
            </div>
            {def && <p className="mg-kv"><span>{tr('component')}</span> {def.about}</p>}
            {layer && Object.keys(layer.params).length > 0 && <div className="mg-params">{Object.entries(layer.params).filter(([k]) => !k.startsWith('_')).map(([k, v]) => <p key={k} className="mg-kv"><span>{k}</span> <code>{fmt(v)}</code></p>)}</div>}
            {layer && Object.keys(layer.ch).length > 0 && <div className="mg-channels">{Object.entries(layer.ch).map(([k, v]) =>
              <div key={k} className="mg-ch" title={def?.channels[k]?.about}><span>{k}</span><i style={{ width: `${Math.max(0, Math.min(1, v)) * 100}%` }} /><b>{fmt(v)}</b></div>)}</div>}
          </div>}
        </SidePanel>
      </div>
      <Timeline sv={sv} t={t} playing={playing} selected={selected} clipSel={null} camId={cameraOf(sv.seq)?.id ?? 'camera'} retime={null} shown={null}
        onSeek={v => { setPlaying(false); setT(v); }} onPlay={() => setPlaying(p => !p)} onSelect={id => setSelected(id)} />
    </>}
  </div>;
}
