/** Shared by the editor, generator, cache, and stale-audio checks. */
/**
 * Kokoro, Qwen, Silero and XTTS run locally and are for drafting; ElevenLabs voices the final video (ED-16). `mic` is
 * the narrator's own voice: each line recorded in the Voice tab and placed in the voice-over as its clip. `voicestudio`
 * is the VoiceStudio app on this computer, speaking in one of its saved voice profiles (tools/voice-voicestudio.ts).
 */
export type VoiceEngine = 'kokoro' | 'qwen' | 'silero' | 'xtts' | 'voicestudio' | 'elevenlabs' | 'mic';
export const VOICE_ENGINES: VoiceEngine[] = ['kokoro', 'qwen', 'silero', 'xtts', 'voicestudio', 'elevenlabs', 'mic'];
/** The engines that speak text themselves: a dub has no recordings of its own to place. */
export const SPEAKING_ENGINES = VOICE_ENGINES.filter(e => e !== 'mic');
/** Engines boards and clips may still name, no longer installed: VoxCPM2 ('voicestudio', run in tools/voice) replaced them. */
export const OLD_ENGINES: VoiceEngine[] = ['kokoro', 'qwen', 'silero', 'xtts'];
/** The speaking engines offered for new voice-overs and dubs. */
export const OFFERED_ENGINES = SPEAKING_ENGINES.filter(e => !OLD_ENGINES.includes(e));
export const VOICE_ENGINE_NAMES: Record<VoiceEngine, string> = { kokoro: 'Kokoro', qwen: 'Qwen3-TTS', silero: 'Silero', xtts: 'XTTS-v2', voicestudio: 'VoxCPM2', elevenlabs: 'ElevenLabs', mic: 'Microphone' };
/** The model each engine speaks with; for ElevenLabs and VoiceStudio, the default of a setting (VoiceSettings.model). */
export const VOICE_MODELS: Record<VoiceEngine, string> = {
  kokoro: 'mlx-community/Kokoro-82M-bf16',
  qwen: 'mlx-community/Qwen3-TTS-12Hz-1.7B-CustomVoice-6bit',
  silero: 'silero-models-v4-ua',
  xtts: 'coqui/XTTS-v2',
  voicestudio: 'voxcpm2',
  elevenlabs: 'eleven_multilingual_v2',
  mic: 'microphone',
};
/** George, one of ElevenLabs' premade voices, available on every account. */
export const DEFAULT_VOICES: Record<VoiceEngine, string> = { kokoro: 'af_heart', qwen: 'Ryan', silero: 'mykyta', xtts: 'Ana Florence', voicestudio: 'default', elevenlabs: 'JBFqnCBsd6RMkjVDRZzb', mic: 'you' };
export const ELEVEN_MODELS = [
  { id: 'eleven_multilingual_v2', label: 'Multilingual v2 · steady narration (recommended)' },
  { id: 'eleven_v3', label: 'Eleven v3 · more expressive' },
  { id: 'eleven_flash_v2_5', label: 'Flash v2.5 · fast drafts, fewer credits' },
] as const;
/** How an ElevenLabs voice is spoken: its voice_settings, and the language when it should not be detected. */
export interface ElevenSettings { stability: number; similarity: number; style: number; speakerBoost: boolean; language?: string }
export const DEFAULT_ELEVEN: ElevenSettings = { stability: 0.5, similarity: 0.75, style: 0, speakerBoost: true };
/** The speed range ElevenLabs accepts; faster or slower asks are spoken at the nearest end of it. */
export const ELEVEN_SPEED = { min: 0.7, max: 1.2 } as const;
export const ELEVEN_LANGUAGES = [{ id: '', label: 'Detect from the text' }, { id: 'en', label: 'English' }, { id: 'uk', label: 'Ukrainian' }] as const;
export const SILERO_VOICES = [
  { id: 'mykyta', name: 'Mykyta', language: 'Ukrainian', description: 'Clear Ukrainian male narrator voice' },
  { id: 'en_0', name: 'English 0', language: 'English', description: 'Expressive American voice' },
  { id: 'en_1', name: 'English 1', language: 'English', description: 'Clear American narrator voice' },
  { id: 'en_2', name: 'English 2', language: 'English', description: 'Warm American narrator voice' },
] as const;
/** XTTS-v2's built-in speakers; each speaks all its 17 languages, Russian among them, picked from the text. */
export const XTTS_VOICES = [
  { id: 'Ana Florence', description: 'Calm, even female narrator', language: 'Russian · multilingual' },
  { id: 'Claribel Dervla', description: 'Warm, clear female voice', language: 'Russian · multilingual' },
  { id: 'Sofia Hellen', description: 'Bright, lively female voice', language: 'Russian · multilingual' },
  { id: 'Damien Black', description: 'Deep, steady male narrator', language: 'Russian · multilingual' },
  { id: 'Andrew Chipper', description: 'Friendly, upbeat male voice', language: 'Russian · multilingual' },
  { id: 'Viktor Eka', description: 'Low, measured male voice', language: 'Russian · multilingual' },
] as const;
/** XTTS-v2 in the narrator's own voice, taken from the takes recorded in the recording studio (tools/voice-clone.ts). */
export const CLONED_VOICE = 'you';
/** Fewer seconds of takes than this and the cloned voice is a guess. */
export const MIN_CLONE_SECONDS = 6;
export const isClonedVoice = (voice?: VoiceIdentity) => engineOf(voice) === 'xtts' && voice?.voice === CLONED_VOICE;
export const QWEN_VOICES = [
  { id: 'Ryan', description: 'Expressive male voice with rhythmic delivery', language: 'English' },
  { id: 'Aiden', description: 'Clear, sunny American male voice', language: 'English' },
  { id: 'Serena', description: 'Warm, gentle female voice', language: 'Chinese' },
  { id: 'Vivian', description: 'Bright, slightly edgy female voice', language: 'Chinese' },
  { id: 'Uncle_Fu', description: 'Mature male voice, low and mellow', language: 'Chinese' },
  { id: 'Dylan', description: 'Young male voice, clear and natural', language: 'Chinese · Beijing' },
  { id: 'Eric', description: 'Lively male voice, slightly husky', language: 'Chinese · Sichuan' },
  { id: 'Ono_Anna', description: 'Playful, light female voice', language: 'Japanese' },
  { id: 'Sohee', description: 'Warm, expressive female voice', language: 'Korean' },
] as const;
export const PREVIEW_TEXT = "One tap sends an order into the market. Let's follow what happens next.";
export const UK_PREVIEW_TEXT = "Один дотик відправляє замовлення на ринок. Погляньмо, що відбувається далі.";
export const RU_PREVIEW_TEXT = "Одно касание отправляет заказ на рынок. Посмотрим, что происходит дальше.";
export const MAX_DELIVERY_CHARS = 1000;
export interface VoiceIdentity { engine?: VoiceEngine; voice?: string; instructions?: string; model?: string; eleven?: ElevenSettings }
export const engineOf = (voice?: VoiceIdentity): VoiceEngine => voice?.engine ?? 'kokoro';
/** The model a voice speaks with: a setting for ElevenLabs and VoiceStudio (each ignoring the other's), fixed for the local engines. */
export const modelOf = (voice?: VoiceIdentity) => {
  const engine = engineOf(voice), model = voice?.model;
  if (engine === 'elevenlabs') return model?.startsWith('eleven_') ? model : VOICE_MODELS.elevenlabs;
  if (engine === 'voicestudio') return model && !model.startsWith('eleven_') ? model : VOICE_MODELS.voicestudio;
  return VOICE_MODELS[engine];
};
/** A VoiceStudio voice: a saved profile's id, or `default` for the engine's own voice. */
export const STUDIO_VOICE = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/;
/** ElevenLabs settings in a fixed order, so two identities compare by value. */
export const elevenKey = (voice?: VoiceIdentity) => {
  if (engineOf(voice) !== 'elevenlabs') return '';
  const e = { ...DEFAULT_ELEVEN, ...voice?.eleven };
  return JSON.stringify([e.stability, e.similarity, e.style, e.speakerBoost, e.language || '']);
};
export const deliveryOf = (voice?: VoiceIdentity) => engineOf(voice) === 'qwen' ? voice?.instructions?.trim() ?? '' : '';
export const isUkVoice = (voice = '') => /mykyta|uk/i.test(voice);
export const previewTextOf = (voice?: VoiceIdentity) => voice?.engine === 'xtts' && !isClonedVoice(voice) ? RU_PREVIEW_TEXT : (voice?.engine === 'silero' && isUkVoice(voice.voice)) ? UK_PREVIEW_TEXT : PREVIEW_TEXT;
export const validVoice = (engine: VoiceEngine, voice: string) => {
  if (engine === 'qwen') return QWEN_VOICES.some(v => v.id === voice);
  if (engine === 'silero') return SILERO_VOICES.some(v => v.id === voice) || voice === 'mykyta' || /^en_\d+$/.test(voice);
  if (engine === 'xtts') return XTTS_VOICES.some(v => v.id === voice) || voice === CLONED_VOICE;
  if (engine === 'elevenlabs') return /^[A-Za-z0-9]{8,40}$/.test(voice);
  if (engine === 'voicestudio') return STUDIO_VOICE.test(voice);
  if (engine === 'mic') return voice === DEFAULT_VOICES.mic;
  return /^[ab][fm]_[a-z]+$/.test(voice);
};
export function sameVoice(recorded: VoiceIdentity, wanted?: VoiceIdentity): boolean {
  const engine = engineOf(wanted);
  return engineOf(recorded) === engine && (recorded.model ?? VOICE_MODELS.kokoro) === modelOf(wanted) && elevenKey(recorded) === elevenKey(wanted)
    && recorded.voice === (wanted?.voice ?? DEFAULT_VOICES[engine]) && deliveryOf(recorded) === deliveryOf(wanted);
}
