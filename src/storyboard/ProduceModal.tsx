// Producing the whole video in a look, seen first: what the run will do, step by step, and the model for each step.
// The direction (one call that plans every scene's framing and how the cuts join) is worth the most careful model;
// the many scene drawings a faster one. One run does it all, each step on its own model.
import { tr } from '../i18n/index.ts';
import { useEffect, useRef, useState } from 'react';
import { CLAUDE_EFFORTS, CLAUDE_MODELS } from '../agents/claude.ts';
import { CODEX_EFFORTS, CODEX_MODELS } from '../agents/codex.ts';
import { GEMINI_MODELS } from '../agents/gemini.ts';
import { LOOK2D_PARTS, type EngineSpec, type Look2DPart, type ShotEngine } from './api.ts';
import { ENGINE_LABEL, store } from './engine.tsx';
import { Overlay } from './LookPicker.tsx';
import { changedSinceDrawn } from './staleness.ts';
import type { Look2D, StoryboardDoc } from './types.ts';

const KEY = 'cs-motion.produce-models';
const DEFAULTS: Record<Look2DPart, EngineSpec> = {
  direction: { engine: 'claude', model: 'opus', effort: 'medium' },
  style: { engine: 'claude', model: 'sonnet', effort: 'medium' },
  scenes: { engine: 'claude', model: 'sonnet', effort: 'medium' },
  connect: { engine: 'claude', model: 'sonnet', effort: 'medium' },
};
const MODELS: { engine: ShotEngine; models: readonly { id: string; label: string }[]; efforts?: readonly string[] }[] = [
  { engine: 'claude', models: CLAUDE_MODELS, efforts: CLAUDE_EFFORTS },
  { engine: 'gemini', models: GEMINI_MODELS },
  { engine: 'codex', models: CODEX_MODELS, efforts: CODEX_EFFORTS },
];

/** What producing in a look has left to do: scenes to direct, things without helpers yet, scenes to draw. */
export function producePlan(doc: StoryboardDoc, look?: Look2D, fromStills = false): { direct: number; things: number; draw: number; stills?: true } {
  const things = doc.entities?.length ?? 0;
  // From the stills: on the look's own style, every scene drawn again from its stills where the look was drawn otherwise.
  if (fromStills) return { direct: 0, things: 0, draw: !look || look.fromStills ? producePlan(doc, look).draw : doc.scenes.length, stills: true };
  if (!look) return { direct: doc.scenes.length, things, draw: doc.scenes.length };
  return {
    direct: look.staging === 'keep' ? 0 : doc.scenes.filter(s => !look.direction?.scenes[s.id]).length,
    // A style written for some things only gets helpers for the rest; one written whole, or a scene graph's objects, none.
    things: look.made ? (doc.entities ?? []).filter(e => !look.made!.includes(e.id)).length : look.style || look.graph ? 0 : things,
    draw: doc.scenes.filter(s => !look.scenes[s.id] || changedSinceDrawn(s, look.scenes[s.id].hash, look.scenes[s.id].code)).length,
  };
}

/** One step's model: the engine's model, and its effort where the engine has one. */
function ModelPick({ value, onChange, label }: { value: EngineSpec; onChange(v: EngineSpec): void; label: string }) {
  const engine = MODELS.find(m => m.engine === value.engine);
  return <span className="produce-pick">
    <select aria-label={`${label}: ${tr('model')}`} value={`${value.engine}|${value.model}`} onChange={e => {
      const [eng, model] = e.target.value.split('|') as [ShotEngine, string];
      const efforts = MODELS.find(m => m.engine === eng)?.efforts;
      onChange({ engine: eng, model, ...(efforts && { effort: efforts.includes(value.effort ?? '') ? value.effort : 'medium' }) });
    }}>
      {MODELS.map(g => <optgroup key={g.engine} label={ENGINE_LABEL[g.engine]}>
        {g.models.map(m => <option key={m.id} value={`${g.engine}|${m.id}`}>{m.label}</option>)}
      </optgroup>)}
    </select>
    {engine?.efforts && <select aria-label={`${label}: ${tr('effort')}`} value={value.effort ?? 'medium'} onChange={e => onChange({ ...value, effort: e.target.value })}>
      {engine.efforts.map(v => <option key={v} value={v}>{v} {tr('effort')}</option>)}
    </select>}
  </span>;
}

export function ProduceModal({ doc, name, look, fromStills = false, onProduce, onClose }: {
  doc: StoryboardDoc; name: string; look?: Look2D; fromStills?: boolean; onProduce(models: Partial<Record<Look2DPart, EngineSpec>>): void; onClose(): void;
}) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { box.current?.focus(); }, []);
  const [models, setModels] = useState<Record<Look2DPart, EngineSpec>>(() => {
    const kept = store.get<Partial<Record<Look2DPart, EngineSpec>>>(KEY, {});
    return Object.fromEntries(LOOK2D_PARTS.map(p => [p, kept[p] && MODELS.some(m => m.engine === kept[p]!.engine) ? kept[p]! : DEFAULTS[p]])) as Record<Look2DPart, EngineSpec>;
  });
  const set = (part: Look2DPart, v: EngineSpec) => setModels(m => { const next = { ...m, [part]: v }; store.set(KEY, next); return next; });
  const plan = producePlan(doc, look, fromStills);
  const steps: { part: Look2DPart; title: string; does: string; calls: string }[] = [
    ...(plan.direct ? [{ part: 'direction' as const, title: tr('Direction'), does: `${plan.direct} ${tr('scenes not directed yet: how each is framed, and how every cut joins the next. Worth the most careful model: the whole video follows it.')}`, calls: tr('1 call') }] : []),
    ...(plan.things ? [{ part: 'style' as const, title: tr('Helpers'), does: `${tr('Drawing code for')} ${plan.things} ${tr('things the video shows that have none yet, on the look\'s style.')}`, calls: tr('1 call') }] : []),
    ...(plan.draw ? [{ part: 'scenes' as const, title: tr('Scenes'), does: `${plan.draw} ${plan.stills ? tr('scenes drawn in the look from their stills, a few at once. Code that does not run is sent back.') : tr('scenes drawn in the look, a few at once. Code that does not run is sent back.')}`, calls: `${plan.draw} ${tr('calls')}` }] : []),
    ...(plan.stills ? [] : [{ part: 'connect' as const, title: tr('Cuts'), does: tr('Each cut that carries something over is joined: the next scene opens on what the one before closes on.'), calls: tr('a call per cut') }]),
  ];
  return <Overlay><div className="look-modal" role="dialog" aria-modal="true" aria-label={tr('Produce the whole video')} tabIndex={-1} ref={box}
    onClick={e => { if (e.target === e.currentTarget) onClose(); }} onKeyDown={e => { if (e.key === 'Escape') onClose(); }}>
    <div className="look-modal-box produce-box">
      <div className="look-modal-head">
        <b>{tr('Produce the whole video in')} {name}</b>
        <button type="button" className="quiet" onClick={onClose}>{tr('Close')}</button>
      </div>
      <ol className="produce-steps">
        {steps.map((s, i) => <li key={s.part}>
          <i aria-hidden="true">{i + 1}</i>
          <span className="produce-step-text"><b>{s.title}</b> <span className="mono hint">{s.calls}</span><small>{s.does}</small></span>
          <ModelPick label={s.title} value={models[s.part]} onChange={v => set(s.part, v)} />
        </li>)}
      </ol>
      <p className="hint">{tr('One run does every step, each on its model. It becomes the video\'s 2D look as soon as it starts, can be paused and continued, and keeps every scene it draws.')}</p>
      <div className="actions">
        <button type="button" className="go" onClick={() => onProduce(Object.fromEntries(steps.map(s => [s.part, models[s.part]])))}>{tr('Produce')}</button>
        <button type="button" className="quiet" onClick={onClose}>{tr('Cancel')}</button>
      </div>
    </div>
  </div></Overlay>;
}
