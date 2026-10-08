import { useCallback, useEffect, useRef, useState } from 'react';
import type { StoryboardDoc } from '../storyboard/types.ts';
import { currentSoundEffects, soundApi, soundUrl, type SoundManifest, type SoundStatus } from './api.ts';

export function useSoundStatus(board: string) {
  const [status, setStatus] = useState<SoundStatus | null>(null);
  const [error, setError] = useState('');
  const alive = useRef(true);
  const refresh = useCallback(async () => {
    try { const value = await soundApi.status(board); if (alive.current) { setStatus(value); setError(''); } return value; }
    catch (e) { if (alive.current) setError((e as Error).message); return null; }
  }, [board]);
  useEffect(() => { alive.current = true; refresh(); return () => { alive.current = false; }; }, [refresh]);
  return { status, error, refresh };
}

export type SoundKind = 'music' | 'effects';
interface LoadedTrack { key: string; kind: SoundKind; start: number; volume: number; loop: boolean; buffer: AudioBuffer }
interface PlayingTrack { source: AudioBufferSourceNode; startedAt: number; offset: number; rate: number }

/** Plays background music and timed effects from the storyboard clock. */
export class SoundPlayer {
  private ctx: AudioContext | null = null;
  private tracks: LoadedTrack[] = [];
  private playing = new Map<string, PlayingTrack>();
  private key = '';

  unlock() {
    this.ctx ??= new AudioContext();
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => undefined);
  }

  async load(doc: StoryboardDoc, manifest?: SoundManifest | null) {
    const music = manifest?.music;
    const effects = currentSoundEffects(doc, manifest);
    const key = JSON.stringify([music?.file, music?.built, manifest?.musicVolume, manifest?.effectsVolume, ...effects.map(e => [e.file, e.built, e.at])]);
    if (key === this.key) return;
    this.key = key;
    this.stop();
    this.tracks = [];
    if (!manifest || (!music && !effects.length)) return;
    this.ctx ??= new AudioContext();
    const specs = [
      ...(music ? [{ key: `music:${music.file}`, kind: 'music' as const, start: 0, volume: manifest.musicVolume, loop: true, url: soundUrl(doc.id, music.file, music.built) }] : []),
      ...effects.map(e => ({ key: `effect:${e.id}`, kind: 'effects' as const, start: e.at, volume: manifest.effectsVolume, loop: false, url: e.url })),
    ];
    const loaded = await Promise.all(specs.map(async spec => {
      const response = await fetch(spec.url);
      if (!response.ok) throw new Error(`Could not load ${spec.url}.`);
      const buffer = await this.ctx!.decodeAudioData(await response.arrayBuffer());
      return { ...spec, buffer };
    }));
    if (this.key === key) this.tracks = loaded;
  }

  get ready() { return this.tracks.length > 0; }
  /** Whether there is any of this kind of sound to play. */
  has(kind: SoundKind) { return this.tracks.some(t => t.kind === kind); }

  /** Plays the kinds of sound that are on, at the storyboard's time; the rest stop. */
  sync(time: number, on: ReadonlySet<SoundKind>, rate: number) {
    if (!on.size || !this.ctx) { this.stop(); return; }
    for (const track of this.tracks) {
      if (!on.has(track.kind)) { const old = this.playing.get(track.key); if (old) this.stopOne(track.key, old); continue; }
      const local = track.loop ? time % track.buffer.duration : time - track.start;
      const active = track.loop || (local >= 0 && local < track.buffer.duration);
      const old = this.playing.get(track.key);
      if (!active) { if (old) this.stopOne(track.key, old); continue; }
      const at = old ? old.offset + (this.ctx.currentTime - old.startedAt) * old.rate : -1;
      if (old && old.rate === rate && Math.abs(at - local) < 0.15) continue;
      if (old) this.stopOne(track.key, old);
      const source = this.ctx.createBufferSource(), gain = this.ctx.createGain();
      source.buffer = track.buffer;
      source.loop = track.loop;
      source.playbackRate.value = rate;
      gain.gain.value = track.volume;
      source.connect(gain).connect(this.ctx.destination);
      const state = { source, startedAt: this.ctx.currentTime, offset: Math.max(0, local), rate };
      this.playing.set(track.key, state);
      source.onended = () => { if (this.playing.get(track.key) === state) this.playing.delete(track.key); };
      source.start(0, state.offset);
    }
  }

  private stopOne(key: string, track: PlayingTrack) {
    try { track.source.stop(); } catch { /* already ended */ }
    track.source.disconnect();
    this.playing.delete(key);
  }

  stop() { for (const [key, track] of this.playing) this.stopOne(key, track); }
  dispose() { this.stop(); this.ctx?.close().catch(() => undefined); this.ctx = null; this.tracks = []; }
}
