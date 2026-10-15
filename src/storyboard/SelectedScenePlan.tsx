import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { engineOf } from '../voice/engines.ts';
import { trackVersion, voiceApi, voiceUrl, type VoiceStatus } from '../voice/api.ts';
import { planApi } from './api.ts';
import { boardBudget } from './ElevenVoice.tsx';
import { narrationClipId } from './narration.ts';
import SceneVersions from './SceneVersions.tsx';
import { Cell, Chips, SectionHead } from './Sections.tsx';
import { chapterText, sceneText } from './plan-text.ts';
import { clipMatches } from './voice-timing.ts';
import { COMMENT_SECTION_LABELS, durationOf, isPause, pad2, timecode, visualLine, type CommentSection, type Finding, type FindingAnchor, type StoryboardDoc } from './types.ts';

interface Props {
  doc: StoryboardDoc;
  index: number;
  active: boolean;
  voice: VoiceStatus | null;
  voiceError: string;
  onVoiceRefresh(): Promise<unknown>;
  onRefresh(): void;
  onSeek(time: number): void;
  /** Move the playhead without leaving the Plan workspace. */
  onCue(time: number): void;
}

interface Target extends FindingAnchor { label: string }
type WorkStage = 'Thinking' | 'Saving' | 'Finishing';

const sectionLabel = COMMENT_SECTION_LABELS;

const targetOf = (section: CommentSection, quote?: string, item?: number): Target => ({ section, ...(item !== undefined && { item }), ...(quote?.trim() && { quote: quote.trim() }), label: item === undefined ? sectionLabel[section] : `${sectionLabel[section]} · ${pad2(item + 1)}` });

function ActionIcon({ kind, disabled, onClick }: { kind: 'comment' | 'edit'; disabled?: boolean; onClick(): void }) {
  const label = kind === 'comment' ? 'Comment' : 'Edit';
  return <button type="button" className="scene-icon-action" disabled={disabled} onClick={onClick} aria-label={label} data-tooltip={label}>
    {kind === 'comment'
      ? <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4.25 3.75h11.5a1.5 1.5 0 0 1 1.5 1.5v7.25a1.5 1.5 0 0 1-1.5 1.5H9l-4.25 3v-3H4.25a1.5 1.5 0 0 1-1.5-1.5V5.25a1.5 1.5 0 0 1 1.5-1.5Z" /></svg>
      : <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m4 13.75-.75 3 3-.75 9.4-9.4-2.25-2.25L4 13.75Zm8.35-8.35 2.25 2.25" /></svg>}
  </button>;
}

/** Copies text made on click to the clipboard, and says so for a moment. */
function CopyButton({ label, tip, text }: { label: string; tip: string; text(): string }) {
  const [state, setState] = useState<'' | 'done' | 'failed'>('');
  const copy = async () => {
    try { await navigator.clipboard.writeText(text()); setState('done'); } catch { setState('failed'); }
    setTimeout(() => setState(''), 1800);
  };
  return <button type="button" className="comment-count copy-plan" title={tip} onClick={() => void copy()}>
    <svg viewBox="0 0 20 20" aria-hidden="true"><rect x="7" y="7" width="9.5" height="9.5" rx="1.5" /><path d="M13 7V4.5A1.5 1.5 0 0 0 11.5 3h-7A1.5 1.5 0 0 0 3 4.5v7A1.5 1.5 0 0 0 4.5 13H7" /></svg>
    {state === 'done' ? 'Copied' : state === 'failed' ? 'Could not copy' : label}
  </button>;
}

function commentsPrompt(comments: Finding[]) {
  return [
    'Apply the creator comments below to this scene now. Keep every unrelated fact, example, timing cue, and requirement unchanged.',
    ...comments.map((comment, i) => {
      const where = comment.anchor ? sectionLabel[comment.anchor.section] : 'Scene';
      const quote = comment.anchor?.quote ? ` About: “${comment.anchor.quote}”.` : '';
      const replies = comment.replies?.length ? ` Follow-up: ${comment.replies.map(r => r.text).join(' ')}` : '';
      return `${i + 1}. ${where}.${quote} Request: ${comment.text}.${replies}`;
    }),
  ].join('\n');
}

function Thread({ finding, selected, busy, onSelect, onReply, onResolve, onApply }: {
  finding: Finding; selected: boolean; busy: boolean;
  onSelect(): void; onReply(text: string): Promise<void>; onResolve(): Promise<void>; onApply(): Promise<void>;
}) {
  const [reply, setReply] = useState('');
  const open = !finding.resolved;
  return <article className={`scene-comment${open ? '' : ' resolved'}`}>
    <label className="comment-select">
      {open && <input type="checkbox" checked={selected} disabled={busy} onChange={onSelect} aria-label={`Select comment: ${finding.text}`} />}
      <span>{finding.by && <b className="comment-by" title="Written through an invite link">{finding.by} · </b>}{finding.anchor ? sectionLabel[finding.anchor.section] : 'Scene'}</span>
    </label>
    {finding.anchor?.quote && <blockquote>{finding.anchor.quote}</blockquote>}
    <p className="comment-text">{finding.text}</p>
    {!!finding.replies?.length && <div className="comment-replies">{finding.replies.map(r => <p key={r.id}>{r.by && <b className="comment-by">{r.by}: </b>}{r.text}</p>)}</div>}
    {open ? <>
      <div className="comment-actions">
        <button className="quiet" disabled={busy} onClick={onApply}>Apply</button>
        <button className="quiet" disabled={busy} onClick={onResolve}>Resolve</button>
      </div>
      <form className="comment-reply" onSubmit={async e => { e.preventDefault(); if (!reply.trim()) return; await onReply(reply); setReply(''); }}>
        <input value={reply} disabled={busy} onChange={e => setReply(e.target.value)} placeholder="Reply…" aria-label="Reply to comment" />
        <button className="quiet" disabled={busy || !reply.trim()}>Reply</button>
      </form>
    </> : <p className="comment-status">Resolved{finding.resolved?.revision !== undefined ? ` in revision ${finding.resolved.revision}` : ''}</p>}
  </article>;
}

export default function SelectedScenePlan({ doc, index, active, voice, voiceError, onVoiceRefresh, onRefresh, onSeek, onCue }: Props) {
  const scene = doc.scenes[index], revision = doc.review?.revision ?? 0;
  const [composer, setComposer] = useState<Target | null>(null);
  const [comment, setComment] = useState('');
  const [change, setChange] = useState<Target | null>(null);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [instruction, setInstruction] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [stage, setStage] = useState<WorkStage | null>(null);
  const [workingLabel, setWorkingLabel] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [playing, setPlaying] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);
  const comments = (doc.review?.findings ?? []).filter(f => f.anchor && f.scenes?.includes(scene.id));
  const openComments = comments.filter(f => !f.resolved);
  const busy = !!stage;

  useEffect(() => {
    setComposer(null); setChange(null); setCommentsOpen(false); setComment(''); setInstruction(''); setSelected(new Set()); setError(''); setNotice('');
    audio.current?.pause(); audio.current = null; setPlaying(false);
  }, [scene.id]);
  useEffect(() => () => { audio.current?.pause(); }, []);
  useEffect(() => {
    if (!active) { audio.current?.pause(); setPlaying(false); setCommentsOpen(false); }
  }, [active]);
  useEffect(() => setSelected(old => new Set([...old].filter(id => openComments.some(f => f.id === id)))), [doc.review?.findings]);

  const manifest = voice?.manifest;
  const playable = useMemo(() => !!manifest?.track && scene.voiceTiming?.signature === JSON.stringify(scene.narration) && scene.narration.every(n => {
    if (isPause(n)) return true;
    return clipMatches(doc, scene, n.id, manifest.clips.find(c => c.id === narrationClipId(scene.id, n.id)));
  }), [doc, scene, manifest]);
  const voiceJob = voice?.job?.board === doc.id && voice.job.kind !== 'preview' ? voice.job : null;
  const voiceReady = voice?.engines?.[engineOf(doc.voice)]?.ready ?? voice?.ready ?? false;
  const voiceProgress = voiceJob ? Math.round(100 * voiceJob.done.length / Math.max(1, voiceJob.total)) : 0;

  const openComposer = (target: Target) => { setCommentsOpen(true); setChange(null); setComposer(target); setComment(''); setError(''); };
  const openChange = (target: Target) => { setCommentsOpen(true); setComposer(null); setChange(target); setInstruction(''); setError(''); };
  const captureSelection = () => {
    const selection = window.getSelection()?.toString().trim();
    if (selection) openComposer(targetOf('narration', selection.slice(0, 2000)));
  };
  const addComment = async () => {
    if (!composer || !comment.trim()) return;
    setError('');
    try {
      await planApi.findings(doc.id, { add: { kind: 'note', text: comment.trim(), scenes: [scene.id], anchor: { section: composer.section, ...(composer.item !== undefined && { item: composer.item }), ...(composer.quote && { quote: composer.quote }) } } });
      setComposer(null); setComment(''); onRefresh();
    } catch (e) { setError((e as Error).message); }
  };
  const findingChange = async (request: Parameters<typeof planApi.findings>[1]) => {
    setError('');
    try { await planApi.findings(doc.id, request); onRefresh(); }
    catch (e) { setError((e as Error).message); }
  };

  const runRewrite = async (prompt: string, label: string, applied: Finding[] = []) => {
    setError(''); setNotice(''); setWorkingLabel(label); setStage('Thinking');
    try {
      const proposal = await planApi.rewrite(doc.id, scene.id, prompt);
      setStage('Saving');
      const result = await planApi.edit(doc.id, {
        revision: proposal.revision, scene: scene.id, edit: proposal.edit, author: 'rewrite', rewrite: proposal,
        note: applied.length ? `Applied ${applied.length} scene comment${applied.length === 1 ? '' : 's'}.` : prompt.slice(0, 2000),
      });
      setStage('Finishing');
      for (const finding of applied) await planApi.findings(doc.id, { resolve: { id: finding.id } });
      const narrationChanged = JSON.stringify(result.doc.scenes.find(s => s.id === scene.id)?.narration) !== JSON.stringify(scene.narration);
      setSelected(new Set()); setChange(null); setInstruction('');
      setNotice(`Plan updated · 2D preview needs updating${narrationChanged ? ' · Voice-over needs updating' : ''}`);
      onRefresh();
    } catch (e) { setError((e as Error).message); }
    finally { setStage(null); setWorkingLabel(''); }
  };
  const applyFindings = (items: Finding[]) => items.length ? runRewrite(commentsPrompt(items), items.length === 1 ? 'Applying comment' : `Applying ${items.length} comments`, items) : Promise.resolve();
  const runChange = () => change && instruction.trim() ? runRewrite(`Change only ${change.label.toLowerCase()}: ${instruction.trim()} Keep unrelated parts of the scene unchanged.`, `Updating ${change.label.toLowerCase()}`) : Promise.resolve();

  const playVoice = () => {
    if (playing) { audio.current?.pause(); audio.current = null; setPlaying(false); return; }
    if (!manifest?.track || !playable) return;
    const next = new Audio(voiceUrl(doc.id, manifest.track, trackVersion(manifest)));
    const stop = () => { next.pause(); if (audio.current === next) { audio.current = null; setPlaying(false); } };
    next.onloadedmetadata = () => { next.currentTime = scene.start; next.play().catch(e => { stop(); setError((e as Error).message); }); };
    next.ontimeupdate = () => { if (next.currentTime >= scene.end) stop(); };
    next.onended = stop; next.onerror = () => { stop(); setError('Could not play this section. Generate its voice-over again.'); };
    audio.current = next; setPlaying(true);
  };
  const generateVoice = async () => {
    setError('');
    try {
      const budget = await boardBudget(doc, scene.narration.flatMap(n => 'say' in n ? [narrationClipId(scene.id, n.id)] : []));
      if (!budget) return;
      await voiceApi.generateSection(doc.id, scene.id, budget); await onVoiceRefresh();
    }
    catch (e) { setError((e as Error).message); }
  };

  const sectionActions = (target: Target) => <div className="scene-section-actions">
    <ActionIcon kind="comment" disabled={busy} onClick={() => openComposer(target)} />
    <ActionIcon kind="edit" disabled={busy} onClick={() => openChange(target)} />
  </div>;
  const itemActions = (target: Target) => <span className="item-actions">
    <ActionIcon kind="comment" disabled={busy} onClick={() => openComposer(target)} />
    <ActionIcon kind="edit" disabled={busy} onClick={() => openChange(target)} />
  </span>;
  const commented = (section: CommentSection) => openComments.some(f => f.anchor?.section === section) ? ' has-comments' : '';
  const chapter = doc.chapters.findIndex(c => c.id === scene.chapter);
  const duration = durationOf(scene);

  return <div className="scene-review sections" style={{ '--cat': doc.categories[scene.category]?.color } as CSSProperties}>
    <div className="scene-review-head">
      <div><p className="scene-eyebrow">Scene {pad2(index + 1)} · {doc.categories[scene.category]?.label}</p><h2>{scene.title}</h2>
        <p className="scene-meta">{chapter >= 0 ? `Chapter ${chapter + 1} · ${doc.chapters[chapter].title} · ` : ''}{timecode(scene.start)}–{timecode(scene.end)} · {duration.toFixed(1)} s</p></div>
      <div className="scene-head-status">
        <CopyButton label="Copy scene" tip="Copy this scene's plan to the clipboard: role, narration, what viewers see, on-screen text, must preserve and open comments" text={() => sceneText(doc, index, 1)} />
        {chapter >= 0 && <CopyButton label="Copy chapter" tip={`Copy every scene of chapter ${chapter + 1}, ${doc.chapters[chapter].title}, to the clipboard`} text={() => chapterText(doc, scene.chapter)} />}
        <button className="comment-count" aria-expanded={commentsOpen} onClick={() => setCommentsOpen(open => !open)}>
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4.25 3.75h11.5a1.5 1.5 0 0 1 1.5 1.5v7.25a1.5 1.5 0 0 1-1.5 1.5H9l-4.25 3v-3H4.25a1.5 1.5 0 0 1-1.5-1.5V5.25a1.5 1.5 0 0 1 1.5-1.5Z" /></svg>
          Comments <span>{openComments.length}</span>
        </button>
      </div>
    </div>

    <SceneVersions doc={doc} index={index} onRefresh={onRefresh} onSeek={onCue} />

    {stage && <div className="scene-work" role="status"><span className="scene-spinner" /> <b>{workingLabel}</b><span>{stage === 'Thinking' ? 'Writing the change…' : stage === 'Saving' ? 'Saving revision…' : 'Updating comments…'}</span></div>}
    {notice && <div className="scene-notice" role="status">{notice}</div>}

    <div className="scene-review-grid">
      <section className={`new-sec scene-block scene-role${commented('role')}`}>
        <SectionHead n={1} title="Role in the explanation" tip="What this scene does for the argument, and how it hands over to the next">{sectionActions(targetOf('role'))}</SectionHead>
        <div className="points-grid four">
          <Cell label="Purpose" tip="What the scene is for">{scene.purpose ? <Chips items={[scene.purpose]} /> : undefined}</Cell>
          <Cell label="Assumes" tip="What the viewer already has here">{scene.assumes?.length ? <Chips items={scene.assumes} /> : undefined}</Cell>
          <Cell label="Establishes" tip="What the viewer has after it">{scene.establishes?.length ? <Chips items={scene.establishes} /> : undefined}</Cell>
          <Cell label={index < doc.scenes.length - 1 ? `Into scene ${pad2(index + 2)}` : 'Ends the video'} tip={index < doc.scenes.length - 1 ? 'How this scene leads into the next' : 'How the video closes'}>
            {scene.link ? <ul className="chips"><li className={`chip${/^no link/i.test(scene.link) ? ' missing' : ''}`}><span className="chip-text">{scene.link}</span></li></ul> : undefined}
          </Cell>
        </div>
      </section>

      <main className="scene-content">
        <div className="scene-content-column">
        <section className={`new-sec scene-block${commented('narration')}`}>
          <SectionHead n={2} title="Narration" tip="What the viewer hears. Select words to comment on them."><div className="scene-header-actions">
            {playable && <button className="voice-action" onClick={playVoice}>{playing ? '■ Stop' : '▶ Play voice-over'}</button>}
            {!playable && !!manifest?.track && !voiceJob && <span className="voice-status-pill" title="The saved voice-over no longer matches this narration.">Voice-over outdated</span>}
            {!playable && <button className="voice-action" disabled={!!voiceJob || !voiceReady} onClick={generateVoice}>{voiceJob ? `Generating ${voiceProgress}%` : manifest?.track ? 'Update voice-over' : 'Generate voice-over'}</button>}
            {sectionActions(targetOf('narration'))}
          </div></SectionHead>
          <div className="scene-narration" onMouseUp={captureSelection}>
            {scene.narration.map(n => isPause(n) ? <span className="narration-pause" key={n.id}>Visual pause · {n.pause}</span> : <p key={n.id}>{n.say}</p>)}
          </div>
          {voiceError && <p className="error">{voiceError}</p>}
        </section>

        {!!scene.onScreen.length && <section className={`new-sec scene-block${commented('onScreen')}`}>
          <SectionHead n={4} title="On-screen text" tip="The exact words shown in the frame" count={scene.onScreen.length}>{sectionActions(targetOf('onScreen'))}</SectionHead>
          <ul className="chips inline">{scene.onScreen.map((text, item) => <li key={`${item}-${text}`} className="chip screen-chip">
            <span className="chip-text">{text}</span>{itemActions(targetOf('onScreen', text, item))}
          </li>)}</ul>
        </section>}
        </div>

        <div className="scene-content-column">
        {!!scene.visuals.length && <section className={`new-sec scene-block${commented('visuals')}`}>
          <SectionHead n={3} title="What viewers see" tip="Visual moments in order. Times are seconds into this scene; click one to jump there." count={scene.visuals.length}>{sectionActions(targetOf('visuals'))}</SectionHead>
          <ol className="chips">{scene.visuals.map((value, item) => { const line = visualLine(value); return <li key={`${item}-${value}`} className="chip">
            {line.at !== undefined ? <button className="moment-time" onClick={() => onSeek(scene.start + line.at!)}>{line.at.toFixed(1)} s</button> : <span className="moment-index">{pad2(item + 1)}</span>}
            <span className="chip-text">{line.text}</span>{itemActions(targetOf('visuals', line.text, item))}
          </li>; })}</ol>
        </section>}

        {!!scene.keep?.length && <section className={`new-sec scene-block${commented('keep')}`}>
          <SectionHead n={5} title="Must preserve" tip="Requirements every version of this scene must keep true" count={scene.keep.length}>{sectionActions(targetOf('keep'))}</SectionHead>
          <ul className="chips">{scene.keep.map((text, item) => <li key={`${item}-${text}`} className="chip">
            <span className="chip-text">{text}</span>{itemActions(targetOf('keep', text, item))}
          </li>)}</ul>
        </section>}
        </div>
      </main>

      {commentsOpen && <aside className="scene-comments" aria-label="Scene comments">
        <div className="comments-head"><div><p className="scene-block-label">Comments</p><h3>Scene {pad2(index + 1)}</h3></div><div className="comments-head-actions"><span>{openComments.length} open</span><button className="comments-close" aria-label="Close comments" title="Close comments" onClick={() => setCommentsOpen(false)}>×</button></div></div>

        {composer && <div className="comment-compose">
          <p><b>Comment on {composer.label}</b></p>{composer.quote && <blockquote>{composer.quote}</blockquote>}
          <textarea autoFocus rows={3} value={comment} onChange={e => setComment(e.target.value)} placeholder="What should the creator know?" />
          <div className="comment-actions"><button className="quiet" onClick={() => setComposer(null)}>Cancel</button><button disabled={!comment.trim()} onClick={addComment}>Comment</button></div>
        </div>}

        {change && <div className="change-compose">
          <p><b>Change {change.label}</b></p>{change.quote && <blockquote>{change.quote}</blockquote>}
          <textarea autoFocus rows={4} value={instruction} disabled={busy} onChange={e => setInstruction(e.target.value)} placeholder="Describe the result you want…" />
          <p className="scene-subtle">Apply starts the change immediately and saves a new revision.</p>
          <div className="comment-actions"><button className="quiet" disabled={busy} onClick={() => setChange(null)}>Cancel</button><button className="go" disabled={busy || !instruction.trim()} onClick={runChange}>Apply change</button></div>
        </div>}

        {!composer && !change && !comments.length && <div className="comments-empty"><span>✦</span><p>Select text or use Comment beside any section to start a thread.</p></div>}
        <div className="comment-list">{comments.map(f => <Thread key={f.id} finding={f} selected={selected.has(f.id)} busy={busy}
          onSelect={() => setSelected(old => { const next = new Set(old); if (next.has(f.id)) next.delete(f.id); else next.add(f.id); return next; })}
          onReply={text => findingChange({ reply: { id: f.id, text } })}
          onResolve={() => findingChange({ resolve: { id: f.id, why: 'Resolved without changing the plan.' } })}
          onApply={() => applyFindings([f])} />)}</div>
        {!!openComments.length && <div className="apply-comments">
          <button className="go" disabled={busy || !selected.size} onClick={() => applyFindings(openComments.filter(f => selected.has(f.id)))}>Apply selected comments ({selected.size})</button>
          <button className="text-action" disabled={busy} onClick={() => setSelected(new Set(openComments.map(f => f.id)))}>Select all</button>
        </div>}
        {error && <p className="error" role="alert">{error}</p>}
      </aside>}
    </div>
    <p className="scene-revision">Plan revision {revision}</p>
  </div>;
}
