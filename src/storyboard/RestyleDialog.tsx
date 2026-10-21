// Changing how the look draws one thing, in every scene at once: what changes, in words, and optionally a scene whose
// drawing of it to take, or a picture. The run rewrites the thing's helper in the style (every scene that calls it
// draws it so from then on), then brings the scenes ticked here, which draw the thing their own way, onto the helper.
import { useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { tr } from '../i18n/index.ts';
import { useEngine } from './engine.tsx';
import { helperOf, helperUse } from './look-helpers.ts';
import type { Look2DRun } from './Look2D.tsx';
import { noteImageUrl } from './ScenePlayer.tsx';
import { api } from './dev-server.ts';
import { pad2, type Look2D, type StoryboardDoc } from './types.ts';

export interface RestyleAsk { thing: string; change?: string; from?: string; image?: string }

export function RestyleDialog({ doc, look, run, ask, onClose }: { doc: StoryboardDoc; look: Look2D; run: Look2DRun; ask: RestyleAsk; onClose(): void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const choice = useEngine({ tools: false });
  useEffect(() => { dialog.current?.showModal(); }, []);
  const entity = doc.entities?.find(e => e.id === ask.thing);
  const helper = entity ? helperOf(look.style, entity) : undefined;
  const use = useMemo(() => helper ? helperUse(doc, look, ask.thing, helper) : { calls: [], own: [] }, [doc, look, ask.thing, helper]);
  const [change, setChange] = useState(ask.change ?? '');
  const [from, setFrom] = useState(ask.from && look.scenes[ask.from] ? ask.from : '');
  const [image, setImage] = useState<string | null>(ask.image ?? null);
  const [picked, setPicked] = useState<Set<string>>(() => new Set(use.own.map(o => o.scene)));
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const sc = (id: string) => { const i = doc.scenes.findIndex(s => s.id === id); return `SC ${pad2(i + 1)} ${doc.scenes[i]?.title ?? id}`; };
  const depiction = look.direction?.vocabulary.find(v => v.entity === ask.thing)?.depiction;
  const blocked = !entity ? tr('This thing is not one of the video’s.')
    : !helper ? tr('The look’s style has no helper that draws it, so there is no one place to change it.')
    : run.jobs.some(j => j.look === look.id) ? tr('This look is being drawn: wait for that run to end.')
    : !choice.ready ? tr('No engine is ready: pick one in the 2D animatic.') : '';
  // The scene it is taken from is brought onto the helper too, so it stops drawing its own.
  const scenes = [...new Set([...picked, ...(from && use.own.some(o => o.scene === from) ? [from] : [])])];

  const attach = async (file: File | undefined) => {
    if (!file) return;
    setBusy(tr('Uploading…')); setError('');
    try { setImage((await api.uploadReference(file)).path); } catch (e) { setError((e as Error).message); } finally { setBusy(''); }
  };
  const start = async () => {
    setBusy(tr('Starting…')); setError('');
    try {
      await run.start({ look: look.id, scenes, restyle: { thing: ask.thing, change: change.trim(), ...(from && { from }), ...(image && { image }) },
        engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }) });
      dialog.current?.close();
    } catch (e) { setError((e as Error).message); setBusy(''); }
  };

  return <dialog ref={dialog} className="sb-modal restyle" aria-labelledby="restyle-h" onClose={onClose} onClick={e => { if (e.target === e.currentTarget && !busy) dialog.current?.close(); }}>
    <div className="sb-modal-head">
      <div><p className="scene-block-label">{tr('Change in the look')} · {look.name}{helper ? ` · ${helper}()` : ''}</p><h2 id="restyle-h">{tr('How the look draws')} {entity?.name ?? ask.thing}</h2></div>
      <button type="button" className="comments-close" aria-label={tr('Close')} title={tr('Close')} disabled={!!busy} onClick={() => dialog.current?.close()}><X className="glyph" /></button>
    </div>
    {depiction && <p className="scene-subtle">{tr('Now')}: {depiction}</p>}
    <label>
      <span className="field-label">{tr('What changes')} <span>{tr('In every scene that shows it')}</span></span>
      <textarea value={change} autoFocus maxLength={4000} disabled={!!busy} onChange={e => setChange(e.target.value)}
        placeholder={tr('For example: Make it the machine with dials and knobs from SC 03, its dials turning while it works.')} />
    </label>
    <div className="restyle-sources">
      <label>
        <span className="field-label">{tr('Take it from a scene')} <span>{tr('Optional: its drawing becomes the look’s')}</span></span>
        <select value={from} disabled={!!busy} onChange={e => setFrom(e.target.value)}>
          <option value="">{tr('None')}</option>
          {doc.scenes.filter(s => look.scenes[s.id]).map(s => <option key={s.id} value={s.id}>{sc(s.id)}{use.own.some(o => o.scene === s.id) ? ` · ${tr('draws its own')}` : ''}</option>)}
        </select>
      </label>
      <div>
        <span className="field-label">{tr('Picture')} <span>{tr('Optional')}</span></span>
        {image ? <span className="restyle-image"><img src={noteImageUrl(image)} alt="" /><button type="button" className="quiet" disabled={!!busy} onClick={() => setImage(null)}>{tr('Remove')}</button></span>
          : <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" disabled={!!busy} onChange={e => void attach(e.target.files?.[0])} />}
      </div>
    </div>
    {helper && <div>
      <p className="scene-subtle">{use.calls.length} {use.calls.length === 1 ? tr('scene calls') : tr('scenes call')} {helper}() {tr('and change with it, with nothing redrawn.')}</p>
      {use.own.length ? <fieldset className="restyle-own">
        <legend className="field-label">{tr('Scenes that draw it their own way')} <span>{tr('Ticked ones are redrawn to use the look’s, everything else in them kept')}</span></legend>
        {use.own.map(o => <label key={o.scene} className="check">
          <input type="checkbox" checked={picked.has(o.scene)} disabled={!!busy} onChange={e => setPicked(p => { const n = new Set(p); if (e.target.checked) n.add(o.scene); else n.delete(o.scene); return n; })} />
          <span>{sc(o.scene)}</span>
        </label>)}
      </fieldset> : <p className="scene-subtle">{tr('No drawn scene draws it its own way.')}</p>}
    </div>}
    <p className="scene-subtle">{tr('The style it replaces is kept: Visual language can put it back.')}</p>
    {blocked && <p className="scene-subtle">{blocked}</p>}
    {error && <p className="error">{error}</p>}
    <div className="beat-move-actions">
      <button type="button" className="quiet" disabled={!!busy} onClick={() => dialog.current?.close()}>{tr('Cancel')}</button>
      <button type="button" className="go" disabled={!!busy || !!blocked || !change.trim()} onClick={() => void start()}>
        {busy || (scenes.length ? `${tr('Change it')} · ${tr('then')} ${scenes.length} ${scenes.length === 1 ? tr('scene') : tr('scenes')}` : tr('Change it'))}
      </button>
    </div>
  </dialog>;
}
