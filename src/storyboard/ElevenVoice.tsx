// Voice-over's settings for ElevenLabs, the production voice (docs/editor-implementation-plan.md, ED-16): the account's
// voices, auditioned from their free samples, the model and how the voice is set. And the credit check every
// ElevenLabs run goes through: it asks before spending more than the creator's threshold (ED-15 #8).
import { useEffect, useRef, useState } from 'react';
import { lang, tr } from '../i18n/index.ts';
import { DEFAULT_ELEVEN, ELEVEN_LANGUAGES, ELEVEN_MODELS, VOICE_MODELS, engineOf, type ElevenSettings } from '../voice/engines.ts';
import { voiceApi, type ElevenVoice, type GenerateOptions } from '../voice/api.ts';
import { speakable } from '../voice/script.ts';
import { stsCredits, takeInUse } from '../voice/recording.ts';
import { boardVoiceScript } from './narration.ts';
import type { StoryboardDoc, VoiceSettings } from './types.ts';

const THRESHOLD_KEY = 'cs-motion.eleven.confirm-over';
const SPENT_KEY = 'cs-motion.eleven.session';
export const DEFAULT_THRESHOLD = 1000;
const read = (store: () => Storage, key: string, fallback: number) => { try { const v = Number(store().getItem(key)); return Number.isFinite(v) && store().getItem(key) !== null ? v : fallback; } catch { return fallback; } };
const write = (store: () => Storage, key: string, value: number) => { try { store().setItem(key, String(value)); } catch { /* a convenience */ } };
export const confirmThreshold = () => read(() => localStorage, THRESHOLD_KEY, DEFAULT_THRESHOLD);
/** Characters asked for this browser session: an upper bound, since sentences in the cache cost nothing. */
export const sessionCharacters = () => read(() => sessionStorage, SPENT_KEY, 0);

/**
 * Whether a run of `characters` may go ahead: at once under the threshold, otherwise after the creator confirms
 * it against the account's remaining characters. The confirmed amount becomes the run's hard budget.
 */
export async function approveCharacters(characters: number, what: 'characters' | 'credits' = 'characters'): Promise<boolean> {
  if (characters > confirmThreshold()) {
    const quota = await voiceApi.elevenQuota().catch(() => null);
    const left = quota ? `\n\n${(quota.limit - quota.used).toLocaleString(lang)} of ${quota.limit.toLocaleString(lang)} characters are left this period.` : '';
    if (!window.confirm(what === 'credits'
      ? `Change the voice of your takes with ElevenLabs?\n\nThis may use up to ${characters.toLocaleString(lang)} credits (1,000 a minute of audio); takes already changed to this voice cost nothing.${left}`
      : `Speak with ElevenLabs?\n\nThis run may use up to ${characters.toLocaleString(lang)} characters; sentences already spoken with these settings cost nothing.${left}`)) return false;
  }
  write(() => sessionStorage, SPENT_KEY, sessionCharacters() + characters);
  return true;
}

/**
 * The budget for speaking these clips of the board as it is saved (all of them when `ids` is left out), approved
 * first: nothing for a local engine, and null when the creator turns the run down. Re-timing alone costs nothing.
 */
export async function boardBudget(doc: StoryboardDoc, ids?: string[]): Promise<Pick<GenerateOptions, 'budget'> | null> {
  if (engineOf(doc.voice) === 'mic') return doc.voice?.convert?.engine === 'elevenlabs' ? recordingBudget(doc, ids) : {};
  if (engineOf(doc.voice) !== 'elevenlabs') return {};
  const chars = boardVoiceScript(doc).clips.filter(c => !ids || ids.includes(c.id)).reduce((n, c) => n + speakable(c.text, { numbers: doc.voice?.numbers ?? true }).length, 0);
  return await approveCharacters(chars) ? { budget: chars } : null;
}

/**
 * The budget for hearing these lines' takes in an ElevenLabs voice (all of them when `ids` is left out), approved
 * first: the voice changer is billed by the minute, so it counts the minutes kept of each take in use.
 */
export async function recordingBudget(doc: StoryboardDoc, ids?: string[]): Promise<Pick<GenerateOptions, 'budget'> | null> {
  const recordings = await voiceApi.recordings(doc.id);
  const credits = boardVoiceScript(doc).clips.filter(c => !ids || ids.includes(c.id)).reduce((n, c) => {
    const take = takeInUse(recordings.lines[c.id], c.text);
    return n + (take ? stsCredits(take.trim[1] - take.trim[0]) : 0);
  }, 0);
  return await approveCharacters(credits, 'credits') ? { budget: credits } : null;
}

export function ElevenVoiceSettings({ saved, busy, onSave, onError }: {
  saved: VoiceSettings; busy: boolean; onSave(change: Partial<VoiceSettings>): void; onError(message: string): void;
}) {
  const [voices, setVoices] = useState<ElevenVoice[] | null>(null);
  const [threshold, setThreshold] = useState(confirmThreshold);
  const [playing, setPlaying] = useState(false);
  const sample = useRef<HTMLAudioElement | null>(null);
  const eleven: ElevenSettings = { ...DEFAULT_ELEVEN, ...saved.eleven };
  const [draft, setDraft] = useState(eleven);
  useEffect(() => setDraft({ ...DEFAULT_ELEVEN, ...saved.eleven }), [JSON.stringify(saved.eleven)]);
  useEffect(() => {
    voiceApi.elevenVoices().then(setVoices, e => { setVoices([]); onError((e as Error).message); });
    return () => sample.current?.pause();
  }, []);
  const chosen = voices?.find(v => v.id === saved.voice);
  const groups = [...new Set((voices ?? []).map(v => v.category))].map(category => ({ category, voices: voices!.filter(v => v.category === category) }));
  const setEleven = (change: Partial<ElevenSettings>) => onSave({ eleven: { ...eleven, ...change } });
  const audition = () => {
    sample.current?.pause();
    if (playing || !chosen?.previewUrl) { setPlaying(false); return; }
    const a = new Audio(chosen.previewUrl);
    a.onended = () => setPlaying(false);
    a.play().then(() => setPlaying(true), e => onError((e as Error).message));
    sample.current = a;
  };
  const slider = (key: 'stability' | 'similarity' | 'style', label: string, hint: string) => <label className="vfield">
    <span className="field-label">{label}<span>{draft[key].toFixed(2)} · {hint}</span></span>
    <input type="range" min={0} max={1} step={0.05} value={draft[key]} disabled={busy} aria-label={label}
      onChange={e => setDraft(d => ({ ...d, [key]: Number(e.target.value) }))}
      onPointerUp={() => draft[key] !== eleven[key] && setEleven({ [key]: draft[key] })} onKeyUp={() => draft[key] !== eleven[key] && setEleven({ [key]: draft[key] })} />
  </label>;
  return <>
    <label className="vfield">
      <span className="field-label">{tr('Voice')}<span>{voices === null ? tr('Loading the account\'s voices…') : `${voices.length} ${tr('voices on the account')}`}</span></span>
      <select aria-label={tr('Narrator voice')} value={saved.voice} disabled={busy || !voices?.length} onChange={e => onSave({ voice: e.target.value })}>
        {!chosen && <option value={saved.voice}>{saved.voice}</option>}
        {groups.map(g => <optgroup key={g.category} label={g.category}>{g.voices.map(v => <option key={v.id} value={v.id}>{v.name}{v.labels.accent ? ` · ${v.labels.accent}` : ''}</option>)}</optgroup>)}
      </select>
    </label>
    {chosen && <p className="hint">{Object.values(chosen.labels).filter(Boolean).join(' · ')}</p>}
    <div className="voice-audition">
      <button className="quiet" disabled={!chosen?.previewUrl} onClick={audition}>{playing ? tr('Stop the sample') : `${tr('Hear')} ${chosen?.name ?? tr('this voice')}`}</button>
      <p className="hint">{tr('ElevenLabs\' own sample of the voice: it costs no characters.')}</p>
    </div>
    <label className="vfield">
      <span className="field-label">{tr('Model')}</span>
      <select aria-label={tr('ElevenLabs model')} value={saved.model ?? VOICE_MODELS.elevenlabs} disabled={busy} onChange={e => onSave({ model: e.target.value })}>
        {ELEVEN_MODELS.map(m => <option key={m.id} value={m.id}>{m.label}</option>)}
      </select>
    </label>
    {slider('stability', tr('Stability'), tr('higher is steadier, lower more varied'))}
    {slider('similarity', tr('Similarity'), tr('how closely it keeps to the voice'))}
    {slider('style', tr('Style'), tr('exaggeration; 0 for plain narration'))}
    <label className="check"><input type="checkbox" checked={eleven.speakerBoost} disabled={busy} onChange={e => setEleven({ speakerBoost: e.target.checked })} />{tr('Speaker boost')}</label>
    <label className="vfield">
      <span className="field-label">{tr('Language')}</span>
      <select aria-label={tr('Language of the narration')} value={eleven.language ?? ''} disabled={busy} onChange={e => setEleven({ language: e.target.value || undefined })}>
        {ELEVEN_LANGUAGES.map(l => <option key={l.id} value={l.id}>{tr(l.label)}</option>)}
      </select>
    </label>
    <label className="check">{tr('Ask before a run that may use more than')}
      <input type="number" className="num" min={0} step={100} value={threshold} aria-label={tr('Characters before asking')}
        onChange={e => { const v = Math.max(0, Math.round(Number(e.target.value) || 0)); setThreshold(v); write(() => localStorage, THRESHOLD_KEY, v); }} />
      {tr('characters')}
    </label>
    <p className="hint">{tr('Uses your ElevenLabs characters. Only changed sentences are spoken again, and every sentence spoken is kept, so going back costs nothing. The API key is set in Settings (⚙).')}
      {sessionCharacters() > 0 && <> {tr('This session: up to')} {sessionCharacters().toLocaleString(lang)} {tr('characters asked for.')}</>}</p>
  </>;
}
