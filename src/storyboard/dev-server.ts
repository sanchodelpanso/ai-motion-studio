// The dev server's own, for every page: a reference picture uploaded into scenes/refs/ (tools/vite-studio.ts), and
// its pushes over Vite's websocket when a storyboard file or a board's motion graph changes (tools/vite-api.ts).

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw Object.assign(new Error((body as { error?: string }).error ?? res.statusText), { status: res.status, body });
  }
  return res.json() as Promise<T>;
}

export const api = {
  uploadReference: (file: File) => fetch('/api/assets/reference', { method: 'POST', headers: { 'X-File-Name': file.name }, body: file }).then(r => json<{ path: string }>(r)),
};

type Handler<T> = (data: T) => void;

/** Server pushes: a storyboard file changed; a board's motion graph changed ({name, at}: when its last write was). */
export function onServerEvent<T>(event: 'cs-motion:storyboard-changed' | 'cs-motion:motion-changed', handler: Handler<T>) {
  if (!import.meta.hot) return () => undefined;
  import.meta.hot.on(event, handler);
  return () => import.meta.hot?.off(event, handler);
}
