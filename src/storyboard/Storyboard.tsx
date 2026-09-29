import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { SceneDoc } from '../engine/index.ts';
import { api, onServerEvent } from '../studio/api.ts';
import { boardApi, type StoryboardSummary } from './api.ts';
import Board from './Board.tsx';
import { checkStoryboard, shotName, type StoryboardDoc, type StoryboardPatch } from './types.ts';

const Brand = () => <div className="brand"><span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>CS Motion</div>;

export default function StoryboardPage() {
  const [boards, setBoards] = useState<StoryboardSummary[] | null>(null);
  const [name, setName] = useState<string | null>(() => new URLSearchParams(location.search).get('board'));
  const [doc, setDoc] = useState<StoryboardDoc | null>(null);
  const [shots, setShots] = useState<Record<string, SceneDoc>>({});
  const [error, setError] = useState('');
  const file = useRef<HTMLInputElement>(null);

  const loadList = useCallback(async () => {
    const list = await boardApi.list();
    setBoards(list);
    setName(current => current && list.some(b => b.name === current) ? current : list[0]?.name ?? null);
  }, []);
  const loadDoc = useCallback(async (board: string) => {
    try { setDoc(await boardApi.read(board)); setError(''); } catch (e) { setError((e as Error).message); }
  }, []);
  useEffect(() => { loadList().catch(e => setError((e as Error).message)); }, [loadList]);
  useEffect(() => {
    if (!name) return;
    loadDoc(name);
    history.replaceState(null, '', `?board=${encodeURIComponent(name)}`);
  }, [name, loadDoc]);

  // The shots are ordinary scene files: load the ones that exist, and follow them as agents or the studio change them.
  const names = useMemo(() => doc ? doc.scenes.map((_, i) => shotName(doc, i)) : [], [doc]);
  const loadShots = useCallback(async (only?: string) => {
    const existing = new Set((await api.list()).map(s => s.name));
    for (const n of names) {
      if (only && n !== only) continue;
      if (!existing.has(n)) { setShots(all => { const { [n]: _, ...rest } = all; return rest; }); continue; }
      try { const scene = await api.read(n); setShots(all => ({ ...all, [n]: scene })); } catch { /* an invalid file stays unbuilt */ }
    }
  }, [names.join('|')]);
  useEffect(() => { loadShots().catch(() => undefined); }, [loadShots]);
  useEffect(() => onServerEvent<{ name: string }>('cs-motion:scene-changed', ({ name: n }) => { if (names.includes(n)) loadShots(n).catch(() => undefined); }), [names, loadShots]);
  useEffect(() => onServerEvent<{ name: string }>('cs-motion:storyboard-changed', ({ name: n }) => { if (n === name) loadDoc(n); }), [name, loadDoc]);

  const patch = useCallback(async (change: StoryboardPatch) => {
    if (!doc) return;
    try { setDoc(await boardApi.patch(doc.id, change)); } catch (e) { setError((e as Error).message); }
  }, [doc?.id]);
  const refresh = useCallback(() => { if (name) loadDoc(name); loadShots().catch(() => undefined); }, [name, loadDoc, loadShots]);

  const importFile = async (f: File) => {
    setError('');
    try {
      const { doc: next, errors } = checkStoryboard(JSON.parse(await f.text()));
      if (!next) throw new Error(`Not a storyboard: ${errors.slice(0, 4).join(' ')}`);
      if (boards?.some(b => b.name === next.id) && !confirm(`Replace “${next.title}” with this cut? The look and the shots of scenes that are still in it carry over.`)) return;
      await boardApi.import(next);
      await loadList();
      setName(next.id);
      loadDoc(next.id);
    } catch (e) { setError((e as Error).message); }
  };

  return (
    <div className="sb">
      <header className="topbar">
        <Brand />
        <nav className="gen-nav" aria-label="Sections">
          <a href="/">Studio</a>
          <a href="/generate.html">Generate</a>
          <a href="/storyboard.html" aria-current="page">Storyboard</a>
        </nav>
        <div className="spacer" />
        {boards && boards.length > 1 && (
          <select aria-label="Storyboard" value={name ?? ''} onChange={e => setName(e.target.value)}>
            {boards.map(b => <option key={b.name} value={b.name}>{b.title} · {b.shots}/{b.scenes} shots</option>)}
          </select>
        )}
        <button className="btn" onClick={() => file.current?.click()} title="A storyboard JSON file (storyboards/<id>.json format)">Import storyboard…</button>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={e => { const f = e.target.files?.[0]; if (f) importFile(f); e.target.value = ''; }} />
      </header>
      {error && <div className="wrap" style={{ paddingBlock: '16px 0' }}><p className="error" role="alert">{error}</p></div>}
      {doc
        ? <Board key={doc.id} doc={doc} shots={shots} onPatch={patch} onRefresh={refresh} />
        : boards && !boards.length && (
          <div className="wrap"><div className="empty">
            <h1>No storyboard yet</h1>
            <p>Import a storyboard JSON file: the plan for a video, scene by scene, with timing, narration, camera, visuals and motion. Each scene can then be built as a 3D shot.</p>
            <button className="go" onClick={() => file.current?.click()}>Import storyboard…</button>
          </div></div>
        )}
    </div>
  );
}
