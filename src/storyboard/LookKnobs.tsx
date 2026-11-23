// The 3D look's knobs by hand (the Motion graph workspace, beside its stage, and the player's Lighting panel): the
// look's settings (TUNE: light, sheen, edges, print, the frame, density) as sliders and its palette (P) as colours, tried
// at once on the stage, then kept for the whole video (MotionDoc.lookKnobs: run after all the look's code, so what was
// tried is what is kept; Blender renders read them too), as this scene's own, or put back. Only the knobs that change
// the picture show, at the values the board draws them with (GET …/motion/look/knobs reads the look's layers of code).
import { useEffect, useMemo, useRef, useState } from 'react';
import { tr } from '../i18n/index.ts';
import { apiFetch } from '../api-fetch.ts';
import { loadMotionPlayback } from '../mg/playback.ts';
import { useEngine } from './engine.tsx';
import type { LookPatch } from '../mg/types.ts';

type Hand = { tune?: Record<string, number | string>; palette?: Record<string, string> };
/** The colours that dominate the video (look/extracted.json), most of the picture first. */
interface Extracted { at: number; source: string; frames: number; swatches: { hex: string; share: number }[] }
interface Knobs {
  look: string; values: Record<string, unknown>; live: string[]; hidden: { setByCode: string[]; unread: string[]; overridden: string[] };
  palette: Record<string, string>; hand: Hand | null; turned: string | null; earlier: number;
  /** Each palette field with what the video's rules say it is for, in the rules' order. */
  roles?: Record<string, { role: string; means: string }>; extracted?: Extracted | null;
}
const SWATCHES = 16;

/** Sliders' ranges by knob (a knob not named here runs from 0 to three times its value). */
const RANGE: Record<string, [number, number, number]> = {
  sky: [0, 4, .05], sun: [0, 4, .05], back: [0, 4, .05], roughness: [0, 1, .01], metalness: [0, 1, .01],
  edge: [0, 1, .01], edgeDark: [0, .6, .01], edgeDarkJump: [0, .8, .01], edgeLight: [0, 1, .01],
  grain: [0, .4, .005], speck: [0, 1, .01], hatch: [0, .6, .01], mottle: [0, .3, .005], wobble: [0, 3, .05],
  vignette: [0, 1, .01], glow: [0, 4, .05], backdropGrain: [0, 1, .01], fogNear: [0, 10000, 50], fogFar: [0, 14000, 50], density: [.2, 2.5, .05], aperture: [0, 3, .05], focus: [0, 4000, 10], focusRange: [.05, 1.5, .01],
  // the lights (the player's light knobs)
  sunYaw: [-180, 180, 1], sunPitch: [5, 85, 1], shadow: [0, 1, .01], shadowBlur: [.5, 20, .1], shadowSoft: [1, 40, 1], keySoftPart: [0, 1, .01], keySoft: [1, 40, 1],
  env: [0, 3, .05], matEnv: [0, 3, .05], darkEnv: [0, 4, .05], hotGlow: [0, 3, .05], lamps: [0, 4, .05], gobo: [0, 1, .01],
  // the cream studio's names for them (key rather than sun) and its studio, shadows and grade
  key: [0, 8, .05], keyYaw: [-180, 180, 1], keyPitch: [5, 89, 1], fill: [0, 4, .05], hemi: [0, 4, .05], room: [0, 2, .01], roomFloor: [0, 1, .01],
  softbox: [0, 6, .05], softKey: [0, 4, .05], softKeySize: [0, 4, .05], softTop: [0, 4, .05], softTopSize: [0, 4, .05], strips: [0, 6, .05],
  shadowDark: [0, 1, .01], penumbra: [0, 40, .5], penumbraK: [0, .01, .0001], shadowReach: [1, 20, .5], exposure: [0, 3, .01],
  bloom: [0, 2, .01], bloomRadius: [0, 1, .01], bloomThreshold: [0, 3, .05], sat: [0, 2, .01], con: [0, 2, .01], lift: [0, .2, .002], clarity: [0, 1, .01],
  ao: [0, 2, .01], aoRadius: [0, 20, .5], vignetteX: [0, 1, .01], vignetteY: [0, 1, .01],
};
/** The lights of a 3D look, every kind it has, for the player's light knobs (each knob shows only if it changes the picture). */
export const LIGHT_GROUPS: [string, string[]][] = [
  ['Key light', ['sun', 'key', 'sunColor', 'keyColor', 'sunYaw', 'keyYaw', 'sunPitch', 'keyPitch', 'shadow', 'shadowDark', 'shadowBlur', 'shadowSoft', 'penumbra', 'penumbraK', 'keySoftPart', 'keySoft']],
  ['Fill and back', ['sky', 'skyColor', 'groundColor', 'hemi', 'fill', 'fillColor', 'back', 'backColor', 'room', 'roomColor', 'roomFloor']],
  ['Studio panels', ['softbox', 'softKey', 'softKeySize', 'softTop', 'softTopSize', 'strips']],
  ['Reflections', ['env', 'matEnv', 'darkEnv']],
  ['Glow', ['glow', 'bloom', 'bloomRadius', 'bloomThreshold', 'hotGlow', 'lamps']],
  ['Exposure and grade', ['exposure', 'sat', 'con', 'lift', 'liftColor', 'clarity']],
  ['Window and frame', ['gobo', 'vignette', 'vignetteColor']],
];
/** What each light knob does, for its tooltip. */
const TIPS: Record<string, string> = {
  sun: 'Key light: the sun that casts the shadows', sunColor: 'Key light colour', sunYaw: 'Key light: degrees round, from the front toward the right', sunPitch: 'Key light: degrees above the paper',
  shadow: 'How dark shadows fall on the paper', shadowBlur: 'Shadow softness, in units of the world', shadowSoft: 'Shadow softness at most, in close-ups', keySoftPart: 'Share of the key that casts soft shadows', keySoft: 'How soft that share is',
  sky: 'Fill from above (sky and ground), no shadows', skyColor: 'Fill from above', groundColor: 'Fill from below', back: 'Back light, rims from behind', backColor: 'Back light colour',
  env: 'The studio reflected in every surface', matEnv: 'Reflections on light parts', darkEnv: 'Reflections on dark satin (boards, panels)',
  key: 'Key light: the sun that casts the shadows', keyColor: 'Key light colour', keyYaw: 'Key light: degrees round, from the front toward the right', keyPitch: 'Key light: degrees above the paper',
  shadowDark: 'How much light a shadow takes away', penumbra: 'Shadow softness, in mm of the world', penumbraK: 'Shadow softness added the wider the frame',
  room: 'The room’s light (what surfaces see round them)', softKey: 'The key’s softbox, reflected', softTop: 'The overhead softbox, reflected', exposure: 'Exposure of the whole picture',
  bloom: 'Bloom round what glows', sat: 'Saturation', lift: 'Shadows lifted toward the lift colour', clarity: 'Local contrast',
  glow: 'Bloom round what glows', hotGlow: 'How brightly lit bits and signals glow from within', lamps: 'The lamps that ride lit traces and signals', gobo: 'The window’s light and shade on the paper', vignette: 'Corners falling off',
};
const GROUPS: [string, string[]][] = [
  ['Light', ['sky', 'sun', 'back', 'skyColor', 'sunColor', 'backColor']], ['Satin', ['roughness', 'metalness']],
  ['Edges', ['edge', 'edgeDark', 'edgeDarkJump', 'edgeLight']], ['Print', ['grain', 'speck', 'hatch', 'mottle', 'wobble']],
  ['Frame', ['vignette', 'glow', 'fogNear', 'fogFar']], ['Lens', ['aperture', 'focus', 'focusRange']], ['Detail', ['density']],
];
const HEX = /^#[0-9a-f]{6}$/i;
const send = (method: string, body: unknown) => ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

export function LookKnobs({ board, sceneKey, onTry, onKept, groups = GROUPS, compact = false, only }: { board: string; sceneKey?: string; onTry(patch: LookPatch | null): void; onKept(): void; groups?: [string, string[]][]; compact?: boolean; only?: 'light' | 'palette' }) {
  const [knobs, setKnobs] = useState<Knobs | null>(null), [error, setError] = useState(''), [busy, setBusy] = useState(''), [note, setNote] = useState('');
  const [tune, setTune] = useState<Record<string, number | string>>({}), [palette, setPalette] = useState<Record<string, string>>({});
  // the palette's tools: what the video's colours are (taken once, kept), the one picked to drop on a field, what the agent is told, the field under the pointer
  const [extracted, setExtracted] = useState<Extracted | null>(null), [pick, setPick] = useState(''), [brief, setBrief] = useState(''), [hover, setHover] = useState('');
  const choice = useEngine({ tools: false });
  const read = () => apiFetch(`/api/storyboards/${encodeURIComponent(board)}/motion/look/knobs`).then(async r => { if (!r.ok) throw new Error((await r.json()).error ?? r.statusText); return r.json() as Promise<Knobs>; })
    .then(k => { setKnobs(k); setExtracted(k.extracted ?? null); setTune({}); setPalette({}); }, e => setError((e as Error).message));
  useEffect(() => { void read(); }, [board]); // eslint-disable-line react-hooks/exhaustive-deps
  // each knob as the board draws it (every layer of the look's code, then the knobs kept by hand): what the stage shows before anything is tried
  const base = useMemo(() => ({ tune: knobs?.values ?? {}, palette: knobs?.palette ?? {} }), [knobs]);
  const live = useMemo(() => new Set(knobs?.live ?? []), [knobs]);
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
      const turn = { ...(Object.keys(tune).length && { tune }), ...(Object.keys(palette).length && { palette }) };
      // kept for the whole video as knobs by hand (after all the look's code, never in its turn: a turn a script writes
      // from look/patch.src.js would lose them, and its code would set them back)
      const res = where === 'scene' ? await apiFetch(`/api/storyboards/${encodeURIComponent(board)}/motion/scene-look`, send('POST', { key: sceneKey, look: turn }))
        : await apiFetch(`/api/storyboards/${encodeURIComponent(board)}/motion/look/knobs`, send('POST', where === 'video' ? turn : where === 'back' ? { back: true } : { clear: true }));
      if (!res.ok) throw new Error((await res.json()).error ?? res.statusText);
      await loadMotionPlayback(board, { fresh: true });
      setNote(where === 'video' ? tr('Kept: the whole video draws in it.') : where === 'scene' ? `${tr('Kept for this scene')} (${sceneKey}).` : where === 'back' ? tr('Back to the knobs before.') : tr('Back to the values the look’s code gives.'));
      onTry(null); await read(); onKept();
    } catch (e) { setNote((e as Error).message); }
    setBusy('');
  };

  const paletteCall = async (body: object) => {
    const r = await apiFetch(`/api/storyboards/${encodeURIComponent(board)}/motion/look/palette`, send('POST', body)), j = await r.json();
    if (!r.ok) throw new Error(j.error ?? r.statusText);
    return j;
  };
  // the video's colours: frames of every take, reduced to what dominates them (a minute or so)
  const extract = async () => {
    setBusy('extract'); setNote(tr('Taking the palette from the video…'));
    try { const e = await paletteCall({ action: 'extract' }) as Extracted; setExtracted(e); setNote(`${tr('Taken from the video')}: ${e.swatches.length} ${tr('colours in')} ${e.frames} ${tr('frames')}.`); } catch (e) { setNote((e as Error).message); }
    setBusy('');
  };
  // a new palette from the agent, tried on the stage at once (it replaces an earlier try; nothing is kept until you keep it)
  const propose = async () => {
    setBusy('propose'); setNote(tr('The agent is choosing colours…'));
    try {
      const j = await paletteCall({ action: 'propose', brief, engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }) }) as { name: string; mood?: string; palette: Record<string, string> };
      setPalette(j.palette); setPick('');
      setNote(`${j.name}${j.mood ? `: ${j.mood}` : ''} (${Object.keys(j.palette).length} ${tr('colours changed, tried on the stage; nothing is kept yet')})`);
    } catch (e) { setNote((e as Error).message); }
    setBusy('');
  };

  if (error) return <section><p className="hint">{error}</p></section>;
  if (!knobs) return <section><p className="hint">{tr('Reading the look’s knobs…')}</p></section>;
  const control = (key: string) => {
    const v = tune[key] ?? base.tune[key];
    if (!live.has(key) || (typeof v !== 'number' && !(typeof v === 'string' && HEX.test(v)))) return null;
    if (typeof v === 'string') return <label key={key} className="mg-knob" title={TIPS[key] ? tr(TIPS[key]) : undefined}><span>{key}</span><input type="color" value={v} onChange={e => setTune(t => ({ ...t, [key]: e.target.value }))} /></label>;
    const [lo, hi, step] = RANGE[key] ?? [0, Math.max(1, Number(base.tune[key]) * 3), .01];
    return <label key={key} className="mg-knob" title={TIPS[key] ? tr(TIPS[key]) : undefined}><span>{key}</span>
      <input type="range" min={lo} max={hi} step={step} value={v} onChange={e => setTune(t => ({ ...t, [key]: Number(e.target.value) }))} />
      <output>{Number(v).toFixed(step < .01 ? 3 : step < 1 ? 2 : 0)}</output></label>;
  };
  // the groups with what this look has in them (the full panel adds the rest it reads under Other), and what is left out
  const grouped = new Set(groups.flatMap(([, keys]) => keys)), shows = (k: string) => control(k) !== null;
  const rest = compact ? [] : knobs.live.filter(k => !grouped.has(k) && !['backdrop', 'backdropGrain'].includes(k) && shows(k));
  const shown = [...groups, ...(rest.length ? [['Other', rest] as [string, string[]]] : [])].filter(([, keys]) => keys.some(shows));
  const skipped = compact ? [] : [...knobs.hidden.setByCode, ...knobs.hidden.overridden, ...knobs.hidden.unread].filter(k => typeof base.tune[k] === 'number' || HEX.test(String(base.tune[k])));
  // a look that offers backdrops (TUNE.backdrop, its names in TUNE.backdropNames 'A|B|C') gets them as one list to try
  const names = typeof base.tune.backdropNames === 'string' ? String(base.tune.backdropNames).split('|') : [];
  const backdrop = names.length && typeof (tune.backdrop ?? base.tune.backdrop) === 'number' ? Number(tune.backdrop ?? base.tune.backdrop) : null;
  return <section className={`mg-look${compact ? ' compact' : ''}`}>
    {!compact && <h3>{tr('Look')} <span className="mg-type">{knobs.look}</span></h3>}
    {!compact && <p className="hint">{knobs.turned ? `${tr('Turned')}: ${knobs.turned}` : tr('As the look is, with no turn.')}{knobs.hand ? ` · ${tr('knobs set by hand')}: ${Object.keys({ ...knobs.hand.tune, ...knobs.hand.palette }).length}` : ''} {tr('Changes show on the stage at once; nothing is kept until you keep it.')}</p>}
    {!compact && only !== 'palette' && backdrop !== null && <details open><summary>{tr('Backdrop')}</summary>
      <label className="mg-knob"><span>{tr('backdrop')}</span>
        <select value={backdrop} onChange={e => setTune(t => ({ ...t, backdrop: Number(e.target.value) }))}>{names.map((n, i) => <option key={n} value={i}>{n}</option>)}</select></label>
      {control('backdropGrain')}
    </details>}
    {only !== 'palette' && shown.map(([g, keys]) => <details key={g} open={compact || g === 'Light' || g === 'Satin'}><summary>{tr(g)}</summary>{keys.map(control)}</details>)}
    {only !== 'palette' && skipped.length > 0 && <p className="hint" title={skipped.join(', ')}>{skipped.length} {tr('knobs left out: the look’s code sets them itself or never reads them')}</p>}
    {only !== 'light' && <details open={compact}><summary>{tr('Palette')}</summary>
      <div className="mg-pal-bar">
        <button type="button" className="btn ghost" disabled={!!busy} onClick={() => void extract()} title={tr('Take the palette from the video: frames of every take, reduced to the colours that dominate them')}>{busy === 'extract' ? tr('Taking…') : tr('From video')}</button>
        <input type="text" value={brief} placeholder={tr('what you want, e.g. cooler, less yellow')} onChange={e => setBrief(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !busy && choice.ready) void propose(); }} />
        <button type="button" className="btn" disabled={!!busy || !choice.ready} onClick={() => void propose()} title={tr('Ask the agent for a new palette: a colour for every field, from your words and the video’s colours if they were taken')}>{busy === 'propose' ? tr('Thinking…') : tr('Propose')}</button>
      </div>
      <div className="mg-pal-label">{tr('Colours in the video')}<span>{extracted ? tr('click one, then a colour below to use it') : tr('press From video to take them')}</span></div>
      <div className="mg-pal-strip">{Array.from({ length: SWATCHES }, (_, i) => { const w = extracted?.swatches[i];
        return w ? <button key={i} type="button" className={`mg-sw${pick === w.hex ? ' on' : ''}`} style={{ background: w.hex }} title={`${w.hex} · ${(w.share * 100).toFixed(1)}% ${tr('of the video')}`} onClick={() => setPick(pick === w.hex ? '' : w.hex)} /> : <span key={i} className="mg-sw empty" />; })}</div>
      <div className="mg-pal-label">{tr('The look’s colours')}<span>{pick ? tr('click a colour to give it the picked one') : tr('click one to change it')}</span></div>
      <div className="mg-pal-groups">{(() => {
        const keys = Object.keys(base.palette).filter(k => HEX.test(String(base.palette[k]))), groups = new Map<string, string[]>();
        for (const k of keys) { const g = knobs.roles?.[k]?.role ?? tr('Other'); groups.set(g, [...groups.get(g) ?? [], k]); }
        const other = groups.get(tr('Other')); groups.delete(tr('Other')); if (other) groups.set(tr('Other'), other);
        return [...groups].map(([g, ks]) => <div key={g} className="mg-pal-group"><span title={knobs.roles?.[ks[0]]?.means}>{g}</span><div>{ks.map(k =>
          <input key={k} type="color" className={`mg-cell${palette[k] ? ' changed' : ''}${pick ? ' dropping' : ''}`} value={palette[k] ?? base.palette[k]} aria-label={k} title={k}
            onMouseEnter={() => setHover(k)} onClick={e => { if (pick) { e.preventDefault(); setPalette(p => ({ ...p, [k]: pick })); setPick(''); } }} onChange={e => setPalette(p => ({ ...p, [k]: e.target.value }))} />)}</div></div>);
      })()}</div>
      <p className="mg-pal-cap">{hover ? `${hover} ${palette[hover] ?? base.palette[hover]}${knobs.roles?.[hover] ? ` · ${knobs.roles[hover].means}` : ''}` : ' '}</p>
    </details>}
    <div className="mg-look-actions">
      <button type="button" className="btn" disabled={!tried || !!busy} onClick={() => void keep('video')}>{busy === 'video' ? tr('Keeping…') : tr('Keep for the whole video')}</button>
      {sceneKey && <button type="button" className="btn ghost" disabled={!tried || !!busy} onClick={() => void keep('scene')}>{tr('This scene only')}</button>}
      <button type="button" className="btn ghost" disabled={!tried || !!busy} onClick={() => { setTune({}); setPalette({}); }}>{tr('Undo changes')}</button>
      <button type="button" className="btn ghost" disabled={!knobs.earlier || !!busy} onClick={() => void keep('back')} title={tr('The knobs as they were kept before the last keep')}>{tr('Back')}</button>
      <button type="button" className="btn ghost" disabled={!knobs.hand || !!busy} onClick={() => void keep('clear')} title={tr('Take off every knob set by hand: the look draws as its code says')}>{tr('Code values')}</button>
    </div>
    {note && <p className="mg-note" role="status">{note}</p>}
  </section>;
}
