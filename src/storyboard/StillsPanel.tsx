import { lang, tr } from '../i18n/index.ts';
// The sketch as stills: one picture per beat, drawn by the chat in the board's look (set_stills) to read the flow of
// the video before anything is animated, with the versions of them kept. The other way to sketch is the animated mock.
import { useState } from 'react';
import { stillsApi } from './api.ts';
import { chatInsert } from '../chat/context.ts';
import { contentHash } from './content-hash.ts';
import { pad2, type StillFrame, type StillsVersion, type StoryboardDoc, type StoryScene } from './types.ts';
import { shownVersion, stillsCount } from './stills-versions.ts';

/** The still showing `local` seconds into a scene: the last one whose beat has come, else the first. */
export function stillAt(doc: StoryboardDoc, scene: StoryScene, local: number): StillFrame | undefined {
  const frames = doc.stills?.scenes[scene.id]?.frames ?? [];
  return frames.filter(f => f.t <= local + 0.05).at(-1) ?? frames[0];
}

const staleStill = (doc: StoryboardDoc, s: StoryScene) => { const k = doc.stills?.scenes[s.id]; return !!k && k.hash !== contentHash(s); };

export function stillsSceneStatuses(doc: StoryboardDoc) {
  return doc.scenes.map(scene => {
    const has = !!doc.stills?.scenes[scene.id]?.frames.length, stale = staleStill(doc, scene);
    const state = stale ? 'Needs update' : has ? 'Ready' : 'No stills';
    return { label: state, tone: stale ? 'warning' : has ? 'ready' : 'muted', detail: state };
  });
}

interface Props { scope: 'sequence' | 'scene'; doc: StoryboardDoc; index: number }

export default function StillsPanel({ scope, doc, index }: Props) {
  const scene = doc.scenes[index];
  const [error, setError] = useState('');
  const drawn = doc.scenes.filter(s => doc.stills?.scenes[s.id]?.frames.length).length;
  return (
    <div className="sketch-controls">
      {scope === 'sequence' && <>
        <div className="sketch-summary">
          <span className="badge" title={tr('Stills explore ideas from the plan before anything is animated: the chat draws each beat of a scene in the look, and the scene\'s drawing can be that code as it is.')}>{drawn} {tr('of')} {doc.scenes.length} {tr('drawn as stills')}</span>
          <span className="hint">{doc.stills ? new Date(doc.stills.at).toLocaleString(lang, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : tr('Not drawn yet')}</span>
        </div>
      </>}
      {error && <p className="error">{error}</p>}
      {scope === 'scene' && <SceneStills doc={doc} scene={scene} index={index} onError={setError} />}
      {scope === 'sequence' && <StillsVersions doc={doc} busy={false} />}
    </div>
  );
}

/**
 * Versions of the stills: the set shown now saved before trying another, to go back to. Each keeps copies of its
 * pictures; showing one again saves what was shown first, unless it is saved already.
 */
function StillsVersions({ doc, busy }: { doc: StoryboardDoc; busy: boolean }) {
  const versions = doc.stillsVersions ?? [], now = stillsCount(doc.stills), shown = shownVersion(doc.stills, versions);
  const [name, setName] = useState(''), [working, setWorking] = useState(''), [error, setError] = useState(''), [said, setSaid] = useState('');
  const act = async (key: string, work: () => Promise<string | void>) => {
    setWorking(key); setError(''); setSaid('');
    try { const done = await work(); if (done) setSaid(done); } catch (e) { setError((e as Error).message); } finally { setWorking(''); }
  };
  const first = (v: StillsVersion) => { const s = doc.scenes.map(x => v.stills.scenes[x.id]).find(x => x?.frames.length); return s?.frames[0]?.file; };
  const when = (at: number) => new Date(at).toLocaleString(lang, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  const locked = busy || !!working;
  return <div className="stills-versions">
    <div className="field-label"><span>{tr('Versions')}</span><span>{shown ? `${tr('Showing')} “${shown.name}”` : now.frames ? tr('The stills shown now are not saved as a version') : tr('Save the stills as a version before trying another set')}</span></div>
    {!!now.frames && !shown && <form className="stills-version-save" onSubmit={e => { e.preventDefault(); void act('save', async () => { await stillsApi.saveVersion(doc.id, name.trim() || undefined); setName(''); return tr('Saved. Draw another set; this one stays here to go back to.'); }); }}>
      <input value={name} maxLength={80} onChange={e => setName(e.target.value)} placeholder={`${tr('Version')} ${versions.length + 1}`} aria-label={tr('Name of the version')} disabled={locked} />
      <button type="submit" className="go" disabled={locked}>{working === 'save' ? tr('Saving…') : `${tr('Save the')} ${now.scenes} ${now.scenes === 1 ? tr('scene') : tr('scenes')}`}</button>
    </form>}
    {!!versions.length && <ul className="stills-version-list">{versions.map(v => {
      const count = stillsCount(v.stills), thumb = first(v), on = shown?.id === v.id;
      return <li key={v.id} className={on ? 'on' : ''}>
        <span className="stills-version-thumb">{thumb ? <img src={stillsApi.url(doc.id, thumb)} alt="" loading="lazy" /> : null}</span>
        <span className="stills-version-text"><b>{v.name}</b><small>{when(v.at)} · {count.scenes} {count.scenes === 1 ? tr('scene') : tr('scenes')} · {count.frames} {count.frames === 1 ? tr('picture') : tr('pictures')}</small></span>
        <span className="stills-version-actions">
          {on ? <span className="badge">{tr('Shown')}</span>
            : <button type="button" className="quiet" disabled={locked} title={tr('Show these stills again: the ones shown now are saved as a version first, unless they are one')}
              onClick={() => void act(`use:${v.id}`, async () => { const r = await stillsApi.useVersion(doc.id, v.id); return r.kept ? `${tr('Showing')} “${v.name}”. ${tr('The stills shown before are saved as')} “${r.kept.name}”.` : `${tr('Showing')} “${v.name}”.`; })}>
              {working === `use:${v.id}` ? tr('Putting back…') : tr('Show')}</button>}
          <button type="button" className="quiet" disabled={locked} onClick={() => { const next = prompt(tr('Name of the version'), v.name); if (next?.trim() && next.trim() !== v.name) void act(`rename:${v.id}`, async () => { await stillsApi.renameVersion(doc.id, v.id, next); }); }}>{tr('Rename')}</button>
          <button type="button" className="quiet danger" disabled={locked} onClick={() => { if (confirm(tr('Delete the version “{name}” and its copies of the pictures? The stills shown now are not touched.', { name: v.name }))) void act(`remove:${v.id}`, async () => { await stillsApi.removeVersion(doc.id, v.id); }); }}>{tr('Delete')}</button>
        </span>
      </li>;
    })}</ul>}
    {said && <p className="hint" role="status">{said}</p>}
    {error && <p className="error" role="alert">{error}</p>}
  </div>;
}

/** The selected scene's beats: each one's picture, and its variations to pick from when it has some. */
function SceneStills({ doc, scene, index, onError }: { doc: StoryboardDoc; scene: StoryScene; index: number; onError(message: string): void }) {
  const kept = doc.stills?.scenes[scene.id];
  if (!kept?.frames.length) return <div className="stills-empty">
    <p className="hint">{tr('This scene has no stills yet: the chat draws each of its beats as a still, the cheap way to settle how it looks.')}</p>
    <button type="button" className="go" onClick={() => chatInsert(tr('Draw scene {n} as stills.', { n: pad2(index + 1) }))}>{tr('Ask the chat to draw scene {n}', { n: pad2(index + 1) })}</button>
  </div>;
  return <div className="still-beats">
    {kept.direction && <p className="hint">{tr('Explored:')} {kept.direction}</p>}
    {kept.frames.map((f, k) => <StillBeat key={`${k}-${f.file}`} doc={doc} scene={scene} frame={f} k={k} onError={onError} />)}
  </div>;
}

function StillBeat({ doc, scene, frame, k, onError }: { doc: StoryboardDoc; scene: StoryScene; frame: StillFrame; k: number; onError(message: string): void }) {
  const pick = (file: string) => stillsApi.pick(doc.id, scene.id, k, file).catch(e => onError((e as Error).message));
  return <div className="still-beat">
    <div className="field-label"><span>{tr('Beat')} {k + 1} · {frame.t.toFixed(1)} s</span><span>{(frame.options?.length ?? 1) > 1 ? tr('Click the one to keep') : ''}</span></div>
    <div className="still-strip">
      {(frame.options ?? [frame.file]).map((file, j) => <button key={file} type="button" className={`still-option${file === frame.file ? ' on' : ''}`} aria-pressed={file === frame.file} onClick={() => pick(file)}>
        <img src={stillsApi.url(doc.id, file)} alt={tr('Option {n}', { n: j + 1 })} loading="lazy" />
      </button>)}
    </div>
    {frame.prompt && <p className="hint">{frame.prompt}</p>}
  </div>;
}
