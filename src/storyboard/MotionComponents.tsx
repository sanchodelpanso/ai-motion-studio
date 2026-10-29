// The motion graph's components in the Objects workspace (docs/motion-graph-plan.md, MG-07): every type a scene's graph
// places, whether its code is written in the look, its specimen sheet, and the component job that writes it. Below,
// any of the scene's nodes drawn alone, where they are in the scene, over its time.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { tr } from '../i18n/index.ts';
import { evaluate } from '../mg/evaluate.ts';
import { compileComponents, paintFlat, type CompiledComponents } from '../mg/flat.ts';
import { KIT_DEFS } from '../mg/kit.ts';
import type { MotionSceneView, MotionView } from '../mg/types.ts';
import { typeColour } from '../mg/wireframe.ts';
import { motionApi } from './api.ts';
import { loadAssetImages } from './asset-images.ts';
import type { StoryboardDoc } from './types.ts';

const W = 1600, H = 900;

export default function MotionComponents({ doc }: { doc: StoryboardDoc }) {
  const [data, setData] = useState<MotionView | null>(null);
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<{ text: string; error?: boolean } | null>(null);
  const [big, setBig] = useState<string | null>(null);
  const [nodes, setNodes] = useState<Set<string>>(new Set());
  const [t, setT] = useState(0);
  const [compiled, setCompiled] = useState<{ key: string; made: CompiledComponents | null; error?: string } | null>(null);

  const load = useCallback(() => motionApi.view(doc.id).then(setData, () => setData(null)), [doc.id]);
  useEffect(() => { void load(); }, [load]);
  const sv: MotionSceneView | undefined = data?.scenes.find(s => s.key === key) ?? data?.scenes[0];
  useEffect(() => { if (sv && sv.key !== key) { setKey(sv.key); setNodes(new Set()); setT(0); } }, [sv, key]);

  const types = useMemo(() => {
    if (!sv || !data) return [];
    const own = sv.seq.components ?? {};
    return [...new Set(sv.seq.instances.map(n => n.type))].filter(type => !(type in KIT_DEFS)).map(type => {
      const def = own[type] ?? data.defs[type];
      return { type, def, own: type in own, coded: sv.coded.includes(type), parts: !!def?.parts, count: sv.seq.instances.filter(n => n.type === type).length, sheet: sv.sheets[type] };
    });
  }, [sv, data]);

  const write = async (list: string[]) => {
    if (!sv) return;
    for (const type of list) {
      setBusy(type); setNote({ text: `${tr('Writing')} ${type}… ${tr('about a minute each')}` });
      try {
        const r = await motionApi.component(doc.id, type, (sv.seq.components ?? {})[type] ? sv.key : undefined);
        const errs = r.problems.filter(p => p.level === 'error'), warns = r.problems.filter(p => p.level === 'warning');
        setNote({ text: `${type}: ${tr('saved')}${r.cost ? ` ($${r.cost.toFixed(2)})` : ''}${errs.length ? ` · ${errs.length} ${tr('errors left')}: ${errs[0].message}` : ''}${warns.length ? ` · ${warns[0].message}` : ''}`, error: errs.length > 0 });
      } catch (e) { setNote({ text: `${type}: ${(e as Error).message}`, error: true }); break; }
    }
    setBusy(null); setCompiled(null); await load();
  };
  // A take's own type made the board's: every scene may place it, and its code is written once for all of them.
  const share = async (types?: string[]) => {
    if (!sv) return;
    setBusy('share');
    try {
      const r = await motionApi.share(doc.id, sv.key, types);
      setNote({ text: `${r.shared.length ? `${tr('Now the board\'s')}: ${r.shared.join(', ')}` : tr('Nothing shared')}${r.kept.length ? ` · ${r.kept.map(k => `${k.type} ${tr('stays')}: ${k.why}`).join('; ')}` : ''}`, error: !r.shared.length });
    } catch (e) { setNote({ text: (e as Error).message, error: true }); }
    setBusy(null); setCompiled(null); await load();
  };

  // One node, or a group of them, drawn alone where it is in the scene.
  useEffect(() => {
    if (!sv || compiled?.key === sv.key) return;
    let gone = false;
    Promise.all([motionApi.source(doc.id, sv.key), loadAssetImages(doc)]).then(([{ source }]) => {
      if (gone) return;
      try { setCompiled({ key: sv.key, made: compileComponents(source) }); } catch (e) { setCompiled({ key: sv.key, made: null, error: (e as Error).message }); }
    }, e => !gone && setCompiled({ key: sv.key, made: null, error: (e as Error).message }));
    return () => { gone = true; };
  }, [sv, compiled?.key, doc]);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = canvas.current?.getContext('2d'), made = compiled?.made;
    if (!c || !sv || !data || !made) return;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H);
    try {
      const frame = evaluate(sv.seq, t, { timing: { laid: new Map(sv.laid), solved: new Map(sv.solved), dropped: [] }, defs: data.defs });
      made.frame(c, t, sv.duration, k => paintFlat(k, frame, made, {
        only: nodes.size ? nodes : undefined,
        missing: (k, l) => { const [x, y, w, h] = l.box; k.save(); k.setLineDash([8, 6]); k.strokeStyle = typeColour(l.type); k.lineWidth = 2; k.strokeRect(x, y, w, h); k.restore(); },
      }));
    } catch (e) { c.fillStyle = '#ff8f7a'; c.font = '28px sans-serif'; c.fillText((e as Error).message.slice(0, 90), 40, 60); }
  }, [compiled, sv, data, t, nodes]);

  if (!data || !data.scenes.length || !sv) return null;
  const missing = types.filter(x => !x.coded && !x.parts).map(x => x.type);
  return <section className="mgc" aria-label={tr('Motion graph components')}>
    <div className="mgc-head">
      <h2>{tr('Motion graph components')}</h2>
      <label className="mg-scene">{tr('Scene')}
        <select value={sv.key} onChange={e => { setKey(e.target.value); setNodes(new Set()); setT(0); setCompiled(null); }}>
          {data.scenes.map(s => <option key={s.key} value={s.key}>{String(s.index + 1).padStart(2, '0')} · {s.title}{s.key !== s.scene ? ` · ${tr('take')} ${s.key.split('@')[1]}` : ''}</option>)}
        </select>
      </label>
      <button type="button" className="btn" disabled={!!busy || !missing.length} onClick={() => void write(missing)}>{tr('Write every missing component')} ({missing.length})</button>
      {types.some(x => x.own) && <button type="button" className="btn ghost" disabled={!!busy} onClick={() => void share()} title={tr('Every scene may then place them; their code is written once, for every node that uses them.')}>{tr('Make this take\'s types the board\'s')}</button>}
      {data.look && <span className="mg-meta">{tr('Look')}: {data.look}</span>}
    </div>
    {note && <p className={`mg-note${note.error ? ' err' : ''}`} role="status">{note.text}</p>}
    <div className="mgc-list">
      {types.map(x => <article key={x.type} className="mgc-type">
        <header>
          <b>{x.type}</b>
          <span className={`mgc-state ${x.coded ? 'ok' : x.parts ? 'parts' : 'none'}`}>{x.coded ? tr('code written') : x.parts ? tr('made of parts') : tr('no code yet')}</span>
        </header>
        <p>{x.def?.about}</p>
        <p className="mg-kv"><span>{tr('nodes')}</span> {x.count} · {x.own ? tr('this scene\'s own type') : tr('the board\'s type')}{x.def?.extends ? ` · ${tr('extends')} ${x.def.extends}` : ''}</p>
        <p className="mg-kv"><span>{tr('channels')}</span> {Object.keys(x.def?.channels ?? {}).join(', ') || '—'}</p>
        {x.sheet && <button type="button" className="mgc-sheet" onClick={() => setBig(x.sheet!)} aria-label={`${tr('Specimen sheet of')} ${x.type}`}><img src={x.sheet} alt="" /></button>}
        {!x.parts && <button type="button" className="btn ghost" disabled={!!busy} onClick={() => void write([x.type])}>{busy === x.type ? tr('Writing…') : x.coded ? tr('Write it again') : tr('Write its code')}</button>}
        {x.own && <button type="button" className="btn ghost" disabled={!!busy} onClick={() => void share([x.type])}>{tr('Make it the board\'s')}</button>}
      </article>)}
    </div>
    {big && <div className="mgc-big" role="dialog" aria-label={tr('Specimen sheet')} onClick={() => setBig(null)}><img src={big} alt={tr('Specimen sheet')} /></div>}

    <div className="mgc-alone">
      <div className="mgc-alone-pick">
        <h3>{tr('Nodes drawn alone')}</h3>
        <p className="hint">{tr('Tick nodes to draw only them, where they are in the scene; none ticked draws the whole scene.')}</p>
        {sv.seq.instances.filter(n => n.type !== 'camera').map(n => <label key={n.id} className="mg-check">
          <input type="checkbox" checked={nodes.has(n.id)} onChange={e => setNodes(s => { const next = new Set(s); if (e.target.checked) next.add(n.id); else next.delete(n.id); return next; })} />
          <span>{n.id}</span> <i className="mg-type">{n.type}</i>
        </label>)}
      </div>
      <div className="mgc-alone-stage">
        <canvas ref={canvas} width={W} height={H} aria-label={tr('The ticked nodes at the playhead')} />
        {compiled?.error && <p className="mg-note err">{compiled.error}</p>}
        <div className="mg-transport">
          <span className="mg-time">{t.toFixed(2)} / {sv.duration.toFixed(2)} s</span>
          <input type="range" min={0} max={sv.duration} step={0.01} value={t} onChange={e => setT(Number(e.target.value))} aria-label={tr('Playhead')} />
        </div>
      </div>
    </div>
  </section>;
}
