// The last pass before export: what the finished cut gets wrong, what that means for the viewer, and the one action
// that fixes each. Timecodes and scene chips jump to the moment in the player.
import { tr } from '../i18n/index.ts';
import { Play } from 'lucide-react';
import { useMemo, useState } from 'react';
import { voiceApi, type VoiceManifest } from '../voice/api.ts';
import { boardBudget } from './ElevenVoice.tsx';
import { EngineNote, useEngine } from './engine.tsx';
import { finalReview, worst, type Finding } from './final-review.ts';
import { cutFrames, framesFor, type Look2DRun } from './Look2D.tsx';
import { newPartId, pad2, timecodeTenths, type StoryboardDoc, type StoryboardPatch } from './types.ts';
import { ViewToolbar, type Workspace } from './Navigation.tsx';

const LABEL = { ok: 'Ready', warn: 'Check', fail: 'Fix', info: '' } as const;

interface Props {
  doc: StoryboardDoc;
  manifest: VoiceManifest | null;
  look2d: Look2DRun;
  /** For a motion graph video: the scenes a chosen take plays in. */
  takes?: ReadonlySet<string>;
  voiceBusy: boolean;
  onPatch(patch: StoryboardPatch): Promise<void>;
  onRefresh(): void;
  onVoiceRefresh(): void;
  onWatch(time: number): void;
  onOpen(workspace: Workspace, scene?: number): void;
}

export default function FinalReview({ doc, manifest, look2d, takes, voiceBusy, onPatch, onRefresh, onVoiceRefresh, onWatch, onOpen }: Props) {
  const reports = useMemo(() => finalReview(doc, manifest, takes), [doc, manifest, takes]);
  const choice = useEngine({ tools: false });
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const look = doc.looks2d?.find(l => l.id === doc.look2d);
  const open = reports.reduce((n, r) => n + r.findings.filter(f => f.tone === 'fail' || f.tone === 'warn').length, 0);
  // Re-timing uses only audio that matches the settings: until the lines are spoken as set, it would drop them.
  const syncFirst = reports.some(r => r.area === 'sync' && r.findings.some(f => f.fix?.kind === 'voice-settings' || (f.fix?.kind === 'speak' && f.fix.only.length)));
  const waits = (f: Finding) => syncFirst && (f.fix?.kind === 'hold-end' || (f.fix?.kind === 'speak' && !f.fix.only.length));
  const drawing = !!look2d.job, needsModel = reports.some(r => r.findings.some(f => f.fix?.kind === 'redraw' || f.fix?.kind === 'connect'));

  const run = async (f: Finding) => {
    const fix = f.fix!;
    if (fix.kind === 'open') return onOpen(fix.workspace, fix.scene);
    if ((fix.kind === 'redraw' || fix.kind === 'connect') && !confirm(`${fix.label}? ${fix.cost ?? ''}.`)) return;
    setBusy(f.text); setError(''); setDone('');
    const engine = { engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }) };
    try {
      if (fix.kind === 'redraw') await look2d.start({ look: look!.id, scenes: fix.scenes, ...framesFor(doc, look!, fix.scenes), ...engine });
      else if (fix.kind === 'connect') await look2d.start({ look: look!.id, scenes: fix.scenes, connect: true, frames: cutFrames(doc, look!, fix.scenes), ...engine });
      else if (fix.kind === 'voice-settings') { await onPatch({ voice: fix.voice }); onVoiceRefresh(); }
      else if (fix.kind === 'speak') {
        const budget = await boardBudget(doc, fix.only);
        if (!budget) return;
        await voiceApi.generate(doc.id, fix.only, budget); onVoiceRefresh();
      }
      else if (fix.kind === 'hold-end') {
        const last = doc.scenes.at(-1)!;
        const narration = [...last.narration, { id: newPartId(last.narration.map(n => n.id)), pause: 'Hold on the final frame', reason: 'observe' as const, seconds: fix.seconds }];
        await onPatch({ narration: { [last.id]: narration } });
        // A pause needs no speech: re-time from the audio there is so the hold is in the track too. It costs nothing.
        await voiceApi.generate(doc.id, [], { budget: 0 });
        onVoiceRefresh();
      }
      setDone(fix.kind === 'redraw' || fix.kind === 'connect' ? 'Drawing started: follow it in 2D animatic. This list updates as scenes finish.'
        : fix.kind === 'voice-settings' ? 'Done.' : 'The voice is being laid out again; this list updates when it finishes.');
      onRefresh();
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(''); }
  };

  return <section aria-labelledby="final-h" className="final-review">
    <h2 className="visually-hidden" id="final-h">{tr('Final review')}</h2>
    <ViewToolbar helpLabel={tr('About the Final review workspace')}
      help={`${tr('The whole cut as it would export: the produced look, the opening, the ending, the voice against the picture and the pauses.')} ${tr('Each finding says what it means and has a button that fixes it. Watch a moment first with its timecode.')}`}
      lead={<span className={`final-summary ${open ? 'fix' : 'ready'}`} role="status">{open ? `${open} ${tr(open === 1 ? 'thing to look at' : 'things to look at')}` : tr('Nothing flagged')}</span>}>
      <button type="button" className="panel-toggle" onClick={() => onWatch(0)}><Play />{tr('Watch the opening')}</button>
      <button type="button" className="panel-toggle" onClick={() => onWatch(Math.max(0, doc.duration - 20))}><Play />{tr('Watch the last 20 s')}</button>
    </ViewToolbar>

    {needsModel && <EngineNote choice={choice} />}
    {drawing && <p role="status" className="hint">{tr('Drawing in')} {look?.name}: {look2d.job!.done.length} {tr('of')} {look2d.job!.scenes.length} {tr('done.')}</p>}
    {voiceBusy && <p role="status" className="hint">{tr('The voice-over is being laid out…')}</p>}
    {done && <p role="status" className="hint">{done}</p>}
    {error && <p className="error" role="alert">{error}</p>}
    {reports.map(r => {
      const tone = worst(r);
      return <div key={r.area} className={`final-area ${tone}`}>
        <h3>{r.title}<span className={`final-tag ${tone}`}>{LABEL[tone]}</span></h3>
        <ul>{r.findings.map((f, i) => <li key={i} className={f.tone}>
          <div className="final-line">
            {f.at !== undefined && <button className="link" onClick={() => onWatch(f.at!)}>{timecodeTenths(f.at)}</button>}
            <span>{f.text}</span>
          </div>
          {f.why && <p className="hint">{f.why}</p>}
          {!!f.scenes?.length && <div className="final-scenes">{f.scenes.map(i => <button key={i} className="chip" title={`Watch ${doc.scenes[i].title}`} onClick={() => onWatch(doc.scenes[i].start)}>{pad2(i + 1)} {doc.scenes[i].short || doc.scenes[i].title}</button>)}</div>}
          {f.fix && <div className="final-fix">
            <button className={f.tone === 'fail' ? 'go' : undefined} title={waits(f) ? tr('Fix Voice sync first') : undefined} disabled={!!busy || waits(f) || (f.fix.kind !== 'open' && (drawing || voiceBusy)) || ((f.fix.kind === 'redraw' || f.fix.kind === 'connect') && !choice.ready)} onClick={() => run(f)}>
              {busy === f.text ? tr('Working…') : f.fix.label}</button>
            {waits(f) ? <span className="hint">{tr('Fix Voice sync above first.')}</span> : f.fix.cost && <span className="hint">{f.fix.cost}</span>}
          </div>}
        </li>)}</ul>
      </div>;
    })}
  </section>;
}
