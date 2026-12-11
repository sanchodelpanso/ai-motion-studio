// The character editor's API (tools/vite-characters.ts): shots, their takes, and the Kimodo job that makes takes.
import type { BeanClip, BeanPin, BeanShot } from '../../scripts/bean/rig.js';

export type Shot = BeanShot;
export type Clip = BeanClip;
export type PathKey = { t: number; x: number };
export type Lock = { from: number; to: number; take: string };
export type Pin = BeanPin;

export interface TakeInfo {
  id: string;
  fps: number;
  mtime: number;
  made: null | {
    at?: string;
    seconds?: number;
    seed?: number;
    samples?: number;
    sample?: number;
    score?: number;
    best?: boolean;
    motion?: { text: string; sec: number }[];
    path?: PathKey[];
    locks?: Lock[];
    pins?: Pin[];
    note?: string;
  };
}
export interface Job {
  id: string;
  shot?: string;
  state: 'queued' | 'loading' | 'generating' | 'done' | 'error' | 'cancelled';
  progress: number;
  step: string;
  started: number;
  ended?: number;
  takes?: { id: string; score: number; best: boolean }[];
  error?: string;
}
export interface KimodoStatus {
  server: 'off' | 'starting' | 'up';
  installed: boolean;
  loaded?: boolean;
  job: Job | null;
}

const C = 'bean';
async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const r = await fetch(url, init && { ...init, headers: { 'Content-Type': 'application/json' } });
  const data = await r.json().catch(() => ({})) as T & { error?: string };
  if (!r.ok) throw new Error(data.error ?? `${r.status} ${r.statusText}`);
  return data;
}
const send = (method: string, body: unknown) => ({ method, body: JSON.stringify(body) });

export const charactersApi = {
  shots: () => call<{ shots: { name: string; about: string; take: string | null; takes: number }[] }>(`/api/characters/${C}/shots`),
  create: (name: string, from?: string) => call<{ shot: Shot }>(`/api/characters/${C}/shots`, send('POST', { name, from })),
  shot: (name: string) => call<{ shot: Shot; takes: TakeInfo[] }>(`/api/characters/${C}/shots/${name}`),
  save: (shot: Shot) => call<{ ok: true }>(`/api/characters/${C}/shots/${shot.name}`, send('PUT', { shot })),
  take: (name: string, id: string) => call<Clip>(`/api/characters/${C}/shots/${name}/takes/${id}`),
  deleteTake: (name: string, id: string) => call<{ ok: true }>(`/api/characters/${C}/shots/${name}/takes/${id}`, { method: 'DELETE' }),
  generate: (name: string, samples?: number) => call<{ job: Job }>(`/api/characters/${C}/shots/${name}/generate`, send('POST', { samples })),
  job: () => call<KimodoStatus>('/api/characters/job'),
  cancel: () => call<{ job: Job | null }>('/api/characters/job/cancel', send('POST', {})),
};

/** The path keys of a shot, from its path or, in an older shot, its actor (a walk, or moves), as kimodo_gen.py reads them. */
export function pathOf(shot: Shot): PathKey[] {
  if (shot.path) return [...shot.path].sort((a, b) => a.t - b.t);
  const a = shot.actor as { start?: number; stop?: number; walkSec?: number; moves?: { to: number; sec: [number, number] }[] } | undefined;
  if (a?.start == null) return [];
  if (a.moves?.length) {
    const keys: PathKey[] = [];
    let x = a.start;
    for (const m of a.moves) { keys.push({ t: m.sec[0], x }, { t: m.sec[1], x: m.to }); x = m.to; }
    keys.push({ t: shot.motion.reduce((s, g) => s + g.sec, 0), x });
    return keys;
  }
  return [{ t: 0, x: a.start }, { t: a.walkSec ?? 2.6, x: a.stop ?? a.start }];
}

/** Whether what makes a take (prompts, path, kept ranges, pins) differs between the shot and a take made from it. */
export function changedSince(shot: Shot, take: TakeInfo | undefined): boolean {
  const m = take?.made;
  if (!m?.motion) return false;
  const r = (v: number) => Math.round(v * 1000) / 1000;
  const norm = (motion: Shot['motion'], keys: PathKey[], locks: Lock[], pins: Pin[]) => JSON.stringify({
    motion: motion.map(g => [g.text, r(g.sec)]),
    keys: keys.map(k => [r(k.t), r(k.x)]),
    locks: locks.map(l => [r(l.from), r(l.to), l.take]),
    pins: pins.map(p => [p.limb, r(p.t), r(p.to ?? p.t), r(p.x), r(p.y)]),
  });
  return norm(shot.motion, pathOf(shot), shot.locks ?? [], shot.pins ?? []) !== norm(m.motion, m.path ?? [], m.locks ?? [], m.pins ?? []);
}
