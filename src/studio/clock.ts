import { useSyncExternalStore } from 'react';

/** Playhead time lives outside React state so only the pieces that show it re-render during playback. */
function createClock() {
  let time = 0;
  const subs = new Set<() => void>();
  return {
    get: () => time,
    set(t: number) {
      if (t === time) return;
      time = t;
      subs.forEach(f => f());
    },
    subscribe(f: () => void) {
      subs.add(f);
      return () => { subs.delete(f); };
    },
  };
}

export const clock = createClock();
/** With `live` false the value is read on render but playback does not trigger re-renders. */
export const useTime = (live = true) => useSyncExternalStore(live ? clock.subscribe : noop, clock.get);
const noop = () => () => undefined;
