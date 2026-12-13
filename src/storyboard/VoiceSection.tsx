import { tr } from '../i18n/index.ts';
import { useState } from 'react';
import { RefreshCw, TimerReset, Trash2 } from 'lucide-react';
import { voiceApi } from '../voice/api.ts';
import { planApi } from './api.ts';
import { isPause, newPartId, pad2, pauseSeconds, timecode, type NarrationItem, type StoryboardDoc, type StoryScene } from './types.ts';

interface Props {
  doc: StoryboardDoc;
  scene: StoryScene;
  index: number;
  busy: boolean;
  ready: boolean;
  playable: boolean;
  playing: boolean;
  onPlay(): void;
  onGenerate(): Promise<void>;
  onRefresh(): void;
  onSeek(): void;
  /** With the microphone: the section is recorded in the recording studio, opened at its first line, rather than generated. */
  onRecord?(): void;
  /** With the microphone: the voice standing in for lines not recorded, how many of this section's changed since it spoke them, and speaking them (with these parts). */
  standIn?: string;
  changed?: number;
  onSpeakChanged?(parts: string[]): Promise<void>;
  /** One spoken part, with its words as they are now, spoken again alone; `fresh`: its words are unchanged, so it is a new reading of them. */
  onSpeakPart?(part: string, text: string, fresh: boolean): Promise<void>;
}

export default function VoiceSection({ doc, scene, index, busy, ready, playable, playing, onPlay, onGenerate, onRefresh, onSeek, onRecord, standIn, changed = 0, onSpeakChanged, onSpeakPart }: Props) {
  const [draft, setDraft] = useState<NarrationItem[] | null>(null);
  const [revision, setRevision] = useState(0);
  const [prompt, setPrompt] = useState('');
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  const [proposal, setProposal] = useState(false);
  const items = draft ?? scene.narration;
  const locked = busy || working;
  const edit = (items: NarrationItem[]) => {
    if (!draft) setRevision(doc.review?.revision ?? 0);
    setDraft(items);
  };
  const update = (i: number, n: NarrationItem) => edit(items.map((old, k) => k === i ? n : old));
  /** The spoken parts the draft words differently from the saved narration, or adds. */
  const edited = () => (draft ?? []).filter(n => !isPause(n) && n.say.trim() && (scene.narration.find(o => o.id === n.id) as { say?: string } | undefined)?.say !== n.say).map(n => n.id);
  /** The draft saved as the section's narration. */
  const commit = async () => {
    if (!draft) return;
    await planApi.edit(doc.id, { scene: scene.id, revision, edit: { narration: draft }, note: proposal ? `Narration prompt: ${prompt}`.slice(0, 2000) : 'Edited narration in Voice-over.' });
    setDraft(null); setProposal(false); onRefresh();
  };
  const save = async (speak: boolean) => {
    setError(''); setWorking(true);
    try {
      const parts = edited();
      await commit();
      if (speak) await (onSpeakChanged ? onSpeakChanged(parts) : onGenerate());
    } catch (e) { setError((e as Error).message); }
    finally { setWorking(false); }
  };
  /** One part: the words saved (with any other edits in the draft), then only this part spoken again; the rest of the section keeps its audio. */
  const revoice = async (n: NarrationItem) => {
    if (isPause(n) || !onSpeakPart) return;
    setError(''); setWorking(true);
    try {
      const fresh = !edited().includes(n.id);
      await commit();
      await onSpeakPart(n.id, n.say, fresh);
    } catch (e) { setError((e as Error).message); }
    finally { setWorking(false); }
  };
  const rewrite = async () => {
    setError(''); setWorking(true);
    try {
      const result = await voiceApi.rewrite(doc.id, scene.id, prompt);
      setDraft(result.narration); setRevision(result.revision); setProposal(true);
    } catch (e) { setError((e as Error).message); }
    finally { setWorking(false); }
  };
  return <li className="voice-section">
    <div className="narr-head">
      <button className="tc-btn" onClick={onSeek}>{pad2(index + 1)} · {timecode(scene.start)}</button>
      <span>{scene.title}</span>
      <button className="quiet" disabled={!playable || locked || !!draft} onClick={onPlay} aria-label={`${playing ? 'Stop' : 'Play'} section ${index + 1}`}>{playing ? tr('Stop') : tr('Play section')}</button>
    </div>
    <p className="hint">{(scene.end - scene.start).toFixed(2)} s · {playable ? tr('Audio ready') : onRecord ? tr('Record and place its lines to hear this section') : tr('Generate audio after editing to hear this section')}{proposal ? tr(' · Suggested wording — review and save below') : ''}</p>
    <div className="section-parts">
      {items.map((n, i) => {
        const changedWords = !isPause(n) && edited().includes(n.id);
        return <div className={`section-part${isPause(n) ? ' pause' : ''}`} key={n.id}>
        {/* The part's label, then its actions as icons: shown on hover, always there (nothing moves), the changed-words revoice spelled out. */}
        <div className="section-part-head">
          <span className="field-label">{isPause(n) ? tr('Visual pause') : `${tr('Spoken part')} ${i + 1}`}</span>
          <span className="section-part-actions">
            {!isPause(n) && onSpeakPart && (changedWords
              ? <button type="button" className="go small" disabled={locked || !n.say.trim() || (!onRecord && !ready)} onClick={() => revoice(n)}
                title={tr('Saves the narration and speaks only this part again; the rest of the section keeps its audio')}>{tr('Save & revoice')}</button>
              : <button type="button" className="icon-btn" disabled={locked || !n.say.trim() || (!onRecord && !ready)} onClick={() => revoice(n)}
                aria-label={tr('Revoice')} data-tooltip={tr('Revoice: speak only this part again')}><RefreshCw /></button>)}
            {!isPause(n) && <button type="button" className="icon-btn" disabled={locked} aria-label={tr('Add pause after')} data-tooltip={tr('Add a visual pause after this part')} onClick={() => {
              const next = [...items]; next.splice(i + 1, 0, { id: newPartId(items.map(n => n.id)), pause: 'Let the visual land', seconds: 0.8, reason: 'observe' }); edit(next);
            }}><TimerReset /></button>}
            <button type="button" className="icon-btn danger" disabled={locked} onClick={() => edit(items.filter((_, k) => k !== i))} aria-label={`${tr('Remove')} ${n.id}`} data-tooltip={tr('Remove this part')}><Trash2 /></button>
          </span>
        </div>
        <textarea aria-label={`${isPause(n) ? 'Pause' : 'Narration'} ${n.id} in section ${index + 1}`} rows={isPause(n) ? 1 : 2} disabled={locked}
          value={isPause(n) ? n.pause : n.say} onChange={e => update(i, isPause(n) ? { ...n, pause: e.target.value } : { ...n, say: e.target.value })} />
        {isPause(n) && <label className="pause-seconds">{tr('Seconds')} <input type="number" min="0.3" max="20" step="0.1" disabled={locked} value={pauseSeconds(n)} onChange={e => update(i, { ...n, seconds: Number(e.target.value) })} /></label>}
      </div>; })}
    </div>
    <div className="actions">
      <button className="quiet" disabled={locked} onClick={() => edit([...items, { id: newPartId(items.map(n => n.id)), say: '' }])}>{tr('Add spoken part')}</button>
      {draft && <><button disabled={locked} onClick={() => save(false)}>{tr('Save narration')}</button><button className="quiet" disabled={locked} onClick={() => { setDraft(null); setProposal(false); setError(''); }}>{tr('Discard edits')}</button></>}
      {onSpeakChanged && (draft ? edited().length > 0 : changed > 0) && <button disabled={locked} onClick={() => save(true)}
        title={tr('Spoken in {voice} until you record them; lines with a take of their words keep it', { voice: standIn ?? '' })}>
        {draft ? tr('Save & speak changed lines') : tr('Speak {n} changed lines', { n: changed })}</button>}
      {onRecord
        ? <button disabled={working} onClick={() => save(false).then(onRecord)}>{draft ? tr('Save & record this section') : tr('Record this section')}</button>
        :<button disabled={locked || !ready} onClick={() => save(true)}>{draft ? tr('Save & generate section audio') : tr('Generate section audio')}</button>}
    </div>
    <details className="section-rewrite">
      <summary>{tr('Rewrite narration with a prompt')}</summary>
      <label><span className="field-label">{tr('What should change?')}</span><textarea rows={2} maxLength={2000} value={prompt} disabled={locked} onChange={e => setPrompt(e.target.value)} placeholder={tr('Make this section simpler and more conversational. Keep the price example.')} aria-label={`Rewrite prompt for section ${index + 1}`} /></label>
      <button disabled={locked || !!draft || !prompt.trim()} onClick={rewrite}>{working ? tr('Working…') : tr('Suggest new narration')}</button>
      <p className="hint">{draft ? tr('Save or discard your edits before requesting another suggestion.') : tr('Returns suggested wording for this section. Review it, then save and generate its audio.')}</p>
    </details>
    {working && <p role="status" className="hint">{tr('Working on this section…')}</p>}
    {error && <p role="alert" className="error">{error}</p>}
  </li>;
}
