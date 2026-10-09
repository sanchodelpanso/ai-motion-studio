import { AsyncLocalStorage } from 'node:async_hooks';

export const modelContext = new AsyncLocalStorage<{ source: string; board?: string }>();
export function requestModelContext(method: string, url: string) {
  const pathname = url.split('?')[0];
  const match = /^\/api\/storyboards\/([^/]+)/.exec(pathname);
  let board: string | undefined;
  try { if (match) board = decodeURIComponent(match[1]); } catch { /* route reports invalid URL */ }
  return { source: `${method} ${pathname}`, board };
}
