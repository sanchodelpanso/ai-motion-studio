// The component studio's rig (ComponentStudio.tsx): what the component's channels and params were as text, as controls on
// the live picture. A channel is a slider, a param a number, a line, a switch, a list of colours or an asset to pick;
// a pose or a move plays on the model. Holding a channel stops the loop through its states; "Loop" starts it again.
import { useEffect, useState } from 'react';
import { Play, Plus, RotateCcw, X } from 'lucide-react';
import { tr } from '../i18n/index.ts';
import type { MotionView, Value } from '../mg/types.ts';
import { readyAssets } from './assets.ts';
import type { BenchState, Entry } from './MotionBench.tsx';
import { channelRange, fieldOf, hex6, isColour, type FieldKind } from './studio-model.ts';
import type { StoryboardDoc } from './types.ts';
import { useUIState } from './ui-state.tsx';

/** What the creator holds by hand over the loop through the component's states: channels, params, a pose, a move. */
export interface Drive { ch?: Record<string, number>; params?: Record<string, Value>; pose?: string; move?: string }

const fmt = (v: number) => Number.isInteger(v) ? String(v) : v.toFixed(2);

/** Raw JSON in a line: kept as typed while it does not parse, committed when it does (on Enter or leaving). */
function JsonField({ value, onChange }: { value: Value | undefined; onChange(v: Value): void }) {
  const text = JSON.stringify(value ?? null);
  const [draft, setDraft] = useState(text), [bad, setBad] = useState(false);
  useEffect(() => { setDraft(text); setBad(false); }, [text]);
  const commit = () => { try { onChange(JSON.parse(draft) as Value); setBad(false); } catch { setBad(true); } };
  return <input className={`studio-input mono${bad ? ' bad' : ''}`} value={draft} spellCheck={false} onChange={e => setDraft(e.target.value)} onBlur={commit}
    onKeyDown={e => { if (e.key === 'Enter') commit(); }} aria-invalid={bad} />;
}

function Field({ name, kind, value, onChange, assets }: { name: string; kind: FieldKind; value: Value | undefined; onChange(v: Value): void; assets: { id: string; name: string }[] }) {
  if (kind === 'boolean') return <input type="checkbox" className="studio-check" checked={!!value} onChange={e => onChange(e.target.checked)} aria-label={name} />;
  if (kind === 'number') return <input type="number" className="studio-input mono" value={typeof value === 'number' ? value : ''} step={typeof value === 'number' && !Number.isInteger(value) ? .1 : 1}
    onChange={e => { const n = Number(e.target.value); if (e.target.value !== '' && Number.isFinite(n)) onChange(n); }} aria-label={name} />;
  if (kind === 'text') return <input type="text" className="studio-input" value={typeof value === 'string' ? value : value === undefined || value === null ? '' : String(value)} spellCheck={false} onChange={e => onChange(e.target.value)} aria-label={name} />;
  if (kind === 'asset') return <select className="studio-input" value={typeof value === 'string' ? value : ''} onChange={e => onChange(e.target.value)} aria-label={name}>
    <option value="">—</option>{typeof value === 'string' && value && !assets.some(a => a.id === value) && <option value={value}>{value}</option>}
    {assets.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select>;
  if (kind === 'colours') {
    const list = Array.isArray(value) ? value.filter(isColour) : [];
    return <span className="studio-swatches">
      {list.map((c, i) => <input key={i} type="color" value={hex6(c)} onChange={e => onChange(list.map((x, k) => k === i ? e.target.value : x))} aria-label={`${name} ${i + 1}`} />)}
      <button type="button" className="studio-mini icon" onClick={() => onChange([...list, list.at(-1) ?? '#f2b441'])} title={tr('Add a colour')} aria-label={tr('Add a colour')}><Plus /></button>
      {list.length > 0 && <button type="button" className="studio-mini icon" onClick={() => onChange(list.slice(0, -1))} title={tr('Remove the last colour')} aria-label={tr('Remove the last colour')}><X /></button>}
    </span>;
  }
  return <JsonField value={value} onChange={onChange} />;
}

export function StudioRig({ B, entry, data, doc, drive, setDrive, locked, onClose }: {
  B: BenchState; entry: Entry; data: MotionView; doc: StoryboardDoc; drive: Drive; setDrive(f: (d: Drive) => Drive): void;
  /** Shown in its scene, where the scene's clips drive the channels: the rig only reads. */
  locked: boolean; onClose(): void;
}) {
  const [part, setPart] = useUIState<'channels' | 'params'>(doc.id, 'studio.rigpart', 'channels', v => v === 'channels' || v === 'params');
  const def = entry.def, held = drive.ch ?? {};
  const channels = Object.entries(def.channels), params = Object.entries(def.params ?? {}).filter(([k]) => !k.startsWith('_'));
  const poses = Object.keys(def.poses ?? {}), moves = Object.keys(def.moves ?? {});
  const assets = readyAssets(doc).map(a => ({ id: a.id, name: a.name }));
  const effective = B.use?.params ?? {};
  const looping = !drive.ch && !drive.move;
  const setCh = (k: string, v: number) => setDrive(d => ({ ...d, move: undefined, ch: { ...d.ch, [k]: v } }));
  const setParam = (k: string, v: Value) => setDrive(d => ({ ...d, params: { ...d.params, [k]: v } }));
  const dropParam = (k: string) => setDrive(d => { const { [k]: _gone, ...rest } = d.params ?? {}; return { ...d, params: Object.keys(rest).length ? rest : undefined }; });
  const edited = Object.keys(drive.params ?? {}).length + (drive.pose ? 1 : 0) + Object.keys(held).length + (drive.move ? 1 : 0);
  return <section className="studio-rig" aria-label={tr('Rig')}>
    <div className="studio-rig-head">
      <div className="studio-chipset" role="group" aria-label={tr('Drive')}>
        <button type="button" className={`studio-chip${looping ? ' on' : ''}`} aria-pressed={looping} disabled={locked} onClick={() => setDrive(d => ({ ...d, ch: undefined, move: undefined }))}
          title={tr('A second at rest, then each channel from 0 to 1 in turn, looping')}>{tr('Loop')}</button>
        <button type="button" className={`studio-chip${drive.ch ? ' on' : ''}`} aria-pressed={!!drive.ch} disabled={locked} onClick={() => setDrive(d => ({ ...d, move: undefined, ch: d.ch ?? {} }))}
          title={tr('Hold the channels where the sliders have them')}>{tr('Hold')}</button>
        {moves.map(m => <button type="button" key={m} className={`studio-chip${drive.move === m ? ' on' : ''}`} aria-pressed={drive.move === m} disabled={locked} onClick={() => setDrive(d => ({ ...d, ch: undefined, move: d.move === m ? undefined : m }))}
          title={def.moves?.[m]?.about}><Play />{m}</button>)}
      </div>
      {poses.length > 0 && <div className="studio-chipset" role="group" aria-label={tr('Poses')}>
        <button type="button" className={`studio-chip${!drive.pose ? ' on' : ''}`} aria-pressed={!drive.pose} onClick={() => setDrive(d => ({ ...d, pose: undefined }))}>{tr('Rest')}</button>
        {poses.map(p => <button type="button" key={p} className={`studio-chip${drive.pose === p ? ' on' : ''}`} aria-pressed={drive.pose === p} onClick={() => setDrive(d => ({ ...d, pose: p }))} title={def.poses?.[p]?.about}>{p}</button>)}
      </div>}
      <span className="studio-rig-gap" />
      <div className="studio-chipset" role="group" aria-label={tr('Show')}>
        <button type="button" className={`studio-chip${part === 'channels' ? ' on' : ''}`} aria-pressed={part === 'channels'} onClick={() => setPart('channels')}>{tr('Channels')} <i className="mono">{channels.length}</i></button>
        <button type="button" className={`studio-chip${part === 'params' ? ' on' : ''}`} aria-pressed={part === 'params'} onClick={() => setPart('params')}>{tr('Params')} <i className="mono">{params.length}</i></button>
      </div>
      <button type="button" className="studio-mini" disabled={!edited} onClick={() => setDrive(() => ({}))} title={tr('Everything back as its node has it, and the loop through its states')}><RotateCcw />{tr('Reset')}</button>
      <button type="button" className="studio-icon" onClick={onClose} aria-label={tr('Hide the rig')} data-tooltip={tr('Hide the rig')}><X /></button>
    </div>
    <fieldset className="studio-rig-body" disabled={locked} aria-label={part === 'channels' ? tr('Channels') : tr('Params')}>
      {part === 'channels' ? <>
        {channels.map(([k, spec]) => {
          const r = channelRange(entry, k, data), v = held[k] ?? (k === 'in' ? 1 : spec.default);
          return <label key={k} className={`studio-ch${k in held ? ' held' : ''}`} title={spec.about}>
            <span className="mono">{k}</span>
            <input type="range" min={r.min} max={r.max} step={r.step} value={v} onChange={e => setCh(k, Number(e.target.value))} />
            <output className="mono">{fmt(v)}</output>
          </label>;
        })}
        {!channels.length && <p className="studio-none">{tr('It has no channels')}</p>}
      </> : <>
        {params.map(([k, spec]) => {
          const value = effective[k] ?? spec.default, kind = fieldOf(k, spec as { kind: string; about?: string }, value), changed = k in (drive.params ?? {});
          return <div key={k} className={`studio-param${changed ? ' changed' : ''}`} title={spec.about}>
            <button type="button" className="studio-dotbtn" disabled={!changed} onClick={() => dropParam(k)} aria-label={`${tr('Put back')} ${k}`} title={changed ? tr('Put back as its node has it') : undefined} />
            <span className="mono">{k}</span>
            <Field name={k} kind={kind} value={value} onChange={v => setParam(k, v)} assets={assets} />
          </div>;
        })}
        {!params.length && <p className="studio-none">{tr('It has no params')}</p>}
      </>}
    </fieldset>
  </section>;
}
