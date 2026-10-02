import { useEffect, useRef, useState } from 'react';
import { IMAGE_SRC, checkPropValue, round, type PropSpec } from '../engine';
import { api } from './api';

let fieldSeq = 0;
const useFieldId = () => useRef(`f${++fieldSeq}`).current;

/** Number box whose label can be dragged left/right to scrub the value. */
export function NumberField({ label, value, onChange, step = 0.05, min, max, title }: { label: string; value: number; onChange(v: number): void; step?: number; min?: number; max?: number; title?: string }) {
  const id = useFieldId();
  const [draft, setDraft] = useState(String(round(value, 3)));
  const focused = useRef(false);
  useEffect(() => { if (!focused.current) setDraft(String(round(value, 3))); }, [value]);
  const clampV = (v: number) => Math.min(max ?? Infinity, Math.max(min ?? -Infinity, v));
  const scrub = (e: React.PointerEvent<HTMLLabelElement>) => {
    const x0 = e.clientX, v0 = value, el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const move = (ev: PointerEvent) => onChange(clampV(round(v0 + Math.round((ev.clientX - x0) / 3) * step * (ev.shiftKey ? 10 : 1), 3)));
    const up = () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
  };
  return (
    <div className="num">
      <label htmlFor={id} onPointerDown={scrub} title={title ?? 'Drag to adjust (Shift = faster)'}>{label}</label>
      <input id={id} inputMode="decimal" value={draft}
        onFocus={() => { focused.current = true; }}
        onBlur={() => { focused.current = false; setDraft(String(round(value, 3))); }}
        onChange={e => { setDraft(e.target.value); const v = Number(e.target.value); if (e.target.value.trim() !== '' && Number.isFinite(v)) onChange(clampV(v)); }}
        onKeyDown={e => {
          if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); onChange(clampV(round(value + (e.key === 'ArrowUp' ? 1 : -1) * step * (e.shiftKey ? 10 : 1), 3))); }
        }} />
    </div>
  );
}

export function VecField({ value, onChange, labels = ['X', 'Y', 'Z'], step }: { value: number[]; onChange(v: number[]): void; labels?: string[]; step?: number }) {
  return <div className="vec">{value.map((v, i) => <NumberField key={i} label={labels[i]} value={v} step={step} onChange={x => onChange(value.map((y, j) => j === i ? x : y))} />)}</div>;
}

export function ColorField({ value, onChange, label }: { value: string; onChange(v: string): void; label: string }) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  return (
    <div className="color">
      <input type="color" aria-label={label} value={value.length === 4 ? `#${[...value.slice(1)].map(c => c + c).join('')}` : value} onChange={e => onChange(e.target.value)} />
      <input aria-label={`${label} hex`} value={draft} spellCheck={false}
        onChange={e => { setDraft(e.target.value); if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(e.target.value)) onChange(e.target.value.toLowerCase()); }}
        onBlur={() => setDraft(value)} />
    </div>
  );
}

export function TextField({ value, onChange, label, multiline }: { value: string; onChange(v: string): void; label: string; multiline?: boolean }) {
  return multiline
    ? <textarea aria-label={label} value={value} rows={2} onChange={e => onChange(e.target.value)} />
    : <input aria-label={label} value={value} onChange={e => onChange(e.target.value)} />;
}

function anchorText(v: unknown) {
  if (Array.isArray(v)) return v.map(x => round(x as number, 3)).join(', ');
  if (typeof v === 'string') return v;
  if (v && typeof v === 'object' && 'mix' in v) return '(animating)';
  return JSON.stringify(v);
}

export function AnchorField({ value, onChange, label }: { value: unknown; onChange(v: unknown): void; label: string }) {
  const [draft, setDraft] = useState(anchorText(value));
  const [bad, setBad] = useState(false);
  useEffect(() => setDraft(anchorText(value)), [value]);
  const parse = (s: string): unknown => {
    const t = s.trim();
    if (/^-?[\d.]+\s*,\s*-?[\d.]+\s*,\s*-?[\d.]+$/.test(t)) return t.split(',').map(Number);
    if (/^[A-Za-z_][\w-]*$/.test(t)) return t;
    try { return JSON.parse(t); } catch { return undefined; }
  };
  return <input aria-label={label} className={bad ? 'invalid' : ''} value={draft} title="Object id, or x, y, z"
    onChange={e => { setDraft(e.target.value); const v = parse(e.target.value); setBad(v === undefined); if (v !== undefined) onChange(v); }} />;
}

/** One row per point, so outlines, profiles, paths and faces stay readable while they are edited. */
const compactJson = (value: unknown): string => Array.isArray(value) ? `[${value.map(compactJson).join(', ')}]` : JSON.stringify(value);
function formatRows(value: unknown) {
  if (!Array.isArray(value) || !value.length) return compactJson(value);
  return `[\n${value.map(row => `  ${compactJson(row)}`).join(',\n')}\n]`;
}

function GeometryField({ value, onChange, label, spec }: { value: unknown; onChange(v: unknown): void; label: string; spec: PropSpec }) {
  const [draft, setDraft] = useState(() => formatRows(value));
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    // Reformat only when the value changed somewhere else; typing here must not rewrite the draft.
    setDraft(current => {
      try { if (JSON.stringify(JSON.parse(current)) === JSON.stringify(value)) return current; } catch { /* a half-typed draft is replaced */ }
      setError(null);
      return formatRows(value);
    });
  }, [value]);
  return <textarea className={`json-field${error ? ' invalid' : ''}`} aria-label={label} value={draft} title={error ?? spec.doc} spellCheck={false}
    rows={Math.min(12, Math.max(3, draft.split('\n').length))}
    onChange={event => {
      const next = event.target.value;
      setDraft(next);
      let parsed: unknown;
      try { parsed = JSON.parse(next); } catch (e) { return setError((e as Error).message); }
      const problem = checkPropValue(spec, parsed, new Set());
      setError(problem);
      if (!problem) onChange(parsed);
    }} />;
}

/** A list of object ids (the bones a part is skinned to) reads best as plain names. */
function IdsField({ value, onChange, label }: { value: unknown; onChange(v: unknown): void; label: string }) {
  const text = (v: unknown) => Array.isArray(v) ? v.join(', ') : '';
  const [draft, setDraft] = useState(() => text(value));
  useEffect(() => { setDraft(current => current.split(',').map(s => s.trim()).filter(Boolean).join(', ') === text(value) ? current : text(value)); }, [value]);
  return <input aria-label={label} value={draft} spellCheck={false} placeholder="spine, neck, head"
    onChange={e => { setDraft(e.target.value); onChange(e.target.value.split(',').map(s => s.trim()).filter(Boolean)); }} />;
}

/** A picture in scenes/: its path, a thumbnail, and an upload that puts a new one in scenes/refs/. */
function ImageField({ value, onChange, label }: { value: string; onChange(v: string): void; label: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<'idle' | 'uploading' | string>('idle');
  const upload = async (file?: File) => {
    if (!file) return;
    setState('uploading');
    try { onChange((await api.uploadReference(file)).path); setState('idle'); }
    catch (e) { setState((e as Error).message); }
  };
  return (
    <div className="image-field">
      {IMAGE_SRC.test(value) && <img src={`/scenes/${value}`} alt="" />}
      <input aria-label={label} value={value} placeholder="refs/picture.jpg" spellCheck={false} onChange={e => onChange(e.target.value)} />
      <button className="btn compact" type="button" disabled={state === 'uploading'} onClick={() => input.current?.click()}>{state === 'uploading' ? 'Uploading…' : 'Upload…'}</button>
      <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={e => { upload(e.target.files?.[0]); e.target.value = ''; }} />
      {state !== 'idle' && state !== 'uploading' && <span className="field-error">{state}</span>}
    </div>
  );
}

export function PropField({ name, spec, value, onChange }: { name: string; spec: PropSpec; value: unknown; onChange(v: unknown): void }) {
  switch (spec.kind) {
    case 'vec3': return <VecField value={value as number[]} onChange={onChange} step={name === 'rotation' ? 5 : 0.05} />;
    case 'vec2': return <VecField value={value as number[]} onChange={onChange} labels={['W', 'H']} />;
    case 'scale': return <VecField value={value as number[]} onChange={onChange} step={0.05} />;
    case 'number': return <NumberField label="#" value={value as number} onChange={onChange} min={spec.min} max={spec.max} step={spec.max !== undefined && spec.max <= 1 ? 0.02 : spec.min !== undefined && spec.min >= 100 ? 100 : 0.05} />;
    case 'color': return <ColorField label={name} value={value as string} onChange={onChange} />;
    case 'boolean': return <input type="checkbox" aria-label={name} checked={!!value} onChange={e => onChange(e.target.checked)} />;
    case 'enum': return <select aria-label={name} value={value as string} onChange={e => onChange(e.target.value)}>{spec.options!.map(o => <option key={o}>{o}</option>)}</select>;
    case 'anchor': return <AnchorField label={name} value={value} onChange={onChange} />;
    case 'path2': case 'paths2': case 'path3': case 'faces': case 'cells': return <GeometryField label={name} spec={spec} value={value} onChange={onChange} />;
    case 'ids': return <IdsField label={name} value={value} onChange={onChange} />;
    case 'image': return <ImageField label={name} value={String(value ?? '')} onChange={onChange} />;
    default: return <TextField label={name} value={String(value ?? '')} onChange={onChange} multiline={name === 'text' && String(value).includes('\n')} />;
  }
}
