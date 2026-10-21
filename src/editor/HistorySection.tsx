// The history of the cut (docs/editor-implementation-plan.md, ED-14 step 11): the steps saved from the Editor, kept on
// disk with the edit layer each one left (tools/edit-history.ts), so the cut can go back to any of them after the page
// was closed. Going back is a step of its own, which undo takes back.
import { useEffect, useState } from 'react';
import { lang, tr } from '../i18n/index.ts';
import type { StoryEdit } from '../storyboard/types.ts';
import { editApi, type EditStep } from './api.ts';
import type { EditCut } from './controls.tsx';

const when = (at: number) => new Date(at).toLocaleString(lang, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
/** The newest steps listed until the rest are asked for. */
const SHOWN = 8;

/** `saved` is the edit layer as last saved (not the one being dragged): the list is read again when it changes. */
export function HistorySection({ board, saved, onEdit }: { board: string; saved: StoryEdit | undefined; onEdit: EditCut }) {
  const [steps, setSteps] = useState<EditStep[] | null>(null), [all, setAll] = useState(false), [error, setError] = useState('');
  const now = JSON.stringify(saved ?? null);
  useEffect(() => {
    let live = true;
    editApi.history(board).then(h => { if (live) { setSteps(h.steps); setError(''); } }, e => { if (live) setError((e as Error).message); });
    return () => { live = false; };
  }, [board, now]);
  if (!steps?.length && !error) return null;
  const list = steps ?? [];
  return <>
    <div className="field-label">{tr('History')}<span>{list.length} {list.length === 1 ? tr('step saved') : tr('steps saved')}</span></div>
    {error && <p className="error">{error}</p>}
    <ol className="edit-history" aria-label={tr('Steps saved, newest first')}>
      {(all ? list : list.slice(0, SHOWN)).map((s, i) => {
        const here = JSON.stringify(s.after) === now, more = s.edits - 1;
        return <li key={`${s.at}-${i}`} className={here ? 'here' : undefined}>
          <span className="when">{when(s.at)}</span>
          <span className="what" title={s.what.join('\n')}>{s.what[0] ?? tr('An edit')}{more > 0 ? ` ${tr('and')} ${more} ${tr('more')}` : ''}</span>
          {here ? <span className="now">{tr('now')}</span>
            : <button type="button" className="quiet" title={tr('The cut as this step left it. Undo comes back.')} onClick={() => onEdit([{ op: 'set', edit: s.after }])}>{tr('Go back')}</button>}
        </li>;
      })}
    </ol>
    {list.length > SHOWN && <button type="button" className="quiet" onClick={() => setAll(a => !a)}>{all ? tr('Only the newest') : `${tr('All')} ${list.length} ${tr('steps')}`}</button>}
  </>;
}
