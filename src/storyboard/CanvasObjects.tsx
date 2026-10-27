// Objects of a canvas 2D look: what the objects scan (src/storyboard/object-scan.ts) finds in its code, parsed, not
// read by a model, and how each thing draws once the scenes are traced (object-trace.ts): its families of copies, the
// kinds of thing its names say, and every drawing function in neither. Each variant shows as drawn in its scene, with
// its size, shadow, radii and fonts on the frame, so copies that drift apart can be seen side by side.
import { useEffect, useMemo, useRef, useState } from 'react';
import { tr } from '../i18n/index.ts';
import { objectsApi } from './api.ts';
import { loadAssetImages } from './asset-images.ts';
import type { FnTrace, ObjectScan, ScanVariant, TraceCode } from './object-scan.ts';
import { pictureOf, traceScene } from './object-trace.ts';
import { SKETCH_FONTS } from './sketches/index.ts';
import { pad2, type Look2D, type StoryboardDoc } from './types.ts';
import { useUIState } from './ui-state.tsx';
import { isGraphCode } from '../sg/look.ts';

type Tab = 'families' | 'kinds' | 'loose';
/** A variant's trace: its largest drawing over the scenes traced, and every size it was drawn at. */
interface Seen { scene: string; fn: string; best: FnTrace; sizes: [number, number][]; shadow: number[]; radii: number[]; fonts: string[]; /** Scenes it was seen drawing in: what ran, where the parse may miss a call. */ scenes: string[] }

/** The marked code of the scenes pictures are drawn from, the last few: each is large. */
const codes = new Map<string, Promise<TraceCode>>();
const codeOf = (board: string, look: string, scene: string, at: number) => {
  const key = `${board}/${look}/${scene}@${at}`;
  if (!codes.has(key)) {
    if (codes.size >= 6) codes.delete(codes.keys().next().value!);
    codes.set(key, objectsApi.traceCode(board, look, scene).catch(e => { codes.delete(key); throw e; }));
  }
  return codes.get(key)!;
};
/** Pictures drawn, and the queue that draws them one at a time so the page stays live. */
const pictures = new Map<string, string | null>();
let queue: Promise<unknown> = Promise.resolve();
const fontsReady = () => Promise.all(SKETCH_FONTS.map(f => document.fonts.load(f))).catch(() => undefined);

const px = ([w, h]: [number, number]) => `${w}×${h}`;
const spread = (sizes: [number, number][]) => {
  if (!sizes.length) return '';
  const by = [...sizes].sort((a, b) => a[0] * a[1] - b[0] * b[1]), lo = by[0], hi = by.at(-1)!;
  return hi[0] * hi[1] > lo[0] * lo[1] * 1.3 ? `${px(lo)} – ${px(hi)}` : px(by[by.length >> 1]);
};

export function CanvasObjects({ doc, look, picker }: { doc: StoryboardDoc; look: Look2D; /** The look picker, shown in the toolbar. */ picker?: React.ReactNode }) {
  /** The last scan: undefined while it is read, null when the look has none. */
  const [scan, setScan] = useState<ObjectScan | null | undefined>(undefined);
  const [busy, setBusy] = useState(''), [error, setError] = useState('');
  const [tab, setTab] = useUIState<Tab>(doc.id, `objects.tab.${look.id}`, 'families', v => v === 'families' || v === 'kinds' || v === 'loose');
  const [find, setFind] = useState('');
  const stop = useRef(false);
  useEffect(() => { setScan(undefined); objectsApi.scan(doc.id, look.id).then(setScan, e => setError((e as Error).message)); }, [doc.id, look.id]);

  const rescan = async () => {
    setBusy(tr('Scanning…')); setError('');
    try { setScan(await objectsApi.rescan(doc.id, look.id)); } catch (e) { setError((e as Error).message); } finally { setBusy(''); }
  };
  // Scenes to trace: drawn on canvas, and not traced on their drawing and style as they are now.
  const fresh = (id: string) => { const t = scan?.trace?.[id]; return !!t && t.at === look.scenes[id]?.at && t.style === scan?.styleHash; };
  const traceable = doc.scenes.filter(s => look.scenes[s.id]?.code.trim() && !isGraphCode(look.scenes[s.id].code)).map(s => s.id);
  // A scene that stopped is tried again.
  const todo = traceable.filter(id => !fresh(id) || scan?.trace?.[id]?.error);
  const trace = async () => {
    stop.current = false; setError('');
    await Promise.all([fontsReady(), loadAssetImages(doc).catch(() => undefined)]);
    for (const [k, id] of todo.entries()) {
      if (stop.current) break;
      setBusy(`${tr('Tracing')} SC ${pad2(doc.scenes.findIndex(s => s.id === id) + 1)} · ${k + 1} / ${todo.length}`);
      try {
        const code = await objectsApi.traceCode(doc.id, look.id, id), got = await traceScene(code);
        const t = { at: code.at, style: code.styleHash, ...got };
        await objectsApi.saveTrace(doc.id, look.id, id, t);
        setScan(s => s && { ...s, trace: { ...s.trace, [id]: t } });
      } catch (e) { setError(`${id}: ${(e as Error).message}`); }
    }
    setBusy('');
  };

  // Each variant's largest drawing, and every size, shadow, radius and font it was drawn with.
  const seen = useMemo(() => {
    const out = new Map<string, Seen>();
    if (!scan?.trace) return out;
    for (const v of scan.variants) {
      let s: Seen | undefined;
      for (const fn of v.functions) for (const [scene, t] of Object.entries(scan.trace)) {
        const f = t.fns[fn];
        if (!f) continue;
        const area = (b: FnTrace) => b.best.box[2] * b.best.box[3];
        if (!s) s = { scene, fn, best: f, sizes: [], shadow: [], radii: [], fonts: [], scenes: [] };
        else if (area(f) > area(s.best)) Object.assign(s, { scene, fn, best: f });
        s.sizes.push(f.size); s.shadow.push(f.shadow); s.radii.push(...f.radii); s.fonts.push(...f.fonts); s.scenes.push(scene);
      }
      if (s) out.set(v.hash, { ...s, radii: [...new Set(s.radii)].sort((a, b) => a - b), fonts: [...new Set(s.fonts)].sort(), scenes: [...new Set([...v.scenes, ...s.scenes])] });
    }
    return out;
  }, [scan]);

  if (scan === undefined) return <div className="objects-fit"><div className="objects-toolbar">{picker}</div><p className="hint">{tr('Reading the last scan…')}</p></div>;
  const byHash = new Map((scan?.variants ?? []).map(v => [v.hash, v]));
  const scn = (id: string) => `SC ${pad2(doc.scenes.findIndex(s => s.id === id) + 1)}`;
  const q = find.trim().toLowerCase();
  const matches = (v: ScanVariant) => !q || v.names.some(n => n.toLowerCase().includes(q));
  const reached = (v: ScanVariant) => v.scenes.length > 0 || seen.has(v.hash);
  const grouped = new Set([...(scan?.families ?? []).flatMap(f => f.variants), ...(scan?.kinds ?? []).flatMap(k => k.variants)]);
  const drawing = new Set((scan?.functions ?? []).filter(f => f.draws).map(f => f.id));
  const loose = (scan?.variants ?? []).filter(v => !grouped.has(v.hash) && v.functions.some(f => drawing.has(f)) && reached(v) && matches(v))
    .sort((a, b) => b.scenes.length - a.scenes.length || b.chars - a.chars);
  const groups = tab === 'families'
    ? (scan?.families ?? []).map(f => ({ id: f.id, title: f.label, kind: f.kind, variants: f.variants, scenes: f.scenes, differs: f.differs }))
    : (scan?.kinds ?? []).map(k => ({ id: k.kind, title: k.kind, kind: '', variants: k.variants, scenes: k.scenes, differs: [] as string[] }));
  const shown = groups.map(g => ({ ...g, list: g.variants.map(h => byHash.get(h)!).filter(v => v && matches(v)).sort((a, b) => b.scenes.length - a.scenes.length) })).filter(g => g.list.length);
  /** How the group's variants draw apart, from the trace: sizes, shadows, radii, fonts. */
  const drawnApart = (list: ScanVariant[]) => {
    const s = list.map(v => seen.get(v.hash)).filter((x): x is Seen => !!x), out: string[] = [];
    if (s.length < 2) return out;
    const sizes = spread(s.map(x => x.best.size));
    if (sizes.includes('–')) out.push(`${tr('drawn at')} ${sizes}`);
    const shadowed = s.filter(x => Math.max(...x.shadow) >= .5).length;
    if (shadowed && shadowed < s.length) out.push(tr('shadow on {n} of {m}', { n: shadowed, m: s.length }));
    const radii = new Set(s.map(x => x.radii.join('/')).filter(Boolean));
    const few = (xs: string[]) => `${xs.slice(0, 6).join(', ')}${xs.length > 6 ? ` +${xs.length - 6}` : ''}`;
    if (radii.size > 1) out.push(`${tr('radii')} ${few([...new Set(s.flatMap(x => x.radii))].sort((a, b) => a - b).map(String))}`);
    const fonts = new Set(s.map(x => x.fonts.join(' + ')).filter(Boolean));
    if (fonts.size > 1) out.push(`${tr('{n} font sets', { n: fonts.size })}: ${few([...new Set(s.flatMap(x => x.fonts))].sort())}`);
    return out;
  };
  const card = (v: ScanVariant) => <VariantCard key={v.hash} doc={doc} look={look} variant={v} seen={seen.get(v.hash)} traced={!!scan?.trace} scn={scn} />;
  const n = scan?.totals, traced = traceable.length - todo.length;
  const failed = traceable.filter(id => fresh(id) && scan?.trace?.[id]?.error);

  return <div className="objects-fit">
    <div className="objects-toolbar">
      {picker}
      <button type="button" className="quiet" disabled={!!busy} onClick={rescan}>{tr('Scan the code')}</button>
      {scan && (busy.startsWith(tr('Tracing'))
        ? <button type="button" className="go stop" onClick={() => { stop.current = true; }}>{tr('Stop')}</button>
        : <button type="button" className="go" disabled={!!busy || !todo.length} onClick={trace}
          title={tr('Runs each scene at ten moments with every function traced: the size each thing is drawn at, its shadow, radii, fonts and colours, and its picture. No model.')}>
          {todo.length ? tr('Trace {n} scenes', { n: todo.length }) : tr('All scenes traced')}</button>)}
      <span className="objects-toolbar-status hint">{busy || (scan && `${tr('Scanned')} ${new Date(scan.at).toLocaleString()} · ${tr('traced {n} of {m} scenes', { n: traced, m: traceable.length })}`)}</span>
    </div>
    {error && <p className="error" role="alert">{error}</p>}
    {!!failed.length && <details className="scan-failed"><summary className="hint">{tr('{n} scenes stopped while traced: what they drew before is kept', { n: failed.length })}</summary>
      <ul>{failed.map(id => <li key={id} className="hint"><span className="mono">{scn(id)}</span> {scan?.trace?.[id]?.error}</li>)}</ul></details>}
    {!scan || !n ? <div className="workspace-empty objects-empty">
      <h2>{tr('Objects')}</h2>
      <p>{tr('Not scanned yet. The scan parses the look\'s code (no model) for the things it draws and the copies of each.')}</p>
    </div> : <>
      <div className="objects-toolbar">
        <span className="review-tabs" role="tablist" aria-label={tr('Objects')}>
          <button type="button" role="tab" aria-selected={tab === 'families'} className={tab === 'families' ? 'on' : ''} onClick={() => setTab('families')}>{tr('Families')} · {scan.families.length}</button>
          <button type="button" role="tab" aria-selected={tab === 'kinds'} className={tab === 'kinds' ? 'on' : ''} onClick={() => setTab('kinds')}>{tr('Kinds')} · {scan.kinds.length}</button>
          <button type="button" role="tab" aria-selected={tab === 'loose'} className={tab === 'loose' ? 'on' : ''} onClick={() => setTab('loose')}>{tr('Not grouped')} · {loose.length}</button>
        </span>
        <input type="search" className="scan-find" placeholder={tr('Find by name')} aria-label={tr('Find by name')} value={find} onChange={e => setFind(e.target.value)} />
        <span className="objects-toolbar-status hint">{tr('{functions} functions, {drawing} drawing, {variants} written apart', { functions: n.functions, drawing: n.drawing, variants: n.variants })}</span>
      </div>
      <div className="scan-list">
        {tab === 'loose'
          ? <section className="scan-group">
            <p className="hint">{tr('Drawing functions in no family and of no kind their names say, used by a scene: the things the scan could not place.')}</p>
            <div className="scan-cards">{loose.map(card)}</div>
          </section>
          : shown.map(g => {
            const apart = drawnApart(g.list);
            return <section key={g.id} className="scan-group">
              <div className="scan-group-head">
                <strong className="mono">{g.title}</strong>
                {g.kind && <span className="badge">{g.kind}</span>}
                <span className="hint">{g.list.length} {tr('variants')} · {g.scenes.length} {tr('scenes')}</span>
                {[...g.differs, ...apart].map(d => <span key={d} className="scan-differs">{d}</span>)}
              </div>
              <div className="scan-cards">{g.list.map(card)}</div>
            </section>;
          })}
      </div>
    </>}
  </div>;
}

function VariantCard({ doc, look, variant: v, seen, traced, scn }: { doc: StoryboardDoc; look: Look2D; variant: ScanVariant; seen?: Seen; traced: boolean; scn(id: string): string }) {
  const shadow = seen && Math.max(...seen.shadow);
  const scenes = (seen?.scenes ?? v.scenes).slice().sort((a, b) => doc.scenes.findIndex(s => s.id === a) - doc.scenes.findIndex(s => s.id === b));
  return <div className="scan-card">
    {seen ? <Picture doc={doc} look={look} seen={seen} /> : <div className="scan-pic empty"><span className="hint">{traced ? tr('Not seen at the moments traced') : tr('Not traced yet')}</span></div>}
    <div className="scan-name mono" title={v.names.join(', ')}>{v.names.join(', ')}</div>
    <div className="scan-meta">
      {seen && <span>{spread(seen.sizes)}</span>}
      {seen && <span className={shadow! >= .5 ? 'on' : ''}>{shadow! >= .5 ? tr('shadow') : shadow! > 0 ? tr('some shadow') : tr('no shadow')}</span>}
      {!!seen?.radii.length && <span>r {seen.radii.join('/')}</span>}
      {!!seen?.fonts.length && <span>{seen.fonts.slice(0, 2).join(', ')}{seen.fonts.length > 2 ? '…' : ''}</span>}
    </div>
    <div className="scan-meta hint" title={scenes.map(scn).join(', ')}>
      {scenes.length ? `${scenes.slice(0, 4).map(scn).join(', ')}${scenes.length > 4 ? ` +${scenes.length - 4}` : ''}` : tr('no scene')}
      {v.functions.length > 1 && ` · ${v.functions.length} ${tr('copies')}`}
    </div>
  </div>;
}

/** A variant's picture, drawn once it scrolls into view, one at a time. */
function Picture({ doc, look, seen }: { doc: StoryboardDoc; look: Look2D; seen: Seen }) {
  const key = `${look.id}/${seen.scene}/${seen.fn}@${seen.best.best.t}`;
  const [src, setSrc] = useState<string | null | undefined>(pictures.get(key));
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (pictures.has(key)) { setSrc(pictures.get(key)); return; }
    const el = box.current;
    if (!el) return;
    let alive = true;
    const watch = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      watch.disconnect();
      queue = queue.then(async () => {
        if (!alive) return;
        try {
          const code = await codeOf(doc.id, look.id, seen.scene, look.scenes[seen.scene]?.at ?? 0);
          const canvas = pictureOf(code, seen.fn, seen.best.best.t, seen.best.best.box);
          pictures.set(key, canvas ? canvas.toDataURL('image/png') : null);
        } catch { pictures.set(key, null); }
        if (alive) setSrc(pictures.get(key));
        await new Promise(r => setTimeout(r, 0));
      });
    }, { rootMargin: '200px' });
    watch.observe(el);
    return () => { alive = false; watch.disconnect(); };
  }, [key]);
  return <div className="scan-pic" ref={box}>
    {src ? <img src={src} alt="" /> : <span className="hint">{src === null ? tr('Does not draw on its own') : tr('Drawing…')}</span>}
  </div>;
}
