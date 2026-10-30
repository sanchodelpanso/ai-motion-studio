// A motion graph scene played on its own clock with its voice (the Motion graph workspace, Objects' nodes): from where
// the playhead is to the scene's end, its sentences' clips started at their times, the playhead moved every frame.
import { useEffect, useRef } from 'react';
import type { MotionSceneView } from '../mg/types.ts';
import { narrationClipId } from './narration.ts';

export function useScenePlay(board: string, sv: MotionSceneView | undefined, playing: boolean, t: number, setT: (t: number) => void, setPlaying: (on: boolean) => void) {
  const voice = useRef<{ audio: HTMLAudioElement[]; timers: number[] }>({ audio: [], timers: [] });
  useEffect(() => {
    if (!playing || !sv) return;
    const from = t >= sv.duration - .02 ? 0 : t, t0 = performance.now();
    for (const p of sv.parts) {
      if (p.pause || p.end <= from) continue;
      const a = new Audio(`/renders/voice/${encodeURIComponent(board)}/clip-${narrationClipId(sv.scene, p.id)}.wav`);
      voice.current.audio.push(a);
      if (p.start <= from) { a.currentTime = from - p.start; void a.play().catch(() => {}); }
      else voice.current.timers.push(window.setTimeout(() => void a.play().catch(() => {}), (p.start - from) * 1000));
    }
    let raf = 0;
    const step = () => {
      const now = from + (performance.now() - t0) / 1000;
      if (now >= sv.duration) { setT(sv.duration); setPlaying(false); return; }
      setT(now); raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      voice.current.audio.forEach(a => a.pause()); voice.current.timers.forEach(clearTimeout);
      voice.current = { audio: [], timers: [] };
    };
    // (t is where playing starts, read once)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, sv, board]);
}
