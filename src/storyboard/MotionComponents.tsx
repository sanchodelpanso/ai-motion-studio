// The motion graph's components in the Objects workspace (docs/motion-graph-plan.md, MG-07). Components: every type the
// board's graphs place (the board's, and a take's own). Three views: the Studio (ComponentStudio.tsx: the catalog, the
// live viewport with its rig and the agent's workshop), the Catalog (every type as a still of one of its nodes, drawn at
// rest, for an overview: a click puts one in the Studio), and the Scene context (nodes by scene, as the 2D animatic is laid
// out: MotionNodes.tsx). Anything drawn live in the scene context opens in the drawer at the bottom (MotionBench.tsx).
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
import { Bench, type CompiledFor, type Entry, type Target, type Version } from './MotionBench.tsx';
import { compile3D } from '../mg/render3d.ts';
import ComponentStudio from './ComponentStudio.tsx';
import { MotionNodes } from './MotionNodes.tsx';
import { variationsOf } from './MotionVariations.tsx';
import { Preview, forgetStills } from './MotionPreview.tsx';
import { idOf } from './studio-model.ts';
import { useUIState } from './ui-state.tsx';
import { EmptyState } from './Navigation.tsx';
import { Shapes } from 'lucide-react';
import type { StoryboardDoc } from './types.ts';

/** The Objects workspace's views, as the toolbar's tabs. */
export type ObjectsView = 'studio' | 'grid' | 'nodes';
export const OBJECTS_VIEWS: readonly { id: ObjectsView; label: string }[] = [
  { id: 'studio', label: tr('Studio') },
  { id: 'grid', label: tr('Catalog') },
  { id: 'nodes', label: tr('Scene context') },
];
export const isObjectsView = (v: unknown): v is ObjectsView => OBJECTS_VIEWS.some(x => x.id === v);

export default function MotionComponents({ doc, index, onPick, onOpenMotion }: { doc: StoryboardDoc; index: number; onPick(i: number): void; onOpenMotion?(): void }) {
  const [data, setData] = useState<MotionView | null>(null);
  const [view, setView] = useUIState<ObjectsView>(doc.id, 'objects.view', 'studio', isObjectsView);
  const [selected, setSelected] = useUIState(doc.id, 'studio.selected', '');
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<{ text: string; error?: boolean } | null>(null);
  const [target, setTarget] = useState<Target | null>(null);
  /** Counts what was saved: the look's components are compiled again when it changes. */
  const [rev, setRev] = useState(0);

  const load = useCallback(() => motionApi.view(doc.id).then(setData, () => setData(null)), [doc.id]);
  const dataRef = useRef(data);
  dataRef.current = data;
  useEffect(() => { void load(); }, [load]);
  // saved anywhere else (a part's code, a take, the chat, a run): drawn again from what is saved now
  useEffect(() => onServerEvent<{ name: string }>('cs-motion:motion-changed', ({ name }) => {
    if (name !== doc.id) return;
    compiled.current.clear(); forgetStills(); setRev(r => r + 1); void load();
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
      setBusy(idOf(e)); setNote({ text: `${tr('Writing')} ${e.type}… ${tr('about a minute each')}` });
      try {
        const r = await motionApi.component(doc.id, e.type, e.own);
        const errs = r.problems.filter(p => p.level === 'error'), warns = r.problems.filter(p => p.level === 'warning');
        setNote({ text: `${e.type}: ${tr('saved')}${andSpend(r.cost, r.spend)}${errs.length ? ` · ${errs.length} ${tr('errors left')}: ${errs[0].message}` : ''}${warns.length ? ` · ${warns[0].message}` : ''}`, error: errs.length > 0 });
      } catch (err) { setNote({ text: `${e.type}: ${(err as Error).message}`, error: true }); break; }
    }
    setBusy(null); compiled.current.clear(); forgetStills(); setRev(r => r + 1); await load();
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
    setBusy(null); compiled.current.clear(); setRev(r => r + 1); await load();
  };

  // The look's components compiled for a scene, once, and how long that took.
  const compiled = useRef(new Map<string, ReturnType<CompiledFor>>());
  const compiledFor = useCallback((key: string, version?: Version) => {
    const kept = version ? `${key}|${version.type}|${version.id}` : key;
    let p = compiled.current.get(kept);
    if (!p) {
      p = Promise.all([motionApi.source(doc.id, key, version), loadAssetImages(doc)]).then(([{ source }]) => {
        const a = performance.now();
        // a 3D world's components are Three.js code in its 3D look
        if (dataRef.current?.scenes.find(s => s.key === key)?.seq.dim === '3d') return { made: null as unknown as CompiledComponents, made3d: compile3D(source), ms: performance.now() - a };
        const made = compileComponents(source);
        return { made, ms: performance.now() - a };
      });
      p.catch(() => compiled.current.delete(kept));
      compiled.current.set(kept, p);
    }
    return p;
    // (`rev`: a new function when what is saved changed, so whoever draws from it draws again)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc, rev]);

  if (!data || !data.scenes.length) return !data ? null : doc.plan === 'graph' && doc.entities?.length ? <PlanKinds doc={doc} index={index} onPick={onPick} />
    : <EmptyState icon={<Shapes />} title={tr('No objects yet')} {...(onOpenMotion && { action: { label: tr('Open the motion graph'), onClick: onOpenMotion } })}>
      {tr('Objects are the things a scene\'s motion graph draws. They show here once a scene is written as a graph.')}</EmptyState>;
  const missing = entries.filter(e => !e.coded && !e.def.parts && e.uses.length);
  const showComponent = (type: string, own?: string) => { setSelected(own ? `${type}@${own}` : type); setView('studio'); };
  const note$ = note && <p className={`mg-note${note.error ? ' err' : ''}${view === 'studio' ? ' studio-toast' : ''}`} role="status">{note.text}{view === 'studio' && <button type="button" onClick={() => setNote(null)} aria-label={tr('Close')}>×</button>}</p>;

  if (view === 'studio') return <>
    <ComponentStudio doc={doc} data={data} entries={entries} index={index} compiledFor={compiledFor} rev={rev} busy={busy} onWrite={list => void write(list)} onShare={e => void share(e)}
      selected={selected} onSelect={setSelected} />
    {note$}
  </>;

  return <section className={`mgc${target ? ' with-dock' : ''}`} aria-label={tr('Motion graph components')}>
    <div className="mgc-head">
      <h2>{view === 'grid' ? `${tr('Components')} (${entries.length})` : tr('Nodes by scene')}</h2>
      <button type="button" className="btn" disabled={!!busy || !missing.length} onClick={() => void write(missing)}>{tr('Write every missing component')} ({missing.length})</button>
      {data.look && <span className="mg-meta">{tr('Look')}: {data.look}</span>}
    </div>
    {note$}

    {view === 'grid'
      ? <div className="mgc-grid">{entries.map(e => <button type="button" key={idOf(e)} className="mgc-tile" onClick={() => showComponent(e.type, e.own)} title={tr('Open it in the studio')}>
          <Preview compiledFor={compiledFor} entry={e} label={e.type} />
          <span className="mgc-tile-name"><b>{e.type}</b><span className={`mgc-state ${e.coded ? 'ok' : e.def.parts ? 'parts' : 'none'}`}>{e.coded ? tr('code') : e.def.parts ? tr('parts') : tr('no code')}</span></span>
          <span className="mgc-tile-meta">{e.uses.length} {tr('nodes')}{variationsOf(e) ? ` · ${variationsOf(e)}` : ''}{e.own ? ` · ${tr('take')} ${e.own.split('@')[1]}` : ''}</span>
        </button>)}</div>
      : <MotionNodes doc={doc} data={data} index={index} onPick={onPick} compiledFor={compiledFor} onOpen={setTarget} onComponent={showComponent} />}

    {target && <section className="mgc-dock" aria-label={tr('Drawn live')}>
      <Bench key={target.kind === 'component' ? `c:${idOf(target.entry)}:${target.use}:${target.move ?? ''}:${target.pose ?? ''}` : `n:${target.key}:${target.ids.join(',')}`}
        target={target} data={data} compiledFor={compiledFor} onClose={() => setTarget(null)}
        onUse={use => target.kind === 'component' && setTarget({ ...target, use })}
        onScene={(key, node) => setTarget({ kind: 'nodes', key, ids: [node] })} />
    </section>}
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
