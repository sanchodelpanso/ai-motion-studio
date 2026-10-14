// Objects: what the video's look draws with. A canvas look's are in CanvasObjects.tsx; a scene graph look's are here. The objects made for this video (prefabs its scenes added),
// the look's own and the shared kit's, each drawn in the look, with the scenes that use it. Everything here is the
// storyboard's own copy; an object worth keeping for other videos is moved to the global look from here.
import { useEffect, useMemo, useRef, useState } from 'react';
import { tr } from '../i18n/index.ts';
import { sgLooksApi } from '../sg/api.ts';
import { evaluate } from '../sg/evaluate.ts';
import { boardTheme, isGraphCode } from '../sg/look.ts';
import { measureIn, paintFrame } from '../sg/paint.ts';
import type { Entity, Prefab, SceneDoc } from '../sg/types.ts';
import { CanvasObjects } from './CanvasObjects.tsx';
import { pad2, type GraphLook, type Look2D, type StoryboardDoc } from './types.ts';

/** Which scenes use each prefab, by scene index, read from the scenes drawn in the look. */
function usesOf(doc: StoryboardDoc, look: Look2D): Map<string, number[]> {
  const out = new Map<string, number[]>();
  doc.scenes.forEach((s, i) => {
    const code = look.scenes[s.id]?.code;
    if (!code || !isGraphCode(code)) return;
    const seen = new Set<string>();
    const walk = (e: Entity) => { if (e.use) seen.add(e.use); e.children?.forEach(walk); };
    try { walk((JSON.parse(code) as SceneDoc).root); } catch { return; }
    // An object used inside another object counts for the scene too.
    const more = [...seen];
    for (let k = 0; k < more.length; k++) {
      const p = look.graph!.objects[more[k]] ?? look.graph!.theme.prefabs[more[k]];
      p?.children.forEach(function deep(e: Entity) { if (e.use && !seen.has(e.use)) { seen.add(e.use); more.push(e.use); } e.children?.forEach(deep); });
    }
    for (const n of seen) out.set(n, [...(out.get(n) ?? []), i]);
  });
  return out;
}

/** One object on its own, with its defaults, in the look: the frame's centre, a moment in. */
function Specimen({ g, name }: { g: GraphLook; name: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState('');
  useEffect(() => {
    const cv = ref.current, c = cv?.getContext('2d');
    if (!cv || !c) return;
    const theme = boardTheme(g), doc: SceneDoc = { sg: 1, id: 'specimen', look: g.from, duration: 4, transition: 'cut', root: { id: 'scene', children: [{ id: 'it', use: name, ground: [800, 470] }] } };
    try {
      c.setTransform(cv.width / 1600, 0, 0, cv.width / 1600, 0, 0); c.save();
      measureIn(theme);
      paintFrame(c, evaluate(doc, theme, 3, g.kit), doc, theme);
      c.restore(); setFailed('');
    } catch (e) { c.restore(); setFailed((e as Error).message); }
  }, [g, name]);
  return <div className="object-specimen">
    <canvas ref={ref} width={480} height={270} aria-label={tr('{name} drawn in the look', { name })} />
    {failed && <p className="hint">{tr('Does not draw on its own')}: {failed}</p>}
  </div>;
}

function ObjectCard({ g, name, prefab, uses, doc, children }: { g: GraphLook; name: string; prefab: Prefab; uses: number[]; doc: StoryboardDoc; children?: React.ReactNode }) {
  const params = Object.keys(prefab.params ?? {});
  return <div className="look2d object-card">
    <Specimen g={g} name={name} />
    <div className="look2d-head"><strong className="mono">{name}</strong>{children}</div>
    {prefab.note && <p className="hint">{prefab.note}</p>}
    {!!params.length && <p className="hint mono">{tr('Takes')} {params.join(', ')}</p>}
    <p className="hint">{uses.length ? `${tr('Used in')} ${uses.map(i => `SC ${pad2(i + 1)}`).join(', ')} · ${doc.scenes[uses[0]].title}${uses.length > 1 ? '…' : ''}` : tr('Not used in a scene yet')}</p>
  </div>;
}

export function ObjectsPanel({ doc, onRefresh, onReplace, onOpenLook }: { doc: StoryboardDoc; onRefresh(): void; onReplace(doc: StoryboardDoc): void; onOpenLook?(): void }) {
  // Every 2D look: a scene graph look's objects are its prefabs, a canvas look's are the library's (CanvasObjects).
  const looks = (doc.looks2d ?? []).filter(l => l.graph || Object.keys(l.scenes).length);
  const [pick, setPick] = useState(() => looks.find(l => l.id === doc.look2d)?.id ?? looks[0]?.id ?? '');
  const look = looks.find(l => l.id === pick) ?? looks[0];
  const [busy, setBusy] = useState(''), [error, setError] = useState(''), [note, setNote] = useState('');
  const uses = useMemo(() => look?.graph ? usesOf(doc, look) : new Map<string, number[]>(), [doc, look]);
  const picker = looks.length > 1 && <div className="view-toolbar"><label className="vfield"><span className="field-label">{tr('Look')}</span>
    <select value={look!.id} onChange={e => setPick(e.target.value)}>{looks.map(l => <option key={l.id} value={l.id}>{l.name}{l.library ? ` ${l.library.version}` : ''}{l.graph ? '' : tr(' · canvas')}{l.id === doc.look2d ? tr(' · produced in it') : ''}</option>)}</select></label></div>;
  if (look && !look.graph) return <div className="objects-panel">{picker}<CanvasObjects key={look.id} doc={doc} look={look} onReplace={onReplace} /></div>;
  if (!look?.graph) return <div className="workspace-empty"><h2>{tr('No objects yet')}</h2><p>{tr('Objects are what a scene graph look draws with. Try or produce this video in a look drawn as a scene graph (Look & style), and the look\'s objects, and any made for this video, are shown here.')}</p>
    {onOpenLook && <button type="button" className="go" onClick={onOpenLook}>{tr('Open Look & style')}</button>}</div>;
  const g = look.graph, own = Object.entries(g.objects), theirs = Object.entries(g.theme.prefabs), kit = Object.entries(g.kit.prefabs);
  const promote = async (name: string) => {
    if (!confirm(`Move "${name}" to the global look ${g.from}? Every video drawn in that look from now on can use it. This storyboard keeps its own copy.`)) return;
    setBusy(name); setError(''); setNote('');
    try { const r = await sgLooksApi.promote(doc.id, look.id, name); setNote(tr('Moved to the global look: {names}', { names: r.moved.join(', ') })); onRefresh(); }
    catch (e) { setError((e as Error).message); } finally { setBusy(''); }
  };
  return <div className="objects-panel">
    {picker || <div className="view-toolbar"><p className="hint">{look.name}{look.library ? ` ${look.library.version}` : ''} · {tr('scene graph, copied from the look library {when}', { when: new Date(g.at).toLocaleDateString() })}</p></div>}
    {error && <p className="error" role="alert">{error}</p>}
    {note && <p className="hint" role="status">{note}</p>}

    <section className="objects-section">
      <div className="field-label">{tr('Made for this video')}<span>{own.length} · {tr('stay on this storyboard unless you move one to the global look')}</span></div>
      {own.length
        ? <div className="looks2d-grid">{own.map(([name, p]) => <ObjectCard key={name} g={g} name={name} prefab={p} uses={uses.get(name) ?? []} doc={doc}>
          {g.promoted?.[name]
            ? <span className="badge solid" title={new Date(g.promoted[name]).toLocaleString()}>{tr('In the global look')}</span>
            : <button type="button" className="quiet" disabled={!!busy} onClick={() => promote(name)}>{busy === name ? tr('Moving…') : tr('Move to the global look')}</button>}
        </ObjectCard>)}</div>
        : <p className="hint">{tr('None yet: when a scene needs something the look has no object for, it makes one, and it shows up here.')}</p>}
    </section>

    <section className="objects-section">
      <div className="field-label">{tr('From the look')}<span>{theirs.length} · {g.from}</span></div>
      <div className="looks2d-grid">{theirs.map(([name, p]) => <ObjectCard key={name} g={g} name={name} prefab={p} uses={uses.get(name) ?? []} doc={doc} />)}</div>
    </section>

    <details className="objects-section">
      <summary className="field-label">{tr('From the shared kit')}<span>{kit.length} · {tr('effects and marks every look shares')}</span></summary>
      <div className="looks2d-grid">{kit.map(([name, p]) => <ObjectCard key={name} g={g} name={name} prefab={p} uses={uses.get(name) ?? []} doc={doc} />)}</div>
    </details>
  </div>;
}
