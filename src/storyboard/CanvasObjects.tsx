// Objects of a canvas 2D look: what the objects scan (src/storyboard/object-scan.ts) finds in its code, parsed, not
// read by a model, and how each thing draws once the scenes are traced (object-trace.ts): its families of copies, the
// kinds of thing its names say, and every drawing function in neither. Each variant shows as drawn in its scene, with
// its size, shadow, radii and fonts on the frame, so copies that drift apart can be seen side by side; the creator
// marks which are one object and which one is the standard (tools/objects/marks.ts), and a model can suggest more
// for what is left (tools/objects/suggest.ts).
import { useEffect, useMemo, useRef, useState } from 'react';
import { tr } from '../i18n/index.ts';
import { objectsApi } from './api.ts';
import { loadAssetImages } from './asset-images.ts';
import type { ObjectsStatus } from './canvas-objects.ts';
import { EngineNote, useEngine } from './engine.tsx';
import { SidePanel } from './Navigation.tsx';
import { emptyMarks, groupState, type FnTrace, type GroupState, type ObjectGroup, type ObjectMarks, type ObjectScan, type ScanVariant, type TraceCode } from './object-scan.ts';
import { pictureOf, traceScene } from './object-trace.ts';
import { SKETCH_FONTS } from './sketches/index.ts';
import { pad2, type Look2D, type StoryboardDoc } from './types.ts';
import { useUIState } from './ui-state.tsx';
import { isGraphCode } from '../sg/look.ts';

type Tab = 'families' | 'kinds' | 'loose' | 'marked';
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
const few = (xs: string[], n = 6) => `${xs.slice(0, n).join(', ')}${xs.length > n ? ` +${xs.length - n}` : ''}`;
const newId = () => `g${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
/** A group without these functions: a variant is one object, in one group. */
const stripped = (g: ObjectGroup, fns: string[]): ObjectGroup => ({ ...g, members: g.members.filter(m => !fns.includes(m)), keep: g.keep && fns.includes(g.keep) ? undefined : g.keep });

export function CanvasObjects({ doc, look, picker }: { doc: StoryboardDoc; look: Look2D; /** The look picker, shown in the toolbar. */ picker?: React.ReactNode }) {
  /** The last scan: undefined while it is read, null when the look has none. */
  const [scan, setScan] = useState<ObjectScan | null | undefined>(undefined);
  const [marks, setMarks] = useState<ObjectMarks>(emptyMarks);
  const [busy, setBusy] = useState(''), [error, setError] = useState('');
  const [tab, setTab] = useUIState<Tab>(doc.id, `objects.tab.${look.id}`, 'families', v => v === 'families' || v === 'kinds' || v === 'loose' || v === 'marked');
  const [helpers, setHelpers] = useUIState<boolean>(doc.id, `objects.helpers.${look.id}`, false, v => typeof v === 'boolean');
  const [find, setFind] = useState('');
  /** Variants picked, by hash: to mark as one, add to a group, or leave alone. */
  const [picked, setPicked] = useState<Set<string>>(new Set());
  /** The variant open in the side panel, by hash; and whether the model's panel is open. */
  const [open, setOpen] = useState(''), [panel, setPanel] = useState<'' | 'suggest'>('');
  /** The name typed for the picked variants' object, and the group being renamed with what is typed. */
  const [newName, setNewName] = useState(''), [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);
  /** Marked groups opened (or closed) by hand: an open group shows its variants side by side, a settled one as one card. */
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  /** Which marked groups the Marked tab lists: by where each stands. */
  const [standing, setStanding] = useUIState<GroupState | 'all'>(doc.id, `objects.standing.${look.id}`, 'open', v => ['open', 'merge', 'keep', 'merged', 'all'].includes(v as string));
  const [status, setStatus] = useState<ObjectsStatus | null>(null);
  const choice = useEngine({ tools: false });
  const stop = useRef(false);
  useEffect(() => {
    setScan(undefined); setPicked(new Set());
    objectsApi.scan(doc.id, look.id).then(setScan, e => setError((e as Error).message));
    objectsApi.marks(doc.id, look.id).then(setMarks, e => setError((e as Error).message));
  }, [doc.id, look.id]);
  // A model's run is followed while it goes; when it ends, its suggestions are read.
  const going = useRef(false);
  useEffect(() => {
    let alive = true, timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      try {
        const s = await objectsApi.status(doc.id);
        if (!alive) return;
        if (going.current && !s.job) objectsApi.marks(doc.id, look.id).then(setMarks, () => undefined);
        going.current = !!s.job;
        setStatus(s);
        timer = setTimeout(tick, s.job ? 1500 : 8000);
      } catch { timer = setTimeout(tick, 8000); }
    };
    tick();
    return () => { alive = false; clearTimeout(timer); };
  }, [doc.id, look.id]);

  const rescan = async () => {
    setBusy(tr('Scanning…')); setError('');
    try { setScan(await objectsApi.rescan(doc.id, look.id)); } catch (e) { setError((e as Error).message); } finally { setBusy(''); }
  };
  // Scenes to trace: drawn on canvas, and not traced on their drawing and style as they are now.
  const fresh = (id: string) => { const t = scan?.trace?.[id]; return !!t && t.at === look.scenes[id]?.at && t.style === scan?.styleHash; };
  const traceable = doc.scenes.filter(s => look.scenes[s.id]?.code.trim() && !isGraphCode(look.scenes[s.id].code)).map(s => s.id);
  // A scene that stopped is tried again.
  const todo = traceable.filter(id => !fresh(id) || scan?.trace?.[id]?.error);
  const trace = async (ids = todo) => {
    stop.current = false; setError('');
    await Promise.all([fontsReady(), loadAssetImages(doc).catch(() => undefined)]);
    for (const [k, id] of ids.entries()) {
      if (stop.current) break;
      setBusy(`${tr('Tracing')} SC ${pad2(doc.scenes.findIndex(s => s.id === id) + 1)} · ${k + 1} / ${ids.length}`);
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
  const variants = scan?.variants ?? [], byHash = new Map(variants.map(v => [v.hash, v]));
  const scn = (id: string) => `SC ${pad2(doc.scenes.findIndex(s => s.id === id) + 1)}`;
  const q = find.trim().toLowerCase();
  const visible = (v: ScanVariant) => (!q || v.names.some(n => n.toLowerCase().includes(q))) && (helpers || !v.helper);
  const reached = (v: ScanVariant) => v.scenes.length > 0 || seen.has(v.hash);
  const used = (v: ScanVariant) => seen.get(v.hash)?.scenes.length ?? v.scenes.length;

  // ── Marks ──
  const kept = marks.groups.filter(g => g.status !== 'suggested'), suggested = marks.groups.filter(g => g.status === 'suggested');
  const groupOf = (v: ScanVariant) => kept.find(g => v.functions.some(f => g.members.includes(f)));
  const left = (v: ScanVariant) => v.functions.some(f => marks.leave.includes(f));
  const membersOf = (g: ObjectGroup) => variants.filter(v => v.functions.some(f => g.members.includes(f)));
  const save = (change: (m: ObjectMarks) => ObjectMarks) => {
    const next = change(marks);
    setMarks(next);
    objectsApi.saveMarks(doc.id, look.id, next).then(setMarks, e => setError((e as Error).message));
  };
  /** Every group the creator marked without these functions; suggestions keep theirs. */
  const without = (groups: ObjectGroup[], fns: string[]) => groups.map(g => g.status === 'suggested' ? g : stripped(g, fns)).filter(g => g.members.length);
  const markAsOne = (list: ScanVariant[], name: string) => {
    if (!list.length) return;
    const fns = list.flatMap(v => v.functions), standard = [...list].sort((a, b) => used(b) - used(a))[0];
    save(m => ({ ...m, groups: [...without(m.groups, fns), { id: newId(), name, members: fns, keep: standard.functions[0], from: 'creator', at: Date.now() }], leave: m.leave.filter(f => !fns.includes(f)) }));
    setPicked(new Set());
  };
  const addTo = (g: ObjectGroup, list: ScanVariant[]) => {
    const fns = list.flatMap(v => v.functions);
    save(m => ({ ...m, groups: m.groups.map(x => x.id === g.id ? { ...x, members: [...new Set([...x.members, ...fns])] } : x.status === 'suggested' ? x : stripped(x, fns)).filter(x => x.members.length), leave: m.leave.filter(f => !fns.includes(f)) }));
    setPicked(new Set());
  };
  const standardOf = (g: ObjectGroup, v: ScanVariant) => save(m => ({ ...m, groups: m.groups.map(x => x.id === g.id ? { ...x, keep: v.functions[0] } : x) }));
  const removeFrom = (g: ObjectGroup, v: ScanVariant) => save(m => ({ ...m, groups: m.groups.map(x => x.id === g.id ? stripped(x, v.functions) : x).filter(x => x.members.length) }));
  const rename = (g: ObjectGroup, name: string) => { if (name.trim()) save(m => ({ ...m, groups: m.groups.map(x => x.id === g.id ? { ...x, name: name.trim().slice(0, 80) } : x) })); };
  const drop = (g: ObjectGroup) => save(m => ({ ...m, groups: m.groups.filter(x => x.id !== g.id) }));
  /** The creator's call on an open group (the same again takes it back), and their words on it. */
  const decide = (g: ObjectGroup, d: 'merge' | 'keep') => save(m => ({ ...m, groups: m.groups.map(x => x.id !== g.id ? x : x.decision === d ? (({ decision: _, ...rest }) => rest)(x) : { ...x, decision: d }) }));
  const noteOn = (g: ObjectGroup, note: string) => { if ((g.note ?? '') !== note.trim()) save(m => ({ ...m, groups: m.groups.map(x => x.id !== g.id ? x : note.trim() ? { ...x, note: note.trim().slice(0, 1000) } : (({ note: _, ...rest }) => rest)(x)) })); };
  const reopen = (g: ObjectGroup) => save(m => ({ ...m, groups: m.groups.map(x => x.id !== g.id ? x : (({ merged: _, ...rest }) => rest)(x)) }));
  const accept = (g: ObjectGroup) => {
    // A suggestion that names a group already marked joins it; any other becomes a group of its own.
    const into = kept.find(x => x.name === g.name);
    save(m => {
      const rest = without(m.groups.filter(x => x.id !== g.id), g.members);
      return { ...m, groups: into ? rest.map(x => x.id === into.id ? { ...x, members: [...new Set([...x.members, ...g.members])] } : x) : [...rest, { ...g, status: undefined, keep: g.keep ?? g.members[0] }] };
    });
  };
  const leaveAlone = (list: ScanVariant[], on: boolean) => {
    const fns = list.flatMap(v => v.functions);
    save(m => ({ ...m, leave: on ? [...new Set([...m.leave, ...fns])] : m.leave.filter(f => !fns.includes(f)), groups: on ? without(m.groups, fns) : m.groups }));
    setPicked(new Set());
  };
  const pick = (v: ScanVariant) => setPicked(p => { const n = new Set(p); if (n.has(v.hash)) n.delete(v.hash); else n.add(v.hash); return n; });
  const pickedList = [...picked].map(h => byHash.get(h)).filter((v): v is ScanVariant => !!v);

  // ── What each tab lists ──
  const grouped = new Set([...(scan?.families ?? []).flatMap(f => f.variants), ...(scan?.kinds ?? []).flatMap(k => k.variants)]);
  const drawing = new Set((scan?.functions ?? []).filter(f => f.draws).map(f => f.id));
  const loose = variants.filter(v => !grouped.has(v.hash) && v.functions.some(f => drawing.has(f)) && reached(v) && visible(v))
    .sort((a, b) => Number(left(a)) - Number(left(b)) || used(b) - used(a) || b.chars - a.chars);
  const groups = tab === 'families'
    ? (scan?.families ?? []).map(f => ({ id: f.id, title: f.label, kind: f.kind, variants: f.variants, scenes: f.scenes, differs: f.differs }))
    : (scan?.kinds ?? []).map(k => ({ id: k.kind, title: k.kind, kind: '', variants: k.variants, scenes: k.scenes, differs: [] as string[] }));
  // A family is two variants or more: one shown alone (its other a helper hidden) is no family.
  const shown = groups.map(g => ({ ...g, list: g.variants.map(h => byHash.get(h)!).filter(v => v && visible(v)).sort((a, b) => used(b) - used(a)) })).filter(g => g.list.length > (tab === 'families' && !q ? 1 : 0));
  /** How these variants draw apart, from the trace: sizes, shadows, radii, fonts. */
  const drawnApart = (list: ScanVariant[]) => {
    const s = list.map(v => seen.get(v.hash)).filter((x): x is Seen => !!x), out: string[] = [];
    if (s.length < 2) return out;
    const sizes = spread(s.map(x => x.best.size));
    if (sizes.includes('–')) out.push(`${tr('drawn at')} ${sizes}`);
    const shadowed = s.filter(x => Math.max(...x.shadow) >= .5).length;
    if (shadowed && shadowed < s.length) out.push(tr('shadow on {n} of {m}', { n: shadowed, m: s.length }));
    const radii = new Set(s.map(x => x.radii.join('/')).filter(Boolean));
    if (radii.size > 1) out.push(`${tr('radii')} ${few([...new Set(s.flatMap(x => x.radii))].sort((a, b) => a - b).map(String))}`);
    const fonts = new Set(s.map(x => x.fonts.join(' + ')).filter(Boolean));
    if (fonts.size > 1) out.push(`${tr('{n} font sets', { n: fonts.size })}: ${few([...new Set(s.flatMap(x => x.fonts))].sort())}`);
    return out;
  };
  const card = (v: ScanVariant, g?: ObjectGroup) => {
    const in_ = g ?? groupOf(v), standard = !!in_?.keep && v.functions.includes(in_.keep);
    return <VariantCard key={v.hash} doc={doc} look={look} variant={v} seen={seen.get(v.hash)} traced={!!scan?.trace} scn={scn}
      picked={picked.has(v.hash)} onPick={() => pick(v)} onOpen={() => setOpen(v.hash)}
      group={in_?.status === 'suggested' ? undefined : in_?.name} standard={standard} left={left(v)}
      actions={g && g.status !== 'suggested' && <>
        {!standard && <button type="button" className="quiet" onClick={() => standardOf(g, v)} title={tr('The others are made to match this one')}>{tr('Make standard')}</button>}
        <button type="button" className="quiet" onClick={() => removeFrom(g, v)}>{tr('Remove')}</button>
      </>} />;
  };
  // ── Marked groups as one card ──
  const isStandard = (g: ObjectGroup, v: ScanVariant) => !!g.keep && v.functions.includes(g.keep);
  const sortedMembers = (g: ObjectGroup) => membersOf(g).sort((a, b) => Number(isStandard(g, b)) - Number(isStandard(g, a)) || used(b) - used(a));
  const toggle = (g: ObjectGroup) => setExpanded(e => { const n = new Set(e); if (n.has(g.id)) n.delete(g.id); else n.add(g.id); return n; });
  const objectOf = (g: ObjectGroup) => g.merged && g.object ? variants.find(v => v.functions.includes(g.object!)) : undefined;
  const groupCard = (g: ObjectGroup) => {
    const members = sortedMembers(g), standard = objectOf(g) ?? members[0];
    const scenes = [...new Set(members.flatMap(v => seen.get(v.hash)?.scenes ?? v.scenes))];
    return <GroupCard key={`group:${g.id}`} doc={doc} look={look} name={g.name} count={members.length} scenes={scenes} scn={scn} apart={drawnApart(members)}
      seen={standard && seen.get(standard.hash)} open={expanded.has(g.id)} onToggle={() => toggle(g)} onOpen={() => standard && setOpen(standard.hash)} />;
  };
  /** A list of variants with each marked group in it as one card where its first member is, opened to its variants when asked. */
  const cards = (list: ScanVariant[]) => {
    const out: React.ReactNode[] = [], done = new Set<string>();
    for (const v of list) {
      const g = groupOf(v);
      if (!g) { out.push(card(v)); continue; }
      if (done.has(g.id)) continue;
      done.add(g.id);
      out.push(groupCard(g));
      if (expanded.has(g.id)) out.push(...sortedMembers(g).map(m => card(m, g)));
    }
    return out;
  };
  const looseCount = loose.filter(v => !groupOf(v)).length + new Set(loose.map(v => groupOf(v)?.id).filter(Boolean)).size;
  const n = scan?.totals, traced = traceable.length - todo.length;
  const failed = traceable.filter(id => fresh(id) && scan?.trace?.[id]?.error);
  const job = status?.job?.kind === 'suggest' ? status.job : null, last = status?.last?.kind === 'suggest' ? status.last : null;
  const openV = open ? byHash.get(open) : undefined;

  return <div className="objects-fit">
    <div className="objects-toolbar">
      {picker}
      <button type="button" className="quiet" disabled={!!busy} onClick={rescan}>{tr('Scan the code')}</button>
      {scan && (busy.startsWith(tr('Tracing'))
        ? <button type="button" className="go stop" onClick={() => { stop.current = true; }}>{tr('Stop')}</button>
        : <button type="button" className="go" disabled={!!busy || !todo.length} onClick={() => trace()}
          title={tr('Runs each scene at its beats and through it with every function traced: the size each thing is drawn at, its shadow, radii, fonts and colours, and its picture. No model.')}>
          {todo.length ? tr('Trace {n} scenes', { n: todo.length }) : tr('All scenes traced')}</button>)}
      {scan && !busy && !todo.length && <button type="button" className="quiet" onClick={() => { if (confirm(tr('Trace every scene again?'))) trace(traceable); }}>{tr('Trace again')}</button>}
      {scan && <button type="button" className={panel === 'suggest' ? 'quiet on' : 'quiet'} aria-expanded={panel === 'suggest'} aria-controls="objects-suggest-panel" onClick={() => setPanel(panel === 'suggest' ? '' : 'suggest')}>{tr('Ask a model…')}</button>}
      <span className="objects-toolbar-status hint">{busy || (job ? `${tr('A model is reading what is left')} · ${job.log.at(-1)?.text ?? ''}` : scan && `${tr('Scanned')} ${new Date(scan.at).toLocaleString()} · ${tr('traced {n} of {m} scenes', { n: traced, m: traceable.length })}`)}</span>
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
          <button type="button" role="tab" aria-selected={tab === 'loose'} className={tab === 'loose' ? 'on' : ''} onClick={() => setTab('loose')}>{tr('Not grouped')} · {looseCount}</button>
          <button type="button" role="tab" aria-selected={tab === 'marked'} className={tab === 'marked' ? 'on' : ''} onClick={() => setTab('marked')}>{tr('Marked')} · {kept.length}{kept.some(g => groupState(g) === 'open') ? ` (${tr('{n} open', { n: kept.filter(g => groupState(g) === 'open').length })})` : ''}{suggested.length ? ` + ${suggested.length}?` : ''}</button>
        </span>
        <input type="search" className="scan-find" placeholder={tr('Find by name')} aria-label={tr('Find by name')} value={find} onChange={e => setFind(e.target.value)} />
        <label className="check"><input type="checkbox" checked={helpers} onChange={e => setHelpers(e.target.checked)} />{tr('Small helpers')}</label>
        <span className="objects-toolbar-status hint">{tr('{functions} functions, {drawing} drawing, {variants} written apart', { functions: n.functions, drawing: n.drawing, variants: n.variants })}</span>
      </div>
      {!!pickedList.length && <div className="objects-toolbar scan-picked" role="region" aria-label={tr('Picked')}>
        <strong>{tr('{n} picked', { n: pickedList.length })}</strong>
        <form className="scan-name-form" onSubmit={e => { e.preventDefault(); const name = (newName || pickedList[0].names[0]).trim(); if (name) { markAsOne(pickedList, name.slice(0, 80)); setNewName(''); } }}>
          <input type="text" aria-label={tr('Name of the object')} placeholder={pickedList[0].names[0]} value={newName} maxLength={80} onChange={e => setNewName(e.target.value)} />
          <button type="submit" className="go">{tr('Mark as one object')}</button>
        </form>
        {!!kept.length && <select aria-label={tr('Add to a group')} value="" onChange={e => { const g = kept.find(x => x.id === e.target.value); if (g) addTo(g, pickedList); }}>
          <option value="">{tr('Add to a group…')}</option>
          {kept.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>}
        <button type="button" className="quiet" onClick={() => leaveAlone(pickedList, !pickedList.every(left))}>{pickedList.every(left) ? tr('Not left alone') : tr('Leave alone')}</button>
        <button type="button" className="quiet" onClick={() => setPicked(new Set())}>{tr('Clear')}</button>
      </div>}
      <div className="scan-list">
        {tab === 'loose' ? <section className="scan-group">
          <p className="hint">{tr('Drawing functions in no family, of no kind their names say, and in no group, used by a scene: the things the scan could not place. Pick some to mark as one object, or leave alone.')}</p>
          <div className="scan-cards">{cards(loose)}</div>
        </section>
          : tab === 'marked' ? <>
            {!kept.length && !suggested.length && <p className="hint">{tr('Nothing marked yet. Pick variants on any tab (the box on each picture) and mark them as one object, or mark a whole family from its heading.')}</p>}
            {!!kept.length && <div className="scan-standing" role="group" aria-label={tr('Where each stands')}>
              {(['open', 'merge', 'keep', 'merged', 'all'] as const).map(st => {
                const n = st === 'all' ? kept.length : kept.filter(g => groupState(g) === st).length;
                return <button key={st} type="button" className={standing === st ? 'on' : ''} aria-pressed={standing === st} onClick={() => setStanding(st)}>
                  {{ open: tr('Open'), merge: tr('To merge'), keep: tr('Kept apart'), merged: tr('Merged'), all: tr('All') }[st]} · {n}</button>;
              })}
              <span className="hint">{standing === 'open' ? tr('Their variants still differ. Look at them side by side, pick the standard (★), then merge them into it or keep them apart. Decided groups are merged when you ask Claude (or the chat) to merge them.')
                : standing === 'merge' ? tr('Decided: each will be made to draw as its standard, keeping what each scene shows.')
                : standing === 'keep' ? tr('Decided: left apart, as each scene\'s own content.') : standing === 'merged' ? tr('One drawing each now, shared by every scene that draws it.') : ''}</span>
            </div>}
            {kept.filter(g => standing === 'all' || groupState(g) === standing).map(g => {
              const list = membersOf(g).sort((a, b) => Number(!!g.keep && b.functions.includes(g.keep)) - Number(!!g.keep && a.functions.includes(g.keep)) || used(b) - used(a));
              const state = groupState(g), keepV = list.find(v => !!g.keep && v.functions.includes(g.keep));
              // an open group shows its variants to compare; a settled one is one card, until opened
              const shown = expanded.has(g.id) !== (state === 'open' || state === 'merge');
              return <section key={g.id} className={`scan-group standing-${state}`}>
                <div className="scan-group-head">
                  {renaming?.id === g.id
                    ? <form className="scan-name-form" onSubmit={e => { e.preventDefault(); rename(g, renaming.name); setRenaming(null); }}>
                      <input type="text" aria-label={tr('Name of the object')} value={renaming.name} maxLength={80} autoFocus onChange={e => setRenaming({ id: g.id, name: e.target.value })} onKeyDown={e => { if (e.key === 'Escape') setRenaming(null); }} />
                      <button type="submit" className="go">{tr('Save')}</button>
                      <button type="button" className="quiet" onClick={() => setRenaming(null)}>{tr('Cancel')}</button>
                    </form>
                    : <strong className="mono">{g.name}</strong>}
                  <span className={`badge standing ${state}`}>{{ open: tr('open'), merge: tr('to merge'), keep: tr('kept apart'), merged: tr('merged') }[state]}</span>
                  <span className="hint">{state === 'merged' ? tr('one object') : `${list.length} ${tr('variants')}`}</span>
                  {state !== 'merged' && drawnApart(list).map(d => <span key={d} className="scan-differs">{d}</span>)}
                  <span className="scan-head-actions">
                    <button type="button" className="quiet" aria-expanded={shown} onClick={() => toggle(g)}>{shown ? tr('One card') : tr('Side by side')}</button>
                    <button type="button" className="quiet" onClick={() => setRenaming({ id: g.id, name: g.name })}>{tr('Rename')}</button>
                    <button type="button" className="quiet" onClick={() => drop(g)}>{tr('Unmark')}</button>
                  </span>
                </div>
                {state === 'merged' ? <p className="hint scan-why">{tr('Merged: one drawing, kept as shared code.')} <button type="button" className="link" onClick={() => reopen(g)}>{tr('Reopen')}</button></p>
                  : <div className="scan-decide">
                    {g.why && <p className="scan-why"><span className="field-label">{tr('What differs')}</span>{g.why}</p>}
                    <div className="scan-decide-row">
                      <span className="hint">{tr('Standard')}: <strong className="mono">{keepV?.names[0] ?? tr('none yet: make one the standard')}</strong></span>
                      <button type="button" className={g.decision === 'merge' ? 'go' : 'quiet'} aria-pressed={g.decision === 'merge'} disabled={!keepV} onClick={() => decide(g, 'merge')}
                        title={tr('Every variant made to draw as the standard, each keeping what it shows (its text, its place)')}>{tr('Merge into the standard')}</button>
                      <button type="button" className={g.decision === 'keep' ? 'go' : 'quiet'} aria-pressed={g.decision === 'keep'} onClick={() => decide(g, 'keep')}
                        title={tr('Left apart: each is that scene\'s own content')}>{tr('Keep apart')}</button>
                    </div>
                    <textarea key={`${g.id}:${g.note ?? ''}`} className="scan-note" rows={2} maxLength={1000} defaultValue={g.note ?? ''} aria-label={tr('How to merge it')}
                      placeholder={tr('How to merge it, in your words: what must stay, what may change (e.g. "pokemon\'s clock should count up too")')}
                      onBlur={e => noteOn(g, e.target.value)} />
                  </div>}
                {state === 'merged' && objectOf(g)
                  ? <ObjectStates doc={doc} look={look} scan={scan!} object={g.object!} card={card(objectOf(g)!)} scn={scn} />
                  : <div className="scan-cards">{shown ? list.map(v => card(v, g)) : groupCard(g)}</div>}
              </section>;
            })}
            {!!suggested.length && <h3 className="scan-sub">{tr('Suggested by a model')} · {suggested.length}</h3>}
            {suggested.map(g => <section key={g.id} className="scan-group suggested">
              <div className="scan-group-head">
                <strong className="mono">{g.name}</strong>
                {kept.some(x => x.name === g.name) && <span className="badge">{tr('joins a marked group')}</span>}
                <span className="hint">{g.means}</span>
                <span className="scan-head-actions">
                  <button type="button" className="go" onClick={() => accept(g)}>{tr('Accept')}</button>
                  <button type="button" className="quiet" onClick={() => drop(g)}>{tr('Throw away')}</button>
                </span>
              </div>
              <div className="scan-cards">{membersOf(g).map(v => card(v, g))}</div>
            </section>)}
            {!!marks.inline.length && <section className="scan-group">
              <h3 className="scan-sub">{tr('Drawing painted inline that a model named')} · {marks.inline.length}</h3>
              <ul className="scan-inline">{marks.inline.map((i, k) => <li key={k}><span className="mono">{scn(i.scene)} {tr('lines')} {i.lines[0]}–{i.lines[1]}</span> <strong>{i.name}</strong> <span className="hint">{i.means}{i.sameAs ? ` · ${tr('same as')} ${i.sameAs}` : ''}</span></li>)}</ul>
            </section>}
          </>
          : shown.map(g => {
            const apart = drawnApart(g.list);
            return <section key={g.id} className="scan-group">
              <div className="scan-group-head">
                <strong className="mono">{g.title}</strong>
                {g.kind && <span className="badge">{g.kind}</span>}
                <span className="hint">{g.list.length} {tr('variants')} · {g.scenes.length} {tr('scenes')}</span>
                {[...g.differs, ...apart].map(d => <span key={d} className="scan-differs">{d}</span>)}
                {tab === 'families' && (() => {
                  // The whole family, hidden helpers and variants the search leaves out included: every one of them is the one thing.
                  const all = g.variants.map(h => byHash.get(h)).filter((v): v is ScanVariant => !!v), one = groupOf(all[0]);
                  const marked = !!one && all.every(v => groupOf(v)?.id === one.id);
                  return <span className="scan-head-actions">{marked
                    ? <><span className="hint">{tr('Marked as one: {g}', { g: one!.name })}</span><button type="button" className="quiet" onClick={() => drop(one!)}>{tr('Unmark')}</button></>
                    : <button type="button" className="quiet" onClick={() => markAsOne(all, g.title)} title={tr('All its variants as one object, the most used as the standard')}>{tr('Mark as one object')}</button>}</span>;
                })()}
              </div>
              <div className="scan-cards">{cards(g.list)}</div>
            </section>;
          })}
      </div>
    </>}

    <SidePanel id="objects-detail-panel" kicker={tr('Object')} title={openV?.names.join(', ') ?? ''} open={!!openV} onClose={() => setOpen('')} closeLabel={tr('Close')}>
      {openV && scan && <Detail doc={doc} look={look} scan={scan} variant={openV} seen={seen.get(openV.hash)} scn={scn}
        group={groupOf(openV)} left={left(openV)} picked={picked.has(openV.hash)} onPick={() => pick(openV)} onLeave={on => leaveAlone([openV], on)}
        onStandard={g => standardOf(g, openV)} near={openV.near.map(x => byHash.get(x.hash)).filter((v): v is ScanVariant => !!v)} onOpen={setOpen} />}
    </SidePanel>

    <SidePanel id="objects-suggest-panel" kicker={tr('Objects')} title={tr('Ask a model about what is left')} open={panel === 'suggest'} onClose={() => setPanel('')} closeLabel={tr('Close')}>
      <p className="hint">{tr('The last pass: a model reads only what the scan and your marks leave (the drawing functions in no family, kind or group, and what each scene paints inline) and suggests which are one thing, or which group or family each belongs to, and names the inline drawing. Nothing is merged: its suggestions show under Marked, to accept or throw away.')}</p>
      <EngineNote choice={choice} />
      <div className="actions">
        {job ? <button type="button" className="go stop" onClick={() => objectsApi.cancel(doc.id).catch(e => setError((e as Error).message))}>{tr('Stop')}</button>
          : <button type="button" className="go" disabled={!choice.ready || !!status?.job} onClick={async () => {
            setError('');
            try { going.current = true; setStatus({ job: await objectsApi.suggest(doc.id, { look: look.id, engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }) }), last: null }); }
            catch (e) { going.current = false; setError((e as Error).message); }
          }}>{tr('Suggest for {n} left over', { n: loose.filter(v => !left(v)).length })}</button>}
      </div>
      {job && <ul className="log">{job.log.slice(-12).map((l, i) => <li key={i} className={l.tone ?? ''}>{l.text}</li>)}</ul>}
      {!job && last && <p className={last.ok ? 'run-line' : 'run-line error'}>{last.ok ? tr('Suggested {n} groups: see Marked.', { n: last.found.length }) : last.error}</p>}
    </SidePanel>
  </div>;
}

/** A merged group: the one object it became, and its states, how each scene draws it (that scene's options and content). */
function ObjectStates({ doc, look, scan, object, card, scn }: { doc: StoryboardDoc; look: Look2D; scan: ObjectScan; object: string; card: React.ReactNode; scn(id: string): string }) {
  const states = Object.entries(scan.trace ?? {}).flatMap(([scene, t]) => t.fns[object] ? [{ scene, f: t.fns[object] }] : [])
    .sort((a, b) => doc.scenes.findIndex(s => s.id === a.scene) - doc.scenes.findIndex(s => s.id === b.scene));
  return <div className="scan-object">
    <div className="scan-cards">{card}</div>
    <div className="scan-states">
      <div className="field-label">{tr('Its states')}<span>{states.length ? tr('drawn in {n} scenes', { n: states.length }) : tr('not seen at the moments traced')}</span></div>
      <div className="scan-state-list">{states.map(st => <div key={st.scene} className="scan-state">
        <Picture doc={doc} look={look} scene={st.scene} fn={object} at={st.f.best.t} box={st.f.best.box} w={160} h={100} />
        <div className="scan-meta"><span className="mono">{scn(st.scene)}</span><span>{px(st.f.size)}</span>{st.f.shadow >= .5 && <span className="on">{tr('shadow')}</span>}</div>
      </div>)}</div>
    </div>
  </div>;
}

/** A marked group as one card: its standard's picture, its name, how many variants it holds and how they draw apart. */
function GroupCard({ doc, look, name, count, scenes, scn, apart, seen, open, onToggle, onOpen }: {
  doc: StoryboardDoc; look: Look2D; name: string; count: number; scenes: string[]; scn(id: string): string; apart: string[];
  seen?: Seen; open: boolean; onToggle(): void; onOpen(): void;
}) {
  const sorted = scenes.slice().sort((a, b) => doc.scenes.findIndex(s => s.id === a) - doc.scenes.findIndex(s => s.id === b));
  return <div className={`scan-card group${open ? ' open' : ''}`}>
    <button type="button" className="scan-open" onClick={onOpen} aria-label={`${tr('Open')} ${name}`}>
      {seen ? <Picture doc={doc} look={look} scene={seen.scene} fn={seen.fn} at={seen.best.best.t} box={seen.best.best.box} />
        : <div className="scan-pic empty"><span className="hint">{tr('Not seen at the moments traced')}</span></div>}
    </button>
    <div className="scan-name mono" title={name}>★ {name}</div>
    <div className="scan-meta"><span className="on">{tr('{n} variants marked as one', { n: count })}</span>{seen && <span>{spread(seen.sizes)}</span>}</div>
    {!!apart.length && <div className="scan-meta">{apart.map(d => <span key={d} className="warn">{d}</span>)}</div>}
    <div className="scan-meta hint" title={sorted.map(scn).join(', ')}>{sorted.length ? `${sorted.slice(0, 4).map(scn).join(', ')}${sorted.length > 4 ? ` +${sorted.length - 4}` : ''}` : tr('no scene')}</div>
    <div className="scan-actions"><button type="button" className="quiet" aria-expanded={open} onClick={onToggle}>{open ? tr('Hide the variants') : tr('Show all {n}', { n: count })}</button></div>
  </div>;
}

function VariantCard({ doc, look, variant: v, seen, traced, scn, picked, onPick, onOpen, group, standard, left, actions }: {
  doc: StoryboardDoc; look: Look2D; variant: ScanVariant; seen?: Seen; traced: boolean; scn(id: string): string;
  picked: boolean; onPick(): void; onOpen(): void; group?: string; standard: boolean; left: boolean; actions?: React.ReactNode;
}) {
  const shadow = seen && Math.max(...seen.shadow);
  const scenes = (seen?.scenes ?? v.scenes).slice().sort((a, b) => doc.scenes.findIndex(s => s.id === a) - doc.scenes.findIndex(s => s.id === b));
  return <div className={`scan-card${picked ? ' picked' : ''}${left ? ' left' : ''}${standard ? ' standard' : ''}`}>
    <label className="scan-pick" title={tr('Pick')}><input type="checkbox" checked={picked} onChange={onPick} aria-label={`${tr('Pick')} ${v.names[0]}`} /></label>
    <button type="button" className="scan-open" onClick={onOpen} aria-label={`${tr('Open')} ${v.names[0]}`}>
      {seen ? <Picture doc={doc} look={look} scene={seen.scene} fn={seen.fn} at={seen.best.best.t} box={seen.best.best.box} />
        : <div className="scan-pic empty"><span className="hint">{traced ? tr('Not seen at the moments traced') : tr('Not traced yet')}</span></div>}
    </button>
    <div className="scan-name mono" title={v.names.join(', ')}>{standard && '★ '}{v.names.join(', ')}</div>
    <div className="scan-meta">
      {seen && <span>{spread(seen.sizes)}</span>}
      {seen && <span className={shadow! >= .5 ? 'on' : ''}>{shadow! >= .5 ? tr('shadow') : shadow! > 0 ? tr('some shadow') : tr('no shadow')}</span>}
      {!!seen?.radii.length && <span>r {few(seen.radii.map(String), 3)}</span>}
      {!!seen?.fonts.length && <span>{few(seen.fonts, 2)}</span>}
    </div>
    <div className="scan-meta hint" title={scenes.map(scn).join(', ')}>
      {scenes.length ? `${scenes.slice(0, 4).map(scn).join(', ')}${scenes.length > 4 ? ` +${scenes.length - 4}` : ''}` : tr('no scene')}
      {v.functions.length > 1 && ` · ${v.functions.length} ${tr('copies')}`}
    </div>
    {(group || left) && <div className="scan-meta">{group && <span className="on">{standard ? tr('standard of {g}', { g: group }) : `${tr('in')} ${group}`}</span>}{left && <span>{tr('left alone')}</span>}</div>}
    {actions && <div className="scan-actions">{actions}</div>}
  </div>;
}

/** A variant on its own: large, every scene it is drawn in and how, its copies, the variants nearest it, and its code. */
function Detail({ doc, look, scan, variant: v, seen, scn, group, left, picked, onPick, onLeave, onStandard, near, onOpen }: {
  doc: StoryboardDoc; look: Look2D; scan: ObjectScan; variant: ScanVariant; seen?: Seen; scn(id: string): string; group?: ObjectGroup; left: boolean;
  picked: boolean; onPick(): void; onLeave(on: boolean): void; onStandard(g: ObjectGroup): void; near: ScanVariant[]; onOpen(hash: string): void;
}) {
  const [all, setAll] = useState(false);
  const byId = new Map(scan.functions.map(f => [f.id, f]));
  const drawn = Object.entries(scan.trace ?? {}).flatMap(([scene, t]) => v.functions.flatMap(fn => t.fns[fn] ? [{ scene, fn, f: t.fns[fn] }] : []))
    .sort((a, b) => doc.scenes.findIndex(s => s.id === a.scene) - doc.scenes.findIndex(s => s.id === b.scene));
  const standard = !!group?.keep && v.functions.includes(group.keep);
  return <div className="scan-detail">
    {seen ? <Picture doc={doc} look={look} scene={seen.scene} fn={seen.fn} at={seen.best.best.t} box={seen.best.best.box} w={400} h={250} /> : <p className="hint">{tr('Not seen at the moments traced')}</p>}
    <div className="actions">
      <button type="button" className={picked ? 'quiet on' : 'quiet'} onClick={onPick}>{picked ? tr('Picked') : tr('Pick')}</button>
      <button type="button" className="quiet" onClick={() => onLeave(!left)}>{left ? tr('Not left alone') : tr('Leave alone')}</button>
      {group && !standard && <button type="button" className="quiet" onClick={() => onStandard(group)}>{tr('Make standard of {g}', { g: group.name })}</button>}
    </div>
    {group && <p className="hint">{standard ? tr('The standard of {g}.', { g: group.name }) : tr('In {g}.', { g: group.name })}</p>}
    <div className="field-label">{tr('Drawn in')}<span>{drawn.length}</span></div>
    <div className="scan-drawn">{drawn.map(d => <div key={`${d.scene}/${d.fn}`} className="scan-drawn-row">
      <Picture doc={doc} look={look} scene={d.scene} fn={d.fn} at={d.f.best.t} box={d.f.best.box} w={120} h={75} />
      <div className="scan-meta"><span className="mono">{scn(d.scene)}</span><span>{px(d.f.size)}{px(d.f.min) !== px(d.f.max) ? ` (${px(d.f.min)} – ${px(d.f.max)})` : ''}</span>
        <span className={d.f.shadow >= .5 ? 'on' : ''}>{d.f.shadow >= .5 ? tr('shadow') : tr('no shadow')}</span>{!!d.f.radii.length && <span>r {few(d.f.radii.map(String), 3)}</span>}
        {!!d.f.fonts.length && <span>{few(d.f.fonts, 3)}</span>}<span>{d.f.calls} {tr('calls')}</span></div>
    </div>)}</div>
    <div className="field-label">{tr('Written in')}<span>{v.functions.length}</span></div>
    <ul className="scan-inline">{v.functions.map(id => { const f = byId.get(id); return <li key={id} className="mono">{id} · {tr('lines')} {f?.lines.join('–')} · ({f?.params.join(', ')})</li>; })}</ul>
    {!!near.length && <><div className="field-label">{tr('Code nearest it')}</div>
      <ul className="scan-inline">{near.map(x => <li key={x.hash}><button type="button" className="link" onClick={() => onOpen(x.hash)}>{x.names.join(', ')}</button> <span className="hint">{Math.round((v.near.find(o => o.hash === x.hash)?.score ?? 0) * 100)}%</span></li>)}</ul></>}
    <div className="field-label">{tr('Code')}<span>{v.chars} {tr('characters')}</span></div>
    <pre className="scan-code">{all ? v.code : v.code.slice(0, 4000)}</pre>
    {v.code.length > 4000 && !all && <button type="button" className="quiet" onClick={() => setAll(true)}>{tr('Show all of it')}</button>}
  </div>;
}

/** A function's picture in a scene, drawn once it scrolls into view, one at a time. */
function Picture({ doc, look, scene, fn, at, box, w = 240, h = 150 }: { doc: StoryboardDoc; look: Look2D; scene: string; fn: string; at: number; box: FnTrace['best']['box']; w?: number; h?: number }) {
  const key = `${look.id}/${scene}/${fn}@${at}:${w}`;
  const [src, setSrc] = useState<string | null | undefined>(pictures.get(key));
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (pictures.has(key)) { setSrc(pictures.get(key)); return; }
    const node = el.current;
    if (!node) return;
    let alive = true;
    const watch = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      watch.disconnect();
      queue = queue.then(async () => {
        if (!alive) return;
        try {
          const code = await codeOf(doc.id, look.id, scene, look.scenes[scene]?.at ?? 0);
          const canvas = pictureOf(code, fn, at, box, w, h);
          pictures.set(key, canvas ? canvas.toDataURL('image/png') : null);
        } catch { pictures.set(key, null); }
        if (alive) setSrc(pictures.get(key));
        await new Promise(r => setTimeout(r, 0));
      });
    }, { rootMargin: '200px' });
    watch.observe(node);
    return () => { alive = false; watch.disconnect(); };
  }, [key]);
  return <div className="scan-pic" ref={el} style={{ aspectRatio: `${w} / ${h}` }}>
    {src ? <img src={src} alt="" /> : <span className="hint">{src === null ? tr('Does not draw on its own') : tr('Drawing…')}</span>}
  </div>;
}
