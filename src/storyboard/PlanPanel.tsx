// The plan's review: the brief it was planned from, its explanation, and what is still open in it.
// This is where the plan as a whole is judged.
import { tr } from '../i18n/index.ts';
import { useState } from 'react';
import { planApi, type FindingRequest } from './api.ts';
import { planProblems } from './edit.ts';
import Explanation from './Explanation.tsx';
import PlanBrief from './PlanBrief.tsx';
import { planText } from './plan-text.ts';
import { CopyButton } from './SelectedScenePlan.tsx';
import { durationOf, isPause, pad2, timecode, type StoryboardDoc } from './types.ts';
import FramePicker, { FrameRatePicker } from './FramePicker.tsx';


interface Props {
  doc: StoryboardDoc;
  onRefresh(): void;
  onSeek(index: number): void;
}

export default function PlanPanel({ doc, onRefresh, onSeek }: Props) {
  const b = doc.brief, review = doc.review;
  const [error, setError] = useState('');

  const name = (id: string) => { if (id === '$board') return 'Board'; const i = doc.scenes.findIndex(s => s.id === id); return i < 0 ? id : `SC ${pad2(i + 1)}`; };
  const change = async (request: FindingRequest) => {
    setError('');
    try { await planApi.findings(doc.id, request); onRefresh(); return true; } catch (e) { setError((e as Error).message); return false; }
  };
  const resolve = (id: string) => {
    const why = prompt('Settled. Say why no change was needed, or leave this empty if the plan was changed to fix it:');
    if (why !== null) change({ resolve: { id, ...(why.trim() && { why }) } });
  };
  // The plan's status in the header comes from these; an open factual finding (from an accepted educator note) is
  // listed so it can be settled without regenerating.
  const problems = b ? planProblems(doc) : [];
  const openFactual = (review?.findings ?? []).filter(f => f.kind === 'factual' && !f.resolved);

  return (
    <section aria-labelledby="plan-h" className="plan">
      <div className="sec-head">
        <h2 className="sec" id="plan-h">{tr('Storyboard overview')}</h2>
        {!!doc.scenes.length && <CopyButton label="Copy plan" tip="Copy the whole plan to the clipboard: the brief, then every chapter's scenes with their role, narration, what viewers see, on-screen text, must preserve and open comments" text={() => planText(doc)} />}
      </div>
      <p className="plan-frame"><b>{tr('Frame')}</b> <FramePicker doc={doc} onChanged={onRefresh} /></p>
      <p className="plan-frame"><b>{tr('Frame rate')}</b> <FrameRatePicker doc={doc} onChanged={onRefresh} /></p>
      {!b && <p className="hint">{tr('This storyboard was not planned from a brief. Its scenes can still be edited by hand, and each edit is kept below.')}</p>}
      {!b && <SceneOutline doc={doc} onSeek={onSeek} />}

      {b ? <PlanBrief brief={b} lede={doc.lede} explanation={<Explanation n={4} doc={doc} onRefresh={onRefresh} onSeek={onSeek} />} />
        : <div className="plan-brief new-main sections"><Explanation doc={doc} onRefresh={onRefresh} onSeek={onSeek} /></div>}



      {!!problems.length && (
        <div className="shot" id="plan-problems">
          <div className="shot-head"><h3>{tr('Open problems')}</h3><span className="state warn-text">{problems.length} {tr('before the plan is ready')}</span></div>
          <ul className="blockers">{problems.map(x => <li key={x}>{x}</li>)}</ul>
          {!!openFactual.length && <ul className="findings">{openFactual.map(f => <li key={f.id} className="finding factual">
            <span className="badge">{tr('Open')}</span>
            <div><p>{f.text}</p>{!!f.scenes?.length && <p className="hint">{f.scenes.map(id => <button key={id} className="link" onClick={() => onSeek(doc.scenes.findIndex(s => s.id === id))}>{name(id)}</button>)}</p>}</div>
            <div className="finding-actions"><button className="quiet" onClick={() => resolve(f.id)}>{tr('Settle')}</button></div>
          </li>)}</ul>}
        </div>
      )}
      {error && <p className="error" role="alert">{error}</p>}

    </section>
  );
}

/** Every scene of a storyboard with no brief, chapter by chapter: when it plays, what is said, what is seen. A click opens it. */
function SceneOutline({ doc, onSeek }: { doc: StoryboardDoc; onSeek(index: number): void }) {
  return <div className="scene-outline">
    {doc.chapters.map((c, ci) => {
      const scenes = doc.scenes.map((s, i) => ({ s, i })).filter(x => x.s.chapter === c.id);
      if (!scenes.length) return null;
      return <section key={c.id} className="scene-outline-chapter" aria-label={c.title}>
        <h3><span>{ci + 1}</span> {c.title}</h3>
        <ol>
          {scenes.map(({ s, i }) => {
            const said = s.narration.filter(n => !isPause(n)).map(n => (n as { say: string }).say).join(' ');
            return <li key={s.id}>
              <button type="button" onClick={() => onSeek(i)} title={tr('Open scene {n}', { n: pad2(i + 1) })}>
                <span className="so-n">{pad2(i + 1)}</span>
                <span className="so-body">
                  <span className="so-title">{s.title} <span className="so-time">{timecode(s.start)} · {durationOf(s).toFixed(1)} s</span></span>
                  {said && <span className="so-said">{said}</span>}
                  {!!s.visuals.length && <span className="so-seen">{s.visuals.join(' · ')}</span>}
                </span>
              </button>
            </li>;
          })}
        </ol>
      </section>;
    })}
  </div>;
}
