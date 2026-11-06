// What reviewers wrote through an invite link (src/review/), in the 2D animatic's comments panel beside the creator's
// own comments to the agent, and never mixed with them: a reviewer's comment changes nothing until the creator hands it
// to the agent, which writes it as one of the scene's 2D comments (same moment, same part of the picture) and settles
// the reviewer's. The creator can also answer it, or settle it with no change.
import { useState, type ReactNode } from 'react';
import { tr } from '../i18n/index.ts';
import { planApi } from './api.ts';
import { authorOf } from './share.ts';
import { COMMENT_SECTION_LABELS, pad2, timecode, type Finding, type StoryboardDoc, type StoryboardPatch } from './types.ts';

/** The comments reviewers wrote through invite links, on any scene or on one. */
export const reviewerComments = (doc: StoryboardDoc, scene?: string) =>
  (doc.review?.findings ?? []).filter(f => f.by && f.anchor && f.scenes?.length && (!scene || f.scenes.includes(scene)));

export type CommentTab = 'agent' | 'reviewers';
/** The panel's two kinds of comments, side by side: the creator's to the agent, and the reviewers'. Shown on `tab` when given. */
export function CommentTabs({ agent, reviewers, agentCount, reviewerCount, tab: shown, onTab }: { agent: ReactNode; reviewers: ReactNode; agentCount: number; reviewerCount: number; tab?: CommentTab; onTab?(tab: CommentTab): void }) {
  const [own, setOwn] = useState<CommentTab>('agent');
  const tab = shown ?? own, setTab = (t: CommentTab) => { setOwn(t); onTab?.(t); };
  return <>
    <div className="seg-btns comment-tabs" role="radiogroup" aria-label={tr('Comments shown')}>
      <button type="button" role="radio" aria-checked={tab === 'agent'} onClick={() => setTab('agent')} title={tr('Your comments: the agent applies them in 2D')}>{tr('For the agent')} {agentCount}</button>
      <button type="button" role="radio" aria-checked={tab === 'reviewers'} onClick={() => setTab('reviewers')} title={tr('What reviewers wrote through an invite link: nothing changes until you hand one to the agent')}>{tr('From reviewers')} {reviewerCount}</button>
    </div>
    {tab === 'agent' ? agent : reviewers}
  </>;
}

/** How a comment stands: still to do, closed (applied, done or resolved), or rejected (a run left it unapplied, saying why). */
export type CommentStatus = 'open' | 'closed' | 'rejected';
const STATUS_LABELS: Record<CommentStatus, string> = { open: 'Open', closed: 'Closed', rejected: 'Rejected' };
/** A list's comments by how they stand, one tab each with its count: the open ones first, the others a click away. */
export function StatusTabs({ shown, counts, titles, onShow }: { shown: CommentStatus; counts: Partial<Record<CommentStatus, number>>; titles?: Partial<Record<CommentStatus, string>>; onShow(status: CommentStatus): void }) {
  return <div className="seg-btns status-tabs" role="radiogroup" aria-label={tr('Comments by status')}>
    {(Object.keys(counts) as CommentStatus[]).map(s => <button key={s} type="button" role="radio" aria-checked={shown === s} onClick={() => onShow(s)} title={titles?.[s] && tr(titles[s]!)}>{tr(STATUS_LABELS[s])} {counts[s]}</button>)}
  </div>;
}

/** Where a reviewer's comment points: the picture or the scene at a moment, or (older ones) a line of the plan. */
function whereOf(doc: StoryboardDoc, f: Finding) {
  const a = f.anchor!, s = doc.scenes.find(x => x.id === f.scenes![0])!;
  if (a.at !== undefined) return `${a.area ? tr('Picture') : tr('Scene')} · ${timecode(s.start + a.at)}`;
  return `${tr(COMMENT_SECTION_LABELS[a.section])}${a.item !== undefined ? ` ${pad2(a.item + 1)}` : ''}`;
}
const pct = (n: number) => Math.round(Math.min(1, Math.max(0, n)) * 100);

export default function ReviewerComments({ doc, index, onPatch, onSeek }: {
  doc: StoryboardDoc; index: number;
  onPatch(patch: StoryboardPatch): unknown;
  /** Show a moment (seconds into the video) in the player. */
  onSeek(at: number): void;
}) {
  const scene = doc.scenes[index];
  const [all, setAll] = useState(false);
  const [status, setStatus] = useState<CommentStatus>('open');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [replying, setReplying] = useState<{ id: string; text: string } | null>(null);
  const comments = reviewerComments(doc, all ? undefined : scene.id).slice().sort((a, b) => b.at - a.at);
  const open = comments.filter(f => !f.resolved), settled = comments.filter(f => f.resolved);
  const momentOf = (f: Finding) => { const s = doc.scenes.find(x => x.id === f.scenes![0])!; return s.start + (f.anchor?.at ?? 0); };
  const act = async (id: string, work: () => Promise<unknown>) => {
    setBusy(id); setError('');
    try { await work(); } catch (e) { setError((e as Error).message); } finally { setBusy(''); }
  };
  // Written as the agent reads the creator's own: the words, who asked, and the part of the frame as the player marks it.
  const handOn = (f: Finding) => act(f.id, async () => {
    const s = doc.scenes.find(x => x.id === f.scenes![0])!, a = f.anchor!, start = Math.round(momentOf(f) * 100) / 100;
    const box = a.area && (a.area.w || a.area.h ? a.area : { x: a.area.x - 0.03, y: a.area.y - 0.03, w: 0.06, h: 0.06 });
    const about = a.quote && !a.area && a.section !== 'scene' ? ` About: “${a.quote}”.` : '';
    const text = `${f.text}${about} (${tr('from {name}, a reviewer', { name: authorOf(f) })})${box ? `\n[Area: x ${pct(box.x)}–${pct(box.x + box.w)}%, y ${pct(box.y)}–${pct(box.y + box.h)}% of the frame]` : ''}`;
    await onPatch({ notes: { add: [{ id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, start, end: Math.min(s.end, start + 1), text: text.slice(0, 2000), at: Date.now() }] } });
    await planApi.findings(doc.id, { resolve: { id: f.id, why: 'Handed to the agent as a 2D comment.' } });
  });

  const card = (f: Finding) => <article key={f.id} className={`note-card reviewer-comment${f.resolved ? ' done' : ''}`}>
    <header>
      <button type="button" className="link" onClick={() => onSeek(momentOf(f))} title={tr('Show this moment in the player')}>
        {all ? `${tr('SC')} ${pad2(doc.scenes.findIndex(s => s.id === f.scenes![0]) + 1)} · ` : ''}{whereOf(doc, f)}
      </button>
      <b className="comment-by">{authorOf(f)}</b>
    </header>
    {f.anchor?.quote && !f.anchor.area && f.anchor.section !== 'scene' && <blockquote>{f.anchor.quote}</blockquote>}
    <p className="note-words">{f.text}</p>
    {!!f.replies?.length && <div className="comment-replies">{f.replies.map(r => <p key={r.id}><b className="comment-by">{authorOf(r)}: </b>{r.text}</p>)}</div>}
    {f.resolved && <p className="scene-subtle">{f.resolved.why ?? tr('Resolved')}</p>}
    {replying?.id === f.id && <form className="note-edit-box" onSubmit={e => { e.preventDefault(); const text = replying.text.trim(); if (text) void act(f.id, async () => { await planApi.findings(doc.id, { reply: { id: f.id, text } }); setReplying(null); }); }}>
      <textarea autoFocus rows={2} value={replying.text} onChange={e => setReplying({ id: f.id, text: e.target.value })} aria-label={tr('Your reply')} placeholder={tr('The reviewer sees it on their page.')}
        onKeyDown={e => { if (e.key === 'Escape') setReplying(null); if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) e.currentTarget.form?.requestSubmit(); }} />
      <div className="actions">
        <button type="submit" className="go" disabled={busy === f.id || !replying.text.trim()}>{tr('Reply')}</button>
        <button type="button" className="quiet" onClick={() => setReplying(null)}>{tr('Cancel')}</button>
      </div>
    </form>}
    <div className="actions">
      {f.resolved
        ? <button type="button" className="quiet" disabled={busy === f.id} onClick={() => act(f.id, () => planApi.findings(doc.id, { reopen: f.id }))}>{tr('Reopen')}</button>
        : <>
          <button type="button" className="go" disabled={busy === f.id} onClick={() => handOn(f)} title={tr('Add it to this scene’s comments for the agent, at the same moment and part of the picture, and mark it resolved here')}>{tr('Hand to the agent')}</button>
          {replying?.id !== f.id && <button type="button" className="quiet" onClick={() => setReplying({ id: f.id, text: '' })}>{tr('Reply')}</button>}
          <button type="button" className="quiet" disabled={busy === f.id} onClick={() => act(f.id, () => planApi.findings(doc.id, { resolve: { id: f.id, why: 'Resolved with no change.' } }))} title={tr('Settle it with no change')}>{tr('Resolve')}</button>
        </>}
    </div>
  </article>;

  return <div className="build-panel sections scene-comments-list">
    <div className="seg-btns" role="radiogroup" aria-label={tr('Reviewer comments on')}>
      <button type="button" role="radio" aria-checked={!all} onClick={() => setAll(false)}>{tr('Scene')} {pad2(index + 1)}</button>
      <button type="button" role="radio" aria-checked={all} onClick={() => setAll(true)}>{tr('All scenes')} {reviewerComments(doc).filter(f => !f.resolved).length}</button>
    </div>
    <p className="hint">{tr('What reviewers wrote through an invite link. Nothing changes until you hand a comment to the agent.')}</p>
    {error && <p className="error">{error}</p>}
    <StatusTabs shown={status} counts={{ open: open.length, closed: settled.length }} onShow={setStatus}
      titles={{ open: 'Waiting for you to hand them to the agent, answer or resolve', closed: 'Handed to the agent or resolved with no change' }} />
    {status === 'open'
      ? !open.length && <p className="brief-empty">{all ? tr('No open reviewer comments.') : tr('No open reviewer comments on this scene.')}</p>
      : !settled.length && <p className="brief-empty">{all ? tr('No closed reviewer comments.') : tr('No closed reviewer comments on this scene.')}</p>}
    {(status === 'open' ? open : settled).map(card)}
  </div>;
}
