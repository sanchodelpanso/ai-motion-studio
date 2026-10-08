/** Shared by the editor, generator, cache, and stale-audio checks. */
export type VoiceEngine = 'kokoro' | 'qwen';
export const VOICE_MODELS: Record<VoiceEngine, string> = {
  kokoro: 'mlx-community/Kokoro-82M-bf16',
  qwen: 'mlx-community/Qwen3-TTS-12Hz-1.7B-CustomVoice-6bit',
};
export const DEFAULT_VOICES: Record<VoiceEngine, string> = { kokoro: 'af_heart', qwen: 'Ryan' };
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
export const MAX_DELIVERY_CHARS = 1000;
export interface VoiceIdentity { engine?: VoiceEngine; voice?: string; instructions?: string; model?: string }
export const engineOf = (voice?: VoiceIdentity): VoiceEngine => voice?.engine ?? 'kokoro';
export const deliveryOf = (voice?: VoiceIdentity) => engineOf(voice) === 'qwen' ? voice?.instructions?.trim() ?? '' : '';
export const validVoice = (engine: VoiceEngine, voice: string) => engine === 'qwen'
  ? QWEN_VOICES.some(v => v.id === voice) : /^[ab][fm]_[a-z]+$/.test(voice);
export function sameVoice(recorded: VoiceIdentity, wanted?: VoiceIdentity): boolean {
  const engine = engineOf(wanted);
  return engineOf(recorded) === engine && (recorded.model ?? VOICE_MODELS.kokoro) === VOICE_MODELS[engine]
    && recorded.voice === (wanted?.voice ?? DEFAULT_VOICES[engine]) && deliveryOf(recorded) === deliveryOf(wanted);
}
