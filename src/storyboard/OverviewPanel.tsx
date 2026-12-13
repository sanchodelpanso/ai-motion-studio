// A video's overview: where it stands, step by step from the script to YouTube, each step with the page that does it,
// and the first step not done yet marked as the next one. Opens a board that has no page saved yet.
import { tr } from '../i18n/index.ts';
import { useEffect, useMemo, useState } from 'react';
import { Check, ChevronRight } from 'lucide-react';
import type { VoiceManifest } from '../voice/api.ts';
import type { SoundManifest } from '../sound/api.ts';
import { motionApi, shortsApi, type MotionLooks } from './api.ts';
import { finalReview } from './final-review.ts';
import { motionLookName } from './MotionLook.tsx';
import { isPause, timecode, type StoryboardDoc } from './types.ts';
import type { Workspace } from './Navigation.tsx';

interface Props {
  doc: StoryboardDoc;
  voice: VoiceManifest | null;
  sound: SoundManifest | null;
  /** For a video drawn from its motion graph: the scenes a chosen take plays in. */
  takes?: ReadonlySet<string>;
  onOpen(workspace: Workspace): void;
}

interface Step { id: string; title: string; done: boolean; state: string; open: Workspace; action: string }

export default function OverviewPanel({ doc, voice, sound, takes, onOpen }: Props) {
  const [looks, setLooks] = useState<MotionLooks | null>(null);
  const [video, setVideo] = useState<{ title?: string } | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    if (takes) motionApi.looks(doc.id).then(l => live && setLooks(l)).catch(() => {});
    shortsApi.get(doc.id).then(v => live && setVideo(v.setup.video ?? null)).catch(() => live && setVideo(null));
    return () => { live = false; };
  }, [doc.id, !!takes]);

  const steps = useMemo<Step[]>(() => {
    const n = doc.scenes.length;
    const parts = doc.scenes.flatMap(s => s.narration.filter(p => !isPause(p) && p.say.trim()));
    const silent = doc.scenes.filter(s => !s.narration.some(p => !isPause(p) && p.say.trim())).length;
    const clips = voice?.clips.length ?? 0;
    const look2d = doc.looks2d?.find(l => l.id === doc.look2d);
    const lookName = takes ? motionLookName(looks?.look, looks) ?? '' : look2d?.name ?? '';
    const staged = takes ? doc.scenes.filter(s => takes.has(s.id)).length : look2d ? doc.scenes.filter(s => look2d.scenes[s.id]?.code).length : 0;
    const open = finalReview(doc, voice, takes).flatMap(r => r.findings).filter(f => f.tone === 'fail' || f.tone === 'warn');
    const fails = open.filter(f => f.tone === 'fail').length;
    const effects = sound?.effects.length ?? 0;
    // Music is the board's track, or sections laid out in the cut (Editor), each from a track.
    const music = !!sound?.music || !!doc.edit?.music?.length;
    return [
      { id: 'script', title: tr('Script'), done: n > 0 && !silent, open: 'plan', action: tr('Open the plan'),
        state: silent ? tr('{s} of {n} scenes have no narration yet', { s: silent, n }) : tr('{n} scenes · {p} spoken parts', { n, p: parts.length }) },
      { id: 'voice', title: tr('Voice-over'), done: clips > 0, open: 'voice', action: tr('Open Voice-over'),
        state: clips ? tr('{c} lines spoken · {t}', { c: clips, t: timecode(doc.duration) }) : tr('Not spoken yet') },
      { id: 'look', title: tr('Look'), done: !!lookName, open: 'look', action: tr('Pick the look'),
        state: lookName || (takes && !looks ? '…' : tr('No look picked yet')) },
      { id: 'scenes', title: tr('Scenes'), done: n > 0 && staged === n, open: takes ? 'motion' : 'animatic', action: takes ? tr('Open the Motion graph') : tr('Open the 2D animatic'),
        state: staged === n ? tr('All {n} scenes have a picture', { n }) : tr('{s} of {n} scenes have a picture', { s: staged, n }) },
      { id: 'sound', title: tr('Music & effects'), done: music, open: 'sound', action: tr('Open Music & effects'),
        state: music ? effects ? tr('Music and {e} effects', { e: effects }) : tr('Music, no effects') : tr('No music yet') },
      { id: 'final', title: tr('Final review'), done: !fails, open: 'final', action: tr('Open Final review'),
        state: open.length ? tr('{f} to fix, {w} to check', { f: fails, w: open.length - fails }) : tr('Nothing left to fix') },
      { id: 'publish', title: tr('On YouTube'), done: !!video, open: 'tags', action: tr('Open YouTube'),
        state: video === undefined ? '…' : video ? video.title || tr('Linked to its upload') : tr('Not uploaded or linked yet') },
    ];
  }, [doc, voice, sound, takes, looks, video]);

  const next = steps.find(s => !s.done);
  const done = steps.filter(s => s.done).length;
  return <section className="overview" aria-labelledby="overview-h">
    <div className="overview-head">
      <h2 id="overview-h">{doc.title}</h2>
      <p>{timecode(doc.duration)} · {tr('{n} scenes', { n: doc.scenes.length })} · {tr('{d} of {t} steps done', { d: done, t: steps.length })}</p>
      <div className="overview-bar" aria-hidden="true">{steps.map(s => <i key={s.id} className={s.done ? 'done' : s === next ? 'next' : ''} />)}</div>
    </div>
    <ol className="overview-steps">
      {steps.map((s, i) => <li key={s.id} className={`${s.done ? 'done' : ''}${s === next ? ' next' : ''}`}>
        <button type="button" onClick={() => onOpen(s.open)}>
          <span className="overview-n" aria-hidden="true">{s.done ? <Check /> : i + 1}</span>
          <span className="overview-text"><strong>{s.title}</strong><span>{s.state}</span></span>
          {s === next ? <span className="go overview-go">{s.action}</span> : <ChevronRight className="overview-chev" aria-label={s.action} />}
        </button>
      </li>)}
    </ol>
  </section>;
}
