import { useEffect, useState } from 'react';
import { ASPECTS, EASES, ID_PATTERN, PRIMITIVES, VERBS, propsFor, sample, type Compiled, type SceneDoc, type Step, type Validation } from '../engine';
import { useTime } from './clock';
import { ColorField, NumberField, PropField, TextField, VecField } from './fields';
import { AnimationBuilder, VerbFields } from './AnimationEditor';
import { createTemplate, templateMeta, TEMPLATE_NAMES, type TemplateParams } from './templates';
import { api, type SceneVersion } from './api';
import { baseWorldTransform } from './doc';
import type { Mode } from './Viewport';

export type Selection = { kind: 'object'; id: string; ids?: string[] } | { kind: 'step'; index: number } | null;
export const selectedObjectIds = (selection: Selection) => selection?.kind === 'object' ? (selection.ids?.length ? selection.ids : [selection.id]) : [];

interface Props {
  doc: SceneDoc;
  sceneName: string;
  compiled: Compiled;
  mode: Mode;
  playing: boolean;
  selection: Selection;
  validation: Validation;
  reference: { src: string; opacity: number; offset?: [number, number]; scale?: number; blend?: React.CSSProperties['mixBlendMode'] } | null;
  guides: boolean;
  onObjectProp(id: string, prop: string, value: unknown): void;
  onObjectWorldProp(id: string, prop: 'position' | 'rotation' | 'scale', value: unknown): void;
  onRename(id: string, next: string): string | null;
  onParent(id: string, parent: string | null): void;
  onDelete(id: string): void;
  onDuplicate(id: string): void;
  onStep(index: number, step: Step): void;
  onAddStep(step: Step): void;
  onStepAction(index: number, action: 'delete' | 'duplicate' | 'up' | 'down'): void;
  onGroup(ids: string[]): void;
  onAlign(ids: string[], axis: 0 | 1 | 2): void;
  onDistribute(ids: string[], axis: 0 | 1 | 2): void;
  onDeleteMany(ids: string[]): void;
  onScene(recipe: (doc: SceneDoc) => void, key: string): void;
  onReplaceScene(doc: SceneDoc): void;
  onCheckpoint(): Promise<void>;
  onCameraFromView(): void;
  onReferenceOpacity(o: number): void;
  onUploadReference(file: File): Promise<void>;
  onGuides(value: boolean): void;
  onSelect(sel: Selection): void;
}

const GROUPS: [string, string[]][] = [
  ['Transform', ['position', 'rotation', 'scale']],
  ['Geometry', ['shape', 'size', 'roundness', 'innerRadius', 'tubeRadius', 'detail', 'points', 'holes', 'depth', 'bevel', 'bevelSegments', 'smooth', 'curveSegments', 'profile', 'segments', 'sweep', 'path', 'radius', 'radialSegments', 'closed', 'caps', 'vertices', 'faces', 'skin', 'length', 'width', 'height', 'thickness']],
  ['Content', ['text', 'number', 'contents', 'label', 'sublabel', 'from', 'to']],
];

/** Properties that only do something for one kind of geometry stay out of the way until they apply. */
const APPLIES: Record<string, (values: Props['compiled']['base'][string]) => boolean> = {
  roundness: v => v.shape === 'roundedBox',
  innerRadius: v => v.shape === 'ring',
  tubeRadius: v => v.shape === 'torus',
  detail: v => ['tetrahedron', 'octahedron', 'dodecahedron', 'icosahedron'].includes(v.shape as string),
  curveSegments: v => v.smooth === true,
  caps: v => v.closed !== true,
};

export default function Inspector(p: Props) {
  const sel = p.selection;
  const ids = selectedObjectIds(sel);
  if (ids.length > 1) return <MultiObjectPanel {...p} ids={ids} />;
  if (sel?.kind === 'object' && p.compiled.base[sel.id]) return <ObjectPanel {...p} id={sel.id} />;
  if (sel?.kind === 'step' && p.doc.timeline[sel.index]) return <StepPanel {...p} index={sel.index} />;
  return <ScenePanel {...p} />;
}

function ObjectPanel(p: Props & { id: string }) {
  const time = useTime(!p.playing);
  const type = p.compiled.types[p.id];
  const specs = propsFor(type)!;
  const values = p.mode === 'setup' ? p.compiled.base[p.id] : sample(p.compiled, time).objects[p.id];
  const obj = p.doc.objects.find(o => o.id === p.id)!;
  const [name, setName] = useState(p.id);
  const [space, setSpace] = useState<'local' | 'world'>('local');
  const [nameError, setNameError] = useState<string | null>(null);
  useEffect(() => { setName(p.id); setNameError(null); }, [p.id]);
  const grouped = new Set(GROUPS.flatMap(([, keys]) => keys));
  const rest = Object.keys(specs).filter(k => !grouped.has(k));
  // A property the file sets stays visible even when it does nothing, so it can be seen and removed.
  const shown = (k: string) => k in specs && (obj[k] !== undefined || !APPLIES[k] || APPLIES[k](values));
  const sections: [string, string[]][] = [...GROUPS.map(([t, keys]) => [t, keys.filter(shown)] as [string, string[]]), ['Look', rest]];
  const parents = p.doc.objects.filter(o => o.id !== p.id && o.type !== 'arrow');

  return (
    <aside className="inspector" aria-label="Inspector">
      <header className="panel-head">
        <span className={`type-chip ${type}`}>{type}</span>
        <input className={`name-input${nameError ? ' invalid' : ''}`} aria-label="Object id" value={name} spellCheck={false}
          onChange={e => setName(e.target.value)}
          onBlur={() => { if (name !== p.id) { const err = p.onRename(p.id, name); setNameError(err); if (err) setName(p.id); } }}
          onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} />
      </header>
      {nameError && <p className="field-error">{nameError}</p>}
      <p className="panel-doc">{PRIMITIVES[type].doc}</p>
      <p className={`mode-note ${p.mode}`}>{p.mode === 'setup' ? 'Editing the starting state.' : `Edits add keyframes ending at ${time.toFixed(2)}s.`}</p>
      <AnimationBuilder doc={p.doc} compiled={p.compiled} targets={[p.id]} onAdd={p.onAddStep} />
      {sections.map(([title, keys]) => keys.length > 0 && (
        <section key={title} className="group">
          <header className="group-title"><h3>{title}</h3>{title === 'Transform' && <div className="segmented mini" role="radiogroup" aria-label="Transform space"><button role="radio" aria-checked={space === 'local'} className={space === 'local' ? 'on' : ''} onClick={() => setSpace('local')}>Local</button><button role="radio" aria-checked={space === 'world'} className={space === 'world' ? 'on' : ''} disabled={p.mode === 'animate'} onClick={() => setSpace('world')}>World</button></div>}</header>
          {keys.map(k => (
            <div className="field" key={k}>
              <span className="field-label" title={specs[k].doc}>{k}{obj[k] !== undefined && <i className="set-dot" title="Set in scene file" />}</span>
              <PropField name={k} spec={specs[k]} value={space === 'world' && p.mode === 'setup' && ['position', 'rotation', 'scale'].includes(k) ? baseWorldTransform(p.compiled, p.id)[k as 'position'] : values[k]} onChange={v => space === 'world' && p.mode === 'setup' && ['position', 'rotation', 'scale'].includes(k) ? p.onObjectWorldProp(p.id, k as 'position', v) : p.onObjectProp(p.id, k, v)} />
            </div>
          ))}
        </section>
      ))}
      {PRIMITIVES[type].transform && (
        <section className="group">
          <h3>Hierarchy</h3>
          <div className="field">
            <span className="field-label">parent</span>
            <select aria-label="Parent" value={obj.parent ?? ''} onChange={e => p.onParent(p.id, e.target.value || null)}>
              <option value="">(none)</option>
              {parents.map(o => <option key={o.id} value={o.id}>{o.id}</option>)}
            </select>
          </div>
        </section>
      )}
      <StepsFor {...p} />
      <div className="panel-actions">
        <button className="btn" onClick={() => p.onDuplicate(p.id)} title="Duplicate (⌘D)">Duplicate</button>
        <button className="btn danger" onClick={() => p.onDelete(p.id)} title="Delete (⌫)">Delete</button>
      </div>
    </aside>
  );
}

function MultiObjectPanel(p: Props & { ids: string[] }) {
  const types = [...new Set(p.ids.map(id => p.compiled.types[id]))];
  return <aside className="inspector" aria-label="Multiple object inspector">
    <header className="panel-head"><span className="type-chip scene">{p.ids.length} objects</span><strong>{types.join(', ')}</strong></header>
    <p className="panel-doc">Add one animation to every selected object, or arrange their starting positions.</p>
    <AnimationBuilder doc={p.doc} compiled={p.compiled} targets={p.ids} onAdd={p.onAddStep} />
    <section className="group">
      <h3>Arrange starting state</h3>
      <div className="button-grid three"><button className="btn" onClick={() => p.onAlign(p.ids, 0)}>Align X</button><button className="btn" onClick={() => p.onAlign(p.ids, 1)}>Align Y</button><button className="btn" onClick={() => p.onAlign(p.ids, 2)}>Align Z</button></div>
      <div className="button-grid three"><button className="btn" disabled={p.ids.length < 3} onClick={() => p.onDistribute(p.ids, 0)}>Space X</button><button className="btn" disabled={p.ids.length < 3} onClick={() => p.onDistribute(p.ids, 1)}>Space Y</button><button className="btn" disabled={p.ids.length < 3} onClick={() => p.onDistribute(p.ids, 2)}>Space Z</button></div>
      <button className="btn" onClick={() => p.onGroup(p.ids)}>Group selection</button>
    </section>
    <div className="panel-actions"><button className="btn danger" onClick={() => p.onDeleteMany(p.ids)}>Delete {p.ids.length} objects</button></div>
  </aside>;
}

function StepsFor(p: Props & { id: string }) {
  const steps = p.compiled.steps.filter(s => s.targets.includes(p.id));
  if (!steps.length) return null;
  return (
    <section className="group">
      <h3>Animated by</h3>
      <ul className="step-links">
        {steps.map(s => <li key={s.index}><button onClick={() => p.onSelect({ kind: 'step', index: s.index })}><span>{s.start.toFixed(2)}s</span>{s.summary}</button></li>)}
      </ul>
    </section>
  );
}

function StepPanel(p: Props & { index: number }) {
  const step = p.doc.timeline[p.index];
  const rs = p.compiled.steps.find(s => s.index === p.index);
  const verb = VERBS[step.do];
  const [json, setJson] = useState(() => JSON.stringify(step, null, 2));
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { setJson(JSON.stringify(step, null, 2)); setError(null); }, [step]);
  const set = (patch: Partial<Step>) => {
    const next = { ...step, ...patch };
    for (const k of Object.keys(patch)) if (patch[k] === undefined || patch[k] === '') delete next[k];
    p.onStep(p.index, next);
  };
  const apply = () => {
    try {
      const parsed = JSON.parse(json);
      if (!parsed || typeof parsed !== 'object' || typeof parsed.do !== 'string') throw new Error('A step needs a "do" verb.');
      setError(null);
      p.onStep(p.index, parsed);
    } catch (e) { setError((e as Error).message); }
  };
  const issues = [...p.validation.errors, ...p.validation.warnings].filter(i => i.path.startsWith(`timeline[${p.index}]`));
  return (
    <aside className="inspector" aria-label="Step inspector">
      <header className="panel-head">
        <span className="type-chip step">step {p.index}</span>
        <select className="step-verb" aria-label="Action" value={step.do} onChange={e => {
          const keep = new Set(['id', 'target', 'at', 'duration', 'ease', 'stagger', 'staggerFrom', 'repeat', 'yoyo', 'note']);
          const next: Step = { do: e.target.value };
          for (const [key, value] of Object.entries(step)) if (keep.has(key)) next[key] = value;
          p.onStep(p.index, next);
        }}>{Object.keys(VERBS).map(action => <option key={action}>{action}</option>)}</select>
      </header>
      <p className="panel-doc">{verb?.doc}</p>
      {rs && <p className="mode-note">Runs {rs.start.toFixed(2)}s → {rs.end.toFixed(2)}s</p>}
      <section className="group">
        <div className="field"><span className="field-label" title="Number = absolute seconds; <, >, <+0.2, >+0.3, +=0.5, label+0.5">at</span>
          <input aria-label="Start" value={step.at === undefined ? '' : String(step.at)} placeholder="after previous"
            onChange={e => { const v = e.target.value.trim(); set({ at: v === '' ? undefined : /^\d*\.?\d+$/.test(v) ? Number(v) : v }); }} /></div>
        {step.do !== 'set' && step.do !== 'label' && <div className="field"><span className="field-label">duration</span>
          <NumberField label="s" value={rs ? (step.duration ?? verb?.duration ?? 0.6) : 0} min={0} onChange={v => set({ duration: v })} /></div>}
        <div className="field"><span className="field-label">ease</span>
          <select aria-label="Ease" value={step.ease ?? ''} onChange={e => set({ ease: e.target.value || undefined })}>
            <option value="">default ({verb?.ease})</option>{EASES.map(e => <option key={e}>{e}</option>)}
          </select></div>
        {verb?.target !== 'none' && <div className="field"><span className="field-label">target</span>
          <input aria-label="Targets" value={Array.isArray(step.target) ? step.target.join(', ') : step.target ?? ''}
            onChange={e => { const ids = e.target.value.split(',').map(s => s.trim()).filter(Boolean); set({ target: ids.length > 1 ? ids : ids[0] }); }} /></div>}
        {Array.isArray(step.target) && step.target.length > 1 && <div className="field"><span className="field-label">stagger</span><NumberField label="s" value={Number(step.stagger ?? 0)} min={0} onChange={v => set({ stagger: v || undefined })} /></div>}
        {Array.isArray(step.target) && step.target.length > 1 && <div className="field"><span className="field-label">order</span><select aria-label="Stagger order" value={String(step.staggerFrom ?? 'start')} onChange={e => set({ staggerFrom: e.target.value === 'start' ? undefined : e.target.value as 'end' | 'center' })}><option>start</option><option>end</option><option>center</option></select></div>}
        <VerbFields doc={p.doc} compiled={p.compiled} step={step} onChange={next => p.onStep(p.index, next)} />
        <div className="field"><span className="field-label">repeat</span><NumberField label="×" value={Number(step.repeat ?? 1)} min={1} step={1} onChange={v => set({ repeat: v <= 1 ? undefined : Math.round(v) })} /></div>
        {(step.repeat as number | undefined) && Number(step.repeat) > 1 ? <div className="field"><span className="field-label">yoyo</span><input type="checkbox" aria-label="Yoyo" checked={!!step.yoyo} onChange={e => set({ yoyo: e.target.checked || undefined })} /></div> : null}
        <div className="field"><span className="field-label">note</span><TextField label="Narration note" value={step.note ?? ''} onChange={v => set({ note: v || undefined })} /></div>
      </section>
      <details className="group advanced">
        <summary>Advanced JSON</summary>
        <textarea className="code" aria-label="Step JSON" spellCheck={false} value={json} rows={Math.min(16, json.split('\n').length + 1)}
          onChange={e => setJson(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) apply(); }} />
        {error && <p className="field-error">{error}</p>}
        <button className="btn" onClick={apply} disabled={json === JSON.stringify(step, null, 2)}>Apply JSON (⌘↵)</button>
      </details>
      {issues.length > 0 && <ul className="issues">{issues.map((i, k) => <li key={k}>{i.message}</li>)}</ul>}
      <div className="panel-actions">
        <button className="btn" onClick={() => p.onStepAction(p.index, 'up')} disabled={p.index === 0}>Move up</button>
        <button className="btn" onClick={() => p.onStepAction(p.index, 'down')} disabled={p.index === p.doc.timeline.length - 1}>Move down</button>
        <button className="btn" onClick={() => p.onStepAction(p.index, 'duplicate')}>Duplicate</button>
        <button className="btn danger" onClick={() => p.onStepAction(p.index, 'delete')}>Delete</button>
      </div>
    </aside>
  );
}

function ScenePanel(p: Props) {
  const { doc, compiled } = p;
  const stage = compiled.stage;
  const cam = compiled.cameraBase;
  return (
    <aside className="inspector" aria-label="Scene settings">
      <header className="panel-head"><span className="type-chip scene">scene</span><strong>Settings</strong></header>
      <AnimationBuilder doc={p.doc} compiled={p.compiled} targets={[]} onAdd={p.onAddStep} />
      {templateMeta(doc) && <TemplateSettings key={JSON.stringify(templateMeta(doc))} doc={doc} onReplace={p.onReplaceScene} onDetach={() => p.onScene(d => { if (d.meta) { delete d.meta.template; if (!Object.keys(d.meta).length) delete d.meta; } }, 'detach-template')} />}
      <section className="group">
        <div className="field"><span className="field-label">title</span><TextField label="Title" value={doc.title} onChange={v => p.onScene(d => { d.title = v; }, 'title')} /></div>
        <div className="field"><span className="field-label">about</span><TextField label="Description" multiline value={doc.description ?? ''} onChange={v => p.onScene(d => { if (v) d.description = v; else delete d.description; }, 'description')} /></div>
        <div className="field"><span className="field-label" title="Leave at 0 to end 1s after the last step">duration</span>
          <NumberField label="s" value={doc.duration ?? 0} min={0} step={0.1} onChange={v => p.onScene(d => { if (v > 0) d.duration = v; else delete d.duration; }, 'duration')} /></div>
      </section>
      <section className="group">
        <h3>Stage</h3>
        <div className="field"><span className="field-label">background</span><ColorField label="Background" value={stage.background} onChange={v => p.onScene(d => { d.stage = { ...d.stage, background: v }; }, 'bg')} /></div>
        <div className="field"><span className="field-label">lighting</span>
          <select aria-label="Lighting" value={stage.lighting} onChange={e => p.onScene(d => { d.stage = { ...d.stage, lighting: e.target.value as 'studio' }; }, 'light')}>
            {['studio', 'soft', 'dramatic'].map(o => <option key={o}>{o}</option>)}
          </select></div>
        <div className="field"><span className="field-label">aspect</span>
          <select aria-label="Aspect" value={stage.aspect} onChange={e => p.onScene(d => { d.stage = { ...d.stage, aspect: e.target.value as '16:9' }; }, 'aspect')}>
            {Object.keys(ASPECTS).map(o => <option key={o}>{o}</option>)}
          </select></div>
        <div className="field"><span className="field-label">floor</span>
          <input type="checkbox" aria-label="Floor" checked={stage.floor} onChange={e => p.onScene(d => { d.stage = { ...d.stage, floor: e.target.checked }; }, 'floor')} />
          <NumberField label="y" value={stage.floorY} step={0.05} onChange={v => p.onScene(d => { d.stage = { ...d.stage, floorY: v }; }, 'floorY')} /></div>
        <div className="field"><span className="field-label">guides</span><input type="checkbox" aria-label="Composition guides" checked={p.guides} onChange={e => p.onGuides(e.target.checked)} /></div>
      </section>
      <section className="group">
        <h3 title="Effects on the rendered frame, seen through the scene camera">Finish</h3>
        {([['ao', 'occlusion', 'Ambient occlusion: soft darkening where surfaces meet'], ['shadowSoftness', 'soft shadow', 'Blur of cast shadows. Point lights cast none while it is on'], ['vignette', 'vignette', 'Darkened frame edges'], ['grain', 'grain', 'Film grain']] as const).map(([key, label, title]) => (
          <div className="field" key={key}><span className="field-label" title={title}>{label}</span>
            <NumberField label="0-1" title={title} value={stage[key]} min={0} max={1} step={0.05} onChange={v => p.onScene(d => { d.stage = { ...d.stage, [key]: v }; if (!v) delete (d.stage as Record<string, unknown>)[key]; }, `finish-${key}`)} /></div>
        ))}
      </section>
      <section className="group">
        <h3>Camera at start</h3>
        <div className="field"><span className="field-label">position</span><VecField value={cam.position} onChange={v => p.onScene(d => { d.camera = { ...d.camera, position: v as [number, number, number] }; }, 'camPos')} /></div>
        <div className="field"><span className="field-label">lookAt</span><VecField value={cam.lookAt} onChange={v => p.onScene(d => { d.camera = { ...d.camera, lookAt: v as [number, number, number] }; }, 'camLook')} /></div>
        <div className="field"><span className="field-label">fov</span><NumberField label="°" value={cam.fov} min={5} max={120} step={1} onChange={v => p.onScene(d => { d.camera = { ...d.camera, fov: v }; }, 'fov')} /></div>
        <div className="field"><span className="field-label" title="Depth of field, 0-1: 0 keeps everything sharp. Focus is the lookAt point unless camera.focus names a point or an object">aperture</span>
          <NumberField label="0-1" value={cam.aperture ?? 0} min={0} max={1} step={0.05} onChange={v => p.onScene(d => { d.camera = { ...d.camera, aperture: v }; if (!v) delete d.camera.aperture; }, 'aperture')} /></div>
        <button className="btn" onClick={p.onCameraFromView} title="Switch to Free view, frame the shot, then press this">Use free-view camera</button>
        <div className="button-grid three"><button className="btn" onClick={() => p.onScene(d => { d.camera = { position: [0, cam.lookAt[1], 12], lookAt: cam.lookAt, fov: cam.fov }; }, 'camera-front')}>Front</button><button className="btn" onClick={() => p.onScene(d => { d.camera = { position: [8, 7, 9], lookAt: cam.lookAt, fov: cam.fov }; }, 'camera-iso')}>Isometric</button><button className="btn" onClick={() => p.onScene(d => { d.camera = { position: [0, 12, 0.01], lookAt: cam.lookAt, fov: cam.fov }; }, 'camera-top')}>Top</button></div>
      </section>
      <section className="group">
        <h3>Reference image</h3>
        <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" aria-label="Upload reference image" onChange={e => { const file = e.target.files?.[0]; if (file) p.onUploadReference(file); }} />
        <div className="field"><span className="field-label" title="Path inside scenes/, e.g. refs/memory.png">path</span>
          <TextField label="Reference image" value={String(doc.meta?.reference ?? '')} onChange={v => p.onScene(d => { d.meta = { ...d.meta }; if (v) d.meta.reference = v; else delete d.meta.reference; if (!Object.keys(d.meta).length) delete d.meta; }, 'ref')} /></div>
        {p.reference && <div className="field"><span className="field-label">overlay</span>
          <input type="range" aria-label="Reference opacity" min={0} max={1} step={0.05} value={p.reference.opacity} onChange={e => p.onReferenceOpacity(Number(e.target.value))} /></div>}
        {p.reference && <><div className="field"><span className="field-label">offset %</span><VecField labels={['X', 'Y']} value={p.reference.offset ?? [0, 0]} step={1} onChange={value => p.onScene(d => { d.meta = { ...d.meta, referenceOffset: value }; }, 'reference-offset')} /></div><div className="field"><span className="field-label">scale</span><NumberField label="×" value={p.reference.scale ?? 1} min={0.1} max={5} step={0.05} onChange={value => p.onScene(d => { d.meta = { ...d.meta, referenceScale: value }; }, 'reference-scale')} /></div><div className="field"><span className="field-label">blend</span><select aria-label="Reference blend mode" value={String(p.reference.blend ?? 'screen')} onChange={e => p.onScene(d => { d.meta = { ...d.meta, referenceBlend: e.target.value }; }, 'reference-blend')}><option>screen</option><option>normal</option><option>multiply</option><option>difference</option></select></div></>}
      </section>
      <Revisions sceneName={p.sceneName} doc={doc} onCheckpoint={p.onCheckpoint} onRestore={p.onReplaceScene} />
      <Issues {...p} />
    </aside>
  );
}

function Revisions({ sceneName, doc, onCheckpoint, onRestore }: { sceneName: string; doc: SceneDoc; onCheckpoint(): Promise<void>; onRestore(doc: SceneDoc): void }) {
  const [versions, setVersions] = useState<SceneVersion[]>([]);
  const [selected, setSelected] = useState<{ version: SceneVersion; doc: SceneDoc } | null>(null);
  const [busy, setBusy] = useState(false);
  const load = () => api.history(sceneName).then(setVersions).catch(() => setVersions([]));
  useEffect(() => { load(); }, [sceneName]);
  const summary = selected ? (() => {
    const current = new Map(doc.objects.map(object => [object.id, JSON.stringify(object)]));
    const prior = new Map(selected.doc.objects.map(object => [object.id, JSON.stringify(object)]));
    const added = [...current.keys()].filter(id => !prior.has(id)).length;
    const removed = [...prior.keys()].filter(id => !current.has(id)).length;
    const changed = [...current].filter(([id, value]) => prior.has(id) && prior.get(id) !== value).length;
    return `${added} added · ${removed} removed · ${changed} changed · ${selected.doc.timeline.length} → ${doc.timeline.length} steps`;
  })() : '';
  return <details className="group revisions">
    <summary>Revisions <span className="muted">{versions.length}</span></summary>
    <p className="panel-doc">Automated backups and checkpoints can be reviewed and restored as an undoable edit.</p>
    <button className="btn" disabled={busy} onClick={async () => { setBusy(true); await onCheckpoint(); await load(); setBusy(false); }}>{busy ? 'Saving…' : 'Create checkpoint'}</button>
    {versions.length > 0 && <ul className="revision-list">{versions.map(version => <li key={version.id}><button onClick={async () => { const versionDoc = await api.readVersion(sceneName, version.id); setSelected({ version, doc: versionDoc }); }}><strong>{new Date(version.created).toLocaleString()}</strong><span>{version.objects} objects · {version.steps} steps</span></button></li>)}</ul>}
    {selected && <div className="revision-compare"><p><strong>{selected.version.title}</strong></p><p className="muted">{summary}</p><button className="btn" onClick={() => { onRestore(selected.doc); setSelected(null); }}>Restore this version</button></div>}
  </details>;
}

function TemplateSettings({ doc, onReplace, onDetach }: { doc: SceneDoc; onReplace(doc: SceneDoc): void; onDetach(): void }) {
  const template = templateMeta(doc)!;
  const [values, setValues] = useState(template.params.values.join(', '));
  const [index, setIndex] = useState(template.params.index);
  const [newValue, setNewValue] = useState(template.params.newValue);
  const parsed = values.split(',').map(value => value.trim()).filter(Boolean).slice(0, 8);
  const params: TemplateParams = { values: parsed, index, newValue };
  return <section className="group template-settings">
    <h3>Template · {TEMPLATE_NAMES[template.kind]}</h3>
    <p className="panel-doc">Regenerating is one undoable edit. Detach when you want to keep hand-tuned changes independent.</p>
    <div className="field"><span className="field-label">values</span><input aria-label="Template values" value={values} onChange={e => setValues(e.target.value)} /></div>
    {template.kind !== 'stack-push' && <div className="field"><span className="field-label">{template.kind === 'linked-list-insert' ? 'after index' : 'index'}</span><NumberField label="#" value={index} min={0} max={Math.max(0, parsed.length)} step={1} onChange={value => setIndex(Math.round(value))} /></div>}
    <div className="field"><span className="field-label">new value</span><input aria-label="Template new value" value={newValue} onChange={e => setNewValue(e.target.value)} /></div>
    <div className="panel-actions"><button className="btn primary" disabled={!parsed.length} onClick={() => onReplace(createTemplate(template.kind, doc.title, params))}>Regenerate</button><button className="btn" onClick={onDetach}>Detach template</button></div>
  </section>;
}

function Issues(p: Props) {
  const { errors, warnings } = p.validation;
  if (!errors.length && !warnings.length) return <p className="ok-note">Scene is valid.</p>;
  const select = (path: string) => {
    const obj = /^objects\[\d+\] \(([\w-]+)\)/.exec(path) ?? /^objects \(([\w-]+)\)/.exec(path);
    if (obj && ID_PATTERN.test(obj[1])) return p.onSelect({ kind: 'object', id: obj[1] });
    const step = /^timeline\[(\d+)\]/.exec(path);
    if (step) p.onSelect({ kind: 'step', index: Number(step[1]) });
  };
  return (
    <section className="group">
      <h3>{errors.length ? `${errors.length} error${errors.length > 1 ? 's' : ''}` : 'Warnings'}</h3>
      <ul className="issues">
        {[...errors.map(i => ({ ...i, level: 'error' })), ...warnings.map(i => ({ ...i, level: 'warning' }))].map((i, k) => (
          <li key={k} className={i.level}><button onClick={() => select(i.path)}><code>{i.path}</code> {i.message}</button></li>
        ))}
      </ul>
    </section>
  );
}
