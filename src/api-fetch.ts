// What a failed request to the studio's own server says: what happened and how to recover, rather than the browser's
// "Failed to fetch" or a bare "500 Internal Server Error".
import { tr } from './i18n/index.ts';

/** fetch, with a request that never reached the server reported as such. Aborts pass through unchanged. */
export const apiFetch: typeof fetch = (input, init) => fetch(input, init).catch((e: unknown) => {
  if (e instanceof TypeError) throw new Error(tr('Unable to reach the studio server. Check that AI Motion Studio is still running, then try again.'));
  throw e;
});

/** The message for a response that failed without saying why. */
export const serverError = (res: Response) =>
  tr('The studio server could not finish this ({status}). Try again, and restart AI Motion Studio if it keeps failing.', { status: res.status });
