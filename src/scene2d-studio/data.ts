// What the Scene 2D page's panels share: money as text, and a value kept in the page's address.
import { useState } from 'react';

export const money = (n: number) => `$${n.toFixed(2)}`;

/** Where the page is (look, scene, version), kept in the address so a reload or a link comes back to it. */
export function useQuery(key: string, fallback: string): [string, (v: string) => void] {
  const [value, setValue] = useState(() => new URLSearchParams(location.search).get(key) ?? fallback);
  return [value, (v: string) => {
    setValue(v);
    const q = new URLSearchParams(location.search);
    if (v === fallback) q.delete(key); else q.set(key, v);
    history.replaceState(null, '', `${location.pathname}${q.size ? `?${q}` : ''}`);
  }];
}
