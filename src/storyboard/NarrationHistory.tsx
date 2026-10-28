// The History workspace's narration view: each scene's narration through the revision log, two of its versions side
// by side, line by line and word by word, and a line of an older version put back (an edit, kept as a new revision).
import { useEffect, useMemo, useState } from 'react';
import { tr } from '../i18n/index.ts';
import { planApi } from './api.ts';
import { compareLines, compareWords, narrationVersions, putBackLine, type LineRow, type NarrationVersion, type WordPart } from './narration-history.ts';
import type { RevisionLog, StoryboardDoc } from './types.ts';

const pad2 = (n: number) => String(n).padStart(2, '0');
const when = (at: number) => new Date(at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const label = (v: NarrationVersion) => v.n < 0 ? tr('Now (saved outside the log)') : `r${v.n} · ${when(v.at)}${v.note ? ` · ${v.note.length > 60 ? `${v.note.slice(0, 59)}…` : v.note}` : ''}`;

function Words({ parts }: { parts: WordPart[] }) {
  return <>{parts.map((p, i) => p.kind === 'same' ? <span key={i}>{p.text}</span> : p.kind === 'gone' ? <del key={i}>{p.text}</del> : <ins key={i}>{p.text}</ins>)}</>;
}

export default function NarrationHistory({ doc, onReplace }: { doc: StoryboardDoc; onReplace(doc: StoryboardDoc): void }) {
  const [log, setLog] = useState<RevisionLog | null>(null);
  const [error, setError] = useState('');
  const revision = doc.review?.revision ?? 0;
  useEffect(() => { planApi.revisions(doc.id).then(setLog).catch(e => setError((e as Error).message)); }, [doc.id, revision]);

  const scenes = useMemo(() => doc.scenes.map((s, i) => ({ s, i, versions: narrationVersions(log, s.id, s.narration) })), [doc.scenes, log]);
  const changed = scenes.filter(x => x.versions.length > 1);
  const [sceneId, setSceneId] = useState('');
  const picked = scenes.find(x => x.s.id === sceneId) ?? changed[0];
  const versions = picked?.versions ?? [];
  // Which two versions are compared: by default the one before the newest, against the newest (the narration now).
  const [pair, setPair] = useState<[number, number] | null>(null);
  useEffect(() => setPair(null), [picked?.s.id]);
  const [older, newer] = pair ?? [Math.max(0, versions.length - 2), versions.length - 1];
  const rows = versions.length ? compareLines(versions[older].narration, versions[newer].narration) : [];
  const againstNow = newer === versions.length - 1;
  const [busy, setBusy] = useState('');

  const putBack = async (row: LineRow) => {
    if (!picked) return;
    const next = putBackLine(picked.s.narration, versions[older].narration, row.id);
    if (!next) return;
    setBusy(row.id); setError('');
    try {
      const { doc: saved } = await planApi.edit(doc.id, { revision, scene: picked.s.id, edit: { narration: next }, note: `Narration line put back from ${versions[older].n < 0 ? 'the version before' : `r${versions[older].n}`}` });
      onReplace(saved);
    } catch (e) { setError((e as Error).message); } finally { setBusy(''); }
  };

  if (!log && !error) return <p className="brief-empty">{tr('Reading the revision log…')}</p>;
  if (!changed.length) return <p className="brief-empty">{tr('No scene’s narration has changed since the plan was written.')}</p>;
  return <div className="narration-history">
    <nav className="nh-scenes" aria-label={tr('Scenes whose narration changed')}>
      {changed.map(({ s, i, versions: v }) => <button key={s.id} type="button" className={`nh-scene${s.id === picked?.s.id ? ' on' : ''}`} aria-current={s.id === picked?.s.id ? 'true' : undefined} onClick={() => setSceneId(s.id)}>
        <span className="nh-n">{pad2(i + 1)}</span><span className="nh-title">{s.title}</span><span className="nh-count" title={tr('Versions of its narration')}>{v.length}</span>
      </button>)}
    </nav>
    {picked && <section className="nh-compare" aria-labelledby="nh-h">
      <h3 id="nh-h">{pad2(picked.i + 1)} {picked.s.title}</h3>
      <div className="nh-pick">
        <label>{tr('Compare')} <select value={older} onChange={e => setPair([Number(e.target.value), Math.max(newer, Number(e.target.value) + 1)])}>
          {versions.slice(0, -1).map((v, k) => <option key={k} value={k}>{label(v)}</option>)}
        </select></label>
        <label>{tr('with')} <select value={newer} onChange={e => setPair([Math.min(older, Number(e.target.value) - 1), Number(e.target.value)])}>
          {versions.map((v, k) => k > 0 && <option key={k} value={k}>{k === versions.length - 1 ? `${tr('Now')} · ${label(v)}` : label(v)}</option>)}
        </select></label>
      </div>
      {error && <p className="error">{error}</p>}
      <ol className="nh-lines">
        {rows.map(row => {
          const canPut = againstNow && (row.kind === 'changed' || row.kind === 'removed');
          const words = row.kind === 'changed' ? compareWords(row.before, row.after) : null;
          return <li key={`${row.kind}-${row.id}`} className={`nh-line ${row.kind}`}>
            {row.kind === 'same' && <p className="nh-text">{row.text}</p>}
            {row.kind === 'added' && <p className="nh-text"><span className="nh-tag">{tr('added')}</span><ins>{row.after}</ins></p>}
            {row.kind === 'removed' && <p className="nh-text"><span className="nh-tag">{tr('removed')}</span><del>{row.before}</del></p>}
            {words && <div className="nh-pair"><p className="nh-text before"><Words parts={words.before} /></p><p className="nh-text after"><Words parts={words.after} /></p></div>}
            {canPut && <button type="button" className="nh-put" disabled={!!busy} onClick={() => void putBack(row)}
              title={tr('Put this line back as it was in the older version; kept as a new revision. Its voice is then spoken again.')}>
              {busy === row.id ? tr('Putting back…') : tr('Put back')}</button>}
          </li>;
        })}
      </ol>
      {!againstNow && <p className="hint">{tr('Compare an older version with Now to put its lines back.')}</p>}
    </section>}
  </div>;
}
