// The explorer: a few genuinely different ideas for a thing's picture or a scene's staging, each drawn in the look on
// one scene, side by side; picking one changes the look (src/storyboard/explore.ts, tools/explore-job.ts).
import { useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { lang, tr } from '../i18n/index.ts';
import { andSpend } from '../agents/spend.ts';
import { exploreApi } from './api.ts';
import { EngineNote, useEngine } from './engine.tsx';
import { EXPLORE_COUNT, MAX_EXPLORE_ASK, type Exploration, type ExploreKind, type ExploreOption, type ExploreStatus } from './explore.ts';
import { SceneLoop, type Look2DRun } from './Look2D.tsx';
import { drawnInLook } from './sketches/index.ts';
import { pad2, type Look2D, type StoryboardDoc } from './types.ts';

export interface ExploreAsk { kind: ExploreKind; scene: string; thing?: string }

/** One idea: its drawing playing on hover, what it is, what the narration would need, and using it. */
function OptionCard({ doc, look, e, o, index, busy, onPick }: { doc: StoryboardDoc; look: Look2D; e: Exploration; o: ExploreOption; index: number; busy: boolean; onPick(): void }) {
  const [playing, setPlaying] = useState(false);
  // The scene drawn with this idea, on the look as it is: a thing's new helper is defined in the drawing itself.
  const shown = useMemo(() => o.code ? drawnInLook(doc, { ...look, scenes: { ...look.scenes, [e.scene]: { code: o.code, hash: 'explore', at: e.at } } }) : null, [doc, look, e.scene, e.at, o.code]);
  const picked = e.picked?.option === o.id;
  return <article className={`explore-option${picked ? ' picked' : ''}`} onMouseEnter={() => setPlaying(true)} onMouseLeave={() => setPlaying(false)}>
    {shown ? <SceneLoop doc={shown} index={index} playing={playing} />
      : <div className="look-loop empty-loop">{o.error ? `${tr('Not drawn')}: ${o.error}` : tr('Drawing…')}</div>}
    <h3>{o.title}{picked && <span className="badge solid">{tr('In use')}</span>}</h3>
    <p className="aside-text">{o.depiction ?? o.idea}</p>
    {o.depiction && <p className="scene-subtle">{o.idea}</p>}
    {o.why && <p className="scene-subtle"><b>{tr('Why')}:</b> {o.why}</p>}
    {!o.narration.fits && <div className="explore-narration" role="note">
      <b>{tr('The narration would need new words')}</b>
      {o.narration.sentences.map((s, k) => <p key={k}><span className="scene-subtle">“{s}”</span>{o.narration.rewrite[k] && <> → {o.narration.rewrite[k]}
        <button type="button" className="link" onClick={() => navigator.clipboard?.writeText(o.narration.rewrite[k]).catch(() => undefined)}>{tr('Copy')}</button></>}</p>)}
      <p className="scene-subtle">{tr('Change them in the plan if you use this idea; the scenes keep their narration until you do.')}</p>
    </div>}
    <div className="actions"><button className={picked ? 'quiet' : 'go'} disabled={busy || !o.code || picked} onClick={onPick}>{picked ? tr('In use') : tr('Use this')}</button></div>
  </article>;
}

/**
 * Explore a thing (how the look pictures it, in every scene) or a scene (how it is staged, its things free to look
 * their own way): the ideas drawn on one scene, side by side; earlier explorations of the same are kept to look back at.
 */
export function ExploreDialog({ doc, look: opened, run, ask: asked, onClose, onPicked }: { doc: StoryboardDoc; look: Look2D; run: Look2DRun; ask: ExploreAsk; onClose(): void; onPicked(doc: StoryboardDoc): void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  /** What the dialog shows: what it was opened on, or another exploration of the storyboard opened from its list. */
  const [target, setTarget] = useState<{ ask: ExploreAsk; look: string }>({ ask: asked, look: opened.id });
  const ask = target.ask, look = doc.looks2d?.find(l => l.id === target.look) ?? opened;
  const choice = useEngine({ tools: false });
  useEffect(() => { dialog.current?.showModal(); }, []);
  const [status, setStatus] = useState<ExploreStatus | null>(null);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [redraw, setRedraw] = useState<string[] | null>(null);
  const [shownId, setShownId] = useState('');
  const index = doc.scenes.findIndex(s => s.id === ask.scene), entity = ask.thing ? doc.entities?.find(e => e.id === ask.thing) : undefined;
  const same = (e: Exploration) => e.kind === ask.kind && e.look === look.id && (ask.kind === 'thing' ? e.thing === ask.thing : e.scene === ask.scene);
  useEffect(() => {
    let live = true, timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try { const next = await exploreApi.status(doc.id); if (live) setStatus(next); } catch (e) { if (live) setError((e as Error).message); }
      if (live) timer = setTimeout(poll, 2000);
    };
    void poll();
    return () => { live = false; clearTimeout(timer); };
  }, [doc.id]);
  const running = status?.job, job = running && running.kind === ask.kind && running.look === look.id && (ask.kind === 'thing' ? running.thing === ask.thing : running.scene === ask.scene) ? running : null;
  const mine = (status?.explorations ?? []).filter(same);
  // The storyboard's other explorations, newest first: one per scene or thing, in a look still on the board.
  const others = (status?.explorations ?? []).filter(e => !same(e) && doc.looks2d?.some(l => l.id === e.look) && doc.scenes.some(s => s.id === e.scene))
    .filter((e, i, all) => all.findIndex(x => x.kind === e.kind && x.look === e.look && (e.kind === 'thing' ? x.thing === e.thing : x.scene === e.scene)) === i);
  const open = (e: Exploration) => { setTarget({ ask: { kind: e.kind, scene: e.scene, ...(e.thing && { thing: e.thing }) }, look: e.look }); setShownId(e.id); setRedraw(null); setText(''); };
  const label = (e: Exploration) => e.kind === 'thing'
    ? `${tr('How to picture')} ${doc.entities?.find(x => x.id === e.thing)?.name ?? e.thing}`
    : `${tr('How to stage scene')} ${pad2(doc.scenes.findIndex(s => s.id === e.scene) + 1)} · ${doc.scenes.find(s => s.id === e.scene)?.title ?? ''}`;
  const other = status?.job && !job ? status.job : null;
  const shown = mine.find(e => e.id === shownId) ?? mine[0];
  const sceneOf = (e: Exploration) => doc.scenes.findIndex(s => s.id === e.scene);
  const count = EXPLORE_COUNT[ask.kind];

  const start = async () => {
    setError(''); setBusy(true); setRedraw(null);
    try { await exploreApi.start(doc.id, { kind: ask.kind, look: look.id, scene: ask.scene, ...(ask.thing && { thing: ask.thing }), ...(text.trim() && { ask: text.trim() }), engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }) }); setShownId(''); setStatus(await exploreApi.status(doc.id)); }
    catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  const pick = async (e: Exploration, o: ExploreOption) => {
    const what = e.kind === 'thing'
      ? tr('Picture {thing} as “{title}” in this look, in every scene? The style it replaces is kept in Earlier styles, to put back.', { thing: entity?.name ?? e.thing ?? '', title: o.title })
      : tr('Use “{title}” as scene {n}\'s drawing? It keeps its own depictions; the drawing now is kept to put back.', { title: o.title, n: pad2(sceneOf(e) + 1) });
    if (!confirm(what)) return;
    setError(''); setBusy(true);
    try { const r = await exploreApi.pick(doc.id, e.id, o.id); setRedraw(r.redraw); onPicked(r.doc); setStatus(await exploreApi.status(doc.id)); }
    catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  };
  const drawAgain = async (ids: string[]) => {
    setError('');
    try {
      await run.start({ look: look.id, scenes: ids, engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }),
        direction: `${entity?.name ?? 'This thing'} is now pictured differently: draw it with the style's helper for it and stage the scene around its new picture. Keep every beat at its time and everything the scene must keep.` });
      setRedraw(null);
    } catch (e) { setError((e as Error).message); }
  };

  return <dialog ref={dialog} className="sb-modal explore" aria-labelledby="explore-h" onClose={onClose} onClick={e => { if (e.target === e.currentTarget && !busy) dialog.current?.close(); }}>
    <div className="sb-modal-head">
      <div><p className="scene-block-label">{tr('Explore')} · {look.name}</p>
        <h2 id="explore-h">{ask.kind === 'thing' ? `${tr('How to picture')} ${entity?.name ?? ask.thing}` : `${tr('How to stage scene')} ${pad2(index + 1)} · ${doc.scenes[index]?.title ?? ''}`}</h2></div>
      <button type="button" className="comments-close" aria-label={tr('Close')} title={tr('Close')} disabled={busy} onClick={() => dialog.current?.close()}><X className="glyph" /></button>
    </div>
    <p className="hint">{ask.kind === 'thing'
      ? tr('{n} genuinely different ideas for this thing, never the current picture or a variant of it, each drawn on scene {s} in the look. Using one changes how the look draws it in every scene.', { n: count, s: pad2(index + 1) })
      : tr('{n} different ways to stage this scene, each free to picture its things its own way. Using one makes it the scene\'s drawing.', { n: count })}</p>
    <label><span className="field-label">{tr('What to explore')} <span>{tr('Optional · @look/version/example references work here')}</span></span>
      <textarea rows={2} value={text} maxLength={MAX_EXPLORE_ASK} disabled={busy || !!job} onChange={e => setText(e.target.value)}
        placeholder={ask.kind === 'thing' ? tr('e.g. Something from everyday life the audience already knows; one idea drawn like @tech/v2/the-gate-picks-experts.') : tr('e.g. Show it from inside the model; one idea as a simple diagram.')} /></label>
    <EngineNote choice={choice} />
    <div className="actions">
      <button className="go" disabled={busy || !!status?.job || !choice.ready} onClick={start}>{tr('Explore')} {count} {tr('ideas')}</button>
      <span className="hint">{count + 1} {tr('model calls: the ideas, then one drawing each')}</span>
      {job && <button className="quiet" onClick={() => exploreApi.cancel(doc.id).catch(e => setError((e as Error).message))}>{tr('Stop')}</button>}
    </div>
    {other && <p className="hint">{tr('Another exploration is running on this storyboard: wait for it.')}</p>}
    {job && <p className="hint" role="status">{job.phase === 'ideas' ? tr('Thinking up the ideas…') : `${tr('Drawing')} ${job.done + job.failed} ${tr('of')} ${job.total}…`}</p>}
    {status?.last && !status.job && !status.last.ok && status.last.exploration && mine.some(e => e.id === status.last!.exploration) && <p className="error">{status.last.error}</p>}
    {error && <p className="error" role="alert">{error}</p>}
    {redraw && (redraw.length
      ? <div className="actions explore-redraw"><span className="hint">{redraw.length} {tr('other scenes draw it:')} {redraw.map(id => `SC ${pad2(doc.scenes.findIndex(s => s.id === id) + 1)}`).join(', ')}. {tr('They show the new picture already; drawing them again stages them around it.')}</span>
        <button className="go" disabled={!!run.job || !choice.ready} onClick={() => drawAgain(redraw)}>{tr('Draw them again')} ({redraw.length})</button></div>
      : <p className="hint">{tr('In use.')}</p>)}
    {mine.length > 1 && <label className="explore-earlier"><span className="field-label">{tr('Explorations')}</span>
      <select value={shown?.id ?? ''} onChange={e => setShownId(e.target.value)}>
        {mine.map(e => <option key={e.id} value={e.id}>{new Date(e.at).toLocaleString(lang)}{e.ask ? ` · ${e.ask.slice(0, 60)}` : ''}{e.picked ? ` · ${tr('one in use')}` : ''}</option>)}
      </select></label>}
    {!mine.length && !job && <p className="hint">{tr('Nothing explored here yet.')}</p>}
    {shown && <>
      <p className="scene-subtle">{shown.engine} {shown.model}{shown.ask ? ` · “${shown.ask}”` : ''}{andSpend(shown.cost)} · {tr('drawn on scene')} {pad2(sceneOf(shown) + 1)}</p>
      <div className="explore-grid">
        {shown.options.map(o => <OptionCard key={o.id} doc={doc} look={look} e={shown} o={o} index={sceneOf(shown)} busy={busy || job?.id === shown.id} onPick={() => pick(shown, o)} />)}
        {!shown.options.length && job?.id === shown.id && <p className="hint">{tr('Thinking up the ideas…')}</p>}
      </div>
    </>}
    {others.length > 0 && <section className="explore-others" aria-label={tr('Other explorations on this storyboard')}>
      <p className="field-label">{tr('Other explorations on this storyboard')}</p>
      <ul>{others.map(e => <li key={e.id}>
        <span>{label(e)} · {e.options.filter(o => o.code).length} {tr('ideas')}{e.picked ? ` · ${tr('one in use')}` : ''} · <span className="scene-subtle">{new Date(e.at).toLocaleString(lang)}</span></span>
        <button type="button" className="quiet" disabled={busy} onClick={() => open(e)}>{tr('Open')}</button>
      </li>)}</ul>
    </section>}
  </dialog>;
}
