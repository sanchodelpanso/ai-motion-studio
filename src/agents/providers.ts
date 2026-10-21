// What the engine picker shows for each provider: whether it can be used now and, when not, why and how to fix it.
import type { EngineId } from './engines.ts';
import { apiFetch, serverError } from '../api-fetch.ts';

export type ProviderState =
  | 'ready'
  /** Installed (or reachable) but signed out. */
  | 'login'
  /** Signed in, but the plan's allowance is used up for now. */
  | 'limited'
  /** Not installed or binary missing. */
  | 'missing'
  /** Service or daemon is not reachable. */
  | 'down';

export interface ProviderLimits { session: number; week: number; sessionResets: number; weekResets: number; status: string }
export interface ProviderStatus {
  id: Exclude<EngineId, 'ollama'>;
  state: ProviderState;
  version?: string;
  /** Who is signed in, when the CLI says. */
  account?: string;
  /** One sentence for the user: what is wrong, or when the limit resets. */
  detail?: string;
  limits?: ProviderLimits;
  /** The terminal command that signs in (or sets up), shown so it can be run by hand. */
  command?: string;
  /** The server can open a terminal window for this one (macOS). */
  canOpenTerminal?: boolean;
}

export interface AuthSessionState {
  id: ProviderStatus['id'];
  status: 'starting' | 'running' | 'waiting_input' | 'done' | 'error';
  output: string;
  authUrl?: string;
  error?: string;
  startedAt?: number;
  exitCode?: number | null;
}

/** An API key set in Settings or the server's environment. The key itself never reaches the page. */
export interface ApiKeyStatus { id: 'elevenlabs'; set: boolean; source?: 'env' | 'settings'; env: string; last4?: string }

export const providersApi = {
  async keys(): Promise<ApiKeyStatus[]> {
    const res = await apiFetch('/api/providers/keys');
    if (!res.ok) throw new Error(serverError(res));
    return res.json();
  },
  /** Saves the key on the server; an empty key removes it. */
  async saveKey(id: ApiKeyStatus['id'], key: string): Promise<ApiKeyStatus> {
    const res = await apiFetch('/api/providers/keys', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, key }) });
    const body = await res.json();
    if (!res.ok) throw new Error(body.error ?? serverError(res));
    return body;
  },
  async status(fresh = false): Promise<ProviderStatus[]> {
    const res = await apiFetch(`/api/providers/status${fresh ? '?fresh=1' : ''}`);
    if (!res.ok) throw new Error(serverError(res));
    return res.json();
  },
  async login(id: ProviderStatus['id']): Promise<{ ok: boolean; command: string; opened: boolean; error?: string }> {
    const res = await apiFetch('/api/providers/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) });
    return res.json();
  },
  async startAuth(id: ProviderStatus['id']): Promise<AuthSessionState> {
    const res = await apiFetch('/api/providers/auth/start', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) });
    if (!res.ok) throw new Error(serverError(res));
    return res.json();
  },
  async sendAuthInput(id: ProviderStatus['id'], input: string): Promise<AuthSessionState> {
    const res = await apiFetch('/api/providers/auth/input', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, input }) });
    if (!res.ok) throw new Error(serverError(res));
    return res.json();
  },
  async cancelAuth(id: ProviderStatus['id']): Promise<AuthSessionState> {
    const res = await apiFetch('/api/providers/auth/cancel', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) });
    if (!res.ok) throw new Error(serverError(res));
    return res.json();
  },
  async pollAuth(id: ProviderStatus['id']): Promise<AuthSessionState> {
    const res = await apiFetch(`/api/providers/auth/poll?id=${id}`);
    if (!res.ok) throw new Error(serverError(res));
    return res.json();
  },
};
