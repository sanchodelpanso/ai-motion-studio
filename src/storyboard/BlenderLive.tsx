import { useEffect, useRef, useState } from 'react';
import { apiFetch } from '../api-fetch.ts';
import { tr } from '../i18n/index.ts';
import { LiveFeed, type LiveJob } from './blender-live.ts';

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/**
 * The Blender export of this board while it renders: what Blender has finished, played as it arrives (silent: the sound
 * is added last, in the export). Shown once the first frames are in; goes when the export ends and its MP4 takes over.
 */
export default function BlenderLive({ board }: { board: string }) {
  const [job, setJob] = useState<LiveJob | null>(null);
  useEffect(() => {
    let stop = false, timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      let next = 1500;
      try {
        const j = await (await apiFetch(`/api/storyboards/${encodeURIComponent(board)}/motion/blender-export`)).json() as LiveJob;
        if (!stop) setJob(j.state === 'none' || !j.windows ? null : j);
        if (j.state && j.state !== 'rendering') next = 5000;
      } catch { /* the next poll */ }
      if (!stop) timer = setTimeout(tick, next);
    };
    void tick();
    return () => { stop = true; clearTimeout(timer); };
  }, [board]);
  return job && job.windows.some(w => w.live) ? <Live key={job.id} job={job} /> : null;
}

function Live({ job }: { job: LiveJob }) {
  const video = useRef<HTMLVideoElement>(null);
  const feed = useRef<LiveFeed | null>(null);
  useEffect(() => {
    const f = feed.current = new LiveFeed(job.fps, job.windows, () => video.current?.currentTime ?? 0);
    video.current!.src = f.url;
    void video.current!.play().catch(() => undefined);
    return () => { f.dispose(); feed.current = null; };
  }, [job.id]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { feed.current?.update(job); }, [job]);
  const frames = job.windows.reduce((t, w) => t + w.frames, 0), ready = job.windows.reduce((t, w) => t + w.ready, 0);
  return (
    <div className="video-out blender-live">
      <video ref={video} controls muted playsInline />
      <span className="hint mono">{tr('Rendered so far')}: {clock(ready / job.fps)} {tr('of')} {clock(frames / job.fps)} · {job.engine === 'cycles' ? 'Cycles' : 'EEVEE'} · {tr('motion blur')} {job.motionBlur ? tr('on') : tr('off')} · {tr('no sound yet')}</span>
    </div>
  );
}
