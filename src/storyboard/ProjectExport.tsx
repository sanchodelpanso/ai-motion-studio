// Export project, from About this storyboard: the storyboard as one zip to open on another computer (or another copy
// of the app) with Import storyboard on the storyboards page. The board's own part always goes; the heavy parts
// (voice-over, chats, Blender) are picked here, each with its size. The zip streams from tools/project-export.ts.
import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { tr, trn } from '../i18n/index.ts';
import { boardApi, type ProjectPart, type ProjectSummary } from './api.ts';

const size = (bytes: number) => bytes >= 1e9 ? `${(bytes / 1e9).toFixed(2)} GB` : `${Math.max(0.1, bytes / 1e6).toFixed(1)} MB`;
const LABELS: Record<ProjectPart, () => [string, string]> = {
  board: () => [tr('Storyboard'), tr('The plan, the motion graph with its takes and code, stills, asset pictures, revision log, the chat’s decisions, and the library look and reference pictures it uses')],
  voice: () => [tr('Voice-over and sound'), tr('The spoken voice-over and its dubs, music and sound effects')],
  chats: () => [tr('Chats'), tr('The chats with the agent about this storyboard: transcripts, pasted pictures and sketches')],
  blender: () => [tr('Blender'), tr('Blender shots, the sequence, look tests and their renders')],
};
/** Parts picked last time, on this computer. */
const PICKED_KEY = 'cs-motion.project-export.parts';
const readPicked = (): ProjectPart[] => { try { const v = JSON.parse(localStorage.getItem(PICKED_KEY) ?? 'null'); return Array.isArray(v) ? v : ['voice']; } catch { return ['voice']; } };

export function ProjectExport({ board, open, onClose }: { board: string; open: boolean; onClose(): void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [summary, setSummary] = useState<ProjectSummary | null>(null);
  const [error, setError] = useState('');
  const [picked, setPicked] = useState<ProjectPart[]>(readPicked);
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
    if (!open) return;
    let alive = true;
    setError('');
    boardApi.project(board).then(s => { if (alive) setSummary(s); }, e => { if (alive) setError((e as Error).message); });
    return () => { alive = false; };
  }, [open, board]);

  const parts = summary?.parts ?? [];
  const has = (id: ProjectPart) => id === 'board' || picked.includes(id);
  const chosen = parts.filter(p => has(p.id) && p.files);
  const total = chosen.reduce((s, p) => s + p.bytes, 0);
  const extra = picked.filter(id => parts.find(p => p.id === id)?.files);
  const toggle = (id: ProjectPart, on: boolean) => {
    const next = on ? [...new Set([...picked, id])] : picked.filter(p => p !== id);
    setPicked(next);
    try { localStorage.setItem(PICKED_KEY, JSON.stringify(next)); } catch { /* a convenience */ }
  };

  return <dialog ref={dialog} className="sb-modal project-export" aria-labelledby="project-export-h" onClose={onClose} onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}>
    <div className="sb-modal-head">
      <div><p className="scene-block-label">{tr('Export project')}</p><h2 id="project-export-h">{summary?.title ?? '…'}</h2></div>
      <button type="button" className="comments-close" aria-label={tr('Close')} title={tr('Close')} onClick={() => dialog.current?.close()}><X className="glyph" /></button>
    </div>
    {error && <p className="error" role="alert">{error}</p>}
    <ul className="project-parts">
      {(summary ? parts : (['board', 'voice', 'chats', 'blender'] as ProjectPart[]).map(id => ({ id, files: 0, bytes: 0 }))).map(p => {
        const [label, about] = LABELS[p.id](), none = !!summary && !p.files;
        return <li key={p.id}>
          <label title={about} className={none ? 'none' : undefined}>
            <input type="checkbox" checked={has(p.id) && !none} disabled={p.id === 'board' || none || !summary} onChange={e => toggle(p.id, e.target.checked)} />
            <span>{label}</span>
            <small>{!summary ? '…' : none ? tr('nothing yet') : `${trn(p.files, '{n} file', '{n} files')} · ${size(p.bytes)}`}</small>
          </label>
        </li>;
      })}
    </ul>
    <div className="actions project-export-actions">
      <small>{summary ? tr('About {size} before packing', { size: size(total) }) : tr('Measuring…')}</small>
      {summary
        ? <a className="go" href={boardApi.projectZip(board, extra)} download title={tr('One file to open this storyboard on another computer, with Import storyboard on its storyboards page. Exported videos are not in it.')} onClick={() => setTimeout(() => dialog.current?.close(), 300)}>{tr('Download project')}</a>
        : <button type="button" className="go" disabled>{tr('Download project')}</button>}
    </div>
  </dialog>;
}
