// The component studio: the Objects workspace's main view (docs/motion-graph-plan.md, MG-07). Three panes. On the left,
// the catalog: what is still to be built, then every component, searchable. In the middle, the live viewport, always on:
// the component on its own through its states, held by the rig's sliders and fields, or its node in its real scene, with
// pins to point at what matters. On the right, the workshop for the component in view: the Agent (a conversation that
// changes its code, with the picture, the rig and the pins sent along), its Specs, and its Perf.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Box, Check, MapPin, PanelLeftOpen, PanelRightClose, PanelRightOpen, Pause, Play, RotateCcw, Shapes, SlidersHorizontal } from 'lucide-react';
import { tr } from '../i18n/index.ts';
import { motionApi, type TypeVersion } from './api.ts';
import type { MotionView } from '../mg/types.ts';
import { BenchExtras, BenchNumbers, sceneName, useBench, type BenchState, type CompiledFor, type Entry, type Pin, type Target, type Version } from './MotionBench.tsx';
import { StudioAgent } from './StudioAgent.tsx';
import { StudioBoundary } from './StudioBoundary.tsx';
import { StudioBrief } from './StudioBrief.tsx';
import { StudioCatalog, planId, type PlanKind } from './StudioCatalog.tsx';
import { StudioRig, type Drive } from './StudioRig.tsx';
import { StudioSpecs } from './StudioSpecs.tsx';
import { dimOf, idOf, stateOf, studioContext, withNode } from './studio-model.ts';
import { useUIState } from './ui-state.tsx';
import type { StoryboardDoc } from './types.ts';
import './studio.css';

type Tab = 'agent' | 'specs' | 'perf';
const TABS: { id: Tab; label: string }[] = [{ id: 'agent', label: 'Agent' }, { id: 'specs', label: 'Specs' }, { id: 'perf', label: 'Perf' }];

export interface StudioProps {
  doc: StoryboardDoc; data: MotionView; entries: Entry[]; index: number; compiledFor: CompiledFor;
  /** Counts what was saved: the versions are read again when it changes. */
  rev: number;
  /** The component job's work: which type it is writing, if any (the key of its entry). */
  busy: string | null; onWrite(list: Entry[]): void; onShare(e: Entry): void;
  /** The component in view (its id in the catalog, or a plan kind's), and the call to put another in view. */
  selected: string; onSelect(id: string): void;
}

/**
 * The kinds of thing the plan named that no graph has made a component of, and that a scene not yet written as a graph
 * places in its draft: what is still to build. (A kind the written scenes never needed is the plan's vocabulary only.)
 */
function planKinds(doc: StoryboardDoc, data: MotionView): PlanKind[] {
  const written = new Set(data.scenes.map(s => s.scene));
  return (doc.entities ?? []).filter(e => !(e.id in data.defs)).flatMap(e => {
    const scenes = doc.scenes.flatMap((s, i) => { const n = s.draft?.nodes.filter(x => x.type === e.id).length ?? 0; return n && !written.has(s.id) ? [{ i, title: s.title, n }] : []; });
    return scenes.length ? [{ id: e.id, name: e.name, means: e.means, scenes }] : [];
  });
}

/** How many of a component's latest versions the filmstrip shows. */
const SHOWN = 6;
const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);

export default function ComponentStudio({ doc, data, entries, index, compiledFor, rev, busy, onWrite, onShare, selected, onSelect }: StudioProps) {
  const [railOpen, setRailOpen] = useUIState(doc.id, 'studio.rail', true);
  const [sideOpen, setSideOpen] = useUIState(doc.id, 'studio.side', true);
  const [big, setBig] = useState<string | null>(null);
  const [prefill, setPrefill] = useState('');
  const [, setTab] = useUIState<Tab>(doc.id, 'studio.tab', 'agent', v => TABS.some(t => t.id === v));
  const plan = useMemo(() => planKinds(doc, data), [doc, data]);
  const kind = plan.find(k => planId(k) === selected);
  const entry = kind ? undefined : entries.find(e => idOf(e) === selected) ?? entries.find(e => e.coded && e.uses.length) ?? entries[0];
  const sceneId = doc.scenes[index]?.id;
  const scene = useMemo(() => ({ number: index + 1, keys: new Set(data.scenes.filter(s => s.scene === sceneId).map(s => s.key)) }), [data, sceneId, index]);
  const ask = (text: string) => { setPrefill(text); setTab('agent'); setSideOpen(true); };
  const writing = !!entry && busy === idOf(entry);

  return <section className={`studio-fit${railOpen ? '' : ' no-rail'}${sideOpen ? '' : ' no-side'}`} aria-label={tr('Component studio')}>
    {railOpen && <StudioCatalog entries={entries} plan={plan} data={data} scene={scene} selected={kind ? planId(kind) : entry ? idOf(entry) : ''} onSelect={onSelect} onClose={() => setRailOpen(false)}
      busy={busy !== null} onWriteAll={onWrite} />}
    <StudioBoundary resetKey={kind ? planId(kind) : entry ? idOf(entry) : ''}>
    {!entries.length && !kind
      ? <main className="studio-stage"><div className="workspace-empty"><h2>{tr('No components yet')}</h2><p>{tr('The scenes\' graphs place them; they show here once a scene is written.')}</p></div></main>
      : kind || (entry && (!entry.coded || entry.def.parts))
        ? <StudioShell doc={doc} data={data} entry={entry} kind={kind} railOpen={railOpen} setRailOpen={setRailOpen} sideOpen={sideOpen} setSideOpen={setSideOpen} prefill={prefill} onPrefilled={() => setPrefill('')} onSheet={setBig}
          compiledFor={compiledFor} busy={busy} onWrite={onWrite} onShare={onShare} ask={ask} writing={writing} />
        : entry && <StudioBench key={idOf(entry)} base={entry} doc={doc} data={data} compiledFor={compiledFor} rev={rev} busy={busy} onWrite={onWrite} onShare={onShare} prefill={prefill} onPrefilled={() => setPrefill('')}
          railOpen={railOpen} setRailOpen={setRailOpen} sideOpen={sideOpen} setSideOpen={setSideOpen} onSheet={setBig} ask={ask} />}
    </StudioBoundary>
    {big && <div className="mgc-big" role="dialog" aria-label={tr('Specimen sheet')} onClick={() => setBig(null)}><img src={big} alt={tr('Specimen sheet')} /></div>}
  </section>;
}

interface ShellProps {
  doc: StoryboardDoc; data: MotionView; compiledFor: CompiledFor;
  railOpen: boolean; setRailOpen(v: boolean): void; sideOpen: boolean; setSideOpen(v: boolean): void;
  prefill: string; onPrefilled(): void; onSheet(src: string): void;
  busy: string | null; onWrite(list: Entry[]): void; onShare(e: Entry): void; ask(text: string): void;
}

/** The right rail's frame: its tabs, and what each holds (the agent stays mounted, the others are drawn when first opened). */
function StudioSide({ doc, tab, setTab, close, agent, specs, perf }: {
  doc: StoryboardDoc; tab: Tab; setTab(t: Tab): void; close(): void; agent: React.ReactNode; specs: React.ReactNode; perf: React.ReactNode | null;
}) {
  const seen = useRef<Set<Tab>>(new Set([tab]));
  seen.current.add(tab);
  return <aside className="studio-side" aria-label={tr('Workshop')}>
    <div className="studio-tabs" role="tablist" aria-label={tr('Workshop')}>
      {TABS.map(t => <button type="button" key={t.id} role="tab" aria-selected={tab === t.id} disabled={t.id === 'perf' && !perf} onClick={() => setTab(t.id)}>{tr(t.label)}</button>)}
      <span className="studio-rig-gap" />
      <button type="button" className="studio-icon" onClick={close} aria-label={tr('Hide the workshop')} data-tooltip={tr('Hide the workshop')}><PanelRightClose /></button>
    </div>
    <div className="studio-side-body" data-board={doc.id}>
      <div hidden={tab !== 'agent'} className="studio-pane">{agent}</div>
      {seen.current.has('specs') && <div hidden={tab !== 'specs'} className="studio-pane scroll">{specs}</div>}
      {perf && seen.current.has('perf') && <div hidden={tab !== 'perf'} className="studio-pane scroll">{perf}</div>}
    </div>
  </aside>;
}

/** A component with nothing to draw (no code, made of parts, or only in the plan): its brief in the middle, the workshop beside it. */
function StudioShell({ doc, data, entry, kind, railOpen, setRailOpen, sideOpen, setSideOpen, prefill, onPrefilled, onSheet, compiledFor, busy, onWrite, onShare, ask, writing }: ShellProps & {
  entry?: Entry; kind?: PlanKind; writing: boolean;
}) {
  const [tab, setTab] = useUIState<Tab>(doc.id, 'studio.tab', 'agent', v => TABS.some(t => t.id === v));
  const target = entry ? withNode(entry, data) : undefined;
  return <>
    <div className="studio-center">
      {!railOpen && <button type="button" className="studio-icon studio-reopen left" onClick={() => setRailOpen(true)} aria-label={tr('Show the list')} data-tooltip={tr('Show the list')}><PanelLeftOpen /></button>}
      {!sideOpen && <button type="button" className="studio-icon studio-reopen right" onClick={() => setSideOpen(true)} aria-label={tr('Show the workshop')} data-tooltip={tr('Show the workshop')}><PanelRightOpen /></button>}
      <StudioBrief entry={entry} kind={kind} data={data} doc={doc} busy={busy !== null} writing={writing} onWrite={() => entry && onWrite([entry])} onAsk={ask} />
    </div>
    {sideOpen && <StudioSide doc={doc} tab={tab} setTab={setTab} close={() => setSideOpen(false)} perf={null}
      agent={entry
        ? <StudioAgent boardId={doc.id} entry={entry} look={data.look} drawn={false} context={() => studioContext({ entry, def: entry.def, look: data.look, pins: [] })} capture={() => null} pins={[]} onClearPins={() => undefined}
          prefill={prefill} onPrefilled={onPrefilled} busyWriting={writing} />
        : <PlanAgent doc={doc} kind={kind!} prefill={prefill} onPrefilled={onPrefilled} />}
      specs={target ? <StudioSpecs entry={target} data={data} compiledFor={compiledFor} drive={{}} onVariation={() => undefined} onNode={() => undefined} onWrite={() => onWrite([entry!])} onShare={() => onShare(entry!)} onSheet={onSheet} busy={busy} />
        : <p className="studio-none">{tr('Named by the plan: no graph has made it a component yet. It becomes one when a scene that places it is written as a graph, or when the agent adds it.')}</p>} />}
  </>;
}

/** A kind of thing the plan named, with no component to hold a thread to: the brief goes to the board's agent as a message of its own. */
function PlanAgent({ doc, kind, prefill, onPrefilled }: { doc: StoryboardDoc; kind: PlanKind; prefill: string; onPrefilled(): void }) {
  // the thread is the one of a component of that name, started with the plan's words
  const stand: Entry = { type: kind.id, def: { type: kind.id, about: kind.means, size: [400, 400], channels: {} }, coded: false, uses: [] };
  return <StudioAgent boardId={doc.id} entry={stand} look={null} drawn={false} context={() => `Component studio: the plan names "${kind.id}" (${kind.name}); no graph has made it a component of the board yet.`} capture={() => null} pins={[]} onClearPins={() => undefined}
    prefill={prefill} onPrefilled={onPrefilled} busyWriting={false} />;
}

/** The studio for a component that draws: the live viewport with its rig, pins and transport, and the workshop beside it. */
function StudioBench({ base, doc, data, compiledFor, rev, busy, onWrite, onShare, prefill, onPrefilled, railOpen, setRailOpen, sideOpen, setSideOpen, onSheet }: ShellProps & { base: Entry; rev: number }) {
  const entry = useMemo(() => withNode(base, data), [base, data]);
  const synthetic = base.uses.length === 0;
  const [mode, setMode] = useUIState<'solo' | 'scene'>(doc.id, 'studio.mode', 'solo', v => v === 'solo' || v === 'scene');
  const [rigOpen, setRigOpen] = useUIState(doc.id, 'studio.rig', true);
  const [tab, setTab] = useUIState<Tab>(doc.id, 'studio.tab', 'agent', v => TABS.some(t => t.id === v));
  const [useIdx, setUseIdx] = useState(0);
  const [drive, setDrive] = useState<Drive>({});
  const [pins, setPins] = useState<Pin[]>([]);
  const [pinTool, setPinTool] = useState(false);
  // the filmstrip: the component's earlier code, one of them drawn in place of the code now (and flipped back to it while B is held)
  const [versions, setVersions] = useState<TypeVersion[]>([]);
  const [preview, setPreview] = useState<string | null>(null), [flipped, setFlipped] = useState(false), [versionError, setVersionError] = useState('');
  useEffect(() => {
    let gone = false;
    motionApi.versions(doc.id, base.type, base.own).then(r => !gone && setVersions(r.versions), () => !gone && setVersions([]));
    return () => { gone = true; };
  }, [doc.id, base.type, base.own, rev]);
  // oldest first: v1 the oldest, and the code now after the last
  const strip = useMemo(() => [...versions].reverse(), [versions]);
  const shown = flipped ? null : preview && strip.some(v => v.id === preview) ? preview : null;
  const view = useCallback<CompiledFor>(key => compiledFor(key, shown ? { type: base.type, id: shown, take: base.own } satisfies Version : undefined), [compiledFor, shown, base.type, base.own]);
  const layer = useRef<HTMLDivElement>(null), room = useRef<HTMLDivElement>(null);
  const pick = useRef<BenchState['pickAt'] | null>(null), toolRef = useRef(pinTool);
  toolRef.current = pinTool;

  const sceneMode = mode === 'scene' && !synthetic;
  const use = entry.uses[Math.min(useIdx, entry.uses.length - 1)];
  const target = useMemo<Target>(() => sceneMode
    ? { kind: 'nodes', key: use.key, ids: [use.node.id] }
    : { kind: 'component', entry, use: Math.min(useIdx, entry.uses.length - 1), ...(drive.pose && { pose: drive.pose }), ...(drive.move && { move: drive.move }), ...(drive.ch && { ch: drive.ch }), ...(drive.params && { params: drive.params }) },
  [sceneMode, use, entry, useIdx, drive]);

  // a click on the picture that did not drag: a pin goes there (with the pin tool on, or Alt held)
  const onPoint = useCallback(({ fx, fy, alt }: { fx: number; fy: number; alt: boolean }) => {
    if (!toolRef.current && !alt) return;
    const hit = pick.current?.(fx, fy) ?? null;
    setPins(ps => [...ps, { n: Math.max(0, ...ps.map(p => p.n)) + 1, fx, fy, ...(hit && { part: hit.part, path: hit.path, point: hit.point }) }]);
  }, []);
  const B = useBench({ target, data, compiledFor: view, pins, pinLayer: layer, onPoint, fill: room });
  pick.current = B.pickAt;

  // Space plays and pauses, R shows the rig, P the pin tool (Esc leaves it)
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || typing(e.target)) return;
      if (e.key === ' ') { e.preventDefault(); B.setPlaying(p => !p); }
      else if (e.key === 'r' || e.key === 'R') setRigOpen(!rigOpenRef.current);
      else if (e.key === 'p' || e.key === 'P') setPinTool(t => !t);
      else if (e.key === 'b' || e.key === 'B') setFlipped(true);
      else if (e.key === 'Escape') setPinTool(false);
    };
    const unflip = (e: KeyboardEvent) => { if (e.key === 'b' || e.key === 'B') setFlipped(false); };
    window.addEventListener('keydown', key); window.addEventListener('keyup', unflip);
    return () => { window.removeEventListener('keydown', key); window.removeEventListener('keyup', unflip); };
  }, []);
  const rigOpenRef = useRef(rigOpen);
  rigOpenRef.current = rigOpen;

  const def = entry.def, scenes = data.scenes;
  const nodeLabel = (i: number) => `${entry.uses[i].node.id} · ${(s => s ? sceneName(s) : entry.uses[i].key)(scenes.find(x => x.key === entry.uses[i].key))}`;
  const heldRig = !!drive.ch || !!drive.move || !!drive.pose || !!drive.params;
  const context = () => studioContext({
    entry: base, def, look: data.look, pins, manual: drive.ch, pose: drive.pose, move: drive.move, params: drive.params,
    ...(sceneMode && { scene: { key: use.key, node: use.node.id } }),
  });
  const writing = busy === idOf(base);

  return <>
    <main className="studio-stage">
      <div className="studio-head">
        {!railOpen && <button type="button" className="studio-icon" onClick={() => setRailOpen(true)} aria-label={tr('Show the list')} data-tooltip={tr('Show the list')}><PanelLeftOpen /></button>}
        {dimOf(base, data) === '3d' ? <Box className="studio-kind" /> : <Shapes className="studio-kind" />}
        <h3 className="mono">{base.type}</h3>
        <span className={`studio-state ${stateOf(base)}`}>{base.own ? `${tr('take')} ${base.own.split('@')[1] ?? base.own}` : tr('board')}</span>
        {data.look && <span className="studio-look mono" title={tr('The look its components are written in')}>{data.look}</span>}
        <span className="studio-rig-gap" />
        <div className="studio-seg" role="group" aria-label={tr('Where it is drawn')}>
          <button type="button" className={mode === 'solo' || synthetic ? 'on' : ''} aria-pressed={mode === 'solo' || synthetic} onClick={() => setMode('solo')} title={tr('On its own: through its states, or as the rig holds it')}>{tr('Solo')}</button>
          <button type="button" className={sceneMode ? 'on' : ''} aria-pressed={sceneMode} disabled={synthetic} onClick={() => setMode('scene')} title={tr('Its node alone, where it is in its scene, with the scene\'s camera, look and clips')}>{tr('In scene')}</button>
        </div>
        <select className="studio-select" value={Math.min(useIdx, entry.uses.length - 1)} disabled={synthetic || entry.uses.length < 2} onChange={e => setUseIdx(Number(e.target.value))} aria-label={tr('The node')} title={tr('The node whose params it takes (solo) or that is shown (in scene)')}>
          {entry.uses.map((_, i) => <option key={i} value={i}>{synthetic ? tr('no node places it') : nodeLabel(i)}</option>)}
        </select>
        <span className="studio-sep" />
        <button type="button" className={`studio-icon${pinTool ? ' on' : ''}`} aria-pressed={pinTool} onClick={() => setPinTool(t => !t)} aria-label={tr('Pin')} data-tooltip={`${tr('Drop a numbered pin on the picture to point the agent at something')} (P, or Alt-click)`}><MapPin /></button>
        <button type="button" className={`studio-icon${rigOpen ? ' on' : ''}`} aria-pressed={rigOpen} onClick={() => setRigOpen(!rigOpen)} aria-label={tr('Rig')} data-tooltip={`${tr('The rig: sliders for its channels, fields for its params')} (R)`}><SlidersHorizontal /></button>
        <button type="button" className="studio-icon" disabled={B.viewAtRest} onClick={B.resetView} aria-label={tr('Reset view')} data-tooltip={tr('Put the camera back (double-click the picture)')}><RotateCcw /></button>
        {!sideOpen && <button type="button" className="studio-icon" onClick={() => setSideOpen(true)} aria-label={tr('Show the workshop')} data-tooltip={tr('Show the workshop')}><PanelRightOpen /></button>}
      </div>

      <div className="studio-view" ref={room}>
        <div ref={B.stage} className={`studio-canvas${pinTool ? ' pinning' : ''}`} style={{ '--cw': B.size.w, '--ch': B.size.h } as React.CSSProperties} onPointerDown={B.dragView} onDoubleClick={B.resetView}
          title={B.made?.made3d ? tr('Drag orbits the camera · Shift-drag moves it · wheel goes closer · double-click puts it back') : tr('Drag pans · Shift-drag turns · wheel zooms · double-click puts it back')}>
          <canvas ref={B.canvas} width={B.size.w} height={B.size.h} aria-label={B.what} />
          <div className="studio-pins" ref={layer}>
            {pins.map(p => <button type="button" key={p.n} data-pin={p.n} className="studio-pin" style={{ left: `${p.fx * 100}%`, top: `${p.fy * 100}%` }} onPointerDown={e => e.stopPropagation()} onDoubleClick={e => e.stopPropagation()}
              onClick={() => setPins(ps => ps.filter(x => x.n !== p.n))} title={`${tr('Pin')} ${p.n}${p.part ? ` · ${p.part}` : ''} — ${tr('click to take it off')}`}>{p.n}</button>)}
          </div>
          {B.live?.label && <span className="studio-hud mono">{B.live.label}</span>}
          {shown && <span className="studio-hud version mono">{`v${strip.findIndex(v => v.id === shown) + 1} · ${new Date(strip.find(v => v.id === shown)!.at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })} · ${strip.find(v => v.id === shown)!.label}`}</span>}
          {B.error && <p className="studio-hud err">{B.error}</p>}
          {!B.made && !B.error && <span className="studio-hud mono">{tr('Compiling the look…')}</span>}
        </div>
        {strip.length > 0 && <div className="studio-versions" role="group" aria-label={tr('Versions')}>
          {/* the latest few: it is the last changes that are judged */}
          {strip.length > SHOWN && <span className="studio-more mono" title={`${strip.length - SHOWN} ${tr('earlier versions')}`}>…</span>}
          {strip.map((v, i) => i >= strip.length - SHOWN && <button type="button" key={v.id} className={`studio-chip${shown === v.id ? ' on' : ''}`} aria-pressed={shown === v.id} onClick={() => { setPreview(p => p === v.id ? null : v.id); setVersionError(''); }}
            title={`${new Date(v.at).toLocaleString()} · ${v.label} · ${v.lines} ${tr('lines')}`}>v{i + 1}</button>)}
          <button type="button" className={`studio-chip${!shown ? ' on' : ''}`} aria-pressed={!shown} onClick={() => setPreview(null)} title={tr('The code now')}><Check />{tr('now')}</button>
          <span className="studio-sep" />
          <button type="button" className={`studio-chip${flipped ? ' on' : ''}`} disabled={!preview} onPointerDown={() => setFlipped(true)} onPointerUp={() => setFlipped(false)} onPointerLeave={() => setFlipped(false)}
            title={tr('Hold to see the code now in the same view (B)')}>{tr('Flip')}</button>
          <button type="button" className="studio-chip" disabled={!preview || writing} title={tr('Put this version back: it is checked first, and the code now is kept as a version')}
            onClick={() => { if (!preview) return; setVersionError(''); void motionApi.restoreVersion(doc.id, base.type, preview, base.own).then(() => setPreview(null), e => setVersionError((e as Error).message)); }}>{tr('Revert')}</button>
        </div>}
        {versionError && <p className="studio-hud err">{versionError}</p>}
        {rigOpen && <StudioRig B={B} entry={entry} data={data} doc={doc} drive={drive} setDrive={f => setDrive(f)} locked={sceneMode} onClose={() => setRigOpen(false)} />}
      </div>

      <div className="studio-transport">
        <button type="button" className="studio-icon" onClick={() => B.setPlaying(p => !p)} aria-label={B.playing ? tr('Pause') : tr('Play')} data-tooltip={`${B.playing ? tr('Pause') : tr('Play')} (${tr('Space')})`}>{B.playing ? <Pause /> : <Play />}</button>
        <span className="mono studio-time">{B.t.toFixed(2)} / {(B.from + B.length).toFixed(2)} s</span>
        <input type="range" min={B.from} max={B.from + B.length} step={1 / 30} value={Math.min(Math.max(B.t, B.from), B.from + B.length)} disabled={B.manual} onChange={e => { B.setPlaying(false); B.setT(Number(e.target.value)); }} aria-label={tr('Playhead')} />
        <span className="mono studio-time right" title={tr('Each frame shown here, the look\'s background and finish with it')}>{B.live ? `${B.live.ms < 10 ? B.live.ms.toFixed(1) : Math.round(B.live.ms)} ms` : ''}</span>
        {heldRig && !sceneMode && <span className="studio-held mono" title={tr('Held by hand: the rig is not the loop through its states')}>{tr('held')}</span>}
      </div>
    </main>

    {sideOpen && <StudioSide doc={doc} tab={tab} setTab={setTab} close={() => setSideOpen(false)}
      agent={<StudioAgent boardId={doc.id} entry={base} look={data.look} drawn={!!B.made} context={context} capture={marks => B.capture(marks)} pins={pins} onClearPins={() => setPins([])}
        prefill={prefill} onPrefilled={onPrefilled} busyWriting={writing} />}
      specs={<StudioSpecs entry={base} data={data} compiledFor={compiledFor} drive={drive} onVariation={v => { setMode('solo'); setDrive(d => ({ ...d, ch: undefined, pose: v.pose, move: v.move })); }}
        onNode={i => { setUseIdx(i); setMode('scene'); }} onWrite={() => onWrite([base])} onShare={() => onShare(base)} onSheet={onSheet} busy={busy} />}
      perf={<div className="studio-perf">
        <div className="studio-actions">
          <button type="button" className="btn" onClick={() => void B.measure().then(() => B.setPlaying(true))} disabled={!B.made || B.measuring !== null}>{B.measuring !== null ? `${tr('Measuring')}… ${Math.round(B.measuring * 100)}%` : tr('Measure every frame')}</button>
          {target.kind === 'nodes' && !B.made?.made3d && <button type="button" className="btn ghost" onClick={() => void B.measureGL().then(() => B.setPlaying(true))} disabled={!B.made || B.measuring !== null}
            title={tr('The same frames through the GPU compositor: each node drawn once into a surface and laid down by WebGL, drawn again only when its content changes')}>{tr('GPU compositor')}</button>}
        </div>
        {B.error && <p className="studio-error">{B.error}</p>}
        <BenchNumbers B={B} target={target} />
        <BenchExtras B={B} />
      </div>} />}
  </>;
}
