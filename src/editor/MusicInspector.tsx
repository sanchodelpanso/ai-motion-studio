// The Editor's music and effects (docs/editor-implementation-plan.md, ED-10): the Inspector of a music cue and of a sound
// effect, and the cut's music, where tracks of the board's library are placed over sections of the video, or made for
// one. A cue placed over a section (a scene or a chapter, or the whole video) follows it when the cut moves.
import { useState } from 'react';
import { tr } from '../i18n/index.ts';
import { soundApi, soundUrl, type SoundAsset, type SoundProvider, type SoundStatus } from '../sound/api.ts';
import { pad2, timecodeTenths, type MusicCue, type SectionRef, type StoryboardDoc } from '../storyboard/types.ts';
import { Fader, formatDb, type EditCut } from './controls.tsx';
import { musicCue } from './EditorTimeline.tsx';
import { sectionSpan, type Program } from './program.ts';
import type { Selection } from './useCut.ts';

const secs = (n: number) => `${n.toFixed(2)} s`;
const signedSecs = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toFixed(2)} s`;
const name = (file: string) => file.split('/').pop() ?? file;

/** The sections a cue can be placed over: the whole video, each chapter and each scene. */
function sections(doc: StoryboardDoc): { value: string; label: string; anchor: MusicCue['anchor'] }[] {
  const first = doc.scenes[0]?.id, last = doc.scenes.at(-1)?.id;
  return [
    ...(first && last ? [{ value: 'video', label: tr('The whole video'), anchor: { from: { scene: first }, to: { scene: last } } }] : []),
    ...doc.chapters.filter(c => doc.scenes.some(s => s.chapter === c.id)).map(c => ({ value: `chapter:${c.id}`, label: `${tr('Chapter')}: ${c.title || c.name}`, anchor: { from: { chapter: c.id } } })),
    ...doc.scenes.map((s, i) => ({ value: `scene:${s.id}`, label: `${tr('SC')} ${pad2(i + 1)} ${s.short || s.title}`, anchor: { from: { scene: s.id } } })),
  ];
}
const refValue = (r: SectionRef) => r.scene ? `scene:${r.scene}` : `chapter:${r.chapter}`;
const sectionValue = (doc: StoryboardDoc, anchor?: MusicCue['anchor']) => {
  if (!anchor) return 'free';
  const first = doc.scenes[0]?.id, last = doc.scenes.at(-1)?.id;
  if (anchor.from.scene === first && anchor.to?.scene === last) return 'video';
  return !anchor.to ? refValue(anchor.from) : 'free';
};

/** A new cue's id: unique, and readable in the edit layer. */
const cueId = () => `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

/** A cue placed over a section, crossing over with music it meets there. */
export function placeCue(doc: StoryboardDoc, program: Program, asset: string, anchor: NonNullable<MusicCue['anchor']>): MusicCue {
  const at = sectionSpan(doc, anchor.from, anchor.to) ?? [0, program.duration];
  const meets = program.music.some(m => m.start < at[0] - 0.01 && m.end >= at[0] - 0.01);
  return { id: cueId(), asset, start: at[0], end: at[1], anchor, loop: true, ...(meets && { crossfade: 2 }) };
}

export function MusicInspector({ board, doc, program, library, cue: id, onEdit }: {
  board: string; doc: StoryboardDoc; program: Program; library: SoundAsset[]; cue: string; onEdit: EditCut;
}) {
  const cue = musicCue(doc, program, id), piece = program.music.find(m => m.cue === id);
  if (!cue || !piece) return <p className="hint">{tr('This music is not in the cut any more.')}</p>;
  const set = (change: Partial<MusicCue>, preview = false) => onEdit([{ op: 'music', cue: { ...cue, ...change } }], preview);
  const length = piece.end - piece.start, i = program.music.indexOf(piece), last = doc.scenes.at(-1);
  const options = sections(doc), value = sectionValue(doc, cue.anchor);
  return <>
    <div className="field-label">{tr('Music')}<span>{timecodeTenths(piece.start)}–{timecodeTenths(piece.end)} · {secs(length)}</span></div>
    <label className="vfield"><span className="field-label">{tr('Track')}</span>
      <select value={cue.asset} onChange={e => set({ asset: e.target.value })}>
        {[...new Set([cue.asset, ...library.map(t => t.file)])].map(f => <option key={f} value={f}>{name(f)}{library.find(t => t.file === f)?.prompt ? ` · ${library.find(t => t.file === f)!.prompt.slice(0, 50)}` : ''}</option>)}
      </select></label>
    <audio className="track-preview" controls preload="none" src={soundUrl(board, cue.asset)} />
    <label className="vfield"><span className="field-label">{tr('Plays over')}<span>{cue.anchor ? tr('follows the section when the cut moves') : tr('fixed times')}</span></span>
      <select value={value} onChange={e => { const o = options.find(x => x.value === e.target.value); if (o?.anchor) set({ anchor: o.anchor }); else { const { anchor: _, ...free } = cue; onEdit([{ op: 'music', cue: { ...free, start: piece.start, end: piece.end } }]); } }}>
        <option value="free">{tr('Its own times')} ({timecodeTenths(piece.start)}–{timecodeTenths(piece.end)})</option>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select></label>
    <Fader label={tr('Level')} value={cue.gain ?? 0} min={-30} max={6} reset={0} format={formatDb} onChange={(gain, p) => set({ gain }, p)} />
    <Fader label={tr('Fade in')} value={cue.fadeIn ?? 0} min={0} max={Math.max(0.5, +(Math.min(10, length / 2)).toFixed(1))} step={0.05} reset={0} format={secs} onChange={(fadeIn, p) => set({ fadeIn }, p)} />
    <Fader label={tr('Fade out')} value={cue.fadeOut ?? 0} min={0} max={Math.max(0.5, +(Math.min(10, length / 2)).toFixed(1))} step={0.05} reset={0} format={secs} onChange={(fadeOut, p) => set({ fadeOut }, p)} />
    {i > 0 && <Fader label={tr('Crossfade')} value={cue.crossfade ?? 0} min={0} max={6} step={0.1} reset={2} format={secs} onChange={(crossfade, p) => set({ crossfade }, p)} />}
    <label className="check"><input type="checkbox" checked={cue.loop ?? false} onChange={e => set({ loop: e.target.checked })} />{tr('Loop the track to fill the section')}</label>
    <label className="check"><input type="checkbox" checked={cue.duck ?? true} onChange={e => set({ duck: e.target.checked })} />{tr('Lower it while the voice speaks')}</label>
    <div className="actions">
      {last && piece.end >= last.end - 0.05 && <button type="button" className="quiet" onClick={() => set({ fadeOut: +Math.min(last.end - last.start, length / 2).toFixed(2) })}>{tr('Fade out over the last scene')}</button>}
      <button type="button" className="quiet" onClick={() => onEdit([{ op: 'musicRemove', id }])}>{tr('Take it out of the cut')}</button>
    </div>
  </>;
}

export function EffectInspector({ board, doc, program, effects, id, onEdit }: {
  board: string; doc: StoryboardDoc; program: Program; effects: { id: string; text: string; prompt: string; file: string }[]; id: string; onEdit: EditCut;
}) {
  const made = effects.find(e => e.id === id), piece = program.effects.find(e => e.id === id), e = doc.edit?.effects?.[id] ?? {};
  if (!made) return <p className="hint">{tr('This sound effect is not in the cut any more.')}</p>;
  const set = (field: 'gain' | 'offset', v: number, preview: boolean) => onEdit([{ op: 'effect', id, set: { [field]: v } }], preview);
  return <>
    <div className="field-label">{tr('Sound effect')}<span>{piece ? timecodeTenths(piece.start) : tr('muted')}</span></div>
    <p className="said">{made.text}</p>
    <audio className="track-preview" controls preload="none" src={soundUrl(board, made.file)} />
    <Fader label={tr('Level')} value={e.gain ?? 0} min={-30} max={12} reset={0} format={formatDb} onChange={(v, p) => set('gain', v, p)} />
    <Fader label={tr('Offset')} value={e.offset ?? 0} min={-2} max={2} step={0.01} reset={0} format={signedSecs} onChange={(v, p) => set('offset', v, p)} />
    <label className="check"><input type="checkbox" checked={!!e.mute} onChange={x => onEdit([{ op: 'effect', id, set: { mute: x.target.checked || null } }])} />{tr('Leave it out of the cut')}</label>
    <button type="button" className="quiet" disabled={!doc.edit?.effects?.[id]} onClick={() => onEdit([{ op: 'effect', id, reset: true }])}>{tr('Back as it was')}</button>
  </>;
}

/** The cut's music, in the Inspector of the whole cut: what is placed, placing a track of the library, making one. */
export function MusicSection({ board, doc, program, sound, time, onEdit, onSelect, onSound }: {
  board: string; doc: StoryboardDoc; program: Program; sound: SoundStatus | null; time(): number;
  onEdit: EditCut; onSelect(selection: Selection | null): void; onSound(): Promise<unknown>;
}) {
  const library = sound?.manifest?.library ?? [], options = sections(doc);
  const here = () => { const t = time(), i = doc.scenes.findIndex(s => t >= s.start && t < s.end); return i >= 0 ? `scene:${doc.scenes[i].id}` : 'video'; };
  const [where, setWhere] = useState(''), [track, setTrack] = useState(''), [prompt, setPrompt] = useState(''), [provider, setProvider] = useState<SoundProvider>('local');
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const section = options.find(o => o.value === (where || here())) ?? options[0];
  const place = (asset: string) => { if (section?.anchor) onEdit([{ op: 'music', cue: placeCue(doc, program, asset, section.anchor) }]); };
  const make = async () => {
    if (!section?.anchor) return;
    const at = sectionSpan(doc, section.anchor.from, section.anchor.to) ?? [0, program.duration];
    setBusy(true); setError('');
    // Made a little longer than the section, so its fades have room.
    // The new track is the library's last; the board's track stays as it was.
    try { const m = await soundApi.music(board, prompt.trim(), Math.ceil(at[1] - at[0] + 2), provider, true); await onSound(); const made = m.library?.at(-1); if (made) place(made.file); }
    catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  const ready = sound?.providers?.[provider];
  return <>
    <div className="field-label">{tr('Music')}<span>{program.music.length} {program.music.length === 1 ? tr('cue') : tr('cues')}</span></div>
    {!!program.music.length && <ul className="plan-list">{program.music.map(m => <li key={m.cue}>
      <button type="button" className="link" onClick={() => onSelect({ kind: 'music', cue: m.cue })}>{name(m.file)}</button><span>{timecodeTenths(m.start)}–{timecodeTenths(m.end)}</span></li>)}</ul>}
    <form className="range-row" onSubmit={e => { e.preventDefault(); if (track) place(track); }}>
      <select aria-label={tr('Section to place music over')} value={section?.value ?? ''} onChange={e => setWhere(e.target.value)}>{options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
      <select aria-label={tr('Track of the library')} value={track} onChange={e => setTrack(e.target.value)}>
        <option value="">{library.length ? tr('A track…') : tr('No tracks yet')}</option>
        {library.map(t => <option key={t.file} value={t.file}>{name(t.file)}{t.prompt ? ` · ${t.prompt.slice(0, 40)}` : ''}</option>)}
      </select>
      <button type="submit" disabled={!track || !section}>{tr('Place')}</button>
    </form>
    {!doc.edit?.music && !!program.music.length && <p className="hint">{tr('Placing music replaces the board’s track that loops under the whole video.')}</p>}
    <details className="make-music">
      <summary>{tr('Make music for this section')}</summary>
      <textarea rows={3} value={prompt} maxLength={4100} placeholder={sound?.manifest?.music?.prompt ?? tr('Warm minimal underscore, curious, leaves room for narration…')} onChange={e => setPrompt(e.target.value)} aria-label={tr('Music direction')} />
      <div className="choice-row" role="radiogroup" aria-label={tr('Audio generator')}>
        {(['local', 'elevenlabs'] as const).map(p => <label key={p} className="check"><input type="radio" name="music-provider" checked={provider === p} onChange={() => setProvider(p)} />{p === 'local' ? tr('Stable Audio 3') : tr('ElevenLabs')}</label>)}
      </div>
      {ready && !ready.ready && <p className="hint warn">{ready.problem}</p>}
      <button type="button" disabled={busy || !prompt.trim() || !ready?.ready || !section} onClick={make}>{busy ? tr('Making the track…') : tr('Make and place it')}</button>
      {error && <p className="error">{error}</p>}
    </details>
  </>;
}
