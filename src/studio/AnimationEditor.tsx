import { useMemo, useState } from 'react';
import { CAMERA_PROPS, EASES, PRIMITIVES, VERBS, propsFor, round, type Compiled, type ParamSpec, type PropSpec, type SceneDoc, type Step } from '../engine';
import { AnchorField, ColorField, NumberField, PropField, TextField, VecField } from './fields';
import { useTime } from './clock';

function defaultParam(spec: ParamSpec, doc: SceneDoc) {
  if (spec.default !== undefined) return structuredClone(spec.default);
  if (spec.kind === 'props') return {};
  if (spec.kind === 'number') return 0;
  if (spec.kind === 'boolean') return false;
  if (spec.kind === 'vec3' || spec.kind === 'number|vec3') return [0, 0, 0];
  if (spec.kind === 'vec3|id') return doc.objects[0]?.id ?? [0, 0, 0];
  if (spec.kind === 'color') return '#e8603c';
  if (spec.kind === 'enum') return spec.options?.[0] ?? '';
  return '';
}

function applicable(verb: string, targets: string[], compiled: Compiled) {
  const spec = VERBS[verb];
  if (spec.target === 'two' && targets.length !== 2) return false;
  if (spec.target === 'required' && targets.length < 1) return false;
  if ((spec.target === 'none' || spec.target === 'camera') && targets.length > 0) return false;
  const types = targets.map(id => compiled.types[id]);
  if ((verb === 'open' || verb === 'close') && types.some(type => type !== 'locker')) return false;
  if (verb === 'draw' && types.some(type => type !== 'arrow')) return false;
  if (verb === 'flip' && types.some(type => !['block', 'node'].includes(type))) return false;
  return true;
}

function propertySpecs(step: Step, compiled: Compiled) {
  const targets = Array.isArray(step.target) ? step.target : step.target ? [step.target] : [];
  const sets = targets.map(id => propsFor(compiled.types[id]) ?? {});
  if (!sets.length && (step.do === 'camera')) return CAMERA_PROPS;
  const first = sets[0] ?? {};
  return Object.fromEntries(Object.entries(first).filter(([key]) => sets.every(specs => key in specs)));
}

function FlexibleField({ label, value, onChange }: { label: string; value: unknown; onChange(value: unknown): void }) {
  const text = Array.isArray(value) ? value.join(', ') : String(value ?? '');
  return <AnchorField label={label} value={text} onChange={onChange} />;
}

function ParamInput({ name, spec, value, onChange, doc, compiled, step }: {
  name: string; spec: ParamSpec; value: unknown; onChange(value: unknown): void; doc: SceneDoc; compiled: Compiled; step: Step;
}) {
  if (spec.kind === 'props') return <PropsInput value={(value ?? {}) as Record<string, unknown>} onChange={onChange} compiled={compiled} step={step} />;
  if (spec.kind === 'number') return <NumberField label="#" value={Number(value ?? 0)} onChange={onChange} />;
  if (spec.kind === 'boolean') return <input type="checkbox" aria-label={name} checked={!!value} onChange={e => onChange(e.target.checked)} />;
  if (spec.kind === 'string') return <TextField label={name} value={String(value ?? '')} onChange={onChange} multiline={name === 'text'} />;
  if (spec.kind === 'color') return <ColorField label={name} value={String(value || '#e8603c')} onChange={onChange} />;
  if (spec.kind === 'vec3') return <VecField value={Array.isArray(value) ? value as number[] : [0, 0, 0]} onChange={onChange} />;
  if (spec.kind === 'vec3|id') return <FlexibleField label={name} value={value} onChange={onChange} />;
  if (spec.kind === 'number|vec3') return <FlexibleField label={name} value={value} onChange={onChange} />;
  return <select aria-label={name} value={String(value ?? '')} onChange={e => onChange(e.target.value)}>{spec.options?.map(option => <option key={option}>{option}</option>)}</select>;
}

function PropsInput({ value, onChange, compiled, step }: { value: Record<string, unknown>; onChange(value: unknown): void; compiled: Compiled; step: Step }) {
  const specs = propertySpecs(step, compiled);
  const available = Object.keys(specs).filter(name => !(name in value));
  const set = (name: string, next: unknown) => onChange({ ...value, [name]: next });
  return <div className="props-editor">
    {Object.entries(value).map(([name, current]) => {
      const spec = specs[name];
      return <div className="prop-edit" key={name}>
        <div className="prop-edit-head"><code>{name}</code><button className="mini-btn danger" aria-label={`Remove ${name}`} onClick={() => { const next = { ...value }; delete next[name]; onChange(next); }}>×</button></div>
        {spec ? <PropField name={name} spec={spec} value={spec.kind === 'scale' && typeof current === 'number' ? [current, current, current] : current} onChange={next => set(name, next)} /> : <TextField label={name} value={JSON.stringify(current)} onChange={next => set(name, next)} />}
      </div>;
    })}
    {available.length > 0 && <select aria-label="Add animated property" value="" onChange={e => { const name = e.target.value; if (name) { const spec = specs[name] as PropSpec; set(name, spec.kind === 'scale' ? [1, 1, 1] : structuredClone(spec.default)); } }}>
      <option value="">+ Add property</option>{available.map(name => <option key={name} value={name}>{name}</option>)}
    </select>}
  </div>;
}

export function VerbFields({ doc, compiled, step, onChange }: { doc: SceneDoc; compiled: Compiled; step: Step; onChange(step: Step): void }) {
  const spec = VERBS[step.do];
  if (!spec) return null;
  const set = (name: string, value: unknown) => {
    const next = { ...step, [name]: value };
    if (value === undefined || value === '') delete next[name];
    onChange(next);
  };
  const missing = Object.entries(spec.params).filter(([name]) => !(name in step));
  return <>
    {Object.entries(spec.params).map(([name, param]) => name in step && <div className="field param-field" key={name}>
      <span className="field-label" title={param.doc}>{name}{param.required && ' *'}</span>
      <div className="param-control"><ParamInput name={name} spec={param} value={step[name]} onChange={value => set(name, value)} doc={doc} compiled={compiled} step={step} />{!param.required && <button className="mini-btn danger" aria-label={`Remove ${name}`} onClick={() => set(name, undefined)}>×</button>}</div>
    </div>)}
    {missing.length > 0 && <div className="field"><span className="field-label">parameter</span><select aria-label="Add action parameter" value="" onChange={e => { const name = e.target.value; if (name) set(name, defaultParam(spec.params[name], doc)); }}>
      <option value="">+ Add parameter</option>{missing.map(([name, param]) => <option key={name} value={name}>{name}{param.required ? ' *' : ''}</option>)}
    </select></div>}
  </>;
}

function makeStep(verb: string, targets: string[], time: number, doc: SceneDoc): Step {
  const spec = VERBS[verb];
  const step: Step = { do: verb, at: round(time, 2) };
  if (spec.target === 'required' || spec.target === 'two') step.target = targets.length === 1 ? targets[0] : targets;
  if (spec.duration > 0) step.duration = spec.duration;
  for (const [name, param] of Object.entries(spec.params)) if (param.required || param.default !== undefined) step[name] = defaultParam(param, doc);
  return step;
}

export function AnimationBuilder({ doc, compiled, targets, onAdd }: { doc: SceneDoc; compiled: Compiled; targets: string[]; onAdd(step: Step): void }) {
  const time = useTime();
  const verbs = useMemo(() => Object.keys(VERBS).filter(verb => applicable(verb, targets, compiled)), [compiled, targets.join('|')]);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>(() => makeStep(verbs[0] ?? 'wait', targets, time, doc));
  const choose = (verb: string) => setStep(makeStep(verb, targets, time, doc));
  if (!open) return <button className="btn primary add-animation" onClick={() => { const verb = verbs.includes(step.do) ? step.do : verbs[0]; if (verb) choose(verb); setOpen(true); }}>+ Add animation</button>;
  const spec = VERBS[step.do];
  const paramsReady = Object.entries(spec.params).every(([name, param]) => !param.required || (name in step && step[name] !== '' && (param.kind !== 'props' || Object.keys(step[name] as object).length > 0)))
    && (step.do !== 'camera' || ['position', 'lookAt', 'fov'].some(name => step[name] !== undefined))
    && (step.do !== 'move' || step.to !== undefined || step.by !== undefined);
  return <section className="animation-builder">
    <header><strong>New animation</strong><button className="mini-btn" onClick={() => setOpen(false)}>Close</button></header>
    <p className="panel-doc">{spec.doc}</p>
    <div className="field"><span className="field-label">action</span><select aria-label="Animation action" value={step.do} onChange={e => choose(e.target.value)}>{verbs.map(verb => <option key={verb}>{verb}</option>)}</select></div>
    <div className="field"><span className="field-label">start</span><NumberField label="s" value={Number(step.at ?? time)} min={0} onChange={value => setStep({ ...step, at: value })} /></div>
    {spec.duration > 0 && <div className="field"><span className="field-label">duration</span><NumberField label="s" value={Number(step.duration ?? spec.duration)} min={0} onChange={value => setStep({ ...step, duration: value })} /></div>}
    {spec.duration > 0 && <div className="field"><span className="field-label">easing</span><select aria-label="Animation easing" value={String(step.ease ?? spec.ease)} onChange={e => setStep({ ...step, ease: e.target.value })}>{EASES.map(ease => <option key={ease}>{ease}</option>)}</select></div>}
    <VerbFields doc={doc} compiled={compiled} step={step} onChange={setStep} />
    <div className="field"><span className="field-label">narration</span><TextField label="Narration note" value={String(step.note ?? '')} onChange={note => setStep({ ...step, note: note || undefined })} /></div>
    <div className="panel-actions"><button className="btn primary" disabled={!paramsReady} onClick={() => { onAdd(step); setOpen(false); }}>Add to timeline</button><button className="btn" onClick={() => setOpen(false)}>Cancel</button></div>
  </section>;
}
