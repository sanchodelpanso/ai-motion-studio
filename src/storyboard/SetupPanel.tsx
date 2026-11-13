// This computer: what the studio runs that is here and what is missing, each with its installer (tools/setup.ts).
// Opened from Settings, from a panel whose local engine is not installed (the voice's Kokoro, the sound's Stable
// Audio), and by itself the first time the desktop app opens while something is missing.
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { tr } from '../i18n/index.ts';
import { useModalFocus } from './LookPicker.tsx';
import { onOpenSetup, setupApi, type SetupId, type SetupItem, type SetupStatus } from './setup-api.ts';
import './setup.css';

/** Mounted once on every page (beside the chat): opens the setup page when asked, or on the app's first run. */
export function SetupHost() {
  const [open, setOpen] = useState<{ focus?: SetupId; firstRun?: boolean } | null>(null);
  useEffect(() => onOpenSetup(focus => setOpen({ focus })), []);
  useEffect(() => {
    // Only the storyboards' page offers it unasked, so a page opened for one job is not covered by it.
    if (!/\/storyboard\.html$|\/$/.test(location.pathname) || new URLSearchParams(location.search).has('board')) return;
    void setupApi.status().then(s => { if (s.firstRun) setOpen(o => o ?? { firstRun: true }); }).catch(() => undefined);
  }, []);
  if (!open) return null;
  return createPortal(<SetupModal focus={open.focus} firstRun={open.firstRun} onClose={() => {
    if (open.firstRun) void setupApi.seen().catch(() => undefined);
    setOpen(null);
  }} />, document.body);
}

const stateLabel = (i: SetupItem) => i.job?.running ? tr('Installing…')
  : i.job?.error && i.state !== 'ready' ? tr('Failed')
  : i.state === 'ready' ? tr('Ready') : i.state === 'unavailable' ? tr('Not on this computer') : tr('Missing');
const stateClass = (i: SetupItem) => i.job?.running ? 'running' : i.job?.error && i.state !== 'ready' ? 'failed' : i.state;

function SetupRow({ item, selected, onSelect, onInstall, onCancel }: {
  item: SetupItem; selected: boolean; onSelect(): void; onInstall(): void; onCancel(): void;
}) {
  const running = !!item.job?.running;
  return <li className={`setup-row ${stateClass(item)}${selected ? ' selected' : ''}`} onClick={onSelect}>
    <span className="setup-dot" aria-hidden="true" />
    <div className="setup-row-text">
      <div className="setup-row-name">{item.name}<span className="setup-row-state">{stateLabel(item)}</span></div>
      <div className="setup-row-purpose">{tr(item.purpose)}</div>
      <div className="setup-row-detail" title={item.detail}>{item.detail}</div>
    </div>
    <div className="setup-row-action" onClick={e => e.stopPropagation()}>
      {running ? <button type="button" className="btn" onClick={onCancel}>{tr('Stop')}</button>
        : item.state === 'missing' && item.canInstall ? <button type="button" className="btn primary" onClick={onInstall}
          title={item.size ? tr('Downloads {size}', { size: item.size }) : undefined}>{tr('Install')}</button>
        : item.state === 'ready' && item.canInstall ? <button type="button" className="btn ghost" onClick={onInstall}
          title={tr('Run its installer again over it: for when it stopped working')}>{tr('Repair')}</button>
        : item.state !== 'ready' && item.link ? <a className="btn" href={item.link} target="_blank" rel="noreferrer">{tr('Get it')}</a>
        : null}
      {item.size && item.state === 'missing' && !running && <small className="setup-row-size">{item.size}</small>}
    </div>
  </li>;
}

export function SetupModal({ focus, firstRun, onClose }: { focus?: SetupId; firstRun?: boolean; onClose(): void }) {
  const [status, setStatus] = useState<SetupStatus | null>(null);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<SetupId | undefined>(focus);
  const box = useRef<HTMLDivElement>(null), log = useRef<HTMLPreElement>(null);
  useModalFocus(box);

  const load = useCallback(async () => {
    try { setStatus(await setupApi.status()); setError(''); } catch (e) { setError((e as Error).message); }
  }, []);
  const running = !!status?.items.some(i => i.job?.running);
  // Quick while something installs; now and then otherwise, to see what was installed by hand.
  useEffect(() => {
    void load();
    const t = setInterval(() => void load(), running ? 1000 : 5000);
    return () => clearInterval(t);
  }, [load, running]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const act = async (fn: () => Promise<SetupStatus>, id: SetupId) => {
    setSelected(id);
    try { setStatus(await fn()); setError(''); } catch (e) { setError((e as Error).message); }
  };

  // The log shown: the picked item's, else the install that ran last.
  const items = status?.items ?? [];
  const shown = items.find(i => i.id === selected && i.job) ?? [...items].filter(i => i.job).sort((a, b) => b.job!.started - a.job!.started)[0];
  const lines = shown?.job?.lines ?? [];
  useEffect(() => { if (log.current) log.current.scrollTop = log.current.scrollHeight; }, [lines.length, shown?.id]);

  const needed = items.filter(i => i.group === 'needed'), optional = items.filter(i => i.group === 'optional');
  const missingNeeded = needed.filter(i => i.state === 'missing').length;
  const row = (i: SetupItem) => <SetupRow key={i.id} item={i} selected={shown?.id === i.id}
    onSelect={() => setSelected(i.id)} onInstall={() => void act(() => setupApi.install(i.id), i.id)} onCancel={() => void act(() => setupApi.cancel(i.id), i.id)} />;

  return <div className="modal-backdrop" onClick={onClose}>
    <div className="modal setup-modal" role="dialog" aria-modal="true" aria-labelledby="setup-h" tabIndex={-1} ref={box} onClick={e => e.stopPropagation()}>
      <header>
        <div>
          <h2 id="setup-h">{firstRun ? tr('Set up this computer') : tr('This computer')}</h2>
          <small>{!status ? tr('Checking…') : missingNeeded ? tr('{n} needed to make videos still missing', { n: missingNeeded }) : tr('Everything needed to make videos is here')}</small>
        </div>
        <button type="button" className="icon-button" aria-label={tr('Close')} title={tr('Close (Esc)')} onClick={onClose}><X className="glyph" /></button>
      </header>

      <section>
        <div className="setup-group-title">{tr('Needed')}</div>
        <ul className="setup-list">{status ? needed.map(row) : <li className="setup-row placeholder" />}</ul>
      </section>
      <section>
        <div className="setup-group-title" title={tr('Local voice and sound are free and private, on this computer; ElevenLabs in Settings › API keys does the same in the cloud.')}>{tr('Optional')}</div>
        <ul className="setup-list">{status ? optional.map(row) : <li className="setup-row placeholder" />}</ul>
      </section>

      <pre className="setup-log" ref={log} aria-live="polite">{lines.length ? lines.join('\n')
        : tr('What an installer does shows here.')}</pre>
      <p className="setup-error" role="alert">{error || (shown?.job?.error && !shown.job.running ? `${shown.name}: ${shown.job.error}` : '')}</p>

      <footer>
        <small>{tr('Installed for this app only, nothing system-wide; Claude Code and Git use their own installers.')}</small>
        <button type="button" className="btn" onClick={onClose}>{firstRun ? tr('Later') : tr('Close')}</button>
      </footer>
    </div>
  </div>;
}
