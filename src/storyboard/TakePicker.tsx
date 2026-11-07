// The take a scene plays, picked from the 2D animatic's player (the board's frame), as the Motion graph's "Plays in the
// video" picks it: each motion graph take of the scene, a shot through the scenes it spans, the one playing marked.
// Picked, a take plays in the video at once (a shot in every scene it spans); a take inside a shot plays only once the
// creator agrees to cut the shot around it, and no take takes a shot off every scene it spans.
import { ChevronUp } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { tr } from '../i18n/index.ts';
import { loadMotionPlayback } from '../mg/playback.ts';
import { motionApi } from './api.ts';
import { onServerEvent } from './dev-server.ts';
import { pad2, type StoryboardDoc } from './types.ts';

type Take = Awaited<ReturnType<typeof motionApi.takes>>['takes'][number];

/** A take's name as the creator gave it: what follows "@" in its key ("shot", "light"), or "first" for the scene's own. */
const nameOf = (key: string) => key.includes('@') ? key.slice(key.indexOf('@') + 1) : tr('first');

export function TakePicker({ doc, scene, playing: played }: {
  doc: StoryboardDoc; scene: string;
  /** The take the scene plays now, as the players have it (the motion playback), once they have it. */
  playing?: string;
}) {
  const [takes, setTakes] = useState<Take[] | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const at = useRef<HTMLDivElement>(null);
  const load = useCallback(() => motionApi.takes(doc.id).then(r => setTakes(r.takes), () => setTakes([])), [doc.id]);
  // the takes once, again when the scene plays another, and when the board's motion graph is saved anywhere (a copy
  // made in the chat, a take written)
  useEffect(() => { void load(); }, [played, load]);
  useEffect(() => onServerEvent<{ name: string }>('cs-motion:motion-changed', ({ name }) => { if (name === doc.id) void load(); }), [doc.id, load]);
  // the menu closes on a click elsewhere or Escape, and with the scene
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!at.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc); };
  }, [open]);
  useEffect(() => { setOpen(false); setError(''); }, [scene]);

  const spanOf = (t: Take) => t.span ?? [t.scene];
  const mine = (takes ?? []).filter(t => spanOf(t).includes(scene));
  if (!mine.length) return null;
  // what the players draw, or, until they have compiled the takes, what the board says plays
  const playing = played ?? mine.find(t => t.plays.includes(scene))?.key;
  const numberOf = (id: string) => doc.scenes.findIndex(x => x.id === id) + 1;
  /** The shot the scene plays inside now, where it plays one. */
  const shot = mine.find(t => t.key === playing && (t.span?.length ?? 1) > 1);
  const where = (t: Take) => {
    const s = spanOf(t);
    return s.length > 1 ? `${tr('one shot')} · ${tr('scenes')} ${pad2(numberOf(s[0]))}–${pad2(numberOf(s[s.length - 1]))}` : `${tr('scene')} ${pad2(numberOf(t.scene))}`;
  };
  const pick = async (key: string | null) => {
    if (key === (playing ?? null)) { setOpen(false); return; }
    const picked = key === null ? undefined : mine.find(t => t.key === key);
    const cuts = !!shot && !!picked && !shot.span!.every(id => spanOf(picked).includes(id));
    if (cuts && !confirm(tr('Scene {n} plays inside the shot {shot}. Play {take} here and cut the shot around it?', { n: pad2(numberOf(scene)), shot: nameOf(shot.key), take: nameOf(key!) }))) return;
    if (key === null && shot && !confirm(tr('This takes the shot {shot} off all {count} scenes it plays.', { shot: nameOf(shot.key), count: shot.span!.length }))) return;
    setBusy(true); setError('');
    try {
      await motionApi.play(doc.id, scene, key, cuts);
      await loadMotionPlayback(doc.id, { fresh: true });
      setOpen(false);
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };

  const label = playing ? nameOf(playing) : tr('none');
  return <div className="take-pick" ref={at}>
    <button type="button" aria-haspopup="menu" aria-expanded={open} disabled={busy} onClick={() => setOpen(o => !o)}
      title={tr('The take this scene plays in the video: pick another to play it here and wherever the video plays')}>
      {tr('Take')}: <b>{label}</b> <ChevronUp className="glyph" aria-hidden="true" />
    </button>
    {open && <div className="take-pick-menu" role="menu" aria-label={`${tr('Takes of scene')} ${pad2(numberOf(scene))}`}>
      {mine.map(t => <button key={t.key} type="button" role="menuitemradio" aria-checked={t.key === playing} disabled={busy} onClick={() => void pick(t.key)}>
        <b>{nameOf(t.key)}{t.key === playing && <> · {tr('plays')}</>}</b>
        <span>{where(t)}{t.dim === '3d' ? ' · 3D' : ''}</span>
      </button>)}
      <button type="button" role="menuitemradio" aria-checked={!playing} disabled={busy} onClick={() => void pick(null)}>
        <b>{tr('No take')}</b>
        <span>{tr('the scene plays its drawing, or its draft')}</span>
      </button>
      {error && <p className="hint warn-text" role="alert">{error}</p>}
    </div>}
  </div>;
}
