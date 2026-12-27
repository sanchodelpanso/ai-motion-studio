// The storyboard page: storyboard.html alone is every storyboard as a grid (Storyboards.tsx); ?board=<id> opens one,
// on the tab it was left on (?tab= says which, so a reload or a link keeps it).
import { SettingsMenu, TopBar } from './AppChrome.tsx';
import { tr } from '../i18n/index.ts';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onServerEvent } from './dev-server.ts';
import { boardApi } from './api.ts';
import { ActivityButton, ActivityNotes, useActivity } from './Activity.tsx';
import { CacheChip } from './CacheChip.tsx';
import Board from './Board.tsx';
import { shownWorkspaces } from './Navigation.tsx';
import { APP_NAME } from './nav.ts';
import { rememberOpened } from './recent.ts';
import ShareButton from './SharePanel.tsx';
import StoryboardsPage from './Storyboards.tsx';
import { frameStyle, type StoryboardDoc, type StoryboardPatch } from './types.ts';
import { writeUI } from './ui-state.tsx';
import { PaneBar, SplitButton, SplitPage, paneSide } from './SplitView.tsx';

export default function StoryboardPage() {
  const params = new URLSearchParams(location.search), name = params.get('board');
  if (!name) return <StoryboardsPage />;
  // A tab named in the address is the one it opens on.
  // The Editor is the 2D animatic's timeline now: links to it open the 2D animatic.
  const tab = params.get('tab') === 'editor' ? 'animatic' : params.get('tab');
  if (tab && shownWorkspaces().some(w => w.id === tab)) writeUI(name, 'workspace', tab);
  // ?split=<board>: two storyboards side by side (SplitView.tsx); each pane is this page again, with ?pane=.
  const split = params.get('split');
  if (split && !paneSide()) return <SplitPage left={name} right={split} />;
  return <BoardPage name={name} />;
}

function BoardPage({ name }: { name: string }) {
  const [doc, setDoc] = useState<StoryboardDoc | null>(null);
  const [error, setError] = useState('');

  // One read at a time: changes that land while the board is read make one more read after it, not one each (reads of a
  // big board over each other ran the page out of memory).
  const reading = useRef<{ busy: boolean; next?: string }>({ busy: false });
  const loadDoc = useCallback(async (board: string) => {
    const r = reading.current;
    r.next = board;
    if (r.busy) return;
    r.busy = true;
    try {
      while (r.next) {
        const now = r.next;
        r.next = undefined;
        try { setDoc(await boardApi.read(now)); setError(''); } catch (e) { setError((e as Error).message); }
      }
    } finally { r.busy = false; }
  }, []);
  useEffect(() => { rememberOpened(name); loadDoc(name); }, [name, loadDoc]);
  const side = paneSide();
  useEffect(() => { if (doc && !side) document.title = `${doc.title} · ${APP_NAME}`; }, [doc?.title]);
  // Everything running for it, whichever page or edit started it.
  const activity = useActivity(name);
  // The voice runs of this board, started anywhere (the chat, another page): the Board reads the voice-over again when one starts or ends.
  const voiceRuns = useMemo(() => [...(activity.status?.running ?? []), ...(activity.status?.finished ?? [])]
    .filter(a => a.kind === 'voice' && a.board === name).map(a => `${a.id}${a.finished ? '!' : ''}`).join(','), [activity.status, name]);
  useEffect(() => onServerEvent<{ name: string }>('cs-motion:storyboard-changed', ({ name: n }) => { if (n === name) loadDoc(n); }), [name, loadDoc]);

  const patch = useCallback(async (change: StoryboardPatch) => {
    if (!doc) return;
    try { setDoc(await boardApi.patch(doc.id, change)); } catch (e) { setError((e as Error).message); throw e; }
  }, [doc?.id]);
  const refresh = useCallback(() => { if (name) loadDoc(name); }, [name, loadDoc]);

  return (
    // (the board's frame shape, which every player and still on the page is laid out in)
    <div className="sb" style={frameStyle(doc)}>
      {side ? <PaneBar name={name} side={side}><ActivityButton state={activity} doc={doc} /></PaneBar> : <TopBar section="storyboards" engine>
        <nav className="crumbs" aria-label={tr('Where you are')}>
          <a href="/storyboard.html">{tr('Storyboards')}</a>
          <span aria-hidden="true">/</span>
          <span className="crumb-here" aria-current="page" title={doc?.title}>{doc?.title ?? name}</span>
        </nav>
        <div className="spacer" />
        <SplitButton name={name} />
        {doc && <CacheChip key={`cache-${doc.id}`} doc={doc} />}
        <SettingsMenu />
        <ActivityButton state={activity} doc={doc} />
        {doc && <ShareButton key={`share-${doc.id}`} doc={doc} />}
      </TopBar>}
      <ActivityNotes state={activity} doc={doc} />
      {error && <div className="wrap" style={{ paddingBlock: '16px 0' }}><p className="error" role="alert">{error}</p>{!doc && <p><a href="/storyboard.html">{tr('All storyboards')}</a></p>}</div>}
      {doc && <Board key={doc.id} doc={doc} onPatch={patch} onRefresh={refresh} onReplace={setDoc} voiceRuns={voiceRuns} />}
    </div>
  );
}
