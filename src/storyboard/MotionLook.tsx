// The look a motion graph board's components are drawn in, on Look & style: the one picked (or none yet), the choice
// of a 2D look or a 3D world while no take is written, and the reference pictures the plan was written from.
import { useEffect, useMemo, useState } from 'react';
import { tr } from '../i18n/index.ts';
import type { MotionDoc } from '../mg/types.ts';
import { motionApi, type MotionLooks } from './api.ts';
import type { StoryboardDoc } from './types.ts';

/** The look's name as the looks list gives it, from the motion graph's look. */
export function motionLookName(l: MotionLooks['look'] | undefined | null, looks: MotionLooks | null): string | null {
  if (!l || !looks) return null;
  return typeof l === 'string' ? looks.board.find(x => x.look === l)?.name ?? l
    : l.dim === '3d' ? looks.worlds.find(w => w.look.library === l.library)?.name ?? l.library
    : looks.library.find(x => x.look.library === l.library)?.name ?? `${l.library} ${l.version}`;
}

export default function MotionLook({ doc, onChanged }: { doc: StoryboardDoc; onChanged(): void }) {
  const [looks, setLooks] = useState<MotionLooks | null>(null);
  const [pick, setPick] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ text: string; error?: boolean }>({ text: '' });
  const load = () => motionApi.looks(doc.id).then(setLooks, e => setNote({ text: (e as Error).message, error: true }));
  useEffect(() => { void load(); }, [doc.id]);
  const options = useMemo(() => looks ? [
    ...looks.worlds.map(l => ({ group: tr('3D worlds'), id: `3d:${l.look.library}`, name: l.name, look: l.look as MotionDoc['look'], notes: l.notes })),
    ...looks.board.map(l => ({ group: tr('This storyboard\'s 2D looks'), id: `board:${l.look}`, name: l.name, look: l.look as MotionDoc['look'], notes: '' })),
    ...looks.library.map(l => ({ group: tr('Library 2D looks'), id: `lib:${l.look.library}@${l.look.version}`, name: l.name, look: l.look as MotionDoc['look'], notes: '' })),
  ] : [], [looks]);
  const chosen = options.find(o => o.id === pick);
  const current = motionLookName(looks?.look, looks);
  const use = async () => {
    if (!chosen || busy) return;
    setBusy(true); setNote({ text: '' });
    try { await motionApi.setLook(doc.id, chosen.look); setPick(''); await load(); onChanged(); }
    catch (e) { setNote({ text: (e as Error).message, error: true }); }
    setBusy(false);
  };
  const refs = doc.planRefs ?? [];
  return (
    <section className="motion-look" aria-labelledby="motion-look-h">
      <div className="field-label" id="motion-look-h">{tr('The video\'s look')}<span>{tr('Every kind of thing in the motion graph is drawn by code written once in it')}</span></div>
      {!looks ? <p className="hint">{note.text || tr('Reading the looks…')}</p> : <>
        <p className="motion-look-now">{current
          ? <><b>{current}</b>{looks.look3d ? <> · {tr('3D world')}: <b>{motionLookName(looks.look3d, looks)}</b></> : null}{!looks.open && <span className="hint"> · {tr('its takes are written in it, so it stays')}</span>}</>
          : <><b>{tr('Not picked yet')}</b><span className="hint"> · {tr('the scenes play as the plan\'s placeholders until it is')}</span></>}</p>
        {looks.open && <div className="motion-look-pick">
          <select aria-label={tr('Look')} value={pick} disabled={busy} onChange={e => setPick(e.target.value)}>
            <option value="">{current ? tr('Change to…') : tr('Choose a look…')}</option>
            {[...new Set(options.map(o => o.group))].map(g => <optgroup key={g} label={g}>{options.filter(o => o.group === g).map(o => <option key={o.id} value={o.id}>{o.name}</option>)}</optgroup>)}
          </select>
          <button type="button" className="go" disabled={!chosen || busy} onClick={use}>{busy ? tr('Saving…') : tr('Use this look')}</button>
        </div>}
        {chosen?.notes && <p className="hint">{chosen.notes}</p>}
      </>}
      {!!refs.length && <div className="motion-look-refs">
        <span className="field-label">{tr('Reference pictures')}<span>{tr('Attached when it was planned: the plan\'s things and their sizes come from them')}</span></span>
        <div className="gp-refs">{refs.map((r, i) => <a key={r.src} href={`/scenes/${r.src}`} target="_blank" rel="noreferrer" title={r.note || tr('Reference picture the plan was written from')}>
          <img src={`/scenes/${r.src}`} alt={r.note || `${tr('Reference')} ${i + 1}`} />{r.note && <span className="hint">{r.note}</span>}
        </a>)}</div>
      </div>}
      {note.text && looks && <p className={note.error ? 'error' : 'hint'} role={note.error ? 'alert' : undefined}>{note.text}</p>}
    </section>
  );
}
