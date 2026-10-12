import { useEffect, useState } from 'react';
import type { BoardAnalysis } from './analysis.ts';
import { editApi } from './api.ts';

/**
 * The board's audio analysis, asked for once the Editor is open and again whenever the audio changes (`version`),
 * then every 0.7 s while files are still being analysed.
 */
export function useAnalysis(board: string, version: string, active: boolean) {
  const [analysis, setAnalysis] = useState<BoardAnalysis | null>(null);
  const [error, setError] = useState('');
  const [opened, setOpened] = useState(active);
  useEffect(() => { if (active) setOpened(true); }, [active]);
  useEffect(() => {
    if (!opened) return;
    let alive = true, timer = 0;
    const load = async () => {
      try {
        const next = await editApi.analysis(board);
        if (!alive) return;
        setAnalysis(next); setError('');
        if (next.pending) timer = window.setTimeout(load, 700);
      } catch (e) { if (alive) setError((e as Error).message); }
    };
    load();
    return () => { alive = false; clearTimeout(timer); };
  }, [board, version, opened]);
  return { analysis, error };
}
