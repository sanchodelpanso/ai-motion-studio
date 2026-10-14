import { show3d } from './features.ts';
import { Brand, SettingsMenu } from './AppChrome.tsx';
import { tr } from '../i18n/index.ts';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { SceneDoc } from '../engine/index.ts';
import { api, onServerEvent } from './scenes-api.ts';
import { boardApi, type StoryboardSummary } from './api.ts';
import { ActivityButton, ActivityNotes, useActivity } from './Activity.tsx';
import Board from './Board.tsx';
import { EngineMenu } from './engine.tsx';
import ShareButton from './SharePanel.tsx';
import { useBoardJob } from './NewStoryboard.tsx';
import { checkStoryboard, shotName, type StoryboardDoc, type StoryboardPatch } from './types.ts';
import { upgradeStoryboard } from './upgrade.ts';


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
  // A storyboard written from a prompt opens as soon as it is saved.
  useBoardJob(useCallback(async (made: string) => {
    await loadList().catch(() => undefined);
    setName(made);
  }, [loadList]));
  // Everything running for it, whichever page or edit started it.
  const activity = useActivity(name);
  useEffect(() => {
    if (!name) { setDoc(null); history.replaceState(null, '', location.pathname); return; }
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
    try { setDoc(await boardApi.patch(doc.id, change)); } catch (e) { setError((e as Error).message); throw e; }
  }, [doc?.id]);
  const refresh = useCallback(() => { if (name) loadDoc(name); loadShots().catch(() => undefined); }, [name, loadDoc, loadShots]);

  // Deleting takes what was made for the storyboard with it, so the question says what that is.
  const remove = async () => {
    if (!doc) return;
    const own = doc.scenes.map((_, i) => shotName(doc, i)).filter(n => n.startsWith(`${doc.id}-`));
    const plural = (n: number, what: string) => `${n} ${what}${n === 1 ? '' : 's'}`;
    const built = own.filter(n => shots[n]).length;
    const blender = doc.scenes.filter(s => s.shot?.blender || s.shot?.runs?.some(r => r.target === 'blender')).length;
    const made = [
      built && `${plural(built, 'built shot')} (scene files)`,
      blender && `the Blender projects and renders of ${plural(blender, 'shot')}`,
      doc.lookTests?.length && plural(doc.lookTests.length, 'look test'),
      doc.sequence?.runs?.length && 'the whole-video Blender sequence',
      doc.voice && 'the voice-over audio',
    ].filter(Boolean);
    const also = made.length ? `This also deletes what was made for it: ${made.join(', ')}. Exported videos in renders/video stay.\n\n` : '';
    if (!confirm(`Delete “${doc.title}”?\n\n${also}This cannot be undone.`)) return;
    setError('');
    try {
      await boardApi.remove(doc.id);
      setDoc(null);
      setShots({});
      await loadList();
    } catch (e) { setError((e as Error).message); }
  };

  const importFile = async (f: File) => {
    setError('');
    try {
      // Match the server import path: old narration strings become stable parts before validation.
      const { doc: next, errors } = checkStoryboard(upgradeStoryboard(JSON.parse(await f.text())));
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
        <nav className="gen-nav" aria-label={tr('Sections')}>
          <a href="/storyboard.html" aria-current="page">{tr('Storyboard')}</a>
          <a href="/looks.html">{tr('Looks')}</a>
          {show3d() && <a href="/look-lab.html">{tr('Look lab')}</a>}
          <a href="/scene2d-studio.html">{tr('Scene 2D')}</a>
          <a href="/dev.html">Dev</a>
        </nav>
        <div className="spacer" />
        <EngineMenu />
        <SettingsMenu />
        {boards && boards.length > 1 && (
          <select aria-label={tr('Storyboard')} value={name ?? ''} onChange={e => setName(e.target.value)}>
            {boards.map(b => <option key={b.name} value={b.name}>{b.title}</option>)}
          </select>
        )}
        {name && <ActivityButton state={activity} doc={doc} />}
        {doc && <ShareButton key={doc.id} doc={doc} />}
        <a className="btn" href="/new-storyboard.html" title={tr('Write a new storyboard from a description of the video')}>{tr('New storyboard')}</a>
        <details className="board-actions" onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false; }} onKeyDown={e => { if (e.key === 'Escape') { e.currentTarget.open = false; e.currentTarget.querySelector('summary')?.focus(); } }}>
          <summary className="btn" aria-label={tr('Board actions')}>{tr('Board actions ▾')}</summary>
          <div className="board-actions-menu" onClick={e => { e.currentTarget.closest('details')!.open = false; }}>
            <a className="btn" href="/new-storyboard.html">{tr('New storyboard')}</a>
            <button className="btn" onClick={() => file.current?.click()}>{tr('Import storyboard…')}</button>
            {doc && <button className="btn danger" onClick={remove}>{tr('Delete storyboard…')}</button>}
          </div>
        </details>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={e => { const f = e.target.files?.[0]; if (f) importFile(f); e.target.value = ''; }} />
      </header>
      <ActivityNotes state={activity} doc={doc} />
      {error && <div className="wrap" style={{ paddingBlock: '16px 0' }}><p className="error" role="alert">{error}</p></div>}
      {doc
        ? <Board key={doc.id} doc={doc} shots={shots} onPatch={patch} onRefresh={refresh} onReplace={setDoc} />
        : boards && !boards.length && (
          <div className="wrap"><div className="empty">
            <h1>{tr('No storyboard yet')}</h1>
            <p>{show3d() ? tr('Write one from a description of the video, or import a storyboard JSON file: the plan for a video, scene by scene, with timing, narration, camera, visuals and motion. Each scene can then be built as a 3D shot.')
              : tr('Write one from a description of the video, or import a storyboard JSON file: the plan for a video, scene by scene, with timing, narration, camera, visuals and motion.')}</p>
            <div className="actions" style={{ justifyContent: 'center' }}>
              <a className="go" href="/new-storyboard.html">{tr('New storyboard')}</a>
              <button className="quiet" onClick={() => file.current?.click()}>{tr('Import storyboard…')}</button>
            </div>
          </div></div>
        )}
    </div>
  );
}
