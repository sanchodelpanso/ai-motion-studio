import type { SceneDoc } from '../engine';

const PREFIX = 'cs-motion.draft.';

interface StoredDraft { version: 1; updated: number; doc: SceneDoc }

export function readDraft(name: string): SceneDoc | null {
  try {
    const raw = localStorage.getItem(`${PREFIX}${name}`);
    if (!raw) return null;
    const stored = JSON.parse(raw) as StoredDraft;
    return stored?.version === 1 && stored.doc ? stored.doc : null;
  } catch { return null; }
}

export function writeDraft(name: string, doc: SceneDoc) {
  try {
    const value: StoredDraft = { version: 1, updated: Date.now(), doc };
    localStorage.setItem(`${PREFIX}${name}`, JSON.stringify(value));
    return true;
  } catch { return false; }
}

export function clearDraft(name: string) {
  try { localStorage.removeItem(`${PREFIX}${name}`); } catch { /* storage is optional */ }
}
