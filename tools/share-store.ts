// Who may open the studio from elsewhere: the invite links a creator made for a storyboard (to watch it and comment on
// its narration and visuals), and the owner's own key for using the whole studio through a tunnel. Kept with the
// project's data but out of the project (renders/ is not committed), since every token in it opens the studio.
// Only the API process writes it; the dev server's gate (tools/share-gate.ts) reads it for every remote request.
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { mkdir, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { RENDERS_DIR } from './scene-store.ts';

export interface Invite {
  id: string;
  /** The secret in the link. */
  token: string;
  board: string;
  /** Who it is for, as the creator calls them: "For Anna". */
  label?: string;
  created: number;
  revoked?: number;
  /** How often the review page was opened with it, and when last. */
  opened?: number;
  lastOpened?: number;
}

export interface Shares {
  /** The owner's key: the whole studio, through a tunnel, from the link /owner/<key>. */
  ownerKey: string;
  /** Where the studio is reached from outside (a tunnel's address), for the links the Share dialog copies. */
  base?: string;
  invites: Invite[];
}

export const SHARES_FILE = path.join(RENDERS_DIR, 'share', 'shares.json');
export const INVITE_COOKIE = 'cs_invite';
export const OWNER_COOKIE = 'cs_owner';
const TOKEN = /^[A-Za-z0-9_-]{20,64}$/;
export const newToken = () => randomBytes(24).toString('base64url');

let cache: { mtime: number; shares: Shares | null } | null = null;

/** The shares as last written, or null before the first: read again only when the file changes. */
export function readShares(): Shares | null {
  let mtime = 0;
  try { mtime = statSync(SHARES_FILE).mtimeMs; } catch { cache = { mtime: 0, shares: null }; return null; }
  if (cache?.mtime === mtime) return cache.shares;
  try {
    const raw = JSON.parse(readFileSync(SHARES_FILE, 'utf8')) as Partial<Shares>;
    const shares = typeof raw.ownerKey === 'string' && TOKEN.test(raw.ownerKey) && Array.isArray(raw.invites) ? raw as Shares : null;
    cache = { mtime, shares };
    return shares;
  } catch { return null; }
}

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** The invite a token opens: one not revoked. */
export function inviteOf(token: string | undefined): Invite | null {
  if (!token || !TOKEN.test(token)) return null;
  return readShares()?.invites.find(i => !i.revoked && same(i.token, token)) ?? null;
}

export const isOwnerKey = (key: string | undefined) => {
  const shares = readShares();
  return !!key && !!shares && TOKEN.test(key) && same(shares.ownerKey, key);
};

let queue: Promise<unknown> = Promise.resolve();

/** Change the shares, one change after another, written whole so the gate never reads half a file. */
export function changeShares<T>(change: (shares: Shares) => { shares: Shares; result: T }): Promise<T> {
  const run = queue.catch(() => undefined).then(async () => {
    const current = readShares() ?? { ownerKey: newToken(), invites: [] };
    const { shares, result } = change(current);
    await mkdir(path.dirname(SHARES_FILE), { recursive: true });
    const tmp = `${SHARES_FILE}.${process.pid}.tmp`;
    await writeFile(tmp, `${JSON.stringify(shares, null, 2)}\n`, { mode: 0o600 });
    await rename(tmp, SHARES_FILE);
    cache = null;
    return result;
  });
  queue = run;
  return run;
}

/** The shares, made (with the owner's key) when there are none yet. */
export const ensureShares = (): Promise<Shares> => existsSync(SHARES_FILE) && readShares() ? Promise.resolve(readShares()!) : changeShares(s => ({ shares: s, result: s }));
