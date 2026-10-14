// The Scene 2D page: the looks library rewritten as scene graphs (src/sg/), each scene beside its raw canvas
// original, with its review, its versions and what each conversion recorded.
import { show3d } from '../storyboard/features.ts';
import { useEffect, useState } from 'react';
import { tr } from '../i18n/index.ts';
import { Brand, SettingsMenu } from '../storyboard/AppChrome.tsx';
import { RewritePanel } from './RewritePanel.tsx';
import type { BatchState } from '../../tools/sg/batch.ts';

/** The library rewrite's batch run, while it runs: read every 15 s for the top bar. */
function useBatch() {
  const [b, setB] = useState<BatchState | null>(null);
  useEffect(() => {
    const load = () => fetch('/api/dev/sg').then(r => r.json()).then(d => setB(d.batch && !d.batch.finished && !d.batch.stopped ? d.batch : null)).catch(() => undefined);
    load(); const id = setInterval(load, 15000); return () => clearInterval(id);
  }, []);
  return b;
}

export default function Scene2DPage() {
  const batch = useBatch();
  useEffect(() => { document.title = `${tr('Rewrite')} · Scene 2D · Explanation Motion Studio`; }, []);
  return <div className="sb s2">
    <header className="topbar">
      <Brand />
      <nav className="gen-nav" aria-label={tr('Sections')}>
        <a href="/storyboard.html">{tr('Storyboard')}</a>
        <a href="/looks.html">{tr('Looks')}</a>
        {show3d() && <a href="/look-lab.html">{tr('Look lab')}</a>}
        <a href="/scene2d-studio.html" aria-current="page">{tr('Scene 2D')}</a>
        <a href="/dev.html">Dev</a>
      </nav>
      <div className="spacer" />
      {batch && <span className="s2-running s2-batch-pill" role="status">
        <i className={batch.waitingUntil ? 'waiting' : ''} />{batch.waitingUntil ? tr('Rewrite waiting for the session reset ({t})', { t: new Date(batch.waitingUntil).toLocaleTimeString() }) : tr('Rewriting {look}', { look: batch.current ?? '…' })}
        {' · '}{batch.looks.reduce((a, l) => a + l.written, 0)}/{batch.looks.reduce((a, l) => a + l.scenes, 0)} {tr('scenes')}{batch.meters ? ` · ${tr('session {s}%, week {w}%', { s: batch.meters.session, w: batch.meters.week })}` : ''}
      </span>}
      <SettingsMenu />
    </header>
    <div className="wrap">
      <main className="workspace-content"><RewritePanel /></main>
    </div>
  </div>;
}
