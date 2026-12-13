// Assets: the real-world pictures the video shows (logos, photos), from proposal to file, as a grid of pictures with
// what can be done to each as icons, and everything else about one in its details. A model proposes them from
// the script; the creator accepts or rejects each; a model finds a picture for every accepted one among free sources
// (and the web, with Claude) and keeps it in the project; a logo is finished as an SVG (redrawn by a model) or a PNG
// cut out of its background here. Ready assets are drawn in the 2D look with pic() (src/storyboard/assets.ts).
import { useEffect, useMemo, useRef, useState, type DragEvent, type ReactNode } from 'react';
import { Check, Code, Download, Folder, FolderPlus, ImagePlus, Loader2, MessageSquare, PenTool, Scissors, Search, Sparkles, Trash2, TriangleAlert, Undo2, Upload, X, type LucideIcon } from 'lucide-react';
import { tr } from '../i18n/index.ts';
import { chatInsert, onOpenAsset } from '../chat/context.ts';
import { Overlay, useModalFocus } from './LookPicker.tsx';
import { assetRef } from '../chat/refs.ts';
import { andSpend } from '../agents/spend.ts';
import { Tip } from './Sections.tsx';
import { EmptyState } from './Navigation.tsx';
import { assetsApi } from './api.ts';
import { cutOutBackground, type CutMode, type CutOut } from './asset-image.ts';
import { MAX_ASK_CHARS, MAX_ASSET_BYTES, needsFinish, type AssetChange, type AssetStatus } from './assets.ts';
import { EngineNote, store, useEngine, type EngineChoice } from './engine.tsx';
import { ASSET_FORMATS, ASSET_KINDS, MAX_ASSET_FOLDER_CHARS, pad2, type AssetCandidate, type AssetFile, type AssetFormat, type AssetKind, type StoryAsset, type StoryboardDoc } from './types.ts';

const KIND_LABEL: Record<AssetKind, string> = { logo: 'Logo', photo: 'Photo', icon: 'Icon', screenshot: 'Screenshot', illustration: 'Illustration', other: 'Other' };
const FORMAT_LABEL: Record<AssetFormat, string> = { svg: 'SVG or transparent PNG', png: 'PNG', jpg: 'Photo (JPEG)' };
/** The same, inside a sentence: "Wanted as …". */
const FORMAT_WANTED: Record<AssetFormat, string> = { svg: 'an SVG or a transparent PNG', png: 'a PNG', jpg: 'a photo' };
const SOURCE_LABEL: Record<AssetCandidate['source'], string> = { simpleicons: 'Simple Icons', wikipedia: 'Wikipedia', commons: 'Wikimedia Commons', openverse: 'Openverse', web: 'The web', generated: 'Generated on this Mac' };
const MIME_LABEL: Record<AssetFile['mime'], string> = { 'image/svg+xml': 'SVG', 'image/png': 'PNG', 'image/jpeg': 'JPEG', 'image/webp': 'WebP' };
const MIME_EXT: Record<AssetFile['mime'], string> = { 'image/svg+xml': 'svg', 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };
const BACKDROP_KEY = 'cs-motion.storyboard.asset-backdrop';
const FOLDER_KEY = 'cs-motion.storyboard.asset-folder';
/** What the creator can upload: the files pic() draws. */
const PICTURE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
const PICTURE_ACCEPT = 'image/png,image/jpeg,image/webp,image/svg+xml,.svg';
/** A tile dragged onto a folder. */
const DRAG_TYPE = 'application/x-studio-asset';
/** Which assets the grid shows: every one, the ones in no folder, or one folder's. */
type FolderView = { all: true } | { all?: false; folder: string | null };
const ALL: FolderView = { all: true };
/** An uploaded file's name as an asset's: "nyse_floor-1987.jpg" → "nyse floor 1987". */
const nameOf = (file: File) => file.name.replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'Picture';
const isPicture = (file: File) => PICTURE_TYPES.includes(file.type) || /\.svg$/i.test(file.name);

function howLabel(f: AssetFile): string {
  const by = f.engine ? ` ${tr('by')} ${f.engine}${f.model ? ` ${f.model}` : ''}` : '';
  return f.how === 'found' ? `${tr('Found')}${by}` : f.how === 'picked' ? tr('Chosen by you') : f.how === 'upload' ? tr('Uploaded')
    : f.how === 'transparent' ? tr('Cut out of its background') : f.how === 'generated' ? tr('Generated on this Mac') : `${tr('Redrawn as SVG')}${by}`;
}

/** Where a file came from, for the credits: its source, licence and author, and a link to its page. */
function Credit({ credit }: { credit: AssetFile['credit'] }) {
  if (!credit) return null;
  const text = [SOURCE_LABEL[credit.source], credit.license, credit.author].filter(Boolean).join(' · ');
  return <span className="asset-credit">{credit.page ? <a href={credit.page} target="_blank" rel="noreferrer">{text}</a> : text}</span>;
}

function Preview({ file, kind, alt }: { file?: AssetFile; kind: AssetKind; alt: string }) {
  return <div className="asset-preview">
    {file ? <img src={`/${file.src}`} alt={alt} loading="lazy" /> : <span className="asset-empty" aria-hidden="true">{KIND_LABEL[kind]}</span>}
  </div>;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="asset-field"><span className="field-label">{label}</span>{children}</label>;
}

/** An asset's words, kind and format, and the scenes it is meant for, changed by hand. */
function AssetEditor({ doc, asset, onSave, onCancel }: { doc: StoryboardDoc; asset: StoryAsset; onSave(change: NonNullable<AssetChange['change']>[string]): void; onCancel(): void }) {
  const [v, setV] = useState({ name: asset.name, kind: asset.kind, format: asset.format, subject: asset.subject ?? '', website: asset.website ?? '', description: asset.description, query: asset.query, scenes: asset.scenes, folder: asset.folder ?? '' });
  const set = <K extends keyof typeof v>(k: K) => (value: (typeof v)[K]) => setV(cur => ({ ...cur, [k]: value }));
  return <form className="asset-editor" onSubmit={e => { e.preventDefault(); onSave(v); }}>
    <div className="asset-editor-row">
      <Field label={tr('Name')}><input value={v.name} maxLength={80} required onChange={e => set('name')(e.target.value)} /></Field>
      <Field label={tr('Kind')}><select value={v.kind} onChange={e => set('kind')(e.target.value as AssetKind)}>{ASSET_KINDS.map(k => <option key={k} value={k}>{tr(KIND_LABEL[k])}</option>)}</select></Field>
      <Field label={tr('Wanted as')}><select value={v.format} onChange={e => set('format')(e.target.value as AssetFormat)}>{ASSET_FORMATS.map(f => <option key={f} value={f}>{tr(FORMAT_LABEL[f])}</option>)}</select></Field>
      <Field label={tr('Folder')}><select value={v.folder} onChange={e => set('folder')(e.target.value)}>
        <option value="">{tr('No folder')}</option>
        {(doc.assetFolders ?? []).map(f => <option key={f} value={f}>{f}</option>)}
      </select></Field>
    </div>
    <div className="asset-editor-row">
      <Field label={tr('Of (as its Wikipedia article is called)')}><input value={v.subject} maxLength={120} placeholder="Google DeepMind" onChange={e => set('subject')(e.target.value)} /></Field>
      <Field label={tr('Website')}><input value={v.website} maxLength={120} placeholder="deepmind.google" onChange={e => set('website')(e.target.value)} /></Field>
    </div>
    <Field label={tr('What it must show')}><textarea rows={2} maxLength={400} value={v.description} onChange={e => set('description')(e.target.value)} /></Field>
    <Field label={tr('Search for')}><input value={v.query} maxLength={160} onChange={e => set('query')(e.target.value)} /></Field>
    <fieldset className="asset-scene-picks">
      <legend className="field-label">{tr('Meant for scenes')}</legend>
      {doc.scenes.map((s, i) => <label key={s.id} className="chip" title={s.title}>
        <input type="checkbox" checked={v.scenes.includes(s.id)} onChange={e => set('scenes')(e.target.checked ? [...v.scenes, s.id] : v.scenes.filter(x => x !== s.id))} />
        {pad2(i + 1)} {s.short || s.title}
      </label>)}
    </fieldset>
    <div className="asset-actions">
      <button type="submit" className="go">{tr('Save')}</button>
      <button type="button" className="quiet" onClick={onCancel}>{tr('Cancel')}</button>
    </div>
  </form>;
}

interface AssetProps {
  doc: StoryboardDoc; asset: StoryAsset; choice: EngineChoice; working: boolean; jobRunning: boolean; busy: string;
  run(key: string, work: () => Promise<StoryboardDoc | void>): Promise<void>; onFind(ids: string[]): void; onVector(id: string): void; onGenerate(id: string): void;
}
/** What the details open on: the asset, its editor, or its picture cut out of its background. */
type DetailsMode = 'view' | 'edit' | 'cut';

const usable = (a: StoryAsset) => a.status === 'accepted' && !!a.file;
const raster = (a: StoryAsset) => !!a.file && a.file.mime !== 'image/svg+xml';
const vectorable = (a: StoryAsset) => raster(a) && (a.kind === 'logo' || a.kind === 'icon' || a.format === 'svg');
const picCall = (a: StoryAsset) => `pic(c, '${a.id}', x, y, w, h)`;
/** Saves a file of an asset to the computer as it is kept in the project: its current one named by the id pic() takes. */
function download(a: StoryAsset, f: AssetFile) {
  const link = document.createElement('a');
  link.href = `/${f.src}`;
  link.download = f === a.file ? `${a.id}.${MIME_EXT[f.mime]}` : f.src.split('/').pop()!;
  link.click();
}
const confirmRemove = (a: StoryAsset) => confirm(tr('Delete “{name}”{files}? You can’t undo this.', { name: a.name, files: a.file ? tr(' and its pictures') : '' }));

/** One icon of a tile, its words as its tooltip. */
function IconButton({ icon: Icon, label, onClick, disabled, tone }: { icon: LucideIcon; label: string; onClick(): void; disabled?: boolean; tone?: 'go' | 'danger' }) {
  return <button type="button" className={`asset-icon${tone ? ` ${tone}` : ''}`} title={label} aria-label={label} disabled={disabled} onClick={e => { e.stopPropagation(); onClick(); }}><Icon aria-hidden="true" /></button>;
}

/** An asset in the grid: its picture, which opens its details, and what can be done to it, as icons. */
function AssetTile({ doc, asset: a, choice, working, jobRunning, busy, run, onFind, onVector, onGenerate, onOpen }: AssetProps & { onOpen(id: string, mode: DetailsMode): void }) {
  const file = useRef<HTMLInputElement>(null);
  const [copied, setCopied] = useState(false);
  const locked = working || !!busy, finish = needsFinish(a);
  const change = (c: NonNullable<AssetChange['change']>[string]) => run(`change:${a.id}`, () => assetsApi.change(doc.id, { change: { [a.id]: c } }));
  const copy = async () => {
    try { await navigator.clipboard.writeText(picCall(a)); } catch { window.prompt(tr('Copy'), picCall(a)); }
    setCopied(true); setTimeout(() => setCopied(false), 1400);
  };
  const flag = a.status === 'accepted' && (a.note || finish)
    ? a.note ?? (finish === 'vector' ? tr('Wanted as a vector, and this is a picture: cut it out of its background, or redraw it as an SVG.') : tr('Wanted with a transparent background: cut it out of its background.'))
    : '';
  return <article id={`asset-${a.id}`} className={`asset-tile ${a.status}${working ? ' working' : ''}`} draggable={!locked}
    onDragStart={e => { e.dataTransfer.setData(DRAG_TYPE, a.id); e.dataTransfer.effectAllowed = 'move'; }}>
    <button type="button" className="asset-tile-open" title={a.name} aria-label={`${a.name}: ${tr('details')}`} onClick={() => onOpen(a.id, 'view')}>
      <Preview file={a.file} kind={a.kind} alt={a.name} />
      {working && <span className="asset-tile-mark working" title={tr('Working…')}><Loader2 className="spin" aria-hidden="true" /></span>}
      {!working && flag && <span className="asset-tile-mark flag" title={flag}><TriangleAlert aria-hidden="true" /></span>}
    </button>
    <div className="asset-tile-actions" role="toolbar" aria-label={a.name}>
      {a.status === 'proposed' && <>
        <IconButton icon={Check} label={tr('Accept')} tone="go" disabled={locked} onClick={() => change({ status: 'accepted' })} />
        <IconButton icon={X} label={tr('Reject')} disabled={locked} onClick={() => change({ status: 'rejected' })} />
      </>}
      {a.status === 'accepted' && <>
        {a.gen ? <IconButton icon={Sparkles} label={`${tr('Generate again')}: ${a.gen.prompt}`} disabled={locked || jobRunning} onClick={() => onGenerate(a.id)} />
          : <IconButton icon={Search} label={a.file || a.searched ? tr('Search again') : tr('Find a picture')} tone={a.file ? undefined : 'go'} disabled={locked || jobRunning || !choice.ready} onClick={() => onFind([a.id])} />}
        {raster(a) && <IconButton icon={Scissors} label={tr('Cut out background')} disabled={locked} onClick={() => onOpen(a.id, 'cut')} />}
        {vectorable(a) && <IconButton icon={PenTool} label={choice.vision ? tr('Redraw as SVG') : tr('Choose a model that can look at pictures')} disabled={locked || jobRunning || !choice.ready || !choice.vision} onClick={() => onVector(a.id)} />}
        <IconButton icon={Upload} label={tr('Upload…')} disabled={locked} onClick={() => file.current?.click()} />
        <input ref={file} type="file" hidden accept="image/png,image/jpeg,image/webp,image/svg+xml,.svg" onChange={e => {
          const f = e.target.files?.[0]; e.target.value = '';
          if (f) run(`upload:${a.id}`, () => assetsApi.upload(doc.id, a.id, f, 'upload'));
        }} />
      </>}
      {a.status === 'rejected' && <IconButton icon={Undo2} label={tr('Accept instead')} disabled={locked} onClick={() => change({ status: 'accepted' })} />}
      <IconButton icon={MessageSquare} label={`${tr('Ask in chat')}: ${assetRef(undefined, a.id)}`} onClick={() => chatInsert(assetRef(undefined, a.id))} />
      {a.file && <IconButton icon={Download} label={`${tr('Download')} ${a.id}.${MIME_EXT[a.file.mime]}`} onClick={() => download(a, a.file!)} />}
      {usable(a) && <IconButton icon={copied ? Check : Code} label={copied ? tr('Copied') : `${tr('Copy')} ${picCall(a)}`} onClick={() => void copy()} />}
      <IconButton icon={Trash2} label={tr('Delete asset')} tone="danger" disabled={locked} onClick={() => { if (confirmRemove(a)) run(`remove:${a.id}`, () => assetsApi.change(doc.id, { remove: [a.id] })); }} />
    </div>
  </article>;
}

/** Everything about an asset: its words, file and credit, scenes, editor, cut-out, the pictures found and its earlier files. */
function AssetDetails({ doc, asset: a, choice, working, jobRunning, busy, run, onFind, onVector, onGenerate, onScene, mode, dark, onClose }: AssetProps & { onScene?(index: number): void; mode: DetailsMode; dark: boolean; onClose(): void }) {
  const [editing, setEditing] = useState(mode === 'edit');
  const [cut, setCut] = useState<(CutOut & { mode: CutMode }) | null>(null);
  const [cutError, setCutError] = useState('');
  const file = useRef<HTMLInputElement>(null), box = useRef<HTMLDivElement>(null);
  useModalFocus(box);
  useEffect(() => () => { if (cut) URL.revokeObjectURL(cut.url); }, [cut]);
  const change = (c: NonNullable<AssetChange['change']>[string]) => run(`change:${a.id}`, () => assetsApi.change(doc.id, { change: { [a.id]: c } }));
  const scenes = a.scenes.map(id => doc.scenes.findIndex(s => s.id === id)).filter(i => i >= 0).sort((x, y) => x - y);
  const finish = needsFinish(a);
  const others = (a.candidates ?? []).filter(c => !(a.file?.credit && c.title === a.file.credit.title && c.source === a.file.credit.source));
  const locked = working || !!busy;

  const tryCut = async (how: CutMode) => {
    if (!a.file) return;
    setCutError('');
    try { const made = await cutOutBackground(a.file.src, how); setCut(old => { if (old) URL.revokeObjectURL(old.url); return { ...made, mode: how }; }); }
    catch (e) { setCutError((e as Error).message); }
  };
  // Opened from the tile's scissors: the cut-out is made straight away, to keep or discard.
  useEffect(() => { if (mode === 'cut') void tryCut('around'); }, []);

  return <div className="look-modal" role="dialog" aria-modal="true" aria-labelledby={`asset-${a.id}-h`} tabIndex={-1} ref={box}
    onClick={e => { if (e.target === e.currentTarget) onClose(); }} onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } }}>
    <div className={`look-modal-box asset-modal ${a.status}${working ? ' working' : ''}${dark ? ' dark-backdrop' : ''}`}>
      <div className="look-modal-head asset-head">
        <h3 id={`asset-${a.id}-h`}>{a.name}</h3>
        <span className="badge">{tr(KIND_LABEL[a.kind])}</span>
        {a.status !== 'accepted' && <span className="badge">{tr(a.status === 'proposed' ? 'Proposed' : 'Rejected')}</span>}
        {a.by === 'creator' && <span className="badge new">{tr('Added by you')}</span>}
        {a.folder && <span className="badge" title={tr('Folder')}><Folder aria-hidden="true" className="badge-icon" />{a.folder}</span>}
        {working && <span className="badge solid">{tr('Working…')}</span>}
        <button type="button" className="quiet" onClick={onClose}>{tr('Close')}</button>
      </div>
      <div className="asset-modal-body">
        <div className="asset-modal-pictures">
          <Preview file={a.file} kind={a.kind} alt={a.name} />
          {cut && <div className="asset-preview asset-cut" aria-live="polite"><img src={cut.url} alt={tr('{name}, cut out of its background', { name: a.name })} /></div>}
        </div>
        <div className="asset-body">
          <p className="asset-refs">
            {usable(a) && <span className="asset-use mono" title={tr('How the 2D drawings show it')}>{picCall(a)}</span>}
            <button type="button" className="asset-chat" onClick={() => { chatInsert(assetRef(undefined, a.id)); onClose(); }} title={`${tr('Point the chat at this asset')}: ${assetRef(undefined, a.id)}`}>
              <MessageSquare aria-hidden="true" />{tr('Ask in chat')}
            </button>
            {a.file && <button type="button" className="asset-chat" onClick={() => download(a, a.file!)} title={`${tr('Download')} ${a.id}.${MIME_EXT[a.file.mime]}`}>
              <Download aria-hidden="true" />{tr('Download')}
            </button>}
          </p>
          {editing
            ? <AssetEditor doc={doc} asset={a} onCancel={() => setEditing(false)} onSave={c => { setEditing(false); change(c); }} />
            : <>
              <p className="asset-desc">{a.description}</p>
              {a.why && <p className="hint">{a.why}</p>}
              <p className="hint">{tr('Wanted as')} {tr(FORMAT_WANTED[a.format])}{a.subject ? ` · ${tr('of')} ${a.subject}` : ''}{a.website ? ` · ${a.website}` : ''} · {tr('search')} “{a.query}”</p>
              {!!scenes.length && <p className="asset-scenes">{scenes.map(i => onScene
                ? <button key={i} type="button" className="chip" title={doc.scenes[i].title} onClick={() => { onClose(); onScene(i); }}>{tr('SC')} {pad2(i + 1)}</button>
                : <span key={i} className="chip" title={doc.scenes[i].title}>{tr('SC')} {pad2(i + 1)}</span>)}</p>}
            </>}
          {a.file && !cut && <p className="hint asset-file">
            {MIME_LABEL[a.file.mime]} · {Math.round(a.file.width)} × {Math.round(a.file.height)} · {howLabel(a.file)}{andSpend(a.file.cost)} <Credit credit={a.file.credit} />
            {a.file.note && <span className="asset-why">“{a.file.note}”</span>}
          </p>}
          {finish && !cut && a.status === 'accepted' && <p className="asset-note">{finish === 'vector'
            ? tr('Wanted as a vector, and this is a picture: cut it out of its background, or redraw it as an SVG.')
            : tr('Wanted with a transparent background: cut it out of its background.')}</p>}
          {a.note && !working && <p className="asset-note" role="status">{a.note}</p>}
          {cutError && <p className="error" role="alert">{cutError}</p>}

          {cut ? <div className="asset-actions">
            <span className="hint">{cut.already ? tr('It was transparent already: trimmed to the logo.') : tr('Cut out, {w} × {h}. Keep it?', { w: cut.width, h: cut.height })}</span>
            <button type="button" className="go" disabled={!!busy} onClick={() => run(`cut:${a.id}`, async () => { const d = await assetsApi.upload(doc.id, a.id, cut.blob, 'transparent'); setCut(null); return d; })}>{tr('Keep the cut-out')}</button>
            {!cut.already && <button type="button" className="quiet" onClick={() => tryCut(cut.mode === 'around' ? 'everywhere' : 'around')}>
              {cut.mode === 'around' ? tr('Clear that colour everywhere') : tr('Clear only around the logo')}</button>}
            <button type="button" className="quiet" onClick={() => setCut(null)}>{tr('Discard')}</button>
          </div> : !editing && <div className="asset-actions">
            {a.status === 'proposed' && <>
              <button type="button" className="go" disabled={locked} onClick={() => change({ status: 'accepted' })}>{tr('Accept')}</button>
              <button type="button" className="quiet" disabled={locked} onClick={() => change({ status: 'rejected' })}>{tr('Reject')}</button>
            </>}
            {a.status === 'accepted' && <>
              {a.gen ? <button type="button" className="quiet" disabled={locked || jobRunning} title={a.gen.prompt} onClick={() => onGenerate(a.id)}>{tr('Generate again')}</button>
                : <button type="button" className={a.file ? 'quiet' : 'go'} disabled={locked || jobRunning || !choice.ready} onClick={() => onFind([a.id])}>{a.file || a.searched ? tr('Search again') : tr('Find a picture')}</button>}
              {raster(a) && <button type="button" className="quiet" disabled={locked} onClick={() => tryCut('around')}>{tr('Cut out background')}</button>}
              {vectorable(a) && <button type="button" className="quiet" disabled={locked || jobRunning || !choice.ready || !choice.vision}
                title={choice.vision ? tr('A model traces the picture as an SVG; the picture stays among the earlier files') : tr('Choose a model that can look at pictures')} onClick={() => onVector(a.id)}>{tr('Redraw as SVG')}</button>}
              <button type="button" className="quiet" disabled={locked} onClick={() => file.current?.click()}>{tr('Upload…')}</button>
              <input ref={file} type="file" hidden accept="image/png,image/jpeg,image/webp,image/svg+xml,.svg" onChange={e => {
                const f = e.target.files?.[0]; e.target.value = '';
                if (f) run(`upload:${a.id}`, () => assetsApi.upload(doc.id, a.id, f, 'upload'));
              }} />
            </>}
            {a.status === 'rejected' && <button type="button" className="quiet" disabled={locked} onClick={() => change({ status: 'accepted' })}>{tr('Accept instead')}</button>}
            <button type="button" className="quiet" disabled={locked} onClick={() => setEditing(true)}>{tr('Edit')}</button>
            <button type="button" className="quiet danger" disabled={locked} onClick={() => { if (confirmRemove(a)) { onClose(); run(`remove:${a.id}`, () => assetsApi.change(doc.id, { remove: [a.id] })); } }}>{tr('Delete asset')}</button>
          </div>}

          {a.status === 'accepted' && !!others.length && !cut && <details className="asset-candidates" open={!a.file}>
            <summary>{a.gen ? tr('{n} other generated pictures', { n: others.length }) : a.file ? tr('{n} other pictures found', { n: others.length }) : tr('{n} pictures found: pick one', { n: others.length })}</summary>
            <div className="asset-candidate-grid">{others.map(c => <figure key={c.id} className="asset-candidate">
              <div className="asset-preview"><img src={c.preview ?? c.url} alt={c.title} loading="lazy" referrerPolicy="no-referrer" /></div>
              <figcaption>
                <span className="asset-candidate-title" title={c.title}>{c.title}</span>
                <span className="hint">{SOURCE_LABEL[c.source]}{c.mime ? ` · ${MIME_LABEL[c.mime as AssetFile['mime']] ?? c.mime}` : ''}{c.width && c.height ? ` · ${c.width} × ${c.height}` : ''}</span>
                {c.license && <span className="hint">{c.page ? <a href={c.page} target="_blank" rel="noreferrer">{c.license}</a> : c.license}</span>}
                <button type="button" className="quiet" disabled={locked} onClick={() => run(`pick:${a.id}`, () => assetsApi.pick(doc.id, a.id, c.id))}>{busy === `pick:${a.id}` ? tr('Downloading…') : tr('Use this')}</button>
              </figcaption>
            </figure>)}</div>
          </details>}

          {!!a.earlier?.length && !cut && <details className="asset-candidates">
            <summary>{tr('{n} earlier files', { n: a.earlier.length })}</summary>
            <div className="asset-candidate-grid">{a.earlier.map(f => <figure key={f.src} className="asset-candidate">
              <div className="asset-preview"><img src={`/${f.src}`} alt={tr('An earlier file of {name}', { name: a.name })} loading="lazy" /></div>
              <figcaption>
                <span className="hint">{MIME_LABEL[f.mime]} · {howLabel(f)}</span>
                <button type="button" className="quiet" disabled={locked} onClick={() => run(`use:${a.id}`, () => assetsApi.use(doc.id, a.id, f.src))}>{tr('Use again')}</button>
                <button type="button" className="quiet" onClick={() => download(a, f)}>{tr('Download')}</button>
              </figcaption>
            </figure>)}</div>
          </details>}
        </div>
      </div>
    </div>
  </div>;
}

/**
 * The folders the assets are sorted into, as one row over the grid: every asset, the unsorted ones, each folder (a
 * tile dropped on one moves there; double-click renames it), a new folder typed in place, and the upload button, whose
 * pictures land in the folder shown. The row keeps its height whatever is going on: progress sits in its own slot.
 */
function FolderBar({ doc, view, counts, busy, progress, onView, onFolders, onMove, onUpload }: {
  doc: StoryboardDoc; view: FolderView; counts: { all: number; none: number; by: Map<string, number> }; busy: boolean; progress: string;
  onView(v: FolderView): void; onFolders(f: NonNullable<AssetChange['folders']>): Promise<boolean>; onMove(id: string, folder: string | null): void; onUpload(files: File[]): void;
}) {
  const folders = doc.assetFolders ?? [];
  const [naming, setNaming] = useState<{ from: string | null; value: string } | null>(null);
  const [over, setOver] = useState<string | null | undefined>(undefined);
  const file = useRef<HTMLInputElement>(null);
  const finish = async () => {
    if (!naming) return;
    const value = naming.value.trim(), from = naming.from;
    setNaming(null);
    if (!value || value === from) return;
    if (from === null ? await onFolders({ add: [value] }) : await onFolders({ rename: [{ from, to: value }] })) onView({ folder: value });
  };
  const input = <input className="asset-folder-input" autoFocus value={naming?.value ?? ''} maxLength={MAX_ASSET_FOLDER_CHARS} aria-label={tr('Folder name')}
    onChange={e => setNaming(n => n && { ...n, value: e.target.value })} onBlur={() => void finish()}
    onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); void finish(); } if (e.key === 'Escape') { e.stopPropagation(); setNaming(null); } }} />;
  /** A folder (or no folder) a tile can be dropped on. */
  const drop = (target: string | null) => ({
    onDragOver: (e: DragEvent) => { if (e.dataTransfer.types.includes(DRAG_TYPE)) { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; setOver(target); } },
    onDragLeave: () => setOver(o => o === target ? undefined : o),
    onDrop: (e: DragEvent) => { const id = e.dataTransfer.getData(DRAG_TYPE); setOver(undefined); if (id) { e.preventDefault(); e.stopPropagation(); onMove(id, target); } },
  });
  const chip = (key: string, label: ReactNode, n: number, on: boolean, pick: FolderView, extra?: { target: string | null; title?: string; onDoubleClick?(): void; remove?(): void }) =>
    <div key={key} className={`asset-folder${on ? ' on' : ''}${extra && over === extra.target ? ' over' : ''}`} {...(extra && drop(extra.target))}>
      <button type="button" className="asset-folder-pick" title={extra?.title} aria-pressed={on} onClick={() => onView(pick)} onDoubleClick={extra?.onDoubleClick}>
        {label}<span className="asset-folder-n">{n}</span>
      </button>
      {extra?.remove && <button type="button" className="asset-folder-x" title={tr('Remove folder (its assets stay, unsorted)')} aria-label={tr('Remove folder')} disabled={busy} onClick={extra.remove}><X aria-hidden="true" /></button>}
    </div>;
  return <div className="asset-folders" role="toolbar" aria-label={tr('Folders')}>
    <div className="asset-folder-list">
      {chip('all', tr('All'), counts.all, !!view.all, ALL)}
      {chip('none', tr('Unsorted'), counts.none, !view.all && view.folder === null, { folder: null }, { target: null, title: tr('Assets in no folder; drop one here to take it out of its folder') })}
      {folders.map(f => naming?.from === f
        ? <div key={f} className="asset-folder on">{input}</div>
        : chip(f, <><Folder aria-hidden="true" />{f}</>, counts.by.get(f) ?? 0, !view.all && view.folder === f, { folder: f }, {
          target: f, title: tr('Double-click to rename; drop an asset here to move it in'), onDoubleClick: () => setNaming({ from: f, value: f }),
          remove: () => { if (confirm(tr('Remove the folder “{f}”? Its assets stay, unsorted.', { f }))) void onFolders({ remove: [f] }).then(ok => { if (ok && !view.all && view.folder === f) onView(ALL); }); },
        }))}
      {naming?.from === null
        ? <div className="asset-folder on">{input}</div>
        : <button type="button" className="asset-icon" title={tr('New folder')} aria-label={tr('New folder')} disabled={busy} onClick={() => setNaming({ from: null, value: '' })}><FolderPlus aria-hidden="true" /></button>}
    </div>
    <span className="asset-folders-progress hint" role="status">{progress}</span>
    <button type="button" className="go asset-upload" disabled={busy} onClick={() => file.current?.click()}
      title={view.all || view.folder === null ? tr('Upload pictures: each becomes an asset, ready for pic()') : tr('Upload pictures into “{f}”: each becomes an asset, ready for pic()', { f: view.folder })}>
      <ImagePlus aria-hidden="true" />{tr('Upload pictures')}
    </button>
    <input ref={file} type="file" hidden multiple accept={PICTURE_ACCEPT} onChange={e => { const list = [...(e.target.files ?? [])]; e.target.value = ''; if (list.length) onUpload(list); }} />
  </div>;
}

/** An asset the creator adds by hand: accepted as soon as it is added. */
function AddAsset({ busy, onAdd }: { busy: boolean; onAdd(add: NonNullable<AssetChange['add']>): Promise<boolean> }) {
  const empty = { name: '', kind: 'logo' as AssetKind, description: '', query: '' };
  const [v, setV] = useState(empty);
  return <details className="assets-section assets-add">
    <summary className="field-label">{tr('Add an asset by hand')}</summary>
    <form className="asset-editor" onSubmit={async e => { e.preventDefault(); if (await onAdd({ ...v, query: v.query.trim() || v.name })) setV(empty); }}>
      <div className="asset-editor-row">
        <Field label={tr('Name')}><input value={v.name} maxLength={80} required placeholder="Nvidia logo" onChange={e => setV({ ...v, name: e.target.value })} /></Field>
        <Field label={tr('Kind')}><select value={v.kind} onChange={e => setV({ ...v, kind: e.target.value as AssetKind })}>{ASSET_KINDS.map(k => <option key={k} value={k}>{tr(KIND_LABEL[k])}</option>)}</select></Field>
      </div>
      <Field label={tr('What it must show')}><input value={v.description} maxLength={400} placeholder={tr('The current logo: the eye mark beside the wordmark')} onChange={e => setV({ ...v, description: e.target.value })} /></Field>
      <Field label={tr('Search for')}><input value={v.query} maxLength={160} placeholder={tr('Left empty: its name')} onChange={e => setV({ ...v, query: e.target.value })} /></Field>
      <div className="asset-actions"><button type="submit" className="go" disabled={busy || !v.name.trim()}>{tr('Add')}</button></div>
    </form>
  </details>;
}

export default function AssetsPanel({ doc, onRefresh, onDoc, onScene }: { doc: StoryboardDoc; onRefresh(): void; onDoc(doc: StoryboardDoc): void; onScene?(index: number): void }) {
  const choice = useEngine({ tools: false });
  const [ask, setAsk] = useState('');
  const [web, setWeb] = useState(false);
  const [dark, setDark] = useState(() => store.get(BACKDROP_KEY, false));
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<AssetStatus>({ job: null, last: null });
  const [progress, setProgress] = useState('');
  const [dropping, setDropping] = useState(false);
  const [view, setView] = useState<FolderView>(() => store.get<FolderView>(`${FOLDER_KEY}.${doc.id}`, ALL));
  const seen = useRef(-1);
  useEffect(() => store.set(BACKDROP_KEY, dark), [dark]);
  useEffect(() => store.set(`${FOLDER_KEY}.${doc.id}`, view), [view, doc.id]);
  // A folder removed or renamed elsewhere (the chat, another window): show every asset instead.
  const viewGone = !view.all && view.folder !== null && !(doc.assetFolders ?? []).includes(view.folder);
  useEffect(() => { if (viewGone) setView(ALL); }, [viewGone]);

  // Follow a search or redraw: refresh the storyboard as each asset is done, and once it ends.
  useEffect(() => {
    let alive = true, timer = 0;
    const poll = async () => {
      try {
        const next = await assetsApi.status(doc.id);
        if (!alive) return;
        const mark = (next.job ? next.job.done.length + next.job.failed.length : 0) + (next.last?.finished ?? 0);
        if (seen.current >= 0 && mark !== seen.current) onRefresh();
        seen.current = mark;
        setStatus(next);
        timer = window.setTimeout(poll, next.job ? 1500 : 10000);
      } catch { if (alive) timer = window.setTimeout(poll, 5000); }
    };
    poll();
    return () => { alive = false; clearTimeout(timer); };
  }, [doc.id, status.job?.id]);

  const all = doc.assets ?? [];
  const counts = useMemo(() => {
    const by = new Map<string, number>();
    for (const a of all) if (a.folder) by.set(a.folder, (by.get(a.folder) ?? 0) + 1);
    return { all: all.length, none: all.filter(a => !a.folder).length, by };
  }, [all]);
  const shown = useMemo(() => view.all || viewGone ? all : all.filter(a => (a.folder ?? null) === view.folder), [all, view, viewGone]);
  const groups = useMemo(() => ({
    proposed: shown.filter(a => a.status === 'proposed'),
    accepted: shown.filter(a => a.status === 'accepted'),
    rejected: shown.filter(a => a.status === 'rejected'),
  }), [shown]);
  const accepted = all.filter(a => a.status === 'accepted');
  const toFind = accepted.filter(a => !a.file);
  const ready = accepted.filter(a => a.file);
  const job = status.job, last = status.last;
  const working = new Set(job?.working ?? []);
  const engine = { engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }) };

  const run = async (key: string, work: () => Promise<StoryboardDoc | void>) => {
    setBusy(key); setError(''); setMessage('');
    try { const d = await work(); if (d) onDoc(d); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(''); }
  };
  const propose = () => run('propose', async () => {
    const r = await assetsApi.propose(doc.id, { ...engine, ...(ask.trim() && { ask: ask.trim() }) });
    setMessage(r.added ? tr('{n} assets proposed{spend}. Accept the ones the video needs.', { n: r.added, spend: andSpend(r.cost) }) : tr('Nothing new to propose: every asset the script needs is listed.'));
    return r.doc;
  });
  const find = (ids?: string[]) => run('find', async () => {
    const started = await assetsApi.find(doc.id, { ...engine, vision: choice.vision, web: web && choice.engine === 'claude', ...(ids && { assets: ids }) });
    setStatus(s => ({ ...s, job: started }));
  });
  const vector = (id: string) => run('vector', async () => { const started = await assetsApi.vector(doc.id, { ...engine, asset: id }); setStatus(s => ({ ...s, job: started })); });
  // A generated asset made again from how it was made, new seeds.
  const generate = (id: string) => run('generate', async () => {
    const g = all.find(a => a.id === id)?.gen; if (!g) return;
    const started = await assetsApi.generate(doc.id, { asset: id, kind: g.kind, prompt: g.prompt, size: g.size, cut: g.cut, n: Math.max(1, g.seeds.length) });
    setStatus(s => ({ ...s, job: started }));
  });
  const setAll = (list: StoryAsset[], status: StoryAsset['status']) => run('all', () => assetsApi.change(doc.id, { change: Object.fromEntries(list.map(a => [a.id, { status }])) }));
  const into = view.all || viewGone ? undefined : view.folder ?? undefined;
  const add = async (a: NonNullable<AssetChange['add']>) => { let ok = false; await run('add', async () => { const d = await assetsApi.change(doc.id, { add: { ...a, ...(into && { folder: into }) } }); ok = true; return d; }); return ok; };
  const changeFolders = async (folders: NonNullable<AssetChange['folders']>) => { let ok = false; await run('folders', async () => { const d = await assetsApi.change(doc.id, { folders }); ok = true; return d; }); return ok; };
  const move = (id: string, folder: string | null) => {
    if ((all.find(a => a.id === id)?.folder ?? null) === folder) return;
    void run(`move:${id}`, () => assetsApi.change(doc.id, { change: { [id]: { folder: folder ?? '' } } }));
  };
  /**
   * The creator's own pictures, each made an accepted asset named after its file, in the folder shown, one after
   * another: a photo is kept as it is, an SVG as a vector. One that fails is taken out again and said so.
   */
  const uploadMany = (files: File[]) => run('upload-many', async () => {
    const pictures = files.filter(isPicture), big = pictures.filter(f => f.size > MAX_ASSET_BYTES), list = pictures.filter(f => f.size <= MAX_ASSET_BYTES);
    const failed: string[] = [
      ...files.filter(f => !isPicture(f)).map(f => tr('{f}: not a PNG, JPEG, WebP or SVG', { f: f.name })),
      ...big.map(f => tr('{f}: larger than {mb} MB', { f: f.name, mb: MAX_ASSET_BYTES / 1e6 })),
    ];
    let last: StoryboardDoc | undefined, kept = 0;
    try {
      for (const [i, f] of list.entries()) {
        setProgress(tr('Uploading {i} of {n}…', { i: i + 1, n: list.length }));
        const svg = f.type === 'image/svg+xml' || /\.svg$/i.test(f.name), name = nameOf(f);
        const before = new Set((last ?? doc).assets?.map(a => a.id));
        const made = await assetsApi.change(doc.id, { add: { name, kind: svg ? 'illustration' : 'photo', format: svg ? 'svg' : 'jpg', description: name, query: name, ...(into && { folder: into }) } });
        const id = made.assets?.find(a => !before.has(a.id))?.id;
        last = made;
        if (!id) { failed.push(f.name); continue; }
        try { last = await assetsApi.upload(doc.id, id, f, 'upload'); kept++; onDoc(last); }
        catch (e) { failed.push(`${f.name}: ${(e as Error).message}`); last = await assetsApi.change(doc.id, { remove: [id] }).catch(() => last); }
      }
    } finally { setProgress(''); }
    if (kept) setMessage(tr('{n} pictures uploaded{where}: each is ready for pic().', { n: kept, where: into ? tr(' into “{f}”', { f: into }) : '' }));
    if (failed.length) setError(`${tr('Not uploaded:')} ${failed.join(' · ')}`);
    return last;
  });

  // The asset whose details are open, and what they opened on; a followed chat reference opens one too.
  const [open, setOpen] = useState<{ id: string; mode: DetailsMode } | null>(null);
  useEffect(() => onOpenAsset(id => setOpen({ id, mode: 'view' })), []);
  const opened = open ? all.find(a => a.id === open.id) : undefined;
  const props = (a: StoryAsset) => ({ doc, asset: a, choice, working: working.has(a.id), jobRunning: !!job, busy, run, onFind: (ids: string[]) => find(ids), onVector: vector, onGenerate: generate });
  const card = (a: StoryAsset) => <AssetTile key={a.id} {...props(a)} onOpen={(id, mode) => setOpen({ id, mode })} />;

  // Pictures dragged in from the computer, anywhere on the panel, are uploaded into the folder shown.
  const fromComputer = (e: DragEvent) => e.dataTransfer.types.includes('Files') && !e.dataTransfer.types.includes(DRAG_TYPE);
  return <section className={`assets-panel${dark ? ' dark-backdrop' : ''}${dropping ? ' dropping' : ''}`} aria-labelledby="assets-h"
    onDragOver={e => { if (fromComputer(e) && !busy) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; setDropping(true); } }}
    onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDropping(false); }}
    onDrop={e => { if (!fromComputer(e)) return; e.preventDefault(); setDropping(false); const list = [...e.dataTransfer.files]; if (list.length && !busy) uploadMany(list); }}>
    <h2 className="visually-hidden" id="assets-h">{tr('Assets')}</h2>
    <div className="assets-top">
      <div className="tag-card assets-step">
        <div className="field-label"><span className="assets-n">1</span><Tip label={tr('Propose from the script')} tip={tr('A model reads every scene\'s narration and visuals and lists the logos, photos and pictures the video needs.')} /></div>
        <input value={ask} maxLength={MAX_ASK_CHARS} onChange={e => setAsk(e.target.value)} aria-label={tr('What to look for')}
          placeholder={tr('Optional: what to look for, e.g. only the labs\' logos; also the founders\' faces')} />
        <EngineNote choice={choice} />
        <div className="asset-actions">
          <button type="button" className="go" disabled={!!busy || !choice.ready} onClick={propose}>{busy === 'propose' ? tr('Reading the script…') : all.length ? tr('Propose more') : tr('Propose assets')}</button>
        </div>
      </div>
      <div className="tag-card assets-step">
        <div className="field-label"><span className="assets-n">2</span><Tip label={tr('Find the pictures')} tip={`${tr('Searched in')} Simple Icons, Wikipedia, Wikimedia Commons ${tr('and')} Openverse.${choice.vision ? '' : ` ${tr('This model cannot look at pictures: the likeliest by source and format is kept. Choose Claude, Codex or Gemini to have a model choose.')}`}`} /></div>
        <p className="hint">{accepted.length
          ? tr('{a} accepted · {r} with a picture · {f} to find', { a: accepted.length, r: ready.length, f: toFind.length })
          : tr('Accept the assets the video needs first.')}</p>
        <label className="asset-check"><input type="checkbox" checked={web && choice.engine === 'claude'} disabled={choice.engine !== 'claude'} onChange={e => setWeb(e.target.checked)} />
          {tr('Also search the web (Claude only, slower)')}</label>
        <div className="asset-actions">
          {job ? <>
            <span role="status">{job.kind === 'vector' ? tr('Redrawing as SVG…') : job.kind === 'generate' ? tr('Generating pictures on this Mac…') : tr('Finding pictures: {d} of {n}', { d: job.done.length + job.failed.length, n: job.assets.length })}{andSpend(job.cost)}</span>
            <button type="button" className="go stop" onClick={() => assetsApi.cancel(doc.id)}>{tr('Stop')}</button>
          </> : <button type="button" className="go" disabled={!!busy || !toFind.length || !choice.ready} onClick={() => find()}>
            {toFind.length ? tr('Find pictures for {n}', { n: toFind.length }) : tr('Every accepted asset has a picture')}</button>}
        </div>
        {!job && last && <p className={last.ok ? 'hint' : 'error'} role="status">
          {last.error ? `${tr('The last run ended:')} ${last.error}` : last.kind === 'vector' ? tr('Redrawn as an SVG.') : last.kind === 'generate' ? tr('Generated: the other pictures are in its details.') : tr('{k} found, {m} with nothing right', { k: last.kept, m: last.missed })}{andSpend(last.cost)}
        </p>}
        {!!job?.failed.length && <ul className="asset-failures">{job.failed.map(f => <li key={f.asset}><b>{f.asset}</b>: {f.error}</li>)}</ul>}
      </div>
      <div className="tag-card assets-step">
        <div className="field-label"><span className="assets-n">3</span><Tip label={tr('Finish and use')} tip={tr('A logo is kept as an SVG, or a PNG with a transparent background: open an asset to cut it out of its background or have a model redraw it as an SVG. Photos stay as they are. Every scene and thumbnail made from now on is told which assets are ready.')} /></div>
        <p className="hint">{tr('{r} of {a} accepted assets ready to use', { r: ready.length, a: accepted.length })}</p>
        <label className="asset-check"><input type="checkbox" checked={dark} onChange={e => setDark(e.target.checked)} />{tr('Show pictures on a dark backdrop')}</label>
      </div>
    </div>

    <FolderBar doc={doc} view={viewGone ? ALL : view} counts={counts} busy={!!busy} progress={progress} onView={setView} onFolders={changeFolders} onMove={move} onUpload={uploadMany} />

    {error && <p className="error" role="alert">{error}</p>}
    {message && <p className="hint" role="status">{message}</p>}

    {!all.length && <EmptyState icon={<ImagePlus />} title={tr('No assets yet')}>{tr('Propose them from the script, upload your own pictures (or drop them anywhere on this page), or add one by hand below.')}</EmptyState>}
    {!!all.length && !shown.length && <div className="tag-empty"><p>{view.all || view.folder === null ? tr('Every asset is in a folder.') : tr('“{f}” is empty.', { f: view.folder })}</p>
      <span>{tr('Upload pictures into it, or drag assets onto its name.')}</span></div>}

    {!!groups.proposed.length && <section className="assets-section">
      <div className="assets-section-head">
        <div className="field-label">{tr('Proposed')}<span>{tr('{n} waiting for you to accept or reject', { n: groups.proposed.length })}</span></div>
        <button type="button" className="quiet" disabled={!!busy} onClick={() => setAll(groups.proposed, 'accepted')}>{tr('Accept all {n}', { n: groups.proposed.length })}</button>
        <button type="button" className="quiet" disabled={!!busy} onClick={() => setAll(groups.proposed, 'rejected')}>{tr('Reject all')}</button>
      </div>
      <div className="asset-grid">{groups.proposed.map(card)}</div>
    </section>}

    {!!groups.accepted.length && <section className="assets-section">
      <div className="assets-section-head"><div className="field-label">{tr('Accepted')}<span>{tr('{r} of {n} ready', { r: groups.accepted.filter(a => a.file).length, n: groups.accepted.length })}</span></div></div>
      <div className="asset-grid">{groups.accepted.map(card)}</div>
    </section>}

    {!!groups.rejected.length && <details className="assets-section">
      <summary className="field-label">{tr('Rejected')}<span>{tr('{n}, not proposed again', { n: groups.rejected.length })}</span></summary>
      <div className="asset-grid">{groups.rejected.map(card)}</div>
    </details>}

    <AddAsset busy={!!busy} onAdd={add} />
    {opened && open && <Overlay><AssetDetails key={opened.id} {...props(opened)} onScene={onScene} mode={open.mode} dark={dark} onClose={() => setOpen(null)} /></Overlay>}
  </section>;
}
