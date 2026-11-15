// The 3D look's knobs by hand (the Motion graph workspace, beside its stage): the look's settings (TUNE: light, sheen,
// edges, print, the frame, density) as sliders and its palette (P) as colours, tried at once on the stage, then kept as
// the board's turn of the look (drawn wherever the video plays), as this scene's own, or put back.
import { useEffect, useMemo, useRef, useState } from 'react';
import { tr } from '../i18n/index.ts';
import { apiFetch } from '../api-fetch.ts';
import { loadMotionPlayback } from '../mg/playback.ts';
import type { LookPatch } from '../mg/types.ts';

interface Knobs { look: string; palette: string | null; tune: string | null; patch: (LookPatch & { name?: string }) | null; earlier: number }

/** Sliders' ranges by knob (a knob not named here runs from 0 to three times its value). */
const RANGE: Record<string, [number, number, number]> = {
  sky: [0, 4, .05], sun: [0, 4, .05], back: [0, 4, .05], roughness: [0, 1, .01], metalness: [0, 1, .01],
  edge: [0, 1, .01], edgeDark: [0, .6, .01], edgeDarkJump: [0, .8, .01], edgeLight: [0, 1, .01],
  grain: [0, .4, .005], speck: [0, 1, .01], hatch: [0, .6, .01], mottle: [0, .3, .005], wobble: [0, 3, .05],
  vignette: [0, 1, .01], glow: [0, 4, .05], backdropGrain: [0, 1, .01], fogNear: [0, 10000, 50], fogFar: [0, 14000, 50], density: [.2, 2.5, .05], aperture: [0, 3, .05], focus: [0, 4000, 10], focusRange: [.05, 1.5, .01],
  // the lights (the player's light knobs)
  sunYaw: [-180, 180, 1], sunPitch: [5, 85, 1], shadow: [0, 1, .01], shadowBlur: [.5, 20, .1], shadowSoft: [1, 40, 1], keySoftPart: [0, 1, .01], keySoft: [1, 40, 1],
  env: [0, 3, .05], matEnv: [0, 3, .05], darkEnv: [0, 4, .05], hotGlow: [0, 3, .05], lamps: [0, 4, .05], gobo: [0, 1, .01],
};
/** What a knob is when the look does not set it (a knob its code reads with a default of its own). */
const DEFAULTS: Record<string, number> = { shadowBlur: 3.5, shadowSoft: 20, keySoftPart: 0, keySoft: 18, lamps: 1, gobo: .5, hotGlow: .45, matEnv: 1, darkEnv: 1.5 };
/** The lights of a 3D look, every kind it has, for the player's light knobs (each knob shows only if the look has it). */
export const LIGHT_GROUPS: [string, string[]][] = [
  ['Key light', ['sun', 'sunColor', 'sunYaw', 'sunPitch', 'shadow', 'shadowBlur', 'shadowSoft', 'keySoftPart', 'keySoft']],
  ['Fill and back', ['sky', 'skyColor', 'groundColor', 'back', 'backColor']],
  ['Reflections', ['env', 'matEnv', 'darkEnv']],
  ['Glow', ['glow', 'hotGlow', 'lamps']],
  ['Window and frame', ['gobo', 'vignette']],
];
/** What each light knob does, for its tooltip. */
const TIPS: Record<string, string> = {
  sun: 'Key light: the sun that casts the shadows', sunColor: 'Key light colour', sunYaw: 'Key light: degrees round, from the front toward the right', sunPitch: 'Key light: degrees above the paper',
  shadow: 'How dark shadows fall on the paper', shadowBlur: 'Shadow softness, in units of the world', shadowSoft: 'Shadow softness at most, in close-ups', keySoftPart: 'Share of the key that casts soft shadows', keySoft: 'How soft that share is',
  sky: 'Fill from above (sky and ground), no shadows', skyColor: 'Fill from above', groundColor: 'Fill from below', back: 'Back light, rims from behind', backColor: 'Back light colour',
  env: 'The studio reflected in every surface', matEnv: 'Reflections on light parts', darkEnv: 'Reflections on dark satin (boards, panels)',
  glow: 'Bloom round what glows', hotGlow: 'How brightly lit bits and signals glow from within', lamps: 'The lamps that ride lit traces and signals', gobo: 'The window’s light and shade on the paper', vignette: 'Corners falling off',
};
const GROUPS: [string, string[]][] = [
  ['Light', ['sky', 'sun', 'back', 'skyColor', 'sunColor', 'backColor']], ['Satin', ['roughness', 'metalness']],
  ['Edges', ['edge', 'edgeDark', 'edgeDarkJump', 'edgeLight']], ['Print', ['grain', 'speck', 'hatch', 'mottle', 'wobble']],
  ['Frame', ['vignette', 'glow', 'fogNear', 'fogFar']], ['Lens', ['aperture', 'focus', 'focusRange']], ['Detail', ['density']],
];
/** `key: value` pairs of an object literal in the look's code (numbers and quoted colours). */
function entries(block: string | null): Record<string, number | string> {
  const out: Record<string, number | string> = {};
  for (const m of (block ?? '').matchAll(/(\w+):\s*(?:'([^']*)'|(-?\d*\.?\d+))/g)) out[m[1]] = m[2] !== undefined ? m[2] : Number(m[3]);
  return out;
}
const send = (method: string, body: unknown) => ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

export function LookKnobs({ board, sceneKey, onTry, onKept, groups = GROUPS, compact = false }: { board: string; sceneKey?: string; onTry(patch: LookPatch | null): void; onKept(): void; groups?: [string, string[]][]; compact?: boolean }) {
  const [knobs, setKnobs] = useState<Knobs | null>(null), [error, setError] = useState(''), [busy, setBusy] = useState(''), [note, setNote] = useState('');
  const [tune, setTune] = useState<Record<string, number | string>>({}), [palette, setPalette] = useState<Record<string, string>>({});
  const read = () => apiFetch(`/api/storyboards/${encodeURIComponent(board)}/motion/look/knobs`).then(async r => { if (!r.ok) throw new Error((await r.json()).error ?? r.statusText); return r.json() as Promise<Knobs>; })
    .then(k => { setKnobs(k); setTune({}); setPalette({}); }, e => setError((e as Error).message));
  useEffect(() => { void read(); }, [board]); // eslint-disable-line react-hooks/exhaustive-deps
  // the look's own values with the board's turn over them: what the stage shows before anything is tried
  const base = useMemo(() => ({ tune: { ...entries(knobs?.tune ?? null), ...knobs?.patch?.tune }, palette: { ...entries(knobs?.palette ?? null), ...knobs?.patch?.palette } as Record<string, string> }), [knobs]);
  const tried = Object.keys(tune).length + Object.keys(palette).length > 0;
  // tried on the stage a moment after the last change
  const timer = useRef(0);
  useEffect(() => {
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => onTry(tried ? { ...(Object.keys(tune).length && { tune }), ...(Object.keys(palette).length && { palette }) } : null), 250);
    return () => clearTimeout(timer.current);
  }, [tune, palette]); // eslint-disable-line react-hooks/exhaustive-deps

  const keep = async (where: 'video' | 'scene' | 'back' | 'clear') => {
    setBusy(where); setNote('');
    try {
      const merged: LookPatch = { palette: { ...knobs?.patch?.palette, ...palette }, tune: { ...knobs?.patch?.tune, ...tune }, ...(knobs?.patch?.code && { code: knobs.patch.code }) };
      const res = where === 'scene' ? await apiFetch(`/api/storyboards/${encodeURIComponent(board)}/motion/scene-look`, send('POST', { key: sceneKey, look: { ...(Object.keys(tune).length && { tune }), ...(Object.keys(palette).length && { palette }) } }))
        : await apiFetch(`/api/storyboards/${encodeURIComponent(board)}/motion/look/apply`, send('POST', where === 'video' ? { look: merged, name: tr('Set by hand') } : where === 'back' ? { back: true } : { clear: true }));
      if (!res.ok) throw new Error((await res.json()).error ?? res.statusText);
      await loadMotionPlayback(board, { fresh: true });
      setNote(where === 'video' ? tr('Kept: the whole video draws in it.') : where === 'scene' ? `${tr('Kept for this scene')} (${sceneKey}).` : where === 'back' ? tr('Back to the turn before.') : tr('The look as it is, with no turn.'));
      onTry(null); await read(); onKept();
    } catch (e) { setNote((e as Error).message); }
    setBusy('');
  };

  if (error) return <section><p className="hint">{error}</p></section>;
  if (!knobs) return <section><p className="hint">{tr('Reading the look’s knobs…')}</p></section>;
  const control = (key: string) => {
    const v = tune[key] ?? base.tune[key] ?? DEFAULTS[key];
    if (v === undefined) return null;
    if (typeof v === 'string') return <label key={key} className="mg-knob" title={TIPS[key] ? tr(TIPS[key]) : undefined}><span>{key}</span><input type="color" value={v} onChange={e => setTune(t => ({ ...t, [key]: e.target.value }))} /></label>;
    const [lo, hi, step] = RANGE[key] ?? [0, Math.max(1, Number(base.tune[key]) * 3), .01];
    return <label key={key} className="mg-knob" title={TIPS[key] ? tr(TIPS[key]) : undefined}><span>{key}</span>
      <input type="range" min={lo} max={hi} step={step} value={v} onChange={e => setTune(t => ({ ...t, [key]: Number(e.target.value) }))} />
      <output>{Number(v).toFixed(step < .01 ? 3 : step < 1 ? 2 : 0)}</output></label>;
  };
  // a look that offers backdrops (TUNE.backdrop, its names in TUNE.backdropNames 'A|B|C') gets them as one list to try
  const names = typeof base.tune.backdropNames === 'string' ? String(base.tune.backdropNames).split('|') : [];
  const backdrop = names.length && typeof (tune.backdrop ?? base.tune.backdrop) === 'number' ? Number(tune.backdrop ?? base.tune.backdrop) : null;
  return <section className={`mg-look${compact ? ' compact' : ''}`}>
    {!compact && <h3>{tr('Look')} <span className="mg-type">{knobs.look}</span></h3>}
    {!compact && <p className="hint">{knobs.patch ? `${tr('Turned')}: ${knobs.patch.name ?? tr('by hand')}` : tr('As the look is, with no turn.')} {tr('Changes show on the stage at once; nothing is kept until you keep it.')}</p>}
    {!compact && backdrop !== null && <details open><summary>{tr('Backdrop')}</summary>
      <label className="mg-knob"><span>{tr('backdrop')}</span>
        <select value={backdrop} onChange={e => setTune(t => ({ ...t, backdrop: Number(e.target.value) }))}>{names.map((n, i) => <option key={n} value={i}>{n}</option>)}</select></label>
      {control('backdropGrain')}
    </details>}
    {groups.map(([g, keys]) => <details key={g} open={compact || g === 'Light' || g === 'Satin'}><summary>{tr(g)}</summary>{keys.map(control)}</details>)}
    {!compact && <details><summary>{tr('Palette')}</summary>
      <div className="mg-palette">{Object.entries(base.palette).filter(([, c]) => /^#[0-9a-f]{6}$/i.test(String(c))).map(([k, c]) =>
        <label key={k} className="mg-knob" title={k}><span>{k}</span><input type="color" value={palette[k] ?? c} onChange={e => setPalette(p => ({ ...p, [k]: e.target.value }))} /></label>)}</div>
    </details>}
    <div className="mg-look-actions">
      <button type="button" className="btn" disabled={!tried || !!busy} onClick={() => void keep('video')}>{busy === 'video' ? tr('Keeping…') : tr('Keep for the whole video')}</button>
      {sceneKey && <button type="button" className="btn ghost" disabled={!tried || !!busy} onClick={() => void keep('scene')}>{tr('This scene only')}</button>}
      <button type="button" className="btn ghost" disabled={!tried || !!busy} onClick={() => { setTune({}); setPalette({}); }}>{tr('Undo changes')}</button>
      <button type="button" className="btn ghost" disabled={!knobs.earlier || !!busy} onClick={() => void keep('back')} title={tr('The board’s turn of the look before the last one kept')}>{tr('Back')}</button>
      <button type="button" className="btn ghost" disabled={!knobs.patch || !!busy} onClick={() => void keep('clear')}>{tr('No turn')}</button>
    </div>
    {note && <p className="mg-note" role="status">{note}</p>}
  </section>;
}
