// The voice-over to hear in the 2D animatic: the board's own, or one of its variants (a dub, src/storyboard/dub.ts, in the
// same voice and words but another delivery) to compare them with the picture playing. A small menu in the animatic's
// head row, by the Timeline; V in the player steps through them and Shift+V back, the playhead staying at the same
// moment, and the icon's tip shows the voice now playing for a moment after.
import { AudioLines, Check } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { tr } from '../i18n/index.ts';
import type { Dub, StoryboardDoc } from './types.ts';

export function VoiceMenu({ doc, dub, flash, onChoose }: { doc: StoryboardDoc; dub: Dub | null; /** Counts up each time the voice is changed from the keyboard. */ flash: number; onChoose(id: string): void }) {
  const menu = useRef<HTMLDetailsElement>(null);
  const [tipShown, setTipShown] = useState(false);
  useEffect(() => {
    if (!flash) return;
    setTipShown(true);
    const timer = setTimeout(() => setTipShown(false), 1800);
    return () => clearTimeout(timer);
  }, [flash]);
  const dubs = doc.dubs ?? [];
  const tip = dubs.length ? tr('Voice-over: {name}. V steps through the variants, Shift+V back.', { name: dub?.language ?? tr('Original voice') }) : tr('No voice-over variants yet: they are made on the Voice-over tab');
  // Always in its place: without variants it is shown off, as the Blender menu is when there is no 3D take.
  if (!dubs.length) return <button type="button" className="panel-toggle head-icon" disabled aria-label={tr('Voice-over variants')} data-tooltip={tip}><AudioLines /></button>;
  const options = [{ id: '', name: tr('Original voice'), about: tr('The voice-over of the video as it is') }, ...dubs.map(d => ({ id: d.id, name: d.language, about: d.voice.instructions ?? '' }))];
  return <details className="dropdown direction-menu voice-menu" ref={menu}>
    <summary className={`panel-toggle head-icon${tipShown ? ' show-tip' : ''}`} aria-pressed={!!dub} aria-label={tip} data-tooltip={tip}><AudioLines /></summary>
    <div className="direction-menu-panel" role="menu" aria-label={tr('Voice-over variants')}>
      {options.map(o => {
        const on = o.id === (dub?.id ?? '');
        return <button key={o.id || 'original'} type="button" role="menuitemradio" aria-checked={on} className="direction-tool" title={o.about || undefined}
          onClick={() => { menu.current?.removeAttribute('open'); if (!on) onChoose(o.id); }}>
          <span className="menu-check" aria-hidden="true">{on && <Check />}</span>{o.name}
        </button>;
      })}
    </div>
  </details>;
}
