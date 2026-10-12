// A look made from a presentation: a new look in the library with a few of the deck's pictures as its own, and its
// art direction, parts and first applications (moments of the deck's own content) written by a run that reads them,
// so a video planned from a deck looks like the deck. With no deck at hand, or one whose pictures were not kept, a
// .pptx is picked here for its look alone.
import { tr } from '../i18n/index.ts';
import { useEffect, useRef, useState } from 'react';
import { andSpend } from '../agents/spend.ts';
import { newBoardApi, type ShotEngine } from '../storyboard/api.ts';
import { ENGINE_LABEL, type EngineChoice } from '../storyboard/engine.tsx';
import { took } from '../storyboard/run-state.tsx';
import { fitSlidePictures, pictureList } from '../storyboard/slide-pictures.ts';
import type { PresentationAttachment } from '../storyboard/types.ts';
import { DECK_APPLICATIONS, DECK_LOOK_PICTURES, libraryApi, type LibraryLook, type LookJob } from './library.ts';

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

/** A .pptx read for a model: its slides' words, and its pictures kept with the studio's sources, scaled to what a model reads. */
export async function readPptx(file: File): Promise<PresentationAttachment> {
  if (!/\.pptx$/i.test(file.name)) throw new Error(tr('Please attach a modern PowerPoint presentation in .pptx format.'));
  const { presentation } = await newBoardApi.parsePresentation({ filename: file.name, file });
  return fitSlidePictures(presentation);
}

interface Props {
  /** The deck the video is planned from, if there is one: its pictures are read where it kept them. */
  presentation?: PresentationAttachment;
  choice: EngineChoice;
  disabled?: boolean;
  /** What becomes of the look here, said before it is made: "It is picked for this video." */
  then: string;
  /** The look as written: in the library, to pick or to use. */
  onMade(look: LibraryLook): void | Promise<void>;
}

export default function DeckLook({ presentation, choice, disabled, then, onMade }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [attaching, setAttaching] = useState(false);
  const [reading, setReading] = useState<{ job: LookJob; pictures: number } | null>(null);
  const [said, setSaid] = useState('');
  const [error, setError] = useState('');
  const [now, setNow] = useState(Date.now());
  const made = useRef(onMade);
  made.current = onMade;

  // The run is the dev server's: it is followed until it ends, and it ends the same if this page closes.
  const look = reading?.job.look;
  useEffect(() => {
    if (!look) return;
    let stop = false;
    const tick = setInterval(() => setNow(Date.now()), 1000);
    (async () => {
      for (;;) {
        const s = await libraryApi.status(look).catch(() => null);
        if (stop) return;
        if (s?.job) setReading(r => r && { ...r, job: s.job! });
        else if (s) {
          setReading(null);
          if (!s.last?.ok) return setError(s.last?.error ?? tr('The look could not be read.'));
          try {
            const written = await libraryApi.get(look);
            setSaid(`“${written.name}” ${tr('is in the look library')} · ${took(s.last.seconds)}${andSpend(s.last.cost)}`);
            await made.current(written);
          } catch (e) { setError((e as Error).message); }
          return;
        }
        await sleep(1500);
      }
    })();
    return () => { stop = true; clearInterval(tick); };
  }, [look]);

  const kept = presentation ? pictureList(presentation) : [];
  const start = async (deck: PresentationAttachment) => {
    const pictures = pictureList(deck);
    if (!pictures.length) throw new Error(tr('That presentation has no pictures to read a look from.'));
    const { look: created, job } = await libraryApi.fromDeck({ engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }), filename: deck.filename, pictures, text: deck.summaryText, slides: deck.slideCount });
    setNow(Date.now());
    setReading({ job, pictures: created.versions[0].refs.length });
  };
  const begin = async (work: () => Promise<void>) => {
    setError(''); setSaid('');
    try { await work(); } catch (e) { setError((e as Error).message); }
  };
  const pick = (file: File) => begin(async () => {
    setAttaching(true);
    try { await start(await readPptx(file)); }
    finally { setAttaching(false); }
  });

  const off = disabled || attaching || !choice.ready || !choice.vision;
  const model = `${ENGINE_LABEL[choice.engine]} ${choice.model}`;
  return (
    <div className="deck-look">
      <div className="actions">
        {reading
          ? <button type="button" className="go stop" onClick={() => libraryApi.cancel(reading.job.look).catch(e => setError((e as Error).message))}>{tr('Stop')}</button>
          : <button type="button" className="quiet" disabled={off} title={!choice.vision ? tr('The model chosen cannot look at pictures') : undefined}
              onClick={() => kept.length ? begin(() => start(presentation!)) : input.current?.click()}>
              {attaching ? tr('Reading the presentation…') : kept.length ? tr('Make a look from the presentation\'s pictures') : tr('Make a look from a PowerPoint…')}
            </button>}
        <span className="hint" role="status">{reading
          ? `${tr('Reading {n} of the presentation\'s pictures', { n: reading.pictures })} (${reading.job.phase}) · ${ENGINE_LABEL[reading.job.engine as ShotEngine] ?? reading.job.engine} ${reading.job.model} · ${took((now - reading.job.started) / 1000)}`
          : said || `${kept.length
            ? tr('{n} of its {of} pictures become a new look in the library; {model} writes its art direction from them and plans {apps} applications from the deck\'s content: one call.', { n: Math.min(kept.length, DECK_LOOK_PICTURES), of: kept.length, model, apps: DECK_APPLICATIONS })
            : tr('Pick a .pptx: a few of its pictures become a new look in the library; {model} writes its art direction from them and plans {apps} applications from the deck\'s content.', { model, apps: DECK_APPLICATIONS })} ${then}`}</span>
      </div>
      {error && <p className="error">{error}</p>}
      <input ref={input} type="file" accept=".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation" hidden
        onChange={e => { const file = e.target.files?.[0]; e.target.value = ''; if (file) void pick(file); }} />
    </div>
  );
}
