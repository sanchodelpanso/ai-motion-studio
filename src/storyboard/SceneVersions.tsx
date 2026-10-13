// The versions of the stretch a scene is in (src/storyboard/versions.ts): every way to tell it written so far, the one
// playing marked, and the others a click away from playing in its place in the whole video, to watch and hear end to
// end before one is kept. For a scene in no set: writing versions of it, its chapter, a stretch from it or the whole
// video, one from each direction the creator gives.
import { useEffect, useState } from 'react';
import { planApi } from './api.ts';
import { MAX_WRITTEN, detachedSets, scenesOf, setAt, spanOf, stretchTitle } from './versions.ts';
import { durationOf, pad2, spokenWords, timecode, type StoryScene, type StoryboardDoc, type VersionAuthor } from './types.ts';

interface Props { doc: StoryboardDoc; index: number; onRefresh(): void; onSeek(time: number): void }

type Reach = 'scene' | 'chapter' | 'to' | 'video';

const LETTERS = 'ABCDEFGHIJ';
const lengthOf = (scenes: StoryScene[]) => scenes.reduce((t, s) => t + durationOf(s), 0);
const wordsOf = (scenes: StoryScene[]) => scenes.reduce((n, s) => n + spokenWords(s.narration), 0);
/** Laid out to its own voice-over: its length is what plays, not the planner's estimate. */
const voiced = (scenes: StoryScene[]) => scenes.every(s => s.voiceTiming?.signature === JSON.stringify(s.narration));
const BY: Record<VersionAuthor, string> = { plan: 'as planned', versions: 'from a direction', opening: 'by the opening specialist', closing: 'by the closing specialist' };

export default function SceneVersions({ doc, index, onRefresh, onSeek }: Props) {
  const scene = doc.scenes[index], revision = doc.review?.revision ?? 0;
  const here = setAt(doc, scene.id), detached = detachedSets(doc);
  const [composing, setComposing] = useState(false);
  const [reach, setReach] = useState<Reach>('scene');
  const [toId, setToId] = useState(scene.id);
  const [directions, setDirections] = useState<string[]>(['']);
  const [writing, setWriting] = useState(false);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => { setComposing(false); setReach('scene'); setToId(scene.id); setDirections(['']); setError(''); setNotice(''); }, [scene.id]);

  // A run going on, started here or elsewhere: followed until it ends, then what it added (or why it could not).
  useEffect(() => {
    let live = true, timer = 0;
    const poll = async () => {
      try {
        const s = await planApi.versions(doc.id);
        if (!live) return;
        setWriting(s.writing);
        if (s.writing) { timer = window.setTimeout(poll, 2500); return; }
        if (startedAt === null) return;
        if (s.failed && s.failed.at >= startedAt) setError(s.failed.error);
        else if (s.wrote && s.wrote.at >= startedAt) { setNotice(`Wrote ${s.wrote.count} version${s.wrote.count === 1 ? '' : 's'}: play each in its place in the whole video, then keep one.`); onRefresh(); }
        setStartedAt(null);
      } catch (e) { if (live) setError((e as Error).message); }
    };
    poll();
    return () => { live = false; window.clearTimeout(timer); };
  }, [doc.id, startedAt]);

  const inChapter = doc.scenes.flatMap((s, i) => s.chapter === scene.chapter ? [i] : []);
  const chapter = inChapter.every((i, k) => i === inChapter[0] + k) ? { from: inChapter[0], to: inChapter.at(-1)! } : null;
  const stretch = here ? { from: here.from, to: here.to }
    : reach === 'chapter' && chapter ? chapter
    : reach === 'video' ? { from: 0, to: doc.scenes.length - 1 }
    : reach === 'to' ? { from: index, to: Math.max(index, doc.scenes.findIndex(s => s.id === toId)) }
    : { from: index, to: index };
  // Another set already holds part of it: versions of overlapping stretches could not be swapped one for another.
  const clash = !here && (doc.versions ?? []).find(set => { const span = spanOf(doc, set); return !!span && span.from <= stretch.to && span.to >= stretch.from; });
  const asks = directions.map(d => d.trim()).filter(Boolean);

  const act = async (work: () => Promise<unknown>, after?: () => void) => {
    setError(''); setNotice(''); setBusy(true);
    try { await work(); onRefresh(); after?.(); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  const write = () => act(async () => {
    await planApi.writeVersions(doc.id, { from: doc.scenes[stretch.from].id, to: doc.scenes[stretch.to].id, directions: asks });
    setStartedAt(Date.now() - 1000); setWriting(true); setComposing(false); setDirections(['']);
  });

  const composer = composing && <div className="version-compose">
    {!here && <div className="version-reach" role="radiogroup" aria-label="Which stretch">
      <label><input type="radio" checked={reach === 'scene'} onChange={() => setReach('scene')} /> This scene</label>
      {chapter && chapter.to > chapter.from && <label><input type="radio" checked={reach === 'chapter'} onChange={() => setReach('chapter')} /> This chapter ({chapter.to - chapter.from + 1} scenes)</label>}
      <label><input type="radio" checked={reach === 'to'} onChange={() => setReach('to')} /> From this scene to
        <select value={toId} disabled={reach !== 'to'} onChange={e => setToId(e.target.value)} aria-label="Last scene of the stretch">
          {doc.scenes.slice(index).map((s, k) => <option key={s.id} value={s.id}>{pad2(index + k + 1)} · {s.title}</option>)}
        </select></label>
      <label><input type="radio" checked={reach === 'video'} onChange={() => setReach('video')} /> The whole video</label>
    </div>}
    <p className="scene-subtle">{stretchTitle(doc, stretch.from, stretch.to)} · {timecode(lengthOf(doc.scenes.slice(stretch.from, stretch.to + 1)))} · {wordsOf(doc.scenes.slice(stretch.from, stretch.to + 1))} words. Each direction is one version, written to stand in for the whole stretch and hand over to what follows it.</p>
    {directions.map((d, k) => <textarea key={k} rows={2} value={d} disabled={busy} aria-label={`Direction for version ${k + 1}`}
      placeholder={k ? 'Another way to tell it…' : here ? 'What this version tries: open on a real event and its stakes…' : 'What a version tries: open on the mystery the climax answers…'}
      onChange={e => setDirections(all => all.map((x, j) => j === k ? e.target.value : x))} />)}
    {clash && <p className="hint">Part of this stretch already has versions ({clash.title}): keep one of those first, or choose another stretch.</p>}
    <div className="comment-actions">
      {directions.length < MAX_WRITTEN && <button className="text-action" disabled={busy} onClick={() => setDirections(all => [...all, ''])}>+ Another version</button>}
      <button className="quiet" disabled={busy} onClick={() => setComposing(false)}>Cancel</button>
      <button className="go" disabled={busy || writing || !asks.length || !!clash} onClick={write}>Write {asks.length || ''} version{asks.length === 1 ? '' : 's'}</button>
    </div>
  </div>;

  const active = here?.set.versions.find(v => v.id === here.set.active);
  return <section className="scene-versions" aria-label="Versions">
    {here && active ? <>
      <div className="versions-head">
        <p><b>{here.set.title}</b> <span className="hint">· {here.set.versions.length} versions · the one playing is in its place in the whole video</span></p>
        <div className="versions-actions">
          <button className="quiet" disabled={busy || writing} onClick={() => setComposing(c => !c)}>Write another…</button>
          <button className="go" disabled={busy} onClick={() => confirm(`Keep “${active.label}” and drop the other ${here.set.versions.length - 1} version${here.set.versions.length === 2 ? '' : 's'} of ${here.set.title}?`)
            && act(() => planApi.keepVersion(doc.id, { set: here.set.id, version: active.id, revision }))}>Keep “{active.label}”</button>
        </div>
      </div>
      <ol className="version-list">{here.set.versions.map((v, k) => {
        const scenes = scenesOf(doc, here.set, v), on = v.id === here.set.active;
        return <li key={v.id} className={on ? 'on' : ''}>
          <button className="version-pick" disabled={busy || on} aria-pressed={on} title={on ? 'Playing in the video now' : 'Play this version in its place in the whole video'}
            onClick={() => act(() => planApi.playVersion(doc.id, { set: here.set.id, version: v.id, revision }), () => onSeek(doc.scenes[here.from].start))}>
            <span className="version-letter">{LETTERS[k] ?? k + 1}</span>
            <span className="version-label">{v.label}</span>
            <span className="version-meta" title={voiced(scenes) ? 'As voiced' : 'The planner\'s estimate until this version is voiced: a faster voice makes it shorter'}>{on ? '▶ playing · ' : ''}{voiced(scenes) ? '' : '≈'}{timecode(lengthOf(scenes))}{voiced(scenes) ? '' : ' unvoiced'} · {wordsOf(scenes)} words · {scenes.length} scene{scenes.length === 1 ? '' : 's'} · {BY[v.author]}</span>
          </button>
          {v.note && <p className="version-note">{v.note}</p>}
          {!on && <button className="text-action" disabled={busy} onClick={() => confirm(`Drop “${v.label}”?`) && act(() => planApi.dropVersion(doc.id, { set: here.set.id, version: v.id, revision }))}>Drop</button>}
        </li>;
      })}</ol>
    </> : !composing && <button className="text-action version-try" disabled={writing} onClick={() => setComposing(true)}>✦ Try other versions of this…</button>}
    {composer}
    {writing && <div className="scene-work" role="status"><span className="scene-spinner" /> <b>Writing versions</b><span>Each one is written to stand in for its whole stretch…</span></div>}
    {notice && <div className="scene-notice" role="status">{notice}</div>}
    {detached.map(set => <p key={set.id} className="hint">The plan has changed around the versions of {set.title}, so they cannot be played in its place any more.{' '}
      <button className="text-action" disabled={busy} onClick={() => confirm(`Remove the versions of ${set.title}? The scenes playing now stay as they are.`) && act(() => planApi.removeVersions(doc.id, { set: set.id, revision }))}>Remove them</button></p>)}
    {error && <p className="error" role="alert">{error}</p>}
  </section>;
}
