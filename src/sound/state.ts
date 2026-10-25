import { useCallback, useEffect, useRef, useState } from 'react';
import { soundApi, type SoundStatus } from './api.ts';

export function useSoundStatus(board: string) {
  const [status, setStatus] = useState<SoundStatus | null>(null);
  const [error, setError] = useState('');
  const alive = useRef(true);
  const refresh = useCallback(async () => {
    try { const value = await soundApi.status(board); if (alive.current) { setStatus(value); setError(''); } return value; }
    catch (e) { if (alive.current) setError((e as Error).message); return null; }
  }, [board]);
  useEffect(() => { alive.current = true; refresh(); return () => { alive.current = false; }; }, [refresh]);
  // Sound added elsewhere (an upload from the chat or another tab) is heard once the window is back in front.
  useEffect(() => {
    const again = () => { if (document.visibilityState === 'visible') refresh(); };
    window.addEventListener('focus', again); document.addEventListener('visibilitychange', again);
    return () => { window.removeEventListener('focus', again); document.removeEventListener('visibilitychange', again); };
  }, [refresh]);
  return { status, error, refresh };
}

export type SoundKind = 'music' | 'effects';
