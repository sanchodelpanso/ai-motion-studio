// A Short rendered to an MP4 in this page, as the Export popover and the publish dialog do it: the board drawn through
// the Short's camera, its stretches one after another, with the voice-over (and its subtitles), music and sound effects
// it has (export-video.ts). The choices made are remembered on this device.
import { useEffect, useState } from 'react';
import { tr } from '../i18n/index.ts';
import { currentSoundEffects, type SoundStatus } from '../sound/api.ts';
import type { VideoFile, VoiceStatus } from '../voice/api.ts';
import { exportVideo, type ExportProgress, type VideoQuality } from './export-video.ts';
import { prepareBoard } from './shorts-render.ts';
import { shortLabel, shortSpan, type ShortPlan } from './shorts.ts';
import type { StoryboardDoc } from './types.ts';
import { voiceTrackMatchesIn } from './voice-timing.ts';

export type Size = '720p' | '1080p' | '1440p' | '4K';
export const SIZES: { id: Size; width: number; height: number }[] = [{ id: '720p', width: 720, height: 1280 }, { id: '1080p', width: 1080, height: 1920 }, { id: '1440p', width: 1440, height: 2560 }, { id: '4K', width: 2160, height: 3840 }];
export const RATES = [24, 30, 60] as const;
export const QUALITIES: { id: VideoQuality; label: string }[] = [{ id: 'low', label: tr('Smallest') }, { id: 'draft', label: tr('Draft') }, { id: 'standard', label: tr('Standard') }, { id: 'high', label: tr('High') }];
export interface ExportChoice { size: Size; fps: (typeof RATES)[number]; quality: VideoQuality; voice: boolean; music: boolean; effects: boolean; subtitles: boolean }
const EXPORT_DEFAULTS: ExportChoice = { size: '1080p', fps: 30, quality: 'high', voice: true, music: true, effects: true, subtitles: true };
const EXPORT_KEY = 'cs-motion.shorts.export';
const loadExport = (): ExportChoice => { try { return { ...EXPORT_DEFAULTS, ...JSON.parse(localStorage.getItem(EXPORT_KEY) ?? '{}') }; } catch { return EXPORT_DEFAULTS; } };
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 32);

/** The export's choices (kept on this device), what sound the Short has to go with it, and the render itself. */
export function useShortRender(plan: ShortPlan, doc: StoryboardDoc, board: StoryboardDoc | null, voice: VoiceStatus | null, sound: SoundStatus | null) {
  const [settings, setSettings] = useState<ExportChoice>(loadExport);
  useEffect(() => { try { localStorage.setItem(EXPORT_KEY, JSON.stringify(settings)); } catch { /* a convenience */ } }, [settings]);
  const hasTrack = voiceTrackMatchesIn(doc, voice?.manifest, plan.segments), hasMusic = !!sound?.manifest?.music;
  const effects = currentSoundEffects(doc, sound?.manifest).filter(e => plan.segments.some(g => e.at >= g.from && e.at < g.to)).length;
  const size = SIZES.find(s => s.id === settings.size) ?? SIZES[1];
  const render = async (onProgress: (p: ExportProgress) => void, signal: AbortSignal): Promise<VideoFile> => {
    const flat = board ?? await prepareBoard(doc), withVoice = settings.voice && hasTrack, span = shortSpan(plan.segments);
    return exportVideo(flat, {
      width: size.width, height: size.height, fps: settings.fps, from: span.from, to: span.to, quality: settings.quality, shots3d: false,
      subtitles: withVoice && settings.subtitles, ...(withVoice && { volume: 1 }), music: settings.music && hasMusic, effects: settings.effects && effects > 0,
      label: `${shortLabel(doc.id, plan.id)}-${slug(plan.title)}`, short: { segments: plan.segments, camera: plan.camera },
    }, { signal, onProgress });
  };
  return { settings, setSettings, hasTrack, hasMusic, effects, size, render };
}
