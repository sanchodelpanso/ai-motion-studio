// A look made from a presentation: a new look in the library with a few of the deck's pictures as its own, and its
// art direction, parts and first applications (moments of the deck's own content) written by a run that reads them,
// so a video planned from a deck looks like the deck. With no deck at hand, or one whose pictures were not kept, a
// .pptx is picked here for its look alone.
import { tr } from '../i18n/index.ts';
import { useRef, useState } from 'react';
import { newBoardApi, type ShotEngine } from '../storyboard/api.ts';
import { ENGINE_LABEL, type EngineChoice } from '../storyboard/engine.tsx';
import { took } from '../storyboard/run-state.tsx';
import { fitSlidePictures, pictureList } from '../storyboard/slide-pictures.ts';
import type { PresentationAttachment } from '../storyboard/types.ts';
import { DECK_APPLICATIONS, DECK_LOOK_PICTURES, libraryApi, type LibraryLook } from './library.ts';
import { useNewLookRun } from './new-look-run.ts';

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
  /** How many of the deck's pictures the look being read was made with. */
  const [reading, setReading] = useState(0);
  const { job, said, error, now, begin, follow, stop } = useNewLookRun(onMade, tr('The look could not be read.'));

  const kept = presentation ? pictureList(presentation) : [];
  const start = async (deck: PresentationAttachment) => {
    const pictures = pictureList(deck);
    if (!pictures.length) throw new Error(tr('That presentation has no pictures to read a look from.'));
    const { look: created, job } = await libraryApi.fromDeck({ engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }), filename: deck.filename, pictures, text: deck.summaryText, slides: deck.slideCount });
    setReading(created.versions[0].refs.length);
    follow(job);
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
        {job
          ? <button type="button" className="go stop" onClick={stop}>{tr('Stop')}</button>
          : <button type="button" className="quiet" disabled={off} title={!choice.vision ? tr('The model chosen cannot look at pictures') : undefined}
              onClick={() => kept.length ? begin(() => start(presentation!)) : input.current?.click()}>
              {attaching ? tr('Reading the presentation…') : kept.length ? tr('Make a look from the presentation\'s pictures') : tr('Make a look from a PowerPoint…')}
            </button>}
        <span className="hint" role="status">{job
          ? `${tr('Reading {n} of the presentation\'s pictures', { n: reading })} (${job.phase}) · ${ENGINE_LABEL[job.engine as ShotEngine] ?? job.engine} ${job.model} · ${took((now - job.started) / 1000)}`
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
