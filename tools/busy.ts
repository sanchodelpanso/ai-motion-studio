// What the API process is in the middle of: the runs it must not be restarted under to pick up new code.
let held = 0;

/** Count `work` as going on until it settles. It is returned as it was. */
export function hold<T>(work: Promise<T>): Promise<T> {
  held++;
  const done = () => { held--; };
  work.then(done, done);
  return work;
}

export const busy = () => held > 0;
