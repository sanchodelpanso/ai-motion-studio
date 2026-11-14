// The frame a board is made in (StoryboardDoc.frame): wide 16:9, vertical 9:16, square or 4:5. Picked on the Plan
// page and on New storyboard; its players, stills, the agents' frames and the export follow it at once. A 3D world is
// seen through the new frame as it stands; a scene already drawn in a 2D look keeps the layout it was drawn for until
// it is written again, and new takes are written for the frame.
import { useState } from 'react';
import { loadMotionPlayback } from '../mg/playback.ts';
import { boardApi } from './api.ts';
import { FPS_CHOICES, FRAMES, fpsOf, frameOf, framePreset, type StoryboardDoc } from './types.ts';
import { tr } from '../i18n/index.ts';

/** The frames as choices (a radio group): what New storyboard picks from before there is a board. */
export function FrameChoices({ value, disabled, onPick }: { value: [number, number]; disabled?: boolean; onPick(frame: [number, number]): void }) {
  const on = framePreset(value);
  return <div className="seg-btns frame-choices" role="radiogroup" aria-label={tr('Frame')}>
    {FRAMES.map(f => <button key={f.id} type="button" role="radio" aria-checked={on?.id === f.id} disabled={disabled} onClick={() => onPick(f.frame)} title={`${tr(f.name)} · ${f.frame[0]} × ${f.frame[1]}`}>
      <span className="frame-glyph" aria-hidden="true" style={{ aspectRatio: `${f.frame[0]} / ${f.frame[1]}` }} />{f.id}
    </button>)}
  </div>;
}

/** A board's frame, changed in place: saved on the board, its takes fetched again so the players draw them in it. */
export default function FramePicker({ doc, onChanged }: { doc: StoryboardDoc; onChanged(): void }) {
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const frame = frameOf(doc), preset = framePreset(frame);
  const pick = async (id: string) => {
    const f = FRAMES.find(x => x.id === id);
    if (!f || f.id === preset?.id) return;
    setBusy(true); setError('');
    try {
      await boardApi.patch(doc.id, { frame: f.frame });
      void loadMotionPlayback(doc.id, { fresh: true });
      onChanged();
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  return <span className="frame-picker">
    <select aria-label={tr('Frame')} value={preset?.id ?? 'own'} disabled={busy} onChange={e => void pick(e.target.value)}
      title={tr('The shape of the video: the players, stills, agents and export use it')}>
      {!preset && <option value="own">{frame[0]} × {frame[1]}</option>}
      {FRAMES.map(f => <option key={f.id} value={f.id}>{tr(f.name)}</option>)}
    </select>
    <span className="hint"> {tr('3D scenes follow it at once; scenes drawn in a 2D look keep their layout until written again.')}</span>
    {error && <span className="error" role="alert"> {error}</span>}
  </span>;
}

/**
 * A board's frame rate (StoryboardDoc.fps, 24 when it names none), changed in place: the timeline's frame grid,
 * frame steps and timecodes, and the rate an export starts on, follow it.
 */
export function FrameRatePicker({ doc, onChanged }: { doc: StoryboardDoc; onChanged(): void }) {
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const fps = fpsOf(doc);
  const pick = async (next: number) => {
    if (next === fps) return;
    setBusy(true); setError('');
    try { await boardApi.patch(doc.id, { fps: next }); onChanged(); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  return <span className="frame-picker">
    <select aria-label={tr('Frame rate')} value={fps} disabled={busy} onChange={e => void pick(Number(e.target.value))}
      title={tr('Frames a second: the timeline steps and shows frames at it, and an export starts at it')}>
      {FPS_CHOICES.map(r => <option key={r} value={r}>{r} {tr('fps')}</option>)}
    </select>
    {error && <span className="error" role="alert"> {error}</span>}
  </span>;
}
