// The motion graph's components in the Objects workspace (docs/motion-graph-plan.md, MG-07). Components: every type
// the board's graphs place (the board's, and a take's own), whether its code is written in the look, its specimen sheet,
// the nodes that place it, and the component job that writes it. Nodes: every scene's nodes. Either can be drawn on
// its own (a component through its channels, nodes where they are in their scene over its time), played live, and
// measured: how long a frame takes to draw in this browser, and a strip of what it draws (src/mg/bench.ts).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { tr } from '../i18n/index.ts';
import { benchComponent, benchGL, benchNodes, placeBox, sweep, W, H, type BenchResult, type GLBenchResult, type Stats } from '../mg/bench.ts';
import { evaluate } from '../mg/evaluate.ts';
import { compileComponents, paintFlat, type CompiledComponents } from '../mg/flat.ts';
import { KIT_DEFS } from '../mg/kit.ts';
import { loadMotionPlayback } from '../mg/playback.ts';
import { andSpend } from '../agents/spend.ts';
import type { Timing } from '../mg/time.ts';
import type { ComponentDef, Instance, MotionSceneView, MotionView, Value } from '../mg/types.ts';
import { resolveDefs, sequenceDefs } from '../mg/validate.ts';
import { typeColour } from '../mg/wireframe.ts';
import { motionApi } from './api.ts';
import { loadAssetImages } from './asset-images.ts';
import type { StoryboardDoc } from './types.ts';

interface Use { key: string; node: Instance; params: Record<string, Value>; box: [number, number, number, number] }
/** A component type as the board has it: the board's, or a take's own (`own` its key). */
interface Entry { type: string; own?: string; def: ComponentDef; coded: boolean; uses: Use[]; sheet?: string }
type Target =
  | { kind: 'component'; entry: Entry; use: number }
  | { kind: 'nodes'; key: string; ids: string[] };

const sceneName = (s: MotionSceneView) => `${String(s.index + 1).padStart(2, '0')} · ${s.title}${s.key !== s.scene ? ` · ${tr('take')} ${s.key.split('@')[1]}` : ''}`;
const ms = (v: number) => v < 10 ? v.toFixed(2) : v.toFixed(1);
const timingOf = (s: MotionSceneView): Timing => ({ laid: new Map(s.laid), solved: new Map(s.solved), dropped: s.dropped });

export default function MotionComponents({ doc }: { doc: StoryboardDoc }) {
  const [data, setData] = useState<MotionView | null>(null);
  const [view, setView] = useState<'components' | 'nodes'>('components');
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<{ text: string; error?: boolean } | null>(null);
  const [big, setBig] = useState<string | null>(null);
  const [ticked, setTicked] = useState<{ key: string; ids: Set<string> }>({ key: '', ids: new Set() });
  const [target, setTarget] = useState<Target | null>(null);

  const load = useCallback(() => motionApi.view(doc.id).then(setData, () => setData(null)), [doc.id]);
  useEffect(() => { void load(); }, [load]);

  // Every type the graphs place, with the nodes that place it.
  const entries = useMemo<Entry[]>(() => {
    if (!data) return [];
    const out = new Map<string, Entry>();
    for (const sv of data.scenes) {
      const own = sv.seq.components ?? {}, defs = resolveDefs(sequenceDefs(data.defs, sv.seq));
      for (const node of sv.seq.instances) {
        if (node.type in KIT_DEFS || !defs[node.type]) continue;
        const mine = node.type in own, id = mine ? `${node.type}@${sv.key}` : node.type, def = defs[node.type];
        const e = out.get(id) ?? { type: node.type, own: mine ? sv.key : undefined, def, coded: sv.coded.includes(node.type), uses: [], sheet: sv.sheets[node.type] };
        e.uses.push({
          key: sv.key, node,
          params: { ...Object.fromEntries(Object.entries(def.params ?? {}).flatMap(([p, s]) => s.default === undefined ? [] : [[p, s.default]])), ...node.params },
          box: node.box ?? [-def.size[0] / 2, -def.size[1] / 2, def.size[0], def.size[1]],
        });
        e.sheet ??= sv.sheets[node.type];
        out.set(id, e);
      }
    }
    // the board's types no graph places any more, so they are still seen
    for (const [type, def] of Object.entries(data.defs)) if (!(type in KIT_DEFS) && !out.has(type)) out.set(type, { type, def, coded: data.coded.includes(type), uses: [] });
    return [...out.values()].sort((a, b) => Number(!!a.own) - Number(!!b.own) || a.type.localeCompare(b.type));
  }, [data]);

  const write = async (list: Entry[]) => {
    for (const e of list) {
      setBusy(e.own ? `${e.type}@${e.own}` : e.type); setNote({ text: `${tr('Writing')} ${e.type}… ${tr('about a minute each')}` });
      try {
        const r = await motionApi.component(doc.id, e.type, e.own);
        const errs = r.problems.filter(p => p.level === 'error'), warns = r.problems.filter(p => p.level === 'warning');
        setNote({ text: `${e.type}: ${tr('saved')}${andSpend(r.cost, r.spend)}${errs.length ? ` · ${errs.length} ${tr('errors left')}: ${errs[0].message}` : ''}${warns.length ? ` · ${warns[0].message}` : ''}`, error: errs.length > 0 });
      } catch (err) { setNote({ text: `${e.type}: ${(err as Error).message}`, error: true }); break; }
    }
    setBusy(null); compiled.current.clear(); await load();
    // the video draws with the new code too
    void loadMotionPlayback(doc.id, { fresh: true });
  };
  // A take's own type made the board's: every scene may place it, and its code is written once for all of them.
  const share = async (e: Entry) => {
    if (!e.own) return;
    setBusy('share');
    try {
      const r = await motionApi.share(doc.id, e.own, [e.type]);
      setNote({ text: r.shared.length ? `${tr('Now the board\'s')}: ${r.shared.join(', ')}` : r.kept.map(k => `${k.type} ${tr('stays')}: ${k.why}`).join('; '), error: !r.shared.length });
    } catch (err) { setNote({ text: (err as Error).message, error: true }); }
    setBusy(null); compiled.current.clear(); await load();
  };

  // The look's components compiled for a scene, once, and how long that took.
  const compiled = useRef(new Map<string, Promise<{ made: CompiledComponents; ms: number }>>());
  const compiledFor = useCallback((key: string) => {
    let p = compiled.current.get(key);
    if (!p) {
      p = Promise.all([motionApi.source(doc.id, key), loadAssetImages(doc)]).then(([{ source }]) => {
        const a = performance.now(), made = compileComponents(source);
        return { made, ms: performance.now() - a };
      });
      p.catch(() => compiled.current.delete(key));
      compiled.current.set(key, p);
    }
    return p;
  }, [doc]);

  if (!data || !data.scenes.length) return null;
  const missing = entries.filter(e => !e.coded && !e.def.parts && e.uses.length);
  return <section className="mgc" aria-label={tr('Motion graph components')}>
    <div className="mgc-head">
      <h2>{tr('Motion graph components')}</h2>
      <div className="mg-seg" role="group" aria-label={tr('Show')}>
        <button type="button" className={`btn ghost${view === 'components' ? ' on' : ''}`} aria-pressed={view === 'components'} onClick={() => setView('components')}>{tr('Components')} ({entries.length})</button>
        <button type="button" className={`btn ghost${view === 'nodes' ? ' on' : ''}`} aria-pressed={view === 'nodes'} onClick={() => setView('nodes')}>{tr('Nodes by scene')} ({data.scenes.reduce((n, s) => n + s.seq.instances.filter(x => x.type !== 'camera').length, 0)})</button>
      </div>
      <button type="button" className="btn" disabled={!!busy || !missing.length} onClick={() => void write(missing)}>{tr('Write every missing component')} ({missing.length})</button>
      {data.look && <span className="mg-meta">{tr('Look')}: {data.look}</span>}
    </div>
    {note && <p className={`mg-note${note.error ? ' err' : ''}`} role="status">{note.text}</p>}

    {target && <Bench key={target.kind === 'component' ? `c:${target.entry.type}@${target.entry.own ?? ''}:${target.use}` : `n:${target.key}:${target.ids.join(',')}`}
      target={target} data={data} compiledFor={compiledFor} onClose={() => setTarget(null)} onUse={use => target.kind === 'component' && setTarget({ ...target, use })} />}

    {view === 'components' ? <div className="mgc-list">
      {entries.map(e => {
        const id = e.own ? `${e.type}@${e.own}` : e.type;
        return <article key={id} className="mgc-type">
          <header>
            <b>{e.type}</b>
            <span className={`mgc-state ${e.coded ? 'ok' : e.def.parts ? 'parts' : 'none'}`}>{e.coded ? tr('code written') : e.def.parts ? tr('made of parts') : tr('no code yet')}</span>
          </header>
          <p>{e.def.about}</p>
          <p className="mg-kv"><span>{tr('placed')}</span> {e.uses.length ? `${e.uses.length} ${tr('nodes')}, ${tr('in')} ${[...new Set(e.uses.map(u => u.key))].length} ${tr('scenes')}` : tr('by no scene')} · {e.own ? `${tr('a type of')} ${e.own} ${tr('itself')}` : tr('the board\'s type')}{e.def.extends ? ` · ${tr('extends')} ${e.def.extends}` : ''}</p>
          <p className="mg-kv"><span>{tr('channels')}</span> {Object.keys(e.def.channels).join(', ') || '—'}</p>
          {e.def.made && <p className="mg-kv"><span>{tr('code by')}</span> {e.def.made.model ?? e.def.made.by}{andSpend(e.def.made.cost, e.def.made.spend)}</p>}
          {e.uses.length > 0 && <p className="mg-kv mgc-uses"><span>{tr('nodes')}</span> {e.uses.map(u => `${u.node.id} (${u.key})`).join(', ')}</p>}
          {e.sheet && <button type="button" className="mgc-sheet" onClick={() => setBig(e.sheet!)} aria-label={`${tr('Specimen sheet of')} ${e.type}`}><img src={e.sheet} alt="" /></button>}
          <div className="mgc-actions">
            {e.uses.length > 0 && (e.def.parts
              ? <button type="button" className="btn" onClick={() => setTarget({ kind: 'nodes', key: e.uses[0].key, ids: [e.uses[0].node.id] })}>{tr('Render a node of it alone')}</button>
              : <button type="button" className="btn" disabled={!e.coded} title={e.coded ? undefined : tr('It has no code yet')} onClick={() => setTarget({ kind: 'component', entry: e, use: 0 })}>{tr('Render it alone')}</button>)}
            {!e.def.parts && e.uses.length > 0 && <button type="button" className="btn ghost" disabled={!!busy} onClick={() => void write([e])}>{busy === id ? tr('Writing…') : e.coded ? tr('Write it again') : tr('Write its code')}</button>}
            {e.own && <button type="button" className="btn ghost" disabled={!!busy} onClick={() => void share(e)}>{tr('Make it the board\'s')}</button>}
          </div>
        </article>;
      })}
    </div> : <div className="mgc-scenes">
      {data.scenes.map(sv => {
        const nodes = sv.seq.instances.filter(n => n.type !== 'camera'), mine = ticked.key === sv.key ? ticked.ids : new Set<string>();
        const tick = (id: string, on: boolean) => setTicked(t => { const ids = new Set(t.key === sv.key ? t.ids : []); if (on) ids.add(id); else ids.delete(id); return { key: sv.key, ids }; });
        return <details key={sv.key} className="mgc-scene" open={data.scenes.length <= 6}>
          <summary><b>{sceneName(sv)}</b> <span className="mg-meta">{nodes.length} {tr('nodes')} · {sv.duration.toFixed(1)} s</span></summary>
          <div className="mgc-scene-bar">
            <button type="button" className="btn ghost" disabled={!mine.size} onClick={() => setTarget({ kind: 'nodes', key: sv.key, ids: [...mine] })}>{tr('Render the ticked alone')} ({mine.size})</button>
            <button type="button" className="btn ghost" onClick={() => setTarget({ kind: 'nodes', key: sv.key, ids: [] })}>{tr('Render the whole scene')}</button>
          </div>
          <table className="mgc-nodes">
            <thead><tr><th /><th>{tr('node')}</th><th>{tr('type')}</th><th>{tr('code')}</th><th>{tr('what it is')}</th><th /></tr></thead>
            <tbody>{nodes.map(n => {
              const def = resolveDefs(sequenceDefs(data.defs, sv.seq))[n.type], state = n.type === 'group' ? tr('kit') : def?.parts ? tr('parts') : sv.coded.includes(n.type) ? tr('written') : tr('none');
              return <tr key={n.id} className={mine.has(n.id) ? 'on' : ''}>
                <td><input type="checkbox" checked={mine.has(n.id)} aria-label={`${tr('Tick')} ${n.id}`} onChange={e => tick(n.id, e.target.checked)} /></td>
                <td><b>{n.id}</b>{n.parent ? <small> {tr('in')} {n.parent}</small> : null}</td>
                <td><i className="mg-type" style={{ color: typeColour(n.type) }}>{n.type}</i></td>
                <td className={`mgc-code ${state === tr('written') || state === tr('kit') || state === tr('parts') ? 'ok' : 'none'}`}>{state}</td>
                <td className="mgc-about">{n.about}</td>
                <td><button type="button" className="btn ghost" onClick={() => setTarget({ kind: 'nodes', key: sv.key, ids: [n.id] })}>{tr('Alone')}</button></td>
              </tr>;
            })}</tbody>
          </table>
        </details>;
      })}
    </div>}
    {big && <div className="mgc-big" role="dialog" aria-label={tr('Specimen sheet')} onClick={() => setBig(null)}><img src={big} alt={tr('Specimen sheet')} /></div>}
  </section>;
}

/**
 * What is drawn on its own, playing live with each frame's time, and measured on request: every frame drawn and timed
 * (a component through its channels; nodes over their scene, against the same frames with nothing drawn), with a strip.
 */
function Bench({ target, data, compiledFor, onClose, onUse }: {
  target: Target; data: MotionView; compiledFor(key: string): Promise<{ made: CompiledComponents; ms: number }>; onClose(): void; onUse(use: number): void;
}) {
  const key = target.kind === 'component' ? target.entry.uses[target.use].key : target.key;
  const sv = data.scenes.find(s => s.key === key)!;
  const [made, setMade] = useState<{ made: CompiledComponents; ms: number } | null>(null);
  const [error, setError] = useState('');
  const [playing, setPlaying] = useState(true);
  const [t, setT] = useState(0);
  const [live, setLive] = useState<{ ms: number; label: string } | null>(null);
  const [result, setResult] = useState<BenchResult | null>(null);
  const [measuring, setMeasuring] = useState<number | null>(null);
  // the same frames through the GPU compositor (MG-17 phase 0.2), optionally with one node tilted in 3D
  const [gl, setGl] = useState<GLBenchResult | null>(null);
  const [tilt, setTilt] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => { let gone = false; compiledFor(key).then(m => !gone && setMade(m), e => !gone && setError((e as Error).message)); return () => { gone = true; }; }, [key, compiledFor]);

  const timing = useMemo(() => timingOf(sv), [sv]);
  const only = useMemo(() => target.kind === 'nodes' && target.ids.length ? new Set(target.ids) : undefined, [target]);
  const use = target.kind === 'component' ? target.entry.uses[target.use] : null;
  const frames = useMemo(() => target.kind === 'component' ? sweep(target.entry.def) : null, [target]);
  const draw = target.kind === 'component' && made ? made.made.components[target.entry.type] : undefined;
  const length = frames ? frames.length / 30 : sv.duration;

  // One frame at a time on screen: drawn and timed, as it plays or where the slider puts it.
  const paint = useCallback((at: number) => {
    const c = canvas.current?.getContext('2d', { willReadFrequently: true });
    if (!c || !made) return;
    const a = performance.now();
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H);
    let label = '';
    try {
      if (frames && use && draw) {
        const f = frames[Math.min(frames.length - 1, Math.floor(at * 30))];
        // (on the look's background mid-way through a scene, past its transition in)
        made.made.frame(c, 30, 60, k => { k.save(); placeBox(k, use.box); draw(k, use.params, f.ch, { t: at }); k.restore(); });
        label = f.label;
      } else if (!frames) {
        const frame = evaluate(sv.seq, at, { timing, defs: data.defs });
        made.made.frame(c, at, sv.duration, k => paintFlat(k, frame, made.made, { only, missing: (k, l) => { const [x, y, w, h] = l.box; k.save(); k.setLineDash([8, 6]); k.strokeStyle = typeColour(l.type); k.lineWidth = 2; k.strokeRect(x, y, w, h); k.restore(); } }));
      }
      c.getImageData(0, 0, 1, 1);
      setLive(l => ({ ms: l ? l.ms * .9 + (performance.now() - a) * .1 : performance.now() - a, label }));
    } catch (e) { setError((e as Error).message); }
  }, [made, frames, use, draw, sv, timing, data.defs, only]);
  useEffect(() => {
    if (!playing || measuring !== null || !made) return;
    let raf = 0;
    const t0 = performance.now() - t * 1000;
    const step = () => { const at = ((performance.now() - t0) / 1000) % length; setT(at); paint(at); raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // (t is where playing starts, read once)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, measuring, made, paint, length]);
  useEffect(() => { if (!playing) paint(t); }, [playing, t, paint]);

  const measure = async () => {
    if (!made) return;
    setPlaying(false); setMeasuring(0); setResult(null); setError('');
    const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
    c.canvas.width = W; c.canvas.height = H;
    try {
      setResult(target.kind === 'component' && use && draw
        ? await benchComponent(c, { draw, def: target.entry.def, params: use.params, box: use.box, made: made.made, onProgress: setMeasuring })
        : await benchNodes(c, { seq: sv.seq, timing, defs: data.defs, made: made.made, duration: sv.duration, only: only ?? new Set(sv.seq.instances.map(n => n.id)), onProgress: setMeasuring }));
    } catch (e) { setError((e as Error).message); }
    setMeasuring(null);
  };

  const measureGL = async () => {
    if (!made || target.kind !== 'nodes') return;
    setPlaying(false); setMeasuring(0); setGl(null); setError('');
    try {
      // (a group is not a surface: its children are)
      const first = target.ids.find(id => sv.seq.instances.find(n => n.id === id)?.type !== 'group') ?? sv.seq.instances.find(n => n.type !== 'camera' && n.type !== 'group')?.id;
      setGl(await benchGL({ seq: sv.seq, timing, defs: data.defs, made: made.made, duration: sv.duration, only, tilt: tilt && first ? { id: first, angle: .45 } : undefined, onProgress: setMeasuring }));
    } catch (e) { setError((e as Error).message); }
    setMeasuring(null);
  };
  const what = target.kind === 'component'
    ? `${target.entry.type}${target.entry.own ? ` (${target.entry.own})` : ''}, ${tr('as')} ${use!.node.id} ${tr('has it')}`
    : `${target.ids.length ? target.ids.join(', ') : tr('the whole scene')} · ${sceneName(sv)}`;
  const row = (name: string, s: Stats) => <tr><th>{name}</th><td>{ms(s.median)}</td><td>{ms(s.p95)}</td><td>{ms(s.max)}</td><td>{ms(s.mean)}</td></tr>;
  return <div className="mgc-bench" aria-label={tr('Drawn on its own')}>
    <div className="mgc-bench-head">
      <h3>{tr('Drawn on its own')}: {what}</h3>
      {target.kind === 'component' && target.entry.uses.length > 1 && <label className="mg-scene">{tr('as the node')}
        <select value={target.use} onChange={e => onUse(Number(e.target.value))}>{target.entry.uses.map((u, i) => <option key={i} value={i}>{u.node.id} · {u.key}</option>)}</select>
      </label>}
      <button type="button" className="btn ghost" onClick={() => setPlaying(p => !p)} disabled={measuring !== null}>{playing ? tr('Pause') : tr('Play')}</button>
      <button type="button" className="btn" onClick={() => void measure()} disabled={!made || measuring !== null}>{measuring !== null ? `${tr('Measuring')}… ${Math.round(measuring * 100)}%` : tr('Measure every frame')}</button>
      {target.kind === 'nodes' && <>
        <button type="button" className="btn ghost" onClick={() => void measureGL()} disabled={!made || measuring !== null} title={tr('The same frames through the GPU compositor: each node drawn once into a surface and laid down by WebGL, drawn again only when its content changes')}>{tr('Measure with the GPU compositor')}</button>
        <label className="mg-check" title={tr('Tilts the first ticked node (or the scene\'s first) 25° in 3D in the compositor\'s strip')}><input type="checkbox" checked={tilt} onChange={e => setTilt(e.target.checked)} /> {tr('tilt one node in 3D')}</label>
      </>}
      <button type="button" className="btn ghost" onClick={onClose}>{tr('Close')}</button>
    </div>
    {error && <p className="mg-note err">{error}</p>}
    <div className="mgc-bench-main">
      <div className="mgc-bench-stage">
        <canvas ref={canvas} width={W} height={H} aria-label={what} />
        <div className="mg-transport">
          <span className="mg-time">{t.toFixed(2)} / {length.toFixed(2)} s{live?.label ? ` · ${live.label}` : ''}</span>
          <input type="range" min={0} max={length} step={1 / 30} value={t} onChange={e => { setPlaying(false); setT(Number(e.target.value)); }} aria-label={tr('Playhead')} />
          <span className="mg-time" title={tr('Each frame shown here, the look\'s background and finish with it')}>{live ? `${ms(live.ms)} ms ${tr('a frame shown')}` : ''}</span>
        </div>
      </div>
      <div className="mgc-bench-numbers">
        {made && <p className="mg-kv"><span>{tr('compiled')}</span> {ms(made.ms)} ms · {tr('the look and every component of the scene')}</p>}
        {result ? <>
          <table className="mgc-stats">
            <thead><tr><th>ms {tr('a frame')}</th><th>{tr('median')}</th><th>p95</th><th>{tr('max')}</th><th>{tr('mean')}</th></tr></thead>
            <tbody>
              {row(target.kind === 'component' ? tr('its draw') : tr('drawn'), result.draw)}
              {result.base && row(tr('nothing drawn'), result.base)}
              {result.evaluate && row(tr('evaluating the graph'), result.evaluate)}
            </tbody>
          </table>
          <p className="mg-kv"><span>{tr('frames')}</span> {result.frames} · {tr('the first')} {ms(result.first)} ms</p>
          {result.base && <p className="mg-kv"><span>{tr('its own cost')}</span> ≈ {ms(Math.max(0, result.draw.median - result.base.median))} ms {tr('a frame, over the background')}</p>}
          <p className="mg-kv"><span>{tr('at most')}</span> ≈ {Math.floor(1000 / Math.max(.01, result.draw.p95 + (result.evaluate?.p95 ?? 0)))} fps {tr('at p95, drawn alone in this browser')}</p>
        </> : <p className="hint">{tr('Measure every frame draws it at 30 frames a second over its time (a component: at rest, then each channel from 0 to 1), each frame timed with its pixels flushed.')}</p>}
      </div>
    </div>
    {result && <div className="mgc-strip">{result.strip.map((s, i) => <figure key={i}><img src={s.url} alt="" /><figcaption>{s.label}</figcaption></figure>)}</div>}
    {gl && <div className="mgc-gl">
      <h4>{tr('GPU compositor')} · {gl.renderer}</h4>
      <table className="mgc-stats">
        <thead><tr><th>ms {tr('a frame')}</th><th>{tr('median')}</th><th>p95</th><th>{tr('max')}</th><th>{tr('mean')}</th></tr></thead>
        <tbody>
          {result?.draw && row(tr('2D canvas, as now'), result.draw)}
          {row(tr('GPU compositor, all of it'), gl.total)}
          {row(tr('… repainting surfaces'), gl.repaint)}
          {row(tr('… uploading them to the GPU'), gl.upload)}
          {row(tr('… compositing'), gl.composite)}
        </tbody>
      </table>
      <p className="mg-kv"><span>{tr('repainted')}</span> {gl.repainted.toFixed(2)} {tr('of')} {gl.surfaces} {tr('surfaces a frame on average (a group\'s children are surfaces; the background and finish only when they change with time)')} · {tr('the first frame')} {ms(gl.first)} ms</p>
      <p className="mg-kv"><span>{tr('differs')}</span> {gl.differ.map(d => `${(d.share * 100).toFixed(2)}% ${tr('at')} ${d.t.toFixed(1)} s`).join(' · ')} {tr('from the 2D canvas (filtering at edges, and drawing past a node\'s box is cut at its margin)')}</p>
      {!result && <p className="hint">{tr('Measure every frame too, to compare with the 2D canvas.')}</p>}
      <div className="mgc-strip">{gl.strip.map((s, i) => <figure key={i}><img src={s.url} alt="" /><figcaption>{s.label}</figcaption></figure>)}</div>
    </div>}
  </div>;
}
