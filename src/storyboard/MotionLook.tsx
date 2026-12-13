// The look a motion graph board's components are drawn in, on Look & style: the one picked (or none yet), the choice
// of a 2D look or a 3D world while no take is written, and the reference pictures the plan was written from.
import { useEffect, useMemo, useState } from 'react';
import { tr } from '../i18n/index.ts';
import type { MotionDoc } from '../mg/types.ts';
import { motionApi, type MotionLooks } from './api.ts';
import type { StoryboardDoc } from './types.ts';
import { libraryApi, type LibraryLookSummary } from '../looks/library.ts';
import LookPreview from '../looks/LookPreview.tsx';

/** The look's name as the looks list gives it, from the motion graph's look. */
export function motionLookName(l: MotionLooks['look'] | undefined | null, looks: MotionLooks | null): string | null {
  if (!l || !looks) return null;
  return typeof l === 'string' ? looks.board.find(x => x.look === l)?.name ?? l
    : l.dim === '3d' ? looks.worlds.find(w => w.look.library === l.library)?.name ?? l.library
    : looks.library.find(x => x.look.library === l.library)?.name ?? `${l.library} ${l.version}`;
}

export default function MotionLook({ doc, onChanged }: { doc: StoryboardDoc; onChanged(): void }) {
  const [looks, setLooks] = useState<MotionLooks | null>(null);
  const [library, setLibrary] = useState<LibraryLookSummary[]>([]);
  const [busy, setBusy] = useState('');
  const [hovered, setHovered] = useState('');
  const [note, setNote] = useState<{ text: string; error?: boolean }>({ text: '' });
  const load = () => motionApi.looks(doc.id).then(setLooks, e => setNote({ text: (e as Error).message, error: true }));
  useEffect(() => { void load(); libraryApi.list().then(setLibrary, () => undefined); }, [doc.id]);
  // 3D worlds first: videos are 3D worlds by default; then the board's own 2D looks, then the library's.
  const options = useMemo(() => looks ? [
    ...looks.worlds.map(l => ({ group: '3d', id: `3d:${l.look.library}`, name: l.name, look: l.look as MotionDoc['look'], notes: l.notes, palette: l.palette ?? [], lib: undefined as LibraryLookSummary | undefined })),
    ...looks.board.map(l => ({ group: 'board', id: `board:${l.look}`, name: l.name, look: l.look as MotionDoc['look'], notes: '', palette: [] as string[], lib: undefined })),
    ...looks.library.map(l => ({ group: '2d', id: `lib:${l.look.library}@${l.look.version}`, name: l.name, look: l.look as MotionDoc['look'], notes: '', palette: [] as string[], lib: library.find(x => x.id === l.look.library) })),
  ] : [], [looks, library]);
  const idOf = (l: MotionLooks['look'] | undefined | null) => !l ? '' : typeof l === 'string' ? `board:${l}` : l.dim === '3d' ? `3d:${l.library}` : `lib:${l.library}@${l.version}`;
  const currentId = idOf(looks?.look);
  const current = motionLookName(looks?.look, looks);
  const use = async (o: typeof options[number]) => {
    if (busy || o.id === currentId || !looks?.open) return;
    setBusy(o.id); setNote({ text: '' });
    try { await motionApi.setLook(doc.id, o.look); await load(); onChanged(); }
    catch (e) { setNote({ text: (e as Error).message, error: true }); }
    setBusy('');
  };
  const refs = doc.planRefs ?? [];
  const groups: [string, string][] = [['3d', tr('3D worlds')], ['board', tr('This video\'s 2D looks')], ['2d', tr('2D looks')]];
  return (
    <section className="motion-look" aria-labelledby="motion-look-h">
      <p className="motion-look-now" id="motion-look-h">{current
        ? <><span className="hint">{tr('The video is made in')}</span> <b>{current}</b>{looks?.look3d ? <> · {tr('3D world')}: <b>{motionLookName(looks.look3d, looks)}</b></> : null}</>
        : <><b>{tr('No look yet')}</b> <span className="hint">{tr('— the scenes play as the plan\'s placeholders until one is picked')}</span></>}</p>
      {looks && !looks.open && <p className="hint">{tr('Its takes are written in this look, so it stays. A new look for one scene is a take copy: ask the chat.')}</p>}
      {!looks && <p className="hint" role="status">{note.text || tr('Reading the looks…')}</p>}
      {groups.map(([g, label]) => {
        const items = options.filter(o => o.group === g);
        if (!items.length) return null;
        return <div key={g} className="motion-look-group">
          <p className="field-label">{label}</p>
          <div className="try-look-grid" role="radiogroup" aria-label={label}>
            {items.map(o => <button key={o.id} type="button" role="radio" aria-checked={o.id === currentId} className={`look-pick${o.id === currentId ? ' on' : ''}`}
              disabled={!looks?.open || !!busy} onClick={() => use(o)} title={o.notes ? `${o.name}: ${o.notes.replace(/\s*\([^)]*\)/g, '')}` : o.name}
              onMouseEnter={() => setHovered(o.id)} onMouseLeave={() => setHovered('')}>
              <span className="look-pick-frame">
                {o.lib ? <LookPreview look={o.lib} playing={hovered === o.id} /> : <span className="look-loop motion-look-card" aria-hidden="true">
                  {o.palette.length ? o.palette.map(c => <i key={c} style={{ background: c }} />) : <em>{o.name}</em>}
                </span>}
                {o.id === currentId && <span className="look-badge">✓ {tr('In the video')}</span>}
                {busy === o.id && <span className="look-badge">{tr('Saving…')}</span>}
              </span>
              <span className="look-pick-name">{o.name}</span>
            </button>)}
          </div>
        </div>;
      })}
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
