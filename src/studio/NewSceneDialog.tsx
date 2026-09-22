import { useState } from 'react';
import { createTemplate, DEFAULT_TEMPLATE_PARAMS, TEMPLATE_NAMES, type TemplateKind } from './templates';

export default function NewSceneDialog({ existing, onCancel, onCreate }: { existing: string[]; onCancel(): void; onCreate(name: string, doc: ReturnType<typeof createTemplate>): Promise<void> }) {
  const [title, setTitle] = useState('Array insertion');
  const [name, setName] = useState('array-insertion-demo');
  const [kind, setKind] = useState<TemplateKind>('array-insertion');
  const [values, setValues] = useState(DEFAULT_TEMPLATE_PARAMS.values.join(', '));
  const [index, setIndex] = useState(DEFAULT_TEMPLATE_PARAMS.index);
  const [newValue, setNewValue] = useState(DEFAULT_TEMPLATE_PARAMS.newValue);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const normalized = name.trim().toLowerCase().replace(/\s+/g, '-');
  const parsed = values.split(',').map(value => value.trim()).filter(Boolean).slice(0, 8);
  const valid = /^[a-z0-9][a-z0-9_-]{0,63}$/.test(normalized) && !existing.includes(normalized) && !!title.trim() && (kind === 'blank' || parsed.length > 0);
  return <div className="modal-backdrop" role="presentation" onPointerDown={e => { if (e.target === e.currentTarget) onCancel(); }}><form className="modal" role="dialog" aria-modal="true" aria-label="Create scene" onSubmit={async e => {
    e.preventDefault(); if (!valid) return; setBusy(true); setError('');
    try { await onCreate(normalized, createTemplate(kind, title.trim(), { values: parsed, index, newValue })); }
    catch (cause) { setError((cause as Error).message); setBusy(false); }
  }}>
    <header><div><span className="eyebrow">New scene</span><h2>Start with a teaching pattern</h2></div><button type="button" className="icon-btn" aria-label="Close" onClick={onCancel}>×</button></header>
    <label>Template<select aria-label="Scene template" value={kind} onChange={e => setKind(e.target.value as TemplateKind)}>{Object.entries(TEMPLATE_NAMES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
    <label>Title<input aria-label="New scene title" value={title} onChange={e => setTitle(e.target.value)} /></label>
    <label>File name<input aria-label="New scene file name" value={name} onChange={e => setName(e.target.value)} /><small>scenes/{normalized || '…'}.json</small></label>
    {kind !== 'blank' && <fieldset><legend>Example</legend><label>Values<input aria-label="Template values" value={values} onChange={e => setValues(e.target.value)} /></label>{kind !== 'stack-push' && <label>{kind === 'linked-list-insert' ? 'Insert after index' : 'Insertion index'}<input type="number" aria-label="Template index" min={0} max={Math.max(0, parsed.length)} value={index} onChange={e => setIndex(Number(e.target.value))} /></label>}<label>New value<input aria-label="Template new value" value={newValue} onChange={e => setNewValue(e.target.value)} /></label></fieldset>}
    {existing.includes(normalized) && <p className="field-error">That scene file already exists.</p>}{error && <p className="field-error">{error}</p>}
    <footer><button type="button" className="btn" onClick={onCancel}>Cancel</button><button className="btn primary" disabled={!valid || busy}>{busy ? 'Creating…' : 'Create scene'}</button></footer>
  </form></div>;
}
