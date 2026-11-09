// The motion graph's components in the Objects workspace (docs/motion-graph-plan.md, MG-07). Components: every type the
// board's graphs place (the board's, and a take's own), as a grid of stills, one frame of each drawn at rest as one of
// its nodes has it; a type clicked opens its details on the right (what its code is written from, its sheet, the
// component job) with every node that places it, each a still. Nodes by scene: as the 2D animatic is laid out
// (MotionNodes.tsx). Anything drawn live (a component through its states, a node or a scene over its time) opens in
// the drawer at the bottom (MotionBench.tsx).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { andSpend } from '../agents/spend.ts';
import { tr } from '../i18n/index.ts';
import { compileComponents, type CompiledComponents } from '../mg/flat.ts';
import { KIT_DEFS } from '../mg/kit.ts';
import { loadMotionPlayback } from '../mg/playback.ts';
import type { MotionView } from '../mg/types.ts';
import { resolveDefs, sequenceDefs } from '../mg/validate.ts';
import { motionApi } from './api.ts';
import { onServerEvent } from './dev-server.ts';
import { loadAssetImages } from './asset-images.ts';
import { Bench, sceneName, type CompiledFor, type Entry, type Target } from './MotionBench.tsx';
import { compile3D } from '../mg/render3d.ts';
import { MotionNodes } from './MotionNodes.tsx';
import { MotionVariations, variationsOf } from './MotionVariations.tsx';
import { Preview, forgetStills } from './MotionPreview.tsx';
import { SidePanel } from './Navigation.tsx';
import { useUIState } from './ui-state.tsx';
import type { StoryboardDoc } from './types.ts';

const idOf = (e: Entry) => e.own ? `${e.type}@${e.own}` : e.type;

export default function MotionComponents({ doc, index, onPick }: { doc: StoryboardDoc; index: number; onPick(i: number): void }) {
  const [data, setData] = useState<MotionView | null>(null);
  const [view, setView] = useUIState<'components' | 'nodes'>(doc.id, 'objects.view', 'components', v => v === 'components' || v === 'nodes');
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<{ text: string; error?: boolean } | null>(null);
  const [big, setBig] = useState<string | null>(null);
  /** The type whose details are open on the right, and what is drawn live in the drawer below. */
  const [detail, setDetail] = useState<string | null>(null);
  const [target, setTarget] = useState<Target | null>(null);

  const load = useCallback(() => motionApi.view(doc.id).then(setData, () => setData(null)), [doc.id]);
  const dataRef = useRef(data);
  dataRef.current = data;
  useEffect(() => { void load(); }, [load]);
  // saved anywhere else (a part's code, a take, the chat, a run): drawn again from what is saved now
  useEffect(() => onServerEvent<{ name: string }>('cs-motion:motion-changed', ({ name }) => {
    if (name !== doc.id) return;
    compiled.current.clear(); forgetStills(); void load();
  }), [doc.id, load]);

  // Every type the graphs place, with the nodes that place it.
  const entries = useMemo<Entry[]>(() => {
    if (!data) return [];
    const out = new Map<string, Entry>();
    for (const sv of data.scenes) {
      const own = sv.seq.components ?? {}, defs = resolveDefs(sequenceDefs(data.defs, sv.seq));
      for (const node of sv.seq.instances) {
        if (node.type in KIT_DEFS || !defs[node.type]) continue;
        const mine = node.type in own, id = mine ? `${node.type}@${sv.key}` : node.type, def = defs[node.type];
        const e = out.get(id) ?? { type: node.type, own: mine ? sv.key : undefined, def, coded: sv.coded.includes(node.type), uses: [], sheet: sv.sheets[node.type] };
        e.uses.push({
          key: sv.key, node,
          params: { ...Object.fromEntries(Object.entries(def.params ?? {}).flatMap(([p, s]) => s.default === undefined ? [] : [[p, s.default]])), ...node.params },
          box: node.box ?? [-def.size[0] / 2, -def.size[1] / 2, def.size[0], def.size[1]],
        });
        e.sheet ??= sv.sheets[node.type];
        out.set(id, e);
      }
    }
    // the board's types no graph places any more, so they are still seen
    for (const [type, def] of Object.entries(data.defs)) if (!(type in KIT_DEFS) && !out.has(type)) out.set(type, { type, def, coded: data.coded.includes(type), uses: [] });
    return [...out.values()].sort((a, b) => Number(!!a.own) - Number(!!b.own) || a.type.localeCompare(b.type));
  }, [data]);

  const write = async (list: Entry[]) => {
    for (const e of list) {
      setBusy(e.own ? `${e.type}@${e.own}` : e.type); setNote({ text: `${tr('Writing')} ${e.type}… ${tr('about a minute each')}` });
      try {
        const r = await motionApi.component(doc.id, e.type, e.own);
        const errs = r.problems.filter(p => p.level === 'error'), warns = r.problems.filter(p => p.level === 'warning');
        setNote({ text: `${e.type}: ${tr('saved')}${andSpend(r.cost, r.spend)}${errs.length ? ` · ${errs.length} ${tr('errors left')}: ${errs[0].message}` : ''}${warns.length ? ` · ${warns[0].message}` : ''}`, error: errs.length > 0 });
      } catch (err) { setNote({ text: `${e.type}: ${(err as Error).message}`, error: true }); break; }
    }
    setBusy(null); compiled.current.clear(); forgetStills(); await load();
    // the video draws with the new code too
    void loadMotionPlayback(doc.id, { fresh: true });
  };
  // A take's own type made the board's: every scene may place it, and its code is written once for all of them.
  const share = async (e: Entry) => {
    if (!e.own) return;
    setBusy('share');
    try {
      const r = await motionApi.share(doc.id, e.own, [e.type]);
      setNote({ text: r.shared.length ? `${tr('Now the board\'s')}: ${r.shared.join(', ')}` : r.kept.map(k => `${k.type} ${tr('stays')}: ${k.why}`).join('; '), error: !r.shared.length });
    } catch (err) { setNote({ text: (err as Error).message, error: true }); }
    setBusy(null); compiled.current.clear(); await load();
  };

  // The look's components compiled for a scene, once, and how long that took.
  const compiled = useRef(new Map<string, ReturnType<CompiledFor>>());
  const compiledFor = useCallback((key: string) => {
    let p = compiled.current.get(key);
    if (!p) {
      p = Promise.all([motionApi.source(doc.id, key), loadAssetImages(doc)]).then(([{ source }]) => {
        const a = performance.now();
        // a 3D world's components are Three.js code in its 3D look
        if (dataRef.current?.scenes.find(s => s.key === key)?.seq.dim === '3d') return { made: null as unknown as CompiledComponents, made3d: compile3D(source), ms: performance.now() - a };
        const made = compileComponents(source);
        return { made, ms: performance.now() - a };
      });
      p.catch(() => compiled.current.delete(key));
      compiled.current.set(key, p);
    }
    return p;
  }, [doc]);

  if (!data || !data.scenes.length) return data && doc.plan === 'graph' && doc.entities?.length ? <PlanKinds doc={doc} index={index} onPick={onPick} /> : null;
  const missing = entries.filter(e => !e.coded && !e.def.parts && e.uses.length);
  const open = entries.find(e => idOf(e) === detail);
  const showComponent = (type: string, own?: string) => { setDetail(own ? `${type}@${own}` : type); setView('components'); };
  return <section className={`mgc${target ? ' with-dock' : ''}${open ? ' with-detail' : ''}`} aria-label={tr('Motion graph components')}>
    <div className="mgc-head">
      <h2>{tr('Motion graph components')}</h2>
      <div className="mg-seg" role="group" aria-label={tr('Show')}>
        <button type="button" className={`btn ghost${view === 'components' ? ' on' : ''}`} aria-pressed={view === 'components'} onClick={() => setView('components')}>{tr('Components')} ({entries.length})</button>
        <button type="button" className={`btn ghost${view === 'nodes' ? ' on' : ''}`} aria-pressed={view === 'nodes'} onClick={() => setView('nodes')}>{tr('Nodes by scene')}</button>
      </div>
      <button type="button" className="btn" disabled={!!busy || !missing.length} onClick={() => void write(missing)}>{tr('Write every missing component')} ({missing.length})</button>
      {data.look && <span className="mg-meta">{tr('Look')}: {data.look}</span>}
    </div>
    {note && <p className={`mg-note${note.error ? ' err' : ''}`} role="status">{note.text}</p>}

    {view === 'components'
      ? <div className="mgc-grid">{entries.map(e => <button type="button" key={idOf(e)} className={`mgc-tile${detail === idOf(e) ? ' on' : ''}`} onClick={() => setDetail(d => d === idOf(e) ? null : idOf(e))} aria-pressed={detail === idOf(e)}>
          <Preview compiledFor={compiledFor} entry={e} label={e.type} />
          <span className="mgc-tile-name"><b>{e.type}</b><span className={`mgc-state ${e.coded ? 'ok' : e.def.parts ? 'parts' : 'none'}`}>{e.coded ? tr('code') : e.def.parts ? tr('parts') : tr('no code')}</span></span>
          <span className="mgc-tile-meta">{e.uses.length} {tr('nodes')}{variationsOf(e) ? ` · ${variationsOf(e)}` : ''}{e.own ? ` · ${tr('take')} ${e.own.split('@')[1]}` : ''}</span>
        </button>)}</div>
      : <MotionNodes doc={doc} data={data} index={index} onPick={onPick} compiledFor={compiledFor} onOpen={setTarget} onComponent={showComponent} />}

    <SidePanel id="mgc-detail" kicker={tr('Component')} title={open?.type ?? ''} open={!!open} onClose={() => setDetail(null)} closeLabel={tr('Close the component')}>
      {open && <div className="mgc-detail">
        <span className={`mgc-state ${open.coded ? 'ok' : open.def.parts ? 'parts' : 'none'}`}>{open.coded ? tr('code written') : open.def.parts ? tr('made of parts') : tr('no code yet')}</span>
        <p>{open.def.about}</p>
        {open.coded && <MotionVariations entry={open} compiledFor={compiledFor} playing={target?.kind === 'component' && idOf(target.entry) === idOf(open) ? target : undefined}
          onPlay={v => setTarget({ kind: 'component', entry: open, use: 0, ...v })} />}
        <p className="mg-kv"><span>{tr('placed')}</span> {open.uses.length ? `${open.uses.length} ${tr('nodes')}, ${tr('in')} ${new Set(open.uses.map(u => u.key)).size} ${tr('scenes')}` : tr('by no scene')} · {open.own ? `${tr('a type of')} ${open.own} ${tr('itself')}` : tr('the board\'s type')}{open.def.extends ? ` · ${tr('extends')} ${open.def.extends}` : ''}</p>
        <p className="mg-kv"><span>{tr('channels')}</span> {Object.entries(open.def.channels).map(([k, c]) => `${k}: ${c.about}`).join(' · ') || '—'}</p>
        {Object.keys(open.def.params ?? {}).length > 0 && <p className="mg-kv"><span>{tr('params')}</span> {Object.entries(open.def.params ?? {}).map(([k, p]) => `${k} (${p.kind})`).join(', ')}</p>}
        {open.def.made && <p className="mg-kv"><span>{tr('code by')}</span> {open.def.made.model ?? open.def.made.by}{andSpend(open.def.made.cost, open.def.made.spend)}</p>}
        <div className="mgc-actions">
          {open.coded && open.uses.length > 0 && !open.def.parts && <button type="button" className="btn" onClick={() => setTarget({ kind: 'component', entry: open, use: 0 })}>{tr('Preview its states')}</button>}
          {!open.def.parts && open.uses.length > 0 && <button type="button" className="btn ghost" disabled={!!busy} onClick={() => void write([open])}>{busy === idOf(open) ? tr('Writing…') : open.coded ? tr('Write its code again') : tr('Write its code')}</button>}
          {open.own && <button type="button" className="btn ghost" disabled={!!busy} onClick={() => void share(open)}>{tr('Make it the board\'s')}</button>}
        </div>
        {open.sheet && <><p className="field-label">{tr('Specimen sheet')}</p><button type="button" className="mgc-sheet" onClick={() => setBig(open.sheet!)} aria-label={`${tr('Specimen sheet of')} ${open.type}`}><img src={open.sheet} alt="" /></button></>}
        {open.uses.length > 0 && <><p className="field-label">{tr('Its nodes')} ({open.uses.length}) · {tr('click one to draw it live')}</p>
          <div className="mgc-node-grid">{open.uses.map(u => <button type="button" key={`${u.key}/${u.node.id}`} className="mgc-node-tile" title={u.node.about}
            onClick={() => setTarget({ kind: 'nodes', key: u.key, ids: [u.node.id] })}>
            <Preview compiledFor={compiledFor} entry={open} use={u} label={u.node.id} />
            <span className="mgc-tile-name"><b>{u.node.id}</b></span>
            <span className="mgc-tile-meta">{data.scenes.find(s => s.key === u.key) ? sceneName(data.scenes.find(s => s.key === u.key)!) : u.key}</span>
          </button>)}</div></>}
      </div>}
    </SidePanel>

    {target && <section className="mgc-dock" aria-label={tr('Drawn live')}>
      <Bench key={target.kind === 'component' ? `c:${idOf(target.entry)}:${target.use}:${target.move ?? ''}:${target.pose ?? ''}` : `n:${target.key}:${target.ids.join(',')}`}
        target={target} data={data} compiledFor={compiledFor} onClose={() => setTarget(null)}
        onUse={use => target.kind === 'component' && setTarget({ ...target, use })}
        onScene={(key, node) => setTarget({ kind: 'nodes', key, ids: [node] })} />
    </section>}
    {big && <div className="mgc-big" role="dialog" aria-label={tr('Specimen sheet')} onClick={() => setBig(null)}><img src={big} alt={tr('Specimen sheet')} /></div>}
  </section>;
}

/**
 * Before any scene is written as a graph: the kinds of thing the plan named, each with what it is and the scenes whose
 * drafts place it. They become the graph's components when the sequence agent writes the scenes.
 */
function PlanKinds({ doc, index, onPick }: { doc: StoryboardDoc; index: number; onPick(i: number): void }) {
  const kinds = (doc.entities ?? []).map(e => ({
    ...e,
    scenes: doc.scenes.flatMap((s, i) => { const n = s.draft?.nodes.filter(x => x.type === e.id).length ?? 0; return n ? [{ i, s, n }] : []; }),
  }));
  return <section className="mgc plan-kinds" aria-labelledby="plan-kinds-h">
    <div className="mgc-head">
      <h2 id="plan-kinds-h">{tr('Kinds of thing')} ({kinds.length})</h2>
      <p className="hint">{tr('Named by the plan. Each becomes a component, drawn by code written once in the look, when the scenes are written as graphs.')}</p>
    </div>
    <ul className="plan-kinds-list">
      {kinds.map(k => <li key={k.id}>
        <div className="plan-kind-head"><b>{k.name}</b> <code>{k.id}</code></div>
        <p>{k.means}</p>
        <div className="plan-kind-scenes" role="group" aria-label={`${tr('Scenes with')} ${k.name}`}>
          {k.scenes.length ? k.scenes.map(({ i, s, n }) => <button key={s.id} type="button" className={`chip${i === index ? ' here' : ''}`} onClick={() => onPick(i)} title={s.title}>
            <span className="n">{String(i + 1).padStart(2, '0')}</span>{s.short}{n > 1 ? ` ×${n}` : ''}</button>)
            : <span className="hint">{tr('In no scene\'s draft')}</span>}
        </div>
      </li>)}
    </ul>
  </section>;
}
