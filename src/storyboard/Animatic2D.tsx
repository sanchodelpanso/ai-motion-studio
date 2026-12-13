// The 2D animatic workspace: the video drawn in the look it is produced in, one scene at a time (AnimaticScene): the
// scene in the look, its visual direction and how the things it shows are depicted, laid out like the Plan's
// (Sections.tsx); building the scene (redraw, cut, earlier drawings) is its own side panel (SceneBuildPanel). Before there is a look, choosing one (ChooseLook). In the toolbar,
// Continuity's rules open in a modal, the look chip opens the Look panel, Build the Build panel (drawing the whole video
// and connecting its cuts) and the specialist review its panel; what made the look is in Technical details.
import { lang, tr } from '../i18n/index.ts';
import { ArrowRightToLine, Camera, Check, ChevronDown, Copy, Ellipsis, Eye, Hammer, ImagePlus, LayoutPanelLeft, MessageSquare, Palette, Plus, RefreshCw, SkipBack, SkipForward, Star, Trash2, TriangleAlert, Undo2, X } from 'lucide-react';
import { andSpend, spendLine } from '../agents/spend.ts';
import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { codeHash } from '../look-renderer/renders.ts';
import { libraryApi, type LibraryLookSummary } from '../looks/library.ts';
import { show3d } from './features.ts';
import { exploreApi, look2dApi, motionApi, planApi } from './api.ts';
import { motionLookName } from './MotionLook.tsx';
import { apiFetch, serverError } from '../api-fetch.ts';
import { Change } from './ChangeView.tsx';
import { PanelToggle } from './Navigation.tsx';
import { EngineNote, useEngine } from './engine.tsx';
import { cutFrames, framesFor, lookSceneStatuses, SceneLoop, type Look2DRun } from './Look2D.tsx';
import { blockedBy, withCutsBefore } from './look-claims.ts';
import { LookChoice, LookPickerModal, type LookPickItem } from './LookPicker.tsx';
import LookPreview from '../looks/LookPreview.tsx';
import PerspectivePicker from '../looks/PerspectivePicker.tsx';
import { Drawing } from '../looks/PerspectiveDrawings.tsx';
import { openPerspectives } from '../looks/PerspectiveOverview.tsx';
import { perspectiveAsk, perspectiveOf, perspectivesUsed } from '../looks/perspectives.ts';
import { LookRunPanel } from './LookRun.tsx';
import { ProduceModal } from './ProduceModal.tsx';
import { contentParts } from './content-hash.ts';
import { changedSinceDrawn } from './staleness.ts';
import { took, usd } from './run-state.tsx';
import { Cell, Chips, Colored, Section, Tip } from './Sections.tsx';
import { FRAME_H, FRAME_W, SKETCH_FONTS, drawSketch, drawnInLook } from './sketches/index.ts';
import { StylePreview, type StyleOption } from './StyleTiles.tsx';
import { transitionOf } from './animatic.ts';
import { RestyleDialog, type RestyleAsk } from './RestyleDialog.tsx';
import { ExploreDialog, type ExploreAsk } from './Explore.tsx';
import type { Exploration } from './explore.ts';
import { callsHelper, helperOf, shownThings } from './look-helpers.ts';
import { AddStateDialog } from './LookThings.tsx';
import { awaitsCreator, beatsOf, beforeItsRun, durationOf, earlierDrawings, isPause, NOTE_CREATOR, noteImages, noteWork, openNotes, pad2, sceneAt, scenesPointedTo, timecode, type EditNote, type Look2D, type Revision, type RevisionLog, type SceneChange, type StoryboardDoc, type StoryboardPatch, hasOwnLook, sceneLookOf } from './types.ts';
import { noteRef } from '../chat/refs.ts';
import { reviewerComments } from './ReviewerComments.tsx';
import { StatusTabs, type CommentStatus, type CommentTab } from './ReviewerComments.tsx';
import ScenePlayer, { SceneCommentsButton, noteArea, noteImageUrl, noteState, noteWords, sceneNotes, type SceneClock } from './ScenePlayer.tsx';
import NotePictures, { MAX_NOTE_PICTURES, imagesIn } from './NotePictures.tsx';
import { useUIState } from './ui-state.tsx';
import { api } from './dev-server.ts';
import WebglPanel from './WebglPanel.tsx';
import type { ChapterPlay, ChapterTake, ChapterTakes } from './chapter-draft.ts';
import { RunUse } from './meters.tsx';

/** The hammer on both Build buttons: the whole sequence's in the toolbar, a scene's in its header. */
export const BUILD_ICON = <Hammer />;
const when = (at: number) => new Date(at).toLocaleString(lang, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

/** Now, ticking each second while a run is on, for its elapsed time. */
function useNow(running: unknown) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [running]);
  return now;
}

/** What the last run on the look did, or why it failed, in a line. */
function lastLine(doc: StoryboardDoc, last: NonNullable<Look2DRun['last']>) {
  const failed = last.failed.length ? ` ${last.failed.map(f => `SC ${pad2(doc.scenes.findIndex(s => s.id === f.scene) + 1)}: ${f.error}`).join(' ')}` : '';
  return `${last.ok ? `${last.kind === 'connect' ? 'Connected' : 'Drew'} ${last.drawn} scene${last.drawn === 1 ? '' : 's'} in ${took(last.seconds)}${andSpend(last.cost, last.usage)}.` : last.error}${failed}`;
}

/** The engine every run here uses, from the top bar. */
const engineOf = (choice: ReturnType<typeof useEngine>) => ({ engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }) });

/**
 * Produce the whole video in 2D in one run: a look picked for it, another library look, its own art direction or
 * a look tried already; directed, styled, every scene drawn, and the cuts connected. It becomes the 2D's look.
 */
function ProduceVideo({ doc, run, label = 'Visual style', excluding }: { doc: StoryboardDoc; run: Look2DRun; label?: string; excluding?: Look2D }) {
  const choice = useEngine({ tools: false });
  const { job, start } = run;
  const [library, setLibrary] = useState<LibraryLookSummary[]>([]);
  const [libraryError, setLibraryError] = useState('');
  const [loadingLibrary, setLoadingLibrary] = useState(true);
  const [direction, setDirection] = useUIState(doc.id, 'produce-direction', '');
  // Each scene drawn from the board's stills, on the look's own style, with no visual director.
  const stilled = Object.keys(doc.stills?.scenes ?? {}).length > 0;
  const [fromStills, setFromStills] = useUIState(doc.id, 'produce-from-stills', false);
  const [error, setError] = useState('');
  const picks = doc.lookPicks ?? [], tries = doc.looks2d ?? [];
  const own = !!(doc.look?.notes.trim() || doc.look?.refs.length || doc.look?.spec);
  const [source, setSource] = useUIState(doc.id, 'produce-source', '');
  const [picking, setPicking] = useState(false);
  /** The plan seen before producing, with a model per step. */
  const [planning, setPlanning] = useState(false);
  const loadLibrary = () => { setLoadingLibrary(true); setLibraryError(''); libraryApi.list().then(setLibrary).catch(e => setLibraryError((e as Error).message)).finally(() => setLoadingLibrary(false)); };
  useEffect(loadLibrary, []);
  // A look picked for the video first, then a look tried here, then its own art direction.
  const options: StyleOption[] = [
    ...picks.filter(p => library.some(l => l.id === p.look)).map(p => ({ value: `pick:${p.look}`, label: p.name, detail: `${p.version} · Picked for this video`, library: { id: p.look, version: p.version } })),
    ...tries.filter(l => l.id !== doc.look2d).map(l => ({ value: `try:${l.id}`, label: l.name, detail: `${l.library?.version ?? 'Custom'} · ${l.engine === 'claude' ? 'Claude' : l.engine === 'gemini' ? 'Gemini' : l.engine === 'codex' ? 'Codex' : l.engine} ${l.model} · ${Object.keys(l.scenes).length} ${Object.keys(l.scenes).length === 1 ? tr('scene') : tr('scenes')}`, tried: l, refs: l.refs, spec: l.spec, ...(l.library && { library: { id: l.library.look, version: l.library.version } }) })),
    // An art direction taken from the library is that library look, offered below: only one of its own is offered here.
    ...(own && !doc.look?.library ? [{ value: 'own', label: tr('Storyboard art direction'), detail: 'Your art direction and references', refs: doc.look!.refs, spec: doc.look!.spec, ...(doc.look?.library && { library: { id: doc.look.library.look, version: doc.look.library.version } }) }] : []),
    ...library.filter(l => !picks.some(p => p.look === l.id)).map(l => ({ value: `lib:${l.id}`, label: l.name, detail: `${l.version} · Library style`, library: { id: l.id, version: l.version } })),
  ];
  // Changing the look offers the others: not the library version, or the art direction, it is drawn in now.
  const same = (o: StyleOption) => !!excluding && (excluding.library ? o.library?.id === excluding.library.look && o.library.version === excluding.library.version : o.value === 'own');
  const offered = options.filter(o => !same(o));
  const chosen = offered.some(o => o.value === source) ? source : offered[0]?.value ?? '';
  // Each look previews moving: a try plays its first scene drawn on this video, a library look its showcase.
  const item = (o: StyleOption): LookPickItem => {
    const at = o.tried ? doc.scenes.findIndex(s => o.tried!.scenes[s.id]) : -1, lib = o.library && library.find(l => l.id === o.library!.id);
    return {
      value: o.value, name: o.label, meta: o.detail,
      preview: playing => o.tried && at >= 0 ? <SceneLoop doc={drawnInLook(doc, o.tried)} index={at} playing={playing} />
        : lib ? <LookPreview look={lib} playing={playing} /> : <span className="look-loop"><StylePreview option={o} doc={doc} /></span>,
    };
  };
  const of = (kind: string) => offered.filter(o => o.value.startsWith(`${kind}:`) || (kind === 'own' && o.value === 'own')).map(item);
  // The look the video is in now leads the tries, marked so, and cannot be chosen: producing is switching to another.
  const now = doc.looks2d?.find(l => l.id === doc.look2d);
  const nowItem: LookPickItem[] = now ? [{ ...item({ value: `now:${now.id}`, label: now.name, detail: `${now.library?.version ?? 'Custom'} · ${doc.scenes.filter(s => now.scenes[s.id]).length}/${doc.scenes.length} ${tr('scenes drawn')}`, tried: now, refs: now.refs, ...(now.library && { library: { id: now.library.look, version: now.library.version } }) }),
    badge: `● ${tr('In the video')}`, off: tr('The video is in this look already: choose another to switch to.') }] : [];
  const sections = [
    { title: tr('Tried on this storyboard'), items: [...nowItem, ...of('try')] },
    { title: tr('Picked for this video'), items: of('pick') },
    { title: tr('This storyboard'), items: of('own') },
    { title: tr('All looks'), items: of('lib') },
  ];
  const shown = offered.find(o => o.value === chosen);
  const [kind, id] = chosen.split(':') as [string, string | undefined];
  const tried = kind === 'try' ? tries.find(l => l.id === id) : undefined;
  const go = async (models: NonNullable<Parameters<Look2DRun['start']>[0]['models']>) => {
    setPlanning(false);
    setError('');
    const pick = picks.find(p => p.look === id), lib = library.find(l => l.id === id);
    const source = kind === 'pick' && pick ? { library: { look: pick.look, version: pick.version } } : kind === 'lib' && lib ? { library: { look: lib.id, version: lib.version } } : undefined;
    const ids = doc.scenes.map(s => s.id);
    try {
      const stills = fromStills && stilled && !tried?.graph;
      await start({ produce: true, scenes: ids, ...engineOf(choice), models, ...(tried ? { look: tried.id, ...(!stills && framesFor(doc, tried, ids)) } : source ? { source } : {}),
        ...(stills && { fromStills: true, ...(!tried && { staging: 'keep' as const }) }), ...(direction.trim() && { direction }) });
    } catch (e) { setError((e as Error).message); }
  };
  return <div className="produce">
    <div className="field-label"><Tip label={label} tip="Click the preview to choose a look: tried on this storyboard, picked for this video, or any in the library. Production starts only when you press the button below." /></div>
    {loadingLibrary && <p className="hint" role="status">{tr('Loading visual styles…')}</p>}
    {libraryError && <p className="error" role="alert">{tr('Could not load the style library.')} <button className="quiet" onClick={loadLibrary}>{tr('Retry')}</button></p>}
    {!!offered.length && <LookChoice items={shown ? [{ ...item(shown), badge: tr('Selected · not in the video yet') }] : []} label={label} empty={tr('No look selected: click to choose')} disabled={!!job} playing={!job} onOpen={() => setPicking(true)} />}
    {planning && shown && <ProduceModal doc={doc} name={shown.label} {...(tried && { look: tried })} fromStills={fromStills && stilled && !tried?.graph} onProduce={go} onClose={() => setPlanning(false)} />}
    {picking && <LookPickerModal title={tr('Choose the look to produce the video in')} hint={tr('A try keeps the scenes it drew: only the rest are drawn')}
      sections={sections} chosen={[chosen]} chosenLabel={tr('Selected')} onToggle={setSource} onClose={() => setPicking(false)} />}
    {!loadingLibrary && !libraryError && !offered.length && <p className="hint">{tr('No styles available yet.')} <a href="/looks.html">{tr('Add a style to the library')}</a> {tr('or write an art direction in Look & style.')}</p>}
    <div className="field-label"><Tip label="What to ask of the whole video" tip="Optional. Read by the director and every scene drawn." /></div>
    <textarea rows={2} value={direction} onChange={e => setDirection(e.target.value)} disabled={!!job} aria-label={tr('What to ask of the whole video')}
      placeholder={tr('Optional. e.g. Make RAM a real desk seen from above; keep the warehouse far in the background.')} />
    {stilled && <label className="check" title={tr('Each scene is drawn from this storyboard\'s stills: their layout, things and labels are its design, drawn in the look\'s own style and colours. No visual director and no cut joining. A look drawn another way switches to this and draws every scene again.')}>
      <input type="checkbox" checked={fromStills} disabled={!!job} onChange={e => setFromStills(e.target.checked)} /> {tr('Compose from the stills')}</label>}
    <EngineNote choice={choice} />
    <div className="actions">
      <button className="go" disabled={!!job || !choice.ready || !chosen} onClick={() => setPlanning(true)}>{tr('Produce the whole video in')} {shown?.label ?? tr('2D')}…</button>
      {tried && <button className="quiet" disabled={!!job} onClick={() => look2dApi.use(doc.id, tried.id).then(() => undefined, e => setError((e as Error).message))}
        title={tr('Makes this try the video\'s look without drawing anything: its drawn scenes play in it, the rest as their sketch. Produce later to draw the rest.')}>{tr('Switch without drawing')}</button>}
    </div>
    {error && <p className="error">{error}</p>}
    <LookRunPanel doc={doc} run={run} engine={{ ...engineOf(choice), ready: choice.ready }} />
  </div>;
}

/**
 * The experimental WebGL renderer as the preview's other renderer: the scene's Canvas drawing beside its WebGL rerender,
 * the rerenders kept, and rerendering this scene or every drawn one. Mounted only while chosen: it takes a GPU context.
 */
function WebglPreview({ doc, look, scene, busy }: { doc: StoryboardDoc; look: Look2D; scene: string; busy: boolean }) {
  const shown = useMemo(() => drawnInLook(doc, look), [doc, look]);
  const drawn = doc.scenes.filter(s => look.scenes[s.id]).map(s => s.id);
  const hashes = useMemo(() => Object.fromEntries(Object.entries(look.scenes).map(([id, s]) => [id, codeHash(look.style, s.code)])), [look]);
  return <WebglPanel key={look.id} source={{ kind: 'board', board: doc.id, look: look.id }} doc={shown} drawn={drawn} hashes={hashes}
    current={scene} label={tr('scene')} blocked={busy ? 'The look is being drawn: wait for that run' : undefined} />;
}

/** The look a Look2D is: its library version's reference, or its own pictures and palette (never this video's drawings). */
const referenceOf = (look: Look2D): StyleOption => ({ value: look.id, label: look.name, detail: '', refs: look.refs, spec: look.spec, ...(look.library && { library: { id: look.library.look, version: look.library.version } }) });
const sourceOf = (look: Look2D) => look.library ? `${tr('Library look')} ${look.library.version}` : tr('Storyboard art direction');
const stagingOf = (look: Look2D) => look.staging === 'free' ? tr('Staged anew in the look') : tr('The mock’s layout');

/**
 * The look the 2D is produced in, beside the workspace's other panels: hovered, it shows the look's reference from the
 * library; clicked, it opens the Look panel to change it.
 */
/** The look the 2D is produced in, opening the Look panel; `iconOnly`, just its icon, its card on hover saying which. */
export function LookChip({ doc, open, onToggle, iconOnly, graph }: { doc: StoryboardDoc; open: boolean; onToggle(): void; iconOnly?: boolean;
  /** A motion graph video: the chip names the look its graphs are made in (the canvas looks are not its). */
  graph?: boolean }) {
  const [seen, setSeen] = useState(false);
  const look = doc.looks2d?.find(l => l.id === doc.look2d);
  const [graphLook, setGraphLook] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    if (!graph) return;
    let live = true;
    motionApi.looks(doc.id).then(l => { if (live) setGraphLook(motionLookName(l.look, l)); }, () => { if (live) setGraphLook(null); });
    return () => { live = false; };
  }, [graph, doc.id, open]);
  if (graph) {
    const label = graphLook ? `${tr('Look')}: ${graphLook}` : graphLook === null ? tr('Pick the video’s look') : tr('Look');
    return <button type="button" className={`panel-toggle${iconOnly ? ' head-icon' : ''}`} aria-expanded={open} aria-controls="look-panel" onClick={onToggle}
      data-tooltip={label} {...(iconOnly && { 'aria-label': label })}>
      <Palette />{!iconOnly && label}
      {graphLook === null && <span className="panel-toggle-dot" aria-hidden="true" />}
    </button>;
  }
  if (!look) return <button type="button" className={`panel-toggle${iconOnly ? ' head-icon' : ''}`} aria-expanded={open} aria-controls="look-panel" onClick={onToggle}
    title={tr('Choose a look for the whole video')} {...(iconOnly && { 'aria-label': tr('Choose a look for the whole video') })}>
    <Palette />{!iconOnly && tr('No look yet')}
  </button>;
  return <span className="look-chip" onMouseEnter={() => setSeen(true)} onFocus={() => setSeen(true)}>
    <button type="button" className={`panel-toggle${iconOnly ? ' head-icon' : ''}`} aria-expanded={open} aria-controls="look-panel" aria-describedby="look-chip-tip" onClick={onToggle}
      {...(iconOnly && { 'aria-label': `${tr('Look')}: ${look.name}${look.library ? ` ${look.library.version}` : ''}` })}>
      <Palette />
      {!iconOnly && `${look.name}${look.library ? ` ${look.library.version}` : ''}`}
    </button>
    <span className="look-chip-tip" role="tooltip" id="look-chip-tip">
      {seen && <span className="look-chip-preview"><StylePreview option={referenceOf(look)} doc={doc} /></span>}
      <strong>{look.name}</strong>
      <span>{sourceOf(look)} · {stagingOf(look)}</span>
      <small>{tr('Click to change the look')}</small>
    </span>
  </span>;
}

/** The Look side panel: the look the 2D is produced in, and producing the whole video in another one. */
export function LookPanel({ doc, run, onChoose, world }: { doc: StoryboardDoc; run: Look2DRun; onChoose(): void; world?: ReactNode }) {
  const look = doc.looks2d?.find(l => l.id === doc.look2d);
  if (!look) return <div className="look-panel sections">
    {world}
    <p className="hint">{tr('Choose a look to draw every scene and connect its cuts. Its director stages, frames and composes every scene from the plan. Scenes tried in a look of their own keep it.')}</p>
    <ProduceVideo doc={doc} run={run} />
    <div className="actions"><button className="quiet" onClick={onChoose}>{tr('Or try looks on a few scenes first, in Look & style')}</button></div>
  </div>;
  return <div className="look-panel sections">
    {world}
    <div className="field-label">{tr('The video is in')}</div>
    <div className="look-panel-now">
      <span className="look-chip-preview"><StylePreview option={referenceOf(look)} doc={doc} /><span className="look-badge">● {tr('In the video')}</span></span>
      <div><strong>{look.name}{look.library ? ` ${look.library.version}` : ''}</strong><span className="hint">{sourceOf(look)} · {stagingOf(look)}</span></div>
    </div>
    <ProduceVideo doc={doc} run={run} label="Switch to another look" excluding={look} />
    <div className="actions"><button className="quiet" onClick={onChoose}>{tr('Or try looks on a few scenes first, in Look & style')}</button></div>
  </div>;
}

/** For Technical details: what made the look the 2D is produced in and its direction, and what it cost. */
export function AnimaticTechnical({ n, doc }: { n: number; doc: StoryboardDoc }) {
  const look = doc.looks2d?.find(l => l.id === doc.look2d);
  if (!look) return null;
  const d = look.direction, by = (engine: string, model: string) => `${engine === 'claude' ? 'Claude' : engine} ${model}`;
  return <Section n={n} title="2D animatic" tip="What made the look the 2D animatic is produced in: the engine and model of its last run and of its visual director, when, and what its runs cost at API prices.">
    <div className="points-grid four">
      <Cell label="Look" tip="The look the 2D animatic is produced in"><Chips items={[`${look.name}${look.library ? ` ${look.library.version}` : ''}`, sourceOf(look)]} /></Cell>
      <Cell label="Last run" tip="The engine and model of the look's last run, and when it ran"><Chips items={[by(look.engine, look.model), when(look.at)]} /></Cell>
      <Cell label="Visual director" tip="The engine and model that wrote the look's direction, and when" empty="No direction">{d ? <Chips items={[by(d.engine, d.model), when(d.at)]} /> : undefined}</Cell>
      <Cell label="Usage" tip="What the look's runs used: tokens and the plan's limits, or dollar estimates at API prices when those are turned on in Settings" empty="Not reported">
        {spendLine(look.cost, look.usage) || spendLine(d?.cost) ? <Chips items={[...(spendLine(look.cost, look.usage) ? [`${tr('Runs')} ${spendLine(look.cost, look.usage)}`] : []), ...(spendLine(d?.cost) ? [`${tr('Direction')} ${spendLine(d?.cost)}`] : [])]} /> : undefined}
      </Cell>
    </div>
  </Section>;
}

/** Before the 2D has a look: a line over the workspace, as scenes can be tried in looks of their own meanwhile. */
export function NoVideoLook({ onOpen }: { onOpen(): void }) {
  return <p className="no-video-look hint" role="status">
    <span>{tr('The video has no look yet. Try looks on a scene or its chapter with + beside the player; only those scenes change.')}</span>
    <button type="button" className="quiet" onClick={onOpen}>{tr('Choose a look for the whole video…')}</button>
  </p>;
}

/**
 * The scenes left to draw in the look the 2D is produced in: never drawn in it, or changed since. A scene in a look of
 * its own is not that look's to draw: it is drawn from its Build scene panel (`own` lists those left in theirs).
 */
/**
 * Draw one chapter in the video's look: its scenes left to draw, or all of them again when none is left; from the
 * stills where the look is (Look2D.fromStills). The scenes in a look of their own are drawn there.
 */
export function ChapterBuild({ doc, chapter, run }: { doc: StoryboardDoc; chapter: string; run: Look2DRun }) {
  const choice = useEngine({ tools: false });
  const look = doc.looks2d?.find(l => l.id === doc.look2d);
  if (!look) return null;
  const name = doc.chapters.find(c => c.id === chapter)?.title ?? chapter;
  const mine = doc.scenes.filter(s => s.chapter === chapter && !hasOwnLook(doc, s.id)).map(s => s.id);
  if (!mine.length) return null;
  const remaining = new Set(scenesLeft(doc)), left = mine.filter(id => remaining.has(id));
  const ids = left.length ? left : mine;
  // It waits only for a run on these scenes, or on the whole look.
  const busy = blockedBy(doc, run.jobs, { look: look.id, whole: false, scenes: ids });
  const what = look.fromStills ? tr('from the stills') : tr('from the director\'s staging');
  const label = left.length ? `${tr('Draw the')} ${left.length} ${tr('scenes left in')} ${name} ${what}` : `${tr('Draw')} ${name} ${tr('again')} ${what} (${mine.length} ${tr('scenes')})`;
  const go = async () => {
    if (!left.length && !confirm(`${label}? ${tr('Each scene costs a model call; the drawings now can be put back scene by scene.')}`)) return;
    try {
      await run.start({ look: look.id, scenes: ids, ...framesFor(doc, look, ids), engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }) });
    } catch (e) { alert((e as Error).message); }
  };
  return <button type="button" className="scene-chapter-action" disabled={!!busy || !choice.ready} title={busy || label} aria-label={label}
    onClick={go}><Hammer className="glyph" /></button>;
}

/** Keep scenes' drawings as they are for their plans as they are now: they stop counting as changed since drawn. */
async function markCurrent(doc: StoryboardDoc, scenes: string[]): Promise<StoryboardDoc> {
  const r = await apiFetch(`/api/storyboards/${encodeURIComponent(doc.id)}/look2d/current`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ look: doc.look2d, scenes }) });
  if (!r.ok) throw new Error((await r.json().catch(() => null))?.error ?? serverError(r));
  return r.json() as Promise<StoryboardDoc>;
}

export function scenesLeft(doc: StoryboardDoc, o: { own?: boolean } = {}) {
  const look = doc.looks2d?.find(l => l.id === doc.look2d);
  if (!look) return [];
  return doc.scenes.filter(s => {
    if (hasOwnLook(doc, s.id) !== !!o.own) return false;
    const l = sceneLookOf(doc, s.id)!, d = l.scenes[s.id];
    return !d || changedSinceDrawn(s, d.hash, d.code);
  }).map(s => s.id);
}

/**
 * The Build side panel: draw the scenes left, or every scene again, in the look and connect the cuts, with
 * instructions for the whole sequence; and fix the timeline's open notes in 2D. One run at a time, stopped here.
 */
export function BuildPanel({ doc, run, onRefresh }: { doc: StoryboardDoc; run: Look2DRun; onRefresh(): void }) {
  const choice = useEngine({ tools: false });
  const { job, last, start, cancel } = run;
  const [direction, setDirection] = useUIState(doc.id, 'look-production-direction', '');
  const [error, setError] = useState('');
  /** Scenes picked to clear, to be drawn from scratch. */
  const [clearing, setClearing] = useState<string[]>([]);
  const now = useNow(job?.id);
  const look = doc.looks2d?.find(l => l.id === doc.look2d);
  if (!look) return null;
  const stilled = Object.keys(doc.stills?.scenes ?? {}).length > 0 && !look.graph;
  /** Draw the look's scenes from the board's stills from now on, or from its director's staging again: saved on the look. */
  const setFromStills = async (on: boolean) => {
    setError('');
    try { await look2dApi.fromStills(doc.id, look.id, on); onRefresh(); } catch (e) { setError((e as Error).message); }
  };

  const remaining = scenesLeft(doc), ownLeft = scenesLeft(doc, { own: true });
  /** Scenes left only because their plan changed after they were drawn: what keeping their drawings settles. */
  const changed = [...remaining, ...ownLeft].filter(id => sceneLookOf(doc, id)?.scenes[id]);
  const keepAll = async () => {
    if (!confirm(`Keep the drawings of ${changed.length} scenes as they are? Their plans changed after they were drawn (often a plan rewritten to match a hand-polished drawing); they stop showing "Needs update". Nothing is redrawn.`)) return;
    setError('');
    try { await markCurrent(doc, changed); onRefresh(); } catch (e) { setError((e as Error).message); }
  };
  // The scenes this look draws: every scene but those in a look of their own.
  const mine = doc.scenes.filter(s => !hasOwnLook(doc, s.id)).map(s => s.id);
  const drawnHere = mine.filter(id => look.scenes[id]), toClear = clearing.filter(id => drawnHere.includes(id));
  const clear = async () => {
    if (!confirm(tr('Clear {n} scenes from the look? They count as left to draw, and the next build draws them from scratch. Their drawings are kept: drawn again, each joins the scene\'s earlier drawings; until then it can be put back.', { n: toClear.length }))) return;
    setError('');
    try { await look2dApi.clear(doc.id, look.id, toClear); setClearing([]); onRefresh(); } catch (e) { setError((e as Error).message); }
  };
  // A scene connects to the one before it once both are drawn, each in its own look: a scene of this look after one
  // in another look is connected as a move from that look into this one.
  const connectable = doc.scenes.flatMap((s, i) => i > 0 && mine.includes(s.id) && look.scenes[s.id] && sceneLookOf(doc, doc.scenes[i - 1].id)?.scenes[doc.scenes[i - 1].id] ? [s.id] : []);
  const unconnected = connectable.filter(id => !look.scenes[id].connected);
  const sc = (id: string) => `SC ${pad2(doc.scenes.findIndex(s => s.id === id) + 1)}`;
  const engine = engineOf(choice);
  const run2d = async (request: Parameters<Look2DRun['start']>[0]) => {
    setError('');
    try { await start(request); } catch (e) { setError((e as Error).message); }
  };
  const draw = (ids: string[]) => run2d({ look: look.id, scenes: ids, ...framesFor(doc, look, ids), ...engine, ...(direction.trim() && { direction }) });
  /** The rest of the video in one run: every scene left, then the cuts. */
  const [planning, setPlanning] = useState(false);
  const buildRest = (models: NonNullable<Parameters<Look2DRun['start']>[0]['models']>) => { setPlanning(false); const ids = doc.scenes.map(s => s.id); return run2d({ look: look.id, produce: true, scenes: ids, models, ...framesFor(doc, look, ids), ...engine, ...(direction.trim() && { direction }) }); };
  const connect = (ids: string[]) => run2d({ look: look.id, scenes: ids, connect: true, frames: cutFrames(doc, look, ids), ...engine });
  // The timeline's open notes, and what fixing each redraws: the scenes they lie in, the cuts they span.
  const notes = openNotes(doc).map(n => ({ n, ...noteWork(doc, n) }));
  const touched = { revise: [...new Set(notes.flatMap(w => w.revise.map(r => r.scene)))], cuts: [...new Set(notes.flatMap(w => w.cuts))] };
  const calls = touched.revise.length + touched.cuts.length;
  // The whole video's work waits for any run on the look; fixing notes only for one on the scenes they touch.
  const lookHeld = blockedBy(doc, run.jobs, { look: look.id, whole: true, scenes: [] });
  const notesHeld = blockedBy(doc, run.jobs, { look: look.id, whole: false, scenes: withCutsBefore(doc, [...touched.revise, ...touched.cuts], touched.cuts) });
  const clearHeld = blockedBy(doc, run.jobs, { look: look.id, whole: false, scenes: toClear });
  const fixNotes = () => run2d({ look: look.id, notes: notes.map(w => w.n.id), scenes: [...new Set([...touched.revise, ...touched.cuts])], frames: cutFrames(doc, look, touched.cuts), ...engine, ...(direction.trim() && { direction }) });

  return <div className="build-panel sections">
    <p className="hint">{tr('Each scene drawn or cut connected is a model call; a drawing replaced is kept to put back, scene by scene.')}</p>
    {job || run.paused ? <LookRunPanel doc={doc} run={run} engine={{ ...engineOf(choice), ready: choice.ready }} />
      : last && last.look === look.id && <p className={last.ok ? 'run-line' : 'run-line error'}>{lastLine(doc, last)}<RunUse from={last.finished - last.seconds * 1000} to={last.finished} /></p>}
    {error && <p className="error">{error}</p>}
    {planning && <ProduceModal doc={doc} name={`${look.name}${look.library ? ` ${look.library.version}` : ''}`} look={look} fromStills={!!look.fromStills} onProduce={buildRest} onClose={() => setPlanning(false)} />}
    <div className="points-grid one">
      <Cell label="The whole sequence" tip="Optional instructions, sent with every scene these buttons draw">
        <textarea rows={2} value={direction} onChange={e => setDirection(e.target.value)} disabled={!!lookHeld} aria-label={tr('Instructions for the whole sequence')} placeholder={tr('Optional. e.g. Keep the same paper texture and slower entrances throughout.')} />
        {stilled && <label className="check" title={tr('Saved on the look: every scene drawn from now on, here or with a chapter\'s build button, is drawn from this storyboard\'s stills: their layout, things and labels are its design, in the look\'s own style and colours. No visual director and no cut joining. Scenes drawn already stay until drawn again.')}>
          <input type="checkbox" checked={!!look.fromStills} disabled={!!lookHeld} onChange={e => void setFromStills(e.target.checked)} /> {tr('Compose from the stills')}</label>}
        <EngineNote choice={choice} />
        <div className="actions">
          {remaining.length ? <button className="go" disabled={!!lookHeld || !choice.ready} title={lookHeld || undefined} onClick={() => setPlanning(true)}>{tr('Build the')} {remaining.length} {tr('scene')}{remaining.length === 1 ? '' : 's'} {look.fromStills ? tr('left') : tr('left, then the cuts')}</button>
            : <span className="hint">{tr('Every scene is drawn and up to date.')}</span>}
          {!!changed.length && <button className="quiet" disabled={!!lookHeld} title={lookHeld || tr('Drawn scenes whose plan changed after they were drawn: keep the drawings as they are, without redrawing')} onClick={() => void keepAll()}>
            {tr('Mark {n} drawn scenes up to date', { n: changed.length })}</button>}
          <button className="quiet" disabled={!!lookHeld || !choice.ready} title={lookHeld || undefined} onClick={() => { if (confirm(`Draw all ${mine.length} scenes in the look again? Each costs a model call; the drawings now can be put back scene by scene.`)) draw(mine); }}>{tr('Draw every scene again')}</button>
          {!!connectable.length && <button className="quiet" disabled={!!lookHeld || !choice.ready} title={lookHeld || tr('Redraws scene openings so shared objects continue from the scene before')}
            onClick={() => connect(unconnected.length ? unconnected : connectable)}>{unconnected.length ? `Connect the scenes (${unconnected.length} cuts)` : tr('Connect every cut again')}</button>}
        </div>
        {doc.scenes.length > mine.length && <p className="hint">{doc.scenes.length - mine.length} {tr('scenes are in a look of their own: draw and connect them from their Build scene panel.')}{ownLeft.length ? ` ${ownLeft.map(sc).join(', ')} ${tr('still to draw in theirs.')}` : ''}</p>}
      </Cell>
      {!look.graph && <Cell label="Start over" tip="Clear scenes whose drawing is not worth revising: they count as left to draw, and the next build draws them from scratch, from the plan, the style and the art direction, not from their code. Each drawing is kept to put back." empty="No scene is drawn yet">
        {drawnHere.length ? <>
          <div className="objects-scenes" role="group" aria-label={tr('Scenes to clear')}>
            <label className="check"><input type="checkbox" checked={toClear.length === drawnHere.length} onChange={e => setClearing(e.target.checked ? drawnHere : [])} />{tr('Every drawn scene')} ({drawnHere.length})</label>
            {drawnHere.map(id => <label key={id} className="check" title={doc.scenes.find(s => s.id === id)!.title}><input type="checkbox" checked={toClear.includes(id)}
              onChange={e => setClearing(e.target.checked ? [...toClear, id] : toClear.filter(x => x !== id))} />{sc(id)}</label>)}
          </div>
          <div className="actions">
            <button className="quiet" disabled={!!clearHeld || !toClear.length} title={clearHeld || undefined} onClick={clear}>{toClear.length ? `${tr('Clear')} ${toClear.length} ${tr('scene')}${toClear.length === 1 ? '' : 's'}` : tr('Pick scenes to clear')}</button>
            {!!Object.keys(look.cleared ?? {}).length && <span className="hint">{Object.keys(look.cleared!).length} {tr('cleared, waiting to be drawn')}</span>}
          </div>
        </> : undefined}
      </Cell>}
      <Cell label="Timeline notes" tip="Edit notes marked on the 3D sequence timeline. Fixing them in 2D redraws only the scenes and cuts they touch, and marks each addressed there; reopen it there if it still is not right." empty="No open notes">
        {notes.length ? <>
          <Chips label="Timeline notes" items={notes.map(({ n, revise, cuts }) => <>
            <b>{tr('Note')} {n.n}</b> {n.text}
            <span className="chip-source"> → {[...revise.map(r => `revise ${sc(r.scene)} at ${r.from.toFixed(1)}–${r.to.toFixed(1)} s`), ...cuts.map(c => `connect ${sc(c)} to the scene before`)].join(' · ')}</span>
          </>)} />
          <div className="actions">
            <button className="go" disabled={!!notesHeld || !choice.ready} title={notesHeld || undefined} onClick={fixNotes}>{tr('Fix the')} {notes.length} {tr('note')}{notes.length === 1 ? '' : 's'} {tr('in 2D')}</button>
            <span className="hint">{calls} {tr('model call')}{calls === 1 ? '' : 's'}</span>
          </div>
        </> : undefined}
      </Cell>
    </div>
  </div>;
}

/**
 * How the look draws the things a scene shows: those its beats put the eye on and those carried over from the scene
 * before, each with when it is in focus. The director writes them once for the whole video; every scene reuses them.
 */
function Depictions({ n, doc, look, index, onChange, onExplore }: { n?: number; doc: StoryboardDoc; look: Look2D; index: number; onChange?(thing: string): void; onExplore?(thing: string): void }) {
  const [all, setAll] = useUIState(doc.id, 'animatic-depictions-all', false);
  const d = look.direction;
  if (!d) return null;
  const scene = doc.scenes[index], cues = [...beatsOf(scene), ...(scene.type ?? [])];
  const carried = new Set(d.scenes[scene.id]?.carries ?? []);
  const focus = (id: string) => [...new Set(cues.filter(c => c[2]?.attend === id).map(c => c[0]))].sort((a, b) => a - b);
  const here = d.vocabulary.filter(v => carried.has(v.entity) || focus(v.entity).length);
  const shown = all || !here.length ? d.vocabulary : here;
  const name = (id: string) => doc.entities?.find(e => e.id === id)?.name ?? id;
  return <Section n={n} title="How things are depicted" count={shown.length}
    tip="How the look draws the things this scene shows, and how their states show. The visual director writes them once for the whole video; every scene reuses them."
    aside={here.length && here.length < d.vocabulary.length
      ? <button type="button" className="quiet" aria-pressed={all} onClick={() => setAll(!all)}>{all ? tr('Only this scene’s') : `${tr('Show all')} ${d.vocabulary.length}`}</button> : undefined}>
    {!here.length && <p className="scene-subtle">{tr('This scene’s beats put the eye on none of them, so every thing in the look is shown.')}</p>}
    <ul className="entity-grid" aria-label={tr('How things are depicted')}>
      {shown.map(v => {
        const at = focus(v.entity);
        return <li key={v.entity} className="entity-cell">
          <div className="field-label">{name(v.entity)}{onChange && <button type="button" className="quiet entity-change" onClick={() => onChange(v.entity)}>{tr('Change in the look…')}</button>}
            {onExplore && <button type="button" className="quiet entity-change" onClick={() => onExplore(v.entity)} title={tr('See a few genuinely different ways to picture it, drawn side by side, before changing it')}>{tr('Explore…')}</button>}</div>
          <Chips items={[<Colored text={v.depiction} />]} />
          {!!v.states && !!Object.keys(v.states).length && <Chips label="States" items={Object.entries(v.states).map(([state, how]) => <><span className="state-name">{state}</span> <Colored text={how} /></>)} />}
          {(!!at.length || carried.has(v.entity)) && <div className="entity-scenes">
            {!!at.length && <span>{tr('In focus at')} {at.map(t => `${t.toFixed(1)} s`).join(', ')}</span>}
            {carried.has(v.entity) && <span>{tr('Carried over from the scene before')}</span>}
          </div>}
        </li>;
      })}
    </ul>
  </Section>;
}

/**
 * A scene's Build side panel: draw it again in the look with instructions of its own, connect it to the scene before,
 * or put back a drawing it had. Only this scene changes; a drawing replaced is kept to put back.
 */
export function SceneBuildPanel({ doc, index, run, onRefresh }: { doc: StoryboardDoc; index: number; run: Look2DRun; onRefresh(): void }) {
  const choice = useEngine({ tools: false });
  const { job, last, start, cancel } = run;
  const scene = doc.scenes[index];
  /** The earlier drawing picked to put back, for the scene it was picked on. */
  // The look this scene is drawn in: its own, else the video's.
  const sceneLook = sceneLookOf(doc, scene.id)?.id ?? doc.look2d;
  const [putBack, setPutBack] = useUIState(doc.id, `look-restore.${sceneLook}.${scene.id}`, 0, v => Number.isInteger(v) && v >= 0);
  const [direction, setDirection] = useUIState(doc.id, `look-scene-direction.${sceneLook}.${scene.id}`, '');
  const [restageNote, setRestageNote] = useUIState(doc.id, `look-scene-restage.${sceneLook}.${scene.id}`, '');
  /** The perspective the scene is to be seen as when re-staged, by name; '' leaves the view to the director. */
  const [restageSeen, setRestageSeen] = useUIState(doc.id, `look-scene-restage-seen.${sceneLook}.${scene.id}`, '', v => typeof v === 'string' && (!v || !!perspectiveOf(v)));
  const [restageTo, setRestageTo] = useUIState<'scene' | 'chapter' | 'end'>(doc.id, 'look-restage-to', 'scene', v => v === 'scene' || v === 'chapter' || v === 'end');
  const [error, setError] = useState('');
  const now = useNow(job?.id);
  const [explore, setExplore] = useState<ExploreAsk | null>(null);
  /** This scene's explorations, so ideas drawn while the dialog was closed are not lost from sight. */
  const [explored, setExplored] = useState<Exploration[]>([]);
  useEffect(() => {
    if (explore) return;
    let live = true;
    exploreApi.status(doc.id).then(s => { if (live) setExplored(s.explorations.filter(e => e.kind === 'scene' && e.scene === scene.id)); }).catch(() => undefined);
    return () => { live = false; };
  }, [doc.id, scene.id, explore, job?.id]);
  const main = doc.looks2d?.find(l => l.id === doc.look2d), look = sceneLookOf(doc, scene.id);
  if (!look) return <p className="brief-empty">{tr('This scene has no look yet: try one on it with + beside the player.')}</p>;

  const here = look.scenes[scene.id];
  // This scene's work waits only for a run on it (connecting, also on the scene before), and re-staging, which
  // directs the look again, for any run on the look: runs on other scenes go on beside it.
  const held = blockedBy(doc, run.jobs, { look: look.id, whole: false, scenes: [scene.id] });
  const cutHeld = blockedBy(doc, run.jobs, { look: look.id, whole: false, scenes: withCutsBefore(doc, [scene.id]) });
  const lookHeld = blockedBy(doc, run.jobs, { look: look.id, whole: true, scenes: [] });
  // The scene before as the video plays it: drawn in its own look, which may be another.
  const prevLook = index > 0 ? sceneLookOf(doc, doc.scenes[index - 1].id) : undefined;
  const before = index > 0 ? prevLook?.scenes[doc.scenes[index - 1].id] : undefined, across = !!prevLook && prevLook.id !== look.id;
  // Looks a scene can be drawn in on its own: the board's canvas looks.
  const choices = (doc.looks2d ?? []).filter(l => !l.graph && !!l.style.trim() || l.id === main?.id);
  // A library look new to the video is tried from the + on the look rail beside the player.
  const setLook = (value: string) => run2d(async () => { await look2dApi.sceneLook(doc.id, scene.id, value === main?.id ? null : value); onRefresh(); });
  const earlier = here ? earlierDrawings(here) : [];
  const back = Math.min(putBack, Math.max(0, earlier.length - 1));
  const run2d = async (work: () => Promise<unknown>) => {
    setError('');
    try { await work(); } catch (e) { setError((e as Error).message); }
  };
  const draw = () => run2d(() => start({ look: look.id, scenes: [scene.id], ...framesFor(doc, look, [scene.id]), ...engineOf(choice), ...(direction.trim() && { direction }) }));
  const connect = () => run2d(() => start({ look: look.id, scenes: [scene.id], connect: true, frames: cutFrames(doc, look, [scene.id]), ...engineOf(choice) }));
  const restore = () => run2d(async () => { await look2dApi.restore(doc.id, look.id, scene.id, back); setPutBack(0); onRefresh(); });
  const cleared = look.cleared?.[scene.id];
  const clear = () => run2d(async () => {
    if (!confirm(tr('Clear scene {n} from the look? It counts as left to draw, and drawing it draws it from scratch. Its drawing is kept to put back.', { n: pad2(index + 1) }))) return;
    await look2dApi.clear(doc.id, look.id, [scene.id]); onRefresh();
  });
  const unclear = () => run2d(async () => { await look2dApi.putBackCleared(doc.id, look.id, scene.id); onRefresh(); });
  // Staged anew: this scene, or it and every scene after it to the end of its chapter or of the video.
  const after = doc.scenes.slice(index), chapterEnd = after.findIndex(s => s.chapter !== scene.chapter);
  const restageIds = (restageTo === 'end' ? after : restageTo === 'chapter' ? after.slice(0, chapterEnd < 0 ? after.length : chapterEnd) : [scene]).map(s => s.id);
  const restage = () => run2d(() => {
    if (restageIds.length > 1 && !confirm(tr('Stage {n} scenes anew and draw them again? Each drawing replaced is kept to put back, with the staging it was drawn from.', { n: restageIds.length }))) return Promise.resolve();
    const seen = perspectiveOf(restageSeen), note = [seen && perspectiveAsk(seen), restageNote.trim()].filter(Boolean).join('\n');
    return start({ look: look.id, scenes: restageIds, restage: { ...(note && { note }) }, ...engineOf(choice) });
  });
  // The views the video's scenes are staged in now, counted by perspective, so the ones not used yet stand out.
  const viewsUsed = perspectivesUsed(Object.values(look.direction?.scenes ?? {}).map(d => ({ perspective: d.view })));

  return <div className="build-panel sections">
    <p className="hint">{tr('Only this scene changes; a drawing replaced is kept to put back.')}</p>
    {job || run.paused ? <LookRunPanel doc={doc} run={run} engine={{ ...engineOf(choice), ready: choice.ready }} />
      : last && last.look === look.id && <p className={last.ok ? 'run-line' : 'run-line error'}>{lastLine(doc, last)}<RunUse from={last.finished - last.seconds * 1000} to={last.finished} /></p>}
    {error && <p className="error">{error}</p>}
    {held && <p className="hint" role="status">{held}</p>}
    <div className="points-grid one">
      {choices.length > 1 && <Cell label="Look" tip="The look this scene is drawn, played and exported in. Another of this video's 2D looks makes it a scene in a look of its own; a look from the library is tried on this scene with the + beside the player. Connecting it to the scenes around it makes each cut a move from one look into the other.">
        <select aria-label={`${tr('Look of scene')} ${pad2(index + 1)}`} value={look.id} disabled={!!held} onChange={e => setLook(e.target.value)}>
          <optgroup label={tr('This video\'s looks')}>
            {choices.map(l => <option key={l.id} value={l.id}>{l.name}{l.library ? ` ${l.library.version}` : ''}{l.id === main?.id ? tr(' (the video\'s look)') : ''}{l.scenes[scene.id] ? '' : tr(' · not drawn yet')}</option>)}
          </optgroup>
        </select>
        {look.id !== main?.id && <p className="hint">{here ? tr('Drawn in its own look.') : tr('Not drawn in this look yet: it plays as the video\'s look has it until you draw it below.')}</p>}
      </Cell>}
      {!look.graph && <Cell label="Explore" tip="A few genuinely different ways to stage this scene, each free to picture its things its own way, drawn side by side. Using one makes it the scene's drawing; the rest of the video is unchanged.">
        {look.freeScenes?.includes(scene.id) && <Chips items={[tr('Pictures its things its own way')]} />}
        {(() => {
          const last = explored.find(e => e.look === look.id), ready = last ? last.options.filter(o => o.code).length : 0;
          return last && ready > 0 && !last.picked && <p className="hint">{ready} {tr('ideas from')} {when(last.at)} {tr('are waiting: open them to compare and use one.')}</p>;
        })()}
        <div className="actions"><button className={explored.some(e => e.look === look.id && !e.picked && e.options.some(o => o.code)) ? 'go' : 'quiet'} disabled={!!held} onClick={() => setExplore({ kind: 'scene', scene: scene.id })}>
          {explored.some(e => e.look === look.id) ? tr('Open explorations…') : tr('Explore stagings…')}</button></div>
      </Cell>}
      <Cell label="Redraw" tip="Draw this scene again in the look. Optional instructions for this scene only; each scene keeps its own draft.">
        <textarea rows={2} value={direction} onChange={e => setDirection(e.target.value)} disabled={!!held} aria-label={tr('What to ask of this scene')} placeholder={tr('Optional. e.g. Hold the formula on its paper card for longer.')} />
        <EngineNote choice={choice} />
        <div className="actions"><button className="go" disabled={!!held || !choice.ready} title={held || undefined} onClick={draw}>{here ? `${tr('Draw scene')} ${pad2(index + 1)} ${tr('again')}` : `${tr('Draw scene')} ${pad2(index + 1)} ${tr('in the look')}`}</button></div>
      </Cell>
      {look.direction && look.staging !== 'keep' && <Cell label="Re-stage" tip="The visual director writes the staging again (view, composition, camera, each beat) from the plan as it is now and your note, then the scenes are drawn from it. Seen as picks the perspective they are staged in. How the look shows each thing stays; a thing new to the plan is given its own depiction. The staging replaced goes back with its drawing.">
        <div className="restage-seen">
          <span className="hint">{tr('Seen as')}</span>
          <PerspectivePicker value={restageSeen} disabled={!!lookHeld} used={viewsUsed} usedTitle="Scenes of this video staged this way"
            anyLabel="As the director sees fit" anyMeaning="The director picks the view that serves the scene, as now." onChange={setRestageSeen} />
        </div>
        <textarea rows={3} value={restageNote} onChange={e => setRestageNote(e.target.value)} disabled={!!lookHeld} aria-label={tr('What to stage differently')} placeholder={tr('Optional. e.g. Show the chat interface itself, close up: no car body.')} />
        <div className="seg-btns" role="radiogroup" aria-label={tr('Scenes to re-stage')}>
          {([['scene', 'This scene'], ['chapter', 'To chapter end'], ['end', 'To the end']] as const).map(([v, label]) =>
            <button key={v} type="button" role="radio" aria-checked={restageTo === v} disabled={!!lookHeld} onClick={() => setRestageTo(v)}>{tr(label)}</button>)}
        </div>
        <EngineNote choice={choice} />
        <div className="actions"><button className="go" disabled={!!lookHeld || !choice.ready} title={lookHeld || undefined} onClick={restage}>{restageIds.length === 1 ? `${tr('Re-stage scene')} ${pad2(index + 1)}` : `${tr('Re-stage')} ${restageIds.length} ${tr('scenes')}`}</button></div>
      </Cell>}
      <Cell label={index ? `${tr('Cut from scene')} ${pad2(index)}` : tr('Opening')} tip="Redraws the start of this scene so shared objects continue from the scene before. Both scenes must be drawn first; a model call. When the scene before is in another look, its opening becomes a move from that look into this one."
        empty={index ? 'Draw this scene and the one before to connect them.' : 'The first scene has no cut before it.'}>
        {here && before ? <>
          <Chips items={[here.connected ? tr('Connected') : tr('Not connected'), ...(across ? [`${prevLook!.name} → ${look.name}`] : [])]} />
          <div className="actions"><button className="quiet" disabled={!!cutHeld || !choice.ready} title={cutHeld || undefined} onClick={connect}>{here.connected ? tr('Connect it again') : `${tr('Connect to scene')} ${pad2(index)}`}</button></div>
        </> : undefined}
      </Cell>
      {!look.graph && (here || cleared) && <Cell label="Start over" tip="Clear this scene's drawing when it is not worth revising: the scene counts as left to draw, and drawing it draws it from scratch, from the plan, the style and the art direction, not from its code. The drawing is kept to put back.">
        {here ? <div className="actions"><button className="quiet" disabled={!!held} onClick={clear}>{`${tr('Clear scene')} ${pad2(index + 1)}`}</button></div>
          : <><Chips items={[`${tr('Cleared')}${cleared!.at ? ` · ${tr('its drawing from')} ${when(cleared!.at)}` : ''}`]} />
            <div className="actions"><button className="quiet" disabled={!!held} onClick={unclear}>{tr('Put the cleared drawing back')}</button></div></>}
      </Cell>}
      <Cell label="Earlier drawings" tip="Every drawing this scene had in the look, newest first. Putting one back keeps the drawing now with the others." empty="None yet">
        {earlier.length ? <>
          {earlier.length > 1 ? <select aria-label={`${tr('Earlier drawing of scene')} ${pad2(index + 1)}`} value={back} disabled={!!held} onChange={e => setPutBack(Number(e.target.value))}>
            {earlier.map((e, k) => <option key={k} value={k}>{k === 0 ? tr('The previous drawing') : `${tr('Drawing')} ${k + 1} ${tr('back')}`}{e.at ? ` · ${when(e.at)}` : ''}</option>)}
          </select> : <Chips items={[`${tr('The previous drawing')}${earlier[0].at ? ` · ${when(earlier[0].at)}` : ''}`]} />}
          <div className="actions"><button className="quiet" disabled={!!held} onClick={restore} title={tr('The drawing now is kept with the earlier ones, to put back in turn')}>{tr('Put it back')}</button></div>
        </> : undefined}
      </Cell>
    </div>
    {explore && <ExploreDialog doc={doc} look={look} run={run} ask={explore} onClose={() => setExplore(null)} onPicked={() => onRefresh()} />}
  </div>;
}

/**
 * A scene's comments: the edit notes on it (made on its player, or on the Review page's timeline), each applied in 2D on
 * its own or all together, edited, marked done or deleted. A comment the last run did not apply says why: the run's
 * own words, and what the scene must keep that a comment most often runs into. The open ones are listed; the closed
 * and the rejected are a tab away each. `whole` lists the whole video's, in its order, each with the scene it is on.
 */
export function SceneComments({ doc, index, whole = false, run, onPatch, onReplace, onSeek, status: asked, onStatus, selected, onSelect, onEditArea, areaEditing }: {
  doc: StoryboardDoc; index: number; run: Look2DRun; onPatch(patch: StoryboardPatch): unknown;
  /** Every comment on the video (its comments panel from the top bar), else the scene at `index`'s. */
  whole?: boolean;
  /** The storyboard after a plan edit made here (a must-keep line dropped for a comment). */
  onReplace?(doc: StoryboardDoc): void;
  /** Show a comment's moment in the scene's player. */
  onSeek?(note: EditNote): void;
  /** Which comments are listed by how they stand (open when not given), and switching it. */
  status?: CommentStatus;
  onStatus?(status: CommentStatus): void;
  /** The comment picked (its frames highlighted on the timeline), and picking one: a click on its card. */
  selected?: string | null;
  onSelect?(note: EditNote): void;
  /** Redraw a comment's area on the picture; and the comment whose area is being redrawn. */
  onEditArea?(note: EditNote): void;
  areaEditing?: string | null;
}) {
  const choice = useEngine({ tools: false });
  const { job, last, start, cancel } = run;
  const [editing, setEditing] = useState<{ id: string; text: string; images: string[] } | null>(null);
  const [editingUploading, setEditingUploading] = useState(false);
  const [editingError, setEditingError] = useState('');

  const [composerOpen, setComposerOpen] = useState(false);
  const [newText, setNewText] = useState('');
  const [newImages, setNewImages] = useState<string[]>([]);
  const [newUploading, setNewUploading] = useState(false);
  const [newError, setNewError] = useState('');

  const [error, setError] = useState('');
  const [restyle, setRestyle] = useState<RestyleAsk | null>(null);
  /** A thing to show another way only where a scene asks for it: a new state of it. */
  const [addState, setAddState] = useState<{ thing: string; means: string } | null>(null);
  /** The comment whose chat reference was just copied, for a moment. */
  const [copiedRef, setCopiedRef] = useState<string | null>(null);
  const copyRef = async (n: EditNote) => {
    try { await navigator.clipboard.writeText(noteRef(doc.id, n.n)); setCopiedRef(n.id); setTimeout(() => setCopiedRef(c => (c === n.id ? null : c)), 2000); }
    catch (e) { setError((e as Error).message); }
  };
  const now = useNow(job?.id);
  // a board with no 2D look (one played from its motion graph) lists, edits and settles its comments here all the same;
  // only applying them in 2D and changing the look need a look
  const look = doc.looks2d?.find(l => l.id === doc.look2d);
  /** A must-keep line being dropped for a comment: the comment, and the line's place. */
  const [dropping, setDropping] = useState<{ note: string; k: number } | null>(null);
  const scene = doc.scenes[index], notes = whole ? [...doc.sequence?.notes ?? []].sort((a, b) => a.start - b.start) : sceneNotes(doc, index);
  /** The scene a comment is about: the panel's, or in the whole video's list, the one it starts in. */
  const homeOf = (n: EditNote) => whole ? sceneAt(doc, n.start) : index;
  const [own, setOwn] = useState<CommentStatus>('open');
  const status = asked ?? own, setStatus = (s: CommentStatus) => { setOwn(s); onStatus?.(s); };
  // a fix waiting for the creator to accept it is listed with the open ones: it needs them (runs still leave it be)
  const statusOf = (n: EditNote): CommentStatus => n.done ? (awaitsCreator(n) ? 'open' : 'closed') : n.declined ? 'rejected' : 'open';
  const listed = notes.filter(n => statusOf(n) === status);
  /** Whose comments are shown (mine = the creator's, agent = any other author) and in what order. */
  const [who, setWho] = useState<'all' | 'mine' | 'agent'>('all');
  const [order, setOrder] = useState<'video' | 'newest' | 'oldest'>('video');
  const shown = listed.filter(n => who === 'all' || (who === 'mine') === !n.by)
    .sort((a, b) => order === 'newest' ? b.at - a.at : order === 'oldest' ? a.at - b.at : a.start - b.start);
  // A must-keep line a comment collides with, dropped from the plan (a revision of it), so the comment can apply.
  const dropKeep = async (n: EditNote, k: number) => {
    const home = doc.scenes[homeOf(n)], line = home.keep![k];
    setDropping({ note: n.id, k }); setError('');
    try {
      const result = await planApi.edit(doc.id, { revision: doc.review?.revision ?? 0, scene: home.id, edit: { keep: home.keep!.filter((_, i) => i !== k) }, author: 'creator',
        note: `Dropped from what the scene must keep, for comment ${n.n}: ${line}`.slice(0, 2000) });
      onReplace?.(result.doc);
    } catch (e) { setError((e as Error).message); } finally { setDropping(null); }
  };
  // Apply all takes the open comments, or the rejected ones again: the ones listed, never the closed.
  const open = status === 'closed' ? [] : listed;
  // Applying comments waits only for a run on the scenes they touch (and the scene before a cut they span); changing
  // the look itself, for any run on it. Runs on other scenes go on beside them.
  const notesHeld = (items: EditNote[]) => {
    if (!look) return undefined;
    const work = items.map(n => noteWork(doc, n)), cuts = work.flatMap(w => w.cuts);
    return blockedBy(doc, run.jobs, { look: look.id, whole: false, scenes: withCutsBefore(doc, [...work.flatMap(w => w.revise.map(r => r.scene)), ...cuts], cuts) });
  };
  /** Why a comment cannot be changed now: a run on its scene. */
  const sceneHeld = (n: EditNote) => look ? blockedBy(doc, run.jobs, { look: look.id, whole: false, scenes: [doc.scenes[homeOf(n)].id] }) : undefined;
  const lookHeld = look ? blockedBy(doc, run.jobs, { look: look.id, whole: true, scenes: [] }) : undefined;
  const at = (n: EditNote) => `${Math.max(0, n.start - doc.scenes[homeOf(n)].start).toFixed(1)} s`;
  const apply = async (items: EditNote[]) => {
    if (!look) return;
    setError('');
    const work = items.map(n => noteWork(doc, n)), cuts = [...new Set(work.flatMap(w => w.cuts))];
    const scenes = [...new Set([...work.flatMap(w => w.revise.map(r => r.scene)), ...cuts])];
    try { await start({ look: look.id, notes: items.map(n => n.id), scenes, frames: cutFrames(doc, look, cuts), ...engineOf(choice) }); } catch (e) { setError((e as Error).message); }
  };
  const change = (id: string, c: { text?: string; images?: string[] | null; done?: EditNote['done'] | null }) => onPatch({ notes: { change: { [id]: c } } });
  // a fix held up to the comment's picture (tools/note-proof.ts), saved onto the closed comment
  const [proving, setProving] = useState<string | null>(null);
  const prove = async (n: EditNote) => {
    setProving(n.id);
    try {
      const r = await fetch(`/api/storyboards/${encodeURIComponent(doc.id)}/notes/${n.id}/proof`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ save: true }) });
      if (!r.ok) alert(((await r.json().catch(() => null)) as { error?: string } | null)?.error ?? `The check failed (${r.status}).`);
    } finally { setProving(null); }
  };
  // opened again by the creator: marked as theirs, so the next fix knows the last one missed (Edit says what is still wrong)
  const reopen = (n: EditNote) => void onPatch({ notes: { change: { [n.id]: { done: null, reply: { by: NOTE_CREATOR, at: Date.now(), text: 'Not fixed yet.', verdict: 'reopened' } } } } });
  /** A note declined because it changes how the look draws a thing: that change, asked of the look. */
  const lookChange = (n: EditNote): RestyleAsk | null => {
    const m = /draws\s+(.+?):\s*apply it to the look/i.exec(n.declined?.reason ?? ''), said = m?.[1].trim().toLowerCase();
    const e = said && doc.entities?.find(x => x.name.toLowerCase() === said || x.id === said || said.includes(x.name.toLowerCase()));
    if (!e) return null;
    const from = scenesPointedTo(doc, homeOf(n), n.text).map(i => doc.scenes[i].id).find(id => look?.scenes[id]);
    return { thing: e.id, change: noteWords(n.text), ...(from && { from }), ...(noteImages(n)[0] && { image: noteImages(n)[0] }) };
  };
  const save = (n: EditNote) => {
    if (!editing) return;
    const area = /\n?\[Area:[^\]]*\]\s*$/.exec(n.text)?.[0] ?? '';
    const content = editing.text.trim() || tr('See attached image');
    change(n.id, {
      text: `${content}${area}`,
      images: editing.images,
    });
    setEditing(null);
  };

  const uploadMany = async (files: File[], room: number, busy: (b: boolean) => void, fail: (m: string) => void): Promise<string[]> => {
    const good = files.filter(f => f.type.startsWith('image/')).slice(0, Math.max(0, room)), paths: string[] = [];
    if (!good.length) { if (files.length) fail(tr('Use a PNG, JPEG, WebP or GIF image.')); return []; }
    busy(true); fail('');
    try {
      for (const file of good) {
        const ext = file.name && file.name.includes('.') ? '' : `.${file.type.split('/')[1] || 'png'}`;
        paths.push((await api.uploadReference(ext ? new File([file], `${file.name || 'image'}${ext}`, { type: file.type }) : file)).path);
      }
    } catch (e) { fail((e as Error).message || tr('Failed to upload image.')); }
    finally { busy(false); }
    return paths;
  };
  const uploadEditImages = async (files: File[]) => {
    const got = await uploadMany(files, MAX_NOTE_PICTURES - (editing?.images.length ?? 0), setEditingUploading, setEditingError);
    if (got.length) setEditing(prev => prev ? ({ ...prev, images: [...prev.images, ...got].slice(0, MAX_NOTE_PICTURES) }) : null);
  };
  const uploadNewImages = async (files: File[]) => {
    const got = await uploadMany(files, MAX_NOTE_PICTURES - newImages.length, setNewUploading, setNewError);
    if (got.length) setNewImages(list => [...list, ...got].slice(0, MAX_NOTE_PICTURES));
  };
  const handleEditPaste = async (e: React.ClipboardEvent) => {
    const files = imagesIn(e.clipboardData?.items);
    if (files.length) { e.preventDefault(); await uploadEditImages(files); }
  };
  const handleNewPaste = async (e: React.ClipboardEvent) => {
    const files = imagesIn(e.clipboardData?.items);
    if (files.length) { e.preventDefault(); await uploadNewImages(files); }
  };
  const submitNewComment = async () => {
    if (!newText.trim() && !newImages.length) return;
    const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    const text = newText.trim() || tr('See attached image');
    const at = scene.start;
    await onPatch({
      notes: {
        add: [{
          id,
          start: at,
          end: Math.min(scene.end, at + 1),
          text,
          ...(newImages.length && { images: newImages }),
          at: Date.now(),
        }],
      },
    });
    setNewText('');
    setNewImages([]);
    setComposerOpen(false);
    setStatus('open');
  };

  return <div className="build-panel sections scene-comments-list">
    <p className="hint">{look ? tr('Comment on an area with the player’s comment tool. Applying a comment redraws only what it touches, in 2D.') : tr('Comment on an area with the player’s comment tool. This board plays from its motion graph: ask the chat to apply a comment.')}</p>

    {whole ? null : !composerOpen ? (
      <div className="actions" style={{ marginTop: 0 }}>
        <button type="button" className="quiet composer-toggle-btn" onClick={() => setComposerOpen(true)}>
          + {tr('Add comment')}
        </button>
      </div>
    ) : (
      <div className="note-card note-composer" onPaste={handleNewPaste} onDragOver={e => e.preventDefault()} onDrop={e => {
        e.preventDefault();
        void uploadNewImages(imagesIn(e.dataTransfer.files));
      }}>
        <header>
          <span className="mono">{tr('New comment')} · {tr('Scene')} {pad2(index + 1)}</span>
        </header>
        <textarea autoFocus rows={3} placeholder={tr('Write a comment for this scene…')} value={newText} onChange={e => setNewText(e.target.value)} />
        <NotePictures images={newImages} busy={newUploading} error={newError} onAdd={files => void uploadNewImages(files)} onRemove={i => setNewImages(list => list.filter((_, k) => k !== i))} />
        <div className="actions">
          <button type="button" className="go" disabled={(!newText.trim() && !newImages.length) || newUploading} onClick={submitNewComment}>{tr('Add comment')}</button>
          <button type="button" className="quiet" onClick={() => { setComposerOpen(false); setNewText(''); setNewImages([]); }}>{tr('Cancel')}</button>
        </div>
      </div>
    )}

    {job || run.paused ? <LookRunPanel doc={doc} run={run} engine={{ ...engineOf(choice), ready: choice.ready }} />
      : last && look && last.look === look.id && <p className={last.ok ? 'run-line' : 'run-line error'}>{lastLine(doc, last)}<RunUse from={last.finished - last.seconds * 1000} to={last.finished} /></p>}
    {error && <p className="error">{error}</p>}
    {!!notes.length && <StatusTabs shown={status} onShow={setStatus}
      counts={{ open: notes.filter(n => statusOf(n) === 'open').length, closed: notes.filter(n => statusOf(n) === 'closed').length, rejected: notes.filter(n => statusOf(n) === 'rejected').length }}
      titles={{ open: 'Waiting to be applied', closed: 'Applied by a run, or marked done', rejected: 'The last run did not apply them, and said why' }} />}
    {!!notes.length && <div className="actions" style={{ marginTop: 0, gap: 8 }}>
      <div className="seg-btns" role="radiogroup" aria-label={tr('Author')}>
        {(['all', 'mine', 'agent'] as const).map(w => <button key={w} type="button" role="radio" aria-checked={who === w} onClick={() => setWho(w)}>{tr(w === 'all' ? 'All' : w === 'mine' ? 'Mine' : 'Agents')}</button>)}
      </div>
      <select value={order} onChange={e => setOrder(e.target.value as typeof order)} aria-label={tr('Sort')}>
        <option value="video">{tr('By time in video')}</option><option value="newest">{tr('Newest first')}</option><option value="oldest">{tr('Oldest first')}</option>
      </select>
    </div>}
    {!notes.length && !composerOpen && <p className="brief-empty">{whole ? tr('No comments on the video yet.') : tr('No comments on this scene yet.')}</p>}
    {!!notes.length && !listed.length && <p className="brief-empty">{whole
      ? status === 'open' ? tr('No open comments.') : status === 'closed' ? tr('No closed comments.') : tr('No rejected comments.')
      : status === 'open' ? tr('No open comments on this scene.') : status === 'closed' ? tr('No closed comments on this scene.') : tr('No rejected comments on this scene.')}</p>}
    {shown.map(n => {
      const state = noteState(n), area = noteArea(n.text), home = doc.scenes[homeOf(n)], held = sceneHeld(n);
      // a click on the card (not on its buttons, links or fields) picks it: its frames show on the timeline
      return <article key={n.id} className={`note-card ${state}${selected === n.id ? ' selected' : ''}`} aria-current={selected === n.id || undefined}
        onClick={e => { if (onSelect && !(e.target as HTMLElement).closest('button, a, textarea, input, label')) onSelect(n); }}>
        <header>
          <button type="button" className="link" onClick={() => { onSelect?.(n); onSeek?.(n); }} title={tr('Show this moment in the player')}>{whole ? `${tr('SC')} ${pad2(homeOf(n) + 1)} · ` : ''}{tr('Note')} {n.n} · {at(n)}{n.by ? ` · ${tr(n.by)}` : ''}</button>
          {!!n.repeats?.length && <span className="status-pill warning" title={tr('You asked this before: the fix of the comment it repeats missed')}>{tr('Repeats')} {n.repeats.join(', ')}</span>}
          <span className={`status-pill ${awaitsCreator(n) ? 'warning' : state === 'done' ? 'ready' : state === 'declined' ? 'warning' : 'rendering'}`}
            title={awaitsCreator(n) ? tr('Fixed and checked against your picture: accept it, or reopen it') : undefined}>{awaitsCreator(n) ? tr('Check it') : state === 'done' ? (n.done!.run !== undefined ? tr('Applied') : tr('Done')) : state === 'declined' ? tr('Not applied') : tr('Open')}</span>
        </header>
        {editing?.id === n.id ? (
          <div className="note-edit-box" onPaste={handleEditPaste} onDragOver={e => e.preventDefault()} onDrop={e => {
            e.preventDefault();
            void uploadEditImages(imagesIn(e.dataTransfer.files));
          }}>
            <textarea autoFocus rows={3} value={editing.text} onChange={e => setEditing(prev => prev ? ({ ...prev, text: e.target.value }) : null)} aria-label={tr('The comment')} />
            <NotePictures images={editing.images} busy={editingUploading} error={editingError} onAdd={files => void uploadEditImages(files)}
              onRemove={i => setEditing(prev => prev ? ({ ...prev, images: prev.images.filter((_, k) => k !== i) }) : null)} />
          </div>
        ) : (
          <>
            <p className="note-words">{noteWords(n.text)}</p>
            {!!noteImages(n).length && <div className="note-image-preview note-image-list">
              {noteImages(n).map((src, k) => <a key={`${src}-${k}`} href={noteImageUrl(src)} target="_blank" rel="noreferrer" title={tr('Open full image')}><img src={noteImageUrl(src)} alt={`${tr('Attached image')} ${k + 1}`} /></a>)}
            </div>}
          </>
        )}
        {area && <p className="scene-subtle">{tr('Area')} x {Math.round(area[0] * 100)}–{Math.round((area[0] + area[2]) * 100)}%, y {Math.round(area[1] * 100)}–{Math.round((area[1] + area[3]) * 100)}%</p>}
        {state === 'declined' && <div className="note-declined" role="note">
          <b>{tr('Why it was not applied')}</b>
          <p>{n.declined!.reason}</p>
          {lookChange(n) && <div className="actions">
            <button type="button" className="go" disabled={!!lookHeld} onClick={() => setRestyle(lookChange(n))} title={tr('Change how the look draws it, in every scene')}>{tr('Apply to the look…')}</button>
            <button type="button" className="quiet" disabled={!!lookHeld} onClick={() => setAddState({ thing: lookChange(n)!.thing, means: n.text })} title={tr('Show it this way only where a scene asks for it: a new state, every other scene unchanged')}>{tr('Add as a new state…')}</button>
          </div>}
          <p className="scene-subtle">{tr('A comment is followed over what the scene must keep, but never changes its beats, their times or the words on screen. Reword it to work with them, or change the scene in the Plan tab first, then apply it again.')}</p>
          {!!home.keep?.length && <details open={!!onReplace}><summary>{tr('This scene must keep')} ({home.keep.length})</summary><ul className="keep-lines">{home.keep.map((k, i) => <li key={`${i}-${k}`}>
            <span><Colored text={k} /></span>
            {onReplace && <button type="button" className="icon quiet" disabled={!!held || dropping !== null} onClick={() => void dropKeep(n, i)}
              title={tr('Remove this line from what the scene must keep (a plan edit), then apply the comment again')} aria-label={tr('Remove this must-keep line')}>{dropping?.note === n.id && dropping.k === i ? <span className="scene-spinner" /> : <X className="glyph" />}</button>}
          </li>)}</ul></details>}
        </div>}
        {state === 'done' && n.done!.reply && <p className="note-reply"><b>{tr('What changed')}:</b> {n.done!.reply}</p>}
        {state === 'done' && n.done!.proof && <div className="note-proof">
          <a href={noteImageUrl(n.done!.proof)} target="_blank" rel="noreferrer" title={tr('Left: the frame now. Right: your picture. Open full size')}><img src={noteImageUrl(n.done!.proof)} alt={tr('The frame beside your picture')} /></a>
          {n.done!.check && <p className="note-reply"><b>{tr('Held up to your picture')} · {n.done!.check.verdict === 'match' ? tr('matches') : n.done!.check.verdict === 'close' ? tr('close') : tr('not it yet')}:</b> {n.done!.check.features.map(f => `${f.pass ? '✓' : '✗'} ${f.feature}`).join(' · ')}</p>}
        </div>}
        {n.replies?.map((r, k) => <p key={k} className="note-reply"><b>{tr(r.by)}{r.verdict ? ` · ${r.verdict === 'accepted' ? tr('accepted') : r.verdict === 'creator' ? tr('for you') : tr('opened again')}` : ''}:</b> {r.text}</p>)}
        <div className="actions">
          {editing?.id === n.id ? <>
            <button className="go" disabled={(!editing.text.trim() && !editing.images.length) || editingUploading} onClick={() => save(n)}>{tr('Save')}</button>
            <button className="quiet" onClick={() => setEditing(null)}>{tr('Cancel')}</button>
          </> : state !== 'done' ? <>
            {look && <button className="go" disabled={!!notesHeld([n]) || !choice.ready} title={notesHeld([n]) || undefined} onClick={() => apply([n])}>{state === 'declined' ? tr('Apply again') : tr('Apply in 2D')}</button>}
            <button className="quiet" disabled={!!held} onClick={() => { setEditing({ id: n.id, text: noteWords(n.text), images: noteImages(n) }); setEditingError(''); }}>{tr('Edit')}</button>
            <button className="quiet" disabled={!!held} onClick={() => change(n.id, { done: { at: Date.now() } })}>{tr('Mark done')}</button>
            {onEditArea && <button className="quiet" aria-pressed={areaEditing === n.id} disabled={!!held} onClick={() => { onSelect?.(n); onEditArea(n); }}
              title={tr('Redraw the part of the picture this comment is about: drag over the picture, then Save')}>{tr('Edit area')}</button>}
          </> : <>
            {awaitsCreator(n) && <button className="go" onClick={() => onPatch({ notes: { change: { [n.id]: { reply: { by: NOTE_CREATOR, at: Date.now(), text: 'Accepted.', verdict: 'accepted' } } } } })} title={tr('The fix is right: settle it')}>{tr('Accept')}</button>}
            {!n.done!.proof && !n.by && !!noteImages(n).length && <button className="quiet" disabled={proving === n.id} onClick={() => void prove(n)}
              title={tr('Draw this moment beside your picture and check it has what defines the thing')}>{proving === n.id ? tr('Checking…') : tr('Check against picture')}</button>}
            <button className="quiet" onClick={() => reopen(n)} title={tr('Not fixed: open it again, saying what is still wrong')}>{tr('Reopen')}</button>
          </>}
          {editing?.id !== n.id && <button className="quiet" onClick={() => void copyRef(n)} title={`${tr('Copy its reference, to paste into a chat')}: ${noteRef(doc.id, n.n)}`}>
            {copiedRef === n.id ? <><Check className="glyph" /> {tr('Copied')}</> : <><Copy className="glyph" /> {tr('Copy reference')}</>}</button>}
          {editing?.id !== n.id && <button className="quiet" disabled={!!held} onClick={() => { if (confirm(`Delete note ${n.n}?`)) onPatch({ notes: { remove: [n.id] } }); }}>{tr('Delete')}</button>}
        </div>
      </article>;
    })}
    {look && open.length > 1 && <div className="actions">
      <button className="go" disabled={!!notesHeld(open) || !choice.ready} title={notesHeld(open) || undefined} onClick={() => apply(open)}>{status === 'rejected' ? `${tr('Apply all')} ${open.length} ${tr('again')}` : `${tr('Apply all')} ${open.length} ${tr('in 2D')}`}</button>
    </div>}
    <EngineNote choice={choice} />
    {look && restyle && <RestyleDialog doc={doc} look={look} run={run} ask={restyle} onClose={() => setRestyle(null)} />}
    {look && addState && <AddStateDialog doc={doc} look={look} thing={addState.thing} means={addState.means} onClose={() => setAddState(null)} />}
  </div>;
}

interface SceneProps {
  doc: StoryboardDoc;
  index: number;
  run: Look2DRun;
  /** The video's clock, which plays the cut: the player shows its moment in the scene. */
  clock: SceneClock;
  /** The board's controls among the player's: the playback speed, the audio tracks and, in full screen, the timeline. */
  sound?: ReactNode;
  onPatch(patch: StoryboardPatch): unknown;
  /** The scene's Comments panel: open, and opening it (open = true, on `tab` and `status` when given) or toggling it. */
  commenting: boolean;
  onComments(open?: boolean, tab?: CommentTab, status?: CommentStatus): void;
  /** A moment (seconds into the video) to show in the player. */
  seekTo?: { at: number; k: number } | null;
  /** Codex's latest review of this scene, when it has one, and opening the review panel. */
  review?: { issues: number; stale: boolean };
  onOpenReview(): void;
  /** The scene's Build panel: open, and opening or closing it. */
  building: boolean;
  /** The cut's Inspector is open in the dock beside the player. */
  inspecting?: boolean;
  onBuild(): void;
  /** The board as the server saved it, after a drawing was put back. */
  onReplace(doc: StoryboardDoc): void;
  /** The scene's Comments and Build panels, docked beside the player, and closing whichever is open. */
  dock?: ReactNode;
  onCloseDock?(): void;
  /** The chapters' drawn takes, and the storyboard as the animatic plays them (src/storyboard/chapter-draft.ts). */
  takes?: ChapterTakes;
  /** How a chapter plays its take, switched from a scene's look rail. */
  onTake?(chapter: string, play: ChapterPlay): void;
  /** Delete a chapter's draft, with its takes, from a scene's look rail. */
  onDeleteDraft?(draft: string): Promise<void>;
  /** The timeline is open under the player: the beats are on it, not again in a lane of their own, and the scene's head
   *  (its title and tools) is left out so the video gets the height. */
  underTimeline?: boolean;
  /** The scene's Blender take, where it has one: a tile of it on the take rail, which plays it in the render (its first frame, quality). */
  blender?: { src: string; quality: string; onPlay(): void };
}

/** The visual direction of a scene, a button each by its player; its content opens beside the video. */
/** The scene's view beside the player: drawn when it is one of the perspectives, with a way to see it another way. */
function ViewAside({ view, why, restage }: { view: string; why: string; restage?: () => void }) {
  const seen = perspectiveOf(view);
  return <>
    {seen && <button type="button" className="view-perspective" onClick={() => openPerspectives(seen.id)} title={`${seen.meaning} ${tr('All perspectives')}…`}>
      <Drawing id={seen.id} />
    </button>}
    <p className="aside-lead">{view}</p>
    <p className="aside-text"><Colored text={why} /></p>
    {restage && <div className="actions"><button type="button" className="quiet" onClick={restage} title={tr('Re-stage this scene in another perspective, from Build scene')}>{tr('See it another way…')}</button></div>}
  </>;
}

const DIRECTION_ITEMS = [
  { id: 'view', label: 'View', tip: 'The kind of view, and why it serves the scene\'s purpose', icon: Eye },
  { id: 'composition', label: 'Composition', tip: 'Where things sit in the frame', icon: LayoutPanelLeft },
  { id: 'camera', label: 'Camera', tip: 'How the camera holds, pushes in, pulls out or pans', icon: Camera },
  { id: 'opens', label: 'Opens on', tip: 'What is on screen as the scene starts; plays from its start', icon: SkipBack },
  { id: 'closes', label: 'Closes on', tip: 'What is on screen as the scene ends; shows its last moment', icon: SkipForward },
  { id: 'carries', label: 'Carries over', tip: 'What continues across the cut from the scene before, in the same place and state', icon: ArrowRightToLine },
] as const;
type Aside = { kind: typeof DIRECTION_ITEMS[number]['id'] } | { kind: 'beat'; beat: number } | { kind: 'try' };

/**
 * A drawing older than its scene: an icon whose tooltip says which of the scene's fields changed since it was drawn,
 * with the changes themselves, before and after, a click away. A drawing that kept what it was drawn for is compared
 * with the scene now; an older one has only the revision log, which does not log retiming by the voice-over.
 */
/**
 * A drawing changed in the plan since: what changed on hover, all of it on click. With `label`, it is the scene's status
 * pill itself (as the header shows it); without, a warning icon.
 */
function StaleBadge({ doc, sceneId, since, drawnFor, label, tone, onReplace }: { doc: StoryboardDoc; sceneId: string; since: number; drawnFor?: Record<string, unknown>; label?: string; tone?: string; onReplace(doc: StoryboardDoc): void }) {
  const [keeping, setKeeping] = useState(false);
  const [keepError, setKeepError] = useState('');
  /** The drawing kept as it is, for the plan as it is now. */
  const keep = async () => {
    setKeeping(true); setKeepError('');
    try { onReplace(await markCurrent(doc, [sceneId])); dialog.current?.close(); } catch (e) { setKeepError((e as Error).message); } finally { setKeeping(false); }
  };
  const [log, setLog] = useState<RevisionLog | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const revision = doc.review?.revision ?? 0;
  useEffect(() => { planApi.revisions(doc.id).then(setLog).catch(() => setLog(null)); }, [doc.id, revision]);
  const scene = doc.scenes.find(x => x.id === sceneId)!, now = contentParts(scene);
  const after = drawnFor ? [] : (log?.revisions ?? []).filter(r => r.at > since && r.changes.some(c => c.scene === sceneId));
  const changes: { r?: Revision; c: SceneChange }[] = drawnFor
    ? Object.keys(now).filter(k => JSON.stringify(now[k]) !== JSON.stringify(drawnFor[k])).map(k => ({ c: { scene: sceneId, field: k, before: drawnFor[k], after: now[k] } }))
    : after.flatMap(r => r.changes.filter(c => c.scene === sceneId).map(c => ({ r, c })));
  const fields = [...new Set(changes.map(x => x.c.field))];
  const close = () => dialog.current?.close();
  return <span className="look-chip stale-badge">
    {label
      ? <button type="button" className={`status-pill ${tone ?? 'warning'}`} aria-describedby="stale-tip" onClick={() => dialog.current?.showModal()}>{label}</button>
      : <button type="button" className="toolbar-icon warn" aria-label={tr('Changed since it was drawn')} aria-describedby="stale-tip" onClick={() => dialog.current?.showModal()}>
        <TriangleAlert />
      </button>}
    <span className="look-chip-tip" role="tooltip" id="stale-tip">
      <strong>{tr('Changed since it was drawn')}</strong>
      <span>{fields.length ? `${tr('Since it was drawn, the scene’s')} ${fields.join(', ')} ${tr('changed')}.` : tr('The scene changed after this drawing, but this drawing is older than the record of what changed: the revision log has nothing, and retiming by the voice-over is not logged.')} {tr('Redraw it with Build scene, or keep it as it is: Mark as up to date in its changes.')}</span>
      {!!changes.length && <small>{tr('Click to see the changes')}</small>}
    </span>
    <dialog ref={dialog} className="sb-modal" aria-labelledby="stale-h" onClick={e => { if (e.target === e.currentTarget) close(); }}>
      <div className="sb-modal-head">
        <div><p className="scene-block-label">{tr('Changed since it was drawn')} · {when(since)}</p><h2 id="stale-h">{fields.length ? fields.join(', ') : tr('What changed')}</h2></div>
        <button type="button" className="comments-close" aria-label={tr('Close')} title={tr('Close')} onClick={close}><X className="glyph" /></button>
      </div>
      {changes.length ? changes.map(({ r, c }, i) => <div key={i} className="stale-change">{r && <p className="scene-subtle">r{r.n} · {when(r.at)}{r.note ? ` · “${r.note}”` : ''}</p>}<Change c={c} scene={tr('This scene')} /></div>)
        : <p className="brief-empty">{tr('This drawing is older than the record of what changed: the revision log has nothing on this scene since, and retiming by the voice-over is not logged. Drawings made from now on keep what they were drawn for, so this shows exactly what changed.')}</p>}
      <div className="stale-keep">
        {keepError && <p className="error">{keepError}</p>}
        <button type="button" className="go" disabled={keeping} onClick={() => void keep()} title={tr('Keep this drawing as it is, for the scene as it is now: it stops showing as changed. Nothing is redrawn.')}>{keeping ? tr('Marking…') : tr('Mark as up to date')}</button>
      </div>
    </dialog>
  </span>;
}

/**
 * One beat as the plan has it, to read and comment on in the animatic's side panel: what happens, the narration it
 * lands with, where the eye goes, the type and sounds in its stretch, and what the scene must keep; then how the
 * visual director staged it. A comment is an edit note over the beat's stretch (to the next beat), the same notes the
 * Comments panel lists and Apply in 2D follows.
 */
function BeatPlan({ doc, index, beat, staging, building, onBuild, onPatch, onComments, onReplace }: {
  doc: StoryboardDoc; index: number; beat: number; staging?: string; building: boolean; onBuild(): void;
  onPatch(patch: StoryboardPatch): unknown; onComments(open?: boolean, tab?: CommentTab, status?: CommentStatus): void; onReplace(doc: StoryboardDoc): void;
}) {
  const scene = doc.scenes[index], beats = beatsOf(scene), cue = beats[beat];
  const [text, setText] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  /** The narration line being commented on (its id), and the comment being written. */
  const [line, setLine] = useState<string | null>(null);
  const [lineText, setLineText] = useState('');
  if (!cue) return null;
  const [from, label, anchor] = cue, to = beats[beat + 1]?.[0] ?? durationOf(scene);
  const inside = ([t]: [number, ...unknown[]]) => t >= from - 0.01 && t < to - 0.01;
  const name = (id: string) => doc.entities?.find(e => e.id === id)?.name ?? id;
  // Narration: the parts spoken in this stretch, or only the one the beat lands with when the voice is not measured.
  const timed = scene.voiceTiming?.parts.filter(p => p.start < to - 0.01 && p.end > from + 0.01).map(p => p.id);
  const spoken = scene.narration.filter(n => timed?.length ? timed.includes(n.id) : n.id === anchor?.part);
  const typed = (scene.type ?? []).filter(inside), sounds = (scene.sfx ?? []).filter(inside);
  const notes = sceneNotes(doc, index).filter(n => n.start < scene.start + to - 0.01 && n.end > scene.start + from + 0.01);
  const r2 = (v: number) => Math.round(v * 100) / 100;
  const add = async () => {
    if (!text.trim()) return;
    setSaving(true); setError('');
    try {
      const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
      await onPatch({ notes: { add: [{ id, start: r2(scene.start + from), end: r2(scene.start + to), text: text.trim(), at: Date.now() }] } });
      setText(''); onComments(true, 'agent', 'open');
    } catch (e) { setError((e as Error).message); } finally { setSaving(false); }
  };
  // Narration comments are the plan's comments on the line (the same threads the Plan workspace lists and applies to
  // the narration), not edit notes on the picture.
  const lineComments = (i: number, say: string) => (doc.review?.findings ?? []).filter(f => !f.resolved && f.scenes?.includes(scene.id)
    && f.anchor?.section === 'narration' && (f.anchor.item === i || (f.anchor.item === undefined && !!f.anchor.quote && say.includes(f.anchor.quote))));
  const addLine = async (i: number, say: string) => {
    if (!lineText.trim()) return;
    setSaving(true); setError('');
    try {
      onReplace(await planApi.findings(doc.id, { add: { kind: 'note', text: lineText.trim(), scenes: [scene.id], anchor: { section: 'narration', item: i, quote: say } } }));
      setLine(null); setLineText('');
    } catch (e) { setError((e as Error).message); } finally { setSaving(false); }
  };
  return <>
    <p className="scene-block-label">{tr('Beat')} {pad2(beat + 1)} · {from.toFixed(1)}–{to.toFixed(1)} s</p>
    <h3>{label}</h3>
    {!!spoken.length && <><div className="field-label"><Tip label="Narration" tip="What is said while this beat is on screen; the part it lands with is marked. Comment on a line to have its words changed in the plan." /></div>
      <ul className="beat-plan-list">{spoken.map(n => {
        const i = scene.narration.indexOf(n), said = isPause(n) ? null : n.say, comments = said === null ? [] : lineComments(i, said);
        return <li key={n.id} className={`beat-plan-line${n.id === anchor?.part ? ' lands' : ''}`}>
          <span className="beat-plan-line-text">
            <span>{isPause(n) ? <em>{tr('Pause')}{n.seconds ? ` · ${n.seconds} s` : ''}: {n.pause}</em> : n.say}</span>
            {said !== null && <button type="button" className="scene-icon-action" aria-label={tr('Comment on this line')} data-tooltip={tr('Comment')}
              aria-expanded={line === n.id} onClick={() => { setLine(l => l === n.id ? null : n.id); setLineText(''); setError(''); }}><MessageSquare /></button>}
          </span>
          {n.id === anchor?.part && <small>{anchor.at === 'end' ? tr('the beat lands as this ends') : tr('the beat lands as this starts')}</small>}
          {!!comments.length && <ul className="beat-plan-line-comments">{comments.map(f => <li key={f.id}>{f.by && <b>{f.by}: </b>}{f.text}
            {!!f.replies?.length && <small>{f.replies.length} {f.replies.length === 1 ? tr('reply') : tr('replies')}</small>}</li>)}</ul>}
          {line === n.id && said !== null && <div className="beat-plan-line-composer">
            <textarea className="beat-plan-comment" rows={2} autoFocus value={lineText} placeholder={tr('What should change in this line?')} onChange={e => setLineText(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) void addLine(i, said); if (e.key === 'Escape') setLine(null); }} />
            <div className="actions">
              <button type="button" className="go" disabled={!lineText.trim() || saving} onClick={() => void addLine(i, said)}>{tr('Comment')}</button>
              <button type="button" className="quiet" onClick={() => setLine(null)}>{tr('Cancel')}</button>
            </div>
          </div>}
        </li>;
      })}</ul></>}
    {anchor?.attend && <><div className="field-label"><Tip label="The eye goes to" tip="The thing in the frame this beat puts attention on" /></div><p className="aside-text">{name(anchor.attend)}</p></>}
    {!!typed.length && <><div className="field-label"><Tip label="On-screen text" tip="Words that appear in this stretch" /></div>
      <ul className="beat-plan-list">{typed.map(([t, words], i) => <li key={i}>{words}<small>{t.toFixed(1)} s</small></li>)}</ul></>}
    {!!sounds.length && <><div className="field-label"><Tip label="Sound" tip="Sound cues in this stretch" /></div>
      <ul className="beat-plan-list">{sounds.map(([t, what], i) => <li key={i}>{what}<small>{t.toFixed(1)} s</small></li>)}</ul></>}
    {scene.purpose && <><div className="field-label"><Tip label="What the scene is for" tip="What the scene does for the argument" /></div><p className="aside-text">{scene.purpose}</p></>}
    {!!scene.keep?.length && <><div className="field-label"><Tip label="Must preserve" tip="What any picture of this scene must keep true; a comment never changes it" /></div>
      <ul className="beat-plan-list">{scene.keep.map((k, i) => <li key={i}><Colored text={k} /></li>)}</ul></>}
    <div className="field-label"><Tip label="How it is staged" tip="What the visual director has happen on screen at this beat" /></div>
    {staging ? <p className="aside-text"><Colored text={staging} /></p> : <p className="brief-empty">{tr('No staging written for this beat.')}</p>}
    <div className="field-label"><Tip label="Comment on this beat" tip="What you want changed here. It is an edit note over this beat's stretch; apply it in 2D from Comments." /></div>
    {!!notes.length && <ul className="beat-plan-list">{notes.map(n => <li key={n.id} className={`note-${noteState(n)}`}>{noteWords(n.text)}
      <small>{tr('Note')} {n.n} · {noteState(n) === 'done' ? tr('applied') : noteState(n) === 'declined' ? tr('not applied') : tr('open')}</small></li>)}</ul>}
    <textarea className="beat-plan-comment" rows={3} value={text} placeholder={tr('What should change in this beat?')} onChange={e => setText(e.target.value)}
      onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) void add(); }} />
    {error && <p className="error" role="alert">{error}</p>}
    <div className="actions">
      <button type="button" className="go" disabled={!text.trim() || saving} onClick={() => void add()}>{tr('Add comment')}</button>
      {!!notes.length && <button type="button" className="quiet" onClick={() => onComments(true)}>{tr('Open comments')}</button>}
      {staging && <button type="button" className="link" onClick={() => { if (!building) onBuild(); }} title={tr('Write this scene’s staging again from a note, in Build scene')}>{tr('Stage it differently…')}</button>}
    </div>
  </>;
}

/** Selected scene: one scene in the look, its visual direction around its player; building it and its comments are side panels. */
export function AnimaticScene({ doc, index, run, review, clock, sound, onPatch, commenting, onComments, seekTo, onOpenReview, building, onBuild, onReplace, dock, onCloseDock, takes, onTake, onDeleteDraft, underTimeline, inspecting, blender }: SceneProps) {
  const choice = useEngine({ tools: false });
  const { job, start } = run;
  const [error, setError] = useState('');
  /** A drawing being put back: a second click waits for it, or it would put back from the board before it. */
  const [puttingBack, setPuttingBack] = useState(false);
  const scene = doc.scenes[index];
  /** What the preview renders with: the Canvas drawing, or (experimental) its WebGL rerender beside it. */
  const [renderer, setRenderer] = useUIState<'canvas' | 'webgl'>(doc.id, 'animatic-preview-renderer', 'canvas', v => v === 'canvas' || v === 'webgl');
  const [aside, setAside] = useState<Aside | null>(null);
  // One panel beside the player at a time: a beat or direction item, or the docked Comments or Build.
  const docked = commenting || building || !!inspecting;
  useEffect(() => { if (docked) setAside(null); }, [docked]);
  useEffect(() => { if (aside) onCloseDock?.(); }, [aside]);
  /** Every panel beside the player is as wide as the last one was dragged to. */
  const [dockWidth, setDockWidth] = useUIState(doc.id, 'stage-aside-width', 340, v => typeof v === 'number' && v >= 260);
  const [dragWidth, setDragWidth] = useState<number | null>(null);
  const resize = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const from = e.clientX, start = dockWidth, most = Math.max(320, (e.currentTarget.parentElement?.clientWidth ?? 1200) * 0.6);
    let w = start;
    const move = (m: PointerEvent) => { w = Math.round(Math.min(most, Math.max(260, start + from - m.clientX))); setDragWidth(w); };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      document.body.classList.remove('resizing-x');
      setDragWidth(null);
      setDockWidth(w);
    };
    document.body.classList.add('resizing-x');
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };
  // ← and → on the focused edge do what a drag does.
  const nudge = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const d = e.key === 'ArrowLeft' ? 40 : e.key === 'ArrowRight' ? -40 : 0;
    if (!d) return;
    e.preventDefault();
    const most = Math.max(320, (e.currentTarget.parentElement?.clientWidth ?? 1200) * 0.6);
    setDockWidth(Math.round(Math.min(most, Math.max(260, dockWidth + d))));
  };
  /** The visual direction's items, in a dropdown beside Build scene. */
  const directionMenu = useRef<HTMLDetailsElement>(null);
  /** The scene's other options (the experimental WebGL preview), in a menu of their own. */
  const moreMenu = useRef<HTMLDetailsElement>(null);
  const [seek, setSeek] = useState<{ at: number; k: number } | null>(null);
  useEffect(() => { if (seekTo) setSeek(seekTo); }, [seekTo?.k]);
  const jump = (at: number) => setSeek(p => ({ at, k: (p?.k ?? 0) + 1 + (seekTo?.k ?? 0) }));
  // The scene's own look where it has one: its drawing, runs and direction are that look's.
  const look = sceneLookOf(doc, scene.id);
  const status = look ? lookSceneStatuses(doc, run)?.[index] : undefined;
  const chapter = doc.chapters.findIndex(c => c.id === scene.chapter);
  const beats = beatsOf(scene);
  // A beat open beside the video belongs to its scene: another scene closes it.
  useEffect(() => { setAside(a => a?.kind === 'beat' ? null : a); }, [scene.id]);
  // The chapter's drawn take, where it has one, and whether this scene plays it now: then it plays in the take's look,
  // and the storyboard plays as the animatic has it, the scenes playing a take in it.
  const offered = takes?.byChapter[scene.chapter], take = takes?.byScene[scene.id], shown = takes?.doc ?? doc;
  const playLook = take?.look ?? look;
  /** The rail's tile of the take: on plays it here (Draft, where Auto leaves this scene to its drawing), off plays the scenes. */
  const switchTake = offered && onTake ? (on: boolean) => onTake(offered.chapter, {
    mode: !on ? 'scenes' : offered.drawn.includes(scene.id) ? 'draft' : 'auto', draft: offered.draft.id, take: offered.take.id,
  }) : undefined;
  const takeTile: TakeTile | undefined = offered ? { take: offered, doc: shown, playing: !!take, onSwitch: switchTake, ...(onDeleteDraft && { onDelete: () => onDeleteDraft(offered.draft.id) }) } : undefined;

  if (!playLook) return <NoLookScene doc={doc} index={index} run={run} onReplace={onReplace} take={takeTile} />;
  /** The scene drawn again in the look it plays in, from the rail: the drawing replaced is kept to put back. */
  /** Quick: one call, straight on the look's style; else staged by the director first where it has no staging. */
  // Drawing this scene waits only for a run on it, or on its whole look: runs on other scenes go on beside it.
  const sceneHeld = look ? blockedBy(doc, run.jobs, { look: look.id, whole: false, scenes: [scene.id] }) : '';
  const redraw = async (quick: boolean) => {
    if (!look) return;
    setError('');
    try { await start({ look: look.id, scenes: [scene.id], ...framesFor(doc, look, [scene.id]), ...engineOf(choice), ...(quick && { quick: true }) }); } catch (e) { setError((e as Error).message); }
  };
  const notes = sceneNotes(doc, index), openCount = notes.filter(n => noteState(n) === 'open').length, declinedCount = notes.filter(n => noteState(n) === 'declined').length;
  const reviewersOpen = reviewerComments(doc, scene.id).filter(f => !f.resolved).length;
  const commentsTitle = [`${openCount} ${tr('for the agent')}${declinedCount ? ` (${declinedCount} ${tr('not applied')})` : ''}`, reviewersOpen ? `${reviewersOpen} ${tr('from reviewers')}` : ''].filter(Boolean).join(' · ');
  const style = { '--cat': doc.categories[scene.category]?.color } as CSSProperties;
  const here = look?.scenes[scene.id], stale = !!here && changedSinceDrawn(scene, here.hash, here.code);
  // One click undoes the run that drew this drawing; a second puts that run's drawing back.
  const undo = here ? beforeItsRun(here) : -1, undoTo = here && undo >= 0 ? earlierDrawings(here)[undo] : undefined;
  const putBack = async () => {
    if (!look) return;
    setError(''); setPuttingBack(true);
    try { onReplace(await look2dApi.restore(doc.id, look.id, scene.id, undo)); } catch (e) { setError((e as Error).message); } finally { setPuttingBack(false); }
  };
  const failed = look && (job?.look === look.id ? job.failed : look.failed ?? []).find(f => f.scene === scene.id)?.error;
  // The scene's staging: its own look's, else (a look tried quickly, with no direction) the video's look's, so the
  // direction tools over the player stay.
  const main = doc.looks2d?.find(l => l.id === doc.look2d);
  const directionOf = (id: string) => sceneLookOf(doc, id)?.direction?.scenes[id] ?? main?.direction?.scenes[id];
  const x = directionOf(scene.id);
  const prev = index > 0 ? doc.scenes[index - 1] : undefined, prevX = prev && directionOf(prev.id);
  const name = (id: string) => doc.entities?.find(e => e.id === id)?.name ?? id;
  // The WebGL rerender is real 3D: off with the 3D features, the Canvas drawing only, and a take, which has none.
  const webgl = renderer === 'webgl' && show3d() && !!look && !take;
  const open = (kind: typeof DIRECTION_ITEMS[number]['id']) => {
    if (aside?.kind === kind) { setAside(null); return; }
    setAside({ kind });
    if (kind === 'opens' || kind === 'carries') jump(scene.start);
    if (kind === 'closes') jump(scene.end - 0.05);
  };
  const item = aside && aside.kind !== 'beat' && aside.kind !== 'try' ? DIRECTION_ITEMS.find(i => i.id === aside.kind) : undefined;

  const asideBody = !aside ? null : aside.kind === 'try' ? <TryLookPanel doc={doc} index={index} run={run} onReplace={onReplace} />
    : aside.kind === 'beat'
    ? <BeatPlan key={`${scene.id}-${aside.beat}`} doc={doc} index={index} beat={aside.beat} staging={x?.beats[aside.beat]} building={building} onBuild={onBuild} onPatch={onPatch} onComments={onComments} onReplace={onReplace} />
    : !x ? <p className="brief-empty">{tr('No visual direction has been written for this scene yet.')}</p>
    : aside.kind === 'view' ? <ViewAside view={x.view} why={x.why} restage={!!look?.direction && look.staging !== 'keep' ? onBuild : undefined} />
    : aside.kind === 'composition' ? <p className="aside-text"><Colored text={x.composition} /></p>
    : aside.kind === 'camera' ? <><p className="aside-text"><Colored text={x.camera} /></p><p className="scene-subtle">{tr('Transition in')}: {transitionOf(scene, x)}</p></>
    : aside.kind === 'opens' ? <p className="aside-text"><Colored text={x.opens} /></p>
    : aside.kind === 'closes' ? <p className="aside-text"><Colored text={x.closes} /></p>
    : <>
      {x.carries?.length ? <Chips items={x.carries.map(name)} /> : <p className="brief-empty">{index ? tr('Nothing carries over from the scene before.') : tr('The first scene has no scene before it.')}</p>}
      <p className="scene-subtle">{tr('The visual director lists what continues across the cut, and the drawing keeps each where and as it was, so the cut is seamless. Connect, in Build scene, redraws this scene’s opening to match the scene before’s last frame.')}</p>
      {prevX && <><div className="field-label"><Tip label={`${tr('Scene')} ${pad2(index)} ${tr('closes on')}`} tip="The scene before's last frame, to compare with this scene's first" /></div><p className="aside-text"><Colored text={prevX.closes} /></p></>}
      <div className="field-label"><Tip label="This scene opens on" tip="This scene's first frame, playing in the player" /></div><p className="aside-text"><Colored text={x.opens} /></p>
    </>;

  const asideName = aside?.kind === 'try' ? tr('Try a look on this scene') : item ? tr(item.label) : tr('Beat');
  const asidePanel = aside && <aside className="stage-aside" aria-label={asideName}>
    <div className="stage-aside-head">
      <p className="field-label">{item ? <Tip label={item.label} tip={item.tip} /> : asideName}</p>
      <button type="button" className="comments-close" aria-label={tr('Close')} title={tr('Close')} onClick={() => setAside(null)}><X className="glyph" /></button>
    </div>
    {asideBody}
  </aside>;
  return <div className="scene-review sections animatic-scene stage-layout" style={style}>
    {!underTimeline && <div className="scene-review-head one-line">
      {/* One line, so the player gets the height: the scene's number and title, then where it sits and how long it runs. */}
      {(() => {
        const meta = [doc.categories[scene.category]?.label, chapter >= 0 ? `${tr('Chapter')} ${chapter + 1} · ${doc.chapters[chapter].title}` : '', `${timecode(scene.start)}–${timecode(scene.end)}`, `${durationOf(scene).toFixed(1)} s`].filter(Boolean).join(' · ');
        return <div className="scene-head-line" title={`${tr('Scene')} ${pad2(index + 1)} · ${scene.title}\n${meta}`}>
          <h2><span className="scene-head-n" style={{ color: 'var(--cat, var(--cyan))' }}>{pad2(index + 1)}</span> {scene.title}</h2>
          <span className="scene-meta">{meta}</span>
        </div>;
      })()}
      <div className="scene-head-status">
        {take && <span className="status-pill take" title={`${tr('Plays its stretch of the chapter draft')} “${take.take.title}” · ${take.draft.look.name}${take.mode === 'auto' ? ` · ${tr('Auto: until the scene is drawn in its look')}` : ''}`}>{tr('Chapter draft')}</span>}
        {/* Changed since drawn: the status pill says so, and shows what changed. */}
        {!take && status && (stale
          ? <StaleBadge doc={doc} sceneId={scene.id} since={here!.at} drawnFor={here!.drawnFor} label={status.label} tone={status.tone} onReplace={onReplace} />
          : <span className={`status-pill ${status.tone}`} title={status.label}>{status.label}</span>)}
        {review && <button type="button" className={`status-pill ${review.stale ? 'muted' : review.issues ? 'warning' : 'ready'}`} onClick={onOpenReview}
          title={tr('Open the review')}>{tr('Review')} · {review.stale ? tr('out of date') : review.issues ? `${review.issues} ${review.issues === 1 ? tr('issue') : tr('issues')}` : tr('no issues')}</button>}
        {x && !webgl && !take && <details className="dropdown direction-menu" ref={directionMenu}>
          <summary className="panel-toggle head-icon" aria-label={item ? `${tr('Direction')}: ${tr(item.label)}` : tr('Direction')} data-tooltip={item ? `${tr('Direction')}: ${tr(item.label)}` : tr('Direction')}>
            <Eye />
            <ChevronDown className="chev" />
          </summary>
          <div className="direction-menu-panel" role="menu" aria-label={tr('Visual direction')}>
            {DIRECTION_ITEMS.map(i => <button key={i.id} type="button" role="menuitemradio" className="direction-tool" aria-checked={aside?.kind === i.id} aria-pressed={aside?.kind === i.id} title={tr(i.tip)}
              onClick={() => { open(i.id); directionMenu.current?.removeAttribute('open'); }}>
              <i.icon />{tr(i.label)}{i.id === 'carries' && !!x.carries?.length && <span className="sec-count">{x.carries.length}</span>}
            </button>)}
          </div>
        </details>}
        {show3d() && <details className="dropdown direction-menu scene-more" ref={moreMenu}>
          <summary className="panel-toggle head-icon" aria-label={tr('More')} data-tooltip={webgl ? tr('More · WebGL preview on') : tr('More')}>
            <Ellipsis />
            {webgl && <span className="badge">{tr('WebGL')}</span>}
          </summary>
          <div className="direction-menu-panel" role="menu" aria-label={tr('More')}>
            <button type="button" role="menuitemcheckbox" className="direction-tool" aria-checked={webgl} aria-pressed={webgl}
              title={tr('Experimental: the scene rerendered in real 3D beside its Canvas drawing; every rerender is kept')}
              onClick={() => { setRenderer(webgl ? 'canvas' : 'webgl'); moreMenu.current?.removeAttribute('open'); }}>
              <span className="menu-check" aria-hidden="true">{webgl && <Check />}</span>{tr('WebGL preview')} <span className="badge">{tr('Experimental')}</span>
            </button>
          </div>
        </details>}
        {/* the scene's comments open from the player's controls; the WebGL preview has none, so here */}
        {webgl && <PanelToggle iconOnly panel="scene-comments-panel" open={commenting} onToggle={() => onComments()} label={tr('Comments')}
          icon={<MessageSquare />} count={openCount + reviewersOpen} countTitle={commentsTitle} />}
        {undoTo && !take && <button type="button" className="toolbar-icon action" disabled={!!sceneHeld || puttingBack} onClick={putBack} aria-label={tr('Put back the previous drawing')}
          title={`${tr('Put back the previous drawing')}${undoTo.at ? ` · ${when(undoTo.at)}` : ''}. ${tr('The drawing now is kept with the earlier ones, to put back in turn')}`}>
          <Undo2 />
        </button>}
        <PanelToggle iconOnly panel="scene-build-panel" open={building} onToggle={onBuild} label={`${tr('Build scene')} ${pad2(index + 1)}`} icon={BUILD_ICON}
          busy={run.jobs.some(j => j.drawing.includes(scene.id))} busyTitle={tr('Building…')} />
      </div>
    </div>}

    <div className={`scene-stage with-rail${(aside || docked) && webgl ? ' with-aside' : ''}`} style={{ '--aside-w': `${dragWidth ?? dockWidth}px` } as CSSProperties}>
      {webgl && <LookRail doc={doc} index={index} jobs={run.jobs} onReplace={onReplace} trying={aside?.kind === 'try'} onTry={() => setAside(a => a?.kind === 'try' ? null : { kind: 'try' })} take={takeTile} blender={blender}
              drawing={run.jobs.some(j => j.look === look?.id && j.scenes.includes(scene.id) && !j.done.includes(scene.id))}
              redrawBlocked={sceneHeld || (!choice.ready ? tr('Pick an engine in the top bar') : undefined)} onRedraw={redraw} />}
      <div className="stage-main">
        {webgl && look ? <div className="stage-scroll"><WebglPreview doc={doc} look={look} scene={scene.id} busy={!!job} /></div>
          : <ScenePlayer doc={shown} index={index} look={playLook} clock={clock} sound={sound} onPatch={onPatch}
            comments={<SceneCommentsButton index={index} open={commenting} count={openCount + reviewersOpen} countTitle={commentsTitle} onToggle={() => onComments()} />} onCommented={() => onComments(true, 'agent', 'open')} onOpenComments={(tab, status) => onComments(true, tab, status)} seekTo={seek}
            beats={underTimeline ? undefined : beats.map(([at, label]) => ({ at, label }))} selectedBeat={aside?.kind === 'beat' ? aside.beat : undefined} onBeat={k => setAside({ kind: 'beat', beat: k })}
            rail={<LookRail doc={doc} index={index} jobs={run.jobs} onReplace={onReplace} trying={aside?.kind === 'try'} onTry={() => setAside(a => a?.kind === 'try' ? null : { kind: 'try' })} take={takeTile} blender={blender}
              drawing={run.jobs.some(j => j.look === look?.id && j.scenes.includes(scene.id) && !j.done.includes(scene.id))}
              redrawBlocked={sceneHeld || (!choice.ready ? tr('Pick an engine in the top bar') : undefined)} onRedraw={redraw} />} aside={<>{(aside || docked) && <div className="aside-resize" role="separator" aria-orientation="vertical" aria-label={tr('Resize the panel')} title={tr('Drag to resize')}
              tabIndex={0} aria-valuemin={260} aria-valuenow={dragWidth ?? dockWidth} onPointerDown={resize} onKeyDown={nudge} />}{asidePanel}{dock}</>}
            rendering={run.jobs.some(j => j.look === look?.id && j.scenes.includes(scene.id) && !j.done.includes(scene.id))}
            renderBlocked={sceneHeld || (!choice.ready ? tr('Pick an engine in the top bar') : undefined)}
            onRender={async () => {
              if (!look) return;
              setError('');
              try { await start({ look: look.id, scenes: [scene.id], ...framesFor(doc, look, [scene.id]), ...engineOf(choice) }); } catch (e) { setError((e as Error).message); }
            }} />}
        {error && <p className="error" role="alert">{error}</p>}
        {failed && <p className="error">{failed}</p>}
        {!!declinedCount && <p className="note-declined-line" role="status"><b>{declinedCount} {declinedCount === 1 ? tr('comment was not applied') : tr('comments were not applied')}</b> {tr('— the last 2D run said why.')} <button type="button" className="link" onClick={() => onComments(true, 'agent', 'rejected')}>{tr('See why')}</button></p>}
      </div>
      {webgl && asidePanel}
      {webgl && dock}
    </div>
  </div>;
}

/**
 * A scene with no look to play in, before the video has one: its title, and an empty frame beside the look rail, from
 * whose + a look is tried on it or on its chapter.
 */
function NoLookScene({ doc, index, run, onReplace, take }: { doc: StoryboardDoc; index: number; run: Look2DRun; onReplace(doc: StoryboardDoc): void; take?: TakeTile }) {
  const [trying, setTrying] = useState(true);
  const scene = doc.scenes[index], chapter = doc.chapters.findIndex(c => c.id === scene.chapter);
  const meta = [doc.categories[scene.category]?.label, chapter >= 0 ? `${tr('Chapter')} ${chapter + 1} · ${doc.chapters[chapter].title}` : '', `${timecode(scene.start)}–${timecode(scene.end)}`, `${durationOf(scene).toFixed(1)} s`].filter(Boolean).join(' · ');
  const drawing = run.jobs.some(j => j.scenes.includes(scene.id) && !j.done.includes(scene.id) && !j.failed.some(f => f.scene === scene.id));
  return <div className="scene-review sections animatic-scene stage-layout" style={{ '--cat': doc.categories[scene.category]?.color } as CSSProperties}>
    <div className="scene-review-head one-line">
      <div className="scene-head-line" title={`${tr('Scene')} ${pad2(index + 1)} · ${scene.title}\n${meta}`}>
        <h2><span className="scene-head-n" style={{ color: 'var(--cat, var(--cyan))' }}>{pad2(index + 1)}</span> {scene.title}</h2>
        <span className="scene-meta">{meta}</span>
      </div>
    </div>
    <div className="scene-stage with-rail">
      <div className="stage-main"><div className="player scene-player"><div className="frame-row">
        <LookRail doc={doc} index={index} jobs={run.jobs} onReplace={onReplace} trying={trying} onTry={() => setTrying(t => !t)} drawing={false} onRedraw={() => undefined} take={take} />
        <div className="frame-fit"><div className="frame"><div className="frame-render">
          {drawing ? <p role="status"><span className="scene-spinner" /> {tr('Drawing scene')} {pad2(index + 1)}…</p> : <>
            <p>{tr('No look on this scene yet.')}</p>
            {take && <p className="hint">{tr('The chapter has a draft: play it here with its tile beside the frame.')}</p>}
            {!trying && <button type="button" className="go" onClick={() => setTrying(true)}>{tr('Try a look…')}</button>}
          </>}
        </div></div></div>
        {trying && <aside className="stage-aside" aria-label={tr('Try a look on this scene')}>
          <div className="stage-aside-head">
            <p className="field-label">{tr('Try a look on this scene')}</p>
            <button type="button" className="comments-close" aria-label={tr('Close')} title={tr('Close')} onClick={() => setTrying(false)}><X className="glyph" /></button>
          </div>
          <TryLookPanel doc={doc} index={index} run={run} onReplace={onReplace} />
        </aside>}
      </div></div></div>
    </div>
  </div>;
}

/** A tile's side, in CSS pixels; it is drawn at twice that. */
const TILE = 64;

/**
 * One look's tile: the scene at its card moment in that look, cropped square; a look that has not drawn the scene
 * shows a scene it has drawn, dimmed, so its look still reads.
 */
function LookTile({ doc, look, index }: { doc: StoryboardDoc; look: Look2D; index: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const here = doc.scenes[index], drawnAt = look.scenes[here.id] ? index : doc.scenes.findIndex(s => look.scenes[s.id]);
  const shown = useMemo(() => drawnAt >= 0 ? drawnInLook(doc, look) : null, [doc, look, drawnAt]);
  const code = drawnAt >= 0 ? look.scenes[doc.scenes[drawnAt].id]?.code : '';
  useEffect(() => {
    const el = canvas.current, c = el?.getContext('2d');
    if (!el || !c) return;
    let live = true;
    const paint = () => {
      if (!live) return;
      const side = TILE * 2;
      c.clearRect(0, 0, side, side);
      if (!shown || drawnAt < 0) return;
      // The 16:9 frame at the tile's height, its middle kept.
      const w = Math.round(side * FRAME_W / FRAME_H), off = document.createElement('canvas');
      off.width = w; off.height = side;
      const o = off.getContext('2d');
      if (!o) return;
      try { drawSketch(o, shown, drawnAt, doc.scenes[drawnAt].thumb ?? 0.7); } catch { return; }
      c.drawImage(off, (w - side) / 2, 0, side, side, 0, 0, side, side);
    };
    // Drawn again once the faces have loaded, so its type is the look's.
    paint();
    Promise.all(SKETCH_FONTS.map(f => document.fonts.load(f))).then(paint, () => undefined);
    return () => { live = false; };
  }, [shown, drawnAt, code]);
  return <canvas ref={canvas} width={TILE * 2} height={TILE * 2} className={drawnAt === index ? '' : 'elsewhere'} aria-hidden="true" />;
}

/** The chapter's take on a scene's look rail: drawn on the storyboard as the animatic plays it, playing here or not, and switching it. */
type TakeTile = { take: ChapterTake; doc: StoryboardDoc; playing: boolean; onSwitch?(on: boolean): void; onDelete?(): Promise<void> };

/**
 * Beside the player: the looks this scene can be drawn in, as small tiles of it in each. Clicking one plays the scene in
 * that look at once; one that has not drawn it plays it as the video's look has it until it is drawn there (Build scene).
 */
function LookRail({ doc, index, jobs, onReplace, trying, onTry, drawing, redrawBlocked, onRedraw, take, blender }: {
  doc: StoryboardDoc; index: number; onReplace(doc: StoryboardDoc): void;
  /** The scene's Blender take, a take like the others: clicked, the render plays it. */
  blender?: SceneProps['blender'];
  /**
   * The chapter's drawn take, where it has one: a tile of it first (drawn on `doc`, the storyboard as the animatic
   * plays it), on while this scene plays it. Clicked, it is switched on or off for the chapter; a look clicked while
   * it plays switches it off.
   */
  take?: TakeTile;
  /** The 2D runs going: the looks they draw this scene in are marked, and every look stays clickable. */
  jobs: Look2DRun['jobs'];
  /** The panel to try a library look on this scene: open, and opening or closing it. */
  trying: boolean; onTry(): void;
  /** Drawing the scene again in the look it plays in: going now, why it cannot now, and starting it, quick or in full. */
  drawing: boolean; redrawBlocked?: string; onRedraw(quick: boolean): void;
}) {
  const [saving, setSaving] = useState('');
  /** The redraw menu, open where it shows: beside the rail, which scrolls and so would clip it. */
  const [menu, setMenu] = useState<{ top: number; left: number } | null>(null);
  const menuAt = useRef<HTMLDivElement>(null);
  // The redraw menu closes on a click elsewhere or Escape.
  useEffect(() => {
    if (!menu) return;
    const away = (e: PointerEvent) => { if (!menuAt.current?.contains(e.target as Node)) setMenu(null); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenu(null); };
    const close = () => setMenu(null);
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    window.addEventListener('resize', close);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc); window.removeEventListener('resize', close); };
  }, [menu]);
  const [error, setError] = useState('');
  const scene = doc.scenes[index], main = doc.looks2d?.find(l => l.id === doc.look2d);
  const now = sceneLookOf(doc, scene.id) ?? main;
  // The look tile lit: none while the scene plays the chapter's take, whose tile is.
  const lit = take?.playing ? undefined : now;
  // The look a run is drawing this scene in now, and a new try made for it that is not on the board yet.
  const drawingIn = jobs.filter(j => j.scenes.includes(scene.id) && !j.done.includes(scene.id) && !j.failed.some(f => f.scene === scene.id));
  const pending = drawingIn.filter(j => !(doc.looks2d ?? []).some(l => l.id === j.look));
  // Only the looks that have drawn this scene or are drawing it, and the video's look (to go back to) and the one in
  // use, the video's first.
  const looks = (doc.looks2d ?? []).filter(l => l.id === main?.id || l.id === now?.id || drawingIn.some(j => j.look === l.id) || (!l.graph && !!l.style.trim() && !!l.scenes[scene.id]))
    .sort((a, b) => (a.id === main?.id ? -1 : b.id === main?.id ? 1 : 0));
  const pick = async (l: Look2D) => {
    if (take?.playing) take.onSwitch?.(false);
    if (l.id === now?.id) return;
    setError(''); setSaving(l.id);
    try { onReplace(await look2dApi.sceneLook(doc.id, scene.id, l.id === main?.id ? null : l.id)); }
    catch (e) { setError((e as Error).message); } finally { setSaving(''); }
  };
  // Deleting a try deletes it everywhere, with every scene it drew; a scene that played it goes back to the video's look.
  const remove = async (l: Look2D) => {
    const name = `${l.name}${l.library ? ` ${l.library.version}` : ''}`, others = Object.keys(l.scenes).filter(id => id !== scene.id).length;
    if (!confirm(`${others ? tr('Delete the try “{name}” with its drawings of this scene and {n} more?', { name, n: others }) : tr('Delete the try “{name}” with its drawing of this scene?', { name })}${l.id === now?.id ? ` ${tr('This scene goes back to the video\'s look.')}` : ''} ${tr('You can’t undo this.')}`)) return;
    setError(''); setSaving(l.id);
    try { onReplace(await look2dApi.remove(doc.id, l.id)); }
    catch (e) { setError((e as Error).message); } finally { setSaving(''); }
  };
  // Deleting the chapter's draft deletes every take of it: the chapter's scenes play their own looks again.
  const removeDraft = async () => {
    if (!take?.onDelete || !confirm(tr('Delete this chapter draft and its takes?'))) return;
    setError(''); setSaving('draft');
    try { await take.onDelete(); }
    catch (e) { setError((e as Error).message); } finally { setSaving(''); }
  };
  return <nav className="look-rail" aria-label={`${tr('Takes of scene')} ${pad2(index + 1)}`}>
    <span className="field-label">{tr('Takes')}</span>
    {take && <div className="look-rail-item"><button type="button" className={`look-rail-tile look-rail-take${take.playing ? ' on' : ''}`} aria-pressed={take.playing}
      disabled={!take.onSwitch || !!saving} onClick={() => take.onSwitch?.(!take.playing)}
      title={`${tr('Chapter draft')} “${take.take.take.title}” · ${take.take.draft.look.name} · ${take.playing
        ? take.take.mode === 'auto' ? tr('plays here until the scene is drawn in its look (Auto). Click to play the scene\'s own look') : tr('plays over the whole chapter. Click to play the scenes\' own looks')
        : tr('click to play it here, and in the rest of the chapter')}`}>
      <LookTile doc={take.doc} look={take.take.look} index={index} />
      <span className="look-rail-name">{tr('Chapter draft')}</span>
      {take.playing && take.take.mode === 'auto' && <span className="look-rail-badge">{tr('Auto')}</span>}
    </button>
    {take.onDelete && <button type="button" className="look-rail-delete" disabled={!!saving} onClick={removeDraft}
      title={`${tr('Delete the chapter draft')} “${take.take.take.title}”`} aria-label={`${tr('Delete the chapter draft')} “${take.take.take.title}”`}><Trash2 className="glyph" /></button>}
    </div>}
    {blender && <div className="look-rail-item"><button type="button" className="look-rail-tile look-rail-blender" aria-pressed={false} disabled={!!saving} onClick={blender.onPlay}
      title={`${tr('Blender take')} · ${blender.quality} · ${tr('click to play it in the render')}`}>
      <img src={blender.src} alt="" />
      <span className="look-rail-name">{tr('Blender')}</span>
    </button></div>}
    {looks.map(l => {
      const drawn = !!l.scenes[scene.id], name = `${l.name}${l.library ? ` ${l.library.version}` : ''}`;
      return <div key={l.id} className="look-rail-item"><button type="button" className={`look-rail-tile${l.id === lit?.id ? ' on' : ''}${drawn ? '' : ' undrawn'}`} aria-pressed={l.id === lit?.id}
        disabled={!!saving} onClick={() => pick(l)}
        title={`${name}${l.id === main?.id ? tr(' (the video\'s look)') : ''}${drawn ? '' : ` · ${tr('not drawn in this scene yet: it plays as the video\'s look has it until you draw it in Build scene')}`}`}>
        <LookTile doc={doc} look={l} index={index} />
        <span className="look-rail-name">{l.id === main?.id && <><Star className="glyph filled" aria-hidden="true" /> </>}{l.name}</span>
        {drawingIn.some(j => j.look === l.id) ? <span className="look-rail-badge going"><span className="scene-spinner" /> {tr('drawing')}</span>
          : !drawn && <span className="look-rail-badge">{tr('not drawn')}</span>}
        {saving === l.id && <span className="look-rail-badge">…</span>}
      </button>
      {l.id !== main?.id && !drawingIn.some(j => j.look === l.id) && <button type="button" className="look-rail-delete" disabled={!!saving} onClick={() => remove(l)}
        title={`${tr('Delete the try')} ${name}`} aria-label={`${tr('Delete the try')} ${name}`}><Trash2 className="glyph" /></button>}
      {l.id === lit?.id && <div className="look-rail-redraw-at" ref={menuAt}>
        <button type="button" className={`look-rail-redraw${drawing ? ' going' : ''}${menu ? ' on' : ''}`} disabled={!!redrawBlocked || drawing}
          onClick={e => { const r = e.currentTarget.getBoundingClientRect(); setMenu(m => m ? null : { top: Math.min(r.top, window.innerHeight - 220), left: r.right + 8 }); }}
          aria-expanded={!!menu} aria-haspopup="menu" title={drawing ? tr('Drawing…') : redrawBlocked ?? `${drawn ? tr('Draw this scene again in') : tr('Draw this scene in')} ${name}`}
          aria-label={`${drawn ? tr('Draw this scene again in') : tr('Draw this scene in')} ${name}`}><RefreshCw className="glyph" /></button>
        {menu && <div className="look-rail-menu" style={menu} role="menu" aria-label={`${drawn ? tr('Draw this scene again in') : tr('Draw this scene in')} ${name}`}>
          <p className="field-label">{drawn ? tr('Draw this scene again in') : tr('Draw this scene in')} {name}</p>
          <button type="button" role="menuitem" onClick={() => { setMenu(null); onRedraw(true); }}>
            <b>{tr('Quick')}</b><span>{tr('One call, straight on the look\'s style, from the plan.')}</span></button>
          <button type="button" role="menuitem" onClick={() => { setMenu(null); onRedraw(false); }}>
            <b>{tr('With the director')}</b><span>{l.direction?.scenes[scene.id] ? tr('Drawn from the staging the director wrote for it; helpers added for things the style does not draw yet.') : tr('The director stages it first, helpers are added for things the style does not draw yet, then it is drawn: about three calls.')}</span></button>
          <p className="hint">{tr('The drawing now is kept to put back.')}</p>
        </div>}
      </div>}
      </div>;
    })}
    {pending.map(j => <div key={j.id} className="look-rail-tile look-rail-pending" role="status" title={`${j.name}: ${tr('drawing this scene')}`}>
      <span className="look-rail-plus"><span className="scene-spinner" /></span>
      <span className="look-rail-name">{j.name}</span>
    </div>)}
    <button type="button" className={`look-rail-tile look-rail-add${trying ? ' on' : ''}`} aria-pressed={trying} aria-controls="try-look"
      title={tr('Try a look from the library on this scene')} aria-label={tr('Try a look from the library on this scene')} onClick={onTry}>
      <span className="look-rail-plus"><Plus className="glyph" /></span>
      <span className="look-rail-name">{tr('Try a look')}</span>
    </button>
    {error && <p className="error">{error}</p>}
  </nav>;
}

/**
 * Looks to try on this scene, or on its whole chapter: the library's looks this video has not drawn in, tried quickly
 * (one call a scene, as the look library draws an example) unless asked in full; and the canvas looks tried on this
 * video already, drawn on these scenes too. The scenes play in the look once drawn; the rest of the video is unchanged.
 */
function TryLookPanel({ doc, index, run, onReplace }: { doc: StoryboardDoc; index: number; run: Look2DRun; onReplace(doc: StoryboardDoc): void }) {
  const choice = useEngine({ tools: false });
  const { jobs, start } = run;
  const scene = doc.scenes[index];
  const [library, setLibrary] = useState<LibraryLookSummary[] | null>(null);
  const [error, setError] = useState('');
  const [hovered, setHovered] = useState('');
  const [fullTry, setFullTry] = useUIState(doc.id, 'scene-look-full-try', false);
  const [scope, setScope] = useUIState<'scene' | 'chapter'>(doc.id, 'scene-look-try-scope', 'scene', v => v === 'scene' || v === 'chapter');
  useEffect(() => { libraryApi.list().then(setLibrary).catch(e => setError((e as Error).message)); }, []);
  const chapter = doc.chapters.findIndex(c => c.id === scene.chapter);
  const ids = scope === 'chapter' && chapter >= 0 ? doc.scenes.filter(s => s.chapter === scene.chapter).map(s => s.id) : [scene.id];
  const which = ids.length > 1 ? tr('the {n} scenes of chapter {c}', { n: ids.length, c: chapter + 1 }) : `${tr('scene')} ${pad2(index + 1)}`;
  const rest = doc.look2d ? tr('everything else stays in the video\'s look.') : tr('nothing else changes.');
  // Library looks the video has no canvas card of yet, at the version the library shows.
  const untried = (library ?? []).filter(l => !(doc.looks2d ?? []).some(t => t.library?.look === l.id && t.library.version === l.version && !t.graph));
  // Canvas looks on this video already, but not the one these scenes play in: drawn on them too.
  const own = sceneLookOf(doc, scene.id);
  const tried = (doc.looks2d ?? []).filter(l => !l.graph && !!l.style.trim() && l.id !== doc.look2d && l.id !== own?.id);
  const tryLook = async (lib: LibraryLookSummary) => {
    // Quick unless the look has no 2D showcase to draw on, or a full try is asked for.
    const quick = !fullTry && lib.drawn > 0;
    if (!confirm(quick
      ? tr('Quick try of “{name}” {version} on {which}: one model call a scene on {engine}, drawing straight on the look\'s own style, as the look library draws an example. They play in it once drawn; {rest}', { name: lib.name, version: lib.version, which, engine: `${choice.engine} ${choice.model}`, rest })
      : tr('Try “{name}” {version} on {which} in full: the visual director stages them and the look gets helpers for this video\'s things, then they are drawn (a few model calls, on {engine}). They play in it once drawn; {rest}', { name: lib.name, version: lib.version, which, engine: `${choice.engine} ${choice.model}`, rest }))) return;
    setError('');
    try { await start({ scenes: ids, staging: 'free', source: { library: { look: lib.id, version: lib.version } }, forScene: scene.id, ...(quick && { quick: true }), ...engineOf(choice) }); }
    catch (e) { setError((e as Error).message); }
  };
  /** A look tried here already, on these scenes: they play in it now, and the ones it has not drawn are drawn quickly. */
  const useTried = async (l: Look2D) => {
    const todo = ids.filter(id => !l.scenes[id]);
    if (todo.length && !confirm(tr('Draw {which} in “{name}”? {n} not drawn in it yet: one model call each on {engine}, straight on its style. {rest}', { which, name: l.name, n: todo.length, engine: `${choice.engine} ${choice.model}`, rest }))) return;
    setError('');
    try {
      let next = doc;
      for (const id of ids) next = await look2dApi.sceneLook(doc.id, id, l.id);
      onReplace(next);
      if (todo.length) await start({ look: l.id, scenes: todo, ...framesFor(doc, l, todo), ...engineOf(choice), quick: true });
    } catch (e) { setError((e as Error).message); }
  };
  return <div className="try-look" id="try-look">
    {chapter >= 0 && <div className="seg-btns" role="radiogroup" aria-label={tr('Try the look on')}>
      {([['scene', `${tr('Scene')} ${pad2(index + 1)}`], ['chapter', `${tr('Chapter')} ${chapter + 1}`]] as const).map(([v, label]) =>
        <button key={v} type="button" role="radio" aria-checked={scope === v} onClick={() => setScope(v)}>{label}</button>)}
    </div>}
    <p className="hint">{tr('Click a look to draw {which} in it. Only those scenes change; {rest}', { which, rest })}</p>
    {jobs.some(j => ids.some(id => j.scenes.includes(id))) && <LookRunPanel doc={doc} run={run} engine={{ ...engineOf(choice), ready: choice.ready }} />}
    {error && <p className="error" role="alert">{error}</p>}
    {!choice.ready && <p className="hint">{tr('Pick an engine in the top bar to try a library look on this scene.')}</p>}
    {!!tried.length && <>
      <p className="field-label">{tr('Tried on this video')}</p>
      <div className="try-look-grid" role="list">
        {tried.map(l => <button key={l.id} type="button" role="listitem" className="look-pick" disabled={!choice.ready || jobs.some(j => j.look === l.id)} onClick={() => useTried(l)}
          title={`${l.name}${l.library ? ` ${l.library.version}` : ''}`}>
          <span className="look-pick-frame"><LookTile doc={doc} look={l} index={index} /></span>
          <span className="look-pick-name">{l.name}</span>
          <span className="look-pick-meta">{ids.filter(id => l.scenes[id]).length}/{ids.length} {tr('drawn')}</span>
        </button>)}
      </div>
      <p className="field-label">{tr('From the library')}</p>
    </>}
    <label className="check" title={tr('Off: a library look is tried quickly, one call, straight on its own style, as the look library draws an example. On: the visual director stages the scene and the look gets helpers for this video\'s things first; slower, and more consistent once more scenes use the look.')}>
      <input type="checkbox" checked={fullTry} onChange={e => setFullTry(e.target.checked)} /> {tr('Full try (director + helpers)')}
    </label>
    {!library && !error && <p className="hint" role="status">{tr('Loading visual styles…')}</p>}
    {library && !untried.length && <p className="brief-empty">{tr('Every look in the library is in this video already.')}</p>}
    <div className="try-look-grid" role="list">
      {untried.map(l => <button key={l.id} type="button" role="listitem" className="look-pick" disabled={!choice.ready || jobs.some(j => j.library?.look === l.id && j.library.version === l.version)} onClick={() => tryLook(l)}
        title={`${l.name} ${l.version}`} onMouseEnter={() => setHovered(l.id)} onMouseLeave={() => setHovered('')} onFocus={() => setHovered(l.id)} onBlur={() => setHovered('')}>
        <span className="look-pick-frame"><LookPreview look={l} playing={hovered === l.id} /></span>
        <span className="look-pick-name">{l.name}</span>
        <span className="look-pick-meta">{l.version}{l.drawn ? '' : ` · ${tr('full try')}`}</span>
      </button>)}
    </div>
  </div>;
}

/** The scene an exploration of a thing draws its ideas on: this one if it shows the thing, else the first that does. */
function sampleScene(doc: StoryboardDoc, look: Look2D, thing: string, index: number): string {
  const e = doc.entities?.find(x => x.id === thing), helper = e && helperOf(look.style, e);
  const shows = (id: string) => shownThings(doc, look, id).includes(thing) || (!!helper && !!look.scenes[id] && callsHelper(look.scenes[id].code, helper));
  return shows(doc.scenes[index].id) ? doc.scenes[index].id : doc.scenes.find(s => shows(s.id))?.id ?? doc.scenes[index].id;
}

/** The look's read-only language, in a side panel: what holds across every scene, and how the things this scene shows are drawn. */
export function VisualLanguagePanel({ doc, index, run, onReplace }: { doc: StoryboardDoc; index: number; run: Look2DRun; onReplace(doc: StoryboardDoc): void }) {
  const look = doc.looks2d?.find(l => l.id === doc.look2d), d = look?.direction;
  const [restyle, setRestyle] = useState<RestyleAsk | null>(null);
  const [explore, setExplore] = useState<ExploreAsk | null>(null);
  const [error, setError] = useState('');
  if (!look || !d) return <p className="brief-empty">{tr('This look has no visual direction: its scenes keep the mock’s layout.')}</p>;
  const name = (id: string) => doc.entities?.find(e => e.id === id)?.name ?? id;
  const putBack = async (k: number) => {
    setError('');
    try { onReplace(await look2dApi.restoreStyle(doc.id, look.id, k)); } catch (e) { setError((e as Error).message); }
  };
  return <div className="visual-language sections">
    <p className="scene-subtle">{tr('Written by the visual director')} · {d.engine === 'claude' ? 'Claude' : d.engine} {d.model} · {when(d.at)}</p>
    <Section title="Continuity" count={d.continuity.length} tip="What holds across every scene in this look: where recurring things sit and what each colour means.">
      {d.continuity.length ? <ol className="continuity-rules">{d.continuity.map((rule, i) => <li key={i}><span className="moment-index">{pad2(i + 1)}</span><span><Colored text={rule} /></span></li>)}</ol>
        : <p className="brief-empty">{tr('Not specified')}</p>}
    </Section>
    <Depictions doc={doc} look={look} index={index} onChange={look.graph ? undefined : thing => setRestyle({ thing })}
      onExplore={look.graph ? undefined : thing => setExplore({ kind: 'thing', thing, scene: sampleScene(doc, look, thing, index) })} />
    {!!look.earlierStyles?.length && <Section title="Earlier styles" count={look.earlierStyles.length} tip="The style as it was before each thing was drawn anew in it, newest first. Putting one back changes every scene that calls its helpers; the style it replaces is kept here in turn.">
      <ol className="earlier-styles">{look.earlierStyles.map((e, k) => <li key={`${e.at}-${k}`}>
        <span><b>{name(e.thing)}</b> · {when(e.at)}<br /><span className="scene-subtle">{tr('Before')}: {e.change}</span></span>
        <button type="button" className="quiet" disabled={run.jobs.length > 0} onClick={() => { if (confirm(tr('Put this style back? Every scene drawn with it changes.'))) void putBack(k); }}>{tr('Put back')}</button>
      </li>)}</ol>
      {error && <p className="error">{error}</p>}
    </Section>}
    {restyle && <RestyleDialog doc={doc} look={look} run={run} ask={restyle} onClose={() => setRestyle(null)} />}
    {explore && <ExploreDialog doc={doc} look={look} run={run} ask={explore} onClose={() => setExplore(null)} onPicked={onReplace} />}
  </div>;
}
