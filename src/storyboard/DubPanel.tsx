// Voice-over in other languages (src/storyboard/dub.ts): the language bar over the Voice-over workspace, and a dub's
// own panel: each sentence beside the board's, its translation to edit, its audio and what it does to the picture.
import { tr } from '../i18n/index.ts';
import { Languages, Play, Plus, RefreshCw, Square } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { CLONED_VOICE, DEFAULT_VOICES, QWEN_VOICES, SILERO_VOICES, OLD_ENGINES, SPEAKING_ENGINES, VOICE_ENGINE_NAMES, XTTS_VOICES, engineOf, previewTextOf, type VoiceEngine } from '../voice/engines.ts';
import { voiceApi, voiceUrl, type StudioCatalog, type VoiceStatus } from '../voice/api.ts';
import { formatTimecode } from '../voice/script.ts';
import { ElevenVoiceSettings, approveCharacters } from './ElevenVoice.tsx';
import { dubSummary, dubToSpeak, type DubLine, type Dubbed } from './dub.ts';
import { slowedBy } from './scene-status.ts';
import { DUB_ID, isPause, pad2, type Dub, type DubPacing, type DubPatch, type DubVoice, type StoryboardDoc, type StoryboardPatch } from './types.ts';

/** Languages offered when one is added, with the engine that speaks each best of those installed here. */
const LANGUAGES: { id: string; language: string; engine: VoiceEngine }[] = [
  { id: 'ru', language: 'Russian', engine: 'xtts' }, { id: 'uk', language: 'Ukrainian', engine: 'silero' }, { id: 'de', language: 'German', engine: 'xtts' },
  { id: 'es', language: 'Spanish', engine: 'xtts' }, { id: 'fr', language: 'French', engine: 'xtts' }, { id: 'pt', language: 'Portuguese', engine: 'xtts' },
  { id: 'it', language: 'Italian', engine: 'xtts' }, { id: 'pl', language: 'Polish', engine: 'xtts' }, { id: 'tr', language: 'Turkish', engine: 'xtts' },
  { id: 'ja', language: 'Japanese', engine: 'xtts' }, { id: 'zh', language: 'Chinese', engine: 'xtts' }, { id: 'ko', language: 'Korean', engine: 'xtts' },
];
const STATE: Record<DubLine['state'], { label: string; tone: string }> = {
  spoken: { label: 'Spoken', tone: 'ready' }, stale: { label: 'Changed since spoken', tone: 'warning' },
  unspoken: { label: 'Not spoken', tone: 'muted' }, untranslated: { label: 'Not translated', tone: 'muted' },
};
/** Scenes translated in one request: about a chapter. */
const BATCH = 8;

/** English, then each dub: which language the Voice-over workspace shows and the players play. */
export function LanguageBar({ doc, dub, busy, onChoose, onPatch }: { doc: StoryboardDoc; dub: Dub | null; busy: boolean; onChoose(id: string): void; onPatch(patch: StoryboardPatch): Promise<void> }) {
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');
  const free = LANGUAGES.filter(l => !doc.dubs?.some(d => d.id === l.id));
  const [pick, setPick] = useState(free[0]?.id ?? '');
  const add = async () => {
    const lang = LANGUAGES.find(l => l.id === pick);
    if (!lang || !DUB_ID.test(lang.id)) return;
    setError('');
    try {
      await onPatch({ dubs: { [lang.id]: { language: lang.language, voice: { engine: lang.engine, voice: DEFAULT_VOICES[lang.engine], speed: 1, numbers: true }, lines: {} } } });
      setAdding(false); onChoose(lang.id);
    } catch (e) { setError((e as Error).message); }
  };
  return <div className="language-bar">
    <span className="field-label"><Languages className="glyph" aria-hidden="true" /> {tr('Language')}</span>
    <div className="seg-btns" role="radiogroup" aria-label={tr('Voice-over language')}>
      <button role="radio" aria-checked={!dub} disabled={busy} onClick={() => onChoose('')}>{doc.brief?.language ?? tr('English')} <small>{tr('original')}</small></button>
      {doc.dubs?.map(d => <button key={d.id} role="radio" aria-checked={dub?.id === d.id} disabled={busy} onClick={() => onChoose(d.id)}>{d.language}</button>)}
    </div>
    {adding ? <span className="language-add">
      <select aria-label={tr('Language to add')} value={pick} onChange={e => setPick(e.target.value)}>{free.map(l => <option key={l.id} value={l.id}>{l.language}</option>)}</select>
      <button className="go" onClick={add} disabled={!pick}>{tr('Add')}</button>
      <button className="quiet" onClick={() => setAdding(false)}>{tr('Cancel')}</button>
    </span> : !!free.length && <button className="quiet" onClick={() => { setPick(free[0].id); setAdding(true); }} disabled={busy}><Plus className="glyph" aria-hidden="true" /> {tr('Add language')}</button>}
    {error && <p className="error">{error}</p>}
  </div>;
}

interface Props {
  doc: StoryboardDoc;
  dub: Dub;
  dubbed: Dubbed;
  status: VoiceStatus | null;
  onPatch(patch: StoryboardPatch): Promise<void>;
  onRefresh(): Promise<unknown>;
  /** Watch a moment, in the board's own time. */
  onSeek(time: number): void;
  onRemoved(): void;
  active: boolean;
  selectedIndex: number;
}

export function DubPanel({ doc, dub, dubbed, status, onPatch, onRefresh, onSeek, onRemoved, active, selectedIndex }: Props) {
  const manifest = status?.dubs?.[dub.id] ?? null;
  const job = status?.job?.board === doc.id && status.job.kind === 'dub' && status.job.dub === dub.id ? status.job : null;
  const last = status?.last?.board === doc.id ? status.last : null;
  const engine = engineOf(dub.voice), engineStatus = status?.engines?.[engine];
  const summary = dubSummary(doc, dubbed), toSpeak = dubToSpeak(dubbed);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [translating, setTranslating] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState('');
  const [playing, setPlaying] = useState<string | null>(null);
  const [speed, setSpeed] = useState(dub.voice.speed);
  const [previewPending, setPreviewPending] = useState(false);
  /** VoiceStudio's saved voices, by name. */
  const [studio, setStudio] = useState<StudioCatalog | null>(null);
  useEffect(() => { if (engine === 'voicestudio' && engineStatus?.ready) voiceApi.studioVoices().then(setStudio, () => setStudio(null)); }, [engine, engineStatus?.ready]);
  const busy = !!status?.job || !!translating || previewPending;
  const audio = useRef<HTMLAudioElement | null>(null);
  const saving = useRef<Promise<unknown>>(Promise.resolve());
  // The translation as saved last: a batch translated meanwhile never overwrites a line written by hand.
  const latest = useRef(dub);
  latest.current = dub;
  const sections = useRef<HTMLOListElement>(null);
  useEffect(() => { if (active) sections.current?.children[selectedIndex]?.scrollIntoView({ block: 'nearest' }); }, [selectedIndex, active]);
  useEffect(() => setSpeed(dub.voice.speed), [dub.voice.speed]);
  useEffect(() => () => { audio.current?.pause(); }, []);
  useEffect(() => { audio.current?.pause(); audio.current = null; setPlaying(null); }, [active, dub.id, manifest?.built]);

  const patch = (change: DubPatch) => {
    const request = saving.current.catch(() => undefined).then(() => onPatch({ dubs: { [dub.id]: change } }));
    saving.current = request;
    request.catch(e => setError((e as Error).message));
    return request;
  };
  const saveVoice = (change: Partial<DubVoice>) => patch({ voice: { ...dub.voice, ...change } });
  const saveLine = (id: string) => {
    const text = drafts[id];
    if (text === undefined) return;
    setDrafts(d => { const { [id]: _, ...rest } = d; return rest; });
    if (text.trim() !== (dub.lines[id] ?? '')) patch({ lines: { [id]: text.trim() || null } });
  };

  /** Translate these scenes, a batch at a time; with `keep`, lines already translated stay as they are. */
  const translate = async (scenes: string[], keep: boolean) => {
    setError('');
    const batches: string[][] = [];
    for (let i = 0; i < scenes.length; i += BATCH) batches.push(scenes.slice(i, i + BATCH));
    setTranslating({ done: 0, total: batches.length });
    try {
      for (const [k, batch] of batches.entries()) {
        const { lines } = await voiceApi.translateDub(doc.id, dub.id, batch);
        const fresh = Object.fromEntries(Object.entries(lines).filter(([id]) => !keep || !latest.current.lines[id]));
        if (Object.keys(fresh).length) await patch({ lines: fresh });
        setTranslating({ done: k + 1, total: batches.length });
      }
    } catch (e) { setError((e as Error).message); }
    finally { setTranslating(null); }
  };
  const untranslatedScenes = dubbed.scenes.filter(s => s.lines.some(l => l.state === 'untranslated')).map(s => s.id);

  const speak = async (which: { scene?: string; only?: string[] } = {}) => {
    setError('');
    try {
      await saving.current;
      const ids = which.only ?? dubToSpeak(dubbed, which.scene);
      let budget: { budget?: number } = {};
      if (engine === 'elevenlabs') {
        const chars = ids.reduce((n, id) => n + (dub.lines[id]?.length ?? 0), 0);
        if (!await approveCharacters(chars)) return;
        budget = { budget: chars };
      }
      await voiceApi.generateDub(doc.id, dub.id, which, budget);
      await onRefresh();
    } catch (e) { setError((e as Error).message); }
  };
  const stop = async () => { try { await voiceApi.cancel(); await onRefresh(); } catch (e) { setError((e as Error).message); } };

  const play = (id: string) => {
    audio.current?.pause(); audio.current = null;
    if (playing === id) { setPlaying(null); return; }
    const clip = manifest?.clips.find(c => c.id === id);
    if (!clip) return;
    const a = new Audio(voiceUrl(doc.id, `dubs/${dub.id}/${clip.file}`, manifest!.built));
    a.onended = () => { if (audio.current === a) setPlaying(null); };
    a.play().catch(e => setError((e as Error).message));
    audio.current = a; setPlaying(id);
  };
  const preview = async () => {
    audio.current?.pause(); audio.current = null;
    if (playing === 'preview') { setPlaying(null); return; }
    setError(''); setPreviewPending(true);
    try {
      const result = await voiceApi.preview({ engine, voice: dub.voice.voice, speed, instructions: dub.voice.instructions, model: dub.voice.model, eleven: dub.voice.eleven });
      const a = new Audio(result.url); audio.current = a;
      a.onended = () => { if (audio.current === a) setPlaying(null); };
      await a.play(); setPlaying('preview');
    } catch (e) { setError((e as Error).message); }
    finally { setPreviewPending(false); await onRefresh(); }
  };
  const remove = async () => {
    if (!window.confirm(`Remove the ${dub.language} voice-over? Its translation goes; its audio stays on disk.`)) return;
    try { await onPatch({ dubs: { [dub.id]: null } }); onRemoved(); } catch (e) { setError((e as Error).message); }
  };

  const voices = engine === 'qwen' ? QWEN_VOICES.map(v => v.id) : engine === 'silero' ? SILERO_VOICES.map(v => v.id) : engine === 'xtts' ? [...XTTS_VOICES.map(v => v.id), CLONED_VOICE]
    : engine === 'voicestudio' ? [...new Set([...(status?.engines?.voicestudio?.voices ?? []), dub.voice.voice])] : status?.engines?.kokoro?.voices ?? [dub.voice.voice];
  const voiceName = (v: string) => engine === 'xtts' && v === CLONED_VOICE ? tr('Your voice · cloned from your takes') : engine === 'voicestudio' ? (v === 'default' ? tr('The engine\'s own voice') : studio?.voices.find(x => x.id === v)?.name ?? v) : v;
  const more = summary.duration - summary.board;

  return <div className="voice dub">
    <div>
      <div className="field-label">{dub.language} {tr('narration')}<span>{summary.lines} {tr('sentences')} · {summary.spoken} {tr('spoken')}{summary.untranslated ? ` · ${summary.untranslated} ${tr('not translated')}` : ''}</span></div>
      <ol ref={sections} className="narr-edit dub-scenes">
        {doc.scenes.map((scene, i) => {
          const d = dubbed.scenes[i], spoken = scene.narration.filter(n => !isPause(n)).length;
          const longer = slowedBy(d);
          return <li key={scene.id} className="voice-section">
            <div className="narr-head">
              <button className="tc-btn" onClick={() => onSeek(scene.start)} title={tr('Watch this scene')}>{pad2(i + 1)} · {formatTimecode(dubbed.doc.scenes[i].start)}</button>
              <span>{scene.title}</span>
              <span className="spacer" />
              {!!spoken && <button className="quiet" disabled={busy} onClick={() => translate([scene.id], false)} title={tr('Translate this scene again, replacing its lines')}>{tr('Translate')}</button>}
              {!!spoken && <button className="quiet" disabled={busy || !engineStatus?.ready || !dubToSpeak(dubbed, scene.id).length} onClick={() => speak({ scene: scene.id })}>{tr('Speak')}</button>}
            </div>
            <p className={`hint${longer ? ' warn-text' : ''}`}>{d.board.toFixed(1)} s {tr('in')} {doc.brief?.language ?? tr('English')}{longer ? ` · ${longer}` : d.lines.length ? ` · ${tr('fits: the picture plays as it is')}` : ''}</p>
            {d.lines.map(l => {
              const clip = manifest?.clips.find(c => c.id === l.id), own = l.board.end - l.board.start, said = l.state === 'spoken' ? l.end - l.start : 0;
              return <div key={l.id} className="dub-line" data-state={l.state}>
                <p className="dub-board">{l.board.text}<span className="mono">{own.toFixed(1)} s</span></p>
                <textarea rows={Math.max(2, Math.ceil(((drafts[l.id] ?? l.text ?? '').length || 40) / 70))} value={drafts[l.id] ?? l.text ?? ''} disabled={!!translating}
                  placeholder={tr('Not translated yet')} aria-label={`${dub.language}: ${l.board.text}`}
                  onChange={e => setDrafts(x => ({ ...x, [l.id]: e.target.value }))} onBlur={() => saveLine(l.id)} />
                <div className="dub-state">
                  {clip && l.state !== 'untranslated' && <button className="icon-btn" aria-label={playing === l.id ? tr('Stop') : tr('Play this sentence')} onClick={() => play(l.id)}>{playing === l.id ? <Square className="glyph filled" /> : <Play className="glyph filled" />}</button>}
                  <span className={`chip-status ${STATE[l.state].tone}`}>{tr(STATE[l.state].label)}{l.otherVoice ? ` · ${tr('another voice')}` : ''}</span>
                  {!!said && <span className={`mono${said - own > 0.05 ? ' warn-text' : ''}`}>{said.toFixed(1)} s{said - own > 0.05 ? ` · +${(said - own).toFixed(1)} s` : ''}</span>}
                  {l.late > 0.05 && <span className="hint">{tr('starts')} {l.late.toFixed(1)} s {tr('later')}</span>}
                  {l.state === 'spoken' && !job && <button className="icon-btn" aria-label={tr('Speak again')} title={tr('Speak again')} disabled={busy || !engineStatus?.ready} onClick={() => speak({ only: [l.id] })}><RefreshCw className="glyph" /></button>}
                </div>
              </div>;
            })}
          </li>;
        })}
      </ol>
    </div>

    <div className="voice-side">
      <div className="dub-summary" role="status">
        <p><strong>{formatTimecode(summary.duration)}</strong> {tr('in')} {dub.language} · {formatTimecode(summary.board)} {tr('in')} {doc.brief?.language ?? tr('English')}{more > 0.05 ? ` (+${formatTimecode(more)})` : ''}</p>
        <p className="hint">{summary.slowed ? `${summary.slowed} ${tr('of')} ${doc.scenes.length} ${tr('scenes play longer: their picture slows down where a sentence runs long, and every sentence still starts with its own pictures.')}` : tr('Every sentence fits: the picture plays as it is.')}</p>
        {(summary.unspoken + summary.stale + summary.untranslated) > 0 && <p className="hint">{tr('A sentence not spoken yet keeps its original length, in silence.')}</p>}
      </div>
      <label className="vfield">
        <span className="field-label">{tr('Voice engine')}</span>
        <select aria-label={tr('Voice engine')} value={engine} disabled={busy} onChange={e => { const next = e.target.value as VoiceEngine; saveVoice({ engine: next, voice: DEFAULT_VOICES[next], model: undefined, eleven: undefined, instructions: undefined }); }}>
          {SPEAKING_ENGINES.filter(x => !OLD_ENGINES.includes(x) || x === engine).map(x => <option key={x} value={x} disabled={!status?.engines?.[x]?.ready && x !== engine}>{VOICE_ENGINE_NAMES[x]}{status?.engines?.[x]?.ready ? '' : ` · ${tr('not installed')}`}</option>)}
        </select>
      </label>
      {engine === 'elevenlabs' ? <ElevenVoiceSettings saved={{ script: '', ...dub.voice }} busy={busy} onSave={change => saveVoice(change)} onError={setError} /> : <label className="vfield">
        <span className="field-label">{tr('Voice')}</span>
        <select aria-label={tr('Narrator voice')} value={dub.voice.voice} disabled={busy} onChange={e => saveVoice({ voice: e.target.value })}>
          {voices.map(v => <option key={v} value={v}>{voiceName(v)}</option>)}
        </select>
      </label>}
      <div className="voice-audition">
        <button className="quiet" disabled={busy || !engineStatus?.ready} onClick={preview}>{previewPending ? tr('Preparing…') : playing === 'preview' ? tr('Stop voice preview') : `${tr('Preview')} ${voiceName(dub.voice.voice)}`}</button>
        <p className="hint">{previewTextOf({ ...dub.voice })}</p>
      </div>
      <label className="vfield">
        <span className="field-label">{tr('Speed')}<span>{speed.toFixed(2)}× · {tr('every sentence at this pace')}</span></span>
        <input type="range" min={0.7} max={1.4} step={0.05} value={speed} disabled={busy} aria-label={tr('Speaking speed')}
          onChange={e => setSpeed(Number(e.target.value))} onPointerUp={() => speed !== dub.voice.speed && saveVoice({ speed })} onKeyUp={() => speed !== dub.voice.speed && saveVoice({ speed })} />
      </label>
      <div className="vfield">
        <span className="field-label">{tr('Where a sentence runs longer')}</span>
        <div className="seg-btns" role="radiogroup" aria-label={tr('Where a sentence runs longer')}>
          {([['slow', tr('Slow the picture down')], ['hold', tr('Hold before the next beat')]] as [DubPacing, string][]).map(([id, label]) =>
            <button key={id} role="radio" aria-checked={(dub.pacing ?? 'slow') === id} disabled={busy} onClick={() => patch({ pacing: id })}>{label}</button>)}
        </div>
        <span className="hint">{(dub.pacing ?? 'slow') === 'slow' ? tr('The picture plays evenly slower until the next sentence, so it waits without stopping.') : tr('The picture plays at its speed, then holds just before the next beat until the sentence ends.')}</span>
      </div>

      <div className="actions">
        {job ? <button className="go stop" onClick={stop}>{tr('Stop')}</button>
          : <button className="go" disabled={busy || !engineStatus?.ready || !toSpeak.length} onClick={() => speak()}>{toSpeak.length ? `${tr('Speak')} ${toSpeak.length} ${toSpeak.length === 1 ? tr('sentence') : tr('sentences')}` : tr('Everything is spoken')}</button>}
        {!!untranslatedScenes.length && <button className="quiet" disabled={busy} onClick={() => translate(untranslatedScenes, true)}>{tr('Translate')} {summary.untranslated} {tr('missing')}</button>}
      </div>
      {job && <div className="progress" role="status">
        <div className="bar"><i style={{ width: `${job.done.length / job.total * 100}%` }} /></div>
        <span className="hint">{tr('Speaking sentence')} {Math.min(job.total, job.done.length + 1)} {tr('of')} {job.total}</span>
      </div>}
      {translating && <div className="progress" role="status">
        <div className="bar"><i style={{ width: `${translating.done / translating.total * 100}%` }} /></div>
        <span className="hint">{tr('Translating')} {translating.done + 1 > translating.total ? translating.total : translating.done + 1} {tr('of')} {translating.total}…</span>
      </div>}
      {status?.job && !job && <p className="hint">{status.job.kind === 'preview' ? tr('A voice preview is being generated.') : `${tr('Another voice-over is being spoken for')} “${status.job.board}”.`}</p>}
      {engineStatus && !engineStatus.ready && engineStatus.problems.map(p => <p key={p.message} className="error">{p.message}{p.fix && <> {tr('Run')} <code>{p.fix}</code>.</>}</p>)}
      {summary.otherVoice > 0 && <p className="hint">{summary.otherVoice} {tr('sentences were spoken in another voice or pace: they play until spoken again.')}</p>}
      {error && <p className="error">{error}</p>}
      {last?.error && !job && <p className="error">{last.error}</p>}
      <button className="quiet danger" disabled={busy} onClick={remove}>{tr('Remove')} {dub.language}</button>
    </div>
  </div>;
}
