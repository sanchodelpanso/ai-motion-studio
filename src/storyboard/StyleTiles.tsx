import { tr } from '../i18n/index.ts';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { libraryApi, showcaseDoc, type LookVersion } from '../looks/library.ts';
import { drawSketch, drawnInLook, SKETCH_FONTS } from './sketches/index.ts';
import type { Look2D, LookSpec, StoryboardDoc } from './types.ts';

export interface StyleOption {
  value: string;
  label: string;
  detail: string;
  library?: { id: string; version: string };
  tried?: Look2D;
  refs?: string[];
  spec?: LookSpec;
}

function Frame({ doc, index }: { doc: StoryboardDoc; index: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let alive = true;
    const draw = () => { const c = canvas.current?.getContext('2d'); if (alive && c) drawSketch(c, doc, index, doc.scenes[index].thumb); };
    draw();
    Promise.all(SKETCH_FONTS.map(f => document.fonts.load(f))).catch(() => undefined).then(draw);
    return () => { alive = false; };
  }, [doc, index]);
  return <canvas ref={canvas} width={480} height={270} aria-label={tr('Style preview')} role="img" />;
}

function Picture({ src, fallback }: { src: string; fallback: ReactNode }) {
  const [failed, setFailed] = useState(false);
  return failed ? fallback : <img src={src} alt={tr('Style preview')} loading="lazy" onError={() => setFailed(true)} />;
}

function EmptyPreview({ spec, message = 'No preview available' }: { spec?: LookSpec; message?: string }) {
  const colors = spec?.palette ? [spec.palette.paper, ...spec.palette.inks.map(i => i.color)] : [];
  return <span className="style-preview-empty">
    {!!colors.length && <span className="style-swatches">{colors.map((color, i) => <i key={i} style={{ background: color }} />)}</span>}
    <span>{colors.length ? tr('Palette only · no rendered preview') : message}</span>
  </span>;
}

/** Fetch the exact version being selected: another version's stills can show a different style. */
function LibraryPreview({ id, version }: { id: string; version: string }) {
  const [result, setResult] = useState<{ name: string; version?: LookVersion } | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    setResult(null); setFailed(false);
    libraryApi.get(id).then(look => { if (alive) setResult({ name: look.name, version: look.versions.find(v => v.id === version) }); }, () => { if (alive) setFailed(true); });
    return () => { alive = false; };
  }, [id, version]);
  const v = result?.version;
  if (!v) return <EmptyPreview message={failed ? 'Preview could not load' : result ? 'Version preview unavailable' : 'Loading preview…'} />;
  const fallback = <EmptyPreview spec={v.spec} />;
  const still = Object.values(v.blender?.stills ?? {})[0];
  if (still) return <Picture key={still} src={`/${still}`} fallback={fallback} />;
  const doc = showcaseDoc({ id, name: result!.name }, v);
  const index = doc.scenes.findIndex(s => v.sketch?.scenes[s.id]);
  if (index >= 0) return <Frame doc={doc} index={index} />;
  return v.refs[0] ? <Picture key={v.refs[0]} src={`/scenes/${v.refs[0]}`} fallback={fallback} /> : fallback;
}

/** A style's picture: a tried look drawn on this video, else the library version's reference, else its own pictures or palette. */
export function StylePreview({ option, doc }: { option: StyleOption; doc: StoryboardDoc }) {
  const tried = option.tried;
  const index = tried ? doc.scenes.findIndex(s => tried.scenes[s.id]) : -1;
  if (tried && index >= 0) return <Frame doc={drawnInLook(doc, tried)} index={index} />;
  if (option.library) return <LibraryPreview key={`${option.library.id}.${option.library.version}`} {...option.library} />;
  const ref = option.refs?.[0];
  const fallback = <EmptyPreview spec={option.spec} />;
  return ref ? <Picture key={ref} src={`/scenes/${ref}`} fallback={fallback} /> : fallback;
}

export default function StyleTiles({ doc, options, value, onChange, disabled }: {
  doc: StoryboardDoc; options: StyleOption[]; value: string; onChange(value: string): void; disabled: boolean;
}) {
  const name = useId();
  return <div className="style-tiles" role="group" aria-label={tr('Visual styles')}>
    {options.map(option => <label key={option.value} className={`style-tile${value === option.value ? ' selected' : ''}${disabled ? ' disabled' : ''}`}>
      <input type="radio" name={name} value={option.value} checked={value === option.value} disabled={disabled} onChange={() => onChange(option.value)} aria-label={option.label} />
      <span className="style-tile-preview"><StylePreview option={option} doc={doc} /></span>
      <span className="style-tile-copy"><strong>{option.label}</strong><small>{option.detail}</small><span className="style-tile-selected">{value === option.value ? tr('✓ Selected') : tr('Select style')}</span></span>
    </label>)}
  </div>;
}
