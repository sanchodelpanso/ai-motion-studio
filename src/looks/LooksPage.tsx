// The look library: art directions kept across storyboards. Describe a look in words and pictures, have ten
// applications of it planned (each from another subject, seen another way), see them drawn as 2D loops in the
// look, and iterate: every round is a version, kept to compare and to go back to. A storyboard takes a version
// as its guide.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import RefStrip from '../storyboard/RefStrip.tsx';
import Showcase3D from './Showcase3D.tsx';
import { EnginePicker, store, useEngine } from '../storyboard/engine.tsx';
import { took, usd } from '../storyboard/run-state.tsx';
import { FRAME_H, FRAME_W, drawSketch } from '../storyboard/sketches/index.ts';
import { FAMILY_LABEL, type StoryboardDoc } from '../storyboard/types.ts';
import {
  SHOWCASE_SIZE, currentVersion, isDraft, libraryApi, showcaseDoc,
  type LibraryLook, type LibraryLookSummary, type LookApplication, type LookJobStatus, type LookVersion,
} from './library.ts';

const Brand = () => <div className="brand"><span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>CS Motion</div>;
const when = (at: number) => new Date(at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
const PLAY_KEY = 'cs-motion.looks.play';

/** An application drawn in the look: a loop at its own speed while playing, else its card moment. */
function Loop({ doc, index, playing }: { doc: StoryboardDoc; index: number; playing: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = canvas.current?.getContext('2d');
    if (!c) return;
    const s = doc.scenes[index], d = s.end - s.start;
    if (!playing) { drawSketch(c, doc, index, s.thumb); return; }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      drawSketch(c, doc, index, (((now - start) / 1000) % d) / d);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [doc, index, playing]);
  return <canvas ref={canvas} width={FRAME_W / 3} height={FRAME_H / 3} className="look-loop" />;
}

/** An application as planned: editable while its version is a draft. */
function AppCard({ app, draft, kept, onKeep, onChange, onRemove }: {
  app: LookApplication; draft: boolean; kept: boolean; onKeep(on: boolean): void; onChange(app: LookApplication): void; onRemove(): void;
}) {
  const field = (key: 'title' | 'perspective' | 'domain' | 'brief', label: string, rows = 0) => draft
    ? rows
      ? <textarea aria-label={label} rows={rows} defaultValue={app[key]} onBlur={e => e.target.value.trim() !== app[key] && onChange({ ...app, [key]: e.target.value.trim() })} />
      : <input aria-label={label} defaultValue={app[key]} onBlur={e => e.target.value.trim() !== app[key] && onChange({ ...app, [key]: e.target.value.trim() })} />
    : <span>{app[key]}</span>;
  return (
    <div className="look-app plan">
      <div className="look-app-head">
        {field('title', 'Title')}
        {draft && <button type="button" className="icon-btn" aria-label={`Remove ${app.title}`} onClick={onRemove}>×</button>}
      </div>
      <div className="look-app-tags">{field('perspective', 'Perspective')}<span aria-hidden="true">·</span>{field('domain', 'Subject')}</div>
      {field('brief', 'What it shows', 3)}
      <div className="hint">{app.d} s · {app.beats.map(([t, w]) => `${t}s ${w}`).join(' · ')}</div>
      {draft && <label className="check"><input type="checkbox" checked={kept} onChange={e => onKeep(e.target.checked)} /> Keep when proposing again</label>}
    </div>
  );
}

function Spec({ v }: { v: LookVersion }) {
  const spec = v.spec;
  if (!spec) return null;
  return (
    <details className="look-spec">
      <summary>
        <span className="badge">{FAMILY_LABEL[spec.family]}</span>
        {spec.palette && <span className="swatches">{[spec.palette.paper, ...spec.palette.inks.map(i => i.color)].map(c => <i key={c} style={{ background: c }} title={c} />)}</span>}
        {spec.medium && <span className="hint">{spec.medium}</span>}
      </summary>
      {spec.signatures.length > 0 && <><div className="field-label">What makes it this look</div><ul>{spec.signatures.map(s => <li key={s}>{s}</li>)}</ul></>}
      {spec.avoid.length > 0 && <><div className="field-label">Avoid</div><ul>{spec.avoid.map(s => <li key={s}>{s}</li>)}</ul></>}
    </details>
  );
}

export default function LooksPage() {
  const choice = useEngine({ tools: false });
  const [looks, setLooks] = useState<LibraryLookSummary[] | null>(null);
  const [id, setId] = useState(() => new URLSearchParams(location.search).get('look') ?? '');
  const [look, setLook] = useState<LibraryLook | null>(null);
  const [versionId, setVersionId] = useState('');
  const [status, setStatus] = useState<LookJobStatus>({ job: null, last: null });
  const [error, setError] = useState('');
  const [newName, setNewName] = useState('');
  const [ask, setAsk] = useState('');
  const [feedback, setFeedback] = useState('');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [keep, setKeep] = useState<string[]>([]);
  const [playing, setPlaying] = useState(() => store.get(PLAY_KEY, true));
  const [now, setNow] = useState(Date.now());

  useEffect(() => { store.set(PLAY_KEY, playing); }, [playing]);
  const loadList = useCallback(() => libraryApi.list().then(setLooks).catch(e => setError((e as Error).message)), []);
  useEffect(() => { loadList(); }, [loadList]);

  const loadLook = useCallback(async (which = id) => {
    if (!which) { setLook(null); return; }
    try {
      const l = await libraryApi.get(which);
      setLook(l);
      setVersionId(v => l.versions.some(x => x.id === v) ? v : (currentVersion(l)?.id ?? ''));
    } catch (e) {
      // Never leave another look on screen under this one's name: a button there would act on the wrong look.
      setLook(null);
      setError((e as Error).message);
      loadList();
    }
  }, [id, loadList]);
  useEffect(() => {
    // The look picked before stays on screen only until this one arrives, never in its place.
    setLook(l => l?.id === id ? l : null);
    setError('');
    loadLook();
    const url = new URL(location.href);
    if (id) url.searchParams.set('look', id); else url.searchParams.delete('look');
    history.replaceState(null, '', url);
  }, [id, loadLook]);

  // While a run works on the look: its progress, and the look as it saves more of it.
  const job = status.job;
  useEffect(() => {
    if (!id) return;
    let stop = false;
    (async () => {
      let seen = -1;
      for (;;) {
        const s = await libraryApi.status(id).catch(() => null);
        if (stop) return;
        if (s) {
          setStatus(s);
          const progress = s.job ? s.job.done.length + s.job.failed.length : -2;
          if (progress !== seen) { seen = progress; loadLook(); }
          if (!s.job) return;
        }
        await sleep(1500);
      }
    })();
    return () => { stop = true; };
  }, [id, job?.id, loadLook]);
  useEffect(() => {
    if (!job) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [job?.id]);

  const v = look?.versions.find(x => x.id === versionId) ?? (look ? currentVersion(look) : undefined);
  const doc = useMemo(() => look && v ? showcaseDoc(look, v) : null, [look, v]);
  const draft = !!v && isDraft(v);
  const busy = !!job;
  const missing = v?.sketch ? v.applications.filter(a => !v.sketch!.scenes[a.id]) : [];
  const run = { engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }) };

  const act = async (work: () => Promise<unknown>) => {
    setError('');
    try { await work(); } catch (e) { setError((e as Error).message); }
  };
  const begin = (started: Promise<unknown>) => act(async () => { await started; setStatus(await libraryApi.status(id)); });

  const create = () => act(async () => {
    const made = await libraryApi.create({ name: newName.trim(), notes: '', refs: [] });
    setNewName('');
    await loadList();
    setId(made.id);
  });
  const edit = (change: { notes?: string; refs?: string[]; applications?: LookApplication[] }) => act(async () => {
    if (!look || !v) return;
    setLook(await libraryApi.edit(look.id, { version: v.id, ...change }));
  });
  const branch = () => act(async () => {
    if (!look || !v) return;
    const l = await libraryApi.branch(look.id, v.id);
    setLook(l);
    setVersionId(l.versions[0].id);
  });
  const propose = () => v && begin(libraryApi.propose(id, { ...run, version: v.id, ask, keep: keep.filter(k => v.applications.some(a => a.id === k)) }));
  const sketch = () => v && begin(libraryApi.sketch(id, { ...run, version: v.id }).then(j => { setVersionId(j.version); return j; }));
  const redraw = () => v && confirm(`Redraw ${v.id} in 2D from scratch with ${choice.model}? Its current drawing is replaced.`)
    && begin(libraryApi.sketch(id, { ...run, version: v.id, rebuild: true }));
  const iterate = () => v && begin(libraryApi.sketch(id, { ...run, version: v.id, feedback, notes }).then(j => {
    setVersionId(j.version);
    setFeedback('');
    setNotes({});
    return j;
  }));
  const removeLook = () => look && confirm(`Delete the look "${look.name}" and all its versions?`) && act(async () => {
    await libraryApi.remove(look.id);
    setId('');
    await loadList();
  });

  const lastHere = status.last && status.last.look === id ? status.last : null;
  const noted = Object.values(notes).filter(n => n.trim()).length;

  return (
    <div className="sb looks">
      <header className="topbar">
        <Brand />
        <nav className="gen-nav" aria-label="Sections">
          <a href="/">Studio</a>
          <a href="/generate.html">Generate</a>
          <a href="/storyboard.html">Storyboard</a>
          <a href="/looks.html" aria-current="page">Looks</a>
        </nav>
        <div className="spacer" />
      </header>

      <div className="looks-layout">
        <aside className="looks-list" aria-label="Looks">
          <form className="looks-new" onSubmit={e => { e.preventDefault(); if (newName.trim()) create(); }}>
            <input value={newName} onChange={e => setNewName(e.target.value)} placeholder="New look's name" aria-label="New look's name" />
            <button className="go" disabled={!newName.trim()}>New look</button>
          </form>
          {looks?.map(l => (
            <button key={l.id} type="button" className={`looks-item${l.id === id ? ' on' : ''}`} onClick={() => setId(l.id)}>
              <span className="looks-thumbs">{l.refs.map(r => <img key={r} src={`/scenes/${r}`} alt="" />)}</span>
              <span className="looks-name">{l.name}</span>
              <span className="hint">{l.versions} version{l.versions === 1 ? '' : 's'}{l.current ? ` · ${l.current} current` : ''}</span>
            </button>
          ))}
          {looks && !looks.length && <p className="hint">No looks yet. Name one above to start: describe it in words and pictures, and its showcase is planned and drawn from them.</p>}
        </aside>

        <main className="looks-main">
          {error && <p className="error" role="alert">{error}</p>}
          {!look && <div className="empty"><h1>Look library</h1><p>Art directions kept across storyboards. Each is tried on ten applications, from different subjects and seen in different ways, drawn as short 2D loops; every round of changes is a version, and a storyboard takes one as its guide.</p></div>}
          {look && look.id === id && v && doc && (
            <>
              <div className="looks-head">
                <input className="looks-title" defaultValue={look.name} key={look.id} aria-label="Look name"
                  onBlur={e => { const name = e.target.value.trim(); if (name && name !== look.name) act(async () => { setLook(await libraryApi.rename(look.id, name)); loadList(); }); }} />
                <button type="button" className="quiet" onClick={removeLook} disabled={busy}>Delete look</button>
              </div>

              <div className="looks-versions" role="tablist" aria-label="Versions">
                {look.versions.map(x => (
                  <button key={x.id} role="tab" aria-selected={x.id === v.id} onClick={() => setVersionId(x.id)} className="looks-version">
                    <strong>{x.id}</strong>{look.current === x.id && <span className="badge solid">current</span>}
                    {isDraft(x) && <span className="badge new">draft</span>}
                    <span className="hint">{when(x.at)}{x.from ? ` · from ${x.from}` : ''}</span>
                  </button>
                ))}
              </div>
              <div className="actions">
                {look.current !== v.id && !draft && <button className="quiet" onClick={() => act(async () => setLook(await libraryApi.setCurrent(look.id, v.id)))}>Make {v.id} current</button>}
                {look.versions.length > 1 && <button className="quiet" disabled={busy} onClick={() => confirm(`Delete ${v.id}?`) && act(async () => { const l = await libraryApi.removeVersion(look.id, v.id); setLook(l); setVersionId(currentVersion(l)?.id ?? ''); })}>Delete {v.id}</button>}
                {v.ask && <span className="hint">Asked of it: “{v.ask}”</span>}
              </div>

              <section className="looks-direction">
                <div className="field-label">Art direction<span>{draft ? 'Words and pictures: what every frame in this look is.' : `${v.id} is ${v.sketch ? 'drawn' : 'built'} and kept as it is.`}</span></div>
                {draft
                  ? <textarea key={v.id} defaultValue={v.notes} rows={6} disabled={busy} onBlur={e => e.target.value !== v.notes && edit({ notes: e.target.value })}
                    placeholder="e.g. Two-ink risograph print of isometric 3D dioramas: warm off-white paper, ink blue #2B4C9B and fluorescent pink #FF4F9A, shading as coarse grain, no gradients; thick even outlines; condensed grotesque type set small." />
                  : <p className="looks-notes">{v.notes || <span className="hint">No words: the pictures are the look.</span>}</p>}
                {draft
                  ? <RefStrip refs={v.refs} onChange={refs => edit({ refs })} label="Look pictures" max={8} />
                  : <div className="refs">{v.refs.map(r => <a key={r} className="ref" href={`/scenes/${r}`} target="_blank" rel="noreferrer"><img src={`/scenes/${r}`} alt="" /></a>)}</div>}
                {!draft && <div className="actions"><button className="quiet" onClick={branch} disabled={busy}>Change the words or pictures (new version)</button></div>}
                <Spec v={v} />
              </section>

              {draft && (
                <section className="looks-plan" aria-labelledby="looks-plan-h">
                  <div className="looks-showcase-head">
                    <h2 className="sec" id="looks-plan-h">Showcase plan</h2>
                    <span className="hint">{v.applications.length ? `${v.applications.length} applications: edit them, or keep some and propose again` : 'Not planned yet'}</span>
                  </div>
                  {v.applications.length ? (
                    <div className="looks-grid">
                      {v.applications.map((a, i) => (
                        <AppCard key={`${v.id}-${a.id}`} app={a} draft={!busy} kept={keep.includes(a.id)}
                          onKeep={on => setKeep(k => on ? [...k, a.id] : k.filter(x => x !== a.id))}
                          onChange={next => edit({ applications: v.applications.map((x, k) => k === i ? next : x) })}
                          onRemove={() => edit({ applications: v.applications.filter((_, k) => k !== i) })} />
                      ))}
                    </div>
                  ) : <p className="hint">Propose the showcase: ten applications of the look, each from a different subject and seen a different way (isometric, flat front-on, top-down, close-up, wide, cutaway…).</p>}
                  <div className="looks-run">
                    <input value={ask} onChange={e => setAsk(e.target.value)} disabled={busy} placeholder="Optional: what the applications should explore, e.g. more data graphics; one dark scene; a character." aria-label="What the applications should explore" />
                    <div className="actions">
                      <button className={v.applications.length ? 'quiet' : 'go'} disabled={busy || !choice.ready || (!v.notes.trim() && !v.refs.length)} onClick={propose}
                        title={!v.notes.trim() && !v.refs.length ? 'Describe the look in words or pictures first' : undefined}>{v.applications.length ? `Propose again${keep.length ? ` (keeping ${keep.length})` : ''}` : 'Propose the showcase'}</button>
                      {job?.kind === 'propose' && <span className="hint">Planning ({job.phase}) · {took((now - job.started) / 1000)}</span>}
                    </div>
                  </div>
                </section>
              )}

              {v.applications.length > 0 && (
                <section className="looks-showcase" aria-labelledby="looks-2d-h">
                  <div className="looks-showcase-head">
                    <h2 className="sec" id="looks-2d-h">2D</h2>
                    {v.sketch ? <label className="check"><input type="checkbox" checked={playing} onChange={e => setPlaying(e.target.checked)} /> Play</label>
                      : <span className="hint">Each application drawn as a short loop in the look: quick and cheap, and what the 3D build follows.</span>}
                  </div>
                  {v.sketch && (
                    <div className="looks-grid">
                      {v.applications.map((a, i) => (
                        <figure key={a.id} className="look-app">
                          {v.sketch!.scenes[a.id]
                            ? <Loop doc={doc} index={i} playing={playing} />
                            : <div className="look-loop empty-loop">{job?.drawing.includes(a.id) ? 'Drawing…' : v.sketch!.failed?.find(f => f.scene === a.id)?.error ?? 'Not drawn yet'}</div>}
                          <figcaption>
                            <strong>{a.title}</strong>
                            <span className="hint">{a.perspective} · {a.domain}</span>
                            {a.note && <span className="hint">Asked: “{a.note}”</span>}
                            <input aria-label={`Note on ${a.title} for the next version`} placeholder="Note for the next version" value={notes[a.id] ?? ''} disabled={busy}
                              onChange={e => setNotes(n => ({ ...n, [a.id]: e.target.value }))} />
                          </figcaption>
                        </figure>
                      ))}
                    </div>
                  )}
                  <div className="looks-run">
                    {v.sketch && (
                      <>
                        <div className="field-label">Next version<span>{noted ? `${noted} application note${noted === 1 ? '' : 's'}` : 'What to change, for the whole look'}</span></div>
                        <textarea value={feedback} onChange={e => setFeedback(e.target.value)} rows={3} disabled={busy}
                          placeholder="e.g. Less pink, more paper; outlines thinner; type smaller and set in caps; the grain coarser in shadows." />
                      </>
                    )}
                    <EnginePicker choice={choice} disabled={busy} />
                    <div className="actions">
                      {busy
                        ? <button className="go stop" onClick={() => act(() => libraryApi.cancel(id))}>Stop</button>
                        : !v.sketch
                          ? <button className="go" disabled={!choice.ready} onClick={sketch}>Draw it in 2D</button>
                          : <>
                            {missing.length > 0 && <button className="quiet" disabled={!choice.ready} onClick={sketch}>Draw the {missing.length} missing</button>}
                            <button className="quiet" disabled={!choice.ready} onClick={redraw} title="Draw this version again from nothing, replacing its drawing: for a drawing that went wrong, or with a better model">Redraw from scratch</button>
                            <button className="go" disabled={!choice.ready || (!feedback.trim() && !noted)} onClick={iterate}>Make {`v${look.versions.reduce((n, x) => Math.max(n, Number(x.id.slice(1))), 0) + 1}`}</button>
                          </>}
                      {job?.kind === 'sketch' && <span className="hint">{job.phase === 'style' ? 'Writing the style' : `Drawing ${job.done.length + job.failed.length} of ${v.applications.length}`} · {job.version} · {took((now - job.started) / 1000)}</span>}
                      {!job && lastHere && <span className={lastHere.ok ? 'hint' : 'error'}>{lastHere.ok ? `Done in ${took(lastHere.seconds)}` : lastHere.error}{lastHere.cost ? ` · ${usd(lastHere.cost)}` : ''}</span>}
                    </div>
                  </div>
                </section>
              )}

              {v.applications.length > 0 && <Showcase3D key={look.id} look={look} v={v} doc={doc} busy2d={busy} onChanged={() => loadLook()} onVersion={setVersionId} />}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
