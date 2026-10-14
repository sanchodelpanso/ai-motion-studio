// The storyboards opened on this computer, newest first, for the Recent row of the storyboards page. A convenience
// kept in this browser: nothing on disk changes, and losing it loses only the row's order.
const KEY = 'cs-motion.recent-boards.v1';
const KEEP = 24;

export interface Opened { name: string; at: number }

export function recentBoards(): Opened[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v.filter((o): o is Opened => !!o && typeof o.name === 'string' && typeof o.at === 'number') : [];
  } catch { return []; }
}

const save = (list: Opened[]) => { try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, KEEP))); } catch { /* storage full or off */ } };

export const rememberOpened = (name: string) => save([{ name, at: Date.now() }, ...recentBoards().filter(o => o.name !== name)]);
export const forgetBoard = (name: string) => save(recentBoards().filter(o => o.name !== name));
