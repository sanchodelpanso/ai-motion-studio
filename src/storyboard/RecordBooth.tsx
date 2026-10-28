import { tr } from '../i18n/index.ts';
import { Play, Square } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Mic, audioInputs, type MicOptions } from '../voice/mic.ts';
import { currentTakes, peakOf, placeRecording, sameWords, speechBounds, takeInUse, wavBytes, type RecordedTake, type Recordings } from '../voice/recording.ts';
import { takeUrl, voiceApi, voiceUrl, type SpokenClip } from '../voice/api.ts';

// The recording booth: the narration read line by line into the microphone, as many takes of each line as it needs.
// Each take is kept on the server as it ends; the one in use of each line is placed in the voice-over with "Place",
// one voice run for all of them, so recording never saves the board.

export interface BoothLine {
  id: string;
  text: string;
  /** The scene it is in, as the rail heads it ("03 · The cold open"). */
  group: string;
  /** The audio the line has now when it is not a recording (a voice engine's scratch read), to pace against and cue from. */
  scratch?: SpokenClip;
  /** Its take in use is the one in the voice-over. */
  placed: boolean;
}

export type LineState = 'none' | 'old' | 'recorded' | 'placed';
export function lineState(line: BoothLine, recordings: Recordings): LineState {
  const rec = recordings.lines[line.id];
  if (!takeInUse(rec, line.text)) return rec?.takes.some(t => !t.discarded) ? 'old' : 'none';
  return line.placed ? 'placed' : 'recorded';
}
const STATE_LABEL: Record<LineState, string> = { none: 'Not recorded', old: 'Recorded for earlier words', recorded: 'Recorded · to place', placed: 'In the voice-over' };

interface Settings extends MicOptions { countIn: number; cue: boolean }
const SETTINGS_KEY = 'ems.booth';
const readSettings = (): Settings => {
  const fallback: Settings = { noiseSuppression: false, countIn: 0, cue: false };
  try { return { ...fallback, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}') as Partial<Settings> }; } catch { return fallback; }
};

type Phase = 'idle' | 'count' | 'cue' | 'recording';
type Raw = { samples: Float32Array; rate: number };

interface Props {
  board: string;
  lines: BoothLine[];
  start: number;
  recordings: Recordings;
  onRecordings(r: Recordings): void;
  /** Lines recorded and not yet in the voice-over; placing them is one voice run. */
  toPlace: number;
  placing: boolean;
  onPlace(): void;
  onClose(): void;
}

const secs = (s: number) => `${s.toFixed(1)} s`;
const kept = (t: RecordedTake) => t.trim[1] - t.trim[0];

export default function RecordBooth({ board, lines, start, recordings, onRecordings, toPlace, placing, onPlace, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [at, setAt] = useState(Math.max(0, Math.min(lines.length - 1, start)));
  const [settings, setSettings] = useState(readSettings);
  const [mic, setMic] = useState<Mic | null>(null);
  const [micError, setMicError] = useState('');
  const [inputs, setInputs] = useState<{ id: string; label: string }[]>([]);
  const [phase, setPhase] = useState<Phase>('idle');
  const [count, setCount] = useState(0);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<number | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const [showAside, setShowAside] = useState(false);
  const [uploads, setUploads] = useState(0);

  const line = lines[at];
  const rec = line ? recordings.lines[line.id] : undefined;
  const takes = line ? currentTakes(rec, line.text) : [];
  const inUse = line ? takeInUse(rec, line.text) : undefined;
  const older = rec?.takes.filter(t => !t.discarded && line && !sameWords(t.text, line.text)) ?? [];
  const aside = rec?.takes.filter(t => t.discarded) ?? [];
  const shown = rec?.takes.find(t => t.take === selected) ?? inUse ?? older.at(-1);
  const recorded = useMemo(() => lines.filter(l => takeInUse(recordings.lines[l.id], l.text)).length, [lines, recordings]);

  useEffect(() => { dialog.current?.showModal(); }, []);
  useEffect(() => { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { /* the defaults next time */ } }, [settings]);
  useEffect(() => { setSelected(null); setShowAside(false); setNote(''); }, [at]);
  useEffect(() => { dialog.current?.querySelector('.booth-rail [aria-current="true"]')?.scrollIntoView({ block: 'nearest' }); }, [at]);

  // The microphone, opened again when the input or its noise reduction changes.
  useEffect(() => {
    let open: Mic | null = null, gone = false;
    setMicError('');
    Mic.open({ deviceId: settings.deviceId, noiseSuppression: settings.noiseSuppression }).then(m => {
      if (gone) { void m.close(); return; }
      open = m; setMic(m);
      audioInputs().then(setInputs, () => undefined);
    }, e => { if (!gone) { setMic(null); setMicError((e as Error).message); } });
    return () => { gone = true; void open?.close(); setMic(null); };
  }, [settings.deviceId, settings.noiseSuppression]);
  useEffect(() => {
    const changed = () => { audioInputs().then(setInputs, () => undefined); };
    navigator.mediaDevices?.addEventListener?.('devicechange', changed);
    return () => navigator.mediaDevices?.removeEventListener?.('devicechange', changed);
  }, []);

  // The meter and the take's clock, drawn every frame without rendering the booth again.
  const meter = useRef<HTMLDivElement>(null), clock = useRef<HTMLSpanElement>(null), hold = useRef({ peak: 0, at: 0 });
  useEffect(() => {
    if (!mic) return;
    let frame = 0;
    const draw = () => {
      const { peak, rms } = mic.level, now = performance.now(), db = (v: number) => Math.max(0, Math.min(1, (20 * Math.log10(v || 1e-6) + 60) / 60));
      if (peak >= hold.current.peak || now - hold.current.at > 1200) hold.current = { peak, at: now };
      const el = meter.current;
      if (el) {
        el.style.setProperty('--rms', String(db(rms))); el.style.setProperty('--peak', String(db(peak))); el.style.setProperty('--hold', String(db(hold.current.peak)));
        el.classList.toggle('hot', hold.current.peak >= 0.99);
      }
      if (clock.current) clock.current.textContent = mic.recording ? `● ${mic.elapsed.toFixed(1)} s` : '';
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [mic]);

  // ---- listening: each take as it is placed (cut, filtered and levelled), the scratch read as it is ----
  const ctx = useRef<AudioContext | null>(null), source = useRef<AudioBufferSourceNode | null>(null), raws = useRef(new Map<string, Raw>());
  const player = () => (ctx.current ??= new AudioContext());
  useEffect(() => () => { source.current?.stop(); void ctx.current?.close(); }, []);
  const rawOf = async (url: string, key: string): Promise<Raw> => {
    const cached = raws.current.get(key);
    if (cached) return cached;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Could not load that audio.');
    const buffer = await player().decodeAudioData(await res.arrayBuffer());
    const raw = { samples: buffer.getChannelData(0), rate: buffer.sampleRate };
    raws.current.set(key, raw);
    return raw;
  };
  const takeRaw = (clip: string, t: RecordedTake) => rawOf(takeUrl(board, clip, t.take), `${clip}:${t.take}`);
  const asPlaced = async (clip: string, t: RecordedTake) => { const raw = await takeRaw(clip, t); return { samples: placeRecording(raw.samples, raw.rate, t.trim).samples, rate: raw.rate }; };
  /** A line's audio as the voice-over will have it: its take in use, or its scratch read. */
  const lineAudio = async (l: BoothLine | undefined): Promise<Raw | null> => {
    if (!l) return null;
    const t = takeInUse(recordings.lines[l.id], l.text);
    if (t) return asPlaced(l.id, t);
    return l.scratch ? rawOf(voiceUrl(board, l.scratch.file), `scratch:${l.id}:${l.scratch.text}`) : null;
  };
  const pending = useRef<((done: boolean) => void) | null>(null);
  const stopPlaying = () => {
    const s = source.current; source.current = null;
    if (s) { s.onended = null; try { s.stop(); } catch { /* not started */ } }
    pending.current?.(false); pending.current = null; setPlaying(null);
  };
  /** Plays these one after the other, a breath apart; resolves when they end, or false when stopped first. */
  const playAll = (key: string, parts: (Raw | null)[]) => new Promise<boolean>(resolve => {
    stopPlaying();
    const list = parts.filter((p): p is Raw => !!p && p.samples.length > 0);
    if (!list.length) { resolve(true); return; }
    const ac = player(), rate = list[0].rate, gap = Math.round(rate * 0.3);
    const length = list.reduce((n, p) => n + Math.round(p.samples.length * rate / p.rate), 0) + gap * (list.length - 1);
    const buffer = ac.createBuffer(1, length, rate), out = buffer.getChannelData(0);
    let pos = 0;
    for (const p of list) {
      const ratio = p.rate / rate, n = Math.round(p.samples.length / ratio);
      for (let i = 0; i < n; i++) out[pos + i] = p.samples[Math.min(p.samples.length - 1, Math.floor(i * ratio))];
      pos += n + gap;
    }
    void ac.resume();
    const s = ac.createBufferSource(); s.buffer = buffer; s.connect(ac.destination);
    s.onended = () => { if (source.current === s) { source.current = null; pending.current = null; setPlaying(null); resolve(true); } };
    source.current = s; pending.current = resolve; setPlaying(key); s.start();
  });
  const run = (p: Promise<unknown>) => p.catch(e => setError((e as Error).message));
  const playTake = (t: RecordedTake) => {
    if (playing === `take:${t.take}`) return stopPlaying();
    setError(''); void run(asPlaced(line.id, t).then(a => playAll(`take:${t.take}`, [a])));
  };
  const playInContext = () => {
    if (playing === 'context') return stopPlaying();
    setError(''); void run(Promise.all([lineAudio(lines[at - 1]), lineAudio(line)]).then(parts => playAll('context', parts)));
  };

  // ---- recording ----
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const countdown = useRef<ReturnType<typeof setInterval> | null>(null);
  const cancelCount = () => { if (countdown.current) clearInterval(countdown.current); countdown.current = null; };
  useEffect(() => cancelCount, []);
  const begin = (preroll: boolean) => { if (!mic) return; mic.start(preroll); setPhase('recording'); setNote(''); };
  const record = async () => {
    if (!mic || phase !== 'idle') return;
    stopPlaying(); setError('');
    if (settings.cue && at > 0) {
      setPhase('cue');
      const done = await lineAudio(lines[at - 1]).then(a => playAll('cue', [a]), e => { setError((e as Error).message); return false; });
      if (!done) { setPhase('idle'); return; }
      return begin(false);
    }
    if (!settings.countIn) return begin(true);
    setPhase('count'); setCount(settings.countIn);
    let left = settings.countIn;
    countdown.current = setInterval(() => {
      left -= 1; setCount(left);
      if (left <= 0) { cancelCount(); begin(true); }
    }, 1000);
  };
  /** Ends the take: kept (uploaded in the background, in order) or dropped. */
  const finish = (keep: boolean, l: BoothLine) => {
    if (!mic) return;
    const ended = mic.stop(), rate = mic.rate;
    setPhase('idle');
    if (!keep) { setNote(tr('Take dropped.')); return; }
    setUploads(n => n + 1);
    let clipped = false;
    queue.current = queue.current.catch(() => undefined).then(() => ended).then(samples => {
      if (samples.length < rate * 0.3 || !speechBounds(samples, rate)) throw Object.assign(new Error(tr('Nothing was heard, so the take was not kept. Check the input and its level.')), { quiet: true });
      clipped = peakOf(samples) >= 0.99;
      raws.current.set(`${l.id}:pending`, { samples, rate });
      return voiceApi.addTake(board, l.id, l.text, wavBytes(samples, rate));
    })
      .then(({ recordings: next, take }) => {
        const heard = raws.current.get(`${l.id}:pending`);
        raws.current.delete(`${l.id}:pending`);
        if (heard) raws.current.set(`${l.id}:${take.take}`, heard);
        onRecordings(next);
        if (lines[at]?.id === l.id) setNote(clipped ? tr('Take {n} clipped: turn the input down or move back from the microphone.', { n: take.take + 1 }) : take.peak < 0.06 ? tr('Take {n} is quiet: the input could be turned up.', { n: take.take + 1 }) : '');
      })
      .catch(e => (e as { quiet?: boolean }).quiet ? setNote((e as Error).message) : setError(`${tr('The take was not saved:')} ${(e as Error).message}`))
      .finally(() => setUploads(n => n - 1));
  };
  const go = (to: number) => { if (phase === 'idle' && to >= 0 && to < lines.length) { stopPlaying(); setAt(to); } };
  const nextToRecord = () => {
    const i = lines.findIndex((l, k) => k > at && lineState(l, recordings) !== 'recorded' && lineState(l, recordings) !== 'placed');
    if (i >= 0) go(i);
  };

  const edit = (t: RecordedTake, change: { use?: boolean; discarded?: boolean; trim?: [number, number]; text?: string }) => {
    setError('');
    queue.current = queue.current.catch(() => undefined).then(() => voiceApi.editTake(board, { clip: line.id, take: t.take, ...change })).then(onRecordings)
      .catch(e => setError((e as Error).message));
  };

  // The keys, read through a ref so the handler always sees this render's state.
  const keys = useRef<(e: KeyboardEvent) => void>(() => undefined);
  keys.current = e => {
    const target = e.target as HTMLElement;
    if (e.metaKey || e.ctrlKey || e.altKey || target.closest('input, select, textarea, [role="slider"]')) return;
    if (e.key === ' ' || e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      if (phase === 'recording') finish(true, line); else if (phase === 'count') { cancelCount(); setPhase('idle'); } else if (phase === 'idle') void record();
    } else if (e.key === 'Enter' && phase === 'recording') {
      e.preventDefault();
      finish(true, line);
      if (at + 1 < lines.length) { setAt(at + 1); begin(false); }
    } else if (e.key === 'Escape' && phase !== 'idle') {
      e.preventDefault();
      if (phase === 'recording') finish(false, line); else { cancelCount(); stopPlaying(); setPhase('idle'); }
    } else if (phase !== 'idle') return;
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); go(at - 1); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); go(at + 1); }
    else if (e.key === 'n' || e.key === 'N') nextToRecord();
    else if ((e.key === 'p' || e.key === 'P') && shown) playTake(shown);
    else if (e.key === 'l' || e.key === 'L') playInContext();
    else if (/^[1-9]$/.test(e.key) && takes[Number(e.key) - 1]) edit(takes[Number(e.key) - 1], { use: true });
    else if ((e.key === 'Delete' || e.key === 'Backspace') && shown && !shown.discarded) { e.preventDefault(); edit(shown, { discarded: true }); }
  };
  // On the window: a take disables the button that had the focus, which leaves it on the page's body.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => keys.current(e);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const busy = phase !== 'idle';
  if (!line) return null;
  const prev = lines[at - 1], next = lines[at + 1], state = lineState(line, recordings);

  return <dialog ref={dialog} className="sb-modal record-booth" aria-labelledby="booth-h"
    onCancel={e => { if (busy || uploads) e.preventDefault(); }} onClose={onClose}>
    <header className="sb-modal-head">
      <div>
        <div className="field-label">{tr('Recording booth')}<span>{tr('{n} of {total} lines recorded', { n: recorded, total: lines.length })}{toPlace ? ` · ${tr('{n} to place', { n: toPlace })}` : ''}</span></div>
        <h2 id="booth-h">{line.group}</h2>
      </div>
      <div className="actions">
        <button className="go" disabled={!toPlace || placing || busy || uploads > 0} onClick={onPlace}>{placing ? tr('Placing…') : tr('Place {n} in the voice-over', { n: toPlace })}</button>
        <button className="quiet" disabled={busy || uploads > 0} onClick={() => dialog.current?.close()}>{tr('Close')}</button>
      </div>
    </header>

    <div className="booth-body">
      <ol className="booth-rail" aria-label={tr('Lines')}>
        {lines.map((l, i) => <li key={l.id}>
          {(i === 0 || lines[i - 1].group !== l.group) && <span className="booth-group">{l.group}</span>}
          <button aria-current={i === at} disabled={busy} onClick={() => go(i)} title={tr(STATE_LABEL[lineState(l, recordings)])}>
            <i className={`booth-dot ${lineState(l, recordings)}`} aria-hidden="true" /><span>{l.text}</span>
          </button>
        </li>)}
      </ol>

      <div className="booth-main">
        <div className="prompter" aria-live="polite">
          <p className="prompter-near">{prev?.text ?? ''}</p>
          <p className="prompter-line">{line.text}</p>
          <p className="prompter-near">{next ? next.group !== line.group ? `${next.group} — ${next.text}` : next.text : ''}</p>
        </div>

        <div className="booth-controls">
          <button autoFocus className={`booth-record${phase === 'recording' ? ' on' : ''}`} disabled={!mic || phase === 'cue'} onClick={() => phase === 'recording' ? finish(true, line) : phase === 'count' ? (cancelCount(), setPhase('idle')) : void record()}
            aria-label={phase === 'recording' ? tr('Stop and keep the take') : tr('Record a take')}>
            {phase === 'recording' ? <Square className="glyph filled" /> : <i aria-hidden="true" />}
          </button>
          <div className="booth-status" role="status">
            <strong>{phase === 'count' ? tr('Starting in {n}…', { n: count }) : phase === 'cue' ? tr('Playing the line before…') : phase === 'recording' ? tr('Recording') : tr(STATE_LABEL[state])}</strong>
            <span className="mono"><span ref={clock} />{line.scratch ? ` ${tr('scratch read')} ${secs(line.scratch.seconds)}` : ''}{uploads ? ` · ${tr('saving the take…')}` : ''}</span>
          </div>
          <div ref={meter} className="booth-meter" aria-hidden="true"><i className="rms" /><i className="peak" /><i className="hold" /></div>
          <div className="actions">
            <button className="quiet" disabled={busy || at === 0} onClick={() => go(at - 1)}>{tr('Previous')}</button>
            <button className="quiet" disabled={busy || at + 1 >= lines.length} onClick={() => go(at + 1)}>{tr('Next')}</button>
            <button className="quiet" disabled={busy} onClick={nextToRecord}>{tr('Next to record')}</button>
            <button className="quiet" disabled={busy || (!prev && !inUse)} onClick={playInContext}>{playing === 'context' ? tr('Stop') : tr('Play with the line before')}</button>
          </div>
        </div>
        {micError && <p className="error" role="alert">{micError}</p>}
        {note && <p className="warn-text">{note}</p>}
        {error && <p className="error" role="alert">{error}</p>}

        <div className="booth-takes">
          {!takes.length && !older.length && <p className="hint">{tr('No takes yet. Press Space to record this line; press it again to stop. Every take is kept.')}</p>}
          {!!takes.length && <ul className="take-list">
            {takes.map((t, i) => <TakeRow key={t.take} t={t} n={i + 1} on={t.take === inUse?.take} shown={t.take === shown?.take} playing={playing === `take:${t.take}`} disabled={busy}
              onShow={() => setSelected(t.take)} onPlay={() => playTake(t)} onUse={() => edit(t, { use: true })} onAside={() => edit(t, { discarded: true })} />)}
          </ul>}
          {!!older.length && <>
            <p className="hint">{tr('Read for earlier words of this line:')}</p>
            <ul className="take-list">{older.map(t => <TakeRow key={t.take} t={t} shown={t.take === shown?.take} playing={playing === `take:${t.take}`} disabled={busy}
              onShow={() => setSelected(t.take)} onPlay={() => playTake(t)} onKeep={() => edit(t, { text: line.text, use: true })} onAside={() => edit(t, { discarded: true })} />)}</ul>
          </>}
          {!!aside.length && <button className="tc-btn" onClick={() => setShowAside(!showAside)}>{showAside ? tr('Hide takes put aside') : tr('Takes put aside ({n})', { n: aside.length })}</button>}
          {showAside && <ul className="take-list aside">{aside.map(t => <TakeRow key={t.take} t={t} shown={t.take === shown?.take} playing={playing === `take:${t.take}`} disabled={busy}
            onShow={() => setSelected(t.take)} onPlay={() => playTake(t)} onRestore={() => edit(t, { discarded: false })} />)}</ul>}
          {shown && <TakeWave key={`${line.id}:${shown.take}`} load={() => takeRaw(line.id, shown)} take={shown} disabled={busy} onTrim={trim => edit(shown, { trim })} />}
        </div>
      </div>
    </div>

    <footer className="booth-foot">
      <label className="vfield"><span className="field-label">{tr('Input')}</span>
        <select value={settings.deviceId ?? ''} disabled={busy} onChange={e => setSettings({ ...settings, deviceId: e.target.value || undefined })}>
          <option value="">{tr('System default')}{mic && !settings.deviceId ? ` · ${mic.label}` : ''}</option>
          {inputs.map(d => <option key={d.id} value={d.id}>{d.label}</option>)}
        </select>
      </label>
      <label className="vfield"><span className="field-label">{tr('Before a take')}</span>
        <select value={settings.cue ? 'cue' : String(settings.countIn)} disabled={busy} onChange={e => setSettings({ ...settings, cue: e.target.value === 'cue', countIn: e.target.value === 'cue' ? 0 : Number(e.target.value) })}>
          <option value="0">{tr('Start at once')}</option>
          <option value="1">{tr('Count in 1 s')}</option>
          <option value="2">{tr('Count in 2 s')}</option>
          <option value="3">{tr('Count in 3 s')}</option>
          <option value="cue">{tr('Play the line before (headphones)')}</option>
        </select>
      </label>
      <label className="check"><input type="checkbox" checked={settings.noiseSuppression} disabled={busy} onChange={e => setSettings({ ...settings, noiseSuppression: e.target.checked })} />{tr('Reduce background noise')}</label>
      <p className="hint booth-keys"><kbd>Space</kbd> {tr('record / stop')} · <kbd>Enter</kbd> {tr('keep and read the next line')} · <kbd>Esc</kbd> {tr('drop the take')} · <kbd>↑</kbd><kbd>↓</kbd> {tr('lines')} · <kbd>N</kbd> {tr('next to record')} · <kbd>P</kbd> {tr('play')} · <kbd>L</kbd> {tr('with the line before')} · <kbd>1</kbd>–<kbd>9</kbd> {tr('use a take')} · <kbd>Delete</kbd> {tr('put aside')}</p>
    </footer>
  </dialog>;
}

interface RowProps {
  t: RecordedTake; n?: number; on?: boolean; shown: boolean; playing: boolean; disabled: boolean;
  onShow(): void; onPlay(): void; onUse?(): void; onAside?(): void; onKeep?(): void; onRestore?(): void;
}
function TakeRow({ t, n, on, shown, playing, disabled, onShow, onPlay, onUse, onAside, onKeep, onRestore }: RowProps) {
  return <li className={`${on ? 'on' : ''}${shown ? ' shown' : ''}`} onClick={onShow}>
    <button type="button" className="icon-btn" aria-label={`${playing ? tr('Stop') : tr('Play')} ${tr('take')} ${t.take + 1}`} onClick={e => { e.stopPropagation(); onShow(); onPlay(); }}>
      {playing ? <Square className="glyph filled" /> : <Play className="glyph filled" />}
    </button>
    <span>{n !== undefined && <kbd>{n}</kbd>} {tr('Take')} {t.take + 1} · <span className="mono">{secs(kept(t))}</span>{on ? ` · ${tr('in use')}` : ''}</span>
    {t.peak >= 0.99 && <span className="take-flag">{tr('clipped')}</span>}
    {t.peak < 0.06 && <span className="take-flag">{tr('quiet')}</span>}
    <span className="take-actions">
      {onUse && !on && <button type="button" className="quiet" disabled={disabled} onClick={e => { e.stopPropagation(); onUse(); }}>{tr('Use')}</button>}
      {onKeep && <button type="button" className="quiet" disabled={disabled} onClick={e => { e.stopPropagation(); onKeep(); }} title={tr('The words were read as they are now')}>{tr('Use for the new words')}</button>}
      {onAside && <button type="button" className="quiet" disabled={disabled} onClick={e => { e.stopPropagation(); onAside(); }}>{tr('Put aside')}</button>}
      {onRestore && <button type="button" className="quiet" disabled={disabled} onClick={e => { e.stopPropagation(); onRestore(); }}>{tr('Restore')}</button>}
    </span>
  </li>;
}

/** A take's waveform, with the part kept between two handles: dragged, or moved with the arrow keys (Shift for 100 ms). */
function TakeWave({ load, take, disabled, onTrim }: { load(): Promise<Raw>; take: RecordedTake; disabled: boolean; onTrim(trim: [number, number]): void }) {
  const canvas = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null);
  const [raw, setRaw] = useState<Raw | null>(null), [failed, setFailed] = useState('');
  const [trim, setTrim] = useState(take.trim);
  const drag = useRef<0 | 1 | null>(null);
  useEffect(() => setTrim(take.trim), [take.trim[0], take.trim[1]]);
  useEffect(() => { load().then(setRaw, e => setFailed((e as Error).message)); }, []);
  const seconds = take.seconds;
  useEffect(() => {
    const c = canvas.current;
    if (!c || !raw) return;
    const width = c.clientWidth * devicePixelRatio, height = c.clientHeight * devicePixelRatio;
    c.width = width; c.height = height;
    const g = c.getContext('2d')!, s = raw.samples, per = Math.max(1, Math.floor(s.length / width)), styles = getComputedStyle(c);
    g.clearRect(0, 0, width, height);
    for (let x = 0; x < width; x++) {
      let lo = 0, hi = 0;
      for (let i = x * per; i < Math.min(s.length, (x + 1) * per); i++) { if (s[i] < lo) lo = s[i]; if (s[i] > hi) hi = s[i]; }
      const t = x / width * seconds;
      g.fillStyle = (t >= trim[0] && t <= trim[1] ? styles.getPropertyValue('--wave-on') : styles.getPropertyValue('--wave-off')).trim();
      g.fillRect(x, (1 - hi) * height / 2, 1, Math.max(1, (hi - lo) * height / 2));
    }
  }, [raw, trim, seconds]);
  const timeAt = (clientX: number) => { const r = box.current!.getBoundingClientRect(); return Math.max(0, Math.min(seconds, (clientX - r.left) / r.width * seconds)); };
  const move = (which: 0 | 1, t: number): [number, number] => which === 0 ? [Math.min(t, trim[1] - 0.1), trim[1]] : [trim[0], Math.max(t, trim[0] + 0.1)];
  const handle = (which: 0 | 1) => <span role="slider" tabIndex={disabled ? -1 : 0} className={`wave-handle ${which ? 'out' : 'in'}`} style={{ left: `${trim[which] / seconds * 100}%` }}
    aria-label={which ? tr('End of the take kept') : tr('Start of the take kept')} aria-valuemin={0} aria-valuemax={+seconds.toFixed(2)} aria-valuenow={+trim[which].toFixed(2)} aria-valuetext={secs(trim[which])}
    onPointerDown={e => { if (disabled) return; e.preventDefault(); drag.current = which; (e.target as HTMLElement).setPointerCapture(e.pointerId); }}
    onPointerMove={e => { if (drag.current === which) setTrim(move(which, timeAt(e.clientX))); }}
    onPointerUp={() => { if (drag.current === which) { drag.current = null; onTrim(trim); } }}
    onKeyDown={e => {
      const step = (e.shiftKey ? 0.1 : 0.01) * (e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : 0);
      if (!step || disabled) return;
      e.preventDefault(); e.stopPropagation();
      const next = move(which, Math.max(0, Math.min(seconds, trim[which] + step)));
      setTrim(next); onTrim(next);
    }} />;
  return <div className="take-wave">
    <div className="field-label">{tr('Take')} {take.take + 1}<span>{tr('kept')} {secs(trim[1] - trim[0])} {tr('of')} {secs(seconds)} · {tr('drag the edges to trim')}</span></div>
    <div ref={box} className="wave-box">
      <canvas ref={canvas} aria-hidden="true" />
      {raw && <>{handle(0)}{handle(1)}</>}
    </div>
    {failed && <p className="error">{failed}</p>}
  </div>;
}
