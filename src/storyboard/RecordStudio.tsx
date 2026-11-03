import { tr } from '../i18n/index.ts';
import { Minus, Play, Plus, Settings, Square } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Mic, audioInputs, type MicOptions } from '../voice/mic.ts';
import { convertKey, currentTakes, peakOf, placeRecording, sameWords, speechBounds, takeInUse, wavBytes, type ConvertTo, type RecordedTake, type Recordings } from '../voice/recording.ts';
import { takeUrl, voiceApi, voiceUrl, type GeneratedRead } from '../voice/api.ts';
import { VOICE_ENGINE_NAMES, isClonedVoice } from '../voice/engines.ts';
import StudioPicture from './StudioPicture.tsx';
import { SceneStrip, type SceneStatus } from './Navigation.tsx';
import { narrationClipId } from './narration.ts';
import { durationOf, narrationParts, type StoryboardDoc } from './types.ts';
import type { SplitBy } from '../voice/scene-take.ts';

// The recording studio, a view of the Voice-over workspace: the narration read into the microphone section by section,
// line by line, in as many takes as each line needs. The sections run along the top as the other tabs' scene strip;
// the one being read is a page, its line in reading size, any line picked there; the studio's settings are a menu on
// the gear beside Place, at the top of the takes; under it the section as a strip of its lines, to hear it run together. Each take is kept on
// the server as it ends; the one in use of each line is placed in the voice-over with "Place", one voice run for all of
// them, so recording never saves the board. Takes are heard as recorded: the voice they are placed in (speech to
// speech) and the cloned voice are chosen on the Voice view. A line's generated read (a voice engine's) plays
// beside its takes, and a section's run of them, to compare; it is kept when a take is placed over it. A section can be
// read in one take too, cut into its lines on the server (by their words, the narrator's Enter as each line begins, or
// the pauses), and beside the script plays the section's scene as the video has it, over a timeline of its
// narration's runs and pauses (StudioPicture).

export interface StudioLine {
  id: string;
  text: string;
  /** The section it is in, as the script heads it ("03 · The cold open"). */
  group: string;
  /** The voice engine's read of the line (its scratch read), in the voice-over or kept beside the take placed over it: to compare, pace against and cue from. */
  scratch?: GeneratedRead;
  /** Its take in use is the one in the voice-over. */
  placed: boolean;
}

export type LineState = 'none' | 'old' | 'recorded' | 'placed';
export function lineState(line: StudioLine, recordings: Recordings): LineState {
  const rec = recordings.lines[line.id];
  if (!takeInUse(rec, line.text)) return rec?.takes.some(t => !t.discarded) ? 'old' : 'none';
  return line.placed ? 'placed' : 'recorded';
}
const STATE_LABEL: Record<LineState, string> = { none: 'Not recorded', old: 'Recorded for earlier words', recorded: 'Recorded · to place', placed: 'In the voice-over' };

/** A voice the recordings can be heard in, as the Voice view's "Hear your recordings as" list offers it. */
export interface VoiceTarget { label: string; to: ConvertTo }
export interface VoiceTargetGroup { label: string; targets: VoiceTarget[] }

/** Which voice the recordings are heard in: the narrator's own, or one of these. */
export function SpeakAs({ value, groups, disabled, onChange }: { value?: ConvertTo; groups: VoiceTargetGroup[]; disabled?: boolean; onChange(to?: ConvertTo): void }) {
  const key = convertKey(value), all = groups.flatMap(g => g.targets);
  return <select aria-label={tr('Hear your recordings as')} value={key} disabled={disabled} onChange={e => onChange(all.find(t => convertKey(t.to) === e.target.value)?.to)}>
    <option value="">{tr('Your own voice')}</option>
    {value && !all.some(t => convertKey(t.to) === key) && <option value={key}>{value.voice}</option>}
    {groups.map(g => <optgroup key={g.label} label={g.label}>{g.targets.map(t => <option key={convertKey(t.to)} value={convertKey(t.to)}>{t.label}</option>)}</optgroup>)}
  </select>;
}

interface Settings extends MicOptions { countIn: number; cue: boolean; size: number; /** The scene shown beside the script. */ picture: boolean; /** A take reads the whole section, not one line (Space records either). */ whole: boolean }
const SETTINGS_KEY = 'ems.booth';
const SIZES = [0.8, 1, 1.25, 1.5];
const readSettings = (): Settings => {
  const fallback: Settings = { noiseSuppression: false, countIn: 0, cue: false, size: 1, picture: true, whole: false };
  try { return { ...fallback, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}') as Partial<Settings> }; } catch { return fallback; }
};

type Phase = 'idle' | 'count' | 'cue' | 'recording';
type Raw = { samples: Float32Array; rate: number };

interface Props {
  board: string;
  /** The board, for the scene each section is said over; none for a script of its own. */
  doc?: StoryboardDoc;
  lines: StudioLine[];
  start: number;
  recordings: Recordings;
  onRecordings(r: Recordings): void;
  /** Lines recorded and not yet in the voice-over; placing them is one voice run. */
  toPlace: number;
  placing: boolean;
  /** While placing: the lines placed so far, of how many. */
  progress?: { done: number; total: number };
  onPlace(): void;
}

const secs = (s: number) => `${s.toFixed(1)} s`;
const SPLIT_BY: Record<SplitBy, string> = { words: 'its words', marks: 'your Enter presses', pauses: 'its pauses' };
const clock = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
const kept = (t: RecordedTake) => t.trim[1] - t.trim[0];
const wordCount = (text: string) => text.split(/\s+/).filter(Boolean).length;
/** Words a minute, reading `text` in `seconds`. */
const wpm = (text: string, seconds: number) => Math.round(wordCount(text) / Math.max(0.1, seconds) * 60);
/** A peak under this for three seconds (−66 dB) is an input sending next to nothing: a room heard through a working microphone peaks well above it. */
const SILENT_PEAK = 0.0005;
/** About how long a line takes to read, before it has any audio: 2.6 words a second. */
const guess = (text: string) => Math.max(1, text.split(/\s+/).filter(Boolean).length / 2.6);
/** The engine and voice of a generated read, as "Kokoro af_heart"; an ElevenLabs voice is an id, so its engine alone. */
const readBy = (r: GeneratedRead) => {
  const engine = r.engine ?? 'kokoro';
  return isClonedVoice(r) ? tr('your voice, cloned') : engine === 'elevenlabs' ? VOICE_ENGINE_NAMES[engine] : `${VOICE_ENGINE_NAMES[engine]} ${r.voice}`;
};

export default function RecordStudio({ board, doc, lines, start, recordings, onRecordings, toPlace, placing, progress, onPlace }: Props) {
  const root = useRef<HTMLElement>(null), recordButton = useRef<HTMLButtonElement>(null);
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
  /** The line heard now while a section plays. */
  const [heard, setHeard] = useState<string | null>(null);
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

  // The script's sections, each a run of lines.
  const sections = useMemo(() => {
    const out: { group: string; from: number; to: number }[] = [];
    lines.forEach((l, i) => { const last = out.at(-1); if (last?.group === l.group) last.to = i + 1; else out.push({ group: l.group, from: i, to: i + 1 }); });
    return out;
  }, [lines]);
  const section = sections.find(s => at >= s.from && at < s.to) ?? sections[0];
  const sectionLines = lines.slice(section.from, section.to);
  const done = (from: number, to: number) => lines.slice(from, to).filter(l => takeInUse(recordings.lines[l.id], l.text)).length;
  // The scene the section is said over, and where each of its lines starts in it.
  const sceneIndex = doc ? doc.scenes.findIndex(sc => sectionLines[0]?.id.startsWith(`${sc.id}__`)) : -1;
  const scene = doc && sceneIndex >= 0 ? doc.scenes[sceneIndex] : undefined;
  const starts = useMemo(() => scene ? new Map(narrationParts(scene).map(p => [narrationClipId(scene.id, p.id), p.a * durationOf(scene)])) : new Map<string, number>(), [scene]);
  // How long each line has in the scene (its run, breath included: longer and the scene grows), and the section's
  // spoken stretch; without a scene, the generated read's length.
  const spans = useMemo(() => scene ? new Map(narrationParts(scene).filter(p => !p.pause).map(p => [narrationClipId(scene.id, p.id), (p.b - p.a) * durationOf(scene)])) : new Map<string, number>(), [scene]);
  const roomOf = (l: StudioLine) => spans.get(l.id) ?? l.scratch?.seconds;
  const sectionRoom = scene ? Math.max(0, ...narrationParts(scene).filter(p => !p.pause).map(p => p.b)) * durationOf(scene) : undefined;
  /** Each scene in the strip: how many of its lines are recorded. */
  const sceneStatuses = useMemo((): SceneStatus[] => (doc?.scenes ?? []).map(sc => {
    const own = lines.filter(l => l.id.startsWith(`${sc.id}__`)), n = own.filter(l => takeInUse(recordings.lines[l.id], l.text)).length;
    if (!own.length) return { label: tr('No narration'), detail: tr('nothing to read'), tone: 'muted' };
    return { label: tr('{n} of {total} recorded', { n, total: own.length }), detail: own.length === 1 ? tr('1 line') : tr('{n} lines', { n: own.length }), tone: n === own.length ? 'ready' : n ? 'warning' : 'muted' };
  }), [doc?.scenes, lines, recordings]);
  const length = (l: StudioLine) => { const t = takeInUse(recordings.lines[l.id], l.text); return t ? kept(t) : l.scratch?.seconds ?? guess(l.text); };

  // On the record button once the microphone is open (it is disabled until then), so Space records rather than
  // reaching the first control in the header.
  useEffect(() => {
    const working = [...root.current?.querySelectorAll('.studio-body, .booth-foot') ?? []].some(el => el.contains(document.activeElement));
    if (mic && !working) recordButton.current?.focus({ preventScroll: true });
  }, [mic]);
  useEffect(() => { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { /* the defaults next time */ } }, [settings]);
  useEffect(() => { setSelected(null); setShowAside(false); setNote(''); }, [at]);
  useEffect(() => {
    root.current?.querySelector('.studio-script [aria-current="true"]')?.scrollIntoView({ block: 'nearest' });
    root.current?.querySelector('.studio-page [aria-current="true"]')?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [at]);

  // The microphone, opened again when the input or its noise reduction changes.
  useEffect(() => {
    let open: Mic | null = null, gone = false;
    setMicError('');
    Mic.open({ deviceId: settings.deviceId, noiseSuppression: settings.noiseSuppression }).then(m => {
      if (gone) { void m.close(); return; }
      open = m; setMic(m);
      audioInputs().then(setInputs, () => undefined);
    }, e => {
      if (gone) return;
      setMic(null);
      // The inputs there are, to choose another; an input chosen before that is gone falls back to the system's.
      audioInputs().then(setInputs, () => undefined);
      if ((e as Error).name === 'MicGone' && settings.deviceId) { setSettings(s => ({ ...s, deviceId: undefined })); return; }
      setMicError((e as Error).message);
    });
    return () => { gone = true; void open?.close(); setMic(null); };
  }, [settings.deviceId, settings.noiseSuppression]);
  // An input that sends next to nothing (an interface with its gain down, no microphone in it, or a condenser
  // without phantom power): said, with its loudest moment of the last few seconds, until it is heard.
  const [silent, setSilent] = useState<number | null>(null);
  useEffect(() => {
    setSilent(null);
    if (!mic) return;
    const peaks: number[] = [];
    const tick = setInterval(() => {
      peaks.push(mic.level.peak);
      if (peaks.length > 6) peaks.shift();
      const loudest = Math.max(...peaks);
      setSilent(peaks.length === 6 && loudest < SILENT_PEAK ? +(20 * Math.log10(loudest || 1e-6)).toFixed(0) : null);
    }, 500);
    return () => clearInterval(tick);
  }, [mic]);
  useEffect(() => {
    const changed = () => { audioInputs().then(setInputs, () => undefined); };
    navigator.mediaDevices?.addEventListener?.('devicechange', changed);
    return () => navigator.mediaDevices?.removeEventListener?.('devicechange', changed);
  }, []);

  // The meter, its level in dB and the take's clock, drawn every frame without rendering the studio again.
  const meter = useRef<HTMLDivElement>(null), db = useRef<HTMLSpanElement>(null), clockEl = useRef<HTMLSpanElement>(null), hold = useRef({ peak: 0, at: 0 });
  useEffect(() => {
    if (!mic) return;
    let frame = 0;
    const draw = () => {
      const { peak, rms } = mic.level, now = performance.now(), dbOf = (v: number) => 20 * Math.log10(v || 1e-6), scale = (v: number) => Math.max(0, Math.min(1, (dbOf(v) + 60) / 60));
      if (peak >= hold.current.peak || now - hold.current.at > 1200) hold.current = { peak, at: now };
      const el = meter.current;
      if (el) {
        el.style.setProperty('--rms', String(scale(rms))); el.style.setProperty('--peak', String(scale(peak))); el.style.setProperty('--hold', String(scale(hold.current.peak)));
        el.classList.toggle('hot', hold.current.peak >= 0.99);
      }
      if (db.current) db.current.textContent = hold.current.peak > 1e-4 ? `${Math.max(-60, dbOf(hold.current.peak)).toFixed(0)} dB` : '−∞ dB';
      if (clockEl.current) clockEl.current.textContent = mic.recording ? clock(mic.elapsed) : '';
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
    if (!res.ok) throw new Error(tr('Could not load that audio.'));
    const buffer = await player().decodeAudioData(await res.arrayBuffer());
    const raw = { samples: buffer.getChannelData(0), rate: buffer.sampleRate };
    raws.current.set(key, raw);
    return raw;
  };
  const takeRaw = (clip: string, t: RecordedTake) => rawOf(takeUrl(board, clip, t.take), `${clip}:${t.take}`);
  const asPlaced = async (clip: string, t: RecordedTake) => { const raw = await takeRaw(clip, t); return { samples: placeRecording(raw.samples, raw.rate, t.trim).samples, rate: raw.rate }; };
  const hear = asPlaced;
  const scratchAudio = async (l: StudioLine): Promise<Raw | null> => l.scratch ? rawOf(voiceUrl(board, l.scratch.file), `scratch:${l.id}:${readBy(l.scratch)}:${l.scratch.speed}:${l.scratch.text}`) : null;
  /** A line's audio as the voice-over will have it: its take in use, or its scratch read. */
  const lineAudio = async (l: StudioLine | undefined): Promise<Raw | null> => {
    if (!l) return null;
    const t = takeInUse(recordings.lines[l.id], l.text);
    return t ? hear(l.id, t) : scratchAudio(l);
  };
  const pending = useRef<((done: boolean) => void) | null>(null), follow = useRef(0);
  /** What plays now, for the picture: when it began and where each line starts in it. */
  const playback = useRef<{ began: number; marks: { id: string; at: number }[] } | null>(null);
  const stopPlaying = () => {
    const s = source.current; source.current = null;
    if (s) { s.onended = null; try { s.stop(); } catch { /* not started */ } }
    cancelAnimationFrame(follow.current); playback.current = null;
    pending.current?.(false); pending.current = null; setPlaying(null); setHeard(null);
  };
  /** Plays these one after the other, a breath apart, saying which line is heard; resolves when they end, or false when stopped first. */
  const playAll = (key: string, parts: { id: string; raw: Raw | null }[]) => new Promise<boolean>(resolve => {
    stopPlaying();
    const list = parts.filter((p): p is { id: string; raw: Raw } => !!p.raw && p.raw.samples.length > 0);
    if (!list.length) { resolve(true); return; }
    const ac = player(), rate = list[0].raw.rate, gap = Math.round(rate * 0.3);
    const length = list.reduce((n, p) => n + Math.round(p.raw.samples.length * rate / p.raw.rate), 0) + gap * (list.length - 1);
    const buffer = ac.createBuffer(1, length, rate), out = buffer.getChannelData(0), marks: { id: string; at: number }[] = [];
    let pos = 0;
    for (const { id, raw } of list) {
      const ratio = raw.rate / rate, n = Math.round(raw.samples.length / ratio);
      marks.push({ id, at: pos / rate });
      for (let i = 0; i < n; i++) out[pos + i] = raw.samples[Math.min(raw.samples.length - 1, Math.floor(i * ratio))];
      pos += n + gap;
    }
    void ac.resume();
    const s = ac.createBufferSource(); s.buffer = buffer; s.connect(ac.destination);
    s.onended = () => { if (source.current === s) { source.current = null; pending.current = null; playback.current = null; cancelAnimationFrame(follow.current); setPlaying(null); setHeard(null); resolve(true); } };
    source.current = s; pending.current = resolve; setPlaying(key); s.start();
    const began = ac.currentTime;
    playback.current = { began, marks };
    if (list.length > 1) {
      let last = '';
      const track = () => {
        const now = ac.currentTime - began, mark = marks.findLast(m => m.at <= now);
        if (mark && mark.id !== last) { last = mark.id; setHeard(mark.id); }
        follow.current = requestAnimationFrame(track);
      };
      track();
    }
  });
  const run = (p: Promise<unknown>) => p.catch(e => setError((e as Error).message));
  const playTake = (t: RecordedTake) => {
    if (playing === `take:${t.take}`) return stopPlaying();
    setError(''); void run(hear(line.id, t).then(a => playAll(`take:${t.take}`, [{ id: line.id, raw: a }])));
  };
  const playInContext = () => {
    if (playing === 'context') return stopPlaying();
    setError(''); void run(Promise.all([lineAudio(lines[at - 1]), lineAudio(line)]).then(([a, b]) => playAll('context', [{ id: lines[at - 1]?.id ?? '', raw: a }, { id: line.id, raw: b }])));
  };
  const playSection = () => {
    if (playing === 'section') return stopPlaying();
    setError(''); void run(Promise.all(sectionLines.map(async l => ({ id: l.id, raw: await lineAudio(l) }))).then(parts => playAll('section', parts)));
  };
  /** The line's generated read, to hear against its takes. */
  const playGenerated = () => {
    if (playing === 'generated') return stopPlaying();
    setError(''); void run(scratchAudio(line).then(a => playAll('generated', [{ id: line.id, raw: a }])));
  };
  /** The section as the voice engine read it, recorded lines too, to hear against the section played as recorded. */
  const playSectionGenerated = () => {
    if (playing === 'section-generated') return stopPlaying();
    setError(''); void run(Promise.all(sectionLines.map(async l => ({ id: l.id, raw: await scratchAudio(l) }))).then(parts => playAll('section-generated', parts)));
  };

  // ---- recording ----
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const countdown = useRef<ReturnType<typeof setInterval> | null>(null);
  const cancelCount = () => { if (countdown.current) clearInterval(countdown.current); countdown.current = null; };
  useEffect(() => cancelCount, []);
  const begin = (preroll: boolean) => { if (!mic) return; mic.start(preroll); setPhase('recording'); setNote(''); };
  /** A take of the whole section in progress: its lines, and when the narrator began each after the first (Enter). */
  const whole = useRef<{ from: number; to: number; marks: number[] } | null>(null);
  const [wholeOn, setWholeOn] = useState(false);
  const record = async (first = at) => {
    if (!mic || phase !== 'idle') return;
    stopPlaying(); setError('');
    if (settings.cue && first > 0) {
      setPhase('cue');
      const done = await lineAudio(lines[first - 1]).then(a => playAll('cue', [{ id: lines[first - 1].id, raw: a }]), e => { setError((e as Error).message); return false; });
      if (!done) { setPhase('idle'); whole.current = null; setWholeOn(false); return; }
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
  const finish = (keep: boolean, l: StudioLine) => {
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
        const heardNow = raws.current.get(`${l.id}:pending`);
        raws.current.delete(`${l.id}:pending`);
        if (heardNow) raws.current.set(`${l.id}:${take.take}`, heardNow);
        onRecordings(next);
        if (lines[at]?.id === l.id) setNote(clipped ? tr('Take {n} clipped: turn the input down or move back from the microphone.', { n: take.take + 1 }) : take.peak < 0.06 ? tr('Take {n} is quiet: the input could be turned up.', { n: take.take + 1 }) : '');
      })
      .catch(e => (e as { quiet?: boolean }).quiet ? setNote((e as Error).message) : setError(`${tr('The take was not saved:')} ${(e as Error).message}`))
      .finally(() => setUploads(n => n - 1));
  };
  /** The section read in one take, from its first line, the picture playing from the scene's start. */
  const recordWhole = () => {
    if (!mic || phase !== 'idle') return;
    whole.current = { from: section.from, to: section.to, marks: [] }; setWholeOn(true);
    setAt(section.from);
    void record(section.from);
  };
  /** Ends the take of the whole section: kept (cut into its lines on the server) or dropped. */
  const finishWhole = (keep: boolean) => {
    const w = whole.current;
    if (!mic || !w) return;
    whole.current = null; setWholeOn(false);
    const ended = mic.stop(), rate = mic.rate;
    setPhase('idle');
    if (!keep) { setNote(tr('Take dropped.')); return; }
    const ids = lines.slice(w.from, w.to).map(l => l.id), key = scene?.id ?? `section-${w.from}`;
    setUploads(n => n + 1); setSplitting(true);
    queue.current = queue.current.catch(() => undefined).then(() => ended).then(samples => {
      if (samples.length < rate * 0.3 || !speechBounds(samples, rate)) throw Object.assign(new Error(tr('Nothing was heard, so the take was not kept. Check the input and its level.')), { quiet: true });
      return voiceApi.addSceneTake(board, key, ids, w.marks, wavBytes(samples, rate));
    })
      .then(({ recordings: next, split }) => {
        onRecordings(next);
        setNote(tr('The section take was cut into its {n} lines by {by}. Play each one, and drag its edges if a cut is off.', { n: ids.length, by: tr(SPLIT_BY[split.by]) }));
      })
      .catch(e => (e as { quiet?: boolean }).quiet ? setNote((e as Error).message) : setError(`${tr('The take was not saved:')} ${(e as Error).message}`))
      .finally(() => { setUploads(n => n - 1); setSplitting(false); });
  };
  const [splitting, setSplitting] = useState(false);
  /** Where the picture is in the scene: the take of the whole section from its start, a line's take or the line heard from where it starts. */
  const pictureTime = (): number | null => {
    if (whole.current && mic?.recording) return mic.elapsed;
    // A line's take: the scene from where the line is said.
    if (mic?.recording) { const from = starts.get(line.id); return from === undefined ? null : from + mic.elapsed; }
    const p = playback.current, ac = ctx.current;
    if (!p || !ac) return null;
    const now = ac.currentTime - p.began, mark = p.marks.findLast(m => m.at <= now), from = mark && starts.get(mark.id);
    return from === undefined || !mark ? null : from + now - mark.at;
  };
  const go = (to: number) => { if (phase === 'idle' && to >= 0 && to < lines.length) { stopPlaying(); setAt(to); } };
  const nextToRecord = () => {
    const i = lines.findIndex((l, k) => k > at && lineState(l, recordings) !== 'recorded' && lineState(l, recordings) !== 'placed');
    if (i >= 0) go(i);
  };
  /** A section opens at its first line still to record, or its first. */
  const openSection = (from: number, to: number) => {
    const i = lines.slice(from, to).findIndex(l => !takeInUse(recordings.lines[l.id], l.text));
    go(from + Math.max(0, i));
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
    // A view of the board: its keys while the focus is in the studio, or nowhere (a take disables the button that had it).
    if (target !== document.body && !root.current?.contains(target)) return;
    if (whole.current && (e.key === ' ' || e.key === 'r' || e.key === 'R' || e.key === 'Enter' || e.key === 'Escape')) {
      e.preventDefault();
      const w = whole.current;
      if (phase === 'count' || phase === 'cue') { cancelCount(); stopPlaying(); setPhase('idle'); whole.current = null; setWholeOn(false); return; }
      if (e.key === 'Escape') finishWhole(false);
      // The next line begins: marked where it is in the take, and the script moves on to it.
      else if (e.key === 'Enter') {
        if (mic && w.from + w.marks.length + 1 < w.to) {
          w.marks.push(+mic.position.toFixed(3));
          setAt(w.from + w.marks.length);
        }
      }
      else finishWhole(true);
      return;
    }
    if (e.key === ' ' || e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      if (phase === 'recording') finish(true, line); else if (phase === 'count') { cancelCount(); setPhase('idle'); } else if (phase === 'idle') settings.whole ? recordWhole() : void record();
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
    else if (e.key === 'PageUp') { e.preventDefault(); const s = sections[sections.indexOf(section) - 1]; if (s) openSection(s.from, s.to); }
    else if (e.key === 'PageDown') { e.preventDefault(); const s = sections[sections.indexOf(section) + 1]; if (s) openSection(s.from, s.to); }
    else if (e.key === 'n' || e.key === 'N') nextToRecord();
    else if (e.key === 'w' || e.key === 'W') setSettings({ ...settings, whole: !settings.whole });
    else if ((e.key === 'p' || e.key === 'P') && shown) playTake(shown);
    else if ((e.key === 'g' || e.key === 'G') && line.scratch) playGenerated();
    else if (e.key === 'l' || e.key === 'L') playInContext();
    else if (e.key === 's' || e.key === 'S') playSection();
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
  const state = lineState(line, recordings), next = sections[sections.indexOf(section) + 1];
  const sectionSeconds = sectionLines.reduce((n, l) => n + length(l), 0);

  return <section ref={root} className="record-studio" aria-label={tr('Recording studio')}>
    {doc ? <SceneStrip doc={doc} index={Math.max(0, sceneIndex)} statuses={sceneStatuses} onSelect={i => {
      // A scene without narration has no section: the next one that has.
      const s = sections.find(x => doc.scenes.findIndex(sc => lines[x.from].id.startsWith(`${sc.id}__`)) >= i);
      if (s) openSection(s.from, s.to);
    }} /> : <nav className="scene-strip" aria-label={tr('Sections')}>
      <div className="seq-shots scene-strip-chips studio-sections">
        {sections.map(s => <button key={s.from} type="button" className={`chip ${done(s.from, s.to) === s.to - s.from ? 'ready' : 'muted'}`} aria-pressed={s === section} disabled={busy} onClick={() => openSection(s.from, s.to)}>
          {s.group} <span className="mono">{done(s.from, s.to)}/{s.to - s.from}</span>
        </button>)}
      </div>
    </nav>}

    <div className="studio-body">

      <main className="studio-stage">
        <div className="studio-section-head">
          <h3>{section.group}</h3>
          <span className="mono">{tr('line {n} of {total}', { n: at - section.from + 1, total: sectionLines.length })} · {tr('{n} recorded', { n: done(section.from, section.to) })} · {sectionRoom ? tr('your reading about {s} · the scene has {room}', { s: clock(sectionSeconds), room: clock(sectionRoom) }) : tr('about {s}', { s: clock(sectionSeconds) })}</span>
        </div>
        <div className={`studio-read${scene && settings.picture ? ' with-picture' : ''}`}>
        <ol className="studio-page" aria-live="polite" style={{ '--size': settings.size } as React.CSSProperties}>
          {sectionLines.map((l, k) => {
            const i = section.from + k, st = lineState(l, recordings);
            return <li key={l.id} aria-current={i === at} className={`${st}${heard === l.id ? ' heard' : ''}`}>
              <button disabled={busy} onClick={() => go(i)} tabIndex={i === at ? -1 : 0}>
                <span className={i === at ? 'prompter-line' : 'page-line'}>{l.text}</span>
              </button>
            </li>;
          })}
          {next && <li className="studio-next" aria-hidden="true"><span>{tr('Next section')} · {next.group}</span></li>}
        </ol>
        {doc && scene && settings.picture && <StudioPicture doc={doc} scene={sceneIndex} current={line.id} clock={pictureTime} disabled={busy} onPick={id => go(lines.findIndex(l => l.id === id))}
          lines={sectionLines.map(l => { const t = takeInUse(recordings.lines[l.id], l.text); return { id: l.id, state: lineState(l, recordings), seconds: t ? kept(t) : l.scratch?.seconds ?? 0 }; })} />}
        </div>

        <div className="studio-transport">
          <button ref={recordButton} className={`booth-record${phase === 'recording' ? ' on' : ''}`} disabled={!mic || phase === 'cue'}
            onClick={() => phase === 'recording' ? (wholeOn ? finishWhole(true) : finish(true, line)) : phase === 'count' ? (cancelCount(), setPhase('idle'), whole.current = null, setWholeOn(false)) : settings.whole ? recordWhole() : void record()}
            aria-label={phase === 'recording' ? tr('Stop and keep the take') : settings.whole ? tr('Record the whole section') : tr('Record a take')}>
            {phase === 'recording' ? <Square className="glyph filled" /> : <i aria-hidden="true" />}
          </button>
          <div className="booth-status" role="status">
            <strong>{phase === 'count' ? tr('Starting in {n}…', { n: count }) : phase === 'cue' ? tr('Playing the line before…') : phase === 'recording' ? (wholeOn ? tr('Recording the whole section · line {n} of {total}', { n: at - section.from + 1, total: sectionLines.length }) : tr('Recording')) : settings.whole ? tr('Whole section · {n} lines in one take', { n: sectionLines.length }) : tr(STATE_LABEL[state])}</strong>
            <span className="mono"><span ref={clockEl} className="rec-clock" />{wholeOn && phase === 'recording' ? ` ${tr('Enter as each line begins')}` : ''}{splitting ? ` · ${tr('cutting the take into its lines…')}` : ''}{line.scratch ? ` ${tr('scratch read')} ${secs(line.scratch.seconds)}` : ''}{uploads ? ` · ${tr('saving the take…')}` : ''}</span>
          </div>
          <div className="studio-level">
            <div ref={meter} className="booth-meter" aria-hidden="true"><i className="rms" /><i className="peak" /><i className="hold" /></div>
            <div className="meter-scale mono" aria-hidden="true"><span>−60</span><span>−40</span><span>−20</span><span>0</span><span ref={db} className="meter-db" /></div>
          </div>
          <div className="actions">
            <div className="seg-btns take-mode" role="radiogroup" aria-label={tr('What a take reads')}
              title={tr('Whole section: every line in one take, Enter as each line begins; the take is cut into its lines, each a take of that line.')}>
              <button role="radio" aria-checked={!settings.whole} disabled={busy} onClick={() => setSettings({ ...settings, whole: false })}>{tr('Line by line')}</button>
              <button role="radio" aria-checked={settings.whole} disabled={busy} onClick={() => setSettings({ ...settings, whole: true })}>{tr('Whole section')}</button>
            </div>
            <button className="quiet" disabled={busy || at === 0} onClick={() => go(at - 1)}>{tr('Previous')}</button>
            <button className="quiet" disabled={busy || at + 1 >= lines.length} onClick={() => go(at + 1)}>{tr('Next')}</button>
            <button className="quiet" disabled={busy} onClick={nextToRecord}>{tr('Next to record')}</button>
            <button className="quiet" disabled={busy || (at === 0 && !inUse && !line.scratch)} onClick={playInContext}>{playing === 'context' ? tr('Stop') : tr('Play with the line before')}</button>
            <button className="quiet" disabled={busy} onClick={playSection}>{playing === 'section' ? tr('Stop') : tr('Play the section')}</button>
            <button className="quiet" disabled={busy || !sectionLines.some(l => l.scratch)} onClick={playSectionGenerated}
              title={tr('Every line of the section as the voice engine read it, the recorded ones too')}>{playing === 'section-generated' ? tr('Stop') : tr('Play the section generated')}</button>
          </div>
        </div>
        {micError && <p className="error" role="alert">{micError}</p>}
        {silent !== null && !micError && <p className="warn-text" role="status">{tr('Almost no sound comes from {input} (its loudest is {db} dB). Turn up its gain, check the microphone is plugged into it (a condenser microphone needs 48V phantom power on), or choose another input in the studio settings.', { input: mic?.label || tr('this input'), db: silent })}</p>}
        {note && <p className="warn-text">{note}</p>}
        {error && <p className="error" role="alert">{error}</p>}

        <div className="studio-strip" aria-label={tr('The section, line by line')}>
          {sectionLines.map((l, k) => {
            const i = section.from + k, t = takeInUse(recordings.lines[l.id], l.text);
            return <button key={l.id} disabled={busy} className={`strip-line ${lineState(l, recordings)}${i === at ? ' at' : ''}${heard === l.id ? ' heard' : ''}`}
              style={{ flexGrow: length(l) }} onClick={() => go(i)} title={l.text} aria-label={`${l.text} · ${tr(STATE_LABEL[lineState(l, recordings)])}`}>
              {t ? <MiniWave key={`${t.take}:${t.edited}`} load={() => asPlaced(l.id, t)} /> : <span className="strip-empty">{l.scratch ? tr('scratch') : tr('not recorded')}</span>}
              <span className="strip-time mono">{secs(length(l))}</span>
            </button>;
          })}
        </div>
      </main>

      <aside className="studio-takes" aria-label={tr('Takes of this line')}>
        <div className="studio-place">
          <div className="actions">
            <button className="go" disabled={!toPlace || placing || busy || uploads > 0} onClick={onPlace}>
              {placing ? progress ? progress.done >= progress.total ? tr('Syncing the scenes to your takes…') : tr('Placing {n} of {total}…', { n: progress.done + 1, total: progress.total }) : tr('Placing…') : tr('Place {n} in the voice-over', { n: toPlace })}
            </button>
            <button type="button" className="icon-btn studio-gear" popoverTarget="studio-settings" aria-label={tr('Studio settings')} title={tr('Studio settings')}><Settings className="glyph" /></button>
          </div>
          <span className="mono">{tr('{n} of {total} lines recorded', { n: recorded, total: lines.length })}</span>
          <div className="bar" aria-hidden="true"><i style={{ width: `${recorded / lines.length * 100}%` }} /></div>
        </div>
        {!!(roomOf(line) || line.scratch || inUse) && <dl className="pace-facts" aria-label={tr('Pace of this line')}>
          {roomOf(line) !== undefined && <><dt>{tr('Time in the scene')}</dt><dd className="mono">{secs(roomOf(line)!)}</dd></>}
          {line.scratch && <><dt>{tr('Generated read')}</dt><dd className="mono">{secs(line.scratch.seconds)} · {wpm(line.text, line.scratch.seconds)} {tr('wpm')}</dd></>}
          {inUse && <><dt>{tr('Your take')}</dt><dd className="mono">{secs(kept(inUse))} · {wpm(line.text, kept(inUse))} {tr('wpm')}{line.scratch ? ` · ${wpm(line.text, kept(inUse)) < wpm(line.text, line.scratch.seconds) ? tr('slower') : tr('faster')}` : ''}</dd></>}
          {!inUse && roomOf(line) !== undefined && <><dt>{tr('To fit')}</dt><dd className="mono">{wpm(line.text, roomOf(line)!)} {tr('wpm or faster')}</dd></>}
        </dl>}
        <div className="field-label">{tr('Takes of this line')}<span>{takes.length ? tr('{n} kept', { n: takes.length }) : ''}</span></div>
        {line.scratch && <ul className="take-list generated" aria-label={tr('The generated read, to compare')}>
          <li className={playing === 'generated' ? 'shown' : ''}>
            <button type="button" className="icon-btn" disabled={busy} aria-label={playing === 'generated' ? tr('Stop the generated read') : tr('Play the generated read')} onClick={playGenerated}>
              {playing === 'generated' ? <Square className="glyph filled" /> : <Play className="glyph filled" />}
            </button>
            <span><kbd>G</kbd> {tr('Generated')} · {readBy(line.scratch)} · <span className="mono">{secs(line.scratch.seconds)}</span></span>
          </li>
        </ul>}
        {!takes.length && !older.length && <p className="hint">{settings.whole ? tr('No takes yet. Press Space to read the whole section, Enter as each line begins, and Space again to stop: each line gets its own take.') : tr('No takes yet. Press Space to record this line; press it again to stop. Every take is kept.')}</p>}
        {!!takes.length && <ul className="take-list">
          {takes.map((t, i) => <TakeRow key={t.take} t={t} n={i + 1} room={roomOf(line)} on={t.take === inUse?.take} shown={t.take === shown?.take} playing={playing === `take:${t.take}`} disabled={busy}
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
      </aside>
    </div>

    <div id="studio-settings" popover="auto" role="group" aria-label={tr('Studio settings')} className="studio-settings">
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
      <div className="vfield"><span className="field-label">{tr('Script size')}</span>
        <div className="size-btns">
          <button className="icon-btn" aria-label={tr('Smaller script')} disabled={settings.size <= SIZES[0]} onClick={() => setSettings({ ...settings, size: SIZES[Math.max(0, SIZES.indexOf(settings.size) - 1)] ?? 1 })}><Minus className="glyph" /></button>
          <span className="mono">{Math.round(settings.size * 100)}%</span>
          <button className="icon-btn" aria-label={tr('Larger script')} disabled={settings.size >= SIZES.at(-1)!} onClick={() => setSettings({ ...settings, size: SIZES[Math.min(SIZES.length - 1, SIZES.indexOf(settings.size) + 1)] ?? 1 })}><Plus className="glyph" /></button>
        </div>
      </div>
      {doc && <label className="check"><input type="checkbox" checked={settings.picture} onChange={e => setSettings({ ...settings, picture: e.target.checked })} />{tr('Show the scene')}</label>}
      <label className="check"><input type="checkbox" checked={settings.noiseSuppression} disabled={busy} onChange={e => setSettings({ ...settings, noiseSuppression: e.target.checked })} />{tr('Reduce background noise')}</label>
      <p className="hint booth-keys"><kbd>Space</kbd> {tr('record / stop')} · <kbd>Enter</kbd> {tr('keep and read on without stopping; in a whole-section take, the next line begins')} · <kbd>Esc</kbd> {tr('drop the take')} · <kbd>↑</kbd><kbd>↓</kbd> {tr('lines')} · <kbd>PgUp</kbd><kbd>PgDn</kbd> {tr('sections')} · <kbd>N</kbd> {tr('next to record')} · <kbd>W</kbd> {tr('line by line / whole section')} · <kbd>P</kbd> {tr('play')} · <kbd>G</kbd> {tr('the generated read')} · <kbd>L</kbd> {tr('with the line before')} · <kbd>S</kbd> {tr('the section')} · <kbd>1</kbd>–<kbd>9</kbd> {tr('use a take')} · <kbd>Delete</kbd> {tr('put aside')}</p>
    </div>
  </section>;
}

interface RowProps {
  t: RecordedTake; n?: number; on?: boolean; /** The line's time in the scene, to say how the take sits against it. */ room?: number; shown: boolean; playing: boolean; disabled: boolean;
  onShow(): void; onPlay(): void; onUse?(): void; onAside?(): void; onKeep?(): void; onRestore?(): void;
}
function TakeRow({ t, n, room, on, shown, playing, disabled, onShow, onPlay, onUse, onAside, onKeep, onRestore }: RowProps) {
  return <li className={`${on ? 'on' : ''}${shown ? ' shown' : ''}`} onClick={onShow}>
    <button type="button" className="icon-btn" aria-label={`${playing ? tr('Stop') : tr('Play')} ${tr('take')} ${t.take + 1}`} onClick={e => { e.stopPropagation(); onShow(); onPlay(); }}>
      {playing ? <Square className="glyph filled" /> : <Play className="glyph filled" />}
    </button>
    <span>{n !== undefined && <kbd>{n}</kbd>} {tr('Take')} {t.take + 1} · <span className="mono">{secs(kept(t))}</span>{on ? ` · ${tr('in use')}` : ''}</span>
    {room !== undefined && Math.abs(kept(t) - room) > 0.05 && <span className={`take-flag ${kept(t) > room ? 'over' : 'under'}`} title={tr('Against its {room} in the scene', { room: secs(room) })}>{kept(t) > room ? '+' : '−'}{secs(Math.abs(kept(t) - room))}</span>}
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

/** Draws samples as a waveform across the canvas, the part between `from` and `to` seconds in the "on" colour. */
function drawWave(c: HTMLCanvasElement, raw: Raw, from = 0, to = Infinity) {
  const width = c.clientWidth * devicePixelRatio, height = c.clientHeight * devicePixelRatio;
  if (!width || !height) return;
  c.width = width; c.height = height;
  const g = c.getContext('2d')!, s = raw.samples, per = Math.max(1, Math.floor(s.length / width)), styles = getComputedStyle(c), seconds = s.length / raw.rate;
  const on = styles.getPropertyValue('--wave-on').trim(), off = styles.getPropertyValue('--wave-off').trim();
  g.clearRect(0, 0, width, height);
  for (let x = 0; x < width; x++) {
    let lo = 0, hi = 0;
    for (let i = x * per; i < Math.min(s.length, (x + 1) * per); i++) { if (s[i] < lo) lo = s[i]; if (s[i] > hi) hi = s[i]; }
    const t = x / width * seconds;
    g.fillStyle = t >= from && t <= to ? on : off;
    g.fillRect(x, (1 - hi) * height / 2, 1, Math.max(1, (hi - lo) * height / 2));
  }
}

/** A line's take in use as the strip shows it. */
function MiniWave({ load }: { load(): Promise<Raw> }) {
  const canvas = useRef<HTMLCanvasElement>(null), [raw, setRaw] = useState<Raw | null>(null);
  useEffect(() => { load().then(setRaw, () => undefined); }, []);
  useEffect(() => { if (canvas.current && raw) drawWave(canvas.current, raw); }, [raw]);
  return <canvas ref={canvas} className="strip-wave" aria-hidden="true" />;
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
  useEffect(() => { if (canvas.current && raw) drawWave(canvas.current, raw, trim[0], trim[1]); }, [raw, trim]);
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
