// One library object of a canvas look on its own: drawn with its defaults (a specimen), drawn as a scene draws it
// and nothing else (solo, animated with the scene), and revised from a note.
import { useEffect, useMemo, useRef, useState } from 'react';
import { tr } from '../i18n/index.ts';
import { objectsApi } from './api.ts';
import { callsOf, specimenCode, withObjects, type CanvasObject, type ObjectProposal } from './canvas-objects.ts';
import { drawTraced, traceFrame, unionBox, type Box } from './draw-trace.ts';
import { EngineNote, useEngine } from './engine.tsx';
import { SKETCH_FONTS } from './sketches/index.ts';
import { compileThumbnail } from './thumbnail.ts';
import { pad2, type Look2D, type StoryboardDoc } from './types.ts';
import { useUIState } from './ui-state.tsx';

/** An object drawn on its own, with its defaults, on a style: a 1600 × 900 frame, or why it does not draw. */
export async function drawSpecimen(style: string, name: string): Promise<HTMLCanvasElement | string> {
  await Promise.all(SKETCH_FONTS.map(f => document.fonts.load(f))).catch(() => undefined);
  const scene = compileThumbnail(style, specimenCode(name));
  if (!scene) return tr('It does not compile on this look\'s style.');
  const full = document.createElement('canvas');
  full.width = 1600; full.height = 900;
  try { scene.frame(full.getContext('2d')!, 1, 1); return full; } catch (e) { return (e as Error).message; }
}

export function Specimen({ style, name }: { style: string; name: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState('');
  useEffect(() => {
    let alive = true;
    drawSpecimen(style, name).then(drawn => {
      const cv = ref.current, c = cv?.getContext('2d');
      if (!alive || !cv || !c) return;
      if (typeof drawn === 'string') { setFailed(drawn); return; }
      c.clearRect(0, 0, cv.width, cv.height); c.drawImage(drawn, 0, 0, cv.width, cv.height); setFailed('');
    });
    return () => { alive = false; };
  }, [style, name]);
  return <div className="object-specimen">
    <canvas ref={ref} width={480} height={270} aria-label={tr('{name} drawn in the look', { name })} />
    {failed && <p className="hint">{tr('Does not draw on its own')}: {failed}</p>}
  </div>;
}

/**
 * Revising one object from a note: the model sees it drawn and how scenes call it, and proposes a version that every
 * scene calling it still runs with. It shows beside the one now; kept, it goes to the library and this board.
 */
export function ObjectReviser({ doc, look, object, onBoard, onReplace, onClose }: { doc: StoryboardDoc; look: Look2D; object: CanvasObject; onBoard: CanvasObject[]; onReplace(doc: StoryboardDoc): void; onClose(): void }) {
  const choice = useEngine({ tools: false });
  const [note, setNote] = useUIState(doc.id, `object-note.${look.id}.${object.name}`, '');
  const [proposal, setProposal] = useState<ObjectProposal | null>(null);
  const [busy, setBusy] = useState(''), [error, setError] = useState('');
  const act = async (what: string, work: () => Promise<void>) => {
    setBusy(what); setError('');
    try { await work(); } catch (e) { setError((e as Error).message); } finally { setBusy(''); }
  };
  const revise = () => act('revise', async () => {
    const drawn = await drawSpecimen(look.style, object.name);
    let picture: string | undefined;
    if (typeof drawn !== 'string') { const small = document.createElement('canvas'); small.width = 800; small.height = 450; small.getContext('2d')!.drawImage(drawn, 0, 0, 800, 450); picture = small.toDataURL('image/png'); }
    setProposal(await objectsApi.revise(doc.id, { look: look.id, name: object.name, note, engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }), ...(picture && { picture }) }));
  });
  const keep = () => act('keep', async () => { onReplace(await objectsApi.keep(doc.id, look.id, proposal!)); setNote(''); setProposal(null); onClose(); });
  const putBack = () => act('put-back', async () => {
    if (!confirm(tr('Put back the version of {name} before this one? Every scene calling it changes.', { name: object.name }))) return;
    onReplace(await objectsApi.putBack(doc.id, look.id, object.name)); onClose();
  });
  const proposed = proposal && withObjects(look.style, onBoard.map(o => o.name === proposal.name ? { ...o, code: proposal.code, params: proposal.params } : o));
  const uses = callsOf(doc, look, object.name);
  return <div className="object-reviser" role="group" aria-label={`${tr('Revise')} ${object.name}`}>
    {proposal && proposed ? <>
      <div className="object-compare">
        <div><p className="field-label">{tr('Now')}</p><Specimen style={look.style} name={object.name} /></div>
        <div><p className="field-label">{tr('Revised')}</p><Specimen style={proposed} name={object.name} /></div>
      </div>
      <p className="hint">{tr('Kept, it changes every scene that calls it')}{uses.length ? `: ${uses.map(i => `SC ${pad2(i + 1)}`).join(', ')}` : ''}. {tr('Each was checked to still run with it.')}</p>
      <div className="actions">
        <button type="button" className="go" disabled={!!busy} onClick={keep}>{busy === 'keep' ? tr('Keeping…') : tr('Keep it')}</button>
        <button type="button" className="quiet" disabled={!!busy} onClick={revise}>{busy === 'revise' ? tr('Revising…') : tr('Try again')}</button>
        <button type="button" className="quiet" disabled={!!busy} onClick={() => setProposal(null)}>{tr('Discard')}</button>
      </div>
    </> : <>
      <textarea rows={3} value={note} onChange={e => setNote(e.target.value)} disabled={!!busy} aria-label={tr('What to change in {name}', { name: object.name })}
        placeholder={tr('e.g. Thicker outline, hatch the grille diagonally, and give it an option for the label colour.')} />
      <EngineNote choice={choice} />
      <div className="actions">
        <button type="button" className="go" disabled={!!busy || !note.trim() || !choice.ready} onClick={revise}>{busy === 'revise' ? tr('Revising…') : tr('Revise')}</button>
        {!!object.earlier?.length && <button type="button" className="quiet" disabled={!!busy} onClick={putBack} title={object.earlier[0].note ? `${tr('Before')}: ${object.earlier[0].note}` : undefined}>{tr('Put back the version before')}</button>}
        <button type="button" className="quiet" disabled={!!busy} onClick={onClose}>{tr('Close')}</button>
      </div>
    </>}
    {error && <p className="error" role="alert">{error}</p>}
  </div>;
}


/**
 * The object as a scene draws it, and nothing else: the scene runs with only its painting kept, cropped to where it
 * goes, looping from when it appears for a few seconds, so an object that moves is seen moving.
 */
export function SoloPreview({ style, code, d, name, from, to, still = false, empty }: { style: string; code: string; d: number; name: string; from: number; to: number; /** One frame, at `from`: a thumbnail. */ still?: boolean; /** What to say when it draws nothing. */ empty?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => { let alive = true; Promise.all(SKETCH_FONTS.map(f => document.fonts.load(f))).catch(() => undefined).then(() => alive && setReady(true)); return () => { alive = false; }; }, []);
  // Where it goes over the loop: a crop that holds all of it, with a margin.
  const crop = useMemo<Box | null>(() => {
    if (!ready) return null;
    let box: Box | null = null;
    for (let k = 0; k <= (still ? 0 : 12); k++) {
      try { for (const s of traceFrame(style, code, from + (to - from) * k / 12, d, [{ id: name, fn: name }], { only: true }).spans) if (s.name === name) box = unionBox(box, s.bounds); } catch { /* not drawn then */ }
    }
    if (!box) return null;
    // A margin of a fiftieth of the frame each side.
    return [box[0] - .02, box[1] - .035, box[2] + .04, box[3] + .07];
  }, [ready, style, code, d, name, from, to, still]);
  useEffect(() => {
    const cv = ref.current, c = cv?.getContext('2d');
    if (!cv || !c || !crop) return;
    const full = Object.assign(document.createElement('canvas'), { width: 1600, height: 900 }), fc = full.getContext('2d')!;
    const bg = String(compileThumbnail(style, code)?.palette?.bg ?? '#fff');
    let frame = 0;
    const start = performance.now(), span = Math.max(.5, to - from);
    const tick = (now: number) => {
      const t = from + ((now - start) / 1000) % span;
      fc.clearRect(0, 0, 1600, 900);
      try { drawTraced(fc, style, code, t, d, [{ id: name, fn: name }], { solo: new Set([name]) }); } catch { /* a frame that fails: left empty */ }
      // The crop fitted inside the preview, on the look's paper.
      const [x, y, w, h] = crop, sw = w * 1600, sh = h * 900, k = Math.min(cv.width / sw, cv.height / sh);
      c.fillStyle = bg; c.fillRect(0, 0, cv.width, cv.height);
      c.drawImage(full, x * 1600, y * 900, sw, sh, (cv.width - sw * k) / 2, (cv.height - sh * k) / 2, sw * k, sh * k);
      if (!still) frame = requestAnimationFrame(tick);
    };
    if (still) tick(start); else frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [crop, style, code, d, name, from, to, still]);
  return <div className="object-solo">
    <canvas ref={ref} width={still ? 384 : 960} height={still ? 216 : 540} aria-label={tr('{name} as the scene draws it', { name })} />
    {ready && !crop && <p className="hint">{empty ?? tr('Not drawn in this scene')}</p>}
  </div>;
}
