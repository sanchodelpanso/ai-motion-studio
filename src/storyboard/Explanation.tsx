// The explanation as a whole, in the Plan tab: the entities it talks about and, scene by scene, what each does for
// the argument, what it assumes and establishes, and how it leads into the next. A plan from before planning v5
// has none of it and is prepared here first: a proposal from the engine that planned it, made against one
// revision, shown as the plan would read with it, and kept as one revision or dropped.
import { lang, tr } from '../i18n/index.ts';
import { andSpend } from '../agents/spend.ts';
import { useEffect, useState } from 'react';
import { planApi } from './api.ts';
import { applyPreparation, needsPreparation, type Preparation } from './prepare.ts';
import { usd } from './run-state.tsx';
import { Section } from './Sections.tsx';
import { beatsOf, isPause, pad2, partText, pauseSeconds, type Cue, type StoryboardDoc, type StoryScene } from './types.ts';

const when = (at: number) => new Date(at).toLocaleString(lang, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const clip = (text: string, n = 72) => text.length > n ? `${text.slice(0, n - 1)}…` : text;

/** What a cue lands with, in words: the part's opening words, as it starts or ends, and where the eye goes. */
function landing(scene: StoryScene, doc: StoryboardDoc, c: Cue): string {
  const a = c[2];
  if (!a) return `at ${c[0].toFixed(1)} s`;
  const part = scene.narration.find(n => n.id === a.part), eye = doc.entities?.find(e => e.id === a.attend)?.name;
  return `${a.at === 'end' ? 'as it ends' : 'with'} “${clip(part ? partText(part) : a.part, 48)}”${eye ? ` · eye on ${eye}` : ''}${a.inferred ? ' · inferred' : ''}`;
}

/** The things the explanation talks about, one cell each in a divided grid: what it stands for, the states it goes
 * through and the scenes whose beats put the eye on it. */
function Entities({ doc, onSeek }: { doc: StoryboardDoc; onSeek(index: number): void }) {
  if (!doc.entities?.length) return null;
  const seenIn = (id: string) => doc.scenes.flatMap((s, i) => [...beatsOf(s), ...(s.type ?? [])].some(c => c[2]?.attend === id) ? [i] : []);
  return <ul className="entity-grid" aria-label={tr('Entities')}>
    {doc.entities.map(e => {
      const scenes = seenIn(e.id);
      return <li key={e.id} className="entity-cell">
        <div className="field-label">{e.name}</div>
        {e.means ? <ul className="chips"><li className="chip"><span className="chip-text">{e.means}</span></li></ul> : <p className="brief-empty">{tr('Not specified')}</p>}
        {!!e.states?.length && <ol className="entity-states" aria-label={tr('States')}>
          {e.states.map((state, k) => <li key={k}>{state}</li>)}
        </ol>}
        {!!scenes.length && <div className="entity-scenes"><span>{tr('In focus in')}</span>
          {scenes.map(i => <button key={i} type="button" className="link" title={doc.scenes[i].title} onClick={() => onSeek(i)}>{tr('SC')} {pad2(i + 1)}</button>)}
        </div>}
      </li>;
    })}
  </ul>;
}

function Outline({ doc, details, onSeek }: { doc: StoryboardDoc; details: boolean; onSeek(index: number): void }) {
  return <>
    <Entities doc={doc} onSeek={onSeek} />
    <ol className="outline">
      {doc.scenes.map((s, i) => (
        <li key={s.id}>
          <div className="outline-head"><button className="link" onClick={() => onSeek(i)}>{tr('SC')} {pad2(i + 1)}</button> <b>{s.title}</b></div>
          {s.purpose ? <p>{s.purpose}</p> : <p className="hint">{tr('No purpose yet.')}</p>}
          {(!!s.assumes?.length || !!s.establishes?.length) && <p className="hint">
            {!!s.assumes?.length && <>{tr('Assumes:')} {s.assumes.join('; ')}. </>}
            {!!s.establishes?.length && <>{tr('Establishes:')} {s.establishes.join('; ')}.</>}
          </p>}
          {details && (
            <details>
              <summary className="hint">{tr('What its beats land with')}{s.narration.some(isPause) ? tr(', and its pauses') : ''}</summary>
              <ul className="outline-cues">
                {beatsOf(s).map((c, k) => <li key={`b${k}`}><span className="mono">{tr('beat')}</span> {c[1]} <span className="hint">· {landing(s, doc, c)}</span></li>)}
                {(s.type ?? []).map((c, k) => <li key={`t${k}`}><span className="mono">{tr('type')}</span> “{c[1]}” <span className="hint">· {landing(s, doc, c)}</span></li>)}
                {s.narration.filter(isPause).map(p => <li key={p.id}><span className="mono">{tr('pause')}</span> [{p.pause}] <span className="hint">· {p.reason ?? tr('no reason given')}, {Math.round(pauseSeconds(p) * 10) / 10} s</span></li>)}
              </ul>
            </details>
          )}
          {s.link && <p className={`outline-link${/^no link/i.test(s.link) ? ' missing' : ''}`}>{i < doc.scenes.length - 1 ? '↓ ' : '■ '}{s.link}</p>}
        </li>
      ))}
    </ol>
  </>;
}

interface Props {
  /** Its number among the overview's sections, when it is one of them. */
  n?: number;
  doc: StoryboardDoc;
  onRefresh(): void;
  onSeek(index: number): void;
}

export default function Explanation({ n, doc, onRefresh, onSeek }: Props) {
  const revision = doc.review?.revision ?? 0;
  const [proposal, setProposal] = useState<Preparation | null>(null);
  const [busy, setBusy] = useState<'' | 'preparing' | 'keeping'>('');
  const [error, setError] = useState('');
  useEffect(() => { planApi.preparation(doc.id).then(r => setProposal(r.proposal)).catch(() => setProposal(null)); }, [doc.id, revision]);

  const run = async (what: 'preparing' | 'keeping', work: () => Promise<unknown>) => {
    setBusy(what); setError('');
    try { await work(); } catch (e) { setError((e as Error).message); } finally { setBusy(''); }
  };
  const prepare = () => run('preparing', async () => setProposal(await planApi.prepare(doc.id)));
  const keep = () => proposal && run('keeping', async () => { await planApi.keepPreparation(doc.id, revision, proposal.id); setProposal(null); onRefresh(); });
  const discard = () => proposal && run('keeping', async () => { await planApi.discardPreparation(doc.id, proposal.id); setProposal(null); });

  const linked = doc.scenes.filter(s => s.purpose && s.link).length, needs = needsPreparation(doc);
  const stale = !!proposal && proposal.revision !== revision;

  return (
    <Section n={n} title="Explanation" className="explanation-sec" tip="The things the explanation talks about, named once and shown the same way in every scene. What each scene is for is under Selected scene."
      aside={<p className="sec-meta">{doc.entities?.length ?? 0} {tr('entities ·')} {linked} {tr('of')} {doc.scenes.length} {tr('scenes linked')}</p>}>
      {proposal ? <>
        <p className="hint">{tr('Proposed')} {when(proposal.at)} {tr('on revision')} {proposal.revision} · {proposal.guidance.engine} {proposal.guidance.model}{andSpend(proposal.cost)}{tr('. The plan as it would read with it; no word, beat or time changes.')}</p>
        {stale && <p className="hint warn-text">{tr('The plan has changed since (it is at revision')} {revision}{tr('): prepare it again to keep one.')}</p>}
        <div className="actions">
          <button className="go" disabled={!!busy || stale} onClick={keep}>{busy === 'keeping' ? tr('Keeping…') : tr('Keep it')}</button>
          <button className="quiet" disabled={!!busy} onClick={stale ? prepare : discard}>{stale ? tr('Prepare again') : tr('Discard')}</button>
        </div>
        <Outline doc={applyPreparation(doc, proposal)} details onSeek={onSeek} />
      </> : <>
        {needs && <>
          <p className="hint">{tr('This plan was written before plans named their entities, said what each scene is for and how it leads into the next, and anchored their beats to the narration. Review and visual direction read those. One call proposes them; nothing changes until you keep it.')}</p>
          <div className="actions">
            <button className="go" disabled={!!busy} onClick={prepare}>{busy === 'preparing' ? tr('Preparing…') : tr('Prepare for review')}</button>
            <span className="hint">{busy === 'preparing' ? tr('The engine that planned it is reading the whole plan; a few minutes.') : tr('Uses the engine that planned it, with today\'s guidance.')}</span>
          </div>
        </>}
        {(!needs || linked > 0) && <Entities doc={doc} onSeek={onSeek} />}
      </>}
      {error && <p className="error" role="alert">{error}</p>}
    </Section>
  );
}
