// The whole video in Blender: every scene a shot of one .blend, on one timeline, so a set, a material or a
// camera move carries from one shot into the next. One run builds or revises all of it (or the shots picked),
// and a render cuts it into each scene's take, which the storyboard, the cards and the video export play.
import { tr } from '../i18n/index.ts';
import { isClaude } from '../agents/engines.ts';
import { useCallback, useEffect, useRef, useState } from 'react';
import { MAX_SEQUENCE_FRAMES, TAKE_PRESETS, blenderShotApi, sequenceApi, sequenceBudget, shotApi, type SequenceStatus, type ShotEngine, type ShotVersion, type TakeDone, type TakeJob } from './api.ts';
import { ENGINE_LABEL, EngineNote, store, useEngine } from './engine.tsx';
import { RunLog, took, usd, useShotRun } from './run-state.tsx';
import { noteSpan } from './prompt.ts';
import { blockingFrames } from './sketches/index.ts';
import { BLENDER_FPS, MAX_NOTE_CHARS, RESTYLE_LABEL, type RestyleLayer, activeTake, animaticMuted, keyMoments, pad2, scenesIn, sequenceFrames, sequenceShots, takeKey, timecode, timecodeTenths, type EditNote, type StoryboardDoc, type StoryboardPatch, type TakeQuality } from './types.ts';

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
const clock = (s: number) => s >= 3600 ? `${Math.floor(s / 3600)}h ${pad2(Math.floor(s % 3600 / 60))}m` : `${Math.floor(s / 60)}:${pad2(Math.round(s % 60))}`;
const mb = (bytes: number) => `${Math.max(0.1, bytes / 1e6).toFixed(1)} MB`;
const when = (at: number) => new Date(at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const KIND: Record<ShotVersion['kind'], string> = { run: 'Run', edits: 'Edits', manual: 'Saved' };

const directionKey = (board: string) => `cs-motion.storyboard.direction.${board}.~sequence`;
const pickedKey = (board: string) => `cs-motion.storyboard.sequence-shots.${board}`;
/** Versions shown before "Show all". */
const FIRST = 5;

interface Props {
  doc: StoryboardDoc;
  /** The scene in the player, for "Only this scene". */
  index: number;
  onPatch(patch: StoryboardPatch): Promise<void>;
  /** Reload the storyboard after a run. */
  onRefresh(): void;
  onSeek(index: number): void;
  /** Move the playhead to a moment of the video (seconds). */
  onSeekTime(t: number): void;
  /** The edit note picked on the timeline or here. */
  selectedNote: string | null;
  onSelectNote(id: string): void;
}

export default function SequencePanel({ doc, index, onPatch, onRefresh, onSeek, onSeekTime, selectedNote, onSelectNote }: Props) {
  const choice = useEngine({ tools: true });
  const { engine, model, ready } = choice;
  const run = useShotRun(onRefresh);
  const { job, last, error, setError, elapsed } = run;
  const [direction, setDirection] = useState(() => store.get(directionKey(doc.id), ''));
  // The shots a run works on and a render renders; none picked is every one.
  const [picked, setPicked] = useState<string[]>(() => store.get<string[]>(pickedKey(doc.id), []).filter(id => doc.scenes.some(s => s.id === id)));
  const [fresh, setFresh] = useState(false);
  // A video built from source can change one layer of its look everywhere instead of building shots.
  const [restyle, setRestyle] = useState<RestyleLayer | null>(null);
  const [status, setStatus] = useState<SequenceStatus | null>(null);
  const [render, setRender] = useState<TakeJob | null>(null);
  const [rendered, setRendered] = useState<TakeDone | null>(null);
  const [opening, setOpening] = useState(false);
  const [working, setWorking] = useState('');
  const [allVersions, setAllVersions] = useState(false);
  const [withNotes, setWithNotes] = useState(true);
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(null);
  const [now, setNow] = useState(Date.now());
  const followingRender = useRef(false);

  useEffect(() => { store.set(directionKey(doc.id), direction); }, [direction]);
  useEffect(() => { store.set(pickedKey(doc.id), picked); }, [picked]);

  const refresh = useCallback(async () => {
    try { const s = await sequenceApi.status(doc.id); setStatus(s); return s; }
    catch (e) { setError((e as Error).message); return null; }
  }, [doc.id]);
  // A run that ends has changed the file, and its draft render has begun.
  useEffect(() => { refresh(); }, [refresh, job?.id, last?.id]);

  /** Follow the render in the dev server until it ends; it carries on if the page closes. */
  const followRender = useCallback(async () => {
    if (followingRender.current) return;
    followingRender.current = true;
    try {
      for (;;) {
        const s = await blenderShotApi.renderStatus();
        setRender(s.job);
        if (!s.job) { setRendered(s.last); refresh(); return; }
        await sleep(1000);
      }
    } catch (e) { setError((e as Error).message); }
    finally { followingRender.current = false; }
  }, [refresh]);
  useEffect(() => { followRender(); }, [followRender, last?.id]);
  useEffect(() => {
    if (!render) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [render?.id]);

  const shots = sequenceShots(doc), runs = doc.sequence?.runs ?? [];
  const busy = !!job?.sequence && job.board === doc.id;
  const built = runs.some(r => r.ok);
  const begun = !built && !!status?.exists;
  const lastHere = last?.sequence && last.board === doc.id ? last : null;
  const stopped = !busy && runs[0] && !runs[0].ok ? runs[0] : null;
  const notes = doc.sequence?.notes ?? [], unresolved = notes.filter(n => !n.done), sending = withNotes ? unresolved : [];
  // A run works on the shots picked and the shots its notes are on; with none picked, the notes' shots, or all.
  const noted = new Set(sending.flatMap(n => scenesIn(doc, n.start, n.end)));
  const works = picked.length || noted.size ? doc.scenes.flatMap((s, i) => picked.includes(s.id) || noted.has(i) ? [s.id] : []) : [];
  const count = works.length || doc.scenes.length;
  const blender = status?.blender;
  const canRestyle = built && !!status?.source;
  const otherIndex = job && !job.sequence && job.scene ? doc.scenes.findIndex(s => s.id === job.scene) : -1;
  const scope = (ids: string[] | undefined) => ids?.length ? `shot${ids.length === 1 ? '' : 's'} ${ids.map(id => pad2(doc.scenes.findIndex(s => s.id === id) + 1)).join(', ')}` : 'every shot';

  const toggle = (id: string) => setPicked(p => p.includes(id) ? p.filter(x => x !== id) : doc.scenes.map(s => s.id).filter(x => x === id || p.includes(x)));

  /** Build, revise, or continue the stopped run with this `at`. */
  const build = async (continues?: number) => {
    if (job || !ready) return;
    setError('');
    try {
      // Pictures only for the shots the run works on: the others are context, given in words.
      const shots = continues !== undefined ? runs.find(r => r.at === continues)?.shots ?? [] : works;
      const blocking = Object.fromEntries(doc.scenes.flatMap((s, i) => {
        if (shots.length && !shots.includes(s.id)) return [];
        const at = keyMoments(s, MAX_SEQUENCE_FRAMES);
        return [[s.id, { at, frames: blockingFrames(doc, i, at, 768, 'image/jpeg', animaticMuted(doc)) }]];
      }));
      const restyling = continues === undefined && canRestyle && restyle ? restyle : null;
      const started = await shotApi.buildSequence({
        board: doc.id, engine, model, direction, shots: restyling ? [] : works, notes: restyling ? [] : sending.map(n => n.id), blocking,
        fresh: !restyling && continues === undefined && (built || begun) && fresh,
        ...(restyling && { restyle: restyling }),
        ...(continues !== undefined && { continues }),
        ...(choice.effort && { effort: choice.effort }),
        ...(engine === 'ollama' && { vision: choice.vision }),
      });
      run.begin(started);
      setDirection('');
      setFresh(false);
      setRestyle(null);
    } catch (e) { setError((e as Error).message); }
  };
  const stop = async () => { try { await shotApi.cancel(); } catch (e) { setError((e as Error).message); } };

  const open = async () => {
    setError(''); setOpening(true);
    try {
      const r = await sequenceApi.open(doc.id);
      // Blender takes a few seconds to come up and start its MCP add-on.
      for (let i = 0; i < 15 && !r.already; i++) { await sleep(2000); if ((await refresh())?.live === 'open') break; }
      await refresh();
    } catch (e) { setError((e as Error).message); }
    finally { setOpening(false); }
  };

  const startRender = async (quality: TakeQuality) => {
    setError(''); setRendered(null);
    try { setRender(await sequenceApi.render(doc.id, quality, picked)); followRender(); }
    catch (e) { setError((e as Error).message); }
  };
  const cancelRender = async () => { try { await blenderShotApi.cancelRender(); } catch (e) { setError((e as Error).message); } };

  /** Change edit notes: their text, done or open again, or delete them. */
  const changeNote = (id: string, change: { text?: string; done?: EditNote['done'] | null }) => onPatch({ notes: { change: { [id]: change } } });
  const saveEdit = async () => {
    if (!editing?.text.trim()) return;
    await changeNote(editing.id, { text: editing.text.trim() });
    setEditing(null);
  };
  const removeNote = (n: EditNote) => { if (confirm(`Delete note ${n.n}?\n\n“${n.text}”`)) onPatch({ notes: { remove: [n.id] } }); };

  const act = async (what: string, work: () => Promise<unknown>) => {
    setWorking(what);
    try { await work(); await refresh(); onRefresh(); }
    catch (e) { setError((e as Error).message); }
    finally { setWorking(''); }
  };
  /** The shots with a render made from a version of the sequence, and the newest such render of each. */
  const rendersOf = (v: ShotVersion) => doc.scenes.flatMap(s => {
    const take = (s.shot?.blender?.takes ?? []).find(t => t.from === 'sequence' && t.version === v.id);
    return take ? [{ scene: s.id, take }] : [];
  });
  const restore = (v: ShotVersion) => {
    if (!confirm(`Make ${v.id} the sequence's working file?\n\nWhat is in the file now is kept as a version first, so you can come back to it.`)) return;
    return act(`restore:${v.id}`, async () => {
      await sequenceApi.restore(doc.id, v.id);
      // Going back to a version shows it: every shot rendered from it plays that render again.
      for (const { scene, take } of rendersOf(v)) await blenderShotApi.pickTake(doc.id, scene, takeKey(take));
    });
  };
  const forget = (v: ShotVersion) => {
    if (!confirm(`Delete ${v.id} (${v.label})?\n\nIts .blend is removed from disk. Renders made from it stay.`)) return;
    return act(`delete:${v.id}`, () => sequenceApi.deleteVersion(doc.id, v.id));
  };

  const renderHere = render?.sequence && render.board === doc.id ? render : null;
  const renderOther = render && !renderHere ? doc.scenes.findIndex(s => s.id === render.scene) : -1;
  const lastRender = rendered?.sequence && rendered.board === doc.id ? rendered : null;
  const renderElapsed = renderHere ? (now - renderHere.started) / 1000 : 0;
  const progress = renderHere?.sequence;
  const eta = renderHere && progress && progress.frame > 0 ? renderElapsed / progress.frame * (progress.frames - progress.frame) : null;
  const toRender = picked.length ? shots.filter(s => picked.includes(s.id)) : shots;
  const renderFrames = toRender.reduce((n, s) => n + s.frames, 0);
  const versions = status?.versions ?? [], shownVersions = allVersions ? versions : versions.slice(0, FIRST);
  const current = versions.find(v => v.id === status?.working);
  const fromSequence = doc.scenes.filter(s => activeTake(s.shot)?.from === 'sequence').length;

  return (
    <section aria-labelledby="seq-h">
      <div className="sec-head">
        <h2 className="sec" id="seq-h">{tr('Whole video in Blender')}</h2>
        <p>{tr('Every scene a shot of one .blend, on one timeline: one world, shared materials, cameras that cut or travel from shot to shot.')}</p>
      </div>
      <div className="shot sequence">
        <div className="shot-head">
          <h3>{tr('Sequence')} {built ? <span className="badge solid">{tr('Built')}</span> : <span className="badge">{begun ? tr('Started') : tr('Not built')}</span>}</h3>
          <span className="state">{doc.scenes.length} {tr('shots ·')} {sequenceFrames(doc)} {tr('frames at')} {BLENDER_FPS} {tr('fps ·')} {timecode(doc.duration)}{fromSequence ? ` · ${fromSequence} play${fromSequence === 1 ? 's' : ''} its render` : ''}</span>
        </div>
        <div className="shot-file">
          <span>{tr('blender/sequences/')}{doc.id}{tr('/sequence.blend')}{status?.exists && status.bytes !== undefined ? ` · ${mb(status.bytes)} · saved ${new Date(status.modified!).toLocaleString()}` : ''}</span>
          <button className="quiet" onClick={open} disabled={opening || !blender?.ready || status?.live === 'open'}>
            {status?.live === 'open' ? tr('Open in your Blender') : opening ? tr('Opening Blender…') : status?.exists ? tr('Open in Blender ↗') : tr('Create and open in Blender ↗')}
          </button>
        </div>
        {blender && !blender.ready && <p className="error">{blender.problems.map(p => `${p.message}${p.fix ? ` Fix: ${p.fix}` : ''}`).join(' ')}</p>}
        <p className="hint">{status?.live === 'open'
          ? tr('Your open Blender has the sequence: runs build in it, so you can watch, and renders save it first.')
          : tr('Each scene is a frame range with a marker on its first frame; a camera bound to a marker cuts to it there. Runs open the file in a background Blender and save after every change. Open it in Blender to watch or edit by hand; save there before the next run.')}</p>

        <div>
          <div className="field-label">{tr('Shots')}<span>{picked.length
            ? `${picked.length} of ${doc.scenes.length} picked: runs work on these${noted.size ? ' and the noted ones' : ''}, renders render these`
            : noted.size ? `None picked: runs work on the ${noted.size} with notes, renders render all ${doc.scenes.length}` : `None picked: runs work on all ${doc.scenes.length} and render all`}</span></div>
          <div className="seq-shots" role="group" aria-label={tr('Shots to work on and render')}>
            {shots.map((s, i) => {
              const scene = doc.scenes[i], plays = activeTake(scene.shot)?.from === 'sequence', rendering = renderHere?.scene === s.id;
              return (
                <button key={s.id} type="button" aria-pressed={picked.includes(s.id)} onClick={() => toggle(s.id)}
                  className={`chip${plays ? ' rendered' : ''}${rendering ? ' rendering' : ''}${i === index ? ' here' : ''}`}
                  title={`${pad2(i + 1)} ${scene.title} · frames ${s.start}–${s.start + s.frames - 1}${plays ? ' · plays its render from the sequence' : ''}${i === index ? ' · in the player' : ''}`}>
                  <span className="n">{pad2(i + 1)}</span>{scene.short}
                </button>
              );
            })}
          </div>
          <div className="actions" style={{ marginTop: 8 }}>
            <button className="quiet" onClick={() => setPicked([])} disabled={!picked.length}>{tr('All shots')}</button>
            <button className="quiet" onClick={() => setPicked([doc.scenes[index].id])}>{tr('Only scene')} {pad2(index + 1)}</button>
            <span className="hint">{tr('A mark under a shot: the storyboard plays its render from the sequence.')}</span>
          </div>
        </div>

        <div className="edit-notes">
          <div className="field-label">{tr('Edit notes')}<span>{notes.length ? `${unresolved.length} open of ${notes.length}` : tr('Mark a range on the timeline above (drag under it, or I and O at the playhead) and say what to change there')}</span></div>
          {!!notes.length && (
            <ol className="note-list">
              {[...notes].sort((a, b) => a.start - b.start || a.n - b.n).map(n => {
                const span = noteSpan(doc, n), run = n.done?.run !== undefined ? runs.find(r => r.at === n.done!.run) : undefined;
                return (
                  <li key={n.id} className={`${n.done ? 'done' : ''}${selectedNote === n.id ? ' on' : ''}`.trim() || undefined}>
                    <div className="note-head">
                      <b className="mono">{n.n}</b>
                      <button type="button" className="quiet" onClick={() => { onSelectNote(n.id); onSeekTime(n.start); }} title={tr('Play from here')}>{timecodeTenths(n.start)}–{timecodeTenths(n.end)}</button>
                      <span className="hint">{span.where} {tr('· frames')} {span.first}–{span.last}</span>
                      <span className={`badge${n.done ? '' : ' new'}`}>{n.done ? n.done.run !== undefined ? tr('Addressed') : tr('Done') : n.declined ? tr('Declined') : tr('Open')}</span>
                      <span className="row-actions">
                        {editing?.id !== n.id && <button type="button" className="quiet" onClick={() => setEditing({ id: n.id, text: n.text })}>{tr('Edit')}</button>}
                        {n.done
                          ? <button type="button" className="quiet" onClick={() => changeNote(n.id, { done: null })} title={tr('Not fixed yet: the next run addresses it again')}>{tr('Reopen')}</button>
                          : <button type="button" className="quiet" onClick={() => changeNote(n.id, { done: { at: Date.now() } })} title={tr('Settled without a run')}>{tr('Done')}</button>}
                        <button type="button" className="quiet" onClick={() => removeNote(n)}>{tr('Delete')}</button>
                      </span>
                    </div>
                    {editing?.id === n.id
                      ? <div className="note-edit">
                        <textarea autoFocus rows={2} maxLength={MAX_NOTE_CHARS} value={editing.text} onChange={e => setEditing({ id: n.id, text: e.target.value })} aria-label={`Note ${n.n}`}
                          onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); saveEdit(); } else if (e.key === 'Escape') setEditing(null); }} />
                        <div className="actions"><button type="button" className="go" onClick={saveEdit} disabled={!editing.text.trim()}>{tr('Save')}</button><button type="button" className="quiet" onClick={() => setEditing(null)}>{tr('Cancel')}</button></div>
                      </div>
                      : <p className="note-text">{n.text}</p>}
                    {!n.done && n.declined && <p className="note-reply"><span className="hint">{tr('Declined ·')} {when(n.declined.at)}: </span>{n.declined.reason}</p>}
                    {n.done?.reply && <p className="note-reply"><span className="hint">{run ? `${ENGINE_LABEL[run.engine as ShotEngine] ?? run.engine} · ${when(run.at)}: ` : tr('The run: ')}</span>{n.done.reply}</p>}
                  </li>
                );
              })}
            </ol>
          )}
          {!!unresolved.length && <label className="check" style={{ marginTop: 8 }}><input type="checkbox" checked={withNotes} onChange={e => setWithNotes(e.target.checked)} disabled={busy} /> {tr('The next run addresses the')} {unresolved.length} {tr('open note')}{unresolved.length === 1 ? '' : 's'}{picked.length ? '' : tr(', on the shots they are on')}</label>}
        </div>

        <div>
          <div className="field-label">{built ? tr('What should change') : tr('Direction')}<span>{tr('Every shot\'s beats, timed narration, cues, look and animatic are sent for you')}{sending.length ? tr(', and the open notes') : ''}.</span></div>
          <textarea value={direction} onChange={e => setDirection(e.target.value)} disabled={busy}
            placeholder={built
              ? tr('e.g. Unify the lighting across chapters 2 and 3; make every memory cell the same glass material; let the camera travel from the lockers to the shelf instead of cutting.')
              : tr('Optional. e.g. One dark studio world with a station per idea; matte clay cells and cyan light as the only glow; cameras travel between stations at chapter changes and cut within them.')} />
        </div>

        {canRestyle && (
          <div className="engine">
            <span className="field-label" style={{ margin: 0 }}>{tr('Restyle')}</span>
            <div className="seg-btns" role="radiogroup" aria-label={tr('Restyle one layer of the look across the video')}>
              <button role="radio" aria-checked={!restyle} onClick={() => setRestyle(null)} disabled={busy}>{tr('No: build shots')}</button>
              {(Object.keys(RESTYLE_LABEL) as RestyleLayer[]).map(l => <button key={l} role="radio" aria-checked={restyle === l} onClick={() => setRestyle(l)} disabled={busy}>{RESTYLE_LABEL[l]}</button>)}
            </div>
            <span className="hint">{restyle ? tr('Changes only this layer of the look, in every shot, with what you write above. The shots keep their content and timing.') : tr('Pick a layer to change the look of the whole video without rebuilding its shots.')}</span>
          </div>
        )}
        {built && status?.exists && status.source === false && <p className="hint">{tr('This video was built before sources. Tick Start over to build it again from source: then a revision reads one shot instead of all of them, and the look can be restyled layer by layer.')}</p>}

        <EngineNote choice={choice} />

        <div className="actions">
          {busy
            ? <button className="go stop" onClick={stop}>{tr('Stop')}</button>
            : <button className="go" onClick={() => build()} disabled={!!job || !ready || !blender?.ready || !!renderHere} title={renderHere ? tr('The whole video is rendering: wait for it or cancel it first') : undefined}>{canRestyle && restyle ? `Restyle the whole video: ${RESTYLE_LABEL[restyle].toLowerCase()}` : `${built && !fresh ? 'Revise' : 'Build'} ${works.length ? scope(works) : 'the whole video'} in Blender${sending.length ? ` · ${sending.length} note${sending.length === 1 ? '' : 's'}` : ''}`}</button>}
          {(built || begun) && !busy && !(canRestyle && restyle) && <label className="check"><input type="checkbox" checked={fresh} onChange={e => setFresh(e.target.checked)} disabled={!!job} /> {tr('Start over')}</label>}
          {busy && <span className="hint">{ENGINE_LABEL[job.engine]} {job.model} · {scope(job.shots)} · {took(elapsed)}</span>}
          {!busy && !job && isClaude(engine) && <span className="hint">{tr('Claude stops at')} {usd(sequenceBudget(count))} {tr('at most for this run.')}</span>}
          {otherIndex >= 0 && <span className="hint">{tr('Building shot')} {pad2(otherIndex + 1)} · <button className="quiet" onClick={() => onSeek(otherIndex)}>{tr('Go to it')}</button></span>}
          {job?.look && <span className="hint">{tr('Testing the look (Look, below)')}</span>}
        </div>
        {error && <p className="error">{error}</p>}
        {stopped && (
          <div className="gaps">
            <div className="field-label">{tr('The last run stopped before it finished')}<span>{new Date(stopped.at).toLocaleString()}</span></div>
            <p className="hint">{stopped.error} {tr('Its saved changes are in the sequence, which may be half-done. Continue it to finish')} {scope(stopped.shots)}: “{stopped.direction.length > 120 ? `${stopped.direction.slice(0, 120)}…` : stopped.direction || tr('the storyboard')}{tr('”; anything you write above is added to it.')}</p>
            <div className="actions" style={{ marginTop: 8 }}><button className="quiet" onClick={() => build(stopped.at)} disabled={!!job || !ready || !!renderHere}>{tr('Continue it')}</button></div>
          </div>
        )}

        {busy && <RunLog run={run} />}
        {!busy && lastHere && (lastHere.ok
          ? <p className="said">{lastHere.summary || tr('Finished.')} <span className="hint">{took(lastHere.seconds)}{lastHere.cost !== undefined ? ` · ${usd(lastHere.cost)}` : ''}{lastHere.written ? '' : tr(' · the sequence was not changed')}{lastHere.rendering ? tr(' · rendering a draft, shot by shot') : ''}</span></p>
          : <p className="error">{lastHere.error}</p>)}

        <div className="takes">
          <div className="field-label">{tr('Render')}<span>{tr('Each shot\'s frames become its scene\'s take, played as soon as that shot is done')}</span></div>
          <div className="actions">
            {renderHere
              ? <button className="go stop" onClick={cancelRender}>{tr('Cancel render')}</button>
              : (['draft', 'final'] as const).map(q => (
                <button key={q} className="quiet" onClick={() => startRender(q)} disabled={!status?.exists || !!render || busy} title={TAKE_PRESETS[q].note}>
                  {tr('Render')} {TAKE_PRESETS[q].label.toLowerCase()} · {picked.length ? scope(picked) : tr('every shot')}
                </button>
              ))}
            {!renderHere && !render && <span className="hint">{renderFrames} {tr('frames. Draft:')} {TAKE_PRESETS.draft.note}{tr('. Final:')} {TAKE_PRESETS.final.note}.</span>}
            {renderOther >= 0 && <span className="hint">{tr('Rendering shot')} {pad2(renderOther + 1)} · <button className="quiet" onClick={() => onSeek(renderOther)}>{tr('Go to it')}</button></span>}
          </div>
          {renderHere && progress && (
            <div className="progress" role="status">
              <div className="bar"><i style={{ width: `${progress.frame / progress.frames * 100}%` }} /></div>
              <span className="hint">{TAKE_PRESETS[renderHere.quality].label} {tr('· shot')} {pad2(doc.scenes.findIndex(s => s.id === renderHere.scene) + 1)} ({progress.done + 1} {tr('of')} {progress.shots.length}){renderHere.phase === 'encoding' ? tr(' · encoding its preview') : ` · frame ${renderHere.frame} of ${renderHere.frames}`} · {progress.frame} {tr('of')} {progress.frames} {tr('frames over all ·')} {clock(renderElapsed)}{eta !== null ? ` · about ${clock(eta)} left` : ''}</span>
            </div>
          )}
          {lastRender && (lastRender.ok
            ? <p className="hint">{tr('Rendered')} {lastRender.takes} {tr('shot')}{lastRender.takes === 1 ? '' : 's'} {tr('in')} {clock(lastRender.seconds)}.</p>
            : <p className="error">{lastRender.error}</p>)}
        </div>

        {(status?.exists || !!versions.length) && (
          <div className="versions">
            <div className="field-label">{tr('Versions')}<span>{tr('Every run leaves one; go back to any of them')}</span></div>
            <div className="actions working">
              <span className="hint">
                {current
                  ? <>{tr('The working file is')} <b>{current.id}</b>{status?.live === 'open' ? tr(', open in your Blender') : ''}.</>
                  : versions.length
                    ? <>{tr('The working file has changed since')} {versions[0].id} {tr('(edits in Blender, or a run that is still going). It is kept as a version before the next run, render or restore.')}</>
                    : <>{tr('No versions yet. The working file becomes v1 before the next run, render or restore.')}</>}
              </span>
              <button type="button" className="quiet" onClick={() => act('save', () => sequenceApi.saveVersion(doc.id))} disabled={!!working || busy || !!renderHere || !status?.exists} title={tr('Keep the working file as a version now (your open Blender saves first)')}>{tr('Save version')}</button>
            </div>
            {!!shownVersions.length && (
              <ol className="version-list">
                {shownVersions.map(v => {
                  const r = v.run !== undefined ? runs.find(x => x.at === v.run) : undefined, renders = rendersOf(v).length, isWorking = v.id === status?.working;
                  return (
                    <li key={v.id} className={isWorking ? 'on' : undefined}>
                      <div className="version-head">
                        <b className="mono">{v.id}</b>
                        <span className="badge">{KIND[v.kind]}</span>
                        <span className="version-label" title={v.label}>{v.label}</span>
                        <span className="hint">{when(v.at)}{r ? ` · ${ENGINE_LABEL[r.engine as ShotEngine] ?? r.engine} ${r.model}` : ''} · {mb(v.bytes)}{renders ? ` · ${renders} shot render${renders === 1 ? '' : 's'}` : ''}{isWorking ? tr(' · working file') : ''}</span>
                        <span className="row-actions">
                          {!isWorking && <button type="button" className="quiet" onClick={() => restore(v)} disabled={!!working || busy || !!renderHere}>{working === `restore:${v.id}` ? tr('Restoring…') : tr('Restore')}</button>}
                          <button type="button" className="quiet" onClick={() => forget(v)} disabled={!!working || busy || isWorking} title={isWorking ? tr('The working file is this version') : undefined}>{tr('Delete')}</button>
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
            {versions.length > FIRST && <button type="button" className="quiet" onClick={() => setAllVersions(a => !a)}>{allVersions ? tr('Show fewer') : `Show all ${versions.length} versions`}</button>}
          </div>
        )}

        {!!runs.length && (
          <details className="runs">
            <summary>{tr('Runs (')}{runs.length})</summary>
            <ol>{runs.map(r => (
              <li key={r.at}>
                <div className="when">{new Date(r.at).toLocaleString()} · {ENGINE_LABEL[r.engine as ShotEngine] ?? r.engine} {r.model} · {scope(r.shots)}{r.notes?.length ? ` · notes ${r.notes.map(id => notes.find(n => n.id === id)?.n ?? '?').join(', ')}` : ''} · {took(r.seconds)}{r.cost !== undefined ? ` · ${usd(r.cost)}` : ''}{r.fresh ? tr(' · from scratch') : ''}</div>
                {r.direction && <div>“{r.direction}”</div>}
                {r.ok ? <div>{r.summary}</div> : <div className="run-error">{r.error}</div>}
              </li>
            ))}</ol>
          </details>
        )}
      </div>
    </section>
  );
}
