// The setup page's view of this computer (tools/setup.ts): what the studio runs, what is here, and installers.
import { apiFetch, serverError } from '../api-fetch.ts';

export type SetupId = 'ffmpeg' | 'renderer' | 'claude' | 'git' | 'kokoro' | 'stable-audio';

export interface SetupJob { running: boolean; started: number; finished?: number; error?: string; lines: string[] }

export interface SetupItem {
  id: SetupId;
  name: string;
  purpose: string;
  group: 'needed' | 'optional';
  state: 'ready' | 'missing' | 'unavailable';
  detail: string;
  size?: string;
  canInstall: boolean;
  link?: string;
  job?: SetupJob;
}

export interface SetupStatus { items: SetupItem[]; firstRun: boolean; platform: string }

const json = async <T,>(res: Response): Promise<T> => {
  if (!res.ok) throw new Error(((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? serverError(res));
  return res.json() as Promise<T>;
};
const post = (path: string, body: unknown = {}) => apiFetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

export const setupApi = {
  status: () => apiFetch('/api/setup/status').then(r => json<SetupStatus>(r)),
  install: (id: SetupId) => post('/api/setup/install', { id }).then(r => json<SetupStatus>(r)),
  cancel: (id: SetupId) => post('/api/setup/cancel', { id }).then(r => json<SetupStatus>(r)),
  seen: () => post('/api/setup/seen').then(r => json<{ ok: boolean }>(r)),
};

const OPEN = 'cs-motion-open-setup';
/** Opens the setup page over any page, on one item when named (a panel's Install button). */
export const openSetup = (focus?: SetupId) => window.dispatchEvent(new CustomEvent<SetupId | undefined>(OPEN, { detail: focus }));
export const onOpenSetup = (fn: (focus?: SetupId) => void) => {
  const listener = (e: Event) => fn((e as CustomEvent<SetupId | undefined>).detail);
  window.addEventListener(OPEN, listener);
  return () => window.removeEventListener(OPEN, listener);
};
