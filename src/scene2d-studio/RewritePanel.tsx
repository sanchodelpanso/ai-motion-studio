// Rewrite: the looks library rewritten as scene graphs (library/sg/looks/<look>/), each scene beside the look's own
// raw canvas scene it was rewritten from, at the same time — scrub, play, step — with the rewrite's entity tree.
// Each scene version is reviewed here: accepted, or sent back with a note (a revision, a new version beside it).
// The bar is the same style, motion and quality by eye, not equal pixels (docs/scene-graph.md).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { lang, tr } from '../i18n/index.ts';
import { Cell, Section } from '../storyboard/Sections.tsx';
import { animaticSource, transitionOf } from '../storyboard/animatic.ts';
import { showcaseDoc, type LibraryLook } from '../looks/library.ts';
import { evaluate } from '../sg/evaluate.ts';
import { measureIn, paintFrame } from '../sg/paint.ts';
import type { Entity, Kit, SceneDoc, Theme } from '../sg/types.ts';
import type { SgJob, SgRecord, SgReview } from '../../tools/vite-sg.ts';
import type { BatchState } from '../../tools/sg/batch.ts';
import { money, useQuery } from './data.ts';

const themeFiles = import.meta.glob('/library/sg/looks/*/theme.json', { eager: true, import: 'default' }) as Record<string, Theme>;
const sceneFiles = import.meta.glob('/library/sg/looks/*/scenes/*.json', { eager: true, import: 'default' }) as Record<string, SceneDoc>;
const libraryLooks = import.meta.glob('/library/looks/*.json', { import: 'default' });
const kit = Object.values(import.meta.glob('/library/sg/kit.json', { eager: true, import: 'default' }))[0] as Kit;
const themes = Object.values(themeFiles).sort((a, b) => a.name.localeCompare(b.name));
/** Every scene file: its look's folder, its stem (`app`, or `app@stamp` for a later version) and the scene. */
const scenes = Object.entries(sceneFiles).map(([file, doc]) => {
  const [, dir, stem] = /^\/library\/sg\/looks\/([^/]+)\/scenes\/(.+)\.json$/.exec(file)!;
  return { ...doc, dir, stem, key: `${dir}/${stem}`, version: stem.includes('@') ? Number(stem.split('@')[1]) : 0 };
}).sort((a, b) => a.key.localeCompare(b.key));
type SceneFile = typeof scenes[number];
/** The newest version of each scene of a look. */
const latestOf = (dir: string) => [...new Map(scenes.filter(s => s.dir === dir).sort((a, b) => a.version - b.version).map(s => [s.id, s])).values()];

interface SgState { reviews: Record<string, Record<string, SgReview>>; records: Record<string, SgRecord>; jobs: SgJob[]; batch: BatchState | null }
function useSg() {
  const [data, setData] = useState<SgState | null>(null), [error, setError] = useState('');
  const refresh = useCallback(async () => {
    try { const res = await fetch('/api/dev/sg'); const body = await res.json(); if (!res.ok) throw new Error(body.error ?? res.statusText); setData(body); setError(''); }
    catch (e) { setError((e as Error).message); }
  }, []);
  useEffect(() => { refresh(); }, [refresh]);
  const busy = !!data?.jobs.some(j => j.alive) || !!(data?.batch && !data.batch.finished && !data.batch.stopped);
  useEffect(() => { const id = setInterval(refresh, busy ? 5000 : 30000); return () => clearInterval(id); }, [busy, refresh]);
  return { data, error, refresh };
}
const post = async (url: string, body: unknown) => {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((out as { error?: string }).error ?? res.statusText);
  return out;
};

type Original = { frame(c: CanvasRenderingContext2D, s: number, d: number): void; d: number; transition: SceneDoc['transition'] };
/** The look's own scene, compiled from its raw canvas code, with its length and transition in the look's showcase. */
function useOriginal(theme: Theme | undefined, app: string | undefined) {
  const [orig, setOrig] = useState<Original | null>(null), [error, setError] = useState('');
  useEffect(() => {
    setOrig(null); setError('');
    if (!theme?.source || !app) return;
    (async () => {
      const look = await libraryLooks[`/library/looks/${theme.source!.look}.json`]?.() as LibraryLook | undefined;
      const v = look?.versions.find(x => x.id === theme.source!.version), code = v?.sketch?.scenes[app];
      if (!look || !v?.sketch || !code) { setError(tr('The original scene was not found.')); return; }
      const sb = showcaseDoc(look, v), sc = sb.scenes.find(x => x.id === app);
      if (!sc) { setError(tr('The original scene was not found.')); return; }
      const made = new Function(animaticSource(v.sketch.style, code, transitionOf(sc)).source)() as Original;
      setOrig({ frame: made.frame, d: sc.end - sc.start, transition: transitionOf(sc) });
    })().catch(e => setError((e as Error).message));
  }, [theme, app]);
  return { orig, error };
}

/** The entity tree, indented: id, what it is, what moves it. */
function Tree({ root }: { root: Entity }) {
  const rows: { depth: number; e: Entity }[] = [];
  const walk = (e: Entity, depth: number) => { rows.push({ depth, e }); e.children?.forEach(c => walk(c, depth + 1)); };
  root.children?.forEach(c => walk(c, 0));
  const what = (e: Entity) => e.clip ? `clip → ${e.clip.targets.join(', ') || '…'}` : e.camera ? 'camera' : e.use ? e.use : e.shape ? e.shape.kind : 'group';
  const moves = (e: Entity) => (e.anim ?? []).map(a => Object.keys(a)[0]).join(' · ');
  return <ol className="s2-tree">{rows.map(({ depth, e }, i) => <li key={i} style={{ paddingLeft: depth * 18 }}>
    <b>{e.id ?? '·'}</b> <span className={`s2-ext${e.clip ? ' clip' : ''}`}>{what(e)}</span>
    {e.repeat && <span className="hint"> ×{String(e.repeat.count)}</span>}
    {moves(e) && <span className="s2-moves">{moves(e)}</span>}
    {e.note && <span className="hint"> — {e.note}</span>}
  </li>)}</ol>;
}

const STATUS: Record<SgReview['status'], string> = { accepted: 'Accepted', pending: 'To review', changes: 'Revising' };
const statusOf = (sg: SgState | null, s: SceneFile): SgReview['status'] => sg?.reviews[s.dir]?.[s.stem]?.status ?? 'pending';

/** Every rewritten look with its scenes as chips by review, and the batch run's progress over the whole library. */
function Library({ sg, current, onOpen }: { sg: SgState | null; current?: SceneFile; onOpen(key: string): void }) {
  const b = sg?.batch, dirs = [...new Set(scenes.map(s => s.dir))];
  const accepted = dirs.flatMap(d => latestOf(d)).filter(s => statusOf(sg, s) === 'accepted').length, total = dirs.flatMap(d => latestOf(d)).length;
  const library = b ? b.looks.reduce((a, l) => a + l.scenes, 0) : 0;
  return <Section n={1} title="The library" tip="Every rewritten look and its scenes (their newest versions), coloured by review: green accepted, amber being revised, grey to review. Open one to compare it." count={`${accepted}/${total} ${tr('accepted')}`}>
    {b && <p className="s2-batch">
      <span className={`s2-badge ${b.finished ? 'done' : b.stopped ? 'paused' : 'active'}`}>{tr(b.finished ? 'Batch finished' : b.stopped ? 'Batch stopped' : b.waitingUntil ? 'Batch waiting' : 'Batch running')}</span>
      {' '}{tr('{d} of {n} looks', { d: b.looks.filter(l => l.status === 'done').length, n: b.looks.length })} · {tr('{w} of {n} scenes', { w: b.looks.reduce((a, l) => a + l.written, 0), n: library })} · {money(b.spent)}{b.budget ? ` / ${money(b.budget)}` : ''}
      {b.meters && <> · {tr('session {s}%, week {w}%', { s: b.meters.session, w: b.meters.week })}{b.weekCap ? ` (${tr('cap {c}%', { c: b.weekCap })})` : ''}</>}
      {b.current && <> · {tr('now')}: <b>{b.current}</b></>}{b.waitingUntil && <> · {tr('session limit, resuming at {t}', { t: new Date(b.waitingUntil).toLocaleTimeString(lang) })}</>}{b.stopped && <> · {b.stopped}</>}
    </p>}
    <div className="s2-looks">{themes.map(th => {
      const dir = scenes.find(s => s.look === th.id)?.dir ?? th.id, list = latestOf(dir);
      return <div key={th.id} className="s2-look-row">
        <b>{th.name}</b>
        <ul className="chips inline">{list.map(s => <li key={s.key}><button type="button" className={`s2-scene-chip ${statusOf(sg, s)}`} aria-pressed={current?.dir === s.dir && current.id === s.id} onClick={() => onOpen(s.key)}>{s.title ?? s.id}{s.version ? ' ·v' : ''}</button></li>)}</ul>
      </div>;
    })}</div>
  </Section>;
}

const TURN: Record<string, string> = { write: 'Write', repair: 'Repair', visual: 'Visual check' };

/** The review of the scene version shown: accept it, or say what to change and a revision is written beside it. */
function Review({ sg, scene, onChange }: { sg: SgState | null; scene: SceneFile; onChange(): void }) {
  const rev = sg?.reviews[scene.dir]?.[scene.stem], rec = sg?.records[`${scene.dir}/${scene.stem}`], status = rev?.status ?? 'pending';
  const jobs = sg?.jobs.filter(j => j.theme === scene.dir && j.app === scene.id) ?? [], running = jobs.some(j => j.alive);
  const [note, setNote] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const act = async (f: () => Promise<unknown>) => { setBusy(true); setError(''); try { await f(); onChange(); } catch (e) { setError((e as Error).message); } finally { setBusy(false); } };
  const versions = scenes.filter(s => s.dir === scene.dir && s.id === scene.id).length;
  return <div className="s2-review">
    <div className="s2-review-head">
      <span className={`s2-badge ${status === 'accepted' ? 'done' : status === 'changes' ? 'paused' : 'todo'}`}>{tr(STATUS[status])}</span>
      {versions > 1 && <span className="hint">{tr('version {v} of {n}', { v: scenes.filter(s => s.dir === scene.dir && s.id === scene.id).findIndex(s => s.key === scene.key) + 1, n: versions })}</span>}
      {rec && <span className="hint mono">{rec.rounds} {tr(rec.rounds === 1 ? 'round' : 'rounds')} · {money(rec.cost)}{rec.usage ? ` · ${tr('{s}% of a session, {w}% of the week', { s: rec.usage.session, w: rec.usage.week })}` : ''}{rec.problems ? ` · ${rec.problems} ${tr('problems left')}` : ''}</span>}
      <span className="spacer" />
      {status !== 'accepted'
        ? <button type="button" className="btn primary" disabled={busy} onClick={() => act(() => post('/api/dev/sg/review', { theme: scene.dir, scene: scene.stem, decision: 'accepted' }))}>{tr('Accept')}</button>
        : <button type="button" className="btn" disabled={busy} onClick={() => act(() => post('/api/dev/sg/review', { theme: scene.dir, scene: scene.stem, decision: 'pending' }))}>{tr('Undo accept')}</button>}
    </div>
    <form className="s2-review-note" onSubmit={e => { e.preventDefault(); if (note.trim()) act(async () => { await post('/api/dev/sg/revise', { theme: scene.dir, app: scene.id, note }); setNote(''); }); }}>
      <textarea value={note} onChange={e => setNote(e.target.value)} rows={2} placeholder={tr('What differs from the original: what to change (a revision is written as a new version beside this one)')} aria-label={tr('Note for a revision')} />
      <button type="submit" className="btn" disabled={busy || running || !note.trim()}>{running ? tr('Revising…') : tr('Revise with note')}</button>
    </form>
    {error && <p className="error" role="alert">{error}</p>}
    {rec && rec.turns.length > 0 && <details className="s2-turns">
      <summary>{tr('What this conversion took')}{rec.effort ? ` · ${tr('effort {e}', { e: rec.effort })}` : ''}{rec.scene ? ` · ${tr('scene ≈ {n} tokens, its canvas code ≈ {c}', { n: rec.scene.tokens, c: rec.scene.canvas })}` : ''}</summary>
      <table>
        <thead><tr><th>{tr('Turn')}</th><th>{tr('Cost')}</th><th>{tr('Read')}</th><th>{tr('From cache')}</th><th>{tr('Wrote')}</th><th>{tr('Time')}</th><th>{tr('Problems after')}</th></tr></thead>
        <tbody>{rec.turns.map((t, i) => <tr key={i}>
          <td>{tr(TURN[t.kind] ?? t.kind)}</td><td>{money(t.cost)}</td>
          <td>{t.read ? t.read.toLocaleString(lang) : '—'}</td><td>{t.read ? `${Math.round(100 * (t.cached ?? 0) / t.read)}%` : '—'}</td><td>{t.read ? (t.wrote ?? 0).toLocaleString(lang) : '—'}</td>
          <td>{Math.round(t.seconds)} s</td><td>{t.problems}</td>
        </tr>)}</tbody>
      </table>
      <p className="hint">{tr('Read and wrote are tokens. A turn that reads most of its tokens from the cache costs about a tenth to read; wrote counts the model\'s thinking too.')}</p>
    </details>}
    {rec?.reviewerNote && <p className="hint">{tr('This version answers the note')}: “{rec.reviewerNote}”</p>}
    {rec?.note && <p className="s2-note">{tr('The model')}: {rec.note}</p>}
    {!!rev?.notes.length && <ul className="s2-notes">{rev.notes.map((n, i) => <li key={i}><span className="hint mono">{new Date(n.at).toLocaleString(lang)}</span> {n.text}</li>)}</ul>}
    {jobs.map(j => <div key={j.pid + j.started} className={`s2-job${j.alive ? ' alive' : ''}`}><p><span className={`s2-badge ${j.alive ? 'active' : 'done'}`}>{tr(j.alive ? 'Revising' : 'Ended')}</span> <span className="hint">“{j.note}”</span></p>{j.tail.length > 0 && <pre>{j.tail.join('\n')}</pre>}</div>)}
  </div>;
}

export function RewritePanel() {
  const [sceneKey, setSceneKey] = useQuery('rw', scenes[0]?.key ?? '');
  const doc = scenes.find(s => s.key === sceneKey) ?? scenes[0];
  const theme = themes.find(t => t.id === doc?.look);
  const { data: sg, error: sgError, refresh } = useSg();
  const { orig, error } = useOriginal(theme, doc?.id);
  const duration = orig?.d ?? doc?.duration ?? 8;
  const [t, setT] = useState(1.5), [playing, setPlaying] = useState(false);
  const left = useRef<HTMLCanvasElement>(null), right = useRef<HTMLCanvasElement>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const shown = useMemo(() => doc && orig ? { ...doc, duration, transition: orig.transition } : doc, [doc, orig, duration]);

  useEffect(() => {
    if (!playing) return;
    let raf = 0, last = performance.now();
    const tick = (now: number) => { setT(x => { const n = x + (now - last) / 1000; return n >= duration ? 0 : n; }); last = now; raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, duration]);

  useEffect(() => {
    const draw = (cv: HTMLCanvasElement | null, f: (c: CanvasRenderingContext2D) => void) => {
      if (!cv) return; const c = cv.getContext('2d')!; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
      c.setTransform(cv.width / 1600, 0, 0, cv.width / 1600, 0, 0); c.save(); try { f(c); } catch (e) { setWarnings([(e as Error).message]); } c.restore();
    };
    if (orig) draw(left.current, c => orig.frame(c, t, duration));
    if (shown && theme) draw(right.current, c => { measureIn(theme); const fr = evaluate(shown, theme, t, kit); paintFrame(c, fr, shown, theme); setWarnings(w => (w.join() === fr.warnings.join() ? w : fr.warnings)); });
  }, [t, orig, shown, theme, duration]);

  if (!doc || !theme) return <p className="brief-empty">{tr('No rewritten scenes yet.')}</p>;
  const count = (e: Entity): number => 1 + (e.children ?? []).reduce((a, c) => a + count(c), 0);
  const versions = scenes.filter(s => s.dir === doc.dir && s.id === doc.id);
  return <div className="new-main sections">
    {sgError && <p className="error" role="alert">{tr('The API did not answer: {e}', { e: sgError })}</p>}
    <Library sg={sg} current={doc} onOpen={k => { setSceneKey(k); setPlaying(false); }} />
    <Section n={2} title="Original and rewrite" tip="On the left the look's own scene as its raw canvas code draws it; on the right the same scene as a node tree, drawn by the scene graph engine, at the same time." count={`${t.toFixed(2)} / ${duration.toFixed(1)} s`}
      aside={<div className="s2-rw-pick">
        <label className="s2-look-select"><span className="field-label">{tr('Scene')}</span>
          <select value={latestOf(doc.dir).find(s => s.id === doc.id)?.key ?? doc.key} onChange={e => setSceneKey(e.target.value)}>{themes.map(th => <optgroup key={th.id} label={th.name}>{latestOf(scenes.find(s => s.look === th.id)?.dir ?? th.id).map(s => <option key={s.key} value={s.key}>{s.title ?? s.id}</option>)}</optgroup>)}</select>
        </label>
        {versions.length > 1 && <label className="s2-look-select"><span className="field-label">{tr('Version')}</span>
          <select value={doc.key} onChange={e => setSceneKey(e.target.value)}>{versions.map((s, i) => <option key={s.key} value={s.key}>{i + 1}{s.version ? ` · ${new Date(s.version).toLocaleString(lang)}` : ` · ${tr('first')}`}</option>)}</select>
        </label>}
      </div>}>
      <div className="s2-compare">
        <figure><canvas ref={left} width={800} height={450} role="img" aria-label={tr('The original scene')} /><figcaption>{tr('Original: raw canvas code')}</figcaption></figure>
        <figure><canvas ref={right} width={800} height={450} role="img" aria-label={tr('The rewritten scene')} /><figcaption>{tr('Rewrite: node tree')}</figcaption></figure>
      </div>
      <div className="s2-scrub">
        <button type="button" className="btn" onClick={() => setPlaying(p => !p)}>{playing ? tr('Pause') : tr('Play')}</button>
        <button type="button" className="btn" aria-label={tr('Back a tenth of a second')} onClick={() => { setPlaying(false); setT(x => Math.max(0, x - 0.1)); }}><ChevronLeft className="glyph" /></button>
        <input type="range" min={0} max={duration} step={0.01} value={t} aria-label={tr('Time')} onChange={e => { setPlaying(false); setT(Number(e.target.value)); }} />
        <button type="button" className="btn" aria-label={tr('On a tenth of a second')} onClick={() => { setPlaying(false); setT(x => Math.min(duration, x + 0.1)); }}><ChevronRight className="glyph" /></button>
      </div>
      {error && <p className="error">{error}</p>}
      {warnings.length > 0 && <ul className="s2-warnings">{warnings.slice(0, 8).map((w, i) => <li key={i}>{w}</li>)}</ul>}
      <Review key={doc.key} sg={sg} scene={doc} onChange={refresh} />
    </Section>
    <Section n={3} title="The rewrite" tip="What the scene is now: its look's theme and prefabs, and the scene as one tree with its motion as components and clips." count={`${count(doc.root) - 1} ${tr('entities')}`}>
      <div className="points-grid three">
        <Cell label="Look"><p>{theme.name}</p><p className="hint mono">{theme.source ? `${theme.source.look} ${theme.source.version}` : theme.id}</p></Cell>
        <Cell label="Prefabs"><ul className="chips inline">{Object.keys(theme.prefabs).map(p => <li key={p} className="chip" title={theme.prefabs[p].note}><span className="chip-text">{p}</span></li>)}</ul></Cell>
        <Cell label="Materials"><ul className="chips inline">{Object.keys(theme.materials).map(m => <li key={m} className="chip"><span className="chip-text">{m}</span></li>)}</ul></Cell>
      </div>
      <Tree root={doc.root} />
    </Section>
  </div>;
}
