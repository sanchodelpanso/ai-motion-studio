import { tr } from '../i18n/index.ts';
import { openSetup, type SetupId } from './setup-api.ts';
import { Copy, Play, RefreshCw, Square } from 'lucide-react';
import { CLONED_VOICE, OLD_ENGINES, VOICE_ENGINE_NAMES, DEFAULT_ELEVEN, DEFAULT_VOICES, ELEVEN_SPEED, MAX_DELIVERY_CHARS, MIN_CLONE_SECONDS, PREVIEW_TEXT, QWEN_VOICES, SILERO_VOICES, VOICE_MODELS, XTTS_VOICES, engineOf, isClonedVoice, previewTextOf, sameVoice, type VoiceEngine } from '../voice/engines.ts';
import { ElevenVoiceSettings, approveCharacters, recordingBudget } from './ElevenVoice.tsx';
import VoiceSection from './VoiceSection.tsx';
import RecordStudio, { SpeakAs, type StudioLine, type VoiceTargetGroup } from './RecordStudio.tsx';
import { convertKey, takeInUse, type ConvertTo, type Recordings } from '../voice/recording.ts';
import { clipMatches, voiceTrackMatches } from './voice-timing.ts';
import { LEVEL_TITLE, NoiseSection, VERDICT_NAMES, noiseLevel, useNoise } from '../editor/NoiseSection.tsx';
import { useEffect, useMemo, useRef, useState } from 'react';
import { trackVersion, voiceApi, voiceUrl, type ElevenVoice, type SpokenClip, type StudioCatalog, type VoiceStatus } from '../voice/api.ts';
import { formatClips, formatTimecode, parseVoiceScript, speakable, wordsPerMinute, type VoiceClip, type VoiceScript } from '../voice/script.ts';
import { narrationClipId, narrationScript, narrationToCopy, voiceSource } from './narration.ts';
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
  onBoardRefresh(): void;
  active: boolean;
  selectedIndex: number;
  /** The Recording studio view, in place of the voice-over's, and opening or leaving it. */
  studio: boolean;
  onStudio(open: boolean): void;
}

/** `recorded`: with the microphone, the line has a take of its words to place. */
type Row = { clip: VoiceClip; spoken?: SpokenClip; stale: boolean; over: boolean; recorded: boolean };

export default function VoicePanel({ doc, status, statusError, onPatch, onRefresh, onSeek, onBoardRefresh, active, selectedIndex, studio, onStudio }: Props) {
  const saved = doc.voice ?? DEFAULTS;
  const engine = engineOf(saved);
  const engineStatus = status?.engines?.[engine] ?? status;
  const [delivery, setDelivery] = useState(saved.instructions ?? '');
  const [previewPending, setPreviewPending] = useState(false);
  const previewRequest = useRef<AbortController | null>(null);
  const saving = useRef<Promise<unknown>>(Promise.resolve());
  const [script, setScript] = useState(saved.script);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');
  const [playing, setPlaying] = useState<string | null>(null);
  const [speed, setSpeed] = useState(saved.speed);
  const mic = engine === 'mic';
  const [recordings, setRecordings] = useState<Recordings>({ lines: {} });
  /** The line the recording studio opens at, when opened from a section or for the next line to record; else the selected scene's. */
  const [booth, setBooth] = useState<number | null>(null);
  const openStudio = (at: number) => { setBooth(at); onStudio(true); };
  useEffect(() => { if (!studio) setBooth(null); }, [studio]);
  /** The account's ElevenLabs voices, for hearing the recordings in one. */
  const [elevenVoices, setElevenVoices] = useState<ElevenVoice[]>([]);
  const elevenReady = !!status?.engines?.elevenlabs?.ready;
  useEffect(() => { if (mic && elevenReady) voiceApi.elevenVoices().then(setElevenVoices, () => undefined); }, [mic, elevenReady]);
  useEffect(() => { if (mic) voiceApi.recordings(doc.id).then(setRecordings, e => setError((e as Error).message)); }, [mic, doc.id]);
  /** VoiceStudio's saved voices and engines, asked again when it opens or closes. */
  const [studioCatalog, setStudioCatalog] = useState<StudioCatalog | null>(null);
  const studioReady = !!status?.engines?.voicestudio?.ready;
  useEffect(() => { if (engine === 'voicestudio' && studioReady) voiceApi.studioVoices().then(setStudioCatalog, () => setStudioCatalog(null)); }, [engine, studioReady]);
  const studioName = (v: string) => v === 'default' ? tr('The engine\'s own voice') : studioCatalog?.voices.find(x => x.id === v)?.name ?? v;

  const sections = useRef<HTMLOListElement>(null);
  useEffect(() => {
    if (active) sections.current?.children[selectedIndex]?.scrollIntoView({ block: 'nearest' });
  }, [selectedIndex, active]);
  const file = useRef<HTMLInputElement>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const source = voiceSource(doc);

  useEffect(() => { if (!editing) setScript(saved.script); }, [saved.script, editing]);
  useEffect(() => setSpeed(saved.speed), [saved.speed]);
  useEffect(() => setDelivery(saved.instructions ?? ''), [saved.instructions, engine]);
  useEffect(() => { if (!previewPending) return; const timer = setInterval(onRefresh, 700); return () => clearInterval(timer); }, [previewPending, onRefresh]);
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
  const noise = useNoise(doc.id, manifest);
  const job = status?.job?.board === doc.id ? status.job : null;
  const last = status?.last?.board === doc.id ? status.last : null;
  const rows: Row[] = useMemo(() => (parsed.script?.clips ?? []).map(clip => {
    const spoken = job?.done.find(c => c.id === clip.id) ?? manifest?.clips.find(c => c.id === clip.id);
    const said = !!spoken && spoken.text === speakable(clip.text, { numbers: saved.numbers ?? true });
    // A recorded line is up to date when the voice-over plays its take in use, as that take is now.
    const use = mic ? takeInUse(recordings.lines[clip.id], clip.text) : undefined;
    const stale = mic ? !(said && spoken!.engine === 'mic' && !!use && spoken!.take === use.take && spoken!.recorded === use.edited && (spoken!.converted ?? '') === convertKey(saved.convert))
      : !said || !sameVoice(spoken!, saved) || ((source === 'narration' || saved.fit === undefined) && Math.abs(spoken!.speed - saved.speed * (clip.speed ?? 1)) > 0.001);
    return { clip, spoken, stale, recorded: !!use, over: !!spoken && clip.slot !== undefined && spoken.seconds > clip.slot + 0.05 };
  }), [parsed.script, manifest, job, saved.numbers, saved.voice, saved.speed, saved.fit, saved.engine, saved.instructions, saved.model, source, mic, recordings, convertKey(saved.convert)]);
  const staleIds = rows.filter(r => r.stale).map(r => r.clip.id);
  const toPlace = rows.filter(r => r.recorded && r.stale).map(r => r.clip.id);
  const boothLines = useMemo((): StudioLine[] => {
    const scenes = new Map(doc.scenes.map((sc, i) => [sc.id, `${pad2(i + 1)} · ${sc.title}`]));
    return rows.map(r => {
      // The voice engine's read: playing in the voice-over, or kept beside the recording placed over it.
      const read = r.spoken?.engine === 'mic' ? r.spoken.generated : r.spoken;
      return {
        id: r.clip.id, text: r.clip.text, group: (source === 'narration' && scenes.get(r.clip.id.split('__')[0])) || r.clip.title, placed: r.recorded && !r.stale,
        ...(read && read.text === speakable(r.clip.text, { numbers: saved.numbers ?? true }) && { scratch: read }),
      };
    });
  }, [rows, doc.scenes, source, saved.numbers]);
  const overCount = rows.filter(r => r.over && !r.stale).length;

  const save = (change: Partial<VoiceSettings>) => {
    const next = { ...saved, script, ...(engine === 'qwen' && { instructions: delivery.trim() }), ...change };
    if (next.fit !== undefined && next.fit < next.speed) next.fit = next.speed;
    const request = saving.current.catch(() => undefined).then(() => onPatch({ voice: next })).then(onRefresh);
    saving.current = request;
    request.catch(e => setError((e as Error).message));
    return request;
  };
  const saveScript = () => { setEditing(false); if (script !== saved.script) save({ script }); };

  /** Another engine, set as it was when last left for the microphone, or at its defaults. */
  const chooseEngine = (next: VoiceEngine) => {
    if (next === engine) return saving.current;
    const { voice, speed, fit, instructions, model, eleven } = saved;
    if (next === 'mic') return save({ engine: 'mic', voice: DEFAULT_VOICES.mic, speed: 1, fit: undefined, generated: { engine, voice, speed, fit, instructions, model, eleven } });
    const back = saved.generated?.engine === next ? saved.generated : undefined;
    // ElevenLabs and VoiceStudio each keep a model; the other's is not theirs to take.
    const own = (m?: string) => m && (next === 'elevenlabs') === m.startsWith('eleven_') ? m : undefined;
    return save({ engine: next, voice: back?.voice ?? DEFAULT_VOICES[next], speed: back?.speed ?? 1, fit: back?.fit, ...(back?.instructions !== undefined && { instructions: back.instructions }), generated: undefined,
      ...(next === 'elevenlabs' ? { model: own(back?.model) ?? own(saved.model) ?? VOICE_MODELS.elevenlabs, eleven: back?.eleven ?? saved.eleven ?? DEFAULT_ELEVEN }
        : next === 'voicestudio' ? { model: own(back?.model) ?? own(saved.model) ?? VOICE_MODELS.voicestudio } : {}) });
  };
  const ENGINE_LABEL: Record<VoiceEngine, string> = { kokoro: 'Kokoro', qwen: 'Qwen3-TTS', silero: 'Silero', xtts: 'XTTS-v2', voicestudio: 'VoxCPM2', elevenlabs: 'ElevenLabs', mic: tr('your voice') };
  const nameOf = (e: VoiceEngine, v: string) => e === 'elevenlabs' ? elevenVoices.find(x => x.id === v)?.name ?? tr('an ElevenLabs voice') : e === 'xtts' && v === CLONED_VOICE ? tr('your voice, cloned') : e === 'qwen' ? v.replace('_', ' ')
    : e === 'silero' ? SILERO_VOICES.find(x => x.id === v)?.name ?? v : e === 'kokoro' ? voiceLabel(v) : e === 'voicestudio' ? studioName(v) : v;
  /** The voices the recordings can be heard in: ElevenLabs' changes them in the cloud, the local ones through OpenVoice, which runs in XTTS-v2's environment. */
  const targets = useMemo((): VoiceTargetGroup[] => {
    const e = status?.engines;
    if (!mic || !e) return [];
    const local = (engine: VoiceEngine) => !!e.xtts?.ready && !!e[engine]?.ready, groups: VoiceTargetGroup[] = [];
    const g = saved.generated, before = g?.engine ?? 'kokoro';
    // The cloned voice is the narrator's own already: nothing to hear the takes in.
    if (g && !(before === 'xtts' && g.voice === CLONED_VOICE) && (before === 'elevenlabs' ? elevenReady : local(before))) groups.push({ label: tr('The voice before'), targets: [{ label: `${ENGINE_LABEL[before]} · ${nameOf(before, g.voice)}`, to: { engine: before, voice: g.voice, ...(before === 'elevenlabs' && g.eleven && { eleven: g.eleven }) } }] });
    if (elevenReady && elevenVoices.length) groups.push({ label: tr('ElevenLabs · closest to your reading'), targets: elevenVoices.map(v => ({ label: v.name, to: { engine: 'elevenlabs', voice: v.id } })) });
    if (local('kokoro')) groups.push({ label: tr('Kokoro · on this Mac'), targets: e.kokoro.voices.map(v => ({ label: `${voiceLabel(v)} · ${ACCENT[v.slice(0, 2)] ?? ''}`, to: { engine: 'kokoro', voice: v } })) });
    if (local('xtts')) groups.push({ label: tr('XTTS-v2 · on this Mac'), targets: XTTS_VOICES.map(v => ({ label: v.id, to: { engine: 'xtts', voice: v.id } })) });
    if (local('qwen')) groups.push({ label: tr('Qwen3-TTS · on this Mac'), targets: QWEN_VOICES.filter(v => v.language === 'English').map(v => ({ label: v.id.replace('_', ' '), to: { engine: 'qwen', voice: v.id } })) });
    if (local('silero')) groups.push({ label: tr('Silero · on this Mac'), targets: SILERO_VOICES.map(v => ({ label: `${v.name} · ${v.language}`, to: { engine: 'silero', voice: v.id } })) });
    return groups;
  }, [mic, status?.engines, saved.generated, elevenVoices, elevenReady]);
  const convertName = saved.convert ? nameOf(engineOf(saved.convert), saved.convert.voice ?? '') : '';
  const setConvert = (to?: ConvertTo) => { if (convertKey(to) !== convertKey(saved.convert)) void save({ convert: to }); };
  const recordWithMic = async () => {
    setError('');
    try { await chooseEngine('mic'); } catch { return; }
    openStudio(Math.max(0, rows.findIndex(r => !r.recorded)));
  };

  const setSource = (next: VoiceSource) => { if (next !== source) save({ source: next }); };
  // The scenes' narration as clip blocks, to time or word by hand from there.
  const fillFromNarration = () => {
    const text = formatClips(narrationScript(doc));
    if (saved.script.trim() && saved.script !== text && !window.confirm('Replace the script with the storyboard\'s narration?')) return;
    setScript(text);
    save({ script: text, source: 'script' });
  };

  /** ElevenLabs: the most characters speaking these clips can cost (cached sentences cost nothing), approved first. */
  const budgetFor = async (ids?: string[]): Promise<{ budget?: number } | null> => {
    if (mic) return saved.convert?.engine === 'elevenlabs' ? recordingBudget(doc, ids) : {};
    if (engine !== 'elevenlabs') return {};
    const chars = rows.filter(r => !ids || ids.includes(r.clip.id)).reduce((n, r) => n + speakable(r.clip.text, { numbers: saved.numbers ?? true }).length, 0);
    return await approveCharacters(chars) ? { budget: chars } : null;
  };
  const generate = async (only?: string[], newTake?: string[]) => {
    setError('');
    try {
      await saving.current;
      if (engine === 'qwen' && delivery.trim() !== (saved.instructions ?? '').trim()) await save({ instructions: delivery.trim() });
      if (source === 'script' && script !== saved.script) await save({ script });
      const budget = await budgetFor(only);
      if (!budget) return;
      await voiceApi.generate(doc.id, only, { ...budget, ...(newTake && { newTake }) });
      await onRefresh();
    } catch (e) { setError((e as Error).message); }
  };
  /** Recording: the lines not recorded spoken in the narrator's cloned voice; the recorded ones keep their takes. */
  const [cloning, setCloning] = useState(false);
  useEffect(() => { if (!job) setCloning(false); }, [!!job]);
  const fillCloned = async (ids: string[]) => {
    setError('');
    try { await saving.current; setCloning(true); await voiceApi.generate(doc.id, ids, { cloned: true }); await onRefresh(); } catch (e) { setCloning(false); setError((e as Error).message); }
  };
  // The cloned voice: enough takes to take it from, and the lines it could speak (not recorded, not in it already).
  const cloneSeconds = status?.clone?.seconds ?? 0, cloneReady = cloneSeconds >= MIN_CLONE_SECONDS;
  const toClone = boothLines.filter(l => !takeInUse(recordings.lines[l.id], l.text) && !(l.scratch && isClonedVoice(l.scratch))).map(l => l.id);
  const speakCloned = () => {
    if (!window.confirm(tr('Speak the {n} lines you have not recorded in your cloned voice? Their audio in the voice-over is replaced and the scenes are laid out again to the new lengths; the lines you recorded keep your takes.', { n: toClone.length }))) return;
    void fillCloned(toClone);
  };
  /** Recording: the voice standing in for the lines not recorded, the one before the microphone, and the lines whose words changed since it last spoke them. */
  const standIn = saved.generated ?? { engine: 'kokoro' as const, voice: DEFAULT_VOICES.kokoro, speed: 1 };
  const standInName = `${ENGINE_LABEL[engineOf(standIn)]} · ${nameOf(engineOf(standIn), standIn.voice)}`;
  const changedLines = mic ? rows.filter(r => !r.recorded && r.spoken?.text !== speakable(r.clip.text, { numbers: saved.numbers ?? true })).map(r => r.clip.id) : [];
  /** `texts`: words just saved, which `rows` (from the board before the save) do not have yet. */
  const speakStandIn = async (ids: string[], texts: Record<string, string> = {}) => {
    setError('');
    try {
      await saving.current;
      let budget = {};
      if (engineOf(standIn) === 'elevenlabs') {
        const chars = rows.filter(r => ids.includes(r.clip.id)).reduce((n, r) => n + speakable(texts[r.clip.id] ?? r.clip.text, { numbers: saved.numbers ?? true }).length, 0);
        if (!await approveCharacters(chars)) return;
        budget = { budget: chars };
      }
      await voiceApi.generate(doc.id, ids, { standIn: true, ...budget });
      await onRefresh();
    } catch (e) { setError((e as Error).message); }
  };
  /** One narration part, with its words as just saved, spoken again alone in the board's voice (a recorded part is placed from its take instead). `fresh`: its words did not change, so this is a new reading, not the old audio. */
  const speakPart = async (scene: string, part: string, text: string, fresh: boolean) => {
    const id = narrationClipId(scene, part);
    if (mic) return speakStandIn([id], { [id]: text });
    setError('');
    await saving.current;
    const chars = speakable(text, { numbers: saved.numbers ?? true }).length;
    if (engine === 'elevenlabs' && !await approveCharacters(chars)) return;
    await voiceApi.generate(doc.id, [id], { ...(engine === 'elevenlabs' && { budget: chars }), ...(fresh && { newTake: [id] }) });
    await onRefresh();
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
    audio.current?.pause(); audio.current = null;
    if (playing === spoken.id) { setPlaying(null); return; }
    const a = new Audio(voiceUrl(doc.id, spoken.file, manifest?.built));
    a.onended = () => { if (audio.current === a) setPlaying(null); };
    a.play().catch(e => setError((e as Error).message));
    audio.current = a;
    setPlaying(spoken.id);
  };

  const playSection = (id: string, start: number, end: number) => {
    audio.current?.pause(); audio.current = null;
    const key = `section:${id}`;
    if (playing === key) { setPlaying(null); return; }
    if (!manifest?.track) return;
    const a = new Audio(voiceUrl(doc.id, manifest.track, trackVersion(manifest)));
    const done = () => { a.pause(); if (audio.current === a) setPlaying(null); };
    a.onloadedmetadata = () => { if (audio.current !== a) return; a.currentTime = start; a.play().catch(e => { done(); setError((e as Error).message); }); };
    a.onplay = () => {
      const check = () => { if (a.paused) return; if (a.currentTime >= end) done(); else requestAnimationFrame(check); };
      requestAnimationFrame(check);
    };
    a.onended = done;
    a.onerror = () => { done(); setError('Could not load section audio. Generate it again.'); };
    audio.current = a; setPlaying(key);
  };
  useEffect(() => {
    audio.current?.pause(); audio.current = null; setPlaying(null);
  }, [active, manifest?.built, doc.review?.revision, saved.voice, saved.speed, saved.fit, saved.engine, saved.instructions, source]);

  const preview = async () => {
    if (previewPending) {
      previewRequest.current?.abort(); previewRequest.current = null; setPreviewPending(false);
      await voiceApi.cancelPreview().catch(e => setError((e as Error).message)); await onRefresh(); return;
    }
    audio.current?.pause(); audio.current = null;
    if (playing === 'preview') { setPlaying(null); return; }
    setPlaying(null); setError(''); setPreviewPending(true);
    const controller = new AbortController(); previewRequest.current = controller;
    try {
      await saving.current;
      const result = await voiceApi.preview({ engine, voice: saved.voice, speed, instructions: delivery, ...(engine === 'voicestudio' && { model: saved.model }) }, controller.signal);
      if (controller.signal.aborted) return;
      const a = new Audio(result.url); audio.current = a;
      a.onended = () => { if (audio.current === a) setPlaying(null); };
      a.onerror = () => { if (audio.current === a) { setPlaying(null); setError('Could not play this voice preview. Try again.'); } };
      await a.play();
      if (!controller.signal.aborted) setPlaying('preview'); else a.pause();
    } catch (e) {
      if (!controller.signal.aborted) setError((e as Error).message);
    } finally {
      if (previewRequest.current === controller) { previewRequest.current = null; setPreviewPending(false); }
      await onRefresh();
    }
  };
  useEffect(() => {
    if (!active && previewRequest.current) {
      previewRequest.current.abort(); previewRequest.current = null; setPreviewPending(false);
      voiceApi.cancelPreview().then(onRefresh).catch(() => undefined);
    }
    return () => { if (previewRequest.current) { previewRequest.current.abort(); previewRequest.current = null; voiceApi.cancelPreview().catch(() => undefined); } };
  }, [active]);
  const voices = engine === 'qwen' ? QWEN_VOICES.map(v => v.id) : engine === 'silero' ? SILERO_VOICES.map(v => v.id) : engine === 'xtts' ? XTTS_VOICES.map(v => v.id) : engineStatus?.voices.length ? engineStatus.voices : [saved.voice];
  const groups = engine === 'qwen'
    ? [{ label: tr('Native English voices'), voices: QWEN_VOICES.filter(v => v.language === 'English').map(v => v.id) }, { label: tr('More voices · also speak English'), voices: QWEN_VOICES.filter(v => v.language !== 'English').map(v => v.id) }]
    : engine === 'silero'
      ? [
          { label: tr('Ukrainian voices'), voices: SILERO_VOICES.filter(v => v.language === 'Ukrainian').map(v => v.id) },
          { label: tr('English voices'), voices: SILERO_VOICES.filter(v => v.language === 'English').map(v => v.id) },
        ].filter(g => g.voices.length)
      : engine === 'xtts'
        ? [{ label: tr('Cloned from your recorded takes'), voices: [CLONED_VOICE] }, { label: tr('Built-in voices · speak Russian and English'), voices: XTTS_VOICES.map(v => v.id) }]
      : engine === 'voicestudio'
        // The board's voice stays listed while VoiceStudio is closed, or after its profile was deleted there.
        ? [{ label: tr('Saved voice profiles'), voices: [...new Set([...(studioCatalog?.voices.map(v => v.id) ?? []), ...(saved.voice !== 'default' ? [saved.voice] : [])])] }, { label: tr('No profile'), voices: ['default'] }].filter(g => g.voices.length)
      : Object.entries(ACCENT).map(([prefix, label]) => ({ label, voices: voices.filter(v => v.startsWith(`${prefix}_`)) })).filter(g => g.voices.length);
  const voiceName = (v: string) => engine === 'qwen' ? v.replace('_', ' ') : engine === 'silero' ? (SILERO_VOICES.find(s => s.id === v)?.name ?? v) : engine === 'xtts' ? (v === CLONED_VOICE ? tr('Your voice') : v) : engine === 'voicestudio' ? studioName(v) : voiceLabel(v);
  const selectedVoice = engine === 'qwen' ? QWEN_VOICES.find(v => v.id === saved.voice) : engine === 'silero' ? SILERO_VOICES.find(v => v.id === saved.voice) : engine === 'xtts' ? XTTS_VOICES.find(v => v.id === saved.voice) : null;
  const busy = !!status?.job || previewPending;
  const s = parsed.script;

  if (studio) {
    // Opened on the selected scene: its first line still to record, or its first.
    const own = (i: number) => boothLines[i]?.id.startsWith(`${doc.scenes[selectedIndex]?.id}__`);
    const first = boothLines.findIndex((l, i) => own(i) && !takeInUse(recordings.lines[l.id], l.text));
    const start = booth ?? Math.max(0, first >= 0 ? first : boothLines.findIndex((_, i) => own(i)));
    return <div className="voice-studio">
      {!mic ? <div className="record-entry studio-entry">
        <button className="go" disabled={busy || !rows.length} onClick={recordWithMic}><i className="rec-dot" aria-hidden="true" />{tr('Record with your microphone')}</button>
        <span className="hint">{tr('Read the narration yourself, line by line or a section at a time, in as many takes as each line needs. Lines you have not recorded keep the {engine} voice until you do.', { engine: ENGINE_LABEL[engine] })}</span>
      </div> : boothLines.length ? <RecordStudio board={doc.id} doc={doc} lines={boothLines} start={start} recordings={recordings} onRecordings={setRecordings}
        toPlace={toPlace.length} placing={!!job && !cloning} progress={job ? { done: job.done.length, total: job.total } : undefined} onPlace={() => generate(toPlace)} />
        : <p className="hint">{tr('There is no narration to read yet.')}</p>}
      {error && <p className="error" role="alert">{error}</p>}
    </div>;
  }

  return (
    <section aria-labelledby="vo-h">
      <h2 className="visually-hidden" id="vo-h">{tr('Voice-over')}</h2>
      <div className="voice">
        <div>
          <div className="seg-btns source" role="radiogroup" aria-label={tr('What is spoken')}>
            <button role="radio" aria-checked={source === 'narration'} disabled={busy} onClick={() => setSource('narration')}>{tr('The storyboard\'s narration')}</button>
            <button role="radio" aria-checked={source === 'script'} disabled={busy} onClick={() => setSource('script')}>{tr('A script')}</button>
          </div>
          {source === 'narration' ? <>
          <div className="narr-head">
            <div className="field-label">{tr('Narration')}<span>{s ? `${s.clips.length} clips · ${FORMAT[s.format]} · ${formatTimecode(doc.duration)}` : tr('No scene has narration yet')}</span></div>
            {!!s && <CopyNarration doc={doc} index={selectedIndex} />}
          </div>
          <ol ref={sections} className="narr-edit">
            {doc.scenes.map((scene, i) => {
              const playable = !!manifest?.track && scene.voiceTiming?.signature === JSON.stringify(scene.narration) && scene.narration.every(n => {
                if ('pause' in n) return true;
                const clip = manifest.clips.find(c => c.id === narrationClipId(scene.id, n.id));
                const planned = rows.find(r => r.clip.id === clip?.id)?.clip;
                return clipMatches(doc, scene, n.id, clip) && planned && Math.abs(planned.start - clip!.start) < 0.002;
              });
              return <VoiceSection key={scene.id} doc={doc} scene={scene} index={i} busy={busy} ready={!!engineStatus?.ready}
                playable={playable} playing={playing === `section:${scene.id}`} onPlay={() => playSection(scene.id, scene.start, scene.end)}
                onGenerate={async () => {
                  await saving.current;
                  const budget = await budgetFor(scene.narration.filter(n => 'say' in n).map(n => narrationClipId(scene.id, n.id)));
                  if (!budget) return;
                  await voiceApi.generateSection(doc.id, scene.id, budget); await onRefresh();
                }}
                onRefresh={onBoardRefresh} onSeek={() => onSeek(scene.start)}
                onSpeakPart={(part, text, fresh) => speakPart(scene.id, part, text, fresh)}
                {...(mic && {
                  onRecord: () => openStudio(Math.max(0, rows.findIndex(r => r.clip.id.startsWith(`${scene.id}__`)))),
                  standIn: standInName, changed: changedLines.filter(id => id.startsWith(`${scene.id}__`)).length,
                  // The parts just edited, and those changed before: the server keeps the ones with a take of their words.
                  onSpeakChanged: (parts: string[]) => speakStandIn([...new Set([...changedLines.filter(id => id.startsWith(`${scene.id}__`)), ...parts.map(p => narrationClipId(scene.id, p))])]),
                })} />;
            })}
          </ol>
          <div className="actions" style={{ marginTop: 8 }}>
            <button className="quiet" onClick={fillFromNarration} disabled={busy || !s}>{tr('Copy into a script…')}</button>
            <span className="hint">{tr('One recording per spoken part. Scene lengths follow measured audio, with short breaths and the visual pauses you set.')}</span>
          </div>
          </> : <>
          <div className="field-label">{tr('Script')}<span>{s ? `${s.clips.length} clips · ${FORMAT[s.format]}${s.runtime !== undefined ? ` · ${formatTimecode(s.runtime)}` : ''}` : tr('Clip blocks or a timestamped narration script')}</span></div>
          <textarea className="script" value={script} spellCheck={false} aria-label={tr('Voice-over script')} disabled={busy}
            onChange={e => setScript(e.target.value)} onFocus={() => setEditing(true)} onBlur={saveScript}
            placeholder={tr('--- CLIP 01 · Cold open · starts at 00:00.0 ---\nEvery photo on your phone is made of tiny dots of color. …\n\nor a timestamped script:\n\nSCENE 01 · COLD OPEN   00:00.0 – 00:16.0\n  00:00.0  Every photo on your phone is made of tiny dots of color.\n  00:04.8  Zoom in far enough, and each dot is just a number.')} />
          <div className="actions" style={{ marginTop: 8 }}>
            <button className="quiet" onClick={() => file.current?.click()} disabled={busy}>{tr('Load script file…')}</button>
            <button className="quiet" onClick={fillFromNarration} disabled={busy || !narrationScript(doc).clips.length}>{tr('Fill from the narration')}</button>
            <input ref={file} type="file" accept=".txt,text/plain" hidden onChange={e => { const f = e.target.files?.[0]; if (f) loadFile(f); e.target.value = ''; }} />
            {parsed.error ? <p className="error">{parsed.error}</p> : <span className="hint">{tr('Each clip starts at its time in the edit; its slot runs until the next one.')}</span>}
          </div>
          </>}
        </div>

        <div className="voice-side">
          <label className="vfield">
            <span className="field-label">{tr('Voice engine')}</span>
            <select aria-label={tr('Voice engine')} value={engine} disabled={busy} onChange={e => { void chooseEngine(e.target.value as VoiceEngine); }}>
              {/* VoxCPM2 is the one local engine; a board still on an older one keeps it listed until it is changed. */}
              {OLD_ENGINES.includes(engine) && <option value={engine}>{tr('{name} · no longer installed', { name: VOICE_ENGINE_NAMES[engine] })}</option>}
              <option value="voicestudio">{tr('VoxCPM2 · your saved and cloned voices')}</option>
              <option value="elevenlabs">{tr('ElevenLabs · production voice')}</option>
              <option value="mic">{tr('Your voice · recorded with a microphone')}</option>
            </select>
          </label>
          {!mic && <div className="record-entry">
            <button className="quiet" disabled={busy || !rows.length} onClick={recordWithMic}><i className="rec-dot" aria-hidden="true" />{tr('Record with your microphone')}</button>
            <span className="hint">{tr('Read the narration yourself, line by line, in as many takes as each line needs. Lines you have not recorded keep this voice.')}</span>
          </div>}
          {mic ? <div className="vfield">
            <span className="field-label">{tr('Recordings')}<span>{tr('{n} of {total} lines recorded', { n: rows.filter(r => r.recorded).length, total: rows.length })}</span></span>
            <p className="hint">{tr('Read each line into your microphone in the recording studio, section by section, as many takes as it needs, and pick the best. Lines not recorded yet keep the audio they have, so a generated voice can stand in until you replace it.')}</p>
            {saved.generated && <p className="hint">{tr('To go back to {engine}, choose it above: its settings were kept.', { engine: ENGINE_LABEL[engineOf(saved.generated)] })}</p>}
            <label className="vfield">
              <span className="field-label">{tr('Hear your recordings as')}<span>{tr('speech to speech')}</span></span>
              <SpeakAs value={saved.convert} groups={targets} disabled={busy} onChange={setConvert} />
            </label>
            <p className="hint">{saved.convert
              ? tr('Your takes are placed in {voice}\'s voice with your reading kept: its pace, pauses, emphasis and feeling.', { voice: convertName })
              : tr('Keep your own voice, or choose one to hear your takes in: your reading is kept (pace, pauses, emphasis, feeling) and only the voice changes.')}</p>
            {!status?.engines?.xtts?.ready && <p className="hint">{tr('To use a voice on this Mac, install XTTS-v2 (npm run voice:setup:xtts): OpenVoice converts in its environment.')}</p>}
            <div className="vfield">
              <span className="field-label">{tr('Your cloned voice')}<span>{tr('{s} s of takes', { s: cloneSeconds.toFixed(0) })}</span></span>
              {cloneReady ? <>
                <button className="quiet" disabled={busy || !toClone.length} onClick={speakCloned}
                  title={tr('The lines you have not recorded, spoken in your voice cloned from your takes; the recorded lines keep your takes')}>
                  {cloning && job ? tr('Speaking in your voice {n} of {total}…', { n: Math.min(job.total, job.done.length + 1), total: job.total }) : tr('Speak {n} not recorded in your cloned voice', { n: toClone.length })}
                </button>
                <p className="hint">{tr('XTTS-v2 speaks in your voice, taken from your takes. More takes make it closer.')}</p>
              </> : <p className="hint">{tr('Record {min} s of takes or more ({s} s so far) to have the lines you have not recorded spoken in your voice, cloned from them.', { min: MIN_CLONE_SECONDS, s: cloneSeconds.toFixed(0) })}</p>}
            </div>
          </div> : engine === 'elevenlabs' ? <ElevenVoiceSettings saved={saved} busy={busy} onSave={save} onError={setError} /> : <>
          <label className="vfield">
            <span className="field-label">{tr('Voice')}</span>
            <select aria-label={tr('Narrator voice')} value={saved.voice} onChange={e => save({ voice: e.target.value })} disabled={busy}>
              {groups.map(g => <optgroup key={g.label} label={g.label}>{g.voices.map(v => <option key={v} value={v}>{voiceName(v)}</option>)}</optgroup>)}
            </select>
          </label>
          {selectedVoice && <p className="hint">{selectedVoice.description}{tr('. Native language:')} {selectedVoice.language}</p>}
          {engine === 'voicestudio' && <>
            <p className={studioReady ? 'hint' : 'warn-text'}>{studioReady
              ? tr('Spoken by VoxCPM2 on this computer, in a voice profile saved in tools/voice/profiles: a clip of the voice, listed in profiles.json.')
              : `${engineStatus?.problems[0]?.message ?? tr('The VoxCPM2 voice is not installed: npm run voice:setup.')}`}</p>
          </>}
          {engine === 'xtts' && saved.voice === CLONED_VOICE && <p className={(status?.clone?.seconds ?? 0) < MIN_CLONE_SECONDS ? 'warn-text' : 'hint'}>
            {(status?.clone?.seconds ?? 0) < MIN_CLONE_SECONDS
              ? tr('Your voice is taken from the takes you record in the recording studio: {s} s so far, and it needs at least {min} s (a minute or more sounds closer). Choose “Your voice · recorded with a microphone”, record a few lines, then come back.', { s: (status?.clone?.seconds ?? 0).toFixed(0), min: MIN_CLONE_SECONDS })
              : tr('Spoken in your voice, taken from {n} of your recorded takes ({s} s, this board\'s first). More takes make it closer; lines spoken before keep the voice they were spoken in.', { n: status!.clone!.takes, s: status!.clone!.seconds.toFixed(0) })}
          </p>}
          <div className="voice-audition">
            <button className="quiet" disabled={!previewPending && (busy || !engineStatus?.ready)} onClick={preview}>
              {previewPending ? tr('Cancel voice preview') : playing === 'preview' ? tr('Stop voice preview') : `Preview ${voiceName(saved.voice)}`}
            </button>
            <p className="hint" role={previewPending ? 'status' : undefined}>{previewPending ? tr('Preparing a short voice sample… The first preview may take a little longer.') : previewTextOf(saved)}</p>
          </div>
          {engine === 'qwen' && <label className="vfield">
            <span className="field-label">{tr('Delivery instructions')}</span>
            <textarea aria-label={tr('Delivery instructions')} rows={3} maxLength={MAX_DELIVERY_CHARS} disabled={busy} value={delivery}
              onChange={e => setDelivery(e.target.value)} onBlur={() => delivery !== (saved.instructions ?? '') && save({ instructions: delivery.trim() })}
              placeholder={tr('Warm, conversational explainer. Build curiosity and sound quietly surprised at reveals.')} />
            <span className="hint">{tr('Directions for how to speak, not words to read aloud. Applied to previews and newly generated narration.')}</span>
          </label>}
          </>}
          {!mic && <label className="vfield">
            <span className="field-label">{engine === 'qwen' ? tr('Playback pace') : tr('Speed')}<span>{speed.toFixed(2)}× · {engine === 'qwen' ? tr('pitch preserved') : `about ${Math.round(180 * speed)} words a minute`}</span></span>
            <input type="range" min={0.7} max={engine === 'elevenlabs' ? ELEVEN_SPEED.max : 1.3} step={0.05} value={speed} disabled={busy} aria-label={tr('Speaking speed')}
              onChange={e => setSpeed(Number(e.target.value))} onPointerUp={() => speed !== saved.speed && save({ speed })} onKeyUp={() => speed !== saved.speed && save({ speed })} />
          </label>}
          {source === 'script' && engine === 'kokoro' && <label className="check">
            <input type="checkbox" checked={saved.fit !== undefined} disabled={busy} onChange={e => save({ fit: e.target.checked ? Math.max(saved.speed, Math.min(2, +(saved.speed + 0.15).toFixed(2))) : undefined })} />
            {tr('Speed up a clip that overruns its slot, to at most')}
            <input type="number" className="num" min={saved.speed} max={2} step={0.05} value={saved.fit ?? +(saved.speed + 0.15).toFixed(2)} disabled={busy || saved.fit === undefined}
              onChange={e => { const v = Number(e.target.value); if (v >= saved.speed && v <= 2) save({ fit: v }); }} aria-label={tr('Fastest retake speed')} />×
          </label>}
          {!mic && <label className="check">
            <input type="checkbox" checked={saved.numbers ?? true} disabled={busy} onChange={e => save({ numbers: e.target.checked })} />
            {tr('Read 1016 as “one thousand sixteen”, not as a year')}
          </label>}
          {!mic && <label className="check" title={tr('Noise heard in the pauses is taken out of each clip as soon as it is spoken; the clip is kept as it was spoken')}>
            <input type="checkbox" checked={saved.clean ?? false} disabled={busy} onChange={e => save({ clean: e.target.checked || undefined })} />
            {tr('Clean the noise out of new audio')}
          </label>}

          <div className="actions">
            {job
              ? <button className="go stop" onClick={stop}>{tr('Stop')}</button>
              : mic ? <>
                <button className="go" onClick={() => openStudio(Math.max(0, rows.findIndex(r => !r.recorded)))} disabled={!rows.length}>{tr('Open the recording studio')}</button>
                {!!toPlace.length && <button className="quiet" onClick={() => generate(toPlace)} disabled={busy}>{tr('Place {n} recorded lines', { n: toPlace.length })}</button>}
                {!!changedLines.length && <button className="quiet" onClick={() => speakStandIn(changedLines)} disabled={busy}
                  title={tr('Lines whose words changed and have no take of yours: spoken in {voice} until you record them', { voice: standInName })}>
                  {tr('Speak {n} changed lines in {voice}', { n: changedLines.length, voice: standInName })}</button>}
              </>
              : <button className="go" onClick={() => generate()} disabled={busy || !engineStatus?.ready || !s}>{manifest?.clips.length ? tr('Generate all again') : tr('Generate voice-over')}</button>}
            {!job && !mic && !!manifest?.clips.length && staleIds.length > 0 && staleIds.length < rows.length && (
              <button className="quiet" onClick={() => generate(staleIds)} disabled={busy || !engineStatus?.ready}>{tr('Speak')} {staleIds.length} {tr('changed clip')}{staleIds.length === 1 ? '' : 's'}</button>
            )}
          </div>
          {job && (
            <div className="progress" role="status">
              <div className="bar"><i style={{ width: `${job.done.length / job.total * 100}%` }} /></div>
              <span className="hint">{job.kind === 'noise' ? tr('Cleaning clip') : mic ? tr('Placing line') : tr('Speaking clip')} {Math.min(job.total, job.done.length + 1)} {tr('of')} {job.total}{job.done.length === job.total ? tr(' · building the track') : ''}</span>
            </div>
          )}
          {status?.job && !job && <p className="hint">{status.job.kind === 'preview' ? tr('A voice preview is being generated.') : `The voice-over for “${status.job.board}” is being spoken.`}</p>}
          {engineStatus && !engineStatus.ready && engineStatus.problems.map(p => <p key={p.message} className="error">{p.message}
            {p.install ? <> <button type="button" className="btn compact" onClick={() => openSetup(p.install as SetupId)}>{tr('Install…')}</button></>
              : p.fix && <> {tr('Run')} <code>{p.fix}</code>.</>}</p>)}
          {statusError && <p className="error">{statusError}</p>}
          {error && <p className="error">{error}</p>}
          {last?.error && !job && <p className="error">{last.error}</p>}
          {manifest?.track && !job && (
            <div className="track-out">
              <audio controls preload="none" onPlay={e => { if (audio.current !== e.currentTarget) audio.current?.pause(); audio.current = e.currentTarget; setPlaying('track'); }} src={voiceUrl(doc.id, manifest.track, trackVersion(manifest))} aria-label={tr('The whole voice-over')} />
              <a href={voiceUrl(doc.id, manifest.track, trackVersion(manifest))} download={`${doc.id}-voice-over.wav`}>{tr('Download WAV')}</a>
            </div>
          )}
          <NoiseSection board={doc.id} voice={manifest} noise={noise} list={false} disabled={!!job} />
          {manifest?.track && !job && !voiceTrackMatches(doc, manifest) && <p className="hint">{tr('The full track is out of date or incomplete. Generate the changed sections before previewing or exporting with narration.')}</p>}
          {!!overCount && <p className="warn-text">{overCount} {tr('clip')}{overCount === 1 ? tr(' runs') : tr('s run')} {tr('into the next one. Regenerate the narration to update its timing, or adjust the script slots.')}</p>}
        </div>
      </div>

      {!!rows.length && (
        <table className="clips">
          <thead><tr><th></th><th>{tr('Clip')}</th><th>{tr('Starts')}</th><th>{tr('Scene')}</th><th className="fitcol">{tr('Spoken / slot')}</th><th>{tr('Pace')}</th><th>{tr('Noise')}</th><th></th></tr></thead>
          <tbody>
            {rows.map(({ clip, spoken, stale, over, recorded }) => {
              const slot = clip.slot ?? spoken?.seconds ?? 1;
              return (
                <tr key={clip.id} className={`${over ? 'over' : ''}${stale ? ' stale' : ''}`}>
                  <td>{spoken && <button className="icon-btn" aria-label={playing === clip.id ? `Stop clip ${clip.id}` : `Play clip ${clip.id}`} onClick={() => play(spoken)}>{playing === clip.id ? <Square className="glyph filled" /> : <Play className="glyph filled" />}</button>}</td>
                  <td className="mono">{clip.id}</td>
                  <td><button className="tc-btn" onClick={() => onSeek(clip.start)} title={tr('Go to this moment')}>{formatTimecode(clip.start)}</button></td>
                  <td className="title" title={clip.text}>{clip.title}</td>
                  <td className="fitcol">
                    <div className="fit" aria-hidden="true"><i style={{ width: `${Math.min(100, (spoken?.seconds ?? 0) / slot * 100)}%` }} /></div>
                    <span className="mono">{spoken ? `${spoken.seconds.toFixed(1)}` : '—'} / {clip.slot?.toFixed(1) ?? '?'} s</span>
                  </td>
                  <td className="mono">{spoken ? `${wordsPerMinute(clip.text, spoken.seconds)} wpm${spoken.speed !== saved.speed ? ` · ${spoken.speed}×` : ''}` : ''}</td>
                  <td className={`mono noise-${noise.byId.get(clip.id)?.verdict ?? 'clean'}`} title={LEVEL_TITLE()}>{(n => !n || !spoken ? '' : n.cleaned ? `${noiseLevel(n.level)} · ${tr('cleaned')}` : n.verdict === 'clean' ? tr(VERDICT_NAMES.clean) : noiseLevel(n.level))(noise.byId.get(clip.id))}</td>
                  <td className="state">{stale ? (mic ? (recorded ? tr('to place') : spoken?.engine === 'mic' ? tr('changed') : spoken ? tr('generated voice') : tr('not recorded')) : spoken ? tr('changed') : tr('not spoken')) : over ? `+${(spoken!.seconds - clip.slot!).toFixed(1)} s` : ''}
                    {!job && !mic && spoken && <button className="icon-btn" aria-label={`Speak clip ${clip.id} again`} title={engine === 'elevenlabs' ? tr('Speak again as a new take; earlier takes are kept') : tr('Speak again')} disabled={busy || !engineStatus?.ready} onClick={() => engine === 'elevenlabs' ? generate([clip.id], [clip.id]) : generate([clip.id])}><RefreshCw className="glyph" /></button>}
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

/**
 * Copies the narration of the selected scene, its chapter or the whole video, to paste into a voice tool: the
 * sentences as written, each pause as `<break time="…s" />`.
 */
function CopyNarration({ doc, index }: { doc: StoryboardDoc; index: number }) {
  const [copied, setCopied] = useState('');
  const scene = doc.scenes[index], chapter = doc.chapters.find(c => c.id === scene?.chapter), n = doc.chapters.indexOf(chapter!) + 1;
  const copy = async (label: string, scenes: StoryboardDoc['scenes']) => {
    const text = narrationToCopy(scenes);
    document.getElementById('narration-copy')?.hidePopover();
    try { await navigator.clipboard.writeText(text); setCopied(label); } catch { window.prompt(tr('Copy'), text); }
    setTimeout(() => setCopied(c => c === label ? '' : c), 2000);
  };
  const choices = [
    ...(scene ? [{ label: tr('Scene {n} · {title}', { n: pad2(index + 1), title: scene.title }), scenes: [scene] }] : []),
    ...(chapter ? [{ label: tr('Chapter {n} · {title}', { n, title: chapter.name }), scenes: doc.scenes.filter(s => s.chapter === chapter.id) }] : []),
    { label: tr('Whole video'), scenes: doc.scenes },
  ];
  return <>
    <button type="button" className="quiet narr-copy" popoverTarget="narration-copy" aria-label={tr('Copy narration')}>
      <Copy className="glyph" />{copied ? tr('Copied: {what}', { what: copied }) : tr('Copy')}
    </button>
    <div id="narration-copy" popover="auto" role="menu" aria-label={tr('Copy narration of')} className="narr-copy-menu">
      {choices.map(c => <button key={c.label} type="button" role="menuitem" onClick={() => copy(c.label, c.scenes)}>
        <span>{c.label}</span><span className="mono">{c.scenes.reduce((k, s) => k + s.narration.filter(x => !('pause' in x)).length, 0)} {tr('sentences')}</span>
      </button>)}
      <p className="hint">{tr('Pauses are copied as <break time="1.2s" />.')}</p>
    </div>
  </>;
}
