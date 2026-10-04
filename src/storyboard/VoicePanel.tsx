import { useEffect, useMemo, useRef, useState } from 'react';
import { voiceApi, voiceUrl, type SpokenClip, type VoiceStatus } from '../voice/api.ts';
import { formatClips, formatTimecode, parseVoiceScript, speakable, wordsPerMinute, type VoiceClip, type VoiceScript } from '../voice/script.ts';
import { narrationScript, narrationText, parseNarrationText, voiceSource } from './narration.ts';
import { pad2, timecode, type StoryboardDoc, type StoryboardPatch, type VoiceSettings, type VoiceSource } from './types.ts';

const DEFAULTS: VoiceSettings = { script: '', voice: 'af_heart', speed: 1, numbers: true };
const ACCENT: Record<string, string> = { af: 'American · female', am: 'American · male', bf: 'British · female', bm: 'British · male' };
const voiceLabel = (v: string) => v.slice(3).replace(/^./, c => c.toUpperCase());
const FORMAT: Record<VoiceScript['format'], string> = { clips: 'TTS clips', timestamped: 'timestamped script', narration: 'from the scenes' };

interface Props {
  doc: StoryboardDoc;
  status: VoiceStatus | null;
  statusError: string;
  onPatch(patch: StoryboardPatch): Promise<void>;
  onRefresh(): Promise<unknown>;
  onSeek(time: number): void;
}

type Row = { clip: VoiceClip; spoken?: SpokenClip; stale: boolean; over: boolean };

export default function VoicePanel({ doc, status, statusError, onPatch, onRefresh, onSeek }: Props) {
  const saved = doc.voice ?? DEFAULTS;
  const [script, setScript] = useState(saved.script);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');
  const [playing, setPlaying] = useState<string | null>(null);
  const [speed, setSpeed] = useState(saved.speed);
  // Narration being edited, by scene id, until it is saved on blur.
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const saving = useRef<Promise<void>>(Promise.resolve());
  const file = useRef<HTMLInputElement>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const source = voiceSource(doc);

  useEffect(() => { if (!editing) setScript(saved.script); }, [saved.script, editing]);
  useEffect(() => setSpeed(saved.speed), [saved.speed]);
  useEffect(() => () => { audio.current?.pause(); }, []);

  // The storyboard's runtime ends the last clip's slot when the script does not give one.
  const parsed = useMemo((): { script?: VoiceScript; error?: string } => {
    if (source === 'narration') { const s = narrationScript(doc); return s.clips.length ? { script: s } : {}; }
    if (!script.trim()) return {};
    try {
      const s = parseVoiceScript(script);
      return { script: s.runtime === undefined ? parseVoiceScript(script, doc.duration) : s };
    } catch (e) { return { error: (e as Error).message }; }
  }, [source, doc, script]);

  const manifest = status?.manifest ?? null;
  const job = status?.job?.board === doc.id ? status.job : null;
  const last = status?.last?.board === doc.id ? status.last : null;
  const rows: Row[] = useMemo(() => (parsed.script?.clips ?? []).map(clip => {
    const spoken = job?.done.find(c => c.id === clip.id) ?? manifest?.clips.find(c => c.id === clip.id);
    const stale = !spoken || spoken.text !== speakable(clip.text, { numbers: saved.numbers ?? true }) || spoken.voice !== saved.voice;
    return { clip, spoken, stale, over: !!spoken && clip.slot !== undefined && spoken.seconds > clip.slot + 0.05 };
  }), [parsed.script, manifest, job, saved.numbers, saved.voice]);
  const staleIds = rows.filter(r => r.stale).map(r => r.clip.id);
  const overCount = rows.filter(r => r.over && !r.stale).length;

  const save = (change: Partial<VoiceSettings>) => {
    const next = { ...saved, script, ...change };
    if (next.fit !== undefined && next.fit < next.speed) next.fit = next.speed;
    return onPatch({ voice: next });
  };
  const saveScript = () => { setEditing(false); if (script !== saved.script) save({ script }); };

  const saveNarration = (id: string) => {
    const draft = drafts[id], scene = doc.scenes.find(s => s.id === id);
    setDrafts(({ [id]: _, ...rest }) => rest);
    if (draft === undefined || !scene || draft === narrationText(scene.narration)) return;
    saving.current = onPatch({ narration: { [id]: parseNarrationText(draft, scene.narration) } });
  };
  const setSource = (next: VoiceSource) => { if (next !== source) save({ source: next }); };
  // The scenes' narration as clip blocks, to time or word by hand from there.
  const fillFromNarration = () => {
    const text = formatClips(narrationScript(doc));
    if (saved.script.trim() && saved.script !== text && !window.confirm('Replace the script with the storyboard\'s narration?')) return;
    setScript(text);
    save({ script: text, source: 'script' });
  };

  const generate = async (only?: string[]) => {
    setError('');
    try {
      await saving.current;
      if (source === 'script' && script !== saved.script) await save({ script });
      await voiceApi.generate(doc.id, only);
      await onRefresh();
    } catch (e) { setError((e as Error).message); }
  };
  const stop = async () => { try { await voiceApi.cancel(); await onRefresh(); } catch (e) { setError((e as Error).message); } };

  const loadFile = async (f: File) => {
    const text = await f.text();
    setScript(text);
    try { parseVoiceScript(text); } catch (e) { setError((e as Error).message); return; }
    setError('');
    await save({ script: text });
  };

  const play = (spoken: SpokenClip) => {
    audio.current?.pause();
    if (playing === spoken.id) { setPlaying(null); return; }
    const a = new Audio(voiceUrl(doc.id, spoken.file, manifest?.built));
    a.onended = () => setPlaying(p => p === spoken.id ? null : p);
    a.play().catch(e => setError((e as Error).message));
    audio.current = a;
    setPlaying(spoken.id);
  };

  const voices = status?.voices.length ? status.voices : [saved.voice];
  const groups = Object.entries(ACCENT).map(([prefix, label]) => ({ label, voices: voices.filter(v => v.startsWith(`${prefix}_`)) })).filter(g => g.voices.length);
  const busy = !!status?.job;
  const s = parsed.script;

  return (
    <section aria-labelledby="vo-h">
      <div className="sec-head"><h2 className="sec" id="vo-h">Voice-over</h2><p>Spoken on this Mac by Kokoro-82M, an open-weights text-to-speech model.</p></div>
      <div className="voice">
        <div>
          <div className="seg-btns source" role="radiogroup" aria-label="What is spoken">
            <button role="radio" aria-checked={source === 'narration'} disabled={busy} onClick={() => setSource('narration')}>The storyboard's narration</button>
            <button role="radio" aria-checked={source === 'script'} disabled={busy} onClick={() => setSource('script')}>A script</button>
          </div>
          {source === 'narration' ? <>
          <div className="field-label">Narration<span>{s ? `${s.clips.length} clips · ${FORMAT[s.format]} · ${formatTimecode(doc.duration)}` : 'No scene has narration yet'}</span></div>
          <ol className="narr-edit">
            {doc.scenes.map((scene, i) => (
              <li key={scene.id}>
                <div className="narr-head">
                  <button className="tc-btn" onClick={() => onSeek(scene.start)} title="Go to this scene">{pad2(i + 1)} · {timecode(scene.start)}</button>
                  <span>{scene.title}</span>
                </div>
                <textarea value={drafts[scene.id] ?? narrationText(scene.narration)} disabled={busy} readOnly={!!doc.brief} title={doc.brief ? 'A planned storyboard\'s narration is changed in Edit scene, where every change is kept in its revision log.' : undefined} aria-label={`Narration of scene ${pad2(i + 1)}, ${scene.title}`}
                  rows={Math.max(2, Math.ceil((drafts[scene.id] ?? narrationText(scene.narration)).length / 90) + scene.narration.length - 1)}
                  onChange={e => setDrafts(d => ({ ...d, [scene.id]: e.target.value }))} onBlur={() => saveNarration(scene.id)} />
              </li>
            ))}
          </ol>
          <div className="actions" style={{ marginTop: 8 }}>
            <button className="quiet" onClick={fillFromNarration} disabled={busy || !s}>Copy into a script…</button>
            <span className="hint">One clip per scene, starting with it. A blank line starts a paragraph; a line in [brackets] is a pause, which splits the clip.</span>
          </div>
          </> : <>
          <div className="field-label">Script<span>{s ? `${s.clips.length} clips · ${FORMAT[s.format]}${s.runtime !== undefined ? ` · ${formatTimecode(s.runtime)}` : ''}` : 'Clip blocks or a timestamped narration script'}</span></div>
          <textarea className="script" value={script} spellCheck={false} aria-label="Voice-over script" disabled={busy}
            onChange={e => setScript(e.target.value)} onFocus={() => setEditing(true)} onBlur={saveScript}
            placeholder={'--- CLIP 01 · Cold open · starts at 00:00.0 ---\nEvery photo on your phone is made of tiny dots of color. …\n\nor a timestamped script:\n\nSCENE 01 · COLD OPEN   00:00.0 – 00:16.0\n  00:00.0  Every photo on your phone is made of tiny dots of color.\n  00:04.8  Zoom in far enough, and each dot is just a number.'} />
          <div className="actions" style={{ marginTop: 8 }}>
            <button className="quiet" onClick={() => file.current?.click()} disabled={busy}>Load script file…</button>
            <button className="quiet" onClick={fillFromNarration} disabled={busy || !narrationScript(doc).clips.length}>Fill from the narration</button>
            <input ref={file} type="file" accept=".txt,text/plain" hidden onChange={e => { const f = e.target.files?.[0]; if (f) loadFile(f); e.target.value = ''; }} />
            {parsed.error ? <p className="error">{parsed.error}</p> : <span className="hint">Each clip starts at its time in the edit; its slot runs until the next one.</span>}
          </div>
          </>}
        </div>

        <div className="voice-side">
          <label className="vfield">
            <span className="field-label">Voice</span>
            <select value={saved.voice} onChange={e => save({ voice: e.target.value })} disabled={busy}>
              {groups.map(g => <optgroup key={g.label} label={g.label}>{g.voices.map(v => <option key={v} value={v}>{voiceLabel(v)}{v === 'af_heart' ? ' · best' : ''}</option>)}</optgroup>)}
            </select>
          </label>
          <label className="vfield">
            <span className="field-label">Speed<span>{speed.toFixed(2)}× · Kokoro reads about {Math.round(180 * speed)} words a minute</span></span>
            <input type="range" min={0.7} max={1.3} step={0.05} value={speed} disabled={busy} aria-label="Speaking speed"
              onChange={e => setSpeed(Number(e.target.value))} onPointerUp={() => speed !== saved.speed && save({ speed })} onKeyUp={() => speed !== saved.speed && save({ speed })} />
          </label>
          <label className="check">
            <input type="checkbox" checked={saved.fit !== undefined} disabled={busy} onChange={e => save({ fit: e.target.checked ? Math.max(saved.speed, Math.min(2, +(saved.speed + 0.15).toFixed(2))) : undefined })} />
            Speed up a clip that overruns its slot, to at most
            <input type="number" className="num" min={saved.speed} max={2} step={0.05} value={saved.fit ?? +(saved.speed + 0.15).toFixed(2)} disabled={busy || saved.fit === undefined}
              onChange={e => { const v = Number(e.target.value); if (v >= saved.speed && v <= 2) save({ fit: v }); }} aria-label="Fastest retake speed" />×
          </label>
          <label className="check">
            <input type="checkbox" checked={saved.numbers ?? true} disabled={busy} onChange={e => save({ numbers: e.target.checked })} />
            Read 1016 as “one thousand sixteen”, not as a year
          </label>

          <div className="actions">
            {job
              ? <button className="go stop" onClick={stop}>Stop</button>
              : <button className="go" onClick={() => generate()} disabled={busy || !status?.ready || !s}>{manifest?.clips.length ? 'Generate all again' : 'Generate voice-over'}</button>}
            {!job && !!manifest?.clips.length && staleIds.length > 0 && staleIds.length < rows.length && (
              <button className="quiet" onClick={() => generate(staleIds)} disabled={busy || !status?.ready}>Speak {staleIds.length} changed clip{staleIds.length === 1 ? '' : 's'}</button>
            )}
          </div>
          {job && (
            <div className="progress" role="status">
              <div className="bar"><i style={{ width: `${job.done.length / job.total * 100}%` }} /></div>
              <span className="hint">Speaking clip {Math.min(job.total, job.done.length + 1)} of {job.total}{job.done.length === job.total ? ' · building the track' : ''}</span>
            </div>
          )}
          {status?.job && !job && <p className="hint">The voice-over for “{status.job.board}” is being spoken.</p>}
          {status && !status.ready && status.problems.map(p => <p key={p.message} className="error">{p.message}{p.fix && <> Run <code>{p.fix}</code>.</>}</p>)}
          {statusError && <p className="error">{statusError}</p>}
          {error && <p className="error">{error}</p>}
          {last?.error && !job && <p className="error">{last.error}</p>}
          {manifest?.track && !job && (
            <div className="track-out">
              <audio controls preload="none" src={voiceUrl(doc.id, manifest.track, manifest.built)} aria-label="The whole voice-over" />
              <a href={voiceUrl(doc.id, manifest.track, manifest.built)} download={`${doc.id}-voice-over.wav`}>Download WAV</a>
            </div>
          )}
          {!!overCount && <p className="warn-text">{overCount} clip{overCount === 1 ? ' runs' : 's run'} into the next one. Turn on speeding up, lower the speed, or trim the text.</p>}
        </div>
      </div>

      {!!rows.length && (
        <table className="clips">
          <thead><tr><th></th><th>Clip</th><th>Starts</th><th>Scene</th><th className="fitcol">Spoken / slot</th><th>Pace</th><th></th></tr></thead>
          <tbody>
            {rows.map(({ clip, spoken, stale, over }) => {
              const slot = clip.slot ?? spoken?.seconds ?? 1;
              return (
                <tr key={clip.id} className={`${over ? 'over' : ''}${stale ? ' stale' : ''}`}>
                  <td>{spoken && <button className="icon-btn" aria-label={playing === clip.id ? `Stop clip ${clip.id}` : `Play clip ${clip.id}`} onClick={() => play(spoken)}>{playing === clip.id ? '■' : '▶'}</button>}</td>
                  <td className="mono">{clip.id}</td>
                  <td><button className="tc-btn" onClick={() => onSeek(clip.start)} title="Go to this moment">{formatTimecode(clip.start)}</button></td>
                  <td className="title" title={clip.text}>{clip.title}</td>
                  <td className="fitcol">
                    <div className="fit" aria-hidden="true"><i style={{ width: `${Math.min(100, (spoken?.seconds ?? 0) / slot * 100)}%` }} /></div>
                    <span className="mono">{spoken ? `${spoken.seconds.toFixed(1)}` : '—'} / {clip.slot?.toFixed(1) ?? '?'} s</span>
                  </td>
                  <td className="mono">{spoken ? `${wordsPerMinute(clip.text, spoken.seconds)} wpm${spoken.speed !== saved.speed ? ` · ${spoken.speed}×` : ''}` : ''}</td>
                  <td className="state">{stale ? (spoken ? 'changed' : 'not spoken') : over ? `+${(spoken!.seconds - clip.slot!).toFixed(1)} s` : ''}
                    {!job && spoken && <button className="icon-btn" aria-label={`Speak clip ${clip.id} again`} title="Speak again" disabled={busy || !status?.ready} onClick={() => generate([clip.id])}>↻</button>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </section>
  );
}
