import { useEffect, useState } from 'react';
import { ASPECTS, EASES, ID_PATTERN, PRIMITIVES, VERBS, propsFor, sample, type Compiled, type SceneDoc, type Step, type Validation } from '../engine';
import { useTime } from './clock';
import { ColorField, NumberField, PropField, TextField, VecField } from './fields';
import type { Mode } from './Viewport';

export type Selection = { kind: 'object'; id: string } | { kind: 'step'; index: number } | null;

interface Props {
  doc: SceneDoc;
  compiled: Compiled;
  mode: Mode;
  playing: boolean;
  selection: Selection;
  validation: Validation;
  reference: { src: string; opacity: number } | null;
  onObjectProp(id: string, prop: string, value: unknown): void;
  onRename(id: string, next: string): string | null;
  onParent(id: string, parent: string | null): void;
  onDelete(id: string): void;
  onDuplicate(id: string): void;
  onStep(index: number, step: Step): void;
  onStepAction(index: number, action: 'delete' | 'duplicate' | 'up' | 'down'): void;
  onScene(recipe: (doc: SceneDoc) => void, key: string): void;
  onCameraFromView(): void;
  onReferenceOpacity(o: number): void;
  onSelect(sel: Selection): void;
}

const GROUPS: [string, string[]][] = [
  ['Transform', ['position', 'rotation', 'scale']],
  ['Content', ['text', 'number', 'contents', 'label', 'sublabel', 'shape', 'from', 'to']],
];

export default function Inspector(p: Props) {
  const sel = p.selection;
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
  const [nameError, setNameError] = useState<string | null>(null);
  useEffect(() => { setName(p.id); setNameError(null); }, [p.id]);
  const grouped = new Set(GROUPS.flatMap(([, keys]) => keys));
  const rest = Object.keys(specs).filter(k => !grouped.has(k));
  const sections: [string, string[]][] = [...GROUPS.map(([t, keys]) => [t, keys.filter(k => k in specs)] as [string, string[]]), ['Look', rest]];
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
      {sections.map(([title, keys]) => keys.length > 0 && (
        <section key={title} className="group">
          <h3>{title}</h3>
          {keys.map(k => (
            <div className="field" key={k}>
              <span className="field-label" title={specs[k].doc}>{k}{obj[k] !== undefined && <i className="set-dot" title="Set in scene file" />}</span>
              <PropField name={k} spec={specs[k]} value={values[k]} onChange={v => p.onObjectProp(p.id, k, v)} />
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
        <strong className="step-verb">{step.do}</strong>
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
        <div className="field"><span className="field-label">note</span><TextField label="Narration note" value={step.note ?? ''} onChange={v => set({ note: v || undefined })} /></div>
      </section>
      <section className="group">
        <h3>Step JSON</h3>
        <textarea className="code" aria-label="Step JSON" spellCheck={false} value={json} rows={Math.min(16, json.split('\n').length + 1)}
          onChange={e => setJson(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) apply(); }} />
        {error && <p className="field-error">{error}</p>}
        <button className="btn" onClick={apply} disabled={json === JSON.stringify(step, null, 2)}>Apply JSON (⌘↵)</button>
      </section>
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
      </section>
      <section className="group">
        <h3>Camera at start</h3>
        <div className="field"><span className="field-label">position</span><VecField value={cam.position} onChange={v => p.onScene(d => { d.camera = { ...d.camera, position: v as [number, number, number] }; }, 'camPos')} /></div>
        <div className="field"><span className="field-label">lookAt</span><VecField value={cam.lookAt} onChange={v => p.onScene(d => { d.camera = { ...d.camera, lookAt: v as [number, number, number] }; }, 'camLook')} /></div>
        <div className="field"><span className="field-label">fov</span><NumberField label="°" value={cam.fov} min={5} max={120} step={1} onChange={v => p.onScene(d => { d.camera = { ...d.camera, fov: v }; }, 'fov')} /></div>
        <button className="btn" onClick={p.onCameraFromView} title="Switch to Free view, frame the shot, then press this">Use free-view camera</button>
      </section>
      <section className="group">
        <h3>Reference image</h3>
        <div className="field"><span className="field-label" title="Path inside scenes/, e.g. refs/memory.png">path</span>
          <TextField label="Reference image" value={String(doc.meta?.reference ?? '')} onChange={v => p.onScene(d => { d.meta = { ...d.meta }; if (v) d.meta.reference = v; else delete d.meta.reference; if (!Object.keys(d.meta).length) delete d.meta; }, 'ref')} /></div>
        {p.reference && <div className="field"><span className="field-label">overlay</span>
          <input type="range" aria-label="Reference opacity" min={0} max={1} step={0.05} value={p.reference.opacity} onChange={e => p.onReferenceOpacity(Number(e.target.value))} /></div>}
      </section>
      <Issues {...p} />
    </aside>
  );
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
