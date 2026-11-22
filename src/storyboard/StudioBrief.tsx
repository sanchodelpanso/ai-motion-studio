// What stands in the studio's viewport for a component that cannot be drawn yet (ComponentStudio.tsx): a type a scene
// places that has no code, one made of parts, or a kind of thing the plan named that no graph has made a component of.
// Its brief: what it is, the channels the scenes will drive on it, where it is placed with what the voice says there,
// and the pictures it is to look like, and the two ways to have it built: the component job (code from the brief, drawn
// and checked on its specimen sheet), or the agent, who can look at references and be told more.
import { Loader2, Sparkles, WandSparkles } from 'lucide-react';
import { tr } from '../i18n/index.ts';
import type { MotionView } from '../mg/types.ts';
import type { Entry } from './MotionBench.tsx';
import type { PlanKind } from './StudioCatalog.tsx';
import { isPause, pad2, type StoryboardDoc } from './types.ts';

const clip = (t: string, n: number) => t.length <= n ? t : `${t.slice(0, n).replace(/\s+\S*$/, '')} …`;

/** Where it is placed: each scene with the node, what the node is, and what the voice says over the scene. */
function placements(entry: Entry | undefined, data: MotionView, doc: StoryboardDoc) {
  const seen = new Set<string>();
  return (entry?.uses ?? []).flatMap(u => {
    if (seen.has(u.key)) return [];
    seen.add(u.key);
    const sv = data.scenes.find(s => s.key === u.key), scene = doc.scenes.find(s => s.id === sv?.scene);
    const nodes = entry!.uses.filter(x => x.key === u.key);
    return [{
      key: u.key, label: sv ? `${pad2(sv.index + 1)} · ${sv.title}` : u.key, nodes: nodes.map(n => n.node.id), about: nodes[0].node.about,
      said: scene ? clip(scene.narration.flatMap(n => isPause(n) ? [] : [n.say]).join(' '), 260) : '',
    }];
  });
}

/** The words that ask the agent to build it: what it is, its channels, where it goes. */
export function briefText(entry: Entry | undefined, kind: PlanKind | undefined, data: MotionView, doc: StoryboardDoc): string {
  const name = entry?.type ?? kind!.id, where = entry ? placements(entry, data, doc) : (kind?.scenes ?? []).map(s => ({ label: `${pad2(s.i + 1)} · ${s.title}`, said: '', about: '', nodes: [] as string[], key: '' }));
  const channels = Object.entries(entry?.def.channels ?? {}).map(([k, c]) => `${k} (${c.about})`).join('; ');
  return [
    `Build the component "${name}" for this video: write its code in the look so that every scene that places it draws it${entry ? '' : ' (no graph has made it a component yet: add it to the board\'s components first, with its description, size, params and channels)'}.`,
    `It is: ${entry?.def.about ?? kind!.means}`,
    channels && `Channels the scenes drive: ${channels}.`,
    where.length && `Placed in: ${where.slice(0, 6).map(w => `${w.label}${w.said ? ` (the voice says: "${clip(w.said, 160)}")` : ''}`).join('; ')}.`,
  ].filter(Boolean).join('\n');
}

export function StudioBrief({ entry, kind, data, doc, busy, writing, onWrite, onAsk }: {
  entry?: Entry; kind?: PlanKind; data: MotionView; doc: StoryboardDoc;
  /** The component job is writing something: it waits. */
  busy: boolean; writing: boolean; onWrite(): void; onAsk(text: string): void;
}) {
  const name = entry?.type ?? kind!.id, about = entry?.def.about ?? kind!.means;
  const where = placements(entry, data, doc);
  const channels = Object.entries(entry?.def.channels ?? {});
  const refs = (entry?.def.refs ?? []).flatMap(id => { const a = doc.assets?.find(x => x.id === id && x.file); return a ? [a] : []; });
  const parts = entry?.def.parts ?? [];
  return <main className="studio-stage studio-brief">
    <div className="studio-head">
      <h3 className="mono">{name}</h3>
      <span className="studio-state none">{kind ? tr('From the plan') : parts.length ? tr('Made of parts') : tr('No code yet')}</span>
    </div>
    <div className="studio-brief-body">
      <div className="studio-brief-main">
        <p className="studio-label">{tr('Brief')}</p>
        <p className="studio-about">{about}</p>
        {parts.length > 0 && <><p className="studio-label">{tr('Its parts')}</p>
          <ul className="studio-defs">{parts.map(p => <li key={p.id}><span className="mono">{p.id}</span><i className="mono">{p.type}</i><span>{p.about}</span></li>)}</ul></>}
        {channels.length > 0 && <><p className="studio-label">{tr('Expected channels')}</p>
          <ul className="studio-defs">{channels.map(([k, c]) => <li key={k}><span className="mono">{k}</span><i className="mono">{c.kind}</i><span>{c.about}</span></li>)}</ul></>}
        <p className="studio-label">{tr('Scenes')}</p>
        {where.length ? <ul className="studio-where">{where.map(w => <li key={w.key}>
          <b>{w.label}</b><span className="mono">{w.nodes.join(', ')}</span>
          {w.about && <p>{w.about}</p>}{w.said && <blockquote>{w.said}</blockquote>}</li>)}</ul>
          : <p className="studio-none">{kind?.scenes.length ? kind.scenes.map(s => `${pad2(s.i + 1)} · ${s.title}${s.n > 1 ? ` ×${s.n}` : ''}`).join(' · ') : tr('No scene places it yet')}</p>}
      </div>
      <div className="studio-brief-side">
        {refs.length > 0 && <><p className="studio-label">{tr('Specimen')}</p>
          <div className="studio-refs">{refs.map(a => <figure key={a.id}><a href={`/${a.file!.src}`} target="_blank" rel="noreferrer"><img src={`/${a.file!.src}`} alt={a.name} /></a><figcaption>{a.name}</figcaption></figure>)}</div></>}
        <p className="studio-label">{tr('Build it')}</p>
        <div className="studio-targets">
          {entry && !parts.length && entry.uses.length > 0 && <button type="button" className="studio-target" disabled={busy} onClick={onWrite}>
            {writing ? <Loader2 className="spin" /> : <Sparkles />}<b>{tr('Write its code')}</b><span>{tr('The component job: code from this brief, drawn and checked on its specimen sheet (about a minute)')}</span></button>}
          <button type="button" className="studio-target" onClick={() => onAsk(briefText(entry, kind, data, doc))}>
            <WandSparkles /><b>{tr('Ask the agent')}</b><span>{tr('Opens the Agent tab with the brief: add art direction, attach pictures, pin what matters')}</span></button>
        </div>
      </div>
    </div>
  </main>;
}
