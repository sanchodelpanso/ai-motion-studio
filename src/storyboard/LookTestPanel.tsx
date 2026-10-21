// Testing the art direction before anything is animated: a few moments of the video built in Blender as still
// frames, in the look the art direction and the look references describe. A still costs a fraction of a shot,
// and a test of the same frames can restyle the last one instead of building its sets again. Every test keeps
// the words and pictures it was given, so tests can be compared and the best words put back.
//
// A model can also write other art directions to try, from words and pictures the director gives: each is tested
// the same way (several on one set of stills, built once), and the one the director likes is applied to the Art
// direction field.
import { lang, tr } from '../i18n/index.ts';
import { Check, X } from 'lucide-react';
import { andSpend } from '../agents/spend.ts';
import { isClaude } from '../agents/engines.ts';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './dev-server.ts';
import { LOOK_PRESETS, lookApi, lookBudget, shotApi, variantsApi, type ShotEngine, type VariantsDone, type VariantsJob } from './api.ts';
import { MAX_VARIANT_REFS, VARIANT_COUNTS } from './look-variants.ts';
import RefStrip from './RefStrip.tsx';
import { ENGINE_LABEL, EngineNote, store, useEngine } from './engine.tsx';
import { RunLog, took, usd, useShotRun } from './run-state.tsx';
import { SKETCH_FONTS, blockingFrames, drawSketch } from './sketches/index.ts';
import { FAMILY_LABEL, MAX_LOOK_MOMENTS, defaultMoments, durationOf, lookStillUrl, pad2, sameMoments, sceneAt, timecodeTenths, type LookMoment, type LookRender, type LookReview, type LookSpec, type LookTest, type LookVariant, type StoryboardDoc, type StoryboardPatch } from './types.ts';

const when = (at: number) => new Date(at).toLocaleString(lang, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const momentsKey = (board: string) => `cs-motion.storyboard.look-moments.${board}`;
const RENDER_KEY = 'cs-motion.storyboard.look-render';
const askKey = (board: string) => `cs-motion.storyboard.look-ask.${board}`;
const picsKey = (board: string) => `cs-motion.storyboard.look-pictures.${board}`;
const COUNT_KEY = 'cs-motion.storyboard.look-count';
const REVIEW_KEY = 'cs-motion.storyboard.look-review';
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
/** Art directions shown before "Show all". */
const FIRST_VARIANTS = 4;
/** Tests shown before "Show all". */
const FIRST = 3;
/** Look references a storyboard keeps (the Look section's limit). */
const MAX_REFS = 6;

/** The animatic at a moment, drawn small: what a still is of. */
function Sketch({ doc, moment, className }: { doc: StoryboardDoc; moment: LookMoment; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = canvas.current, i = doc.scenes.findIndex(s => s.id === moment.scene);
    if (!c || i < 0) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = Math.round(192 * dpr); c.height = Math.round(108 * dpr);
    const draw = () => drawSketch(c.getContext('2d')!, doc, i, moment.t / durationOf(doc.scenes[i]));
    draw();
    Promise.all(SKETCH_FONTS.map(f => document.fonts.load(f))).catch(() => undefined).then(draw);
  }, [doc, moment.scene, moment.t]);
  return <canvas ref={canvas} className={className} aria-hidden="true" />;
}

/** A look's palette as swatches: the background, then each ink or key colour with what it is for. */
export function Palette({ spec }: { spec: LookSpec }) {
  const p = spec.palette;
  if (!p) return null;
  return (
    <span className="swatches" aria-label={tr('Palette')}>
      <span className="swatch paper" style={{ background: p.paper }} title={`${p.paper} background`} />
      {p.inks.map(i => <span key={i.color + i.role} className="swatch" style={{ background: i.color }} title={`${i.color}${i.role ? ` ${i.role}` : ''}`} />)}
      {p.limit ? <span className="hint">{tr('at most')} {p.limit}</span> : null}
    </span>
  );
}

/** The parts of an art direction: what it renders as, its palette, the traits a test is checked for and what to avoid. */
function SpecView({ spec, open = false }: { spec: LookSpec; open?: boolean }) {
  return (
    <details className="look-spec-parts" open={open}>
      <summary><span className="badge">{FAMILY_LABEL[spec.family]}</span> <Palette spec={spec} /> {spec.medium && <span className="hint">{spec.medium}</span>}</summary>
      {!!spec.signatures.length && <><div className="field-label">{tr('What makes it this look')}<span>{tr('Each test is reviewed for these')}</span></div><ul>{spec.signatures.map(x => <li key={x}>{x}</li>)}</ul></>}
      {!!spec.avoid.length && <p className="hint">{tr('Avoid:')} {spec.avoid.join(' · ')}</p>}
      {!!spec.meanings?.length && <><div className="field-label">{tr('The colour language in this look')}</div><ul>{spec.meanings.map(m => <li key={m.label}><b>{m.label}</b>: {m.treatment}</li>)}</ul></>}
      {spec.camera && <p className="hint">{tr('Camera:')} {spec.camera.projection}{spec.camera.lens ? `, ${spec.camera.lens} mm` : ''}{spec.camera.note ? `, ${spec.camera.note}` : ''}</p>}
    </details>
  );
}

/** How a test's stills compare with the look references: the score, each trait, and what was measured. */
function ReviewView({ review: r }: { review: LookReview }) {
  const m = r.metrics;
  return (
    <div className={`look-review ${r.verdict}`}>
      <div className="version-head">
        <b>{tr('Review')} {r.score}/10</b>
        <span className={`badge${r.verdict === 'match' ? ' solid' : ''}`}>{r.verdict === 'match' ? tr('Matches the references') : r.verdict === 'close' ? tr('Close') : tr('Another look')}</span>
        {r.passes > 0 && <span className="hint">{tr('after')} {r.passes} {tr('fix pass')}{r.passes === 1 ? '' : tr('es')}{r.first !== undefined ? `, from ${r.first}/10` : ''}</span>}
      </div>
      {!!r.traits.length && <ul className="traits">{r.traits.map(t => <li key={t.trait} className={t.pass ? 'pass' : 'fail'}><span aria-label={t.pass ? tr('has it') : tr('missing')}>{t.pass ? <Check className="glyph" /> : <X className="glyph" />}</span> {t.trait}{t.seen && <span className="hint"> — {t.seen}</span>}</li>)}</ul>}
      {m && (
        <p className="hint metrics">
          {tr('Background')} <span className="swatch" style={{ background: m.paper.still }} title={m.paper.still} /> {tr('against')} <span className="swatch" style={{ background: m.paper.ref }} title={m.paper.ref} /> ΔE {m.paper.delta}
          {' · '}{tr('texture')} {m.grain.still} {tr('against')} {m.grain.ref}
          {!!m.foreign.length && <> {tr('· not in the references')} {m.foreign.map(c => <span key={c} className="swatch" style={{ background: c }} title={c} />)}</>}
        </p>
      )}
      {!!r.fixes.length && <details><summary>{r.verdict === 'match' ? tr('Notes') : tr('What it would still change')}</summary><ul>{r.fixes.map(f => <li key={f}>{f}</li>)}</ul></details>}
    </div>
  );
}

interface Props {
  doc: StoryboardDoc;
  /** The art direction field as it is now, saved or not: what a test tests. */
  artDirection: string;
  /** Where the playhead is, in seconds of the video. */
  playhead(): number;
  onPatch(patch: StoryboardPatch): Promise<void>;
  onRefresh(): void;
  onSeekTime(t: number): void;
  /** Make a look the one every run reads: its words into the field, and its parts and kit into the storyboard. */
  onUseLook(look: { notes: string; spec: LookSpec | null; kit: null }): Promise<void>;
  /** Put words into the field that the storyboard already holds (a test applied by the server). */
  onNotes(notes: string): void;
}

export default function LookTestPanel({ doc, artDirection, playhead, onPatch, onRefresh, onSeekTime, onUseLook, onNotes }: Props) {
  const choice = useEngine({ tools: true });
  const { engine, model, ready } = choice;
  const run = useShotRun(onRefresh);
  const { job, last, error, setError, elapsed } = run;
  const tests = doc.lookTests ?? [];
  const valid = (ms: LookMoment[]) => ms.filter(m => doc.scenes.some(s => s.id === m.scene && m.t <= durationOf(s)));
  // The frames to test: as last chosen, else the last test's, else a suggestion.
  const [moments, setMoments] = useState<LookMoment[]>(() => {
    const kept = valid(store.get<LookMoment[]>(momentsKey(doc.id), []));
    return kept.length ? kept : tests[0] ? valid(tests[0].moments) : defaultMoments(doc);
  });
  const [render, setRender] = useState<LookRender>(() => store.get<LookRender>(RENDER_KEY, 'cycles'));
  const [restyle, setRestyle] = useState(true);
  const [all, setAll] = useState(false);
  const [adding, setAdding] = useState('');
  useEffect(() => { store.set(momentsKey(doc.id), moments); }, [moments]);
  useEffect(() => { store.set(RENDER_KEY, render); }, [render]);
  const [ask, setAsk] = useState(() => store.get(askKey(doc.id), ''));
  const [pics, setPics] = useState<string[]>(() => store.get<string[]>(picsKey(doc.id), []));
  const [count, setCount] = useState(() => store.get(COUNT_KEY, 3));
  const [review, setReview] = useState(() => store.get(REVIEW_KEY, true));
  useEffect(() => { store.set(REVIEW_KEY, review); }, [review]);
  const [applying, setApplying] = useState('');
  const [allVariants, setAllVariants] = useState(false);
  const [writing, setWriting] = useState<VariantsJob | null>(null);
  const [written, setWritten] = useState<VariantsDone | null>(null);
  const followingVariants = useRef(false);
  useEffect(() => { store.set(askKey(doc.id), ask); }, [ask]);
  useEffect(() => { store.set(picsKey(doc.id), pics); }, [pics]);
  useEffect(() => { store.set(COUNT_KEY, count); }, [count]);

  /** Follow the art directions being written until they are saved; it carries on if the page closes. */
  const followVariants = useCallback(async () => {
    if (followingVariants.current) return;
    followingVariants.current = true;
    try {
      for (;;) {
        const s = await variantsApi.status();
        setWriting(s.job);
        if (!s.job) { setWritten(s.last); if (s.last?.ok) onRefresh(); return; }
        await sleep(1000);
      }
    } catch (e) { setError((e as Error).message); }
    finally { followingVariants.current = false; }
  }, [onRefresh]);
  useEffect(() => { variantsApi.status().then(s => { if (s.job) { setWriting(s.job); followVariants(); } }).catch(() => undefined); }, [followVariants]);

  const busy = !!job?.look && job.board === doc.id;
  const lastHere = last?.look && last.board === doc.id ? last : null;
  // The newest test of these very frames that has stills: restyling it skips building the sets again.
  const base = tests.find(t => t.stills > 0 && sameMoments(t.moments, moments));
  const sceneOf = (m: LookMoment) => doc.scenes.findIndex(s => s.id === m.scene);
  const at = (m: LookMoment) => doc.scenes[sceneOf(m)].start + m.t;

  const addPlayhead = () => {
    const t = playhead(), i = sceneAt(doc, t), m = { scene: doc.scenes[i].id, t: Math.round((t - doc.scenes[i].start) * 10) / 10 };
    if (moments.some(x => sameMoments([x], [m]))) return;
    setMoments([...moments, m].sort((a, b) => at(a) - at(b)).slice(0, MAX_LOOK_MOMENTS));
  };

  /** Test the art direction field, or generated art directions (several run one after another on the same stills). */
  const test = async (variants?: LookVariant[]) => {
    if (job || !ready || !moments.length) return;
    setError('');
    try {
      const started = await lookApi.test({
        board: doc.id, engine, model, notes: artDirection, moments, render, ...(variants?.length && { variants: variants.map(v => v.id) }),
        frames: moments.map(m => { const i = sceneOf(m); return blockingFrames(doc, i, [m.t / durationOf(doc.scenes[i])], 768, 'image/jpeg', true)[0]; }),
        ...(restyle && base && { from: base.id }), ...(!review && { review: false }),
        ...(choice.effort && { effort: choice.effort }),
        ...(engine === 'ollama' && { vision: choice.vision }),
      });
      run.begin(started);
    } catch (e) { setError((e as Error).message); }
  };
  const stop = async () => { try { await shotApi.cancel(); } catch (e) { setError((e as Error).message); } };

  const remove = async (t: LookTest) => {
    if (!confirm(`Delete the look test from ${when(t.at)}?\n\nIts stills and its Blender file are removed.`)) return;
    try { await lookApi.remove(doc.id, t.id); onRefresh(); } catch (e) { setError((e as Error).message); }
  };
  /** A still as a look reference: the next runs see it with the others. */
  const addRef = async (t: LookTest, n: number) => {
    const refs = doc.look?.refs ?? [];
    if (refs.length >= MAX_REFS) return setError(`There are already ${MAX_REFS} look references. Remove one first.`);
    setAdding(`${t.id}:${n}`);
    try {
      const blob = await fetch(lookStillUrl(doc.id, t, n)).then(r => { if (!r.ok) throw new Error('The still is gone.'); return r.blob(); });
      const { path } = await api.uploadReference(new File([blob], `look-test-${t.id}-${n}.jpg`, { type: 'image/jpeg' }));
      await onPatch({ look: { refs: [...refs, path] } });
    } catch (e) { setError((e as Error).message); }
    finally { setAdding(''); }
  };

  /** Write art directions to try, or read the one the look references show. */
  const writeVariants = async (read = false) => {
    setError(''); setWritten(null);
    try {
      setWriting(await variantsApi.start({ board: doc.id, engine, model, count, ...(read && { read }), ...(ask.trim() && { ask: ask.trim() }), ...(pics.length && { refs: pics }), ...(choice.effort && { effort: choice.effort }) }));
      followVariants();
    } catch (e) { setError((e as Error).message); }
  };
  /** A test's look applied: its words and parts, and its kit for every shot. */
  const applyTest = async (t: LookTest) => {
    setError(''); setApplying(t.id);
    try { await lookApi.apply(doc.id, t.id); onNotes(t.notes); onRefresh(); } catch (e) { setError((e as Error).message); }
    finally { setApplying(''); }
  };
  const spec = doc.look?.spec, kit = doc.look?.kit;
  const lookRefCount = (doc.look?.refs ?? []).length + pics.length;
  const removeVariant = async (v: LookVariant) => {
    if (!confirm(`Delete the art direction “${v.name}”?\n\nIts tests stay.`)) return;
    try { await variantsApi.remove(doc.id, v.id); onRefresh(); } catch (e) { setError((e as Error).message); }
  };

  const variants = doc.lookVariants ?? [];
  const variantOf = (id?: string) => id ? variants.find(v => v.id === id) : undefined;
  /** A variant's newest test of the frames picked now, if it has one. */
  const testOf = (v: LookVariant) => tests.find(t => t.variant === v.id && t.stills > 0 && sameMoments(t.moments, moments));
  const untested = variants.filter(v => !testOf(v)).slice(0, MAX_LOOK_MOMENTS);
  const shownVariants = allVariants ? variants : variants.slice(0, FIRST_VARIANTS);
  const testing = busy && job?.variant ? variantOf(job.variant) : undefined;
  const shown = all ? tests : tests.slice(0, FIRST);
  const refsFull = (doc.look?.refs ?? []).length >= MAX_REFS;

  return (
    <div className="look-test">
      <div className="look-spec">
        {spec && (spec.signatures.length || spec.palette) ? <SpecView spec={spec} /> : null}
        <div className="actions">
          {writing?.read
            ? <button type="button" className="go stop" onClick={() => variantsApi.cancel().catch(e => setError((e as Error).message))}>{tr('Stop reading')}</button>
            : <button type="button" className="quiet" onClick={() => writeVariants(true)} disabled={!ready || !!writing || !lookRefCount} title={lookRefCount ? tr('One art direction that reproduces the look references, with its parts') : tr('Add a look reference first')}>{tr('Read the look from the references')}</button>}
          <span className="hint">{writing?.read ? `Reading ${lookRefCount} picture${lookRefCount === 1 ? '' : 's'} · ${ENGINE_LABEL[writing.engine]} ${writing.model}` : tr('One call with the model below: an art direction written from the pictures, with its family, palette and the traits each test is checked for. Apply it from the list below.')}</span>
        </div>
        {kit && <p className="hint">{tr('Every shot and the whole video are built with the kit of the test from')} {when(kit.at)}{tr(': its world, materials, node groups and render settings, loaded into each file.')}</p>}
      </div>

      <div className="field-label">{tr('Test the look')}<span>{tr('A few moments as still frames in Blender, in the look above. Nothing is animated, so a test costs a fraction of a shot.')}</span></div>

      <div className="look-moments" aria-label={tr('Frames to test')}>
        {moments.map((m, k) => {
          const i = sceneOf(m);
          return (
            <div className="look-moment" key={`${m.scene}:${m.t}`}>
              <button type="button" className="thumb" onClick={() => onSeekTime(at(m))} title={tr('Show this moment in the player')}><Sketch doc={doc} moment={m} /></button>
              <span className="mono">{pad2(i + 1)} {doc.scenes[i].short} · {m.t.toFixed(1)} s</span>
              <button type="button" className="remove" aria-label={`Remove frame ${k + 1}`} onClick={() => setMoments(moments.filter((_, j) => j !== k))} disabled={busy}><X className="glyph" /></button>
            </div>
          );
        })}
        {moments.length < MAX_LOOK_MOMENTS && <button type="button" className="ref-add" onClick={addPlayhead} disabled={busy}>{tr('+ The frame at the playhead')}</button>}
      </div>
      <div className="actions">
        <button type="button" className="quiet" onClick={() => setMoments(defaultMoments(doc))} disabled={busy}>{tr('Suggest frames')}</button>
        <span className="hint">{tr('The hero shots and scenes spread across the video, each at the moment its card shows. Move the playhead to add any other.')}</span>
      </div>

      <div className="engine">
        <span className="field-label" style={{ margin: 0 }}>{tr('Render stills with')}</span>
        <div className="seg-btns" role="radiogroup" aria-label={tr('Render stills with')}>
          {(Object.keys(LOOK_PRESETS) as LookRender[]).map(r => <button key={r} role="radio" aria-checked={render === r} onClick={() => setRender(r)} title={LOOK_PRESETS[r].note}>{LOOK_PRESETS[r].label}</button>)}
        </div>
        <span className="hint">{LOOK_PRESETS[render].note}{tr('. Rendering costs no tokens.')}</span>
      </div>
      <EngineNote choice={choice} />
      {base && !busy && (
        <label className="check"><input type="checkbox" checked={restyle} onChange={e => setRestyle(e.target.checked)} disabled={!!job} /> {tr('Restyle the stills of the test from')} {when(base.at)} {tr('instead of building them again (cheaper; the same frames)')}</label>
      )}
      <label className="check"><input type="checkbox" checked={review} onChange={e => setReview(e.target.checked)} disabled={!!job} /> {tr('Review the stills against the look references, and fix them once when they miss the look (one more run, only when needed)')}</label>

      <div className="actions">
        {busy
          ? <button className="go stop" onClick={stop}>{tr('Stop')}</button>
          : <button className="go" onClick={() => test()} disabled={!!job || !ready || !moments.length}>{tr('Test the art direction above ·')} {moments.length} {tr('still')}{moments.length === 1 ? '' : 's'}</button>}
        {busy && <span className="hint">{testing ? `“${testing.name}”${job.batch ? ` (${job.batch.index} of ${job.batch.of})` : ''} · ` : ''}{ENGINE_LABEL[job.engine]} {job.model} · {took(elapsed)}</span>}
        {!job && isClaude(engine) && <span className="hint">{tr('Claude stops at')} {usd(lookBudget(moments.length))} {tr('at most.')}</span>}
        {job && !busy && <span className="hint">{tr('A shot or the whole video is being built: a test starts when it is done.')}</span>}
      </div>
      {error && <p className="error">{error}</p>}
      {busy && <RunLog run={run} />}
      {!busy && lastHere && !lastHere.ok && <p className="error">{lastHere.error}</p>}

      <div className="variants">
        <div className="field-label">{tr('Other art directions to try')}<span>{tr('Written for this video from its storyboard, colour language and look references, and any pictures you add here; test them as stills, apply the one you like')}</span></div>
        <div className="variant-ask">
          <input type="text" value={ask} onChange={e => setAsk(e.target.value)} maxLength={1000} disabled={!!writing} aria-label={tr('What the art directions should explore')}
            placeholder={tr('Optional: what to explore, e.g. warmer and more tactile; one editorial print look; brighter for a young audience')} />
          <select value={count} onChange={e => setCount(Number(e.target.value))} disabled={!!writing} aria-label={tr('How many')}>
            {VARIANT_COUNTS.map(n => <option key={n} value={n}>{n} {tr('looks')}</option>)}
          </select>
          {writing && !writing.read
            ? <button type="button" className="go stop" onClick={() => variantsApi.cancel().catch(e => setError((e as Error).message))}>{tr('Stop')}</button>
            : <button type="button" className="quiet" onClick={() => writeVariants()} disabled={!ready || !!writing}>{tr('Write')} {count} {tr('art directions')}</button>}
        </div>
        <div className="variant-pics">
          <RefStrip label={tr('Pictures to write them from')} refs={pics} onChange={async refs => setPics(refs)} max={MAX_VARIANT_REFS} />
        </div>
        <p className="hint" role="status">{writing && !writing.read
          ? `${writing.phase === 'writing' ? `Writing · ${writing.chars} chars` : 'Thinking'}${pics.length ? ` · from ${pics.length} picture${pics.length === 1 ? '' : 's'}` : ''} · ${ENGINE_LABEL[writing.engine]} ${writing.model}`
          : written && !written.ok ? '' : `Pick, drop or paste up to ${MAX_VARIANT_REFS} pictures to draw them from; each art direction keeps its pictures, and its tests see them. One call to the model above: cents, not dollars. Testing them is what costs.`}</p>
        {written && !written.ok && written.board === doc.id && <p className="error">{written.error}</p>}
        {!!variants.length && (
          <ol className="variant-list">
            {shownVariants.map(v => {
              const applied = v.notes.trim() === artDirection.trim(), done = testOf(v);
              return (
                <li key={v.id} className={applied ? 'on' : undefined}>
                  <div className="version-head">
                    <b>{v.name}</b>
                    {v.read && <span className="badge">{tr('From the references')}</span>}
                    {v.spec && !v.spec.signatures.length && <span className="badge">{FAMILY_LABEL[v.spec.family]}</span>}
                    {v.spec && !v.spec.signatures.length && <Palette spec={v.spec} />}
                    {applied && <span className="badge solid">{tr('Applied')}</span>}
                    {testing?.id === v.id && <span className="badge">{tr('Testing')}</span>}
                    <span className="hint">{when(v.at)} · {ENGINE_LABEL[v.engine as ShotEngine] ?? v.engine} {v.model}{v.ask ? ` · “${v.ask.length > 60 ? `${v.ask.slice(0, 60)}…` : v.ask}”` : ''}</span>
                    <span className="row-actions">
                      <button type="button" className="quiet" onClick={() => test([v])} disabled={!!job || !ready || !moments.length} title={tr('Build the frames above in this look')}>{done ? tr('Test again') : tr('Test')}</button>
                      <button type="button" className="quiet" onClick={() => onUseLook({ notes: v.notes, spec: v.spec ?? null, kit: null }).catch(e => setError((e as Error).message))} disabled={applied} title={tr('Make this the art direction every run reads (its parts too). Shots stop using an earlier test\'s kit until a test of it is applied')}>{tr('Apply')}</button>
                      <button type="button" className="quiet" onClick={() => removeVariant(v)}>{tr('Delete')}</button>
                    </span>
                  </div>
                  {!!v.refs?.length && (
                    <div className="refs variant-refs" aria-label={`Pictures “${v.name}” was written from`}>
                      {v.refs.map(r => <figure className="ref" key={r} style={{ margin: 0 }}><a href={`/scenes/${r}`} target="_blank" rel="noreferrer"><img src={`/scenes/${r}`} alt="" /></a></figure>)}
                    </div>
                  )}
                  <details className="variant-notes"><summary>{v.notes.length > 220 ? `${v.notes.slice(0, 220)}…` : v.notes}</summary>{v.notes.length > 220 && <p>{v.notes}</p>}</details>
                  {v.spec && !!v.spec.signatures.length && <SpecView spec={v.spec} />}
                  {done && (
                    <div className="variant-stills" aria-label={`${v.name} as stills`}>
                      {Array.from({ length: done.stills }, (_, k) => <a key={k} href={lookStillUrl(doc.id, done, k + 1)} target="_blank" rel="noreferrer"><img src={lookStillUrl(doc.id, done, k + 1)} alt={`${v.name}, still ${k + 1}`} loading="lazy" /></a>)}
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        )}
        <div className="actions">
          {variants.length > FIRST_VARIANTS && <button type="button" className="quiet" onClick={() => setAllVariants(a => !a)}>{allVariants ? tr('Show fewer') : `Show all ${variants.length}`}</button>}
          {untested.length > 1 && !busy && (
            <button type="button" className="quiet" onClick={() => test(untested)} disabled={!!job || !ready || !moments.length}
              title={tr('The first builds the stills, every next one restyles them: the sets are built once')}>{tr('Test the')} {untested.length} {tr('untested on these frames')}</button>
          )}
          {untested.length > 1 && !busy && isClaude(engine) && <span className="hint">{tr('Each stops at')} {usd(lookBudget(moments.length))} {tr('at most; all but the first only restyle.')}</span>}
        </div>
      </div>

      {!!tests.length && (
        <div className="look-tests">
          {shown.map(t => (
            <article key={t.id} className="look-run" aria-label={`Look test from ${when(t.at)}`}>
              <div className="version-head">
                <b>{when(t.at)}</b>
                {variantOf(t.variant) && <span className="badge">{variantOf(t.variant)!.name}</span>}
                {t.spec && <span className="badge">{FAMILY_LABEL[t.spec.family]}</span>}
                {kit?.test === t.id && <span className="badge solid">{tr('Shots use its kit')}</span>}
                <span className="hint">{ENGINE_LABEL[t.engine as ShotEngine] ?? t.engine} {t.model} · {LOOK_PRESETS[t.render]?.label ?? t.render} · {took(t.seconds)}{andSpend(t.cost)}{t.from ? tr(' · restyled') : ''}</span>
                <span className="row-actions">
                  <button type="button" className="quiet" onClick={() => applyTest(t)} disabled={!t.stills || kit?.test === t.id || applying === t.id || (busy && job?.name === t.id)}
                    title={tr('Make this look the one every run reads: its art direction and parts, and its Blender kit (world, materials, settings) for every shot')}>{applying === t.id ? tr('Applying…') : kit?.test === t.id ? tr('Applied') : tr('Apply this look')}</button>
                  <button type="button" className="quiet" onClick={() => remove(t)} disabled={busy && job?.name === t.id}>{tr('Delete')}</button>
                </span>
              </div>
              <details className="look-words">
                <summary>{t.notes.trim() ? `“${t.notes.trim().length > 160 ? `${t.notes.trim().slice(0, 160)}…` : t.notes.trim()}”` : tr('No art direction written: the look references only')}{t.refs.length ? ` · ${t.refs.length} reference${t.refs.length === 1 ? '' : 's'}` : ''}</summary>
                {t.notes.trim() && <p>{t.notes}</p>}
                {!!t.refs.length && <div className="refs">{t.refs.map(r => <figure className="ref" key={r} style={{ margin: 0 }}><img src={`/scenes/${r}`} alt="" /></figure>)}</div>}
              </details>
              <div className="look-stills">
                {t.moments.map((m, k) => {
                  const i = sceneOf(m), url = lookStillUrl(doc.id, t, k + 1);
                  return (
                    <figure key={k}>
                      <div className="frame-box">
                        {k < t.stills ? <a href={url} target="_blank" rel="noreferrer"><img src={url} alt={`Still ${k + 1}`} loading="lazy" /></a> : <div className="missing">{tr('Not rendered')}</div>}
                        {i >= 0 && <Sketch doc={doc} moment={m} className="inset" />}
                      </div>
                      <figcaption>
                        <button type="button" className="link" onClick={() => i >= 0 && onSeekTime(at(m))}>{i >= 0 ? `${pad2(i + 1)} ${doc.scenes[i].short}` : m.scene} · {timecodeTenths(i >= 0 ? at(m) : m.t)}</button>
                        {k < t.stills && <button type="button" className="quiet" onClick={() => addRef(t, k + 1)} disabled={refsFull || adding === `${t.id}:${k + 1}`} title={refsFull ? `${MAX_REFS} look references already` : tr('Every run sees it with the other look references')}>{adding === `${t.id}:${k + 1}` ? tr('Adding…') : tr('+ Look reference')}</button>}
                      </figcaption>
                    </figure>
                  );
                })}
              </div>
              {t.review && <ReviewView review={t.review} />}
              {t.summary && <p className="said">{t.summary}</p>}
              {!!t.decided?.length && (
                <div className="gaps">
                  <div className="field-label">{tr('The art direction left these open')}<span>{tr('The run chose them itself: write the ones you care about into it')}</span></div>
                  <ul>{t.decided.map(d => <li key={d}>{d}</li>)}</ul>
                </div>
              )}
              {t.error && <p className="error">{t.error}</p>}
            </article>
          ))}
          {tests.length > FIRST && <button type="button" className="quiet" onClick={() => setAll(a => !a)}>{all ? tr('Show fewer') : `Show all ${tests.length} tests`}</button>}
        </div>
      )}
    </div>
  );
}
