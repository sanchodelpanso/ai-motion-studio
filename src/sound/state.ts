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
  return { status, error, refresh };
}

export type SoundKind = 'music' | 'effects';
