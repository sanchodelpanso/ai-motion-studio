// A look made for a storyboard from its plan: a new look in the library whose art direction, parts and first
// applications (moments of the video's own scenes) a run writes for that video, from what it explains, to whom, and
// what its colours mean, steered by what the creator says of the colours and style they want. From a storyboard it is
// made for that one; in the library, any storyboard is picked, from a panel opened on demand.
import { tr } from '../i18n/index.ts';
import { useEffect, useState } from 'react';
import { boardApi, type ShotEngine, type StoryboardSummary } from '../storyboard/api.ts';
import { ENGINE_LABEL, EngineNote, type EngineChoice } from '../storyboard/engine.tsx';
import { took } from '../storyboard/run-state.tsx';
import { BOARD_APPLICATIONS, MAX_LOOK_PREFS, libraryApi, type LibraryLook } from './library.ts';
import { useNewLookRun } from './new-look-run.ts';

interface Props {
  /** The storyboard it is made for. Left out, one is picked here, in a panel a button opens. */
  board?: { id: string; title: string };
  choice: EngineChoice;
  disabled?: boolean;
  /** What becomes of the look here, said before it is made: "It becomes this storyboard's look." */
  then: string;
  /** The look as written: in the library, to open or to use. */
  onMade(look: LibraryLook): void | Promise<void>;
}

export default function BoardLook({ board, choice, disabled, then, onMade }: Props) {
  const [open, setOpen] = useState(!!board);
  const [boards, setBoards] = useState<StoryboardSummary[] | null>(null);
  const [picked, setPicked] = useState('');
  const [prefs, setPrefs] = useState('');
  const { job, said, error, setError, now, begin, follow, stop } = useNewLookRun(onMade, tr('The look could not be written.'));

  // Picked here: every storyboard that reads, the first picked until another is.
  useEffect(() => {
    if (board || !open || boards) return;
    boardApi.list().then(list => {
      const usable = list.filter(b => !b.error && b.scenes > 0);
      setBoards(usable);
      setPicked(p => p || usable[0]?.name || '');
    }).catch(e => setError((e as Error).message));
  }, [board, open, boards]);

  const id = board?.id ?? picked;
  const title = board?.title ?? boards?.find(b => b.name === picked)?.title ?? '';
  const start = () => begin(async () => {
    const { job } = await libraryApi.fromBoard({ engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }), board: id, prefs });
    follow(job);
  });

  if (!open) return <button type="button" className="quiet board-look-start" onClick={() => setOpen(true)}>{tr('Make a look from a storyboard\'s plan…')}</button>;
  const model = `${ENGINE_LABEL[choice.engine]} ${choice.model}`;
  const busy = !!job || !!disabled;
  return (
    <div className="board-look" role="group" aria-label={tr('A look made from a storyboard\'s plan')}>
      <div className="field-label">{board ? tr('A new look for this video') : tr('A look from a storyboard\'s plan')}
        <span>{tr('Written from the plan: what it explains, to whom, its scenes and what its colours mean')}</span></div>
      {!board && (boards?.length === 0
        ? <p className="hint">{tr('No storyboards yet.')} <a href="/new-storyboard.html">{tr('Plan one')}</a></p>
        : <select aria-label={tr('Storyboard')} value={picked} disabled={busy || !boards} onChange={e => setPicked(e.target.value)}>
          {!boards && <option value="">{tr('Loading storyboards…')}</option>}
          {boards?.map(b => <option key={b.name} value={b.name}>{b.title} · {tr('{n} scenes', { n: b.scenes })}</option>)}
        </select>)}
      <textarea rows={2} value={prefs} maxLength={MAX_LOOK_PREFS} disabled={busy} onChange={e => setPrefs(e.target.value)}
        aria-label={tr('Colours and style you would like')}
        placeholder={tr('Optional: the colours and style you would like. e.g. Warm pastels with one coral accent; chalk on a dark board; rounded friendly shapes; no gradients.')} />
      {!board && <EngineNote choice={choice} />}
      <div className="actions">
        {job
          ? <button type="button" className="go stop" onClick={stop}>{tr('Stop')}</button>
          : <button type="button" className={board ? 'quiet' : 'go'} disabled={busy || !choice.ready || !id} onClick={start}>
            {board ? tr('Make a look from this storyboard\'s plan') : tr('Make the look')}</button>}
        {!board && !job && <button type="button" className="quiet" onClick={() => { setOpen(false); setError(''); }}>{tr('Cancel')}</button>}
        <span className="hint" role="status">{job
          ? `${tr('Writing a look for “{title}”', { title })} (${job.phase}) · ${ENGINE_LABEL[job.engine as ShotEngine] ?? job.engine} ${job.model} · ${took((now - job.started) / 1000)}`
          : said || `${tr('{model} writes a new look for the library from the storyboard\'s plan, in the colours and style you ask for, and plans {apps} applications of it from the video\'s scenes: one call.', { model, apps: BOARD_APPLICATIONS })} ${then}`}</span>
      </div>
      {error && <p className="error">{error}</p>}
    </div>
  );
}
