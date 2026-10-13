// The look library from a storyboard: every look with a preview (its 3D stills, else its 2D drawings, else its
// pictures), and the one this storyboard took. Using a look copies a version's words, pictures and parts into
// the storyboard, and its 3D layers into a sequence not built yet. A new look can be read from the deck, or written
// for this video from its plan, in the colours and style the creator asks for.
import { tr } from '../i18n/index.ts';
import { useEffect, useRef, useState } from 'react';
import BoardLook from '../looks/BoardLook.tsx';
import DeckLook from '../looks/DeckLook.tsx';
import { currentVersion, libraryApi, showcaseDoc, type LibraryLook, type LibraryLookSummary } from '../looks/library.ts';
import { show3d } from './features.ts';
import { useEngine } from './engine.tsx';
import { drawSketch, FRAME_H, FRAME_W } from './sketches/index.ts';
import type { StoryboardDoc } from './types.ts';

/** A look's 2D drawings as stills, for a look with no 3D yet. */
function Drawn({ id }: { id: string }) {
  const [look, setLook] = useState<LibraryLook | null>(null);
  useEffect(() => { libraryApi.get(id).then(setLook).catch(() => undefined); }, [id]);
  const v = look && currentVersion(look);
  if (!look || !v?.sketch) return null;
  const doc = showcaseDoc(look, v);
  return <>{doc.scenes.flatMap((s, i) => v.sketch!.scenes[s.id] ? [i] : []).slice(0, 3).map(i => <Still key={i} doc={doc} index={i} />)}</>;
}

function Still({ doc, index }: { doc: StoryboardDoc; index: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = canvas.current?.getContext('2d');
    if (c) drawSketch(c, doc, index, doc.scenes[index].thumb);
  }, [doc, index]);
  return <canvas ref={canvas} width={FRAME_W / 5} height={FRAME_H / 5} />;
}

export default function LibraryLooks({ doc, onRefresh, onUsed }: { doc: StoryboardDoc; onRefresh(): void; onUsed?(notes: string): void }) {
  const [looks, setLooks] = useState<LibraryLookSummary[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [said, setSaid] = useState('');
  useEffect(() => { libraryApi.list().then(setLooks).catch(e => setError((e as Error).message)); }, []);
  const using = doc.look?.library;
  const choice = useEngine({ tools: false });

  const use = async (l: LibraryLookSummary) => {
    const words = doc.look?.notes.trim();
    if (words && using?.look !== l.id && !confirm(`Replace this storyboard's art direction and look references with "${l.name}" (${l.version})?`)) return;
    setBusy(l.id); setError(''); setSaid('');
    try {
      const r = await libraryApi.apply(l.id, { version: l.version, board: doc.id });
      const look = await libraryApi.get(l.id), v = look.versions.find(x => x.id === l.version);
      onUsed?.(v?.notes ?? '');
      onRefresh();
      setSaid(`Using "${l.name}" ${l.version}.${r.seeded.length ? ` The 3D sequence starts from its ${r.seeded.join(', ')}.` : ''}`);
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(''); }
  };

  /** A look read from the deck, or written from this storyboard's plan, is this storyboard's as soon as it is written. */
  const made = async (look: LibraryLook) => {
    const list = await libraryApi.list(), l = list.find(x => x.id === look.id);
    setLooks(list);
    if (l) await use(l);
  };
  const deckLook = <DeckLook presentation={doc.brief?.presentation} choice={choice} disabled={!!busy} then={tr('It becomes this storyboard\'s look.')} onMade={made} />;
  const boardLook = <BoardLook key={doc.id} board={{ id: doc.id, title: doc.title }} choice={choice} disabled={!!busy} then={tr('It becomes this storyboard\'s look.')} onMade={made} />;
  if (looks && !looks.length) return <div className="library-looks"><p className="hint">{tr('No looks in the library yet.')} <a href="/looks.html">{tr('Make one')}</a>{tr(': describe it, see it on ten applications in 2D and 3D, and use it here.')}</p>{deckLook}{boardLook}</div>;
  return (
    <div className="library-looks">
      <div className="field-label">{tr('From the look library')}<span><a href="/looks.html">{tr('Open the library')}</a></span></div>
      <div className="library-strip">
        {looks?.map(l => (
          <div key={l.id} className={`library-look${using?.look === l.id ? ' on' : ''}`}>
            <a className="library-previews" href={`/looks.html?look=${encodeURIComponent(l.id)}`} title={`Open "${l.name}" in the library`}>
              {l.stills.length ? l.stills.slice(0, 3).map(s => <img key={s} src={`/${s}`} alt="" />)
                : l.drawn ? <Drawn id={l.id} />
                  : l.refs.slice(0, 3).map(r => <img key={r} src={`/scenes/${r}`} alt="" />)}
            </a>
            <div className="library-meta">
              <strong>{l.name}</strong>
              <span className="hint">{l.version}{l.stills.length && show3d() ? ' · 3D' : l.drawn ? ' · 2D' : ''}{using?.look === l.id ? ` · in use (${using.version})` : ''}</span>
            </div>
            <button type="button" className={using?.look === l.id && using.version === l.version ? 'quiet' : 'go'} disabled={!!busy} onClick={() => use(l)}>
              {busy === l.id ? tr('Using…') : using?.look === l.id && using.version === l.version ? tr('Use again') : tr('Use this look')}
            </button>
          </div>
        ))}
      </div>
      {deckLook}
      {boardLook}
      {said && <p className="hint">{said}</p>}
      {error && <p className="error">{error}</p>}
    </div>
  );
}
