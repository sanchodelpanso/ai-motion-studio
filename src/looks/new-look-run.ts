// A new look being written by a run on the dev server (read from a presentation, or made for a storyboard): the
// run is followed until it ends, and it ends the same if the page closes; then the look as written is read back and
// handed on, to pick or to use.
import { useEffect, useRef, useState } from 'react';
import { andSpend } from '../agents/spend.ts';
import { tr } from '../i18n/index.ts';
import { took } from '../storyboard/run-state.tsx';
import { libraryApi, type LibraryLook, type LookJob } from './library.ts';

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

/** `failed`: what is said when a run ends without saying why. */
export function useNewLookRun(onMade: (look: LibraryLook) => void | Promise<void>, failed: string) {
  const [job, setJob] = useState<LookJob | null>(null);
  const [said, setSaid] = useState('');
  const [error, setError] = useState('');
  const [now, setNow] = useState(Date.now());
  const made = useRef(onMade);
  made.current = onMade;
  const why = useRef(failed);
  why.current = failed;

  const look = job?.look;
  useEffect(() => {
    if (!look) return;
    let stop = false;
    const tick = setInterval(() => setNow(Date.now()), 1000);
    (async () => {
      for (;;) {
        const s = await libraryApi.status(look).catch(() => null);
        if (stop) return;
        if (s?.job) setJob(s.job);
        else if (s) {
          setJob(null);
          if (!s.last?.ok) return setError(s.last?.error ?? why.current);
          try {
            const written = await libraryApi.get(look);
            setSaid(`“${written.name}” ${tr('is in the look library')} · ${took(s.last.seconds)}${andSpend(s.last.cost)}`);
            await made.current(written);
          } catch (e) { setError((e as Error).message); }
          return;
        }
        await sleep(1500);
      }
    })();
    return () => { stop = true; clearInterval(tick); };
  }, [look]);

  return {
    /** The run writing the look, while it does. */
    job,
    said,
    error,
    setError,
    now,
    /** Start something that starts a run: what was said before is cleared, and what goes wrong is said. */
    begin: async (work: () => Promise<void>) => {
      setError(''); setSaid('');
      try { await work(); } catch (e) { setError((e as Error).message); }
    },
    /** Follow this run: the look it writes is handed on when it ends. */
    follow: (started: LookJob) => { setNow(Date.now()); setJob(started); },
    stop: () => { if (job) libraryApi.cancel(job.look).catch(e => setError((e as Error).message)); },
  };
}
