/** Shared by the editor, generator, cache, and stale-audio checks. */
export type VoiceEngine = 'kokoro' | 'qwen' | 'silero';
export const VOICE_MODELS: Record<VoiceEngine, string> = {
  kokoro: 'mlx-community/Kokoro-82M-bf16',
  qwen: 'mlx-community/Qwen3-TTS-12Hz-1.7B-CustomVoice-6bit',
  silero: 'silero-models-v4-ua',
};
export const DEFAULT_VOICES: Record<VoiceEngine, string> = { kokoro: 'af_heart', qwen: 'Ryan', silero: 'mykyta' };
export const SILERO_VOICES = [
  { id: 'mykyta', name: 'Mykyta', language: 'Ukrainian', description: 'Clear Ukrainian male narrator voice' },
  { id: 'en_0', name: 'English 0', language: 'English', description: 'Expressive American voice' },
  { id: 'en_1', name: 'English 1', language: 'English', description: 'Clear American narrator voice' },
  { id: 'en_2', name: 'English 2', language: 'English', description: 'Warm American narrator voice' },
] as const;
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
export const MAX_DELIVERY_CHARS = 1000;
export interface VoiceIdentity { engine?: VoiceEngine; voice?: string; instructions?: string; model?: string }
export const engineOf = (voice?: VoiceIdentity): VoiceEngine => voice?.engine ?? 'kokoro';
export const deliveryOf = (voice?: VoiceIdentity) => engineOf(voice) === 'qwen' ? voice?.instructions?.trim() ?? '' : '';
export const isUkVoice = (voice = '') => /mykyta|uk/i.test(voice);
export const previewTextOf = (voice?: VoiceIdentity) => (voice?.engine === 'silero' && isUkVoice(voice.voice)) ? UK_PREVIEW_TEXT : PREVIEW_TEXT;
export const validVoice = (engine: VoiceEngine, voice: string) => {
  if (engine === 'qwen') return QWEN_VOICES.some(v => v.id === voice);
  if (engine === 'silero') return SILERO_VOICES.some(v => v.id === voice) || voice === 'mykyta' || /^en_\d+$/.test(voice);
  return /^[ab][fm]_[a-z]+$/.test(voice);
};
export function sameVoice(recorded: VoiceIdentity, wanted?: VoiceIdentity): boolean {
  const engine = engineOf(wanted);
  return engineOf(recorded) === engine && (recorded.model ?? VOICE_MODELS.kokoro) === VOICE_MODELS[engine]
    && recorded.voice === (wanted?.voice ?? DEFAULT_VOICES[engine]) && deliveryOf(recorded) === deliveryOf(wanted);
}
