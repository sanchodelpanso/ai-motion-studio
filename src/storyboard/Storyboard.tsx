// The storyboard page: storyboard.html alone is every storyboard as a grid (Storyboards.tsx); ?board=<id> opens one,
// on the tab it was left on (?tab= says which, so a reload or a link keeps it).
import { SettingsMenu, TopBar } from './AppChrome.tsx';
import { tr } from '../i18n/index.ts';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { SceneDoc } from '../engine/index.ts';
import { api, onServerEvent } from './scenes-api.ts';
import { boardApi } from './api.ts';
import { ActivityButton, ActivityNotes, useActivity } from './Activity.tsx';
import Board from './Board.tsx';
import { EngineMenu } from './engine.tsx';
import { shownWorkspaces } from './Navigation.tsx';
import { APP_NAME } from './nav.ts';
import { rememberOpened } from './recent.ts';
import ShareButton from './SharePanel.tsx';
import StoryboardsPage from './Storyboards.tsx';
import { shotName, type StoryboardDoc, type StoryboardPatch } from './types.ts';
import { writeUI } from './ui-state.tsx';

export default function StoryboardPage() {
  const params = new URLSearchParams(location.search), name = params.get('board');
  if (!name) return <StoryboardsPage />;
  // A tab named in the address is the one it opens on.
  const tab = params.get('tab');
  if (tab && shownWorkspaces().some(w => w.id === tab)) writeUI(name, 'workspace', tab);
  return <BoardPage name={name} />;
}

function BoardPage({ name }: { name: string }) {
  const [doc, setDoc] = useState<StoryboardDoc | null>(null);
  const [shots, setShots] = useState<Record<string, SceneDoc>>({});
  const [error, setError] = useState('');

  const loadDoc = useCallback(async (board: string) => {
    try { setDoc(await boardApi.read(board)); setError(''); } catch (e) { setError((e as Error).message); }
  }, []);
  useEffect(() => { rememberOpened(name); loadDoc(name); }, [name, loadDoc]);
  useEffect(() => { if (doc) document.title = `${doc.title} · ${APP_NAME}`; }, [doc?.title]);
  // Everything running for it, whichever page or edit started it.
  const activity = useActivity(name);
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

  return (
    <div className="sb">
      <TopBar section="storyboards">
        <nav className="crumbs" aria-label={tr('Where you are')}>
          <a href="/storyboard.html">{tr('Storyboards')}</a>
          <span aria-hidden="true">/</span>
          <span className="crumb-here" aria-current="page" title={doc?.title}>{doc?.title ?? name}</span>
        </nav>
        <div className="spacer" />
        <EngineMenu />
        <SettingsMenu />
        <ActivityButton state={activity} doc={doc} />
        {doc && <ShareButton key={doc.id} doc={doc} />}
      </TopBar>
      <ActivityNotes state={activity} doc={doc} />
      {error && <div className="wrap" style={{ paddingBlock: '16px 0' }}><p className="error" role="alert">{error}</p>{!doc && <p><a href="/storyboard.html">{tr('All storyboards')}</a></p>}</div>}
      {doc && <Board key={doc.id} doc={doc} shots={shots} onPatch={patch} onRefresh={refresh} onReplace={setDoc} />}
    </div>
  );
}
