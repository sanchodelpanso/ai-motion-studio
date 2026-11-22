// The component studio's Specs tab (ComponentStudio.tsx): what the component is and where it stands: what it is written
// from, which scenes place it, its channels and params, who wrote its code, its specimen sheet, its poses and moves, and
// every node that places it, each a still. The jobs that belong to the component itself (write its code, make a take's
// type the board's) are here.
import { useState } from 'react';
import { andSpend } from '../agents/spend.ts';
import { tr } from '../i18n/index.ts';
import type { MotionView } from '../mg/types.ts';
import type { CompiledFor, Entry } from './MotionBench.tsx';
import { sceneName } from './MotionBench.tsx';
import { Preview } from './MotionPreview.tsx';
import { MotionVariations, variationsOf } from './MotionVariations.tsx';
import { stateOf } from './studio-model.ts';
import type { Drive } from './StudioRig.tsx';

/** How many of a component's nodes show as stills before "Show all": each is a picture drawn from its code. */
const NODES_SHOWN = 12;

export function StudioSpecs({ entry, data, compiledFor, drive, onVariation, onNode, onWrite, onShare, onSheet, busy }: {
  entry: Entry; data: MotionView; compiledFor: CompiledFor; drive: Drive;
  /** A pose or a move clicked: it plays on the model in the viewport. */
  onVariation(v: { pose?: string; move?: string }): void;
  /** A node clicked: shown in its scene in the viewport. */
  onNode(use: number): void;
  onWrite(): void; onShare(): void; onSheet(src: string): void;
  busy: string | null;
}) {
  const [all, setAll] = useState(false);
  const def = entry.def, state = stateOf(entry), scenes = new Set(entry.uses.map(u => u.key)).size;
  const channels = Object.entries(def.channels), params = Object.entries(def.params ?? {});
  const working = busy !== null;
  const nodes = all ? entry.uses : entry.uses.slice(0, NODES_SHOWN);
  return <div className="studio-specs">
    <p className="studio-line"><span className={`studio-state ${state}`}>{state === 'code' ? tr('code written') : state === 'parts' ? tr('made of parts') : tr('no code yet')}</span>
      {variationsOf(entry) && <span className="mono"> · {variationsOf(entry)}</span>}</p>
    <p className="studio-about">{def.about}</p>
    <div className="studio-actions">
      {!def.parts && entry.uses.length > 0 && <button type="button" className="btn ghost" disabled={working} onClick={onWrite}
        title={tr('The component job writes its code from what it is and the nodes that place it (about a minute), and draws its specimen sheet')}>{busy === (entry.own ? `${entry.type}@${entry.own}` : entry.type) ? tr('Writing…') : entry.coded ? tr('Write its code again') : tr('Write its code')}</button>}
      {entry.own && <button type="button" className="btn ghost" disabled={working} onClick={onShare} title={tr('Every scene may then place it, with its code written once for all of them')}>{tr('Make it the board\'s')}</button>}
    </div>
    <dl className="studio-facts">
      <dt>{tr('placed')}</dt><dd>{entry.uses.length ? `${entry.uses.length} ${tr('nodes')}, ${tr('in')} ${scenes} ${tr('scenes')}` : tr('by no scene')} · {entry.own ? `${tr('a type of')} ${entry.own} ${tr('itself')}` : tr('the board\'s type')}{def.extends ? ` · ${tr('extends')} ${def.extends}` : ''}</dd>
      {def.made && <><dt>{tr('code by')}</dt><dd>{def.made.model ?? def.made.by}{andSpend(def.made.cost, def.made.spend)}</dd></>}
    </dl>
    {channels.length > 0 && <><p className="studio-label">{tr('Channels')}</p>
      <ul className="studio-defs">{channels.map(([k, c]) => <li key={k}><span className="mono">{k}</span><i className="mono">{c.kind}</i><span>{c.about}</span></li>)}</ul></>}
    {params.length > 0 && <><p className="studio-label">{tr('Params')}</p>
      <ul className="studio-defs">{params.map(([k, p]) => <li key={k}><span className="mono">{k}</span><i className="mono">{p.kind}</i><span>{p.about ?? ''}</span></li>)}</ul></>}
    {entry.coded && (Object.keys(def.poses ?? {}).length > 0 || Object.keys(def.moves ?? {}).length > 0) && <MotionVariations entry={entry} compiledFor={compiledFor} playing={drive.pose || drive.move ? { pose: drive.pose, move: drive.move } : undefined} onPlay={onVariation} />}
    {entry.sheet && <><p className="studio-label">{tr('Specimen sheet')}</p>
      <button type="button" className="mgc-sheet" onClick={() => onSheet(entry.sheet!)} aria-label={`${tr('Specimen sheet of')} ${entry.type}`}><img src={entry.sheet} alt="" /></button></>}
    {entry.uses.length > 0 && <><p className="studio-label">{tr('Its nodes')} ({entry.uses.length})</p>
      <div className="studio-nodes">{nodes.map((u, i) => {
        const sv = data.scenes.find(s => s.key === u.key);
        // every still through the first node's look: one WebGL context for all of them, not one a scene
        return <button type="button" key={`${u.key}/${u.node.id}`} className="mgc-node-tile" title={u.node.about} onClick={() => onNode(i)}>
          <Preview compiledFor={compiledFor} entry={entry} use={{ ...u, key: entry.uses[0].key }} label={u.node.id} />
          <span className="mgc-tile-name"><b>{u.node.id}</b></span>
          <span className="mgc-tile-meta">{sv ? sceneName(sv) : u.key}</span>
        </button>;
      })}</div>
      {entry.uses.length > NODES_SHOWN && <button type="button" className="studio-mini" onClick={() => setAll(a => !a)}>{all ? tr('Show fewer') : `${tr('Show all')} ${entry.uses.length}`}</button>}</>}
  </div>;
}
