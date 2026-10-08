import { useCallback, useEffect, useRef, useState } from 'react';
import { voiceApi, type VoiceStatus } from '../voice/api.ts';

/** The board's voice-over and the dev server's voice job, followed while a job runs for this board. */
export function useVoiceStatus(board: string) {
  const [status, setStatus] = useState<VoiceStatus | null>(null);
  const [error, setError] = useState('');
  const alive = useRef(true);
  const refresh = useCallback(async () => {
    try { const s = await voiceApi.status(board); if (alive.current) { setStatus(s); setError(''); } return s; }
    catch (e) { if (alive.current) setError((e as Error).message); return null; }
  }, [board]);
  useEffect(() => { alive.current = true; refresh(); return () => { alive.current = false; }; }, [refresh]);
  const running = status?.job?.board === board;
  useEffect(() => {
    if (!status?.job) return;
    const id = setInterval(refresh, 700);
    return () => clearInterval(id);
  }, [status?.job?.id, refresh]);
  return { status, error, refresh, running };
}

/**
 * Plays the voice-over along with the storyboard. The storyboard's clock leads: every frame reports where the
 * playhead is, and the audio restarts from there whenever it has drifted (a seek, a loop, a speed change).
 */
export class VoicePlayer {
  private ctx: AudioContext | null = null;
  private buffer: AudioBuffer | null = null;
  private source: AudioBufferSourceNode | null = null;
  private url = '';
  private startedAt = 0;
  private offset = 0;
  private rate = 1;

  /** Call from a click: browsers only let audio start from a user gesture. */
  unlock() {
    this.ctx ??= new AudioContext();
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => undefined);
  }

  async load(url: string | null) {
    if (url === this.url) return;
    this.url = url ?? '';
    this.stop();
    this.buffer = null;
    if (!url) return;
    this.ctx ??= new AudioContext();
    const data = await (await fetch(url)).arrayBuffer();
    const buffer = await this.ctx.decodeAudioData(data);
    if (this.url === url) this.buffer = buffer;
  }

  get ready() { return !!this.buffer; }

  sync(time: number, playing: boolean, rate: number) {
    if (!playing || !this.buffer || !this.ctx) { this.stop(); return; }
    const at = this.offset + (this.ctx.currentTime - this.startedAt) * this.rate;
    if (this.source && this.rate === rate && Math.abs(at - time) < 0.15) return;
    this.stop();
    if (time >= this.buffer.duration) return;
    const source = this.ctx.createBufferSource();
    source.buffer = this.buffer;
    source.playbackRate.value = rate;
    source.connect(this.ctx.destination);
    source.start(0, Math.max(0, time));
    this.source = source; this.startedAt = this.ctx.currentTime; this.offset = time; this.rate = rate;
  }

  stop() {
    try { this.source?.stop(); } catch { /* already ended */ }
    this.source?.disconnect();
    this.source = null;
  }

  dispose() {
    this.stop();
    this.ctx?.close().catch(() => undefined);
    this.ctx = null;
  }
}
