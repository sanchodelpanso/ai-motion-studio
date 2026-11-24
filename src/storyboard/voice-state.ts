import { useCallback, useEffect, useRef, useState } from 'react';
import { voiceApi, type VoiceStatus } from '../voice/api.ts';

/**
 * The board's voice-over and the dev server's voice job, followed while a job runs for this board.
 * `runs` names the voice runs the server reports for the board, each with whether it has ended (Storyboard.tsx, from the
 * activity feed): a run the chat or another page started is not one this page knows of, so its start and its end are the
 * cues to read the voice-over again. Without them the page kept the manifest it read when it opened and showed every
 * scene spoken since as not spoken, until the page was reloaded.
 */
export function useVoiceStatus(board: string, runs = '') {
  const [status, setStatus] = useState<VoiceStatus | null>(null);
  const [error, setError] = useState('');
  const alive = useRef(true);
  const refresh = useCallback(async () => {
    try { const s = await voiceApi.status(board); if (alive.current) { setStatus(s); setError(''); } return s; }
    catch (e) { if (alive.current) setError((e as Error).message); return null; }
  }, [board]);
  useEffect(() => { alive.current = true; refresh(); return () => { alive.current = false; }; }, [refresh]);
  useEffect(() => { if (runs) void refresh(); }, [runs, refresh]);
  const running = status?.job?.board === board;
  useEffect(() => {
    if (!status?.job) return;
    const id = setInterval(refresh, 700);
    return () => clearInterval(id);
  }, [status?.job?.id, refresh]);
  /** The voice-over as a request that changed it returned, without asking again. */
  const setManifest = useCallback((manifest: VoiceStatus['manifest']) => setStatus(s => s && { ...s, manifest }), []);
  return { status, error, refresh, running, setManifest };
}
