// A scene, a chapter or the whole video reviewed and improved by two agents in turn (tools/chat/review-loop.ts): the
// icon on a chapter's name in the scene strip, or the one in the 2D animatic's top row for the whole video, opens a
// dialog for what it reviews, the creator's aim and pictures of how it should look; it starts in a chat of its own,
// which opens in the drawer, so the reviewer's comments and the fixer's changes can be watched as they come (and taken
// back there). The comments show on the frame as the creator's do, with the part of a picture each points at. On a
// motion graph it can work on one version (a take beside the one that plays, a copy of a shot), changing it alone.
import { ScanEye, X } from 'lucide-react';
import { useEffect, useRef, useState, type ClipboardEvent } from 'react';
import { CLAUDE_MODELS } from '../agents/claude.ts';
import { chatApi } from '../chat/api.ts';
import { openChat } from '../chat/context.ts';
import { LOOP_REFS, LOOP_ROUNDS, MAX_IMAGE_BYTES, MAX_LOOP_BRIEF, SPECIALIST_LABEL, SPECIALISTS, type LoopScope, type Specialist } from '../chat/types.ts';
import { tr } from '../i18n/index.ts';
import { useMotionPlayback } from '../mg/playback.ts';
import { motionApi } from './api.ts';
import { useEngine } from './engine.tsx';
import { pad2, sceneLookOf, type StoryboardDoc } from './types.ts';

/** What each of the reviewer's specialists judges, as its checkbox's tooltip. */
const SPEC_TIP: Record<Specialist, string> = {
  teacher: 'Does it explain without sound: a silent read of the frames first, then cause and effect, words against picture, accuracy. Looks first; the others wait until its comments are settled.',
  art: 'The design language: one colour one meaning, palette and finish, the same thing drawn the same in every scene, your pictures.',
  staging: 'What stands where: overlaps (the plan from above), floating, clipped or torn words, tags off their things, artifacts.',
  motion: 'Between frames: pops, camera cuts that jump in one frame, holds, timing on the words.',
};

interface Picture { data: string; name?: string }
const readData = (blob: Blob) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => no(r.error); r.readAsDataURL(blob); });

/** The icon that opens the dialog, on what it was clicked: a chapter (with the scene at the playhead), or the whole video. */
export function ReviewLoopButton({ doc, scope, chapter, scene, className = 'scene-chapter-action' }: { doc: StoryboardDoc; scope: LoopScope; chapter?: string; scene?: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const name = scope === 'video' ? tr('the whole video') : doc.chapters.find(c => c.id === chapter)?.name ?? chapter;
  const label = `${tr('Review & improve')}: ${name}`;
  return <>
    <button type="button" className={className} title={label} aria-label={label} data-tooltip={className.includes('head-icon') ? label : undefined} onClick={() => setOpen(true)}>
      <ScanEye className={className.includes('head-icon') ? undefined : 'glyph'} />
    </button>
    {open && <ReviewLoopDialog doc={doc} start={{ scope, chapter, scene }} onClose={() => setOpen(false)} />}
  </>;
}

function ReviewLoopDialog({ doc, start, onClose }: { doc: StoryboardDoc; start: { scope: LoopScope; chapter?: string; scene?: string }; onClose(): void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const choice = useEngine({ tools: true });
  useEffect(() => { dialog.current?.showModal(); }, []);
  // a whole video is its scenes drawn so far (a take of the motion graph, not the draft one made from the plan, or in the
  // 2D look), as the loop takes them
  const played = useMotionPlayback(doc.id);
  const drawn = doc.scenes.filter(s => !(played.get(s.id)?.motion.endsWith('@draft') ?? true) || !!sceneLookOf(doc, s.id)?.scenes[s.id]), drawnChapters = new Set(drawn.map(s => s.chapter)).size;
  const [scope, setScope] = useState<LoopScope>(start.scope);
  const [chapter, setChapter] = useState(start.chapter ?? doc.scenes.find(s => s.id === start.scene)?.chapter ?? doc.chapters[0]?.id ?? '');
  const [scene, setScene] = useState(start.scene ?? doc.scenes.find(s => s.chapter === start.chapter)?.id ?? doc.scenes[0]?.id ?? '');
  const [brief, setBrief] = useState('');
  const [pictures, setPictures] = useState<Picture[]>([]);
  const [rounds, setRounds] = useState(LOOP_ROUNDS);
  // which of the reviewer's specialists look (the teacher first, the others once its comments are settled)
  const [specs, setSpecs] = useState<Specialist[]>([...SPECIALISTS]);
  // the reviewer's own Claude model: it looks and judges, so a stronger one than the fixer's can pay for itself in rounds
  const [reviewerModel, setReviewerModel] = useState('claude-fable-5-2');
  // the takes it can work on instead of those that play: one version, changed alone
  const [takes, setTakes] = useState<Awaited<ReturnType<typeof motionApi.takes>>['takes']>([]);
  useEffect(() => { let on = true; motionApi.takes(doc.id).then(r => { if (on) setTakes(r.takes); }, () => undefined); return () => { on = false; }; }, [doc.id]);
  const [take, setTake] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const add = async (files: (File | Blob)[]) => {
    setError('');
    const room = LOOP_REFS - pictures.length, taken = files.filter(f => f.type.startsWith('image/')).slice(0, room);
    if (files.length > room) setError(tr('At most {n} pictures.', { n: LOOP_REFS }));
    const big = taken.find(f => f.size > MAX_IMAGE_BYTES);
    if (big) { setError(tr('A picture is at most {n} MB.', { n: Math.round(MAX_IMAGE_BYTES / 1_000_000) })); return; }
    const read = await Promise.all(taken.map(async f => ({ data: await readData(f), ...(f instanceof File && f.name && { name: f.name }) })));
    setPictures(p => [...p, ...read].slice(0, LOOP_REFS));
  };
  const onPaste = (e: ClipboardEvent) => {
    const files = [...e.clipboardData.items].filter(i => i.kind === 'file' && i.type.startsWith('image/')).map(i => i.getAsFile()).filter((f): f is File => !!f);
    if (files.length) { e.preventDefault(); void add(files); }
  };

  const inScope = scope === 'scene' ? [scene] : scope === 'chapter' ? doc.scenes.filter(s => s.chapter === chapter).map(s => s.id) : doc.scenes.map(s => s.id);
  const versions = takes.filter(t => (t.span ?? [t.scene]).some(id => inScope.includes(id))), picked = versions.find(t => t.key === take);
  const its = picked ? picked.span ?? [picked.scene] : [];
  // how many answers it may take at most: a whole video goes chapter by chapter, after a first look when it has an aim
  const parts = scope === 'video' ? (picked ? new Set(doc.scenes.filter(s => its.includes(s.id)).map(s => s.chapter)).size : drawnChapters) : 1, survey = scope === 'video' && (!!brief.trim() || !!pictures.length) ? 1 : 0;
  // each specialist reviews and checks on its own (the teacher twice in its review: its silent read first)
  const most = survey + specs.length * parts + (specs.includes('teacher') ? parts : 0) + rounds * (parts + specs.length * (parts + (scope === 'video' ? 1 : 0)));
  const why = !choice.ready ? tr('Pick an engine that is connected first') : !choice.vision ? tr('The engine picked cannot look at pictures')
    : scope === 'video' && !drawn.length && !picked ? tr('No scene of the video is drawn yet') : !specs.length ? tr('Pick at least one reviewer') : '';
  const go = async () => {
    setBusy(true); setError('');
    try {
      const { chat } = await chatApi.reviewLoop(doc.id, {
        scope, ...(scope === 'chapter' && { chapter }), ...(scope === 'scene' && { scene }), ...(picked && { take: picked.key }), ...(brief.trim() && { brief: brief.trim() }),
        ...(pictures.length && { images: pictures }), rounds, ...(specs.length < SPECIALISTS.length && { specialists: specs }), engine: { engine: choice.engine, model: choice.model || 'opus', ...(choice.effort && { effort: choice.effort }) },
        ...(choice.engine === 'claude' && reviewerModel && { reviewer: { engine: 'claude', model: reviewerModel, ...(choice.effort && { effort: choice.effort }) } }),
      });
      openChat(chat.id);
      dialog.current?.close();
    } catch (e) { setError((e as Error).message); setBusy(false); }
  };
  const sc = (id: string) => { const i = doc.scenes.findIndex(s => s.id === id); return `SC ${pad2(i + 1)} ${doc.scenes[i]?.title ?? id}`; };

  return <dialog ref={dialog} className="sb-modal review-loop" aria-labelledby="review-loop-h" onClose={onClose} onPaste={onPaste} onClick={e => { if (e.target === e.currentTarget && !busy) dialog.current?.close(); }}>
    <div className="sb-modal-head">
      <div><p className="scene-block-label">{tr('Review loop')}</p><h2 id="review-loop-h">{tr('Review & improve')}</h2></div>
      <button type="button" className="comments-close" aria-label={tr('Close')} title={tr('Close')} disabled={busy} onClick={() => dialog.current?.close()}><X className="glyph" /></button>
    </div>
    <p className="scene-subtle">{tr('Reviewers look at the important frames, each for its own kind of fault, and comment on areas of them, against your aim and pictures when you give them; a fixer carries the comments out; each reviewer checks the fixes to its comments and opens again what is still wrong. Every change can be taken back from the chat.')}</p>
    <fieldset className="review-loop-scope">
      <legend className="field-label">{tr('What it reviews')}</legend>
      <label className="check"><input type="radio" name="loop-scope" checked={scope === 'scene'} disabled={busy} onChange={() => setScope('scene')} /><span>{tr('One scene')}</span>
        <select value={scene} disabled={busy || scope !== 'scene'} onChange={e => setScene(e.target.value)}>{doc.scenes.map(s => <option key={s.id} value={s.id}>{sc(s.id)}</option>)}</select></label>
      <label className="check"><input type="radio" name="loop-scope" checked={scope === 'chapter'} disabled={busy} onChange={() => setScope('chapter')} /><span>{tr('A chapter')}</span>
        <select value={chapter} disabled={busy || scope !== 'chapter'} onChange={e => setChapter(e.target.value)}>{doc.chapters.map((c, i) => <option key={c.id} value={c.id}>{i + 1}. {c.name}</option>)}</select></label>
      <label className="check"><input type="radio" name="loop-scope" checked={scope === 'video'} disabled={busy} onChange={() => setScope('video')} /><span>{tr('The whole video')}</span>
        <span className="scene-subtle">{drawn.length < doc.scenes.length ? tr('The {n} scenes drawn so far, in {k} chapters, chapter by chapter', { n: drawn.length, k: drawnChapters }) : tr('Every scene, chapter by chapter')}</span></label>
    </fieldset>
    {versions.length > 0 && <label className="review-loop-take">
      <span className="field-label">{tr('Which version')}</span>
      <select value={picked?.key ?? ''} disabled={busy} onChange={e => setTake(e.target.value)}>
        <option value="">{tr('The takes that play')}</option>
        {versions.map(t => <option key={t.key} value={t.key}>{t.key}{t.span ? ` · ${tr('one shot through {n} scenes', { n: t.span.length })}` : ''}{t.plays.length ? ` · ${tr('plays')}` : ''}</option>)}
      </select>
    </label>}
    {picked && <p className="scene-subtle">{tr('The fixer changes {take} alone, never what other takes share (the board\'s parts and look, the plan).', { take: picked.key })}</p>}
    <label>
      <span className="field-label">{tr('What it aims for')} <span>{tr('Optional: without it, the reviewer looks for what is wrong')}</span></span>
      <textarea value={brief} rows={3} maxLength={MAX_LOOP_BRIEF} disabled={busy} onChange={e => setBrief(e.target.value)}
        placeholder={tr('For example: Match the pictures as closely as you can in style, materials and lighting.')} />
    </label>
    <div>
      <span className="field-label">{tr('Pictures of how it should look')} <span>{tr('Optional: paste, drop or pick up to {n}', { n: LOOP_REFS })}</span></span>
      <div className="review-loop-pics" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); void add([...e.dataTransfer.files]); }}>
        {pictures.map((p, i) => <figure key={i}>
          <img src={p.data} alt={p.name ?? tr('Reference picture')} />
          <button type="button" className="comments-close" aria-label={tr('Remove')} title={tr('Remove')} disabled={busy} onClick={() => setPictures(ps => ps.filter((_, k) => k !== i))}><X className="glyph" /></button>
        </figure>)}
        {pictures.length < LOOP_REFS && <label className="review-loop-pick"><input type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple disabled={busy}
          onChange={e => { void add([...(e.target.files ?? [])]); e.target.value = ''; }} /><span>{tr('Add pictures')}</span></label>}
      </div>
    </div>
    <label className="review-loop-rounds">
      <span className="field-label">{tr('Rounds of fixes')}</span>
      {/* 0: review only, the comments wait for you and nothing is changed */}
      <select value={rounds} disabled={busy} onChange={e => setRounds(Number(e.target.value))}>{Array.from({ length: LOOP_ROUNDS + 1 }, (_, i) => <option key={i} value={i}>{i ? i : tr('0 · review only')}</option>)}</select>
    </label>
    <fieldset className="review-loop-scope review-loop-specs">
      <legend className="field-label">{tr('Reviewers')}</legend>
      {SPECIALISTS.map(sp => <label key={sp} className="check" title={tr(SPEC_TIP[sp])}>
        <input type="checkbox" checked={specs.includes(sp)} disabled={busy} onChange={e => setSpecs(v => SPECIALISTS.filter(x => (x === sp ? e.target.checked : v.includes(x))))} />
        <span>{tr(SPECIALIST_LABEL[sp])}</span></label>)}
    </fieldset>
    <label className="review-loop-rounds" title={tr('The reviewer sees each scene\'s important frames with its task, then judges them; the fixer works on the engine picked above.')}>
      <span className="field-label">{tr('Reviewer')}</span>
      <select value={choice.engine === 'claude' ? reviewerModel : ''} disabled={busy || choice.engine !== 'claude'} onChange={e => setReviewerModel(e.target.value)}>
        <option value="">{tr('Same as the fixer')}</option>
        {CLAUDE_MODELS.map(m => <option key={m.id} value={m.id}>{m.label}</option>)}
      </select>
    </label>
    <p className="scene-subtle">{tr('At most {n} answers, each a model call with the engine picked; it stops as soon as nothing is open.', { n: most })}</p>
    {why && <p className="scene-subtle">{why}</p>}
    {error && <p className="error">{error}</p>}
    <div className="beat-move-actions">
      <button type="button" className="quiet" disabled={busy} onClick={() => dialog.current?.close()}>{tr('Cancel')}</button>
      <button type="button" className="go" disabled={busy || !!why} onClick={() => void go()}>{busy ? tr('Starting…') : tr('Start')}</button>
    </div>
  </dialog>;
}
