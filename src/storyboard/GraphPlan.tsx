// The Plan page of a storyboard planned as a motion graph (MG-20): the plan is data, so this shows what it is made of
// and nothing more. Its look and approach, the brief's topic and notes, and every scene: its narration with tags, the
// things on screen a line each, and its length. Both are edited in place; an edit is one revision of the plan, and
// the scene plays its draft again at once (as placeholders until a take plays it).
import { useEffect, useState } from 'react';
import { tr } from '../i18n/index.ts';
import { andSpend } from '../agents/spend.ts';
import FramePicker, { FrameRatePicker } from './FramePicker.tsx';
import { motionLookName } from './MotionLook.tsx';
import { motionApi, newBoardApi, planApi, type ApproachSummary, type MotionLooks } from './api.ts';
import { draftLines, scriptOf } from './graph-plan.ts';
import { CopyButton } from './SelectedScenePlan.tsx';
import { durationOf, pad2, timecode, type DraftNode, type StoryboardDoc, type StoryScene } from './types.ts';
import { planText } from './plan-text.ts';

const NODE_LINE = /^([a-z][a-z0-9-]*)\s*·\s*([a-z][a-z0-9-]*)\s*·\s*(.*?)(?:\s*·\s*(\{.*\}))?\s*$/;

/** The nodes as lines, "id · type · about" with "· {params}" when it has any: what the creator edits. */
const nodesText = (s: StoryScene) => (s.draft?.nodes ?? []).map(n => `${n.id} · ${n.type} · ${n.about}${n.params ? ` · ${JSON.stringify(n.params)}` : ''}`).join('\n');
function readNodes(text: string): { nodes?: DraftNode[]; error?: string } {
  const nodes: DraftNode[] = [];
  for (const [k, line] of text.split('\n').map(l => l.trim()).filter(Boolean).entries()) {
    const m = NODE_LINE.exec(line);
    if (!m) return { error: `Line ${k + 1} is not "id · type · what it is" (with "· {params}" at the end, if it has any).` };
    let params: DraftNode['params'];
    if (m[4]) { try { params = JSON.parse(m[4]); } catch { return { error: `Line ${k + 1}: its params are not JSON.` }; } }
    nodes.push({ id: m[1], type: m[2], about: m[3], ...(params && { params }) });
  }
  return { nodes };
}

function SceneCard({ doc, scene, index, onRefresh, onSeek }: { doc: StoryboardDoc; scene: StoryScene; index: number; onRefresh(): void; onSeek(i: number): void }) {
  const [script, setScript] = useState(scriptOf(scene)), [nodes, setNodes] = useState(nodesText(scene));
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  useEffect(() => { setScript(scriptOf(scene)); setNodes(nodesText(scene)); }, [scene]);
  const changed = script !== scriptOf(scene) || nodes !== nodesText(scene);
  const save = async () => {
    const read = readNodes(nodes);
    if (read.error) { setError(read.error); return; }
    setBusy(true); setError('');
    try {
      const edit = { ...(script !== scriptOf(scene) && { script }), ...(nodes !== nodesText(scene) && { nodes: read.nodes }) };
      const r = await planApi.edit(doc.id, { revision: doc.review?.revision ?? 0, scene: scene.id, edit, note: 'Edited on the Plan page' });
      if (r.warnings.length) setError(r.warnings.join(' '));
      onRefresh();
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  return (
    <article className="gp-scene" aria-labelledby={`gp-${scene.id}`}>
      <header className="gp-scene-head">
        <button type="button" className="link" onClick={() => onSeek(index)} id={`gp-${scene.id}`}>SC {pad2(index + 1)} · {scene.title}</button>
        <span className="hint">{Math.round(durationOf(scene) * 10) / 10} s{scene.draft?.dim === '3d' ? ' · 3D' : ''} · {(scene.draft?.nodes.length ?? 0)} {tr('things')} · {(scene.draft?.clips.length ?? 0)} {tr('changes')}</span>
      </header>
      <label className="gp-field"><span className="field-label">{tr('Narration')}<span>{tr('[pause 2] · [in a b] · [out a] · [a.channel] · [sfx …]: a tag lands on the word after it')}</span></span>
        <textarea rows={Math.min(8, Math.max(3, Math.ceil(script.length / 110)))} value={script} disabled={busy} onChange={e => setScript(e.target.value)} spellCheck />
      </label>
      <label className="gp-field"><span className="field-label">{tr('On screen')}<span>{tr('id · type · what it is (· {params})')}</span></span>
        <textarea className="gp-nodes" rows={Math.min(10, Math.max(2, (scene.draft?.nodes.length ?? 1)))} value={nodes} disabled={busy} onChange={e => setNodes(e.target.value)} spellCheck={false} />
      </label>
      {changed && <div className="actions">
        <button type="button" className="go" disabled={busy} onClick={save}>{busy ? tr('Saving…') : tr('Save the scene')}</button>
        <button type="button" className="quiet" disabled={busy} onClick={() => { setScript(scriptOf(scene)); setNodes(nodesText(scene)); setError(''); }}>{tr('Undo')}</button>
      </div>}
      {error && <p className="error" role="alert">{error}</p>}
    </article>
  );
}

export default function GraphPlan({ doc, onRefresh, onSeek }: { doc: StoryboardDoc; onRefresh(): void; onSeek(index: number): void }) {
  const [approaches, setApproaches] = useState<ApproachSummary[]>([]);
  const [looks, setLooks] = useState<MotionLooks | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    newBoardApi.approaches().then(r => setApproaches(r.approaches)).catch(() => undefined);
    motionApi.looks(doc.id).then(setLooks).catch(() => undefined);
  }, [doc.id]);
  const approach = approaches.find(a => a.id === (doc.approach ?? 'paper-2d'));
  const lookName = (l: MotionLooks['look'] | undefined | null) => motionLookName(l, looks) ?? tr('not picked yet');
  const change = async (id: string) => {
    setError('');
    try { await motionApi.setApproach(doc.id, id); onRefresh(); } catch (e) { setError((e as Error).message); }
  };
  const g = doc.guidance, b = doc.brief;
  return (
    <section aria-labelledby="plan-h" className="plan graph-plan">
      <div className="sec-head">
        <h2 className="sec" id="plan-h">{doc.title}</h2>
        <CopyButton label="Copy plan" tip="Copy the whole plan to the clipboard: every scene's narration with its tags and the things on screen" text={() => planText(doc)} />
      </div>
      <dl className="gp-meta">
        <div><dt>{tr('Runtime')}</dt><dd>{timecode(doc.duration)} · {doc.scenes.length} {tr('scenes')}{b ? ` · ${b.minutes} ${tr('min asked')}` : ''}</dd></div>
        <div><dt>{tr('Approach')}</dt><dd>
          <select aria-label={tr('Approach')} value={approach?.id ?? doc.approach ?? ''} disabled={!looks?.open && !!looks} onChange={e => change(e.target.value)}
            title={looks && !looks.open ? tr('Its takes are written in this approach') : tr('How the video is shown; it can change until the first take is written')}>
            {!approach && <option value={doc.approach ?? ''}>{doc.approach ?? 'paper-2d'}</option>}
            {approaches.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
          {approach && <span className="hint"> {approach.description}</span>}
        </dd></div>
        <div><dt>{tr('Frame')}</dt><dd><FramePicker doc={doc} onChanged={onRefresh} /></dd></div>
        <div><dt>{tr('Frame rate')}</dt><dd><FrameRatePicker doc={doc} onChanged={onRefresh} /></dd></div>
        <div><dt>{tr('Look')}</dt><dd>{lookName(looks?.look)}{looks?.look3d ? ` · ${tr('3D world')}: ${lookName(looks.look3d)}` : ''}</dd></div>
        {!!doc.planRefs?.length && <div><dt>{tr('References')}</dt><dd className="gp-refs">
          {doc.planRefs.map((r, i) => <a key={r.src} href={`/scenes/${r.src}`} target="_blank" rel="noreferrer" title={r.note || tr('Reference picture the plan was written from')}>
            <img src={`/scenes/${r.src}`} alt={r.note || `${tr('Reference')} ${i + 1}`} />{r.note && <span className="hint">{r.note}</span>}
          </a>)}
        </dd></div>}
        {g && <div><dt>{tr('Planned')}</dt><dd>{g.engine} {g.model}{andSpend(g.cost)} · {tr('planning')} v{g.prompt}</dd></div>}
      </dl>
      {error && <p className="error" role="alert">{error}</p>}
      {b && <details className="gp-brief"><summary>{tr('What it explains')}{b.script ? ` · ${tr('from a script')}` : ''}{b.notes?.length ? ` · ${b.notes.length} ${tr('notes')}` : ''}</summary>
        <p className="brief-original-text">{b.topic}</p>
        {!!b.notes?.length && <ul className="gp-notes">{b.notes.map(n => <li key={n}>{n}</li>)}</ul>}
        {b.presentation && <p className="hint">{tr('Source')}: {b.presentation.filename} ({b.presentation.slideCount})</p>}
      </details>}
      {!!doc.entities?.length && <details className="gp-types"><summary>{tr('Kinds of thing')} · {doc.entities.length}</summary>
        <ul>{doc.entities.map(e => <li key={e.id}><code>{e.id}</code> {e.means}</li>)}</ul>
      </details>}
      {doc.chapters.map(c => {
        const scenes = doc.scenes.map((s, i) => ({ s, i })).filter(x => x.s.chapter === c.id);
        return <div key={c.id} className="gp-chapter">
          <h3>{c.title}</h3>
          {scenes.map(({ s, i }) => s.draft
            ? <SceneCard key={s.id} doc={doc} scene={s} index={i} onRefresh={onRefresh} onSeek={onSeek} />
            : <p key={s.id} className="hint">SC {pad2(i + 1)} · {s.title}: {draftLines(s).length ? '' : tr('no draft')}</p>)}
        </div>;
      })}
    </section>
  );
}
